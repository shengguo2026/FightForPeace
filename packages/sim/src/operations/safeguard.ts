/**
 * M41c · a *Safeguard* operation on the floor (expanded game modes spec §5.5.4, §5.5.5, §19.3;
 * review 35 RO-6 to RO-10, RO-16; review 36 checks 8, 9 and 11; M41c plan decisions 2 to 9).
 *
 * Three-Phase Visible Extraction: the manifest's three acts are the phases. Phase 1 *Establish
 * the Perimeter* (the first group; when it is dealt with, the perimeter stands), phase 2
 * *Protection Pressure* (the extraction runs for a fixed time while its units trickle in; the
 * one stabilization is offered from its midpoint), phase 3 *Secure the Transfer* (the last
 * group; when it is dealt with, the two responders walk in from the extraction edge, take the
 * person or the object into their care and walk off). The target stands at the profile's target
 * node and never moves, fights or flees; only a completed **warned objective channel** (RO-9)
 * drops its condition one band, and the hero's stabilization restores one band once. The last
 * band (Compromised, *Emergency evacuation*, or Lost) ends the operation; `SAFEPASSAGE` stops the
 * ladder at Critical (spec §10).
 *
 * Mounted troublemakers (Guo 2026-12-30): a rider still aims at the hero's line, but never rides
 * over the target. On the target's line it comes only when the hero stands between it and the
 * target with room to brake, and then it brakes and turns before the target; otherwise it takes
 * the nearest free line beside the target. So the target's line is no lasting safe spot.
 *
 * Integer state on the world, hashed with it (`encodeGuard`), so replays and Wi-Fi peers agree.
 * The responders are presentation walkers (review 36 check 9): their places are a function of
 * the frames since the transfer began, never bodies.
 */
import { fx } from '../math/fixed';
import { ActionBit } from '../input/bits';
import { nonCombatant } from '../combat/damage';
import { ENEMIES } from '../combat/roster';
import type { EnemyProfile } from '../combat/types';
import { Cheat, sessionCheat } from '../cheats/cheats';
import { face, walkTo } from '../enemies/ai';
import { profileOf } from '../enemies/data';
import { variantKit } from '../enemies/stage2';
import { riderHooks } from '../shared/riders';
import { MoveState, type Fighter, type FrameInput, type World } from '../world/types';
import type { ByteWriter } from '../state/encode';
import { BODY_HALF_W } from '../movement/profile';
import { OPS_DATA, opsArena, opsDifficultyIndex, opsEnemy } from './generate';
import {
  OpsEvent,
  OpsPhase,
  opsActOver,
  opsHeroes,
  opsLog,
  opsQueueFor,
  opsSettleDowned,
  opsStandUp,
  opsStanding,
  opsStepAround,
  opsStepEntries,
  opsTrack,
} from './defeat';

/** The condition bands (RO-10): Secure/Stable, Strained/Damaged, Critical, Compromised/Lost. */
export const GuardBand = { Top: 0, Second: 1, Critical: 2, Lost: 3 } as const;

/** One warned objective channel (RO-9): its actor walks to the target's side, then works it. */
export interface GuardChannel {
  actor: number;
  /** -1 left of the target, 1 right. */
  side: number;
  working: boolean;
  progress: number;
  /** The frame it was offered (the co-op stagger counts from here). */
  since: number;
}

export interface GuardState {
  /** Index in OPERATIONS_DATA.targets. */
  target: number;
  person: boolean;
  /** The target node (fixed point). */
  x: number;
  z: number;
  /** The extraction node (fixed point) and its edge (-1 left, 1 right). */
  ex: number;
  ez: number;
  edge: number;
  band: number;
  /** The lowest band reached (the record's worst moment). */
  worst: number;
  /** Extraction frames done in phase 2, and how many it needs. */
  progress: number;
  need: number;
  stabilized: boolean;
  /** Each hero slot's stabilization hold in frames (-1: not holding). */
  hold: number[];
  channels: GuardChannel[];
  /** No channel is offered before this frame. */
  readyAt: number;
  /** Attackers waiting after an interruption: pairs of body id and the frame they may go again. */
  cool: number[];
  /** Enemy kit indices that work the objective channel (`objectiveAttacker`, RO-3). */
  attackers: number[];
  started: number;
  completed: number;
  interrupted: number;
  /** The frame the transfer began (-1: not yet). */
  transfer: number;
  failed: boolean;
}

