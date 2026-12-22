/**
 * M34b *The Medicine Road* convoy systems state (plan decisions 1–5 and 9): the clinic truck
 * on its route, the marked cases and the relief parcel as objective items, the hero hold
 * targets (repairs, clearance, lights, beacon, delivery), the tunnel lights, and the per-hero
 * bike record that carries between mounted sections. A world that uses none of it has no
 * `m34` field and encodes exactly as before, so every replay keeps its hash (lesson P2).
 *
 * This module has no runtime imports beyond the M34a ledger (pure data), so it is always
 * initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import { type MedLedger, newMedLedger } from '../objectives/medledger';

/** The truck's drive states (plan decision 1). Numbers are encoded; never renumber. */
export const DriveState = {
  Parked: 0,
  Driving: 1,
  /** Every hero is farther behind than the leg's regroup distance: it slows, then stops. */
  Regrouping: 2,
  /** A hostile is inside the leg's zone, or its obstruction still stands (M25 wait rule). */
  Waiting: 3,
} as const;

/**
 * Bai Jing's modes (plan decision 8): a story actor beside the truck (no Health, no
 * collision, never damaged, grabbed or targeted). Numbers are encoded; never renumber.
 */
export const BaiMode = {
  /** In the cab (not drawn: the driver's dark shape in the truck's window). */
  Cab: 0,
  /** Climbing out of (or into) the cab: NPC-MR-BAIJING cell 6, behind a short cut. */
  Climb: 1,
  Walk: 2,
  /** Standing with the wrench (cell 1). */
  Stand: 3,
  /** Working the repair beside the hero (cells 2 and 3 loop). */
  Work: 4,
  /** Sheltering behind the truck while a hostile is near (cell 4). */
  Shelter: 5,
  /** Thumbs-up on Completed (cell 5). */
  Cheer: 6,
} as const;

/** The relief parcel (§17.2). Numbers are encoded; never renumber. */
export const ParcelState = { Loose: 0, Delivered: 1 } as const;

/** Hold forms (§9, the M33a restraint setting). Numbers are encoded; never renumber. */
export const HoldForm = {
  /** Interact held for the whole hold. */
  Hold: 0,
  /** Interact pressed to start and pressed again to stop. */
  Toggle: 1,
  /** One press: the hold runs to its end on its own unless interrupted (reduced input). */
  Reduced: 2,
} as const;

/** M34 events for the Lab, captions and tests (the last one is kept). Never renumber. */
export const M34Event = {
  None: 0,
  Drive: 1,
  Damaged: 2,
  HoldStart: 3,
  HoldPaused: 4,
  HoldDone: 5,
  Snatched: 6,
  Dropped: 7,
  Escaped: 8,
  Recovered: 9,
  Racked: 10,
  SetDown: 11,
  Refused: 12,
  Delivered: 13,
  Lights: 14,
  Bike: 15,
  Stabilized: 16,
  Protected: 17,
  // --- M34c road gang ---
  /** The Builder set a barrier back to Blocked. */
  Rebuilt: 18,
  /** The Dispatcher's order went out (a: the Dispatcher, b: the one ally). */
  Order: 19,
  /** The Tow-Chain Enforcer hauled a loose barrier (a: the scenery id). */
  Hauled: 20,
} as const;

/** Why a use of an objective item was refused (the Lab names it; never encoded). */
export const REFUSALS = ['eat', 'throw', 'swing', 'shield', 'pantry', 'fragment'] as const;

/** Frames of each hold (plan decision 5 candidates). */
export const HOLDS = {
  wheel: 240,
  frame: 300,
  clear: 150,
  clearFallback: 240,
  lights: 120,
  beacon: 360,
  deliver: 60,
  /** Setting a carried case in the rack beside the side hatch. */
  rack: 30,
} as const;

export interface TruckRec {
  /** Fixed-point position. */
  x: number;
  z: number;
  state: number;
  /** Frame the state began. */
  since: number;
  /** Index of the anchor it last reached (it drives leg `anchor` to anchor + 1). */
  anchor: number;
  /** Current speed (fixed point, px per frame). */
  speed: number;
}

export interface CaseRec {
  /** Index into MED_CASES (the six marked cases), or -1 for the relief parcel. */
  ledger: number;
  /** The item id (always present; a racked case's item rests in the rack and is drawn there). */
  item: number;
  /** In the truck's rack (heroes cannot grab it there). */
  racked: boolean;
  /** The hostile carrying it away (fighter id, 0 = none). */
  carrier: number;
}

export interface TargetRec {
  /** HoldKind (Repair 5, Clear 6, Lights 7, Beacon 8, Deliver 9). */
  kind: number;
  /**
   * Frames of work done. A repair's never resets (§8.3); a barrier the Roadblock Builder
   * rebuilds (M34c) starts again.
   */
  progress: number;
  /** Ready/Blocked 0, Interrupted/Being Cleared 1, Completed/Reopened 2. */
  state: number;
  /** Hostile interruptions recorded (incidents). */
  interrupts: number;
  /** Completed at its fixed fallback fitting (§8.4). */
  fallback: boolean;
}

