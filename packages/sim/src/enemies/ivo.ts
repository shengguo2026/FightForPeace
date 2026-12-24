/**
 * M37c Ivo Serrin, the Fence Broker (The Vanishing Survey spec §18, §34.4; plan
 * docs/superpowers/plans/2026-12-23-m37c-vanishing-survey-ring-machinery-and-ivo.md, decision 7;
 * review 28 check 11). His four phases, gear, strikes, throws, Resolve, Stagger Breaks and live
 * custody are the shared boss rules (packages/data/enemies/ivo.yaml); this module adds what only
 * his fight has, in the room's M37 state (`m37.ivo`):
 *
 * - **The Tablet case** (Reinforced Inventory): he holds the genuine Tablet case (a survey case
 *   in his hands, never on the floor); its Guard is the gear. Once the phase ends the case is set
 *   in its protected cradle, where heroes inspect, mark and tag it.
 * - **The disarm and the Pry Bar** (Appraiser's Counter, Final Appraisal): the warned disarm
 *   (`safeDisarm`) comes up only against a hero holding a weapon; unarmed, he walks to a Salvage
 *   Pry Bar on the floor once no hero's reservation holds it (§34.4: only a Pry Bar).
 * - **The Last Cable** (§18.3): three warned steps (gate, platform, cage), each `escape` (source
 *   `ivo`, Escape Pressure +1). A hit before the cage closes is a short punishable stagger; the
 *   cage reached throws the safety brake and he walks back into the arena. Either way Final
 *   Appraisal follows (the phase's `require: lift`); he never retries.
 * - **Custody**: the live custody pipeline; once he is out of the fight the record's `capture`
 *   is written (source `hero`).
 */
import { fx } from '../math/fixed';
import { type Fighter, ItemState, MoveState, type World } from '../world/types';
import type { ActionDef, EnemyProfile } from '../combat/types';
import { WEAPONS } from '../combat/armory';
import { claim, heldItem } from '../combat/held';
import { enter, interrupt } from '../combat/reactions';
import { CustodyState, custodyRecord } from '../shared/m33state';
import { LiftPhase, M37Event, type IvoRec, m37Log } from '../shared/m37state';
import { VS_RING } from '../shared/m37c';
import { surveyOf, vsRoleOf, writeVs } from '../shared/m37';
import { gearBroken } from '../shared/fighters';
import { walkTo } from './ai';
import { profileOf } from './data';

/** M37c candidates (frames at 60 Hz). */
export const IVO = {
  /** Frames of each warned lift step at its point. */
  step: 60,
  /** He reaches for a Pry Bar on the floor within this distance. */
  reach: fx(40),
  /** The phase of *The Last Cable* (index into his phases). */
  liftPhase: 2,
} as const;

/** A fresh record (setupM37c gives one to a room with a cradle or a lift). */
export function newIvo(): IvoRec {
  return { cradle: false, lift: LiftPhase.None, step: 0, timer: 0, captured: false };
}

function ivoRec(world: World): IvoRec | undefined {
  return world.m37?.ivo ?? undefined;
}

/** Is this fighter Ivo (his kit or a variant of it)? */
export function isIvo(f: Fighter): boolean {
  return f.team === 'enemy' && vsRoleOf(f) === 'ivo';
}

function bossIvo(world: World, f: Fighter): boolean {
  return world.encounter?.boss?.id === f.id && isIvo(f) && !!ivoRec(world);
}

/** The lift is resolved (interrupted or braked): *The Last Cable* may end (phase `require`). */
export function liftResolved(world: World): boolean {
  return ivoRec(world)?.lift === LiftPhase.Done;
}

// --- every frame -------------------------------------------------------------------------------

/** The Tablet's cradle, the lift's end and the capture (stepM37 calls it). */
export function ivoFrame(world: World): void {
  const r = ivoRec(world);
  const s = world.m37;
  if (!r || !s) return;
  const b = world.encounter?.boss;
  const f = world.bodies.find((x) => isIvo(x));
  if (!f) return;
  const bossNow = !!b && b.id === f.id;
  // Reinforced Inventory ended (or he is out of the fight): the Tablet goes to its cradle.
  if (!r.cradle && (!bossNow || b!.phase >= 1)) {
    const v = surveyOf(world);
    const c = s.cases.find((x) => x.held);
    if (c && v?.cradle) {
      c.held = false;
      c.x = fx(v.cradle.x);
      c.z = fx(v.cradle.z);
      r.cradle = true;
      m37Log(world, M37Event.TabletCradle, s.cases.indexOf(c), f.id);
    }
  }
  // The Tablet case's Guard broke: Reinforced Inventory ends at once, whatever his Health
  // (Guo 2026-12-24: he kept fighting with a broken case until the Health line).
  const caseBroken = b?.phase === 0 && gearBroken(f) && !b.pending && b.shift === 0;
  // The lift resolved: Final Appraisal follows at once (whatever his Health).
  const liftDone =
    b?.phase === IVO.liftPhase && r.lift === LiftPhase.Done && !b.pending && b.shift === 0;
  if (bossNow && (caseBroken || liftDone)) {
    b!.pending = true;
    b!.pendingSince = world.frame;
  }
  const c = custodyRecord(world, f.id);
  if (!r.captured && c && c.state !== CustodyState.Combatant) {
    r.captured = true;
    if (writeVs(world, { kind: 'capture' }, 'hero')) m37Log(world, M37Event.Captured, 0, f.id);
  }
}

