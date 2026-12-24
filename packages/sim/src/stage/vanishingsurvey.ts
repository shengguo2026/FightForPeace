/**
 * M37d · *The Vanishing Survey* on the arena-beat journey (plan
 * docs/superpowers/plans/2026-12-23-m37d-vanishing-survey-mission.md). Everything here runs only
 * for a stage that keeps the Survey record (`journey.vs` and `journey.vsr`: a stage whose grade
 * reads Survey Item Integrity):
 *
 * - The M37a–M37c systems in a stage arena (setupM37) with the run record as the authority
 *   (§21): evidence, marks, custody, condition, advances, Station incidents, groups, property,
 *   Escape Pressure and the branches come back exactly as they were; nothing improves, repeats,
 *   reopens or rerolls. An item carried on, advanced or left untagged where the next room of
 *   the same link presents it waits there; a property cluster written once is never written
 *   again after a continue.
 * - The beat's exit (§9–§14): no case in a carrier's hands or on the moving cable car; every
 *   genuine item in the room recovery-tagged (or Secured in the Lift Cage, or waiting in the
 *   link's next room); every market group Cleared; the Depot exercise verified. Leaving hands
 *   every tagged case to the Council (the room's safe transition), and a completed branch
 *   writes its record bit.
 * - The finale (§18): the evidence point opens once Ivo is captured and every case is tagged;
 *   completing it hands the Tablet and every other tagged case to Pan Yue.
 * - The grade's measures (§22: Combat and Nonlethal Mastery, active seconds without the Depot
 *   exercise and branch time), the Survey Report, attribution without a winner (§20), the
 *   Highlights (§25) and the integrity classes (§21, §27): Cheat-Assisted, Continued and Party
 *   Changed runs, and an invalid clear, get no grade.
 *
 * The M37 test-round fixes stay as they are in the systems: a wrong Genuine/Decoy mark debits
 * 45 s of active time and loses *No False Trail*; each completed lift step of Ivo's is Escape
 * Pressure and lowers Custody and Recovery Efficiency; the Hook Runner, Case Rigger and
 * Equipment Guard fixes are per enemy and hold in every room.
 */
import type { BeatDef, StageDef, SurveyRoomDef } from '../combat/types';
import { ARENAS } from '../enemies/data';
import { Result } from '../enemies/encounter';
import { CaseState } from '../objectives/state';
import { setupM33 } from '../shared/m33';
import { caseEvidence, setupM37, surveyOf, writeVs } from '../shared/m37';
import { M37Event } from '../shared/m37state';
import {
  Evidence,
  GroupState,
  ItemCondition,
  PropertyState,
  StationIncident,
  VANISHING_SURVEY,
  VS_DECOYS,
  VS_ITEMS,
  VS_LINKS,
  VsCustody,
  type SurveyGrade,
  type VsInsert,
  type VsMeasures,
  type VsRecord,
  newRunSurvey,
  packVsRecord,
  surveyCaps,
  surveyGrade,
  surveyInputs,
  surveyInserts,
  unpackVsRecord,
  vsFacts,
} from '../objectives/vsledger';
import { copyVsRoute, newVsRoute } from './vsroute';
export * from './vsroute';
import {
  BranchOutcome,
  DefEvent,
  MoveState,
  type RunJourney,
  type RunVsRoute,
  type StageRun,
  type World,
} from '../world/types';

/** The branch beats and the record bit each writes (VsRecord `branches` index). */
export const VS_BRANCHES: Readonly<Record<string, 0 | 1>> = {
  'warning-bench': 0,
  'routes-margin': 1,
};
/** The Highlight families of §25, in their encoded order (never renumber). */
export const VS_HIGHLIGHTS = [
  'perfect-combo',
  'two-threats',
  'guardian',
  'defensive-mastery',
  'team-harmony',
  'environment',
] as const;
/** At most three Highlights per run, one per family (§25). */
export const VS_MAX_HIGHLIGHTS = 3;
/** The universal Perfect Combo bar and Combat Mastery's combo bar (hero-normalized hits). */
export const VS_COMBO_BAR = 12;
/** The three per-slot work counters (`RunVsRoute.work`, slot × 3 + index). */
export const VS_WORK = { inspected: 0, marked: 1, tagged: 2 } as const;

