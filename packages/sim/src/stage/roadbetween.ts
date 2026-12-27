/**
 * M38d · *The Road Between* on the arena-beat journey (spec docs/superpowers/specs/2026-12-27-
 * fight-for-peace-the-road-between-specification.md §4–§10; plan docs/superpowers/plans/
 * 2026-12-27-m38d-road-between-chronicle.md; builder review 30 checks 1, 10 and 11). Everything
 * here runs only for a stage that keeps the Chronicle record (`journey.rb` and `journey.rbr`: a
 * stage whose grade reads the Caravan):
 *
 * - The M33, M34 and M38 systems in a stage arena with the run record as the authority: the
 *   truck keeps its condition, a Lost crate never comes back, a crate left off the truck by a
 *   defeat waits at the room's recovery node, a stumble and a group left behind stay, the
 *   disarm stays as it was first written. A property cluster written once is never written
 *   again after a continue, and a re-fought room never counts its racket twice.
 * - The beat's exit: every crate back on the truck (or Lost, or Delivered) and the truck at its
 *   last anchor. Leaving the last convoy room of a link leaves behind every group too far
 *   from the truck (source `canon`). A completed branch writes its record bit.
 * - The finale: the Council officer's handoff opens once Ren Qiao is in custody and the
 *   caravan is delivered; completing it ends the Chronicle.
 * - The grade (§10, the M38a `wayfarerGrade`), the results, the Highlights and the integrity
 *   classes: Cheat-Assisted and Party Changed runs and an invalid clear get no grade; a
 *   Continued run is ranked.
 */
import { fx } from '../math/fixed';
import type { StageDef } from '../combat/types';
import { ARENAS } from '../enemies/data';
import { Result } from '../enemies/encounter';
import { HoldKind } from '../objectives/state';
import { convoyOf } from '../objectives/convoy';
import { setupM33 } from '../shared/m33';
import { setupM34 } from '../shared/m34';
import { RB, setupM38 } from '../shared/m38';
import { M38Event, writeRb } from '../shared/m38state';
import {
  RB_CRATES,
  RB_PROPERTY,
  RB_TRAVELLERS,
  RbCrateCondition,
  RbCrateState,
  RbDisarm,
  type RbInsert,
  type RbMeasures,
  type RbRecord,
  type WayfarerGrade,
  copyRbRecord,
  newRbRecord,
  rbFacts,
  rbPropertyBand,
  roadCaps,
  roadInputs,
  roadInserts,
  wayfarerGrade,
} from '../objectives/rbledger';
import { copyRbRoute, newRbRoute } from './rbroute';
export * from './rbroute';
import {
  BranchOutcome,
  DefEvent,
  ItemState,
  type RunJourney,
  type RunRbRoute,
  type StageRun,
  type World,
} from '../world/types';

/** The branch beat (the record's `branch` bit). */
export const RB_BRANCH = 'returned-fees';
/** The Highlight families, in their encoded order (never renumber). */
export const RB_HIGHLIGHTS = ['perfect-combo', 'guardian', 'defensive-mastery'] as const;
export const RB_MAX_HIGHLIGHTS = 3;
/** The Perfect Combo bar (hero-normalized hits, the universal rule). */
export const RB_COMBO_BAR = 12;
const CACHE_LEDGER = RB_PROPERTY.indexOf('cache-hut');
const ROUTE_LEDGER = RB_PROPERTY.indexOf('route');

/** Does a stage keep the Chronicle record (its grade reads the Caravan)? */
export function keepsRoad(def: StageDef): boolean {
  return (
    def.grade.categories.some((c) => c.measure === 'caravan') &&
    def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.road)
  );
}

/** A fresh Chronicle record for a run (the journey's `rb` and `rbr`). */
export function newRoadJourney(): Pick<RunJourney, 'rb' | 'rbr'> {
  return { rb: newRbRecord(), rbr: newRbRoute() };
}

/** Journey copies (checkpoints) carry the record and the route facts. */
export function withRoad(j: RunJourney): Pick<RunJourney, 'rb' | 'rbr'> {
  return {
    ...(j.rb ? { rb: copyRbRecord(j.rb) } : {}),
    ...(j.rbr ? { rbr: copyRbRoute(j.rbr) } : {}),
  };
}

/** A continue's merge of the record: nothing improves (the record only moves forward). */
export function mergeRoadRecord(_back: RbRecord, now: RbRecord): RbRecord {
  return copyRbRecord(now);
}

const sum = (list: readonly number[]) => list.reduce((n, v) => n + v, 0);

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/**
 * An arena beat starts: custody (M33), the caravan (M34 road mode) and the M38 systems with
 * the run's record. A crate that a defeat left off the truck waits at the recovery node; a
 * Lost or Delivered crate is not on the road.
 */
