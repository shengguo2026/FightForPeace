/**
 * M37b *The Vanishing Survey* evidence and custody (plan
 * docs/superpowers/plans/2026-12-23-m37b-vanishing-survey-evidence-and-custody.md, decisions
 * 1–5; review 28 checks 3–6, builder readings b and c), generic and data-driven (a room's
 * `survey`), proved in the Combat Lab before the salvage ring uses it (lesson W2):
 *
 * - **Survey cases** (§7, §34.2, §34.3): candidates of the M37a record on the floor. A hero
 *   never takes one in hand: Interact beside it opens its holds instead (lesson T3). The world
 *   only holds where a case is and who carries it; its evidence, custody, condition and
 *   advances are the record, written only through `applyVs`.
 * - **Inspect, Mark, Tag** (§8, §9): Inspect is interruptible without penalty and keeps its
 *   progress on the case; a completed inspection writes `inspect` and opens the two-choice
 *   confirm (Genuine or Decoy); the confirmed choice is a short mark, and the first valid mark
 *   is authoritative (heroes step in id order, so on one input frame the lower player index
 *   wins; the other is told the partner was first). Tag needs a Verified genuine case on the
 *   floor. Hold, toggle and reduced-input forms (`m37.form`, the M34 HoldForm).
 * - **The Decoy Carrier** (§9, §15.1): a hostile with `carries: survey-case` is offered a job
 *   within the pressure budget (one solo, two in co-op; never off screen, reacting or in
 *   custody): it walks to the case, channels a visible pickup, carries the case along its
 *   exit's path (the case's marker above it) and, if the exit asks for one, channels the warned
 *   Rough Transfer at the end (one downgrade). Interrupted, the case lands at its fixed
 *   safe-drop marker. It never fights.
 * - **Exits** (review 28 reading c): an `advance` exit writes `advance` and the case leaves the
 *   room (a decoy just leaves); a `relocate` exit moves it to its authored slot within the link
 *   and writes nothing counted. The next link's room places every advanced item in an authored
 *   slot from the record (never a wave); at the Incline an item arriving at count two sits in
 *   the Terminal Recovery Bay and is never carried out (§9).
 * - **The Council handoff** (§9): once the room is cleared, every tagged item is handed over.
 */
import { fx } from '../math/fixed';
import { ActionBit, DirBit } from '../input/bits';
import { type Fighter, type FrameInput, MoveState, type World } from '../world/types';
import type { EnemyProfile, SurveyCaseDef, SurveyExitDef, SurveyRoomDef } from '../combat/types';
import { inReaction } from '../combat/reactions';
import { nonCombatant } from '../combat/damage';
import { ENEMIES } from '../combat/roster';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { onScreen } from '../enemies/director';
import { Result } from '../enemies/encounter';
import { HoldKind } from '../objectives/state';
import { OBJECTIVE_REACH_X, OBJECTIVE_REACH_Z } from '../objectives/units';
import { HoldForm } from './m34state';
import {
  Evidence,
  MAX_ADVANCES,
  type TrayField,
  VANISHING_SURVEY,
  VS_FIELDS,
  VsCustody,
  type VsEvent,
  VsMark,
  type VsRecord,
  type VsTarget,
  applyVs,
  decoyDesign,
  referenceItem,
  trayFields,
} from '../objectives/vsledger';
import {
  CarryPhase,
  type SurveyCaseRec,
  type CarryJob,
  M37Event,
  MarkChoice,
  SurveyHold,
  RingJob,
  idleSurveyHold,
  m37Log,
  newM37,
} from './m37state';
import {
  VS_RING,
  busyActor,
  cartLoaded,
  cartLoading,
  cartReady,
  cartStopped,
  craneInReach,
  eventAllowed,
  eventStarted,
  openShutter,
  ringPoses,
  setupM37c,
  shutterInReach,
  stepM37c,
  swingCrane,
  vsReserve,
} from './m37c';
import { Sleeve, StationIncident, TABLET, VS_LINKS } from '../objectives/vsledger';
import { ivoFrame } from '../enemies/ivo';

/** M37d: the Station's link index (its platform and cage exits, §14). */
const STATION = VS_LINKS.indexOf('station');

/** The mission's hold frames and budgets (vanishingsurvey.yaml `holds`; plan decision 2). */
export const VS_HOLDS = VANISHING_SURVEY.holds ?? {
  inspect: 84,
  mark: 24,
  tag: 60,
  rest: 240,
  events: [1, 2],
};
/** A carrier stands this close to its spot (each axis) to work it. */
const SPOT_X = fx(16);
const SPOT_Z = fx(10);
/** A carrier walks to a case this close to pick it up. */
const PICK_X = fx(50);
const PICK_Z = fx(20);
/** Interact this close to an unrelated container says it is not a survey case. */
const CONTAINER_X = fx(90);
const CONTAINER_Z = fx(50);

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The room's survey data (or undefined). */
export function surveyOf(world: World): SurveyRoomDef | undefined {
  return arenaOf(world)?.survey;
}