const DEPOT = VS_LINKS.indexOf('depot');
const MARKET_LEDGER = VANISHING_SURVEY.property.indexOf('market');

/** Does a stage keep the Survey record (its grade reads Survey Item Integrity)? */
export function keepsSurvey(def: StageDef): boolean {
  return (
    def.grade.categories.some((c) => c.measure === 'integrity') &&
    def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.survey)
  );
}

/** A fresh Survey record for a run (the journey's `vs` and `vsr`). */
export function newSurveyJourney(): Pick<RunJourney, 'vs' | 'vsr'> {
  return { vs: newRunSurvey(), vsr: newVsRoute() };
}

/** Journey copies (checkpoints) carry the route record (`vs` is copied beside it). */
export function withSurvey(j: RunJourney): Pick<RunJourney, 'vsr'> {
  return j.vsr ? { vsr: copyVsRoute(j.vsr) } : {};
}

const surveyAt = (def: StageDef, beat: number): SurveyRoomDef | undefined => {
  const b = def.beats[beat];
  return b && b.arena >= 0 ? (ARENAS[b.arena]?.survey ?? undefined) : undefined;
};

/**
 * An arena beat starts: the M37 systems with the run record (§21). Property clusters this
 * beat already wrote stay written (a continue never counts one twice).
 */
export function enterSurvey(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.vs || !j.vsr) return;
  // Ivo's live custody runs on the M33 systems (Deng Hao's assessment, the officer).
  setupM33(world);
  setupM37(world, unpackVsRecord(j.vs));
  const s = world.m37;
  if (!s) return;
  const bits = j.vsr.counted[run.beat] ?? 0;
  for (let c = 0; c < 31; c += 1) if ((bits & (1 << c)) !== 0) s.counted.push(c);
}

/** The room's record into the run (every frame: a continue restores exactly what is now). */
function flush(world: World, j: RunJourney, r: RunVsRoute, beat: number): void {
  const s = world.m37;
  if (!s) return;
  j.vs = packVsRecord(s.record);
  let bits = r.counted[beat] ?? 0;
  for (const c of s.counted) if (c >= 0 && c < 31) bits |= 1 << c;
  if (bits !== (r.counted[beat] ?? 0)) {
    while (r.counted.length <= beat) r.counted.push(0);
    r.counted[beat] = bits;
  }
}

function highlight(world: World, r: RunVsRoute, family: string): void {
  const k = VS_HIGHLIGHTS.indexOf(family as (typeof VS_HIGHLIGHTS)[number]);
  if (k < 0 || r.highlights.length >= VS_MAX_HIGHLIGHTS) return;
  if (r.highlights.some((h) => h.family === k)) return;
  r.highlights.push({ family: k, beat: world.run!.beat, frame: world.frame });
}

/**
 * One frame (after everyone moved): the record into the run, the Depot's and the branches'
 * untimed frames, the time under each player count, attribution and the Highlights.
 */
