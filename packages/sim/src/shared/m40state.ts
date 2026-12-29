/**
 * M40b Stage 8 *Fight for Peace* civilians, Employee Services and the support network (plan
 * docs/superpowers/plans/2026-12-29-m40b-stage8-civilians-services-and-support.md; spec §5, §6,
 * §11, §12, §15, §20; review 34 checks 3, 7, 8, 9): the room's copy of the M40a Intervention record
 * (written only through `applyPk`), the heroes' holds, the cohorts on their routes, the exit
 * indicators and safe partitions, Forum security and the exits, the Compact force's warned jobs,
 * Wenshou and *Care Must Continue*. A world that uses none of it has no `m40` field and encodes
 * exactly as before, so every golden replay keeps its hash (lesson P2).
 *
 * This module imports only the M40a record (pure data), so it is always initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import {
  type PkEvent,
  type PkRecord,
  type PkRefusal,
  applyPk,
  copyPkRecord,
  newPkRecord,
} from '../objectives/intervention';

/** What a hero's Stage 8 hold is doing. Numbers are encoded; never renumber. */
export const PkHold = {
  None: 0,
  /** Authenticating the intervention order at its stand (Open the Forum Doors). */
  Order: 1,
  /** Releasing an exit once the order is authenticated. */
  Release: 2,
  /** Opening a cohort's routes at its control (writes `routes-open`). */
  Routes: 3,
  /** Restoring a safe partition by hand (Employee Services). */
  Partition: 4,
  /** Relighting an exit indicator a Systems Jammer disabled. */
  Indicator: 5,
  /** Choosing Wenshou's effect at its marked point (Left and Right, Interact confirms). */
  Choose: 6,
  /** *Care Must Continue*: accepting at the wing's door (`branch-step`). */
  Accept: 7,
  /** *Care Must Continue*: declining at the decline point (`branch-skip`). */
  Decline: 8,
  /** *Care Must Continue*: settling one care zone for the move. */
  Care: 9,
} as const;

/** A Compact force job. Numbers are encoded; never renumber. */
export const PkJob = {
  /** A cohort's warned hostile action (a pylon, the Isolation Lock, the Emergency Re-seal). */
  Action: 1,
  /** Systems Jammer: disabling an exit indicator (tactical pressure, never the record). */
  Jam: 2,
  /** Systems Jammer: the warned suppression of Wenshou's active effect (`robot-suppress`). */
  Suppress: 3,
} as const;

/** A cohort on the floor. Numbers are encoded; never renumber. */
export const CohortMode = {
  /** Waiting in its shelter. */
  Sheltered: 0,
  /** Routes open: the Council calls the people out. */
  Called: 1,
  /** Walking its route. */
  Walking: 2,
  /** Standing a moment while its route changes (alternate or slower extraction). */
  Rerouting: 3,
  /** With the Council at the handoff (Council Safe). */
  Safe: 4,
} as const;

/** Wenshou on the floor (the allocation's state is the record's). Numbers are encoded. */
export const PkWenshouMode = { Docked: 0, Approach: 1, Active: 2, Return: 3 } as const;

/** Ordinary Forum security on the floor. Numbers are encoded; never renumber. */
export const SecurityMode = {
  Post: 0,
  Going: 1,
  Withdrawn: 2,
  Surrendered: 3,
  Assisting: 4,
} as const;
/** The answers of the data (`withdraw`, `surrender`, `assist`). */
export const PkAnswer = { Withdraw: 0, Surrender: 1, Assist: 2 } as const;
/** The protected assets of the data (`medical`, `access`, `emergency`). */
export const PkAsset = { Medical: 0, Access: 1, Emergency: 2 } as const;

/** The care group of *Care Must Continue*. Numbers are encoded; never renumber. */
export const CareMode = { Waiting: 0, Walking: 1, Out: 2 } as const;

/** M40b events for the Lab, captions, sounds and tests (the last one is kept). Never renumber. */
export const M40Event = {
  None: 0,
  /** A record change was written (a: the PkEvent kind's index in PK_KINDS, b: its target). */
  Write: 1,
  /** A record change was refused (a: the kind's index, b: the PK_REFUSALS index). */
  Refused: 2,
  JobStart: 3,
  JobStopped: 4,
  /** The intervention order was authenticated: marked hostiles, security answers. */
  Authenticated: 5,
  /** An exit was released (a: the exit). */
  Released: 6,
  /** A cohort's route changed (a: the cohort, b: its new route 1 or 2). */
  Rerouted: 7,
  /** An exit indicator went dark, or a hero relit it (a: the indicator, b: 0 dark, 1 lit). */
  Indicator: 8,
  /** Both indicators of a cohort dark: the people wait (tactical pressure only, a: cohort). */
  Held: 9,
  /** A safe partition restored by hand, or closed again by a Re-seal (a: it, b: 1 open, 0 shut). */
  Partition: 10,
  /** Wenshou's request was refused (a: the PK_REFUSALS index). */
  RobotRefused: 11,
  /** Objective Interference paused a hostile job (a: the job kind). */
  Paused: 12,
  /** Evacuation Guidance extended a hostile job's window (a: frames added). */
  Guided: 13,
  /** Recovery Relay shortened a hero's interaction (a: frames taken off). */
  Relayed: 14,
  /** The partner already works this (a: the hold kind). */
  Busy: 15,
  /** *Care Must Continue* moved on (a: the branch step reached, -1 declined). */
  Care: 16,
} as const;

