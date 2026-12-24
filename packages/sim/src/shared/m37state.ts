/**
 * M37b *The Vanishing Survey* evidence and custody state (plan
 * docs/superpowers/plans/2026-12-23-m37b-vanishing-survey-evidence-and-custody.md, decisions
 * 1–5): the mission record as the room writes it, the survey cases on the floor, the heroes'
 * Inspect, Mark and Tag holds and the Decoy Carriers' jobs. A world that uses none of it has no
 * `m37` field and encodes exactly as before, so every golden replay keeps its hash (lesson P2).
 *
 * This module imports only the M37a record (pure data), so it is always initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import { type VsRecord, newVsRecord, packVsRecord } from '../objectives/vsledger';

/** What a hero's survey hold is doing. Numbers are encoded; never renumber. */
export const SurveyHold = {
  None: 0,
  /** Inspecting a case (§8): interruptible, no penalty, progress kept on the case. */
  Inspect: 1,
  /** The two-choice confirm after an inspection (Genuine or Decoy). */
  Choose: 2,
  /** The short mark after a confirmed choice; the first valid mark is authoritative. */
  Mark: 3,
  /** Pressing the recovery tag on a Verified genuine case on the floor (§9). */
  Tag: 4,
  /** M37c: peeling the Manifest Forger's sleeve off an Unknown decoy (§15.2). */
  Unsleeve: 5,
  /** M37c: reopening a closed service shutter at its lever or beside it (§10.2). */
  Lever: 6,
  /** M37c: the jib crane's tagged control (§13): it swings to the previewed position. */
  Crane: 7,
} as const;

/** The mark a hero chose (SurveyHold.Choose). Numbers are encoded; never renumber. */
export const MarkChoice = { None: -1, Genuine: 0, Decoy: 1 } as const;

/** A Decoy Carrier's job phase (plan decision 4). Numbers are encoded; never renumber. */
export const CarryPhase = {
  /** Walking to the case. */
  Approach: 0,
  /** The visible pickup channel. */
  Pickup: 1,
  /** Walking the exit's path with the case. */
  Carry: 2,
  /** The warned Rough Transfer at the path's end. */
  Rough: 3,
  /** M37c: the visible loading channel at the cable car's platform (§13). */
  Load: 4,
} as const;

/** M37c: a salvage-ring objective job (plan decisions 1–2). Numbers are encoded. */
export const RingJob = {
  /** Hook Runner: the warned drag of a case across a tagged obstacle. */
  Drag: 1,
  /** Hook Runner: a service shutter's lever. */
  Shutter: 2,
  /** Case Rigger: the quick-haul harness (one opportunity). */
  Harness: 3,
  /** Manifest Forger: the counterfeit sleeve (one opportunity). */
  Sleeve: 4,
  /** A marked intimidation or route block at a market group. */
  Intimidate: 5,
} as const;

/** M37c: the cable car's states (§13). Numbers are encoded; never renumber. */
export const CartState = {
  Parked: 0,
  Loading: 1,
  DepartureWarning: 2,
  Moving: 3,
  DestinationLock: 4,
} as const;

/** M37c: the jib crane's states (§13). */
export const CraneState = { Rest: 0, Swing: 1, Warn: 2 } as const;

/** M37c: Ivo's *The Last Cable* (§18.3). Numbers are encoded; never renumber. */
export const LiftPhase = {
  None: 0,
  /** Walking to the next step's point (gate, platform, cage). */
  Walk: 1,
  /** The warned step at its point. */
  Step: 2,
  /** The safety brake: he walks back into the arena. */
  Brake: 3,
  /** Interrupted (a short stagger) or braked: Final Appraisal follows. */
  Done: 4,
} as const;

/** M37 events for the Lab, captions, sounds and tests (the last one is kept). Never renumber. */
export const M37Event = {
  None: 0,
  InspectStart: 1,
  InspectPaused: 2,
  Inspected: 3,
  MarkCorrect: 4,
  /** A wrong mark: corrective feedback, the true class verified, one debit (§8). */
  MarkWrong: 5,
  /** The partner's mark came first (a: case, b: the hero). */
  MarkTaken: 6,
  Tagged: 7,
  Handoff: 8,
  PickupStart: 9,
  PickedUp: 10,
  /** An interrupted carry: the case at its fixed safe-drop marker (§9). */
  Dropped: 11,
  RoughWarn: 12,
  Rough: 13,
  Advanced: 14,
  Relocated: 15,
  DecoyLeft: 16,
  /** Interact beside an unrelated container (§7: not a survey case). */
  NotACase: 17,
  /** A hero tried to take a case in hand (§34.2: heroes never carry one). */
  NoCarry: 18,
  /** Interact beside a candidate another hero is working on. */
  Busy: 19,
  // --- M37c (a: the target, b: the actor) ---
  DragWarn: 20,
  Dragged: 21,
  LeverWarn: 22,
  ShutterClosed: 23,
  ShutterOpened: 24,
  HarnessWarn: 25,
  Harnessed: 26,
  SleeveWarn: 27,
  Sleeved: 28,
  Unsleeved: 29,
  IntimidateWarn: 30,
  Disrupted: 31,
  Evacuating: 32,
  GroupCleared: 33,
  CartLoading: 34,
  CartWarn: 35,
  CartMoving: 36,
  CartLock: 37,
  CraneSwing: 38,
  CraneWarn: 39,
  CraneDrop: 40,
  Property: 41,
  /** A ring job stopped by a hit or a changed target (a: its RingJob kind). */
  RingStopped: 42,
  TabletCradle: 43,
  LiftWarn: 44,
  LiftStep: 45,
  LiftStagger: 46,
  LiftBrake: 47,
  Captured: 48,
  // --- M37d (a: the case, b: the carrier) ---
  /** Carried on to the link's next room (a within-link relocation, §9). */
  Onward: 49,
  /** A Station Transfer Incident at the upper platform (§14.1). */
  StationTransfer: 50,
  /** Secured in Lift Cage (§14.2). */
  LiftCaged: 51,
} as const;

