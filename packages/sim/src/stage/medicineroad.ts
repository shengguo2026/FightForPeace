/**
 * M34d · *The Medicine Road* on the arena-beat journey (plan
 * docs/superpowers/plans/2026-12-14-m34d-medicine-road-mission.md, decisions 1–6 and 10;
 * review 22 checks 6, 10 and 11). Everything here runs only for a stage that keeps the
 * Medicine Road record (`journey.mr`: a stage whose arena beats declare a convoy):
 *
 * - The M34b convoy and M34c gang systems in a stage arena (setupM34), with the run record as
 *   the authority (§23.3): the Four-Part Ledger never improves on a restore, a Displaced case
 *   waits at the room's recovery node, a Completed repair or a Reopened obstruction stays so,
 *   Luo Jian's carried record comes back exactly, a lost bike stays lost.
 * - The beat's exit (§7): its repairs, obstructions and lights done, the truck at its last
 *   anchor, and no case left Displaced (deterministic recovery, §7.4).
 * - The branch goals (§17): the beacon lit, the parcel delivered; branch time is not active
 *   time.
 * - The grade's measures (§18), the results' Delivery Report, Protective Duty and the co-op
 *   attribution (§24.1), and the Highlight candidates (§22: at most three, one per family, no
 *   reward of any kind).
 */
import { fx } from '../math/fixed';
import type { BeatDef, StageDef } from '../combat/types';
import { ENEMIES } from '../combat/roster';
import { ARENAS, profileOf } from '../enemies/data';
import { ensureM32 } from '../shared/m32state';
import { CustodyState } from '../shared/m33state';
import { bikeRecord, applyBikes, setupM34 } from '../shared/m34';
import { HOLDS, M34Event, type M34State } from '../shared/m34state';
import { SharedEvent } from '../shared/state';
import { HoldKind } from '../objectives/state';
import {
  Clearance,
  Custody,
  MED_CASES,
  MED_REPAIRS,
  type MedInsert,
  type MedLedger,
  type MedMeasures,
  RepairState,
  Seal,
  VehicleState,
  copyRunMedicine,
  deliveryPoints,
  medFacts,
  medicineCaps,
  medicineInputs,
  medicineInserts,
  newRunMedicine,
  packMedLedger,
  unpackMedLedger,
} from '../objectives/medledger';
import {
  BranchOutcome,
  DefEvent,
  ItemState,
  MoveState,
  type RunBoss,
  type RunJourney,
  type RunMedRoad,
  type StageRun,
  type World,
} from '../world/types';

/** The Highlight families of §22, in their encoded order (never renumber). */
export const HIGHLIGHT_FAMILIES = [
  'perfect-combo',
  'two-threats',
  'guardian',
  'defensive-mastery',
  'team-harmony',
  'environment',
] as const;
/** At most three Highlights per run, one per family (§22). */
export const MAX_HIGHLIGHTS = 3;
/** Hits of one combo that make a Perfect Combo candidate (the universal rule's bar). */
export const PERFECT_COMBO_HITS = 12;
/** The four per-slot work counters (`RunMedRoad.work`, slot × 4 + index). */
export const WORK = { repairs: 0, clears: 1, recovered: 2, racked: 3 } as const;
/** Luo Jian's kit id (the boss of the clinic approach). */
const LUO = 'luojian';
/** Seconds of a frame count at 60 Hz. */
const secs = (frames: number) => Math.trunc(frames / 60);

/** Does a stage keep the Medicine Road record (an arena beat with the clinic truck)? */
export function keepsMedicine(def: StageDef): boolean {
  // M38d: The Road Between's caravan (`convoy.road`) keeps its own record.
  return def.beats.some(
    (b) => b.arena >= 0 && !!ARENAS[b.arena]?.convoy && !ARENAS[b.arena]!.convoy!.road,
  );
}

/** Clearance holds of a beat's arena (the obstructions it adds to the route, in order). */
function clearHolds(b: BeatDef): number {
  if (b.arena < 0) return 0;
  return (ARENAS[b.arena]?.holds ?? []).filter((h) => h.kind === 'clear').length;
}

