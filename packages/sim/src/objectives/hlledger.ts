/**
 * M39a · Stage 7 *The Hidden Ledger*: the stage's record and the 100-point score as pure
 * functions (spec docs/superpowers/specs/2026-11-02-fight-for-peace-stage-7-specification.md
 * §5–§16, §25; builder review 32 checks 3–7, 10, 11, readings a to c; plan
 * docs/superpowers/plans/2026-12-27-m39a-stage7-frame.md, decisions 2 to 4).
 *
 * - **Ledgers:** `Unlocated → Identified → (Under Erasure) → Stabilized → Secured →
 *   Authenticated`. An erasure starts on an Identified or Stabilized ledger and returns to that
 *   state when interrupted or completed; a completed erasure lowers integrity `Preserved →
 *   Reconstructed → Essential Core`. At Essential Core a completion is refused (`core`): the arena
 *   restores the checkpoint instead (reading b), so no reachable record has lost a ledger.
 *   Authentication needs all three Secured and comes from the node (`canon`).
 * - **Nodes:** each hostile completion at a node is one node incident; it never touches integrity.
 * - **Witness groups:** `Sheltered → Route Authorized → Protected Transfer → Council Safe`; the
 *   completed hostile route actions give Protected (0), Disrupted (1) and Emergency Extracted (2);
 *   a third is refused, and so is any action once the group is Council Safe (the lock).
 * - **Property:** three exclusive ledgers of player-attributed clusters.
 * - **Wenshou:** each allocation `Available → Approaching → Active → Consumed`; the first
 *   disruption during the approach retracts it (one retry), the second consumes it; a
 *   suppression ends an active effect only; an effect the allocation does not list (Reserve Delay
 *   for Silas) is refused (reading c).
 * - **Pressure Gates:** each success once; `exchangeSetup` picks the Exchange's opening.
 * - **Branches:** Accepted and then the authored steps to Rejoined, or Skipped from None or
 *   Accepted; a finished branch never changes again.
 * - **Silas:** the Last Redaction steps in order, once each, until his live capture.
 *
 * Every change goes through `applyHl`, which refuses every illegal step and every source the
 * data's authority list does not name. Nothing here reads a world: M39b to M39d write the record
 * from the arena and M39e carries it in the run (encoded only when present, lesson P2).
 *
 * Numbers below will be encoded in the run record: never renumber.
 */
import { HIDDEN_LEDGER_DATA } from '../combat/heroes.gen';
import type { HiddenLedgerDef } from '../combat/types';
import { type ConditionCap, type GradeOutcome, type GradeRules, NO_RANK, grade100 } from './grade';

export const HlLedgerState = {
  Unlocated: 0,
  Identified: 1,
  UnderErasure: 2,
  Stabilized: 3,
  Secured: 4,
  Authenticated: 5,
} as const;
export const HlIntegrity = { Preserved: 0, Reconstructed: 1, EssentialCore: 2 } as const;
export const HlGroupState = {
  Sheltered: 0,
  RouteAuthorized: 1,
  ProtectedTransfer: 2,
  CouncilSafe: 3,
} as const;
export const HlCondition = { Protected: 0, Disrupted: 1, EmergencyExtracted: 2 } as const;
export const HlRobotState = {
  Available: 0,
  Approaching: 1,
  Retracted: 2,
  Active: 3,
  Consumed: 4,
} as const;
export const HL_EFFECTS = ['cover', 'interference', 'delay'] as const;
export type HlEffect = (typeof HL_EFFECTS)[number];
/** The Exchange's opening after the corridor (spec §7.3). */
export type ExchangeSetup = 'denied' | 'barrier' | 'reinforced';

