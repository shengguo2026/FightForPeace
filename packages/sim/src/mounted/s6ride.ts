/**
 * M36c Stage 6 courier pursuit (Stage 6 spec §9, plan decision 3, review 26 check 6): the
 * courier rides ahead of the lead hero on the service road and is never defeated here. Each of
 * the three Pressure Gates (authored x-ranges) awards at most one shared event, on its first
 * valid action:
 *
 * - **Hit**: a legal mounted hit on the courier's guarded position while the lead is inside
 *   the gate;
 * - **Escort**: stopping the gate's escort (a Striker on a bike) before its screening
 *   manoeuvre completes;
 * - **Fallback**: an on-foot hero (a bike at zero Stability) holding Interact at the walkway's
 *   marked service control.
 *
 * Repeats, co-op duplicates and waiting add nothing (`applyPressure`). An escort that is not
 * stopped escapes: it takes its slot in the Yard's opening formation (never an extra wave).
 * At the finish the record is sealed (`yard-seal`): two or more events deny the jammer.
 */
import { fx } from '../math/fixed';
import { ActionBit } from '../input/bits';
import type { Fighter, FrameInput, World } from '../world/types';
import { MountedSlot, type S6RideDef } from '../combat/types';
import { PressureAction, type S6Pressure, S6, applyPressure } from '../objectives/s6ledger';
import type { ByteWriter } from '../state/encode';
import {
  CORRIDORS,
  EnemyState,
  type Pursuit,
  PursuitPhase,
  RiderState,
  addRoadRider,
  breakAway,
  laneZ,
  mountedKit,
} from './pursuit';

/** The courier's look on the road. Numbers are encoded; never renumber. */
export const CourierRide = {
  /** Riding ahead (ENM-COURIER-RIDE). */
  Ride: 0,
  /** Holding his guarded position inside a gate (EVADE 1; 2 once pressured). */
  Guarded: 1,
  /** Pressured: an evasive route (EVADE 3). */
  Evade: 2,
  /** At the Yard (EVADE 4). */
  Arrived: 3,
} as const;

/** An escort's state. Numbers are encoded; never renumber. */
export const EscortState = { Pending: 0, Riding: 1, Stopped: 2, Escaped: 3 } as const;

/** Frames the courier keeps his evasive route after a hit. */
const EVADE_FRAMES = 40;
/** How fast the courier closes on his target spot (px per frame, on top of the lead's pace). */
const COURIER_STEP = fx(10);
/** An on-foot hero this close to a service control (along the road) may work it. */
const CONTROL_REACH = fx(110);

export interface S6Escort {
  /** Road Rider id (0: not spawned yet). */
  id: number;
  state: number;
  since: number;
}

export interface S6Ride {
  x: number;
  z: number;
  state: number;
  since: number;
  pressure: S6Pressure;
  escorts: S6Escort[];
  /** Fallback control progress per gate (frames held). */
  control: number[];
}

function newPressure(): S6Pressure {
  return {
    count: 0,
    gates: S6.gates.map(() => 0),
    actions: S6.gates.map(() => 0),
    sealed: false,
    yardDenied: false,
  };
}

/** The corridor's courier data (or undefined). */
export function rideDef(p: Pursuit): S6RideDef | undefined {
  return CORRIDORS[p.corridor]?.s6;
}

/** Setup (from `setupPursuit`) for a corridor with an `s6` block. */
export function setupS6Ride(p: Pursuit, frame: number): void {
  const d = rideDef(p);
  if (!d) return;
  const c = CORRIDORS[p.corridor]!;
  const x = c.start + d.courier.lead;
  p.s6 = {
    x,
    z: laneZ(c, x, d.courier.lane),
    state: CourierRide.Ride,
    since: frame,
    pressure: newPressure(),
    escorts: d.gates.map(() => ({ id: 0, state: EscortState.Pending, since: frame })),
    control: d.gates.map(() => 0),
  };
}

/** The gate whose x-range holds `x` (index, -1: none). */
export function gateAt(d: S6RideDef, x: number): number {
  return d.gates.findIndex((g) => x >= g.from && x <= g.to);
}

