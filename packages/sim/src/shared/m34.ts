/**
 * M34b *The Medicine Road* convoy systems (plan decisions 1–5, 8 and 9), generic and
 * data-driven, proved in the Combat Lab before any enemy uses them (lesson W2):
 *
 * - The clinic truck (`objectives/convoy.ts`) on its route, its condition in the room's
 *   Four-Part Ledger, written only through `applyMed` (§8.5 authority).
 * - Objective items (§8.2, §9, §32.2): the six marked cases and the relief parcel. Grab-only;
 *   carried with both hands at walking pace (no run, dash, jump, attack, Special, guard or
 *   mount); the throw input sets the item down in front of the hero (or, beside the truck's
 *   side hatch, sets a case in the rack; at the locker it delivers the parcel); a hero hit
 *   while carrying sets it down at the nearest legal floor spot. Secured cases sit in the
 *   rack and cannot be grabbed. A road-gang `target: case` channel moves one to Displaced in
 *   its carrier's hands; interrupting the carrier drops it (Intact); a carrier reaching the
 *   room edge sends it to the recovery node (Scuffed). A hero's Grab recovers a Displaced
 *   case (Recovered, locked for good). Each case keeps one history id.
 * - Hero holds (§8.3, §8.4, §17; HoldKind Repair 5, Clear 6, Lights 7, Beacon 8, Deliver 9):
 *   progress lives on the target and never resets; a hostile hit pauses it and records an
 *   incident; Completed never reopens; the Tire Iron halves Repair and Clear (M30
 *   Hook-Opportunity rule); every obstruction has a fixed empty-handed fallback; in solo a
 *   running repair holds every hostile channel (the protected repair window). Hold, toggle
 *   and reduced-input forms (`m34.form`).
 * - Bai Jing (plan decision 8), a story actor stepped here: no Health, no body, never a
 *   target.
 * - The bike record (§10.1, §10.4): written when a mounted section ends, read when the next
 *   one starts (exact Stability; a bike at zero is lost for the run).
 */
import { fx } from '../math/fixed';
import { ActionBit } from '../input/bits';
import {
  type Fighter,
  type FrameInput,
  type Item,
  ItemState,
  MoveState,
  type World,
} from '../world/types';
import type { ConvoyDef, EnemyProfile } from '../combat/types';
import { WEAPONS } from '../combat/armory';
import { inReaction } from '../combat/reactions';
import { claim, heldItem, spawnItem } from '../combat/held';
import { correctedRest, validRest } from '../combat/environment';
import { ARENAS } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { HoldKind } from '../objectives/state';
import { OBJECTIVE_REACH_X, OBJECTIVE_REACH_Z } from '../objectives/units';
import {
  Custody,
  FRAME,
  MED_CASES,
  type MedEvent,
  RepairState,
  Seal,
  VehicleState,
  WHEEL,
  applyMed,
  medAuthorized,
} from '../objectives/medledger';
import { convoyOf, newTruck, stepTruck, truckMoving } from '../objectives/convoy';
import {
  BaiMode,
  type BikeRec,
  DriveState,
  HOLDS,
  HoldForm,
  M34Event,
  type M34State,
  ParcelState,
  type TargetRec,
  idleHeroHold,
  m34Log,
  newM34,
} from './m34state';
import { m36HoldDone, m36HoldOpen } from './m36';
import {
  clearanceDone,
  clearanceSpot,
  gangRole,
  haul,
  looseTarget,
  newFang,
  openClearance,
  stepFang,
} from './m34gang';
import { RB_CRATES, RbCrateCondition, RbCrateState, RbTruck } from '../objectives/rbledger';
import { writeRb } from './m38state';
import { liftable, rbCrate, roadConvoy } from './m38';

/** Weapons whose hold is the Hook-Opportunity on the road (half the frames, §14.1). */
const ROAD_TOOLS: ReadonlySet<string> = new Set(['tire-iron']);
/** A carrier is at the room edge this close to it. */
const EDGE = fx(60);
/** The rack's slots relative to the side hatch: three across, two rows (px). */
const RACK_X = [-88, 0, 88] as const;
const RACK_Y = [84, 6] as const;
/** The walkable floor of a convoy room starts this far in front of the truck's line (px). */
const TRUCK_FRONT = 6;
/** Bai Jing's walking pace (px per frame) and her offset beside a repair (px). */
const BAI_SPEED = fx(2);
const BAI_BESIDE = 70;
/** Frames of her climb behind the short cut and of her thumbs-up. */
const BAI_CLIMB = 24;
const BAI_CHEER = 90;
/** A hostile this close to Bai Jing sends her behind the truck (px). */
const BAI_SHELTER = 360;
/** The cab door's offset from the truck's centre (px). */
const BAI_CAB = 150;

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** Does the arena use any M34 system (then the world gets its `m34` state)? */
export function usesM34(world: World): boolean {
  const a = arenaOf(world);
  return !!a && (!!a.convoy || !!a.holds || !!a.recovery || !!a.cast);
}

function weaponIndex(id: string): number {
  return WEAPONS.findIndex((w) => w.id === id);
}

