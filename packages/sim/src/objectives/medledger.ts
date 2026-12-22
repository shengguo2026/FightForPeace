/**
 * M34a · *The Medicine Road*: the Four-Part Medical Delivery Ledger and the 100-point Medical
 * Escort Grade as pure functions (spec §8, §18, §32.3; review 22 check 7, builder reading c;
 * plan docs/superpowers/plans/2026-12-14-m34a-medicine-road-frame.md, decisions 1–3 and 7).
 *
 * The Ledger has four parts: the clinic vehicle (Roadworthy, Damaged, Stabilized), the six
 * marked cases (custody Secured, Displaced, Recovered; seal Intact, Scuffed; a one-way
 * Recovered lock; a case history), the two repairs (Ready, Interrupted, Completed, with an
 * interruption count) and the route obstructions (Blocked, Being Cleared, Reopened, with a
 * fallback flag). Every change goes through `applyMed`, which refuses every illegal step and
 * every source the data's authority list does not name (§8.5). Nothing here reads a world:
 * M34b–M34d only write the record (`RunMedicine`, in the run; encoded only when present,
 * lesson P2).
 *
 * Numbers below are encoded in the run record: never renumber.
 */
import { MEDICINE_ROAD_DATA } from '../combat/heroes.gen';
import type { MedicineRoadDef } from '../combat/types';
import { type ConditionCap, type GradeOutcome, type GradeRules, grade100 } from './grade';

export const VehicleState = { Roadworthy: 0, Damaged: 1, Stabilized: 2 } as const;
export const Custody = { Secured: 0, Displaced: 1, Recovered: 2 } as const;
export const Seal = { Intact: 0, Scuffed: 1 } as const;
export const RepairState = { Ready: 0, Interrupted: 1, Completed: 2 } as const;
export const Clearance = { Blocked: 0, BeingCleared: 1, Reopened: 2 } as const;

/** The mission data (packages/data/missions/medicineroad.yaml). */
export const MEDICINE_ROAD: MedicineRoadDef = MEDICINE_ROAD_DATA!;
/** The six case ids in encoded order (§32.4). */
export const MED_CASES: readonly string[] = MEDICINE_ROAD.ledger.cases.map((c) => c.id);
/** The two repairs in encoded order: the wheel assembly, then the cargo frame (§32.3). */
export const MED_REPAIRS: readonly string[] = MEDICINE_ROAD.ledger.repairs;
export const WHEEL = 0;
export const FRAME = 1;

export interface MedCase {
  custody: number;
  seal: number;
  /** One-way: a Recovered case is never targeted again (§8.2). */
  locked: boolean;
  /** The case's continuous removal-to-recovery history: 0 none, else its id (§8.2, §18.3). */
  history: number;
}

export interface MedRepair {
  state: number;
  interruptions: number;
}

export interface MedObstruction {
  state: number;
  /** Reopened by the fixed fallback (no tool needed, §8.4; it caps nothing). */
  fallback: boolean;
}

export interface MedLedger {
  vehicle: number;
  cases: MedCase[];
  repairs: MedRepair[];
  obstructions: MedObstruction[];
}

/** A fresh ledger: every case Secured and Intact, both repairs Ready, the vehicle Roadworthy. */
export function newMedLedger(obstructions = 0): MedLedger {
  return {
    vehicle: VehicleState.Roadworthy,
    cases: MED_CASES.map(() => ({
      custody: Custody.Secured,
      seal: Seal.Intact,
      locked: false,
      history: 0,
    })),
    repairs: MED_REPAIRS.map(() => ({ state: RepairState.Ready, interruptions: 0 })),
    obstructions: Array.from({ length: obstructions }, () => ({
      state: Clearance.Blocked,
      fallback: false,
    })),
  };
}

export function copyMedLedger(l: MedLedger): MedLedger {
  return {
    vehicle: l.vehicle,
    cases: l.cases.map((c) => ({ ...c })),
    repairs: l.repairs.map((r) => ({ ...r })),
    obstructions: l.obstructions.map((o) => ({ ...o })),
  };
}

