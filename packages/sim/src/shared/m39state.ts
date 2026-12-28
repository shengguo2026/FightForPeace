/**
 * M39b Stage 7 *The Hidden Ledger* evidence, witnesses and Wenshou state (plan
 * docs/superpowers/plans/2026-12-27-m39b-stage7-evidence-witnesses-and-wenshou.md; spec §5, §6,
 * §8, §9, §12; review 32 checks 3 to 6): the room's copy of the M39a record (written only through
 * `applyHl`), the anchor a `core` refusal restores, the heroes' holds, the witness groups on
 * their routes, the cleanup crew's warned jobs, Wenshou and Tomas's handover. A world that uses
 * none of it has no `m39` field and encodes exactly as before, so every golden replay keeps its
 * hash (lesson P2).
 *
 * This module imports only the M39a record (pure data), so it is always initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import {
  type HlEvent,
  type HlRecord,
  type HlRefusal,
  applyHl,
  copyHlRecord,
  newHlRecord,
} from '../objectives/hlledger';

/** What a hero's Stage 7 hold is doing. Numbers are encoded; never renumber. */
export const HlHold = {
  None: 0,
  /** Searching an Unlocated record's spot (writes `identify`). */
  Search: 1,
  /** The safe review (spec §5): untimed, no choice to guess; Interact confirms. */
  Review: 2,
  /** Stabilizing and sealing the record after its review (writes `stabilize`). */
  Stabilize: 3,
  /** Closing it in the Council transfer case (writes `secure`). */
  Secure: 4,
  /** Opening a witness group's route at its control (writes `route-authorize`). */
  Authorize: 5,
  /** Choosing Wenshou's effect at its marked point (Left and Right, Interact confirms). */
  Choose: 6,
  /** M39c: the Strategy Index's archive-lift handshake at its panel (the manual route once
   *  corrupted); progress is kept between holds. */
  Handshake: 7,
  /** M39c: presenting the Council's authenticated order to Kong Rui (Forum security). */
  Order: 8,
  /** M39c: the manual reset of a freight control a Disabler paused (a lift or a cart). */
  Reset: 9,
  /** M39c: a cart's tagged redirect at its dispatch control. */
  Redirect: 10,
  /** M39d: aligning an authentication node with the records in custody (progress on the node). */
  Node: 11,
} as const;

/** A cleanup-crew job. Numbers are encoded; never renumber. */
export const HlJob = {
  /** Archive Suppressor: the warned erasure of a record (an `erasures` entry). */
  Erasure: 1,
  /** Erasure Specialist (Extreme, Ultimate): speeds up one working erasure. */
  Accelerate: 2,
  /** Witness Grabber: tampering with a group's route control (`route-action`). */
  Route: 3,
  /** Technology Disabler: the signal box against Wenshou's active effect (`robot-suppress`). */
  Suppress: 4,
  /** M39c Technology Disabler: pausing an eligible freight control (a lift or a cart). */
  Freight: 5,
  /** M39c Technology Disabler: changing a temporary barrier's state (once). */
  Barrier: 6,
  /** M39c Counter-Intelligence Captain (Ultimate): the one coordination command. */
  Command: 7,
  /** M39c Archive Suppressor: the warned corruption of the Strategy Index handshake. */
  Corrupt: 8,
  /** M39d any crew role: the warned reset of an authentication node's progress (`node-incident`). */
  Node: 9,
} as const;

/** M39c: Forum security on the floor. Numbers are encoded; never renumber. */
export const GuardMode = {
  /** At the post (neutral by default). */
  Post: 0,
  /** Walking to its spot after the order. */
  Going: 1,
  /** Withdrawn out of the wing. */
  Withdrawn: 2,
  /** Standing aside with open hands (surrendered, never in custody). */
  Surrendered: 3,
  /** Holding an evacuation door for the Council. */
  Assisting: 4,
} as const;
/** M39c: Forum security's answers (the data's order). */
export const ForumAnswer = { Withdraw: 0, Surrender: 1, Assist: 2 } as const;

