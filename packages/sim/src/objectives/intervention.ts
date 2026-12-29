/**
 * M40a · Stage 8 *Fight for Peace*: the stage's Intervention record and the 100-point score as
 * pure functions (spec docs/superpowers/specs/2026-11-03-fight-for-peace-stage-8-specification.md
 * §3–§19, §27; builder review 34 checks 3–11, readings a to c; plan
 * docs/superpowers/plans/2026-12-29-m40a-stage8-frame.md, decisions 2 to 4).
 *
 * - **Cohorts:** `Sheltered → Routes Open → Evacuating → Council Safe`. Each hostile action the
 *   data lists for a cohort completes once (`action-done` for a repeat); the completed actions give
 *   Secure (0), Delayed (1) and Emergency Assisted (2); a third is refused (`assisted`), and so is
 *   any action once the cohort is Council Safe (the lock). Interrupted actions write nothing.
 * - **Archive tokens:** a spend by one of the token's listed sources marks it spent; spending a
 *   spent token adds one repeat incident (efficiency only, §7); a third distinct token is refused
 *   (`special-recovery`, reading b: the arena restores the encounter boundary with this record).
 *   Damon may spend only the Transmission Index (`source`).
 * - **Custody Incident Ledger:** each entry once, only by its own leader; Damon's suite sealing
 *   once (efficiency only).
 * - **Leaders:** captured once each, Damon, then Rhea, then Han (`order`).
 * - **Yard and Hub:** each route seal once, refused after the first gate (`route-locked`); each
 *   gate once; `peaceHubOutcome` reads both (reading c).
 * - **Property:** four exclusive ledgers of player-attributed clusters.
 * - **Wenshou:** each allocation `Available → Approaching → Active → Consumed`, `Retracted` after
 *   the first disruption during the approach (one retry), `Consumed` after the second; a
 *   suppression ends an active effect only; an effect the allocation does not list (Objective
 *   Interference and Evacuation Guidance for Rhea) is refused (`not-applicable`).
 * - **Branches:** Accepted and then the authored steps to Rejoined, or Skipped from None or
 *   Accepted; a finished branch never changes again.
 * - **Rhea:** each wearable break, the baton's removal, each designated answer and the warned
 *   disarm once, none after her capture. A Phase 1 restart copies the pre-attempt record back.
 *
 * Every change goes through `applyPk`, which refuses every illegal step and every source the
 * data's authority list does not name. Nothing here reads a world: M40b to M40e write the record
 * from the arena and M40f carries it in the run (encoded only when present, lesson P2). Every
 * export carries the `pk`/`Pk`/`PK_`/`peace` prefix (lesson AU1).
 *
 * Numbers below will be encoded in the run record: never renumber.
 */
import { INTERVENTION_DATA } from '../combat/heroes.gen';
import type { InterventionDef } from '../combat/types';
import { type ConditionCap, type GradeOutcome, type GradeRules, NO_RANK, grade100 } from './grade';

export const PkCohortState = {
  Sheltered: 0,
  RoutesOpen: 1,
  Evacuating: 2,
  CouncilSafe: 3,
} as const;
export const PkCondition = { Secure: 0, Delayed: 1, EmergencyAssisted: 2 } as const;
export const PkArchive = { Complete: 0, Reconstructed: 1, EssentialSet: 2 } as const;
export const PkRoute = { Secured: 0, Disrupted: 1, Forced: 2 } as const;
export const PkRobotState = {
  Available: 0,
  Approaching: 1,
  Retracted: 2,
  Active: 3,
  Consumed: 4,
} as const;
export const PK_EFFECTS = ['cover', 'interference', 'guidance', 'relay'] as const;
export type PkEffect = (typeof PK_EFFECTS)[number];