/** The route's obstruction count (every clearance hold of every beat, branches included). */
export function medObstructions(def: StageDef): number {
  return def.beats.reduce((n, b) => n + clearHolds(b), 0);
}

/** The first route obstruction index of beat `beat` (its holds follow in room order). */
export function obstructionBase(def: StageDef, beat: number): number {
  return def.beats.slice(0, beat).reduce((n, b) => n + clearHolds(b), 0);
}

export function newMedRoad(): RunMedRoad {
  return {
    bikes: [],
    branchFrames: 0,
    incidents: 0,
    live: 0,
    carried: null,
    beacon: 0,
    parcel: 0,
    work: [0, 0, 0, 0, 0, 0, 0, 0],
    luo: 0,
    highlights: [],
  };
}

const copyBoss = (b: RunBoss | null): RunBoss | null => (b ? { ...b } : null);

export function copyMedRoad(r: RunMedRoad): RunMedRoad {
  return {
    ...r,
    bikes: r.bikes.map((b) => ({ ...b })),
    carried: copyBoss(r.carried),
    work: [...r.work],
    highlights: r.highlights.map((h) => ({ ...h })),
  };
}

/** A fresh Medicine Road record for a run of `def` (the journey's `mr` and `mrd`). */
export function newMedicineJourney(def: StageDef): Pick<RunJourney, 'mr' | 'mrd'> {
  return { mr: newRunMedicine(medObstructions(def)), mrd: newMedRoad() };
}

/**
 * A continue's merge (§23.3): restore never improves anything. Bikes, incidents, branch time,
 * work, Luo's phases and the Highlights stay as they are now; Luo's carried values are the
 * checkpoint's (CP4 holds his exact state after the dismount).
 */
export function mergeMedRoad(back: RunMedRoad, now: RunMedRoad): RunMedRoad {
  const r = copyMedRoad(now);
  r.carried = copyBoss(back.carried ?? now.carried);
  return r;
}

/** Journey copies (checkpoints) carry the Medicine Road records. */
export function withMedicine(j: RunJourney): Pick<RunJourney, 'mr' | 'mrd'> {
  return {
    ...(j.mr ? { mr: copyRunMedicine(j.mr) } : {}),
    ...(j.mrd ? { mrd: copyMedRoad(j.mrd) } : {}),
  };
}

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The room's ledger built from the run record (its own slice of the route obstructions). */
function roomLedger(def: StageDef, beat: number, j: RunJourney, n: number): MedLedger {
  const l = unpackMedLedger(j.mr!);
  const base = obstructionBase(def, beat);
  l.obstructions = l.obstructions.slice(base, base + n);
  return l;
}

/** Targets of the room's clearance holds, in room order (index into `m34.targets`). */
function clearTargets(world: World): number[] {
  const a = arenaOf(world);
  const n = a?.convoy?.repairs.length ?? 0;
  const out: number[] = [];
  (a?.holds ?? []).forEach((h, i) => {
    if (h.kind === 'clear') out.push(n + i);
  });
  return out;
}

/**
 * An arena beat starts (after its objectives): the M34 systems with the run record's Ledger
 * (a Completed repair and a Reopened obstruction stay so; a Displaced case lies at the room's
 * recovery node for a hero's Grab), the bike record, and Luo's carried values.
 */
