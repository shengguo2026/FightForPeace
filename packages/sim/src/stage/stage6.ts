/**
 * M36e · Stage 6 *The Price of Leverage* on the arena-beat journey (plan
 * docs/superpowers/plans/2026-12-16-m36e-stage6-stage-and-acceptance.md, decisions 1–8 and 12).
 * Everything here runs only for a stage that keeps the Stage 6 record (`journey.s6` and
 * `journey.s6r`: a stage with an infrastructure ledger whose arena beats declare a district):
 *
 * - The M36b–M36d systems in a stage arena (setupM33, setupM34, setupM36), with the run record
 *   as the authority (§22.2): the ledger, cargo, loads, pressure and robot states come back
 *   exactly as they were, a placement taken stays taken, nothing repairs, refills or improves.
 * - The pursuit's Yard state (§9): the sealed pressure record and the escaped escorts reach the
 *   Solar Service Yard; the bikes park with their exact Stability.
 * - The beat's exit: corridors safe, loads recovered, the courier captured, the custody done;
 *   a branch left unfinished or declined needs a short confirmation at the exit (§10.2, §12.2),
 *   and it writes the branch's second result (*Emergency Isolation Used*, *Robot Losses*).
 * - The grade's measures (§23), the results' report and the integrity classes (§22.4):
 *   Cheat-Assisted and Party Changed runs get no grade, no bonus and no awards (Guo 2026-12-23:
 *   a continued run is ranked, as on every other stage).
 * - No Story Highlights (§31): nothing here detects or records one.
 */
import { fx } from '../math/fixed';
import type { BeatDef, StageDef } from '../combat/types';
import { WEAPONS } from '../combat/armory';
import { ARENAS } from '../enemies/data';
import { arenaLayout } from '../enemies/encounter';
import { brandtOf, leverageReversed } from '../enemies/brandt';
import { setupM33 } from '../shared/m33';
import { custodyPending } from '../shared/m33state';
import { bikeRecord, setupM34 } from '../shared/m34';
import { COLLATERAL_STEP, corridorsSafe, setupM36 } from '../shared/m36';
import { M36Event } from '../shared/m36state';
import { RobotsResult, TruckState } from '../shared/m36crew';
import { RobotState } from '../shared/state';
import { yardState } from '../mounted/s6ride';
import {
  AssetCondition,
  CargoState,
  LoadState,
  Optional,
  S6,
  S6_ASSETS,
  type S6Insert,
  type S6Measures,
  type Stage6Grade,
  applyLoad,
  applyS6Ledger,
  assetCauses,
  assetCondition,
  copyRunStage6,
  newRunStage6,
  packS6Record,
  stage6Grade,
  stage6Inputs,
  stage6Inserts,
  unpackS6Record,
} from '../objectives/s6ledger';
import { copyS6Route, newS6Route } from './s6route';
export * from './s6route';
import {
  BranchOutcome,
  ChainState,
  ItemState,
  type RunJourney,
  type StageRun,
  type World,
} from '../world/types';

/** Frames the heroes stand at an exit before a branch is left unfinished or declined. */
export const LEAVE_CONFIRM = 90;
/** The branch beats and the optional result each writes (S6 `optional` index). */
export const S6_BRANCHES: Readonly<Record<string, number>> = {
  'keep-the-current': 0,
  'every-helping-hand': 1,
};
/** Combat Mastery: the combo bar of the universal rule (a hero-normalized 12 hits). */
export const COMBO_BAR = 12;

/** Does a stage keep the Stage 6 record (a ledger and an arena beat with a district)? */
export function keepsStage6(def: StageDef): boolean {
  return !!def.ledger && def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.district);
}

/** A fresh Stage 6 record for a run (the journey's `s6` and `s6r`). */
export function newStage6Journey(): Pick<RunJourney, 's6' | 's6r'> {
  return { s6: newRunStage6(), s6r: newS6Route() };
}

/** Journey copies (checkpoints) carry the route record (`s6` is copied beside it). */
export function withStage6(j: RunJourney): Pick<RunJourney, 's6r'> {
  return j.s6r ? { s6r: copyS6Route(j.s6r) } : {};
}

const arenaOf = (world: World) => (world.encounter ? ARENAS[world.encounter.arena] : undefined);