export function enterRoad(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.rb || !j.rbr) return;
  if (!world.m33) setupM33(world);
  setupM34(world);
  const r = j.rbr;
  const rec = copyRbRecord(j.rb);
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  // A defeat with a crate off the bed: it waits at the recovery node, set down unharmed.
  for (const c of rec.crates)
    if (
      c.state === RbCrateState.Snatched ||
      c.state === RbCrateState.Carried ||
      c.state === RbCrateState.Dropped
    )
      c.state = RbCrateState.Dropped;
  r.entry = [rec.custody, rec.fled];
  setupM38(world, rec);
  const s = world.m34;
  const a = arenaOf(world);
  if (!s || !a || !world.m38) return;
  const node = a.recovery ?? { x: Math.trunc(a.width / 2), z: 860 };
  let k = 0;
  for (const c of s.cases) {
    const st = world.m38.record.crates[c.ledger]?.state;
    const item = world.items.find((i) => i.id === c.item);
    if (!item || st === undefined || st === RbCrateState.OnTruck) continue;
    c.racked = false;
    item.holder = 0;
    if (st === RbCrateState.Dropped) {
      item.state = ItemState.Ground;
      item.x = fx(node.x - 90 * k);
      item.z = fx(node.z);
      item.y = 0;
      k += 1;
    } else item.state = ItemState.Gone;
  }
}

function highlight(world: World, r: RunRbRoute, family: (typeof RB_HIGHLIGHTS)[number]): void {
  const k = RB_HIGHLIGHTS.indexOf(family);
  if (r.highlights.length >= RB_MAX_HIGHLIGHTS || r.highlights.some((h) => h.family === k)) return;
  r.highlights.push({ family: k, beat: world.run!.beat, frame: world.frame });
}

const grow = (list: number[], i: number) => {
  while (list.length <= i) list.push(0);
};

/** The room's record into the run (every frame: a continue restores exactly what is now). */
function flush(world: World, j: RunJourney, r: RunRbRoute, beat: number): void {
  const s = world.m38;
  if (!s) return;
  grow(r.custody, beat);
  grow(r.fled, beat);
  r.custody[beat] = Math.max(r.custody[beat]!, s.record.custody - r.entry[0]);
  r.fled[beat] = Math.max(r.fled[beat]!, s.record.fled - r.entry[1]);
  const rec = copyRbRecord(s.record);
  rec.custody = sum(r.custody);
  rec.fled = sum(r.fled);
  j.rb = rec;
}

/** The property ledger a cluster of this beat writes (the Cache Hut in the branch). */
function ledgerOf(world: World, def: StageDef): number {
  const beat = def.beats[world.run!.beat];
  return beat?.branch?.id === RB_BRANCH ? CACHE_LEDGER : ROUTE_LEDGER;
}

/**
 * One frame (after everyone moved): property incidents into the ledgers, the record into the
 * run, the branch's untimed frames, the time under each player count and the Highlights.
 */
export function stepRoad(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.rb || !j.rbr) return;
  const r = j.rbr;
  const beat = def.beats[run.beat];
  if (!beat) return;
  if (beat.branch) r.branchFrames += 1;
  const n = world.bodies.filter((b) => b.team === 'hero').length;
  if (n >= 2) r.coop += 1;
  else r.solo += 1;
  const s = world.m38;
  if (!s || !world.encounter) return;
  grow(r.counted, run.beat);
  for (const inc of world.shared?.incidents ?? []) {
    const bit = 1 << Math.max(0, Math.min(30, inc.cluster));
    if ((r.counted[run.beat]! & bit) !== 0) continue;
    r.counted[run.beat]! |= bit;
    writeRb(world, { kind: 'property', ledger: ledgerOf(world, def) }, 'hero');
  }
  flush(world, j, r, run.beat);
  if (s.log.frame === world.frame && s.log.kind === M38Event.JobStopped)
    highlight(world, r, 'guardian');
  for (const e of world.bodies)
    if (e.team === 'enemy' && e.ctx.open && e.ctx.hits >= RB_COMBO_BAR)
      highlight(world, r, 'perfect-combo');
  for (const h of world.bodies) {
    if (h.team !== 'hero' || h.defFrame !== world.frame) continue;
    if (h.defEvent === DefEvent.Exact || h.defEvent === DefEvent.Counter)
      highlight(world, r, 'defensive-mastery');
  }
}

/** Why the Chronicle holds the exit (lesson AP5: the hero is told what is missing). */
export const RoadExitShut = {
  Open: 0,
  /** A crate is off the truck (snatched, set down on the road, or in a hero's hands). */
  Crate: 1,
  /** The road ahead is still blocked (rocks to clear). */
  Rocks: 2,
  /** The truck has not reached the end of this stretch (or waits for its repair). */
  Truck: 3,
} as const;