/** The record's change kinds in a fixed order (the log names them by index). */
export const PK_KINDS: readonly PkEvent['kind'][] = [
  'routes-open',
  'evacuate',
  'council-safe',
  'cohort-action',
  'token-spend',
  'custody-entry',
  'suite-seal',
  'seal',
  'gate',
  'property',
  'robot-request',
  'robot-disrupt',
  'robot-activate',
  'robot-end',
  'robot-suppress',
  'branch-step',
  'branch-skip',
  'capture',
  'wearable-break',
  'baton-removed',
  'disarm',
  'answer',
  'custody',
  'fled',
];

/** The record's refusals in a fixed order (the log names them by index). */
export const PK_REFUSALS: readonly PkRefusal[] = [
  'source',
  'unknown',
  'cohort-state',
  'safe',
  'action-done',
  'assisted',
  'special-recovery',
  'entry-done',
  'sealed',
  'seal-done',
  'route-locked',
  'gate',
  'robot-state',
  'not-applicable',
  'branch-done',
  'branch-skip',
  'order',
  'captured',
  'done',
  'count',
];

export interface PkHoldRec {
  kind: number;
  /** The exit, cohort, partition (cohort * 4 + index), indicator, care zone or effect index. */
  target: number;
  progress: number;
  /** Frame the hold began (a press on that frame does not end it). */
  since: number;
  /** Recovery Relay took this many frames off the hold's need (0: none). */
  cut: number;
}

export interface PkJobRec {
  /** The Compact member doing it (fighter id). */
  actor: number;
  kind: number;
  /** The cohort (Action: cohort * 4 + action), the indicator (cohort * 4 + index), or -1. */
  target: number;
  /** Frames worked (0 while walking to the spot). */
  progress: number;
  working: boolean;
  /** Wenshou's interference holds it (paused, never cancelled). */
  paused: boolean;
  /** Evacuation Guidance extended its window by this many frames (once). */
  extra: number;
}

export interface CohortRec {
  /** Fixed-point position of the group's lead. */
  x: number;
  z: number;
  mode: number;
  /** The route it walks (0 Secure, 1 Delayed, 2 Emergency Assisted) and its next point. */
  route: number;
  point: number;
  since: number;
  facing: number;
  /** Each partition restored (open for the move), and each indicator lit. */
  partitions: boolean[];
  indicators: boolean[];
  /** No new action at site i before this frame (its start, then its retry). */
  actionAt: number[];
  /** No new jam of indicator i before this frame. */
  jamAt: number[];
}

export interface PkWenshouRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  /** No retry before this frame (the cooldown after a disruption). */
  readyAt: number;
  /** The id of the cover panel it raised (0: none). */
  cover: number;
  /** The hostile job its interference pauses or its guidance extended (actor id, 0: none). */
  held: number;
  /** Recovery Relay: 1 waiting for a hero's interaction, 2 used. */
  relay: number;
  facing: number;
}

export interface SecurityRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  facing: number;
}

export interface CareRec {
  /** The wing door is open (after Accepted). */
  open: boolean;
  /** Each care zone settled. */
  zones: boolean[];
  /** The care group (the assisted worker and the care worker). */
  x: number;
  z: number;
  mode: number;
  point: number;
  since: number;
  facing: number;
}

export interface M40Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M40State {
  /** The M40a record as the room writes it. */
  record: PkRecord;
  /** One hold per player slot. */
  hold: PkHoldRec[];
  jobs: PkJobRec[];
  /** No new pressure job (an action or a jam) before this frame (the warning spacing). */
  pressureAt: number;
  /** Open the Forum Doors: the order authenticated, each exit released. */
  ordered: boolean;
  exits: boolean[];
  security: SecurityRec[];
  /** One per room cohort, in room order. */
  cohorts: CohortRec[];
  wenshou: PkWenshouRec | null;
  care: CareRec | null;
  /** Clusters already written to a property ledger, and hostiles already counted. */
  counted: number[];
  hostiles: number[];
  log: M40Log;
}

export function idlePkHold(): PkHoldRec {
  return { kind: PkHold.None, target: 0, progress: 0, since: 0, cut: 0 };
}

export function newM40(record: PkRecord = newPkRecord()): M40State {
  return {
    record,
    hold: [idlePkHold(), idlePkHold()],
    jobs: [],
    pressureAt: 0,
    ordered: false,
    exits: [],
    security: [],
    cohorts: [],
    wenshou: null,
    care: null,
    counted: [],
    hostiles: [],
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function m40Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m40) world.m40.log = { kind, frame: world.frame, a, b };
}

