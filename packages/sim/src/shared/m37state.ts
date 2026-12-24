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
    w.u8((c.decoy ? 1 : 0) | (c.reference ? 2 : 0) | (c.gone ? 4 : 0) | (c.bay ? 8 : 0));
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
}