export function roadExitShut(world: World): number {
  const j = world.run?.journey;
  const s = world.m38;
  if (!j?.rbr || !s || !world.encounter) return RoadExitShut.Open;
  const m34 = world.m34;
  if (
    m34?.cases.some((c) => {
      const st = s.record.crates[c.ledger]?.state;
      return (
        st === RbCrateState.Snatched || st === RbCrateState.Dropped || st === RbCrateState.Carried
      );
    })
  )
    return RoadExitShut.Crate;
  if (m34?.targets.some((t) => t.kind === HoldKind.Clear && t.state !== 2))
    return RoadExitShut.Rocks;
  const c = convoyOf(world);
  if (c && m34?.truck && c.legs.length > 0 && m34.truck.anchor < c.anchors.length - 1)
    return RoadExitShut.Truck;
  return RoadExitShut.Open;
}

export function roadExitOpen(world: World): boolean {
  return roadExitShut(world) === RoadExitShut.Open;
}

/** The branch's goal: its room cleared and the Cache Hut chest opened. */
export function roadBranchMet(world: World): boolean {
  const j = world.run?.journey;
  if (!j?.rbr || !world.m34) return true;
  if (world.encounter?.result !== Result.Cleared) return false;
  return world.m34.targets.every((t) => t.kind !== HoldKind.Beacon || t.state === 2);
}

/** Is this the last convoy room of its link (the truck leaves the link from it)? */
function linkExit(def: StageDef, beat: number): boolean {
  const b = def.beats[beat];
  if (!b || b.arena < 0 || !ARENAS[b.arena]?.convoy) return false;
  return !def.beats.some(
    (x, i) => i > beat && x.segment === b.segment && x.arena >= 0 && !!ARENAS[x.arena]?.convoy,
  );
}

/**
 * The beat is left: groups too far behind the truck at a link's end are left behind, a
 * completed branch writes its bit, and the record goes into the run.
 */
export function leaveRoad(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  const s = world.m38;
  if (!run || !j?.rb || !j.rbr || !s) return;
  const t = world.m34?.truck;
  if (t && linkExit(def, run.beat) && !s.record.delivered)
    s.travellers.forEach((g, i) => {
      if (g && Math.abs(g.x - t.x) > fx(RB.leftBehind))
        writeRb(world, { kind: 'left', group: i }, 'canon');
    });
  const beat = def.beats[run.beat];
  if (beat?.branch?.id === RB_BRANCH && roadBranchMet(world))
    writeRb(world, { kind: 'branch' }, 'hero');
  flush(world, j, j.rbr, run.beat);
}

/** The finale's handoff opens: Ren Qiao in custody and the caravan delivered. */
export function roadEvidenceReady(world: World): boolean {
  const j = world.run?.journey;
  if (!j?.rbr) return true;
  const r = world.m38?.record ?? j.rb;
  return !!r && r.captured && r.delivered;
}

/** The officer takes Ren Qiao (the handoff's completion). */
export function finishRoad(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.rbr) return;
  flush(world, j, j.rbr, run.beat);
}

// --- integrity -------------------------------------------------------------------------------

/** The host confirmed solo continuation: Party Changed, at once and for good. */
export function confirmRoadSolo(world: World): void {
  const r = world.run?.journey?.rbr;
  if (r && r.party < 0) r.party = world.run!.beat;
}

/** The partner rejoined at an anchor (eligibility never comes back). */
export function rejoinRoadAnchor(world: World): void {
  const r = world.run?.journey?.rbr;
  if (r && r.party >= 0 && r.rejoin < 0) r.rejoin = world.run!.beat;
}

export type RbIntegrity = 'standard' | 'continued' | 'cheat' | 'party';

/** The run's integrity class (the first that applies: party, cheat, continued, standard). */
export function roadIntegrity(run: StageRun, cheat: boolean): RbIntegrity {
  if ((run.journey?.rbr?.party ?? -1) >= 0) return 'party';
  if (cheat) return 'cheat';
  if (run.continuesUsed > 0) return 'continued';
  return 'standard';
}

// --- measures and results --------------------------------------------------------------------

/** What the grade reads besides the record (§10), from the run. */
export function roadMeasures(run: StageRun, cheat: boolean): RbMeasures | null {
  const r = run.journey?.rbr;
  if (!r || !run.journey?.rb) return null;
  return {
    seconds: Math.trunc(Math.max(0, run.stats.frames - r.branchFrames) / 60),
    cheat,
    continued: run.continuesUsed > 0,
    partyChanged: r.party >= 0,
  };
}

/** The four category inputs of the live record (the mission data's order), or null. */
export function roadRunInputs(run: StageRun, cheat: boolean) {
  const m = roadMeasures(run, cheat);
  const r = run.journey?.rb;
  return m && r ? roadInputs(r, m) : null;
}