/** The def of case `c` (a room case, or the slot an advanced item took). */
export function caseDef(world: World, c: SurveyCaseRec): SurveyCaseDef | undefined {
  const v = surveyOf(world);
  if (!v) return undefined;
  return c.def < v.cases.length ? v.cases[c.def] : v.slots[c.def - v.cases.length];
}

function exitOf(world: World, c: SurveyCaseRec): SurveyExitDef | undefined {
  return c.exit >= 0 ? surveyOf(world)?.exits[c.exit] : undefined;
}

// --- setup -----------------------------------------------------------------------------------

/**
 * The record a Lab room starts from (`preset`): what earlier links wrote, built the way the
 * ladder writes it (each counted advance from the item's own link onwards; an item arriving at
 * the Incline at count two is in the Bay).
 */
export function presetRecord(v: SurveyRoomDef, base: VsRecord): VsRecord {
  let r = base;
  for (const p of v.preset) {
    for (let i = 0; i < p.advances; i += 1) {
      for (const e of [
        { kind: 'pickup', item: p.item },
        { kind: 'advance', item: p.item },
      ] as VsEvent[]) {
        const out = applyVs(r, e, 'canon');
        // `pickup` is a carrier's change: the preset writes it as that carrier would.
        const res = out.ok ? out : applyVs(r, e, 'decoycarrier');
        if (res.ok) r = res.record;
      }
    }
  }
  return r;
}

function newCase(def: number, d: SurveyCaseDef, decoy: boolean, index: number): SurveyCaseRec {
  return {
    def,
    decoy,
    index,
    reference: d.reference,
    evidence: Evidence.Unknown,
    mark: VsMark.None,
    x: fx(d.x),
    z: fx(d.z),
    carrier: 0,
    gone: false,
    bay: false,
    exit: d.exit,
    inspect: 0,
    tag: 0,
    worker: 0,
    held: false,
    cart: false,
  };
}

/**
 * Arena setup: the M37 state with the record (M37d passes the run's; a Lab room starts from a
 * fresh one with its preset), the room's cases (an item carried out of this link earlier, or a
 * decoy that left, is not placed), then every item the record says arrived here from an
 * earlier link in an authored slot (never a wave), the Bay for one arriving at count two.
 */
export function setupM37(world: World, record?: VsRecord, form = HoldForm.Hold): void {
  const v = surveyOf(world);
  if (!v) return;
  const s = newM37(record ?? presetRecord(v, newM37().record));
  s.form = form;
  world.m37 = s;
  const r = s.record;
  const placed = new Set<number>();
  v.cases.forEach((d, i) => {
    if (d.kind === 'item' && !d.reference) {
      // An item a carrier already took out of this link, or one in Council custody, is not
      // here; neither is one the record moved on to a later link.
      const it = r.items[d.index];
      if (!it || it.custody === VsCustody.Council || it.history.includes(v.link)) return;
      if (it.history.length > 0 && it.link !== v.link) return;
      placed.add(d.index);
    }
    if (d.kind === 'decoy' && r.decoys[d.index]?.left) return;
    const c = newCase(i, d, d.kind === 'decoy', d.index);
    if (d.kind === 'item' && !d.reference) c.bay = !!r.items[d.index]?.bay && !!v.bay;
    // M37c: in Ivo's room the Tablet case is in his hands until Reinforced Inventory ends.
    if (d.kind === 'item' && d.index === TABLET && v.cradle) c.held = true;
    s.cases.push(c);
  });
  let slot = 0;
  r.items.forEach((it, index) => {
    if (placed.has(index) || it.link !== v.link || it.history.length === 0) return;
    if (it.custody === VsCustody.Council) return;
    const d = v.slots[slot];
    if (!d) return;
    const c = newCase(v.cases.length + slot, d, false, index);
    slot += 1;
    if (it.bay && v.bay) {
      c.bay = true;
      c.x = fx(v.bay.x);
      c.z = fx(v.bay.z);
    }
    s.cases.push(c);
  });
  setupM37c(world, s, v);
}

// --- the record --------------------------------------------------------------------------------

function target(c: SurveyCaseRec): VsTarget {
  return c.decoy ? { decoy: c.index } : { item: c.index };
}

/** A case's evidence state and mark (a reference copy's own, else the record's). */
export function caseEvidence(world: World, c: SurveyCaseRec): { evidence: number; mark: number } {
  if (c.reference) return { evidence: c.evidence, mark: c.mark };
  const r = world.m37!.record;
  const e = c.decoy ? r.decoys[c.index] : r.items[c.index];
  return { evidence: e?.evidence ?? Evidence.Unknown, mark: e?.mark ?? VsMark.None };
}

/** Is the case genuine (a reference copy is)? Only the record knows; never shown before the mark. */
function genuine(c: SurveyCaseRec): boolean {
  return !c.decoy;
}

/** Writes one record change made by `source` (false: the record refused it). */
export function writeVs(world: World, e: VsEvent, source: string): boolean {
  return write(world, e, source);
}

function write(world: World, e: VsEvent, source: string): boolean {
  const s = world.m37!;
  const out = applyVs(s.record, e, source);
  if (!out.ok) return false;
  s.record = out.record;
  return true;
}

