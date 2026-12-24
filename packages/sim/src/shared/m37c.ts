/**
 * M37c *The Vanishing Survey* salvage ring, machinery and the market (plan
 * docs/superpowers/plans/2026-12-23-m37c-vanishing-survey-ring-machinery-and-ivo.md, decisions
 * 1–5; review 28 checks 6, 7 and 9), generic and data-driven (a room's `survey` and the
 * mission's `ring`), proved in the Combat Lab before the route uses it (lesson W2):
 *
 * - **Ring jobs** (§15.1, §15.2): a role's profile names the jobs it may be offered (`vs`). The
 *   Hook Runner drags a case lying beside a tagged obstacle across it (`hook-drag`, one downgrade
 *   of a genuine item) and works a service shutter's lever; the Salvage Brawler, Hook Runner and
 *   Equipment Guard may block a market group's route (`disrupt`, once per group). The Case Rigger
 *   (Extreme) clips one case with a faster exit and hauls it; the Manifest Forger (Ultimate)
 *   sleeves one eligible Unknown decoy. Every job walks to its spot and channels a warned,
 *   visible, interruptible step on screen; a hit or a changed target stops it and nothing is
 *   written. The two specialists get one opportunity each, one after the other with a neutral
 *   gap, never on one case.
 * - **Pressure budget and caps** (§15.3, §20): carrier and ring jobs together stay within one
 *   objective event solo and two in co-op on different targets, the second staggered; with the
 *   room's `caps`, only the lowest ids up to the difficulty's cap act, the rest are reserves
 *   (the director refuses their commitments) and at most two (three co-op) melee commitments
 *   share a hero. The Equipment Guard keeps between a working carrier and the nearest hero.
 * - **Machinery** (§13): the cable car's five states (Parked, Loading, Departure Warning, Moving,
 *   Destination Lock); only a carrier's loading channel puts a case on it and only the fixed
 *   commit at Destination Lock writes the advance (`canon`). Heroes on its marked boarding area
 *   ride along. The jib crane swings among previewed positions from its tagged control, warns
 *   with a ground ring and lowers ring cargo that strikes only standing hostiles. Shutters close
 *   only when nobody stands in them and a hero reopens one at its lever or beside it.
 * - **The market** (§11, §34.5): each group is Occupied until no standing hostile is in its zone,
 *   then Evacuating (`evacuate`, canon: Pan Yue guides them) along its route and Cleared at its
 *   end (`clear`); a Disruption holds its people for a moment. People have no body and nothing
 *   can touch them.
 * - **Property Care** (§17): a hero-attributed incident in one of the room's clusters writes its
 *   ledger once (`property`).
 */
import { fx } from '../math/fixed';
import { type Fighter, MoveState, Threat, type World } from '../world/types';
import type { EnemyProfile, RingRole, SurveyRoomDef } from '../combat/types';
import { inReaction } from '../combat/reactions';
import { hazardStrike } from '../combat/environment';
import { livingHeroes, profileOf } from '../enemies/data';
import { walkTo } from '../enemies/ai';
import { onScreen } from '../enemies/director';
import { isBoss } from '../enemies/boss';
import { MELEE_ON_HERO } from './m36crew';
import {
  Evidence,
  GroupState,
  MAX_ADVANCES,
  Sleeve,
  VANISHING_SURVEY,
  VsCustody,
  decoyDesign,
} from '../objectives/vsledger';
import {
  CarryPhase,
  CartState,
  CraneState,
  M37Event,
  type M37State,
  RingJob,
  type RingJobRec,
  type SurveyCaseRec,
  m37Log,
} from './m37state';
import { caseDef, vsRoleOf, standing, surveyOf, writeVs } from './m37';

/** The mission's ring data (vanishingsurvey.yaml `ring`), with candidates when absent. */
export const VS_RING = VANISHING_SURVEY.ring ?? {
  caps: { solo: [3, 4, 5, 5, 6], coop: [5, 6, 7, 7, 8] },
  frames: {
    drag: 120,
    lever: 60,
    harness: 100,
    sleeve: 120,
    unsleeve: 48,
    intimidate: 150,
    load: 120,
    warn: 150,
    lock: 60,
    swing: 90,
    drop: 150,
    gap: 300,
    stagger: 90,
  },
  formations: [],
};
const F = VS_RING.frames;
/** A ring actor stands this close to its spot (each axis) to work it. */
const SPOT_X = fx(30);
const SPOT_Z = fx(14);
/** Frames a market group stands still after a Disruption. */
export const DISRUPT_PAUSE = 120;
/** Walk speeds of market people and Pan Yue (px per frame). */
const PEOPLE_SPEED = fx(2);
const PAN_SPEED = fx(3);
/** A shutter's surface ids (M8 environment). */
export const SHUTTER_ID = 0x3700;
/** Interact this close to a lever, a shutter or the crane control works it. */
const LEVER_X = fx(70);
const LEVER_Z = fx(40);
/** An Equipment Guard keeps this far from the carrier toward the hero. */
const ESCORT_DX = fx(80);
/** Frames a target rests after a ring job ends. */
const RING_REST = 240;
/** Frames a stopped job's actor waits before another is offered to it. */
const ACTOR_REST = 120;

