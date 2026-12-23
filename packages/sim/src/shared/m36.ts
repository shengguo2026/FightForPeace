/**
 * M36b Stage 6 *The Price of Leverage* district systems (plan
 * docs/superpowers/plans/2026-12-16-m36b-stage6-district-systems.md, decisions 1–11; review 26
 * checks 4, 5, 7 and 11), generic and data-driven (an arena's `district`), proved in the Combat
 * Lab with a training actor before the real roles arrive in M36c (lesson W2):
 *
 * - **Corridors** (§8.1): three protected groups (the commuters, the civic minibus, the response
 *   van) on the M25 protected-unit rule: each waits while a hostile stands in its corridor zone
 *   and moves on when the zone is clear; none is a body, so nothing can hurt them. Solo, the next
 *   corridor's hostiles are a reserve until the previous corridor is clear (waves); co-op lets
 *   two overlap.
 * - **Device channels** (§8.2, §10.1, §11.1, §14.2): a hostile channel against a device writes
 *   one completion of the channel id on its asset's authority list (`applyS6Ledger`, source
 *   `channel`); nothing else can. A device with a `tether` keeps its channeller locally
 *   connected: progress pauses while the channeller reels or stands outside the area, and the
 *   channel ends when the channeller is downed. Breaking the device's override rig ends it.
 * - **The jammer** (§10.1): placed when `yard_preparation_denied` is false; while it stands the
 *   objective markers hide (only the markers: labels, shapes, colours, sounds stay).
 * - ***Keep the Current*** (§10.2): three hold steps in order (solo) on the M34b hold system;
 *   step 3 brings the interruption team; success writes Microgrid Stabilized, the isolation
 *   hold writes Emergency Isolation Used. Neither touches an asset.
 * - **Cargo** (§11.2): a breach channel first holds its group's firing position (written once),
 *   then a completion spends one round and writes Damaged; an interruption is counted.
 * - **Budget** (§16, §21): at most one district channel solo, two in co-op (a breach only on a
 *   separate lane), each warning at least `WARN_SPACING` frames after the last; after a down in
 *   co-op the later channel gets one bounded extension.
 * - **Carts** (§11.1, §18): a breakable each, pushed along its marked lane by Interact plus a
 *   direction; it brakes before people, bodies, equipment and the lane's ends and never deals
 *   damage; Interact without a direction takes its door off (a safe throwable); once damaged it
 *   is static cover for good.
 * - **District people** and **provisions** (§25.2: one item solo, two owned portions in co-op).
 */
import { fx } from '../math/fixed';
import { Cheat, sessionCheat } from '../cheats/cheats';
import { ActionBit } from '../input/bits';
import {
  BreakState,
  type Fighter,
  type FrameInput,
  ItemState,
  MoveState,
  type World,
} from '../world/types';
import type { ArenaDef, AreaDef, ChannelDef, DistrictDef, EnemyProfile } from '../combat/types';
import { WEAPONS } from '../combat/armory';
import { spawnItem } from '../combat/held';
import { nonCombatant } from '../combat/damage';
import { ENEMIES } from '../combat/roster';
import { ARENAS, livingHeroes } from '../enemies/data';
import { walkTo } from '../enemies/ai';
import { ChannelPhase, objectiveDefs } from '../objectives/state';
import { CargoState, Optional, S6, applyCargo, applyS6Ledger } from '../objectives/s6ledger';
import { BODY_HALF_W } from '../movement/profile';
import {
  CorridorPhase,
  CurrentResult,
  M36Event,
  type M36State,
  PersonMode,
  m36Log,
  newM36,
} from './m36state';
import {
  crewHoldDone,
  crewHoldOpen,
  crewInteract,
  crewObjectiveJobs,
  setupCrew,
  stepCrew,
} from './m36crew';

/** Frames between the warnings of two district channels (review 26 check 5). */
export const WARN_SPACING = 90;
/** The co-op budget's bounded extension after a down (§21), frames. */
export const EXTENSION = 180;
/** A cart's push speed (px per frame) and how far ahead it brakes (px). */
const CART_SPEED = fx(1.5);
const CART_BRAKE = fx(24);
/** A hero this close to a cart's side (px, each axis) can push it or take its door off. */
const CART_REACH_X = fx(60);
const CART_REACH_Z = fx(60);
/** A person walks this fast unless the data says otherwise (px per frame). */
const STATES_DOWN: readonly number[] = [
  MoveState.Launched,
  MoveState.Down,
  MoveState.GetUp,
  MoveState.Grabbed,
  MoveState.Defeated,
];
const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

