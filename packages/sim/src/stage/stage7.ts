/**
 * M39e · Stage 7 *The Hidden Ledger* on the arena-beat journey (spec docs/superpowers/specs/
 * 2026-11-02-fight-for-peace-stage-7-specification.md §3, §5–§17, §25; plan docs/superpowers/
 * plans/2026-12-27-m39e-stage7-stage-and-acceptance.md; builder review 32 checks 2 and 12).
 * Everything here runs only for a stage that keeps the Hidden Ledger record (`journey.hl` and
 * `journey.hlr`: a stage whose arena beats carry a `hidden` part):
 *
 * - The M39b–M39d systems in a stage arena, with the run record as the authority (review 32
 *   reading a): each room starts from the record the earlier rooms wrote, never from a preset.
 *   A record caught Under Erasure when an attempt ended is back in its resumed state, a group
 *   the Council had already taken over reaches Council Safe (the handoff is the Council's), a
 *   property cluster written once never writes again, and a re-fought room never counts its
 *   crew twice. Nothing improves, repeats or reopens (§15).
 * - The corridor's Pressure Gates go into the record as the ride ends; the Exchange opening
 *   reads them (`exchangeSetup`, §7.3).
 * - The beat's exit (§5–§7, lesson AP5 for the reason): the room's records secured, its groups
 *   Council Safe, Tomas's handover done, Forum security ordered, the Index handshake done, the
 *   three keys aligned and the reveal over.
 * - The branches (§13): Accepted at the fork, then the authored steps as the room meets them,
 *   Rejoined on leaving; a fork declined writes Skipped. Branch time is not active time.
 * - Silas's room (§15): the record as he enters is the Three Keys anchor; a continue restarts
 *   his fight from it exactly (`mergeHlRecord`).
 * - The grade's measures (§16, §25.7), the results and the integrity classes: Cheat-Assisted and
 *   Party Changed runs and an invalid clear get no grade; a Continued run is ranked.
 * - No Story Highlights (§20): nothing here detects or records one.
 */
import type { BeatDef, StageDef } from '../combat/types';
import { ARENAS } from '../enemies/data';
import { Result } from '../enemies/encounter';
import {
  HIDDEN_LEDGER,
  HL_BRANCHES,
  HL_GATES,
  HL_GROUPS,
  HL_LEDGERS,
  HL_MANDATORY,
  HL_PROPERTY,
  HL_ROBOT,
  type HiddenLedgerGrade,
  type HlEvent,
  HlGroupState,
  type HlInsert,
  HlLedgerState,
  type HlMeasures,
  type HlRecord,
  applyHl,
  copyHlRecord,
  exchangeSetup,
  hiddenLedgerCaps,
  hiddenLedgerGrade,
  hiddenLedgerInputs,
  hiddenLedgerInserts,
  hlBranchDone,
  hlFacts,
  hlPropertyBand,
  newHlRecord,
} from '../objectives/hlledger';
import { HoldKind } from '../objectives/state';
import { setupM33 } from '../shared/m33';
import { custodyPending } from '../shared/m33state';
import { setupM34 } from '../shared/m34';
import { hiddenOf, setupM39 } from '../shared/m39';
import { TomasStep } from '../shared/m39state';
import { revealing } from '../shared/m39d';
import { copyHlRoute, newHlRoute } from './hlroute';
export * from './hlroute';
import { BranchOutcome, type RunJourney, type StageRun, type World } from '../world/types';

/** The branch beats in the record's order (`HL_BRANCHES`). */
export const S7_BRANCHES: Readonly<Record<string, number>> = {
  'voices-behind-the-door': 0,
  'routes-of-the-forgotten': 1,
};
/** Combat Mastery: the combo bar of the universal rule (a hero-normalized 12 hits). */
export const S7_COMBO_BAR = 12;

/** Does a stage keep the Hidden Ledger record (an arena beat with a `hidden` part)? */
export function keepsStage7(def: StageDef): boolean {
  return def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.hidden);
}

