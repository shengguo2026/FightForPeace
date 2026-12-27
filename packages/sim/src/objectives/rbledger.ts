/**
 * M38a · *The Road Between*: the escort's records and the 100-point Wayfarer Escort Grade as
 * pure functions (spec docs/superpowers/specs/2026-12-27-fight-for-peace-the-road-between-
 * specification.md §5, §7, §10, §11; builder review 30 checks 6 and 10, reading c; plan
 * docs/superpowers/plans/2026-12-27-m38a-road-between-frame.md, decisions 5 to 7).
 *
 * - **Truck:** `Sound → Worn → Damaged`, one step per completed warned hit; a repair takes a
 *   Damaged truck back to Worn, never to Sound (the record keeps what happened).
 * - **Crates:** `OnTruck → Snatched → Dropped → Carried → OnTruck …`, `Delivered` when the
 *   caravan arrives, or `Lost` when a Crate Lifter carries a snatched crate off the route. The
 *   condition goes `Intact → Scuffed` only through a completed snatch-and-run, once. After the
 *   delivery no crate changes again.
 * - **Travellers:** each group may stumble once (a marked shove, nobody hurt) and is left
 *   behind at most once (final).
 * - **Racket and Ren Qiao:** custody and fled counts; the disarm (once, warned or forced) and
 *   the capture (once, after the disarm: her second phase is bare-handed).
 * - **Property:** two ledgers of player-attributed incidents; **branch:** written once.
 *
 * Every change goes through `applyRb`, which refuses every illegal step and every source the
 * data's authority list does not name. Nothing here reads a world: M38c writes the record from
 * the arena and M38d carries it in the run (encoded only when present, lesson P2).
 *
 * Numbers below will be encoded in the run record: never renumber.
 */
import { ROAD_BETWEEN_DATA } from '../combat/heroes.gen';
import type { RoadBetweenDef } from '../combat/types';
import { type ConditionCap, type GradeOutcome, type GradeRules, NO_RANK, grade100 } from './grade';

export const RbTruck = { Sound: 0, Worn: 1, Damaged: 2 } as const;
export const RbCrateState = {
  OnTruck: 0,
  Snatched: 1,
  Dropped: 2,
  Carried: 3,
  Delivered: 4,
  Lost: 5,
} as const;
export const RbCrateCondition = { Intact: 0, Scuffed: 1 } as const;
export const RbDisarm = { None: 0, Warned: 1, Forced: 2 } as const;

/** The mission data (packages/data/missions/roadbetween.yaml). */
export const ROAD_BETWEEN: RoadBetweenDef = ROAD_BETWEEN_DATA!;
export const RB_CRATES: readonly string[] = ROAD_BETWEEN.crates;
export const RB_TRAVELLERS: readonly string[] = ROAD_BETWEEN.travellers;
export const RB_PROPERTY: readonly string[] = ROAD_BETWEEN.property;
/** The most racket members a record counts on each side (custody, fled). */
export const MAX_RACKET = 31;
/** The most incidents a property ledger counts. */
export const MAX_INCIDENTS = 15;

export interface RbCrate {
  state: number;
  condition: number;
}
export interface RbGroup {
  stumbled: boolean;
  left: boolean;
}
export interface RbRecord {
  truck: number;
  crates: RbCrate[];
  travellers: RbGroup[];
  custody: number;
  fled: number;
  disarm: number;
  captured: boolean;
  delivered: boolean;
  property: number[];
  branch: boolean;
}

export function newRbRecord(): RbRecord {
  return {
    truck: RbTruck.Sound,
    crates: RB_CRATES.map(() => ({
      state: RbCrateState.OnTruck,
      condition: RbCrateCondition.Intact,
    })),
    travellers: RB_TRAVELLERS.map(() => ({ stumbled: false, left: false })),
    custody: 0,
    fled: 0,
    disarm: RbDisarm.None,
    captured: false,
    delivered: false,
    property: RB_PROPERTY.map(() => 0),
    branch: false,
  };
}

export function copyRbRecord(r: RbRecord): RbRecord {
  return {
    ...r,
    crates: r.crates.map((c) => ({ ...c })),
    travellers: r.travellers.map((g) => ({ ...g })),
    property: [...r.property],
  };
}