/** The stage data (packages/data/missions/intervention.yaml). */
export const PK_DATA: InterventionDef = INTERVENTION_DATA!;
export const PK_LINKS: readonly string[] = PK_DATA.links;
export const PK_COHORTS: readonly string[] = PK_DATA.cohorts.map((c) => c.id);
export const PK_TOKENS: readonly string[] = PK_DATA.tokens.map((t) => t.id);
export const PK_CUSTODY: readonly string[] = PK_DATA.custody.map((c) => c.id);
export const PK_SEALS: readonly string[] = PK_DATA.seals;
export const PK_GATES: readonly string[] = PK_DATA.gates;
export const PK_PROPERTY: readonly string[] = PK_DATA.property;
export const PK_ROBOT: readonly string[] = PK_DATA.robot.map((r) => r.id);
export const PK_BRANCHES: readonly string[] = PK_DATA.branches.map((b) => b.id);
export const PK_LEADERS: readonly string[] = PK_DATA.leaders;
export const PK_WEARABLES: readonly string[] = PK_DATA.wearables;
export const PK_ANSWERS: readonly string[] = PK_DATA.answers;
/** The most hostiles a record counts on each side (custody, fled). */
export const PK_MAX_HOSTILES = 63;
/** The most incidents a property ledger or the repeat counter holds. */
export const PK_MAX_INCIDENTS = 15;

export interface PkCohort {
  state: number;
  /** Bit i: the cohort's i-th listed hostile action completed. */
  done: number;
}
export interface PkRobot {
  state: number;
  disruptions: number;
  /** The requested effect (an index of PK_EFFECTS), -1 before any request. */
  effect: number;
  suppressed: boolean;
}
export interface PkBranch {
  /** 0 not taken, 1 Accepted, then 1 + the number of authored steps done (the last Rejoined). */
  step: number;
  skipped: boolean;
}
export interface PkRecord {
  cohorts: PkCohort[];
  /** Spent archive tokens, in the data's order. */
  tokens: boolean[];
  /** Spends against an already spent token (efficiency only). */
  repeats: number;
  /** The Custody Incident Ledger's entries. */
  custodyEntries: boolean[];
  /** Damon's suite sealing completed (efficiency only). */
  sealed: boolean;
  /** Completed route seals of the Yard. */
  seals: boolean[];
  gates: boolean[];
  property: number[];
  robot: PkRobot[];
  branches: PkBranch[];
  /** Leaders in live custody, in the data's order (Damon, Rhea, Han). */
  captured: boolean[];
  /** Rhea's attempt: the wearables broken, the baton removed, the answers, the disarm used. */
  wearables: boolean[];
  batonRemoved: boolean;
  answers: boolean[];
  disarmed: boolean;
  custody: number;
  fled: number;
}

export function newPkRecord(): PkRecord {
  return {
    cohorts: PK_COHORTS.map(() => ({ state: PkCohortState.Sheltered, done: 0 })),
    tokens: PK_TOKENS.map(() => false),
    repeats: 0,
    custodyEntries: PK_CUSTODY.map(() => false),
    sealed: false,
    seals: PK_SEALS.map(() => false),
    gates: PK_GATES.map(() => false),
    property: PK_PROPERTY.map(() => 0),
    robot: PK_ROBOT.map(() => ({
      state: PkRobotState.Available,
      disruptions: 0,
      effect: -1,
      suppressed: false,
    })),
    branches: PK_BRANCHES.map(() => ({ step: 0, skipped: false })),
    captured: PK_LEADERS.map(() => false),
    wearables: PK_WEARABLES.map(() => false),
    batonRemoved: false,
    answers: PK_ANSWERS.map(() => false),
    disarmed: false,
    custody: 0,
    fled: 0,
  };
}

export function copyPkRecord(r: PkRecord): PkRecord {
  return {
    ...r,
    cohorts: r.cohorts.map((x) => ({ ...x })),
    tokens: [...r.tokens],
    custodyEntries: [...r.custodyEntries],
    seals: [...r.seals],
    gates: [...r.gates],
    property: [...r.property],
    robot: r.robot.map((x) => ({ ...x })),
    branches: r.branches.map((x) => ({ ...x })),
    captured: [...r.captured],
    wearables: [...r.wearables],
    answers: [...r.answers],
  };
}