/** One ledger change (§8): its kind and, where it has one, its target index. */
export type MedEvent =
  | { kind: 'vehicle-damage' }
  | { kind: 'vehicle-stabilize' }
  | { kind: 'case-displace' | 'case-scuff' | 'case-recover'; case: number }
  | { kind: 'repair-interrupt' | 'repair-complete'; repair: number }
  | {
      kind:
        | 'obstruction-clear'
        | 'obstruction-interrupt'
        | 'obstruction-reopen'
        | 'obstruction-fallback';
      obstruction: number;
    };

/** Why a change was refused (tests and the Lab name it). */
export type MedRefusal =
  'authority' | 'target' | 'locked' | 'state' | 'frame-repaired' | 'repairs-open';

export type MedResult = { ok: true; ledger: MedLedger } | { ok: false; reason: MedRefusal };

/** May `source` (a role id, `hero` or `canon`) make this change (§8.5)? */
export function medAuthorized(kind: MedEvent['kind'], source: string): boolean {
  return MEDICINE_ROAD.ledger.authority[kind]?.includes(source) ?? false;
}

const refuse = (reason: MedRefusal): MedResult => ({ ok: false, reason });

/**
 * Applies one ledger change made by `source`, or refuses it. The input is never changed; a
 * success returns a new ledger. Refused: any source not on the change's authority list, a
 * missing target, a Recovered case displaced again, a seal returning to Intact (no change
 * does that), a Completed repair reopened or interrupted, a Reopened obstruction blocked again,
 * vehicle damage once the cargo-frame repair is Completed (§32.3), and Stabilized except from
 * Damaged with both repairs Completed. Both repairs Completed on a Damaged vehicle make it
 * Stabilized at once (§8.1).
 */
export function applyMed(l: MedLedger, e: MedEvent, source: string): MedResult {
  if (!medAuthorized(e.kind, source)) return refuse('authority');
  const n = copyMedLedger(l);
  switch (e.kind) {
    case 'vehicle-damage':
      if (n.repairs[FRAME]!.state === RepairState.Completed) return refuse('frame-repaired');
      if (n.vehicle !== VehicleState.Roadworthy) return refuse('state');
      n.vehicle = VehicleState.Damaged;
      return { ok: true, ledger: n };
    case 'vehicle-stabilize':
      if (n.vehicle !== VehicleState.Damaged) return refuse('state');
      if (n.repairs.some((r) => r.state !== RepairState.Completed)) return refuse('repairs-open');
      n.vehicle = VehicleState.Stabilized;
      return { ok: true, ledger: n };
    case 'case-displace':
    case 'case-scuff':
    case 'case-recover': {
      const c = n.cases[e.case];
      if (!c) return refuse('target');
      if (c.locked) return refuse('locked');
      if (e.kind === 'case-displace') {
        if (c.custody !== Custody.Secured) return refuse('state');
        c.custody = Custody.Displaced;
        // A Recovered case is locked, so a case has at most one history: its own number.
        c.history = e.case + 1;
      } else if (e.kind === 'case-scuff') {
        // The warned escape consequence of a carrier holding it (§8.2): once, never back.
        if (c.custody !== Custody.Displaced || c.seal !== Seal.Intact) return refuse('state');
        c.seal = Seal.Scuffed;
      } else {
        if (c.custody !== Custody.Displaced) return refuse('state');
        c.custody = Custody.Recovered;
        c.locked = true;
      }
      return { ok: true, ledger: n };
    }
    case 'repair-interrupt':
    case 'repair-complete': {
      const r = n.repairs[e.repair];
      if (!r) return refuse('target');
      if (r.state === RepairState.Completed) return refuse('state');
      if (e.kind === 'repair-interrupt') {
        r.state = RepairState.Interrupted;
        r.interruptions += 1;
      } else {
        r.state = RepairState.Completed;
        if (
          n.vehicle === VehicleState.Damaged &&
          n.repairs.every((x) => x.state === RepairState.Completed)
        )
          n.vehicle = VehicleState.Stabilized;
      }
      return { ok: true, ledger: n };
    }
    default: {
      const o = n.obstructions[e.obstruction];
      if (!o) return refuse('target');
      if (o.state === Clearance.Reopened) return refuse('state');
      if (e.kind === 'obstruction-clear') {
        if (o.state !== Clearance.Blocked) return refuse('state');
        o.state = Clearance.BeingCleared;
      } else if (e.kind === 'obstruction-interrupt') {
        if (o.state !== Clearance.BeingCleared) return refuse('state');
        o.state = Clearance.Blocked;
      } else if (e.kind === 'obstruction-reopen') {
        if (o.state !== Clearance.BeingCleared) return refuse('state');
        o.state = Clearance.Reopened;
      } else {
        o.state = Clearance.Reopened;
        o.fallback = true;
      }
      return { ok: true, ledger: n };
    }
  }
}

