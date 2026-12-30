/**
 * M40f · Stage 8 *Fight for Peace* on the arena-beat journey (spec docs/superpowers/specs/
 * 2026-11-03-fight-for-peace-stage-8-specification.md §3, §5–§19, §25; plan docs/superpowers/
 * plans/2026-12-29-m40f-stage8-stage-ending-and-campaign-completed.md; builder review 34 checks 2,
 * 11, 12, 13 and 16). Everything here runs only for a stage that keeps the Intervention record
 * (`journey.pk` and `journey.pkr`: a stage whose arena beats carry a `peace` part):
 *
 * - The M40b–M40e systems in a stage arena, with the run record as the authority (review 34
 *   reading a): each room starts from the record the earlier rooms wrote, never from a preset. A
 *   cohort the Council had already called out when an attempt ended reaches Council Safe (the
 *   handoff is the Council's), a property cluster written once never writes again, and a re-fought
 *   room never counts its Compact members twice. Nothing improves, repeats or reopens (§17).
 * - The Hub's Pressure Gates go into the record as the ride ends, and the ride starts from the
 *   Yard's route state in the record; the command floor's escort reads both (`peaceHubOutcome`).
 * - The branches (§15): each branch room keeps its own steps (access to rejoin, or declined at its
 *   point); a fork declined writes Skipped. Branch time is not active time.
 * - Rhea's room (§17): the record as she enters is the Command Complex Contained anchor; a
 *   continue restarts her fight from it exactly (`mergePkRecord`), so no mid-Rhea checkpoint.
 * - The grade's measures (§18, §27.7), the results and the integrity classes: Cheat-Assisted and
 *   Party Changed runs and an invalid clear get no grade; a Continued run is ranked.
 * - No Story Highlights (§2): nothing here detects or records one.
 */
import type { BeatDef, StageDef } from '../combat/types';
import { ARENAS } from '../enemies/data';
import {
  PK_BRANCHES,
  PK_COHORTS,
  PK_GATES,
  PK_LEADERS,
  PK_PROPERTY,
  PK_ROBOT,
  PK_TOKENS,
  type PeaceGrade,
  PkCohortState,
  type PkEvent,
  type PkInsert,
  type PkMeasures,
  type PkRecord,
  type PkAchievement,
  applyPk,
  copyPkRecord,
  newPkRecord,
  peaceAchievements,
  peaceCaps,
  peaceGrade,
  peaceHubOutcome,
  peaceInputs,
  peaceInserts,
  pkArchiveCondition,
  pkBranchDone,
  pkCohortCondition,
  pkFacts,
  pkPropertyBand,
  pkRouteState,
} from '../objectives/intervention';
import { setupM33 } from '../shared/m33';
import { custodyPending } from '../shared/m33state';
import { peaceOf, setupM40 } from '../shared/m40';
import { copyPkRoute, newPkRoute } from './pkroute';
export * from './pkroute';
import { BranchOutcome, type RunJourney, type StageRun, type World } from '../world/types';

/** The branch beats in the record's order (`PK_BRANCHES`). */
export const S8_BRANCHES: Readonly<Record<string, number>> = {
  'care-must-continue': 0,
  'accounts-for-every-victim': 1,
};
/** Combat Mastery: the combo bar of the universal rule (a hero-normalized 12 hits). */
export const S8_COMBO_BAR = 12;

/** The four review transitions (§3) by the beat whose anchor commits before each plays. */
export const S8_REVIEWS: Readonly<Record<string, 'evacuation' | 'archive' | 'leader'>> = {
  'preserve-the-physical-record': 'evacuation',
  'damons-last-transaction': 'archive',
  'break-the-command-line': 'leader',
};

/** Does a stage keep the Intervention record (an arena beat with a `peace` part)? */
export function keepsStage8(def: StageDef): boolean {
  return def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.peace);
}

/** A fresh Intervention record for a run (the journey's `pk` and `pkr`). */
export function newStage8Journey(): Pick<RunJourney, 'pk' | 'pkr'> {
  return { pk: newPkRecord(), pkr: newPkRoute() };
}

/** Journey copies (checkpoints) carry the record and the route facts. */
export function withStage8(j: RunJourney): Pick<RunJourney, 'pk' | 'pkr'> {
  return {
    ...(j.pk ? { pk: copyPkRecord(j.pk) } : {}),
    ...(j.pkr ? { pkr: copyPkRoute(j.pkr) } : {}),
  };
}

const sum = (list: readonly number[]) => list.reduce((n, v) => n + v, 0);
const grow = (list: number[], i: number) => {
  while (list.length <= i) list.push(0);
};

/** Applies a change to the run's record (a refused one changes nothing). */
function put(rec: PkRecord, e: PkEvent, source: string): PkRecord {
  const r = applyPk(rec, e, source);
  return r.ok ? r.record : rec;
}

