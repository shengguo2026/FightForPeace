/**
 * M39c Stage 7 *Intercept the Cleanup Convoy* (spec §7.3, §14, §25.2; review 32 check 7; plan
 * docs/superpowers/plans/2026-12-27-m39c-stage7-corridor-crew-and-forum.md): the evacuated
 * Freight Service Corridor on the Council cargo bike, one per hero, each with finite Stability
 * (a 'dismount' mount: at zero it is set down safely and the hero goes on on foot). A hero may
 * also step off voluntarily: holding Interact while braking to the slowest pace parks the bike
 * safely. On foot the road is the same length and every gate has a marked control.
 *
 * The three Pressure Gates, in order, each succeed once on their first valid action and write
 * the M39a record (`gate`, source `hero`):
 *
 * - **Break the Screen**: a Shield Escort's screen line across one lane;
 * - **Clear the Barrier**: a cleanup barrier across one lane;
 * - **Stop the Credential Transfer**: the courier holding his case out at the gate reader.
 *
 * A valid action is a legal mounted move (not a hop or a lean) whose active frames reach the
 * gate's target while the rider is inside the gate, or an on-foot hero holding Interact at the
 * gate's control for its `need` (several heroes at one control are one hold). The courier's
 * arrival at the Exchange is fixed: the gates change only `exchangeSetup` (and the score). Bikes
 * never touch anyone, carry nothing and do not persist.
 */
import { fx } from '../math/fixed';
import { ActionBit } from '../input/bits';
import type { Fighter, FrameInput, World } from '../world/types';
import { MountedSlot, type S7RideDef } from '../combat/types';
import { type HlRecord, applyHl, exchangeSetup, newHlRecord } from '../objectives/hlledger';
import {
  type PkHubOutcome,
  type PkRecord,
  applyPk,
  newPkRecord,
  peaceHubOutcome,
} from '../objectives/intervention';
import { encodePkRecord } from '../shared/m40state';
import type { ByteWriter } from '../state/encode';
import {
  CORRIDORS,
  type HeroRider,
  type Pursuit,
  PursuitPhase,
  RideEvent,
  RiderState,
  laneZ,
  mountOf,
  mountedKit,
} from './pursuit';

/** The courier on the corridor. Numbers are encoded; never renumber. */
export const S7Courier = {
  /** Riding ahead (ENM-CREDCOUR-RIDE). */
  Ride: 0,
  /** Holding the case out at the transfer gate's reader (TRANSFER 0, 1). */
  Transfer: 1,
  /** Startled: the transfer stopped (TRANSFER 2), then riding on (TRANSFER 3). */
  Stopped: 2,
  /** At the Exchange (his arrival is fixed). */
  Arrived: 3,
} as const;

/** A gate's state. Numbers are encoded; never renumber. */
export const S7Gate = { Pending: 0, Open: 1, Won: 2, Passed: 3 } as const;

/** An on-foot hero this close to a gate's control (along the road) may hold it. */
export const S7_CONTROL_REACH = fx(110);
/** A gate target's half size (px) a mounted move must reach. */
const TARGET_HW = fx(70);
const TARGET_HD = fx(60);
/** The courier closes on his spot at most this fast (px per frame, above the lead's pace). */
const COURIER_STEP = fx(10);
/** Frames the courier stays startled after the transfer was stopped. */
const STARTLED = 50;

export interface S7Ride {
  x: number;
  z: number;
  state: number;
  since: number;
  /** The M39a record the gates write (only `gates` changes here). */
  record: HlRecord;
  gates: number[];
  /** On-foot control progress per gate (frames held). */
  control: number[];
  /** Voluntary step-off progress per player slot (frames). */
  stepOff: number[];
  /** M40d: the Stage 8 Hub's Intervention record (the Yard's seals, the gates won here). */
  pk?: PkRecord;
}

/** The corridor's Stage 7 data (or undefined). */
export function s7Def(p: Pursuit): S7RideDef | undefined {
  return CORRIDORS[p.corridor]?.s7;
}

/** Setup (from `setupPursuit`) for a corridor with an `s7` block. */
export function setupS7Ride(p: Pursuit, frame: number): void {
  const d = s7Def(p);
  if (!d) return;
  const c = CORRIDORS[p.corridor]!;
  const x = c.start + d.courier.lead;
  p.s7 = {
    x,
    z: laneZ(c, x, d.courier.lane),
    state: S7Courier.Ride,
    since: frame,
    record: newHlRecord(),
    gates: d.gates.map(() => S7Gate.Pending),
    control: d.gates.map(() => 0),
    stepOff: [0, 0],
  };
  // M40d: the Hub inherits the Yard's route state; its gates write the Intervention record.
  if (d.stage8) {
    let r = newPkRecord();
    for (let i = 0; i < d.stage8.seals; i += 1) {
      const w = applyPk(r, { kind: 'seal', seal: i }, 'formguard');
      if (w.ok) r = w.record;
    }
    p.s7.pk = r;
  }
}