/** The stage data (packages/data/missions/hiddenledger.yaml). */
export const HIDDEN_LEDGER: HiddenLedgerDef = HIDDEN_LEDGER_DATA!;
export const HL_LEDGERS: readonly string[] = HIDDEN_LEDGER.ledgers;
export const HL_GROUPS: readonly string[] = HIDDEN_LEDGER.groups;
export const HL_MANDATORY = HIDDEN_LEDGER.mandatoryGroups;
export const HL_PROPERTY: readonly string[] = HIDDEN_LEDGER.property;
export const HL_ROBOT: readonly string[] = HIDDEN_LEDGER.robot.map((r) => r.id);
export const HL_GATES: readonly string[] = HIDDEN_LEDGER.gates;
export const HL_NODES: readonly string[] = HIDDEN_LEDGER.nodes;
export const HL_BRANCHES: readonly string[] = HIDDEN_LEDGER.branches.map((b) => b.id);
/** The most hostiles a record counts on each side (custody, fled). */
export const HL_MAX_HOSTILES = 63;
/** The most incidents a property ledger or the nodes count. */
export const HL_MAX_INCIDENTS = 15;

export interface HlLedger {
  state: number;
  integrity: number;
  /** The state an erasure returns to (Identified or Stabilized); meaningful Under Erasure. */
  resume: number;
}
export interface HlGroup {
  state: number;
  /** Completed hostile route actions (0–2): the condition. */
  actions: number;
}
export interface HlRobot {
  state: number;
  disruptions: number;
  /** The requested effect (an index of HL_EFFECTS), -1 before any request. */
  effect: number;
  suppressed: boolean;
}
export interface HlBranch {
  /** 0 not taken, 1 Accepted, then 1 + the number of authored steps done (the last Rejoined). */
  step: number;
  skipped: boolean;
}
export interface HlRecord {
  ledgers: HlLedger[];
  groups: HlGroup[];
  property: number[];
  robot: HlRobot[];
  gates: boolean[];
  nodeIncidents: number;
  branches: HlBranch[];
  /** Completed Last Redaction steps (0–3). */
  purge: number;
  captured: boolean;
  custody: number;
  fled: number;
}

export function newHlRecord(): HlRecord {
  return {
    ledgers: HL_LEDGERS.map(() => ({
      state: HlLedgerState.Unlocated,
      integrity: HlIntegrity.Preserved,
      resume: HlLedgerState.Unlocated,
    })),
    groups: HL_GROUPS.map(() => ({ state: HlGroupState.Sheltered, actions: 0 })),
    property: HL_PROPERTY.map(() => 0),
    robot: HL_ROBOT.map(() => ({
      state: HlRobotState.Available,
      disruptions: 0,
      effect: -1,
      suppressed: false,
    })),
    gates: HL_GATES.map(() => false),
    nodeIncidents: 0,
    branches: HL_BRANCHES.map(() => ({ step: 0, skipped: false })),
    purge: 0,
    captured: false,
    custody: 0,
    fled: 0,
  };
}

export function copyHlRecord(r: HlRecord): HlRecord {
  return {
    ...r,
    ledgers: r.ledgers.map((x) => ({ ...x })),
    groups: r.groups.map((x) => ({ ...x })),
    property: [...r.property],
    robot: r.robot.map((x) => ({ ...x })),
    gates: [...r.gates],
    branches: r.branches.map((x) => ({ ...x })),
  };
}

/** One record change (review 32 reading a). */
export type HlEvent =
  | {
      kind:
        | 'identify'
        | 'erasure-start'
        | 'erasure-interrupt'
        | 'erasure-complete'
        | 'stabilize'
        | 'secure';
      ledger: number;
    }
  | { kind: 'authenticate' }
  | { kind: 'node-incident'; node: number }
  | { kind: 'route-authorize' | 'route-action' | 'transfer' | 'council-safe'; group: number }
  | { kind: 'property'; ledger: number }
  | { kind: 'robot-request'; robot: number; effect: HlEffect }
  | { kind: 'robot-disrupt' | 'robot-activate' | 'robot-end' | 'robot-suppress'; robot: number }
  | { kind: 'gate'; gate: number }
  | { kind: 'branch-step' | 'branch-skip'; branch: number }
  | { kind: 'purge-step' }
  | { kind: 'capture' | 'custody' | 'fled' };

