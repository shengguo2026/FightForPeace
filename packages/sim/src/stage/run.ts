import { fx } from '../math/fixed';
import { Cheat, codesOf, sessionCheat } from '../cheats/cheats';
import { defaultLoadout } from '../combat/loadout';
import { STAGE_DATA } from '../combat/heroes.gen';
import type { BeatDef, GradeCategoryDef, StageDef } from '../combat/types';
import { kitOf } from '../combat/roster';
import { emptyContext } from '../combat/context';
import { createEnvironment, emptyEnvironment } from '../combat/environment';
import { claim, spawnItem } from '../combat/held';
import { weaponIndex, WEAPONS } from '../combat/armory';
import { REACTION } from '../combat/reactions';
import { LAB_LAYOUT, type StageLayout } from '../world/stage';
import { bandFor, grade100, type GradeInput, rankFor, ratio } from '../objectives/grade';
import { ActionBit } from '../input/bits';
import { DIFFICULTIES, profileOf } from '../enemies/data';
import { Result, arenaLayout, newEncounter, setupDevices, updateView } from '../enemies/encounter';
import { ARENAS } from '../enemies/data';
import { setupSharedScenery } from '../shared/scenery';
import {
  CaseState,
  UnitPhase,
  ladderOf,
  objectiveDefs,
  outcomeOf,
  setupObjectives,
} from '../objectives/state';
import { caseOutcome } from '../objectives/results';
import {
  bossNow,
  clearStage5,
  copyStage5,
  enterStage5,
  keepsStage5,
  leaveStage5,
  mergeStage5,
  newStage5,
  peopleUnits,
  stage5BranchMet,
  stage5Ledgers,
  stage5Measure,
  reserveBand,
  stepStage5,
  type Stage5Ledgers,
} from './stage5';
import {
  copyReedwater,
  enterReedwater,
  installReedwaterHooks,
  keepsReedwater,
  leaveReedwater,
  ledgerCaps,
  mergeReedwater,
  newReedwater,
  reedwaterLedgers,
  reedwaterMeasure,
  stepReedwater,
  type ReedwaterLedgers,
} from './reedwater';
import { copyRunMedicine, mergeRunMedicine } from '../objectives/medledger';
import { copyRunSurvey, mergeRunSurvey } from '../objectives/vsledger';
import {
  enterSurvey,
  finishSurvey,
  keepsSurvey,
  leaveSurvey,
  mergeVsRoute,
  newSurveyJourney,
  stepSurvey,
  surveyBranchMet,
  surveyEvidenceReady,
  surveyExitOpen,
  surveyMeasure,
  surveyResult,
  surveyRunCaps,
  surveyRunGrade,
  surveyRunInputs,
  withSurvey,
  type SurveyResult,
} from './vanishingsurvey';
import {
  enterRoad,
  finishRoad,
  keepsRoad,
  leaveRoad,
  mergeRbRoute,
  mergeRoadRecord,
  newRoadJourney,
  roadBranchMet,
  roadEvidenceReady,
  roadExitOpen,
  roadMeasure,
  roadResult,
  roadRunCaps,
  roadRunGrade,
  roadRunInputs,
  stepRoad,
  withRoad,
  type RoadResult,
} from './roadbetween';
import {
  copyRunStage6,
  mergeRunStage6,
  newRunStage6,
  stage6Inputs,
  unpackS6Record,
} from '../objectives/s6ledger';
import {
  enterStage6,
  keepsStage6,
  leaveStage6,
  mergeS6Route,
  newStage6Journey,
  stage6BranchMet,
  stage6ExitOpen,
  stage6Measures,
  stage6Result,
  stage6RunGrade,
  stage6RunInputs,
  stepStage6,
  withStage6,
  type Stage6Result,
} from './stage6';
import {
  type Stage7Result,
  enterStage7,
  installStage7Hooks,
  keepsStage7,
  leaveStage7,
  mergeHlRecord,
  mergeHlRoute,
  newStage7Journey,
  stage7BranchMet,
  stage7ExitOpen,
  stage7Measure,
  stage7Result,
  stage7RunCaps,
  stage7RunGrade,
  stage7RunInputs,
  stepStage7,
  withStage7,
} from './stage7';
import {
  type Stage8Result,
  enterStage8,
  enterStage8Corridor,
  keepsStage8,
  leaveStage8,
  mergePkRecord,
  mergePkRoute,
  newStage8Journey,
  stage8BranchMet,
  stage8ExitOpen,
  stage8Measure,
  stage8Result,
  stage8RheaBeat,
  stage8RunCaps,
  stage8RunGrade,
  stage8RunInputs,
  stepStage8,
  withStage8,
} from './stage8';
import { isObjective } from '../shared/m34';
import {
  enterMedicine,
  enterMedicineCorridor,
  keepsMedicine,
  leaveMedicine,
  leaveMedicineCorridor,
  medicineBranchMet,
  medicineExitOpen,
  medicineMeasure,
  medicineResult,
  medicineRunCaps,
  mergeMedRoad,
  newMedicineJourney,
  stepMedicine,
  withMedicine,
  type MedicineResult,
} from './medicineroad';
import { custodyPending } from '../shared/m33state';
import { VIEW_WIDTH } from '../enemies/director';
import {
  CORRIDORS,
  PursuitPhase,
  corridorIndex,
  RECORD_RANKS,
  responseRecord,
  setupPursuit,
} from '../mounted/pursuit';
import {
  AssetState,
  GREENHOUSE,
  ROOMS,
  roomIndex,
  setupGreenhouse,
} from '../preservation/greenhouse';
import {
  AID_IDS,
  Aid,
  BranchOutcome,
  ChannelKind,
  type RunAsset,
  type RunCarry,
  type RunCapture,
  type RunJourney,
  type RunCheckpoint,
  type ChannelState,
  type Encounter,
  type Fighter,
  type FrameInput,
  MoveState,
  RunEvent,
  RunPhase,
  type RunStats,
  type StageRun,
  type World,
  WorkerState,
} from '../world/types';

/** Stage definitions (generated from packages/data/stages/*.yaml). */
export const STAGES: readonly StageDef[] = STAGE_DATA;

/** Frames a freed worker cheers before running home. */
export const WORKER_CHEER = 50;
/** A worker running home moves this far per frame (fixed point). */
export const WORKER_RUN = fx(9);
/** Heroes keep this far inside the view while walking in co-op (fixed point). */
const TETHER = fx(60);

export function stageIndex(id: string): number {
  const i = STAGES.findIndex((s) => s.id === id);
  if (i < 0) throw new Error(`unknown stage "${id}"`);
  return i;
}

/** Heroes a stage allows (its locked roster plus its guests); empty: every hero. */
export function stageHeroes(stage: number): readonly string[] {
  const def = STAGES[stage]!;
  return def.roster.length > 0 ? [...def.roster, ...def.guests] : [];
}

/**
 * The hero a player gets on a stage: their pick if the stage allows it, else a roster hero.
 * M38d (Guo 2026-12-27): never a hero another player already has (`taken`), so a partner who
 * joins a locked-roster stage gets the next free roster hero, not Player 1's.
 */
export function stageHero(
  stage: number,
  slot: number,
  pick: string,
  taken: readonly string[] = [],
): string {
  const allowed = stageHeroes(stage);
  if (allowed.length === 0) return pick;
  if (allowed.includes(pick) && !taken.includes(pick)) return pick;
  for (let i = 0; i < allowed.length; i += 1) {
    const id = allowed[(slot + i) % allowed.length]!;
    if (!taken.includes(id)) return id;
  }
  return allowed[slot % allowed.length]!;
}

/**
 * The beat after the current one: the only `next`, or with a branch the lane the heroes
 * leave on (upper half of the floor: the first branch, lower half: the second). -1: none.
 */
export function nextBeat(world: World): number {
  const beat = beatOf(world);
  if (!beat || beat.next.length === 0) return -1;
  if (beat.next.length === 1) return beat.next[0]!;
  const all = heroes(world).filter((h) => !h.ko);
  const list = all.length > 0 ? all : heroes(world);
  const z = list.length > 0 ? Math.trunc(list.reduce((s, h) => s + h.z, 0) / list.length) : 0;
  const mid = Math.trunc((world.bounds.minZ + world.bounds.maxZ) / 2);
  return z < mid ? beat.next[0]! : beat.next[1]!;
}

export function stageOf(world: World): StageDef | null {
  return world.run ? (STAGES[world.run.stage] ?? null) : null;
}

export function beatOf(world: World): BeatDef | null {
  const run = world.run;
  return run ? (STAGES[run.stage]?.beats[run.beat] ?? null) : null;
}

/** M20: a mounted pursuit beat. */
export const isCorridorBeat = (b: BeatDef) => b.corridor !== '';
/** M20: a greenhouse room beat. */
export const isRoomBeat = (b: BeatDef) => b.room !== '';

/** M28: an arena beat (its waves, scenery and objectives). */
export const isArenaBeat = (b: BeatDef) => b.arena >= 0;

/** Encounters a beat holds: its camera locks, or a room's waves (one), or none. */
export function lockCount(beat: BeatDef): number {
  if (isRoomBeat(beat)) return (ROOMS[roomIndex(beat.room)]?.arena ?? -1) >= 0 ? 1 : 0;
  if (isArenaBeat(beat)) return (ARENAS[beat.arena]?.waves.length ?? 0) > 0 ? 1 : 0;
  if (isCorridorBeat(beat)) return 0;
  return beat.locks.length;
}

/** Frames a finished pursuit stays on screen before the fade to the next beat. */
export const PURSUIT_HOLD = 120;

function zeroStats(): RunStats {
  return {
    frames: 0,
    defeated: 0,
    surrendered: 0,
    fled: 0,
    damageTaken: 0,
    food: 0,
    downs: 0,
    revives: 0,
    workersFreed: 0,
    clues: 0,
    evidence: 0,
    bestHits: 0,
    bestDamage: 0,
    reciprocal: 0,
    accord: 0,
    calls: 0,
    callsBroken: 0,
    breachesStopped: 0,
    breachesDone: 0,
    grenadeDamage: 0,
  };
}

function idleChannel(): ChannelState {
  return { kind: ChannelKind.None, target: 0, progress: 0, need: 0 };
}

type HeroFactory = (world: World, slot: number) => Fighter;
let makeHero: HeroFactory | null = null;
/** world.ts installs its hero constructor (avoids an import cycle). */
export function installHeroFactory(f: HeroFactory): void {
  makeHero = f;
}

/** M28: an empty journey record (M31b: with its withdrawal list when the stage has rivals). */
export function newJourney(def?: StageDef, picks: readonly number[] = []): RunJourney {
  const j: RunJourney = {
    rescues: [],
    cases: [],
    story: [],
    storyClear: [],
    breaks: 0,
    redirects: 0,
  };
  if (def?.beats.some((b) => b.withdraw)) j.withdrawals = [];
  // M32b: Stage 5's ledgers and transition facts (absent elsewhere: hashes unchanged).
  if (def && keepsStage5(def)) j.s5 = newStage5(picks);
  // M33b: Reedwater's Ledger, zones and custody (absent elsewhere: hashes unchanged). M36e:
  // Stage 6's Marshal custody runs on the M33 systems without Reedwater's record.
  if (def && keepsReedwater(def) && !keepsStage6(def)) j.rw = newReedwater();
  // M34d: the Medicine Road's run ledger and record (absent elsewhere: hashes unchanged).
  if (def && keepsMedicine(def)) Object.assign(j, newMedicineJourney(def));
  // M36e: Stage 6's record and route facts (absent elsewhere: hashes unchanged).
  if (def && keepsStage6(def)) Object.assign(j, newStage6Journey());
  // M37d: The Vanishing Survey's record and route facts (absent elsewhere: hashes unchanged).
  if (def && keepsSurvey(def)) Object.assign(j, newSurveyJourney());
  // M38d: The Road Between's record and route facts (absent elsewhere: hashes unchanged).
  if (def && keepsRoad(def)) Object.assign(j, newRoadJourney());
  // M39e: Stage 7's Hidden Ledger record and route facts (absent elsewhere: hashes unchanged).
  if (def && keepsStage7(def)) Object.assign(j, newStage7Journey());
  // M40f: Stage 8's Intervention record and route facts (absent elsewhere: hashes unchanged).
  if (def && keepsStage8(def)) Object.assign(j, newStage8Journey());
  return j;
}

