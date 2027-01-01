/**
 * M41b · a *Defeat* operation on the floor (expanded game modes spec §5.5.3, §5.5.5, §19.2;
 * review 35 RO-4, RO-5, RO-16; review 36 checks 6, 7 and 11; M41b plan decisions 2 to 8).
 *
 * The world of an operation is its registry arena (`ops-arena.*`, no waves) and this state, made
 * from the resolved manifest at the start and never from the generator again (§19.4: the
 * simulation reads only the manifest). Each act enters from the arena's spawn lanes under the
 * floor cap; act 5's Operation Captain is a drawn marker on an ordinary kit; when the captain is
 * down his escorts withdraw (the authored withdrawal) and no more of them come. After acts 1 to 4
 * an intermission holds the heroes in place: after acts 2 and 4 each active hero picks one
 * cache (Life, Defense or Momentum, ownership-aware), and the next act comes only when every
 * hero is ready or the intermission's time is up. Everything here is integer state on the
 * world, hashed with it (`encodeOps`), so replays and Wi-Fi peers agree.
 */
import { fx } from '../math/fixed';
import { ActionBit, DirBit } from '../input/bits';
import { METER } from '../combat/meter';
import { DEFENSE } from '../combat/defense';
import { enter, REACTION } from '../combat/reactions';
import { nonCombatant } from '../combat/damage';
import { solidAt } from '../combat/environment';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { emptyContext } from '../combat/context';
import { ENEMIES } from '../combat/roster';
import { ARENAS, livingHeroes } from '../enemies/data';
import { spawnEnemy } from '../enemies/boss';
import { arrive, variantKit } from '../enemies/stage2';
import { BreakState, type Fighter, type FrameInput, MoveState, type World } from '../world/types';
import type { ByteWriter } from '../state/encode';
import type { StageLayout } from '../world/stage';
import { OPS_DATA, opsArena, opsDifficultyIndex, type OpsManifest } from './generate';
import type { GuardState } from './safeguard';

/** Where a Defeat operation is. */
export const OpsPhase = {
  /** Before act 1 enters. */
  Before: 0,
  /** An act is on the floor. */
  Act: 1,
  /** Between two acts (the heroes are held; caches after acts 2 and 4). */
  Intermission: 2,
  /** Every hero is ready: the short count before the next act. */
  Countdown: 3,
  /** Act 5 ended: the operation is cleared. */
  Done: 4,
  /** M41c Safeguard: the last phase is over and the responders take the target into care. */
  Transfer: 5,
} as const;
export type OpsPhase = (typeof OpsPhase)[keyof typeof OpsPhase];

/** The caches in their menu order (RO-5, RO-26). */
export const OPS_CACHES = ['ops-cache.life', 'ops-cache.defense', 'ops-cache.momentum'] as const;
/** Why a cache cannot be chosen (shown beside the disabled option). */
export const OpsCacheBlock = { None: 0, HealthFull: 1, GuardFull: 2, MeterFull: 3 } as const;

/** Presentation events (one per frame at most; sounds, stingers and call-outs read them). */
export const OpsEvent = {
  None: 0,
  ActStart: 1,
  ActCleared: 2,
  Cache: 3,
  CaptainDown: 4,
  Withdraw: 5,
  Ready: 6,
  Cleared: 7,
  // M41c Safeguard.
  /** Phase 1 is over: the perimeter stands. */
  Perimeter: 8,
  /** The extraction is ready: the responders are on their way. */
  Inbound: 9,
  /** An attacker began its warned objective channel (a: its body). */
  ChannelStart: 10,
  /** A working objective channel was interrupted (a: its body). */
  ChannelStopped: 11,
  /** A completed channel dropped the target one band (a: the band, b: the attacker). */
  BandDown: 12,
  /** The stabilization restored one band (a: the band, b: the hero slot). */
  Stabilized: 13,
  /** The responders walk in (the transfer began). */
  Responders: 14,
  /** The target reached its last band: Emergency evacuation or Lost. */
  TargetLost: 15,
  /** A hero began the stabilization hold (a: the slot). */
  HoldStart: 16,
} as const;

export interface OpsSeat {
  /** The highlighted cache (0 to 2). */
  cursor: number;
  /** The cache taken this intermission (-1: none yet). */
  cache: number;
  ready: boolean;
}