/** A fresh Hidden Ledger record for a run (the journey's `hl` and `hlr`). */
export function newStage7Journey(): Pick<RunJourney, 'hl' | 'hlr'> {
  return { hl: newHlRecord(), hlr: newHlRoute() };
}

/** Journey copies (checkpoints) carry the record and the route facts. */
export function withStage7(j: RunJourney): Pick<RunJourney, 'hl' | 'hlr'> {
  return {
    ...(j.hl ? { hl: copyHlRecord(j.hl) } : {}),
    ...(j.hlr ? { hlr: copyHlRoute(j.hlr) } : {}),
  };
}

const sum = (list: readonly number[]) => list.reduce((n, v) => n + v, 0);
const grow = (list: number[], i: number) => {
  while (list.length <= i) list.push(0);
};

/** Applies a change to the run's record (a refused one changes nothing). */
function put(rec: HlRecord, e: HlEvent, source: string): HlRecord {
  const r = applyHl(rec, e, source);
  return r.ok ? r.record : rec;
}

/**
 * What an attempt left mid-step becomes when a room starts again: an erasure in progress is
 * over (the record is in its resumed state; the warned channel never completed), and a group the
 * Council already took over is handed off (the Council's own transfer, §6).
 */
function settle(rec: HlRecord): HlRecord {
  let r = rec;
  r.ledgers.forEach((l, i) => {
    if (l.state === HlLedgerState.UnderErasure)
      r = put(r, { kind: 'erasure-interrupt', ledger: i }, 'hero');
  });
  r.groups.forEach((g, i) => {
    if (g.state === HlGroupState.RouteAuthorized)
      r = put(r, { kind: 'transfer', group: i }, 'canon');
    if (r.groups[i]!.state === HlGroupState.ProtectedTransfer)
      r = put(r, { kind: 'council-safe', group: i }, 'canon');
  });
  return r;
}

/**
 * An arena beat starts: custody (M33), holds (M34, the branch folios) and the M39 systems with
 * the run's record. In Silas's room the record as he enters is kept as the Three Keys anchor.
 */
export function enterStage7(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.hl || !j.hlr) return;
  if (!world.m33) setupM33(world);
  setupM34(world);
  const v = hiddenOf(world);
  if (!v) return;
  const r = j.hlr;
  const rec = settle(copyHlRecord(j.hl));
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  r.entry = [rec.custody, rec.fled];
  j.hl = copyHlRecord(rec);
  if (v.silas && !r.preBoss) r.preBoss = copyHlRecord(rec);
  setupM39(world, rec);
  const s = world.m39;
  if (!s) return;
  // A cluster written in an earlier attempt of this beat stays written (it never writes again).
  const bits = r.counted[run.beat] ?? 0;
  for (const p of v.property)
    if ((bits & (1 << Math.min(30, p.cluster))) !== 0) s.counted.push(p.cluster);
  // A branch room: Accepted at the fork, its access opened on entering (§13).
  const k = branchOf(STAGES_DEF(world), run.beat);
  if (k >= 0) {
    advance(world, k, 1);
    advance(world, k, 2);
  }
}

// The stage file is read through the run (avoids importing the stage table here).
let stageDefOf: ((world: World) => StageDef | undefined) | null = null;
/** run.ts installs its stage lookup (an import of STAGES here would make a cycle). */
export function installStage7Hooks(def: (world: World) => StageDef | undefined): void {
  stageDefOf = def;
}
const STAGES_DEF = (world: World) => stageDefOf?.(world);

/** The record branch of beat `n` (-1: not a branch beat). */
function branchOf(def: StageDef | undefined, n: number): number {
  const id = def?.beats[n]?.branch?.id;
  return id !== undefined ? (S7_BRANCHES[id] ?? -1) : -1;
}