/**
 * What an attempt left mid-step becomes when a room starts again: a cohort whose routes were
 * already open or who were already walking out is handed off (the Council's own transfer, §5, §6).
 */
function settle(rec: PkRecord): PkRecord {
  let r = rec;
  r.cohorts.forEach((c, i) => {
    if (c.state === PkCohortState.RoutesOpen) r = put(r, { kind: 'evacuate', cohort: i }, 'canon');
    if (r.cohorts[i]!.state === PkCohortState.Evacuating)
      r = put(r, { kind: 'council-safe', cohort: i }, 'canon');
  });
  return r;
}

/** The record branch of beat `n` (-1: not a branch beat). */
function branchOf(def: StageDef | undefined, n: number): number {
  const id = def?.beats[n]?.branch?.id;
  return id !== undefined ? (S8_BRANCHES[id] ?? -1) : -1;
}

/**
 * An arena beat starts: custody (M33) and the M40 systems with the run's record. In Rhea's room
 * the record as she enters is kept as the Command Complex Contained anchor.
 */
export function enterStage8(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.pk || !j.pkr) return;
  if (!world.m33) setupM33(world);
  const v = peaceOf(world);
  if (!v) return;
  const r = j.pkr;
  const rec = settle(copyPkRecord(j.pk));
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  r.entry = [rec.custody, rec.fled];
  j.pk = copyPkRecord(rec);
  if (v.rhea && !r.preBoss) r.preBoss = copyPkRecord(rec);
  setupM40(world, rec);
  const s = world.m40;
  if (!s) return;
  // A cluster written in an earlier attempt of this beat stays written (it never writes again).
  const bits = r.counted[run.beat] ?? 0;
  for (const p of v.property)
    if ((bits & (1 << Math.min(30, p.cluster))) !== 0) s.counted.push(p.cluster);
}

/**
 * The Hub ride starts from the run's record: the Yard's completed route seals (the corridor's own
 * preset is the Lab's), so its gates can only improve the inherited route state (§9).
 */
export function enterStage8Corridor(world: World): void {
  const j = world.run?.journey;
  const p = world.pursuit;
  if (!j?.pk || !p?.s7?.pk) return;
  p.s7.pk = copyPkRecord(j.pk);
}

/** The room's record into the run (every frame: a continue restores exactly what is now). */
function flush(world: World, j: RunJourney, beat: number): void {
  const s = world.m40;
  const r = j.pkr;
  if (!s || !r) return;
  grow(r.custody, beat);
  grow(r.fled, beat);
  r.custody[beat] = Math.max(r.custody[beat]!, s.record.custody - r.entry[0]);
  r.fled[beat] = Math.max(r.fled[beat]!, s.record.fled - r.entry[1]);
  grow(r.counted, beat);
  for (const c of s.counted) r.counted[beat]! |= 1 << Math.min(30, c);
  const rec = copyPkRecord(s.record);
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  j.pk = rec;
}

/**
 * One frame (after everyone moved): the record into the run, the time under each player count,
 * the branch time and the best combo.
 */
export function stepStage8(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.pk || !j.pkr) return;
  const r = j.pkr;
  const beat = def.beats[run.beat];
  if (!beat) return;
  if (beat.branch) r.branchFrames += 1;
  const n = world.bodies.filter((b) => b.team === 'hero').length;
  if (n >= 2) r.coop += 1;
  else r.solo += 1;
  for (const e of world.bodies)
    if (e.team === 'enemy' && e.ctx.open && e.ctx.hits > r.combo) r.combo = e.ctx.hits;
  if (!world.m40 || !world.encounter) return;
  flush(world, j, run.beat);
}

/** Why Stage 8 holds the exit beyond the room's own result (lesson AP5). */
export const Stage8ExitShut = {
  Open: 0,
  /** A custody is still being handed off. */
  Custody: 1,
} as const;

export function stage8ExitShut(world: World): number {
  const j = world.run?.journey;
  if (!j?.pkr || !world.m40 || !world.encounter) return Stage8ExitShut.Open;
  if (world.m33 && custodyPending(world)) return Stage8ExitShut.Custody;
  return Stage8ExitShut.Open;
}

export function stage8ExitOpen(world: World): boolean {
  return stage8ExitShut(world) === Stage8ExitShut.Open;
}

/** A branch beat's goal: its authored steps up to Rejoined (the room holds its result until). */
export function stage8BranchMet(world: World, beat: BeatDef): boolean {
  const j = world.run?.journey;
  if (!j?.pkr || !beat.branch) return true;
  const k = S8_BRANCHES[beat.branch.id];
  if (k === undefined) return true;
  const rec = world.m40?.record ?? j.pk!;
  return pkBranchDone(rec, k);
}

