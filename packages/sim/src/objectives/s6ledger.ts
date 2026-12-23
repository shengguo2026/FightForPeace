/**
 * M36a · Stage 6 *The Price of Leverage*: the infrastructure ledger and its four small records
 * as pure functions, and the 100-point grade on the shared M25 module (spec §7, §9, §11.2,
 * §13, §14.1, §23, §35.6; review 26 checks 3, 6–9 and 14, builder readings a and d; plan
 * docs/superpowers/plans/2026-12-16-m36a-stage6-frame.md, decisions 1–4 and 7).
 *
 * - **Ledger.** Five assets, each a count (0–3) of completed designated channels mapped on the
 *   M25 ladder `s6-asset` (Protected, Functional, Emergency Bypass). Only a channel on the
 *   asset's authority list (stages/stage6.yaml `ledger:`) can complete against it, each channel
 *   once; nothing else (physics, firearms, grenades, throws, carts, debris, contact) can write
 *   it, and a ladder never rises. The two optional results are written once.
 * - **Cargo** (§11.2): two groups, Secured → Damaged once, only by a finite Gunner's completed
 *   Cargo Breach from its held firing position.
 * - **Loads** (§14.1): three, each with its route history over the five states and legal steps.
 * - **Pressure** (§9): `courier_pressure_count` 0–3, gate ids, attribution and
 *   `yard_preparation_denied`, sealed at Solar Departure.
 * - **Robot** (§13): three interventions in the seven states of `RobotState`.
 *
 * Nothing here reads a world: M36b–M36e write the record (`RunStage6`, in the run; encoded only
 * when present, lesson P2). Numbers below are encoded: never renumber.
 */
import { STAGE_DATA } from '../combat/heroes.gen';
import type { StageDef, Stage6LedgerDef } from '../combat/types';
import { OBJECTIVES } from './state';
import { RobotState } from '../shared/state';
import { type GradeOutcome, type GradeRules, grade100 } from './grade';

export const AssetCondition = { Protected: 0, Functional: 1, EmergencyBypass: 2 } as const;
/** An optional result not yet written (0), or its first or second value. */
export const Optional = { Unset: 0, First: 1, Second: 2 } as const;
export const CargoState = { Secured: 0, Damaged: 1 } as const;
/** §14.1's five load states. */
export const LoadState = {
  SecuredOnApron: 0,
  Carried: 1,
  DroppedUnsecured: 2,
  SecuredInVehicle: 3,
  RecoveredAfterCombat: 4,
} as const;
/** The three interventions in station order (§13). */
export const Intervention6 = { Cover: 0, Lane: 1, Gate: 2 } as const;

/** Stage 6's stage file. */
export const STAGE6: StageDef = STAGE_DATA.find((s) => s.id === 'stage6')!;
/** Its ledger data. */
export const S6: Stage6LedgerDef = STAGE6.ledger!;
/** The five asset ids in encoded order (§35.3). */
export const S6_ASSETS: readonly string[] = S6.assets.map((a) => a.id);
export const BRIDGE = 0;
export const MICROGRID = 1;
export const LOGISTICS = 2;
export const ROBOT_BAY = 3;
export const TERMINAL = 4;
/** The highest count of completions an asset can reach (three designated channels each). */
export const MAX_COMPLETIONS = 3;

// --- the ledger --------------------------------------------------------------------------

export interface S6Ledger {
  /** Per asset: the channel indices (within its authority list) completed, in order. */
  completed: number[][];
  /** `Optional` per optional result (microgrid, robots). */
  optional: number[];
}

export function newS6Ledger(): S6Ledger {
  return { completed: S6_ASSETS.map(() => []), optional: S6.optional.map(() => Optional.Unset) };
}

export function copyS6Ledger(l: S6Ledger): S6Ledger {
  return { completed: l.completed.map((c) => [...c]), optional: [...l.optional] };
}

/** The ladder state index for a count of completions (`s6-asset`: 0, 1, 2 or more). */
export function conditionFor(completions: number): number {
  const ladder = OBJECTIVES.ladders.find((x) => x.id === S6.ladder)!;
  let state = 0;
  ladder.states.forEach((st, i) => {
    if (completions >= st.at) state = i;
  });
  return state;
}