/** Writes branch steps until the branch stands at `step` (1 Accepted … 6 Rejoined). */
function advance(world: World, k: number, step: number): void {
  const j = world.run?.journey;
  const s = world.m39;
  if (!j?.hl) return;
  const steps = HIDDEN_LEDGER.branches[k]!.steps.length + 1;
  const target = Math.min(step, steps);
  let rec = s ? s.record : j.hl;
  for (let guard = 0; guard < 8; guard += 1) {
    const b = rec.branches[k]!;
    if (b.skipped || b.step >= target) break;
    const next = put(rec, { kind: 'branch-step', branch: k }, b.step === 0 ? 'hero' : 'canon');
    if (next === rec) break;
    rec = next;
  }
  if (s) s.record = rec;
  j.hl = copyHlRecord(rec);
}

/** The branch room's progress: cleared, its third step, its transfer (§13). */
function stepBranch(world: World, k: number): void {
  const s = world.m39;
  if (!s) return;
  if (world.encounter?.result !== Result.Cleared) return;
  advance(world, k, 3);
  if (k === 0) {
    // Voices Behind the Door: the annex relay is the supplemental route restored, then their
    // protected transfer completed.
    const g = s.record.groups[HL_GROUPS.indexOf('group.supplemental')]!;
    if (g.state >= HlGroupState.RouteAuthorized) advance(world, k, 4);
    if (g.state === HlGroupState.CouncilSafe) advance(world, k, 5);
  } else {
    // Routes of the Forgotten: the three folios stabilized, then the single custody transfer.
    const t = world.m34?.targets ?? [];
    const folios = t.filter((x) => x.kind === HoldKind.Beacon);
    if (folios.length > 0 && folios.every((x) => x.state === 2)) {
      advance(world, k, 4);
      advance(world, k, 5);
    }
  }
}

/** The room's record into the run (every frame: a continue restores exactly what is now). */
function flush(world: World, j: RunJourney, beat: number): void {
  const s = world.m39;
  const r = j.hlr;
  if (!s || !r) return;
  grow(r.custody, beat);
  grow(r.fled, beat);
  r.custody[beat] = Math.max(r.custody[beat]!, s.record.custody - r.entry[0]);
  r.fled[beat] = Math.max(r.fled[beat]!, s.record.fled - r.entry[1]);
  grow(r.counted, beat);
  for (const c of s.counted) r.counted[beat]! |= 1 << Math.min(30, c);
  const rec = copyHlRecord(s.record);
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  j.hl = rec;
  r.debit = Math.max(r.debit, debitOf(world));
}

/** The Strategy Index's time debit so far (frames). */
function debitOf(world: World): number {
  return world.m39?.c?.index?.debit ?? 0;
}

/**
 * One frame (after everyone moved): branch progress, the record into the run, the time under
 * each player count, the branch time and the best combo.
 */
export function stepStage7(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.hl || !j.hlr) return;
  const r = j.hlr;
  const beat = def.beats[run.beat];
  if (!beat) return;
  if (beat.branch) r.branchFrames += 1;
  const n = world.bodies.filter((b) => b.team === 'hero').length;
  if (n >= 2) r.coop += 1;
  else r.solo += 1;
  for (const e of world.bodies)
    if (e.team === 'enemy' && e.ctx.open && e.ctx.hits > r.combo) r.combo = e.ctx.hits;
  if (!world.m39 || !world.encounter) return;
  const k = branchOf(def, run.beat);
  if (k >= 0) stepBranch(world, k);
  flush(world, j, run.beat);
}

/** Why Stage 7 holds the exit (lesson AP5: the hero is told what is missing). */
export const Stage7ExitShut = {
  Open: 0,
  /** A record of this room is not yet in the Council transfer case. */
  Record: 1,
  /** A witness group of this room is not yet Council Safe. */
  Witnesses: 2,
  /** Tomas's handover is not finished. */
  Handover: 3,
  /** Forum security has not had the Council's order. */
  Order: 4,
  /** The archive lift handshake is not done. */
  Index: 5,
  /** The three keys are not aligned (or the reveal is still running). */
  Keys: 6,
  /** A custody is still being handed off. */
  Custody: 7,
} as const;