/** Arena setup: the M34 state (when used), the truck, the racked cases, the parcel, targets. */
export function setupM34(world: World, form = HoldForm.Hold): void {
  if (!usesM34(world)) return;
  const a = arenaOf(world)!;
  const holds = a.holds ?? [];
  const s = newM34(holds.filter((h) => h.kind === 'clear').length);
  s.form = form;
  world.m34 = s;
  const fang = newFang(world);
  if (fang) s.fang = fang;
  const c = a.convoy;
  if (c) {
    // Nobody can walk behind the truck: it is taller than a figure and hid the whole fight
    // (Guo 2026-12-21). The floor of a convoy room starts in front of the truck's line.
    const line = fx(Math.max(...c.anchors.map((p) => p.z)) + TRUCK_FRONT);
    world.bounds = { ...world.bounds, minZ: Math.max(world.bounds.minZ, line) };
    s.truck = newTruck(c, world.frame);
    if (c.driver)
      s.bai = { x: s.truck.x, z: s.truck.z, mode: BaiMode.Cab, since: world.frame, facing: 1 };
    // M38c: the caravan carries the seed crates (indices into the M38a record's crates).
    const caseDef = weaponIndex(c.road ? 'seed-crate' : 'medicine-case');
    c.cases.forEach((id) => {
      const ledger = c.road ? RB_CRATES.indexOf(id) : MED_CASES.indexOf(id);
      if (ledger < 0 || caseDef < 0) return;
      const item = spawnItem(world, caseDef, s.truck!.x, s.truck!.z);
      s.cases.push({ ledger, item: item.id, racked: true, carrier: 0 });
    });
    c.repairs.forEach(() => s.targets.push(target(HoldKind.Repair)));
    // A Lab room isolates one repair: the truck's other repair is already done there (so
    // completing this one stabilizes a Damaged truck, as the full route does).
    if (c.repairs.length > 0 && !c.road)
      [WHEEL, FRAME].forEach((repair) => {
        const id = repair === FRAME ? 'frame' : 'wheel';
        if (!c.repairs.some((r) => r.id === id))
          write(world, { kind: 'repair-complete', repair }, 'hero');
      });
  }
  for (const h of holds) s.targets.push(target(HOLD_KIND[h.kind] ?? HoldKind.Deliver));
  // The relief parcel(s) the room's scenery placed (ledger: none).
  const parcel = weaponIndex('relief-parcel');
  for (const it of world.items)
    if (it.def === parcel) s.cases.push({ ledger: -1, item: it.id, racked: false, carrier: 0 });
  syncRack(world);
}

/** The HoldKind of each hold kind of the data (M36b: the *Keep the Current* steps and skip). */
const HOLD_KIND: Record<string, number> = {
  clear: HoldKind.Clear,
  lights: HoldKind.Lights,
  beacon: HoldKind.Beacon,
  deliver: HoldKind.Deliver,
  switch: HoldKind.Switch,
  lever: HoldKind.Lever,
  isolate: HoldKind.Isolate,
  clamp: HoldKind.Clamp,
  release: HoldKind.Release,
};

function target(kind: number): TargetRec {
  return { kind, progress: 0, state: 0, interrupts: 0, fallback: false };
}

// --- items ---------------------------------------------------------------------------------

/** The objective record of an item, if it is one. */
export function caseOf(world: World, itemId: number) {
  return world.m34?.cases.find((c) => c.item === itemId);
}

/** Is this weapon index an objective item (a case or the parcel)? */
export function isObjective(def: number): boolean {
  return WEAPONS[def]?.class === 'objective';
}

/** The hero holds an objective item (both hands on it). */
export function carryingObjective(world: World, f: Fighter): boolean {
  const item = heldItem(world, f);
  return !!item && isObjective(item.def);
}

/**
 * Pickup gate for objective items: heroes only, never a racked case, a delivered parcel or a
 * case a hostile carries. Undefined for any other item (the ordinary rules decide).
 */
export function objectivePickup(world: World, f: Fighter, item: Item): boolean | undefined {
  if (!isObjective(item.def)) return undefined;
  if (f.team !== 'hero') return false;
  const c = caseOf(world, item.id);
  if (!c) return true;
  return !c.racked && c.carrier === 0 && world.m34!.parcel !== ParcelState.Delivered;
}

/** A hero took an objective item in hand: a Displaced case is Recovered (locked, §8.2). */
export function objectiveTaken(world: World, f: Fighter, item: Item): void {
  const c = caseOf(world, item.id);
  if (!c || c.ledger < 0 || f.team !== 'hero') return;
  // M38c: a crate set down on the road is picked up (Carried) by its hero.
  const crate = rbCrate(world, c.ledger);
  if (crate) {
    if (crate.state === RbCrateState.Dropped)
      writeRb(world, { kind: 'pickup', crate: c.ledger }, 'hero');
    return;
  }
  const s = world.m34!;
  if (s.ledger.cases[c.ledger]?.custody !== Custody.Displaced) return;
  if (write(world, { kind: 'case-recover', case: c.ledger }, 'hero'))
    m34Log(world, M34Event.Recovered, c.ledger, f.id);
}

/** Applies a ledger change; false when the ledger refused it. */
function write(world: World, e: MedEvent, source: string): boolean {
  const s = world.m34!;
  const r = applyMed(s.ledger, e, source);
  if (!r.ok) return false;
  s.ledger = r.ledger;
  return true;
}