/** M28: a copy of a journey record. */
function copyJourney(j: RunJourney): RunJourney {
  return {
    rescues: j.rescues.map((r) => ({ ...r })),
    cases: j.cases.map((c) => ({ ...c })),
    story: [...j.story],
    storyClear: [...j.storyClear],
    breaks: j.breaks,
    redirects: j.redirects,
    ...(j.brake !== undefined ? { brake: j.brake } : {}),
    ...(j.withdrawals ? { withdrawals: [...j.withdrawals] } : {}),
    ...(j.s5 ? { s5: copyStage5(j.s5) } : {}),
    ...(j.rw ? { rw: copyReedwater(j.rw) } : {}),
    ...withMedicine(j),
    ...(j.s6 ? { s6: copyRunStage6(j.s6) } : {}),
    ...withStage6(j),
    ...(j.vs ? { vs: copyRunSurvey(j.vs) } : {}),
    ...withSurvey(j),
    ...withRoad(j),
    ...withStage7(j),
    ...withStage8(j),
  };
}

/** M28: does a stage keep a journey record (it has arena beats)? */
export function hasJourney(def: StageDef): boolean {
  return def.beats.some(isArenaBeat);
}

/** A fresh run of stage `stage` at `difficulty`, starting at `beat` (Lab practice: later). */
export function newRun(stage: number, difficulty: number, beat = 0): StageRun {
  const def = STAGES[stage]!;
  const run: StageRun = {
    stage,
    difficulty,
    startBeat: beat,
    beat,
    phase: RunPhase.Walk,
    phaseFrame: 0,
    locksDone: 0,
    floorX: 0,
    continues: def.continues[difficulty] ?? 0,
    continuesUsed: 0,
    checkpoint: null,
    workers: [],
    pickups: [],
    cacheOpen: false,
    clue: 0,
    evidence: 0,
    channel: [idleChannel(), idleChannel()],
    lastHealth: [0, 0],
    downedAt: [-1, -1],
    counted: [],
    stats: zeroStats(),
    workersTotal: def.beats.reduce((n, b) => n + b.workers.length, 0),
    cluesTotal: def.beats.reduce((n, b) => n + (b.clue ? 1 : 0) + (b.evidence ? 1 : 0), 0),
    event: { kind: RunEvent.None, frame: 0, detail: 0 },
    ledger: [],
    response: [],
    branches: def.beats.map(() => BranchOutcome.Skipped),
    intercept: 0,
    capture: null,
    carry: [null, null],
    assist: false,
    resume: RunPhase.Walk,
  };
  if (hasJourney(def)) run.journey = newJourney(def);
  return run;
}

function event(world: World, kind: number, detail = 0): void {
  world.run!.event = { kind, frame: world.frame, detail };
}

function heroes(world: World): Fighter[] {
  return world.bodies.filter((b) => b.team === 'hero');
}

export function isDowned(f: Fighter): boolean {
  return f.team === 'hero' && f.ko && f.state === MoveState.Defeated;
}

/** The heroes' centre x (fixed point), living heroes first; 0 without heroes. */
function centreX(world: World): number {
  // M32b: a Field Protector supporter stays at its post; the fighter leads.
  const all = heroes(world).filter((h) => !h.ext?.support);
  const up = all.filter((h) => !h.ko);
  const list = up.length > 0 ? up : all;
  if (list.length === 0) return 0;
  return Math.trunc(list.reduce((s, h) => s + h.x, 0) / list.length);
}

/** A hero standing up again after a revive or a rejoin, with `percent` of its Health. */
function raise(f: Fighter, percent: number): void {
  f.ko = false;
  f.health = Math.max(1, Math.trunc((f.maxHealth * percent) / 100));
  f.state = MoveState.GetUp;
  f.stateFrame = 0;
  f.stun = REACTION.getUpFrames;
  f.vx = 0;
  f.vz = 0;
  f.vy = 0;
  f.y = 0;
  f.ctx = emptyContext();
  f.protectedRecovery = false;
  f.groundWindow = 0;
}

/**
 * Begins beat `n`: a fresh strip (bounds, scenery, weapons, food, workers, clue), the
 * heroes at its entry with their Health and meter, the quiet base encounter, and the
 * checkpoint when the beat takes one (not when a continue is restoring it). M20: a
 * corridor beat mounts the heroes on a pursuit; a room beat builds its greenhouse room
 * (its waves start at once); weapons carried from the last on-foot beat come along.
 */
export function enterBeat(world: World, n: number, record = true): void {
  const run = world.run!;
  const def = STAGES[run.stage]!;
  const beat = def.beats[n]!;
  run.beat = n;
  run.phase = RunPhase.Walk;
  run.phaseFrame = world.frame;
  run.locksDone = 0;
  run.floorX = 0;
  run.counted = [];
  run.cacheOpen = false;
  run.clue = beat.clue ? 1 : 0;
  run.evidence = 0;
  run.channel = [idleChannel(), idleChannel()];
  run.workers = beat.workers.map((w) => ({
    x: fx(w.x),
    z: fx(w.z),
    look: w.look,
    state: WorkerState.Bound,
    since: world.frame,
  }));
  run.pickups = pantry(world, beat.pickups);
  world.bounds = { minX: 0, maxX: fx(beat.width), minZ: FLOOR_MIN_Z, maxZ: FLOOR_MAX_Z };
  world.projectiles = [];
  world.items = [];
  world.bodies = world.bodies.filter((b) => b.team === 'hero');
  world.pursuit = null;
  world.greenhouse = null;
  world.encounter = null;
  if (run.journey) {
    // M28: the last arena beat's objectives and shared scenery stay behind.
    delete world.objectives;
    delete world.shared;
    // M32b: the last arena's story actors and fires stay behind (body ids are reused).
    if (world.m32) {
      world.m32.actors = [];
      world.m32.burning = [];
    }
    // M34d: the last arena's convoy, gang and truck stay behind.
    delete world.m34;
    // M36e: the last arena's district, crew and custody stay behind (the run record keeps them).
    if (run.journey.s6r) {
      delete world.m36;
      delete world.m33;
    }
    // M37d: the last arena's cases, carriers and machinery stay behind (the run record keeps them).
    if (run.journey.vsr) {
      delete world.m37;
      delete world.m33;
    }
    // M38d: the last arena's caravan, racket and custody stay behind (the run record keeps them).
    if (run.journey.rbr) {
      delete world.m38;
      delete world.m33;
    }
    // M39e: the last arena's floor, crew, Wenshou and custody stay behind (the run record keeps them).
    if (run.journey.hlr) {
      delete world.m39;
      delete world.m33;
    }
    // M40f: the last arena's floor, Compact force, Wenshou, leaders and custody stay behind.
    if (run.journey.pkr) {
      delete world.m40;
      delete world.m33;
    }
  }
  const layout: StageLayout | null = beat.layout === 'mill' ? LAB_LAYOUT : null;
  world.environment = layout ? createEnvironment(layout) : emptyEnvironment();
  if (layout)
    for (const i of layout.items) spawnItem(world, weaponIndex(i.weapon), fx(i.x), fx(i.z));
  for (const h of heroes(world)) {
    // A hero still down when the beat ends returns at this encounter boundary (D8).
    if (h.ko) raise(h, def.rules.rejoinPercent);
    placeHero(world, h, beat);
  }
  run.downedAt = [-1, -1];
  // The checkpoint keeps what the heroes carry into the beat, before they take it out.
  const checkpoint = beat.checkpoint && record;
  if (checkpoint) takeCheckpoint(world);
  if (isCorridorBeat(beat)) {
    setupPursuit(world, corridorIndex(beat.corridor), run.difficulty, run.assist);
    // M34d: each hero's bike from the Medicine Road record.
    enterMedicineCorridor(world);
    // M40f: the Hub ride from the run's Intervention record (the Yard's route state).
    enterStage8Corridor(world);
  } else if (isRoomBeat(beat)) {
    setupGreenhouse(world, roomIndex(beat.room), run.difficulty);
    for (const h of heroes(world)) placeHero(world, h, beat);
    // setupGreenhouse built the room's encounter (none for a quiet room).
    const enc = world.encounter as Encounter | null;
    if (enc) {
      enc.start = world.frame;
      // M19/M20: the latest intercept's outcome is the boss room's opening.
      enc.opening = run.intercept;
      run.phase = RunPhase.Locked;
    }
  } else if (isArenaBeat(beat)) {
    enterArena(world, beat);
  } else {
    world.encounter = newEncounter(beat.base, run.difficulty, world.frame);
    world.encounter.result = Result.Waiting;
  }
  if (!isCorridorBeat(beat)) unpack(world);
  updateView(world);
  event(world, RunEvent.BeatStart, n);
  if (checkpoint) event(world, RunEvent.Checkpoint, n);
  // M28: the beat's story moment (a flag in the journey record; the game shows it).
  const j = run.journey;
  if (j && beat.story && !j.story.includes(n)) j.story.push(n);
}

/**
 * M31b: a hero joined an arena beat in progress (the second player's first input): the
 * beat's co-op items (the second hero's lunchbox, the co-op provisions) appear then, once.
 */
export function joinCoopItems(world: World): void {
  const run = world.run;
  const beat = run ? beatOf(world) : null;
  if (!run || !beat || !isArenaBeat(beat) || !world.encounter) return;
  if (heroes(world).length !== 2) return;
  const lay = arenaLayout(beat.arena);
  for (const i of lay?.items ?? [])
    if (i.coop && (i.min ?? 0) <= run.difficulty && run.difficulty <= (i.max ?? 9))
      spawnItem(world, weaponIndex(i.weapon), fx(i.x), fx(i.z));
}

/**
 * M28: an arena beat's encounter: its scenery (weapons, food, breakables, movers), devices,
 * waves and M25 objectives. People the run already took to safety wait at their shelter
 * and sealed cases stay sealed (a continue never erases nor repeats a rescue or evidence).
 */