/** An asset's condition (AssetCondition). */
export function assetCondition(l: S6Ledger, asset: number): number {
  return conditionFor(l.completed[asset]?.length ?? 0);
}

/**
 * What can write a ledger entry: only a completed warned channel (`channel`) names a channel
 * id. The other sources exist so the tests can prove they are refused (§7.2, §33.2).
 */
export type S6Source =
  | 'channel'
  | 'physics'
  | 'firearm'
  | 'grenade'
  | 'throw'
  | 'cart'
  | 'debris'
  | 'contact'
  | 'hero'
  | 'canon';

export type S6LedgerEvent =
  | { kind: 'complete'; asset: number; channel: string }
  | { kind: 'optional'; result: number; value: 1 | 2 };

export type S6Refusal =
  | 'source'
  | 'authority'
  | 'target'
  | 'repeat'
  | 'written'
  | 'state'
  | 'busy'
  | 'sealed'
  | 'position';

export type S6LedgerResult = { ok: true; ledger: S6Ledger } | { ok: false; reason: S6Refusal };

/** The channel's index on the asset's authority list, or -1 (not listed). */
export function authorityIndex(asset: number, channel: string): number {
  return S6.assets[asset]?.authority.indexOf(channel) ?? -1;
}

/**
 * Applies one ledger change, or refuses it; the input is never changed. A completion needs
 * the source `channel` and a channel listed for that asset, each channel once (so a ladder only
 * ever falls, and never past three completions). An optional result is written once, by
 * `canon` (the branch's end).
 */
export function applyS6Ledger(l: S6Ledger, e: S6LedgerEvent, source: S6Source): S6LedgerResult {
  const n = copyS6Ledger(l);
  if (e.kind === 'complete') {
    if (source !== 'channel') return { ok: false, reason: 'source' };
    if (!n.completed[e.asset]) return { ok: false, reason: 'target' };
    const i = authorityIndex(e.asset, e.channel);
    if (i < 0) return { ok: false, reason: 'authority' };
    if (n.completed[e.asset]!.includes(i)) return { ok: false, reason: 'repeat' };
    n.completed[e.asset]!.push(i);
    return { ok: true, ledger: n };
  }
  if (!S6.writers.optional?.includes(source)) return { ok: false, reason: 'source' };
  if (n.optional[e.result] === undefined) return { ok: false, reason: 'target' };
  if (n.optional[e.result] !== Optional.Unset) return { ok: false, reason: 'written' };
  n.optional[e.result] = e.value;
  return { ok: true, ledger: n };
}

/** The cause of each completion of an asset (its channel ids, in order; results screen). */
export function assetCauses(l: S6Ledger, asset: number): string[] {
  return (l.completed[asset] ?? []).map((i) => S6.assets[asset]!.authority[i]!);
}

// --- cargo (§11.2) ------------------------------------------------------------------------

export interface S6Cargo {
  state: number;
  /** The enemies hold this group's linked firing position. */
  position: boolean;
  /** The Cargo Breach completed (the one downgrade). */
  breached: boolean;
  /** The kit index (+1) of the Gunner whose breach completed (0: none). */
  cause: number;
  /** Breach channels interrupted. */
  interruptions: number;
}

export type S6CargoEvent =
  | { kind: 'cargo-position'; cargo: number; held: boolean }
  | { kind: 'cargo-interrupt'; cargo: number }
  | { kind: 'cargo-breach'; cargo: number; cause: number };

const newCargo = (): S6Cargo => ({
  state: CargoState.Secured,
  position: false,
  breached: false,
  cause: 0,
  interruptions: 0,
});

/** May `role` (a kit id, `hero` or `canon`) make a record change of this kind? */
export function s6Writer(kind: string, role: string): boolean {
  return S6.writers[kind]?.includes(role) ?? false;
}

/**
 * One cargo change by `role`. The firing position is held or lost by Gunners; a hero
 * interrupts a breach; a breach completes only from a held position on a Secured group, once
 * (Damaged is final; nothing else downgrades cargo).
 */
