/**
 * M33a *No Escape at Reedwater* systems state (plan decisions 5, 6, 8–11): live custody of
 * key targets, group custody of band roles, the Escape-Network Ledger, civilian zones,
 * escape runs, Cassian's barrier and emergency gate. A world that uses none of it has no
 * `m33` field and encodes exactly as before, so every replay keeps its hash (lesson P2).
 *
 * This module has no runtime imports, so it is always initialised first; the engine
 * functions the M33 systems call are late-bound in `m33Hooks`.
 */
import type { ByteWriter } from '../state/encode';
import type { Fighter, World } from '../world/types';

export const m33Hooks: {
  /** A fighter lost Health (custody Resolve drain). */
  damaged: ((world: World, t: Fighter, taken: number) => void) | null;
  /** A rider finished a lane pass (Cassian's barrier count). */
  passDone: ((world: World, f: Fighter) => void) | null;
  /** A boss device completed its count (the emergency gate). */
  deviceDone: ((world: World, f: Fighter, kind: string) => void) | null;
  /**
   * M33b: a wave entry of this kit is not spawned (a key target the run already handed off:
   * a continue never reopens a custody).
   */
  skipSpawn: ((world: World, kit: string) => boolean) | null;
} = { damaged: null, passDone: null, deviceDone: null, skipSpawn: null };

/** Ledger assets (Reedwater §9). Numbers are encoded; never renumber. */
export const Asset = { Relay: 0, Winch: 1, Motorbike: 2 } as const;
export const ASSET_NAMES = ['relay', 'winch', 'motorbike'] as const;

/** Ledger asset states. Numbers are encoded; never renumber. */
export const LedgerState = {
  Active: 0,
  Disabled: 1,
  Used: 2,
  /** Used, its consequence reserved for the next eligible point. */
  Pending: 3,
  Consumed: 4,
} as const;

/** Legal Ledger transitions (review 19 check 7): from → allowed next states. */
export const LEDGER_MOVES: Readonly<Record<number, readonly number[]>> = {
  [LedgerState.Active]: [LedgerState.Disabled, LedgerState.Used],
  [LedgerState.Disabled]: [],
  [LedgerState.Used]: [LedgerState.Pending],
  [LedgerState.Pending]: [LedgerState.Consumed],
  [LedgerState.Consumed]: [],
};

/** Custody states (Reedwater §11). Numbers are encoded; never renumber. */
export const CustodyState = {
  Combatant: 0,
  ResolveBroken: 1,
  ControlledIncapacitation: 2,
  RestraintProtected: 3,
  Assessment: 4,
  DocumentedCustody: 5,
  HandedOff: 6,
  /** Group custody (band roles, RW-19): surrendered, then seated for good (`GroupLeaving` unused). */
  GroupSurrender: 7,
  GroupSeated: 8,
  GroupLeaving: 9,
} as const;

/** Civilian zone states. Numbers are encoded; never renumber. */
export const ZoneState = { Occupied: 0, Evacuating: 1, Cleared: 2 } as const;

/** Escape run phases. Numbers are encoded; never renumber. */
export const EscapePhase = { Warn: 0, Run: 1, Interrupted: 2, Reached: 3 } as const;

/** Emergency gate states (The Last Tollgate). Numbers are encoded; never renumber. */
export const GateState = { Ready: 0, Commit: 1, Interrupted: 2, Success: 3 } as const;

/** M33 events for the Lab, captions and tests. Numbers are encoded; never renumber. */
export const M33Event = {
  None: 0,
  Custody: 1,
  Restrain: 2,
  RestrainBroken: 3,
  ToolAside: 4,
  HandedOff: 5,
  Ledger: 6,
  Consequence: 7,
  Zone: 8,
  Disrupted: 9,
  EscapeWarn: 10,
  EscapeStopped: 11,
  EscapeReached: 12,
  Glance: 13,
  Pull: 14,
  Barrier: 15,
  DeckEntry: 16,
  Gate: 17,
  Snap: 18,
  GroupCustody: 19,
} as const;

/** Frames of each custody step (plan decision 5 candidates). */
export const CUSTODY = {
  /** ResolveBroken settles into ControlledIncapacitation after this many frames. */
  settle: 40,
  restraint: 90,
  assessment: 120,
  documentation: 90,
  /** Group custody: the surrender kneel, then seated and strapped for the rest of the room. */
  surrender: 60,
} as const;