// --- the run record (encoded only on The Medicine Road) -------------------------------------

/**
 * M34a: the ledger as the run keeps it (`RunJourney.mr`): small integers, packed per item.
 * Case: custody (bits 0–1), seal (bit 2), lock (bit 3), history (bits 4–7). Repair: state
 * (bits 0–1), interruptions (bits 2–9). Obstruction: state (bits 0–1), fallback (bit 2).
 */
export interface RunMedicine {
  vehicle: number;
  cases: number[];
  repairs: number[];
  obstructions: number[];
}

export function packMedLedger(l: MedLedger): RunMedicine {
  return {
    vehicle: l.vehicle,
    cases: l.cases.map(
      (c) => c.custody | (c.seal << 2) | ((c.locked ? 1 : 0) << 3) | ((c.history & 15) << 4),
    ),
    repairs: l.repairs.map((r) => r.state | (Math.min(255, r.interruptions) << 2)),
    obstructions: l.obstructions.map((o) => o.state | ((o.fallback ? 1 : 0) << 2)),
  };
}

export function unpackMedLedger(r: RunMedicine): MedLedger {
  return {
    vehicle: r.vehicle,
    cases: r.cases.map((v) => ({
      custody: v & 3,
      seal: (v >> 2) & 1,
      locked: ((v >> 3) & 1) === 1,
      history: (v >> 4) & 15,
    })),
    repairs: r.repairs.map((v) => ({ state: v & 3, interruptions: (v >> 2) & 255 })),
    obstructions: r.obstructions.map((v) => ({ state: v & 3, fallback: ((v >> 2) & 1) === 1 })),
  };
}

export function newRunMedicine(obstructions = 0): RunMedicine {
  return packMedLedger(newMedLedger(obstructions));
}

export function copyRunMedicine(r: RunMedicine): RunMedicine {
  return {
    vehicle: r.vehicle,
    cases: [...r.cases],
    repairs: [...r.repairs],
    obstructions: [...r.obstructions],
  };
}

/**
 * A continue's merge (§18.4, §23.3): restoring never erases incidents, repeats a recovery or
 * reopens a repair, so the record stays as it is now.
 */
export function mergeRunMedicine(_back: RunMedicine, now: RunMedicine): RunMedicine {
  return copyRunMedicine(now);
}

/** The run record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeRunMedicine(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunMedicine,
): void {
  w.u8(0x34);
  w.i32(r.vehicle);
  for (const list of [r.cases, r.repairs, r.obstructions]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
}

// --- facts, inserts and the grade ----------------------------------------------------------

/** The facts the grade, the caps and the inserts read from a ledger. */
export interface MedFacts {
  /** Resolved delivery incidents: each case history once, each repair interruption, the vehicle damage. */
  incidents: number;
  scuffed: number;
  intact: number;
  /** Cases that reached the clinic (Secured or Recovered). */
  delivered: number;
  /** Case histories (Displaced at some point). */
  displaced: number;
  vehicle: 'roadworthy' | 'damaged' | 'stabilized';
  repairsCompleted: number;
  interruptions: number;
  fallbacks: number;
}

