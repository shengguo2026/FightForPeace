/**
 * M33a live custody (Reedwater §11, plan decisions 5 and 6, review 19 check 4).
 *
 * A key target (`custody: key`: the three lieutenants and Cassian) never leaves the fight by
 * Health or by a defeat. Its Resolve breaking (or its Health reaching 0) puts it in
 * `ResolveBroken`; it settles into `ControlledIncapacitation` (kneeling, protected: no
 * targeting, damage, throws, environment or cleanup). A hero beside it presses Interact
 * (Grab) to restrain it: a held weapon is first set at a safe anchor beside the hero and
 * stays out of reach until the hand-off. `RestraintProtected` holds every hostile channel; a
 * solo restrainer is never a target, in co-op a hit on the restrainer breaks the restraint
 * (the partner defends). The Council medic and officer walk in for `Assessment` and
 * `DocumentedCustody`, then the officer walks the target out (`HandedOff`), the only way a
 * key target is removed. Nothing completes custody from Health alone.
 *
 * Ordinary band roles (`custody: group`, RW-19) surrender at Health 0 (kneel, hands open),
 * then sit strapped in group custody where they are until the room ends: no interaction
 * and no score.
 */
import { fx } from '../math/fixed';
import { type Fighter, ItemState, MoveState, type World } from '../world/types';
import { ENEMIES, HEROES } from './roster';
import { enter, interrupt, toActionable } from './reactions';
import { validRest } from './environment';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { m32Hooks } from '../shared/m32state';
import {
  CUSTODY,
  type CustodyRec,
  CustodyState,
  M33Event,
  custodyRecord,
  ensureM33,
  m33Hooks,
  m33Log,
  restrainer,
} from '../shared/m33state';

/** A hero this close to a controlled key target may restrain it (each axis). */
const REACH_X = fx(120);
const REACH_Z = fx(45);
/** Where a held tool is set aside, behind the restrainer. */
const ASIDE_X = fx(80);
/** Officer and medic walking speed, and how far beside the target they stand. */
const TEAM_SPEED = fx(5);
const TEAM_GAP = fx(90);
/** Walk-out speed of the hand-off. */
const OUT_SPEED = fx(4);

export function custodyKind(f: Fighter): 'key' | 'group' | undefined {
  return f.team === 'enemy' ? profileOf(f)?.custody : undefined;
}

/** Health 0 kneels instead of a defeat for every custody kit (key and group). */
export function kneelsAtZero(f: Fighter): boolean {
  return custodyKind(f) !== undefined;
}

/** Resolve left per key lieutenant (lazily set from its profile on the first loss). */
const resolveLeft = (world: World, f: Fighter): number => {
  const s = ensureM33(world);
  let k = s.keys.find((x) => x.id === f.id);
  if (!k) {
    k = { id: f.id, left: profileOf(f)?.resolve ?? 0 };
    s.keys.push(k);
  }
  return k.left;
};

/** A key lieutenant's Resolve pays each Health loss; at 0 it breaks (handled next frame). */
m33Hooks.damaged = (world, t, taken) => {
  if (taken <= 0 || custodyKind(t) !== 'key' || !world.encounter) return;
  if (world.encounter.boss?.id === t.id) return;
  const prof = profileOf(t);
  if (!prof?.resolve) return;
  resolveLeft(world, t);
  const k = world.m33!.keys.find((x) => x.id === t.id)!;
  k.left = Math.max(0, k.left - taken);
};

/** Resolve left (0–max) of a key lieutenant, for the HUD and tests. */
export function keyResolve(world: World, f: Fighter): number {
  if (!profileOf(f)?.resolve) return 0;
  return resolveLeft(world, f);
}