/** The gate whose x-range holds `x` (index, -1: none). */
export function s7GateAt(d: S7RideDef, x: number): number {
  return d.gates.findIndex((g) => x >= g.from && x <= g.to);
}

/** Where gate `i`'s target stands on the road (fixed point). */
export function s7Target(p: Pursuit, i: number): { x: number; z: number } {
  const c = CORRIDORS[p.corridor]!;
  const g = s7Def(p)!.gates[i]!;
  return { x: g.target, z: laneZ(c, g.target, g.lane) };
}

function win(p: Pursuit, i: number): boolean {
  const s = p.s7!;
  const d = s7Def(p)!;
  if (s.gates[i] === S7Gate.Won) return false;
  if (s.pk) {
    // M40d: the Hub's gate writes the Intervention record (it can only improve the Yard's state).
    const w = applyPk(s.pk, { kind: 'gate', gate: d.gates[i]!.gate }, 'hero');
    if (!w.ok) return false;
    s.pk = w.record;
    s.gates[i] = S7Gate.Won;
    return true;
  }
  const r = applyHl(s.record, { kind: 'gate', gate: d.gates[i]!.gate }, 'hero');
  if (!r.ok) return false;
  s.record = r.record;
  s.gates[i] = S7Gate.Won;
  return true;
}

/**
 * The on-foot hold (from the rider step): an on-foot hero holding Interact at a gate's control
 * stops there to work it.
 */
export function s7Holding(p: Pursuit, r: HeroRider, input: FrameInput): boolean {
  const d = s7Def(p);
  if (!d || r.state !== RiderState.OnFoot || (input.held & ActionBit.Interact) === 0) return false;
  const i = d.gates.findIndex((g) => Math.abs(r.x - g.control) <= S7_CONTROL_REACH);
  return i >= 0 && p.s7!.gates[i] !== S7Gate.Won;
}

/** One frame (from `stepPursuit`, after the riders moved). */
export function stepS7Ride(
  world: World,
  p: Pursuit,
  inputs: readonly FrameInput[],
  heroes: ReadonlyMap<number, Fighter>,
): void {
  const s = p.s7;
  const d = s7Def(p);
  if (!s || !d) return;
  const c = CORRIDORS[p.corridor]!;
  const frame = world.frame;
  const B = mountOf(c);
  // A voluntary, safe step-off: Interact held while braking to the slowest pace.
  for (const r of p.riders) {
    const held = ((inputs[r.slot]?.held ?? 0) & ActionBit.Interact) !== 0;
    if (r.state === RiderState.Ride && held && r.speed <= B.min && p.phase === PursuitPhase.Ride) {
      s.stepOff[r.slot] = (s.stepOff[r.slot] ?? 0) + 1;
      if (s.stepOff[r.slot]! >= d.dismount) {
        r.state = RiderState.OnFoot;
        r.since = frame;
        r.event = RideEvent.Dismount;
        r.eventFrame = frame;
        s.stepOff[r.slot] = 0;
      }
    } else s.stepOff[r.slot] = 0;
  }
  const on = p.riders.filter((r) => r.state !== RiderState.Out && r.state !== RiderState.Done);
  const lead = on.reduce<HeroRider | undefined>((a, r) => (!a || r.x > a.x ? r : a), undefined);
  // Open the gate the lead is in; a gate the lead passed unwon is passed (nothing written).
  d.gates.forEach((g, i) => {
    if (!lead || s.gates[i] === S7Gate.Won || s.gates[i] === S7Gate.Passed) return;
    if (lead.x > g.to && p.riders.every((r) => r.x > g.to || !onRoad(r))) {
      s.gates[i] = S7Gate.Passed;
      return;
    }
    if (s.gates[i] === S7Gate.Pending && p.riders.some((r) => r.x >= g.from))
      s.gates[i] = S7Gate.Open;
  });
  stepCourier(p, d, lead, frame);
  mountedHits(p, d, frame, heroes);
  stepControls(p, d, inputs);
}

function onRoad(r: HeroRider): boolean {
  return r.state !== RiderState.Out && r.state !== RiderState.Done;
}