/** Places an item at the nearest legal floor spot to (x, z): never off the band or in scenery. */
function placeItem(world: World, item: Item, x: number, z: number): void {
  const spot = validRest(world, x, z)
    ? { x, z }
    : (correctedRest(world, x, z) ?? { x: item.anchorX, z: item.anchorZ });
  item.state = ItemState.Ground;
  item.holder = 0;
  item.x = spot.x;
  item.z = spot.z;
  item.y = 0;
  item.vx = 0;
  item.vy = 0;
  item.flight = 0;
  item.owner = 0;
  item.reserveFor = 0;
  item.reserveUntil = 0;
  item.disarmed = false;
}

/** The holder lets go of an objective item, set down at a legal spot (never thrown). */
export function setDown(world: World, f: Fighter, ahead = 50): void {
  const item = heldItem(world, f);
  if (!item) return;
  f.item = 0;
  f.wkit = -1;
  f.breakPending = false;
  placeItem(world, item, f.x + f.facing * fx(ahead), f.z);
  m34Log(world, M34Event.SetDown, item.id, f.id);
  // M38c: a hero sets a carried crate down on the road (Dropped, unharmed).
  const k = caseOf(world, item.id);
  if (k && f.team === 'hero' && rbCrate(world, k.ledger)?.state === RbCrateState.Carried)
    writeRb(world, { kind: 'set-down', crate: k.ledger }, 'hero');
}

/** Puts racked cases on their rack slots beside the side hatch (they ride with the truck). */
function syncRack(world: World): void {
  const s = world.m34!;
  const c = convoyOf(world);
  if (!c || !s.truck) return;
  let slot = 0;
  for (const k of s.cases) {
    if (!k.racked) continue;
    const item = world.items.find((i) => i.id === k.item);
    if (!item) continue;
    item.state = ItemState.Ground;
    item.holder = 0;
    item.x = s.truck.x + fx(c.hatch + RACK_X[slot % 3]!);
    item.z = s.truck.z + fx(6);
    item.y = fx(RACK_Y[Math.min(1, Math.trunc(slot / 3))]!);
    slot += 1;
  }
}

function hatchX(world: World): number | null {
  const c = convoyOf(world);
  const t = world.m34?.truck;
  return c && t ? t.x + fx(c.hatch) : null;
}

// --- holds ---------------------------------------------------------------------------------

interface Spot {
  target: number;
  x: number;
  z: number;
  fallback: boolean;
}

/** Every place a hold can be worked now (the truck's repairs follow its body). */
export function holdSpots(world: World): Spot[] {
  const s = world.m34;
  const a = arenaOf(world);
  if (!s || !a) return [];
  const out: Spot[] = [];
  const c = a.convoy;
  const nRepairs = c?.repairs.length ?? 0;
  if (c && s.truck)
    c.repairs.forEach((r, i) =>
      out.push({ target: i, x: s.truck!.x + fx(r.dx), z: s.truck!.z + fx(40), fallback: false }),
    );
  (a.holds ?? []).forEach((h, i) => {
    out.push({ target: nRepairs + i, x: fx(h.x), z: fx(h.z), fallback: false });
    if (h.fallback)
      out.push({ target: nRepairs + i, x: fx(h.fallback.x), z: fx(h.fallback.z), fallback: true });
  });
  return out;
}

/** Frames a hold needs for this hero (the Tire Iron halves Repair and Clear). */
export function holdNeed(world: World, f: Fighter, i: number, fallback: boolean): number {
  const a = arenaOf(world)!;
  const c = a.convoy;
  const nRepairs = c?.repairs.length ?? 0;
  let need: number;
  if (i < nRepairs) need = c!.repairs[i]!.need;
  else {
    const h = a.holds![i - nRepairs]!;
    need = fallback ? h.fallback!.need : h.need;
  }
  const kind = world.m34!.targets[i]!.kind;
  const held = heldItem(world, f);
  const tool = !!held && ROAD_TOOLS.has(WEAPONS[held.def]?.id ?? '');
  if (tool && !fallback && (kind === HoldKind.Repair || kind === HoldKind.Clear))
    return Math.max(1, Math.ceil(need / 2));
  return need;
}

/** May this hero work target `i` now? */
function holdOpen(world: World, f: Fighter, i: number): boolean {
  const s = world.m34!;
  const t = s.targets[i]!;
  if (t.state === 2) return false;
  if (t.kind === HoldKind.Repair) {
    // M38c: the caravan's repair opens only once the truck is Damaged.
    if (roadConvoy(world) && world.m38!.record.truck !== RbTruck.Damaged) return false;
    return !truckMoving(s.truck) && !carryingObjective(world, f);
  }
  if (t.kind === HoldKind.Deliver) {
    const item = heldItem(world, f);
    return !!item && caseOf(world, item.id)?.ledger === -1;
  }
  if (t.kind === HoldKind.Lights && s.lights) return false;
  // M36b: the *Keep the Current* steps open in order (and close once the branch has a result).
  if (world.m36 && m36HoldOpen(world, i, f) === false) return false;
  // M36c: the disposal clamp takes only the heavy gun (both hands on it).
  if (t.kind === HoldKind.Clamp) return true;
  return !carryingObjective(world, f);
}

/** The nearest hold this hero could start, or null. */
export function holdInReach(world: World, f: Fighter): Spot | null {
  let best: Spot | null = null;
  let bestD = 0;
  for (const sp of holdSpots(world)) {
    const dx = Math.abs(sp.x - f.x);
    const dz = Math.abs(sp.z - f.z);
    if (dx > OBJECTIVE_REACH_X || dz > OBJECTIVE_REACH_Z || !holdOpen(world, f, sp.target))
      continue;
    if (!best || dx + dz < bestD) {
      best = sp;
      bestD = dx + dz;
    }
  }
  return best;
}