export interface HeroHold {
  /** Index into `targets` (-1: none). */
  target: number;
  /** Worked at the fixed fallback fitting. */
  fallback: boolean;
  /** Frame the hold began (the protected repair window counts from here). */
  since: number;
}

export interface BikeRec {
  /** The hero still has a bike (zero Stability loses it for the run, §10.1). */
  available: boolean;
  /** Exact remaining Stability. */
  stability: number;
  /** The secure anchor its parked bike is staged at (-1: not parked). */
  parkedAt: number;
}

export interface BaiRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  facing: number;
}

export interface M34Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M34State {
  truck: TruckRec | null;
  /** Bai Jing, the mechanic and driver (when the convoy has its driver). */
  bai: BaiRec | null;
  /** The Four-Part Ledger as the room writes it (M34d mirrors it into the run record). */
  ledger: MedLedger;
  cases: CaseRec[];
  /** The truck's repairs first (in the convoy's order), then the room's other holds. */
  targets: TargetRec[];
  /** Per player slot: the hold in progress. */
  hold: HeroHold[];
  /** The tunnel's lighting panel is on (§13.3: no darkness damage at any time). */
  lights: boolean;
  parcel: number;
  /** Per player slot: the bike record (empty until a mounted section ends). */
  bikes: BikeRec[];
  /** Hold form (HoldForm). */
  form: number;
  log: M34Log;
  /** M34c: Fang Guangming at the beacon (absent in rooms without him). */
  fang?: BaiRec;
}

export function idleHeroHold(): HeroHold {
  return { target: -1, fallback: false, since: 0 };
}

export function newM34(obstructions = 0): M34State {
  return {
    truck: null,
    bai: null,
    ledger: newMedLedger(obstructions),
    cases: [],
    targets: [],
    hold: [idleHeroHold(), idleHeroHold()],
    lights: false,
    parcel: ParcelState.Loose,
    bikes: [],
    form: HoldForm.Hold,
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function m34Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m34) world.m34.log = { kind, frame: world.frame, a, b };
}

/** Appends the M34 state to the canonical encoding (nothing when absent). */
export function encodeM34(w: ByteWriter, world: World): void {
  const s = world.m34;
  if (!s) return;
  w.u8(0xa7);
  w.u8(s.truck ? 1 : 0);
  if (s.truck) {
    const t = s.truck;
    for (const v of [t.x, t.z, t.since, t.anchor, t.speed]) w.i32(v);
    w.u8(t.state);
  }
  w.u8(s.bai ? 1 : 0);
  if (s.bai) {
    const b = s.bai;
    for (const v of [b.x, b.z, b.since, b.facing]) w.i32(v);
    w.u8(b.mode);
  }
  const l = s.ledger;
  w.u8(l.vehicle);
  w.u32(l.cases.length);
  for (const c of l.cases) {
    w.u8(c.custody);
    w.u8(c.seal);
    w.u8(c.locked ? 1 : 0);
    w.i32(c.history);
  }
  for (const r of l.repairs) {
    w.u8(r.state);
    w.i32(r.interruptions);
  }
  w.u32(l.obstructions.length);
  for (const o of l.obstructions) {
    w.u8(o.state);
    w.u8(o.fallback ? 1 : 0);
  }
  w.u32(s.cases.length);
  for (const c of s.cases) {
    for (const v of [c.ledger, c.item, c.carrier]) w.i32(v);
    w.u8(c.racked ? 1 : 0);
  }
  w.u32(s.targets.length);
  for (const t of s.targets) {
    for (const v of [t.kind, t.progress, t.state, t.interrupts]) w.i32(v);
    w.u8(t.fallback ? 1 : 0);
  }
  for (const h of s.hold) {
    for (const v of [h.target, h.since]) w.i32(v);
    w.u8(h.fallback ? 1 : 0);
  }
  w.u8(s.lights ? 1 : 0);
  w.u8(s.parcel);
  w.u32(s.bikes.length);
  for (const b of s.bikes) {
    w.u8(b.available ? 1 : 0);
    w.i32(b.stability);
    w.i32(b.parkedAt);
  }
  w.u8(s.form);
  w.u8(s.log.kind);
  for (const v of [s.log.frame, s.log.a, s.log.b]) w.i32(v);
  // M34c: only in rooms with Fang (earlier worlds encode as before).
  if (s.fang) {
    w.u8(0xf1);
    for (const v of [s.fang.x, s.fang.z, s.fang.since, s.fang.facing]) w.i32(v);
    w.u8(s.fang.mode);
  }
}
