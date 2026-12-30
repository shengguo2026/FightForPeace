/**
 * M24 mounted fighters in on-foot arenas (E6): a rider waits at an arena edge, marks a lane
 * (the warning), then makes a pass across the arena along it. Hits and tagged impacts cost
 * Stability instead of Health; at zero the rider dismounts safely into a protected recovery
 * and fights on foot with its kit. The mount leaves the scene and is never harmed.
 */
import { fx } from '../math/fixed';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { BreakState, type Breakable, type Fighter, MoveState, type World } from '../world/types';
import type { ActionDef, MountProfileDef } from '../combat/types';
import { enter } from '../combat/reactions';
import { addBreakPower, hazardStrike, solidAt } from '../combat/environment';
import { profileOf } from '../enemies/data';
import { type MountedRiderState, PassPhase, SharedEvent, extOf, sharedLog } from './state';
import { warnBonus } from './m32';
import { m33Hooks } from './m33state';

/** Down frames of the safe dismount (then the ordinary get-up). */
export const DISMOUNT_DOWN = 50;
/** M34c: scenery a gang bike kicks ahead of it, and scenery that stops it hard. */
const KICKED = ['loose-barrier', 'cargo-obstacle'];
const CRASHED = 'road-barrier';
/** M34c: what a pass still has to do (`gang.todo` bits). */
const TODO_BRAKE = 1;
const TODO_SHIFT = 2;
/** M34c: depth speed of a lane change (fixed point per frame), and how far ahead it reads a hero. */
const SHIFT_SPEED = fx(6);
const SHIFT_AHEAD = fx(1100);

/**
 * M41c: an operation's hooks (set by `operations/safeguard`, so this module needs no import of
 * it): `lane` may move the lane a rider marks off a Safeguard target's line, `stop` ends a pass
 * that would ride over the target (the rider brakes and turns). Unset everywhere else.
 */
export const riderHooks: {
  lane?: (world: World, f: Fighter, lane: number, hero: Fighter | undefined) => number;
  stop?: (world: World, f: Fighter) => boolean;
} = {};

/** How far inside the arena edge a rider waits. */
const EDGE = fx(40);

/** Puts a freshly spawned enemy on its mount, waiting at the nearer edge. */
export function mountRider(world: World, f: Fighter, m: MountProfileDef): void {
  const e = extOf(world, f);
  const left = f.x - world.bounds.minX <= world.bounds.maxX - f.x;
  e.rider = {
    stability: m.stability,
    max: m.stability,
    phase: PassPhase.Rest,
    frame: 0,
    lane: f.z,
    dir: left ? 1 : -1,
    hitIds: [],
    ...(gangMount(m)
      ? { gang: { passes: 0, hold: 0, lean: 0, todo: 0, to: f.z, leftX: 0, leftZ: 0 } }
      : {}),
  };
  f.x = left ? world.bounds.minX + EDGE : world.bounds.maxX - EDGE;
  f.facing = left ? 1 : -1;
}

function gangMount(m: MountProfileDef): boolean {
  return !!(m.brake || m.shift || m.kick || m.crash);
}

/** Still mounted. */
export function mounted(f: Fighter): boolean {
  const r = f.ext?.rider;
  return !!r && r.phase !== PassPhase.Dismounted;
}

/** Ever had a mount and has left it (boss phase condition 'dismount'). */
export function dismounted(f: Fighter): boolean {
  return f.ext?.rider?.phase === PassPhase.Dismounted;
}