/** The target an event names (for the log), or -1. */
function targetOf(e: PkEvent): number {
  if ('cohort' in e) return e.cohort;
  if ('robot' in e) return e.robot;
  if ('ledger' in e) return e.ledger;
  if ('branch' in e) return e.branch;
  return -1;
}

/**
 * Applies a record change by `source`. On a refusal nothing changes and the refusal is returned;
 * on success null.
 */
export function writePk(world: World, e: PkEvent, source: string): PkRefusal | null {
  const s = world.m40;
  if (!s) return 'unknown';
  const r = applyPk(s.record, e, source);
  if (!r.ok) {
    m40Log(world, M40Event.Refused, PK_KINDS.indexOf(e.kind), PK_REFUSALS.indexOf(r.reason));
    return r.reason;
  }
  s.record = r.record;
  m40Log(world, M40Event.Write, PK_KINDS.indexOf(e.kind), targetOf(e));
  return null;
}

/** The Intervention record's bytes (the room state and, M40f, the run record). */
export function encodePkRecord(w: ByteWriter, r: PkRecord): void {
  w.u32(r.cohorts.length);
  for (const c of r.cohorts) {
    w.u8(c.state);
    w.u8(c.done);
  }
  for (const list of [r.tokens, r.custodyEntries, r.seals, r.gates, r.captured, r.wearables]) {
    w.u32(list.length);
    for (const v of list) w.u8(v ? 1 : 0);
  }
  w.u8(r.repeats);
  w.u8(r.sealed ? 1 : 0);
  w.u32(r.property.length);
  for (const p of r.property) w.u8(p);
  w.u32(r.robot.length);
  for (const a of r.robot) {
    w.u8(a.state);
    w.u8(a.disruptions);
    w.i32(a.effect);
    w.u8(a.suppressed ? 1 : 0);
  }
  w.u32(r.branches.length);
  for (const b of r.branches) {
    w.u8(b.step);
    w.u8(b.skipped ? 1 : 0);
  }
  w.u32(r.answers.length);
  for (const v of r.answers) w.u8(v ? 1 : 0);
  w.u8(r.batonRemoved ? 1 : 0);
  w.u8(r.disarmed ? 1 : 0);
  w.u8(r.custody);
  w.u8(r.fled);
}

/** Appends the M40 state to the canonical encoding (nothing when absent). */
export function encodeM40(w: ByteWriter, world: World): void {
  const s = world.m40;
  if (!s) return;
  w.u8(0xc0);
  encodePkRecord(w, s.record);
  w.u32(s.hold.length);
  for (const h of s.hold) for (const v of [h.kind, h.target, h.progress, h.since, h.cut]) w.i32(v);
  w.u32(s.jobs.length);
  for (const j of s.jobs) {
    for (const v of [j.actor, j.kind, j.target, j.progress, j.extra]) w.i32(v);
    w.u8((j.working ? 1 : 0) | (j.paused ? 2 : 0));
  }
  w.i32(s.pressureAt);
  w.u8(s.ordered ? 1 : 0);
  w.u32(s.exits.length);
  for (const e of s.exits) w.u8(e ? 1 : 0);
  w.u32(s.security.length);
  for (const g of s.security) for (const v of [g.x, g.z, g.mode, g.since, g.facing]) w.i32(v);
  w.u32(s.cohorts.length);
  for (const c of s.cohorts) {
    for (const v of [c.x, c.z, c.mode, c.route, c.point, c.since, c.facing]) w.i32(v);
    for (const list of [c.partitions, c.indicators]) {
      w.u32(list.length);
      for (const v of list) w.u8(v ? 1 : 0);
    }
    for (const list of [c.actionAt, c.jamAt]) {
      w.u32(list.length);
      for (const v of list) w.i32(v);
    }
  }
  w.u8(s.wenshou ? 1 : 0);
  if (s.wenshou) {
    const r = s.wenshou;
    for (const v of [r.x, r.z, r.mode, r.since, r.readyAt, r.cover, r.held, r.relay, r.facing])
      w.i32(v);
  }
  w.u8(s.care ? 1 : 0);
  if (s.care) {
    const c = s.care;
    w.u8(c.open ? 1 : 0);
    w.u32(c.zones.length);
    for (const z of c.zones) w.u8(z ? 1 : 0);
    for (const v of [c.x, c.z, c.mode, c.point, c.since, c.facing]) w.i32(v);
  }
  for (const list of [s.counted, s.hostiles]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  for (const v of [s.log.kind, s.log.frame, s.log.a, s.log.b]) w.i32(v);
}

/** A copy of the room's record (tests and the Lab panel). */
export function m40Record(world: World): PkRecord {
  return world.m40 ? copyPkRecord(world.m40.record) : newPkRecord();
}