export function enterMedicine(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.mr || !j.mrd) return;
  setupM34(world);
  const s = world.m34;
  const a = arenaOf(world);
  if (!s || !a) return;
  s.ledger = roomLedger(def, run.beat, j, s.ledger.obstructions.length);
  const repairs = a.convoy?.repairs ?? [];
  repairs.forEach((r, i) => {
    const rec = s.ledger.repairs[r.id === 'frame' ? 1 : 0];
    const t = s.targets[i];
    if (!rec || !t) return;
    if (rec.state === RepairState.Completed) t.state = 2;
    else if (rec.state === RepairState.Interrupted) t.state = 1;
    t.interrupts = rec.interruptions;
  });
  clearTargets(world).forEach((ti, k) => {
    const o = s.ledger.obstructions[k];
    const t = s.targets[ti];
    if (!o || !t || o.state !== Clearance.Reopened) return;
    t.state = 2;
    t.fallback = o.fallback;
  });
  // A case still Displaced (a continue after a carrier escaped) waits at the recovery node.
  const node = a.recovery ?? { x: Math.trunc(a.width / 2), z: 860 };
  let k = 0;
  for (const c of s.cases) {
    if (c.ledger < 0 || s.ledger.cases[c.ledger]?.custody !== Custody.Displaced) continue;
    const item = world.items.find((i) => i.id === c.item);
    c.racked = false;
    if (!item) continue;
    item.state = ItemState.Ground;
    item.holder = 0;
    item.x = fx(node.x - 90 * k);
    item.z = fx(node.z);
    item.y = 0;
    k += 1;
  }
  s.bikes = j.mrd.bikes.map((b) => ({ ...b }));
  // Luo resumes from the run's record (CP4: his exact values after the dismount).
  if (a.waves.some((w) => w.enemies.some((e) => e.resume)))
    ensureM32(world).carried = copyBoss(j.mrd.carried);
}

/** A corridor beat starts: each hero's bike from the record (a lost bike rides on foot). */
export function enterMedicineCorridor(world: World): void {
  const j = world.run?.journey;
  if (!j?.mrd || !world.pursuit) return;
  if (j.mrd.bikes.length > 0) applyBikes(world, j.mrd.bikes);
}

/** A corridor beat is left: the bike record (exact Stability; zero is lost for the run). */
export function leaveMedicineCorridor(world: World): void {
  const j = world.run?.journey;
  if (!j?.mrd || !world.pursuit) return;
  j.mrd.bikes = bikeRecord(world, j.mrd.bikes);
}

/** The room's ledger goes back into the run record (its obstruction slice in place). */
function mirror(world: World, def: StageDef, j: RunJourney, s: M34State): void {
  const run = world.run!;
  const base = obstructionBase(def, run.beat);
  const packed = packMedLedger(s.ledger);
  const all = [...j.mr!.obstructions];
  packed.obstructions.forEach((v, i) => (all[base + i] = v));
  j.mr = { ...packed, obstructions: all };
}

/** Records a Highlight candidate once per family, at most three (§22). */
function highlight(world: World, r: RunMedRoad, family: number): void {
  if (r.highlights.length >= MAX_HIGHLIGHTS) return;
  if (r.highlights.some((h) => h.family === family)) return;
  r.highlights.push({ family, beat: world.run!.beat, frame: world.frame });
}

/**
 * One frame (after everyone moved): the Ledger into the run record, collateral, branch time,
 * the beacon and the parcel, the co-op attribution, Luo's phases and hand-off, Highlights.
 */
export function stepMedicine(world: World, def: StageDef): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.mr || !j.mrd) return;
  const r = j.mrd;
  const beat = def.beats[run.beat];
  if (beat?.branch) r.branchFrames += 1;
  const s = world.m34;
  if (s && world.encounter) {
    mirror(world, def, j, s);
    r.live = world.shared?.incidents.length ?? 0;
    if (s.targets.some((t) => t.kind === HoldKind.Beacon && t.state === 2)) r.beacon = 1;
    if (s.parcel === 1) r.parcel = 1;
    stepAttribution(world, r, s);
  }
  stepLuo(world, r);
  stepHighlights(world, r);
}