export type HlRefusal =
  | 'source'
  | 'unknown'
  | 'ledger-state'
  | 'core'
  | 'not-secured'
  | 'authenticated'
  | 'not-authenticated'
  | 'group-state'
  | 'safe'
  | 'extracted'
  | 'robot-state'
  | 'not-applicable'
  | 'gate'
  | 'branch-done'
  | 'branch-skip'
  | 'purge-done'
  | 'captured'
  | 'count';

export type HlResult = { ok: true; record: HlRecord } | { ok: false; reason: HlRefusal };

/** Is `source` on the data's authority list for `kind`? */
export function hlAuthorized(kind: HlEvent['kind'], source: string): boolean {
  return (HIDDEN_LEDGER.authority[kind] ?? []).includes(source);
}

const refuse = (reason: HlRefusal): HlResult => ({ ok: false, reason });
const ok = (record: HlRecord): HlResult => ({ ok: true, record });
const authenticated = (r: HlRecord) =>
  r.ledgers.every((l) => l.state === HlLedgerState.Authenticated);

/** Applies one change by `source`; refuses an unlisted source and every illegal step. */
export function applyHl(r: HlRecord, e: HlEvent, source: string): HlResult {
  if (!hlAuthorized(e.kind, source)) return refuse('source');
  const n = copyHlRecord(r);
  switch (e.kind) {
    case 'identify':
    case 'erasure-start':
    case 'erasure-interrupt':
    case 'erasure-complete':
    case 'stabilize':
    case 'secure':
      return applyLedger(n, e);
    case 'authenticate':
      if (authenticated(n)) return refuse('authenticated');
      if (!n.ledgers.every((l) => l.state === HlLedgerState.Secured)) return refuse('not-secured');
      for (const l of n.ledgers) l.state = HlLedgerState.Authenticated;
      return ok(n);
    case 'node-incident':
      if (HL_NODES[e.node] === undefined) return refuse('unknown');
      if (authenticated(n)) return refuse('authenticated');
      if (n.nodeIncidents >= HL_MAX_INCIDENTS) return refuse('count');
      n.nodeIncidents += 1;
      return ok(n);
    case 'route-authorize':
    case 'route-action':
    case 'transfer':
    case 'council-safe':
      return applyGroup(n, e);
    case 'property':
      if (n.property[e.ledger] === undefined) return refuse('unknown');
      if (n.property[e.ledger]! >= HL_MAX_INCIDENTS) return refuse('count');
      n.property[e.ledger]! += 1;
      return ok(n);
    case 'robot-request':
    case 'robot-disrupt':
    case 'robot-activate':
    case 'robot-end':
    case 'robot-suppress':
      return applyRobot(n, e);
    case 'gate':
      if (n.gates[e.gate] === undefined) return refuse('unknown');
      if (n.gates[e.gate]) return refuse('gate');
      n.gates[e.gate] = true;
      return ok(n);
    case 'branch-step':
    case 'branch-skip': {
      const b = n.branches[e.branch];
      if (!b) return refuse('unknown');
      const last = 1 + HIDDEN_LEDGER.branches[e.branch]!.steps.length;
      if (b.skipped || b.step === last) return refuse('branch-done');
      if (e.kind === 'branch-skip') {
        if (b.step > 1) return refuse('branch-skip');
        b.skipped = true;
      } else b.step += 1;
      return ok(n);
    }
    case 'purge-step':
      if (n.captured) return refuse('captured');
      if (!authenticated(n)) return refuse('not-authenticated');
      if (n.purge >= HIDDEN_LEDGER.purge.length) return refuse('purge-done');
      n.purge += 1;
      return ok(n);
    case 'capture':
      if (n.captured) return refuse('captured');
      if (!authenticated(n)) return refuse('not-authenticated');
      n.captured = true;
      return ok(n);
    case 'custody':
    case 'fled':
      if (n[e.kind] >= HL_MAX_HOSTILES) return refuse('count');
      n[e.kind] += 1;
      return ok(n);
  }
}