/** Takes a fighter out of the fight into custody's first state. */
function enterCustody(world: World, f: Fighter, key: boolean): CustodyRec {
  const s = ensureM33(world);
  // A held grab ends; a held weapon drops at its feet (never into the water).
  if (f.grabId !== 0) {
    const held = world.bodies.find((x) => x.id === f.grabId);
    if (held) {
      held.grabbedBy = 0;
      toActionable(held);
    }
    f.grabId = 0;
  }
  interrupt(f);
  f.ko = true;
  f.threat = 0;
  f.vx = 0;
  f.vz = 0;
  f.protectedRecovery = false;
  if (f.y === 0) enter(f, MoveState.Surrender, 0);
  const rec: CustodyRec = {
    id: f.id,
    state: key ? CustodyState.ResolveBroken : CustodyState.GroupSurrender,
    since: world.frame,
    key,
    by: 0,
    tool: 0,
    officer: 0,
    medic: 0,
  };
  s.custody.push(rec);
  if (key) m33Log(world, M33Event.Custody, f.id, rec.state);
  else m33Log(world, M33Event.GroupCustody, f.id);
  if (key) custodyHooks.entered?.(world, f);
  return rec;
}

/** Late-bound: the Ledger learns that a lieutenant entered custody (decision 10). */
export const custodyHooks: { entered: ((world: World, f: Fighter) => void) | null } = {
  entered: null,
};

function setState(world: World, c: CustodyRec, state: number): void {
  c.state = state;
  c.since = world.frame;
  m33Log(world, M33Event.Custody, c.id, state);
}

/** One frame of custody, before fighters move. */
/**
 * New custody: a key lieutenant whose Resolve broke, or any custody kit down at Health 0. Also
 * run by the encounter before it judges the result, so a key target down this frame holds it.
 */
export function admitCustody(world: World): void {
  if (!world.m33) return;
  for (const f of world.bodies) {
    if (f.team !== 'enemy' || custodyRecord(world, f.id)) continue;
    const kind = custodyKind(f);
    if (!kind) continue;
    const grounded = f.y === 0 && f.state !== MoveState.Grabbed && f.state !== MoveState.Launched;
    const broken =
      kind === 'key' && !!profileOf(f)?.resolve && !f.ko && resolveLeft(world, f) === 0;
    const down = f.ko && (f.state === MoveState.Surrender || f.state === MoveState.Defeated);
    if ((broken && grounded) || down) enterCustody(world, f, kind === 'key');
  }
}

/** A key custody kit is down but not yet in custody (still falling): the room must wait. */
export function custodyOwed(world: World): boolean {
  if (!world.m33) return false;
  return world.bodies.some(
    (f) => f.team === 'enemy' && f.ko && custodyKind(f) === 'key' && !custodyRecord(world, f.id),
  );
}

export function stepCustody(world: World): void {
  const s = world.m33;
  if (!s || !world.encounter) return;
  admitCustody(world);
  for (const c of [...s.custody]) {
    const f = world.bodies.find((b) => b.id === c.id);
    if (!f) continue;
    const t = world.frame - c.since;
    if (f.state === MoveState.Defeated) enter(f, MoveState.Surrender, 0);
    switch (c.state) {
      case CustodyState.ResolveBroken:
        if (f.y === 0 && t >= CUSTODY.settle)
          setState(world, c, CustodyState.ControlledIncapacitation);
        break;
      case CustodyState.ControlledIncapacitation:
        snapIfInvalid(world, f);
        break;
      case CustodyState.RestraintProtected: {
        const h = world.bodies.find((b) => b.id === c.by);
        // A hit on the restrainer (co-op) breaks the restraint; the target stays controlled.
        if (!h || h.state !== MoveState.Channel) {
          c.by = 0;
          setState(world, c, CustodyState.ControlledIncapacitation);
          m33Log(world, M33Event.RestrainBroken, c.id);
        }
        break;
      }
      case CustodyState.Assessment:
        walkTeam(world, c, f);
        if (t >= CUSTODY.assessment) setState(world, c, CustodyState.DocumentedCustody);
        break;
      case CustodyState.DocumentedCustody:
        walkTeam(world, c, f);
        if (t >= CUSTODY.documentation) {
          setState(world, c, CustodyState.HandedOff);
          returnTool(world, c);
          m33Log(world, M33Event.HandedOff, c.id);
        }
        break;
      case CustodyState.HandedOff:
        walkOut(world, c, f);
        break;
      case CustodyState.GroupSurrender:
        if (t >= CUSTODY.surrender) {
          // Seated and strapped, they stay where they are for the rest of the room: the
          // band roles have no restrained walk, and a strapped body sliding off on the
          // standing cell read as leaving without legs (Guo 2026-12-13, lesson AA4).
          // `GroupLeaving` stays in the enum (encoded numbers never change) but is unused.
          setState(world, c, CustodyState.GroupSeated);
          s.groups += 1;
          f.ko = true;
        }
        break;
      default:
        break;
    }
  }
}