function enterArena(world: World, beat: BeatDef): void {
  const run = world.run!;
  const enc = newEncounter(beat.arena, run.difficulty, world.frame);
  world.encounter = enc;
  const lay = arenaLayout(beat.arena);
  if (lay) {
    world.environment = createEnvironment(lay);
    // M31b: a co-op item (the second hero's lunchbox) only when two heroes play.
    const coop = heroes(world).length >= 2;
    for (const i of lay.items)
      if ((i.min ?? 0) <= run.difficulty && run.difficulty <= (i.max ?? 9) && (!i.coop || coop))
        spawnItem(world, weaponIndex(i.weapon), fx(i.x), fx(i.z));
    setupSharedScenery(world, lay);
  }
  setupDevices(world);
  setupObjectives(world, beat.arena);
  // M32b: the arena's M32 systems, with the run record's injury, carry and supporter.
  enterStage5(world);
  // M33b: the arena's M33 systems, with the run record's Ledger, zones, custody and Cassian.
  enterReedwater(world);
  // M34d: the convoy and gang systems, with the run record's Ledger, bikes and Luo.
  if (run.journey?.mr) enterMedicine(world, STAGES[run.stage]!);
  // M36e: the district, crew and custody systems, with the Stage 6 run record.
  if (run.journey?.s6r) enterStage6(world);
  // M37d: the evidence, custody and machinery systems, with The Vanishing Survey's run record.
  if (run.journey?.vsr) enterSurvey(world);
  // M38d: custody, the caravan and the racket, with The Road Between's run record.
  if (run.journey?.rbr) enterRoad(world);
  // M39e: the Hidden Ledger floor, crew, Wenshou, Silas and custody, with Stage 7's run record.
  if (run.journey?.hlr) enterStage7(world);
  // M40f: the Intervention rooms (M40b–M40e) with Stage 8's run record.
  if (run.journey?.pkr) enterStage8(world);
  const o = world.objectives;
  const defs = objectiveDefs(world);
  const j = run.journey;
  if (o && defs && j) {
    for (const r of j.rescues) {
      if (r.beat !== run.beat) continue;
      const u = o.units[r.unit];
      const d = defs.units[r.unit];
      if (!u || !d) continue;
      const last = d.route[d.route.length - 1];
      u.phase = UnitPhase.Safe;
      u.locked = true;
      u.count = r.count;
      u.leg = Math.max(0, d.route.length - 1);
      if (last) {
        u.x = fx(last.x);
        u.z = fx(last.z);
      }
    }
    // M29: every case the run recorded comes back as it was left (sealed, or collected,
    // disturbed or recovered when the heroes walked on); a continue never resets it.
    for (const c of j.cases) {
      if (c.beat !== run.beat) continue;
      const k = o.cases[c.case];
      if (!k) continue;
      k.state = c.state;
      k.disturbed = c.disturbed;
    }
  }
  if ((ARENAS[beat.arena]?.waves.length ?? 0) > 0) run.phase = RunPhase.Locked;
  else enc.result = Result.Waiting;
}

/**
 * M28: people who reached shelter and cases sealed this frame go into the journey record
 * (once each); `leaving` also records the rest as the beat leaves them.
 */
function recordObjectives(world: World, leaving: boolean): void {
  const run = world.run!;
  const j = run.journey;
  const o = world.objectives;
  if (!j || !o || !isArenaBeat(beatOf(world)!)) return;
  o.units.forEach((u, i) => {
    if (!u.locked && !(leaving && u.phase !== UnitPhase.Captive)) return;
    if (j.rescues.some((r) => r.beat === run.beat && r.unit === i)) return;
    j.rescues.push({ beat: run.beat, unit: i, count: u.count, recovered: recoveryDone(world, i) });
    event(world, RunEvent.Rescued, i);
  });
  o.cases.forEach((c, i) => {
    if (c.state !== CaseState.Sealed && !(leaving && c.state !== CaseState.Present)) return;
    // M29: a case left unsealed and finished on a replay of the beat updates its record.
    const had = j.cases.find((x) => x.beat === run.beat && x.case === i);
    if (had) {
      had.state = c.state;
      had.disturbed = c.disturbed;
      return;
    }
    j.cases.push({ beat: run.beat, case: i, state: c.state, disturbed: c.disturbed });
  });
}

/**
 * M30: has unit `i`'s contextual recovery (an optional case with `recovers: <unit id>`) been
 * done in this arena (1) or not (0)? Read when the unit reaches shelter, which locks it.
 */
function recoveryDone(world: World, i: number): number {
  const o = world.objectives;
  const defs = objectiveDefs(world);
  const id = defs?.units[i]?.id;
  if (!o || !defs || !id) return 0;
  return defs.cases.some((d, k) => d.recovers === id && o.cases[k]?.state !== CaseState.Present)
    ? 1
    : 0;
}

/** Depth band of an on-foot beat (a corridor sets its own road band). */
const FLOOR_MIN_Z = fx(620);
const FLOOR_MAX_Z = fx(1000);

/** M20: weapons the heroes carried out of the last on-foot beat go back into their hands. */
function unpack(world: World): void {
  const run = world.run!;
  for (const h of heroes(world)) {
    const c = run.carry[h.slot];
    if (!c) continue;
    const item = spawnItem(world, c.def, h.x, h.z);
    item.integrity = c.integrity;
    item.ammo = c.ammo;
    claim(world, h, item);
    run.carry[h.slot] = null;
  }
}

/**
 * M20: the beat the heroes leave. An on-foot beat hands its held weapons to the carry
 * (a grenade never carries); a room beat adds its Ledger assets to the stage record (and
 * Marek's capture when he was in it); a corridor beat adds its Response Record and the
 * intercept's outcome; a branch beat settles its outcome. Returns the branch outcome, or -1.
 */
function leaveBeat(world: World, next = -1): number {
  const run = world.run!;
  const beat = beatOf(world)!;
  // M36e: Stage 6's record, the ride's Yard state, a branch left behind.
  leaveStage6(world, STAGES[run.stage]!, next);
  // M39e: Stage 7's record (the corridor's gates), a branch rejoined or declined.
  leaveStage7(world, STAGES[run.stage]!, next);
  // M40f: Stage 8's record (the Hub's gates), a fork declined.
  leaveStage8(world, STAGES[run.stage]!, next);
  if (isCorridorBeat(beat)) {
    const p = world.pursuit;
    if (p) {
      const rec = responseRecord(p);
      run.response.push({
        beat: run.beat,
        scores: rec.lines.map((l) => l.score),
        rewinds: p.record.rewinds,
        mastery: rec.mastery,
      });
      if (CORRIDORS[p.corridor]?.boss) run.intercept = p.marek === 3 ? 0 : p.marek;
      if (run.journey) run.journey.breaks += p.record.crashes;
      leaveMedicineCorridor(world);
    }
    return -1;
  }
  recordObjectives(world, true);
  leaveStage5(world);
  leaveReedwater(world);
  leaveMedicine(world);
  // M37d: the Council handoff at the room's transition, a completed branch's record bit.
  leaveSurvey(world, STAGES[run.stage]!);
  // M38d: groups left behind at a link's end, the branch's record bit.
  leaveRoad(world, STAGES[run.stage]!);
  for (const h of heroes(world)) {
    const item = h.item !== 0 ? world.items.find((i) => i.id === h.item) : undefined;
    run.carry[h.slot] =
      item &&
      WEAPONS[item.def]?.id !== GREENHOUSE?.grenade.weapon &&
      !isObjective(item.def) &&
      // M36e (§17.4): the heavy gun never leaves the apron.
      WEAPONS[item.def]?.id !== 'm24-heavy-gun'
        ? { def: item.def, integrity: item.integrity, ammo: item.ammo }
        : null;
  }
  recordRoom(world);
  if (!beat.branch) return -1;
  const outcome = branchMet(world, beat) ? BranchOutcome.Completed : BranchOutcome.Failed;
  run.branches[run.beat] = outcome;
  return outcome;
}

/** A room beat's Ledger assets go into the stage record (once per visit). */
function recordRoom(world: World): void {
  const run = world.run!;
  const gh = world.greenhouse;
  if (!gh || !isRoomBeat(beatOf(world)!)) return;
  if (run.ledger.some((a) => a.beat === run.beat)) return;
  for (const a of gh.assets)
    run.ledger.push({
      beat: run.beat,
      name: a.name,
      kind: a.kind,
      condition: a.condition,
      state: a.state,
    });
}

/** Is a branch beat's goal met now (workers freed, record found, assets kept)? */
export function branchMet(world: World, beat: BeatDef): boolean {
  const run = world.run!;
  const b = beat.branch;
  if (!b) return false;
  if (b.workers && run.workers.some((w) => w.state === WorkerState.Bound)) return false;
  if (b.clue && run.clue !== 2) return false;
  // M28: every protected person of the arena freed (on the way to, or at, shelter).
  if (b.units && (world.objectives?.units ?? []).some((u) => u.phase === UnitPhase.Captive))
    return false;
  // M32b: every case of the arena taken and the named structures standing.
  if (!stage5BranchMet(world, beat)) return false;
  // M34d: the beacon lit, the parcel delivered.
  if (!medicineBranchMet(world)) return false;
  // M36e: the microgrid stabilized, the three robots saved.
  if (!stage6BranchMet(world, beat)) return false;
  // M37d: the Survey branch's room cleared and its artifacts sealed.
  if (!surveyBranchMet(world, beat)) return false;
  // M38d: the Cache Hut cleared and its chest opened.
  if (!roadBranchMet(world)) return false;
  // M39e: the Stage 7 branch's authored steps up to its transfer.
  if (!stage7BranchMet(world, beat)) return false;
  // M40f: the Stage 8 branch's authored steps up to Rejoined.
  if (!stage8BranchMet(world, beat)) return false;
  const assets = world.greenhouse?.assets ?? [];
  return b.assets.every((name) => {
    const a = assets.find((x) => x.name === name);
    return !!a && a.state <= b.keep;
  });
}

function placeHero(world: World, h: Fighter, beat: BeatDef): void {
  h.x = fx(beat.heroX + h.slot * 120);
  h.z = fx(800 + h.slot * 100);
  h.y = 0;
  h.vx = 0;
  h.vz = 0;
  h.vy = 0;
  h.facing = 1;
  if (!h.ko) {
    h.state = MoveState.Idle;
    h.stateFrame = 0;
    h.stun = 0;
    // 2026-12-01: a hero launched into its protected air recovery as the beat changed
    // stood up in the next beat still protected, so no enemy would ever attack it (found
    // when Mara stood idle for minutes). The new beat starts every hero actionable.
    h.protectedRecovery = false;
    h.airRecover = false;
    h.groundWindow = 0;
    h.bounce = 0;
  }
  h.item = 0;
  h.wkit = -1;
  h.breakPending = false;
  h.grabId = 0;
  h.grabbedBy = 0;
  h.thrownBy = 0;
  h.cinematic = false;
  h.ctx = emptyContext();
  h.handoff = 0;
  world.run!.lastHealth[h.slot] = h.health;
}

function takeCheckpoint(world: World): void {
  const run = world.run!;
  const meter = [0, 0];
  for (const h of heroes(world)) meter[h.slot] = h.meter;
  run.checkpoint = {
    beat: run.beat,
    meter,
    stats: { ...run.stats },
    ...records(run),
  };
  if (run.journey) run.checkpoint.journey = copyJourney(run.journey);
}

/**
 * M32b (Stage 5 plan decision 5, review 17 check 5): the transition snapshot. At the
 * injury's first frame the run's checkpoint becomes this beat with Rovan's values now: a
 * defeat after the injury restores here (his values resumed, the Broken Wagon spent, the
 * injury and the hand-over kept), never the checkpoint before it.
 */
function takeSnapshot(world: World): void {
  takeCheckpoint(world);
  const s5 = world.run!.checkpoint!.journey?.s5;
  if (s5) s5.snapshot = bossNow(world);
}

/** M32b: every required evidence anchor of the arena is Authenticated (sealed). */
function anchorsSealed(world: World): boolean {
  const o = world.objectives;
  const defs = objectiveDefs(world);
  return !o || o.cases.every((c, i) => !defs?.cases[i]?.required || c.state === CaseState.Sealed);
}