/** One record change (review 30 reading c). */
export type RbEvent =
  | { kind: 'truck-hit' }
  | { kind: 'truck-repair' }
  | { kind: 'snatch' | 'rough' | 'set-down' | 'escape' | 'pickup' | 'load'; crate: number }
  | { kind: 'deliver' }
  | { kind: 'stumble' | 'left'; group: number }
  | { kind: 'custody' | 'fled' }
  | { kind: 'disarm'; warned: boolean }
  | { kind: 'capture' }
  | { kind: 'property'; ledger: number }
  | { kind: 'branch' };

export type RbRefusal =
  | 'source'
  | 'unknown'
  | 'delivered'
  | 'truck-damaged'
  | 'truck-not-damaged'
  | 'crate-state'
  | 'scuffed'
  | 'stumbled'
  | 'left'
  | 'count'
  | 'disarmed'
  | 'not-disarmed'
  | 'captured'
  | 'branch';

export type RbResult = { ok: true; record: RbRecord } | { ok: false; reason: RbRefusal };

/** Is `source` on the data's authority list for `kind`? */
export function rbAuthorized(kind: RbEvent['kind'], source: string): boolean {
  return (ROAD_BETWEEN.authority[kind] ?? []).includes(source);
}

const refuse = (reason: RbRefusal): RbResult => ({ ok: false, reason });

/** Applies one change by `source`; refuses an unlisted source and every illegal step. */
export function applyRb(r: RbRecord, e: RbEvent, source: string): RbResult {
  if (!rbAuthorized(e.kind, source)) return refuse('source');
  const n = copyRbRecord(r);
  switch (e.kind) {
    case 'truck-hit':
      if (n.truck === RbTruck.Damaged) return refuse('truck-damaged');
      n.truck += 1;
      return { ok: true, record: n };
    case 'truck-repair':
      if (n.truck !== RbTruck.Damaged) return refuse('truck-not-damaged');
      n.truck = RbTruck.Worn;
      return { ok: true, record: n };
    case 'snatch':
    case 'rough':
    case 'set-down':
    case 'escape':
    case 'pickup':
    case 'load':
      return applyCrate(n, e);
    case 'deliver':
      if (n.delivered) return refuse('delivered');
      n.delivered = true;
      for (const c of n.crates)
        if (c.state === RbCrateState.OnTruck) c.state = RbCrateState.Delivered;
      return { ok: true, record: n };
    case 'stumble':
    case 'left': {
      const g = n.travellers[e.group];
      if (!g) return refuse('unknown');
      if (g.left) return refuse('left');
      if (e.kind === 'stumble') {
        if (g.stumbled) return refuse('stumbled');
        g.stumbled = true;
      } else g.left = true;
      return { ok: true, record: n };
    }
    case 'custody':
    case 'fled':
      if (n[e.kind] >= MAX_RACKET) return refuse('count');
      n[e.kind] += 1;
      return { ok: true, record: n };
    case 'disarm':
      if (n.disarm !== RbDisarm.None) return refuse('disarmed');
      n.disarm = e.warned ? RbDisarm.Warned : RbDisarm.Forced;
      return { ok: true, record: n };
    case 'capture':
      if (n.captured) return refuse('captured');
      if (n.disarm === RbDisarm.None) return refuse('not-disarmed');
      n.captured = true;
      return { ok: true, record: n };
    case 'property':
      if (n.property[e.ledger] === undefined) return refuse('unknown');
      if (n.property[e.ledger]! >= MAX_INCIDENTS) return refuse('count');
      n.property[e.ledger]! += 1;
      return { ok: true, record: n };
    case 'branch':
      if (n.branch) return refuse('branch');
      n.branch = true;
      return { ok: true, record: n };
  }
}

/** The legal `from` states of each crate change and the state it leads to. */
const CRATE_STEPS: Record<string, { from: readonly number[]; to: number }> = {
  snatch: { from: [RbCrateState.OnTruck, RbCrateState.Dropped], to: RbCrateState.Snatched },
  rough: { from: [RbCrateState.Snatched], to: RbCrateState.Snatched },
  'set-down': { from: [RbCrateState.Snatched, RbCrateState.Carried], to: RbCrateState.Dropped },
  escape: { from: [RbCrateState.Snatched], to: RbCrateState.Lost },
  pickup: { from: [RbCrateState.Dropped], to: RbCrateState.Carried },
  load: { from: [RbCrateState.Carried], to: RbCrateState.OnTruck },
};