function arenaOf(world: World): ArenaDef | undefined {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The room's district (or undefined). */
export function districtOf(world: World): DistrictDef | undefined {
  return arenaOf(world)?.district;
}

/** Does the room use the M36 district systems (then the world gets its `m36` state)? */
export function usesM36(world: World): boolean {
  return !!districtOf(world);
}

/** The ledger asset whose authority list names this channel id (-1: none). */
export function deviceAsset(id: string): number {
  return S6.assets.findIndex((a) => a.authority.includes(id));
}

const inArea = (a: AreaDef, x: number, z: number) =>
  Math.abs(x - fx(a.x)) <= fx(a.hw) && Math.abs(z - fx(a.z)) <= fx(a.hd);

/** Is any standing hostile inside the area? */
export function hostileIn(world: World, a: AreaDef): boolean {
  return world.bodies.some(
    (b) => b.team === 'enemy' && !b.ko && !nonCombatant(b) && inArea(a, b.x, b.z),
  );
}

export interface M36Options {
  /** The pressure record's `yard_preparation_denied` (the Lab toggle; true: no jammer). */
  denied?: boolean;
}

/** Arena setup: the state, the corridors, the people, the carts, the jammer and the food. */
export function setupM36(world: World, opts: M36Options = {}): void {
  const d = districtOf(world);
  if (!d) return;
  const s = newM36();
  world.m36 = s;
  s.record.pressure.yardDenied = opts.denied ?? false;
  s.corridors = d.corridors.map((c) => ({
    x: fx(c.route[0]!.x),
    z: fx(c.route[0]!.z),
    leg: 1,
    phase: CorridorPhase.Held,
    since: world.frame,
  }));
  s.people = d.people.map((p) => ({
    x: fx(p.x),
    z: fx(p.z),
    leg: 0,
    mode: PersonMode.Stand,
    since: world.frame,
    facing: 1,
  }));
  s.carts = d.carts.map((c) => ({ pusher: 0, braked: false, door: c.door, damaged: false }));
  s.jammer = d.jammer >= 0;
  if (s.record.pressure.yardDenied) denyYard(world);
  placeFood(world, d.food);
  // M36e (§28): FULLPANTRY adds one copy of the room's first ordinary provision, 80 px to the
  // right; the Balanced Village Meal (`pantry: false`) and the branch Gel never count.
  const plain = d.food.find(
    (f) => WEAPONS.find((w) => w.id === f.weapon)?.provision?.pantry !== false,
  );
  if (plain && sessionCheat(world, Cheat.FULLPANTRY)) placeFood(world, [plain], 80);
  // M36c: the crew, the retrieval team and the robot bay.
  setupCrew(world, s, d);
}

/**
 * The pressure record's `yard_preparation_denied` (§9; the Lab toggle, a world option): the
 * jammer was never placed (its breakable stands broken, without fragments or an incident).
 */
export function denyYard(world: World): void {
  const s = world.m36;
  const d = districtOf(world);
  if (!s || !d) return;
  s.record.pressure.yardDenied = true;
  s.jammer = false;
  const jam = d.jammer >= 0 ? world.environment.breakables[d.jammer] : undefined;
  if (jam) {
    jam.state = BreakState.Broken;
    jam.spawned = true;
  }
}

/** §25.2: one item solo; co-op two half portions of the same type, each owned by one hero. */
function placeFood(world: World, food: DistrictDef['food'], dx = 0): void {
  const heroes = world.bodies.filter((b) => b.team === 'hero').sort((a, b) => a.slot - b.slot);
  for (const f of food) {
    const whole = WEAPONS.findIndex((w) => w.id === f.weapon);
    const half = WEAPONS.findIndex((w) => w.id === `${f.weapon}-half`);
    if (heroes.length >= 2 && half >= 0) {
      heroes.slice(0, 2).forEach((h, i) => {
        const it = spawnItem(world, half, fx(f.x + dx + (i === 0 ? -40 : 40)), fx(f.z));
        it.reserveFor = h.id;
        it.reserveUntil = 0x7fffffff;
      });
    } else if (whole >= 0) spawnItem(world, whole, fx(f.x + dx), fx(f.z));
  }
}

/**
 * A second hero joined (the second player's first input): each district provision still lying
 * untouched becomes the two owned half portions (§25.2), as if the room had started in co-op.
 */
export function m36Join(world: World): void {
  const d = districtOf(world);
  if (!world.m36 || !d) return;
  for (const f of d.food) {
    const whole = WEAPONS.findIndex((w) => w.id === f.weapon);
    const it = world.items.find(
      (i) => i.def === whole && i.state === ItemState.Ground && i.x === fx(f.x) && i.z === fx(f.z),
    );
    if (!it || WEAPONS.findIndex((w) => w.id === `${f.weapon}-half`) < 0) continue;
    it.state = ItemState.Gone;
    placeFood(world, [f]);
  }
}

// --- the frame -----------------------------------------------------------------------------

/** One frame (after the encounter step): corridors, people, carts, rigs, the jammer, the branch. */
export function stepM36(world: World): void {
  const s = world.m36;
  const d = districtOf(world);
  if (!s || !d) return;
  stepCorridors(world, s, d);
  stepPeople(world, s, d);
  stepCarts(world, s, d);
  if (s.jammer) {
    const jam = world.environment.breakables[d.jammer];
    if (jam && jam.state === BreakState.Broken && s.log.kind !== M36Event.JammerBroken) {
      s.jammer = false;
      m36Log(world, M36Event.JammerBroken);
    }
  }
  stepCurrent(world, s, d);
  stepExtension(world, s);
  // M36c: reserves, crew jobs, loads, the heavy gun, the evacuation line, robots, the courier.
  if (s.crew) stepCrew(world, s, d);
}

/** Moves (x, z) toward (tx, tz) by at most `step` on each axis; true once there. */
function approach(p: { x: number; z: number }, tx: number, tz: number, step: number): boolean {
  p.x = p.x < tx ? Math.min(tx, p.x + step) : Math.max(tx, p.x - step);
  p.z = p.z < tz ? Math.min(tz, p.z + step) : Math.max(tz, p.z - step);
  return p.x === tx && p.z === tz;
}

function stepCorridors(world: World, s: M36State, d: DistrictDef): void {
  const wave = world.encounter?.wave ?? -1;
  d.corridors.forEach((def, i) => {
    const c = s.corridors[i]!;
    if (c.phase === CorridorPhase.Safe) return;
    const blocked = wave < def.wave || hostileIn(world, def.zone);
    if (blocked) {
      if (c.phase === CorridorPhase.Moving) {
        c.phase = CorridorPhase.Waiting;
        c.since = world.frame;
        m36Log(world, M36Event.CorridorWaiting, i);
      }
      return;
    }
    if (c.phase !== CorridorPhase.Moving) {
      c.phase = CorridorPhase.Moving;
      c.since = world.frame;
      m36Log(world, M36Event.CorridorMoving, i);
    }
    const p = def.route[c.leg]!;
    if (!approach(c, fx(p.x), fx(p.z), Math.round(fx(def.speed)))) return;
    if (c.leg + 1 < def.route.length) {
      c.leg += 1;
      return;
    }
    c.phase = CorridorPhase.Safe;
    c.since = world.frame;
    m36Log(world, M36Event.CorridorSafe, i);
  });
}

function stepPeople(world: World, s: M36State, d: DistrictDef): void {
  d.people.forEach((def, i) => {
    const p = s.people[i]!;
    if (def.route.length === 0 || p.mode === PersonMode.Done) return;
    if (def.zone && hostileIn(world, def.zone)) {
      if (p.mode !== PersonMode.Wait) {
        p.mode = PersonMode.Wait;
        p.since = world.frame;
      }
      return;
    }
    const q = def.route[p.leg]!;
    const tx = fx(q.x);
    if (tx !== p.x) p.facing = tx > p.x ? 1 : -1;
    if (p.mode !== PersonMode.Walk) {
      p.mode = PersonMode.Walk;
      p.since = world.frame;
    }
    if (!approach(p, tx, fx(q.z), Math.round(fx(def.speed)))) return;
    if (p.leg + 1 < def.route.length) p.leg += 1;
    else {
      p.mode = PersonMode.Done;
      p.since = world.frame;
    }
  });
}

/** Are all three corridors safe (the bridge room is done)? */
export function corridorsSafe(world: World): boolean {
  const s = world.m36;
  return !!s && s.corridors.every((c) => c.phase === CorridorPhase.Safe);
}

// --- device and cargo channels -------------------------------------------------------------

/** A channel of the district (a device or a cargo breach). */
export function districtChannel(d: ChannelDef): boolean {
  return d.device !== undefined || d.cargo !== undefined;
}

/** A device's or cargo group's channel can no longer do anything (it closes). */
export function m36TargetLocked(world: World, d: ChannelDef): boolean {
  const s = world.m36;
  const dist = districtOf(world);
  if (!s || !dist) return true;
  if (d.cargo !== undefined) {
    const g = dist.cargo[d.cargo];
    return !g || s.record.cargo[g.group]?.state === CargoState.Damaged;
  }
  const dev = dist.devices[d.device!];
  if (!dev) return true;
  if (dev.rig >= 0 && world.environment.breakables[dev.rig]?.state === BreakState.Broken)
    return true;
  const asset = deviceAsset(dev.id);
  const done = s.record.ledger.completed[asset] ?? [];
  return asset < 0 || done.includes(S6.assets[asset]!.authority.indexOf(dev.id));
}

const live = (phase: number) => phase === ChannelPhase.Approach || phase === ChannelPhase.Working;

/**
 * The budget (§16): solo one district channel at a time, co-op two (a cargo breach only on a
 * lane no other breach uses), and a new warning only `WARN_SPACING` frames after the last one.
 */
export function m36Busy(world: World, i: number): boolean {
  const s = world.m36!;
  if (world.frame - s.lastWarn < WARN_SPACING) return true;
  const defs = objectiveDefs(world)!.channels;
  const d = defs[i]!;
  const dist = districtOf(world)!;
  const running = world
    .objectives!.channels.map((c, k) => ({ c, d: defs[k]! }))
    .filter(({ c, d: e }) => districtChannel(e) && live(c.phase));
  const limit = livingHeroes(world).length >= 2 ? 2 : 1;
  // M36c: the crew's objective jobs (loads, areas, robot routes, the jammer) share the budget.
  if (running.length + crewObjectiveJobs(world) >= limit) return true;
  if (d.cargo !== undefined) {
    const lane = dist.cargo[d.cargo]?.lane ?? 0;
    if (running.some(({ d: e }) => e.cargo !== undefined && dist.cargo[e.cargo]?.lane === lane))
      return true;
  }
  return false;
}

/** Where the actor stands to work it: beside the device, or inside the firing position. */
export function m36ChannelSpot(world: World, d: ChannelDef): { x: number; z: number } {
  const dist = districtOf(world);
  if (d.cargo !== undefined) {
    const g = dist?.cargo[d.cargo];
    return g ? { x: fx(g.zone.x), z: fx(g.zone.z) } : { x: fx(d.x), z: fx(d.z) };
  }
  return { x: fx(d.x), z: fx(d.z) };
}

/** What the channel faces: the device or the cargo it aims at. */
export function m36ChannelTarget(world: World, d: ChannelDef): number {
  const dist = districtOf(world);
  if (d.cargo !== undefined) return fx(dist?.cargo[d.cargo]?.x ?? d.x);
  return fx(dist?.devices[d.device!]?.x ?? d.x);
}

/**
 * A working district channel's actor this frame: `end` (downed, defeated, gone: the channel
 * stops), `pause` (tethered: reeling or outside the marked area, progress kept; or the co-op
 * extension) or `ok`. Untethered channels end on any reaction (the M25 rule).
 */
export function m36ChannelCheck(
  world: World,
  i: number,
  d: ChannelDef,
  f: Fighter | undefined,
): 'ok' | 'pause' | 'end' {
  const s = world.m36!;
  if (!f || f.ko || nonCombatant(f)) return 'end';
  const tether = d.device !== undefined ? districtOf(world)?.devices[d.device]?.tether : null;
  if (!tether) return WORKING.includes(f.state) ? (s.extChannel === i ? 'pause' : 'ok') : 'end';
  if (STATES_DOWN.includes(f.state)) return 'end';
  if (!WORKING.includes(f.state) || !inArea(tether, f.x, f.z)) return 'pause';
  if (s.extChannel === i && world.frame < s.extUntil) return 'pause';
  return 'ok';
}

/** A tethered channeller knocked out of its area walks back in (the AI's hook). */
export function m36Reconnect(world: World, f: Fighter, prof: EnemyProfile, d: ChannelDef): boolean {
  const tether = d.device !== undefined ? districtOf(world)?.devices[d.device]?.tether : null;
  if (!tether || inArea(tether, f.x, f.z)) return false;
  walkTo(f, prof, fx(d.x), fx(d.z), fx(14), fx(10));
  return true;
}

/** The channel was offered: its warning starts (the spacing counts from here). */
export function m36ChannelOffered(world: World): void {
  if (world.m36) world.m36.lastWarn = world.frame;
}

/** The actor reached its spot: a breach first holds its group's firing position (written once). */
export function m36ChannelStart(world: World, d: ChannelDef, actor: number): void {
  const s = world.m36!;
  if (d.device !== undefined) {
    m36Log(world, M36Event.DeviceStart, d.device, actor);
    return;
  }
  const g = districtOf(world)?.cargo[d.cargo!];
  if (!g || !d.role || s.record.cargo[g.group]?.position) return;
  const r = applyCargo(
    s.record.cargo,
    { kind: 'cargo-position', cargo: g.group, held: true },
    d.role,
  );
  if (r.ok) {
    s.record.cargo = r.cargo;
    m36Log(world, M36Event.CargoPosition, d.cargo!, actor);
  }
}

/** A completed district channel: one ledger step, or the breach (Damaged, one round spent). */
export function m36ChannelDone(world: World, d: ChannelDef, actor: number): void {
  const s = world.m36!;
  const dist = districtOf(world)!;
  if (d.device !== undefined) {
    const dev = dist.devices[d.device]!;
    const asset = deviceAsset(dev.id);
    const r = applyS6Ledger(
      s.record.ledger,
      { kind: 'complete', asset, channel: dev.id },
      'channel',
    );
    if (r.ok) {
      s.record.ledger = r.ledger;
      m36Log(world, M36Event.DeviceDone, d.device, asset);
    }
    return;
  }
  const g = dist.cargo[d.cargo!]!;
  const f = world.bodies.find((b) => b.id === actor);
  const cause = f ? Math.max(0, f.hero) : 0;
  const r = applyCargo(
    s.record.cargo,
    { kind: 'cargo-breach', cargo: g.group, cause },
    d.role ?? '',
  );
  if (!r.ok) return;
  s.record.cargo = r.cargo;
  s.shots += 1;
  // The training actor's finite round: a held firearm spends one exact round.
  const item = f && f.item !== 0 ? world.items.find((it) => it.id === f.item) : undefined;
  if (item && item.ammo > 0) item.ammo -= 1;
  m36Log(world, M36Event.CargoBreach, d.cargo!, actor);
}

/** A working district channel was stopped: a breach counts an interruption; a device logs it. */
export function m36ChannelStopped(world: World, d: ChannelDef): void {
  const s = world.m36!;
  const dist = districtOf(world)!;
  if (d.device !== undefined) {
    const dev = dist.devices[d.device];
    const rigBroken =
      !!dev && dev.rig >= 0 && world.environment.breakables[dev.rig]?.state === BreakState.Broken;
    m36Log(world, rigBroken ? M36Event.RigBroken : M36Event.DeviceEnded, d.device);
    return;
  }
  const g = dist.cargo[d.cargo!];
  if (!g) return;
  const r = applyCargo(s.record.cargo, { kind: 'cargo-interrupt', cargo: g.group }, 'hero');
  if (r.ok) {
    s.record.cargo = r.cargo;
    m36Log(world, M36Event.CargoInterrupted, d.cargo!);
  }
}

/**
 * M36c hook (§15.5): the Recovery Specialist restarts a broken override rig once. Returns true
 * when the rig stood up again (Intact, its channel offered anew after its cooldown).
 */
export function restartRig(world: World, device: number): boolean {
  const dev = districtOf(world)?.devices[device];
  const b = dev && dev.rig >= 0 ? world.environment.breakables[dev.rig] : undefined;
  if (!b || b.state !== BreakState.Broken) return false;
  b.state = BreakState.Intact;
  b.power = 0;
  return true;
}

/**
 * §21: in co-op, when a hero goes down while two district channels run, the later one pauses
 * for one bounded extension, so it cannot become impossible while the partner revives.
 */
function stepExtension(world: World, s: M36State): void {
  if (s.extChannel >= 0 && world.frame >= s.extUntil) s.extChannel = -1;
  const o = world.objectives;
  const defs = objectiveDefs(world);
  if (!o || !defs || s.extChannel >= 0) return;
  const heroes = world.bodies.filter((b) => b.team === 'hero');
  if (heroes.length < 2 || !heroes.some((h) => h.ko)) return;
  const running = o.channels
    .map((c, i) => ({ c, i }))
    .filter(({ c, i }) => districtChannel(defs.channels[i]!) && c.phase === ChannelPhase.Working);
  if (running.length < 2) return;
  // The later of the two: less progress (the lower index on a tie).
  const later = running.reduce((a, b) => (b.c.progress < a.c.progress ? b : a));
  if (s.log.kind === M36Event.Extension && s.log.a === later.i) return;
  s.extChannel = later.i;
  s.extUntil = world.frame + EXTENSION;
  m36Log(world, M36Event.Extension, later.i);
}

/** While the jammer stands, the objective markers hide (only the markers, §10.1). */
export function markersHidden(world: World): boolean {
  const s = world.m36;
  return !!s && s.jammer;
}

// --- Keep the Current (the M34b holds with `step`) ------------------------------------------

/** The arena's hold index (within `holds`) of a *Keep the Current* step, or -1. */
function stepHold(a: ArenaDef, step: number): number {
  return (a.holds ?? []).findIndex((h) => h.step === step);
}

/** m34 target index of a hold of `holds` (the truck's repairs come first). */
function targetOf(a: ArenaDef, hold: number): number {
  return (a.convoy?.repairs.length ?? 0) + hold;
}

function stepDone(world: World, a: ArenaDef, step: number): boolean {
  const h = stepHold(a, step);
  return h >= 0 && world.m34?.targets[targetOf(a, h)]?.state === 2;
}

/**
 * May this hold be worked now? Undefined for holds that are not *Keep the Current*'s. Solo,
 * the steps go in order; co-op, steps 1 and 2 may be split, step 3 waits for both. Nothing
 * opens once the branch has its result; the isolation hold closes once step 3 is done.
 */
export function m36HoldOpen(world: World, target: number, f?: Fighter): boolean | undefined {
  const a = arenaOf(world);
  const s = world.m36;
  if (!a || !s) return undefined;
  const hold = target - (a.convoy?.repairs.length ?? 0);
  const h = a.holds?.[hold];
  // M36c: the disposal clamp and the robot racks.
  if (h && (h.kind === 'clamp' || h.kind === 'release'))
    return crewHoldOpen(world, h.kind, h.id, f);
  if (!h || (h.kind !== 'switch' && h.kind !== 'lever' && h.kind !== 'isolate')) return undefined;
  if (s.result !== CurrentResult.Open) return false;
  if (h.kind === 'isolate') return !stepDone(world, a, 3);
  const step = h.step ?? 0;
  const coop = livingHeroes(world).length >= 2;
  if (step === 3) return stepDone(world, a, 1) && stepDone(world, a, 2);
  if (step === 2 && !coop) return stepDone(world, a, 1);
  return true;
}

/** A finished hold: a step is logged; the isolation hold writes Emergency Isolation Used. */
export function m36HoldDone(world: World, target: number, f?: Fighter): void {
  const a = arenaOf(world);
  const s = world.m36;
  if (!a || !s) return;
  const h = a.holds?.[target - (a.convoy?.repairs.length ?? 0)];
  if (!h) return;
  if (h.kind === 'clamp' || h.kind === 'release') return crewHoldDone(world, h.kind, h.id, f);
  if (h.kind === 'isolate') return writeResult(world, CurrentResult.IsolationUsed);
  if (h.step) m36Log(world, M36Event.StepDone, h.step);
}

function writeResult(world: World, result: 1 | 2): void {
  const s = world.m36!;
  const r = applyS6Ledger(s.record.ledger, { kind: 'optional', result: 0, value: result }, 'canon');
  if (!r.ok) return;
  s.record.ledger = r.ledger;
  s.result = result;
  m36Log(world, result === CurrentResult.Stabilized ? M36Event.Stabilized : M36Event.IsolationUsed);
}

/** The branch: step 3 brings the team; step 3 done with the team defeated is Stabilized. */
function stepCurrent(world: World, s: M36State, d: DistrictDef): void {
  const a = arenaOf(world)!;
  if (!d.current || s.result !== CurrentResult.Open) return;
  const h3 = stepHold(a, 3);
  const t3 = h3 >= 0 ? world.m34?.targets[targetOf(a, h3)] : undefined;
  if (!s.team && t3 && t3.progress > 0) {
    s.team = true;
    m36Log(world, M36Event.Team);
  }
  const enc = world.encounter;
  // M36e: a team member who surrendered is down too (found on the route: a surrendered
  // technician stayed in the wave's ids and the branch could never be stabilized).
  const teamDown =
    s.team &&
    !!enc &&
    enc.wave >= d.current.team &&
    enc.waveIds.every((id) => {
      const f = world.bodies.find((b) => b.id === id);
      return !f || f.ko || f.state === MoveState.Surrender;
    });
  if (t3?.state === 2 && teamDown) {
    writeResult(world, CurrentResult.Stabilized);
    // The branch Gel (§25.2): only after success; never copied by FULLPANTRY.
    const at = a.holds![h3]!;
    placeFood(world, [{ weapon: 'fruit-gel', x: at.x + 120, z: at.z + 80 }]);
  }
}

/** The microgrid's optional result as written (Optional: unset, stabilized, isolation used). */
export function currentResult(world: World): number {
  return world.m36?.record.ledger.optional[0] ?? Optional.Unset;
}

// --- waves (the encounter's hooks) ---------------------------------------------------------

/**
 * The interruption team waits for step 3 (true: hold wave `n`). Once the emergency isolation
 * skipped the task it comes anyway, so the room can still be cleared (Guo 2026-12-23: after
 * the isolation the room could not be finished).
 */
export function m36WaveHeld(world: World, n: number): boolean {
  const d = districtOf(world);
  const s = world.m36;
  return !!d?.current && n === d.current.team && !s?.team && s?.result === CurrentResult.Open;
}

/**
 * Corridor rooms (§8.1): solo, the next corridor's hostiles come once the previous ones are
 * down (the wave's own `next`); co-op lets two corridors overlap (one hostile may remain).
 */
export function m36WaveNext(world: World, next: number): number {
  const d = districtOf(world);
  if (!d || d.corridors.length === 0) return next;
  return livingHeroes(world).length >= 2 ? Math.max(next, 1) : next;
}

// --- carts ----------------------------------------------------------------------------------

/** The cart (index) a hero stands beside, within reach of its side, or -1 (the Lab hint too). */
export function cartInReach(world: World, f: Fighter): number {
  const d = districtOf(world);
  if (!d) return -1;
  return d.carts.findIndex((c) => {
    const b = world.environment.breakables[c.breakable];
    if (!b) return false;
    const gap = Math.abs(f.x - b.x) - b.hw - BODY_HALF_W;
    return gap <= CART_REACH_X && Math.abs(f.z - b.z) <= b.hd + CART_REACH_Z;
  });
}

/**
 * Interact beside a cart: with a left or right direction the hero starts pushing it along its
 * lane; without one the removable door comes off as a safe throwable (once). Returns true when
 * the press was used here.
 */
export function m36Interact(world: World, f: Fighter, input: FrameInput): boolean {
  const s = world.m36;
  const d = districtOf(world);
  if (!s || !d || f.team !== 'hero' || f.ko) return false;
  // M36c: Tieniu's stations (Interact requests) and the loads (heroes never carry one).
  if (s.crew && crewInteract(world, f, input)) return true;
  if (f.item !== 0) return false;
  const i = cartInReach(world, f);
  if (i < 0) return false;
  const cart = s.carts[i]!;
  const b = world.environment.breakables[d.carts[i]!.breakable]!;
  if (input.moveX !== 0 && input.moveZ === 0) {
    if (cart.damaged || cart.pusher !== 0) return false;
    cart.pusher = f.id;
    f.state = MoveState.Channel;
    f.stateFrame = 0;
    f.vx = 0;
    f.vz = 0;
    f.action = -1;
    f.attackKind = 0;
    f.facing = b.x > f.x ? 1 : -1;
    return true;
  }
  if (input.moveX !== 0 || input.moveZ !== 0 || !cart.door) return false;
  cart.door = false;
  const door = WEAPONS.findIndex((w) => w.id === 'cart-door');
  if (door < 0) return true;
  const side = f.x <= b.x ? -1 : 1;
  const it = spawnItem(world, door, b.x + side * (b.hw + fx(30)), b.z + b.hd + fx(10));
  m36Log(world, M36Event.CartDoor, i, it.id);
  return true;
}

/** The hero's Channel belongs to a cart push. */
export function m36Pushing(world: World, f: Fighter): boolean {
  return !!world.m36?.carts.some((c) => c.pusher === f.id);
}

/** Is something in the cart's way within the brake distance (people, bodies, equipment, ends)? */
function cartBlocked(world: World, i: number, dir: number, pusher: Fighter): boolean {
  const d = districtOf(world)!;
  const s = world.m36!;
  const c = d.carts[i]!;
  const b = world.environment.breakables[c.breakable]!;
  const front = b.x + dir * (b.hw + CART_BRAKE);
  if (dir > 0 ? b.x + b.hw + CART_SPEED > fx(c.x1) : b.x - b.hw - CART_SPEED < fx(c.x0))
    return true;
  const ahead = (x: number, z: number, hw: number, hd: number) =>
    Math.abs(z - b.z) < b.hd + hd &&
    (dir > 0 ? x - hw < front && x + hw > b.x : x + hw > front && x - hw < b.x);
  for (const f of world.bodies)
    if (f.id !== pusher.id && ahead(f.x, f.z, BODY_HALF_W, fx(20))) return true;
  for (const p of s.people) if (ahead(p.x, p.z, BODY_HALF_W, fx(20))) return true;
  for (const g of s.corridors) if (ahead(g.x, g.z, fx(60), fx(30))) return true;
  for (const k of world.environment.breakables)
    if (k !== b && k.state !== BreakState.Broken && ahead(k.x, k.z, k.hw, k.hd)) return true;
  for (const k of world.environment.surfaces) if (ahead(k.x, k.z, k.hw, k.hd)) return true;
  return false;
}

/** One frame of pushing: Interact and the direction held; the cart brakes before anything. */
export function stepM36Push(world: World, f: Fighter, input: FrameInput): void {
  const s = world.m36!;
  const d = districtOf(world)!;
  const i = s.carts.findIndex((c) => c.pusher === f.id);
  const cart = s.carts[i]!;
  const b = world.environment.breakables[d.carts[i]!.breakable]!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  const held = (input.held & ActionBit.Interact) !== 0;
  if (!held || input.moveX === 0 || cart.damaged || f.ko) {
    cart.pusher = 0;
    f.state = MoveState.Idle;
    f.stateFrame = 0;
    return;
  }
  const dir = input.moveX > 0 ? 1 : -1;
  if (cartBlocked(world, i, dir, f)) {
    if (!cart.braked) m36Log(world, M36Event.CartBraked, i);
    cart.braked = true;
    return;
  }
  cart.braked = false;
  b.x += dir * CART_SPEED;
  // The hero walks with it on the near side (pulling or pushing).
  f.x = Math.max(world.bounds.minX, Math.min(world.bounds.maxX, f.x + dir * CART_SPEED));
  f.facing = b.x >= f.x ? 1 : -1;
  if (s.log.kind !== M36Event.CartMoved || s.log.a !== i) m36Log(world, M36Event.CartMoved, i);
}

/** Damaged carts stop for good (static cover); a pusher is let go. */
function stepCarts(world: World, s: M36State, d: DistrictDef): void {
  d.carts.forEach((c, i) => {
    const cart = s.carts[i]!;
    const b = world.environment.breakables[c.breakable];
    if (!b) return;
    if (!cart.damaged && b.state >= BreakState.Critical) {
      cart.damaged = true;
      m36Log(world, M36Event.CartDamaged, i);
    }
    if (cart.pusher === 0) {
      cart.braked = false;
      return;
    }
    const f = world.bodies.find((x) => x.id === cart.pusher);
    if (!f || f.state !== MoveState.Channel || cart.damaged) {
      cart.pusher = 0;
      if (f && f.state === MoveState.Channel && cart.damaged) f.state = MoveState.Idle;
    }
  });
}

// --- Collateral Care (§18) ------------------------------------------------------------------

/** Points one avoidable property incident costs the Collateral Care share. */
export const COLLATERAL_STEP = 25;

/**
 * The Collateral Care share (0–100) for Tactical Discipline: M24 incidents (a hero damaging
 * protected property), one per cluster; required, objective and expendable property is exempt.
 */
export function collateralCare(world: World): number {
  const n = world.shared?.incidents.length ?? 0;
  return Math.max(0, 100 - n * COLLATERAL_STEP);
}

/** A held item may be taken: at most `carryMax` of one kind per hero (the grenade, §17.3). */
export function carryAllowed(world: World, f: Fighter, def: number): boolean {
  const max = WEAPONS[def]?.carryMax;
  if (!max) return true;
  const held = world.items.filter(
    (it) => it.state === ItemState.Held && it.holder === f.id && it.def === def,
  ).length;
  return held < max;
}

/** The cause a completed breach records (the kit's roster index, for the Archive). */
export function causeKit(cause: number): string {
  return ENEMIES[cause]?.id ?? '';
}