/** The courier: ahead of the lead, at the reader through the transfer gate, at the Exchange. */
function stepCourier(p: Pursuit, d: S7RideDef, lead: HeroRider | undefined, frame: number): void {
  const s = p.s7!;
  const c = CORRIDORS[p.corridor]!;
  if (p.phase !== PursuitPhase.Ride) {
    if (s.state !== S7Courier.Arrived) {
      s.state = S7Courier.Arrived;
      s.since = frame;
    }
    return;
  }
  if (!lead) return;
  const t = d.gates.findIndex((g) => g.gate === 2);
  const tg = d.gates[t]!;
  const reader = s.gates[t] === S7Gate.Open && lead.x >= tg.from && lead.x < tg.target;
  if (reader && s.state === S7Courier.Ride) {
    s.state = S7Courier.Transfer;
    s.since = frame;
  }
  if (s.state === S7Courier.Transfer && s.gates[t] === S7Gate.Won) {
    s.state = S7Courier.Stopped;
    s.since = frame;
  }
  if (s.state === S7Courier.Transfer && !reader) {
    s.state = S7Courier.Ride;
    s.since = frame;
  }
  if (s.state === S7Courier.Stopped && frame - s.since >= STARTLED) {
    s.state = S7Courier.Ride;
    s.since = frame;
  }
  const tx =
    s.state === S7Courier.Transfer
      ? tg.target
      : Math.min(c.finish + fx(200), lead.x + d.courier.lead);
  s.x =
    s.x < tx
      ? Math.min(tx, s.x + lead.speed + COURIER_STEP)
      : Math.max(tx, s.x + Math.min(lead.speed, 0) - COURIER_STEP);
  const tz = laneZ(c, s.x, s.state === S7Courier.Transfer ? tg.lane : d.courier.lane);
  s.z = s.z < tz ? Math.min(tz, s.z + fx(4)) : Math.max(tz, s.z - fx(4));
}

/** A legal mounted move reaching an open gate's target earns it (first one only). */
function mountedHits(
  p: Pursuit,
  d: S7RideDef,
  frame: number,
  heroes: ReadonlyMap<number, Fighter>,
): void {
  const s = p.s7!;
  for (const r of p.riders) {
    if (r.state !== RiderState.Action || r.action < 0) continue;
    const g = s7GateAt(d, r.x);
    if (g < 0 || s.gates[g] !== S7Gate.Open) continue;
    const a = mountedKit(heroes.get(r.slot)?.hero ?? 0)[r.action];
    if (!a || a.slot === MountedSlot.Hop || a.slot === MountedSlot.Lean) continue;
    const t = frame - r.actionAt;
    if (t < a.startup || t >= a.startup + a.active) continue;
    const at = d.gates[g]!.gate === 2 && s.state === S7Courier.Transfer ? s : s7Target(p, g);
    const reachX = (a.slot === MountedSlot.Ultimate ? a.radius : a.reachX) + TARGET_HW;
    const reachZ = (a.slot === MountedSlot.Ultimate ? fx(400) : a.reachZ) + TARGET_HD;
    if (Math.abs(at.x - r.x) > reachX || Math.abs(at.z - r.z) > reachZ) continue;
    win(p, g);
  }
}

/** The on-foot path: a hero holding Interact at an open gate's control. */
function stepControls(p: Pursuit, d: S7RideDef, inputs: readonly FrameInput[]): void {
  const s = p.s7!;
  d.gates.forEach((g, i) => {
    const on = p.riders.filter(
      (r) =>
        r.state === RiderState.OnFoot &&
        Math.abs(r.x - g.control) <= S7_CONTROL_REACH &&
        ((inputs[r.slot]?.held ?? 0) & ActionBit.Interact) !== 0,
    );
    if (on.length === 0 || s.gates[i] === S7Gate.Won) {
      s.control[i] = 0;
      return;
    }
    // Several heroes at one control are one hold (co-op duplicates add nothing).
    s.control[i] = (s.control[i] ?? 0) + 1;
    if (s.control[i]! >= g.need) {
      win(p, i);
      s.control[i] = 0;
    }
  });
}

/** Is an on-foot hero at a gate's control (the HUD's hold prompt)? -1: none. */
export function s7AtControl(p: Pursuit, slot: number): number {
  const d = s7Def(p);
  const r = p.riders.find((x) => x.slot === slot);
  if (!d || !r || r.state !== RiderState.OnFoot) return -1;
  return d.gates.findIndex(
    (g, i) => Math.abs(r.x - g.control) <= S7_CONTROL_REACH && p.s7!.gates[i] !== S7Gate.Won,
  );
}

/** The Exchange opening the corridor leaves (§7.3): denied, one barrier, or reinforced. */
export function s7Setup(p: Pursuit): ReturnType<typeof exchangeSetup> {
  return exchangeSetup(p.s7?.record ?? newHlRecord());
}

/** M40d: what the Hub leaves for the command floor (only a Stage 8 corridor; else null). */
export function s8Outcome(p: Pursuit): PkHubOutcome | null {
  return p.s7?.pk ? peaceHubOutcome(p.s7.pk) : null;
}

/** Appends the corridor state (only for an `s7` corridor). */
export function encodeS7Ride(w: ByteWriter, s: S7Ride): void {
  w.u8(0xc8);
  for (const v of [s.x, s.z, s.since]) w.i32(v);
  w.u8(s.state);
  w.u32(s.gates.length);
  for (let i = 0; i < s.gates.length; i += 1) {
    w.u8(s.gates[i]!);
    w.i32(s.control[i]!);
  }
  for (const g of s.record.gates) w.u8(g ? 1 : 0);
  for (const v of s.stepOff) w.i32(v);
  // M40d: only on the Stage 8 Hub, so every Stage 7 corridor encodes as before.
  if (s.pk) {
    w.u8(0xc9);
    encodePkRecord(w, s.pk);
  }
}
