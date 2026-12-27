/**
 * M25 hostile channels (Stage 3 §7.2, audit rows 6.1, 6.2, 8.4): visible, interruptible
 * enemy actions against a protected unit or an evidence case. A free enemy is offered the
 * channel, walks to its spot and works it with an on-screen tell; any reaction (a hit, a
 * grab, a knock-down, a block), fleeing or defeat interrupts it, and it is offered again
 * after its cooldown. Run to its end, it counts once: the unit's hostile-action count rises
 * (until the unit is safe) or the unsealed case is disturbed. An active interference
 * station of the support robot pauses the working channel nearest to it.
 */
import { ENEMY_VARIANTS } from '../combat/heroes.gen';
import type { EnemyProfile } from '../combat/types';
import { ENEMIES } from '../combat/roster';
import { nonCombatant } from '../combat/damage';
import { isBoss } from '../enemies/boss';
import { profileOf } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { Intervention } from '../world/stage';
import { RobotState } from '../shared/state';
import { Aid, MoveState, type Fighter, type World } from '../world/types';
import { fx } from '../math/fixed';
import {
  channelAgainst,
  namedBreakable,
  protecting,
  structureChannelDone,
  structureChannelStart,
  structureDone,
} from '../shared/m32';
import { assetCommitted, assetInterrupted, m33TargetLocked, zoneIntimidated } from '../shared/m33';
import { restraining } from '../shared/m33state';
import {
  m34ChannelDone,
  m34ChannelReady,
  m34ChannelSpot,
  m34TargetLocked,
  repairWindow,
} from '../shared/m34';
import { gangBusy, gangChannel } from '../shared/m34gang';
import { racketBusy, roadConvoy } from '../shared/m38';
import {
  districtChannel,
  m36Busy,
  m36ChannelCheck,
  m36ChannelDone,
  m36ChannelOffered,
  m36ChannelSpot,
  m36ChannelStart,
  m36ChannelStopped,
  m36ChannelTarget,
  m36Reconnect,
  m36TargetLocked,
} from '../shared/m36';
import { crewReserve, gateSlowing, jobOf } from '../shared/m36crew';
import { livingHeroes } from '../enemies/data';
import {
  CaseState,
  ChannelPhase,
  type HostileChannel,
  ObjEvent,
  UnitPhase,
  objectiveDefs,
  objectiveLog,
} from './state';

/** A channel's actor stands this close to its spot (each axis) to work it. */
const SPOT_X = fx(14);
const SPOT_Z = fx(10);
/** An actor that lost its way (knocked aside on the approach) is offered again this soon. */
const REOFFER = 30;

const WORKING_STATES: readonly number[] = [MoveState.Idle, MoveState.Walk];

function kitAllowed(f: Fighter, kits: readonly string[]): boolean {
  if (kits.length === 0) return true;
  const id = ENEMIES[f.hero]?.id ?? '';
  return kits.some((k) => k === id || (ENEMY_VARIANTS[k] ?? []).some(([v]) => v === id));
}

/** An enemy that may be offered a channel now. */
function free(world: World, f: Fighter): boolean {
  return (
    f.team === 'enemy' &&
    !f.ko &&
    !!profileOf(f) &&
    WORKING_STATES.includes(f.state) &&
    f.threat === 0 &&
    !nonCombatant(f) &&
    !isBoss(world, f) &&
    !f.ext?.disguised &&
    !f.ext?.rider &&
    // M36c (§16): a reserve may reposition but never channels; a crew job holds its actor.
    !(world.m36?.crew && (crewReserve(world, f) || !!jobOf(world, f))) &&
    // M38c: a racket member busy with a marked job.
    !(world.m38 && racketBusy(world, f))
  );
}

/** The target of a channel is locked: the unit is safe or the case sealed. */
function targetLocked(world: World, i: number): boolean {
  const o = world.objectives!;
  const d = objectiveDefs(world)!.channels[i]!;
  // M32: a structure is done once Broken (or at its cap).
  if (d.breakable !== undefined) return structureDone(world, d.breakable);
  // M33a: an asset no longer Active, or a zone disrupted or cleared.
  if (d.asset !== undefined || d.zone !== undefined) return m33TargetLocked(world, d);
  // M34b: the truck once Damaged or its frame repaired (§32.3); no Secured case left.
  if (gangChannel(d)) return m34TargetLocked(world, d);
  // M36b: a device once its completion is written or its rig broken; cargo once Damaged.
  if (districtChannel(d)) return m36TargetLocked(world, d);
  return d.unit
    ? (o.units[d.target]?.locked ?? true)
    : (o.cases[d.target]?.state ?? CaseState.Sealed) === CaseState.Sealed;
}