/** The fixed placements of an arena (layout items, then the district provisions). */
function placements(world: World): { def: number[]; x: number; z: number; bit: number }[] {
  const a = arenaOf(world);
  if (!a) return [];
  const out: { def: number[]; x: number; z: number; bit: number }[] = [];
  const lay = arenaLayout(world.encounter!.arena);
  (lay?.items ?? []).slice(0, 16).forEach((i, k) => {
    const d = WEAPONS.findIndex((w) => w.id === i.weapon);
    if (d >= 0) out.push({ def: [d], x: i.x, z: i.z, bit: k });
  });
  (a.district?.food ?? []).slice(0, 8).forEach((f, k) => {
    const d = [f.weapon, `${f.weapon}-half`]
      .map((id) => WEAPONS.findIndex((w) => w.id === id))
      .filter((x) => x >= 0);
    out.push({ def: d, x: f.x, z: f.z, bit: 16 + k });
  });
  return out;
}

/** An item of the placement still lies where it was placed (co-op halves sit 40 px aside). */
function lying(world: World, p: { def: number[]; x: number; z: number }) {
  return world.items.filter(
    (i) =>
      i.state === ItemState.Ground &&
      p.def.includes(i.def) &&
      Math.abs(i.x - fx(p.x)) <= fx(60) &&
      Math.abs(i.z - fx(p.z)) <= fx(20),
  );
}

/**
 * An arena beat starts (after its scenery and objectives): the M33, M34 and M36 systems with
 * the run record (§22.2). The ledger, cargo, loads, pressure and robots are the record's; a
 * load that was being carried lies dropped at its marker; a placement already taken is gone.
 */
export function enterStage6(world: World): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.s6 || !j.s6r) return;
  setupM33(world);
  setupM34(world);
  const rec = unpackS6Record(j.s6);
  setupM36(world, { denied: rec.pressure.yardDenied });
  const s = world.m36;
  if (!s) return;
  // A load carried when the attempt ended was dropped at its marker (a hero's interruption).
  rec.loads.forEach((l, i) => {
    if (l.state !== LoadState.Carried) return;
    const r = applyLoad(rec.loads, { kind: 'load-drop', load: i }, 'hero');
    if (r.ok) rec.loads = r.loads;
  });
  s.record = rec;
  const crew = s.crew;
  if (crew) {
    crew.escorts = Math.max(0, j.s6r.escorts) & 7;
    const c = arenaOf(world)?.district?.crew;
    if (c) {
      if (rec.loads.some((l) => l.state === LoadState.RecoveredAfterCombat)) crew.recovered = true;
      c.loads.forEach((def, k) => {
        if (rec.loads[def.load]?.state !== LoadState.SecuredInVehicle || !c.truck) return;
        crew.loads[k]!.x = fx(c.truck.x);
        crew.loads[k]!.z = fx(c.truck.z);
        crew.truck = TruckState.Loaded;
      });
    }
  }
  // Robot stations as the record left them (one retry, once; a used intervention stays used).
  const sh = world.shared;
  for (const st of sh?.stations ?? []) {
    const r = st.record !== undefined ? rec.robot[st.record] : undefined;
    if (!r || r.state === RobotState.Unused) continue;
    st.frame = 0;
    if (r.state === RobotState.Approaching) {
      st.state = RobotState.Approaching;
      if (sh && sh.robotBusy === 0) sh.robotBusy = st.id;
    } else if (r.state === RobotState.Disrupted || r.state === RobotState.Cooldown) {
      st.state = RobotState.Cooldown;
    } else if (r.state === RobotState.RetryAvailable) {
      st.state = RobotState.RetryAvailable;
      st.retry = false;
    } else if (r.state === RobotState.Active) {
      // It ends at once (its effect was spent in the attempt): the record reaches Consumed.
      st.state = RobotState.Active;
      st.frame = st.frames;
    } else st.state = RobotState.Consumed;
  }
  // Placements taken in an earlier attempt of this beat stay taken.
  const taken = j.s6r.taken[run.beat] ?? 0;
  for (const p of placements(world))
    if ((taken & (1 << p.bit)) !== 0) for (const it of lying(world, p)) it.state = ItemState.Gone;
}

/** The record as the room has it now, with the Marshal's facts. */
function flush(world: World, j: RunJourney): void {
  const s = world.m36;
  if (!s || !j.s6) return;
  const prev = j.s6;
  const next = packS6Record(s.record);
  // The Marshal's facts as `recordMarshal` writes them (inline: the marshal module reads the
  // snapshot code, which would make an import cycle with the world).
  const b = brandtOf(world);
  const tomas = prev.tomas ?? (b && b.reveal >= 0 ? ('canon' as const) : undefined);
  const reversal = b && b.chain !== ChainState.None ? b.chain : prev.reversal;
  j.s6 = {
    ...next,
    ...(tomas ? { tomas } : {}),
    ...(reversal !== undefined ? { reversal } : {}),
  };
}