/** M20: copies of the stage records a checkpoint keeps. */
function records(
  r: Pick<RunCheckpoint, 'ledger' | 'response' | 'branches' | 'intercept' | 'carry'>,
): Pick<RunCheckpoint, 'ledger' | 'response' | 'branches' | 'intercept' | 'carry'> {
  return {
    ledger: r.ledger.map((a) => ({ ...a })),
    response: r.response.map((x) => ({ ...x, scores: [...x.scores] })),
    branches: [...r.branches],
    intercept: r.intercept,
    carry: r.carry.map((c): RunCarry | null => (c ? { ...c } : null)),
  };
}

/**
 * A continue: every hero comes back with `continuePercent` Health and the checkpoint's
 * meter, the counters return to the checkpoint (the clock keeps running) and the beat
 * starts again. Without a checkpoint yet, the run's start counts as one.
 */
export function restoreCheckpoint(world: World): void {
  const run = world.run!;
  const def = STAGES[run.stage]!;
  const cp = run.checkpoint ?? {
    beat: 0,
    meter: [0, 0],
    stats: zeroStats(),
    ledger: [],
    response: [],
    branches: def.beats.map(() => BranchOutcome.Skipped),
    intercept: 0,
    carry: [null, null],
  };
  const frames = run.stats.frames;
  run.stats = { ...cp.stats, frames, downs: run.stats.downs, revives: run.stats.revives };
  Object.assign(run, records(cp));
  // M28: the checkpoint's journey, keeping every rescue and case record since (a continue
  // never erases a rescue, a condition or evidence, nor lets them happen twice). M29: every
  // case record (not only sealed ones: the record left disturbed stays disturbed) and
  // Tomas's story moments (the cabin sighting is not shown twice).
  const now = run.journey;
  if (now) {
    const back = cp.journey ? copyJourney(cp.journey) : newJourney();
    for (const r of now.rescues)
      if (!back.rescues.some((x) => x.beat === r.beat && x.unit === r.unit))
        back.rescues.push({ ...r });
    back.cases = now.cases.map((c) => ({ ...c }));
    for (const b of now.story) if (!back.story.includes(b)) back.story.push(b);
    for (const b of now.storyClear) if (!back.storyClear.includes(b)) back.storyClear.push(b);
    // M31b: a rival's withdrawal is not shown (nor recorded) twice.
    if (now.withdrawals) {
      back.withdrawals ??= [];
      for (const b of now.withdrawals) if (!back.withdrawals.includes(b)) back.withdrawals.push(b);
    }
    // M32b: the injury, the warning and the support actions used never reverse.
    if (now.s5 && back.s5) back.s5 = mergeStage5(back.s5, now.s5);
    else if (now.s5) back.s5 = copyStage5(now.s5);
    // M33b: nothing of Reedwater's record reopens, repeats or improves.
    if (now.rw && back.rw) back.rw = mergeReedwater(back.rw, now.rw);
    else if (now.rw) back.rw = copyReedwater(now.rw);
    // M34a: the Medicine Road ledger never erases an incident or reopens a repair.
    if (now.mr && back.mr) back.mr = mergeRunMedicine(back.mr, now.mr);
    else if (now.mr) back.mr = copyRunMedicine(now.mr);
    // M34d: bikes, incidents and Luo's phases never reverse; his carried values come back.
    if (now.mrd && back.mrd) back.mrd = mergeMedRoad(back.mrd, now.mrd);
    else if (now.mrd) back.mrd = mergeMedRoad(now.mrd, now.mrd);
    // M36a: Stage 6's record never repairs, refills or improves (§22.2).
    if (now.s6 && back.s6) back.s6 = mergeRunStage6(back.s6, now.s6);
    else if (now.s6) back.s6 = copyRunStage6(now.s6);
    // M36e: incidents, waits, bikes, escorts and taken placements never reverse.
    if (now.s6r) back.s6r = mergeS6Route(back.s6r ?? now.s6r, now.s6r);
    // M37a: nothing of The Vanishing Survey's record improves, repeats or reopens (§21).
    if (now.vs && back.vs) back.vs = mergeRunSurvey(back.vs, now.vs);
    else if (now.vs) back.vs = copyRunSurvey(now.vs);
    // M37d: written property clusters, attribution, Highlights and time never reverse.
    if (now.vsr) back.vsr = mergeVsRoute(back.vsr ?? now.vsr, now.vsr);
    // M38d: nothing of The Road Between's record improves; racket counts never repeat.
    if (now.rb) back.rb = mergeRoadRecord(back.rb ?? now.rb, now.rb);
    if (now.rbr) back.rbr = mergeRbRoute(back.rbr ?? now.rbr, now.rbr);
    // M39e (§15): nothing of the Hidden Ledger record improves; Silas restarts from the anchor.
    if (now.hl) {
      const a = ARENAS[def.beats[cp.beat]?.arena ?? -1];
      back.hl = mergeHlRecord(back.hl ?? now.hl, now.hl, !!a?.hidden?.silas);
    }
    if (now.hlr) back.hlr = mergeHlRoute(back.hlr ?? now.hlr, now.hlr);
    // M40f (§17): nothing of the Intervention record improves; Rhea restarts from her anchor.
    if (now.pk) back.pk = mergePkRecord(back.pk ?? now.pk, now.pk, stage8RheaBeat(def, cp.beat));
    if (now.pkr) back.pkr = mergePkRoute(back.pkr ?? now.pkr, now.pkr);
    run.journey = back;
  }
  run.capture = null;
  rebuildHeroes(world, def.rules.continuePercent, cp.meter);
  enterBeat(world, cp.beat, false);
  event(world, RunEvent.ContinueUsed, run.continues);
}

/** No continue left: the stage starts again from beat 1 with fresh continues (D8). */
function restartStage(world: World): void {
  const run = world.run!;
  const fresh = newRun(run.stage, run.difficulty, 0);
  fresh.assist = run.assist;
  if (run.aids) fresh.aids = run.aids;
  if (run.remix) fresh.remix = true;
  // M32b: the heroes the run started with return (a hand-over is undone by the restart).
  const picks = run.journey?.s5?.picks;
  if (picks && fresh.journey?.s5) {
    fresh.journey.s5.picks = [...picks];
    picks.forEach((h, slot) => {
      if (world.playerHero[slot] !== undefined) world.playerHero[slot] = h;
    });
  }
  world.run = fresh;
  rebuildHeroes(world, 100, [0, 0]);
  enterBeat(world, 0, false);
  takeCheckpoint(world);
  event(world, RunEvent.StageRestart, 0);
}

function rebuildHeroes(world: World, percent: number, meter: readonly number[]): void {
  if (!makeHero) throw new Error('hero factory not installed');
  world.bodies = heroes(world).map((h) => {
    const f = makeHero!(world, h.slot);
    f.health = Math.max(1, Math.trunc((f.maxHealth * percent) / 100));
    f.meter = meter[h.slot] ?? 0;
    return f;
  });
  world.bodies.sort((a, b) => a.id - b.id);
}

/** Starts a run on a fresh world (createWorld option `stage`). */
export function setupStage(
  world: World,
  stage: number,
  difficulty: number,
  beat = 0,
  assist = false,
  aids = 0,
  remix = false,
): void {
  world.run = newRun(stage, difficulty, beat);
  if (remix) world.run.remix = true;
  // M31b: Guided Road Control is the pursuit's steering assistance.
  world.run.assist = assist || (aids & Aid.Road) !== 0;
  if (aids) world.run.aids = aids;
  if (world.run.journey?.s5) world.run.journey.s5.picks = [...world.playerHero];
  world.dummy.refill = false;
  enterBeat(world, beat, false);
  // The start (or the practice beat) is the implicit first checkpoint, never announced.
  takeCheckpoint(world);
  if (STAGES[stage]!.beats[beat]!.checkpoint) event(world, RunEvent.Checkpoint, beat);
}

// --- per frame --------------------------------------------------------------------------

/**
 * Stage flow before anyone moves: camera locks starting and clearing, the exit and the
 * beat transitions, and the defeat banner followed by a continue or the restart.
 */
export function stepRun(world: World): void {
  const run = world.run;
  if (!run) return;
  const def = STAGES[run.stage]!;
  const beat = def.beats[run.beat]!;
  const enc = world.encounter;
  if (run.phase !== RunPhase.Complete) run.stats.frames += 1;
  switch (run.phase) {
    case RunPhase.Defeat:
      if (world.frame - run.phaseFrame < def.rules.defeatHold) return;
      // HOMECOMING: the latest checkpoint returns without spending a continue (no
      // checkpoint yet: the stage starts again).
      if (sessionCheat(world, Cheat.HOMECOMING)) {
        if (run.checkpoint) restoreCheckpoint(world);
        else restartStage(world);
      } else if (run.continues > 0) {
        run.continues -= 1;
        run.continuesUsed += 1;
        restoreCheckpoint(world);
      } else restartStage(world);
      return;
    case RunPhase.Transition: {
      const t = world.frame - run.phaseFrame;
      const half = Math.trunc(def.rules.transition / 2);
      if (t === half) {
        const next = nextBeat(world);
        const outcome = leaveBeat(world, next);
        enterBeat(world, next);
        // enterBeat starts a Walk (or a room's Locked) phase; the fade's second half runs.
        world.run!.resume = world.run!.phase;
        run.phase = RunPhase.Transition;
        run.phaseFrame = world.frame - half;
        // A branch's outcome is the notice, unless the new beat announces its checkpoint.
        if (outcome >= 0 && run.event.kind !== RunEvent.Checkpoint)
          event(world, RunEvent.BranchEnd, outcome);
      } else if (t >= def.rules.transition) {
        run.phase = run.resume;
        run.phaseFrame = world.frame;
      }
      return;
    }
    case RunPhase.Locked:
      if (enc && enc.result === Result.Cleared) clearLock(world, beat);
      return;
    case RunPhase.Walk: {
      if (isCorridorBeat(beat)) {
        // M20: the pursuit's finish shows a moment, then the fade to the next beat.
        const p = world.pursuit;
        if (p && p.phase === PursuitPhase.Complete && world.frame - p.phaseFrame >= PURSUIT_HOLD) {
          run.phase = RunPhase.Transition;
          run.phaseFrame = world.frame;
        }
        return;
      }
      const lock = isRoomBeat(beat) ? undefined : beat.locks[run.locksDone];
      const cx = centreX(world);
      if (lock && cx >= fx(lock.at)) {
        startLock(world, run.locksDone);
        return;
      }
      if (!lock && exitOpen(world) && cx >= fx(beat.width - def.rules.exitMargin)) {
        run.phase = RunPhase.Transition;
        run.phaseFrame = world.frame;
      }
      return;
    }
    default:
      return;
  }
}