export function stage7ExitShut(world: World): number {
  const j = world.run?.journey;
  const s = world.m39;
  const v = hiddenOf(world);
  if (!j?.hlr || !s || !v || !world.encounter) return Stage7ExitShut.Open;
  if (v.records.some((x) => s.record.ledgers[x.ledger]!.state < HlLedgerState.Secured))
    return Stage7ExitShut.Record;
  // A branch's group never holds the exit (leaving it is declining it, §13).
  const branch = branchOf(STAGES_DEF(world), world.run!.beat) >= 0;
  if (!branch && v.groups.some((g) => s.record.groups[g.group]!.state !== HlGroupState.CouncilSafe))
    return Stage7ExitShut.Witnesses;
  if (v.tomas && (s.tomas?.step ?? TomasStep.Waiting) < TomasStep.Escort)
    return Stage7ExitShut.Handover;
  if (v.forum && !s.c?.ordered) return Stage7ExitShut.Order;
  if (v.index && !s.c?.index?.done) return Stage7ExitShut.Index;
  if (v.nodes) {
    const keys = s.record.ledgers.every((l) => l.state === HlLedgerState.Authenticated);
    if (!keys || revealing(world)) return Stage7ExitShut.Keys;
  }
  if (world.m33 && custodyPending(world)) return Stage7ExitShut.Custody;
  return Stage7ExitShut.Open;
}

export function stage7ExitOpen(world: World): boolean {
  return stage7ExitShut(world) === Stage7ExitShut.Open;
}

/** A branch beat's goal: every authored step up to the transfer (Rejoined comes on leaving). */
export function stage7BranchMet(world: World, beat: BeatDef): boolean {
  const j = world.run?.journey;
  if (!j?.hlr || !beat.branch) return true;
  const k = S7_BRANCHES[beat.branch.id];
  if (k === undefined) return true;
  const rec = world.m39?.record ?? j.hl!;
  const b = rec.branches[k]!;
  return !b.skipped && b.step >= HIDDEN_LEDGER.branches[k]!.steps.length;
}

/**
 * The beat is left for `next`: the corridor's gates go into the record, a room's record is
 * flushed, a completed branch is Rejoined, and a fork declined writes the branch Skipped.
 */
export function leaveStage7(world: World, def: StageDef, next: number): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.hl || !j.hlr) return;
  const p = world.pursuit;
  if (p?.s7) {
    // The ride's gates are written once; a second ride after a continue cannot add or remove.
    let rec = copyHlRecord(j.hl);
    p.s7.record.gates.forEach((won, i) => {
      if (won && HL_GATES[i] !== undefined) rec = put(rec, { kind: 'gate', gate: i }, 'hero');
    });
    j.hl = rec;
    return;
  }
  flush(world, j, run.beat);
  const beat = def.beats[run.beat]!;
  const k = branchOf(def, run.beat);
  if (k >= 0 && stage7BranchMet(world, beat)) advance(world, k, 6);
  else if (beat.next.length >= 2 && next !== beat.next[0]) {
    const f = branchOf(def, beat.next[0]!);
    if (f >= 0) j.hl = put(j.hl, { kind: 'branch-skip', branch: f }, 'hero');
  }
}

/** The record the corridor starts from (its gates are the run's). */
export function stage7RideRecord(world: World): HlRecord | null {
  const j = world.run?.journey;
  return j?.hl ? copyHlRecord(j.hl) : null;
}

// --- integrity (§15) ---------------------------------------------------------------------------

/** The host confirmed solo continuation: Party Changed, at once and for good. */
export function confirmStage7Solo(world: World): void {
  const r = world.run?.journey?.hlr;
  if (r && r.party < 0) r.party = world.run!.beat;
}

/** The partner rejoined at an anchor (eligibility never comes back). */
export function rejoinStage7Anchor(world: World): void {
  const r = world.run?.journey?.hlr;
  if (r && r.party >= 0 && r.rejoin < 0) r.rejoin = world.run!.beat;
}