/** HoldKind the hero would start here (HUD prompt), or HoldKind.None. */
export function m34Hint(world: World, f: Fighter): number {
  if (!world.m34 || f.team !== 'hero' || f.ko) return HoldKind.None;
  const sp = holdInReach(world, f);
  return sp ? world.m34.targets[sp.target]!.kind : HoldKind.None;
}

function startHold(world: World, f: Fighter, sp: Spot): void {
  const s = world.m34!;
  s.hold[f.slot] = { target: sp.target, fallback: sp.fallback, since: world.frame };
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (sp.x !== f.x) f.facing = sp.x > f.x ? 1 : -1;
  m34Log(world, M34Event.HoldStart, sp.target, f.id);
}

/**
 * Interact for the M34 systems. Carrying: beside the side hatch a case goes into the rack
 * (a short hold), at the locker the parcel is delivered (the Deliver hold), anywhere else
 * the item is set down in front of the hero (the throw input never throws it). Otherwise a
 * hold in reach starts. Returns true when the press was used here.
 */
export function m34Interact(world: World, f: Fighter, input: FrameInput): boolean {
  const s = world.m34;
  if (!s || f.team !== 'hero' || f.ko) return false;
  if (carryingObjective(world, f)) {
    const sp = holdInReach(world, f);
    if (sp && s.targets[sp.target]!.kind === HoldKind.Deliver) {
      startHold(world, f, sp);
      return true;
    }
    const item = heldItem(world, f)!;
    const k = caseOf(world, item.id);
    const hx = hatchX(world);
    if (
      k &&
      k.ledger >= 0 &&
      hx !== null &&
      !truckMoving(s.truck) &&
      Math.abs(f.x - hx) <= OBJECTIVE_REACH_X &&
      Math.abs(f.z - (s.truck!.z + fx(40))) <= OBJECTIVE_REACH_Z
    ) {
      s.hold[f.slot] = { target: -2, fallback: false, since: world.frame };
      f.state = MoveState.Channel;
      f.stateFrame = 0;
      f.vx = 0;
      f.vz = 0;
      f.facing = hx >= f.x ? 1 : -1;
      return true;
    }
    if (input.moveX !== 0) f.facing = input.moveX;
    setDown(world, f);
    return true;
  }
  const sp = holdInReach(world, f);
  if (!sp) return false;
  startHold(world, f, sp);
  return true;
}

/** The hero's Channel belongs to an M34 hold (or the rack). */
export function m34Holding(world: World, f: Fighter): boolean {
  return (world.m34?.hold[f.slot]?.target ?? -1) !== -1;
}

/** One frame of an M34 hold for the holding hero. */
export function stepM34Hold(world: World, f: Fighter, input: FrameInput): void {
  const s = world.m34!;
  const h = s.hold[f.slot]!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  const stop = () => {
    s.hold[f.slot] = idleHeroHold();
    f.state = MoveState.Idle;
    f.stateFrame = 0;
  };
  const held = (input.held & ActionBit.Interact) !== 0;
  const pressed = (input.pressed & ActionBit.Interact) !== 0;
  const released =
    s.form === HoldForm.Hold
      ? !held
      : s.form === HoldForm.Toggle
        ? pressed && world.frame > h.since
        : false;
  // The rack: a short hold beside the side hatch.
  if (h.target === -2) {
    const item = heldItem(world, f);
    const k = item ? caseOf(world, item.id) : undefined;
    if (released || !k || truckMoving(s.truck)) return stop();
    if (f.stateFrame < HOLDS.rack) return;
    f.item = 0;
    f.wkit = -1;
    k.racked = true;
    syncRack(world);
    m34Log(world, M34Event.Racked, k.ledger, f.id);
    // M38c: a crate set back on the truck bed (OnTruck again).
    if (rbCrate(world, k.ledger)) writeRb(world, { kind: 'load', crate: k.ledger }, 'hero');
    return stop();
  }
  const i = h.target;
  const t = s.targets[i]!;
  const here = holdSpots(world).some(
    (sp) =>
      sp.target === i &&
      sp.fallback === h.fallback &&
      Math.abs(sp.x - f.x) <= OBJECTIVE_REACH_X &&
      Math.abs(sp.z - f.z) <= OBJECTIVE_REACH_Z,
  );
  if (released || !here || !holdOpen(world, f, i)) return stop();
  const obstruction = clearIndex(world, i);
  // Clearing starts: the obstruction is Being Cleared (a hero's objective action).
  if (t.kind === HoldKind.Clear && t.state === 0) {
    t.state = 1;
    if (!h.fallback) write(world, { kind: 'obstruction-clear', obstruction }, 'hero');
  }
  t.progress += 1;
  if (t.progress < holdNeed(world, f, i, h.fallback)) return;
  t.state = 2;
  t.fallback = h.fallback;
  if (t.kind === HoldKind.Repair && roadConvoy(world)) {
    // M38c: the caravan's repair (Damaged to Worn); it opens again if the truck is hit again.
    writeRb(world, { kind: 'truck-repair' }, 'hero');
    t.state = 0;
    t.progress = 0;
    m34Log(world, M34Event.Stabilized);
  } else if (t.kind === HoldKind.Repair) {
    const repair = repairIndex(world, i);
    write(world, { kind: 'repair-complete', repair }, 'hero');
    if (s.ledger.vehicle === VehicleState.Stabilized) m34Log(world, M34Event.Stabilized);
  } else if (t.kind === HoldKind.Clear) {
    write(
      world,
      h.fallback
        ? { kind: 'obstruction-fallback', obstruction }
        : { kind: 'obstruction-reopen', obstruction },
      'hero',
    );
  } else if (t.kind === HoldKind.Lights) {
    s.lights = true;
    m34Log(world, M34Event.Lights, i, f.id);
  } else if (t.kind === HoldKind.Deliver) {
    const item = heldItem(world, f);
    if (item) {
      item.state = ItemState.Gone;
      item.holder = 0;
    }
    f.item = 0;
    f.wkit = -1;
    s.parcel = ParcelState.Delivered;
    m34Log(world, M34Event.Delivered, i, f.id);
  }
  m34Log(world, M34Event.HoldDone, i, f.id);
  if (world.m36) m36HoldDone(world, i, f);
  stop();
}