/** The beat's exit is open: every lock cleared, every worker free, not the last beat. */
export function exitOpen(world: World): boolean {
  const run = world.run;
  const beat = beatOf(world);
  if (!run || !beat) return false;
  if (beat.next.length === 0) return false;
  if (run.locksDone < lockCount(beat)) return false;
  if (!run.workers.every((w) => w.state !== WorkerState.Bound)) return false;
  // M28: nobody is left bound and the research record is never left behind.
  const o = world.objectives;
  if (o && isArenaBeat(beat)) {
    if (o.units.some((u) => u.phase === UnitPhase.Captive)) return false;
    // M30: an optional case (a group's recovery) never holds the exit.
    const defs = objectiveDefs(world);
    if (o.cases.some((c, i) => c.state === CaseState.Present && !defs?.cases[i]?.optional))
      return false;
    // M31b (Stage 4 §7.4): a breach is recovered before the heroes move on.
    if (o.cases.some((c, i) => c.state === CaseState.Disturbed && defs?.cases[i]?.commit))
      return false;
    // M32b (Stage 5 §7.4): an evidence anchor is Authenticated before the heroes move on.
    if (o.cases.some((c, i) => c.state !== CaseState.Sealed && defs?.cases[i]?.required))
      return false;
  }
  // M33b (Reedwater §8.3, §10.2): no beat starts across a custody or before the civilians
  // reach their boundary (so the deck waits for the passengers).
  const m = world.m33;
  if (m && run.journey?.rw) {
    if (custodyPending(world)) return false;
    if (m.zones.some((z) => z.state !== 2)) return false;
  }
  // M34d (Medicine Road §7): repairs, clearances and lights done, the truck parked, and no
  // case left Displaced.
  if (!medicineExitOpen(world)) return false;
  // M36e (Stage 6): corridors safe, the courier captured, the loads recovered, the custody
  // done, and a branch left behind only after the confirmation at the exit.
  if (!stage6ExitOpen(world, STAGES[run.stage]!, beat, nextBeat(world))) return false;
  // M37d (The Vanishing Survey §9–§14): no case carried, every item tagged or waiting on.
  if (!surveyExitOpen(world, STAGES[run.stage]!, nextBeat(world))) return false;
  // M38d (The Road Between): every crate back on the truck, the rocks cleared, the truck through.
  if (!roadExitOpen(world)) return false;
  // M39e (Stage 7): the room's records secured, its groups safe, its own goal done.
  if (!stage7ExitOpen(world)) return false;
  // M40f (Stage 8): no beat starts across a custody.
  if (!stage8ExitOpen(world)) return false;
  return true;
}

function startLock(world: World, n: number): void {
  const run = world.run!;
  const lock = beatOf(world)!.locks[n]!;
  run.phase = RunPhase.Locked;
  run.phaseFrame = world.frame;
  run.counted = [];
  world.bounds = { ...world.bounds, minX: fx(lock.view), maxX: fx(lock.view) + VIEW_WIDTH };
  world.encounter = newEncounter(lock.arena, run.difficulty, world.frame);
  setupDevices(world);
  for (const h of heroes(world))
    h.x = Math.max(world.bounds.minX, Math.min(world.bounds.maxX, h.x));
  updateView(world);
  event(world, RunEvent.LockStart, n);
}

function clearLock(world: World, beat: BeatDef): void {
  const run = world.run!;
  const room = isRoomBeat(beat) || isArenaBeat(beat);
  const lock = room ? undefined : beat.locks[run.locksDone]!;
  run.locksDone += 1;
  run.phase = RunPhase.Walk;
  run.phaseFrame = world.frame;
  run.floorX = lock ? fx(lock.view) : 0;
  world.bounds = { ...world.bounds, minX: run.floorX, maxX: fx(beat.width) };
  // M20: Marek's capture record, as the boss room leaves it.
  const boss = world.encounter?.boss;
  if (room && boss && boss.capture > 0)
    run.capture = {
      route: boss.capture,
      gunLost: boss.gunLost,
      gunAmmo: boss.gunAmmo,
      scorch: boss.scorch,
      scorchStops: boss.scorchStops,
      intercept: boss.intercept,
    };
  // M28: Garran's winch redirects, and the beat's story moment once it is cleared.
  const j = run.journey;
  if (j && boss) j.redirects = boss.redirects ?? 0;
  // M30: a one-shot brake (triggered loads with a fixed cycle count): held or released.
  const brake = world.shared?.movers.filter((m) => m.trigger && m.cycles > 0) ?? [];
  if (j && boss && brake.length > 0)
    j.brake = brake.some((m) => m.done > 0 || (m.released ?? 0) > 0 || m.phase !== 0) ? 2 : 1;
  // M32b: Qiao's warning runs at the clear when no gate channel started it.
  if (room) clearStage5(world);
  if (j && beat.storyClear && !j.storyClear.includes(run.beat)) {
    j.storyClear.push(run.beat);
    event(world, RunEvent.Story, 1);
  }
  // An encounter boundary: a downed hero nobody revived stands up again (D8).
  const def = STAGES[run.stage]!;
  for (const h of heroes(world))
    if (isDowned(h)) {
      raise(h, def.rules.rejoinPercent);
      run.downedAt[h.slot] = -1;
      run.lastHealth[h.slot] = h.health;
      event(world, RunEvent.Rejoined, h.slot);
    }
  if (beat.evidence && run.locksDone >= lockCount(beat)) {
    run.evidence = 1;
    event(world, room ? RunEvent.EvidenceReady : RunEvent.RiverRestored, 0);
  } else if (exitOpen(world)) event(world, RunEvent.ExitOpen, 0);
  else event(world, RunEvent.LockClear, run.locksDone);
}

/**
 * Stage bookkeeping after everyone moved: the co-op tether, food, workers running home,
 * downed heroes and the defeat, enemy outcomes and damage taken.
 */
export function stepRunLate(world: World): void {
  const run = world.run;
  if (!run || run.phase === RunPhase.Transition) return;
  const def = STAGES[run.stage]!;
  const all = heroes(world);
  const up = all.filter((h) => !h.ko);
  // Co-op tether: both heroes stay inside the visibility zone.
  const enc = world.encounter;
  if (enc && up.length >= 2) {
    updateView(world);
    for (const h of up) h.x = Math.max(enc.viewMin + TETHER, Math.min(enc.viewMax - TETHER, h.x));
  }
  for (const h of all) {
    const last = run.lastHealth[h.slot] ?? h.health;
    if (h.health < last) run.stats.damageTaken += last - h.health;
    run.lastHealth[h.slot] = h.health;
  }
  // Food: walking over it while hurt eats it.
  const r = def.rules;
  for (const p of run.pickups) {
    if (p.taken) continue;
    const h = up.find(
      (x) =>
        x.health < x.maxHealth &&
        Math.abs(x.x - p.x) <= fx(r.pickupReachX) &&
        Math.abs(x.z - p.z) <= fx(r.pickupReachZ),
    );
    if (!h) continue;
    p.taken = true;
    // Recovery direction per difficulty (spec D.2): Hard and above restore less.
    const heal = Math.trunc((p.heal * (DIFFICULTIES[run.difficulty]?.recovery ?? 100)) / 100);
    h.health = Math.min(h.maxHealth, h.health + heal);
    run.lastHealth[h.slot] = h.health;
    run.stats.food += 1;
    event(world, RunEvent.Food, h.slot);
  }
  stepWorkers(world);
  recordObjectives(world, false);
  // M32b: the injury's first frame writes the transition snapshot (review 17 check 5).
  if (stepStage5(world)) takeSnapshot(world);
  stepReedwater(world);
  stepMedicine(world, STAGES[run.stage]!);
  if (run.journey?.s6r) {
    const b = def.beats[run.beat]!;
    const atExit =
      run.phase === RunPhase.Walk &&
      isArenaBeat(b) &&
      run.locksDone >= lockCount(b) &&
      centreX(world) >= fx(b.width - def.rules.exitMargin);
    stepStage6(world, def, atExit, nextBeat(world));
  }
  stepSurvey(world, def);
  stepRoad(world, def);
  stepStage7(world, def);
  stepStage8(world, def);
  countOutcomes(world);
  if (run.phase === RunPhase.Defeat || run.phase === RunPhase.Complete) return;
  for (const h of all)
    if (isDowned(h) && run.downedAt[h.slot] === -1) {
      run.downedAt[h.slot] = world.frame;
      run.stats.downs += 1;
      if (all.length >= 2) event(world, RunEvent.Downed, h.slot);
    }
  // M32b: a Field Protector supporter is out of the fight: the fighters decide the defeat.
  const fighters = all.filter((h) => !h.ext?.support);
  if (fighters.length > 0 && fighters.every(isDowned)) {
    run.phase = RunPhase.Defeat;
    run.phaseFrame = world.frame;
  }
}

function stepWorkers(world: World): void {
  const run = world.run!;
  const enc = world.encounter;
  for (const w of run.workers) {
    if (w.state === WorkerState.Freed && world.frame - w.since >= WORKER_CHEER) {
      w.state = WorkerState.Leaving;
      w.since = world.frame;
    } else if (w.state === WorkerState.Leaving) {
      w.x -= WORKER_RUN;
      const gone = enc ? enc.viewMin - fx(200) : 0;
      if (w.x < gone || w.x < 0) {
        w.state = WorkerState.Safe;
        w.since = world.frame;
      }
    }
  }
}

function countOutcomes(world: World): void {
  const run = world.run!;
  // M11: the best combo the heroes landed (hits and damage of an enemy's open context).
  for (const e of world.bodies) {
    if (e.team !== 'enemy' || !e.ctx.open) continue;
    if (e.ctx.hits > run.stats.bestHits) run.stats.bestHits = e.ctx.hits;
    if (e.ctx.damage > run.stats.bestDamage) run.stats.bestDamage = e.ctx.damage;
  }
  for (const e of world.bodies) {
    if (e.team !== 'enemy' || !profileOf(e) || run.counted.includes(e.id)) continue;
    // M31b (review 15 check 4): a Resolve-limited rival's withdrawal is never an outcome
    // (no score, no Credits, no defeat); the run records it and its story moment plays.
    // M32b: a boss's withdrawal (Rovan, his carried record kept) is no outcome either.
    const withdrew =
      e.state === MoveState.Flee && !!profileOf(e)?.boss && world.m32?.carried?.kit === e.hero;
    if (e.state === MoveState.Flee && (profileOf(e)?.rival || withdrew)) {
      run.counted.push(e.id);
      const j = run.journey;
      if (j?.withdrawals && !j.withdrawals.includes(run.beat)) {
        j.withdrawals.push(run.beat);
        if (beatOf(world)?.withdraw) event(world, RunEvent.Story, 2);
      }
      continue;
    }
    if (e.state === MoveState.Flee) run.stats.fled += 1;
    else if (e.state === MoveState.Surrender) run.stats.surrendered += 1;
    else if (e.state === MoveState.Defeated) run.stats.defeated += 1;
    else continue;
    run.counted.push(e.id);
  }
}

// --- hold to interact ---------------------------------------------------------------------

interface Target {
  kind: number;
  target: number;
  need: number;
  x: number;
  z: number;
}

/** Every interaction the hero could start now, best first (revive, worker, evidence, clue). */
function targets(world: World, f: Fighter): Target[] {
  const run = world.run;
  const beat = beatOf(world);
  if (!run || !beat || run.phase === RunPhase.Transition || run.phase === RunPhase.Defeat)
    return [];
  const r = STAGES[run.stage]!.rules;
  const out: Target[] = [];
  for (const h of heroes(world))
    if (h !== f && isDowned(h))
      out.push({ kind: ChannelKind.Revive, target: h.slot, need: r.reviveFrames, x: h.x, z: h.z });
  run.workers.forEach((w, i) => {
    if (w.state === WorkerState.Bound)
      out.push({ kind: ChannelKind.Worker, target: i, need: r.workerFrames, x: w.x, z: w.z });
  });
  if (
    run.evidence === 1 &&
    beat.evidence &&
    anchorsSealed(world) &&
    surveyEvidenceReady(world) &&
    roadEvidenceReady(world)
  )
    out.push({
      kind: ChannelKind.Evidence,
      target: 0,
      need: r.evidenceFrames,
      x: fx(beat.evidence.x),
      z: fx(beat.evidence.z),
    });
  if (run.clue === 1 && beat.clue)
    out.push({
      kind: ChannelKind.Clue,
      target: 0,
      need: r.clueFrames,
      x: fx(beat.clue.x),
      z: fx(beat.clue.z),
    });
  return out.filter(
    (t) => Math.abs(t.x - f.x) <= fx(r.reachX) && Math.abs(t.z - f.z) <= fx(r.reachZ),
  );
}

