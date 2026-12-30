/**
 * M40b Stage 8 *Fight for Peace*: civilians, Employee Services and the support network in the
 * Combat Lab (plan docs/superpowers/plans/2026-12-29-m40b-stage8-civilians-services-and-support.md;
 * spec §5, §6, §11, §12, §15, §20; review 34 checks 3, 7, 8, 9). The room's M40a record lives in
 * `world.m40` and changes only through `writePk` (`applyPk`, each change by its listed source).
 * Generic and data-driven (an arena's `peace`), proved with Lab stand-ins of the Compact force
 * (the `formguard`, `batonint` and `sysjammer` kits) before M40d gives them their own sheets:
 *
 * - **Open the Forum Doors** (§5): a hero authenticates the intervention order at its stand; the
 *   Council's marker then shows over every marked hostile, and ordinary Forum security (never a
 *   body, never counted) withdraws, surrenders or assists by its authored answer; an assisting
 *   guard holds its exit open, and a hero releases the others by hand.
 * - **Cohorts** (§5, §6): `Sheltered → Routes Open → Evacuating → Council Safe` through `applyPk`.
 *   A hero opens the routes at the control (the employee cohort's three safe partitions restored
 *   first); the Council calls the people out (`evacuate`) and walks them along the authored route
 *   of their condition to the handoff (`council-safe`). Each listed hostile action is a warned
 *   channel at its site (a route-control pylon; the Isolation Lock; the Emergency Re-seal, which
 *   closes one restored partition again): any hit stops it and writes nothing; completed, it
 *   writes `cohort-action` once and the people take the alternate route, then the slower
 *   extraction. People have no Health, body, grab or shield. Solo one channel, co-op two
 *   staggered on different sites; nothing off screen and nothing while a restraint runs.
 * - **Exit indicators** (§5): a Systems Jammer's warned jam darkens one indicator; with both dark
 *   the walking people wait until a hero relights one. Tactical pressure only: nothing is written
 *   to the record (review 34 check 3).
 * - **Wenshou** (§11, reading c): Interact at the marked point chooses one effect of the room's
 *   allocation (Mobile Cover, Objective Interference, Evacuation Guidance, Recovery Relay); a
 *   Compact member in its way on the approach disrupts it (the first retracts it for a cooldown
 *   and one retry, the second consumes it). Active: a non-damaging cover panel; a pause (never a
 *   cancel) of one hostile channel; one current hostile channel's interruption window extended
 *   (nothing opened or moved); one hero-performed protected interaction shortened (never
 *   completed for the hero). A Systems Jammer's warned suppression ends the active effect only.
 * - **Property** (§12): every authored object's cluster is on one property ledger or `exempt`
 *   (the loader checks it); a hero's first damage to a protected cluster writes `property` once.
 *   Medical, access and emergency assets are solid scenery, never objects or items.
 * - **Care Must Continue** (§15): access (Accepted at the wing door), the bounded clear, three care
 *   zones, the care group's evacuation and the heroes' rejoin, each a `branch-step`; declined at
 *   its point (`branch-skip`) from None or Accepted. Medical assets stay protected.
 * - **Custody**: a Compact member seated in group custody writes `custody`; one who flees to the
 *   room's edge writes `fled` (lesson AT6).
 */
import { fx } from '../math/fixed';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { ActionBit, DirBit } from '../input/bits';
import { type Fighter, type FrameInput, MoveState, type World } from '../world/types';
import type { EnemyProfile, FloorPointDef, PeaceCohortDef, PeaceRoomDef } from '../combat/types';
import { ENEMY_VARIANTS } from '../combat/heroes.gen';
import { ENEMIES } from '../combat/roster';
import { nonCombatant } from '../combat/damage';
import { inReaction } from '../combat/reactions';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { onScreen } from '../enemies/director';
import {
  PK_DATA,
  PK_EFFECTS,
  PkCohortState,
  PkCondition,
  type PkEffect,
  type PkRecord,
  PkRobotState,
  copyPkRecord,
  pkBranchDone,
  pkCohortCondition,
} from '../objectives/intervention';
import { CustodyState, custodyRecord, restraining } from './m33state';
import {
  CareMode,
  CohortMode,
  M40Event,
  type M40State,
  PK_REFUSALS,
  PkAnswer,
  PkHold,
  type PkJobRec,
  PkJob,
  PkWenshouMode,
  SecurityMode,
  type CohortRec,
  idlePkHold,
  m40Log,
  newM40,
  writePk,
} from './m40state';
import {
  PK_DAMON_HALF_D,
  PK_DAMON_HALF_W,
  PK8C,
  PK_PRESSURE_C,
  PK_RELAYED_C,
  m40cComplete,
  m40cHoldHere,
  m40cHoldValid,
  m40cHoldsResult,
  m40cJobDone,
  m40cJobStopped,
  m40cJobValid,
  m40cNeed,
  m40cOffer,
  m40cSolids,
  m40cSpot,
  m40cTell,
  newM40c,
  setM40cStanding,
  stepM40c,
} from './m40c';
import {
  PK8D,
  PK_PRESSURE_D,
  PK_RELAYED_D,
  m40dCollide,
  m40dComplete,
  m40dHoldHere,
  m40dHoldValid,
  m40dHoldsResult,
  m40dJobDone,
  m40dJobStopped,
  m40dJobValid,
  m40dNeed,
  m40dOffer,
  m40dSolids,
  m40dSpot,
  m40dTell,
  newM40d,
  setM40dStanding,
  stepM40d,
} from './m40d';
import {
  PK_RELAYED_E,
  m40eComplete,
  m40eHoldHere,
  m40eHoldValid,
  m40eHoldsResult,
  m40eHooks,
  m40eNeed,
  m40eSolids,
  m40eWaveHeld,
  newM40e,
  setM40eStanding,
  stepM40e,
} from './m40e';

/** M40b candidates (frames at 60 Hz, px). Combat Lab numbers; M40f may move them to data. */
export const PK8 = {
  /** Hero holds. */
  order: 90,
  release: 60,
  routes: 60,
  partition: 72,
  indicator: 48,
  accept: 30,
  decline: 30,
  care: 90,
  /** A hero this close (x, z) to a stand, control, site or marked point can work it. */
  reachX: 100,
  reachZ: 60,
  /** Routes Open: the Council calls the people out after this long (`evacuate`). */
  called: 60,
  /** A cohort's pace (px per frame) on its Secure and Delayed routes, and the slower extraction. */
  walk: 2.4,
  slower: 1.5,
  /** A standing Compact member this close (x, z) holds the walking people where they are. */
  holdX: 260,
  holdZ: 200,
  /** The moment the people stand while their route changes. */
  reroute: 60,
  /** After a stopped action, its site waits this long before the next attempt. */
  retry: 240,
  /** The Systems Jammer's jam (tell) and the wait after a stopped or relit one. */
  jamTell: 200,
  jamRetry: 420,
  /** The Systems Jammer's suppression of Wenshou's active effect (tell). */
  suppressTell: 180,
  /** Co-op: the second channel's warning starts at least this long after the first. */
  spacing: 90,
  /** Nothing before this many frames into the room. */
  firstJob: 240,
  /** Wenshou: speed (px per frame), the shortest approach, each effect's length, the cooldown. */
  robotSpeed: 5,
  approachMin: 90,
  cover: 600,
  interference: 480,
  guidance: 480,
  relay: 600,
  cooldown: 360,
  /** Evacuation Guidance: frames added to one current hostile channel's window. */
  guidanceExtra: 240,
  /** Recovery Relay: the share (thirds) of a hero's interaction it takes off. */
  relayThirds: 1,
  /** A Compact member this close (x, z) to Wenshou on its approach disrupts it. */
  disruptX: 140,
  disruptZ: 60,
  /** A Systems Jammer works the suppression this far from Wenshou. */
  suppressReach: 170,
  /** Ordinary Forum security's pace, and the care group's (the wheelchair) (px per frame). */
  securityWalk: 2.2,
  careWalk: 1.5,
  /** A hero this close (x) to the wing's exit rejoins the route. */
  rejoinReach: 160,
  /** A fleeing Compact member this close to the room's edge has fled (`fled`, lesson AT6). */
  fledEdge: 60,
} as const;