export function applyCargo(
  list: readonly S6Cargo[],
  e: S6CargoEvent,
  role: string,
): { ok: true; cargo: S6Cargo[] } | { ok: false; reason: S6Refusal } {
  const kind = e.kind === 'cargo-position' ? 'cargo-position' : e.kind;
  if (!s6Writer(kind, role)) return { ok: false, reason: 'source' };
  const n = list.map((c) => ({ ...c }));
  const c = n[e.cargo];
  if (!c) return { ok: false, reason: 'target' };
  if (c.state === CargoState.Damaged) return { ok: false, reason: 'state' };
  if (e.kind === 'cargo-position') {
    if (c.position === e.held) return { ok: false, reason: 'state' };
    c.position = e.held;
  } else if (e.kind === 'cargo-interrupt') {
    c.interruptions += 1;
  } else {
    if (!c.position) return { ok: false, reason: 'position' };
    c.state = CargoState.Damaged;
    c.breached = true;
    c.cause = e.cause + 1;
  }
  return { ok: true, cargo: n };
}

// --- loads (§14.1) ------------------------------------------------------------------------

export interface S6Load {
  state: number;
  /** Every state the load passed through, in order (the first is SecuredOnApron). */
  history: number[];
}

export type S6LoadEvent =
  | { kind: 'load-pickup' | 'load-drop' | 'load-resume' | 'load-vehicle'; load: number }
  | { kind: 'load-recover' };

const newLoad = (): S6Load => ({
  state: LoadState.SecuredOnApron,
  history: [LoadState.SecuredOnApron],
});

/** The legal steps (§14.1): from → to, by kind. */
const LOAD_STEPS: Readonly<Record<string, readonly [number, number][]>> = {
  'load-pickup': [[LoadState.SecuredOnApron, LoadState.Carried]],
  'load-drop': [[LoadState.Carried, LoadState.DroppedUnsecured]],
  'load-resume': [[LoadState.DroppedUnsecured, LoadState.Carried]],
  'load-vehicle': [[LoadState.Carried, LoadState.SecuredInVehicle]],
};

/**
 * One load change by `role`. Strikers pick up, resume and secure in the vehicle; a hero's
 * interruption drops a carried load at its marker; heroes never carry one. `load-recover`
 * (canon: the final hostile fell) moves every carried, dropped or vehicle-secured load to
 * RecoveredAfterCombat at once; a load still on the apron stays there.
 */
export function applyLoad(
  list: readonly S6Load[],
  e: S6LoadEvent,
  role: string,
): { ok: true; loads: S6Load[] } | { ok: false; reason: S6Refusal } {
  if (!s6Writer(e.kind, role)) return { ok: false, reason: 'source' };
  const n = list.map((x) => ({ state: x.state, history: [...x.history] }));
  if (e.kind === 'load-recover') {
    if (n.some((x) => x.state === LoadState.RecoveredAfterCombat))
      return { ok: false, reason: 'written' };
    for (const x of n)
      if (x.state !== LoadState.SecuredOnApron) {
        x.state = LoadState.RecoveredAfterCombat;
        x.history.push(x.state);
      }
    return { ok: true, loads: n };
  }
  const x = n[e.load];
  if (!x) return { ok: false, reason: 'target' };
  const step = LOAD_STEPS[e.kind]!.find(([from]) => from === x.state);
  if (!step) return { ok: false, reason: 'state' };
  x.state = step[1];
  x.history.push(x.state);
  return { ok: true, loads: n };
}

// --- pursuit pressure (§9) ----------------------------------------------------------------

export interface S6Pressure {
  /** `courier_pressure_count`, 0–3. */
  count: number;
  /** Per gate: the player slot (+1) whose action earned it (0: not earned). */
  gates: number[];
  /** Per gate: the action that earned it (1 mounted hit, 2 escort stopped, 3 fallback control). */
  actions: number[];
  /** Sealed at Solar Departure (`yard_preparation_denied` is then final). */
  sealed: boolean;
  yardDenied: boolean;
}

export const PressureAction = { Hit: 1, Escort: 2, Fallback: 3 } as const;

export type S6PressureEvent =
  { kind: 'gate'; gate: number; by: number; action: number } | { kind: 'yard-seal' };

const newPressure = (): S6Pressure => ({
  count: 0,
  gates: S6.gates.map(() => 0),
  actions: S6.gates.map(() => 0),
  sealed: false,
  yardDenied: false,
});