function applyLedger(n: HlRecord, e: Extract<HlEvent, { ledger: number }>): HlResult {
  const l = n.ledgers[e.ledger];
  if (!l) return refuse('unknown');
  const S = HlLedgerState;
  const step = (from: number, to: number) => {
    if (l.state !== from) return refuse('ledger-state');
    l.state = to;
    return ok(n);
  };
  switch (e.kind) {
    case 'identify':
      return step(S.Unlocated, S.Identified);
    case 'stabilize':
      return step(S.Identified, S.Stabilized);
    case 'secure':
      return step(S.Stabilized, S.Secured);
    case 'erasure-start':
      if (l.state !== S.Identified && l.state !== S.Stabilized) return refuse('ledger-state');
      l.resume = l.state;
      l.state = S.UnderErasure;
      return ok(n);
    case 'erasure-interrupt':
      if (l.state !== S.UnderErasure) return refuse('ledger-state');
      l.state = l.resume;
      return ok(n);
    case 'erasure-complete':
      if (l.state !== S.UnderErasure) return refuse('ledger-state');
      // Reading b: never below Essential Core; the arena restores the checkpoint instead.
      if (l.integrity === HlIntegrity.EssentialCore) return refuse('core');
      l.integrity += 1;
      l.state = l.resume;
      return ok(n);
  }
  return refuse('unknown');
}

function applyGroup(n: HlRecord, e: Extract<HlEvent, { group: number }>): HlResult {
  const g = n.groups[e.group];
  if (!g) return refuse('unknown');
  const S = HlGroupState;
  if (g.state === S.CouncilSafe) return refuse('safe');
  switch (e.kind) {
    case 'route-authorize':
    case 'transfer':
    case 'council-safe': {
      const from = { 'route-authorize': S.Sheltered, transfer: S.RouteAuthorized }[e.kind as string];
      const want = from ?? S.ProtectedTransfer;
      if (g.state !== want) return refuse('group-state');
      g.state = want + 1;
      return ok(n);
    }
    case 'route-action':
      // Interrupted actions write nothing; further completions cannot worsen the group.
      if (g.actions >= HlCondition.EmergencyExtracted) return refuse('extracted');
      g.actions += 1;
      return ok(n);
  }
}