const G = () => OPS_DATA.safeguard;
const REOFFER = 60;

/** The target of an operation and whether it is a person (else an object). */
export function opsGuardTarget(id: string | null) {
  return OPS_DATA.targets.find((t) => t.id === id);
}

/** Sets up the Safeguard half of an operation (after setupOps): the target, the extraction. */
export function setupGuard(world: World): void {
  const s = world.ops!;
  const a = opsArena(s.manifest.arena)!;
  const t = OPS_DATA.targets.findIndex((x) => x.id === s.manifest.target);
  const d = opsDifficultyIndex(s.manifest.difficulty);
  const attackers: number[] = [];
  for (const act of s.manifest.acts)
    for (const u of act.units)
      if (opsEnemy(u.kit)?.objectiveAttacker) {
        const k = variantKit(u.kit, d);
        if (!attackers.includes(k)) attackers.push(k);
      }
  s.guard = {
    target: t,
    person: OPS_DATA.targets[t]?.kind === 'person',
    x: fx(a.target.x),
    z: fx(a.target.z),
    ex: fx(a.extraction.x),
    ez: fx(a.extraction.z),
    edge: a.extraction.edge === 'left' ? -1 : 1,
    band: 0,
    worst: 0,
    progress: 0,
    need: G().extraction,
    stabilized: false,
    hold: [-1, -1],
    channels: [],
    readyAt: 0,
    cool: [],
    attackers,
    started: 0,
    completed: 0,
    interrupted: 0,
    transfer: -1,
    failed: false,
  };
  // Guo 2027-01-01 (M41d playtest): the extraction post (the flag on its tripod) is solid too.
  const p = OPS_POST;
  world.environment.surfaces.push({
    id: OPS_POST_ID,
    x: s.guard.ex,
    z: s.guard.ez + fx(p.dz),
    hw: fx(p.hw),
    hd: fx(p.hd),
    h: fx(p.h),
    cracked: false,
    impacts: 0,
  });
  // Riders keep off the target (set here, at run time: the modules import each other).
  riderHooks.lane = guardLane;
  riderHooks.stop = guardStop;
  // The heroes start beside the target, not on it: player 1 on the far side from the exit.
  for (const f of opsHeroes(world)) {
    const side = (f.slot === 0 ? -1 : 1) * s.guard.edge;
    f.x = s.guard.x + side * fx(220);
    f.facing = side > 0 ? 1 : -1;
  }
}

function beginPhase(world: World, act: number): void {
  const s = world.ops!;
  const g = s.guard!;
  s.act = act;
  s.phase = OpsPhase.Act;
  s.since = world.frame;
  s.queue = opsQueueFor(world, act);
  s.nextEntry = world.frame;
  s.downInAct = 0;
  world.encounter!.wave = act;
  g.readyAt = Math.max(g.readyAt, world.frame + G().firstOffer);
  opsLog(world, OpsEvent.ActStart, act);
}

/**
 * Guo 2027-01-01 (M41d playtest): the two yellow perimeter barriers that stand once the
 * perimeter is established are solid, as drawn (about waist high, a bench wide): heroes and
 * troublemakers walk round them, never through. A body standing there when they go up is pushed
 * out by the scenery collision; a troublemaker walking into one steps round it
 * (`opsStepAround`). They stand until the operation ends.
 */
export const OPS_PERIMETER_ID = 0x4180;
export const OPS_PERIMETER = { dx: 300, dz: -60, hw: 70, hd: 20, h: 110 } as const;