function award(p: Pursuit, gate: number, slot: number, action: number): boolean {
  const s = p.s6!;
  const d = rideDef(p)!;
  const r = applyPressure(
    s.pressure,
    { kind: 'gate', gate: d.gates[gate]!.gate, by: slot, action },
    'hero',
  );
  if (!r.ok) return false;
  s.pressure = r.pressure;
  return true;
}

/** One frame (from `stepPursuit`, after the riders and the waves moved). */
export function stepS6Ride(
  world: World,
  p: Pursuit,
  inputs: readonly FrameInput[],
  heroes: ReadonlyMap<number, Fighter>,
): void {
  const s = p.s6;
  const d = rideDef(p);
  if (!s || !d) return;
  const c = CORRIDORS[p.corridor]!;
  const frame = world.frame;
  const riding = p.riders.filter((r) => r.state !== RiderState.Out && r.state !== RiderState.Done);
  const lead = riding.reduce<(typeof riding)[number] | undefined>(
    (a, r) => (!a || r.x > a.x ? r : a),
    undefined,
  );
  // The courier: ahead of the lead, closer inside a gate (his guarded position), at the Yard.
  if (p.phase !== PursuitPhase.Ride) {
    if (s.state !== CourierRide.Arrived) {
      s.state = CourierRide.Arrived;
      s.since = frame;
    }
  } else if (lead) {
    const g = gateAt(d, lead.x);
    const ahead = g >= 0 ? d.courier.guarded : d.courier.lead;
    const tx = Math.min(c.finish + fx(200), lead.x + ahead);
    s.x =
      s.x < tx
        ? Math.min(tx, s.x + lead.speed + COURIER_STEP)
        : Math.max(tx, s.x + lead.speed - COURIER_STEP);
    const lane = s.state === CourierRide.Evade ? 2 - d.courier.lane : d.courier.lane;
    const tz = laneZ(c, s.x, lane);
    s.z = s.z < tz ? Math.min(tz, s.z + fx(4)) : Math.max(tz, s.z - fx(4));
    if (s.state === CourierRide.Evade && frame - s.since < EVADE_FRAMES) {
      /* keeps the evasive route */
    } else {
      const want = g >= 0 ? CourierRide.Guarded : CourierRide.Ride;
      if (s.state !== want) {
        s.state = want;
        s.since = frame;
      }
    }
    if (g >= 0) mountedHits(p, g, frame, heroes);
  }
  stepEscorts(p, d, lead?.x ?? 0, frame);
  stepControls(p, d, inputs);
  // The seal at the finish: `yard_preparation_denied` is final.
  if (p.phase !== PursuitPhase.Ride && !s.pressure.sealed) {
    const r = applyPressure(s.pressure, { kind: 'yard-seal' }, 'canon');
    if (r.ok) s.pressure = r.pressure;
  }
}

/** A legal mounted hit on the guarded position earns the gate (first one only). */
function mountedHits(
  p: Pursuit,
  g: number,
  frame: number,
  heroes: ReadonlyMap<number, Fighter>,
): void {
  const s = p.s6!;
  const d = rideDef(p)!;
  for (const r of p.riders) {
    if (r.state !== RiderState.Action || r.action < 0) continue;
    const a = mountedKit(heroes.get(r.slot)?.hero ?? 0)[r.action];
    if (!a || a.slot === MountedSlot.Hop || a.slot === MountedSlot.Lean) continue;
    const t = frame - r.actionAt;
    if (t < a.startup || t >= a.startup + a.active) continue;
    const reachX = (a.slot === MountedSlot.Ultimate ? a.radius : a.reachX) + d.courier.hw;
    const reachZ = (a.slot === MountedSlot.Ultimate ? fx(400) : a.reachZ) + d.courier.hd;
    if (Math.abs(s.x - r.x) > reachX || Math.abs(s.z - r.z) > reachZ) continue;
    if (award(p, g, r.slot, PressureAction.Hit)) {
      s.state = CourierRide.Evade;
      s.since = frame;
    }
  }
}