export function stepSurvey(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.vs || !j.vsr) return;
  const r = j.vsr;
  const beat = def.beats[run.beat];
  if (!beat) return;
  if (beat.branch) r.branchFrames += 1;
  else if (surveyAt(def, run.beat)?.link === DEPOT) r.depotFrames += 1;
  const n = world.bodies.filter((b) => b.team === 'hero').length;
  if (n >= 2) r.coop += 1;
  else r.solo += 1;
  const s = world.m37;
  if (!s || !world.encounter) return;
  flush(world, j, r, run.beat);
  const log = s.log;
  if (log.frame === world.frame) {
    const by = world.bodies.find((b) => b.id === log.b && b.team === 'hero');
    const add = (k: number) => {
      if (by) r.work[by.slot * 3 + k] = (r.work[by.slot * 3 + k] ?? 0) + 1;
    };
    if (log.kind === M37Event.Inspected) add(VS_WORK.inspected);
    else if (log.kind === M37Event.MarkCorrect || log.kind === M37Event.MarkWrong)
      add(VS_WORK.marked);
    else if (log.kind === M37Event.Tagged) {
      add(VS_WORK.tagged);
      // Team Harmony: one hero secures a case while the partner holds its threat off.
      const partner = world.bodies.find((b) => b.team === 'hero' && by && b.id !== by.id && !b.ko);
      if (partner && partner.state === MoveState.Attack) highlight(world, r, 'team-harmony');
    } else if (
      // Guardian Intervention: a carrier, a ring job or a lift step stopped before it landed.
      log.kind === M37Event.Dropped ||
      log.kind === M37Event.RingStopped ||
      log.kind === M37Event.LiftStagger
    )
      highlight(world, r, 'guardian');
    else if (log.kind === M37Event.CraneDrop) highlight(world, r, 'environment');
  }
  for (const e of world.bodies)
    if (e.team === 'enemy' && e.ctx.open && e.ctx.hits >= VS_COMBO_BAR)
      highlight(world, r, 'perfect-combo');
  for (const h of world.bodies) {
    if (h.team !== 'hero' || h.defFrame !== world.frame) continue;
    if (h.defEvent === DefEvent.Exact || h.defEvent === DefEvent.Counter)
      highlight(world, r, 'defensive-mastery');
  }
}

const settled = (r: VsRecord, i: number) => {
  const it = r.items[i];
  return (
    !!it &&
    (it.custody === VsCustody.Tagged ||
      it.custody === VsCustody.Council ||
      it.station === StationIncident.LiftCage)
  );
};

/** Does the link's next room present item `i` as it is now (its own case or a slot)? */
function waitsIn(next: SurveyRoomDef | undefined, r: VsRecord, i: number): boolean {
  const it = r.items[i];
  if (!next || !it || next.link !== it.link) return false;
  if (it.custody !== VsCustody.Hostile && it.custody !== VsCustody.Dropped) return false;
  if (it.history.length > 0) return next.slots.length > 0;
  return next.cases.some((d) => d.kind === 'item' && d.index === i && !d.reference);
}

/**
 * The Survey's part of the exit: no case in a carrier's hands or riding the cable car, the
 * Depot exercise verified, every market group Cleared, and every genuine item tagged, Secured
 * in the Lift Cage, or waiting in the link's next room.
 */
export function surveyExitOpen(world: World, def: StageDef, next: number): boolean {
  return surveyExitShut(world, def, next) === SurveyExitShut.Open;
}

/** Why the Survey holds the exit (M37d, Guo: the hero must be told what is missing). */
export const SurveyExitShut = {
  Open: 0,
  /** A case is in a carrier's hands or riding the cable car. */
  Carried: 1,
  /** A Depot case is not yet marked genuine or decoy. */
  Mark: 2,
  /** A market group is not yet Cleared. */
  Market: 3,
  /** A genuine item still needs its recovery tag. */
  Tag: 4,
} as const;

export function surveyExitShut(world: World, def: StageDef, next: number): number {
  const j = world.run?.journey;
  const s = world.m37;
  const v = surveyOf(world);
  if (!j?.vsr || !s || !v) return SurveyExitShut.Open;
  if (s.cases.some((c) => !c.gone && (c.carrier !== 0 || c.cart))) return SurveyExitShut.Carried;
  if (
    v.link === DEPOT &&
    s.cases.some((c) => caseEvidence(world, c).evidence !== Evidence.Verified)
  )
    return SurveyExitShut.Mark;
  const r = s.record;
  if (v.market?.groups.some((g) => r.groups[g.group]?.state !== GroupState.Cleared))
    return SurveyExitShut.Market;
  const after = next >= 0 ? surveyAt(def, next) : undefined;
  const done = s.cases.every(
    (c) => c.decoy || c.reference || c.gone || settled(r, c.index) || waitsIn(after, r, c.index),
  );
  return done ? SurveyExitShut.Open : SurveyExitShut.Tag;
}