const SPECIALIST: readonly number[] = [RingJob.Harness, RingJob.Sleeve];
const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

function vsOf(world: World): M37State {
  return world.m37!;
}

// --- setup -----------------------------------------------------------------------------------

/** The room's machinery, people and Ivo record (setupM37 calls it). */
export function setupM37c(world: World, s: M37State, v: SurveyRoomDef): void {
  s.shutters = v.shutters.map((d) => d.closed);
  v.shutters.forEach((d, i) => {
    if (d.closed) closeSurface(world, i, v);
  });
  if (v.cart)
    s.cart = {
      state: CartState.Parked,
      timer: 0,
      x: fx(v.cart.platform.x),
      z: fx(v.cart.platform.z),
      load: -1,
    };
  if (v.crane)
    s.crane = { state: CraneState.Rest, pos: 0, next: 0, timer: 0, cargo: v.crane.cargo };
  if (v.cradle || v.lift) s.ivo = { cradle: false, lift: 0, step: 0, timer: 0, captured: false };
  if (v.market) {
    v.market.groups.forEach((g, gi) => {
      const rec = s.record.groups[g.group];
      // A group the record already cleared never returns (§11).
      if (rec?.state === GroupState.Cleared) return;
      for (const p of g.people)
        s.people.push({ group: gi, who: p.who, x: fx(p.x), z: fx(p.z), leg: 0 });
    });
    s.pause = v.market.groups.map(() => 0);
    s.pan = { x: fx(v.market.pan.x), z: fx(v.market.pan.z), task: 0, target: -1 };
  }
}

// --- caps and the director (§15.3) -------------------------------------------------------------

/** The active cap for the room now (0: the caps do not apply). */
export function vsCap(world: World): number {
  const v = surveyOf(world);
  if (!v?.caps || !world.m37) return 0;
  const diff = Math.max(0, Math.min(4, world.encounter?.difficulty ?? 1));
  const coop = livingHeroes(world).length >= 2;
  return (coop ? VS_RING.caps.coop : VS_RING.caps.solo)[diff] ?? 0;
}

/** Is this hostile held in reserve (it may reposition but never act)? */
export function vsReserve(world: World, f: Fighter): boolean {
  return !!world.m37?.reserves.includes(f.id);
}

function updateReserves(world: World, s: M37State): void {
  const cap = vsCap(world);
  if (cap <= 0) {
    s.reserves = [];
    return;
  }
  const up = world.bodies
    .filter((b) => standing(b) && !isBoss(world, b))
    .sort((a, b) => a.id - b.id);
  s.reserves = up.slice(cap).map((b) => b.id);
}

/** The director's Survey rules (null: no objection): reserves never commit; melee per hero. */
export function vsVerdict(
  world: World,
  e: Fighter,
  target: number,
  aim: boolean,
): 'reserve' | 'melee' | null {
  if (vsCap(world) <= 0) return null;
  if (vsReserve(world, e)) return 'reserve';
  if (aim) return null;
  const melee = world.bodies.filter(
    (b) =>
      b.team === 'enemy' &&
      b.id !== e.id &&
      b.threat > 0 &&
      b.threatTarget === target &&
      (b.threatFlags & Threat.Aim) === 0,
  ).length;
  const coop = livingHeroes(world).length >= 2 ? 1 : 0;
  return melee >= MELEE_ON_HERO[coop] ? 'melee' : null;
}

// --- the pressure budget (§15.3, §20) ----------------------------------------------------------

/** Objective pressure events running now (carrier and ring jobs). */
export function vsEvents(world: World): number {
  const s = world.m37;
  return s ? s.jobs.length + s.ring.length : 0;
}

/** May one more objective event start now (budget, and the co-op stagger)? */
export function eventAllowed(world: World, budget: number): boolean {
  const s = vsOf(world);
  const n = vsEvents(world);
  if (n >= budget) return false;
  return n === 0 || world.frame - s.lastEvent >= F.stagger;
}

/** An objective event was offered now. */
export function eventStarted(world: World): void {
  vsOf(world).lastEvent = world.frame;
}

/** The hostile already has an objective job (carrier or ring). */
export function busyActor(world: World, f: Fighter): boolean {
  const s = vsOf(world);
  return s.jobs.some((j) => j.actor === f.id) || s.ring.some((j) => j.actor === f.id);
}

/** Any objective job works on this case now. */
export function caseClaimed(world: World, i: number): boolean {
  const s = vsOf(world);
  return (
    s.jobs.some((j) => j.target === i) ||
    s.ring.some((j) => j.target === i && (j.kind === RingJob.Drag || SPECIALIST.includes(j.kind)))
  );
}

// --- ring jobs ---------------------------------------------------------------------------------

function roles(f: Fighter): readonly RingRole[] {
  return profileOf(f)?.vs ?? [];
}