/**
 * The beat is left for `next`: the Hub's gates go into the record, a room's record is flushed, and
 * a fork declined writes the branch Skipped.
 */
export function leaveStage8(world: World, def: StageDef, next: number): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.pk || !j.pkr) return;
  const p = world.pursuit;
  if (p?.s7?.pk) {
    // The ride's gates are written once; a second ride after a continue cannot add or remove.
    let rec = copyPkRecord(j.pk);
    p.s7.pk.gates.forEach((won, i) => {
      if (won && PK_GATES[i] !== undefined) rec = put(rec, { kind: 'gate', gate: i }, 'hero');
    });
    j.pk = rec;
    return;
  }
  flush(world, j, run.beat);
  const beat = def.beats[run.beat]!;
  if (beat.next.length >= 2 && next !== beat.next[0]) {
    const f = branchOf(def, beat.next[0]!);
    if (f >= 0) j.pk = put(j.pk, { kind: 'branch-skip', branch: f }, 'hero');
  }
}

/** Is beat `n` Rhea's room (the restart anchor rule)? */
export function stage8RheaBeat(def: StageDef, n: number): boolean {
  return !!ARENAS[def.beats[n]?.arena ?? -1]?.peace?.rhea;
}

// --- integrity (§17) ---------------------------------------------------------------------------

/** The host confirmed solo continuation: Party Changed, at once and for good. */
export function confirmStage8Solo(world: World): void {
  const r = world.run?.journey?.pkr;
  if (r && r.party < 0) r.party = world.run!.beat;
}

/** The partner rejoined at an anchor (eligibility never comes back). */
export function rejoinStage8Anchor(world: World): void {
  const r = world.run?.journey?.pkr;
  if (r && r.party >= 0 && r.rejoin < 0) r.rejoin = world.run!.beat;
}

export type S8Integrity = 'standard' | 'continued' | 'cheat' | 'party';

/** The run's integrity class (the first that applies: party, cheat, continued, standard). */
export function stage8Integrity(run: StageRun, cheat: boolean): S8Integrity {
  if ((run.journey?.pkr?.party ?? -1) >= 0) return 'party';
  if (cheat) return 'cheat';
  if (run.continuesUsed > 0) return 'continued';
  return 'standard';
}

// --- measures and results ----------------------------------------------------------------------

const clamp = (x: number) => Math.max(0, Math.min(100, Math.trunc(x)));

/** What the grade reads besides the record (§18), from the run. */
export function stage8Measures(run: StageRun, cheat: boolean): PkMeasures | null {
  const r = run.journey?.pkr;
  if (!r || !run.journey?.pk) return null;
  const s = run.stats;
  return {
    seconds: Math.trunc(Math.max(0, s.frames - r.branchFrames) / 60),
    combat: clamp(
      70 + Math.trunc((30 * Math.min(S8_COMBO_BAR, r.combo)) / S8_COMBO_BAR) - 5 * s.downs,
    ),
    cheat,
    continued: run.continuesUsed > 0,
    partyChanged: r.party >= 0,
  };
}

/** The six category inputs of the live record (the stage file's order), or null. */
export function stage8RunInputs(run: StageRun, cheat: boolean) {
  const m = stage8Measures(run, cheat);
  const r = run.journey?.pk;
  return m && r ? peaceInputs(r, m) : null;
}

/** The Intervention grade of the run, or null. */
export function stage8RunGrade(run: StageRun, cheat: boolean): PeaceGrade | null {
  const m = stage8Measures(run, cheat);
  const r = run.journey?.pk;
  return m && r ? peaceGrade(r, m) : null;
}

/** The §18 caps of the live record (each with its cause), lowest rank first. */
export function stage8RunCaps(run: StageRun) {
  const r = run.journey?.pk;
  return r ? peaceCaps(pkFacts(r)) : [];
}

const COHORT_STATE_IDS = ['sheltered', 'routes-open', 'evacuating', 'council-safe'] as const;
const CONDITION_IDS = ['secure', 'delayed', 'emergency-assisted'] as const;
const ARCHIVE_IDS = ['complete', 'reconstructed', 'essential-set'] as const;
const ROUTE_IDS = ['secured', 'disrupted', 'forced'] as const;
const PROPERTY_IDS = ['protected', 'disturbed', 'damaged'] as const;
const ROBOT_IDS = ['available', 'approaching', 'retracted', 'active', 'consumed'] as const;

/** The eight achievements of §19 in their Records order (the clear first). */
export const S8_ACHIEVEMENTS = ['fight-for-peace', ...peaceAchievementIds()] as const;
function peaceAchievementIds(): readonly PkAchievement[] {
  return [
    'care-must-continue',
    'accounts-for-every-victim',
    'no-one-left-unrecorded',
    'everyone-returns-safely',
    'the-full-account',
    'peace-without-ruin',
    'every-vector-answered',
  ];
}