/** Co-op attribution without a winner (§24.1): who completed, recovered and racked. */
function stepAttribution(world: World, r: RunMedRoad, s: M34State): void {
  const log = s.log;
  if (log.frame !== world.frame) return;
  const by = (id: number) => world.bodies.find((b) => b.id === id && b.team === 'hero');
  const add = (id: number, k: number) => {
    const h = by(id);
    if (h) r.work[h.slot * 4 + k] = (r.work[h.slot * 4 + k] ?? 0) + 1;
  };
  if (log.kind === M34Event.HoldDone) {
    const t = s.targets[log.a];
    if (t?.kind === HoldKind.Repair) add(log.b, WORK.repairs);
    else if (t?.kind === HoldKind.Clear) add(log.b, WORK.clears);
    // Team Harmony: one hero secures the objective while the partner holds a threat off.
    const h = by(log.b);
    const partner = world.bodies.find((b) => b.team === 'hero' && h && b.id !== h.id && !b.ko);
    if (partner && partner.state === MoveState.Attack)
      highlight(world, r, HIGHLIGHT_FAMILIES.indexOf('team-harmony'));
  } else if (log.kind === M34Event.Recovered) add(log.b, WORK.recovered);
  else if (log.kind === M34Event.Racked) add(log.b, WORK.racked);
  else if (log.kind === M34Event.Dropped)
    // Guardian Intervention: a committed carrier stopped before the case was lost.
    highlight(world, r, HIGHLIGHT_FAMILIES.indexOf('guardian'));
}

/** Luo's phases reached and his hand-off (bits), and his carried record. */
function stepLuo(world: World, r: RunMedRoad): void {
  const luo = ENEMIES.findIndex((k) => k.id === LUO);
  const boss = world.encounter?.boss;
  const f = boss ? world.bodies.find((b) => b.id === boss.id) : undefined;
  if (boss && f && f.hero === luo) r.luo |= 1 << Math.min(2, boss.phase);
  const m = world.m33;
  if (m)
    for (const c of m.custody) {
      if (!c.key || c.state !== CustodyState.HandedOff) continue;
      const b = world.bodies.find((x) => x.id === c.id);
      if (!b || b.hero === luo) r.luo |= 8;
    }
}

/** The other Highlight families detected from the frame's facts (§22). */
function stepHighlights(world: World, r: RunMedRoad): void {
  // Perfect Combo: the universal hero-normalized bar.
  for (const e of world.bodies)
    if (e.team === 'enemy' && e.ctx.open && e.ctx.hits >= PERFECT_COMBO_HITS)
      highlight(world, r, HIGHLIGHT_FAMILIES.indexOf('perfect-combo'));
  // Defensive Mastery: an Exact Block or Counter against a road-gang role or Luo.
  for (const h of world.bodies) {
    if (h.team !== 'hero' || h.defFrame !== world.frame) continue;
    if (h.defEvent === DefEvent.Exact || h.defEvent === DefEvent.Counter)
      highlight(world, r, HIGHLIGHT_FAMILIES.indexOf('defensive-mastery'));
  }
  // Environmental Ingenuity: a rider redirected into an approved road barrier.
  const log = world.shared?.log;
  if (log && log.frame === world.frame && log.kind === SharedEvent.BarrierCrash)
    highlight(world, r, HIGHLIGHT_FAMILIES.indexOf('environment'));
}

/** The beat is left: incidents, Luo's carried record. */
export function leaveMedicine(world: World): void {
  const r = world.run?.journey?.mrd;
  if (!r) return;
  r.incidents += world.shared?.incidents.length ?? 0;
  r.live = 0;
  const c = world.m32?.carried;
  if (c && ENEMIES[c.kit]?.id === LUO && profileOf({ team: 'enemy', hero: c.kit })?.boss)
    r.carried = copyBoss(c);
}

/**
 * The convoy beat's exit (§7): every repair, clearance and the lights done, the truck at its
 * last anchor, and no case left Displaced. True where the Medicine Road has nothing to hold.
 */
export function medicineExitOpen(world: World): boolean {
  const s = world.m34;
  if (!world.run?.journey?.mr || !s || !world.encounter) return true;
  if (s.ledger.cases.some((c) => c.custody === Custody.Displaced)) return false;
  // A carrier holding a case away is Displaced too; a hero carrying a Recovered one may go.
  for (const t of s.targets)
    if (
      (t.kind === HoldKind.Repair || t.kind === HoldKind.Clear || t.kind === HoldKind.Lights) &&
      t.state !== 2
    )
      return false;
  const a = arenaOf(world);
  const c = a?.convoy;
  if (c && s.truck && c.legs.length > 0 && s.truck.anchor < c.anchors.length - 1) return false;
  return true;
}