function ringResting(world: World, kind: number, target: number): boolean {
  return vsOf(world).ringRest.some(
    (r) => r.kind === kind && r.target === target && world.frame < r.until,
  );
}

function rest(world: World, kind: number, target: number, frames = RING_REST): void {
  vsOf(world).ringRest.push({ kind, target, until: world.frame + frames });
}

/** May this hostile be offered a ring job now? */
function freeRingActor(world: World, f: Fighter): boolean {
  if (roles(f).length === 0 || !standing(f) || isBoss(world, f)) return false;
  if (!WORKING.includes(f.state) || inReaction(f) || f.threat > 0) return false;
  if (vsReserve(world, f) || busyActor(world, f)) return false;
  if (ringResting(world, 0, f.id)) return false;
  return onScreen(world, f);
}

/** A case a Hook Runner may drag, and the obstacle it drags it across (or -1). */
function dragObstacle(world: World, c: SurveyCaseRec): number {
  const v = surveyOf(world)!;
  if (!draggable(world, c)) return -1;
  return v.drags.findIndex((d) => {
    const near = Math.abs(fx(d.x) - c.x) <= fx(d.reach) && Math.abs(fx(d.z) - c.z) <= fx(d.reach);
    const moved = c.x === fx(d.to.x) && c.z === fx(d.to.z);
    return near && !moved;
  });
}

function draggable(world: World, c: SurveyCaseRec): boolean {
  if (c.gone || c.carrier !== 0 || c.bay || c.reference || c.held || c.cart || c.worker !== 0)
    return false;
  const r = vsOf(world).record;
  if (c.decoy) {
    const d = r.decoys[c.index];
    return !!d && !d.left && d.evidence !== Evidence.Verified;
  }
  const it = r.items[c.index];
  if (!it || !VANISHING_SURVEY.items[c.index]?.carriable) return false;
  return it.custody === VsCustody.Hostile || it.custody === VsCustody.Dropped;
}

/** A case the Case Rigger may clip: its faster exit takes it now. */
function haulable(world: World, c: SurveyCaseRec): boolean {
  const d = caseDef(world, c);
  if (!d || d.haul < 0 || !draggable(world, c)) return false;
  const ex = surveyOf(world)!.exits[d.haul];
  if (!ex) return false;
  if (c.decoy || ex.kind === 'relocate') return true;
  const it = vsOf(world).record.items[c.index]!;
  return !!VANISHING_SURVEY.links[it.link]?.exit && it.history.length < MAX_ADVANCES;
}

/** A decoy the Manifest Forger may sleeve (authored eligible, Unknown, unsleeved). */
function sleevable(world: World, c: SurveyCaseRec): boolean {
  if (!c.decoy || c.gone || c.carrier !== 0 || c.worker !== 0 || c.reference || c.cart)
    return false;
  const d = vsOf(world).record.decoys[c.index];
  if (!d || d.left || d.evidence !== Evidence.Unknown || d.sleeve !== Sleeve.None) return false;
  const design = decoyDesign(c.index);
  return !!design?.sleeve && Object.keys(design.changes).length >= 3;
}

/** A group a role may block (Occupied or Evacuating, never Disrupted before, people there). */
function blockable(world: World, gi: number): boolean {
  const v = surveyOf(world)!;
  const g = v.market?.groups[gi];
  if (!g) return false;
  const rec = vsOf(world).record.groups[g.group];
  if (!rec || rec.disrupted || rec.state === GroupState.Cleared) return false;
  return vsOf(world).people.some((p) => p.group === gi && p.leg < g.route.length);
}