function applyCrate(n: RbRecord, e: Extract<RbEvent, { crate: number }>): RbResult {
  const c = n.crates[e.crate];
  if (!c) return refuse('unknown');
  if (n.delivered) return refuse('delivered');
  const step = CRATE_STEPS[e.kind]!;
  if (!step.from.includes(c.state)) return refuse('crate-state');
  if (e.kind === 'rough') {
    if (c.condition === RbCrateCondition.Scuffed) return refuse('scuffed');
    c.condition = RbCrateCondition.Scuffed;
  }
  c.state = step.to;
  return { ok: true, record: n };
}

// --- facts and the grade (spec §10) ---------------------------------------------------------

export function rbPropertyBand(incidents: number): number {
  const b = ROAD_BETWEEN.grade.propertyBands;
  return incidents >= b.damaged ? 2 : incidents >= b.disturbed ? 1 : 0;
}

/** What the grade and the ending read from a record. */
export interface RbFacts {
  /** A valid clear: the caravan delivered and Ren Qiao in custody. */
  valid: boolean;
  intact: number;
  scuffed: number;
  /** Crates not delivered (Lost, or still on the road when the caravan arrived). */
  lost: number;
  stumbled: number;
  left: number;
  /** Property ledgers Disturbed or Damaged, and those Damaged. */
  propertyHarmed: number;
  propertyDamaged: number;
}

export function rbFacts(r: RbRecord): RbFacts {
  const delivered = r.crates.filter((c) => c.state === RbCrateState.Delivered);
  const scuffed = delivered.filter((c) => c.condition === RbCrateCondition.Scuffed).length;
  const bands = r.property.map(rbPropertyBand);
  return {
    valid: r.delivered && r.captured,
    intact: delivered.length - scuffed,
    scuffed,
    lost: r.crates.length - delivered.length,
    stumbled: r.travellers.filter((g) => g.stumbled && !g.left).length,
    left: r.travellers.filter((g) => g.left).length,
    propertyHarmed: bands.filter((b) => b > 0).length,
    propertyDamaged: bands.filter((b) => b === 2).length,
  };
}

/** The ending's inserts (spec §11), in play order. */
export const RB_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05'] as const;
export type RbInsert = (typeof RB_INSERTS)[number];

/** The inserts a record earns: I02 for a Scuffed crate delivered, I03 for the branch. */
export function roadInserts(r: RbRecord): RbInsert[] {
  const f = rbFacts(r);
  const out: RbInsert[] = ['i01'];
  if (f.scuffed > 0) out.push('i02');
  if (r.branch) out.push('i03');
  out.push('i04', 'i05');
  return out;
}

/** What the grade reads besides the record (the measures M38d takes from the run). */
export interface RbMeasures {
  /** Active seconds (pause, cinematics and loading excluded); shown in the results. */
  seconds: number;
  /** Cheat-Assisted and Party Changed runs get no grade; a Continued run is ranked. */
  cheat: boolean;
  continued: boolean;
  partyChanged: boolean;
}

const weightOf = (id: string) => ROAD_BETWEEN.grade.categories.find((c) => c.id === id)!.weight;

/** Caravan points: the truck by its condition and each delivered crate by its condition. */
export function caravanPoints(r: RbRecord): number {
  const g = ROAD_BETWEEN.grade;
  const f = rbFacts(r);
  return g.truck[r.truck]! + g.crate[0]! * f.intact + g.crate[1]! * f.scuffed;
}

/** Traveller points: each group's share, averaged over the groups. */
export function travellerPoints(r: RbRecord): number {
  const g = ROAD_BETWEEN.grade.travellers;
  const shares = r.travellers.map((t) => (t.left ? g[2]! : t.stumbled ? g[1]! : g[0]!));
  const avg = shares.reduce((n, x) => n + x, 0) / Math.max(1, shares.length);
  return Math.trunc((weightOf('travellers') * avg) / 100);
}