/** A branch beat's goal (§17): its beacon lit and its parcel delivered. */
export function medicineBranchMet(world: World): boolean {
  const s = world.m34;
  if (!world.run?.journey?.mr || !s) return true;
  return s.targets.every(
    (t) => (t.kind !== HoldKind.Beacon && t.kind !== HoldKind.Deliver) || t.state === 2,
  );
}

// --- measures and results --------------------------------------------------------------------

/** What the grade reads besides the Ledger (§18), from the run. */
export function medicineMeasures(run: StageRun, cheat = false): MedMeasures | null {
  const r = run.journey?.mrd;
  if (!r) return null;
  const collateral = r.incidents + r.live;
  return {
    collateral,
    // Major avoidable protected damage: three incident clusters (as Reedwater's major damage).
    majorZone: collateral >= 3,
    mastery: Math.max(0, 100 - 20 * run.continuesUsed - 5 * run.stats.downs),
    seconds: secs(run.stats.frames),
    branchSeconds: secs(r.branchFrames),
    continues: run.continuesUsed,
    cheat,
  };
}

/** The measure ids of the stage file and the grade's category ids. */
const MEASURE_LINE: Readonly<Record<string, string>> = {
  delivery: 'delivery',
  protection: 'protection',
  nonlethal: 'mastery',
  escort: 'efficiency',
};

/** A Medicine Road category's share and the value shown, or null for another measure. */
export function medicineMeasure(
  measure: string,
  run: StageRun,
): { pct: number; value: string } | null {
  const m = medicineMeasures(run);
  const id = MEASURE_LINE[measure];
  if (!m || !id || !run.journey?.mr) return null;
  const line = medicineInputs(unpackMedLedger(run.journey.mr), m).find((x) => x.id === id);
  return line ? { pct: line.share, value: line.value } : null;
}

/** The §18.3 caps the run meets, lowest rank first (the first is named). */
export function medicineRunCaps(run: StageRun): { reason: string; rank: string }[] {
  const m = medicineMeasures(run);
  if (!m || !run.journey?.mr) return [];
  return medicineCaps(medFacts(unpackMedLedger(run.journey.mr)), m.majorZone);
}

const CUSTODY_IDS = ['secured', 'displaced', 'recovered'] as const;
const REPAIR_IDS = ['ready', 'interrupted', 'completed'] as const;

/** What the results show (§24.1): the Delivery Report, Protective Duty, attribution. */
export interface MedicineResult {
  vehicle: 'roadworthy' | 'damaged' | 'stabilized';
  cases: { id: string; custody: string; seal: 'intact' | 'scuffed'; history: boolean }[];
  repairs: { id: string; state: string; interruptions: number }[];
  obstructions: { total: number; reopened: number; fallbacks: number };
  /** Resolved delivery incidents (one case history once, each interruption, the damage). */
  incidents: number;
  /** Hero-caused protected collateral incident clusters. */
  collateral: number;
  /** Medical Delivery Integrity points by part (cargo 20, vehicle 10, repairs 10, route 5). */
  parts: { cargo: number; vehicle: number; repairs: number; route: number };
  /** Every cap the run met (its cause id), lowest rank first. */
  causes: string[];
  /** The coda inserts the record earns (I01–I05). */
  inserts: MedInsert[];
  /** Per player slot: bike still available and its exact Stability (empty: no bike yet). */
  bikes: { available: boolean; stability: number }[];
  beacon: boolean;
  parcel: boolean;
  branchSeconds: number;
  /** Per player slot: repairs, clearances, recovered and racked cases (no winner). */
  work: { repairs: number; clears: number; recovered: number; racked: number }[];
  /** Luo's phases reached (0–2) and his hand-off. */
  luoPhases: number[];
  luoCustody: boolean;
  /** Highlight candidates: family ids with their beat (at most three). */
  highlights: { family: string; beat: number }[];
  /** Leaderboard bonus points from completed branches (never in the rank). */
  bonus: number;
  /** Heroes in the run (the co-op contributions show for two). */
  players: number;
}