/** A branch beat's goal: the room cleared and every branch artifact taken (§19; an optional
 * case is one hold and done once collected). */
export function surveyBranchMet(world: World, beat: BeatDef): boolean {
  const j = world.run?.journey;
  if (!j?.vsr || !beat.branch || VS_BRANCHES[beat.branch.id] === undefined) return true;
  if (world.encounter?.result !== Result.Cleared) return false;
  return (world.objectives?.cases ?? []).every((c) => c.state !== CaseState.Present);
}

/** Every tagged case of the room (and a Lift Cage one) goes to the Council (§9, §14.2). */
function handoff(world: World): void {
  const s = world.m37;
  if (!s) return;
  for (const c of s.cases) {
    if (c.decoy || c.reference || !settled(s.record, c.index)) continue;
    if (writeVs(world, { kind: 'handoff', item: c.index }, 'canon')) c.gone = true;
  }
}

/**
 * The beat is left: the Council handoff at the room's safe transition, a completed branch's
 * record bit, and the record into the run.
 */
export function leaveSurvey(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.vs || !j.vsr || !world.m37) return;
  handoff(world);
  const beat = def.beats[run.beat];
  const k = beat?.branch ? VS_BRANCHES[beat.branch.id] : undefined;
  if (k !== undefined && surveyBranchMet(world, beat!))
    writeVs(world, { kind: 'branch', branch: k }, 'hero');
  flush(world, j, j.vsr, run.beat);
}

/** The finale's evidence point opens: Ivo captured, every case tagged (§18.4). */
export function surveyEvidenceReady(world: World): boolean {
  const j = world.run?.journey;
  const s = world.m37;
  if (!j?.vsr || !s) return true;
  const r = s.record;
  return r.captured && r.items.every((_, i) => settled(r, i));
}

/** Pan Yue signs for the five cases (the evidence point's completion). */
export function finishSurvey(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.vsr || !world.m37) return;
  handoff(world);
  flush(world, j, j.vsr, run.beat);
}

// --- integrity (§21, §27) --------------------------------------------------------------------

/** The host confirmed solo continuation: Party Changed, at once and for good. */
export function confirmSurveySolo(world: World): void {
  const r = world.run?.journey?.vsr;
  if (r && r.party < 0) r.party = world.run!.beat;
}

/** The partner rejoined at an anchor (eligibility never comes back). */
export function rejoinSurveyAnchor(world: World): void {
  const r = world.run?.journey?.vsr;
  if (r && r.party >= 0 && r.rejoin < 0) r.rejoin = world.run!.beat;
}

export type VsIntegrity = 'standard' | 'continued' | 'cheat' | 'party';

/** The run's integrity class (the first that applies: party, cheat, continued, standard). */
export function surveyIntegrity(run: StageRun, cheat: boolean): VsIntegrity {
  if ((run.journey?.vsr?.party ?? -1) >= 0) return 'party';
  if (cheat) return 'cheat';
  if (run.continuesUsed > 0) return 'continued';
  return 'standard';
}

// --- measures and results --------------------------------------------------------------------

const clamp = (x: number) => Math.max(0, Math.min(100, Math.trunc(x)));

/** What the grade reads besides the record (§22), from the run. */
export function surveyMeasures(run: StageRun, cheat: boolean): VsMeasures | null {
  const r = run.journey?.vsr;
  if (!r || !run.journey?.vs) return null;
  const s = run.stats;
  return {
    mastery: clamp(
      70 + Math.trunc((30 * Math.min(VS_COMBO_BAR, s.bestHits)) / VS_COMBO_BAR) - 5 * s.downs,
    ),
    seconds: Math.trunc(Math.max(0, s.frames - r.depotFrames) / 60),
    branchSeconds: Math.trunc(r.branchFrames / 60),
    cheat,
    continued: run.continuesUsed > 0,
    partyChanged: r.party >= 0,
  };
}