function release(c: HostileChannel): void {
  c.actor = 0;
  c.paused = false;
}

/** The channel the robot's active interference pauses (index), or -1. */
function pausedChannel(world: World): number {
  const st = world.shared?.stations.find(
    (s) => s.kind === Intervention.Interfere && s.state === RobotState.Active,
  );
  if (!st) return -1;
  const defs = objectiveDefs(world)!.channels;
  let best = -1;
  let bestD = 0;
  world.objectives!.channels.forEach((c, i) => {
    if (c.phase !== ChannelPhase.Working) return;
    const d = defs[i]!;
    const dist = Math.abs(fx(d.x) - st.x) + Math.abs(fx(d.z) - st.z);
    if (best < 0 || dist < bestD) {
      best = i;
      bestD = dist;
    }
  });
  return best;
}

function complete(world: World, i: number): void {
  const o = world.objectives!;
  const d = objectiveDefs(world)!.channels[i]!;
  const c = o.channels[i]!;
  const actor = c.actor;
  c.phase = ChannelPhase.Done;
  release(c);
  // M36b: one ledger step for the device's asset, or the Cargo Breach (Damaged, one round).
  if (districtChannel(d)) {
    m36ChannelDone(world, d, actor);
    objectiveLog(world, ObjEvent.ChannelDone, i, actor);
    return;
  }
  // M34b: the warned vehicle impact (Damaged) or the snatch (Displaced, in the actor's hands).
  // M34c: a barrier rebuilt or a loose one hauled; both may come again after the cooldown.
  if (gangChannel(d)) {
    m34ChannelDone(world, d, actor);
    objectiveLog(world, ObjEvent.ChannelDone, i, actor);
    // M38c: the caravan truck may be struck again (Sound, Worn, Damaged; again after a repair).
    if ((!d.vehicle || roadConvoy(world)) && !m34TargetLocked(world, d)) {
      c.phase = ChannelPhase.Idle;
      c.progress = 0;
      c.readyAt = world.frame + d.cooldown;
    }
    return;
  }
  // M33a: a committed asset is Used (its consequence reserved); a zone is disrupted once.
  if (d.asset !== undefined || d.zone !== undefined) {
    if (d.asset !== undefined) assetCommitted(world, d.asset);
    else zoneIntimidated(world, d.zone!);
    objectiveLog(world, ObjEvent.ChannelDone, i, actor);
    return;
  }
  // M32: against a structure, one state (and fire, when it burns); the channel is offered
  // again after its cooldown while the structure stands.
  if (d.breakable !== undefined) {
    channelAgainst(world, d.breakable, actor);
    structureChannelDone(world, d.breakable);
    objectiveLog(world, ObjEvent.ChannelDone, i, d.breakable);
    if (!structureDone(world, d.breakable)) {
      c.phase = ChannelPhase.Idle;
      c.progress = 0;
      c.readyAt = world.frame + d.cooldown;
    }
    return;
  }
  if (d.unit) {
    const u = o.units[d.target]!;
    if (!u.locked) u.count += 1;
    objectiveLog(world, ObjEvent.ChannelDone, i, u.count);
    graceAfter(world, i);
    return;
  }
  const k = o.cases[d.target]!;
  if (k.state !== CaseState.Sealed) {
    k.state = CaseState.Disturbed;
    k.disturbed = true;
    objectiveLog(world, ObjEvent.Disturbed, d.target, i);
  }
}

/**
 * M30 grace (Storm spec §8.2): after a hostile action against a unit completes, every other
 * channel against that unit waits `grace` frames (a working one stops without counting), so
 * one event removes at most one band and the next threat starts with a fresh warning.
 */
function graceAfter(world: World, done: number): void {
  const o = world.objectives!;
  const defs = objectiveDefs(world)!;
  const d = defs.channels[done]!;
  const grace = defs.units[d.target]?.grace ?? 0;
  if (grace <= 0) return;
  o.channels.forEach((c, i) => {
    const e = defs.channels[i]!;
    if (i === done || !e.unit || e.target !== d.target) return;
    if (c.phase === ChannelPhase.Done || c.phase === ChannelPhase.Closed) return;
    if (c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working) {
      c.phase = ChannelPhase.Idle;
      c.progress = 0;
      release(c);
    }
    c.readyAt = Math.max(c.readyAt, world.frame + grace);
  });
}