/** One record change (review 34 reading a). */
export type PkEvent =
  | { kind: 'routes-open' | 'evacuate' | 'council-safe'; cohort: number }
  | { kind: 'cohort-action'; cohort: number; action: number }
  | { kind: 'token-spend'; token: number }
  | { kind: 'custody-entry'; entry: number }
  | { kind: 'suite-seal' }
  | { kind: 'seal'; seal: number }
  | { kind: 'gate'; gate: number }
  | { kind: 'property'; ledger: number }
  | { kind: 'robot-request'; robot: number; effect: PkEffect }
  | { kind: 'robot-disrupt' | 'robot-activate' | 'robot-end' | 'robot-suppress'; robot: number }
  | { kind: 'branch-step' | 'branch-skip'; branch: number }
  | { kind: 'capture'; leader: number }
  | { kind: 'wearable-break'; wearable: number }
  | { kind: 'baton-removed' | 'disarm' }
  | { kind: 'answer'; answer: number }
  | { kind: 'custody' | 'fled' };

export type PkRefusal =
  | 'source'
  | 'unknown'
  | 'cohort-state'
  | 'safe'
  | 'action-done'
  | 'assisted'
  | 'special-recovery'
  | 'entry-done'
  | 'sealed'
  | 'seal-done'
  | 'route-locked'
  | 'gate'
  | 'robot-state'
  | 'not-applicable'
  | 'branch-done'
  | 'branch-skip'
  | 'order'
  | 'captured'
  | 'done'
  | 'count';

export type PkResult = { ok: true; record: PkRecord } | { ok: false; reason: PkRefusal };

/** Is `source` on the data's authority list for `kind`? */
export function pkAuthorized(kind: PkEvent['kind'], source: string): boolean {
  return (PK_DATA.authority[kind] ?? []).includes(source);
}

const refuse = (reason: PkRefusal): PkResult => ({ ok: false, reason });
const ok = (record: PkRecord): PkResult => ({ ok: true, record });
const bits = (x: number) => {
  let n = 0;
  for (let v = x; v; v >>= 1) n += v & 1;
  return n;
};
/** Rhea is in custody (her attempt facts are closed). */
const rheaCaptured = (r: PkRecord) => r.captured[PK_LEADERS.indexOf('rhea')] === true;

/** Applies one change by `source`; refuses an unlisted source and every illegal step. */
export function applyPk(r: PkRecord, e: PkEvent, source: string): PkResult {
  if (!pkAuthorized(e.kind, source)) return refuse('source');
  const n = copyPkRecord(r);
  switch (e.kind) {
    case 'routes-open':
    case 'evacuate':
    case 'council-safe':
    case 'cohort-action':
      return applyCohort(n, e);
    case 'token-spend': {
      const t = PK_DATA.tokens[e.token];
      if (!t) return refuse('unknown');
      if (!t.sources.includes(source)) return refuse('source');
      if (n.tokens[e.token]) {
        if (n.repeats >= PK_MAX_INCIDENTS) return refuse('count');
        n.repeats += 1;
        return ok(n);
      }
      // Reading b: never a third distinct token; the arena restores the encounter boundary.
      if (n.tokens.filter(Boolean).length >= PkArchive.EssentialSet)
        return refuse('special-recovery');
      n.tokens[e.token] = true;
      return ok(n);
    }
    case 'custody-entry': {
      const c = PK_DATA.custody[e.entry];
      if (!c) return refuse('unknown');
      if (c.source !== source) return refuse('source');
      if (n.custodyEntries[e.entry]) return refuse('entry-done');
      n.custodyEntries[e.entry] = true;
      return ok(n);
    }
    case 'suite-seal':
      if (n.sealed) return refuse('sealed');
      n.sealed = true;
      return ok(n);
    case 'seal':
      if (n.seals[e.seal] === undefined) return refuse('unknown');
      if (n.gates.some(Boolean)) return refuse('route-locked');
      if (n.seals[e.seal]) return refuse('seal-done');
      n.seals[e.seal] = true;
      return ok(n);
    case 'gate':
      if (n.gates[e.gate] === undefined) return refuse('unknown');
      if (n.gates[e.gate]) return refuse('gate');
      n.gates[e.gate] = true;
      return ok(n);
    case 'property':
      if (n.property[e.ledger] === undefined) return refuse('unknown');
      if (n.property[e.ledger]! >= PK_MAX_INCIDENTS) return refuse('count');
      n.property[e.ledger]! += 1;
      return ok(n);
    case 'robot-request':
    case 'robot-disrupt':
    case 'robot-activate':
    case 'robot-end':
    case 'robot-suppress':
      return applyRobot(n, e);
    case 'branch-step':
    case 'branch-skip': {
      const b = n.branches[e.branch];
      if (!b) return refuse('unknown');
      const last = 1 + PK_DATA.branches[e.branch]!.steps.length;
      if (b.skipped || b.step === last) return refuse('branch-done');
      if (e.kind === 'branch-skip') {
        if (b.step > 1) return refuse('branch-skip');
        b.skipped = true;
      } else b.step += 1;
      return ok(n);
    }
    case 'capture':
      if (n.captured[e.leader] === undefined) return refuse('unknown');
      if (n.captured[e.leader]) return refuse('captured');
      if (e.leader > 0 && !n.captured[e.leader - 1]) return refuse('order');
      n.captured[e.leader] = true;
      return ok(n);
    case 'wearable-break':
    case 'answer': {
      const list = e.kind === 'answer' ? n.answers : n.wearables;
      const i = e.kind === 'answer' ? e.answer : e.wearable;
      if (list[i] === undefined) return refuse('unknown');
      if (rheaCaptured(n)) return refuse('captured');
      if (list[i]) return refuse('done');
      list[i] = true;
      return ok(n);
    }
    case 'baton-removed':
    case 'disarm': {
      const key = e.kind === 'disarm' ? 'disarmed' : 'batonRemoved';
      if (rheaCaptured(n)) return refuse('captured');
      if (n[key]) return refuse('done');
      n[key] = true;
      return ok(n);
    }
    case 'custody':
    case 'fled':
      if (n[e.kind] >= PK_MAX_HOSTILES) return refuse('count');
      n[e.kind] += 1;
      return ok(n);
  }
}