export type S7Integrity = 'standard' | 'continued' | 'cheat' | 'party';

/** The run's integrity class (the first that applies: party, cheat, continued, standard). */
export function stage7Integrity(run: StageRun, cheat: boolean): S7Integrity {
  if ((run.journey?.hlr?.party ?? -1) >= 0) return 'party';
  if (cheat) return 'cheat';
  if (run.continuesUsed > 0) return 'continued';
  return 'standard';
}

// --- measures and results ----------------------------------------------------------------------

const clamp = (x: number) => Math.max(0, Math.min(100, Math.trunc(x)));

/** What the grade reads besides the record (§16), from the run. */
export function stage7Measures(run: StageRun, cheat: boolean): HlMeasures | null {
  const r = run.journey?.hlr;
  if (!r || !run.journey?.hl) return null;
  const s = run.stats;
  return {
    seconds: Math.trunc(Math.max(0, s.frames - r.branchFrames + r.debit) / 60),
    combat: clamp(
      70 + Math.trunc((30 * Math.min(S7_COMBO_BAR, r.combo)) / S7_COMBO_BAR) - 5 * s.downs,
    ),
    cheat,
    continued: run.continuesUsed > 0,
    partyChanged: r.party >= 0,
  };
}

/** The five category inputs of the live record (the stage file's order), or null. */
export function stage7RunInputs(run: StageRun, cheat: boolean) {
  const m = stage7Measures(run, cheat);
  const r = run.journey?.hl;
  return m && r ? hiddenLedgerInputs(r, m) : null;
}

/** The Hidden Ledger grade of the run, or null. */
export function stage7RunGrade(run: StageRun, cheat: boolean): HiddenLedgerGrade | null {
  const m = stage7Measures(run, cheat);
  const r = run.journey?.hl;
  return m && r ? hiddenLedgerGrade(r, m) : null;
}

/** The §16 caps of the live record (each with its cause), lowest rank first. */
export function stage7RunCaps(run: StageRun) {
  const r = run.journey?.hl;
  return r ? hiddenLedgerCaps(hlFacts(r)) : [];
}

const LEDGER_STATE_IDS = [
  'unlocated',
  'identified',
  'under-erasure',
  'stabilized',
  'secured',
  'authenticated',
] as const;
const INTEGRITY_IDS = ['preserved', 'reconstructed', 'essential-core'] as const;
const GROUP_STATE_IDS = [
  'sheltered',
  'route-authorized',
  'protected-transfer',
  'council-safe',
] as const;
const CONDITION_IDS = ['protected', 'disrupted', 'emergency-extracted'] as const;
const PROPERTY_IDS = ['protected', 'disturbed', 'damaged'] as const;
const ROBOT_IDS = ['available', 'approaching', 'active', 'consumed', 'retracted'] as const;

/** What the results show (§16, §17, plan decisions). */
export interface Stage7Result {
  ledgers: { id: string; state: string; integrity: string }[];
  groups: { id: string; state: string; condition: string; mandatory: boolean }[];
  property: { id: string; state: string; incidents: number }[];
  robot: { id: string; state: string; suppressed: boolean }[];
  gates: number;
  setup: string;
  nodeIncidents: number;
  purge: number;
  captured: boolean;
  custody: number;
  fled: number;
  branches: { id: string; done: boolean; skipped: boolean; step: number }[];
  /** Active seconds as the grade counts them (branch time out, the Index debit in). */
  seconds: number;
  branchSeconds: number;
  causes: string[];
  inserts: HlInsert[];
  integrity: S7Integrity;
  valid: boolean;
  /** Points × 1,000 with the branch points (0 when unranked) and the branch points. */
  score: number;
  branchPoints: number;
  /** The facts the achievements read (§17): each only for an eligible run. */
  awards: {
    eligible: boolean;
    nothingErased: boolean;
    everyVoiceSafe: boolean;
    publicTrust: boolean;
    lastRedaction: boolean;
    voices: boolean;
    routes: boolean;
    manyWitnesses: boolean;
  };
  archive: { solo: number; coop: number; party: number; rejoin: number };
  players: number;
}