/** The record custody of a genuine item (-1 for a decoy or a reference copy). */
function custody(world: World, c: SurveyCaseRec): number {
  if (c.decoy || c.reference) return -1;
  return world.m37!.record.items[c.index]?.custody ?? -1;
}

// --- hero holds --------------------------------------------------------------------------------

/** What a hero may start on this case now (SurveyHold), or None. */
function holdFor(world: World, f: Fighter, c: SurveyCaseRec): number {
  if (c.gone || c.carrier !== 0 || c.held || c.cart) return SurveyHold.None;
  // M37c: a sleeved decoy's sleeve comes off first (no repeat inspection, §15.2).
  if (c.decoy && !c.reference && world.m37!.record.decoys[c.index]?.sleeve === Sleeve.Sleeved)
    return SurveyHold.Unsleeve;
  const { evidence } = caseEvidence(world, c);
  if (evidence === Evidence.Unknown) return SurveyHold.Inspect;
  if (evidence === Evidence.Inspected) return SurveyHold.Choose;
  // A Verified genuine case on the floor takes the recovery tag (§9); a verified decoy is
  // noninteractive evidence scenery (§10.2).
  if (!genuine(c) || c.reference) return SurveyHold.None;
  const cu = custody(world, c);
  if (cu === VsCustody.Hostile || cu === VsCustody.Dropped) return SurveyHold.Tag;
  return SurveyHold.None;
}

/** M37d: what a hero may start on case `i` now (SurveyHold; the mission bot reads it). */
export function surveyHoldFor(world: World, f: Fighter, i: number): number {
  const c = world.m37?.cases[i];
  return c ? holdFor(world, f, c) : SurveyHold.None;
}

/** The nearest case in reach with a hold for this hero (index), or -1. */
export function caseInReach(world: World, f: Fighter): number {
  const s = world.m37;
  if (!s) return -1;
  let best = -1;
  let bestD = 0;
  s.cases.forEach((c, i) => {
    const dx = Math.abs(c.x - f.x);
    const dz = Math.abs(c.z - f.z);
    if (dx > OBJECTIVE_REACH_X || dz > OBJECTIVE_REACH_Z) return;
    if (holdFor(world, f, c) === SurveyHold.None) return;
    if (best < 0 || dx + dz < bestD) {
      best = i;
      bestD = dx + dz;
    }
  });
  return best;
}

/** HoldKind the hero would start here (HUD prompt), or HoldKind.None. */
export function m37Hint(world: World, f: Fighter): number {
  if (!world.m37 || f.team !== 'hero' || f.ko) return HoldKind.None;
  const i = caseInReach(world, f);
  if (i < 0)
    return shutterInReach(world, f) >= 0 || craneInReach(world, f)
      ? HoldKind.Operate
      : HoldKind.None;
  const h = holdFor(world, f, world.m37.cases[i]!);
  return h === SurveyHold.Inspect
    ? HoldKind.Inspect
    : h === SurveyHold.Tag
      ? HoldKind.Tag
      : h === SurveyHold.Unsleeve
        ? HoldKind.Unsleeve
        : HoldKind.Mark;
}

function enterChannel(f: Fighter, x: number): void {
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (x !== f.x) f.facing = x > f.x ? 1 : -1;
}

/**
 * Interact (neutral, empty hands or a tool in them) beside a case: its hold starts (Inspect,
 * the Mark confirm, or Tag); beside an unrelated container the hero is told it is not a
 * survey case. Returns true when the press was used here.
 */
export function m37Interact(world: World, f: Fighter): boolean {
  const s = world.m37;
  if (!s || f.team !== 'hero' || f.ko) return false;
  const i = caseInReach(world, f);
  if (i < 0) {
    // M37c: a closed shutter's lever (or its opening) and the crane's tagged control.
    const sh = shutterInReach(world, f);
    const crane = sh < 0 && craneInReach(world, f);
    if (sh >= 0 || crane) {
      s.hold[f.slot] = {
        kind: sh >= 0 ? SurveyHold.Lever : SurveyHold.Crane,
        target: Math.max(0, sh),
        choice: MarkChoice.None,
        progress: 0,
        since: world.frame,
      };
      enterChannel(f, f.x);
      return true;
    }
    const v = surveyOf(world)!;
    const near = v.containers.findIndex(
      (k) => Math.abs(fx(k.x) - f.x) <= CONTAINER_X && Math.abs(fx(k.z) - f.z) <= CONTAINER_Z,
    );
    if (near < 0) return false;
    m37Log(world, M37Event.NotACase, near, f.id);
    return true;
  }
  const c = s.cases[i]!;
  if (c.worker !== 0 && c.worker !== f.id) {
    m37Log(world, M37Event.Busy, i, f.id);
    return true;
  }
  const kind = holdFor(world, f, c);
  s.hold[f.slot] = {
    kind,
    target: i,
    choice: MarkChoice.None,
    progress: 0,
    since: world.frame,
  };
  c.worker = f.id;
  enterChannel(f, c.x);
  if (kind === SurveyHold.Inspect) m37Log(world, M37Event.InspectStart, i, f.id);
  return true;
}