export interface OpsUnitQueue {
  /** Enemy kit index (the variant the difficulty allows). */
  kit: number;
  /** 0 left lane, 1 right lane. */
  lane: number;
  captain: boolean;
}

export interface OpsState {
  /** The resolved manifest the run was made from (ids only, lesson G1). */
  manifest: OpsManifest;
  /** Index of the profile in OPERATIONS_DATA.arenas. */
  profile: number;
  /** The act on the floor or last played (0 to 4; -1 before act 1). */
  act: number;
  phase: OpsPhase;
  /** The frame the phase began. */
  since: number;
  /** Units of the current act still to enter, in order. */
  queue: OpsUnitQueue[];
  /** The frame the next unit may enter. */
  nextEntry: number;
  /** Body id of the Operation Captain (0: none on the floor). */
  captain: number;
  /** The captain is down: his escorts withdraw and the rest of the act never comes. */
  captainDown: boolean;
  /** Bodies of the current act ordered to withdraw (they go when they can act). */
  withdrawing: number[];
  seats: OpsSeat[];
  /** Hero slots incapacitated in the current act (bits). */
  downInAct: number;
  /** Per act played: 1 when it ended with no hero incapacitated. */
  clean: number[];
  /** Frames an act was on the floor (the ledger's active time). */
  active: number;
  /** Health the heroes lost (caches and the stand-up never count back). */
  lost: number;
  /** Each hero's Health at the end of the last frame (-1: no hero). */
  lastHealth: number[];
  /** The team's full Health at the start (the Combat reference). */
  fullHealth: number;
  /** Caches taken, three numbers per choice: the act it followed, the hero slot, the cache. */
  caches: number[];
  /** Enemies defeated, surrendered and withdrawn (the record's facts). */
  defeated: number;
  surrendered: number;
  withdrawn: number;
  /** Bodies of the current act already counted as defeated, surrendered or withdrawn. */
  ended: number[];
  /** The next entry lane (alternates, so a second readable lane opens). */
  lane: number;
  event: { kind: number; frame: number; a: number; b: number };
  /** M41c: the Safeguard half (the target, its ladder, the extraction, the channels). */
  guard?: GuardState;
}

const D = () => OPS_DATA.defeat;

export function opsLog(world: World, kind: number, a = 0, b = 0): void {
  world.ops!.event = { kind, frame: world.frame, a, b };
}

/** The operation profile of a registry arena id. */
function profileIndex(arena: string): number {
  return OPS_DATA.arenas.findIndex((a) => a.id === arena);
}

/**
 * Sets up a Defeat operation on a fresh arena world (createWorld with `operation`): the state
 * from the manifest, the heroes at the floor's middle.
 */
export function setupOps(world: World, manifest: OpsManifest): void {
  const profile = profileIndex(manifest.arena);
  if (profile < 0) throw new Error(`unknown operation arena "${manifest.arena}"`);
  world.ops = {
    manifest,
    profile,
    act: -1,
    phase: OpsPhase.Before,
    since: world.frame,
    queue: [],
    nextEntry: 0,
    captain: 0,
    captainDown: false,
    withdrawing: [],
    seats: [0, 1].map(() => ({ cursor: 0, cache: -1, ready: false })),
    downInAct: 0,
    clean: [],
    active: 0,
    lost: 0,
    lastHealth: [-1, -1],
    fullHealth: 0,
    caches: [],
    defeated: 0,
    surrendered: 0,
    withdrawn: 0,
    ended: [],
    lane: 0,
    event: { kind: OpsEvent.None, frame: 0, a: 0, b: 0 },
  };
}

/** The heroes taking part (on the floor, not a co-op supporter), in slot order. */
export function opsHeroes(world: World): Fighter[] {
  return world.bodies
    .filter((b) => b.team === 'hero' && !b.ext?.support)
    .sort((a, b) => a.slot - b.slot);
}

/** How many units of the act may be on the floor at once (co-op one more, §5.5.5). */
export function opsFloorCap(world: World): number {
  const s = world.ops!;
  const a = OPS_DATA.arenas[s.profile]!;
  return a.pressureCap + (s.manifest.players > 1 ? D().coopFloor : 0);
}