/** The extraction post's solid footprint (the tripod's feet), drawn `dz` behind the node. */
export const OPS_POST_ID = 0x4182;
export const OPS_POST = { dz: -30, hw: 40, hd: 16, h: 150 } as const;

/** Is this surface one the Safeguard view draws (the perimeter barriers, the extraction post)? */
export const opsPerimeterSurface = (id: number) =>
  id === OPS_PERIMETER_ID || id === OPS_PERIMETER_ID + 1 || id === OPS_POST_ID;

function raisePerimeter(world: World, g: GuardState): void {
  const p = OPS_PERIMETER;
  for (const side of [-1, 1]) {
    const id = OPS_PERIMETER_ID + (side > 0 ? 1 : 0);
    if (world.environment.surfaces.some((x) => x.id === id)) continue;
    world.environment.surfaces.push({
      id,
      x: g.x + side * fx(p.dx),
      z: g.z + fx(p.dz),
      hw: fx(p.hw),
      hd: fx(p.hd),
      h: fx(p.h),
      cracked: false,
      impacts: 0,
    });
  }
}

/** Frames between two entries: phase 2's units trickle in over part of the extraction. */
function entryGap(world: World): number {
  const s = world.ops!;
  const base = OPS_DATA.defeat.entryGap;
  if (s.act !== 1) return base;
  const n = s.manifest.acts[1]!.units.reduce((k, u) => k + u.count, 0);
  const span = Math.trunc((G().extraction * G().spread) / 100);
  return Math.max(base, Math.trunc(span / Math.max(1, n - 1)));
}

function endPhase(world: World): void {
  const s = world.ops!;
  const g = s.guard!;
  s.clean.push(s.downInAct === 0 ? 1 : 0);
  for (const b of world.bodies)
    if (b.team === 'enemy' && b.state === MoveState.Surrender && !b.ko) {
      b.state = MoveState.Flee;
      b.stateFrame = 0;
    }
  // A co-op hero down in a phase stands up with the next one (no one is left out).
  for (const f of opsHeroes(world))
    if (f.ko || f.state === MoveState.Defeated) {
      opsStandUp(f);
      s.lastHealth[f.slot] = f.health;
    }
  g.channels = [];
  if (s.act === 0) {
    opsLog(world, OpsEvent.Perimeter, 0);
    raisePerimeter(world, g);
    beginPhase(world, 1);
    return;
  }
  if (s.act === 1) {
    beginPhase(world, 2);
    return;
  }
  s.phase = OpsPhase.Transfer;
  s.since = world.frame;
  g.transfer = world.frame;
  for (const k of g.hold.keys()) g.hold[k] = -1;
  opsLog(world, OpsEvent.Responders, 0);
}

/** Frames of the whole transfer: the walk in, the care at the target, the walk out. */
export function opsTransferFrames(world: World): number {
  const g = world.ops!.guard!;
  return 2 * walkFrames(g) + G().responders.care;
}
function walkFrames(g: GuardState): number {
  // From just outside the view at the extraction edge to the target.
  const from = Math.abs(g.x - g.ex) + fx(420);
  return Math.ceil(from / fx(G().responders.speed));
}

/**
 * One frame of a Safeguard operation (the encounter calls it in place of stepOps): entries, the
 * extraction, the objective channels, the stabilization holds, the phase ends, the transfer.
 */