/** The Compact force by kit id (the record's sources). */
export const PK_ROLES = [
  'formguard',
  'batonint',
  'shieldctl',
  'sysjammer',
  'vectorlt',
  'cmdanchor',
  'cmdstriker',
] as const;
/** The id of the cover panel Wenshou raises in a Stage 8 room (a surface). */
export const PK_WENSHOU_COVER_ID = 0x4000;
/** The roles the record lets complete a cohort's hostile action. */
const ACTION_ROLES: readonly string[] = PK_DATA.authority['cohort-action'] ?? [];
const SUPPRESS_ROLES: readonly string[] = (PK_DATA.authority['robot-suppress'] ?? []).filter(
  (r) => r !== 'rhea',
);

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The room's Intervention part (or undefined). */
export function peaceOf(world: World): PeaceRoomDef | undefined {
  return arenaOf(world)?.peace;
}

/** Does the room keep the Intervention record (then the world gets its `m40` state)? */
export function usesM40(world: World): boolean {
  return !!peaceOf(world);
}

/** The Stage 8 role of a fighter by its kit (variants share it), '' for anyone else. */
export function pkRole(f: Fighter): string {
  if (f.team !== 'enemy') return '';
  const id = ENEMIES[f.hero]?.id ?? '';
  return PK_ROLES.find((k) => k === id || (ENEMY_VARIANTS[k] ?? []).some(([v]) => v === id)) ?? '';
}

// --- setup -------------------------------------------------------------------------------------

/** The record a Lab room starts from, built the way the ladder writes it (through `applyPk`). */
export function pkPreset(v: PeaceRoomDef): PkRecord {
  const w = { m40: newM40() } as unknown as World;
  for (const c of v.preset.cohorts)
    for (const action of c.actions)
      writePk(w, { kind: 'cohort-action', cohort: c.cohort, action }, 'formguard');
  // M40c: tokens spent and Custody Incident Ledger entries made before the room.
  for (const token of v.preset.tokens)
    writePk(w, { kind: 'token-spend', token }, PK_DATA.tokens[token]!.sources.at(-1)!);
  for (const entry of v.preset.custody)
    writePk(w, { kind: 'custody-entry', entry }, PK_DATA.custody[entry]!.source);
  // M40d: route seals completed in the Yard, then Hub gates won (a gate locks the route).
  for (const seal of v.preset.seals) writePk(w, { kind: 'seal', seal }, 'formguard');
  for (const gate of v.preset.gates) writePk(w, { kind: 'gate', gate }, 'hero');
  // M40e: leaders already in live custody (in custody order).
  for (const leader of v.preset.leaders) writePk(w, { kind: 'capture', leader }, 'canon');
  return w.m40!.record;
}

/** The route index a cohort's condition gives (0 Secure, 1 Delayed, 2 Emergency Assisted). */
function routeOf(rec: PkRecord, c: PeaceCohortDef): number {
  return pkCohortCondition(rec.cohorts[c.cohort]!);
}

function cohortAt(c: PeaceCohortDef, rec: PkRecord, start: number, frame: number): CohortRec {
  const r = rec.cohorts[c.cohort]!;
  const route = routeOf(rec, c);
  const safe = r.state === PkCohortState.CouncilSafe;
  const end = c.routes[route]!.at(-1)!;
  return {
    x: fx(safe ? end.x : c.x),
    z: fx(safe ? end.z : c.z),
    mode: safe ? CohortMode.Safe : CohortMode.Sheltered,
    route,
    point: safe ? c.routes[route]!.length : 0,
    since: frame,
    facing: 1,
    partitions: c.partitions.map(() => false),
    indicators: c.indicators.map(() => true),
    actionAt: c.actions.map((a) => start + Math.max(a.start, PK8.firstJob)),
    jamAt: c.indicators.map(() => start + PK8.firstJob),
  };
}