/** The Wayfarer Escort Grade of the run, or null. */
export function roadRunGrade(run: StageRun, cheat: boolean): WayfarerGrade | null {
  const m = roadMeasures(run, cheat);
  const r = run.journey?.rb;
  return m && r ? wayfarerGrade(r, m) : null;
}

/** The §10 caps of the live record (each with its cause), lowest rank first. */
export function roadRunCaps(run: StageRun) {
  const r = run.journey?.rb;
  return r ? roadCaps(rbFacts(r)) : [];
}

/** One grade category's measure, for the shared results table. */
export function roadMeasure(measure: string, run: StageRun): { pct: number; value: string } | null {
  const x = roadRunInputs(run, false)?.find((i) => i.id === measure);
  return x ? { pct: x.share, value: x.value } : null;
}

const CRATE_IDS = ['on-truck', 'snatched', 'dropped', 'carried', 'delivered', 'lost'] as const;
const TRUCK_IDS = ['sound', 'worn', 'damaged'] as const;
const PROPERTY_IDS = ['protected', 'disturbed', 'damaged'] as const;
const DISARM_IDS = ['none', 'warned', 'forced'] as const;

/** What the results show: the caravan report, conduct and the integrity (§10). */
export interface RoadResult {
  truck: string;
  crates: { id: string; state: string; condition: string }[];
  travellers: { id: string; stumbled: boolean; left: boolean }[];
  custody: number;
  fled: number;
  disarm: string;
  captured: boolean;
  delivered: boolean;
  property: { id: string; state: string }[];
  branch: boolean;
  /** Active seconds as the grade counts them (branch time out). */
  seconds: number;
  branchSeconds: number;
  causes: string[];
  inserts: RbInsert[];
  integrity: RbIntegrity;
  valid: boolean;
  /** Points × 1,000 with the branch points (0 when unranked) and the branch points. */
  score: number;
  branchPoints: number;
  /** The facts the achievements read (§13). */
  awards: { eligible: boolean; returnedFees: boolean; cleanHands: boolean };
  highlights: { family: string; beat: number }[];
  archive: { solo: number; coop: number; party: number; rejoin: number };
  players: number;
}

export function roadResult(run: StageRun, cheat: boolean, players = 1): RoadResult | null {
  const j = run.journey;
  const r = j?.rb;
  const m = roadMeasures(run, cheat);
  if (!j?.rbr || !r || !m) return null;
  const route = j.rbr;
  const f = rbFacts(r);
  const g = wayfarerGrade(r, m);
  const integrity = roadIntegrity(run, cheat);
  const ranked = g.overall !== '-';
  // As on Stage 6 and the Vanishing Survey: a continued run keeps its records and achievements.
  const eligible = (integrity === 'standard' || integrity === 'continued') && f.valid;
  const highlights = route.highlights.map((h) => ({
    family: RB_HIGHLIGHTS[h.family] ?? 'perfect-combo',
    beat: h.beat,
  }));
  return {
    truck: TRUCK_IDS[r.truck] ?? 'sound',
    crates: r.crates.map((c, i) => ({
      id: RB_CRATES[i]!,
      state: CRATE_IDS[c.state] ?? 'on-truck',
      condition: c.condition === RbCrateCondition.Scuffed ? 'scuffed' : 'intact',
    })),
    travellers: r.travellers.map((t, i) => ({
      id: RB_TRAVELLERS[i]!,
      stumbled: t.stumbled,
      left: t.left,
    })),
    custody: r.custody,
    fled: r.fled,
    disarm: DISARM_IDS[r.disarm] ?? 'none',
    captured: r.captured,
    delivered: r.delivered,
    property: r.property.map((p, i) => ({
      id: RB_PROPERTY[i] ?? `ledger-${i}`,
      state: PROPERTY_IDS[rbPropertyBand(p)] ?? 'protected',
    })),
    branch: r.branch,
    seconds: m.seconds,
    branchSeconds: Math.trunc(route.branchFrames / 60),
    causes: roadCaps(f).map((c) => c.reason),
    inserts: roadInserts(r),
    integrity,
    valid: f.valid,
    score: ranked ? g.leaderboard * 1000 : 0,
    branchPoints: g.branchPoints,
    awards: {
      eligible,
      returnedFees: eligible && r.branch,
      cleanHands:
        eligible && r.fled === 0 && r.property.every((p) => p === 0) && r.disarm !== RbDisarm.None,
    },
    highlights,
    archive: { solo: route.solo, coop: route.coop, party: route.party, rejoin: route.rejoin },
    players,
  };
}

/** The branch outcomes the run recorded (the shared results list reads them too). */
export function roadBranches(run: StageRun): number {
  return run.branches.filter((b) => b === BranchOutcome.Completed).length;
}