/** The hero's Channel belongs to a survey hold. */
export function m37Holding(world: World, f: Fighter): boolean {
  return (world.m37?.hold[f.slot]?.kind ?? SurveyHold.None) !== SurveyHold.None;
}

function stopHold(world: World, f: Fighter): void {
  const s = world.m37!;
  const h = s.hold[f.slot]!;
  const c = caseHold(h.kind) ? s.cases[h.target] : undefined;
  if (c && c.worker === f.id) c.worker = 0;
  s.hold[f.slot] = idleSurveyHold();
  if (f.state === MoveState.Channel) {
    f.state = MoveState.Idle;
    f.stateFrame = 0;
  }
}

/** Holds on a case (the others work a shutter or the crane). */
function caseHold(kind: number): boolean {
  return kind !== SurveyHold.Lever && kind !== SurveyHold.Crane;
}

/** M37c: one frame of the shutter lever or the crane control. */
function stepOperate(world: World, f: Fighter, released: boolean): void {
  const s = world.m37!;
  const h = s.hold[f.slot]!;
  if (released) return stopHold(world, f);
  if (h.kind === SurveyHold.Lever && !s.shutters[h.target]) return stopHold(world, f);
  if (h.kind === SurveyHold.Crane && !craneInReach(world, f)) return stopHold(world, f);
  h.progress += 1;
  if (h.progress < VS_RING.frames.lever) return;
  if (h.kind === SurveyHold.Lever) openShutter(world, h.target, f.id);
  else swingCrane(world, f.id);
  return stopHold(world, f);
}

/** One frame of a survey hold for the holding hero. */
export function stepM37Hold(world: World, f: Fighter, input: FrameInput): void {
  const s = world.m37!;
  const h = s.hold[f.slot]!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  if (!caseHold(h.kind)) {
    const held = (input.held & ActionBit.Interact) !== 0;
    const pressed = (input.pressed & ActionBit.Interact) !== 0;
    const released =
      s.form === HoldForm.Hold
        ? !held
        : s.form === HoldForm.Toggle
          ? pressed && world.frame > h.since
          : false;
    return stepOperate(world, f, released);
  }
  const c = s.cases[h.target];
  if (!c || c.gone || c.carrier !== 0 || c.held || c.cart) return stopHold(world, f);
  const held = (input.held & ActionBit.Interact) !== 0;
  const pressed = (input.pressed & ActionBit.Interact) !== 0;
  const released =
    s.form === HoldForm.Hold
      ? !held
      : s.form === HoldForm.Toggle
        ? pressed && world.frame > h.since
        : false;
  const i = h.target;
  switch (h.kind) {
    case SurveyHold.Inspect: {
      if (released) {
        m37Log(world, M37Event.InspectPaused, i, f.id);
        return stopHold(world, f);
      }
      if (caseEvidence(world, c).evidence !== Evidence.Unknown) return stopHold(world, f);
      c.inspect += 1;
      if (c.inspect < VS_HOLDS.inspect) return;
      if (c.reference) c.evidence = Evidence.Inspected;
      else if (!write(world, { kind: 'inspect', target: target(c) }, 'hero'))
        return stopHold(world, f);
      m37Log(world, M37Event.Inspected, i, f.id);
      // The two-choice confirm follows at once (the hero may also leave and come back).
      h.kind = SurveyHold.Choose;
      h.choice = MarkChoice.None;
      h.since = world.frame;
      return;
    }
    case SurveyHold.Choose: {
      if (caseEvidence(world, c).evidence === Evidence.Verified) {
        m37Log(world, M37Event.MarkTaken, i, f.id);
        return stopHold(world, f);
      }
      const cancel =
        (input.pressed & (ActionBit.Guard | ActionBit.Jump | ActionBit.Attack)) !== 0 ||
        (input.dirPressed & (DirBit.up | DirBit.down)) !== 0;
      if (cancel) return stopHold(world, f);
      if (input.dirPressed & DirBit.left) h.choice = MarkChoice.Genuine;
      if (input.dirPressed & DirBit.right) h.choice = MarkChoice.Decoy;
      if (pressed && world.frame > h.since && h.choice !== MarkChoice.None) {
        h.kind = SurveyHold.Mark;
        h.progress = 0;
        f.stateFrame = 0;
      }
      return;
    }
    case SurveyHold.Mark: {
      h.progress += 1;
      if (h.progress < VS_HOLDS.mark) return;
      const as = h.choice === MarkChoice.Genuine ? 'genuine' : 'decoy';
      const right = (as === 'genuine') === genuine(c);
      if (c.reference) {
        if (c.evidence !== Evidence.Inspected) {
          m37Log(world, M37Event.MarkTaken, i, f.id);
          return stopHold(world, f);
        }
        c.evidence = Evidence.Verified;
        c.mark = as === 'genuine' ? VsMark.Genuine : VsMark.Decoy;
      } else if (!write(world, { kind: 'mark', target: target(c), as }, 'hero')) {
        m37Log(world, M37Event.MarkTaken, i, f.id);
        return stopHold(world, f);
      }
      m37Log(world, right ? M37Event.MarkCorrect : M37Event.MarkWrong, i, f.id);
      return stopHold(world, f);
    }
    case SurveyHold.Unsleeve: {
      if (released) return stopHold(world, f);
      if (s.record.decoys[c.index]?.sleeve !== Sleeve.Sleeved) return stopHold(world, f);
      h.progress += 1;
      if (h.progress < VS_RING.frames.unsleeve) return;
      if (write(world, { kind: 'unsleeve', decoy: c.index }, 'hero'))
        m37Log(world, M37Event.Unsleeved, i, f.id);
      return stopHold(world, f);
    }
    case SurveyHold.Tag: {
      if (released) return stopHold(world, f);
      const cu = custody(world, c);
      if (cu !== VsCustody.Hostile && cu !== VsCustody.Dropped) return stopHold(world, f);
      c.tag += 1;
      if (c.tag < VS_HOLDS.tag) return;
      if (write(world, { kind: 'tag', item: c.index, owner: f.slot }, 'hero'))
        m37Log(world, M37Event.Tagged, i, f.id);
      return stopHold(world, f);
    }
    default:
      return stopHold(world, f);
  }
}

