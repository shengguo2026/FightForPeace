/**
 * M36c Stage 6 crew systems (plan docs/superpowers/plans/2026-12-16-m36c-stage6-crew-team-and-
 * robots.md, decisions 2 and 4–9; review 26 checks 8, 9, 10 and 12), generic and data-driven (a
 * district's `crew`):
 *
 * - **Formation safety** (§16): the active-hostile caps (solo 4/5/6/6/6, co-op 6/7/8/8/8 by
 *   difficulty); the lowest ids are active, the rest are reserves that may reposition but never
 *   attack, fire, channel or start an attack. At most two melee commitments on one solo hero and
 *   three on one co-op hero, and never two ranged aims on one hero (`crewVerdict`, read by the
 *   director).
 * - **Crew jobs**: every crew action that is not an attack is a visible, interruptible channel
 *   (a *job*): picking up or carrying a surveillance load, holding a cleared evacuation area
 *   (the emergency reroute), holding a civilian robot's route, the courier placing the jammer,
 *   and the specialists' actions. Solo runs one objective job (the M36b district channels
 *   count) and one specialist job at a time; co-op two of each. Nobody off screen, downed,
 *   reacting or in reserve is offered one.
 * - **The surveillance loads** (§14.1): Strikers (`carries: load`) pick a load up, walk its
 *   path to the extraction truck and secure it there; an interruption drops it at its fixed
 *   marker, where another carrier may resume it while hostiles remain. Once the last hostile is
 *   down the truck shows immobilized and a short custody confirmation recovers every carried,
 *   dropped or vehicle-secured load. Heroes never carry one (Interact says so).
 * - **The heavy gun** (§17.4): placed once; the interior boundary refuses a hero holding it and
 *   points to the disposal clamp (a hold that surrenders it with its ammunition).
 * - **Tieniu** (§13): Interact at a station requests its intervention; the technician confirms
 *   and the route preview draws before he drives (the station's approach frames); the record
 *   mirrors every step (`applyRobot`). See `robot.ts` for the station machine.
 * - ***Clear the Evacuation Line*** (§12.1) and ***Every Helping Hand*** (§12.2).
 * - **The courier at the Yard** (§10.1) and **the specialists** (§15.5, §15.6).
 */
import { fx } from '../math/fixed';
import {
  BreakState,
  type Fighter,
  type FrameInput,
  ItemState,
  MoveState,
  Threat,
  type World,
} from '../world/types';
import type { CrewDef, DistrictDef, EnemyProfile } from '../combat/types';
import { WEAPONS } from '../combat/armory';
import { claim, spawnItem } from '../combat/held';
import { nonCombatant } from '../combat/damage';
import { ENEMIES } from '../combat/roster';
import { custodyRecord } from '../shared/m33state';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { onScreen } from '../enemies/director';
import { isBoss } from '../enemies/boss';
import { Intervention } from '../world/stage';
import { ChannelPhase, objectiveDefs } from '../objectives/state';
import {
  LoadState,
  ROBOT_BAY,
  S6,
  applyLoad,
  applyRobot,
  applyS6Ledger,
} from '../objectives/s6ledger';
import { RobotState, type Station } from './state';
import { stationHooks } from './stationHooks';
import type { ByteWriter } from '../state/encode';
import { M36Event, type M36State, m36Log } from './m36state';
import type { AreaDef } from '../combat/types';

/** §16 active-hostile caps by difficulty (easy … ultimate), solo and co-op. */
export const CAPS: readonly (readonly number[])[] = [
  [4, 5, 6, 6, 6],
  [6, 7, 8, 8, 8],
];
/** §16: melee commitments allowed on one hero at once (solo, co-op). */
export const MELEE_ON_HERO = [2, 3] as const;
/** Frames a stopped job's target waits before it is offered again. */
export const JOB_COOLDOWN = 240;
/** Frames of the in-engine custody confirmation after the last hostile falls (§14.1). */
export const CONFIRM_FRAMES = 90;
/** A hero this close to a load (each axis) is told that heroes never carry one. */
const LOAD_REACH_X = fx(90);
const LOAD_REACH_Z = fx(50);
/** A hero this close to an Interact station (each axis) may request it. */
const STATION_REACH = fx(80);
/** Frames between two boundary refusals' captions. */
const REFUSE_GAP = 60;
/** A job's actor stands this close to its spot (each axis) to work it. */
const SPOT_X = fx(16);
const SPOT_Z = fx(10);

/** Crew job kinds. Numbers are encoded; never renumber. */
export const JobKind = {
  /** A Striker picks up (or resumes) a load (target: load slot). */
  Pickup: 1,
  /** A Striker carries a load along its path to the truck (target: load slot). */
  Carry: 2,
  /** A hostile holds a cleared evacuation area: the emergency reroute (target: area slot). */
  Reroute: 3,
  /** A hostile holds a civilian robot's route (target: robot slot). */
  Block: 4,
  /** The courier places the jammer. */
  Place: 5,
  /** The Recovery Specialist picks up one dropped firearm (target: item id). */
  Recover: 6,
  /** The Recovery Specialist restarts one broken override rig (target: device). */
  Restart: 7,
  /** The Systems Breacher takes one barrier or unused station (target: breach slot). */
  Breach: 8,
} as const;

const OBJECTIVE_JOBS: readonly number[] = [
  JobKind.Pickup,
  JobKind.Carry,
  JobKind.Reroute,
  JobKind.Block,
  JobKind.Place,
];