/** The ledger repair (WHEEL or FRAME) of target `i`. */
function repairIndex(world: World, i: number): number {
  const r = convoyOf(world)?.repairs[i];
  return r?.id === 'frame' ? FRAME : WHEEL;
}

/** The ledger obstruction index of target `i` (the clearance holds in room order). */
function clearIndex(world: World, i: number): number {
  const a = arenaOf(world)!;
  const n = a.convoy?.repairs.length ?? 0;
  return (a.holds ?? []).slice(0, Math.max(0, i - n)).filter((h) => h.kind === 'clear').length;
}

/** Is a leg's obstruction (a clearance hold id) still standing? */
function blocked(world: World, id: string): boolean {
  const a = arenaOf(world)!;
  const n = a.convoy?.repairs.length ?? 0;
  const i = (a.holds ?? []).findIndex((h) => h.id === id);
  return i >= 0 && world.m34!.targets[n + i]!.state !== 2;
}

/**
 * The protected repair window (§8.3): solo, while a repair hold runs, every hostile channel
 * that could make it impossible holds (the M33a protected-interval mechanism).
 */
export function repairWindow(world: World): boolean {
  const s = world.m34;
  if (!s) return false;
  const heroes = world.bodies.filter((b) => b.team === 'hero' && !b.ko);
  if (heroes.length !== 1) return false;
  const h = s.hold[heroes[0]!.slot];
  return !!h && h.target >= 0 && s.targets[h.target]?.kind === HoldKind.Repair;
}

/** The road-gang role an interruption is written for (the nearest hostile's kit, else a role the room's dummies act for). */
function interruptRole(world: World, f: Fighter, kind: MedEvent['kind']): string | null {
  // M34c: whoever landed the hit, by its role (a variant acts for its base kit); a shot may
  // come from far away.
  const by = world.bodies.find((b) => b.id === f.lastHitBy && b.team === 'enemy');
  if (by && medAuthorized(kind, gangRole(by))) return gangRole(by);
  let best: Fighter | undefined;
  let bestD = 0;
  for (const b of world.bodies) {
    if (b.team !== 'enemy' || b.ko) continue;
    const d = Math.abs(b.x - f.x) + Math.abs(b.z - f.z);
    if (!best || d < bestD) {
      best = b;
      bestD = d;
    }
  }
  const kit = best ? gangRole(best) : '';
  if (medAuthorized(kind, kit)) return kit;
  const roles = (arenaOf(world)?.objectives?.channels ?? []).map((c) => c.role ?? '');
  return roles.find((r) => r && medAuthorized(kind, r)) ?? null;
}

// --- the frame -----------------------------------------------------------------------------

/** One frame (after the encounter step): the truck, Bai Jing, the rack, carriers, holds. */
export function stepM34(world: World): void {
  const s = world.m34;
  if (!s) return;
  const c = convoyOf(world);
  const nRepairs = c?.repairs.length ?? 0;
  if (c && s.truck) {
    // M38c: the caravan stays parked while it is Damaged (until a hero's repair).
    const open = roadConvoy(world)
      ? world.m38!.record.truck === RbTruck.Damaged
      : s.targets.slice(0, nRepairs).some((t) => t.state !== 2);
    stepTruck(world, c, s.truck, (id) => blocked(world, id), open);
    syncRack(world);
    if (s.bai) stepBai(world, c, s);
  }
  if (s.fang) stepFang(world);
  // A hold ended by a hostile hit pauses (progress kept) and records an incident (§8.3).
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    const h = s.hold[f.slot];
    if (!h || h.target === -1) continue;
    if (f.state === MoveState.Channel && !f.ko) continue;
    if (h.target >= 0 && inReaction(f)) {
      const t = s.targets[h.target]!;
      if (t.state !== 2) {
        t.interrupts += 1;
        if (t.kind === HoldKind.Repair) {
          t.state = 1;
          const role = roadConvoy(world) ? null : interruptRole(world, f, 'repair-interrupt');
          if (role)
            write(world, { kind: 'repair-interrupt', repair: repairIndex(world, h.target) }, role);
        }
        m34Log(world, M34Event.HoldPaused, h.target, f.id);
      }
    }
    s.hold[f.slot] = idleHeroHold();
  }
  // A hero hit, grabbed or knocked down while carrying sets the item down safely.
  for (const f of world.bodies) {
    if (f.team !== 'hero' || !carryingObjective(world, f)) continue;
    if (f.ko || inReaction(f)) setDown(world, f, 0);
  }
  stepCarriers(world);
}