/**
 * Once per frame after hits: channels against locked targets close; working channels check
 * their actor (a reaction or defeat interrupts) and advance unless the robot pauses them;
 * idle channels whose time has come are offered to the nearest free enemy.
 */
export function stepChannels(world: World): void {
  const o = world.objectives;
  const defs = objectiveDefs(world);
  if (!o || !defs) return;
  // M32: the protected hand-over transition holds every channel's progress.
  if (protecting(world)) return;
  // M33a: a restraint (the protected interval) holds every hostile channel.
  if (world.m33 && restraining(world)) return;
  // M34b: the solo protected repair window holds every hostile channel too (§8.3).
  if (world.m34 && repairWindow(world)) return;
  const paused = pausedChannel(world);
  o.channels.forEach((c, i) => {
    if (c.phase === ChannelPhase.Done || c.phase === ChannelPhase.Closed) return;
    if (targetLocked(world, i)) {
      c.phase = ChannelPhase.Closed;
      release(c);
      return;
    }
    const d = defs.channels[i]!;
    if (c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working) {
      const f = world.bodies.find((b) => b.id === c.actor);
      // M36b: a tethered device pauses while its channeller reels or stands outside the area,
      // and ends when the channeller is downed (local connection, §11.1).
      const check =
        world.m36 && districtChannel(d) && c.phase === ChannelPhase.Working
          ? m36ChannelCheck(world, i, d, f)
          : null;
      const ok =
        check !== null
          ? check !== 'end'
          : !!f && !f.ko && WORKING_STATES.includes(f.state) && !nonCombatant(f);
      if (!ok) {
        if (c.phase === ChannelPhase.Working) {
          // M33a: an interrupted commit disables its asset for good.
          if (d.asset !== undefined) assetInterrupted(world, d.asset);
          // M36b: a breach's interruption is counted; a device's end is logged.
          if (world.m36 && districtChannel(d)) m36ChannelStopped(world, d);
          c.stops += 1;
          c.readyAt = world.frame + d.cooldown;
          objectiveLog(world, ObjEvent.ChannelStopped, i, c.actor);
        } else c.readyAt = world.frame + REOFFER;
        c.phase = ChannelPhase.Idle;
        c.progress = 0;
        release(c);
        return;
      }
      if (c.phase !== ChannelPhase.Working) return;
      if (check === 'pause') {
        if (!c.paused) objectiveLog(world, ObjEvent.ChannelPaused, i);
        c.paused = true;
        return;
      }
      // M36c: the Gate Lock station slows the override (progress × ½) instead of pausing it.
      if (i === paused && !(world.m36?.crew && gateSlowing(world) && world.frame % 2 === 0)) {
        if (!c.paused) objectiveLog(world, ObjEvent.ChannelPaused, i);
        c.paused = true;
        return;
      }
      c.paused = false;
      c.progress += 1;
      if (c.progress >= tellOf(world, d.tell)) complete(world, i);
      return;
    }
    // Idle: offer it to the nearest free enemy (lowest id on a tie) not working another.
    if (world.frame < c.readyAt) return;
    // M34b: the truck-impact action only at a parked, waiting or regrouping truck.
    if (world.m34 && !m34ChannelReady(world, d)) return;
    // M34c (§8.5): at most one road-gang channel at a time solo, two staggered in co-op.
    if (gangChannel(d) && gangBusy(world, d)) return;
    // M33a (§10.3): at most one Reedwater channel at a time solo, two in co-op.
    if ((d.asset !== undefined || d.zone !== undefined) && reedwaterBusy(world)) return;
    // M36b (§16): the district budget, a breach per lane, and the warning spacing.
    if (world.m36 && districtChannel(d) && m36Busy(world, i)) return;
    const busy = new Set(o.channels.map((x) => x.actor));
    let best: Fighter | null = null;
    let bestD = 0;
    for (const f of world.bodies) {
      if (busy.has(f.id) || !free(world, f) || !kitAllowed(f, d.kits)) continue;
      const dist = Math.abs(f.x - fx(d.x)) + Math.abs(f.z - fx(d.z));
      if (best === null || dist < bestD || (dist === bestD && f.id < best.id)) {
        best = f;
        bestD = dist;
      }
    }
    if (!best) return;
    c.phase = ChannelPhase.Approach;
    c.actor = best.id;
    c.progress = 0;
    if (world.m36 && districtChannel(d)) m36ChannelOffered(world);
  });
}