function applyCohort(
  n: PkRecord,
  e: Extract<PkEvent, { kind: 'routes-open' | 'evacuate' | 'council-safe' | 'cohort-action' }>,
): PkResult {
  const c = n.cohorts[e.cohort];
  if (!c) return refuse('unknown');
  const S = PkCohortState;
  if (c.state === S.CouncilSafe) return refuse('safe');
  if (e.kind === 'cohort-action') {
    const actions = PK_DATA.cohorts[e.cohort]!.actions;
    if (actions[e.action] === undefined) return refuse('unknown');
    if (c.done & (1 << e.action)) return refuse('action-done');
    // Interrupted actions write nothing; a further completion cannot worsen the cohort.
    if (bits(c.done) >= PkCondition.EmergencyAssisted) return refuse('assisted');
    c.done |= 1 << e.action;
    return ok(n);
  }
  const from = { 'routes-open': S.Sheltered, evacuate: S.RoutesOpen, 'council-safe': S.Evacuating }[
    e.kind
  ];
  if (c.state !== from) return refuse('cohort-state');
  c.state = from + 1;
  return ok(n);
}

function applyRobot(n: PkRecord, e: Extract<PkEvent, { robot: number }>): PkResult {
  const a = n.robot[e.robot];
  if (!a) return refuse('unknown');
  const S = PkRobotState;
  switch (e.kind) {
    case 'robot-request': {
      if (a.state !== S.Available && a.state !== S.Retracted) return refuse('robot-state');
      if (!PK_DATA.robot[e.robot]!.effects.includes(e.effect)) return refuse('not-applicable');
      a.state = S.Approaching;
      a.effect = PK_EFFECTS.indexOf(e.effect);
      return ok(n);
    }
    case 'robot-disrupt':
      if (a.state !== S.Approaching) return refuse('robot-state');
      a.disruptions += 1;
      a.state = a.disruptions === 1 ? S.Retracted : S.Consumed;
      return ok(n);
    case 'robot-activate':
      if (a.state !== S.Approaching) return refuse('robot-state');
      a.state = S.Active;
      return ok(n);
    case 'robot-end':
    case 'robot-suppress':
      if (a.state !== S.Active) return refuse('robot-state');
      a.state = S.Consumed;
      if (e.kind === 'robot-suppress') a.suppressed = true;
      return ok(n);
  }
}