/** One survey case on the floor (a candidate of the record, or a reference copy). */
export interface SurveyCaseRec {
  /** Index into the room's `survey.cases`, then its `slots` (cases.length + slot). */
  def: number;
  /** 0: a genuine item, 1: a decoy; `index` into the record's items or decoys. */
  decoy: boolean;
  index: number;
  /** The Depot exercise's reference copy: its evidence lives here, never in the record. */
  reference: boolean;
  /** Reference copies only: Evidence and VsMark. */
  evidence: number;
  mark: number;
  x: number;
  z: number;
  /** The Decoy Carrier holding it (fighter id, 0: none). */
  carrier: number;
  /** Carried out of the room (an advance or a decoy leaving). */
  gone: boolean;
  /** Locked in the Terminal Recovery Bay (it may not be carried out, §9). */
  bay: boolean;
  /** The exit a carrier takes it to now (index into the room's exits, -1: none). */
  exit: number;
  /** Frames of inspection done (kept when interrupted, §8). */
  inspect: number;
  /** Frames of the tag done. */
  tag: number;
  /** The hero working on it now (fighter id, 0: none). */
  worker: number;
  /** M37c: in Ivo's hands (the Tablet case of Reinforced Inventory, §18.1). */
  held: boolean;
  /** M37c: loaded on the cable car (§13). */
  cart: boolean;
}

/** M37c: a ring role's objective job. */
export interface RingJobRec {
  actor: number;
  kind: number;
  /** A case, a shutter or a market group (index), by kind. */
  target: number;
  /** 0: walking to its spot, 1: the warned channel, 2: the Hook Runner's pull. */
  phase: number;
  progress: number;
  /** The frame it was offered (co-op events are staggered). */
  since: number;
  /** The pull's tagged obstacle (index into the room's drags), -1 otherwise. */
  aux: number;
}

export interface VsCartRec {
  state: number;
  timer: number;
  x: number;
  z: number;
  /** The case on it (index into cases, -1: none). */
  load: number;
}

export interface CraneRec {
  state: number;
  /** The position it is at (index into the crane's positions) and the one it swings to. */
  pos: number;
  next: number;
  timer: number;
  cargo: number;
}

/** One market person (story actor, no body; §11, §34.5). */
export interface VsPersonRec {
  /** Index into the room's market groups and the group's people. */
  group: number;
  who: number;
  x: number;
  z: number;
  /** The route point walked to next (route.length: off the terraces). */
  leg: number;
}

export interface PanRec {
  x: number;
  z: number;
  /** 0 waiting, 1 guiding a group, 2 collecting the handed cases. */
  task: number;
  target: number;
}

export interface IvoRec {
  /** The Tablet case went to its cradle. */
  cradle: boolean;
  lift: number;
  /** Steps done (0–3) and the current step's frames. */
  step: number;
  timer: number;
  captured: boolean;
}

export interface SurveyHoldRec {
  kind: number;
  /** Index into `cases` (-1: none). */
  target: number;
  /** MarkChoice while choosing or marking. */
  choice: number;
  /** Frames of the current mark. */
  progress: number;
  since: number;
}

export interface CarryJob {
  actor: number;
  /** Index into `cases`. */
  target: number;
  phase: number;
  progress: number;
  /** The exit path point it walks to next. */
  leg: number;
}