/** The hero the rider lines its lane up with: nearest standing hero by id order. */
function laneTarget(world: World, f: Fighter): Fighter | undefined {
  let best: Fighter | undefined;
  let bestD = 0;
  for (const h of world.bodies) {
    if (h.team !== 'hero' || h.ko) continue;
    const d = Math.abs(h.x - f.x) + Math.abs(h.z - f.z);
    if (!best || d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

/**
 * One frame of a mounted enemy (instead of its on-foot AI). Returns true while it rides.
 * Rest at an edge, Warn (the lane is marked), Pass (it crosses the arena), turn, repeat.
 */
export function stepRider(world: World, f: Fighter): boolean {
  const r = f.ext?.rider;
  const m = profileOf(f)?.mount;
  if (!r || !m || r.phase === PassPhase.Dismounted) return false;
  // Reactions from a dismount strike play out normally; a mounted rider is never stunned.
  f.vx = 0;
  f.vz = 0;
  if (f.state !== MoveState.Idle && f.state !== MoveState.Walk) enter(f, MoveState.Idle, 0);
  r.frame += 1;
  if (r.phase === PassPhase.Rest) {
    if (r.frame >= m.rest) {
      const t = laneTarget(world, f);
      r.lane = Math.max(world.bounds.minZ, Math.min(world.bounds.maxZ, t ? t.z : f.z));
      if (world.ops?.guard && riderHooks.lane) r.lane = riderHooks.lane(world, f, r.lane, t);
      f.z = r.lane;
      r.phase = PassPhase.Warn;
      // M32 Warn the Lane: this warning lasts twice as long.
      r.frame = -warnBonus(world, m.warn);
      r.hitIds = [];
      sharedLog(world, SharedEvent.PassWarn, f.id, r.lane);
    }
    return true;
  }
  if (r.phase === PassPhase.Warn) {
    if (r.frame >= m.warn) {
      r.phase = PassPhase.Pass;
      r.frame = 0;
      if (r.gang) planPass(r.gang, m);
    }
    return true;
  }
  // Pass: across the arena at the mount's speed, then rest at the far edge, turned.
  f.facing = r.dir > 0 ? 1 : -1;
  f.state = MoveState.Walk;
  if (r.gang && gangPass(world, f, m)) return true;
  if (r.phase !== PassPhase.Pass) return true;
  const end = r.dir > 0 ? world.bounds.maxX - EDGE : world.bounds.minX + EDGE;
  // M29: solid scenery in the lane (a fence, a scaffold post) ends the pass in front of it,
  // as the arena edge does; the rider used to walk into it and stand there for good.
  const ahead = { x: f.x + r.dir * m.speed, z: f.z, hw: BODY_HALF_W, hd: BODY_HALF_D };
  // M31b: a pass never outlasts a crossing of the arena (heroes pinned against the edge in
  // its lane pushed the bike back every frame, and it never arrived; lesson O1).
  const crossing = Math.trunc((world.bounds.maxX - world.bounds.minX) / Math.max(1, m.speed));
  const blocked =
    solidAt(world, ahead) !== null ||
    r.frame > crossing + 30 ||
    (!!world.ops?.guard && !!riderHooks.stop?.(world, f));
  if (!blocked) f.x += r.dir * m.speed;
  if (blocked || (r.dir > 0 && f.x >= end) || (r.dir < 0 && f.x <= end)) {
    if (!blocked) f.x = end;
    r.dir = -r.dir;
    r.phase = PassPhase.Rest;
    r.frame = 0;
    f.state = MoveState.Idle;
    // M33a: Cassian's barrier counts his passes.
    if (world.m33) m33Hooks.passDone?.(world, f);
  }
  return true;
}

/** M34c: what this pass will do besides ride (every n-th pass brakes or changes its lane). */
function planPass(g: NonNullable<MountedRiderState['gang']>, m: MountProfileDef): void {
  g.passes += 1;
  g.hold = 0;
  g.lean = 0;
  g.todo = 0;
  if (m.brake && g.passes % m.brake.every === 0) g.todo |= TODO_BRAKE;
  else if (m.shift && g.passes % m.shift.every === 0) g.todo |= TODO_SHIFT;
}

/**
 * M34c: the gang bike's extras during a pass (Medicine Road §12.2, §15.2). A braking feint
 * stops short of its hero and stands there (the punish window); a lane change leans first
 * (the tell), then slides to the hero's lane; a loose barrier in the lane is kicked ahead; a
 * road barrier stops the bike and costs Stability, so heroes redirect him by standing behind
 * one. Returns true when the frame is used up (the bike stands).
 */
function gangPass(world: World, f: Fighter, m: MountProfileDef): boolean {
  const r = f.ext!.rider!;
  const g = r.gang!;
  if (g.hold > 0) {
    g.hold -= 1;
    r.frame -= 1;
    f.state = MoveState.Idle;
    return true;
  }
  const ahead = (x: number) => (x - f.x) * r.dir;
  const t = laneTarget(world, f);
  if (t && g.todo & TODO_BRAKE && ahead(t.x) > 0 && ahead(t.x) <= m.brake!.gap) {
    g.todo &= ~TODO_BRAKE;
    g.hold = m.brake!.hold;
    f.state = MoveState.Idle;
    sharedLog(world, SharedEvent.Brake, f.id, t.id);
    return true;
  }
  if (
    t &&
    g.todo & TODO_SHIFT &&
    g.lean === 0 &&
    ahead(t.x) > 0 &&
    ahead(t.x) <= SHIFT_AHEAD &&
    Math.abs(t.z - r.lane) > m.lane
  ) {
    g.todo &= ~TODO_SHIFT;
    g.lean = m.shift!.lead;
    g.to = Math.max(world.bounds.minZ, Math.min(world.bounds.maxZ, t.z));
    sharedLog(world, SharedEvent.LaneShift, f.id, g.to);
  } else if (g.lean > 1) g.lean -= 1;
  else if (g.lean === 1) {
    const dz = Math.max(-SHIFT_SPEED, Math.min(SHIFT_SPEED, g.to - f.z));
    f.z += dz;
    r.lane = f.z;
    if (dz === 0) g.lean = 0;
  }
  for (const b of world.environment.breakables) {
    if (b.state === BreakState.Broken || Math.abs(b.z - f.z) > b.hd + BODY_HALF_D) continue;
    const gap = ahead(b.x) - b.hw - BODY_HALF_W;
    if (gap < -b.hw || gap > m.speed) continue;
    const tags = b.tags ?? [];
    if (m.kick && tags.some((x) => KICKED.includes(x))) {
      kickBarrier(world, f, m, b);
      continue;
    }
    if (m.crash && tags.includes(CRASHED)) {
      addBreakPower(world, b.id, b.thresholds[0], f.id);
      sharedLog(world, SharedEvent.BarrierCrash, f.id, b.id);
      r.dir = -r.dir;
      r.phase = PassPhase.Rest;
      r.frame = 0;
      f.state = MoveState.Idle;
      riderImpact(world, f, m.crash, b.x);
      return true;
    }
  }
  return false;
}

/** The kicked barrier slides ahead; a hero standing in its way takes half the pass's hit once. */
function kickBarrier(world: World, f: Fighter, m: MountProfileDef, b: Breakable): void {
  const r = f.ext!.rider!;
  const from = b.x;
  b.x = Math.max(
    world.bounds.minX + b.hw,
    Math.min(world.bounds.maxX - b.hw, b.x + r.dir * m.kick!),
  );
  // It spins out of the lane to the side with more room, so the bike rides on.
  const aside = b.hd + BODY_HALF_D + fx(30);
  const up = f.z - world.bounds.minZ > world.bounds.maxZ - f.z;
  b.z = Math.max(world.bounds.minZ, Math.min(world.bounds.maxZ, f.z + (up ? -aside : aside)));
  sharedLog(world, SharedEvent.BarrierKick, f.id, b.id);
  const lo = Math.min(from, b.x) - b.hw - BODY_HALF_W;
  const hi = Math.max(from, b.x) + b.hw + BODY_HALF_W;
  for (const h of world.bodies) {
    if (h.team !== 'hero' || h.ko || h.x < lo || h.x > hi || h.y > fx(60)) continue;
    if (Math.abs(h.z - f.z) > b.hd + BODY_HALF_D) continue;
    if (r.hitIds.includes(h.id)) continue;
    if (hazardStrike(world, h, f.x, f.z, Math.trunc(m.damage / 2), f.id)) r.hitIds.push(h.id);
  }
}

/** A pass strikes each hero in the marked lane once (hazard rules: guard blocks). */
export function riderHits(world: World): void {
  for (const f of world.bodies) {
    const r = f.ext?.rider;
    if (!r || r.phase !== PassPhase.Pass) continue;
    // M34c: a bike standing in its braking feint strikes nobody.
    if (r.gang && r.gang.hold > 0) continue;
    const m = profileOf(f)?.mount;
    if (!m) continue;
    for (const h of world.bodies) {
      if (h.team !== 'hero' || h.ko || r.hitIds.includes(h.id)) continue;
      // Guo 2026-12-27: contact counts. Collision (which runs first) parts a hero in the lane
      // from the mount to exactly two half-widths, so the strict test let a hero pushed ahead
      // of the pass (one attacking it at the arena edge, or simply standing there) ride along
      // untouched for the whole crossing.
      if (Math.abs(h.x - f.x) > BODY_HALF_W * 2 || Math.abs(h.z - r.lane) > m.lane) continue;
      if (h.y > fx(60)) continue;
      if (hazardStrike(world, h, f.x, f.z, m.damage, f.id)) {
        r.hitIds.push(h.id);
        sharedLog(world, SharedEvent.PassHit, f.id, h.id);
      }
    }
  }
}

/** A strike on a mounted rider: Stability pays its share of the damage; zero dismounts. */
export function riderStruck(world: World, att: Fighter, a: ActionDef, t: Fighter): boolean {
  const r = t.ext?.rider;
  const m = profileOf(t)?.mount;
  if (!r || !m) return false;
  const cost = Math.max(1, Math.trunc((Math.max(1, a.damage) * m.share) / 100));
  r.stability = Math.max(0, r.stability - cost);
  if (r.stability > 0) return true;
  dismount(world, t, att.x);
  return true;
}

/** An environmental impact on a rider (a mover, a blast): Stability pays all of it. */
export function riderImpact(world: World, t: Fighter, damage: number, fromX: number): void {
  const r = t.ext?.rider;
  if (!r || r.phase === PassPhase.Dismounted) return;
  r.stability = Math.max(0, r.stability - Math.max(1, damage));
  if (r.stability === 0) dismount(world, t, fromX);
}

/** The safe dismount: knocked down with protected recovery; it fights on foot afterwards. */
export function dismount(world: World, t: Fighter, fromX: number): void {
  const r = t.ext?.rider;
  if (!r || r.phase === PassPhase.Dismounted) return;
  r.phase = PassPhase.Dismounted;
  r.frame = 0;
  if (r.gang) {
    // The riderless bike stays where he left it (scenery: it never moves again).
    r.gang.leftX = t.x;
    r.gang.leftZ = t.z;
  }
  t.action = -1;
  t.attackKind = 0;
  t.vx = 0;
  t.vz = 0;
  t.facing = fromX >= t.x ? 1 : -1;
  enter(t, MoveState.Down, DISMOUNT_DOWN);
  t.protectedRecovery = true;
  sharedLog(world, SharedEvent.Dismount, t.id);
}
