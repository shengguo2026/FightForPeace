import { waveHeld } from '../shared/robot';
import { fx } from '../math/fixed';
import { type Encounter, type Fighter, HazardPhase, MoveState, type World } from '../world/types';
import { LAB_LAYOUT } from '../world/stage';
import { ARENAS, DIFFICULTIES, livingHeroes, profileOf } from './data';
import { VIEW_WIDTH } from './director';
import { newBossState, resumeBoss, spawnEnemy, startPhase } from './boss';
import { setupM32 } from '../shared/m32';
import { consequenceOwed, setupM33, waveConsequence } from '../shared/m33';
import { setupM34 } from '../shared/m34';
import { m36WaveHeld, m36WaveNext, setupM36 } from '../shared/m36';
import { setupM37 } from '../shared/m37';
import { setupM38 } from '../shared/m38';
import { hlSetupHas, m39WaveHeld, setupM39 } from '../shared/m39';
import { m39dHoldsResult } from '../shared/m39d';
import { m40HoldsResult, m40WaveHeld, setupM40 } from '../shared/m40';
import type { PkRecord } from '../objectives/intervention';
import type { HlRecord } from '../objectives/hlledger';
import { escortCame } from '../shared/m36crew';
import { custodyPending, m33Hooks } from '../shared/m33state';
import { custodyOwed } from '../combat/custody';
import { m32Hooks } from '../shared/m32state';
import { PassPhase } from '../shared/state';
import { stepOps } from '../operations/defeat';
import { stepGuard } from '../operations/safeguard';

m32Hooks.spawn = spawnEnemy;
import { sweepBodies } from './ai';
import { nonCombatant } from '../combat/damage';
import { ENEMIES } from '../combat/roster';
import { arrive, intercepted, stepStage2, variantKit } from './stage2';

/** Frames before the first wave arrives (players can still join in that time). */
export const FIRST_WAVE_AT = 30;
/** Result codes. */
export const Result = { Running: 0, Cleared: 1, Defeated: 2, Waiting: 3 } as const;
/** Encounter enemy ids start here (Lab dummies use 101+, items 201+, scenery 301+). */
export const ENEMY_ID_BASE = 401;
/** Scenery id of the boss arena's surge hazard and devices. */
const DEVICE_ID_BASE = 351;

