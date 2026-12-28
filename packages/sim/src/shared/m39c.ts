/**
 * M39c Stage 7 *The Hidden Ledger*: the cleanup crew's formation, Forum security, the freight
 * lifts, carts and temporary barriers, and the Strategy Index handshake in the Combat Lab (plan
 * docs/superpowers/plans/2026-12-27-m39c-stage7-corridor-crew-and-forum.md; spec §7.5 to §7.7,
 * §10, §14; review 32 checks 8 and 9). Everything is data in `world.m39.c`; `m39.ts` calls in:
 *
 * - **Formation caps** (§10): at most 4/5/6/6/6 standing hostiles act solo (Easy … Ultimate)
 *   and 6/7/8/8/8 in co-op; the rest are reserves that reposition but never commit or take a
 *   job. Solo one ranged aim at a time; co-op two, never on the same hero and staggered.
 *   Objective jobs (one solo, two staggered co-op) and one specialist action at a time are the
 *   M39b budget, which the Disabler's, the Captain's and the corruption jobs join.
 * - **Forum security** (§7.6, review 32 check 9): never bodies, so no attack lands on them and
 *   none is counted. Neutral at their posts until a hero presents the Council's authenticated
 *   order to Kong Rui (a hold): each guard then withdraws, surrenders (stands aside, hands open)
 *   or assists (holds an evacuation door), and Kong Rui orders the step back and steps back.
 * - **Lifts and carts** (§7.5): a pallet lift runs a fixed cycle (down, rising, up, lowering) and
 *   is safe cover while up; it never rises onto anyone. An automatic cart drives its authored
 *   track back and forth and stops for anyone in its path (never a push or a hit); a hero at its
 *   dispatch control calls its tagged redirect, taken at its next return to the start. There is
 *   no free driving. A Disabler's completed signal box pauses one (a lift holds its state) until
 *   a hero's manual reset at its control.
 * - **Temporary barriers** (§10): a cleanup or Council barrier is a surface while up; a
 *   Disabler's completed signal box changes it once.
 * - **The Counter-Intelligence Captain** (Ultimate): one interruptible coordination command; done,
 *   every waiting crew job may start at once (the caps still hold). Interrupted, it is spent too.
 * - **The Strategy Index** (§7.7): a hero holds the archive-lift handshake at its panel (progress
 *   kept between holds). An Archive Suppressor's completed corruption forces the longer manual
 *   route and adds a time debit: never a loss.
 */
import { fx } from '../math/fixed';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { type Fighter, Threat, type World } from '../world/types';
import type { HiddenRoomDef } from '../combat/types';
import { livingHeroes } from '../enemies/data';
import { exchangeSetup } from '../objectives/hlledger';
import {
  type FreightCartRec,
  ForumAnswer,
  GuardMode,
  LiftMode,
  M39Event,
  type M39State,
  type M39cState,
  m39Log,
} from './m39state';

/** M39c candidates (frames at 60 Hz, px). Combat Lab numbers; M39e may move them to data. */
export const HL_C = {
  /** Standing hostiles that may act at once (§10), solo and co-op, Easy … Ultimate. */
  caps: [
    [4, 5, 6, 6, 6],
    [6, 7, 8, 8, 8],
  ] as const,
  /** Co-op: a second ranged aim starts at least this long after the first. */
  aimSpacing: 60,
  /** Signal box tells (a freight control, a barrier) and the Captain's command. */
  freightTell: 200,
  barrierTell: 200,
  commandTell: 240,
  /** A Disabler works its box this far from its target (px). */
  boxReach: 150,
  /** Holds: the order to Kong Rui, a manual reset, a cart redirect. */
  order: 60,
  reset: 90,
  redirect: 30,
  /** Forum security's pace (px per frame). */
  guardWalk: 2.2,
  /** A lift's rise and fall (frames). */
  liftMove: 60,
  /** A cart stops while anyone stands this far ahead of it along its way (px), or this close. */
  cartAhead: 160,
  cartSide: 70,
  /** A cart's footprint (half width, half depth, px). */
  cartHalfW: 100,
  cartHalfD: 26,
  /** The Index's corruption retry after an interruption (frames). */
  corruptRetry: 300,
} as const;