/** A target whose place became invalid (scenery, a hazard, the edge) moves to the anchor. */
function snapIfInvalid(world: World, f: Fighter): void {
  const inside = f.x >= world.bounds.minX && f.x <= world.bounds.maxX && validRest(world, f.x, f.z);
  if (inside) return;
  const a = ARENAS[world.encounter!.arena]?.custody?.anchor;
  if (!a) return;
  f.x = fx(a.x);
  f.z = fx(a.z);
  m33Log(world, M33Event.Snap, f.id);
}

/**
 * Interact beside a controlled key target starts the restraint. Returns true when it did.
 * A held weapon is set at a safe anchor behind the hero first (decision 5).
 */
export function custodyInteract(world: World, h: Fighter): boolean {
  const s = world.m33;
  if (!s || h.team !== 'hero' || h.ko) return false;
  const c = s.custody.find((r) => {
    if (r.state !== CustodyState.ControlledIncapacitation) return false;
    const t = world.bodies.find((b) => b.id === r.id);
    return !!t && Math.abs(t.x - h.x) <= REACH_X && Math.abs(t.z - h.z) <= REACH_Z;
  });
  if (!c) return false;
  const t = world.bodies.find((b) => b.id === c.id)!;
  if (h.item !== 0 && c.tool === 0) {
    const item = world.items.find((i) => i.id === h.item);
    if (item) {
      item.state = ItemState.Ground;
      item.holder = 0;
      item.x = Math.max(
        world.bounds.minX + fx(30),
        Math.min(world.bounds.maxX - fx(30), h.x - h.facing * ASIDE_X),
      );
      item.z = h.z;
      item.y = 0;
      item.vx = 0;
      item.vy = 0;
      c.tool = item.id;
      m33Log(world, M33Event.ToolAside, h.id, item.id);
    }
    h.item = 0;
    h.wkit = -1;
  }
  h.state = MoveState.Channel;
  h.stateFrame = 0;
  h.vx = 0;
  h.vz = 0;
  h.action = -1;
  h.attackKind = 0;
  if (t.x !== h.x) h.facing = t.x > h.x ? 1 : -1;
  c.by = h.id;
  setState(world, c, CustodyState.RestraintProtected);
  m33Log(world, M33Event.Restrain, h.id, c.id);
  return true;
}

/** A hero restraining (its Channel belongs to custody). */
export function restrainingHero(world: World, h: Fighter): boolean {
  return !!world.m33 && !!restrainer(world, h.id);
}

/** One frame of the restraint for the restraining hero (it completes on its own). */
export function stepRestraining(world: World, h: Fighter): void {
  const c = restrainer(world, h.id);
  h.stateFrame += 1;
  h.vx = 0;
  h.vz = 0;
  if (!c) {
    h.state = MoveState.Idle;
    h.stateFrame = 0;
    return;
  }
  if (world.frame - c.since < CUSTODY.restraint) return;
  h.state = MoveState.Idle;
  h.stateFrame = 0;
  c.by = 0;
  setState(world, c, CustodyState.Assessment);
  spawnTeam(world, c);
}

/** Solo, the restraining hero is never a target (the protected interval). */
export function restraintShield(world: World, h: Fighter): boolean {
  if (!world.m33 || h.team !== 'hero' || !restrainer(world, h.id)) return false;
  return livingHeroes(world).length <= 1;
}

/** A held tool set aside for a restraint stays out of reach until the hand-off. */
export function setAside(world: World, itemId: number): boolean {
  return !!world.m33?.custody.some((c) => c.tool === itemId && c.state !== CustodyState.HandedOff);
}

function returnTool(world: World, c: CustodyRec): void {
  const item = world.items.find((i) => i.id === c.tool);
  if (item && item.state === ItemState.Ground) {
    item.reserveFor = 0;
    item.reserveUntil = 0;
  }
  c.tool = 0;
}

