import { ActionBit, DirBit } from '../src/input/bits';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { actionOf } from '../src/combat/actions';
import { profileOf } from '../src/enemies/data';
import { PassPhase } from '../src/shared/state';
import { fx } from '../src/math/fixed';
import { solidAt } from '../src/combat/environment';
import { BODY_HALF_D, BODY_HALF_W } from '../src/movement/profile';

/**
 * A deterministic stand-in player for arena tests: walks to the nearest enemy still in
 * the fight, presses Attack on a fixed rhythm in range, and raises Guard while an enemy
 * close by is in its startup (every `guardEvery`-th time). Not an AI for the game.
 */
export function botInput(w: World, slot = 0, guardEvery = 2, attackEvery = 9): FrameInput {
  const h = heroOf(w, slot);
  const idle: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
  if (!h) return idle;
  const dodge = warnedLineDodge(w, h);
  if (dodge !== 0) return { ...idle, moveZ: dodge };
  const ride = riderLane(w, h) ?? riderEdge(w, h);
  if (ride) return ride;
  let best = null;
  let bestD = 0;
  for (const e of w.bodies) {
    if (e.team !== 'enemy' || e.ko || nonCombatant(e)) continue;
    // Guo 2026-12-27: a mounted rider on its pass is not chased (it is never caught).
    if (riding(e) && e.ext!.rider!.phase === PassPhase.Pass) continue;
    const d = Math.abs(e.x - h.x) + 2 * Math.abs(e.z - h.z);
    if (best === null || d < bestD) {
      best = e;
      bestD = d;
    }
  }
  if (!best) return idle;
  const dx = Math.trunc((best.x - h.x) / 256);
  const dz = Math.trunc((best.z - h.z) / 256);
  const threatening = best.state === MoveState.Attack && Math.abs(dx) < 260 && Math.abs(dz) < 50;
  if (threatening && (w.frame >> 4) % guardEvery === 0) {
    const toward = dx > 0 ? 1 : -1;
    return {
      ...idle,
      held: ActionBit.Guard,
      pressed: h.state === MoveState.Guard ? 0 : ActionBit.Guard,
      moveX: toward as 1 | -1,
    };
  }
  const moveX = Math.abs(dx) > 120 ? (dx > 0 ? 1 : -1) : 0;
  const moveZ = Math.abs(dz) > 10 ? (dz > 0 ? 1 : -1) : 0;
  const inRange = Math.abs(dx) <= 130 && Math.abs(dz) <= 24;
  // M23: standing on the target (dx 0) is no reason to turn; the bot used to turn back
  // and forth every frame there and never attacked.
  const facingWrong = inRange && dx !== 0 && (dx > 0 ? 1 : -1) !== h.facing;
  // M14: never attack away from the target (a jab string facing the wrong way could
  // chain forever against an enemy idling at the edge of the view).
  const pressed = inRange && !facingWrong && w.frame % attackEvery === 0 ? ActionBit.Attack : 0;
  return {
    moveX: facingWrong ? (dx > 0 ? 1 : -1) : (moveX as -1 | 0 | 1),
    moveZ: moveZ as -1 | 0 | 1,
    pressed,
    held: pressed,
    dirPressed: facingWrong ? (dx > 0 ? DirBit.right : DirBit.left) : 0,
  };
}

/**
 * M23: a warned line (a firearm aim or a sweeping burst, spec §9 and §12) is drawn for its
 * whole startup, and the Academy teaches stepping out of its lane. The bot does that too:
 * while an aim covers its lane in front of the shooter, it walks to the nearer free side.
 * Without this the bot stood in every Jackal Burst, which measured the bot, not the boss.
 */
function warnedLineDodge(w: World, h: World['bodies'][number]): -1 | 0 | 1 {
  for (const e of w.bodies) {
    if (e.team !== 'enemy' || e.ko || e.state !== MoveState.Attack) continue;
    const a = actionOf(e);
    if (!a || !a.tags.includes('warnedLine') || e.stateFrame > a.startup) continue;
    const ahead = ((h.x - e.x) / 256) * e.facing;
    const dz = (h.z - e.z) / 256;
    if (ahead < 0 || ahead > a.hitbox.x + a.hitbox.w + 40) continue;
    if (Math.abs(dz) > a.hitbox.depth + 24) continue;
    const mid = (w.bounds.minZ + w.bounds.maxZ) / 2;
    if (dz !== 0) {
      const away = dz > 0 ? 1 : -1;
      const roomAway = away > 0 ? h.z < w.bounds.maxZ - 256 * 30 : h.z > w.bounds.minZ + 256 * 30;
      if (roomAway) return away;
      return away > 0 ? -1 : 1;
    }
    return h.z < mid ? 1 : -1;
  }
  return 0;
}

type Body = World['bodies'][number];
const NONE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/** Still on its mount. */
const riding = (e: Body) =>
  e.team === 'enemy' && !e.ko && !!e.ext?.rider && e.ext.rider.phase !== PassPhase.Dismounted;

/**
 * Guo 2026-12-27: a pass now runs down a hero who stays in its lane, even one pushed ahead of
 * it, so the bot leaves a warned lane as a player learns to: late in the warning, or while
 * the pass is still coming, it walks out in depth to the side with more room. A pass already
 * on top of it is guarded instead, facing the mount (stepping out takes about 30 frames).
 */