/** Does leaving now leave a branch behind (unfinished, or declined at a fork)? */
export function leavesBranch(world: World, def: StageDef, beat: BeatDef, next: number): boolean {
  if (beat.branch && !stage6BranchMet(world, beat)) return true;
  if (beat.next.length < 2) return false;
  const first = def.beats[beat.next[0]!];
  return !!first?.branch && next !== beat.next[0];
}

/**
 * One frame (after everyone moved): the record into the run, collateral, waits and reroutes,
 * branch time, the exit confirmation, and the time under each player count.
 */
export function stepStage6(world: World, def: StageDef, atExit: boolean, next: number): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.s6 || !j.s6r) return;
  const r = j.s6r;
  const beat = def.beats[run.beat];
  if (!beat) return;
  if (beat.branch) r.branchFrames += 1;
  const n = world.bodies.filter((b) => b.team === 'hero').length;
  if (n >= 2) r.coop += 1;
  else r.solo += 1;
  const s = world.m36;
  if (s && world.encounter) {
    flush(world, j);
    r.live = world.shared?.incidents.length ?? 0;
    if (s.log.frame === world.frame) {
      if (s.log.kind === M36Event.CorridorWaiting) r.waits += 1;
      else if (s.log.kind === M36Event.Reroute) r.reroutes += 1;
    }
    // A placement is taken once nothing of it lies where it was placed.
    let taken = r.taken[run.beat] ?? 0;
    for (const p of placements(world))
      if (lying(world, p).length === 0 && p.def.length > 0) taken |= 1 << p.bit;
    if (taken !== (r.taken[run.beat] ?? 0)) {
      while (r.taken.length <= run.beat) r.taken.push(0);
      r.taken[run.beat] = taken;
    }
  }
  r.leaving = atExit && leavesBranch(world, def, beat, next) ? r.leaving + 1 : 0;
}

/**
 * Stage 6's part of the exit: the bridge's corridors safe, the courier captured, every moved
 * load recovered, the custody done, and a branch left behind only after its confirmation.
 */
export function stage6ExitOpen(world: World, def: StageDef, beat: BeatDef, next: number): boolean {
  const j = world.run?.journey;
  if (!j?.s6r || !world.encounter) return true;
  const s = world.m36;
  const d = arenaOf(world)?.district;
  if (s && d) {
    if (d.corridors.length > 0 && !corridorsSafe(world)) return false;
    const c = d.crew;
    if (c && s.crew) {
      if (c.courier && !s.crew.lead) return false;
      if (c.loads.length > 0 && !s.crew.recovered) return false;
    }
  }
  if (world.m33 && custodyPending(world)) return false;
  if (leavesBranch(world, def, beat, next) && j.s6r.leaving < LEAVE_CONFIRM) return false;
  return true;
}

/** The branch exits are open, but standing there is the confirmation (the HUD's prompt). */
export function stage6Confirming(world: World): number {
  const r = world.run?.journey?.s6r;
  return r && r.leaving > 0 ? Math.min(100, Math.trunc((r.leaving * 100) / LEAVE_CONFIRM)) : 0;
}

/** A branch beat's goal: the microgrid stabilized, the three robots saved. */
export function stage6BranchMet(world: World, beat: BeatDef): boolean {
  const j = world.run?.journey;
  if (!j?.s6r || !beat.branch) return true;
  const k = S6_BRANCHES[beat.branch.id];
  if (k === undefined) return true;
  const l = world.m36?.record.ledger ?? unpackS6Record(j.s6!).ledger;
  if (k === 1 && world.m36?.crew?.robots === RobotsResult.Protected) return true;
  return l.optional[k] === Optional.First;
}

/** Writes a branch's second result once (skip or failure: §7.3) into the run record. */
function writeSecond(j: RunJourney, k: number): void {
  const rec = unpackS6Record(j.s6!);
  const r = applyS6Ledger(rec.ledger, { kind: 'optional', result: k, value: 2 }, 'canon');
  if (!r.ok) return;
  rec.ledger = r.ledger;
  j.s6 = { ...copyRunStage6(j.s6!), optional: packS6Record(rec).optional };
}

/**
 * The beat is left for `next`: the record flushed, incidents counted, the ride's Yard state and
 * bikes, and a branch left behind (declined, or unfinished) writes its second result.
 */