/** Two or three Pressure events deny the jammer (§9). */
export const YARD_DENIAL = 2;

/**
 * One pressure change. Each gate awards at most one shared event through its first valid
 * action (repeats, co-op duplicates and delay add nothing); the seal at Solar Departure stores
 * `yard_preparation_denied` (two or more events) and closes the record.
 */
export function applyPressure(
  p: S6Pressure,
  e: S6PressureEvent,
  role: string,
): { ok: true; pressure: S6Pressure } | { ok: false; reason: S6Refusal } {
  if (!s6Writer(e.kind, role)) return { ok: false, reason: 'source' };
  if (p.sealed) return { ok: false, reason: 'sealed' };
  const n: S6Pressure = { ...p, gates: [...p.gates], actions: [...p.actions] };
  if (e.kind === 'yard-seal') {
    n.sealed = true;
    n.yardDenied = n.count >= YARD_DENIAL;
    return { ok: true, pressure: n };
  }
  if (n.gates[e.gate] === undefined) return { ok: false, reason: 'target' };
  if (n.gates[e.gate] !== 0) return { ok: false, reason: 'repeat' };
  if (e.action < PressureAction.Hit || e.action > PressureAction.Fallback)
    return { ok: false, reason: 'state' };
  n.gates[e.gate] = e.by + 1;
  n.actions[e.gate] = e.action;
  n.count += 1;
  return { ok: true, pressure: n };
}

// --- the supervised robot (§13) -----------------------------------------------------------

export interface S6Robot {
  state: number;
  /** The one failed approach happened (the next disruption consumes without effect). */
  disrupted: boolean;
  /** Consumed by a successful activation (false: consumed by a second disruption). */
  effect: boolean;
}

export type S6RobotEvent = {
  kind: 'robot-request' | 'robot-disrupt' | 'robot-ready' | 'robot-activate' | 'robot-end';
  station: number;
};

const newRobot = (): S6Robot => ({ state: RobotState.Unused, disrupted: false, effect: false });

/**
 * One robot change. A hero requests an Unused or RetryAvailable intervention (only one is
 * approaching or active at once); a warned disruption before activation sends the first
 * approach to Disrupted, then Cooldown (`robot-ready` once to Cooldown, again to RetryAvailable),
 * and consumes the retry without effect; activation (canon) makes it Active and its end
 * Consumed with effect. Every other step is refused.
 */
export function applyRobot(
  list: readonly S6Robot[],
  e: S6RobotEvent,
  role: string,
): { ok: true; robot: S6Robot[] } | { ok: false; reason: S6Refusal } {
  const writer = e.kind === 'robot-end' ? 'robot-activate' : e.kind;
  if (!s6Writer(writer, role)) return { ok: false, reason: 'source' };
  const n = list.map((r) => ({ ...r }));
  const r = n[e.station];
  if (!r) return { ok: false, reason: 'target' };
  const busy = n.some(
    (x, i) =>
      i !== e.station && (x.state === RobotState.Approaching || x.state === RobotState.Active),
  );
  switch (e.kind) {
    case 'robot-request':
      if (r.state !== RobotState.Unused && r.state !== RobotState.RetryAvailable)
        return { ok: false, reason: 'state' };
      if (busy) return { ok: false, reason: 'busy' };
      r.state = RobotState.Approaching;
      break;
    case 'robot-disrupt':
      if (r.state !== RobotState.Approaching) return { ok: false, reason: 'state' };
      if (r.disrupted) {
        r.state = RobotState.Consumed;
        r.effect = false;
      } else {
        r.state = RobotState.Disrupted;
        r.disrupted = true;
      }
      break;
    case 'robot-ready':
      if (r.state === RobotState.Disrupted) r.state = RobotState.Cooldown;
      else if (r.state === RobotState.Cooldown) r.state = RobotState.RetryAvailable;
      else return { ok: false, reason: 'state' };
      break;
    case 'robot-activate':
      if (r.state !== RobotState.Approaching) return { ok: false, reason: 'state' };
      r.state = RobotState.Active;
      break;
    case 'robot-end':
      if (r.state !== RobotState.Active) return { ok: false, reason: 'state' };
      r.state = RobotState.Consumed;
      r.effect = true;
      break;
  }
  return { ok: true, robot: n };
}