// --- carriers ----------------------------------------------------------------------------------

/** The base kit id of an enemy (variants share it). */
/** How far behind the Case Rigger his hauled case slides (the rope). */
export const HAUL_ROPE = fx(170);

/** The Case Rigger hauls on the rope (the case is not in his hands). */
export function hauls(f: Fighter): boolean {
  return vsRoleOf(f) === 'caserigger';
}

export function vsRoleOf(f: Fighter): string {
  const k = ENEMIES[f.hero];
  return k?.art ?? k?.id ?? '';
}

/** A hostile still in the fight (standing, not surrendered, not a story body). */
export function standing(f: Fighter): boolean {
  return (
    f.team === 'enemy' &&
    !f.ko &&
    !nonCombatant(f) &&
    f.state !== MoveState.Surrender &&
    f.state !== MoveState.Flee
  );
}

const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

/** May a carrier take this case to its exit now (the record allows the change at the exit)? */
function carriable(world: World, c: SurveyCaseRec): boolean {
  if (c.gone || c.carrier !== 0 || c.bay || c.reference || c.held || c.cart) return false;
  const ex = exitOf(world, c);
  if (!ex) return false;
  // M37c: the cable car takes a case only while it waits empty at its platform (§13).
  if (ex.kind === 'cart' && !cartReady(world)) return false;
  const r = world.m37!.record;
  if (c.decoy) {
    const d = r.decoys[c.index];
    // Unverified decoys may leave; a verified one is noninteractive scenery (§10.2).
    return !!d && !d.left && d.evidence !== Evidence.Verified;
  }
  const it = r.items[c.index];
  if (!it || !VANISHING_SURVEY.items[c.index]?.carriable) return false;
  if (it.custody !== VsCustody.Hostile && it.custody !== VsCustody.Dropped) return false;
  if (ex.kind === 'relocate' || ex.kind === 'onward') return true;
  // M37d: at the Station a carrier makes for the upper platform or the lift cage, once (§14).
  if (ex.kind === 'platform' || ex.kind === 'cage')
    return it.link === STATION && it.station === StationIncident.None;
  return !!VANISHING_SURVEY.links[it.link]?.exit && !it.bay && it.history.length < MAX_ADVANCES;
}

function resting(world: World, i: number): boolean {
  return world.m37!.rest.some((r) => r.target === i && world.frame < r.until);
}

/** May this hostile be offered a carrier job now? */
function freeCarrier(world: World, f: Fighter): boolean {
  const p = profileOf(f);
  if (!p || p.carries !== 'survey-case' || !standing(f)) return false;
  // M37c: the Case Rigger carries only what her harness clipped.
  if (p.vs?.includes('harness')) return false;
  if (!WORKING.includes(f.state) || inReaction(f)) return false;
  if (busyActor(world, f) || vsReserve(world, f)) return false;
  return onScreen(world, f);
}

/** Pressure events allowed at once (§15.3, §20: one solo, two staggered in co-op). */
export function surveyBudget(world: World): number {
  return VS_HOLDS.events[livingHeroes(world).length >= 2 ? 1 : 0] ?? 1;
}

function offerJobs(world: World): void {
  const s = world.m37!;
  s.rest = s.rest.filter((r) => world.frame < r.until);
  s.cases.forEach((c, i) => {
    // M37c: carrier and ring jobs share the budget; a co-op second event is staggered.
    if (!eventAllowed(world, surveyBudget(world))) return;
    if (!carriable(world, c) || resting(world, i) || c.worker !== 0) return;
    if (
      s.jobs.some((j) => j.target === i) ||
      s.ring.some(
        (j) => j.target === i && j.kind !== RingJob.Shutter && j.kind !== RingJob.Intimidate,
      )
    )
      return;
    let best: Fighter | null = null;
    let bestD = 0;
    for (const f of world.bodies) {
      if (!freeCarrier(world, f)) continue;
      const d = Math.abs(f.x - c.x) + Math.abs(f.z - c.z);
      if (!best || d < bestD || (d === bestD && f.id < best.id)) {
        best = f;
        bestD = d;
      }
    }
    if (!best) return;
    s.jobs.push({ actor: best.id, target: i, phase: CarryPhase.Approach, progress: 0, leg: 0 });
    eventStarted(world);
  });
}