/** Surface ids of the freight lifts and barriers (one block per kind). */
const LIFT_ID = 0x3910;
const BARRIER_ID = 0x3920;
/** The surface id of the Strategy Index's archive lift door. */
const DOOR_ID = 0x3930;
/**
 * The archive lift door's footprint (centre offset from the panel point, half width and half
 * depth, px): solid (Guo 2026-12-28). M39e playtest (Guo 2026-12-28: "if the hero goes
 * diagonally from the left border of the lift door, he could go through the solid door"): the
 * footprint was 100 px wide at the panel point, but the drawn frame (PROP-S7-FORUM 4 at 1.35)
 * runs from 196 px left of it to 92 px right, so a hero walked into its left half. It now covers
 * the whole frame and is deep enough that a diagonal step is stopped at the side, not slipped
 * past in depth. The handshake is held from either side of the door (doorReach).
 */
export const DOOR = { dx: -52, hw: 144, hd: 30 } as const;
/** Is a body at (x, z) (fixed point) close enough to the door to hold the handshake? */
export function doorReach(
  panel: { x: number; z: number },
  x: number,
  z: number,
  reachZ: number,
): boolean {
  return (
    Math.abs(x - fx(panel.x + DOOR.dx)) <= fx(DOOR.hw + 36 + 24) &&
    Math.abs(z - fx(panel.z)) <= fx(reachZ)
  );
}
/**
 * Is this surface one of the M39c machines (a pallet lift, a barrier, the archive lift door)?
 * The game draws those with their own pictures, never as the Lab's stone impact pillar
 * (Guo 2026-12-28: a pillar stood in front of the solid door).
 */
export function m39cSurface(id: number): boolean {
  return id >= LIFT_ID && id <= DOOR_ID;
}
/** A pallet lift's height while down (px): its frame still stands in the way. */
const LIFT_DOWN_H = 60;

/** The M39c part of a Stage 7 room (the formation applies in every one). */
export function newM39c(world: World, v: HiddenRoomDef): M39cState {
  const start = world.encounter?.start ?? world.frame;
  const guards = v.forum
    ? [...v.forum.guards, v.forum.kong].map((g) => ({
        x: fx(g.x),
        z: fx(g.z),
        mode: GuardMode.Post,
        since: world.frame,
        facing: -1,
      }))
    : [];
  const c: M39cState = {
    reserves: [],
    commanded: [],
    guards,
    ordered: false,
    lifts: v.lifts.map(() => ({
      mode: LiftMode.Down,
      since: start,
      paused: false,
      cover: 0,
    })),
    carts: v.carts.map((k) => ({
      x: fx(k.track[0]!.x),
      z: fx(k.track[0]!.z),
      route: 0,
      point: 1,
      dir: 1,
      want: 0,
      paused: false,
      held: false,
      facing: k.track[1]!.x >= k.track[0]!.x ? 1 : -1,
    })),
    barriers: v.barriers.map(() => ({ up: false, changed: false, surface: 0 })),
    index: v.index
      ? { progress: 0, manual: false, done: false, corruptAt: start + v.index.start, debit: 0 }
      : null,
  };
  return c;
}

/** Puts the barriers that start up in place (setup, and after an anchor restore). */
export function placeM39c(world: World, s: M39State, v: HiddenRoomDef): void {
  const c = s.c;
  if (!c) return;
  // Guo 2026-12-28: a lift is solid in every state (low while down, cover height while up),
  // and so is the Index's archive lift door.
  c.lifts.forEach((l, i) => {
    dropSurface(world, LIFT_ID + i);
    l.cover = LIFT_ID + i;
    addSurface(world, l.cover, liftShape(v, i, l.mode));
  });
  dropSurface(world, DOOR_ID);
  if (v.index) {
    const p = v.index.panel;
    addSurface(world, DOOR_ID, { x: p.x + DOOR.dx, z: p.z, hw: DOOR.hw, hd: DOOR.hd, h: 300 });
  }
  c.barriers.forEach((b, i) => {
    if (b.surface) dropSurface(world, b.surface);
    b.surface = 0;
    b.up = false;
    const d = v.barriers[i]!;
    // M39e (§7.3): a barrier of the Exchange opening stands only with its corridor result.
    if (d.up && (!d.setup || d.setup.includes(exchangeSetup(s.record) as never)))
      raiseBarrier(world, s, v, i);
  });
}