/** M39c: a pallet lift's cycle. Numbers are encoded; never renumber. */
export const LiftMode = { Down: 0, Rising: 1, Up: 2, Lowering: 3 } as const;

/** A witness group on the floor. Numbers are encoded; never renumber. */
export const WitnessMode = {
  /** Waiting in its shelter. */
  Sheltered: 0,
  /** Walking its route (Protected Transfer). */
  Walking: 1,
  /** Waiting for a moment while its route changes (the authored alternate or the emergency exit). */
  Rerouting: 2,
  /** With the Wayfarer and Council at the handoff (Council Safe). */
  Safe: 3,
} as const;

/** Wenshou on the floor (the allocation's state is the record's). Numbers are encoded. */
export const WenshouMode = {
  /** At its dock. */
  Docked: 0,
  /** Driving to the marked point (the approach). */
  Approach: 1,
  /** Running its effect at the marked point. */
  Active: 2,
  /** Driving back to the dock (after a disruption, its effect's end or a suppression). */
  Return: 3,
} as const;

/** Tomas's handover at the Forward Office (spec §12). Numbers are encoded; never renumber. */
export const TomasStep = {
  /** At the table, before a hero comes to it. */
  Waiting: 0,
  /** Handing over the annex, the abandonment copy, the routing fragment and the metadata. */
  Handover: 1,
  /** Signing the custody record. */
  Signing: 2,
  /** Walking out in documented protective custody with the Council officer. */
  Escort: 3,
  /** Gone through the door. */
  Gone: 4,
} as const;

/** M39b events for the Lab, captions, sounds and tests (the last one is kept). Never renumber. */
export const M39Event = {
  None: 0,
  /** A record change was written (a: the HlEvent kind's index in HL_KINDS, b: its target). */
  Write: 1,
  /** A record change was refused (a: the kind's index, b: the HL_REFUSALS index). */
  Refused: 2,
  JobStart: 3,
  JobStopped: 4,
  /** An erasure was refused at Essential Core: the room restored its anchor (a: the ledger). */
  Restored: 5,
  /** A group's route changed (a: the group, b: its new route 1 or 2). */
  Rerouted: 6,
  /** Wenshou's request was refused (a: the HL_REFUSALS index). */
  RobotRefused: 7,
  /** Interference paused a hostile job (a: the job kind). */
  Paused: 8,
  /** A hero is told the partner already works this (a: the record or group). */
  Busy: 9,
  TomasStep: 10,
  /** M39c: Forum security got the Council's order (a: guards). */
  Ordered: 11,
  /** M39c: the Strategy Index handshake (a: 1 done, 2 corrupted to the manual route). */
  Handshake: 12,
  /** M39c: the Captain's coordination command completed (a: actor). */
  Command: 13,
  /** M39c: a freight control was paused (a: 0 lift, 1 cart; b: its index). */
  FreightPaused: 14,
  /** M39c: a temporary barrier changed (a: its index, b: 1 up, 0 down). */
  BarrierChanged: 15,
  /** M39c: a cart took its tagged redirect (a: its index, b: 1 redirect, 0 track). */
  Redirected: 16,
  /** M39c: a hero reset a paused freight control (a: 0 lift, 1 cart; b: its index). */
  Reset: 17,
  /** M39d: an authentication node aligned (a: the node). */
  NodeDone: 18,
  /** M39d: a crew member reset a node's progress (a: the node, b: the actor). */
  NodeReset: 19,
  /** M39d: the three keys aligned: the reveal begins (the Compact, the three names). */
  Reveal: 20,
  /** M39d: an emitter lane's warning, its firing and a hero it struck (a: the emitter, b: hero). */
  LaneWarn: 21,
  LaneFire: 22,
  LaneHit: 23,
  /** M39d: Silas began, finished or was stopped in suppressing Wenshou's effect (a: 0, 1, 2). */
  SilasSuppress: 24,
  /** M39d: a Last Redaction step warned, completed, or the sequence was stopped (a: the step). */
  PurgeWarn: 25,
  PurgeStep: 26,
  PurgeStopped: 27,
  /** M39d: all three steps: the supplemental archive's emergency isolation. */
  Isolation: 28,
  /** M39d: Silas in live custody; his confirmation of Rhea's authority. */
  SilasCaptured: 29,
  /** M39d: a line of Tomas's statement (a: the line). */
  Statement: 30,
} as const;