/** A civilian robot's modes (§12.2). Numbers are encoded; never renumber. */
export const BotMode = { Racked: 0, Moving: 1, Saved: 2, Stopped: 3 } as const;
/** The extraction truck's look (VEH-S6-EXTRACT-STATES). */
export const TruckState = { Waiting: 0, Loaded: 1, Immobilized: 2 } as const;
/** *Every Helping Hand*'s result (the S6 `optional` robots values). */
export const RobotsResult = { Open: 0, Protected: 1, Losses: 2 } as const;

export interface Job {
  kind: number;
  target: number;
  actor: number;
  /** The actor reached its spot (the channel runs). */
  at: boolean;
  progress: number;
  /** Carry: the path point it walks to next. */
  leg: number;
}

export interface LoadRec {
  x: number;
  z: number;
  /** The Striker carrying it (fighter id, 0: none). */
  carrier: number;
}

export interface AreaRec {
  cleared: boolean;
  /** Its emergency reroute was written (once). */
  done: boolean;
}

export interface BotRec {
  x: number;
  z: number;
  leg: number;
  mode: number;
  facing: number;
}

export interface CrewState {
  /** Pursuit escorts that escaped (bit per gate); only they take their formation slot. */
  escorts: number;
  /** Standing hostiles held in reserve this frame (ids, ascending). */
  reserves: number[];
  jobs: Job[];
  /** Targets resting after a stopped job: kind × 1024 + target, and the frame it ends. */
  rest: { key: number; until: number }[];
  loads: LoadRec[];
  truck: number;
  /** The frame the custody confirmation ends (-1: not started); the loads were recovered. */
  confirmAt: number;
  recovered: boolean;
  /** The heavy gun's item id (0: none) and whether it was surrendered at the clamp. */
  gun: number;
  clamped: boolean;
  refusedAt: number;
  areas: AreaRec[];
  bots: BotRec[];
  robots: number;
  /** The courier placed the jammer; the courier was captured (the Concourse lead). */
  placed: boolean;
  lead: boolean;
  /** The specialists' once-per-encounter actions were used. */
  recoverUsed: boolean;
  restartUsed: boolean;
  breachUsed: boolean;
  /** The breach slot the Breacher controls (-1: none) and the Breacher's id. */
  breach: number;
  breacher: number;
}

/** The room's crew systems (or undefined). */
export function crewOf(world: World): CrewDef | undefined {
  const enc = world.encounter;
  return enc ? (ARENAS[enc.arena]?.district?.crew ?? undefined) : undefined;
}

function districtOf(world: World): DistrictDef | undefined {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena]?.district : undefined;
}

const inArea = (a: AreaDef, x: number, z: number) =>
  Math.abs(x - fx(a.x)) <= fx(a.hw) && Math.abs(z - fx(a.z)) <= fx(a.hd);

const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

/** A hostile still in the fight (standing, not in custody, not a story body). */
function standing(f: Fighter): boolean {
  return f.team === 'enemy' && !f.ko && !nonCombatant(f) && f.state !== MoveState.Surrender;
}

/** The base kit id of an enemy (variants share it). */
export function roleOf(f: Fighter): string {
  const k = ENEMIES[f.hero];
  return k?.art ?? k?.id ?? '';
}

// --- setup ---------------------------------------------------------------------------------

/** Arena setup (from `setupM36`): the loads, the heavy gun, the robots, the courier's jammer. */
export function setupCrew(world: World, s: M36State, d: DistrictDef): void {
  const c = d.crew;
  if (!c) return;
  const crew: CrewState = {
    escorts: 0,
    reserves: [],
    jobs: [],
    rest: [],
    loads: c.loads.map((l) => ({ x: fx(l.x), z: fx(l.z), carrier: 0 })),
    truck: TruckState.Waiting,
    confirmAt: -1,
    recovered: false,
    gun: 0,
    clamped: false,
    refusedAt: -REFUSE_GAP,
    areas: c.areas.map(() => ({ cleared: false, done: false })),
    bots: c.robots.map((r) => ({
      x: fx(r.x),
      z: fx(r.z),
      leg: 0,
      mode: BotMode.Racked,
      facing: 1,
    })),
    robots: RobotsResult.Open,
    placed: false,
    lead: false,
    recoverUsed: false,
    restartUsed: false,
    breachUsed: false,
    breach: -1,
    breacher: 0,
  };
  s.crew = crew;
  if (c.gun) {
    const def = WEAPONS.findIndex((w) => w.id === 'm24-heavy-gun');
    if (def >= 0) crew.gun = spawnItem(world, def, fx(c.gun.x), fx(c.gun.z)).id;
  }
  // The courier brings the jammer: until he places it, it is not there.
  if (c.courier && d.jammer >= 0) {
    s.jammer = false;
    const jam = world.environment.breakables[d.jammer];
    if (jam) {
      jam.state = BreakState.Broken;
      jam.spawned = true;
    }
  }
}

// --- formation safety (§16) ----------------------------------------------------------------

/** The active cap for the room now (0: the caps do not apply). */
export function crewCap(world: World): number {
  const c = crewOf(world);
  if (!c?.caps || !world.m36?.crew) return 0;
  const coop = livingHeroes(world).length >= 2 ? 1 : 0;
  const diff = Math.max(0, Math.min(4, world.encounter?.difficulty ?? 1));
  return CAPS[coop]![diff]!;
}

/** Is this hostile held in reserve (it may reposition but never act)? */
export function crewReserve(world: World, f: Fighter): boolean {
  return !!world.m36?.crew?.reserves.includes(f.id);
}

