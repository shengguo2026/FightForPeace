/**
 * M34b · the clinic truck (Medicine Road §10.2, §8.1, §32.3; review 22 check 3, builder
 * reading a; M34b plan decision 1). The truck is neither an M25 protected unit nor a fighter:
 * it has no Health, no ladder and no downed state, players cannot steer, board or redirect
 * it, and it never collides with or damages anyone. It drives its authored route between
 * secure anchors at the leg's speed (no physics) and is always on the straight segment
 * between two anchors:
 *
 * - `Parked` before the convoy's start, at an anchor while a repair there is open, and at
 *   the last anchor;
 * - `Waiting` while a hostile is inside the leg's zone (the M25 rule) or the leg's
 *   obstruction is not yet Reopened;
 * - `Regrouping` while every hero is farther behind than the leg's regroup distance: it
 *   slows, then stops, and drives on as soon as one hero is near again;
 * - `Driving` otherwise, picking up speed to the leg's own.
 *
 * Its condition lives in the room's Four-Part Ledger (`m34.ledger.vehicle`) and changes
 * only through a designated warned action (`target: vehicle`, see channels.ts).
 */
import { fx } from '../math/fixed';
import { type Fighter, type World } from '../world/types';
import type { ConvoyDef } from '../combat/types';
import { nonCombatant } from '../combat/damage';
import { ARENAS } from '../enemies/data';
import { DriveState, M34Event, m34Log, type TruckRec } from '../shared/m34state';

/** The truck picks up or loses this much speed per frame (fixed point). */
const ACCEL = 8;
/** A hostile counts as inside a leg's zone within this depth of the truck (px). */
const ZONE_DEPTH = 320;

export function convoyOf(world: World): ConvoyDef | undefined {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena]?.convoy : undefined;
}

/** The truck parked at the first anchor. */
export function newTruck(def: ConvoyDef, frame: number): TruckRec {
  const a = def.anchors[0]!;
  return {
    x: fx(a.x),
    z: fx(a.z),
    state: DriveState.Parked,
    since: frame,
    anchor: 0,
    speed: 0,
  };
}

function setState(world: World, t: TruckRec, state: number): void {
  if (t.state === state) return;
  t.state = state;
  t.since = world.frame;
  m34Log(world, M34Event.Drive, state, t.anchor);
}

/** Is a hostile (alive, combatant) inside the zone around the truck? */
export function hostileNearTruck(world: World, t: TruckRec, zone: number): boolean {
  return world.bodies.some(
    (b) =>
      b.team === 'enemy' &&
      !b.ko &&
      !nonCombatant(b) &&
      Math.abs(b.x - t.x) <= fx(zone) &&
      Math.abs(b.z - t.z) <= fx(ZONE_DEPTH),
  );
}

/** Every living hero is farther behind the truck than `regroup` px (none is near). */
export function heroesBehind(world: World, t: TruckRec, regroup: number, dir: number): boolean {
  const heroes = world.bodies.filter((b) => b.team === 'hero' && !b.ko);
  if (heroes.length === 0) return false;
  return heroes.every((h: Fighter) => (t.x - h.x) * dir > fx(regroup));
}

/**
 * One frame of the truck. `blocked(obstruction)` says whether a leg's obstruction still
 * stands; `repairsOpen` whether a repair on the truck is still open (it never leaves an
 * anchor with work undone).
 */
export function stepTruck(
  world: World,
  def: ConvoyDef,
  t: TruckRec,
  blocked: (id: string) => boolean,
  repairsOpen: boolean,
): void {
  const enc = world.encounter;
  const last = def.anchors.length - 1;
  if (!enc || t.anchor >= last || def.legs.length === 0) {
    t.speed = 0;
    setState(world, t, DriveState.Parked);
    return;
  }
  const started = enc.wave >= 0 && world.frame >= enc.start + def.start;
  if (!started || (repairsOpen && t.speed === 0)) {
    t.speed = 0;
    setState(world, t, DriveState.Parked);
    return;
  }
  const leg = def.legs[t.anchor]!;
  const from = def.anchors[t.anchor]!;
  const to = def.anchors[t.anchor + 1]!;
  const dir = to.x >= from.x ? 1 : -1;
  if ((leg.obstruction && blocked(leg.obstruction)) || hostileNearTruck(world, t, leg.zone)) {
    t.speed = 0;
    setState(world, t, DriveState.Waiting);
    return;
  }
  const behind = heroesBehind(world, t, leg.regroup, dir);
  const goal = behind ? 0 : Math.trunc(fx(leg.speed));
  t.speed = t.speed < goal ? Math.min(goal, t.speed + ACCEL) : Math.max(goal, t.speed - ACCEL);
  setState(world, t, behind ? DriveState.Regrouping : DriveState.Driving);
  if (t.speed === 0) return;
  // Along the segment only: x moves, z follows the straight line between the two anchors.
  const tx = fx(to.x);
  t.x = dir > 0 ? Math.min(tx, t.x + t.speed) : Math.max(tx, t.x - t.speed);
  const span = to.x - from.x;
  t.z =
    span === 0
      ? fx(to.z)
      : fx(from.z) + Math.trunc(((t.x - fx(from.x)) * (to.z - from.z)) / span);
  if (t.x !== tx) return;
  t.z = fx(to.z);
  t.anchor += 1;
  t.speed = 0;
  setState(world, t, DriveState.Parked);
}

/** The truck is moving (its body does not stop for anyone; never a collision). */
export function truckMoving(t: TruckRec | null | undefined): boolean {
  return !!t && t.speed > 0;
}