function applyRobot(n: HlRecord, e: Extract<HlEvent, { robot: number }>): HlResult {
  const a = n.robot[e.robot];
  if (!a) return refuse('unknown');
  const S = HlRobotState;
  switch (e.kind) {
    case 'robot-request': {
      if (a.state !== S.Available && a.state !== S.Retracted) return refuse('robot-state');
      if (!HIDDEN_LEDGER.robot[e.robot]!.effects.includes(e.effect)) return refuse('not-applicable');
      a.state = S.Approaching;
      a.effect = HL_EFFECTS.indexOf(e.effect);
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

// --- facts, the Exchange setup, the inserts and the grade (spec §7.3, §16, §25) ---------------

export function hlPropertyBand(incidents: number): number {
  const b = HIDDEN_LEDGER.grade.propertyBands;
  return incidents >= b.damaged ? 2 : incidents >= b.disturbed ? 1 : 0;
}

/** Spec §7.3: three gate successes deny the setup, two permit one barrier, else reinforced. */
export function exchangeSetup(r: HlRecord): ExchangeSetup {
  const won = r.gates.filter(Boolean).length;
  return won >= 3 ? 'denied' : won === 2 ? 'barrier' : 'reinforced';
}

/** Is branch `i` completed (Rejoined)? */
export function hlBranchDone(r: HlRecord, i: number): boolean {
  const b = r.branches[i];
  return !!b && !b.skipped && b.step === 1 + HIDDEN_LEDGER.branches[i]!.steps.length;
}

/** What the grade and the ending read from a record. */
export interface HlFacts {
  /** A valid clear: three ledgers authenticated, every mandatory group safe, Silas in custody. */
  valid: boolean;
  /** Ledgers at Essential Core, and those not Preserved. */
  core: number;
  notPreserved: number;
  /** Mandatory groups not Protected, and those Emergency Extracted. */
  disrupted: number;
  extracted: number;
  /** Property ledgers Damaged. */
  damaged: number;
  purge: number;
  branches: number;
}

export function hlFacts(r: HlRecord): HlFacts {
  const groups = r.groups.slice(0, HL_MANDATORY);
  return {
    valid:
      authenticated(r) && groups.every((g) => g.state === HlGroupState.CouncilSafe) && r.captured,
    core: r.ledgers.filter((l) => l.integrity === HlIntegrity.EssentialCore).length,
    notPreserved: r.ledgers.filter((l) => l.integrity !== HlIntegrity.Preserved).length,
    disrupted: groups.filter((g) => g.actions > 0).length,
    extracted: groups.filter((g) => g.actions >= HlCondition.EmergencyExtracted).length,
    damaged: r.property.filter((v) => hlPropertyBand(v) === 2).length,
    purge: r.purge,
    branches: r.branches.filter((_, i) => hlBranchDone(r, i)).length,
  };
}

/** The ending's inserts (spec §25.5), in play order. */
export const HL_INSERTS = ['i08', 'i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'] as const;
export type HlInsert = (typeof HL_INSERTS)[number];

/**
 * The inserts a record earns: I08 for any completed purge step (after NB01); I01 the three keys
 * on every ending; I02 all three Preserved or I03 any Reconstructed or Essential Core; I04 every
 * mandatory group Protected; I05 any Emergency Extracted; I06 and I07 each completed branch.
 */
export function hiddenLedgerInserts(r: HlRecord): HlInsert[] {
  const f = hlFacts(r);
  const out: HlInsert[] = [];
  if (f.purge > 0) out.push('i08');
  out.push('i01');
  out.push(f.notPreserved === 0 ? 'i02' : 'i03');
  if (f.disrupted === 0) out.push('i04');
  if (f.extracted > 0) out.push('i05');
  if (hlBranchDone(r, 0)) out.push('i06');
  if (hlBranchDone(r, 1)) out.push('i07');
  return out;
}

/** What the grade reads besides the record (the measures M39e takes from the run). */
export interface HlMeasures {
  /** Active seconds (pause, cinematics, reading, loading and branch time excluded). */
  seconds: number;
  /** The run's combat share (0–100): M39e measures it on the route. */
  combat: number;
  /** Cheat-Assisted and Party Changed runs get no grade; a Continued run is ranked. */
  cheat: boolean;
  continued: boolean;
  partyChanged: boolean;
}

const G = () => HIDDEN_LEDGER.grade;
const weightOf = (id: string) => G().categories.find((c) => c.id === id)!.weight;

/** Evidence points: each ledger by integrity, the clean nodes and Silas in custody. */
export function evidencePoints(r: HlRecord): number {
  const g = G();
  const ledgers = r.ledgers.reduce((n, l) => n + g.ledger[l.integrity]!, 0);
  return ledgers + Math.max(0, g.nodes - r.nodeIncidents) + (r.captured ? g.custody : 0);
}

/** Witness points: each mandatory group by condition, and the first routes. */
export function witnessPoints(r: HlRecord): number {
  const g = G();
  const groups = r.groups.slice(0, HL_MANDATORY);
  const first = groups.every((x) => x.actions === 0) ? g.firstRoutes : 0;
  return groups.reduce((n, x) => n + g.group[x.actions]!, 0) + first;
}

/** Combat points: ordinary hostiles in custody (minus the fled) and the run's mastery. */
export function combatPoints(r: HlRecord, m: HlMeasures): number {
  const c = G().combat;
  const share = Math.max(0, Math.min(100, Math.trunc(m.combat)));
  return Math.max(0, c.custody - c.fled * r.fled) + Math.trunc((c.mastery * share) / 100);
}

/** Property points: each ledger's share, averaged. */
export function propertyPoints(r: HlRecord): number {
  const shares = r.property.map((v) => G().property[hlPropertyBand(v)]!);
  const avg = shares.reduce((n, x) => n + x, 0) / Math.max(1, shares.length);
  return Math.trunc((weightOf('property') * avg) / 100);
}

/** Efficiency points: the active time against the par, minus the node incidents. */
export function efficiencyPoints(r: HlRecord, m: HlMeasures): number {
  const par = G().timePar;
  const s = m.seconds;
  const share = s <= par[0]! ? 100 : s <= par[1]! ? 75 : s <= par[2]! ? 50 : 25;
  const pts = Math.trunc((weightOf('efficiency') * share) / 100);
  return Math.max(0, pts - G().nodeIncident * r.nodeIncidents);
}

/**
 * The five category inputs of the grade (share 0–100 and the value shown), in the order of the
 * stage data. Each share gives exactly its points under `grade100`'s truncation.
 */
export function hiddenLedgerInputs(
  r: HlRecord,
  m: HlMeasures,
): { id: string; weight: number; share: number; value: string }[] {
  const exact = (pts: number, w: number) => Math.min(100, Math.ceil((pts * 100) / w));
  const f = hlFacts(r);
  const groups = r.groups.slice(0, HL_MANDATORY);
  const row = (id: string, pts: number, value: string) => ({
    id,
    weight: weightOf(id),
    share: exact(pts, weightOf(id)),
    value,
  });
  return [
    row('evidence', evidencePoints(r), `${r.ledgers.length - f.notPreserved}/${r.ledgers.length}`),
    row(
      'witnesses',
      witnessPoints(r),
      `${groups.length - f.disrupted}/${groups.length}`,
    ),
    row('combat', combatPoints(r, m), `${r.custody}/${r.custody + r.fled}`),
    row(
      'property',
      propertyPoints(r),
      `${r.property.filter((v) => hlPropertyBand(v) === 0).length}/${r.property.length}`,
    ),
    row('efficiency', efficiencyPoints(r, m), `${m.seconds}`),
  ];
}

/** The spec §16 caps a record meets (the S rule among them), lowest rank first, then by id. */
export function hiddenLedgerCaps(f: HlFacts): ConditionCap[] {
  const facts: Record<string, number> = {
    core: f.core,
    notPreserved: f.notPreserved,
    disrupted: f.disrupted,
    extracted: f.extracted,
    damaged: f.damaged,
    purge: f.purge,
  };
  const order = ['C', 'B', 'A', 'S'];
  return G()
    .caps.filter((c) => (facts[c.fact] ?? 0) >= c.min)
    .map((c) => ({ reason: `stage7.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** The grade and the leaderboard points beside it (spec §16). */
export interface HiddenLedgerGrade extends GradeOutcome {
  /** Branch points added after the rank (never gate S); 0 with no grade. */
  branchPoints: number;
  /** Points plus the branch points (the leaderboard value); 0 with no grade. */
  leaderboard: number;
}

/**
 * Stage 7's 100-point grade (spec §16, §25.7) on the shared M25 `grade100`: Evidence 35,
 * Witnesses 25, Combat 20, Property 10, Efficiency 10; thresholds S 90, A 75, B 60; the spec's
 * caps and the S rule as condition caps; branch points after the rank. Cheat-Assisted and Party
 * Changed runs and an invalid clear get no grade; a Continued run is ranked.
 */
export function hiddenLedgerGrade(r: HlRecord, m: HlMeasures): HiddenLedgerGrade {
  const g = G();
  const f = hlFacts(r);
  const rules: GradeRules = { ranks: g.ranks, caps: [] };
  const noGrade = m.cheat || m.partyChanged || !f.valid;
  const out = grade100(rules, hiddenLedgerInputs(r, m), hiddenLedgerCaps(f), noGrade);
  const branchPoints = out.overall === NO_RANK ? 0 : f.branches * g.branchPoints;
  return {
    ...out,
    branchPoints,
    leaderboard: out.overall === NO_RANK ? 0 : out.points + branchPoints,
  };
}