/** The record source for a safe drop: the hero whose hit stopped it, else a fixed event. */
function dropSource(world: World, f: Fighter | undefined): string {
  const by = f ? world.bodies.find((b) => b.id === f.lastHitBy) : undefined;
  return by?.team === 'hero' ? 'hero' : 'canon';
}

/**
 * A job ends without its effect; a carried case is set down at the carrier's feet, where she
 * was stopped (Guo 2026-12-23: it went back to where it was picked up). Its drop marker is
 * used only when the carrier is gone.
 */
function stopJob(world: World, j: CarryJob): void {
  const s = world.m37!;
  s.jobs.splice(s.jobs.indexOf(j), 1);
  s.rest.push({ target: j.target, until: world.frame + VS_HOLDS.rest });
  if (j.phase === CarryPhase.Load) cartStopped(world);
  const c = s.cases[j.target]!;
  if (c.carrier === 0) return;
  const f = world.bodies.find((b) => b.id === c.carrier);
  c.carrier = 0;
  const d = caseDef(world, c);
  if (f && !hauls(f)) {
    c.x = f.x;
    c.z = f.z;
  } else if (!f && d) {
    c.x = fx(d.drop.x);
    c.z = fx(d.drop.z);
  }
  if (!c.decoy) write(world, { kind: 'drop', item: c.index }, dropSource(world, f));
  m37Log(world, M37Event.Dropped, j.target, f?.id ?? 0);
}

/** The carry reached its exit: an advance leaves the room, a relocation sets the case down. */
function exitCarry(world: World, j: CarryJob, f: Fighter): void {
  const s = world.m37!;
  const c = s.cases[j.target]!;
  const ex = exitOf(world, c)!;
  const role = vsRoleOf(f);
  s.jobs.splice(s.jobs.indexOf(j), 1);
  c.carrier = 0;
  if (ex.kind === 'advance') {
    if (c.decoy) write(world, { kind: 'decoy-leave', decoy: c.index }, role);
    else write(world, { kind: 'advance', item: c.index }, role);
    c.gone = true;
    m37Log(world, c.decoy ? M37Event.DecoyLeft : M37Event.Advanced, j.target, f.id);
    return;
  }
  // M37d: on to the link's next room (a within-link relocation: no advance, §9).
  if (ex.kind === 'onward') {
    if (c.decoy) write(world, { kind: 'decoy-leave', decoy: c.index }, role);
    else write(world, { kind: 'relocate', item: c.index }, role);
    c.gone = true;
    m37Log(world, c.decoy ? M37Event.DecoyLeft : M37Event.Onward, j.target, f.id);
    return;
  }
  // M37d: the Station's upper platform or lift cage: one incident, the case waits there (§14).
  if (ex.kind === 'platform' || ex.kind === 'cage') {
    const end = ex.path[ex.path.length - 1]!;
    if (!c.decoy)
      write(
        world,
        {
          kind: 'station-incident',
          item: c.index,
          incident: ex.kind === 'cage' ? 'lift-cage' : 'transfer',
        },
        role,
      );
    c.x = fx(end.x);
    c.z = fx(end.z);
    c.exit = -1;
    m37Log(
      world,
      ex.kind === 'cage' ? M37Event.LiftCaged : M37Event.StationTransfer,
      j.target,
      f.id,
    );
    return;
  }
  if (!c.decoy) write(world, { kind: 'relocate', item: c.index }, role);
  const to = ex.to ?? ex.path[ex.path.length - 1]!;
  c.x = fx(to.x);
  c.z = fx(to.z);
  // It waits at its new slot; a carry from there takes the relocation's next exit.
  c.exit = ex.then;
  s.rest.push({ target: j.target, until: world.frame + VS_HOLDS.rest });
  m37Log(world, M37Event.Relocated, j.target, f.id);
}