/** The interaction a hero next to something would start (for the HUD prompt), or None. */
export function interactionFor(world: World, f: Fighter): number {
  if (f.ko) return ChannelKind.None;
  return targets(world, f)[0]?.kind ?? ChannelKind.None;
}

/**
 * Neutral Interact next to a downed partner, a bound worker, the evidence or a clue: the
 * hero starts holding (MoveState.Channel). Returns false when there is nothing to start.
 */
export function startChannel(world: World, f: Fighter): boolean {
  const t = targets(world, f)[0];
  if (!t) return false;
  world.run!.channel[f.slot] = { kind: t.kind, target: t.target, progress: 0, need: t.need };
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (t.x !== f.x) f.facing = t.x > f.x ? 1 : -1;
  return true;
}

/**
 * One frame of holding: Interact must stay held and the target must stay valid and in
 * reach; a hit ends the Channel by changing the hero's state (interruptible, D8).
 */
export function stepChannel(world: World, f: Fighter, input: FrameInput): void {
  const run = world.run;
  const c = run?.channel[f.slot];
  f.stateFrame += 1;
  const still =
    c &&
    (input.held & ActionBit.Interact) !== 0 &&
    targets(world, f).some((t) => t.kind === c.kind && t.target === c.target);
  if (!run || !c || !still) {
    if (c) c.kind = ChannelKind.None;
    f.state = MoveState.Idle;
    f.stateFrame = 0;
    return;
  }
  c.progress += 1;
  if (c.progress < c.need) return;
  complete(world, f, c);
  c.kind = ChannelKind.None;
  f.state = MoveState.Idle;
  f.stateFrame = 0;
}

function complete(world: World, f: Fighter, c: ChannelState): void {
  const run = world.run!;
  const def = STAGES[run.stage]!;
  const beat = def.beats[run.beat]!;
  switch (c.kind) {
    case ChannelKind.Revive: {
      const ally = heroes(world).find((h) => h.slot === c.target);
      if (!ally) return;
      raise(ally, def.rules.revivePercent);
      run.downedAt[ally.slot] = -1;
      run.lastHealth[ally.slot] = ally.health;
      run.stats.revives += 1;
      event(world, RunEvent.Revived, ally.slot);
      return;
    }
    case ChannelKind.Worker: {
      const w = run.workers[c.target];
      if (!w) return;
      w.state = WorkerState.Freed;
      w.since = world.frame;
      run.stats.workersFreed += 1;
      event(world, RunEvent.WorkerFreed, c.target);
      if (!run.cacheOpen && beat.cache && run.workers.every((x) => x.state !== WorkerState.Bound)) {
        run.cacheOpen = true;
        run.pickups.push(...pantry(world, beat.cache.pickups));
        event(world, RunEvent.CacheOpen, 0);
      }
      return;
    }
    case ChannelKind.Clue:
      run.clue = 2;
      run.stats.clues += 1;
      event(world, RunEvent.Clue, 0);
      return;
    case ChannelKind.Evidence:
      run.evidence = 2;
      run.stats.evidence += 1;
      recordRoom(world);
      // M37d: Pan Yue signs for the five cases.
      finishSurvey(world);
      // M38d: the Council officer takes Ren Qiao.
      finishRoad(world);
      run.phase = RunPhase.Complete;
      run.phaseFrame = world.frame;
      event(world, RunEvent.Complete, 0);
      return;
    default:
      return;
  }
}

/**
 * An authored food group as pickups. FULLPANTRY adds one deterministic recovery item per
 * group: a copy of its first food, 80 px to the right.
 */
function pantry(
  world: World,
  list: readonly { x: number; z: number; heal: number; look: number }[],
) {
  const out = list.map((p) => ({ ...p, x: fx(p.x), z: fx(p.z), taken: false }));
  const first = list[0];
  if (first && sessionCheat(world, Cheat.FULLPANTRY))
    out.push({ ...first, x: fx(first.x + 80), z: fx(first.z), taken: false });
  return out;
}

// --- results ----------------------------------------------------------------------------

export interface Grade {
  /** Category id (the interface names it): rescue, evidence, continues, time. */
  id: string;
  /** Value shown next to the grade, e.g. "2/2" or "9:41". */
  value: string;
  /** S, A, B or C (the category's share of its weight on the rank thresholds). */
  grade: string;
  /** Points earned and the category's weight (of the 100-point grade). */
  points: number;
  weight: number;
}

export interface StageResults {
  stage: string;
  difficulty: number;
  /** Beat the run started at (0 = a full run). */
  startBeat: number;
  grades: Grade[];
  /** The rank (S, A, B, C) from the 100-point total and the caps. */
  overall: string;
  /** The 100-point total. */
  points: number;
  /** A cap that lowered the rank (category id), or null. */
  capped: string | null;
  /** The run score (spec §15.2). */
  score: number;
  stats: RunStats;
  continuesUsed: number;
  workersTotal: number;
  cluesTotal: number;
  /** Every hero used the default Specials and Ultimates (Standard Loadout). */
  standard: boolean;
  /** M11: the run was marked Cheat-Assisted; codes ever active and the first beat. */
  cheatAssisted: boolean;
  cheatCodes: string[];
  cheatFirstBeat: number;
  /** M20: the stage-wide Preservation result (null: no room beat was left yet). */
  preservation: PreservationResult | null;
  /** M20: the Civil-Protection Response over every corridor ridden (null: none ridden). */
  response: ResponseResult | null;
  /** M20: every branch beat of the stage and its outcome (BranchOutcome). */
  branches: { beat: number; id: string; artifact: string; outcome: number }[];
  /** M20: Marek's capture record (null: no capture in this run). */
  capture: RunCapture | null;
  /** M20: the epilogue cards this run shows, in order (keys under epilogue.<stage>.). */
  epilogue: string[];
  /** M28: the journey record (Stage 3: rescues, research record, story, horses, winch). */
  journey?: JourneyResult | null;
  /** M31b (Stage 4 §18.2): the Assisted aids of the run (empty: unassisted). */
  aids?: string[];
}

/** M28: what a journey stage's results show. */
export interface JourneyResult {
  rescues: RescueResult[];
  /** Research record outcome: documented, recovered, disturbed or missing. */
  record: string;
  /** Story moments reached (ids). */
  story: string[];
  storyClear: string[];
  /** Horse Stability breaks over every corridor ridden. */
  breaks: number;
  /** Winch loads redirected into Garran. */
  redirects: number;
  /** M30: Mara's brake: held, released, or none (no brake in the stage). */
  brake?: 'held' | 'released' | 'none';
  /** M31b (Stage 4): the chain of custody and the rivals' withdrawal moments reached. */
  custody?: CustodyResult;
  withdrawals?: string[];
  /** M32b (Stage 5): the ledgers, the transport and Rovan facts, the branch bonus. */
  stage5?: Stage5Ledgers;
  /** M33b (Reedwater): the Ledger, zones, custody, gate, collateral and the caps' causes. */
  reedwater?: ReedwaterLedgers;
  /** M34d (Medicine Road §24.1): the Delivery Report, Protective Duty and attribution. */
  medicine?: MedicineResult;
  /** M36e (Stage 6 §23): assets with causes, optional results, cargo, loads, pressure, integrity. */
  stage6?: Stage6Result;
  /** M37d (The Vanishing Survey §22, §23): the Survey Report, Protective Duty and integrity. */
  survey?: SurveyResult;
  /** M38d (The Road Between §10): the caravan report, conduct and integrity. */
  road?: RoadResult;
  /** M39e (Stage 7 §16, §17): the records, the groups, property, Wenshou, integrity, awards. */
  stage7?: Stage7Result;
  /** M40f (Stage 8 §18, §19): cohorts, archive, custody, route, property, Wenshou, awards. */
  stage8?: Stage8Result;
}

export interface PreservationResult {
  /** Weighted condition of every recorded asset (Lost counts 0), percent. */
  percent: number;
  /** Grade band id (flourishing, secure, strained, recovered). */
  grade: string;
  assets: RunAsset[];
  /** Per Ledger category: its own percent and band (sound, damaged, recovering). */
  categories: { id: string; percent: number; band: string }[];
}

export interface ResponseResult {
  percent: number;
  grade: string;
  rewinds: number;
  mastery: boolean;
}