export function newEncounter(arena: number, difficulty: number, start = 0): Encounter {
  return {
    arena,
    start,
    difficulty,
    wave: -1,
    waveIds: [],
    nextId: ENEMY_ID_BASE,
    result: Result.Running,
    viewMin: 0,
    viewMax: VIEW_WIDTH,
    groupReadyAt: 0,
    boss: null,
    devices: [],
    log: { frame: 0, enemy: 0, code: -1, verdict: 0 },
    peakCommitted: 0,
    offscreenWarned: 0,
    offscreenUnwarned: 0,
    call: 0,
    callReadyAt: 0,
    sabotage: 0,
    breached: [],
    reserveUsed: 0,
    entryKit: -1,
    entryX: 0,
    entryZ: 0,
    entryAt: 0,
    opening: 0,
    event: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

/** Arena setup on a fresh world: bounds, devices and the triggered surge hazard. */
export function setupArena(world: World, hl?: HlRecord, pk?: PkRecord): void {
  const enc = world.encounter!;
  const arena = ARENAS[enc.arena]!;
  world.bounds = { ...world.bounds, minX: 0, maxX: fx(arena.width) };
  world.dummy.refill = false;
  setupDevices(world);
  const p1 = world.bodies.find((b) => b.team === 'hero' && b.slot === 0);
  if (p1) p1.x = fx(arena.heroX);
  updateView(world);
  setupM32(world);
  setupM33(world);
  setupM34(world);
  setupM36(world);
  setupM37(world);
  setupM38(world);
  // M39d: a carried record (a restart of Silas's fight from its pre-boss anchor).
  setupM39(world, hl);
  // M40b: Stage 8's Intervention record and room parts (M40e: a carried record, a restart of
  // Rhea's fight from her pre-attempt anchor).
  setupM40(world, pk);
}

/** The encounter arena's devices and its triggered surge hazard (arenas and stage locks). */
export function setupDevices(world: World): void {
  const enc = world.encounter!;
  const arena = ARENAS[enc.arena]!;
  const s = arena.surge;
  let hazard = -1;
  if (s) {
    hazard = world.environment.hazards.length;
    world.environment.hazards.push({
      id: DEVICE_ID_BASE,
      x: fx(Math.trunc(arena.width / 2)),
      z: fx(Math.trunc((s.z0 + s.z1) / 2)),
      hw: fx(Math.trunc(arena.width / 2)),
      hd: fx(Math.trunc((s.z1 - s.z0) / 2)),
      h: fx(200),
      phase: HazardPhase.Rest,
      phaseFrame: 0,
      // rest 0: a triggered hazard (it waits in Rest until a device releases it).
      rest: 0,
      warn: s.warn,
      active: s.active,
      damage: s.damage,
    });
  }
  arena.devices.forEach((d, i) => {
    enc.devices.push({
      id: DEVICE_ID_BASE + 1 + i,
      kind: d.kind,
      x: fx(d.x),
      z: fx(d.z),
      count: d.count,
      progress: 0,
      active: false,
      hazard,
    });
  });
}

/** The stage layout an arena uses for weapons and scenery (the mill beat, M24 own scenery). */
export function arenaLayout(arena: number) {
  const a = ARENAS[arena];
  if (a?.layout === 'mill') return LAB_LAYOUT;
  return a?.scenery ?? null;
}

/**
 * The combat visibility zone: a 1920 px window centred on the living heroes, clamped to
 * the arena. Defined in world coordinates by the simulation, so every client draws the
 * same zone whatever its screen or crop.
 */
export function updateView(world: World): void {
  const enc = world.encounter;
  if (!enc) return;
  const heroes = livingHeroes(world);
  if (heroes.length === 0) return;
  const cx = Math.trunc(heroes.reduce((s, h) => s + h.x, 0) / heroes.length);
  const span = world.bounds.maxX - world.bounds.minX;
  const width = Math.min(VIEW_WIDTH, span);
  let min = cx - Math.trunc(width / 2);
  min = Math.max(world.bounds.minX, Math.min(world.bounds.maxX - width, min));
  enc.viewMin = min;
  enc.viewMax = min + width;
}

/** Enemies of the current wave still in the fight. */
export function fighting(world: World): Fighter[] {
  return world.bodies.filter(
    (b) =>
      b.team === 'enemy' &&
      profileOf(b) &&
      !b.ko &&
      // M32: a disguised raider (the False Merchant) still counts until he reveals.
      (!nonCombatant(b) || (b.ext?.disguised ?? false)) &&
      !profileOf(b)!.noncombatant,
  );
}

function kitFor(world: World, kit: string, used: Map<string, number>): number {
  const enc = world.encounter!;
  const arena = ARENAS[enc.arena]!;
  for (const s of arena.substitutions) {
    if (s.from !== kit || enc.difficulty < s.minDifficulty) continue;
    const n = used.get(s.from) ?? 0;
    if (n < s.count) {
      used.set(s.from, n + 1);
      return variantKit(s.to, enc.difficulty);
    }
  }
  // M19: the strongest variant the difficulty allows (elite, master).
  return variantKit(kit, enc.difficulty);
}

function spawnWave(world: World, n: number): void {
  const enc = world.encounter!;
  const arena = ARENAS[enc.arena]!;
  const wave = arena.waves[n];
  enc.wave = n;
  enc.waveIds = [];
  if (!wave) return;
  const coop = livingHeroes(world).length >= 2;
  const used = new Map<string, number>();
  for (const e of wave.enemies) {
    if (e.minDifficulty > enc.difficulty || (e.coop && !coop)) continue;
    // M36c (§9): an escort's formation slot comes only if that escort escaped the pursuit.
    if (e.escort !== undefined && !escortCame(world, e.escort)) continue;
    // M39e (Stage 7 §7.3): an Exchange opening slot comes only with its corridor result.
    if (e.setup && !hlSetupHas(world, [e.setup])) continue;
    // M33b: a key target the run already handed off never comes back (a continue).
    if (m33Hooks.skipSpawn?.(world, e.kit)) continue;
    const kit = kitFor(world, e.kit, used);
    const f = spawnEnemy(world, kit, fx(e.x), fx(e.z));
    arrive(world, f);
    const boss = profileOf(f)?.boss;
    if (boss) {
      enc.boss = newBossState(f);
      // M27 Lab rooms may start a boss in a later phase, at that phase's Health.
      const start = Math.min(e.phase ?? 0, boss.phases.length - 1);
      // M32: a resumed boss continues from the carried record (nothing refills).
      const carried = e.resume && world.m32?.carried && world.m32.carried.kit === f.hero;
      const phase = carried ? Math.min(world.m32!.carried!.phase, boss.phases.length - 1) : start;
      // M32: a 'ride' boss started past his mounted phase is already on foot.
      if (phase > 0 && boss.phases[0]!.require === 'ride' && f.ext?.rider)
        f.ext.rider.phase = PassPhase.Dismounted;
      if (carried) resumeBoss(world, f);
      else {
        if (start > 0) f.health = Math.trunc((f.maxHealth * boss.phases[start]!.from) / 100);
        startPhase(world, f, start);
      }
      intercepted(world, f);
    }
  }
  // M33a: a Pending Ledger asset's reserved consequence is consumed here, once.
  if (world.m33) waveConsequence(world, wave.consequence);
}

/**
 * One frame of the encounter, before any fighter moves: the visibility zone, defeated and
 * fled enemies leaving, waves, and the result. Results are deterministic.
 */
export function stepEncounter(world: World): void {
  const enc = world.encounter;
  if (!enc) return;
  updateView(world);
  stepStage2(world);
  for (const id of sweepBodies(world)) {
    const i = enc.waveIds.indexOf(id);
    if (i >= 0) enc.waveIds.splice(i, 1);
  }
  if (enc.result !== Result.Running) return;
  const heroes = world.bodies.filter((b) => b.team === 'hero');
  if (heroes.length > 0 && heroes.every((h) => h.ko && h.state === MoveState.Defeated)) {
    enc.result = Result.Defeated;
    return;
  }
  // M41b: a Random Operations run enters its manifest's acts instead of authored waves.
  if (world.ops) {
    // M41c: a Safeguard operation runs its three phases and the target instead.
    if (world.ops.guard) stepGuard(world);
    else stepOps(world);
    return;
  }
  const arena = ARENAS[enc.arena]!;
  if (enc.wave < 0) {
    if (world.frame >= enc.start + FIRST_WAVE_AT) spawnWave(world, 0);
    return;
  }
  const left = fighting(world).length;
  // M33a: an unfinished custody holds the waves and the result (nothing completes from Health).
  if (custodyPending(world) || custodyOwed(world)) return;
  // M33b: a reserved consequence of this wave comes before the result (a safe frame).
  if (consequenceOwed(world)) return;
  const boss = enc.boss ? world.bodies.find((b) => b.id === enc.boss!.id) : undefined;
  if (boss && !boss.ko) return;
  const wave = arena.waves[enc.wave];
  if (enc.wave + 1 < arena.waves.length) {
    // M36b: the interruption team waits for its step; co-op corridors may overlap.
    const next = world.m36 ? m36WaveNext(world, wave?.next ?? 0) : (wave?.next ?? 0);
    if (
      left <= next &&
      !waveHeld(world) &&
      !(world.m36 && m36WaveHeld(world, enc.wave + 1)) &&
      // M39b: Wenshou's Reserve Delay holds the next wave back (never deletes it).
      !m39WaveHeld(world) &&
      // M40e: Rhea's wave waits for the withdrawal to be complete.
      !m40WaveHeld(world, enc.wave + 1)
    )
      spawnWave(world, enc.wave + 1);
    return;
  }
  // M39d: Tomas's statement after Silas's custody comes before the result.
  if (m39dHoldsResult(world)) return;
  // M40b: the people Council Safe, the exits released and the care wing rejoined or declined.
  if (m40HoldsResult(world)) return;
  if (left === 0 && enc.entryKit < 0) enc.result = Result.Cleared;
}

/** Names for the Lab and menus. */
export function arenaNames(): { id: string; name: string; minDifficulty: number }[] {
  return ARENAS.filter((a) => !a.stage).map((a) => ({
    id: a.id,
    name: a.name,
    minDifficulty: a.minDifficulty,
  }));
}

export function difficultyNames(): { id: string; name: string }[] {
  return DIFFICULTIES.map((d) => ({ id: d.id, name: d.name }));
}

export function kitName(kit: number): string {
  return ENEMIES[kit]?.name ?? '?';
}