export function leaveStage6(world: World, def: StageDef, next: number): void {
  const run = world.run;
  const j = run?.journey;
  if (!run || !j?.s6 || !j.s6r) return;
  const r = j.s6r;
  const beat = def.beats[run.beat]!;
  const p = world.pursuit;
  if (p?.s6) {
    // The ride's pressure record is sealed once; a second ride after a continue changes nothing.
    const rec = unpackS6Record(j.s6);
    if (!rec.pressure.sealed) {
      const y = yardState(p);
      rec.pressure = {
        ...p.s6.pressure,
        gates: [...p.s6.pressure.gates],
        actions: [...p.s6.pressure.actions],
        sealed: true,
      };
      j.s6 = { ...copyRunStage6(j.s6), pressure: packS6Record(rec).pressure };
      r.escorts = y.escorts;
      r.bikes = bikeRecord(world, r.bikes).map((b) => ({ ...b, parkedAt: run.beat }));
    }
    return;
  }
  flush(world, j);
  r.incidents += world.shared?.incidents.length ?? 0;
  r.live = 0;
  r.leaving = 0;
  // A declined branch at a fork, or a branch left unfinished: its second result (§7.3).
  if (beat.branch) {
    const k = S6_BRANCHES[beat.branch.id];
    if (k !== undefined && !stage6BranchMet(world, beat)) writeSecond(j, k);
  } else if (beat.next.length >= 2 && next !== beat.next[0]) {
    const first = def.beats[beat.next[0]!];
    const k = first?.branch ? S6_BRANCHES[first.branch.id] : undefined;
    if (k !== undefined) writeSecond(j, k);
  }
}

// --- integrity (§22.4) -----------------------------------------------------------------------

/**
 * The host confirmed solo continuation after a disconnect: Party Changed, at once and for good
 * (canon, progress and mandatory records stay; score, rank and awards go).
 */
export function confirmSoloContinuation(world: World): void {
  const r = world.run?.journey?.s6r;
  if (r && r.party < 0) r.party = world.run!.beat;
}

/** The partner rejoined at an anchor (eligibility never comes back). */
export function rejoinAtAnchor(world: World): void {
  const r = world.run?.journey?.s6r;
  if (r && r.party >= 0 && r.rejoin < 0) r.rejoin = world.run!.beat;
}

export type S6Integrity = 'standard' | 'continued' | 'cheat' | 'party';

/** The run's integrity class (the first that applies: party, cheat, continued, standard). */
export function stage6Integrity(run: StageRun, cheat: boolean): S6Integrity {
  if ((run.journey?.s6r?.party ?? -1) >= 0) return 'party';
  if (cheat) return 'cheat';
  if (run.continuesUsed > 0) return 'continued';
  return 'standard';
}

// --- measures and results --------------------------------------------------------------------

const clamp = (x: number) => Math.max(0, Math.min(100, Math.trunc(x)));

/** What the grade reads besides the record (§23), from the run. */
export function stage6Measures(run: StageRun, cheat: boolean): S6Measures | null {
  const r = run.journey?.s6r;
  if (!r) return null;
  const s = run.stats;
  const incidents = r.incidents + r.live;
  return {
    combat: clamp(
      70 + Math.trunc((30 * Math.min(COMBO_BAR, s.bestHits)) / COMBO_BAR) - 5 * s.downs,
    ),
    response: clamp(100 - 10 * r.waits - 10 * r.reroutes),
    discipline: clamp(100 - COLLATERAL_STEP * incidents),
    resilience: clamp(100 - 10 * s.downs + 5 * s.revives),
    branches: run.branches.filter((b) => b === BranchOutcome.Completed).length,
    continued: run.continuesUsed > 0,
    cheat,
    partyChanged: r.party >= 0,
  };
}

/** The five category inputs of the live record (the stage file's order), or null. */
export function stage6RunInputs(run: StageRun, cheat: boolean) {
  const m = stage6Measures(run, cheat);
  if (!m || !run.journey?.s6) return null;
  return stage6Inputs(unpackS6Record(run.journey.s6), m);
}

/** The Stage 6 grade of the run (rank, points × 1,000, the branch bonus), or null. */
export function stage6RunGrade(run: StageRun, cheat: boolean): Stage6Grade | null {
  const m = stage6Measures(run, cheat);
  if (!m || !run.journey?.s6) return null;
  return stage6Grade(unpackS6Record(run.journey.s6), m);
}

const CONDITION_IDS = ['protected', 'functional', 'bypass'] as const;
const LOAD_IDS = ['apron', 'carried', 'dropped', 'vehicle', 'recovered'] as const;
const ROBOT_IDS = [
  'unused',
  'approaching',
  'disrupted',
  'cooldown',
  'active',
  'consumed',
  'retry',
] as const;