// --- conditions, the Hub, the inserts and the grade (spec §5–§9, §18, §19, §27.7) -------------

/** A cohort's condition (Secure, Delayed, Emergency Assisted). */
export function pkCohortCondition(c: PkCohort): number {
  return Math.min(PkCondition.EmergencyAssisted, bits(c.done));
}

/** The Archive condition (Complete, Reconstructed, Essential Set): the count of spent tokens. */
export function pkArchiveCondition(r: PkRecord): number {
  return Math.min(PkArchive.EssentialSet, r.tokens.filter(Boolean).length);
}

/** The Yard's route state (Route Secured, Disrupted, Forced): the count of completed seals. */
export function pkRouteState(r: PkRecord): number {
  return Math.min(PkRoute.Forced, r.seals.filter(Boolean).length);
}

export function pkPropertyBand(incidents: number): number {
  const b = PK_DATA.grade.propertyBands;
  return incidents >= b.damaged ? 2 : incidents >= b.disturbed ? 1 : 0;
}

/** What the Hub leaves for the command floor (spec §9). */
export interface PkHubOutcome {
  /** `none`, one disabled neutral-cover vehicle, or one active finite defensive position. */
  escort: 'none' | 'neutral' | 'active';
  /** The route-pressure barrier (a warned alternate approach only). */
  barrier: boolean;
}

/**
 * Spec §9 (reading c): three gate successes leave no escort and clear any barrier; two keep Route
 * Secured clean and turn Disrupted or Forced into one disabled neutral-cover vehicle, barrier
 * cleared; zero or one keep Route Secured clean, Route Disrupted one active position, and Route
 * Forced that position plus its barrier. The Hub never makes the Yard's result worse.
 */
export function peaceHubOutcome(r: PkRecord): PkHubOutcome {
  const won = r.gates.filter(Boolean).length;
  const route = pkRouteState(r);
  if (won >= 3 || route === PkRoute.Secured) return { escort: 'none', barrier: false };
  if (won === 2) return { escort: 'neutral', barrier: false };
  return { escort: 'active', barrier: route === PkRoute.Forced };
}

/** Is branch `i` completed (Rejoined)? */
export function pkBranchDone(r: PkRecord, i: number): boolean {
  const b = r.branches[i];
  return !!b && !b.skipped && b.step === 1 + PK_DATA.branches[i]!.steps.length;
}

/** What the grade, the ending and the achievements read from a record. */
export interface PkFacts {
  /** A valid clear: both cohorts Council Safe and the three leaders in live custody. */
  valid: boolean;
  /** Cohorts at Delayed or worse, and those Emergency Assisted. */
  delayed: number;
  assisted: number;
  /** Spent archive tokens (0 Complete, 1 Reconstructed, 2 Essential Set). */
  tokens: number;
  /** Property ledgers Damaged, and those not Protected. */
  damaged: number;
  disturbed: number;
  /** Custody Incident Ledger entries. */
  custody: number;
  branches: number;
}

export function pkFacts(r: PkRecord): PkFacts {
  const cond = r.cohorts.map(pkCohortCondition);
  return {
    valid:
      r.cohorts.every((c) => c.state === PkCohortState.CouncilSafe) && r.captured.every(Boolean),
    delayed: cond.filter((c) => c > 0).length,
    assisted: cond.filter((c) => c >= PkCondition.EmergencyAssisted).length,
    tokens: pkArchiveCondition(r),
    damaged: r.property.filter((v) => pkPropertyBand(v) === 2).length,
    disturbed: r.property.filter((v) => pkPropertyBand(v) > 0).length,
    custody: r.custodyEntries.filter(Boolean).length,
    branches: r.branches.filter((_, i) => pkBranchDone(r, i)).length,
  };
}

/** The inserts of *The Last Order Ends* (spec §24, §27.5), in play order. */
export const PK_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'] as const;
export type PkInsert = (typeof PK_INSERTS)[number];