export function stepGuard(world: World): void {
  const s = world.ops!;
  const g = s.guard!;
  opsTrack(world);
  if (g.failed) return;
  // A hold ends when its hero is struck, grabbed or let go (the state changed).
  for (const f of opsHeroes(world))
    if ((g.hold[f.slot] ?? -1) >= 0 && f.state !== MoveState.Channel) g.hold[f.slot] = -1;
  switch (s.phase) {
    case OpsPhase.Before:
      if (world.frame - s.since >= G().firstAct) beginPhase(world, 0);
      return;
    case OpsPhase.Act: {
      opsSettleDowned(world);
      opsStepAround(world);
      opsStepEntries(world, entryGap(world));
      if (s.act === 1 && g.progress < g.need) {
        g.progress += 1;
        if (g.progress === g.need) opsLog(world, OpsEvent.Inbound, 0);
      }
      stepChannels(world);
      if (g.failed) return;
      if (opsActOver(world) && (s.act !== 1 || g.progress >= g.need)) endPhase(world);
      return;
    }
    case OpsPhase.Transfer:
      if (world.frame - g.transfer >= opsTransferFrames(world)) {
        s.phase = OpsPhase.Done;
        s.since = world.frame;
        world.encounter!.result = 1; // Result.Cleared
        opsLog(world, OpsEvent.Cleared, s.act);
      }
      return;
    default:
      return;
  }
}

// --- the warned objective channel (RO-9) --------------------------------------------------------

function cooling(g: GuardState, id: number, frame: number): boolean {
  for (let i = 0; i + 1 < g.cool.length; i += 2)
    if (g.cool[i] === id && g.cool[i + 1]! > frame) return true;
  return false;
}

function cool(g: GuardState, id: number, until: number): void {
  for (let i = 0; i + 1 < g.cool.length; i += 2)
    if (g.cool[i] === id) {
      g.cool[i + 1] = until;
      return;
    }
  g.cool.push(id, until);
}

/** An enemy that may be offered the objective channel now. */
function free(world: World, f: Fighter): boolean {
  const g = world.ops!.guard!;
  return (
    f.team === 'enemy' &&
    !f.ko &&
    g.attackers.includes(f.hero) &&
    !!profileOf(f) &&
    (f.state === MoveState.Idle || f.state === MoveState.Walk) &&
    f.threat === 0 &&
    !nonCombatant(f) &&
    !f.ext?.disguised &&
    !f.ext?.rider
  );
}

/** At most one attacker at a time solo, two staggered in co-op (§5.5.5). */
function channelLimit(world: World): number {
  return world.ops!.manifest.players > 1 ? 2 : 1;
}

function completeChannel(world: World, c: GuardChannel): void {
  const g = world.ops!.guard!;
  g.completed += 1;
  // SAFEPASSAGE stops the ladder at Critical (spec §10).
  const cap = sessionCheat(world, Cheat.SAFEPASSAGE) ? GuardBand.Critical : GuardBand.Lost;
  g.band = Math.min(cap, g.band + 1);
  g.worst = Math.max(g.worst, g.band);
  // One event, one band: every other channel stops without counting and waits (the M30 grace).
  g.channels = [];
  g.readyAt = world.frame + G().grace;
  cool(g, c.actor, world.frame + G().cooldown);
  opsLog(world, OpsEvent.BandDown, g.band, c.actor);
  if (g.band >= GuardBand.Lost) {
    g.failed = true;
    for (const k of g.hold.keys()) g.hold[k] = -1;
    world.encounter!.result = 2; // Result.Defeated: the operation failed
    opsLog(world, OpsEvent.TargetLost, g.band, c.actor);
  }
}