function stepJobs(world: World): void {
  const s = world.m37!;
  for (const j of [...s.jobs]) {
    const f = world.bodies.find((b) => b.id === j.actor);
    const c = s.cases[j.target]!;
    if (!f || !standing(f) || !WORKING.includes(f.state) || inReaction(f)) {
      stopJob(world, j);
      continue;
    }
    if (j.phase === CarryPhase.Approach || j.phase === CarryPhase.Pickup) {
      // The case may have changed (a hero began working on it, or it was verified).
      if (c.worker !== 0 || !carriable(world, c)) {
        stopJob(world, j);
        continue;
      }
    }
    if (
      j.phase === CarryPhase.Carry ||
      j.phase === CarryPhase.Rough ||
      j.phase === CarryPhase.Load
    ) {
      // The Case Rigger hauls the clipped case on his rope: it slides on the floor behind him.
      c.x = f.x - (hauls(f) ? f.facing * HAUL_ROPE : 0);
      c.z = f.z;
    }
    if (j.phase === CarryPhase.Load) {
      j.progress += 1;
      if (j.progress < VS_RING.frames.load) continue;
      s.jobs.splice(s.jobs.indexOf(j), 1);
      cartLoaded(world, j.target, f.id);
      continue;
    }
    if (j.phase === CarryPhase.Pickup) {
      j.progress += 1;
      if (j.progress < (surveyOf(world)?.pickup ?? 90)) continue;
      if (!c.decoy && !write(world, { kind: 'pickup', item: c.index }, vsRoleOf(f))) {
        stopJob(world, j);
        continue;
      }
      c.carrier = f.id;
      j.phase = CarryPhase.Carry;
      j.progress = 0;
      j.leg = 0;
      m37Log(world, M37Event.PickedUp, j.target, f.id);
      continue;
    }
    if (j.phase === CarryPhase.Rough) {
      j.progress += 1;
      if (j.progress < (exitOf(world, c)?.rough ?? 0)) continue;
      // The warned Rough Transfer completed: one downgrade (§9; the record caps it).
      if (!c.decoy) write(world, { kind: 'rough-transfer', item: c.index }, vsRoleOf(f));
      m37Log(world, M37Event.Rough, j.target, f.id);
      exitCarry(world, j, f);
    }
  }
}

/** A carrier faces the way she walks (Guo 2026-12-23: she walked backwards, facing the hero). */
function faceWalk(f: Fighter): void {
  if (f.vx !== 0) f.facing = f.vx > 0 ? 1 : -1;
}

/**
 * The enemy AI's hook: a Decoy Carrier with a job walks to the case, stands through the pickup
 * and the Rough Transfer, and carries the case along its exit's path. True while the job holds
 * the hostile.
 */