function updateReserves(world: World, crew: CrewState): void {
  const cap = crewCap(world);
  if (cap <= 0) {
    crew.reserves = [];
    return;
  }
  const up = world.bodies
    .filter((b) => standing(b) && !isBoss(world, b))
    .sort((a, b) => a.id - b.id);
  crew.reserves = up.slice(cap).map((b) => b.id);
}

/**
 * The crew's director rules for a commitment (null: no objection): a reserve never commits;
 * melee on one hero is capped; two ranged aims never share a hero.
 */
export function crewVerdict(
  world: World,
  e: Fighter,
  target: number,
  aim: boolean,
): 'reserve' | 'melee' | 'aim' | null {
  const crew = world.m36?.crew;
  if (!crew || crewCap(world) <= 0) return null;
  if (crew.reserves.includes(e.id)) return 'reserve';
  const on = world.bodies.filter(
    (b) => b.team === 'enemy' && b.id !== e.id && b.threat > 0 && b.threatTarget === target,
  );
  if (aim) return on.some((b) => (b.threatFlags & Threat.Aim) !== 0) ? 'aim' : null;
  const melee = on.filter((b) => (b.threatFlags & Threat.Aim) === 0).length;
  const coop = livingHeroes(world).length >= 2 ? 1 : 0;
  return melee >= MELEE_ON_HERO[coop] ? 'melee' : null;
}

// --- jobs ----------------------------------------------------------------------------------

/** Running objective jobs (the M36b district budget counts them too). */
export function crewObjectiveJobs(world: World): number {
  return world.m36?.crew?.jobs.filter((j) => OBJECTIVE_JOBS.includes(j.kind)).length ?? 0;
}

function districtChannelsRunning(world: World): number {
  const o = world.objectives;
  const defs = objectiveDefs(world);
  if (!o || !defs) return 0;
  return o.channels.filter((c, i) => {
    const d = defs.channels[i]!;
    const district = d.device !== undefined || d.cargo !== undefined;
    return district && (c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working);
  }).length;
}

/** The fighter's job (or undefined). */
export function jobOf(world: World, f: Fighter): Job | undefined {
  return world.m36?.crew?.jobs.find((j) => j.actor === f.id);
}

const restKey = (kind: number, target: number) => kind * 1024 + target;

function resting(world: World, crew: CrewState, kind: number, target: number): boolean {
  const k = restKey(kind, target);
  return crew.rest.some((r) => r.key === k && world.frame < r.until);
}

/** May this hostile be offered a job now? */
function freeForJob(world: World, crew: CrewState, f: Fighter): boolean {
  if (!standing(f) || !profileOf(f) || isBoss(world, f)) return false;
  if (!WORKING.includes(f.state) || f.threat !== 0 || f.ext?.rider) return false;
  if (crew.reserves.includes(f.id) || crew.jobs.some((j) => j.actor === f.id)) return false;
  if (crew.breacher === f.id && crew.breach >= 0) return false;
  if (!onScreen(world, f)) return false;
  const o = world.objectives;
  if (o?.channels.some((c) => c.actor === f.id)) return false;
  return true;
}

/** The nearest free hostile that passes `ok`, to (x, z) (lowest id on a tie). */
function nearestActor(
  world: World,
  crew: CrewState,
  x: number,
  z: number,
  ok: (f: Fighter, p: EnemyProfile) => boolean,
): Fighter | null {
  let best: Fighter | null = null;
  let bestD = 0;
  for (const f of world.bodies) {
    const p = profileOf(f);
    if (!p || !freeForJob(world, crew, f) || !ok(f, p)) continue;
    const d = Math.abs(f.x - x) + Math.abs(f.z - z);
    if (best === null || d < bestD || (d === bestD && f.id < best.id)) {
      best = f;
      bestD = d;
    }
  }
  return best;
}

/** Where a job's actor stands to work it. */
export function jobSpot(world: World, j: Job): { x: number; z: number } {
  const c = crewOf(world)!;
  const crew = world.m36!.crew!;
  switch (j.kind) {
    case JobKind.Pickup:
      return { x: crew.loads[j.target]!.x, z: crew.loads[j.target]!.z };
    case JobKind.Carry: {
      const p = c.loads[j.target]!.path[j.leg] ?? c.truck ?? c.loads[j.target]!;
      return { x: fx(p.x), z: fx(p.z) };
    }
    case JobKind.Reroute: {
      const z = c.areas[j.target]!.zone;
      return { x: fx(z.x), z: fx(z.z) };
    }
    case JobKind.Block: {
      const b = crew.bots[j.target]!;
      const def = c.robots[j.target]!;
      const p = def.route[b.leg] ?? def.route[def.route.length - 1]!;
      // A step short of the robot's next point, on its route.
      const dir = fx(p.x) >= b.x ? 1 : -1;
      return { x: fx(p.x) - dir * fx(40), z: fx(p.z) };
    }
    case JobKind.Place:
      return { x: fx(c.courier!.x), z: fx(c.courier!.z) };
    case JobKind.Recover: {
      const it = world.items.find((i) => i.id === j.target);
      return it ? { x: it.x, z: it.z } : { x: 0, z: 0 };
    }
    case JobKind.Restart: {
      const dev = districtOf(world)!.devices[j.target]!;
      return { x: fx(dev.x), z: fx(dev.z + 30) };
    }
    case JobKind.Breach: {
      const b = c.breach[j.target]!;
      return { x: fx(b.x), z: fx(b.z) };
    }
    default:
      return { x: 0, z: 0 };
  }
}