/**
 * The inserts a record earns: I01 every cohort Secure or I02 the slower protected route; I03 The
 * Full Account (Archive Complete) or I04 a reconstructed archive; I05 and I06 each completed
 * branch; I07 Peace without Ruin (every property ledger Protected).
 */
export function peaceInserts(r: PkRecord): PkInsert[] {
  const f = pkFacts(r);
  const out: PkInsert[] = [];
  out.push(f.delayed === 0 ? 'i01' : 'i02');
  out.push(f.tokens === 0 ? 'i03' : 'i04');
  if (pkBranchDone(r, 0)) out.push('i05');
  if (pkBranchDone(r, 1)) out.push('i06');
  if (f.disturbed === 0) out.push('i07');
  return out;
}

/** The record's achievements of spec §19 (the clear itself and eligibility are M40f's). */
export const PK_ACHIEVEMENTS = [
  'care-must-continue',
  'accounts-for-every-victim',
  'no-one-left-unrecorded',
  'everyone-returns-safely',
  'the-full-account',
  'peace-without-ruin',
  'every-vector-answered',
] as const;
export type PkAchievement = (typeof PK_ACHIEVEMENTS)[number];

/**
 * Spec §19 on a valid record: each branch; both branches (No One Left Unrecorded); every cohort
 * Secure (Everyone Returns Safely); Archive Complete (The Full Account); every property ledger
 * Protected (Peace without Ruin); the three designated answers and Rhea's live capture in this
 * attempt (Every Vector Answered: a Phase 1 restart copies the pre-attempt record back, so the
 * answers of a failed attempt are gone). An invalid record earns none.
 */
export function peaceAchievements(r: PkRecord): PkAchievement[] {
  const f = pkFacts(r);
  if (!f.valid) return [];
  const out: PkAchievement[] = [];
  if (pkBranchDone(r, 0)) out.push('care-must-continue');
  if (pkBranchDone(r, 1)) out.push('accounts-for-every-victim');
  if (f.branches === 2) out.push('no-one-left-unrecorded');
  if (f.delayed === 0) out.push('everyone-returns-safely');
  if (f.tokens === 0) out.push('the-full-account');
  if (f.disturbed === 0) out.push('peace-without-ruin');
  if (r.answers.every(Boolean) && rheaCaptured(r)) out.push('every-vector-answered');
  return out;
}

/** What the grade reads besides the record (the measures M40f takes from the run). */
export interface PkMeasures {
  /** Active seconds (pause, cinematics, reading, loading and branch time excluded). */
  seconds: number;
  /** The run's combat share (0–100): M40f measures it on the route. */
  combat: number;
  /** Cheat-Assisted and Party Changed runs get no grade; a Continued run is ranked. */
  cheat: boolean;
  continued: boolean;
  partyChanged: boolean;
}

const G = () => PK_DATA.grade;
const weightOf = (id: string) => G().categories.find((c) => c.id === id)!.weight;

/** Civilian points: each cohort by condition, and both Secure. */
export function pkCivilianPoints(r: PkRecord): number {
  const g = G();
  const cond = r.cohorts.map(pkCohortCondition);
  const all = cond.every((c) => c === PkCondition.Secure) ? g.allSecure : 0;
  return cond.reduce((n, c) => n + g.cohort[c]!, 0) + all;
}

/** Archive points: by the Archive condition. */
export function pkArchivePoints(r: PkRecord): number {
  return G().archive[pkArchiveCondition(r)]!;
}

/** Leadership points: the base minus each Custody Incident Ledger entry, never below the floor. */
export function pkApprehensionPoints(r: PkRecord): number {
  const c = G().custody;
  const entries = r.custodyEntries.filter(Boolean).length;
  return Math.max(c.floor, c.base - c.entry * entries);
}

/** Combat points: ordinary hostiles in custody (minus the fled) and the run's mastery. */
export function pkCombatPoints(r: PkRecord, m: PkMeasures): number {
  const c = G().combat;
  const share = Math.max(0, Math.min(100, Math.trunc(m.combat)));
  return Math.max(0, c.custody - c.fled * r.fled) + Math.trunc((c.mastery * share) / 100);
}