/** M39d: Silas's Last Redaction at the purge console. Numbers are encoded; never renumber. */
export const PurgeMode = {
  /** Not begun (before *Last Redaction*). */
  None: 0,
  /** Walking to the console. */
  Walk: 1,
  /** Working a step at the console (the warned channel). */
  Step: 2,
  /** Resolved: stopped by a hit, or all three steps completed. Never retried. */
  Done: 3,
} as const;

/** M39d: an emitter lane. Numbers are encoded; never renumber. */
export const LaneMode = { Off: 0, Warn: 1, Active: 2 } as const;

/** M39d: Tomas's statement after the proof. Numbers are encoded; never renumber. */
export const StatementStep = { None: 0, Walking: 1, Speaking: 2, Done: 3 } as const;

/** The record's change kinds in a fixed order (the log names them by index). */
export const HL_KINDS: readonly HlEvent['kind'][] = [
  'identify',
  'erasure-start',
  'erasure-interrupt',
  'erasure-complete',
  'stabilize',
  'secure',
  'authenticate',
  'node-incident',
  'route-authorize',
  'route-action',
  'transfer',
  'council-safe',
  'property',
  'robot-request',
  'robot-disrupt',
  'robot-activate',
  'robot-end',
  'robot-suppress',
  'gate',
  'branch-step',
  'branch-skip',
  'purge-step',
  'capture',
  'custody',
  'fled',
];

/** The record's refusals in a fixed order (the log names them by index). */
export const HL_REFUSALS: readonly HlRefusal[] = [
  'source',
  'unknown',
  'ledger-state',
  'core',
  'not-secured',
  'authenticated',
  'not-authenticated',
  'group-state',
  'safe',
  'extracted',
  'robot-state',
  'not-applicable',
  'gate',
  'branch-done',
  'branch-skip',
  'purge-done',
  'captured',
  'count',
];

export interface HlHoldRec {
  kind: number;
  /** The record (Search to Secure), the group (Authorize) or the effect index (Choose). */
  target: number;
  progress: number;
  /** Frame the hold began (a toggle press on that frame does not end it). */
  since: number;
}

export interface HlJobRec {
  /** The crew member doing it (fighter id). */
  actor: number;
  kind: number;
  /** The erasure entry, the group, or -1 (a suppression). */
  target: number;
  /** Frames worked (0 while walking to the spot); an Accelerate job's target is the erasure. */
  progress: number;
  working: boolean;
  /** Wenshou's interference holds it (paused, never cancelled). */
  paused: boolean;
}

export interface WitnessRec {
  /** Fixed-point position. */
  x: number;
  z: number;
  mode: number;
  /** The route it walks (0 primary, 1 alternate, 2 emergency) and the next point on it. */
  route: number;
  point: number;
  since: number;
  facing: number;
}

export interface WenshouRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  /** No retry before this frame (the cooldown after a disruption). */
  readyAt: number;
  /** The id of the cover panel it raised (0: none). */
  cover: number;
  /** The hostile job its interference pauses (actor id, 0: none yet). */
  paused: number;
  facing: number;
}

export interface TomasRec {
  x: number;
  z: number;
  step: number;
  since: number;
}

/** M39c: a Forum guard (or Kong Rui, the last one): never a body. */
export interface GuardRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  facing: number;
}

/** M39c: a pallet lift. */
export interface LiftRec {
  mode: number;
  since: number;
  paused: boolean;
  /** The cover surface it raised (0: none). */
  cover: number;
}