/** Conduct points: live custody, the warned disarm and property. */
export function conductPoints(r: RbRecord): { custody: number; disarm: number; property: number } {
  const c = ROAD_BETWEEN.grade.conduct;
  const shares = r.property.map((v) => [100, 50, 0][rbPropertyBand(v)]!);
  const avg = shares.reduce((n, x) => n + x, 0) / Math.max(1, shares.length);
  return {
    custody: Math.max(0, c.custody - c.fled * r.fled),
    disarm: r.disarm === RbDisarm.Warned ? c.disarm : 0,
    property: Math.trunc((c.property * avg) / 100),
  };
}

function efficiencyShare(m: RbMeasures): number {
  const par = ROAD_BETWEEN.grade.timePar;
  const s = m.seconds;
  return s <= par[0]! ? 100 : s <= par[1]! ? 75 : s <= par[2]! ? 50 : 25;
}

/**
 * The four category inputs of the grade (share 0–100 and the value shown), in the order of
 * the mission data. Each share gives exactly its points under `grade100`'s truncation.
 */
export function roadInputs(
  r: RbRecord,
  m: RbMeasures,
): { id: string; weight: number; share: number; value: string }[] {
  const f = rbFacts(r);
  const exact = (pts: number, w: number) => Math.min(100, Math.ceil((pts * 100) / w));
  const conduct = conductPoints(r);
  const conductSum = conduct.custody + conduct.disarm + conduct.property;
  return [
    {
      id: 'caravan',
      weight: weightOf('caravan'),
      share: exact(caravanPoints(r), weightOf('caravan')),
      value: `${f.intact + f.scuffed}/${r.crates.length}`,
    },
    {
      id: 'travellers',
      weight: weightOf('travellers'),
      share: exact(travellerPoints(r), weightOf('travellers')),
      value: `${r.travellers.length - f.left}/${r.travellers.length}`,
    },
    {
      id: 'conduct',
      weight: weightOf('conduct'),
      share: exact(conductSum, weightOf('conduct')),
      value: `${r.custody}/${r.custody + r.fled}`,
    },
    {
      id: 'efficiency',
      weight: weightOf('efficiency'),
      share: efficiencyShare(m),
      value: `${m.seconds}`,
    },
  ];
}

/** The spec §10 caps a record meets, lowest rank first, then by id (the first is named). */
export function roadCaps(f: RbFacts): ConditionCap[] {
  const facts: Record<string, number> = {
    lost: f.lost,
    left: f.left,
    property: f.propertyDamaged,
  };
  const order = ['C', 'B', 'A', 'S'];
  return ROAD_BETWEEN.grade.caps
    .filter((c) => (facts[c.fact] ?? 0) >= c.min)
    .map((c) => ({ reason: `road.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** The grade and the leaderboard points beside it (spec §10). */
export interface WayfarerGrade extends GradeOutcome {
  /** Branch points added after the rank (never gate S); 0 with no grade. */
  branchPoints: number;
  /** Points plus the branch points (the leaderboard value); 0 with no grade. */
  leaderboard: number;
}

/**
 * The 100-point Wayfarer Escort Grade (spec §10) on the shared M25 `grade100`: Caravan 40,
 * Travellers 25, Conduct 25, Efficiency 10; thresholds S 90, A 75, B 60; the spec's caps;
 * branch points after the rank. Cheat-Assisted and Party Changed runs and an invalid clear get
 * no grade; a Continued run is ranked (Guo, M37d, as on Stage 6 and the Vanishing Survey).
 */
export function wayfarerGrade(r: RbRecord, m: RbMeasures): WayfarerGrade {
  const g = ROAD_BETWEEN.grade;
  const f = rbFacts(r);
  const rules: GradeRules = { ranks: g.ranks, caps: [] };
  const noGrade = m.cheat || m.partyChanged || !f.valid;
  const out = grade100(rules, roadInputs(r, m), roadCaps(f), noGrade);
  const branchPoints = out.overall === NO_RANK || !r.branch ? 0 : g.branchPoints;
  return {
    ...out,
    branchPoints,
    leaderboard: out.overall === NO_RANK ? 0 : out.points + branchPoints,
  };
}