/** Hostile carriers: interrupted, the case drops (Intact); at the edge it is gone to the node. */
function stepCarriers(world: World): void {
  const s = world.m34!;
  const a = arenaOf(world);
  for (const k of s.cases) {
    if (k.carrier === 0) continue;
    const f = world.bodies.find((b) => b.id === k.carrier);
    const item = world.items.find((i) => i.id === k.item);
    if (!item) {
      k.carrier = 0;
      continue;
    }
    if (!f || f.ko || inReaction(f) || f.item !== item.id) {
      // Interrupted before the escape completes: a safe drop, the seal stays Intact.
      if (f && f.item === item.id) {
        f.item = 0;
        f.wkit = -1;
      }
      placeItem(world, item, f ? f.x : item.x, f ? f.z : item.z);
      k.carrier = 0;
      m34Log(world, M34Event.Dropped, k.ledger, f?.id ?? 0);
      // M38c: set down safely, upright and unharmed (Dropped).
      if (rbCrate(world, k.ledger))
        writeRb(world, { kind: 'set-down', crate: k.ledger }, 'cratelifter');
      continue;
    }
    const atEdge = f.x <= world.bounds.minX + EDGE || f.x >= world.bounds.maxX - EDGE;
    if (!atEdge) continue;
    // The warned escape consequence: the case goes to the recovery node, Scuffed for good.
    f.item = 0;
    f.wkit = -1;
    const crate = rbCrate(world, k.ledger);
    if (crate) {
      // M38c: an Intact crate is set down at the stash, Scuffed; one already Scuffed is Lost.
      const role = gangRole(f);
      k.carrier = 0;
      if (crate.condition === RbCrateCondition.Scuffed) {
        writeRb(world, { kind: 'escape', crate: k.ledger }, role);
        item.state = ItemState.Gone;
        item.holder = 0;
      } else {
        writeRb(world, { kind: 'rough', crate: k.ledger }, role);
        writeRb(world, { kind: 'set-down', crate: k.ledger }, role);
        const node = a?.recovery ?? { x: Math.trunc((a?.width ?? 2000) / 2), z: 860 };
        placeItem(world, item, fx(node.x), fx(node.z));
      }
      m34Log(world, M34Event.Escaped, k.ledger, f.id);
      continue;
    }
    const role = roleOfCarrier(world);
    if (role) write(world, { kind: 'case-scuff', case: k.ledger }, role);
    const node = a?.recovery ?? { x: Math.trunc((a?.width ?? 2000) / 2), z: 860 };
    placeItem(world, item, fx(node.x), fx(node.z));
    k.carrier = 0;
    m34Log(world, M34Event.Escaped, k.ledger, f.id);
  }
}

function roleOfCarrier(world: World): string | null {
  const ch = (arenaOf(world)?.objectives?.channels ?? []).find((c) => c.medcase);
  return ch?.role ?? null;
}

/**
 * The enemy AI's hook: a hostile carrying a snatched case runs for the nearer room edge.
 * Returns true while the carry owns the enemy.
 */
export function stepCaseCarrier(world: World, f: Fighter, prof: EnemyProfile): boolean {
  if (!world.m34?.cases.some((k) => k.carrier === f.id)) return false;
  const left = f.x - world.bounds.minX <= world.bounds.maxX - f.x;
  const x = left ? world.bounds.minX + fx(20) : world.bounds.maxX - fx(20);
  f.threat = 0;
  // M38c (Guo 2026-12-27): a carrier runs facing the edge it runs to, not the hero behind it.
  face(f, x);
  walkTo(f, prof, x, f.z, fx(4), fx(400));
  return true;
}

// --- the road-gang channels against the truck and the cases ----------------------------------

/** A channel against the truck or a case can no longer do anything (it closes). */
export function m34TargetLocked(
  world: World,
  d: { vehicle?: boolean; medcase?: boolean; obstruction?: boolean; loose?: boolean },
): boolean {
  const s = world.m34;
  if (!s) return true;
  if (d.obstruction) return clearanceDone(world);
  // M38c: the caravan can be hit again after a repair; a crate is liftable on the truck or road.
  if (roadConvoy(world)) {
    if (d.vehicle) return world.m38!.record.truck === RbTruck.Damaged;
    if (d.medcase) return !s.cases.some((k) => k.ledger >= 0 && crateOpen(world, k));
  }
  if (d.vehicle)
    return (
      s.ledger.vehicle !== VehicleState.Roadworthy ||
      s.ledger.repairs[FRAME]?.state === RepairState.Completed
    );
  if (d.medcase) return !s.cases.some((k) => k.racked && k.ledger >= 0 && secured(world, k.ledger));
  return false;
}

/** M38c: a crate the Crate Lifter may lift now (racked on the truck, or loose on the road). */
function crateOpen(
  world: World,
  k: { ledger: number; item: number; racked: boolean; carrier: number },
): boolean {
  if (k.carrier !== 0 || !liftable(world, k.ledger)) return false;
  if (k.racked) return true;
  const item = world.items.find((i) => i.id === k.item);
  return !!item && item.state === ItemState.Ground;
}