/** The live record of a run. */
export function surveyRecord(run: StageRun): VsRecord | null {
  return run.journey?.vs ? unpackVsRecord(run.journey.vs) : null;
}

/** The five category inputs of the live record (the mission data's order), or null. */
export function surveyRunInputs(run: StageRun, cheat: boolean) {
  const m = surveyMeasures(run, cheat);
  const r = surveyRecord(run);
  return m && r ? surveyInputs(r, m) : null;
}

/** The Survey Recovery Grade of the run (rank, points, branch points), or null. */
export function surveyRunGrade(run: StageRun, cheat: boolean): SurveyGrade | null {
  const m = surveyMeasures(run, cheat);
  const r = surveyRecord(run);
  return m && r ? surveyGrade(r, m) : null;
}

/** The §22 caps of the live record (each with its cause), lowest rank first. */
export function surveyRunCaps(run: StageRun) {
  const r = surveyRecord(run);
  return r ? surveyCaps(vsFacts(r)) : [];
}

/** One grade category's measure, for the shared results table. */
export function surveyMeasure(
  measure: string,
  run: StageRun,
): { pct: number; value: string } | null {
  const id = measure === 'recovery' ? 'custody' : measure;
  const x = surveyRunInputs(run, false)?.find((i) => i.id === id);
  return x ? { pct: x.share, value: x.value } : null;
}

const CUSTODY_IDS = ['hostile', 'carried', 'dropped', 'tagged', 'council'] as const;
const CONDITION_IDS = ['intact', 'scuffed', 'damaged'] as const;
const CAUSE_IDS = ['none', 'rough-transfer', 'hook-drag'] as const;
const STATION_IDS = ['none', 'transfer', 'lift-cage'] as const;
const PROPERTY_IDS = ['protected', 'disturbed', 'damaged'] as const;

/** What the results show: the Survey Report and Protective Duty (§22, §23, §20). */
export interface SurveyResult {
  items: {
    id: string;
    custody: string;
    condition: string;
    causes: string[];
    /** The links it was carried out of, in order. */
    advances: string[];
    station: string;
    /** Player slot that tagged it (-1 nobody). */
    tagOwner: number;
  }[];
  decoys: { id: string; identified: boolean; wrong: boolean; left: boolean }[];
  groups: { id: string; cleared: boolean; disrupted: boolean }[];
  property: { id: string; state: string }[];
  escape: number;
  captured: boolean;
  /** The Warning Bench, Routes in the Margin. */
  branches: [boolean, boolean];
  wrongMarks: number;
  decoysIdentified: number;
  debitSeconds: number;
  /** Active seconds as the grade counts them (branch time out, debits in). */
  seconds: number;
  branchSeconds: number;
  causes: string[];
  inserts: VsInsert[];
  integrity: VsIntegrity;
  valid: boolean;
  /** Points × 1,000 with the branch points (0 when unranked) and the branch points. */
  score: number;
  branchPoints: number;
  /** The facts the eight achievements read (§23). */
  awards: {
    eligible: boolean;
    warningBench: boolean;
    routesMargin: boolean;
    everyRoute: boolean;
    everyCaseIntact: boolean;
    noFalseTrail: boolean;
    marketWithoutHarm: boolean;
    lastLiftStopped: boolean;
  };
  /** Per player slot: inspections, marks and tags (no winner, §20). */
  work: { inspected: number; marked: number; tagged: number }[];
  highlights: { family: string; beat: number }[];
  archive: { solo: number; coop: number; party: number; rejoin: number };
  players: number;
}