/** M39c: an automatic freight cart. */
export interface FreightCartRec {
  x: number;
  z: number;
  /** 0 its track, 1 its tagged redirect; the point it drives to and the direction (1, -1). */
  route: number;
  point: number;
  dir: number;
  /** The redirect to take at its next return to the start (a hero's call). */
  want: number;
  paused: boolean;
  /** Stopped this frame because someone stood in its path (never harmed). */
  held: boolean;
  facing: number;
}

/** M39c: a temporary barrier. */
export interface BarrierRec {
  up: boolean;
  /** A Disabler changed it already (once only, spec §10). */
  changed: boolean;
  /** Its surface id while up (0: none). */
  surface: number;
}

/** M39c: the Strategy Index handshake. */
export interface IndexRec {
  progress: number;
  /** Completed corruption forced the longer manual route (and its time debit). */
  manual: boolean;
  done: boolean;
  /** No corruption before this frame (its start, then its retry). */
  corruptAt: number;
  /** Active-time debit (frames) for the run's efficiency (never a loss). */
  debit: number;
}

/** M39c: the corridor, crew, Forum and freight parts (absent from an M39b room). */
export interface M39cState {
  /** Standing hostiles beyond the formation cap (§10): they reposition but never act. */
  reserves: number[];
  /** Counter-Intelligence Captains that used their one command (completed or interrupted). */
  commanded: number[];
  /** Forum security (the guards, then Kong Rui) and whether the order came. */
  guards: GuardRec[];
  ordered: boolean;
  lifts: LiftRec[];
  carts: FreightCartRec[];
  barriers: BarrierRec[];
  index: IndexRec | null;
}

export interface M39Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M39State {
  /** The M39a record as the room writes it. */
  record: HlRecord;
  /** What a `core` refusal restores (the room's start in the Lab, reading b). */
  anchor: HlRecord;
  /** One hold per player slot. */
  hold: HlHoldRec[];
  jobs: HlJobRec[];
  /** No new erasure of entry i before this frame (its start, then its cooldown). */
  erasureAt: number[];
  /** No new evidence or civilian job of any kind before this frame (the warning spacing). */
  pressureAt: number;
  /** One per room group (its `groups` entry), in room order. */
  witnesses: WitnessRec[];
  wenshou: WenshouRec | null;
  /** The hold-ups of the next wave by Reserve Delay end at this frame (0: none). */
  delayUntil: number;
  /** Clusters already written to a property ledger, and hostiles already counted. */
  counted: number[];
  hostiles: number[];
  tomas: TomasRec | null;
  /** How many times a `core` refusal restored the anchor (the Lab shows it). */
  restores: number;
  log: M39Log;
  /** M39c: the formation, Forum, freight and Strategy Index state (absent in an M39b room). */
  c?: M39cState;
  /** M39d: the nodes, the reveal, Silas's fight and Tomas's statement (absent before M39d rooms). */
  d?: M39dState;
}

/** M39d: an authentication node. */
export interface NodeRec {
  /** Frames of alignment done (kept between holds; a completed crew reset sets it to 0). */
  progress: number;
  done: boolean;
  /** No crew reset of this node before this frame (its start, then its retry). */
  resetAt: number;
}

/** M39d: one of Suppression Geometry's lanes. */
export interface LaneRec {
  /** The emitter (index into the room's three) whose lane this is. */
  emitter: number;
  mode: number;
  since: number;
  /** Heroes this firing struck already (once each per firing). */
  hit: number[];
}

/** M39d: what only Silas's fight keeps. */
export interface SilasRec {
  /** The fighter id (0 before he enters). */
  id: number;
  /** The emitters are set down (from Suppression Geometry on; never picked up again). */
  planted: boolean;
  lanes: LaneRec[];
  /** No new lane warning before this frame. */
  laneAt: number;
  /** Wenshou's active effect: 0 nothing, 1 his raised hand working, 2 done or stopped. */
  suppress: number;
  suppressSince: number;
  purge: number;
  /** The step he works (0 to 2) and its frames; Objective Interference pauses it. */
  step: number;
  progress: number;
  paused: boolean;
  /** All three steps completed: the supplemental archive's emergency isolation. */
  isolated: boolean;
  /** `capture` was written. */
  captured: boolean;
}