/** A living player plays this hero. */
function playsHero(world: World, id: string): boolean {
  return world.bodies.some((b) => b.team === 'hero' && !b.ko && HEROES[b.hero]?.id === id);
}

/** The medic and the officer walk in from the nearer edge. */
function spawnTeam(world: World, c: CustodyRec): void {
  const def = ARENAS[world.encounter!.arena]?.custody;
  const t = world.bodies.find((b) => b.id === c.id);
  if (!def || !t || !m32Hooks.spawn) return;
  const left = t.x - world.bounds.minX <= world.bounds.maxX - t.x;
  const x = left ? world.bounds.minX + fx(40) : world.bounds.maxX - fx(40);
  for (const [kit, slot] of [
    [def.medic, 'medic'],
    [def.officer, 'officer'],
  ] as const) {
    const k = ENEMIES.findIndex((e) => e.id === kit);
    if (k < 0) continue;
    // M38c: Chen Yue checks Ren Qiao herself when a player plays her (§7).
    if (slot === 'medic' && def.medicHero && playsHero(world, def.medicHero)) continue;
    const f = m32Hooks.spawn(world, k, x, t.z + (slot === 'medic' ? fx(30) : -fx(30)));
    const enc = world.encounter!;
    enc.waveIds = enc.waveIds.filter((id) => id !== f.id);
    c[slot] = f.id;
  }
}

/** The custody team's bodies (they walk instead of any AI). */
export function custodyActor(world: World, f: Fighter): boolean {
  // Guo 2026-12-23 (M36e): a handed-off target is walked out by the team, never by its own AI
  // (Brandt's extraction run took over the walk: he ran ahead and walked backwards).
  return !!world.m33?.custody.some(
    (c) =>
      c.officer === f.id ||
      c.medic === f.id ||
      (c.id === f.id && c.state === CustodyState.HandedOff),
  );
}

function stepToward(f: Fighter, x: number, z: number, sp: number): boolean {
  const dx = Math.max(-sp, Math.min(sp, x - f.x));
  const dz = Math.max(-sp, Math.min(sp, z - f.z));
  f.x += dx;
  f.z += dz;
  f.vx = 0;
  f.vz = 0;
  if (dx !== 0) f.facing = dx > 0 ? 1 : -1;
  const moving = dx !== 0 || dz !== 0;
  f.state = moving ? MoveState.Walk : MoveState.Idle;
  f.stateFrame += 1;
  return !moving;
}

function walkTeam(world: World, c: CustodyRec, t: Fighter): void {
  for (const [id, side] of [
    [c.medic, -1],
    [c.officer, 1],
  ] as const) {
    const f = world.bodies.find((b) => b.id === id);
    if (!f) continue;
    if (stepToward(f, t.x + side * TEAM_GAP, t.z, TEAM_SPEED)) f.facing = side > 0 ? -1 : 1;
  }
}

/** The officer walks the target out; both (and the medic) leave the arena. */
function walkOut(world: World, c: CustodyRec, t: Fighter): void {
  const left = t.x - world.bounds.minX <= world.bounds.maxX - t.x;
  const edge = left ? world.bounds.minX : world.bounds.maxX;
  stepToward(t, edge, t.z, OUT_SPEED);
  for (const id of [c.officer, c.medic]) {
    const f = world.bodies.find((b) => b.id === id);
    if (f) stepToward(f, edge, f.z, OUT_SPEED);
  }
  // The arena clamp and the push-apart keep a body a little inside the edge.
  if (Math.abs(t.x - edge) > fx(60)) return;
  const ids = [c.id, c.officer, c.medic];
  world.bodies = world.bodies.filter((b) => b.id === 0 || !ids.includes(b.id));
  const enc = world.encounter!;
  enc.waveIds = enc.waveIds.filter((id) => !ids.includes(id));
}

/** Every key target in the room has been handed off (tests, the Lab). */
export function custodyDone(world: World): boolean {
  const s = world.m33;
  return (
    !!s &&
    s.custody.some((c) => c.key) &&
    s.custody.every((c) => !c.key || c.state === CustodyState.HandedOff)
  );
}