/** The frames a job's channel takes (Carry: none, it walks). */
function jobNeed(world: World, j: Job): number {
  return crewJobNeed(crewOf(world)!, j.kind, j.target);
}

/** The frames a job of this kind on this target takes, from the room's crew data. */
export function crewJobNeed(c: CrewDef, kind: number, target: number): number {
  switch (kind) {
    case JobKind.Pickup:
      return c.loads[target]!.pickup;
    case JobKind.Reroute:
      return c.areas[target]!.warn;
    case JobKind.Block:
      return c.robots[target]!.stop;
    case JobKind.Place:
      return c.courier!.place;
    case JobKind.Recover:
      return c.recover;
    case JobKind.Restart:
      return c.restart;
    case JobKind.Breach:
      return c.breach[target]!.tell;
    default:
      return 0;
  }
}

function startJob(world: World, crew: CrewState, kind: number, target: number, f: Fighter): void {
  crew.jobs.push({ kind, target, actor: f.id, at: false, progress: 0, leg: 0 });
  m36Log(world, M36Event.JobStart, kind, f.id);
}

/** The job ended without its effect: its target rests, a carried load drops at its marker. */
function stopJob(world: World, crew: CrewState, j: Job): void {
  crew.jobs.splice(crew.jobs.indexOf(j), 1);
  if (j.kind === JobKind.Carry) {
    dropLoad(world, crew, j.target);
    return;
  }
  crew.rest = crew.rest.filter((r) => world.frame < r.until);
  crew.rest.push({ key: restKey(j.kind, j.target), until: world.frame + JOB_COOLDOWN });
  if (j.at) m36Log(world, M36Event.JobInterrupted, j.kind, j.target);
}

function dropLoad(world: World, crew: CrewState, slot: number): void {
  const c = crewOf(world)!;
  const def = c.loads[slot]!;
  const s = world.m36!;
  const r = applyLoad(s.record.loads, { kind: 'load-drop', load: def.load }, 'hero');
  if (r.ok) s.record.loads = r.loads;
  const l = crew.loads[slot]!;
  l.carrier = 0;
  l.x = fx(def.drop.x);
  l.z = fx(def.drop.z);
  crew.rest.push({ key: restKey(JobKind.Pickup, slot), until: world.frame + JOB_COOLDOWN });
  m36Log(world, M36Event.LoadDropped, slot);
}

/** Is the job still worth doing (its target may have changed)? */
function jobValid(world: World, crew: CrewState, j: Job): boolean {
  const s = world.m36!;
  const c = crewOf(world)!;
  switch (j.kind) {
    case JobKind.Pickup: {
      const st = s.record.loads[c.loads[j.target]!.load]?.state;
      return (
        crew.truck !== TruckState.Immobilized &&
        (st === LoadState.SecuredOnApron || st === LoadState.DroppedUnsecured)
      );
    }
    case JobKind.Carry:
      return crew.truck !== TruckState.Immobilized;
    case JobKind.Reroute:
      return crew.areas[j.target]!.cleared && !crew.areas[j.target]!.done;
    case JobKind.Block:
      return crew.bots[j.target]!.mode === BotMode.Moving;
    case JobKind.Place:
      return !crew.placed && !s.record.pressure.yardDenied;
    case JobKind.Recover: {
      const it = world.items.find((i) => i.id === j.target);
      return !!it && it.state === ItemState.Ground;
    }
    case JobKind.Restart:
      return rigBroken(world, j.target);
    case JobKind.Breach:
      return breachOpen(world, crew, j.target);
    default:
      return false;
  }
}

function rigBroken(world: World, device: number): boolean {
  const dev = districtOf(world)?.devices[device];
  return (
    !!dev && dev.rig >= 0 && world.environment.breakables[dev.rig]?.state === BreakState.Broken
  );
}

/** May the Breacher take breach slot `i` (a noncritical barrier, an unused station)? */
function breachOpen(world: World, crew: CrewState, i: number): boolean {
  const b = crewOf(world)!.breach[i];
  if (!b || crew.breach >= 0) return false;
  if (b.kind === 'station') {
    const st = world.shared?.stations[b.target];
    return !!st && st.state === RobotState.Unused;
  }
  const k = world.environment.breakables[b.target];
  return !!k && k.state < BreakState.Critical;
}