function nearestCase(
  world: World,
  f: Fighter,
  ok: (c: SurveyCaseRec, i: number) => boolean,
): number {
  let best = -1;
  let bestD = 0;
  vsOf(world).cases.forEach((c, i) => {
    if (!ok(c, i) || caseClaimed(world, i)) return;
    const d = Math.abs(c.x - f.x) + Math.abs(c.z - f.z);
    if (best < 0 || d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/** The job this hostile would take now (kind and target), or null. */
function pickJob(world: World, f: Fighter): { kind: number; target: number } | null {
  const s = vsOf(world);
  const v = surveyOf(world)!;
  const rs = roles(f);
  const specialOk =
    !s.spent.includes(f.id) &&
    world.frame >= s.gapUntil &&
    !s.ring.some((j) => SPECIALIST.includes(j.kind));
  if (rs.includes('harness') && specialOk) {
    const i = nearestCase(
      world,
      f,
      (c, k) => haulable(world, c) && !ringResting(world, RingJob.Harness, k),
    );
    if (i >= 0) return { kind: RingJob.Harness, target: i };
  }
  if (rs.includes('sleeve') && specialOk) {
    const i = nearestCase(
      world,
      f,
      (c, k) => sleevable(world, c) && !ringResting(world, RingJob.Sleeve, k),
    );
    if (i >= 0) return { kind: RingJob.Sleeve, target: i };
  }
  if (rs.includes('drag')) {
    const i = nearestCase(
      world,
      f,
      (c, k) => dragObstacle(world, c) >= 0 && !ringResting(world, RingJob.Drag, k),
    );
    if (i >= 0) return { kind: RingJob.Drag, target: i };
  }
  if (rs.includes('shutter')) {
    const i = s.shutters.findIndex(
      (closed, k) =>
        !closed &&
        !ringResting(world, RingJob.Shutter, k) &&
        !s.ring.some((j) => j.kind === RingJob.Shutter && j.target === k),
    );
    if (i >= 0) return { kind: RingJob.Shutter, target: i };
  }
  if (rs.includes('intimidate') && v.market) {
    const i = v.market.groups.findIndex(
      (_, k) =>
        blockable(world, k) &&
        !ringResting(world, RingJob.Intimidate, k) &&
        !s.ring.some((j) => j.kind === RingJob.Intimidate && j.target === k),
    );
    if (i >= 0) return { kind: RingJob.Intimidate, target: i };
  }
  return null;
}

function offerRing(world: World, budget: number): void {
  const s = vsOf(world);
  for (const f of [...world.bodies].sort((a, b) => a.id - b.id)) {
    if (!eventAllowed(world, budget)) return;
    if (!freeRingActor(world, f)) continue;
    const job = pickJob(world, f);
    if (!job) continue;
    s.ring.push({
      actor: f.id,
      kind: job.kind,
      target: job.target,
      phase: 0,
      progress: 0,
      since: world.frame,
      aux: -1,
    });
    eventStarted(world);
  }
}

/** Where the actor stands to work its job. */
function ringSpot(world: World, j: RingJobRec, f: Fighter): { x: number; z: number } {
  const s = vsOf(world);
  const v = surveyOf(world)!;
  if (j.kind === RingJob.Shutter) {
    const l = v.shutters[j.target]!.lever;
    return { x: fx(l.x), z: fx(l.z) };
  }
  if (j.kind === RingJob.Intimidate) {
    const z = v.market!.groups[j.target]!.zone;
    const side = f.x <= fx(z.x) ? -1 : 1;
    return { x: fx(z.x) + side * fx(z.hw + 30), z: fx(z.z) };
  }
  const c = s.cases[j.target]!;
  if (j.kind === RingJob.Drag) {
    // He hooks from the side he pulls towards, so he walks backwards with the case.
    const d = v.drags[dragObstacle(world, c)];
    if (d) return { x: c.x + dragSide(c, d) * HOOK_REACH, z: c.z };
  }
  const side = f.x <= c.x ? -1 : 1;
  return { x: c.x + side * fx(40), z: c.z };
}

/** How far ahead of the case the Hook Runner stands while hooking and pulling it. */
const HOOK_REACH = fx(90);
/** The pull's speed (px a frame). */
const PULL_SPEED = fx(2);

function dragSide(c: SurveyCaseRec, d: { to: { x: number } }): number {
  return fx(d.to.x) >= c.x ? 1 : -1;
}

/** The job's frames. */
function need(kind: number): number {
  switch (kind) {
    case RingJob.Drag:
      return F.drag;
    case RingJob.Shutter:
      return F.lever;
    case RingJob.Harness:
      return F.harness;
    case RingJob.Sleeve:
      return F.sleeve;
    default:
      return F.intimidate;
  }
}

/** Is the job's target still what it was offered for? */
function stillValid(world: World, j: RingJobRec): boolean {
  const s = vsOf(world);
  switch (j.kind) {
    case RingJob.Drag:
      return j.phase === 2
        ? draggable(world, s.cases[j.target]!)
        : dragObstacle(world, s.cases[j.target]!) >= 0;
    case RingJob.Harness:
      return haulable(world, s.cases[j.target]!);
    case RingJob.Sleeve:
      return sleevable(world, s.cases[j.target]!);
    case RingJob.Shutter:
      return s.shutters[j.target] === false;
    default:
      return blockable(world, j.target);
  }
}

function endRing(world: World, j: RingJobRec, done: boolean): void {
  const s = vsOf(world);
  s.ring.splice(s.ring.indexOf(j), 1);
  rest(world, j.kind, j.target);
  if (SPECIALIST.includes(j.kind)) {
    if (!s.spent.includes(j.actor)) s.spent.push(j.actor);
    s.gapUntil = world.frame + F.gap;
  }
  if (!done) {
    rest(world, 0, j.actor, ACTOR_REST);
    m37Log(world, M37Event.RingStopped, j.kind, j.actor);
  }
}

/** One frame of every ring job: interruptions and the channels' progress and effects. */
function stepRing(world: World): void {
  const s = vsOf(world);
  for (const j of [...s.ring]) {
    const f = world.bodies.find((b) => b.id === j.actor);
    if (
      !f ||
      !standing(f) ||
      !WORKING.includes(f.state) ||
      inReaction(f) ||
      !stillValid(world, j)
    ) {
      endRing(world, j, false);
      continue;
    }
    if (j.phase === 2) {
      pullCase(world, j, f);
      continue;
    }
    if (j.phase !== 1) continue;
    j.progress += 1;
    if (j.progress < need(j.kind)) continue;
    finishRing(world, j, f);
  }
}

function finishRing(world: World, j: RingJobRec, f: Fighter): void {
  const s = vsOf(world);
  const v = surveyOf(world)!;
  const role = vsRoleOf(f);
  switch (j.kind) {
    case RingJob.Drag: {
      // Hooked: he now walks backwards pulling the case to the far side (the pull).
      j.aux = dragObstacle(world, s.cases[j.target]!);
      j.phase = 2;
      j.progress = 0;
      return;
    }
    case RingJob.Shutter: {
      // It never closes on a body: the actor waits at the lever until the opening is clear.
      if (bodyIn(world, j.target)) {
        j.progress = need(j.kind);
        return;
      }
      s.shutters[j.target] = true;
      closeSurface(world, j.target, v);
      m37Log(world, M37Event.ShutterClosed, j.target, f.id);
      endRing(world, j, true);
      return;
    }
    case RingJob.Harness: {
      const c = s.cases[j.target]!;
      const d = caseDef(world, c)!;
      if (!c.decoy && !writeVs(world, { kind: 'pickup', item: c.index }, role)) {
        endRing(world, j, false);
        return;
      }
      endRing(world, j, true);
      // The quick haul: the case goes along its faster exit on the rope (a carry job).
      c.exit = d.haul;
      c.carrier = f.id;
      s.jobs.push({ actor: f.id, target: j.target, phase: CarryPhase.Carry, progress: 0, leg: 0 });
      m37Log(world, M37Event.Harnessed, j.target, f.id);
      return;
    }
    case RingJob.Sleeve: {
      const c = s.cases[j.target]!;
      const field = Object.keys(decoyDesign(c.index)?.changes ?? {}).sort()[0] ?? '';
      if (writeVs(world, { kind: 'sleeve', decoy: c.index, field }, role))
        m37Log(world, M37Event.Sleeved, j.target, f.id);
      endRing(world, j, true);
      return;
    }
    default: {
      const g = v.market!.groups[j.target]!;
      if (writeVs(world, { kind: 'disrupt', group: g.group }, role)) {
        s.pause[j.target] = world.frame + DISRUPT_PAUSE;
        m37Log(world, M37Event.Disrupted, j.target, f.id);
      }
      endRing(world, j, true);
    }
  }
}

/**
 * One frame of the Hook Runner's pull: the case slides towards the far side of the tagged
 * obstacle at the hook's end and he walks backwards ahead of it. A hit stops it where it is
 * (no record change); the record's one downgrade is written when it arrives.
 */
function pullCase(world: World, j: RingJobRec, f: Fighter): void {
  const s = vsOf(world);
  const c = s.cases[j.target]!;
  const d = surveyOf(world)!.drags[j.aux];
  if (!d) {
    endRing(world, j, false);
    return;
  }
  const side = dragSide(c, d);
  const tx = fx(d.to.x);
  const tz = fx(d.to.z);
  c.x += Math.max(-PULL_SPEED, Math.min(PULL_SPEED, tx - c.x));
  c.z += Math.max(-PULL_SPEED, Math.min(PULL_SPEED, tz - c.z));
  f.x = c.x + side * HOOK_REACH;
  f.z = c.z;
  f.facing = side > 0 ? -1 : 1;
  j.progress += 1;
  if (c.x !== tx || c.z !== tz) return;
  // One downgrade of a genuine item (the record caps it); a decoy only moves.
  if (!c.decoy) writeVs(world, { kind: 'hook-drag', item: c.index }, vsRoleOf(f));
  m37Log(world, M37Event.Dragged, j.target, f.id);
  endRing(world, j, true);
}

/** Jobs worked on a case. */
const CASE_JOBS: readonly number[] = [RingJob.Drag, RingJob.Harness, RingJob.Sleeve];

const WARN: Record<number, number> = {
  [RingJob.Drag]: M37Event.DragWarn,
  [RingJob.Shutter]: M37Event.LeverWarn,
  [RingJob.Harness]: M37Event.HarnessWarn,
  [RingJob.Sleeve]: M37Event.SleeveWarn,
  [RingJob.Intimidate]: M37Event.IntimidateWarn,
};

/**
 * The enemy AI's hook: a ring actor with a job walks to its spot and stands through the warned
 * channel; an Equipment Guard without one keeps between a working carrier and the nearest hero.
 * True while the job (or the escort walk) holds the hostile.
 */
export function stepRingActor(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const s = world.m37;
  if (!s) return false;
  const j = s.ring.find((x) => x.actor === f.id);
  if (!j) return stepEscort(world, f, prof);
  f.threat = 0;
  if (j.phase === 0) {
    const spot = ringSpot(world, j, f);
    const there = walkTo(f, prof, spot.x, spot.z, SPOT_X, SPOT_Z);
    if (f.vx !== 0) f.facing = f.vx > 0 ? 1 : -1;
    if (!there) return true;
    j.phase = 1;
    j.progress = 0;
    m37Log(world, WARN[j.kind] ?? M37Event.None, j.target, f.id);
  }
  // He works facing the case he hooks, clips or sleeves.
  const c = CASE_JOBS.includes(j.kind) && j.phase === 1 ? s.cases[j.target] : undefined;
  if (c && c.x !== f.x) f.facing = c.x > f.x ? 1 : -1;
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  return true;
}

function stepEscort(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const s = vsOf(world);
  if (!roles(f).includes('escort') || vsReserve(world, f) || !standing(f)) return false;
  const job = s.jobs.find((j) => j.phase === CarryPhase.Carry || j.phase === CarryPhase.Pickup);
  const actor = job ? world.bodies.find((b) => b.id === job.actor) : undefined;
  if (!actor) return false;
  let hero: Fighter | undefined;
  let bestD = 0;
  for (const h of livingHeroes(world)) {
    const d = Math.abs(h.x - actor.x) + Math.abs(h.z - actor.z);
    if (!hero || d < bestD) {
      hero = h;
      bestD = d;
    }
  }
  if (!hero) return false;
  // Close to a hero she fights; otherwise she keeps between him and the carrier.
  if (Math.abs(hero.x - f.x) < fx(150) && Math.abs(hero.z - f.z) < fx(60)) return false;
  const side = hero.x >= actor.x ? 1 : -1;
  const x = actor.x + side * ESCORT_DX;
  if (Math.abs(x - f.x) <= fx(40) && Math.abs(actor.z - f.z) <= fx(30)) return false;
  walkTo(f, prof, x, actor.z, fx(20), fx(12));
  return true;
}

// --- shutters (§10.2) --------------------------------------------------------------------------

function closeSurface(world: World, i: number, v: SurveyRoomDef): void {
  const d = v.shutters[i]!;
  const id = SHUTTER_ID + i;
  if (world.environment.surfaces.some((x) => x.id === id)) return;
  world.environment.surfaces.push({
    id,
    x: fx(d.x),
    z: fx(d.z),
    hw: fx(d.hw),
    hd: fx(d.hd),
    h: fx(d.h),
    cracked: false,
    impacts: 0,
  });
}

function openSurface(world: World, i: number): void {
  const k = world.environment.surfaces.findIndex((x) => x.id === SHUTTER_ID + i);
  if (k >= 0) world.environment.surfaces.splice(k, 1);
}

/** Someone stands in the shutter's opening (it never closes on a body). */
function bodyIn(world: World, i: number): boolean {
  const d = surveyOf(world)!.shutters[i]!;
  return world.bodies.some(
    (b) =>
      !b.ko && Math.abs(b.x - fx(d.x)) <= fx(d.hw + 30) && Math.abs(b.z - fx(d.z)) <= fx(d.hd + 14),
  );
}

/** A hero reopens shutter `i` (the hold completed). */
export function openShutter(world: World, i: number, by: number): void {
  const s = vsOf(world);
  if (!s.shutters[i]) return;
  s.shutters[i] = false;
  openSurface(world, i);
  rest(world, RingJob.Shutter, i);
  m37Log(world, M37Event.ShutterOpened, i, by);
}

/** The closed shutter whose lever (or opening) is in reach of the hero, or -1. */
export function shutterInReach(world: World, f: Fighter): number {
  const s = world.m37;
  const v = surveyOf(world);
  if (!s || !v) return -1;
  return v.shutters.findIndex((d, i) => {
    if (!s.shutters[i]) return false;
    const atLever =
      Math.abs(fx(d.lever.x) - f.x) <= LEVER_X && Math.abs(fx(d.lever.z) - f.z) <= LEVER_Z;
    const beside =
      Math.abs(fx(d.x) - f.x) <= fx(d.hw) + LEVER_X &&
      Math.abs(fx(d.z) - f.z) <= fx(d.hd) + LEVER_Z;
    return atLever || beside;
  });
}

// --- the jib crane (§13) -----------------------------------------------------------------------

/** The crane control is in reach and can be worked (idle, cargo left). */
export function craneInReach(world: World, f: Fighter): boolean {
  const s = world.m37;
  const c = surveyOf(world)?.crane;
  if (!s?.crane || !c || s.crane.state !== CraneState.Rest || s.crane.cargo <= 0) return false;
  return Math.abs(fx(c.control.x) - f.x) <= LEVER_X && Math.abs(fx(c.control.z) - f.z) <= LEVER_Z;
}

/** The previewed next position (index into the crane's positions). */
export function cranePreview(world: World): number {
  const c = surveyOf(world)?.crane;
  const r = world.m37?.crane;
  if (!c || !r) return 0;
  return (r.pos + 1) % c.positions.length;
}

/** The control's hold completed: the crane swings to the previewed position. */
export function swingCrane(world: World, by: number): void {
  const r = vsOf(world).crane;
  if (!r || r.state !== CraneState.Rest) return;
  r.next = cranePreview(world);
  r.state = CraneState.Swing;
  r.timer = 0;
  m37Log(world, M37Event.CraneSwing, r.next, by);
}

function stepCrane(world: World): void {
  const r = vsOf(world).crane;
  const c = surveyOf(world)?.crane;
  if (!r || !c) return;
  if (r.state === CraneState.Rest) return;
  r.timer += 1;
  if (r.state === CraneState.Swing) {
    if (r.timer < F.swing) return;
    r.pos = r.next;
    r.timer = 0;
    // The rest position lowers nothing; anywhere else the cargo's landing ring is warned.
    if (r.pos === 0 || r.cargo <= 0) {
      r.state = CraneState.Rest;
      return;
    }
    r.state = CraneState.Warn;
    m37Log(world, M37Event.CraneWarn, r.pos);
    return;
  }
  if (r.timer < F.drop) return;
  const p = c.positions[r.pos]!;
  const radius = fx(c.radius);
  let hits = 0;
  // Only standing hostiles: never a hero, a person, a case, a body in custody or the boss.
  for (const t of [...world.bodies].sort((a, b) => a.id - b.id)) {
    if (!standing(t) || isBoss(world, t)) continue;
    if (Math.abs(t.x - fx(p.x)) > radius || Math.abs(t.z - fx(p.z)) > radius) continue;
    if (hazardStrike(world, t, fx(p.x), fx(p.z), c.damage, SHUTTER_ID + 0x80)) hits += 1;
  }
  r.cargo -= 1;
  r.state = CraneState.Rest;
  r.timer = 0;
  m37Log(world, M37Event.CraneDrop, r.pos, hits);
}

// --- the cable car (§13) -----------------------------------------------------------------------

/** The cable car waits at its platform, empty (a `cart` exit may be taken). */
export function cartReady(world: World): boolean {
  const r = world.m37?.cart;
  const c = surveyOf(world)?.cart;
  return !!r && !!c && r.state === CartState.Parked && r.load < 0 && r.x === fx(c.platform.x);
}

/** A carrier reached the platform and starts the loading channel. */
export function cartLoading(world: World, i: number, by: number): void {
  const r = vsOf(world).cart;
  if (!r) return;
  r.state = CartState.Loading;
  r.timer = 0;
  m37Log(world, M37Event.CartLoading, i, by);
}

/** The loading channel stopped: the cart is Parked again. */
export function cartStopped(world: World): void {
  const r = vsOf(world).cart;
  if (r && r.state === CartState.Loading) r.state = CartState.Parked;
}

/** The loading channel completed: the case is on the cart and the departure is warned. */
export function cartLoaded(world: World, i: number, by: number): void {
  const s = vsOf(world);
  const r = s.cart;
  if (!r) return;
  const c = s.cases[i]!;
  c.carrier = 0;
  c.cart = true;
  c.x = r.x;
  c.z = r.z;
  r.load = i;
  r.state = CartState.DepartureWarning;
  r.timer = 0;
  m37Log(world, M37Event.CartWarn, i, by);
}

function stepCart(world: World): void {
  const s = vsOf(world);
  const r = s.cart;
  const c = surveyOf(world)?.cart;
  if (!r || !c) return;
  const load = r.load >= 0 ? s.cases[r.load] : undefined;
  if (r.state === CartState.DepartureWarning) {
    r.timer += 1;
    if (r.timer >= F.warn) {
      r.state = CartState.Moving;
      r.timer = 0;
      m37Log(world, M37Event.CartMoving, r.load);
    }
  } else if (r.state === CartState.Moving) {
    const tx = fx(c.to.x);
    const tz = fx(c.to.z);
    const step = fx(c.speed);
    const dx = Math.max(-step, Math.min(step, tx - r.x));
    const dz = Math.max(-step, Math.min(step, tz - r.z));
    // Heroes standing on its marked boarding area ride along (optional; §13).
    for (const h of livingHeroes(world)) {
      if (h.y !== 0 || h.state === MoveState.Grabbed || h.state === MoveState.Restrained) continue;
      if (Math.abs(h.x - r.x) > fx(c.hw) || Math.abs(h.z - r.z) > fx(c.hd)) continue;
      h.x += dx;
      h.z += dz;
    }
    r.x += dx;
    r.z += dz;
    if (r.x === tx && r.z === tz) {
      r.state = CartState.DestinationLock;
      r.timer = 0;
    }
  } else if (r.state === CartState.DestinationLock) {
    r.timer += 1;
    if (r.timer >= F.lock) {
      // The fixed commit records the advance (a decoy just leaves); the cart stays Parked here.
      if (load) {
        if (load.decoy) writeVs(world, { kind: 'decoy-leave', decoy: load.index }, 'canon');
        else writeVs(world, { kind: 'advance', item: load.index }, 'canon');
        load.gone = true;
        load.cart = false;
      }
      m37Log(world, M37Event.CartLock, r.load);
      r.load = -1;
      r.state = CartState.Parked;
      r.timer = 0;
    }
  }
  if (load && load.cart) {
    load.x = r.x;
    load.z = r.z;
  }
}

// --- the market (§11) --------------------------------------------------------------------------

function hostileIn(world: World, zone: { x: number; z: number; hw: number; hd: number }): boolean {
  return world.bodies.some(
    (b) =>
      standing(b) &&
      Math.abs(b.x - fx(zone.x)) <= fx(zone.hw) &&
      Math.abs(b.z - fx(zone.z)) <= fx(zone.hd),
  );
}

function stepMarket(world: World): void {
  const s = vsOf(world);
  const m = surveyOf(world)?.market;
  if (!m) return;
  m.groups.forEach((g, gi) => {
    const rec = s.record.groups[g.group];
    if (!rec) return;
    if (rec.state === GroupState.Occupied) {
      // Only once the room's fight has begun (before it, nobody has made the zone safe).
      if ((world.encounter?.wave ?? -1) < 0) return;
      if (!s.people.some((p) => p.group === gi) || hostileIn(world, g.zone)) return;
      if (writeVs(world, { kind: 'evacuate', group: g.group }, 'canon'))
        m37Log(world, M37Event.Evacuating, gi);
      return;
    }
    if (rec.state !== GroupState.Evacuating) return;
    const mine = s.people.filter((p) => p.group === gi);
    if (world.frame >= (s.pause[gi] ?? 0)) {
      for (const p of mine) {
        const to = g.route[p.leg];
        if (!to) continue;
        p.x = toward(p.x, fx(to.x), PEOPLE_SPEED);
        p.z = toward(p.z, fx(to.z), PEOPLE_SPEED);
        if (p.x === fx(to.x) && p.z === fx(to.z)) p.leg += 1;
      }
    }
    if (mine.every((p) => p.leg >= g.route.length)) {
      if (writeVs(world, { kind: 'clear', group: g.group }, 'canon'))
        m37Log(world, M37Event.GroupCleared, gi);
      s.people = s.people.filter((p) => p.group !== gi);
    }
  });
  stepPan(world, s);
}

function toward(v: number, to: number, step: number): number {
  return v + Math.max(-step, Math.min(step, to - v));
}

/** Pan Yue guides the first evacuating group; after the handoff she collects the cases. */
function stepPan(world: World, s: M37State): void {
  const pan = s.pan;
  const m = surveyOf(world)?.market;
  if (!pan || !m) return;
  let to: { x: number; z: number } = { x: fx(m.pan.x), z: fx(m.pan.z) };
  pan.task = 0;
  pan.target = -1;
  const gi = m.groups.findIndex((g) => s.record.groups[g.group]?.state === GroupState.Evacuating);
  const lead =
    gi >= 0
      ? s.people.find((p) => p.group === gi && p.leg < m.groups[gi]!.route.length)
      : undefined;
  if (lead) {
    pan.task = 1;
    pan.target = gi;
    to = { x: lead.x - fx(50), z: lead.z };
  } else if (s.handed) {
    const i = s.cases.findIndex(
      (c) =>
        !c.decoy &&
        !c.reference &&
        s.record.items[c.index]?.custody === VsCustody.Council &&
        !c.gone,
    );
    if (i >= 0) {
      pan.task = 2;
      pan.target = i;
      to = { x: s.cases[i]!.x - fx(40), z: s.cases[i]!.z };
    }
  }
  pan.x = toward(pan.x, to.x, PAN_SPEED);
  pan.z = toward(pan.z, to.z, PAN_SPEED);
}

// --- Property Care (§17) -----------------------------------------------------------------------

function stepProperty(world: World): void {
  const s = vsOf(world);
  const v = surveyOf(world)!;
  for (const inc of world.shared?.incidents ?? []) {
    if (s.counted.includes(inc.cluster)) continue;
    const p = v.property.find((x) => x.cluster === inc.cluster);
    if (!p) continue;
    s.counted.push(inc.cluster);
    if (writeVs(world, { kind: 'property', ledger: p.ledger }, 'hero'))
      m37Log(world, M37Event.Property, p.ledger, inc.by);
  }
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame of the M37c systems (stepM37 calls it after the carriers). */
export function stepM37c(world: World, budget: number): void {
  const s = vsOf(world);
  s.ringRest = s.ringRest.filter((r) => world.frame < r.until);
  updateReserves(world, s);
  stepRing(world);
  offerRing(world, budget);
  stepCart(world);
  stepCrane(world);
  stepMarket(world);
  stepProperty(world);
}

/** What the renderer reads of the ring jobs: actor -> kind, phase and share done. */
export function ringPoses(
  world: World,
): Map<number, { kind: number; phase: number; share: number }> {
  const out = new Map<number, { kind: number; phase: number; share: number }>();
  for (const j of world.m37?.ring ?? [])
    out.set(j.actor, {
      kind: j.kind,
      phase: j.phase,
      share: Math.min(1, j.progress / need(j.kind)),
    });
  return out;
}