// --- the hit hook ------------------------------------------------------------------------------

/**
 * A hero's hit during *The Last Cable* before the cage closes: the attempt ends in a short
 * punishable stagger (bossHit calls it; true when it handled the hit).
 */
export function ivoHit(world: World, t: Fighter): boolean {
  const r = ivoRec(world);
  const b = world.encounter?.boss;
  if (!r || !b || b.id !== t.id || b.phase !== IVO.liftPhase) return false;
  if (r.lift !== LiftPhase.Walk && r.lift !== LiftPhase.Step) return false;
  r.lift = LiftPhase.Done;
  r.timer = 0;
  interrupt(t);
  enter(t, MoveState.Hitstun, VS_RING.frames.stagger);
  t.vx = 0;
  t.vz = 0;
  m37Log(world, M37Event.LiftStagger, r.step, t.id);
  return true;
}

// --- his step ----------------------------------------------------------------------------------

const POINTS = ['gate', 'platform', 'cage'] as const;

/**
 * One actionable frame of Ivo before his defense planning and attacks: the lift sequence, the
 * Pry Bar pickup and steering the disarm. True while he is busy with one of them.
 */
export function stepIvo(
  world: World,
  f: Fighter,
  prof: EnemyProfile,
  target: Fighter | undefined,
): boolean {
  const b = world.encounter?.boss;
  const r = ivoRec(world);
  if (!b || !r || !bossIvo(world, f) || b.pending || b.shift > 0 || b.stagger > 0) return false;
  if (b.phase === IVO.liftPhase) return stepLift(world, f, prof, r);
  if (b.phase === 0) return false;
  // Unarmed: a Pry Bar on the floor once nobody's reservation holds it (never another tool).
  if (f.item === 0) {
    const bar = world.items.find(
      (i) =>
        i.state === ItemState.Ground &&
        WEAPONS[i.def]?.id === 'salvage-pry-bar' &&
        (i.reserveFor === 0 || world.frame >= i.reserveUntil),
    );
    if (bar) {
      const there = walkTo(f, prof, bar.x, bar.z, IVO.reach, fx(14));
      if (there) claim(world, f, bar);
      return true;
    }
  }
  // The warned disarm only against a hero holding a weapon (ivoSkips keeps it out otherwise).
  if (target && heldItem(world, target)) steer(world, f, 'ivo-disarm');
  return false;
}

function stepLift(world: World, f: Fighter, prof: EnemyProfile, r: IvoRec): boolean {
  const lift = surveyOf(world)?.lift;
  if (!lift || r.lift === LiftPhase.Done) {
    if (!lift) r.lift = LiftPhase.Done;
    return false;
  }
  f.threat = 0;
  if (r.lift === LiftPhase.None) {
    r.lift = LiftPhase.Walk;
    r.timer = 0;
    m37Log(world, M37Event.LiftWarn, r.step, f.id);
  }
  if (r.lift === LiftPhase.Walk) {
    const p = lift[POINTS[r.step]!];
    if (walkTo(f, prof, fx(p.x), fx(p.z), fx(14), fx(10))) {
      r.lift = LiftPhase.Step;
      r.timer = 0;
      quiet(f);
    }
    return true;
  }
  if (r.lift === LiftPhase.Step) {
    quiet(f);
    r.timer += 1;
    if (r.timer < IVO.step) return true;
    writeVs(world, { kind: 'escape' }, 'ivo');
    r.step += 1;
    r.timer = 0;
    m37Log(world, M37Event.LiftStep, r.step, f.id);
    if (r.step >= POINTS.length) {
      // The cage reached: the safety brake, and he walks back into the arena (§18.3).
      r.lift = LiftPhase.Brake;
      m37Log(world, M37Event.LiftBrake, r.step, f.id);
    } else {
      r.lift = LiftPhase.Walk;
      m37Log(world, M37Event.LiftWarn, r.step, f.id);
    }
    return true;
  }
  // Brake: back to the arena, then Final Appraisal.
  if (walkTo(f, prof, fx(lift.back.x), fx(lift.back.z), fx(14), fx(10))) {
    r.lift = LiftPhase.Done;
    quiet(f);
  }
  return true;
}

function quiet(f: Fighter): void {
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
}

/** The slot of `action` comes up next in his rotation (the director still decides). */
function steer(world: World, f: Fighter, action: string): void {
  const b = world.encounter!.boss!;
  const list = profileOf(f)?.boss?.phases[b.phase]?.attacks ?? [];
  const slot = list.findIndex((a) => a.action === action);
  if (slot < 0 || f.threat > 0) return;
  if (world.frame < (f.readyAt[slot % 8] ?? 0)) return;
  f.aiStep = slot;
}

/** Slots that do not apply to Ivo now (attackSkipped): the disarm without a held weapon. */
export function ivoSkips(world: World, f: Fighter, a: ActionDef): boolean {
  if (!a.tags.includes('safeDisarm') || !isIvo(f)) return false;
  const t = world.bodies.find((x) => x.id === f.targetId);
  return !t || !heldItem(world, t);
}