export function medFacts(l: MedLedger): MedFacts {
  const histories = new Set(l.cases.filter((c) => c.history > 0).map((c) => c.history));
  const interruptions = l.repairs.reduce((n, r) => n + r.interruptions, 0);
  const damaged = l.vehicle !== VehicleState.Roadworthy ? 1 : 0;
  return {
    incidents: histories.size + interruptions + damaged,
    scuffed: l.cases.filter((c) => c.seal === Seal.Scuffed).length,
    intact: l.cases.filter((c) => c.seal === Seal.Intact).length,
    delivered: l.cases.filter((c) => c.custody !== Custody.Displaced).length,
    displaced: histories.size,
    vehicle:
      l.vehicle === VehicleState.Damaged
        ? 'damaged'
        : l.vehicle === VehicleState.Stabilized
          ? 'stabilized'
          : 'roadworthy',
    repairsCompleted: l.repairs.filter((r) => r.state === RepairState.Completed).length,
    interruptions,
    fallbacks: l.obstructions.filter((o) => o.fallback).length,
  };
}

/** The coda's state inserts (§20.4, §32.5): I01 to I05, in story order. */
export const MED_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05'] as const;
export type MedInsert = (typeof MED_INSERTS)[number];

/**
 * The inserts a record earns (plan decision 7): I01 *Every Seal Intact* (six Intact, both
 * repairs Completed, vehicle Roadworthy or Stabilized; the achievement's rule, §19.3), I02 a
 * Scuffed seal accepted (any Scuffed), I03 the truck Stabilized, I04 the beacon lit, I05 the
 * parcel delivered. I01 and I02 never show together.
 */
export function medicineInserts(
  l: MedLedger,
  branches: { beacon?: boolean; parcel?: boolean } = {},
): MedInsert[] {
  const f = medFacts(l);
  const out: MedInsert[] = [];
  if (f.intact === 6 && f.repairsCompleted === 2 && f.vehicle !== 'damaged') out.push('i01');
  if (f.scuffed > 0) out.push('i02');
  if (f.vehicle === 'stabilized') out.push('i03');
  if (branches.beacon) out.push('i04');
  if (branches.parcel) out.push('i05');
  return out;
}

/** What the grade reads besides the ledger (the measures M34d takes from the run). */
export interface MedMeasures {
  /** Hero-caused protected-property incident clusters (Protection and Collateral). */
  collateral: number;
  /** Major avoidable protected-zone damage happened (caps B, §18.3). */
  majorZone: boolean;
  /** Combat and Nonlethal Mastery share, 0–100 (M34d measures it on the route). */
  mastery: number;
  /** Active seconds, of which optional-branch seconds are not counted (§17). */
  seconds: number;
  branchSeconds: number;
  continues: number;
  /** Cheat-Assisted: no grade (§18.3). */
  cheat: boolean;
}

/** Share of a case: clean 100, displaced and recovered Intact 60, Scuffed 30. */
function caseShare(c: MedCase): number {
  if (c.history === 0) return 100;
  return c.seal === Seal.Scuffed ? 30 : 60;
}

/** Share of a repair: Completed clean 100, once interrupted 70, more 40; open 0. */
function repairShare(r: MedRepair): number {
  if (r.state !== RepairState.Completed) return 0;
  return r.interruptions === 0 ? 100 : r.interruptions === 1 ? 70 : 40;
}

const avg = (xs: readonly number[]) =>
  xs.length === 0 ? 100 : xs.reduce((n, x) => n + x, 0) / xs.length;

/** Collateral share by incident clusters: none 100, one 75, two 50, three or more 0. */
function collateralShare(n: number): number {
  return n <= 0 ? 100 : n === 1 ? 75 : n === 2 ? 50 : 0;
}