/** What the results show (§18, §19, §23). */
export interface Stage8Result {
  cohorts: { id: string; state: string; condition: string }[];
  archive: string;
  tokens: { id: string; spent: boolean }[];
  repeats: number;
  custodyEntries: number;
  sealed: boolean;
  route: string;
  gates: number;
  escort: string;
  property: { id: string; state: string; incidents: number }[];
  robot: { id: string; state: string; suppressed: boolean }[];
  leaders: { id: string; captured: boolean }[];
  wearables: number;
  answers: number;
  custody: number;
  fled: number;
  branches: { id: string; done: boolean; skipped: boolean; step: number }[];
  /** Active seconds as the grade counts them (branch time out). */
  seconds: number;
  branchSeconds: number;
  causes: string[];
  inserts: PkInsert[];
  integrity: S8Integrity;
  valid: boolean;
  /** Points × 1,000 with the branch points (0 when unranked) and the branch points. */
  score: number;
  branchPoints: number;
  /** The achievements of §19 this run earned (each only for an eligible run). */
  achievements: string[];
  eligible: boolean;
  record: { solo: number; coop: number; party: number; rejoin: number };
  players: number;
}

export function stage8Result(run: StageRun, cheat: boolean, players = 1): Stage8Result | null {
  const j = run.journey;
  const r = j?.pk;
  const m = stage8Measures(run, cheat);
  if (!j?.pkr || !r || !m) return null;
  const route = j.pkr;
  const f = pkFacts(r);
  const g = peaceGrade(r, m);
  const integrity = stage8Integrity(run, cheat);
  const ranked = g.overall !== '-';
  // §17, §19: Continued, Party Changed, Cheat-Assisted and invalid runs award no achievement. A
  // Continued run is still ranked and paid, as on Stages 6 and 7.
  const eligible = integrity === 'standard' && f.valid;
  const hub = peaceHubOutcome(r);
  return {
    cohorts: r.cohorts.map((c, i) => ({
      id: PK_COHORTS[i]!,
      state: COHORT_STATE_IDS[c.state] ?? 'sheltered',
      condition: CONDITION_IDS[pkCohortCondition(c)] ?? 'secure',
    })),
    archive: ARCHIVE_IDS[pkArchiveCondition(r)] ?? 'complete',
    tokens: r.tokens.map((spent, i) => ({ id: PK_TOKENS[i]!, spent })),
    repeats: r.repeats,
    custodyEntries: f.custody,
    sealed: r.sealed,
    route: ROUTE_IDS[pkRouteState(r)] ?? 'secured',
    gates: r.gates.filter(Boolean).length,
    escort: hub.escort,
    property: r.property.map((p, i) => ({
      id: PK_PROPERTY[i]!,
      state: PROPERTY_IDS[pkPropertyBand(p)] ?? 'protected',
      incidents: p,
    })),
    robot: r.robot.map((a, i) => ({
      id: PK_ROBOT[i]!,
      state: ROBOT_IDS[a.state] ?? 'available',
      suppressed: a.suppressed,
    })),
    leaders: r.captured.map((c, i) => ({ id: PK_LEADERS[i]!, captured: c })),
    wearables: r.wearables.filter(Boolean).length,
    answers: r.answers.filter(Boolean).length,
    custody: r.custody,
    fled: r.fled,
    branches: r.branches.map((b, i) => ({
      id: PK_BRANCHES[i]!,
      done: pkBranchDone(r, i),
      skipped: b.skipped,
      step: b.step,
    })),
    seconds: m.seconds,
    branchSeconds: Math.trunc(route.branchFrames / 60),
    causes: peaceCaps(f).map((c) => c.reason),
    inserts: peaceInserts(r),
    integrity,
    valid: f.valid,
    score: ranked ? g.leaderboard * 1000 : 0,
    branchPoints: g.branchPoints,
    achievements: eligible ? ['fight-for-peace', ...peaceAchievements(r)] : [],
    eligible,
    record: { solo: route.solo, coop: route.coop, party: route.party, rejoin: route.rejoin },
    players,
  };
}

/** One grade category's measure, for the shared results table. */
export function stage8Measure(
  measure: string,
  run: StageRun,
): { pct: number; value: string } | null {
  const x = stage8RunInputs(run, false)?.find((i) => i.id === measure);
  return x ? { pct: x.share, value: x.value } : null;
}

/** The branch outcomes the run recorded. */
export function stage8Branches(run: StageRun): number {
  return run.branches.filter((b) => b === BranchOutcome.Completed).length;
}

/** The record as the stage's results read it (a copy), or null outside Stage 8. */
export function stage8Record(run: StageRun): PkRecord | null {
  return run.journey?.pk ? copyPkRecord(run.journey.pk) : null;
}