/** A lift's surface for its state: full height while up, its low frame otherwise. */
function liftShape(v: HiddenRoomDef, i: number, mode: number) {
  const d = v.lifts[i]!;
  return mode === LiftMode.Up ? d : { ...d, h: Math.min(d.h, LIFT_DOWN_H) };
}

function dropSurface(world: World, id: number): void {
  const i = world.environment.surfaces.findIndex((x) => x.id === id);
  if (i >= 0) world.environment.surfaces.splice(i, 1);
}

function addSurface(
  world: World,
  id: number,
  d: { x: number; z: number; hw: number; hd: number; h: number },
): void {
  world.environment.surfaces.push({
    id,
    x: fx(d.x),
    z: fx(d.z),
    hw: fx(d.hw),
    hd: fx(d.hd),
    h: fx(d.h),
    cracked: false,
    impacts: 0,
  });
}

function raiseBarrier(world: World, s: M39State, v: HiddenRoomDef, i: number): void {
  const b = s.c!.barriers[i]!;
  b.up = true;
  b.surface = BARRIER_ID + i;
  addSurface(world, b.surface, v.barriers[i]!);
}

// --- formation (§10) ---------------------------------------------------------------------------

/** The formation cap for the room now. */
export function m39Cap(world: World): number {
  const coop = livingHeroes(world).length >= 2 ? 1 : 0;
  const diff = Math.max(0, Math.min(4, world.encounter?.difficulty ?? 1));
  return HL_C.caps[coop]![diff]!;
}

/** Standing hostiles in id order beyond the cap are reserves (the boss never is). */
export function updateReserves(world: World, s: M39State, standing: (f: Fighter) => boolean): void {
  const c = s.c;
  if (!c) return;
  const boss = world.encounter?.boss?.id;
  const up = world.bodies.filter((b) => standing(b) && b.id !== boss).sort((a, b) => a.id - b.id);
  c.reserves = up.slice(m39Cap(world)).map((b) => b.id);
}

/** Is this hostile held in reserve (it may reposition but never act)? */
export function m39Reserve(world: World, f: Fighter): boolean {
  return !!world.m39?.c?.reserves.includes(f.id);
}

/**
 * The Stage 7 director rule for a commitment (null: no objection): a reserve never commits; a
 * ranged aim solo only when no other aim runs; co-op at most two, never two on one hero, the
 * second staggered after the first.
 */
export function m39Verdict(
  world: World,
  e: Fighter,
  target: number,
  aim: boolean,
): 'reserve' | 'aim' | null {
  const c = world.m39?.c;
  if (!c) return null;
  if (c.reserves.includes(e.id)) return 'reserve';
  if (!aim) return null;
  const aims = world.bodies.filter(
    (b) =>
      b.team === 'enemy' && b.id !== e.id && b.threat > 0 && (b.threatFlags & Threat.Aim) !== 0,
  );
  const coop = livingHeroes(world).length >= 2;
  if (aims.length >= (coop ? 2 : 1)) return 'aim';
  if (aims.some((b) => b.threatTarget === target)) return 'aim';
  if (aims.some((b) => b.stateFrame < HL_C.aimSpacing)) return 'aim';
  return null;
}

// --- Forum security (§7.6) ---------------------------------------------------------------------

/** The Council's order reached Kong Rui: every guard answers and walks to its spot. */
export function orderForum(world: World, s: M39State): void {
  const c = s.c!;
  if (c.ordered) return;
  c.ordered = true;
  for (const g of c.guards) {
    g.mode = GuardMode.Going;
    g.since = world.frame;
  }
  m39Log(world, M39Event.Ordered, c.guards.length);
}

export function stepForum(world: World, s: M39State, v: HiddenRoomDef): void {
  const c = s.c!;
  const f = v.forum;
  if (!f || !c.ordered) return;
  const defs = [...f.guards, { ...f.kong, answer: ForumAnswer.Withdraw }];
  c.guards.forEach((g, i) => {
    if (g.mode !== GuardMode.Going) return;
    const d = defs[i]!;
    const sp = Math.trunc(fx(HL_C.guardWalk));
    const tx = fx(d.to.x);
    const tz = fx(d.to.z);
    const dx = Math.max(-sp, Math.min(sp, tx - g.x));
    const dz = Math.max(-sp, Math.min(sp, tz - g.z));
    g.x += dx;
    g.z += dz;
    if (dx !== 0) g.facing = dx > 0 ? 1 : -1;
    if (g.x !== tx || g.z !== tz) return;
    g.mode =
      d.answer === ForumAnswer.Surrender
        ? GuardMode.Surrendered
        : d.answer === ForumAnswer.Assist
          ? GuardMode.Assisting
          : GuardMode.Withdrawn;
    g.since = world.frame;
  });
}