/** Property points: each ledger's share, averaged. */
export function pkPropertyPoints(r: PkRecord): number {
  const shares = r.property.map((v) => G().property[pkPropertyBand(v)]!);
  const avg = shares.reduce((n, x) => n + x, 0) / Math.max(1, shares.length);
  return Math.trunc((weightOf('property') * avg) / 100);
}

/** Efficiency points: the active time against the par, minus the repeats and the suite sealing. */
export function pkEfficiencyPoints(r: PkRecord, m: PkMeasures): number {
  const par = G().timePar;
  const s = m.seconds;
  const share = s <= par[0]! ? 100 : s <= par[1]! ? 75 : s <= par[2]! ? 50 : 25;
  const pts = Math.trunc((weightOf('efficiency') * share) / 100);
  return Math.max(0, pts - G().incident * (r.repeats + (r.sealed ? 1 : 0)));
}

/**
 * The six category inputs of the grade (share 0–100 and the value shown), in the order of the
 * stage data. Each share gives exactly its points under `grade100`'s truncation.
 */
export function peaceInputs(
  r: PkRecord,
  m: PkMeasures,
): { id: string; weight: number; share: number; value: string }[] {
  const exact = (pts: number, w: number) => Math.min(100, Math.ceil((pts * 100) / w));
  const f = pkFacts(r);
  const pts: Record<string, [number, string]> = {
    civilian: [pkCivilianPoints(r), `${r.cohorts.length - f.delayed}/${r.cohorts.length}`],
    archive: [pkArchivePoints(r), `${r.tokens.length - f.tokens}/${r.tokens.length}`],
    apprehension: [pkApprehensionPoints(r), `${f.custody}`],
    combat: [pkCombatPoints(r, m), `${r.custody}/${r.custody + r.fled}`],
    property: [pkPropertyPoints(r), `${r.property.length - f.disturbed}/${r.property.length}`],
    efficiency: [pkEfficiencyPoints(r, m), `${m.seconds}`],
  };
  return G().categories.map((c) => ({
    id: c.id,
    weight: c.weight,
    share: exact(pts[c.id]![0], c.weight),
    value: pts[c.id]![1],
  }));
}

/** The spec §18 caps a record meets (the S rule among them), lowest rank first, then by id. */
export function peaceCaps(f: PkFacts): ConditionCap[] {
  const facts: Record<string, number> = {
    delayed: f.delayed,
    assisted: f.assisted,
    tokens: f.tokens,
    damaged: f.damaged,
    custody: f.custody,
  };
  const order = ['C', 'B', 'A', 'S'];
  return G()
    .caps.filter((c) => (facts[c.fact] ?? 0) >= c.min)
    .map((c) => ({ reason: `stage8.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** The grade and the leaderboard points beside it (spec §18). */
export interface PeaceGrade extends GradeOutcome {
  /** Branch points added after the rank (never gate S); 0 with no grade. */
  branchPoints: number;
  /** Points plus the branch points (the leaderboard value); 0 with no grade. */
  leaderboard: number;
}

/**
 * Stage 8's 100-point grade (spec §18, §27.7) on the shared M25 `grade100`: Civilians 25, Archive
 * 25, Leadership 20, Combat 15, Property 10, Efficiency 5; thresholds S 90, A 75, B 60; the spec's
 * caps and the S rule as condition caps; branch points after the rank. Cheat-Assisted and Party
 * Changed runs and an invalid clear get no grade; a Continued run is ranked.
 */
export function peaceGrade(r: PkRecord, m: PkMeasures): PeaceGrade {
  const g = G();
  const f = pkFacts(r);
  const rules: GradeRules = { ranks: g.ranks, caps: [] };
  const noGrade = m.cheat || m.partyChanged || !f.valid;
  const out = grade100(rules, peaceInputs(r, m), peaceCaps(f), noGrade);
  const branchPoints = out.overall === NO_RANK ? 0 : f.branches * g.branchPoints;
  return {
    ...out,
    branchPoints,
    leaderboard: out.overall === NO_RANK ? 0 : out.points + branchPoints,
  };
}