export interface M37Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M37State {
  /** The mission record as this room writes it (M37d mirrors it into the run). */
  record: VsRecord;
  cases: SurveyCaseRec[];
  /** Per player slot. */
  hold: SurveyHoldRec[];
  jobs: CarryJob[];
  /** Cases resting after a stopped job, and the frame each may be offered again. */
  rest: { target: number; until: number }[];
  /** The tagged items were handed to the Council (the room's safe transition). */
  handed: boolean;
  /** Hold form (M34 HoldForm: hold, toggle, reduced). */
  form: number;
  log: M37Log;
  // --- M37c ---
  ring: RingJobRec[];
  /** Ring targets resting after a job (kind, target, until). */
  ringRest: { kind: number; target: number; until: number }[];
  /** The specialists' sequential opportunities: actors that had theirs, the neutral gap. */
  spent: number[];
  gapUntil: number;
  /** The frame the last objective pressure event was offered (co-op stagger). */
  lastEvent: number;
  /** §15.3: hostiles held in reserve (fighter ids). */
  reserves: number[];
  shutters: boolean[];
  cart: VsCartRec | null;
  crane: CraneRec | null;
  people: VsPersonRec[];
  /** Frame until each market group's people stand still after a Disruption. */
  pause: number[];
  pan: PanRec | null;
  /** Property clusters already written to their ledger (§17: one cluster counts once). */
  counted: number[];
  ivo: IvoRec | null;
}

export function idleSurveyHold(): SurveyHoldRec {
  return { kind: SurveyHold.None, target: -1, choice: MarkChoice.None, progress: 0, since: 0 };
}

export function newM37(record: VsRecord = newVsRecord()): M37State {
  return {
    record,
    cases: [],
    hold: [idleSurveyHold(), idleSurveyHold()],
    jobs: [],
    rest: [],
    handed: false,
    form: 0,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
    ring: [],
    ringRest: [],
    spent: [],
    gapUntil: 0,
    lastEvent: -100000,
    reserves: [],
    shutters: [],
    cart: null,
    crane: null,
    people: [],
    pause: [],
    pan: null,
    counted: [],
    ivo: null,
  };
}

export function m37Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m37) world.m37.log = { kind, frame: world.frame, a, b };
}

/** Appends the M37 state to the canonical encoding (nothing when absent). */
export function encodeM37(w: ByteWriter, world: World): void {
  const s = world.m37;
  if (!s) return;
  w.u8(0xb7);
  const r = packVsRecord(s.record);
  for (const list of [r.items, r.decoys, r.groups, r.property]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(r.ivo);
  w.u32(s.cases.length);
  for (const c of s.cases) {
    for (const v of [c.def, c.index, c.evidence, c.mark, c.x, c.z, c.carrier, c.exit, c.inspect])
      w.i32(v);
    w.i32(c.tag);
    w.i32(c.worker);
    w.u8(
      (c.decoy ? 1 : 0) |
        (c.reference ? 2 : 0) |
        (c.gone ? 4 : 0) |
        (c.bay ? 8 : 0) |
        (c.held ? 16 : 0) |
        (c.cart ? 32 : 0),
    );
  }
  for (const h of s.hold)
    for (const v of [h.kind, h.target, h.choice, h.progress, h.since]) w.i32(v);
  w.u32(s.jobs.length);
  for (const j of s.jobs) for (const v of [j.actor, j.target, j.phase, j.progress, j.leg]) w.i32(v);
  w.u32(s.rest.length);
  for (const r2 of s.rest) {
    w.i32(r2.target);
    w.i32(r2.until);
  }
  w.u8(s.handed ? 1 : 0);
  w.u8(s.form);
  w.u8(s.log.kind);
  for (const v of [s.log.frame, s.log.a, s.log.b]) w.i32(v);
  encodeM37c(w, s);
}

/** M37c: the ring, machinery, market and Ivo state. */
function encodeM37c(w: ByteWriter, s: M37State): void {
  w.u32(s.ring.length);
  for (const j of s.ring)
    for (const v of [j.actor, j.kind, j.target, j.phase, j.progress, j.since, j.aux]) w.i32(v);
  w.u32(s.ringRest.length);
  for (const r of s.ringRest) for (const v of [r.kind, r.target, r.until]) w.i32(v);
  for (const list of [s.spent, s.reserves, s.pause, s.counted]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(s.gapUntil);
  w.i32(s.lastEvent);
  w.u32(s.shutters.length);
  for (const c of s.shutters) w.u8(c ? 1 : 0);
  w.u8(s.cart ? 1 : 0);
  if (s.cart)
    for (const v of [s.cart.state, s.cart.timer, s.cart.x, s.cart.z, s.cart.load]) w.i32(v);
  w.u8(s.crane ? 1 : 0);
  if (s.crane)
    for (const v of [s.crane.state, s.crane.pos, s.crane.next, s.crane.timer, s.crane.cargo])
      w.i32(v);
  w.u32(s.people.length);
  for (const p of s.people) for (const v of [p.group, p.who, p.x, p.z, p.leg]) w.i32(v);
  w.u8(s.pan ? 1 : 0);
  if (s.pan) for (const v of [s.pan.x, s.pan.z, s.pan.task, s.pan.target]) w.i32(v);
  w.u8(s.ivo ? 1 : 0);
  if (s.ivo) {
    for (const v of [s.ivo.lift, s.ivo.step, s.ivo.timer]) w.i32(v);
    w.u8((s.ivo.cradle ? 1 : 0) | (s.ivo.captured ? 2 : 0));
  }
}