/**
 * The act's units in their entry order: the captain and the act's must roles first (so the act
 * shows its rule at once), then the rest, interleaved kit by kit so a wave is never one kit in a
 * row; lanes alternate (solo: act 1 from the right, then both lanes; co-op: both lanes always).
 */
export function opsQueueFor(world: World, act: number): OpsUnitQueue[] {
  const s = world.ops!;
  const a = s.manifest.acts[act]!;
  const d = opsDifficultyIndex(s.manifest.difficulty);
  const left = a.units.map((u) => ({ kit: u.kit, n: u.count }));
  const order: { kit: string; captain: boolean }[] = [];
  if (a.captain) {
    order.push({ kit: a.captain, captain: true });
    const c = left.find((u) => u.kit === a.captain)!;
    c.n -= 1;
  }
  for (let guard = 0; guard < 256 && left.some((u) => u.n > 0); guard += 1)
    for (const u of left)
      if (u.n > 0) {
        order.push({ kit: u.kit, captain: false });
        u.n -= 1;
      }
  const coop = s.manifest.players > 1;
  return order.map((o, i) => ({
    kit: variantKit(o.kit, d),
    // Solo act 1 comes from one side only (orientation); otherwise the lanes alternate.
    lane: !coop && act === 0 ? 1 : (i + act) % 2,
    captain: o.captain,
  }));
}

function beginAct(world: World, act: number): void {
  const s = world.ops!;
  s.act = act;
  s.phase = OpsPhase.Act;
  s.since = world.frame;
  s.queue = opsQueueFor(world, act);
  s.nextEntry = world.frame;
  s.captain = 0;
  s.captainDown = false;
  s.withdrawing = [];
  s.downInAct = 0;
  for (const seat of s.seats) {
    seat.cache = -1;
    seat.ready = false;
  }
  const enc = world.encounter!;
  enc.wave = act;
  opsLog(world, OpsEvent.ActStart, act);
}

/** Where a unit of `lane` enters: just outside the view on that side, on a spawn node's depth. */
function entryPoint(world: World, lane: number, n: number): { x: number; z: number } {
  const s = world.ops!;
  const a = OPS_DATA.arenas[s.profile]!;
  const nodes = lane === 0 ? a.spawn.left : a.spawn.right;
  const node = nodes[n % nodes.length]!;
  const enc = world.encounter!;
  const margin = fx(80);
  const x =
    lane === 0
      ? Math.max(fx(node.x), enc.viewMin - margin)
      : Math.min(fx(node.x), enc.viewMax + margin);
  return { x, z: fx(node.z) };
}

/** Enemies of the act still in the fight (not down, surrendered, fleeing). */
export function opsStanding(world: World): Fighter[] {
  return world.bodies.filter(
    (b) => b.team === 'enemy' && !b.ko && !nonCombatant(b) && b.state !== MoveState.Defeated,
  );
}

/**
 * Bodies that count toward the floor cap: every one still in the fight, a disguised one too (a
 * false merchant is untargetable until revealed, then fights; it must not let a sixth one in).
 */
function onFloor(world: World): number {
  return world.bodies.filter(
    (b) =>
      b.team === 'enemy' &&
      !b.ko &&
      b.state !== MoveState.Flee &&
      b.state !== MoveState.Surrender &&
      b.state !== MoveState.Defeated,
  ).length;
}

export function opsStepEntries(world: World, gap = D().entryGap): void {
  const s = world.ops!;
  if (s.queue.length === 0 || world.frame < s.nextEntry) return;
  if (onFloor(world) >= opsFloorCap(world)) return;
  const u = s.queue.shift()!;
  const p = entryPoint(world, u.lane, s.lane);
  s.lane += 1;
  const f = spawnEnemy(world, u.kit, p.x, p.z);
  f.facing = u.lane === 0 ? 1 : -1;
  arrive(world, f);
  if (u.captain) s.captain = f.id;
  s.nextEntry = world.frame + gap;
}

/** A body that can turn and walk off now (not mid-action, not reacting, not held). */
function canGo(f: Fighter): boolean {
  return (
    !f.ko &&
    (f.state === MoveState.Idle || f.state === MoveState.Walk || f.state === MoveState.Guard)
  );
}