export function surveyResult(run: StageRun, cheat: boolean, players = 1): SurveyResult | null {
  const j = run.journey;
  const r = surveyRecord(run);
  const m = surveyMeasures(run, cheat);
  if (!j?.vsr || !r || !m) return null;
  const route = j.vsr;
  const f = vsFacts(r);
  const g = surveyGrade(r, m);
  const integrity = surveyIntegrity(run, cheat);
  const ranked = g.overall !== '-';
  // Guo (M37d), as for Stage 6: a continued run keeps its rank, records and achievements.
  const eligible = (integrity === 'standard' || integrity === 'continued') && f.valid;
  const highlights = route.highlights.map((h) => ({
    family: VS_HIGHLIGHTS[h.family] ?? 'perfect-combo',
    beat: h.beat,
  }));
  if (
    run.stats.bestHits >= VS_COMBO_BAR &&
    highlights.length < VS_MAX_HIGHLIGHTS &&
    !highlights.some((h) => h.family === 'perfect-combo')
  )
    highlights.push({ family: 'perfect-combo', beat: -1 });
  const exercise = (i: number) => VS_DECOYS[i]?.startsWith('decoy.depot');
  return {
    items: r.items.map((it, i) => ({
      id: VS_ITEMS[i]!,
      custody: CUSTODY_IDS[it.custody] ?? 'hostile',
      condition: CONDITION_IDS[it.condition] ?? 'intact',
      causes: it.causes.map((c) => CAUSE_IDS[c] ?? 'none'),
      advances: it.history.map((l) => VS_LINKS[l] ?? 'depot'),
      station: STATION_IDS[it.station] ?? 'none',
      tagOwner: it.tagOwner,
    })),
    decoys: r.decoys.flatMap((d, i) =>
      exercise(i)
        ? []
        : [{ id: VS_DECOYS[i]!, identified: d.mark === 2, wrong: d.mark === 1, left: d.left }],
    ),
    groups: r.groups.map((x, i) => ({
      id: VANISHING_SURVEY.civilians[i] ?? `group-${i}`,
      cleared: x.state === GroupState.Cleared,
      disrupted: x.disrupted,
    })),
    property: f.property.map((p, i) => ({
      id: VANISHING_SURVEY.property[i] ?? `ledger-${i}`,
      state: PROPERTY_IDS[p] ?? 'protected',
    })),
    escape: r.escape,
    captured: r.captured,
    branches: [r.branches[0], r.branches[1]],
    wrongMarks: f.wrongMarks,
    decoysIdentified: f.decoysIdentified,
    debitSeconds: f.debitSeconds,
    seconds: Math.max(0, m.seconds - m.branchSeconds) + f.debitSeconds,
    branchSeconds: m.branchSeconds,
    causes: surveyCaps(f).map((c) => c.reason),
    inserts: surveyInserts(r),
    integrity,
    valid: f.valid,
    score: ranked ? g.leaderboard * 1000 : 0,
    branchPoints: g.branchPoints,
    awards: {
      eligible,
      warningBench: eligible && r.branches[0],
      routesMargin: eligible && r.branches[1],
      everyRoute: eligible && r.branches[0] && r.branches[1],
      everyCaseIntact: eligible && r.items.every((i) => i.condition === ItemCondition.Intact),
      noFalseTrail: eligible && f.wrongMarks === 0,
      marketWithoutHarm:
        eligible &&
        f.disrupted === 0 &&
        (f.property[MARKET_LEDGER] ?? PropertyState.Protected) === PropertyState.Protected,
      lastLiftStopped: eligible && r.escape === 0 && r.captured,
    },
    work: [0, 1].map((slot) => ({
      inspected: route.work[slot * 3 + VS_WORK.inspected] ?? 0,
      marked: route.work[slot * 3 + VS_WORK.marked] ?? 0,
      tagged: route.work[slot * 3 + VS_WORK.tagged] ?? 0,
    })),
    highlights,
    archive: { solo: route.solo, coop: route.coop, party: route.party, rejoin: route.rejoin },
    players,
  };
}

/** The branch outcomes the run recorded (the shared results list reads them too). */
export function surveyBranches(run: StageRun): number {
  return run.branches.filter((b) => b === BranchOutcome.Completed).length;
}