export interface CustodyRec {
  /** Body id. */
  id: number;
  state: number;
  /** Frame the current state began. */
  since: number;
  /** A key target (live custody); false for group custody. */
  key: boolean;
  /** The restraining hero (0 = none). */
  by: number;
  /** The tool set aside at a safe anchor for this restraint (item id, 0 = none). */
  tool: number;
  /** Council officer and medic bodies (0 = not yet there). */
  officer: number;
  medic: number;
}

export interface ZoneRec {
  state: number;
  disrupted: boolean;
  /** The two civilians' body ids, and the next route point. */
  a: number;
  b: number;
  point: number;
  /** Frame the evacuation started (0 = not yet). */
  at: number;
}

export interface EscapeRec {
  id: number;
  asset: number;
  phase: number;
  since: number;
}

export interface M33Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M33State {
  /** Resolve left per key lieutenant (body id). */
  keys: { id: number; left: number }[];
  /** The Ledger: one state per Asset (persists across rooms through the carried record). */
  ledger: number[];
  custody: CustodyRec[];
  zones: ZoneRec[];
  escapes: EscapeRec[];
  /** Cassian's lane passes in his ride phase, the deck entry still owed, and the gate. */
  passes: number;
  entry: boolean;
  gate: number;
  /** Ordinary hostiles whose group custody scored nothing (count, for tests and the Lab). */
  groups: number;
  log: M33Log;
}

export function newM33(): M33State {
  return {
    keys: [],
    ledger: [LedgerState.Active, LedgerState.Active, LedgerState.Active],
    custody: [],
    zones: [],
    escapes: [],
    passes: 0,
    entry: false,
    gate: GateState.Ready,
    groups: 0,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function ensureM33(world: World): M33State {
  world.m33 ??= newM33();
  return world.m33;
}

export function m33Log(world: World, kind: number, a = 0, b = 0): void {
  ensureM33(world).log = { kind, frame: world.frame, a, b };
}

/** The custody record of a body, if it is in custody. */
export function custodyRecord(world: World, id: number): CustodyRec | undefined {
  return world.m33?.custody.find((c) => c.id === id);
}

/** A restraint is running: every hostile channel holds (the protected interval). */
export function restraining(world: World): boolean {
  return !!world.m33?.custody.some((c) => c.state === CustodyState.RestraintProtected);
}

/** The hero restraining right now (0 = none). */
export function restrainer(world: World, heroId: number): CustodyRec | undefined {
  return world.m33?.custody.find(
    (c) => c.state === CustodyState.RestraintProtected && c.by === heroId,
  );
}

/** A key target's custody is unfinished: the encounter neither advances nor clears. */
export function custodyPending(world: World): boolean {
  return !!world.m33?.custody.some(
    (c) => c.key && c.state !== CustodyState.HandedOff && c.state !== CustodyState.Combatant,
  );
}

/** Appends the M33 state to the canonical encoding (nothing when absent). */
export function encodeM33(w: ByteWriter, world: World): void {
  const s = world.m33;
  if (!s) return;
  w.u8(0xa6);
  w.u32(s.keys.length);
  for (const k of s.keys) {
    w.u32(k.id);
    w.i32(k.left);
  }
  for (const v of s.ledger) w.u8(v);
  w.u32(s.custody.length);
  for (const c of s.custody) {
    for (const v of [c.id, c.state, c.since, c.by, c.tool, c.officer, c.medic]) w.i32(v);
    w.u8(c.key ? 1 : 0);
  }
  w.u32(s.zones.length);
  for (const z of s.zones) {
    for (const v of [z.state, z.a, z.b, z.point, z.at]) w.i32(v);
    w.u8(z.disrupted ? 1 : 0);
  }
  w.u32(s.escapes.length);
  for (const e of s.escapes) for (const v of [e.id, e.asset, e.phase, e.since]) w.i32(v);
  w.i32(s.passes);
  w.u8(s.entry ? 1 : 0);
  w.u8(s.gate);
  w.i32(s.groups);
  w.u8(s.log.kind);
  w.i32(s.log.frame);
  w.i32(s.log.a);
  w.i32(s.log.b);
}