/** The authored withdrawal: once the captain is down, his escorts walk off the floor. */
function stepWithdrawal(world: World): void {
  const s = world.ops!;
  if (s.captain !== 0 && !s.captainDown) {
    const c = world.bodies.find((b) => b.id === s.captain);
    if (!c || c.ko || nonCombatant(c) || c.state === MoveState.Defeated) {
      s.captainDown = true;
      s.queue = [];
      // Every escort on the floor withdraws, a still-disguised one too (it would reveal later).
      for (const b of world.bodies)
        if (
          b.team === 'enemy' &&
          b.id !== s.captain &&
          !b.ko &&
          b.state !== MoveState.Flee &&
          b.state !== MoveState.Surrender &&
          b.state !== MoveState.Defeated
        )
          s.withdrawing.push(b.id);
      opsLog(world, OpsEvent.CaptainDown, s.captain, s.withdrawing.length);
    }
  }
  for (const id of [...s.withdrawing]) {
    const f = world.bodies.find((b) => b.id === id);
    if (!f || f.ko || f.state === MoveState.Defeated) {
      s.withdrawing.splice(s.withdrawing.indexOf(id), 1);
      continue;
    }
    if (f.state === MoveState.Flee || f.state === MoveState.Surrender) {
      s.withdrawing.splice(s.withdrawing.indexOf(id), 1);
      continue;
    }
    if (!canGo(f)) continue;
    f.threat = 0;
    f.order = 0;
    f.vx = 0;
    f.vz = 0;
    enter(f, MoveState.Flee, 0);
    s.withdrawing.splice(s.withdrawing.indexOf(id), 1);
    opsLog(world, OpsEvent.Withdraw, f.id);
  }
}

/** Has the act ended: nothing left to enter, nobody standing, nobody still walking off? */
export function opsActOver(world: World): boolean {
  const s = world.ops!;
  return (
    s.queue.length === 0 &&
    s.withdrawing.length === 0 &&
    opsStanding(world).length === 0 &&
    !world.bodies.some(
      (b) =>
        b.team === 'enemy' &&
        b.state === MoveState.Flee &&
        !b.ko &&
        // A runner still on the floor after this long never holds the act (it keeps running).
        b.stateFrame < FLEE_HOLDS,
    )
  );
}
/** Frames a withdrawing body may hold the end of its act (a safety; runners leave sooner). */
const FLEE_HOLDS = 900;

/**
 * A body knocked out while it walked off or knelt stays down for good: it is defeated, so the
 * sweep clears it and it never holds the act (a knocked-out runner cannot run).
 */
export function opsSettleDowned(world: World): void {
  for (const b of world.bodies)
    if (
      b.team === 'enemy' &&
      b.ko &&
      b.y <= 0 &&
      (b.state === MoveState.Flee || b.state === MoveState.Surrender)
    )
      enter(b, MoveState.Defeated, 0);
}