function jobDone(world: World, crew: CrewState, j: Job): void {
  const s = world.m36!;
  const c = crewOf(world)!;
  const d = districtOf(world)!;
  const f = world.bodies.find((b) => b.id === j.actor);
  crew.jobs.splice(crew.jobs.indexOf(j), 1);
  switch (j.kind) {
    case JobKind.Pickup: {
      const def = c.loads[j.target]!;
      const st = s.record.loads[def.load]!.state;
      const kind = st === LoadState.SecuredOnApron ? 'load-pickup' : 'load-resume';
      const r = applyLoad(s.record.loads, { kind, load: def.load }, 'striker');
      if (!r.ok) return;
      s.record.loads = r.loads;
      crew.loads[j.target]!.carrier = j.actor;
      crew.jobs.push({
        kind: JobKind.Carry,
        target: j.target,
        actor: j.actor,
        at: true,
        progress: 0,
        leg: 0,
      });
      m36Log(world, M36Event.LoadCarried, j.target, j.actor);
      return;
    }
    case JobKind.Carry: {
      const def = c.loads[j.target]!;
      const r = applyLoad(s.record.loads, { kind: 'load-vehicle', load: def.load }, 'striker');
      if (r.ok) s.record.loads = r.loads;
      const l = crew.loads[j.target]!;
      l.carrier = 0;
      if (c.truck) {
        l.x = fx(c.truck.x);
        l.z = fx(c.truck.z);
      }
      if (crew.truck === TruckState.Waiting) crew.truck = TruckState.Loaded;
      m36Log(world, M36Event.LoadVehicle, j.target, j.actor);
      return;
    }
    case JobKind.Reroute: {
      const def = c.areas[j.target]!;
      const id = S6.assets[ROBOT_BAY]!.authority[def.area]!;
      const r = applyS6Ledger(
        s.record.ledger,
        { kind: 'complete', asset: ROBOT_BAY, channel: id },
        'channel',
      );
      if (r.ok) s.record.ledger = r.ledger;
      crew.areas[j.target]!.done = true;
      m36Log(world, M36Event.Reroute, j.target, j.actor);
      return;
    }
    case JobKind.Block:
      crew.bots[j.target]!.mode = BotMode.Stopped;
      m36Log(world, M36Event.RobotStopped, j.target, j.actor);
      return;
    case JobKind.Place: {
      crew.placed = true;
      s.jammer = true;
      const jam = d.jammer >= 0 ? world.environment.breakables[d.jammer] : undefined;
      if (jam) {
        jam.state = BreakState.Intact;
        jam.spawned = false;
      }
      m36Log(world, M36Event.JammerPlaced, 0, j.actor);
      return;
    }
    case JobKind.Recover: {
      crew.recoverUsed = true;
      const it = world.items.find((i) => i.id === j.target);
      // With its remaining rounds: nothing refills.
      if (f && it && it.state === ItemState.Ground && f.item === 0) claim(world, f, it);
      m36Log(world, M36Event.FirearmRecovered, j.target, j.actor);
      return;
    }
    case JobKind.Restart: {
      crew.restartUsed = true;
      const dev = d.devices[j.target]!;
      const b = world.environment.breakables[dev.rig];
      if (b && b.state === BreakState.Broken) {
        b.state = BreakState.Intact;
        b.power = 0;
      }
      m36Log(world, M36Event.RigRestarted, j.target, j.actor);
      return;
    }
    case JobKind.Breach:
      crew.breachUsed = true;
      crew.breach = j.target;
      crew.breacher = j.actor;
      m36Log(world, M36Event.BreachTaken, j.target, j.actor);
      return;
    default:
      return;
  }
}

/** Offers jobs within the budgets (§16): solo one objective and one specialist, co-op two. */
function offerJobs(world: World, crew: CrewState, c: CrewDef): void {
  const limit = livingHeroes(world).length >= 2 ? 2 : 1;
  const s = world.m36!;
  const objective = () => crewObjectiveJobs(world) + districtChannelsRunning(world) < limit;
  const specialist = () => crew.jobs.filter((j) => !OBJECTIVE_JOBS.includes(j.kind)).length < limit;
  const taken = (kind: number, target: number) =>
    crew.jobs.some(
      (j) =>
        j.target === target &&
        (j.kind === kind || (kind === JobKind.Pickup && j.kind === JobKind.Carry)),
    ) || resting(world, crew, kind, target);
  const offer = (kind: number, target: number, ok: (f: Fighter, p: EnemyProfile) => boolean) => {
    if (taken(kind, target)) return;
    const j: Job = { kind, target, actor: 0, at: false, progress: 0, leg: 0 };
    const spot = jobSpot(world, j);
    const f = nearestActor(world, crew, spot.x, spot.z, ok);
    if (f) startJob(world, crew, kind, target, f);
  };
  const plain = (_f: Fighter, p: EnemyProfile) => !p.specialist;
  // The courier's jammer first (the Yard's preparation), then the loads, areas and robots.
  if (c.courier && !crew.placed && !s.record.pressure.yardDenied && objective())
    offer(JobKind.Place, 0, (f) => roleOf(f) === 'courier');
  if (crew.truck !== TruckState.Immobilized)
    c.loads.forEach((def, i) => {
      if (!objective() || crew.loads[i]!.carrier !== 0) return;
      const st = s.record.loads[def.load]?.state;
      if (st !== LoadState.SecuredOnApron && st !== LoadState.DroppedUnsecured) return;
      offer(JobKind.Pickup, i, (_f, p) => p.carries === 'load');
    });
  c.areas.forEach((_, i) => {
    const a = crew.areas[i]!;
    if (objective() && a.cleared && !a.done) offer(JobKind.Reroute, i, plain);
  });
  c.robots.forEach((_, i) => {
    if (objective() && crew.bots[i]!.mode === BotMode.Moving) offer(JobKind.Block, i, plain);
  });
  // The specialists (each once per encounter).
  if (!crew.recoverUsed && specialist()) {
    const it = world.items.find(
      (x) =>
        x.state === ItemState.Ground &&
        x.id !== crew.gun &&
        WEAPONS[x.def]?.class === 'firearm' &&
        x.ammo > 0,
    );
    if (it) offer(JobKind.Recover, it.id, (_f, p) => p.specialist === 'recover');
  }
  if (!crew.restartUsed && specialist()) {
    const d = districtOf(world)!;
    d.devices.forEach((_, i) => {
      if (specialist() && rigBroken(world, i))
        offer(JobKind.Restart, i, (_f, p) => p.specialist === 'recover');
    });
  }
  if (!crew.breachUsed && crew.breach < 0 && specialist())
    c.breach.forEach((_, i) => {
      if (specialist() && breachOpen(world, crew, i))
        offer(JobKind.Breach, i, (_f, p) => p.specialist === 'breacher');
    });
}