/** M39d: Tomas's statement after the proof (spec §12), in the room once Silas is handed off. */
export interface StatementRec {
  x: number;
  z: number;
  step: number;
  /** The line he speaks (0 to the last). */
  line: number;
  since: number;
}

/** M39d: the Three Keys, the reveal and Silas. */
export interface M39dState {
  nodes: NodeRec[];
  /** The frame the reveal began (-1: not yet); the three keys aligned. */
  revealAt: number;
  /** The record as Silas entered: what a restart of his fight restores (spec §8, §15). */
  preBoss: HlRecord | null;
  silas: SilasRec;
  statement: StatementRec | null;
}

export function idleHlHold(): HlHoldRec {
  return { kind: HlHold.None, target: 0, progress: 0, since: 0 };
}

export function newM39(record: HlRecord = newHlRecord()): M39State {
  return {
    record,
    anchor: copyHlRecord(record),
    hold: [idleHlHold(), idleHlHold()],
    jobs: [],
    erasureAt: [],
    pressureAt: 0,
    witnesses: [],
    wenshou: null,
    delayUntil: 0,
    counted: [],
    hostiles: [],
    tomas: null,
    restores: 0,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function m39Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m39) world.m39.log = { kind, frame: world.frame, a, b };
}

/** The target an event names (for the log), or -1. */
function targetOf(e: HlEvent): number {
  if ('ledger' in e) return e.ledger;
  if ('group' in e) return e.group;
  if ('robot' in e) return e.robot;
  return -1;
}

/**
 * Applies a record change by `source`. On a refusal nothing changes and the refusal is returned
 * (the caller decides: `core` restores the anchor); on success null.
 */
export function writeHl(world: World, e: HlEvent, source: string): HlRefusal | null {
  const s = world.m39;
  if (!s) return 'unknown';
  const r = applyHl(s.record, e, source);
  if (!r.ok) {
    m39Log(world, M39Event.Refused, HL_KINDS.indexOf(e.kind), HL_REFUSALS.indexOf(r.reason));
    return r.reason;
  }
  s.record = r.record;
  m39Log(world, M39Event.Write, HL_KINDS.indexOf(e.kind), targetOf(e));
  return null;
}

/** The Hidden Ledger record's bytes (the room state and, M39e, the run record). */
export function encodeHlRecord(w: ByteWriter, r: HlRecord): void {
  w.u32(r.ledgers.length);
  for (const l of r.ledgers) {
    w.u8(l.state);
    w.u8(l.integrity);
    w.u8(l.resume);
  }
  w.u32(r.groups.length);
  for (const g of r.groups) {
    w.u8(g.state);
    w.u8(g.actions);
  }
  w.u32(r.property.length);
  for (const p of r.property) w.u8(p);
  w.u32(r.robot.length);
  for (const a of r.robot) {
    w.u8(a.state);
    w.u8(a.disruptions);
    w.i32(a.effect);
    w.u8(a.suppressed ? 1 : 0);
  }
  w.u32(r.gates.length);
  for (const g of r.gates) w.u8(g ? 1 : 0);
  w.u8(r.nodeIncidents);
  w.u32(r.branches.length);
  for (const b of r.branches) {
    w.u8(b.step);
    w.u8(b.skipped ? 1 : 0);
  }
  w.u8(r.purge);
  w.u8(r.captured ? 1 : 0);
  w.u8(r.custody);
  w.u8(r.fled);
}