/** The crate the Crate Lifter goes for: one on the truck bed first, else one on the road. */
function crateTarget(world: World) {
  const s = world.m34!;
  return (
    s.cases.find((k) => k.ledger >= 0 && k.racked && crateOpen(world, k)) ??
    s.cases.find((k) => k.ledger >= 0 && crateOpen(world, k))
  );
}

function secured(world: World, ledger: number): boolean {
  const c = world.m34!.ledger.cases[ledger];
  return !!c && c.custody === Custody.Secured && !c.locked;
}

/**
 * The truck-impact action is offered only at a parked, waiting or regrouping truck; M34c: the
 * barrier only while it is Being Cleared with no hero at it, the hook only at loose scenery.
 */
export function m34ChannelReady(
  world: World,
  d: {
    vehicle?: boolean;
    obstruction?: boolean;
    loose?: boolean;
    x: number;
    z: number;
    role?: string;
  },
): boolean {
  if (d.obstruction) return openClearance(world) !== undefined;
  if (d.loose) return looseTarget(world, d) !== undefined;
  if (!d.vehicle) return true;
  return !truckMoving(world.m34?.truck);
}

/** Where a channel against the truck or the cases is worked (follows the truck). */
export function m34ChannelSpot(
  world: World,
  d: {
    vehicle?: boolean;
    medcase?: boolean;
    obstruction?: boolean;
    loose?: boolean;
    x: number;
    z: number;
    role?: string;
  },
): { x: number; z: number } {
  if (d.obstruction) return clearanceSpot(world, d);
  if (d.loose) {
    const b = looseTarget(world, d);
    return b ? { x: b.x, z: b.z + fx(30) } : { x: fx(d.x), z: fx(d.z) };
  }
  const t = world.m34?.truck;
  const c = convoyOf(world);
  if (!t || !c) return { x: fx(d.x), z: fx(d.z) };
  if (d.medcase && roadConvoy(world)) {
    const k = crateTarget(world);
    const item = k && !k.racked ? world.items.find((i) => i.id === k.item) : undefined;
    if (item) return { x: item.x, z: item.z };
  }
  if (d.medcase) return { x: t.x + fx(c.hatch), z: t.z + fx(50) };
  return { x: t.x + fx(d.x - c.anchors[0]!.x), z: t.z + fx(50) };
}

/** A completed channel against the truck or a case: the Ledger change for its role. */
export function m34ChannelDone(
  world: World,
  d: {
    vehicle?: boolean;
    medcase?: boolean;
    obstruction?: boolean;
    loose?: boolean;
    x: number;
    z: number;
    role?: string;
  },
  actor: number,
): void {
  const s = world.m34;
  if (!s || !d.role) return;
  if (d.obstruction) {
    const c = openClearance(world);
    if (!c || !write(world, { kind: 'obstruction-interrupt', obstruction: c.ledger }, d.role))
      return;
    const t = s.targets[c.target]!;
    t.state = 0;
    t.progress = 0;
    t.interrupts += 1;
    m34Log(world, M34Event.Rebuilt, c.ledger, actor);
    return;
  }
  if (d.loose) return haul(world, d, actor);
  if (d.vehicle && roadConvoy(world)) {
    // M38c: one condition step (Sound to Worn to Damaged), by the role that struck.
    if (writeRb(world, { kind: 'truck-hit' }, d.role)) m34Log(world, M34Event.Damaged, actor);
    return;
  }
  if (d.vehicle) {
    if (write(world, { kind: 'vehicle-damage' }, d.role)) m34Log(world, M34Event.Damaged, actor);
    return;
  }
  if (roadConvoy(world)) {
    // M38c: the Crate Lifter lifts one crate (Snatched) and runs with it.
    const k = crateTarget(world);
    const f = world.bodies.find((b) => b.id === actor);
    const item = k ? world.items.find((i) => i.id === k.item) : undefined;
    if (!k || !f || !item || f.item !== 0) return;
    if (!writeRb(world, { kind: 'snatch', crate: k.ledger }, d.role)) return;
    k.racked = false;
    k.carrier = f.id;
    claim(world, f, item);
    f.wkit = -1;
    syncRack(world);
    m34Log(world, M34Event.Snatched, k.ledger, actor);
    return;
  }
  const k = s.cases.find((x) => x.racked && x.ledger >= 0 && secured(world, x.ledger));
  const f = world.bodies.find((b) => b.id === actor);
  const item = k ? world.items.find((i) => i.id === k.item) : undefined;
  if (!k || !f || !item || f.item !== 0) return;
  if (!write(world, { kind: 'case-displace', case: k.ledger }, d.role)) return;
  k.racked = false;
  k.carrier = f.id;
  claim(world, f, item);
  f.wkit = -1;
  m34Log(world, M34Event.Snatched, k.ledger, actor);
}

// --- Bai Jing ------------------------------------------------------------------------------

function baiMode(world: World, b: { mode: number; since: number }, mode: number): void {
  if (b.mode === mode) return;
  b.mode = mode;
  b.since = world.frame;
}