export function medicineResult(run: StageRun, def: StageDef, players = 1): MedicineResult | null {
  const j = run.journey;
  if (!j?.mr || !j.mrd) return null;
  const l = unpackMedLedger(j.mr);
  const f = medFacts(l);
  const r = j.mrd;
  const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
  const highlights = r.highlights.map((h) => ({
    family: HIGHLIGHT_FAMILIES[h.family] ?? 'perfect-combo',
    beat: h.beat,
  }));
  // Perfect Combo by the run's best combo when no frame caught it (the universal rule).
  if (
    run.stats.bestHits >= PERFECT_COMBO_HITS &&
    highlights.length < MAX_HIGHLIGHTS &&
    !highlights.some((h) => h.family === 'perfect-combo')
  )
    highlights.push({ family: 'perfect-combo', beat: -1 });
  return {
    vehicle: f.vehicle,
    cases: l.cases.map((c, i) => ({
      id: MED_CASES[i]!,
      custody: CUSTODY_IDS[c.custody] ?? 'secured',
      seal: c.seal === Seal.Scuffed ? 'scuffed' : 'intact',
      history: c.history > 0,
    })),
    repairs: l.repairs.map((x, i) => ({
      id: MED_REPAIRS[i]!,
      state: REPAIR_IDS[x.state] ?? 'ready',
      interruptions: x.interruptions,
    })),
    obstructions: {
      total: l.obstructions.length,
      reopened: l.obstructions.filter((o) => o.state === Clearance.Reopened).length,
      fallbacks: f.fallbacks,
    },
    incidents: f.incidents,
    collateral: r.incidents + r.live,
    parts: deliveryPoints(l),
    causes: medicineRunCaps(run).map((c) => c.reason),
    inserts: medicineInserts(l, { beacon: r.beacon > 0, parcel: r.parcel > 0 }),
    bikes: r.bikes.map((b) => ({ available: b.available, stability: b.stability })),
    beacon: r.beacon > 0,
    parcel: r.parcel > 0,
    branchSeconds: secs(r.branchFrames),
    work: [0, 1].map((slot) => ({
      repairs: r.work[slot * 4 + WORK.repairs] ?? 0,
      clears: r.work[slot * 4 + WORK.clears] ?? 0,
      recovered: r.work[slot * 4 + WORK.recovered] ?? 0,
      racked: r.work[slot * 4 + WORK.racked] ?? 0,
    })),
    luoPhases: [0, 1, 2].filter((p) => (r.luo & (1 << p)) !== 0),
    luoCustody: (r.luo & 8) !== 0,
    highlights,
    bonus: done * (def.branchBonus ?? 0),
    players,
  };
}

/** The run record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeMedRoad(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunMedRoad,
): void {
  w.u8(0x3d);
  w.u32(r.bikes.length);
  for (const b of r.bikes) {
    w.u8(b.available ? 1 : 0);
    w.i32(b.stability);
    w.i32(b.parkedAt);
  }
  for (const v of [r.branchFrames, r.incidents, r.live, r.beacon, r.parcel, r.luo]) w.i32(v);
  w.u32(r.work.length);
  for (const v of r.work) w.i32(v);
  w.u32(r.highlights.length);
  for (const h of r.highlights) for (const v of [h.family, h.beat, h.frame]) w.i32(v);
  const b = r.carried;
  w.u8(b ? 1 : 0);
  if (b) for (const v of [b.kit, b.health, b.defense, b.resolve, b.phase, b.breaks]) w.i32(v);
}

/** Frames of the Deliver hold (the parcel's locker), for the HUD. */
export const DELIVER_FRAMES = HOLDS.deliver;
/** Vehicle states by id (results and achievements). */
export const VEHICLE_IDS = ['roadworthy', 'damaged', 'stabilized'] as const;
export { VehicleState };