/**
 * The enemy AI's hook: an enemy offered a channel walks to its spot, then stands working
 * it (the tell) facing its target. Returns true while the enemy is busy with a channel.
 */
export function stepHostileChannel(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const o = world.objectives;
  if (!o) return false;
  const i = o.channels.findIndex(
    (c) =>
      c.actor === f.id && (c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working),
  );
  if (i < 0) return false;
  const defs = objectiveDefs(world)!;
  const d = defs.channels[i]!;
  const c = o.channels[i]!;
  // M34b: against the truck or its rack the spot rides with the truck.
  const med = gangChannel(d) ? m34ChannelSpot(world, d) : null;
  // M36b: a device's spot beside it, a breach's inside its firing position.
  const s6 = world.m36 && districtChannel(d) ? m36ChannelSpot(world, d) : null;
  if (s6) {
    if (c.phase === ChannelPhase.Approach) {
      if (!walkTo(f, prof, s6.x, s6.z, SPOT_X, SPOT_Z)) return true;
      c.phase = ChannelPhase.Working;
      c.progress = 0;
      objectiveLog(world, ObjEvent.ChannelStart, i, f.id);
      m36ChannelStart(world, d, f.id);
    } else if (m36Reconnect(world, f, prof, d)) return true;
    f.vx = 0;
    f.vz = 0;
    f.state = MoveState.Idle;
    face(f, m36ChannelTarget(world, d));
    return true;
  }
  const tx = med
    ? med.x
    : d.asset !== undefined || d.zone !== undefined
      ? fx(d.x) + fx(60)
      : d.breakable !== undefined
        ? (namedBreakable(world, d.breakable)?.x ?? fx(d.x))
        : d.unit
          ? o.units[d.target]!.x
          : fx(defs.cases[d.target]!.x);
  if (c.phase === ChannelPhase.Approach) {
    const sx = med ? med.x + fx(f.x >= med.x ? 70 : -70) : fx(d.x);
    const sz = med ? med.z : fx(d.z);
    if (!walkTo(f, prof, sx, sz, SPOT_X, SPOT_Z)) return true;
    c.phase = ChannelPhase.Working;
    c.progress = 0;
    objectiveLog(world, ObjEvent.ChannelStart, i, f.id);
    if (d.breakable !== undefined) structureChannelStart(world, d.breakable);
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  face(f, tx);
  return true;
}

/** Reedwater channels (assets, zones) in progress have reached the solo or co-op limit. */
function reedwaterBusy(world: World): boolean {
  const defs = objectiveDefs(world)!.channels;
  const live = world.objectives!.channels.filter((c, i) => {
    const d = defs[i]!;
    const m33 = d.asset !== undefined || d.zone !== undefined;
    return m33 && (c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working);
  }).length;
  return live >= (livingHeroes(world).length >= 2 ? 2 : 1);
}

/** Share (0–1000) of a channel's tell done, for the HUD. */
export function channelProgress(world: World, i: number): number {
  const o = world.objectives;
  const d = objectiveDefs(world)?.channels[i];
  if (!o || !d) return 0;
  return Math.trunc((o.channels[i]!.progress * 1000) / tellOf(world, d.tell));
}

/**
 * M31b (Stage 4 §18.2): a channel's tell in frames; the Extended Protection Window aid makes
 * it last half as long again.
 */
export function tellOf(world: World, tell: number): number {
  return ((world.run?.aids ?? 0) & Aid.Protection) !== 0 ? tell + Math.trunc(tell / 2) : tell;
}

/** Is any enemy (alive, combatant) inside a unit's protected zone right now? */
export function hostileInZone(world: World, unit: number): boolean {
  const o = world.objectives!;
  const d = objectiveDefs(world)!.units[unit]!;
  const u = o.units[unit]!;
  return world.bodies.some(
    (b) =>
      b.team === 'enemy' &&
      !b.ko &&
      !nonCombatant(b) &&
      Math.abs(b.x - u.x) <= fx(d.hw) &&
      Math.abs(b.z - u.z) <= fx(d.hd),
  );
}

/** Units still exposed (not safe). */
export function exposed(world: World, unit: number): boolean {
  return (world.objectives?.units[unit]?.phase ?? UnitPhase.Safe) !== UnitPhase.Safe;
}