// --- the whole record ---------------------------------------------------------------------

export interface S6Record {
  ledger: S6Ledger;
  cargo: S6Cargo[];
  loads: S6Load[];
  pressure: S6Pressure;
  robot: S6Robot[];
}

export function newS6Record(): S6Record {
  return {
    ledger: newS6Ledger(),
    cargo: S6.cargo.map(newCargo),
    loads: S6.loads.map(newLoad),
    pressure: newPressure(),
    robot: S6.stations.map(newRobot),
  };
}

export function copyS6Record(r: S6Record): S6Record {
  return {
    ledger: copyS6Ledger(r.ledger),
    cargo: r.cargo.map((c) => ({ ...c })),
    loads: r.loads.map((x) => ({ state: x.state, history: [...x.history] })),
    pressure: { ...r.pressure, gates: [...r.pressure.gates], actions: [...r.pressure.actions] },
    robot: r.robot.map((x) => ({ ...x })),
  };
}

// --- the run record (encoded only on Stage 6) ---------------------------------------------

/**
 * M36a: the record as the run keeps it (`RunJourney.s6`): small integers, packed.
 * Asset: the completed channel indices, 2 bits each from bit 2 (bits 0–1: the count).
 * Cargo: state (bit 0), position (bit 1), breached (bit 2), cause (bits 3–10), interruptions
 * (bits 11–18). Load: state (bits 0–2), then 3 bits per history step (at most 9 steps).
 * Pressure: count (bits 0–1), sealed (bit 2), denied (bit 3), per gate slot+1 (2 bits) and
 * action (2 bits) from bit 4. Robot: state (bits 0–2), disrupted (bit 3), effect (bit 4).
 */
export interface RunStage6 {
  assets: number[];
  optional: number[];
  cargo: number[];
  loads: number[];
  pressure: number;
  robot: number[];
  /**
   * M36d: Tomas Rell's escape at the Marshal (§20): always the canon outcome, with no cause
   * field (nobody is credited or blamed). Absent until *The Line Is Cut* played.
   */
  tomas?: 'canon';
  /** M36d: the Reversal Chain as the fight left it (ChainState; absent before the fight). */
  reversal?: number;
}

const HISTORY_STEPS = 9;

export function packS6Record(r: S6Record): RunStage6 {
  const p = r.pressure;
  let pressure = p.count | ((p.sealed ? 1 : 0) << 2) | ((p.yardDenied ? 1 : 0) << 3);
  p.gates.forEach((g, i) => {
    pressure |= ((g & 3) | ((p.actions[i]! & 3) << 2)) << (4 + i * 4);
  });
  return {
    assets: r.ledger.completed.map((c) =>
      c.reduce((v, ch, i) => v | ((ch & 3) << (2 + i * 2)), Math.min(3, c.length)),
    ),
    optional: [...r.ledger.optional],
    cargo: r.cargo.map(
      (c) =>
        c.state |
        ((c.position ? 1 : 0) << 1) |
        ((c.breached ? 1 : 0) << 2) |
        ((c.cause & 255) << 3) |
        (Math.min(255, c.interruptions) << 11),
    ),
    loads: r.loads.map((x) =>
      x.history
        .slice(0, HISTORY_STEPS)
        .reduce((v, st, i) => v | ((st & 7) << (3 + i * 3)), x.state & 7),
    ),
    pressure,
    robot: r.robot.map((x) => x.state | ((x.disrupted ? 1 : 0) << 3) | ((x.effect ? 1 : 0) << 4)),
  };
}

