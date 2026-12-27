/**
 * M38c *The Road Between* racket and caravan state (plan
 * docs/superpowers/plans/2026-12-27-m38c-road-between-racket-and-caravan.md; spec §5–§7, review
 * 30 checks 6–9): the room's copy of the M38a record (written only through `applyRb`), the four
 * traveller groups walking with the truck, the racket's marked jobs (a stumble shove, the
 * whistle call) and Ren Qiao's warned disarm. A world that uses none of it has no `m38` field
 * and encodes exactly as before, so every golden replay keeps its hash (lesson P2).
 *
 * This module imports only the M38a record (pure data), so it is always initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import { type RbEvent, type RbRecord, applyRb, newRbRecord } from '../objectives/rbledger';

/** A traveller group's mode. Numbers are encoded; never renumber. */
export const TravMode = {
  /** Walking behind the truck (or standing at the room's place without one). */
  Walk: 0,
  /** A standing hostile is near: the group stops and shelters (startled pose). */
  Shelter: 1,
  /** Shoved: the group stumbles and pauses (nobody hurt). */
  Stumble: 2,
  /** At the depot with the truck. */
  Arrived: 3,
  /** Too far behind when the truck arrived (`left`). */
  Left: 4,
} as const;

/** A racket job. Numbers are encoded; never renumber. */
export const RacketJob = {
  /** A marked shove at a traveller group (one `stumble`). */
  Stumble: 1,
  /** The Whistle Spotter's warned call (one Pass Tout, two in co-op). */
  Call: 2,
} as const;

/** M38 events for the Lab, captions and tests (the last one is kept). Never renumber. */
export const M38Event = {
  None: 0,
  /** A record change was written (a: the RbEvent kind's index in RB_KINDS). */
  Write: 1,
  Refused: 2,
  JobStart: 3,
  JobStopped: 4,
  Stumbled: 5,
  Called: 6,
  Arrived: 7,
  /** Ren Qiao's staff guard broke: the warned disarm window opened. */
  Jarred: 8,
  /** The staff left her hands (a: 1 warned, 0 forced). */
  Disarmed: 9,
  Captured: 10,
  Delivered: 11,
  Left: 12,
} as const;

/** The record's change kinds in a fixed order (the log names them by index). */
export const RB_KINDS: readonly RbEvent['kind'][] = [
  'truck-hit',
  'truck-repair',
  'snatch',
  'rough',
  'set-down',
  'escape',
  'pickup',
  'load',
  'deliver',
  'stumble',
  'left',
  'custody',
  'fled',
  'disarm',
  'capture',
  'property',
  'branch',
];

export interface TravellerRec {
  /** Fixed-point position. */
  x: number;
  z: number;
  mode: number;
  /** Frame the mode began. */
  since: number;
  facing: number;
}

export interface JobRec {
  /** The racket member doing it (fighter id). */
  actor: number;
  kind: number;
  /** The traveller group (a stumble), else -1. */
  group: number;
  /** Frames worked (0 while walking to the spot). */
  progress: number;
  working: boolean;
}

export interface RenRec {
  /** Frame the warned disarm window opened (0: not yet). */
  jarred: number;
  /** The staff left her hands (the record's `disarm` is written). */
  disarmed: boolean;
  captured: boolean;
  /** The staff's item id once it lies on the floor (0: in her hands). */
  staff: number;
}

export interface M38Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M38State {
  /** The M38a record as the room writes it. */
  record: RbRecord;
  /** One per group of `RB_TRAVELLERS` the room has, in record order (absent ones: null). */
  travellers: (TravellerRec | null)[];
  jobs: JobRec[];
  /** Racket members whose job is spent (a Spotter's call) or who are counted (custody, fled). */
  called: number[];
  counted: number[];
  /** No new stumble job before this frame (the warning spacing). */
  stumbleAt: number;
  ren: RenRec | null;
  log: M38Log;
}

export function newM38(record: RbRecord = newRbRecord()): M38State {
  return {
    record,
    travellers: [],
    jobs: [],
    called: [],
    counted: [],
    stumbleAt: 0,
    ren: null,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function m38Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m38) world.m38.log = { kind, frame: world.frame, a, b };
}

/** Applies a record change by `source`; false (and nothing changes) when the record refused it. */
export function writeRb(world: World, e: RbEvent, source: string): boolean {
  const s = world.m38;
  if (!s) return false;
  const r = applyRb(s.record, e, source);
  if (!r.ok) {
    m38Log(world, M38Event.Refused, RB_KINDS.indexOf(e.kind));
    return false;
  }
  s.record = r.record;
  m38Log(world, M38Event.Write, RB_KINDS.indexOf(e.kind));
  return true;
}

/** Appends the M38 state to the canonical encoding (nothing when absent). */
export function encodeM38(w: ByteWriter, world: World): void {
  const s = world.m38;
  if (!s) return;
  w.u8(0xb8);
  const r = s.record;
  w.u8(r.truck);
  w.u32(r.crates.length);
  for (const c of r.crates) {
    w.u8(c.state);
    w.u8(c.condition);
  }
  w.u32(r.travellers.length);
  for (const g of r.travellers) w.u8((g.stumbled ? 1 : 0) | (g.left ? 2 : 0));
  w.u8(r.custody);
  w.u8(r.fled);
  w.u8(r.disarm);
  w.u8((r.captured ? 1 : 0) | (r.delivered ? 2 : 0) | (r.branch ? 4 : 0));
  w.u32(r.property.length);
  for (const p of r.property) w.u8(p);
  w.u32(s.travellers.length);
  for (const t of s.travellers) {
    w.u8(t ? 1 : 0);
    if (t) for (const v of [t.x, t.z, t.mode, t.since, t.facing]) w.i32(v);
  }
  w.u32(s.jobs.length);
  for (const j of s.jobs) {
    for (const v of [j.actor, j.kind, j.group, j.progress]) w.i32(v);
    w.u8(j.working ? 1 : 0);
  }
  for (const list of [s.called, s.counted]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(s.stumbleAt);
  w.u8(s.ren ? 1 : 0);
  if (s.ren) {
    w.i32(s.ren.jarred);
    w.i32(s.ren.staff);
    w.u8((s.ren.disarmed ? 1 : 0) | (s.ren.captured ? 2 : 0));
  }
  for (const v of [s.log.kind, s.log.frame, s.log.a, s.log.b]) w.i32(v);
}
