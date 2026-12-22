/**
 * M34c *The Medicine Road* road gang and Luo Jian (plan decisions 1, 2, 4 and 6), generic and
 * data-driven on top of the M34b convoy systems:
 *
 * - The channel budget (§8.5): one road-gang channel at a time solo; in co-op two, against
 *   different targets, the second only once the first has begun its warning (staggered). A
 *   case in a Snatcher's arms counts as its running action.
 * - The Roadblock Builder's barrier channel (`target: obstruction`): only a clearance that is
 *   Being Cleared and that no hero is working goes back to Blocked, with its slats up again.
 * - The Tow-Chain Enforcer's drag (`target: loose`): the nearest scenery with a tag on the
 *   kit's `pulls`, never anything on its `never` list (structures are protected, required or
 *   unbreakable scenery; people, cases, vehicles, bikes and bosses are no scenery at all).
 * - The Dispatcher's order: one waiting Harrier starts its next pass at once, or one free
 *   Snatcher is sent to the rack. Nothing is spawned.
 * - Luo Jian's healing interruption, his grip during the minimum decision cycle.
 * - Fang Guangming, a story actor at the beacon (no body, never a target).
 */
import { fx } from '../math/fixed';
import { type Breakable, BreakState, type Fighter, MoveState, type World } from '../world/types';
import type { ChannelDef, EnemyProfile } from '../combat/types';
import { ENEMIES } from '../combat/roster';
import { nonCombatant } from '../combat/damage';
import { PropertyClass } from '../world/stage';
import { ARENAS, PROFILES, bossPhase, livingHeroes, profileOf } from '../enemies/data';
import { ChannelPhase, HoldKind, objectiveDefs } from '../objectives/state';
import { Clearance } from '../objectives/medledger';
import { PassPhase } from './state';
import { BaiMode, type BaiRec, M34Event, m34Log } from './m34state';