export function unpackS6Record(r: RunStage6): S6Record {
  const gates = S6.gates.map((_, i) => (r.pressure >> (4 + i * 4)) & 3);
  const actions = S6.gates.map((_, i) => (r.pressure >> (6 + i * 4)) & 3);
  return {
    ledger: {
      completed: r.assets.map((v) =>
        Array.from({ length: v & 3 }, (_, i) => (v >> (2 + i * 2)) & 3),
      ),
      optional: [...r.optional],
    },
    cargo: r.cargo.map((v) => ({
      state: v & 1,
      position: ((v >> 1) & 1) === 1,
      breached: ((v >> 2) & 1) === 1,
      cause: (v >> 3) & 255,
      interruptions: (v >> 11) & 255,
    })),
    loads: r.loads.map((v) => {
      const history: number[] = [];
      for (let i = 0; i < HISTORY_STEPS; i++) {
        const st = (v >> (3 + i * 3)) & 7;
        // Every history starts on the apron (0); a later 0 is the end of the history.
        if (i > 0 && st === 0) break;
        history.push(st);
      }
      return { state: v & 7, history };
    }),
    pressure: {
      count: r.pressure & 3,
      sealed: ((r.pressure >> 2) & 1) === 1,
      yardDenied: ((r.pressure >> 3) & 1) === 1,
      gates,
      actions,
    },
    robot: r.robot.map((v) => ({
      state: v & 7,
      disrupted: ((v >> 3) & 1) === 1,
      effect: ((v >> 4) & 1) === 1,
    })),
  };
}

export function newRunStage6(): RunStage6 {
  return packS6Record(newS6Record());
}

export function copyRunStage6(r: RunStage6): RunStage6 {
  return {
    assets: [...r.assets],
    optional: [...r.optional],
    cargo: [...r.cargo],
    loads: [...r.loads],
    pressure: r.pressure,
    robot: [...r.robot],
    ...(r.tomas ? { tomas: r.tomas } : {}),
    ...(r.reversal !== undefined ? { reversal: r.reversal } : {}),
  };
}

/**
 * A continue's merge (§22.2): restoring never repairs, refills, rerolls or improves anything,
 * so the record stays as it is now.
 */
export function mergeRunStage6(_back: RunStage6, now: RunStage6): RunStage6 {
  return copyRunStage6(now);
}

/** The run record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeRunStage6(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunStage6,
): void {
  w.u8(0x36);
  for (const list of [r.assets, r.optional, r.cargo, r.loads, r.robot]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(r.pressure);
  // M36d: only once the Marshal fight wrote them (earlier records hash as before).
  if (r.tomas) w.u8(0x7e);
  if (r.reversal !== undefined) w.i32(r.reversal);
}

// --- inserts, measures and the grade ------------------------------------------------------

/** The *Leverage Retained* inserts (§35.4): I01–I05 per asset, I06, I07, I08. */
export const S6_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07', 'i08'] as const;
export type S6Insert = (typeof S6_INSERTS)[number];
/** At most this many asset inserts (I01–I05) play (plan decision 7). */
export const MAX_ASSET_INSERTS = 4;

/**
 * The inserts a ledger earns (plan decision 7), in play order: I01–I05 for each asset that
 * ends Protected or Functional (at most four, in asset order), then I06 (Microgrid
 * Stabilized) and I07 (the history alcove: technicians and robots Protected), then I08 once
 * (repairs) when any asset ends Functional or Emergency Bypass.
 */
export function stage6Inserts(l: S6Ledger): S6Insert[] {
  const out: S6Insert[] = [];
  for (let a = 0; a < S6_ASSETS.length && out.length < MAX_ASSET_INSERTS; a++)
    if (assetCondition(l, a) !== AssetCondition.EmergencyBypass) out.push(S6_INSERTS[a]!);
  if (l.optional[0] === Optional.First) out.push('i06');
  if (l.optional[1] === Optional.First) out.push('i07');
  if (S6_ASSETS.some((_, a) => assetCondition(l, a) !== AssetCondition.Protected)) out.push('i08');
  return out;
}

/** What the grade reads besides the record (M36e measures them on the route). */
export interface S6Measures {
  /** Combat Mastery share, 0–100 (the M25 combat measure). */
  combat: number;
  /** Emergency Response without the loads (corridors, warned interruptions, recoveries), 0–100. */
  response: number;
  /** Tactical Discipline without the cargo (finite arms, Collateral Care), 0–100. */
  discipline: number;
  /** Hero and Team Resilience, 0–100. */
  resilience: number;
  /** Completed optional branches (0–2). */
  branches: number;
  /** A continue was used (no grade, §23). */
  continued: boolean;
  /** Cheat-Assisted (no grade). */
  cheat: boolean;
  /** Party Changed (§22.4: no grade). */
  partyChanged: boolean;
}