/** Appends the M39 state to the canonical encoding (nothing when absent). */
export function encodeM39(w: ByteWriter, world: World): void {
  const s = world.m39;
  if (!s) return;
  w.u8(0xb9);
  encodeHlRecord(w, s.record);
  encodeHlRecord(w, s.anchor);
  w.u32(s.hold.length);
  for (const h of s.hold) for (const v of [h.kind, h.target, h.progress, h.since]) w.i32(v);
  w.u32(s.jobs.length);
  for (const j of s.jobs) {
    for (const v of [j.actor, j.kind, j.target, j.progress]) w.i32(v);
    w.u8((j.working ? 1 : 0) | (j.paused ? 2 : 0));
  }
  w.u32(s.erasureAt.length);
  for (const v of s.erasureAt) w.i32(v);
  w.i32(s.pressureAt);
  w.u32(s.witnesses.length);
  for (const g of s.witnesses)
    for (const v of [g.x, g.z, g.mode, g.route, g.point, g.since, g.facing]) w.i32(v);
  w.u8(s.wenshou ? 1 : 0);
  if (s.wenshou) {
    const r = s.wenshou;
    for (const v of [r.x, r.z, r.mode, r.since, r.readyAt, r.cover, r.paused, r.facing]) w.i32(v);
  }
  w.i32(s.delayUntil);
  for (const list of [s.counted, s.hostiles]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.u8(s.tomas ? 1 : 0);
  if (s.tomas) for (const v of [s.tomas.x, s.tomas.z, s.tomas.step, s.tomas.since]) w.i32(v);
  w.i32(s.restores);
  for (const v of [s.log.kind, s.log.frame, s.log.a, s.log.b]) w.i32(v);
  if (s.c) encodeM39c(w, s.c);
  if (s.d) encodeM39d(w, s.d);
}

/** M39d: appended only when present (an M39b or M39c room encodes exactly as before). */
function encodeM39d(w: ByteWriter, d: M39dState): void {
  w.u8(0xbb);
  w.u32(d.nodes.length);
  for (const n of d.nodes) {
    for (const v of [n.progress, n.resetAt]) w.i32(v);
    w.u8(n.done ? 1 : 0);
  }
  w.i32(d.revealAt);
  w.u8(d.preBoss ? 1 : 0);
  if (d.preBoss) encodeHlRecord(w, d.preBoss);
  const r = d.silas;
  for (const v of [r.id, r.laneAt, r.suppress, r.suppressSince, r.purge, r.step, r.progress])
    w.i32(v);
  w.u8((r.planted ? 1 : 0) | (r.paused ? 2 : 0) | (r.isolated ? 4 : 0) | (r.captured ? 8 : 0));
  w.u32(r.lanes.length);
  for (const l of r.lanes) {
    for (const v of [l.emitter, l.mode, l.since]) w.i32(v);
    w.u32(l.hit.length);
    for (const v of l.hit) w.i32(v);
  }
  w.u8(d.statement ? 1 : 0);
  if (d.statement) {
    const t = d.statement;
    for (const v of [t.x, t.z, t.step, t.line, t.since]) w.i32(v);
  }
}

/** M39c: appended only when present (an M39b room encodes exactly as before). */
function encodeM39c(w: ByteWriter, c: M39cState): void {
  w.u8(0xba);
  for (const list of [c.reserves, c.commanded]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.u8(c.ordered ? 1 : 0);
  w.u32(c.guards.length);
  for (const g of c.guards) for (const v of [g.x, g.z, g.mode, g.since, g.facing]) w.i32(v);
  w.u32(c.lifts.length);
  for (const l of c.lifts) {
    for (const v of [l.mode, l.since, l.cover]) w.i32(v);
    w.u8(l.paused ? 1 : 0);
  }
  w.u32(c.carts.length);
  for (const k of c.carts) {
    for (const v of [k.x, k.z, k.route, k.point, k.dir, k.want, k.facing]) w.i32(v);
    w.u8((k.paused ? 1 : 0) | (k.held ? 2 : 0));
  }
  w.u32(c.barriers.length);
  for (const b of c.barriers) {
    w.u8((b.up ? 1 : 0) | (b.changed ? 2 : 0));
    w.i32(b.surface);
  }
  w.u8(c.index ? 1 : 0);
  if (c.index) {
    const i = c.index;
    for (const v of [i.progress, i.corruptAt, i.debit]) w.i32(v);
    w.u8((i.manual ? 1 : 0) | (i.done ? 2 : 0));
  }
}