/** Medical Delivery Integrity points by part (cargo 20, vehicle 10, repairs 10, route 5). */
export function deliveryPoints(l: MedLedger): {
  cargo: number;
  vehicle: number;
  repairs: number;
  route: number;
} {
  const d = MEDICINE_ROAD.grade.delivery;
  const vehicle =
    l.vehicle === VehicleState.Roadworthy ? 100 : l.vehicle === VehicleState.Stabilized ? 60 : 0;
  // A fixed fallback reopens the route as fully as a cleared one (§8.4: it caps nothing).
  const route = avg(l.obstructions.map((o) => (o.state === Clearance.Reopened ? 100 : 0)));
  return {
    cargo: Math.trunc((d.cargo * avg(l.cases.map(caseShare))) / 100),
    vehicle: Math.trunc((d.vehicle * vehicle) / 100),
    repairs: Math.trunc((d.repairs * avg(l.repairs.map(repairShare))) / 100),
    route: Math.trunc((d.route * route) / 100),
  };
}

/** The §18.3 caps a record meets, lowest rank first, then by id (the first is named). */
export function medicineCaps(f: MedFacts, majorZone: boolean): ConditionCap[] {
  const facts: Record<string, number> = {
    incidents: f.incidents,
    scuffed: f.scuffed,
    damaged: f.vehicle === 'damaged' ? 1 : 0,
    zone: majorZone ? 1 : 0,
  };
  const order = ['C', 'B', 'A', 'S'];
  return MEDICINE_ROAD.grade.caps
    .filter((c) => (facts[c.fact] ?? 0) >= c.min)
    .map((c) => ({ reason: `medicine.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** Efficiency share: active time without branch time against the par; 20 per continue. */
function efficiencyShare(m: MedMeasures): number {
  const secs = Math.max(0, m.seconds - m.branchSeconds);
  const par = MEDICINE_ROAD.grade.timePar;
  const time = secs <= par[0]! ? 100 : secs <= par[1]! ? 75 : secs <= par[2]! ? 50 : 25;
  return Math.max(0, time - 20 * m.continues);
}

/**
 * M34d: the four category inputs of the grade (share 0–100 and the value shown), in the
 * order of the mission data: Medical Delivery Integrity, Protection and Collateral, Combat
 * and Nonlethal Mastery, Efficiency. The stage results measure each category with these.
 */
export function medicineInputs(
  l: MedLedger,
  m: MedMeasures,
): { id: string; weight: number; share: number; value: string }[] {
  const g = MEDICINE_ROAD.grade;
  const d = deliveryPoints(l);
  const sub = d.cargo + d.vehicle + d.repairs + d.route;
  const weight = (id: string) => g.categories.find((c) => c.id === id)!.weight;
  // The share whose truncated points give exactly the delivery subtotal.
  const deliveryShare = Math.min(100, Math.ceil((sub * 100) / weight('delivery')));
  const protection = Math.max(0, collateralShare(m.collateral) - (m.majorZone ? 50 : 0));
  return [
    { id: 'delivery', weight: weight('delivery'), share: deliveryShare, value: `${sub}` },
    {
      id: 'protection',
      weight: weight('protection'),
      share: protection,
      value: `${m.collateral}`,
    },
    {
      id: 'mastery',
      weight: weight('mastery'),
      share: Math.max(0, Math.min(100, m.mastery)),
      value: `${m.mastery}%`,
    },
    {
      id: 'efficiency',
      weight: weight('efficiency'),
      share: efficiencyShare(m),
      value: `${Math.max(0, m.seconds - m.branchSeconds)}`,
    },
  ];
}

/**
 * The 100-point Medical Escort Grade (§18) on the shared M25 `grade100`: Medical Delivery
 * Integrity 45, Protection and Collateral 20, Combat and Nonlethal Mastery 25, Efficiency
 * 10; thresholds S 90, A 75, B 60; the §18.3 caps; Cheat-Assisted gets no grade.
 */
export function medicineGrade(l: MedLedger, m: MedMeasures): GradeOutcome {
  const g = MEDICINE_ROAD.grade;
  const rules: GradeRules = { ranks: g.ranks, caps: [] };
  return grade100(rules, medicineInputs(l, m), medicineCaps(medFacts(l), m.majorZone), m.cheat);
}