export function riderLane(w: World, h: Body): FrameInput | null {
  for (const e of w.bodies) {
    if (!riding(e)) continue;
    const r = e.ext!.rider!;
    const m = profileOf(e)?.mount;
    if (!m) continue;
    const ahead = (h.x - e.x) * r.dir;
    const late =
      (r.phase === PassPhase.Rest && r.frame >= m.rest - 2) ||
      (r.phase === PassPhase.Warn && r.frame >= m.warn - 45) ||
      (r.phase === PassPhase.Pass && ahead > -fx(80));
    if (!late) continue;
    const lane = r.phase === PassPhase.Rest ? e.z : r.lane;
    const dz = h.z - lane;
    const clear = m.lane + fx(26);
    if (Math.abs(dz) > clear) continue;
    if (
      r.phase === PassPhase.Pass &&
      ahead > -fx(80) &&
      ahead < fx(150) &&
      !(r.gang && r.gang.hold > 0)
    ) {
      const side = e.x >= h.x ? 1 : -1;
      return {
        ...NONE,
        held: ActionBit.Guard,
        pressed: h.state === MoveState.Guard ? 0 : ActionBit.Guard,
        moveX: (h.facing === side ? 0 : side) as FrameInput['moveX'],
      };
    }
    const need = clear - Math.abs(dz);
    let away: -1 | 1 =
      dz > 0 ? 1 : dz < 0 ? -1 : h.z < (w.bounds.minZ + w.bounds.maxZ) / 2 ? 1 : -1;
    if (away > 0 ? h.z + need > w.bounds.maxZ : h.z - need < w.bounds.minZ)
      away = away > 0 ? -1 : 1;
    return { ...NONE, moveZ: away };
  }
  return null;
}

/**
 * Where a pass from `x` heading `dir` ends: the arena edge, or solid scenery in the lane (as
 * the rider's own step decides).
 */
function passEnd(w: World, e: Body, x: number, dir: number, speed: number): number {
  const edge = dir > 0 ? w.bounds.maxX - fx(40) : w.bounds.minX + fx(40);
  for (let i = 0; i < 400; i += 1) {
    const ahead = { x: x + dir * speed, z: e.z, hw: BODY_HALF_W, hd: BODY_HALF_D };
    if (solidAt(w, ahead) !== null) return x;
    x += dir * speed;
    if ((dir > 0 && x >= edge) || (dir < 0 && x <= edge)) return edge;
  }
  return x;
}

/**
 * Guo 2026-12-27: with only riders left, the bot keeps to the nearer of the two places a
 * rider rests (the arena edges, or scenery that stops its pass) and strikes it there from
 * the side it will ride out to; a pass is faster than any walk across. `maxX` keeps it left
 * of a line (a branch's exit it must not stray into).
 */
export function riderEdge(w: World, h: Body, maxX = Infinity): FrameInput | null {
  const mounted = w.bodies.filter(riding);
  if (mounted.length === 0) return null;
  const onFoot = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && !mounted.includes(e),
  );
  if (onFoot) return null;
  // Partners keep to the same place (the shared view holds them together): the one nearer
  // the heroes' middle.
  const team = w.bodies.filter((b) => b.team === 'hero' && !b.ko);
  const at = team.reduce((s, b) => s + b.x, 0) / Math.max(1, team.length);
  let spot = 0;
  let other = 0;
  let bestD = -1;
  for (const e of mounted) {
    const r = e.ext!.rider!;
    const speed = Math.max(1, profileOf(e)?.mount?.speed ?? fx(14));
    // A resting rider rides out along `dir`; one on its pass came from behind it.
    const here = r.phase === PassPhase.Pass ? passEnd(w, e, e.x, -r.dir, speed) : e.x;
    const there = passEnd(w, e, r.phase === PassPhase.Pass ? e.x : here, r.dir, speed);
    for (const [x, y] of [
      [here, there],
      [there, here],
    ] as const) {
      if (x + (y >= x ? 1 : -1) * fx(170) > maxX) continue;
      const d = Math.abs(x - at);
      if (bestD < 0 || d < bestD) {
        bestD = d;
        spot = x;
        other = y;
      }
    }
  }
  // A rider resting (or warning) that the bot can reach before it rides: stand in front of it
  // and strike (the lane habit takes over late in the warning).
  let target: Body | null = null;
  let front = 0;
  let targetD = 0;
  for (const e of mounted) {
    const r = e.ext!.rider!;
    const m = profileOf(e)?.mount;
    if (!m || r.phase === PassPhase.Pass) continue;
    const left = (r.phase === PassPhase.Rest ? m.rest - r.frame + m.warn : m.warn - r.frame) - 40;
    const x = e.x + r.dir * fx(85);
    const d = Math.abs(x - h.x) + Math.abs(e.z - h.z);
    if (d > left * 768 || x > maxX) continue;
    if (!target || d < targetD) {
      target = e;
      front = x;
      targetD = d;
    }
  }
  if (target) {
    const dx = front - h.x;
    const dz = target.z - h.z;
    if (Math.abs(dx) < fx(25) && Math.abs(dz) < fx(16)) {
      const side = -target.ext!.rider!.dir;
      if (h.facing !== side) return { ...NONE, moveX: side as FrameInput['moveX'] };
      return { ...NONE, pressed: w.frame % 8 === 0 ? ActionBit.Attack : 0 };
    }
    return {
      ...NONE,
      moveX: Math.abs(dx) >= fx(25) ? (dx > 0 ? 1 : -1) : 0,
      moveZ: Math.abs(dz) >= fx(16) ? (dz > 0 ? 1 : -1) : 0,
    };
  }
  const toward = other >= spot ? 1 : -1;
  // Nowhere to wait inside the allowed floor: the ordinary habits.
  if (bestD < 0) return null;
  // Wait a little in front of where it will rest.
  const dx = spot + toward * fx(170) - h.x;
  return { ...NONE, moveX: Math.abs(dx) >= fx(25) ? (dx > 0 ? 1 : -1) : 0 };
}