function stepJobs(world: World, crew: CrewState): void {
  for (const j of [...crew.jobs]) {
    const f = world.bodies.find((b) => b.id === j.actor);
    if (!f || !standing(f) || !jobValid(world, crew, j)) {
      stopJob(world, crew, j);
      continue;
    }
    if (!WORKING.includes(f.state) || f.threat !== 0) {
      stopJob(world, crew, j);
      continue;
    }
    if (j.kind === JobKind.Carry) {
      const l = crew.loads[j.target]!;
      l.x = f.x;
      l.z = f.z;
      continue;
    }
    if (!j.at) continue;
    j.progress += 1;
    if (j.progress >= jobNeed(world, j)) jobDone(world, crew, j);
  }
}

/**
 * The enemy AI's hook: a hostile with a crew job walks to its spot and works it (or carries
 * its load along the path). Returns true while the job holds the hostile.
 */
export function stepCrewActor(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const crew = world.m36?.crew;
  if (!crew) return false;
  const j = crew.jobs.find((x) => x.actor === f.id);
  if (!j) return false;
  const spot = jobSpot(world, j);
  if (j.kind === JobKind.Carry) {
    const c = crewOf(world)!;
    const path = c.loads[j.target]!.path;
    if (walkTo(f, prof, spot.x, spot.z, SPOT_X, SPOT_Z)) {
      if (j.leg + 1 < path.length) j.leg += 1;
      else {
        f.vx = 0;
        f.vz = 0;
        f.state = MoveState.Idle;
        jobDone(world, crew, j);
      }
    }
    return true;
  }
  if (!j.at) {
    if (!walkTo(f, prof, spot.x, spot.z, SPOT_X, SPOT_Z)) return true;
    j.at = true;
    j.progress = 0;
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  if (j.kind === JobKind.Block) face(f, crew.bots[j.target]!.x);
  return true;
}

/** The Breacher stands at the controlled target until defeated. */
export function stepBreacher(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const crew = world.m36?.crew;
  if (!crew || crew.breacher !== f.id || crew.breach < 0) return false;
  const b = crewOf(world)!.breach[crew.breach]!;
  if (!walkTo(f, prof, fx(b.x), fx(b.z), SPOT_X, SPOT_Z)) return true;
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  return false;
}

// --- the frame -----------------------------------------------------------------------------

/** One frame (from `stepM36`): reserves, jobs, loads, the gun, areas, robots, the courier. */
export function stepCrew(world: World, s: M36State, d: DistrictDef): void {
  const crew = s.crew;
  const c = d.crew;
  if (!crew || !c) return;
  updateReserves(world, crew);
  stepJobs(world, crew);
  // The Breacher's hold ends when he falls (§15.6).
  if (crew.breach >= 0) {
    const b = world.bodies.find((x) => x.id === crew.breacher);
    if (!b || !standing(b)) {
      m36Log(world, M36Event.BreachReleased, crew.breach);
      crew.breach = -1;
    }
  }
  stepAreas(world, crew, c);
  stepBots(world, crew, c);
  stepGun(world, crew, c);
  stepCourier(world, crew);
  stepConfirm(world, crew, c);
  offerJobs(world, crew, c);
}

function stepAreas(world: World, crew: CrewState, c: CrewDef): void {
  const wave = world.encounter?.wave ?? -1;
  c.areas.forEach((def, i) => {
    const a = crew.areas[i]!;
    if (a.cleared || wave < def.wave) return;
    const held = world.bodies.some((b) => standing(b) && inArea(def.zone, b.x, b.z));
    // Cleared once the wave that holds it has come and no hostile stands in it.
    if (!held && world.bodies.some((b) => b.team === 'enemy')) {
      a.cleared = true;
      m36Log(world, M36Event.AreaCleared, i);
    }
  });
}

function stepBots(world: World, crew: CrewState, c: CrewDef): void {
  c.robots.forEach((def, i) => {
    const b = crew.bots[i]!;
    if (b.mode !== BotMode.Moving) return;
    // A hostile working a hold on its route: it waits (it stops if the hold completes).
    if (crew.jobs.some((j) => j.kind === JobKind.Block && j.target === i && j.at)) return;
    const p = def.route[b.leg]!;
    const tx = fx(p.x);
    const tz = fx(p.z);
    const step = Math.round(fx(def.speed));
    if (tx !== b.x) b.facing = tx > b.x ? 1 : -1;
    b.x = b.x < tx ? Math.min(tx, b.x + step) : Math.max(tx, b.x - step);
    b.z = b.z < tz ? Math.min(tz, b.z + step) : Math.max(tz, b.z - step);
    if (b.x !== tx || b.z !== tz) return;
    if (b.leg + 1 < def.route.length) b.leg += 1;
    else {
      b.mode = BotMode.Saved;
      m36Log(world, M36Event.RobotSaved, i);
    }
  });
  if (crew.robots !== RobotsResult.Open || c.robots.length === 0) return;
  const done = crew.bots.every((b) => b.mode === BotMode.Saved || b.mode === BotMode.Stopped);
  if (!done) return;
  const all = crew.bots.every((b) => b.mode === BotMode.Saved);
  const s = world.m36!;
  const value = all ? 1 : 2;
  const r = applyS6Ledger(s.record.ledger, { kind: 'optional', result: 1, value }, 'canon');
  if (r.ok) s.record.ledger = r.ledger;
  crew.robots = all ? RobotsResult.Protected : RobotsResult.Losses;
  m36Log(world, all ? M36Event.RobotsProtected : M36Event.RobotsLosses);
}

/** The history alcove is open (all three robots saved). */
export function alcoveOpen(world: World): boolean {
  return world.m36?.crew?.robots === RobotsResult.Protected && !!crewOf(world)?.alcove;
}

/** The interior boundary refuses a hero holding the heavy gun (§17.4). */
function stepGun(world: World, crew: CrewState, c: CrewDef): void {
  if (crew.gun === 0 || c.boundary < 0) return;
  const limit = fx(c.boundary);
  for (const f of world.bodies) {
    if (f.team !== 'hero' || f.item !== crew.gun || f.x <= limit) continue;
    f.x = limit;
    if (f.vx > 0) f.vx = 0;
    if (world.frame - crew.refusedAt >= REFUSE_GAP) {
      crew.refusedAt = world.frame;
      m36Log(world, M36Event.GunRefused, 0, f.id);
    }
  }
}

/** The courier captured: he hands over the device (the Concourse lead, §10.1). */
function stepCourier(world: World, crew: CrewState): void {
  if (crew.lead) return;
  const f = world.bodies.find((b) => b.team === 'enemy' && roleOf(b) === 'courier');
  if (f && custodyRecord(world, f.id)) {
    crew.lead = true;
    m36Log(world, M36Event.DeviceHandover, 0, f.id);
  }
}

/** The last hostile down: the truck immobilized, then the custody confirmation (§14.1). */
function stepConfirm(world: World, crew: CrewState, c: CrewDef): void {
  if (c.loads.length === 0 || crew.recovered) return;
  const enc = world.encounter;
  const a = enc ? ARENAS[enc.arena] : undefined;
  if (!enc || !a) return;
  if (crew.confirmAt < 0) {
    const last = enc.wave === a.waves.length - 1;
    if (!last || world.bodies.some((b) => standing(b))) return;
    crew.confirmAt = world.frame + CONFIRM_FRAMES;
    crew.truck = TruckState.Immobilized;
    m36Log(world, M36Event.TruckImmobilized);
    return;
  }
  if (world.frame < crew.confirmAt) return;
  const s = world.m36!;
  const r = applyLoad(s.record.loads, { kind: 'load-recover' }, 'canon');
  if (r.ok) s.record.loads = r.loads;
  crew.recovered = true;
  m36Log(world, M36Event.LoadsRecovered);
}

// --- heroes --------------------------------------------------------------------------------

/** The load slot a hero stands beside (-1: none). */
export function loadInReach(world: World, f: Fighter): number {
  const crew = world.m36?.crew;
  if (!crew) return -1;
  return crew.loads.findIndex(
    (l) =>
      l.carrier === 0 && Math.abs(l.x - f.x) <= LOAD_REACH_X && Math.abs(l.z - f.z) <= LOAD_REACH_Z,
  );
}

/** The Interact station a hero stands beside (index in `shared.stations`, -1: none). */
export function stationInReach(world: World, f: Fighter): number {
  const st = world.shared?.stations ?? [];
  return st.findIndex(
    (x) =>
      !!x.interact && Math.abs(x.x - f.x) <= STATION_REACH && Math.abs(x.z - f.z) <= STATION_REACH,
  );
}

/** Is this station held by the Breacher (no request while he stands)? */
export function stationBreached(world: World, i: number): boolean {
  const crew = world.m36?.crew;
  const b = crew && crew.breach >= 0 ? crewOf(world)?.breach[crew.breach] : undefined;
  return !!b && b.kind === 'station' && b.target === i;
}

/** Is this breakable the barrier the Breacher holds? */
export function barrierBreached(world: World, breakable: number): boolean {
  const crew = world.m36?.crew;
  const b = crew && crew.breach >= 0 ? crewOf(world)?.breach[crew.breach] : undefined;
  return !!b && b.kind === 'barrier' && b.target === breakable;
}

/**
 * Interact (neutral) in a crew room: at an Interact station it requests Tieniu (§13); beside a
 * load it does nothing and says so (§14.1: heroes never carry one). True when used here.
 */
export function crewInteract(world: World, f: Fighter, input: FrameInput): boolean {
  const crew = world.m36?.crew;
  if (!crew || input.moveX !== 0 || input.moveZ !== 0) return false;
  const i = stationInReach(world, f);
  if (i >= 0) {
    requestStation(world, i, f);
    return true;
  }
  const l = loadInReach(world, f);
  if (l >= 0) {
    m36Log(world, M36Event.LoadRefused, l, f.id);
    return true;
  }
  return false;
}

/** The record slot mirrors the station machine (refusals change nothing). */
function mirror(
  world: World,
  st: Station,
  kind: Parameters<typeof applyRobot>[1]['kind'],
  role: string,
): void {
  const s = world.m36;
  if (!s || st.record === undefined) return;
  const r = applyRobot(s.record.robot, { kind, station: st.record }, role);
  if (r.ok) s.record.robot = r.robot;
}

/** A hero requests a station's intervention (only one at a time; one shared command state). */
function requestStation(world: World, i: number, f: Fighter): void {
  const sh = world.shared!;
  const st = sh.stations[i]!;
  const open = st.state === RobotState.Unused || st.state === RobotState.RetryAvailable;
  if (!open || sh.robotBusy !== 0 || stationBreached(world, i)) {
    m36Log(world, M36Event.StationRefused, i, f.id);
    return;
  }
  mirror(world, st, 'robot-request', 'hero');
  sh.robotBusy = st.id;
  st.state = RobotState.Approaching;
  st.frame = 0;
  m36Log(world, M36Event.StationRequested, i, f.id);
}

/**
 * The station machine's Stage 6 steps (from `stepStations` for Interact stations): `disrupt`
 * by a hostile at the station, `ready` (Disrupted → Cooldown → RetryAvailable), `activate`,
 * `end`. Returns nothing; the record mirrors each step.
 */
export function crewStation(
  world: World,
  st: Station,
  step: 'disrupt' | 'ready' | 'activate' | 'end',
): void {
  const i = world.shared?.stations.indexOf(st) ?? -1;
  if (step === 'disrupt') {
    const by = world.bodies.find(
      (b) => standing(b) && Math.abs(b.x - st.x) <= fx(40) && Math.abs(b.z - st.z) <= fx(40),
    );
    mirror(world, st, 'robot-disrupt', by ? roleOf(by) : '');
    m36Log(world, M36Event.StationDisrupted, i, by?.id ?? 0);
  } else if (step === 'ready') {
    mirror(world, st, 'robot-ready', 'canon');
    if (st.state === RobotState.RetryAvailable) m36Log(world, M36Event.StationRetry, i);
  } else if (step === 'activate') {
    mirror(world, st, 'robot-activate', 'canon');
    m36Log(world, M36Event.StationActive, i);
  } else {
    mirror(world, st, 'robot-end', 'canon');
    m36Log(world, M36Event.StationConsumed, i);
  }
}

stationHooks.step = crewStation;

/** Is the gate station's interference slowing (× ½) rather than pausing the channel? */
export function gateSlowing(world: World): boolean {
  return !!world.shared?.stations.some(
    (st) => st.kind === Intervention.Interfere && st.state === RobotState.Active && !!st.slow,
  );
}

// --- holds (the clamp and the robot racks) -------------------------------------------------

/** May hold `hold` (index in `holds`) be worked by this hero? Undefined: not a crew hold. */
export function crewHoldOpen(
  world: World,
  kind: string,
  id: string,
  f: Fighter | undefined,
): boolean | undefined {
  const crew = world.m36?.crew;
  if (!crew) return undefined;
  if (kind === 'clamp') return !!f && crew.gun !== 0 && f.item === crew.gun && !crew.clamped;
  if (kind !== 'release') return undefined;
  const c = crewOf(world)!;
  const i = c.robots.findIndex((r) => r.look === id);
  if (i < 0 || crew.bots[i]!.mode !== BotMode.Racked) return false;
  // Solo releases one at a time; co-op may run two.
  const limit = livingHeroes(world).length >= 2 ? 2 : 1;
  return crew.bots.filter((b) => b.mode === BotMode.Moving).length < limit;
}

/** A finished crew hold: the gun surrendered at the clamp, or a robot released. */
export function crewHoldDone(world: World, kind: string, id: string, f: Fighter | undefined): void {
  const crew = world.m36?.crew;
  if (!crew) return;
  if (kind === 'clamp') {
    const it = world.items.find((x) => x.id === crew.gun);
    if (it) {
      it.state = ItemState.Gone;
      it.holder = 0;
    }
    if (f && f.item === crew.gun) {
      f.item = 0;
      f.wkit = -1;
    }
    crew.clamped = true;
    m36Log(world, M36Event.GunClamped, 0, f?.id ?? 0);
    return;
  }
  if (kind !== 'release') return;
  const i = crewOf(world)!.robots.findIndex((r) => r.look === id);
  const b = crew.bots[i];
  if (!b || b.mode !== BotMode.Racked) return;
  b.mode = BotMode.Moving;
  m36Log(world, M36Event.RobotReleased, i, f?.id ?? 0);
}

// --- waves ---------------------------------------------------------------------------------

/** An escort formation slot (gate 0–2) comes only if that escort escaped the pursuit. */
export function escortCame(world: World, gate: number): boolean {
  return ((world.m36?.crew?.escorts ?? 0) & (1 << gate)) !== 0;
}

// --- encoding ------------------------------------------------------------------------------

/** Appends the crew state (only for rooms with a crew). */
export function encodeCrew(w: ByteWriter, crew: CrewState): void {
  w.u8(0xc6);
  w.u8(crew.escorts);
  w.u32(crew.reserves.length);
  for (const id of crew.reserves) w.i32(id);
  w.u32(crew.jobs.length);
  for (const j of crew.jobs) {
    w.u8(j.kind);
    for (const v of [j.target, j.actor, j.progress, j.leg]) w.i32(v);
    w.u8(j.at ? 1 : 0);
  }
  w.u32(crew.rest.length);
  for (const r of crew.rest) {
    w.i32(r.key);
    w.i32(r.until);
  }
  w.u32(crew.loads.length);
  for (const l of crew.loads) for (const v of [l.x, l.z, l.carrier]) w.i32(v);
  w.u8(crew.truck);
  for (const v of [crew.confirmAt, crew.gun, crew.refusedAt, crew.breach, crew.breacher]) w.i32(v);
  w.u32(crew.areas.length);
  for (const a of crew.areas) w.u8((a.cleared ? 1 : 0) | (a.done ? 2 : 0));
  w.u32(crew.bots.length);
  for (const b of crew.bots) {
    for (const v of [b.x, b.z, b.leg, b.facing]) w.i32(v);
    w.u8(b.mode);
  }
  w.u8(crew.robots);
  w.u8(
    (crew.recovered ? 1 : 0) |
      (crew.clamped ? 2 : 0) |
      (crew.placed ? 4 : 0) |
      (crew.lead ? 8 : 0) |
      (crew.recoverUsed ? 16 : 0) |
      (crew.restartUsed ? 32 : 0) |
      (crew.breachUsed ? 64 : 0),
  );
}