/** A hero down in co-op stands up at the intermission (§5.5.3: resources otherwise persist). */
export function opsStandUp(f: Fighter, at = D().reviveAt): void {
  f.ko = false;
  f.health = Math.max(1, Math.trunc((f.maxHealth * at) / 100));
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

function endAct(world: World): void {
  const s = world.ops!;
  s.clean.push(s.downInAct === 0 ? 1 : 0);
  // Surrendered enemies of the act leave the floor too (they walk off before the next act).
  for (const b of world.bodies)
    if (b.team === 'enemy' && b.state === MoveState.Surrender && !b.ko) enter(b, MoveState.Flee, 0);
  if (s.act >= s.manifest.acts.length - 1) {
    s.phase = OpsPhase.Done;
    s.since = world.frame;
    world.encounter!.result = 1; // Result.Cleared
    opsLog(world, OpsEvent.Cleared, s.act);
    return;
  }
  s.phase = OpsPhase.Intermission;
  s.since = world.frame;
  for (const f of opsHeroes(world))
    if (f.ko || f.state === MoveState.Defeated) {
      // The stand-up's Health is not a cache: it never counts back against the lost Health.
      opsStandUp(f);
      s.lastHealth[f.slot] = f.health;
    }
  for (const seat of s.seats) {
    seat.cache = -1;
    seat.ready = false;
  }
  // The cache cursor starts on the first cache the hero can take.
  if (opsCacheOffered(world))
    for (const f of opsHeroes(world)) s.seats[f.slot]!.cursor = Math.max(0, firstOpen(f, 0));
  opsLog(world, OpsEvent.ActCleared, s.act);
}

/** Does the intermission after the current act offer caches (after acts 2 and 4)? */
export function opsCacheOffered(world: World): boolean {
  const s = world.ops;
  return (
    !!s &&
    (s.phase === OpsPhase.Intermission || s.phase === OpsPhase.Countdown) &&
    D().cacheAfter.includes(s.act + 1)
  );
}

/** Why a hero cannot take cache `i` (OpsCacheBlock.None: it can). */
export function opsCacheBlock(f: Fighter, i: number): number {
  const def = OPS_DATA.caches[i]!;
  if (def.restores === 'health' && f.health >= f.maxHealth) return OpsCacheBlock.HealthFull;
  if (def.restores === 'guard' && f.defense >= DEFENSE.max) return OpsCacheBlock.GuardFull;
  if (def.restores === 'meter' && f.meter >= METER.max) return OpsCacheBlock.MeterFull;
  return OpsCacheBlock.None;
}

function takeCache(world: World, f: Fighter, i: number): void {
  const s = world.ops!;
  const def = OPS_DATA.caches[i]!;
  if (def.restores === 'health')
    f.health = Math.min(f.maxHealth, f.health + Math.trunc((f.maxHealth * def.percent) / 100));
  else if (def.restores === 'guard')
    f.defense = Math.min(DEFENSE.max, f.defense + Math.trunc((DEFENSE.max * def.percent) / 100));
  else f.meter = Math.min(METER.max, f.meter + Math.trunc((METER.max * def.percent) / 100));
  s.lastHealth[f.slot] = f.health;
  s.seats[f.slot]!.cache = i;
  s.caches.push(s.act, f.slot, i);
  opsLog(world, OpsEvent.Cache, f.slot, i);
}

/** The first cache a hero can take from the cursor on, or -1 when none can be taken. */
function firstOpen(f: Fighter, from: number): number {
  for (let k = 0; k < OPS_CACHES.length; k += 1) {
    const i = (from + k) % OPS_CACHES.length;
    if (opsCacheBlock(f, i) === OpsCacheBlock.None) return i;
  }
  return -1;
}

/**
 * The input a hero acts on this frame. In an intermission or countdown the heroes stand still
 * and their input drives the menu instead: ▲ ▼ move the cache cursor, Attack takes the cache (or,
 * with no cache to take, says ready). Outside an intermission the input goes through untouched.
 */
export function opsHeroInput(world: World, f: Fighter, input: FrameInput): FrameInput {
  const s = world.ops;
  if (!s || (s.phase !== OpsPhase.Intermission && s.phase !== OpsPhase.Countdown)) return input;
  const seat = s.seats[f.slot];
  if (!seat || s.phase !== OpsPhase.Intermission || seat.ready) return HOLD;
  const offered = opsCacheOffered(world);
  if (offered && seat.cache < 0) {
    // Guo 2027-01-01 (M41d playtest): the caches stand in a column, so ▲ ▼ move the cursor.
    if (input.dirPressed & DirBit.up)
      seat.cursor = (seat.cursor + OPS_CACHES.length - 1) % OPS_CACHES.length;
    if (input.dirPressed & DirBit.down) seat.cursor = (seat.cursor + 1) % OPS_CACHES.length;
  }
  if (input.pressed & ActionBit.Attack) {
    if (offered && seat.cache < 0) {
      if (opsCacheBlock(f, seat.cursor) === OpsCacheBlock.None) takeCache(world, f, seat.cursor);
      else if (firstOpen(f, 0) >= 0) return HOLD; // pick one that can be taken
    }
    seat.ready = true;
    opsLog(world, OpsEvent.Ready, f.slot);
  }
  return HOLD;
}
const HOLD: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function stepIntermission(world: World): void {
  const s = world.ops!;
  const team = opsHeroes(world);
  const ready = team.length > 0 && team.every((f) => s.seats[f.slot]!.ready);
  const late = world.frame - s.since >= D().intermission;
  if (!ready && !late) return;
  // The time is up: a hero who chose nothing takes the highlighted cache (or the first open).
  if (opsCacheOffered(world))
    for (const f of team) {
      const seat = s.seats[f.slot]!;
      if (seat.cache >= 0) continue;
      const i =
        opsCacheBlock(f, seat.cursor) === OpsCacheBlock.None ? seat.cursor : firstOpen(f, 0);
      if (i >= 0) takeCache(world, f, i);
    }
  for (const f of team) s.seats[f.slot]!.ready = true;
  s.phase = OpsPhase.Countdown;
  s.since = world.frame;
}

/** The record's facts each frame: incapacitation, Health lost, active time, enemies' ends. */
export function opsTrack(world: World): void {
  const s = world.ops!;
  for (const f of opsHeroes(world)) {
    if (s.lastHealth[f.slot]! < 0) {
      s.lastHealth[f.slot] = f.health;
      s.fullHealth += f.maxHealth;
    }
    const was = s.lastHealth[f.slot]!;
    if (f.health < was) s.lost += was - f.health;
    s.lastHealth[f.slot] = f.health;
    if (s.phase === OpsPhase.Act && (f.ko || f.state === MoveState.Defeated))
      s.downInAct |= 1 << f.slot;
  }
  if (s.phase === OpsPhase.Act) s.active += 1;
  // How each enemy left the fight, counted once per body (defeated, surrendered or fled).
  for (const b of world.bodies) {
    if (b.team !== 'enemy' || s.ended.includes(b.id)) continue;
    const how =
      b.ko || b.state === MoveState.Defeated
        ? 1
        : b.state === MoveState.Surrender
          ? 2
          : b.state === MoveState.Flee
            ? 3
            : 0;
    if (how === 0) continue;
    s.ended.push(b.id);
    if (how === 1) s.defeated += 1;
    else if (how === 2) s.surrendered += 1;
    else s.withdrawn += 1;
  }
}

/**
 * One frame of a Defeat operation, called by the encounter in place of its waves (after the
 * sweep and the all-heroes-down check): act entries, the captain and the withdrawal, the act's
 * end, the intermission and the countdown.
 */
export function stepOps(world: World): void {
  const s = world.ops!;
  opsTrack(world);
  switch (s.phase) {
    case OpsPhase.Before:
      if (world.frame - s.since >= D().firstAct) beginAct(world, 0);
      return;
    case OpsPhase.Act:
      opsSettleDowned(world);
      opsStepAround(world);
      opsStepEntries(world);
      stepWithdrawal(world);
      if (opsActOver(world)) endAct(world);
      return;
    case OpsPhase.Intermission:
      stepIntermission(world);
      return;
    case OpsPhase.Countdown:
      if (world.frame - s.since >= D().countdown) beginAct(world, s.act + 1);
      return;
    default:
      return;
  }
}

/**
 * A troublemaker walking into solid scenery (a guardrail, a crate) steps round it in depth, as
 * runners do (M33b): the registry arenas keep their sources' props and lent ones, and a body
 * pushing into one forever stalled a wave (the M41b extras' bot runs).
 */
export function opsStepAround(world: World): void {
  for (const b of opsStanding(world)) {
    if (b.state !== MoveState.Walk || b.y > 0) continue;
    if (b.vx === 0) {
      // M41d: walking straight in depth into scenery (the acceptance sweep found a troublemaker
      // pressing into a board stack with a hero behind it, both still forever; the Safeguard
      // perimeter barriers are another such place): it steps along it to the nearer end.
      if (b.vz === 0) continue;
      const deep = { x: b.x, z: b.z + b.vz * 6, hw: BODY_HALF_W, hd: BODY_HALF_D };
      const s = solidAt(world, deep, b.y);
      if (!s) continue;
      const sx = b.x >= s.x ? 1 : -1;
      const room = sx === 1 ? world.bounds.maxX - (s.x + s.hw) : s.x - s.hw - world.bounds.minX;
      const dx = room > BODY_HALF_W * 2 ? sx : -sx;
      b.x = Math.max(world.bounds.minX, Math.min(world.bounds.maxX, b.x + dx * STEP_AROUND));
      continue;
    }
    const ahead = { x: b.x + b.vx * 6, z: b.z, hw: BODY_HALF_W, hd: BODY_HALF_D };
    const s = solidAt(world, ahead, b.y);
    if (!s) continue;
    const sz = b.z >= s.z ? 1 : -1;
    const room = sz === 1 ? world.bounds.maxZ - (s.z + s.hd) : s.z - s.hd - world.bounds.minZ;
    const dz = room > BODY_HALF_D * 2 ? sz : -sz;
    b.z = Math.max(world.bounds.minZ, Math.min(world.bounds.maxZ, b.z + dz * STEP_AROUND));
  }
}
const STEP_AROUND = fx(4);

/** What the HUD and the guide line need (presentation reads this, never the queue itself). */
export interface OpsView {
  act: number;
  acts: number;
  phase: OpsPhase;
  /** Frames left of the intermission (0 outside it). */
  left: number;
  /** Units of the act still to come plus those standing. */
  remaining: number;
  captain: number;
  captainDown: boolean;
  cacheOffered: boolean;
  seats: OpsSeat[];
}

export function opsView(world: World): OpsView | null {
  const s = world.ops;
  if (!s) return null;
  return {
    act: s.act,
    acts: s.manifest.acts.length,
    phase: s.phase,
    left:
      s.phase === OpsPhase.Intermission
        ? Math.max(0, D().intermission - (world.frame - s.since))
        : s.phase === OpsPhase.Countdown
          ? Math.max(0, D().countdown - (world.frame - s.since))
          : 0,
    remaining: s.queue.length + opsStanding(world).length,
    captain: s.captain,
    captainDown: s.captainDown,
    cacheOffered: opsCacheOffered(world),
    seats: s.seats.map((x) => ({ ...x })),
  };
}

/** Protected scenery (property Protected or above) still standing, and how much there is. */
export function opsScenery(world: World): { intact: number; of: number } {
  const arena = ARENAS[world.encounter?.arena ?? -1];
  const defs = arena?.scenery?.breakables ?? [];
  let of = 0;
  let intact = 0;
  world.environment.breakables.forEach((b, i) => {
    if ((defs[i]?.property ?? 0) < 1) return;
    of += 1;
    if (b.state !== BreakState.Broken) intact += 1;
  });
  return { intact, of };
}

/** The kit id of an enemy body (base art id, for names). */
export function opsKitId(f: Fighter): string {
  return ENEMIES[f.hero]?.id ?? '';
}

/** Is `f` the Operation Captain (the drawn marker)? */
export function opsIsCaptain(world: World, f: Fighter): boolean {
  return !!world.ops && world.ops.captain === f.id && !world.ops.captainDown;
}

/** The Defeat profile of the operation's arena (for the ledger's target time). */
export function opsProfile(world: World) {
  return world.ops ? opsArena(world.ops.manifest.arena) : undefined;
}

export function opsLiving(world: World): number {
  return livingHeroes(world).length;
}

/** Canonical bytes of the operation state (hashWorld). */
export function encodeOps(w: ByteWriter, world: World): void {
  const s = world.ops;
  if (!s) return;
  w.u8(0x41);
  w.u32(s.manifest.seed % 2 ** 32);
  w.u32(Math.floor(s.manifest.seed / 2 ** 32));
  w.u32(s.profile);
  w.i32(s.act);
  w.u8(s.phase);
  w.i32(s.since);
  w.u32(s.queue.length);
  for (const q of s.queue) for (const v of [q.kit, q.lane, q.captain ? 1 : 0]) w.i32(v);
  w.i32(s.nextEntry);
  w.u32(s.captain);
  w.u8(s.captainDown ? 1 : 0);
  w.u32(s.withdrawing.length);
  for (const id of s.withdrawing) w.u32(id);
  w.u32(s.seats.length);
  for (const seat of s.seats) {
    w.i32(seat.cursor);
    w.i32(seat.cache);
    w.u8(seat.ready ? 1 : 0);
  }
  w.u32(s.downInAct);
  w.u32(s.clean.length);
  for (const c of s.clean) w.u8(c);
  w.u32(s.active);
  w.u32(s.lost);
  for (const h of s.lastHealth) w.i32(h);
  w.u32(s.fullHealth);
  w.u32(s.caches.length);
  for (const c of s.caches) w.i32(c);
  w.u32(s.defeated);
  w.u32(s.surrendered);
  w.u32(s.withdrawn);
  w.u32(s.ended.length);
  for (const id of s.ended) w.u32(id);
  w.u32(s.lane);
  w.u8(s.event.kind);
  w.i32(s.event.frame);
  w.i32(s.event.a);
  w.i32(s.event.b);
}

/**
 * Lesson AZ5b: the next-step guide of a Defeat operation (`guide.next.<step>`; numbers never
 * renumber): the first wave on its way, the fight with the count left (an arrow when every enemy
 * is off screen), the captain with his marker, the escorts walking off, the cache choice, the
 * readiness and the next act's count. Never silent until the operation is over.
 */
export const OpsGuideStep = {
  Coming: 41,
  Fight: 42,
  Captain: 43,
  Withdrawing: 44,
  Cache: 45,
  Ready: 46,
  Next: 47,
} as const;

export function opsGuide(world: World): {
  step: number;
  left: number;
  x: number | null;
  z: number | null;
} | null {
  const s = world.ops;
  const enc = world.encounter;
  if (!s || !enc || enc.result !== 0) return null;
  const px = (v: number) => Math.round(v / 256);
  const at = (step: number, left: number, f?: Fighter) => ({
    step,
    left,
    x: f ? px(f.x) : null,
    z: f ? px(f.z) : null,
  });
  switch (s.phase) {
    case OpsPhase.Before:
      return at(OpsGuideStep.Coming, 0);
    case OpsPhase.Intermission: {
      const seconds = Math.ceil(Math.max(0, D().intermission - (world.frame - s.since)) / 60);
      const choosing =
        opsCacheOffered(world) && opsHeroes(world).some((f) => s.seats[f.slot]!.cache < 0);
      return at(choosing ? OpsGuideStep.Cache : OpsGuideStep.Ready, seconds);
    }
    case OpsPhase.Countdown:
      return at(OpsGuideStep.Next, s.act + 2);
    case OpsPhase.Act: {
      const cap =
        !s.captainDown && s.captain !== 0
          ? world.bodies.find((b) => b.id === s.captain)
          : undefined;
      if (cap) return at(OpsGuideStep.Captain, 0, cap);
      const up = opsStanding(world);
      if (up.length === 0 && s.queue.length === 0) return at(OpsGuideStep.Withdrawing, 0);
      const inView = up.some((b) => b.x >= enc.viewMin && b.x <= enc.viewMax);
      const team = opsHeroes(world);
      const cx = team.length ? team.reduce((n, h) => n + h.x, 0) / team.length : 0;
      const near = [...up].sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
      return at(OpsGuideStep.Fight, s.queue.length + up.length, inView ? undefined : near);
    }
    default:
      return null;
  }
}

/**
 * Lab only (the *Operations* panel's "End this wave"): the act's units still to enter never come
 * and every one on the floor is defeated, so the intermission and the next act can be checked
 * without fighting through. A Lab world is never recorded or played online.
 */
export function opsLabEndAct(world: World): void {
  const s = world.ops;
  if (!s || s.phase !== OpsPhase.Act) return;
  s.queue.length = 0;
  for (const b of opsStanding(world)) {
    b.health = 0;
    b.ko = true;
    enter(b, MoveState.Defeated, 0);
  }
}

/**
 * Guo 2026-12-30: the place's own scenery plus the manifest's extras: cover props lent by other
 * cleared places (never protected property, so the ledger's scenery line counts the place's own
 * only) and floor weapons. Applied when the world is made, before anything moves.
 */
export function opsStageLayout(base: StageLayout | null, m: OpsManifest): StageLayout | null {
  const x = m.extras;
  if (!x || (x.props.length === 0 && x.items.length === 0)) return base;
  const props = x.props.flatMap((p) => {
    const b = ARENAS.find((a) => a.id === p.from)?.scenery?.breakables[p.index];
    if (!b) return [];
    // A lent prop keeps its look and toughness, not its home's name or protection.
    return [{ ...b, x: p.x, z: p.z, property: 0, cluster: 0, name: undefined }];
  });
  return {
    ...base,
    items: [...(base?.items ?? []), ...x.items.map((i) => ({ ...i }))],
    surfaces: base?.surfaces ?? [],
    breakables: [...(base?.breakables ?? []), ...props],
    hazards: base?.hazards ?? [],
  };
}