function stepChannels(world: World): void {
  const s = world.ops!;
  const g = s.guard!;
  for (const c of [...g.channels]) {
    const f = world.bodies.find((b) => b.id === c.actor);
    const ok =
      !!f &&
      !f.ko &&
      (f.state === MoveState.Idle || f.state === MoveState.Walk) &&
      !nonCombatant(f);
    if (!ok) {
      g.channels.splice(g.channels.indexOf(c), 1);
      if (c.working) {
        // Any hit, grab, throw or block interrupts it (RO-9).
        g.interrupted += 1;
        cool(g, c.actor, world.frame + G().cooldown);
        g.readyAt = Math.max(g.readyAt, world.frame + REOFFER);
        opsLog(world, OpsEvent.ChannelStopped, c.actor);
      } else cool(g, c.actor, world.frame + REOFFER);
      continue;
    }
    if (!c.working) {
      if (world.frame - c.since > G().approach) {
        g.channels.splice(g.channels.indexOf(c), 1);
        cool(g, c.actor, world.frame + G().cooldown);
      }
      continue;
    }
    c.progress += 1;
    if (c.progress >= G().tell) {
      completeChannel(world, c);
      return;
    }
  }
  if (s.phase !== OpsPhase.Act || world.frame < g.readyAt) return;
  if (g.channels.length >= channelLimit(world)) return;
  const first = g.channels[0];
  if (first && world.frame - first.since < G().stagger) return;
  const busy = new Set(g.channels.map((c) => c.actor));
  let best: Fighter | null = null;
  let bestD = 0;
  for (const f of world.bodies) {
    if (busy.has(f.id) || !free(world, f) || cooling(g, f.id, world.frame)) continue;
    const dist = Math.abs(f.x - g.x) + Math.abs(f.z - g.z);
    if (best === null || dist < bestD || (dist === bestD && f.id < best.id)) {
      best = f;
      bestD = dist;
    }
  }
  if (!best) return;
  g.channels.push({
    actor: best.id,
    side: best.x >= g.x ? 1 : -1,
    working: false,
    progress: 0,
    since: world.frame,
  });
}

/**
 * The enemy AI's hook: an enemy offered the objective channel walks to its spot beside the
 * target, then holds its wind-up toward it behind the warning ring. True while it is busy.
 */