// --- lifts, carts and barriers (§7.5, §10) ----------------------------------------------------

/** Is a body (or a witness) standing inside the footprint centred on (x, z)? */
function occupied(
  world: World,
  s: M39State,
  x: number,
  z: number,
  hw: number,
  hd: number,
): boolean {
  const inside = (bx: number, bz: number, bw: number, bd: number) =>
    Math.abs(bx - x) < hw + bw && Math.abs(bz - z) < hd + bd;
  if (world.bodies.some((b) => b.y === 0 && inside(b.x, b.z, BODY_HALF_W, BODY_HALF_D)))
    return true;
  return s.witnesses.some((w) => inside(w.x, w.z, BODY_HALF_W, BODY_HALF_D));
}

export function stepLifts(world: World, s: M39State, v: HiddenRoomDef): void {
  const c = s.c!;
  c.lifts.forEach((l, i) => {
    const d = v.lifts[i]!;
    if (l.paused) return;
    const age = world.frame - l.since;
    const go = (mode: number) => {
      l.mode = mode;
      l.since = world.frame;
    };
    switch (l.mode) {
      case LiftMode.Down:
        // It never rises onto anyone (no harm to protected people).
        if (age >= d.down && !occupied(world, s, fx(d.x), fx(d.z), fx(d.hw), fx(d.hd)))
          go(LiftMode.Rising);
        return;
      case LiftMode.Rising:
        if (age < HL_C.liftMove) return;
        go(LiftMode.Up);
        dropSurface(world, l.cover);
        l.cover = LIFT_ID + i;
        addSurface(world, l.cover, liftShape(v, i, l.mode));
        return;
      case LiftMode.Up:
        if (age < d.up) return;
        go(LiftMode.Lowering);
        dropSurface(world, l.cover);
        l.cover = LIFT_ID + i;
        addSurface(world, l.cover, liftShape(v, i, l.mode));
        return;
      default:
        if (age >= HL_C.liftMove) go(LiftMode.Down);
        return;
    }
  });
}

function cartPath(v: HiddenRoomDef, i: number, k: FreightCartRec) {
  const d = v.carts[i]!;
  return k.route === 1 ? d.redirect : d.track;
}

export function stepCarts(world: World, s: M39State, v: HiddenRoomDef): void {
  const c = s.c!;
  c.carts.forEach((k, i) => {
    k.held = false;
    if (k.paused) return;
    const d = v.carts[i]!;
    const path = cartPath(v, i, k);
    const p = path[k.point]!;
    const tx = fx(p.x);
    const tz = fx(p.z);
    const sp = Math.max(1, Math.trunc(fx(d.speed)));
    const dx = Math.max(-sp, Math.min(sp, tx - k.x));
    const dz = Math.max(-sp, Math.min(sp, tz - k.z));
    // Anyone ahead in its way holds it: it waits, never pushes or hits (§7.5).
    const dirX = dx !== 0 ? Math.sign(dx) : k.facing;
    const ahead = (bx: number, bz: number) => {
      const along = (bx - k.x) * dirX;
      return (
        along > -fx(HL_C.cartHalfW) &&
        along < fx(HL_C.cartHalfW + HL_C.cartAhead) &&
        Math.abs(bz - k.z) < fx(HL_C.cartSide)
      );
    };
    if (
      world.bodies.some((b) => b.y === 0 && ahead(b.x, b.z)) ||
      s.witnesses.some((w) => ahead(w.x, w.z))
    ) {
      k.held = true;
      return;
    }
    k.x += dx;
    k.z += dz;
    if (dx !== 0) k.facing = dx > 0 ? 1 : -1;
    if (k.x !== tx || k.z !== tz) return;
    const next = k.point + k.dir;
    if (next >= 0 && next < path.length) {
      k.point = next;
      return;
    }
    // At an end it turns back; at the start it takes the redirect called for it.
    k.dir = -k.dir;
    if (k.point === 0 && k.want !== k.route) {
      k.route = k.want;
      m39Log(world, M39Event.Redirected, i, k.route);
    }
    k.point = Math.max(0, Math.min(cartPath(v, i, k).length - 1, k.point + k.dir));
  });
}