/** How far one haul drags a loose barrier, and how short of a hero it stops (px). */
const HAUL = fx(200);
const HAUL_SHORT = fx(130);
/** A barrier this close to a hero is not hauled (it already lies in the way). */
const HAUL_NEAR = fx(220);
/** Luo answers a hero who eats or picks something up within this distance. */
const HEAL_REACH = fx(420);
/** Frames between two healing interruptions. */
const HEAL_GAP = 90;
/** Fang's walking pace, his place beside the beacon and his shelter distance (px). */
const FANG_SPEED = fx(2);
const FANG_BESIDE = 85;
const FANG_SHELTER = 300;

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The base kit id of an enemy (a variant's `art` is its base kit). */
export function gangRole(f: Fighter): string {
  const k = ENEMIES[f.hero];
  return k?.art ?? k?.id ?? '';
}

/** Is this a road-gang channel (it acts for a role of the Ledger's authority)? */
export function gangChannel(d: ChannelDef): boolean {
  return !!(d.vehicle || d.medcase || d.obstruction || d.loose);
}

function targetKey(d: ChannelDef): string {
  return d.vehicle ? 'vehicle' : d.medcase ? 'case' : d.obstruction ? 'obstruction' : 'loose';
}

/** The channel budget refuses `d` now (§8.5). */
export function gangBusy(world: World, d: ChannelDef): boolean {
  const defs = objectiveDefs(world)!.channels;
  let live = 0;
  let same = false;
  let warned = true;
  world.objectives!.channels.forEach((c, i) => {
    const e = defs[i]!;
    if (!gangChannel(e)) return;
    if (c.phase !== ChannelPhase.Approach && c.phase !== ChannelPhase.Working) return;
    live += 1;
    if (targetKey(e) === targetKey(d)) same = true;
    if (c.phase === ChannelPhase.Approach) warned = false;
  });
  if (world.m34?.cases.some((k) => k.carrier !== 0)) {
    live += 1;
    if (d.medcase) same = true;
  }
  if (live === 0) return false;
  if (livingHeroes(world).length < 2) return true;
  return live >= 2 || same || !warned;
}

// --- the barrier (target: obstruction) -------------------------------------------------------

/** Clearance targets of the room: target index, ledger index, hold place. */
function clearances(world: World): { target: number; ledger: number; x: number; z: number }[] {
  const a = arenaOf(world);
  if (!a) return [];
  const n = a.convoy?.repairs.length ?? 0;
  let ledger = 0;
  return (a.holds ?? []).flatMap((h, i) =>
    h.kind === 'clear' ? [{ target: n + i, ledger: ledger++, x: h.x, z: h.z }] : [],
  );
}

/** The clearance the Builder may set back now: Being Cleared and no hero at it. */
export function openClearance(world: World) {
  const s = world.m34;
  if (!s) return undefined;
  return clearances(world).find(
    (c) =>
      s.targets[c.target]?.state === 1 &&
      s.ledger.obstructions[c.ledger]?.state === Clearance.BeingCleared &&
      !s.hold.some((h) => h.target === c.target),
  );
}

/** Every clearance is Reopened: the barrier channel closes. */
export function clearanceDone(world: World): boolean {
  const s = world.m34;
  return !s || clearances(world).every((c) => s.targets[c.target]?.state === 2);
}

/** Where the Builder works: the barrier being cleared, else the first one still standing. */
export function clearanceSpot(world: World, d: { x: number; z: number }) {
  const c = openClearance(world);
  return c ? { x: fx(c.x), z: fx(c.z) } : { x: fx(d.x), z: fx(d.z) };
}

// --- the hook (target: loose) ------------------------------------------------------------------

/** May this hook drag this scenery (§12.5)? Structures never; only tags on `pulls`. */
export function mayHaul(prof: EnemyProfile | undefined, b: Breakable): boolean {
  if (!prof?.pulls || b.state === BreakState.Broken) return false;
  if (
    b.unbreakable ||
    b.property === PropertyClass.Protected ||
    b.property === PropertyClass.Required
  )
    return false;
  return (b.tags ?? []).some((t) => prof.pulls!.includes(t));
}

function profOfRole(role: string | undefined): EnemyProfile | undefined {
  const k = ENEMIES.findIndex((e) => e.id === role);
  return k >= 0 ? (PROFILES[k] ?? undefined) : undefined;
}

/** The loose scenery the channel would drag: nearest its authored place, not yet at a hero. */
export function looseTarget(
  world: World,
  d: { x: number; z: number; role?: string },
): Breakable | undefined {
  const prof = profOfRole(d.role);
  let best: Breakable | undefined;
  let bestD = 0;
  for (const b of world.environment.breakables) {
    if (!mayHaul(prof, b)) continue;
    if (livingHeroes(world).some((h) => Math.abs(h.x - b.x) < HAUL_NEAR)) continue;
    const dist = Math.abs(b.x - fx(d.x)) + Math.abs(b.z - fx(d.z));
    if (!best || dist < bestD) {
      best = b;
      bestD = dist;
    }
  }
  return best;
}

/** The haul: the barrier slides toward the nearest hero and stops short (it never hits anyone). */
export function haul(
  world: World,
  d: { x: number; z: number; role?: string },
  actor: number,
): void {
  const b = looseTarget(world, d);
  const h = b
    ? livingHeroes(world).sort(
        (p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x) || p.id - q.id,
      )[0]
    : undefined;
  if (!b || !h) return;
  const dir = h.x >= b.x ? 1 : -1;
  const room = Math.abs(h.x - b.x) - b.hw - HAUL_SHORT;
  const to = b.x + dir * Math.max(0, Math.min(HAUL, room));
  b.x = Math.max(world.bounds.minX + b.hw, Math.min(world.bounds.maxX - b.hw, to));
  m34Log(world, M34Event.Hauled, b.id, actor);
}

// --- the Dispatcher's order --------------------------------------------------------------------

type OrderGo = { rider: Fighter } | { snatcher: Fighter; channel: number };

/** The one existing ally an order could send now (a waiting Harrier first, by id). */
export function orderable(world: World): OrderGo | null {
  for (const f of world.bodies) {
    if (f.team !== 'enemy' || f.ko || nonCombatant(f) || gangRole(f) !== 'harrier') continue;
    const r = f.ext?.rider;
    const rest = profileOf(f)?.mount?.rest ?? 0;
    if (r && r.phase === PassPhase.Rest && r.frame < rest - 20) return { rider: f };
  }
  const defs = objectiveDefs(world)?.channels ?? [];
  const i = defs.findIndex((d, k) => {
    const c = world.objectives?.channels[k];
    return (
      !!d.medcase &&
      c?.phase === ChannelPhase.Idle &&
      world.frame < c.readyAt &&
      !!world.m34?.cases.some((x) => x.racked && x.ledger >= 0)
    );
  });
  if (i < 0) return null;
  const s = world.bodies.find(
    (f) =>
      f.team === 'enemy' &&
      !f.ko &&
      !nonCombatant(f) &&
      gangRole(f) === 'casesnatch' &&
      (f.state === MoveState.Idle || f.state === MoveState.Walk),
  );
  return s ? { snatcher: s, channel: i } : null;
}

/** The confirmed whistle: exactly one existing ally acts now. */
export function giveOrder(world: World, by: Fighter): boolean {
  const o = orderable(world);
  if (!o) return false;
  if ('rider' in o) {
    o.rider.ext!.rider!.frame = profileOf(o.rider)!.mount!.rest;
    m34Log(world, M34Event.Order, by.id, o.rider.id);
    return true;
  }
  // The rack is offered at once; the budget and the offer's own rules still decide.
  world.objectives!.channels[o.channel]!.readyAt = world.frame;
  m34Log(world, M34Event.Order, by.id, o.snatcher.id);
  return true;
}

// --- Luo Jian ----------------------------------------------------------------------------------

/** The boss's phase still owes its minimum decision cycle: his grip and his threshold hold. */
export function cycleOwed(world: World, f: Fighter): boolean {
  const b = world.encounter?.boss;
  if (!b || b.id !== f.id) return false;
  const min = bossPhase(world, f)?.minCycles ?? 0;
  return min > 0 && (b.cycles ?? 0) < min;
}

/** An attack of his ran to its end: one decision cycle. */
export function countCycle(world: World, f: Fighter): void {
  const b = world.encounter?.boss;
  if (!b || b.id !== f.id || !bossPhase(world, f)?.minCycles) return;
  b.cycles = (b.cycles ?? 0) + 1;
}

/**
 * Healing interruption (§15.3): a hero who eats or picks something up close by becomes his
 * target and his `healBreak` attack is ready at once (the director still decides).
 */
export function healingBreak(world: World, f: Fighter): void {
  const list = bossPhase(world, f)?.attacks;
  const slot = list?.findIndex((a) => a.healBreak) ?? -1;
  if (slot < 0 || f.threat > 0) return;
  const h = livingHeroes(world).find(
    (x) => x.state === MoveState.Pickup && Math.abs(x.x - f.x) <= HEAL_REACH,
  );
  if (!h) return;
  const b = world.encounter!.boss!;
  if (b.healAt !== undefined && world.frame - b.healAt < HEAL_GAP) return;
  b.healAt = world.frame;
  f.targetId = h.id;
  f.aiStep = slot;
  f.readyAt[slot] = world.frame;
}

// --- Fang Guangming ----------------------------------------------------------------------------

/** Fang starts at his authored place when the room has him. */
export function newFang(world: World): BaiRec | undefined {
  const p = arenaOf(world)?.cast?.fang;
  if (!p) return undefined;
  return { x: fx(p.x), z: fx(p.z), mode: BaiMode.Walk, since: world.frame, facing: 1 };
}

/**
 * One frame of Fang: he walks to the beacon and works it while a hero holds it (his pose
 * follows the segment); a hostile close by sends him into cover; when it is lit he nods. He
 * is never a body, so nothing can hit, grab or target him.
 */
export function stepFang(world: World): void {
  const s = world.m34!;
  const b = s.fang;
  const a = arenaOf(world);
  if (!b || !a) return;
  const n = a.convoy?.repairs.length ?? 0;
  const i = (a.holds ?? []).findIndex((h) => h.kind === 'beacon');
  const h = a.holds?.[i];
  const t = s.targets[n + i];
  if (!h || !t || t.kind !== HoldKind.Beacon) return;
  const mode = (m: number) => {
    if (b.mode === m) return;
    b.mode = m;
    b.since = world.frame;
  };
  if (t.state === 2 && b.mode !== BaiMode.Walk) return mode(BaiMode.Cheer);
  const near = world.bodies.some(
    (e) =>
      e.team === 'enemy' &&
      !e.ko &&
      !nonCombatant(e) &&
      Math.abs(e.x - b.x) <= fx(FANG_SHELTER) &&
      Math.abs(e.z - b.z) <= fx(200),
  );
  if (near) return mode(BaiMode.Shelter);
  const goal = { x: fx(h.x + FANG_BESIDE), z: fx(h.z + 6) };
  const dx = Math.max(-FANG_SPEED, Math.min(FANG_SPEED, goal.x - b.x));
  const dz = Math.max(-FANG_SPEED, Math.min(FANG_SPEED, goal.z - b.z));
  if (dx !== 0 || dz !== 0) {
    b.x += dx;
    b.z += dz;
    if (dx !== 0) b.facing = dx > 0 ? 1 : -1;
    return mode(BaiMode.Walk);
  }
  b.facing = -1;
  mode(s.hold.some((x) => x.target === n + i) ? BaiMode.Work : BaiMode.Stand);
}