export function stepGuardActor(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const g = world.ops?.guard;
  if (!g) return false;
  const c = g.channels.find((x) => x.actor === f.id);
  if (!c) return false;
  if (!c.working) {
    const sx = g.x + c.side * fx(G().reach);
    if (!walkTo(f, prof, sx, g.z, fx(14), fx(10))) return true;
    c.working = true;
    c.progress = 0;
    g.started += 1;
    opsLog(world, OpsEvent.ChannelStart, f.id);
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  face(f, g.x);
  return true;
}

// --- the midpoint stabilization (RO-10) ----------------------------------------------------------

/** Is the one stabilization offered now (from the extraction's midpoint, below the top band)? */
export function opsStabilizeOffered(world: World): boolean {
  const s = world.ops;
  const g = s?.guard;
  if (!s || !g || g.stabilized || g.failed || s.phase !== OpsPhase.Act) return false;
  if (g.band === GuardBand.Top || g.band >= GuardBand.Lost) return false;
  return s.act >= 2 || (s.act === 1 && g.progress * 100 >= g.need * G().stabilizeAt);
}

/** The stabilization kit is out (from the midpoint until it is used). */
export function opsKitOut(world: World): boolean {
  const s = world.ops;
  const g = s?.guard;
  if (!s || !g || g.stabilized || s.phase !== OpsPhase.Act) return false;
  return s.act >= 2 || (s.act === 1 && g.progress * 100 >= g.need * G().stabilizeAt);
}

function near(world: World, f: Fighter): boolean {
  const g = world.ops!.guard!;
  return (
    Math.abs(f.x - g.x) <= fx(G().holdReach.x) &&
    Math.abs(f.z - g.z) <= fx(G().holdReach.z) &&
    f.y <= 0
  );
}

/** The hold a hero beside the target would start now (HUD prompt): true when offered here. */
export function opsGuardHint(world: World, f: Fighter): boolean {
  return f.team === 'hero' && !f.ko && opsStabilizeOffered(world) && near(world, f);
}

/** Neutral Interact beside the target starts the stabilization hold. */
export function opsGuardInteract(world: World, f: Fighter): boolean {
  const g = world.ops?.guard;
  if (!g || !opsGuardHint(world, f)) return false;
  g.hold[f.slot] = 0;
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (g.x !== f.x) f.facing = g.x > f.x ? 1 : -1;
  opsLog(world, OpsEvent.HoldStart, f.slot);
  return true;
}

export function opsGuardHolding(world: World, f: Fighter): boolean {
  return (world.ops?.guard?.hold[f.slot] ?? -1) >= 0;
}

/** One frame of the hold: Interact stays held and the hero stays beside the target. */
export function stepGuardHold(world: World, f: Fighter, input: FrameInput): void {
  const g = world.ops!.guard!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  const still =
    (input.held & ActionBit.Interact) !== 0 && opsStabilizeOffered(world) && near(world, f);
  if (!still) {
    g.hold[f.slot] = -1;
    f.state = MoveState.Idle;
    f.stateFrame = 0;
    return;
  }
  g.hold[f.slot]! += 1;
  if (g.hold[f.slot]! < G().stabilize) return;
  g.band = Math.max(GuardBand.Top, g.band - 1);
  g.stabilized = true;
  for (const k of g.hold.keys()) g.hold[k] = -1;
  for (const h of opsHeroes(world))
    if (h.state === MoveState.Channel && h.id !== f.id) h.state = MoveState.Idle;
  f.state = MoveState.Idle;
  f.stateFrame = 0;
  opsLog(world, OpsEvent.Stabilized, g.band, f.slot);
}

// --- riders around the target (Guo 2026-12-30) ----------------------------------------------------

/** Half the depth a rider's lane must keep from the target's line (its lane width included). */
function laneHalf(f: Fighter): number {
  return fx(G().targetHalf.z) + (profileOf(f)?.mount?.lane ?? fx(70));
}

/**
 * The lane a rider marks: the hero's line, unless that line runs through the target. On the
 * target's line the rider comes only when the hero stands between it and the target with room
 * to brake (the pass brakes and turns before the target); otherwise it takes the nearest free
 * line beside the target, so standing next to the target shields the hero from the ride only
 * for as long as no troublemaker on foot reaches it.
 */
function guardLane(world: World, f: Fighter, lane: number, hero: Fighter | undefined): number {
  const g = world.ops?.guard;
  const r = f.ext?.rider;
  if (!g || !r) return lane;
  const half = laneHalf(f);
  if (Math.abs(lane - g.z) >= half) return lane;
  const dir = r.dir;
  const ahead = (g.x - f.x) * dir;
  const stopX = g.x - dir * fx(G().brakeGap);
  // The target lies behind the rider: the pass rides away from it.
  if (ahead <= 0) return lane;
  if (hero && (hero.x - f.x) * dir > 0 && (stopX - hero.x) * dir > BODY_HALF_W * 2) return lane;
  // The nearest free line toward the hero's side of the target, inside the floor.
  const up = g.z - half;
  const down = g.z + half;
  const fitsUp = up >= world.bounds.minZ;
  const fitsDown = down <= world.bounds.maxZ;
  const towardUp = lane <= g.z;
  if (fitsUp && (towardUp || !fitsDown)) return up;
  if (fitsDown) return down;
  return lane;
}

/** A rider on the target's line, the target ahead within the braking gap: it brakes and turns. */
function guardStop(world: World, f: Fighter): boolean {
  const g = world.ops?.guard;
  const r = f.ext?.rider;
  if (!g || !r) return false;
  if (Math.abs(f.z - g.z) >= laneHalf(f)) return false;
  const ahead = (g.x - f.x) * r.dir;
  return ahead > 0 && ahead <= fx(G().brakeGap);
}

// --- what presentation reads ------------------------------------------------------------------------

/** Where a responder stands during the transfer and what it does. */
export const ResponderPose = { Walk: 0, Care: 1, Carry: 2 } as const;
export interface GuardResponder {
  x: number;
  z: number;
  pose: number;
  facing: number;
}

/**
 * The transfer on screen (presentation walkers, review 36 check 9): the lead and the medic walk
 * in from the extraction edge, care for the target (`care` frames), then walk off with the person
 * (who walks beside the medic) or with the object in the transport case (the lead carries it).
 */
export function opsTransfer(world: World): {
  lead: GuardResponder;
  medic: GuardResponder;
  /** The person's place while leaving (null: still at the node, or an object). */
  person: GuardResponder | null;
  /** 0 walking in, 1 at the target, 2 walking off. */
  step: number;
  /** Frames into the current step. */
  t: number;
} | null {
  const s = world.ops;
  const g = s?.guard;
  if (!s || !g || g.transfer < 0) return null;
  const sp = fx(G().responders.speed);
  const w = walkFrames(g);
  const t = world.frame - g.transfer;
  const toward = -g.edge;
  const away = g.edge;
  // The one who cares for the target stops a step from it (the medic for a person, the lead for
  // an object); the other stands a little further toward the exit.
  const near = g.edge * fx(100);
  const far = g.edge * fx(190);
  const leadAt = g.person ? far : near;
  const medicAt = g.person ? near : far;
  const leadZ = g.z - fx(24);
  const medicZ = g.z + fx(24);
  if (t < w) {
    // Both walk in together from just outside the view at the extraction edge.
    const d = g.edge * (Math.abs(g.x - g.ex) + fx(420)) + toward * sp * t;
    const stop = (at: number) => (toward < 0 ? Math.max(at, d) : Math.min(at, d));
    return {
      lead: { x: g.x + stop(leadAt), z: leadZ, pose: ResponderPose.Walk, facing: toward },
      medic: { x: g.x + stop(medicAt), z: medicZ, pose: ResponderPose.Walk, facing: toward },
      person: null,
      step: 0,
      t,
    };
  }
  if (t < w + G().responders.care)
    return {
      lead: { x: g.x + leadAt, z: leadZ, pose: ResponderPose.Care, facing: toward },
      medic: { x: g.x + medicAt, z: medicZ, pose: ResponderPose.Care, facing: toward },
      person: null,
      step: 1,
      t: t - w,
    };
  const k = t - w - G().responders.care;
  const d = away * sp * k;
  return {
    lead: {
      x: g.x + leadAt + d,
      z: leadZ,
      pose: g.person ? ResponderPose.Walk : ResponderPose.Carry,
      facing: away,
    },
    medic: { x: g.x + medicAt + d, z: medicZ, pose: ResponderPose.Walk, facing: away },
    person: g.person ? { x: g.x + d, z: g.z, pose: ResponderPose.Walk, facing: away } : null,
    step: 2,
    t: k,
  };
}

/** What the HUD and the guide need of a Safeguard operation. */
export interface GuardView {
  target: string;
  person: boolean;
  band: number;
  worst: number;
  /** Extraction progress (0 to 1000). */
  progress: number;
  stabilized: boolean;
  offered: boolean;
  kit: boolean;
  /** The channels: actor, working, share done (0 to 1000). */
  channels: { actor: number; working: boolean; share: number }[];
  /** Each slot's hold share (0 to 1000; -1 none). */
  holds: number[];
  transfer: boolean;
  failed: boolean;
  /** The target and extraction nodes in px. */
  x: number;
  z: number;
  ex: number;
  ez: number;
  edge: number;
}

export function opsGuardView(world: World): GuardView | null {
  const g = world.ops?.guard;
  if (!g) return null;
  const px = (v: number) => Math.round(v / 256);
  return {
    target: OPS_DATA.targets[g.target]?.id ?? '',
    person: g.person,
    band: g.band,
    worst: g.worst,
    progress: Math.trunc((g.progress * 1000) / g.need),
    stabilized: g.stabilized,
    offered: opsStabilizeOffered(world),
    kit: opsKitOut(world),
    channels: g.channels.map((c) => ({
      actor: c.actor,
      working: c.working,
      share: c.working ? Math.trunc((c.progress * 1000) / G().tell) : 0,
    })),
    holds: g.hold.map((h) => (h < 0 ? -1 : Math.trunc((h * 1000) / G().stabilize))),
    transfer: g.transfer >= 0,
    failed: g.failed,
    x: px(g.x),
    z: px(g.z),
    ex: px(g.ex),
    ez: px(g.ez),
    edge: g.edge,
  };
}

/**
 * Lesson AZ5b: the next-step guide of a Safeguard operation (`guide.next.<step>`; numbers never
 * renumber): the first group on its way, the perimeter fight, a warned attack on the target (an
 * arrow to the attacker), the extraction with its share, the stabilization offered, the last
 * group, the responders arriving. Never silent until the operation is over.
 */
export const GuardGuideStep = {
  Coming: 48,
  Perimeter: 49,
  Stop: 50,
  Extraction: 51,
  Stabilize: 52,
  Final: 53,
  Responders: 54,
  Clear: 55,
} as const;

export function opsGuardGuide(world: World): {
  step: number;
  left: number;
  x: number | null;
  z: number | null;
} | null {
  const s = world.ops;
  const g = s?.guard;
  const enc = world.encounter;
  if (!s || !g || !enc || enc.result !== 0) return null;
  const px = (v: number) => Math.round(v / 256);
  const at = (step: number, left: number, f?: { x: number; z: number }) => ({
    step,
    left,
    x: f ? px(f.x) : null,
    z: f ? px(f.z) : null,
  });
  if (s.phase === OpsPhase.Before) return at(GuardGuideStep.Coming, 0);
  if (s.phase === OpsPhase.Transfer) return at(GuardGuideStep.Responders, 0);
  if (s.phase !== OpsPhase.Act) return null;
  const working = g.channels.find((c) => c.working);
  const actor = working ? world.bodies.find((b) => b.id === working.actor) : undefined;
  if (actor) {
    const inView = actor.x >= enc.viewMin && actor.x <= enc.viewMax;
    return at(GuardGuideStep.Stop, 0, inView ? undefined : actor);
  }
  if (opsStabilizeOffered(world)) return at(GuardGuideStep.Stabilize, 0, { x: g.x, z: g.z });
  const left = s.queue.length + opsStanding(world).length;
  if (s.act === 0) return at(GuardGuideStep.Perimeter, left);
  if (s.act === 1) {
    if (g.progress >= g.need) return at(GuardGuideStep.Clear, left);
    return at(GuardGuideStep.Extraction, Math.trunc((g.progress * 100) / g.need));
  }
  return at(GuardGuideStep.Final, left);
}

/** Lab only: the extraction completes now (the next phase can be checked without waiting). */
export function opsLabExtraction(world: World): void {
  const g = world.ops?.guard;
  if (g && world.ops!.act === 1) g.progress = g.need;
}

/** Lab only: one band down at once (as a completed channel), to check the bands and failure. */
export function opsLabBand(world: World): void {
  const g = world.ops?.guard;
  if (!g || g.failed) return;
  completeChannel(world, { actor: 0, side: 1, working: true, progress: 0, since: world.frame });
}

/** Canonical bytes of the Safeguard state (hashWorld). */
export function encodeGuard(w: ByteWriter, world: World): void {
  const g = world.ops?.guard;
  if (!g) return;
  w.u8(0x47);
  for (const v of [g.target, g.x, g.z, g.ex, g.ez, g.edge, g.band, g.worst, g.progress, g.need])
    w.i32(v);
  w.u8(g.stabilized ? 1 : 0);
  for (const h of g.hold) w.i32(h);
  w.u32(g.channels.length);
  for (const c of g.channels)
    for (const v of [c.actor, c.side, c.working ? 1 : 0, c.progress, c.since]) w.i32(v);
  w.i32(g.readyAt);
  w.u32(g.cool.length);
  for (const v of g.cool) w.i32(v);
  w.u32(g.attackers.length);
  for (const v of g.attackers) w.i32(v);
  for (const v of [g.started, g.completed, g.interrupted, g.transfer]) w.i32(v);
  w.u8(g.failed ? 1 : 0);
}

/** Is `f` working (or walking to) the objective channel? */
export function opsGuardActor(world: World, f: Fighter): GuardChannel | undefined {
  return world.ops?.guard?.channels.find((c) => c.actor === f.id);
}

/** The kit id of a body (for names on the warning). */
export function opsGuardKit(f: Fighter): string {
  return ENEMIES[f.hero]?.id ?? '';
}