/** Carts are solid: a standing body inside one's footprint steps out to the front or back. */
export function cartCollide(world: World, s: M39State): void {
  const c = s.c;
  if (!c) return;
  for (const k of c.carts)
    for (const f of world.bodies) {
      if (f.y > 0) continue;
      const hw = BODY_HALF_W + fx(HL_C.cartHalfW);
      const hd = BODY_HALF_D + fx(HL_C.cartHalfD);
      const dx = f.x - k.x;
      const dz = f.z - k.z;
      const px = hw - Math.abs(dx);
      const pz = hd - Math.abs(dz);
      if (px <= 0 || pz <= 0) continue;
      if (px < pz) f.x += dx >= 0 ? px : -px;
      else f.z += dz >= 0 ? pz : -pz;
    }
}

/** A Disabler's completed signal box paused a lift (kind 0) or a cart (kind 1). */
export function pauseFreight(world: World, s: M39State, target: number): void {
  const c = s.c!;
  const lift = target < c.lifts.length;
  const i = lift ? target : target - c.lifts.length;
  if (lift) c.lifts[i]!.paused = true;
  else c.carts[i]!.paused = true;
  m39Log(world, M39Event.FreightPaused, lift ? 0 : 1, i);
}

/** A hero's manual reset at the control of freight target `target`. */
export function resetFreight(world: World, s: M39State, target: number): void {
  const c = s.c!;
  const lift = target < c.lifts.length;
  const i = lift ? target : target - c.lifts.length;
  if (lift) {
    c.lifts[i]!.paused = false;
    c.lifts[i]!.since = world.frame;
  } else c.carts[i]!.paused = false;
  m39Log(world, M39Event.Reset, lift ? 0 : 1, i);
}

/** A Disabler's completed signal box changed barrier `i` (once). */
export function changeBarrier(world: World, s: M39State, v: HiddenRoomDef, i: number): void {
  const b = s.c!.barriers[i]!;
  if (b.changed) return;
  b.changed = true;
  if (b.up) {
    dropSurface(world, b.surface);
    b.surface = 0;
    b.up = false;
  } else raiseBarrier(world, s, v, i);
  m39Log(world, M39Event.BarrierChanged, i, b.up ? 1 : 0);
}

/** The freight targets (lifts, then carts, by index) and where each one's control is. */
export function freightControl(v: HiddenRoomDef, target: number) {
  return target < v.lifts.length
    ? v.lifts[target]!.control
    : v.carts[target - v.lifts.length]!.control;
}

/** Where freight target `target` is on the floor now (fixed point). */
export function freightAt(s: M39State, v: HiddenRoomDef, target: number) {
  if (target < v.lifts.length) {
    const l = v.lifts[target]!;
    return { x: fx(l.x), z: fx(l.z) };
  }
  const k = s.c!.carts[target - v.lifts.length]!;
  return { x: k.x, z: k.z };
}

/** Is freight target `target` paused? */
export function freightPaused(s: M39State, target: number): boolean {
  const c = s.c!;
  return target < c.lifts.length
    ? c.lifts[target]!.paused
    : c.carts[target - c.lifts.length]!.paused;
}

// --- the Strategy Index (§7.7) -----------------------------------------------------------------

/** Frames the handshake needs now (the manual route once corrupted). */
export function handshakeNeed(s: M39State, v: HiddenRoomDef): number {
  return s.c?.index?.manual ? v.index!.manual : (v.index?.need ?? 1);
}

/** The corruption completed: the longer manual route and a time debit, never a loss. */
export function corruptIndex(world: World, s: M39State, v: HiddenRoomDef): void {
  const i = s.c!.index!;
  if (i.manual || i.done) return;
  i.manual = true;
  i.progress = 0;
  i.debit += v.index!.debit;
  m39Log(world, M39Event.Handshake, 2);
}