function stepEscorts(p: Pursuit, d: S6RideDef, leadX: number, frame: number): void {
  const s = p.s6!;
  const c = CORRIDORS[p.corridor]!;
  d.gates.forEach((g, i) => {
    const e = s.escorts[i]!;
    if (e.state === EscortState.Pending && p.phase === PursuitPhase.Ride && leadX >= g.from) {
      // A Striker on a bike joins beside the courier (warned entry, like every Road Rider).
      const x = Math.max(p.camX + fx(200), s.x - fx(260));
      const r = addRoadRider(p, x, laneZ(c, x, g.lane), frame);
      e.id = r.id;
      e.state = EscortState.Riding;
      e.since = frame;
      return;
    }
    if (e.state !== EscortState.Riding) return;
    const r = p.enemies.find((x) => x.id === e.id);
    const down = !r || r.state === EnemyState.Crash || r.state === EnemyState.Down;
    if (down && frame - e.since < g.screen) {
      e.state = EscortState.Stopped;
      e.since = frame;
      // Attributed to the hero nearest the escort when it went down.
      const near = p.riders.reduce<(typeof p.riders)[number] | undefined>(
        (a, h) => (!a || Math.abs(h.x - (r?.x ?? 0)) < Math.abs(a.x - (r?.x ?? 0)) ? h : a),
        undefined,
      );
      award(p, i, near?.slot ?? 0, PressureAction.Escort);
      return;
    }
    // The screen completes (or the gate is behind the lead, or the ride ends): it escaped.
    const done = frame - e.since >= g.screen || leadX > g.to || p.phase !== PursuitPhase.Ride;
    if (down) {
      e.state = EscortState.Stopped;
      e.since = frame;
    } else if (done) {
      e.state = EscortState.Escaped;
      e.since = frame;
      if (r) breakAway(p, r, frame);
    }
  });
}

/** The fallback walkway: an on-foot hero holding Interact at a gate's service control. */
function stepControls(p: Pursuit, d: S6RideDef, inputs: readonly FrameInput[]): void {
  const s = p.s6!;
  d.gates.forEach((g, i) => {
    const on = p.riders.filter(
      (r) =>
        r.state === RiderState.OnFoot &&
        Math.abs(r.x - g.control) <= CONTROL_REACH &&
        ((inputs[r.slot]?.held ?? 0) & ActionBit.Interact) !== 0,
    );
    if (on.length === 0 || s.pressure.gates[d.gates[i]!.gate] !== 0) {
      s.control[i] = 0;
      return;
    }
    // Several heroes at one control are one hold (co-op duplicates add nothing).
    s.control[i] = (s.control[i] ?? 0) + 1;
    if (s.control[i]! >= g.need) {
      award(p, i, on[0]!.slot, PressureAction.Fallback);
      s.control[i] = 0;
    }
  });
}

/** Is an on-foot hero at a service control (the HUD's hold prompt)? */
export function atControl(p: Pursuit, slot: number): number {
  const d = rideDef(p);
  const r = p.riders.find((x) => x.slot === slot);
  if (!d || !r || r.state !== RiderState.OnFoot) return -1;
  return d.gates.findIndex((g) => Math.abs(r.x - g.control) <= CONTROL_REACH);
}

/**
 * The Yard state the ride leaves (§9): `yard_preparation_denied` and the escaped escorts (bit
 * per gate), the world options of the Yard room.
 */
export function yardState(p: Pursuit): { yardDenied: boolean; escorts: number; count: number } {
  const s = p.s6;
  if (!s) return { yardDenied: false, escorts: 0, count: 0 };
  let escorts = 0;
  s.escorts.forEach((e, i) => {
    if (e.state === EscortState.Escaped || e.state === EscortState.Riding) escorts |= 1 << i;
  });
  return { yardDenied: s.pressure.yardDenied, escorts, count: s.pressure.count };
}

/** Appends the courier ride (only for an `s6` corridor). */
export function encodeS6Ride(w: ByteWriter, s: S6Ride): void {
  w.u8(0xc7);
  for (const v of [s.x, s.z, s.since]) w.i32(v);
  w.u8(s.state);
  const pr = s.pressure;
  w.u8(pr.count | (pr.sealed ? 4 : 0) | (pr.yardDenied ? 8 : 0));
  for (let i = 0; i < pr.gates.length; i += 1) {
    w.u8(pr.gates[i]!);
    w.u8(pr.actions[i]!);
  }
  w.u32(s.escorts.length);
  for (const e of s.escorts) {
    w.i32(e.id);
    w.i32(e.since);
    w.u8(e.state);
  }
  for (const v of s.control) w.i32(v);
}