/** Clock text m:ss for a frame count at 60 Hz. */
export function clock(frames: number): string {
  const s = Math.trunc(frames / 60);
  return `${Math.trunc(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Share (0–100 percent) of a category earned by a run. */
function measure(
  c: GradeCategoryDef,
  run: StageRun,
  def: StageDef,
): { pct: number; value: string } {
  // M40f (Stage 8 §18): the Intervention record measures all six of its categories.
  const pk = run.journey?.pk ? stage8Measure(c.measure, run) : null;
  if (pk) return pk;
  const s = run.stats;
  switch (c.measure) {
    case 'workers':
      return {
        pct: ratio(s.workersFreed, run.workersTotal),
        value: `${s.workersFreed}/${run.workersTotal}`,
      };
    case 'clues': {
      const found = s.clues + s.evidence;
      return { pct: ratio(found, run.cluesTotal), value: `${found}/${run.cluesTotal}` };
    }
    case 'continues':
      return {
        pct: Math.trunc((Math.max(0, c.allowance - run.continuesUsed) * 100) / c.allowance),
        value: `${run.continuesUsed}`,
      };
    case 'time': {
      const secs = Math.trunc(s.frames / 60);
      const par = def.timePar;
      const pct = secs <= par[0]! ? 100 : secs <= par[1]! ? 75 : secs <= par[2]! ? 50 : 25;
      return { pct, value: clock(s.frames) };
    }
    case 'preservation': {
      const pct = stagePreservation(run)?.percent ?? 100;
      return { pct, value: `${pct}%` };
    }
    case 'response': {
      const pct = stageResponse(run)?.percent ?? 100;
      return { pct, value: `${pct}%` };
    }
    // --- M28 (Stage 3 §22.2) ---
    case 'rescues': {
      const list = journeyRescues(run, def).filter((r) => !r.branch);
      const total = def.beats.reduce(
        (n, b) => n + (isArenaBeat(b) && !b.branch ? rescueUnits(b).length : 0),
        0,
      );
      const got = list.reduce((n, r) => n + r.share, 0);
      const pct = total === 0 ? 100 : Math.trunc(got / total);
      const secure = list.filter((r) => r.state === 0).length;
      return { pct, value: `${secure}/${total}` };
    }
    case 'record': {
      const rec = journeyRecord(run, def);
      return { pct: rec.share, value: rec.outcome };
    }
    case 'capture': {
      const c = run.capture;
      const route = !c ? 0 : c.route === 1 ? 40 : 25;
      const disarm = !c ? 0 : c.gunLost === 1 ? 35 : c.gunLost === 2 ? 25 : 0;
      const redirect = (run.journey?.redirects ?? 0) > 0 ? 25 : 0;
      return { pct: route + disarm + redirect, value: `${route + disarm + redirect}%` };
    }
    case 'combat': {
      const pct = Math.max(0, 100 - 20 * run.continuesUsed - 5 * s.downs);
      return { pct, value: `${pct}%` };
    }
    case 'branches': {
      const all = def.beats.filter((b) => b.branch).length;
      const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
      return { pct: ratio(done, all), value: `${done}/${all}` };
    }
    // --- M30 (Storm §17) ---
    case 'route': {
      const pct = routeShare(run, def);
      return { pct, value: `${pct}%` };
    }
    // --- M31b (Stage 4 §15) ---
    case 'custody': {
      const c = custodyOf(run, def);
      return { pct: c.share, value: c.originals };
    }
    case 'people': {
      const list = journeyRescues(run, def).filter((r) => !r.branch);
      const total = def.beats.reduce(
        (n, b) => n + (isArenaBeat(b) && !b.branch ? peopleUnits(b).length : 0),
        0,
      );
      const got = list.reduce((n, r) => n + r.share, 0);
      const pct = total === 0 ? 100 : Math.trunc(got / total);
      const protectedN = list.filter((r) => r.state === 0).length;
      return { pct, value: `${protectedN}/${total}` };
    }
    case 'control': {
      // Continues and downs as in Stage 3's combat quality; custody by the forced capture
      // instead of Kael's own Resolve costs 10.
      const forced = run.capture && run.capture.route !== 1 ? 10 : 0;
      const pct = Math.max(0, 100 - 20 * run.continuesUsed - 5 * s.downs - forced);
      return { pct, value: `${pct}%` };
    }
    case 'efficiency': {
      // Active time against the par, each completed branch adding its allowance, minus
      // 20 points per continue.
      const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
      const secs = Math.max(0, Math.trunc(s.frames / 60) - done * BRANCH_ALLOWANCE);
      const par = def.timePar;
      const time = secs <= par[0]! ? 100 : secs <= par[1]! ? 75 : secs <= par[2]! ? 50 : 25;
      const pct = Math.max(0, time - 20 * run.continuesUsed);
      return { pct, value: clock(s.frames) };
    }
    // --- M32b (Stage 5 §15.1) ---
    case 'reserve':
    case 'collateral':
    case 'transport':
    case 'boss':
      return stage5Measure(c.measure, run, def)!;
    // --- M33b (Reedwater §20) ---
    case 'apprehension':
    case 'civilian':
    case 'mastery':
    case 'resources':
      return reedwaterMeasure(c.measure, run, def) ?? { pct: 0, value: '-' };
    // --- M34d (Medicine Road §18) ---
    case 'delivery':
    case 'protection':
    case 'nonlethal':
    case 'escort':
      return medicineMeasure(c.measure, run) ?? { pct: 0, value: '-' };
    // --- M36a (Stage 6 §23): the record's parts; M36e measures the route's on top ---
    case 'infrastructure':
    case 'emergency':
    case 'discipline':
    case 'resilience': {
      const rec = unpackS6Record(run.journey?.s6 ?? newRunStage6());
      const id = c.measure === 'emergency' ? 'response' : c.measure;
      const none = { combat: 0, response: 0, discipline: 0, resilience: 0, branches: 0 };
      const x = stage6Inputs(rec, {
        ...none,
        continued: false,
        cheat: false,
        partyChanged: false,
      }).find((i) => i.id === id)!;
      return { pct: x.share, value: x.value };
    }
    // --- M37d (The Vanishing Survey §22) ---
    case 'integrity':
    case 'recovery':
    case 'care':
      return surveyMeasure(c.measure, run) ?? { pct: 0, value: '-' };
    // --- M38d (The Road Between §10) ---
    case 'caravan':
    case 'travellers':
    case 'conduct':
      return roadMeasure(c.measure, run) ?? { pct: 0, value: '-' };
    // --- M39a (Stage 7 §16): the stage is planned; M39e measures the Hidden Ledger record ---
    case 'evidence':
    case 'witnesses':
    case 'property':
      return stage7Measure(c.measure, run) ?? { pct: 0, value: '-' };
    // --- M40f (Stage 8 §18): measured above; outside a Stage 8 run it reads nothing ---
    case 'archive':
      return { pct: 0, value: '-' };
  }
}

/** M30: seconds of active-time allowance a completed branch adds (Storm efficiency). */
export const BRANCH_ALLOWANCE = 240;

/**
 * M30 (Storm §17): route and relief protection. The anchor's outcome 40, the wagon brake held
 * 20 (released 0), each recovery bonus of a group that stayed Secure 10 (at most 30), the
 * relay branch 10. A stage without a brake counts it as held.
 */
export function routeShare(run: StageRun, def: StageDef): number {
  const anchor = Math.trunc((journeyRecord(run, def).share * 40) / 100);
  const brake = (run.journey?.brake ?? 1) === 2 ? 0 : 20;
  const bonus = journeyRescues(run, def).filter(
    (r) => !r.branch && r.recovered && r.state === 0,
  ).length;
  const relay = def.beats.some(
    (b, i) => b.branch?.id === 'signal' && run.branches[i] === BranchOutcome.Completed,
  )
    ? 10
    : 0;
  return Math.min(100, anchor + brake + Math.min(30, bonus * 10) + relay);
}

/** M31b: the convoy recorder's state by the case outcome (never collected: Lost). */
const RECORDER_STATE = {
  documented: 'intact',
  recovered: 'damaged',
  disturbed: 'damaged',
  missing: 'lost',
} as const;

/** M31b (Stage 4 §7, §15): the chain of custody a run kept. */
export interface CustodyResult {
  /** The originals' worst outcome (documented = Secure, recovered = Recovered). */
  originals: string;
  /** The recorder: intact, damaged or lost. */
  recorder: 'intact' | 'damaged' | 'lost';
  /** Completed breaches (originals cases a breach disturbed). */
  breaches: number;
  /** Protected groups (spine and branch) a completed action disrupted. */
  disruptions: number;
  /** Of those, the groups on the main route. */
  spineDisruptions: number;
  /** Evidence and chain-of-custody share (0–100): originals 80 %, recorder 20 %. */
  share: number;
}

/** M31b: the chain of custody of a run (Stage 4; harmless on stages without it). */
export function custodyOf(run: StageRun, def: StageDef): CustodyResult {
  const originals = journeyRecord(run, def, 'originals');
  const rec = journeyRecord(run, def, 'recorder');
  const hasRecorder = def.beats.some(
    (b) =>
      isArenaBeat(b) &&
      (ARENAS[b.arena]?.objectives?.cases ?? []).some((c) => c.outcome === 'recorder'),
  );
  const recorder = hasRecorder
    ? RECORDER_STATE[rec.outcome as keyof typeof RECORDER_STATE]
    : 'intact';
  const recorderShare = hasRecorder ? rec.share : 100;
  const breaches = (run.journey?.cases ?? []).filter((c) => {
    const b = def.beats[c.beat];
    const d = b ? ARENAS[b.arena]?.objectives?.cases[c.case] : undefined;
    return d?.outcome === 'originals' && c.disturbed;
  }).length;
  const people = journeyRescues(run, def).filter((r) => r.stateId === 'disrupted');
  return {
    originals: originals.outcome,
    recorder,
    breaches,
    disruptions: people.length,
    spineDisruptions: people.filter((r) => !r.branch).length,
    share: Math.trunc((originals.share * 80 + recorderShare * 20) / 100),
  };
}

/** M28: the protected units of an arena beat (rescue ladder), as authored. */
function rescueUnits(b: BeatDef) {
  return (ARENAS[b.arena]?.objectives?.units ?? []).filter((u) => u.ladder === 'rescue');
}

/** M28: one rescued person in the results. */
export interface RescueResult {
  /** The unit's authored id (e.g. `gao-wen`) and the beat it was freed in. */
  id: string;
  beat: number;
  /** Ladder state index (0 Secure, 1 Strained, 2 Critical) and its id. */
  state: number;
  stateId: string;
  /** Grade share of that state (0–100). */
  share: number;
  /** Rescued in an optional branch (Wei Shan): not one of the stage's rescue groups. */
  branch: boolean;
  /** M30: the group's contextual recovery was done before it reached shelter. */
  recovered?: boolean;
}

/** M28: every person the run took to safety, in the order they were rescued. */
export function journeyRescues(run: StageRun, def: StageDef): RescueResult[] {
  const j = run.journey;
  if (!j) return [];
  return j.rescues.flatMap((r) => {
    const b = def.beats[r.beat];
    const u = b ? ARENAS[b.arena]?.objectives?.units[r.unit] : undefined;
    if (!b || !u) return [];
    const states = ladderOf(u.ladder).states;
    let state = 0;
    states.forEach((x, i) => {
      if (r.count >= x.at) state = i;
    });
    // M30: a done recovery lifts the condition by one band (Secure stays Secure and earns
    // the route-safety bonus instead).
    const recovered = (r.recovered ?? 0) > 0;
    if (recovered && state > 0) state -= 1;
    const st = states[state]!;
    return [
      {
        id: u.id,
        beat: r.beat,
        state,
        stateId: st.id,
        share: st.share,
        branch: !!b.branch,
        recovered,
      },
    ];
  });
}

/**
 * M28: the research record over the stage's cases (the worst case decides). M31b: only the
 * cases with outcome table `only` when given (Stage 4 keeps originals and recorder apart).
 */
export function journeyRecord(
  run: StageRun,
  def: StageDef,
  only?: string,
): { outcome: string; share: number } {
  const order = ['documented', 'recovered', 'disturbed', 'missing'] as const;
  let worst = -1;
  let share = 100;
  for (const [bi, b] of def.beats.entries()) {
    if (!isArenaBeat(b)) continue;
    const cases = ARENAS[b.arena]?.objectives?.cases ?? [];
    cases.forEach((d, ci) => {
      if (d.optional) return; // M30: a recovery never decides the record.
      if (only && d.outcome !== only) return;
      const rec = run.journey?.cases.find((c) => c.beat === bi && c.case === ci);
      const o = rec ? caseOutcome({ state: rec.state, disturbed: rec.disturbed }) : 'missing';
      const i = order.indexOf(o);
      if (i > worst) {
        worst = i;
        share = outcomeOf(d.outcome)[o];
      }
    });
  }
  return worst < 0 ? { outcome: 'documented', share: 100 } : { outcome: order[worst]!, share };
}

/** Weighted condition percent of some recorded assets (Lost counts 0; none: 100). */
function conditionPercent(assets: readonly RunAsset[]): number {
  let total = 0;
  let got = 0;
  for (const a of assets) {
    const k = GREENHOUSE!.ledger[a.kind]!;
    total += k.weight * k.condition;
    if (a.state !== AssetState.Lost) got += k.weight * a.condition;
  }
  return total > 0 ? Math.trunc((got * 100) / total) : 100;
}

/** Ledger category codes (greenhouse.yaml) by name, in code order. */
export const LEDGER_CATEGORIES = ['workers', 'aquatic', 'crops', 'systems', 'supplies'] as const;

/** Category band of an epilogue insert: sound (90 %+), damaged (60 %+), recovering. */
function bandOf(percent: number): string {
  return percent >= 90 ? 'sound' : percent >= 60 ? 'damaged' : 'recovering';
}

/** M20: the stage's Preservation over every room asset recorded so far (null: none). */
export function stagePreservation(run: StageRun): PreservationResult | null {
  if (run.ledger.length === 0 || !GREENHOUSE) return null;
  const percent = conditionPercent(run.ledger);
  const band = bandFor(percent, GREENHOUSE.grades);
  const categories = LEDGER_CATEGORIES.flatMap((id, code) => {
    const list = run.ledger.filter((a) => GREENHOUSE!.ledger[a.kind]!.category === code);
    if (list.length === 0) return [];
    const pct = conditionPercent(list);
    return [{ id, percent: pct, band: bandOf(pct) }];
  });
  return { percent, grade: band.id, assets: run.ledger.map((a) => ({ ...a })), categories };
}

/** M20: the Civil-Protection Response over every corridor ridden (null: none). */
export function stageResponse(run: StageRun): ResponseResult | null {
  const scores = run.response.flatMap((r) => r.scores);
  if (scores.length === 0) return null;
  const percent = Math.trunc(scores.reduce((n, x) => n + x, 0) / scores.length);
  return {
    percent,
    grade: rankFor(percent, RECORD_RANKS),
    rewinds: run.response.reduce((n, r) => n + r.rewinds, 0),
    mastery: run.response.every((r) => r.mastery),
  };
}

/** M20: the epilogue cards of a finished run (keys under `epilogue.<stage>.`). */
export function epilogueCards(run: StageRun, def: StageDef): string[] {
  const pres = stagePreservation(run);
  return def.epilogue.flatMap((card): string[] => {
    switch (card.by) {
      case 'capture':
        return run.capture ? [`${card.id}.${run.capture.route === 1 ? 'resolve' : 'forced'}`] : [];
      case 'categories':
        return (pres?.categories ?? []).map((c) => `${card.id}.${c.id}.${c.band}`);
      case 'branches':
        return def.beats.flatMap((b, i) =>
          b.branch && run.branches[i] === BranchOutcome.Completed
            ? [`${card.id}.${b.branch.id}`]
            : [],
        );
      case 'preservation':
        return pres ? [`${card.id}.${pres.grade}`] : [];
      case 'rescues':
        return journeyRescues(run, def)
          .filter((r) => !r.branch)
          .map((r) => `${card.id}.${r.id}.${r.stateId}`);
      case 'record':
        return run.journey ? [`${card.id}.${journeyRecord(run, def).outcome}`] : [];
      // --- M31b (Stage 4) ---
      case 'custody': {
        const o = custodyOf(run, def).originals;
        return [`${card.id}.${o === 'documented' ? 'secure' : 'recovered'}`];
      }
      case 'people':
        return journeyRescues(run, def)
          .filter((r) => !r.branch)
          .map((r) => `${card.id}.${r.id}.${r.stateId}`);
      case 'recorder':
        return [`${card.id}.${custodyOf(run, def).recorder}`];
      // --- M32b (Stage 5) ---
      case 'reserve': {
        const l = stage5Ledgers(run, def);
        return l ? [`${card.id}.${reserveBand(l)}`] : [];
      }
      case 'perimeter': {
        const l = stage5Ledgers(run, def);
        return l ? [`${card.id}.${l.perimeter}`] : [];
      }
      default:
        return [card.id];
    }
  });
}

/** The run score: outcomes, rescues, discoveries, best combo and time, × difficulty. */
export function runScore(run: StageRun, def: StageDef): number {
  const t = def.score;
  const s = run.stats;
  const secs = Math.trunc(s.frames / 60);
  const raw =
    s.surrendered * t.surrendered +
    s.defeated * t.defeated +
    s.fled * t.fled +
    s.workersFreed * t.worker +
    s.clues * t.clue +
    s.evidence * t.evidence +
    s.bestHits * t.comboHit +
    Math.max(0, def.timePar[2]! - secs) * t.timeBonus -
    run.continuesUsed * t.continuePenalty +
    // M20: completed branches, Marek's capture route and the Preservation percent.
    run.branches.filter((b) => b === BranchOutcome.Completed).length * t.branch +
    (run.capture ? (run.capture.route === 1 ? t.resolve : t.forced) : 0) +
    (stagePreservation(run)?.percent ?? 0) * t.preservation +
    // M28: every person taken to safety counts like a freed worker.
    (run.journey?.rescues.length ?? 0) * t.worker;
  return Math.max(0, Math.trunc((raw * (t.difficulty[run.difficulty] ?? 100)) / 100));
}

/**
 * The results screen: the stage's data-defined categories (Stage 2 brings other ones),
 * each with its points, the 100-point total, the rank after caps and the score.
 */
export function stageResults(world: World): StageResults | null {
  const run = world.run;
  if (!run) return null;
  const def = STAGES[run.stage]!;
  const g = def.grade;
  const c = world.cheats;
  // M36e (Stage 6 §23): the five categories read the live record and the route's measures.
  const cheat6 = c.marked || c.used !== 0 || c.session !== 0 || c.hero.some((x) => x !== 0);
  const s6 =
    stage6RunInputs(run, cheat6) ??
    surveyRunInputs(run, cheat6) ??
    roadRunInputs(run, cheat6) ??
    stage7RunInputs(run, cheat6) ??
    stage8RunInputs(run, cheat6);
  const inputs: GradeInput[] = s6
    ? s6.map((x) => ({ id: x.id, weight: x.weight, share: x.share, value: x.value }))
    : g.categories.map((c) => {
        const m = measure(c, run, def);
        return { id: c.id, weight: c.weight, share: m.pct, value: m.value };
      });
  // M25: the shared 100-point grade module (caps; Stage 3 adds condition caps and no grade
  // for Cheat-Assisted runs, which Stages 1 and 2 do not use).
  // M28: a rescue group in a capped ladder state lowers the rank (Stage 3 §22.2).
  const rescues = journeyRescues(run, def).filter((r) => !r.branch);
  const conditions = g.conditionCaps.flatMap((cap) => {
    const at = ladderOf(cap.ladder).states.findIndex((x) => x.id === cap.state);
    return rescues.some((r) => r.state >= at)
      ? [{ reason: `${cap.ladder}.${cap.state}`, rank: cap.rank }]
      : [];
  });
  // M31b (Stage 4 §15): the chain-of-custody caps.
  if (g.custodyCaps?.length) {
    const c = custodyOf(run, def);
    for (const cap of g.custodyCaps) {
      const hit =
        cap.id === 'breach-and-disruption'
          ? c.breaches > 0 && c.disruptions > 0
          : cap.id === 'second-breach'
            ? c.breaches >= 2
            : c.spineDisruptions >= 2;
      if (hit) conditions.push({ reason: `custody.${cap.id}`, rank: cap.rank });
    }
  }
  // M33b (Reedwater §20.2): the Ledger caps, lowest rank first, each with its own cause.
  if (g.ledgerCaps?.length) {
    const l = reedwaterLedgers(run, def);
    if (l) conditions.push(...ledgerCaps(l, def));
  }
  // M34d (Medicine Road §18.3): the Ledger's caps, each with its cause.
  if (run.journey?.mr) conditions.push(...medicineRunCaps(run));
  // M37d (The Vanishing Survey §22): the record's caps, each with its own cause.
  if (run.journey?.vsr) conditions.push(...surveyRunCaps(run));
  // M38d (The Road Between §10): the record's caps, each with its own cause.
  if (run.journey?.rbr) conditions.push(...roadRunCaps(run));
  // M39e (Stage 7 §16): the record's caps and the S rule, each with its own cause.
  if (run.journey?.hlr) conditions.push(...stage7RunCaps(run));
  // M40f (Stage 8 §18): the record's caps and the S rule, each with its own cause.
  if (run.journey?.pkr) conditions.push(...stage8RunCaps(run));
  // M36e (§22.4, §23): Cheat-Assisted and Party Changed runs get no grade (Guo 2026-12-23: a
  // continued run is ranked, as on every other stage).
  const m6 = stage6Measures(run, cheat6);
  // M37d (§21, §22, §27): Cheat-Assisted, Continued and Party Changed runs, and an invalid
  // clear, get no grade.
  // M38d (The Road Between §10): Cheat-Assisted and Party Changed runs and an invalid clear.
  // M39e (Stage 7 §16, §25.7): Cheat-Assisted and Party Changed runs and an invalid clear.
  // M40f (Stage 8 §18, §27.7): Cheat-Assisted and Party Changed runs and an invalid clear.
  const gradeV =
    surveyRunGrade(run, cheat6) ??
    roadRunGrade(run, cheat6) ??
    stage7RunGrade(run, cheat6) ??
    stage8RunGrade(run, cheat6);
  const noGrade = m6
    ? m6.cheat || m6.partyChanged
    : gradeV
      ? gradeV.overall === '-'
      : g.cheat === 'none' && world.cheats.marked;
  const result = grade100(g, inputs, conditions, noGrade);
  const grades: Grade[] = result.lines;
  const { points, overall, capped } = result;
  const standard = world.playerHero.every((h, slot) => {
    const lo = world.playerLoadout[slot];
    const base = defaultLoadout(kitOf({ team: 'hero', hero: h }));
    return !lo || lo.every((a, i) => a === base[i]);
  });
  const grade6 = stage6RunGrade(run, cheat6);
  return {
    stage: def.id,
    difficulty: run.difficulty,
    startBeat: run.startBeat,
    grades,
    overall,
    points,
    capped,
    // M36e (§35.6): Stage 6 shows grade points × 1,000 (0 when unranked).
    score: grade6
      ? noGrade
        ? 0
        : grade6.score
      : gradeV
        ? noGrade
          ? 0
          : gradeV.leaderboard * 1000
        : runScore(run, def),
    stats: { ...run.stats },
    continuesUsed: run.continuesUsed,
    workersTotal: run.workersTotal,
    cluesTotal: run.cluesTotal,
    standard,
    cheatAssisted: c.marked,
    cheatCodes: codesOf(c.used),
    cheatFirstBeat: c.firstBeat,
    preservation: stagePreservation(run),
    response: stageResponse(run),
    branches: def.beats.flatMap((b, i) =>
      b.branch
        ? [{ beat: i, id: b.branch.id, artifact: b.branch.artifact, outcome: run.branches[i]! }]
        : [],
    ),
    capture: run.capture ? { ...run.capture } : null,
    epilogue: epilogueCards(run, def),
    journey: run.journey
      ? {
          rescues: journeyRescues(run, def),
          record: journeyRecord(run, def).outcome,
          story: run.journey.story.map((b) => def.beats[b]!.story),
          storyClear: run.journey.storyClear.map((b) => def.beats[b]!.storyClear),
          breaks: run.journey.breaks,
          redirects: run.journey.redirects,
          brake: (['none', 'held', 'released'] as const)[run.journey.brake ?? 0] ?? 'none',
          ...(run.journey.withdrawals
            ? {
                custody: custodyOf(run, def),
                withdrawals: run.journey.withdrawals.map((b) => def.beats[b]!.withdraw),
              }
            : {}),
          ...(run.journey.s5 ? { stage5: stage5Ledgers(run, def)! } : {}),
          ...(run.journey.rw ? { reedwater: reedwaterLedgers(run, def)! } : {}),
          ...(run.journey.mrd ? { medicine: medicineResult(run, def, heroes(world).length)! } : {}),
          ...(run.journey.s6r
            ? { stage6: stage6Result(world, run, cheat6, heroes(world).length)! }
            : {}),
          ...(run.journey.vsr ? { survey: surveyResult(run, cheat6, heroes(world).length)! } : {}),
          ...(run.journey.rbr ? { road: roadResult(run, cheat6, heroes(world).length)! } : {}),
          ...(run.journey.hlr ? { stage7: stage7Result(run, cheat6, heroes(world).length)! } : {}),
          ...(run.journey.pkr ? { stage8: stage8Result(run, cheat6, heroes(world).length)! } : {}),
        }
      : null,
    aids: AID_IDS.filter((_, i) => ((run.aids ?? 0) & (1 << i)) !== 0),
  };
}

/** Beat and stage names for the Lab and menus. */
export function stageNames(): { id: string; name: string; beats: string[] }[] {
  return STAGES.map((s) => ({ id: s.id, name: s.name, beats: s.beats.map((b) => b.name) }));
}

// M33b: the Reedwater module reads the current beat and its branch goal late-bound.
installReedwaterHooks(beatOf, branchMet);
// M39e: the Stage 7 module reads the run's stage file late-bound.
installStage7Hooks((w) => (w.run ? STAGES[w.run.stage] : undefined));