const clamp = (x: number) => Math.max(0, Math.min(100, Math.trunc(x)));
const avg = (xs: readonly number[]) =>
  xs.length === 0 ? 100 : xs.reduce((n, x) => n + x, 0) / xs.length;

/** Infrastructure Protection points: per asset 6 / 4 / 2 (§23). */
export function infrastructurePoints(l: S6Ledger): number {
  return S6_ASSETS.reduce((n, _, a) => n + S6.points[assetCondition(l, a)]!, 0);
}

/** A load's interception share: on the apron full, recovered after combat an incident. */
function loadShare(x: S6Load): number {
  return x.state === LoadState.SecuredOnApron ? 100 : S6.loadIncident;
}

/**
 * The five category inputs (share 0–100 and the value shown), in the stage file's order:
 * Combat Mastery, Infrastructure Protection, Emergency Response (load interception is
 * `loadPart` percent of it), Tactical Discipline (the two cargo groups are `cargoPart`
 * percent), Hero and Team Resilience.
 */
export function stage6Inputs(
  r: S6Record,
  m: S6Measures,
): { id: string; weight: number; share: number; value: string }[] {
  const weight = (id: string) => STAGE6.grade.categories.find((c) => c.id === id)!.weight;
  const infra = infrastructurePoints(r.ledger);
  // The share whose truncated points give exactly the infrastructure points.
  const infraShare = Math.min(100, Math.ceil((infra * 100) / weight('infrastructure')));
  const loads = avg(r.loads.map(loadShare));
  const cargo = avg(r.cargo.map((c) => (c.state === CargoState.Secured ? 100 : 0)));
  const response = clamp((clamp(m.response) * (100 - S6.loadPart) + loads * S6.loadPart) / 100);
  const discipline = clamp(
    (clamp(m.discipline) * (100 - S6.cargoPart) + cargo * S6.cargoPart) / 100,
  );
  const onApron = r.loads.filter((x) => x.state === LoadState.SecuredOnApron).length;
  const secured = r.cargo.filter((c) => c.state === CargoState.Secured).length;
  return [
    {
      id: 'combat',
      weight: weight('combat'),
      share: clamp(m.combat),
      value: `${clamp(m.combat)}%`,
    },
    {
      id: 'infrastructure',
      weight: weight('infrastructure'),
      share: infraShare,
      value: `${infra}`,
    },
    {
      id: 'response',
      weight: weight('response'),
      share: response,
      value: `${onApron}/${r.loads.length}`,
    },
    {
      id: 'discipline',
      weight: weight('discipline'),
      share: discipline,
      value: `${secured}/${r.cargo.length}`,
    },
    {
      id: 'resilience',
      weight: weight('resilience'),
      share: clamp(m.resilience),
      value: `${clamp(m.resilience)}%`,
    },
  ];
}

/** The rank thresholds of Stage 6 (S 90, A 78, B 65, C 50; D below). */
export const S6_RANKS: readonly number[] = STAGE6.grade.ranks;

export interface Stage6Grade extends GradeOutcome {
  /** Shown score: grade points × 1,000 (§35.6). */
  score: number;
  /** Leaderboard bonus beside the grade: 2,500 per completed branch (never in the rank). */
  bonus: number;
}

/**
 * The 100-point Stage 6 grade (§23, §35.6) on the shared M25 `grade100`: five categories,
 * thresholds S 90, A 78, B 65, C 50 and D below; Continued, Cheat-Assisted and Party Changed
 * runs get no grade (and no bonus). The shown score is points × 1,000.
 */
export function stage6Grade(r: S6Record, m: S6Measures): Stage6Grade {
  const rules: GradeRules = { ranks: S6_RANKS, caps: [] };
  // Guo 2026-12-23 (M36e): a continued run is ranked, as on every other stage.
  const noGrade = m.cheat || m.partyChanged;
  const g = grade100(rules, stage6Inputs(r, m), [], noGrade);
  const branches = Math.max(0, Math.min(2, m.branches));
  return {
    ...g,
    score: g.points * S6.pointScale,
    bonus: noGrade ? 0 : branches * S6.branchPoints,
  };
}