export function stepSurveyCarrier(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const s = world.m37;
  if (!s) return false;
  const j = s.jobs.find((x) => x.actor === f.id);
  if (!j) return false;
  const c = s.cases[j.target]!;
  f.threat = 0;
  if (j.phase === CarryPhase.Approach) {
    const there = walkTo(f, prof, c.x, c.z + fx(10), PICK_X, PICK_Z);
    faceWalk(f);
    if (there) {
      j.phase = CarryPhase.Pickup;
      j.progress = 0;
      f.vx = 0;
      f.vz = 0;
      f.state = MoveState.Idle;
      face(f, c.x);
      m37Log(world, M37Event.PickupStart, j.target, f.id);
    }
    return true;
  }
  if (j.phase === CarryPhase.Carry) {
    const ex = exitOf(world, c)!;
    const p = ex.path[j.leg]!;
    const there = walkTo(f, prof, fx(p.x), fx(p.z), SPOT_X, SPOT_Z);
    faceWalk(f);
    if (!there) return true;
    if (j.leg + 1 < ex.path.length) {
      j.leg += 1;
      return true;
    }
    f.vx = 0;
    f.vz = 0;
    f.state = MoveState.Idle;
    // M37c: at the cable car's platform she channels the loading (§13).
    if (ex.kind === 'cart') {
      j.phase = CarryPhase.Load;
      j.progress = 0;
      cartLoading(world, j.target, f.id);
      return true;
    }
    // Only the Decoy Carrier performs the Rough Transfer (§15.1).
    if (ex.rough > 0 && !profileOf(f)?.vs?.includes('harness')) {
      j.phase = CarryPhase.Rough;
      j.progress = 0;
      m37Log(world, M37Event.RoughWarn, j.target, f.id);
      return true;
    }
    exitCarry(world, j, f);
    return true;
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  return true;
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame (after the encounter step): hold interruptions, carrier jobs, the handoff. */
export function stepM37(world: World): void {
  const s = world.m37;
  if (!s) return;
  // A hold ended by a hit or a knockdown pauses (inspection keeps its progress, §8).
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    const h = s.hold[f.slot];
    if (!h || h.kind === SurveyHold.None) continue;
    if (f.state === MoveState.Channel && !f.ko) continue;
    if (h.kind === SurveyHold.Inspect) m37Log(world, M37Event.InspectPaused, h.target, f.id);
    const c = s.cases[h.target];
    if (c && c.worker === f.id) c.worker = 0;
    s.hold[f.slot] = idleSurveyHold();
  }
  stepJobs(world);
  offerJobs(world);
  // M37c: the ring's jobs, the caps, the machinery, the market and Property Care.
  stepM37c(world, surveyBudget(world));
  if (s.ivo) ivoFrame(world);
  // The Council handoff at the room's safe transition (§9; Pan Yue walks in from M37c).
  if (!s.handed && world.encounter?.result === Result.Cleared) {
    s.handed = true;
    s.cases.forEach((c, i) => {
      if (c.decoy || c.reference || custody(world, c) !== VsCustody.Tagged) return;
      if (write(world, { kind: 'handoff', item: c.index }, 'canon'))
        m37Log(world, M37Event.Handoff, i);
    });
  }
}

/** The carrier the room's carried case `i` hangs from (0: none). */
export function carrierOf(world: World, i: number): number {
  return world.m37?.cases[i]?.carrier ?? 0;
}

// --- the Evidence Tray (§8, review 28 check 5) ---------------------------------------------------

/** What the shell of a candidate is (the carrier sheets draw compact or long; §34.3). */
export function caseShell(c: { decoy: boolean; index: number }): string {
  const item = c.decoy
    ? VANISHING_SURVEY.items.find((x) => x.id === decoyDesign(c.index)?.imitates)
    : VANISHING_SURVEY.items[c.index];
  return item?.shell ?? 'compact';
}

/** One candidate as the Evidence Tray lists it. */
export interface TrayEntry {
  /** Index into `m37.cases`. */
  case: number;
  /** The candidate's record id (`case.sensor-a`, `decoy.yard-1`); never shown before its mark. */
  id: string;
  /** The item it is compared against (the reference picture and the serial, drawn by the game). */
  reference: string;
  serial: string;
  evidence: number;
  mark: number;
  /** After the mark: was it genuine? (undefined before). */
  genuine?: boolean;
  /** The six fields once inspected (none before). */
  fields: TrayField[];
  /** Genuine items after the mark: custody, condition and counted advances. */
  custody?: number;
  condition?: number;
  advances?: number;
  carried: boolean;
  gone: boolean;
  bay: boolean;
}

/** Every candidate in the room as the Evidence Tray shows it, in room order. */
export function surveyTray(world: World): TrayEntry[] {
  const s = world.m37;
  if (!s) return [];
  return s.cases.map((c, i) => {
    const t = target(c);
    const ev = caseEvidence(world, c);
    const ref = VANISHING_SURVEY.items[referenceItem(t)];
    const fields = c.reference
      ? ev.evidence === Evidence.Unknown
        ? []
        : VS_FIELDS.map((f) => ({
            field: f,
            value: ref!.evidence[f]!,
            matches: true,
            sleeved: false,
          }))
      : trayFields(s.record, t);
    const verified = ev.evidence === Evidence.Verified;
    const it = !c.decoy && !c.reference ? s.record.items[c.index] : undefined;
    return {
      case: i,
      id: c.decoy
        ? (VANISHING_SURVEY.decoys[c.index]?.id ?? '')
        : (VANISHING_SURVEY.items[c.index]?.id ?? ''),
      reference: ref?.id ?? '',
      serial: ref?.evidence.serial ?? '',
      evidence: ev.evidence,
      mark: ev.mark,
      ...(verified ? { genuine: !c.decoy } : {}),
      fields,
      ...(verified && it
        ? { custody: it.custody, condition: it.condition, advances: it.history.length }
        : {}),
      carried: c.carrier !== 0,
      gone: c.gone,
      bay: c.bay,
    };
  });
}

// --- the renderer's view -------------------------------------------------------------------------

/** What the sprite picker reads of a frame's survey holds and carriers. */
export interface M37Poses {
  /** Hero fighter id -> the hold (SurveyHold) and its share done (0–1). */
  holds: ReadonlyMap<number, { kind: number; share: number }>;
  /** Carrier id -> the job phase, its share done and the shell it carries. */
  carriers: ReadonlyMap<number, { phase: number; share: number; shell: string }>;
  /** M37c: ring actor -> its job (RingJob), phase (1 the warned channel) and share done. */
  ring: ReadonlyMap<number, { kind: number; phase: number; share: number }>;
  /** M37c: Ivo's lift attempt (LiftPhase) and steps done, in his room. */
  lift?: { lift: number; step: number };
}

export function m37Poses(world: World): M37Poses | null {
  const s = world.m37;
  if (!s) return null;
  const holds = new Map<number, { kind: number; share: number }>();
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    const h = s.hold[f.slot];
    if (!h || h.kind === SurveyHold.None) continue;
    const c = s.cases[h.target];
    const share =
      h.kind === SurveyHold.Inspect
        ? (c?.inspect ?? 0) / VS_HOLDS.inspect
        : h.kind === SurveyHold.Tag
          ? (c?.tag ?? 0) / VS_HOLDS.tag
          : h.kind === SurveyHold.Mark
            ? h.progress / VS_HOLDS.mark
            : h.kind === SurveyHold.Unsleeve
              ? h.progress / VS_RING.frames.unsleeve
              : h.kind === SurveyHold.Lever || h.kind === SurveyHold.Crane
                ? h.progress / VS_RING.frames.lever
                : 0;
    holds.set(f.id, { kind: h.kind, share: Math.min(1, share) });
  }
  const carriers = new Map<number, { phase: number; share: number; shell: string }>();
  for (const j of s.jobs) {
    const c = s.cases[j.target]!;
    const need =
      j.phase === CarryPhase.Pickup
        ? (surveyOf(world)?.pickup ?? 90)
        : j.phase === CarryPhase.Rough
          ? (exitOf(world, c)?.rough ?? 1)
          : j.phase === CarryPhase.Load
            ? VS_RING.frames.load
            : 1;
    carriers.set(j.actor, {
      phase: j.phase,
      share: Math.min(1, j.progress / Math.max(1, need)),
      shell: caseShell(c),
    });
  }
  const lift = s.ivo ? { lift: s.ivo.lift, step: s.ivo.step } : undefined;
  return { holds, carriers, ring: ringPoses(world), lift };
}