/** Arena setup: the record (the room's preset, or a run's record) and the floor. */
export function setupM40(world: World, record?: PkRecord): void {
  const v = peaceOf(world);
  if (!v) return;
  const s = newM40(record ? copyPkRecord(record) : pkPreset(v));
  world.m40 = s;
  const start = world.encounter?.start ?? world.frame;
  s.pressureAt = start + PK8.firstJob;
  s.exits = v.exits.map(() => false);
  s.security = v.security.map((g) => ({
    x: fx(g.x),
    z: fx(g.z),
    mode: SecurityMode.Post,
    since: world.frame,
    facing: g.to.x >= g.x ? 1 : -1,
  }));
  s.cohorts = v.cohorts.map((c) => cohortAt(c, s.record, start, world.frame));
  s.wenshou = v.wenshou
    ? {
        x: fx(v.wenshou.dock.x),
        z: fx(v.wenshou.dock.z),
        mode: PkWenshouMode.Docked,
        since: world.frame,
        readyAt: 0,
        cover: 0,
        held: 0,
        relay: 0,
        facing: v.wenshou.station.x >= v.wenshou.dock.x ? 1 : -1,
      }
    : null;
  s.care = v.care
    ? {
        open: false,
        zones: v.care.zones.map(() => false),
        x: fx(v.care.group.x),
        z: fx(v.care.group.z),
        mode: CareMode.Waiting,
        point: 0,
        since: world.frame,
        facing: 1,
      }
    : null;
  // M40c: the archive, the Data Spine, the vault and Damon.
  s.c = newM40c(v, start, world.frame);
  // M40d: the caps' reserves (every Stage 8 room), the yard, the link, the route, the escort.
  s.d = newM40d(s, v, start);
  // M40e: the command floor, the withdrawal, Han and Rhea (only in rooms that have them).
  s.e = newM40e(v, start, world.frame);
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame: holds, custody counts, property, security, people, jobs, Wenshou, the branch. */
export function stepM40(world: World): void {
  const s = world.m40;
  if (!s) return;
  const v = peaceOf(world)!;
  for (const f of world.bodies)
    if (f.team === 'hero' && s.hold[f.slot]?.kind && f.state !== MoveState.Channel)
      s.hold[f.slot] = idlePkHold();
  countHostiles(world, s);
  stepProperty(world, s, v);
  stepSecurity(world, s, v);
  stepCohorts(world, s, v);
  stepJobs(world, s, v);
  offerJobs(world, s, v);
  stepWenshou(world, s, v);
  stepCare(world, s, v);
  stepM40c(world, s, v, pkProtected(world));
  stepM40d(world, s, v, pkProtected(world));
  stepM40e(world, s, v, pkProtected(world));
}

/** Wenshou's footprint (half width, half depth, px), and a protected asset's. */
const WENSHOU_HALF_W = 90;
const WENSHOU_HALF_D = 22;
const ASSET_HALF_W = 70;
const ASSET_HALF_D = 16;

function pushFrom(f: Fighter, x: number, z: number, halfW: number, halfD: number): void {
  const hw = BODY_HALF_W + fx(halfW);
  const hd = BODY_HALF_D + fx(halfD);
  const dx = f.x - x;
  const dz = f.z - z;
  const px = hw - Math.abs(dx);
  const pz = hd - Math.abs(dz);
  if (px <= 0 || pz <= 0) return;
  if (px < pz * 2) f.x += dx >= 0 ? px : -px;
  else f.z += dz >= 0 ? pz : -pz;
}

/**
 * Playtest M40b (Guo 2026-12-29): a door, safe partition, cabinet or other object that stands on
 * the back wall is solid from the wall to its front face, so nobody walks behind it or into it,
 * straight or diagonally. A body inside is pushed out the shortest way: left, right or forward,
 * never further back (lesson AZ1).
 */
function wallFrom(world: World, f: Fighter, x: number, front: number, halfW: number): void {
  const hw = BODY_HALF_W + fx(halfW);
  const edge = fx(front) + BODY_HALF_D;
  const dx = f.x - x;
  const px = hw - Math.abs(dx);
  const pz = edge - f.z;
  if (px <= 0 || pz <= 0 || f.z < world.bounds.minZ - fx(40)) return;
  // M40e playtest (Guo 2026-12-30: "enemy blocked by device"): a hostile walking along the back
  // wall slides out in front of a back-wall piece instead of stopping at its side.
  if (px < pz && f.team !== 'enemy') f.x += dx >= 0 ? px : -px;
  else f.z += pz;
}

/** Back-wall objects stand within this depth of the walkable band's back edge. */
const WALL_REACH = 110;
/** Half widths of the drawn back-wall pieces: a Forum exit door, a safe partition, the care door. */
const EXIT_HALF_W = 195;
const PARTITION_HALF_W = 185;
const DOOR_HALF_W = 120;
/** How far in front of its floor point a back-wall piece's face stands. */
const WALL_FACE = 20;

/** The room's back-wall solids (x, front face z, half width), in pixels. */
function wallSolids(world: World, v: PeaceRoomDef): [number, number, number][] {
  const out: [number, number, number][] = [];
  const back = world.bounds.minZ / 256 + WALL_REACH;
  for (const e of v.exits) out.push([e.x, e.z + WALL_FACE, EXIT_HALF_W]);
  for (const c of v.cohorts)
    for (const p of c.partitions) out.push([p.x, p.z + WALL_FACE, PARTITION_HALF_W]);
  if (v.care) out.push([v.care.door.x, v.care.door.z + WALL_FACE, DOOR_HALF_W]);
  for (const a of v.assets) if (a.z <= back) out.push([a.x, a.z + ASSET_HALF_D, ASSET_HALF_W]);
  for (const b of ARENAS[world.encounter?.arena ?? -1]?.scenery?.breakables ?? [])
    if (b.z - b.hd <= back) out.push([b.x, b.z + b.hd, b.hw]);
  // M40c: the archive groups, nodes, panels, terminals, keys, folios, controls and the suite door.
  for (const [x, z, hw] of m40cSolids(v)) if (z <= back) out.push([x, z + WALL_FACE, hw]);
  // M40d: the command platforms, the seal boxes, the override cabinet and the credentials case.
  for (const [x, z, hw] of m40dSolids(v)) if (z <= back) out.push([x, z + WALL_FACE, hw]);
  // M40e: the command controls, the exits, the record cabinets and the transport controls.
  for (const [x, z, hw] of m40eSolids(v)) if (z <= back) out.push([x, z + WALL_FACE, hw]);
  return out;
}

/** Wenshou, the protected assets and the back-wall pieces are solid (lesson AW9). */
export function m40Collide(world: World): void {
  const s = world.m40;
  const v = peaceOf(world);
  if (!s || !v) return;
  const w = s.wenshou;
  const walls = wallSolids(world, v);
  const back = world.bounds.minZ / 256 + WALL_REACH;
  const solidsC = [...m40cSolids(v), ...m40dSolids(v), ...m40eSolids(v)];
  for (const f of [...world.bodies].sort((a, b) => a.id - b.id)) {
    if (f.id === PK_WENSHOU_COVER_ID || f.y > 0) continue;
    // Guo 2026-12-29 (M40d playtest: "the flee of the enemies are blocked by the devices"): a
    // fleeing member slips past the room's devices, doors, vehicles and Wenshou on his way out.
    if (f.state === MoveState.Flee) continue;
    for (const [x, front, hw] of walls) wallFrom(world, f, fx(x), front, hw);
    for (const a of v.assets)
      if (a.z > back) pushFrom(f, fx(a.x), fx(a.z), ASSET_HALF_W, ASSET_HALF_D);
    for (const [x, z, hw] of solidsC) if (z > back) pushFrom(f, fx(x), fx(z), hw, ASSET_HALF_D);
    if (w) pushFrom(f, w.x, w.z, WENSHOU_HALF_W, WENSHOU_HALF_D);
    // M40c: Damon at his console is never a body, but nobody walks through him.
    const d = s.c?.damon;
    if (d) pushFrom(f, d.x, d.z, PK_DAMON_HALF_W, PK_DAMON_HALF_D);
    // M40d: the escort vehicle and the barrier.
    m40dCollide(world, f);
  }
}

/** A hostile still in the fight (standing, not surrendered, fleeing, seated or a story body). */
function standing(world: World, f: Fighter): boolean {
  if (f.team !== 'enemy' || f.ko || nonCombatant(f)) return false;
  if (f.state === MoveState.Surrender || f.state === MoveState.Flee) return false;
  const c = custodyRecord(world, f.id);
  return !c || c.state === CustodyState.Combatant;
}
setM40cStanding(standing);
setM40dStanding(standing);
setM40eStanding(standing);

const atEdge = (world: World, f: Fighter) =>
  f.x <= world.bounds.minX + fx(PK8.fledEdge) || f.x >= world.bounds.maxX - fx(PK8.fledEdge);

/** Each Compact member counted once: seated in custody (`custody`) or fled (`fled`). */
function countHostiles(world: World, s: M40State): void {
  for (const f of world.bodies) {
    if (f.team !== 'enemy' || profileOf(f)?.noncombatant || s.hostiles.includes(f.id)) continue;
    if (world.encounter?.boss?.id === f.id) continue;
    const c = custodyRecord(world, f.id);
    const gaveUp = !c && f.state === MoveState.Surrender && !f.ko && !!profileOf(f)?.custody;
    if ((c && c.state === CustodyState.GroupSeated) || gaveUp) {
      s.hostiles.push(f.id);
      writePk(world, { kind: 'custody' }, 'hero');
    } else if (f.state === MoveState.Flee && atEdge(world, f)) {
      s.hostiles.push(f.id);
      writePk(world, { kind: 'fled' }, 'canon');
    }
  }
}

/** A hero's first damage to a protected cluster writes its property ledger once (§12). */
function stepProperty(world: World, s: M40State, v: PeaceRoomDef): void {
  for (const inc of world.shared?.incidents ?? []) {
    if (s.counted.includes(inc.cluster)) continue;
    const p = v.property.find((x) => x.cluster === inc.cluster);
    if (!p) continue;
    s.counted.push(inc.cluster);
    writePk(world, { kind: 'property', ledger: p.ledger }, 'hero');
  }
}

// --- Open the Forum Doors (§5) -----------------------------------------------------------------

/** The order is authenticated: marked hostiles, and every guard answers and walks to its spot. */
function authenticate(world: World, s: M40State): void {
  s.ordered = true;
  for (const g of s.security) {
    g.mode = SecurityMode.Going;
    g.since = world.frame;
  }
  m40Log(world, M40Event.Authenticated, s.security.length);
}

/** Does the Council's marker show over marked hostiles (always, or once the order came)? */
export function pkMarked(world: World): boolean {
  const v = peaceOf(world);
  return !!v && (!v.order || !!world.m40?.ordered);
}

function stepSecurity(world: World, s: M40State, v: PeaceRoomDef): void {
  s.security.forEach((g, i) => {
    if (g.mode !== SecurityMode.Going) return;
    const d = v.security[i]!;
    const sp = Math.trunc(fx(PK8.securityWalk));
    const tx = fx(d.to.x);
    const tz = fx(d.to.z);
    const dx = Math.max(-sp, Math.min(sp, tx - g.x));
    const dz = Math.max(-sp, Math.min(sp, tz - g.z));
    g.x += dx;
    g.z += dz;
    if (dx !== 0) g.facing = dx > 0 ? 1 : -1;
    if (g.x !== tx || g.z !== tz) return;
    g.since = world.frame;
    g.mode =
      d.answer === PkAnswer.Surrender
        ? SecurityMode.Surrendered
        : d.answer === PkAnswer.Assist
          ? SecurityMode.Assisting
          : SecurityMode.Withdrawn;
    if (d.answer === PkAnswer.Assist && d.exit >= 0 && !s.exits[d.exit]) {
      s.exits[d.exit] = true;
      m40Log(world, M40Event.Released, d.exit);
    }
  });
}

// --- cohorts (§5, §6) --------------------------------------------------------------------------

/** May the routes of room cohort `i` open now (the order came, its partitions are restored)? */
export function routesReady(world: World, i: number): boolean {
  const s = world.m40;
  const v = peaceOf(world);
  if (!s || !v) return false;
  if (v.order && !s.ordered) return false;
  return s.cohorts[i]!.partitions.every(Boolean);
}

/** Both of a cohort's exit indicators are dark (the walking people wait; never a record change). */
export function indicatorsDark(c: CohortRec): boolean {
  return c.indicators.length > 0 && c.indicators.every((x) => !x);
}

function nearestPoint(route: readonly FloorPointDef[], x: number, z: number): number {
  let best = 0;
  let d = Infinity;
  route.forEach((p, i) => {
    const e = Math.abs(fx(p.x) - x) + Math.abs(fx(p.z) - z);
    if (e < d) {
      d = e;
      best = i;
    }
  });
  return best;
}

function stepCohorts(world: World, s: M40State, v: PeaceRoomDef): void {
  s.cohorts.forEach((c, i) => {
    const def = v.cohorts[i]!;
    const route = routeOf(s.record, def);
    switch (c.mode) {
      case CohortMode.Safe:
        return;
      case CohortMode.Sheltered:
        c.route = route;
        return;
      case CohortMode.Called:
        c.route = route;
        if (world.frame - c.since < PK8.called) return;
        if (writePk(world, { kind: 'evacuate', cohort: def.cohort }, 'canon') !== null) return;
        c.mode = CohortMode.Walking;
        c.point = 0;
        c.since = world.frame;
        return;
      case CohortMode.Rerouting: {
        if (world.frame - c.since < PK8.reroute) return;
        const r = def.routes[route]!;
        c.route = route;
        c.point = nearestPoint(r, c.x, c.z);
        c.mode = CohortMode.Walking;
        c.since = world.frame;
        return;
      }
      default:
        break;
    }
    if (c.route !== route) {
      c.mode = CohortMode.Rerouting;
      c.since = world.frame;
      m40Log(world, M40Event.Rerouted, def.cohort, route);
      return;
    }
    // Tactical pressure only (review 34 check 3): both indicators dark, the people wait.
    if (indicatorsDark(c)) {
      if (s.log.kind !== M40Event.Held || s.log.a !== def.cohort)
        m40Log(world, M40Event.Held, def.cohort);
      return;
    }
    const blocked = world.bodies.some(
      (b) =>
        standing(world, b) &&
        Math.abs(b.x - c.x) <= fx(PK8.holdX) &&
        Math.abs(b.z - c.z) <= fx(PK8.holdZ),
    );
    if (blocked) return;
    const pts = def.routes[c.route]!;
    const p = pts[c.point];
    if (!p) {
      if (writePk(world, { kind: 'council-safe', cohort: def.cohort }, 'canon') === null) {
        c.mode = CohortMode.Safe;
        c.since = world.frame;
      }
      return;
    }
    const speed = Math.trunc(fx(c.route === PkCondition.EmergencyAssisted ? PK8.slower : PK8.walk));
    const dx = Math.max(-speed, Math.min(speed, fx(p.x) - c.x));
    const dz = Math.max(-speed, Math.min(speed, fx(p.z) - c.z));
    c.x += dx;
    c.z += dz;
    if (dx !== 0) c.facing = dx > 0 ? 1 : -1;
    if (c.x === fx(p.x) && c.z === fx(p.z)) c.point += 1;
  });
}

// --- heroes ------------------------------------------------------------------------------------

const near = (f: Fighter, p: FloorPointDef) =>
  Math.abs(fx(p.x) - f.x) <= fx(PK8.reachX) && Math.abs(fx(p.z) - f.z) <= fx(PK8.reachZ);

function enterChannel(f: Fighter, x: number): void {
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (x !== f.x) f.facing = x > f.x ? 1 : -1;
}

/** The hold Interact starts here, its target and the x it faces (or null). */
function holdHere(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  f: Fighter,
): { kind: number; target: number; x: number } | null {
  if (v.order && !s.ordered && near(f, v.order))
    return { kind: PkHold.Order, target: 0, x: fx(v.order.x) };
  if (s.ordered)
    for (let i = 0; i < v.exits.length; i += 1)
      if (!s.exits[i] && near(f, v.exits[i]!))
        return { kind: PkHold.Release, target: i, x: fx(v.exits[i]!.x) };
  for (let i = 0; i < v.cohorts.length; i += 1) {
    const def = v.cohorts[i]!;
    const c = s.cohorts[i]!;
    const safe = s.record.cohorts[def.cohort]!.state === PkCohortState.CouncilSafe;
    for (let k = 0; k < def.partitions.length; k += 1)
      if (!c.partitions[k] && near(f, def.partitions[k]!))
        return { kind: PkHold.Partition, target: i * 4 + k, x: fx(def.partitions[k]!.x) };
    for (let k = 0; k < def.indicators.length; k += 1)
      if (!safe && !c.indicators[k] && near(f, def.indicators[k]!))
        return { kind: PkHold.Indicator, target: i * 4 + k, x: fx(def.indicators[k]!.x) };
    if (c.mode === CohortMode.Sheltered && routesReady(world, i) && near(f, def.control)) {
      // A Compact member working the control's site keeps it until a hero stops him.
      return { kind: PkHold.Routes, target: i, x: fx(def.control.x) };
    }
  }
  // M40c: the archive, the spine, the vault and the suite.
  const c = m40cHoldHere(world, s, v, f, near);
  if (c) return c;
  // M40d: the command platforms, the seal boxes, the override and the credentials.
  const d = m40dHoldHere(s, v, f, near);
  if (d) return d;
  // M40e: the command controls and exits, the record cabinets, the transport controls.
  const e = m40eHoldHere(s, v, f, near);
  if (e) return e;
  const w = v.wenshou;
  if (w && s.wenshou && near(f, w.station))
    return { kind: PkHold.Choose, target: 0, x: fx(w.station.x) };
  const care = v.care;
  if (care && s.care) {
    const b = s.record.branches[0]!;
    const open = !b.skipped && !pkBranchDone(s.record, 0);
    if (open && b.step === 0 && near(f, care.door))
      return { kind: PkHold.Accept, target: 0, x: fx(care.door.x) };
    if (open && b.step <= 1 && near(f, care.skip))
      return { kind: PkHold.Decline, target: 0, x: fx(care.skip.x) };
    // Zones after the bounded clear (`cleared`, step 3), before `care-zones`.
    if (b.step === 3 && !b.skipped)
      for (let k = 0; k < care.zones.length; k += 1)
        if (!s.care.zones[k] && near(f, care.zones[k]!))
          return { kind: PkHold.Care, target: k, x: fx(care.zones[k]!.x) };
  }
  return null;
}

/** Is Wenshou free to take a request now? */
function wenshouFree(s: M40State, v: PeaceRoomDef, frame: number): boolean {
  const a = s.record.robot[v.wenshou!.robot]!;
  const free = a.state === PkRobotState.Available || a.state === PkRobotState.Retracted;
  return free && s.wenshou!.mode === PkWenshouMode.Docked && frame >= s.wenshou!.readyAt;
}

/** Someone else holds this target already (the first valid interaction wins, §16). */
function taken(s: M40State, f: Fighter, kind: number, target: number): boolean {
  return s.hold.some(
    (h, slot) =>
      slot !== f.slot && h.kind === kind && h.kind !== PkHold.Choose && h.target === target,
  );
}

/** Interact (neutral) beside a Stage 8 stand, control, site or point starts its hold. */
export function m40Interact(world: World, f: Fighter): boolean {
  const s = world.m40;
  const v = peaceOf(world);
  if (!s || !v || f.team !== 'hero' || f.ko) return false;
  const h = holdHere(world, s, v, f);
  if (!h) return false;
  if (h.kind === PkHold.Choose && !wenshouFree(s, v, world.frame)) {
    m40Log(world, M40Event.RobotRefused, PK_REFUSALS.indexOf('robot-state'), f.id);
    return true;
  }
  if (taken(s, f, h.kind, h.target)) {
    m40Log(world, M40Event.Busy, h.kind, f.id);
    return true;
  }
  s.hold[f.slot] = { kind: h.kind, target: h.target, progress: 0, since: world.frame, cut: 0 };
  enterChannel(f, h.x);
  return true;
}

/** The hold Interact would start for this hero where it stands (PkHold.None: nothing here). */
export function m40Hint(world: World, f: Fighter): number {
  const s = world.m40;
  const v = peaceOf(world);
  if (!s || !v || f.team !== 'hero' || f.ko) return PkHold.None;
  const h = holdHere(world, s, v, f);
  if (!h) return PkHold.None;
  if (h.kind === PkHold.Choose && !wenshouFree(s, v, world.frame)) return PkHold.None;
  return h.kind;
}

/** The hero's Channel belongs to a Stage 8 hold. */
export function m40Holding(world: World, f: Fighter): boolean {
  return (world.m40?.hold[f.slot]?.kind ?? PkHold.None) !== PkHold.None;
}

function stopHold(world: World, f: Fighter): void {
  world.m40!.hold[f.slot] = idlePkHold();
  if (f.state === MoveState.Channel) {
    f.state = MoveState.Idle;
    f.stateFrame = 0;
  }
}

/** Wenshou's effects this room's allocation may run (spec §11). */
export function pkWenshouEffects(v: PeaceRoomDef): readonly string[] {
  return v.wenshou ? PK_DATA.robot[v.wenshou.robot]!.effects : [];
}

/** The frames a hold needs before Recovery Relay (M40c: the room's state for the sealed suite). */
export function pkHoldNeed(kind: number, s?: M40State): number {
  switch (kind) {
    case PkHold.Order:
      return PK8.order;
    case PkHold.Release:
      return PK8.release;
    case PkHold.Routes:
      return PK8.routes;
    case PkHold.Partition:
      return PK8.partition;
    case PkHold.Indicator:
      return PK8.indicator;
    case PkHold.Accept:
      return PK8.accept;
    case PkHold.Decline:
      return PK8.decline;
    case PkHold.Care:
      return PK8.care;
    default:
      return m40cNeed(s, kind) || m40dNeed(kind) || m40eNeed(kind) || 1;
  }
}

/** Recovery Relay applies to these hero-performed protected interactions (§11). */
const RELAYED: readonly number[] = [
  PkHold.Order,
  PkHold.Release,
  PkHold.Routes,
  PkHold.Partition,
  PkHold.Indicator,
  PkHold.Care,
  ...PK_RELAYED_C,
  ...PK_RELAYED_D,
  ...PK_RELAYED_E,
];

/** One frame of a Stage 8 hold for the holding hero. */
export function stepM40Hold(world: World, f: Fighter, input: FrameInput): void {
  const s = world.m40!;
  const v = peaceOf(world)!;
  const h = s.hold[f.slot]!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  const held = (input.held & ActionBit.Interact) !== 0;
  const pressed = (input.pressed & ActionBit.Interact) !== 0 && world.frame > h.since;
  const cancel =
    (input.pressed & (ActionBit.Guard | ActionBit.Jump | ActionBit.Attack)) !== 0 ||
    (input.dirPressed & (DirBit.up | DirBit.down)) !== 0;
  if (h.kind === PkHold.Choose) {
    const effects = pkWenshouEffects(v);
    if (cancel) return stopHold(world, f);
    if (input.dirPressed & DirBit.left) h.target = (h.target + effects.length - 1) % effects.length;
    if (input.dirPressed & DirBit.right) h.target = (h.target + 1) % effects.length;
    if (!pressed) return;
    requestWenshou(world, s, v, effects[h.target] as PkEffect, f);
    return stopHold(world, f);
  }
  if (!held) return stopHold(world, f);
  if (!holdValid(world, s, v, h.kind, h.target)) return stopHold(world, f);
  h.progress += 1;
  if (h.progress < pkHoldNeed(h.kind, s) - h.cut) return;
  completeHold(world, s, v, h.kind, h.target);
  return stopHold(world, f);
}

/** Is the hold's target still waiting for it (another hero or an event may have done it)? */
function holdValid(world: World, s: M40State, v: PeaceRoomDef, kind: number, t: number): boolean {
  switch (kind) {
    case PkHold.Order:
      return !s.ordered;
    case PkHold.Release:
      return s.ordered && !s.exits[t];
    case PkHold.Routes:
      return s.cohorts[t]?.mode === CohortMode.Sheltered && routesReady(world, t);
    case PkHold.Partition:
      return s.cohorts[t >> 2]?.partitions[t & 3] === false;
    case PkHold.Indicator:
      return s.cohorts[t >> 2]?.indicators[t & 3] === false;
    case PkHold.Accept:
      return s.record.branches[0]!.step === 0 && !s.record.branches[0]!.skipped;
    case PkHold.Decline: {
      const b = s.record.branches[0]!;
      return !b.skipped && b.step <= 1;
    }
    case PkHold.Care:
      return !!s.care && !s.care.zones[t] && s.record.branches[0]!.step === 3;
    default:
      if (m40eNeed(kind) > 0) return m40eHoldValid(s, kind, t);
      return m40dNeed(kind) > 0 ? m40dHoldValid(s, kind, t) : m40cHoldValid(world, s, v, kind, t);
  }
}

function completeHold(world: World, s: M40State, v: PeaceRoomDef, kind: number, t: number): void {
  switch (kind) {
    case PkHold.Order:
      return authenticate(world, s);
    case PkHold.Release:
      s.exits[t] = true;
      m40Log(world, M40Event.Released, t);
      return;
    case PkHold.Routes: {
      const def = v.cohorts[t]!;
      if (writePk(world, { kind: 'routes-open', cohort: def.cohort }, 'hero') !== null) return;
      const c = s.cohorts[t]!;
      c.mode = CohortMode.Called;
      c.since = world.frame;
      return;
    }
    case PkHold.Partition:
      s.cohorts[t >> 2]!.partitions[t & 3] = true;
      m40Log(world, M40Event.Partition, t & 3, 1);
      return;
    case PkHold.Indicator: {
      const c = s.cohorts[t >> 2]!;
      c.indicators[t & 3] = true;
      c.jamAt[t & 3] = world.frame + PK8.jamRetry;
      m40Log(world, M40Event.Indicator, t & 3, 1);
      return;
    }
    case PkHold.Accept:
      // Accepted by the hero; the Council opens the wing (`access`).
      if (writePk(world, { kind: 'branch-step', branch: 0 }, 'hero') !== null) return;
      if (writePk(world, { kind: 'branch-step', branch: 0 }, 'canon') !== null) return;
      s.care!.open = true;
      m40Log(world, M40Event.Care, s.record.branches[0]!.step);
      return;
    case PkHold.Decline:
      if (writePk(world, { kind: 'branch-skip', branch: 0 }, 'hero') === null)
        m40Log(world, M40Event.Care, -1);
      return;
    case PkHold.Care: {
      const care = s.care!;
      care.zones[t] = true;
      if (!care.zones.every(Boolean)) return;
      if (writePk(world, { kind: 'branch-step', branch: 0 }, 'hero') !== null) return;
      care.mode = CareMode.Walking;
      care.since = world.frame;
      m40Log(world, M40Event.Care, s.record.branches[0]!.step);
      return;
    }
    default:
      if (m40eNeed(kind) > 0) return m40eComplete(world, s, kind, t);
      if (m40dNeed(kind) > 0) return m40dComplete(world, s, kind, t);
      return m40cComplete(world, s, v, kind, t);
  }
}

// --- Care Must Continue (§15) ------------------------------------------------------------------

function stepCare(world: World, s: M40State, v: PeaceRoomDef): void {
  const care = s.care;
  const def = v.care;
  if (!care || !def) return;
  const b = s.record.branches[0]!;
  if (b.skipped) return;
  const enc = world.encounter;
  const arena = arenaOf(world);
  // The bounded clear: every wave in and no Compact member standing.
  if (b.step === 2 && enc && arena && enc.wave >= arena.waves.length - 1) {
    if (
      !world.bodies.some((f) => standing(world, f)) &&
      writePk(world, { kind: 'branch-step', branch: 0 }, 'canon') === null
    )
      m40Log(world, M40Event.Care, s.record.branches[0]!.step);
    return;
  }
  if (care.mode === CareMode.Walking) {
    const p = def.route[care.point];
    if (!p) {
      if (writePk(world, { kind: 'branch-step', branch: 0 }, 'canon') === null) {
        care.mode = CareMode.Out;
        care.since = world.frame;
        m40Log(world, M40Event.Care, s.record.branches[0]!.step);
      }
      return;
    }
    const sp = Math.trunc(fx(PK8.careWalk));
    const dx = Math.max(-sp, Math.min(sp, fx(p.x) - care.x));
    const dz = Math.max(-sp, Math.min(sp, fx(p.z) - care.z));
    care.x += dx;
    care.z += dz;
    if (dx !== 0) care.facing = dx > 0 ? 1 : -1;
    if (care.x === fx(p.x) && care.z === fx(p.z)) care.point += 1;
    return;
  }
  // Rejoined: after the evacuation (step 5), a hero at the wing's exit.
  if (
    b.step === 5 &&
    livingHeroes(world).some((h) => Math.abs(h.x - fx(def.exit.x)) <= fx(PK8.rejoinReach))
  )
    if (writePk(world, { kind: 'branch-step', branch: 0 }, 'hero') === null)
      m40Log(world, M40Event.Care, s.record.branches[0]!.step);
}

/**
 * The room's result waits for its objectives: the order and every exit (Open the Forum Doors),
 * each cohort Council Safe, and *Care Must Continue* rejoined or declined.
 */
export function m40HoldsResult(world: World): boolean {
  const s = world.m40;
  const v = peaceOf(world);
  if (!s || !v) return false;
  if (v.order && (!s.ordered || s.exits.some((e) => !e))) return true;
  if (v.cohorts.some((c) => s.record.cohorts[c.cohort]!.state !== PkCohortState.CouncilSafe))
    return true;
  if (v.care) {
    const b = s.record.branches[0]!;
    if (!b.skipped && !pkBranchDone(s.record, 0)) return true;
  }
  return m40cHoldsResult(s, v) || m40dHoldsResult(s) || m40eHoldsResult(s, v);
}

/** M40e: the next wave is held (Rhea's wave waits for the withdrawal to be complete). */
export function m40WaveHeld(world: World, next: number): boolean {
  return !!world.m40 && m40eWaveHeld(world, next);
}

// --- the Compact force's jobs ------------------------------------------------------------------

/** The job this Compact member is doing, if any. */
export function pkJobOf(world: World, f: Fighter): PkJobRec | undefined {
  return world.m40?.jobs.find((j) => j.actor === f.id);
}

/** The protected interval: a restraint holds every job. */
export function pkProtected(world: World): boolean {
  return !!world.m40 && !!world.m33 && restraining(world);
}

const PRESSURE: readonly number[] = [PkJob.Action, PkJob.Jam, ...PK_PRESSURE_C, ...PK_PRESSURE_D];
const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

/** The frames a job's marked tell takes (Evacuation Guidance's extension included). */
export function pkJobTell(v: PeaceRoomDef, j: PkJobRec): number {
  const base =
    j.kind === PkJob.Action
      ? (v.cohorts[j.target >> 2]?.actions[j.target & 3]?.tell ?? 1)
      : j.kind === PkJob.Jam
        ? PK8.jamTell
        : j.kind === PkJob.Suppress
          ? PK8.suppressTell
          : m40cTell(v, j) || m40dTell(v, j);
  return base + j.extra;
}

/** Share (0–1000) of a job's tell done (the HUD and the marked warning). */
export function pkJobProgress(world: World, j: PkJobRec): number {
  const v = peaceOf(world);
  if (!v || !j.working) return 0;
  return Math.min(1000, Math.trunc((j.progress * 1000) / pkJobTell(v, j)));
}

function stopJob(world: World, s: M40State, j: PkJobRec): void {
  const c = s.cohorts[j.target >> 2];
  if (j.kind === PkJob.Action && c) c.actionAt[j.target & 3] = world.frame + PK8.retry;
  else if (j.kind === PkJob.Jam && c) c.jamAt[j.target & 3] = world.frame + PK8.jamRetry;
  else if (PK_PRESSURE_D.includes(j.kind)) m40dJobStopped(world, s, j);
  else m40cJobStopped(world, s, j);
  m40Log(world, M40Event.JobStopped, j.kind, j.actor);
}

/** Is the job's target still open (an action not done, a partition still restored, ...)? */
function jobValid(s: M40State, v: PeaceRoomDef, j: PkJobRec): boolean {
  if (j.kind === PkJob.Suppress) return s.wenshou?.mode === PkWenshouMode.Active;
  if (PK_PRESSURE_C.includes(j.kind)) return m40cJobValid(s, v, j);
  if (PK_PRESSURE_D.includes(j.kind)) return m40dJobValid(s, j);
  const def = v.cohorts[j.target >> 2];
  const c = s.cohorts[j.target >> 2];
  if (!def || !c) return false;
  const r = s.record.cohorts[def.cohort]!;
  if (r.state === PkCohortState.CouncilSafe) return false;
  if (j.kind === PkJob.Jam) return c.indicators[j.target & 3] === true;
  const k = j.target & 3;
  if (r.done & (1 << k)) return false;
  if (pkCohortCondition(r) >= PkCondition.EmergencyAssisted) return false;
  const p = def.actions[k]!.partition;
  return p < 0 || c.partitions[p] === true;
}

function stepJobs(world: World, s: M40State, v: PeaceRoomDef): void {
  const pause = pkProtected(world);
  const done: PkJobRec[] = [];
  s.jobs = s.jobs.filter((j) => {
    const f = world.bodies.find((b) => b.id === j.actor);
    const ok = !!f && standing(world, f) && WORKING.includes(f.state) && !inReaction(f);
    if (!ok) {
      stopJob(world, s, j);
      return false;
    }
    if (!jobValid(s, v, j)) {
      m40Log(world, M40Event.JobStopped, j.kind, j.actor);
      return false;
    }
    if (!j.working || pause || j.paused) return true;
    j.progress += 1;
    if (j.progress >= pkJobTell(v, j)) done.push(j);
    return true;
  });
  for (const j of done) {
    if (!s.jobs.includes(j)) continue;
    const f = world.bodies.find((b) => b.id === j.actor)!;
    s.jobs = s.jobs.filter((x) => x !== j);
    if (j.kind === PkJob.Suppress) {
      if (writePk(world, { kind: 'robot-suppress', robot: v.wenshou!.robot }, pkRole(f)) === null)
        endEffect(world, s);
      continue;
    }
    // M40c: an archive action, a deletion or the path cut (a special recovery stops every job).
    if (PK_PRESSURE_C.includes(j.kind)) {
      m40cJobDone(world, s, v, j, pkRole(f));
      continue;
    }
    // M40d: a route seal (`seal`, by its kit; refused once a gate locked the route).
    if (PK_PRESSURE_D.includes(j.kind)) {
      m40dJobDone(world, s, j, pkRole(f));
      continue;
    }
    const c = s.cohorts[j.target >> 2]!;
    const k = j.target & 3;
    if (j.kind === PkJob.Jam) {
      c.indicators[k] = false;
      c.jamAt[k] = world.frame + PK8.jamRetry;
      m40Log(world, M40Event.Indicator, k, 0);
      continue;
    }
    const def = v.cohorts[j.target >> 2]!;
    c.actionAt[k] = world.frame + PK8.retry;
    if (
      writePk(world, { kind: 'cohort-action', cohort: def.cohort, action: k }, pkRole(f)) !== null
    )
      continue;
    // The Emergency Re-seal closes its restored partition again (manual access stays).
    const p = def.actions[k]!.partition;
    if (p >= 0) {
      c.partitions[p] = false;
      m40Log(world, M40Event.Partition, p, 0);
    }
  }
}

/** May this Compact member take a job now (on screen, free, not doing anything else)? */
function free(world: World, f: Fighter): boolean {
  if (!standing(world, f) || !WORKING.includes(f.state) || f.threat !== 0) return false;
  if (world.encounter?.boss?.id === f.id || pkJobOf(world, f)) return false;
  return onScreen(world, f);
}

function nearestOf(
  world: World,
  roles: readonly string[],
  x: number,
  z: number,
): Fighter | undefined {
  let best: Fighter | undefined;
  let bd = Infinity;
  for (const f of world.bodies) {
    if (!roles.includes(pkRole(f)) || !free(world, f)) continue;
    const d = Math.abs(f.x - fx(x)) + Math.abs(f.z - fx(z));
    if (d < bd || (d === bd && best && f.id < best.id)) {
      bd = d;
      best = f;
    }
  }
  return best;
}

function addJob(world: World, s: M40State, f: Fighter, kind: number, target: number): void {
  s.jobs.push({ actor: f.id, kind, target, progress: 0, working: false, paused: false, extra: 0 });
  if (PRESSURE.includes(kind)) s.pressureAt = world.frame + PK8.spacing;
  m40Log(world, M40Event.JobStart, kind, f.id);
}

/** The view's x-range holds this fixed-point x (nothing off screen, §5). */
function inView(world: World, x: number): boolean {
  const enc = world.encounter;
  return !enc || (x >= enc.viewMin && x <= enc.viewMax);
}

function offerJobs(world: World, s: M40State, v: PeaceRoomDef): void {
  const enc = world.encounter;
  if (!enc || enc.wave < 0 || world.frame < enc.start + PK8.firstJob || pkProtected(world)) return;
  const heroes = livingHeroes(world);
  if (heroes.length === 0) return;
  const coop = heroes.length >= 2;
  const pressure = s.jobs.filter((j) => PRESSURE.includes(j.kind)).length;
  if (pressure < (coop ? 2 : 1) && world.frame >= s.pressureAt) {
    let offered = false;
    v.cohorts.forEach((def, i) => {
      const c = s.cohorts[i]!;
      const r = s.record.cohorts[def.cohort]!;
      if (offered || r.state === PkCohortState.CouncilSafe) return;
      if (pkCohortCondition(r) < PkCondition.EmergencyAssisted)
        def.actions.forEach((a, k) => {
          if (offered || world.frame < c.actionAt[k]! || r.done & (1 << k)) return;
          if (a.partition >= 0 && !c.partitions[a.partition]) return;
          if (s.jobs.some((j) => j.kind === PkJob.Action && j.target === i * 4 + k)) return;
          if (!inView(world, fx(a.x))) return;
          const f = nearestOf(world, ACTION_ROLES, a.x, a.z);
          if (!f) return;
          addJob(world, s, f, PkJob.Action, i * 4 + k);
          offered = true;
        });
      def.indicators.forEach((p, k) => {
        if (offered || !c.indicators[k] || world.frame < c.jamAt[k]!) return;
        if (s.jobs.some((j) => j.kind === PkJob.Jam && j.target === i * 4 + k)) return;
        if (!inView(world, fx(p.x))) return;
        const f = nearestOf(world, ['sysjammer'], p.x, p.z);
        if (!f) return;
        addJob(world, s, f, PkJob.Jam, i * 4 + k);
        offered = true;
      });
    });
    // M40c: the archive actions, the deletions and the path cut.
    if (!offered)
      offered = m40cOffer(
        world,
        s,
        v,
        (roles, x, z) => nearestOf(world, roles, x, z),
        (f, kind, target) => addJob(world, s, f, kind, target),
        (x) => inView(world, x),
      );
    // M40d: the route seals.
    if (!offered)
      m40dOffer(
        world,
        s,
        v,
        (roles, x, z) => nearestOf(world, roles, x, z),
        (f, kind, target) => addJob(world, s, f, kind, target),
        (x) => inView(world, x),
      );
  }
  // One specialist action at a time: the suppression of Wenshou's active effect.
  if (s.jobs.some((j) => j.kind === PkJob.Suppress)) return;
  if (s.wenshou?.mode === PkWenshouMode.Active) {
    const f = nearestOf(world, SUPPRESS_ROLES, s.wenshou.x / 256, s.wenshou.z / 256);
    if (f) addJob(world, s, f, PkJob.Suppress, -1);
  }
}

/** Where a job's actor works it. */
function spotOf(s: M40State, v: PeaceRoomDef, j: PkJobRec, f: Fighter) {
  if (j.kind === PkJob.Suppress) {
    const w = s.wenshou!;
    const side = f.x >= w.x ? 1 : -1;
    return { x: w.x + side * fx(PK8.suppressReach), z: w.z, face: w.x };
  }
  const c = m40cSpot(v, j);
  if (c) return { x: fx(c.x) + fx(40), z: fx(c.z) + fx(PK8C.front), face: fx(c.x) };
  const d = m40dSpot(v, j);
  if (d) return { x: fx(d.x) + fx(40), z: fx(d.z) + fx(PK8D.front), face: fx(d.x) };
  const def = v.cohorts[j.target >> 2]!;
  const p = j.kind === PkJob.Action ? def.actions[j.target & 3]! : def.indicators[j.target & 3]!;
  return { x: fx(p.x) + fx(40), z: fx(p.z) + fx(10), face: fx(p.x) };
}

/**
 * The enemy AI's hook: a Compact member with a job walks to its spot and stands working it (the
 * marked tell), facing the target. True while busy.
 */
export function stepPkJob(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const j = pkJobOf(world, f);
  if (!j) return false;
  const s = world.m40!;
  const v = peaceOf(world)!;
  f.threat = 0;
  const spot = spotOf(s, v, j, f);
  if (!j.working) {
    if (!walkTo(f, prof, spot.x, spot.z, fx(16), fx(12))) return true;
    j.working = true;
    j.progress = 0;
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  face(f, spot.face);
  return true;
}

// --- Wenshou (§11, reading c) ------------------------------------------------------------------

function requestWenshou(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  effect: PkEffect,
  f: Fighter,
): void {
  const no = writePk(world, { kind: 'robot-request', robot: v.wenshou!.robot, effect }, 'hero');
  if (no !== null) {
    m40Log(world, M40Event.RobotRefused, PK_REFUSALS.indexOf(no), f.id);
    return;
  }
  const w = s.wenshou!;
  w.mode = PkWenshouMode.Approach;
  w.since = world.frame;
  w.held = 0;
  w.relay = 0;
}

function dropCover(world: World, s: M40State): void {
  const w = s.wenshou;
  if (!w || w.cover === 0) return;
  const i = world.environment.surfaces.findIndex((x) => x.id === w.cover);
  if (i >= 0) world.environment.surfaces.splice(i, 1);
  w.cover = 0;
}

/** The effect stopped (its end or a suppression): cover down, pause over, back home. */
function endEffect(world: World, s: M40State): void {
  const w = s.wenshou!;
  dropCover(world, s);
  for (const j of s.jobs) j.paused = false;
  w.held = 0;
  w.relay = 0;
  w.mode = PkWenshouMode.Return;
  w.since = world.frame;
}

/** The effect the allocation runs now ('' before a request). */
export function pkEffectOf(s: M40State, v: PeaceRoomDef): string {
  const a = s.record.robot[v.wenshou!.robot]!;
  return a.effect >= 0 ? PK_EFFECTS[a.effect]! : '';
}

function effectFrames(effect: string): number {
  return effect === 'cover'
    ? PK8.cover
    : effect === 'interference'
      ? PK8.interference
      : effect === 'guidance'
        ? PK8.guidance
        : PK8.relay;
}

function moveToward(w: { x: number; z: number; facing: number }, x: number, z: number): boolean {
  const sp = fx(PK8.robotSpeed);
  const dx = Math.max(-sp, Math.min(sp, x - w.x));
  const dz = Math.max(-sp, Math.min(sp, z - w.z));
  w.x += dx;
  w.z += dz;
  if (dx !== 0) w.facing = dx > 0 ? 1 : -1;
  return w.x === x && w.z === z;
}

/** The working pressure job nearest to Wenshou (an action or a jam), or undefined. */
function nearestWorking(world: World, s: M40State): PkJobRec | undefined {
  const w = s.wenshou!;
  let best: PkJobRec | undefined;
  let bd = Infinity;
  for (const j of s.jobs) {
    if (!PRESSURE.includes(j.kind) || !j.working) continue;
    const f = world.bodies.find((b) => b.id === j.actor);
    if (!f) continue;
    const d = Math.abs(f.x - w.x) + Math.abs(f.z - w.z);
    if (d < bd || (d === bd && best && j.actor < best.actor)) {
      bd = d;
      best = j;
    }
  }
  return best;
}

function stepWenshou(world: World, s: M40State, v: PeaceRoomDef): void {
  const w = s.wenshou;
  const def = v.wenshou;
  if (!w || !def) return;
  const robot = def.robot;
  switch (w.mode) {
    case PkWenshouMode.Approach: {
      const by = world.bodies.find(
        (b) =>
          pkRole(b) !== '' &&
          standing(world, b) &&
          Math.abs(b.x - w.x) <= fx(PK8.disruptX) &&
          Math.abs(b.z - w.z) <= fx(PK8.disruptZ),
      );
      if (by && writePk(world, { kind: 'robot-disrupt', robot }, pkRole(by)) === null) {
        w.mode = PkWenshouMode.Return;
        w.since = world.frame;
        w.readyAt = world.frame + PK8.cooldown;
        return;
      }
      const arrived = moveToward(w, fx(def.station.x), fx(def.station.z));
      if (!arrived || world.frame - w.since < PK8.approachMin) return;
      if (writePk(world, { kind: 'robot-activate', robot }, 'canon') !== null) return;
      w.mode = PkWenshouMode.Active;
      w.since = world.frame;
      w.facing = def.station.x >= def.dock.x ? 1 : -1;
      const effect = pkEffectOf(s, v);
      if (effect === 'cover') {
        w.cover = PK_WENSHOU_COVER_ID;
        world.environment.surfaces.push({
          id: w.cover,
          x: fx(def.cover.x),
          z: fx(def.cover.z),
          hw: fx(def.cover.hw),
          hd: fx(def.cover.hd),
          h: fx(def.cover.h),
          cracked: false,
          impacts: 0,
        });
      } else if (effect === 'relay') w.relay = 1;
      return;
    }
    case PkWenshouMode.Active: {
      const effect = pkEffectOf(s, v);
      if (effect === 'interference' && w.held === 0) {
        // Pauses one hostile channel (never cancels it): the nearest working one, or the first
        // to start while the effect runs.
        const j = nearestWorking(world, s);
        if (j) {
          j.paused = true;
          w.held = j.actor;
          m40Log(world, M40Event.Paused, j.kind, j.actor);
        }
      } else if (effect === 'guidance' && w.held === 0) {
        // Extends one current interruption window (nothing is opened or moved).
        const j = nearestWorking(world, s);
        if (j) {
          j.extra += PK8.guidanceExtra;
          w.held = j.actor;
          m40Log(world, M40Event.Guided, PK8.guidanceExtra, j.actor);
        }
      } else if (effect === 'relay' && w.relay === 1) relayHold(world, s);
      if (world.frame - w.since < effectFrames(effect)) return;
      if (writePk(world, { kind: 'robot-end', robot }, 'canon') === null) endEffect(world, s);
      return;
    }
    case PkWenshouMode.Return: {
      if (!moveToward(w, fx(def.dock.x), fx(def.dock.z))) return;
      w.mode = PkWenshouMode.Docked;
      w.since = world.frame;
      w.facing = def.station.x >= def.dock.x ? 1 : -1;
      return;
    }
    default:
      return;
  }
}

/**
 * Recovery Relay: the first hero-performed protected interaction under way (lowest slot) needs a
 * third fewer frames, once. It never completes the interaction: the hero still holds at least one
 * more frame.
 */
function relayHold(world: World, s: M40State): void {
  for (let slot = 0; slot < s.hold.length; slot += 1) {
    const h = s.hold[slot]!;
    if (!RELAYED.includes(h.kind)) continue;
    const need = pkHoldNeed(h.kind, s);
    const cut = Math.min(Math.trunc((need * PK8.relayThirds) / 3), need - h.progress - 1);
    if (cut <= 0) continue;
    h.cut = cut;
    s.wenshou!.relay = 2;
    m40Log(world, M40Event.Relayed, cut, slot);
    return;
  }
}

m40eHooks.endEffect = (world) => {
  const s = world.m40;
  if (s?.wenshou?.mode === PkWenshouMode.Active) endEffect(world, s);
};