/** What the results show (§23, plan decision 8). */
export interface Stage6Result {
  assets: { id: string; condition: string; causes: string[] }[];
  /** *Microgrid Stabilized* / *Emergency Isolation Used*; robots protected / losses. */
  microgrid: 'stabilized' | 'isolation' | 'open';
  robots: 'protected' | 'losses' | 'open';
  cargo: { id: string; state: 'secured' | 'damaged'; interruptions: number }[];
  loads: { id: string; state: string; history: string[] }[];
  pressure: { count: number; denied: boolean; sealed: boolean };
  robot: { state: string; disrupted: boolean; effect: boolean }[];
  /** Collateral Care (100 − 25 per incident) and the incidents. */
  collateral: number;
  incidents: number;
  escorts: number;
  bikes: { available: boolean; stability: number }[];
  /** Tomas Rell's escape is canon (never credited or blamed). */
  tomas: boolean;
  reversal: 'none' | 'armed' | 'set' | 'complete';
  leverageReversed: boolean;
  branchSeconds: number;
  inserts: S6Insert[];
  integrity: S6Integrity;
  /** Points × 1,000 and the branch bonus (0 when unranked). */
  score: number;
  bonus: number;
  /** The Archive: frames played solo and in co-op; the solo confirmation and the rejoin. */
  archive: { solo: number; coop: number; party: number; rejoin: number };
  players: number;
}

const CHAIN_IDS: Readonly<Record<number, Stage6Result['reversal']>> = {
  [ChainState.None]: 'none',
  [ChainState.Armed]: 'armed',
  [ChainState.Set]: 'set',
  [ChainState.Complete]: 'complete',
};

export function stage6Result(
  world: World,
  run: StageRun,
  cheat: boolean,
  players = 1,
): Stage6Result | null {
  const j = run.journey;
  if (!j?.s6 || !j.s6r) return null;
  const rec = unpackS6Record(j.s6);
  const r = j.s6r;
  const g = stage6RunGrade(run, cheat)!;
  const integrity = stage6Integrity(run, cheat);
  const o = rec.ledger.optional;
  const incidents = r.incidents + r.live;
  const lr = brandtOf(world)
    ? leverageReversed(world, { continued: run.continuesUsed > 0, partyChanged: r.party >= 0 })
    : { awarded: false };
  return {
    assets: S6_ASSETS.map((id, a) => ({
      id,
      condition: CONDITION_IDS[assetCondition(rec.ledger, a)] ?? 'protected',
      causes: assetCauses(rec.ledger, a),
    })),
    microgrid:
      o[0] === Optional.First ? 'stabilized' : o[0] === Optional.Second ? 'isolation' : 'open',
    robots: o[1] === Optional.First ? 'protected' : o[1] === Optional.Second ? 'losses' : 'open',
    cargo: rec.cargo.map((c, i) => ({
      id: S6.cargo[i] ?? `cargo-${i}`,
      state: c.state === CargoState.Secured ? 'secured' : 'damaged',
      interruptions: c.interruptions,
    })),
    loads: rec.loads.map((l, i) => ({
      id: S6.loads[i] ?? `load-${i}`,
      state: LOAD_IDS[l.state] ?? 'apron',
      history: l.history.map((h) => LOAD_IDS[h] ?? 'apron'),
    })),
    pressure: {
      count: rec.pressure.count,
      denied: rec.pressure.yardDenied,
      sealed: rec.pressure.sealed,
    },
    robot: rec.robot.map((x) => ({
      state: ROBOT_IDS[x.state] ?? 'unused',
      disrupted: x.disrupted,
      effect: x.effect,
    })),
    collateral: clamp(100 - COLLATERAL_STEP * incidents),
    incidents,
    escorts: Math.max(0, r.escorts),
    bikes: r.bikes.map((b) => ({ available: b.available, stability: b.stability })),
    tomas: j.s6.tomas === 'canon',
    reversal: CHAIN_IDS[j.s6.reversal ?? ChainState.None] ?? 'none',
    leverageReversed: lr.awarded,
    branchSeconds: Math.trunc(r.branchFrames / 60),
    inserts: stage6Inserts(rec.ledger),
    integrity,
    score: g.overall === '-' ? 0 : g.score,
    bonus: g.bonus,
    archive: { solo: r.solo, coop: r.coop, party: r.party, rejoin: r.rejoin },
    players,
  };
}

/** Every asset Protected (the Protected Bridge bookmark and the achievements read it). */
export function assetsProtected(run: StageRun): boolean[] {
  const s6 = run.journey?.s6;
  if (!s6) return [];
  const l = unpackS6Record(s6).ledger;
  return S6_ASSETS.map((_, a) => assetCondition(l, a) === AssetCondition.Protected);
}