export function stage7Result(run: StageRun, cheat: boolean, players = 1): Stage7Result | null {
  const j = run.journey;
  const r = j?.hl;
  const m = stage7Measures(run, cheat);
  if (!j?.hlr || !r || !m) return null;
  const route = j.hlr;
  const f = hlFacts(r);
  const g = hiddenLedgerGrade(r, m);
  const integrity = stage7Integrity(run, cheat);
  const ranked = g.overall !== '-';
  // §17: Continued, Party Changed, Cheat-Assisted and invalid runs award no achievement. A
  // Continued run is still ranked and paid, as on Stage 6 (Guo 2026-12-23); its rank rewards
  // wait for an unbroken run there too (`unbroken`).
  const eligible = integrity === 'standard' && f.valid;
  const mandatory = r.groups.slice(0, HL_MANDATORY);
  const voices = hlBranchDone(r, 0);
  const routes = hlBranchDone(r, 1);
  return {
    ledgers: r.ledgers.map((l, i) => ({
      id: HL_LEDGERS[i]!,
      state: LEDGER_STATE_IDS[l.state] ?? 'unlocated',
      integrity: INTEGRITY_IDS[l.integrity] ?? 'preserved',
    })),
    groups: r.groups.map((x, i) => ({
      id: HL_GROUPS[i]!,
      state: GROUP_STATE_IDS[x.state] ?? 'sheltered',
      condition: CONDITION_IDS[Math.min(2, x.actions)] ?? 'protected',
      mandatory: i < HL_MANDATORY,
    })),
    property: r.property.map((p, i) => ({
      id: HL_PROPERTY[i]!,
      state: PROPERTY_IDS[hlPropertyBand(p)] ?? 'protected',
      incidents: p,
    })),
    robot: r.robot.map((a, i) => ({
      id: HL_ROBOT[i]!,
      state: ROBOT_IDS[a.state] ?? 'available',
      suppressed: a.suppressed,
    })),
    gates: r.gates.filter(Boolean).length,
    setup: exchangeSetup(r),
    nodeIncidents: r.nodeIncidents,
    purge: r.purge,
    captured: r.captured,
    custody: r.custody,
    fled: r.fled,
    branches: r.branches.map((b, i) => ({
      id: HL_BRANCHES[i]!,
      done: hlBranchDone(r, i),
      skipped: b.skipped,
      step: b.step,
    })),
    seconds: m.seconds,
    branchSeconds: Math.trunc(route.branchFrames / 60),
    causes: hiddenLedgerCaps(f).map((c) => c.reason),
    inserts: hiddenLedgerInserts(r),
    integrity,
    valid: f.valid,
    score: ranked ? g.leaderboard * 1000 : 0,
    branchPoints: g.branchPoints,
    awards: {
      eligible,
      nothingErased: eligible && f.notPreserved === 0,
      // Excludes the supplemental branch witnesses (§17).
      everyVoiceSafe: eligible && mandatory.every((x) => x.actions === 0),
      publicTrust: eligible && r.property.every((p) => hlPropertyBand(p) === 0),
      lastRedaction: eligible && r.purge === 0 && r.captured,
      voices: eligible && voices,
      routes: eligible && routes,
      manyWitnesses: eligible && voices && routes,
    },
    archive: { solo: route.solo, coop: route.coop, party: route.party, rejoin: route.rejoin },
    players,
  };
}

/** One grade category's measure, for the shared results table. */
export function stage7Measure(
  measure: string,
  run: StageRun,
): { pct: number; value: string } | null {
  const x = stage7RunInputs(run, false)?.find((i) => i.id === measure);
  return x ? { pct: x.share, value: x.value } : null;
}

/** The branch outcomes the run recorded. */
export function stage7Branches(run: StageRun): number {
  return run.branches.filter((b) => b === BranchOutcome.Completed).length;
}