function stepBai(world: World, c: ConvoyDef, s: M34State): void {
  const b = s.bai!;
  const t = s.truck!;
  const cab = { x: t.x + fx(BAI_CAB), z: t.z + fx(20) };
  const moving = truckMoving(t) || t.state === DriveState.Driving;
  // The repair she goes to: the first open one (Interrupted or Ready).
  const open = c.repairs.findIndex((_, i) => s.targets[i]!.state !== 2);
  const done = c.repairs.findIndex(
    (_, i) =>
      s.targets[i]!.state === 2 &&
      world.frame - s.log.frame < BAI_CHEER &&
      s.log.kind === M34Event.HoldDone &&
      s.log.a === i,
  );
  if (moving) {
    // In the cab while the truck rolls (no body ever slides beside it).
    b.x = cab.x;
    b.z = cab.z;
    baiMode(world, b, BaiMode.Cab);
    return;
  }
  const working = s.hold.some((h) => h.target >= 0 && h.target < c.repairs.length);
  const goal = open >= 0 ? { x: t.x + fx(c.repairs[open]!.dx + BAI_BESIDE), z: t.z + fx(60) } : cab;
  if (b.mode === BaiMode.Cab) {
    if (open < 0 && done < 0) return;
    // The short cut: she appears at the cab door climbing down.
    b.x = cab.x;
    b.z = cab.z;
    baiMode(world, b, BaiMode.Climb);
    return;
  }
  if (b.mode === BaiMode.Climb) {
    if (world.frame - b.since < BAI_CLIMB) return;
    if (open < 0 && done < 0 && b.x === cab.x && b.z === cab.z) {
      baiMode(world, b, BaiMode.Cab);
      return;
    }
    baiMode(world, b, BaiMode.Walk);
  }
  if (done >= 0) {
    baiMode(world, b, BaiMode.Cheer);
    return;
  }
  if (
    world.bodies.some(
      (e) =>
        e.team === 'enemy' &&
        !e.ko &&
        Math.abs(e.x - b.x) <= fx(BAI_SHELTER) &&
        Math.abs(e.z - b.z) <= fx(200),
    )
  ) {
    baiMode(world, b, BaiMode.Shelter);
    return;
  }
  // Walk to the goal, then stand (or work beside the hero).
  const dx = Math.max(-BAI_SPEED, Math.min(BAI_SPEED, goal.x - b.x));
  const dz = Math.max(-BAI_SPEED, Math.min(BAI_SPEED, goal.z - b.z));
  if (dx !== 0 || dz !== 0) {
    b.x += dx;
    b.z += dz;
    if (dx !== 0) b.facing = dx > 0 ? 1 : -1;
    baiMode(world, b, BaiMode.Walk);
    return;
  }
  if (open < 0) {
    // Back at the cab with nothing left to mend: she climbs in.
    baiMode(world, b, BaiMode.Climb);
    if (world.frame - b.since >= BAI_CLIMB) baiMode(world, b, BaiMode.Cab);
    return;
  }
  b.facing = -1;
  baiMode(world, b, working ? BaiMode.Work : BaiMode.Stand);
}

// --- bikes across mounted sections (§10.1, §10.4) --------------------------------------------

/**
 * The bike record when a mounted section ends: a hero still riding (or dismounted at the
 * corridor's end) parks a bike with its exact Stability, staged at the next secure anchor; a
 * hero on foot after zero Stability has lost it for the run. A bike already lost stays lost.
 */
export function bikeRecord(world: World, before: readonly BikeRec[] = []): BikeRec[] {
  const p = world.pursuit;
  if (!p) return [...before];
  const out: BikeRec[] = [];
  for (const r of p.riders) {
    const was = before[r.slot];
    const lost =
      (was && !was.available) || r.state === 6 /* RiderState.OnFoot */ || r.stability <= 0;
    out[r.slot] = lost
      ? { available: false, stability: 0, parkedAt: -1 }
      : { available: true, stability: r.stability, parkedAt: 0 };
  }
  for (let i = 0; i < out.length; i += 1)
    out[i] ??= before[i] ?? { available: true, stability: 0, parkedAt: -1 };
  return out;
}

/**
 * The next mounted section starts from the record: each hero's bike returns with its exact
 * Stability, and a hero whose bike was lost rides on foot (the on-foot fallback).
 */
export function applyBikes(world: World, bikes: readonly BikeRec[]): void {
  const p = world.pursuit;
  if (!p) return;
  world.m34 ??= newM34();
  world.m34.bikes = bikes.map((b) => ({ ...b }));
  for (const r of p.riders) {
    const b = bikes[r.slot];
    if (!b) continue;
    if (!b.available) {
      r.state = 6; // RiderState.OnFoot: lost for the run, finishing on foot.
      r.stability = 0;
      r.since = world.frame;
    } else r.stability = b.stability;
    m34Log(world, M34Event.Bike, r.slot, b.available ? b.stability : -1);
  }
}

// --- forbidden uses (tests and the Lab) ------------------------------------------------------

/** Every forbidden use of an objective item is refused (eat, throw, swing, shield, pantry, fragment). */
export function refusesUse(def: number): boolean {
  const w = WEAPONS[def];
  return (
    !!w &&
    w.class === 'objective' &&
    !w.provision &&
    !w.melee &&
    w.guardCostPercent === 100 &&
    w.restrict.jump &&
    w.restrict.grab &&
    w.restrict.mount
  );
}

/** The case's ledger custody and seal (for the Lab and the renderer). */
export function caseState(
  world: World,
  ledger: number,
): { custody: number; seal: number; locked: boolean } | null {
  const c = world.m34?.ledger.cases[ledger];
  return c ? { custody: c.custody, seal: c.seal, locked: c.locked } : null;
}

export { Seal };
