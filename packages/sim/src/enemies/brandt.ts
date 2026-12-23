/**
 * M36d Hollis Brandt, the Procurement Recovery Marshal (Stage 6 spec §19, §20, §24.1; plan
 * docs/superpowers/plans/2026-12-16-m36d-stage6-brandt-and-the-reveal.md, decisions 2–9). His
 * three phases, gear, strikes, throws, Resolve, Stagger Breaks and live custody are the shared
 * boss rules (packages/data/enemies/brandt.yaml); this module adds what only his fight has:
 *
 * - **Weapon recovery** (Reclaim the Assets): two warned windows. He walks to a firearm lying on
 *   the floor (the compact automatic or the revolver; never the heavy gun), crouches for it and
 *   takes it with its exact rounds. A hit during the crouch stops it and leaves him open (the
 *   punish window). He fires warned shots until it is empty, then tosses it aside.
 * - **The disarm counter**: warned, against a hero holding a weapon; the weapon lands at a safe
 *   spot within reach (`safeDisarm`), never broken and never removed.
 * - **One concussion grenade**, armed and thrown underarm (its area shows for the fuse).
 * - **The withdrawal order** at the start of Cut the Line: the earpiece thrown down, any firearm
 *   he holds dropped loose, then *The Line Is Cut* once nothing hostile is under way (the game
 *   holds the clock while the stills play; the simulation only records the frame).
 * - **One extraction attempt** at low Resolve: the signal and the designated setup attack, the
 *   run to the perimeter gate and a channel there. Interrupted: a Stagger Break. Completed: a
 *   short visible defence where he stands; he never leaves and never regains Resolve.
 * - **The Reversal Chain** of *Leverage Reversed*: armed by an Exact Block or a Counter on the
 *   setup attack, set by interrupting the channel before the deadline (the earlier of his return
 *   to neutral and 4 s), complete with the live capture in the same attempt.
 * - **The shield** breaks on its finite Guard and lies where it fell; while the phase's Health
 *   is held at its floor, every hit wears the shield too, so the phase never stalls.
 */
import { fx } from '../math/fixed';
import {
  type BossState,
  BrandtEvent,
  BrandtExtract,
  BrandtRecover,
  type BrandtRec,
  ChainState,
  type Fighter,
  Flight,
  ItemState,
  MoveState,
  Special,
  type World,
} from '../world/types';
import type { ActionDef, EnemyProfile } from '../combat/types';
import { WEAPONS, weaponIndex } from '../combat/armory';
import { ITEM, claim, heldItem, letGo, logWeapon, spawnItem } from '../combat/held';
import { startAction } from '../combat/actions';
import { enter, interrupt } from '../combat/reactions';
import { phaseFloor } from '../combat/damage';
import { kitOf } from '../combat/roster';
import { WeaponEvent } from '../world/types';
import { gearBroken } from '../shared/fighters';
import { CustodyState, custodyRecord } from '../shared/m33state';
import { ARENAS, actionIndex, livingHeroes, profileOf } from './data';

/** M36d candidates (frames at 60 Hz, pixels). */
export const BRANDT = {
  /** Recovery windows in Reclaim the Assets. */
  windows: 2,
  /** The first window opens this long into the phase, the next this long after one ends. */
  firstWindow: 180,
  windowGap: 420,
  /** No firearm on the floor: the window is looked for again after this. */
  windowRetry: 60,
  /** A recovery walk that has not reached the firearm by then is given up. */
  walkLimit: 900,
  /** The punish window of an interrupted recovery (hit-stun frames). */
  recoverPunish: 75,
  /** The pose of tossing an emptied firearm aside. */
  toss: 24,
  /** He sets a recovered firearm down loose (rounds kept) after holding it this long. */
  holdLimit: 600,
  /** The withdrawal order (LINE 0) and the quiet after *The Line Is Cut*. */
  order: 90,
  revealGrace: 45,
  /** The extraction attempt: Resolve at or below this percent of the phase's maximum. */
  extractBelow: 25,
  /** The signal gives the setup attack this long to reach its hero; the run this long. */
  signalLimit: 300,
  runLimit: 300,
  /** Sprint speed of the run to the gate (px per frame) and how close counts as there. */
  runX: 8,
  runZ: 4,
  gateReach: 24,
  /** The short visible defence after a completed extraction. */
  defend: 90,
  /** The Reversal Chain's deadline after the setup defence (4 s). */
  chainWindow: 240,
  /** Where an interrupted recovery or a disarm sets a weapon down: this far from the wall. */
  margin: 120,
} as const;

/** Firearms he may recover (the heavy gun and anything generated never). */
const RECOVERABLE = new Set(['compact-auto', 'six-round-sidearm']);

export function brandtOf(world: World): BrandtRec | undefined {
  return world.encounter?.boss?.brandt;
}

/** Is this fighter the boss with a Brandt record? */
export function isBrandt(world: World, f: Fighter): boolean {
  const b = world.encounter?.boss;
  return !!b?.brandt && b.id === f.id;
}

/** A fresh record for his kit; other bosses have none (they encode as before). */
export function newBrandt(): BrandtRec {
  return {
    windows: 0,
    windowAt: -1,
    recover: BrandtRecover.None,
    target: 0,
    recovered: 0,
    stopped: 0,
    heldAt: -1,
    lastGun: 0,
    tossAt: -1,
    grenade: 0,
    disarms: 0,
    shieldAt: -1,
    shieldX: 0,
    shieldZ: 0,
    line: -1,
    reveal: -1,
    extract: BrandtExtract.None,
    extractAt: -1,
    defendUntil: -1,
    chain: ChainState.None,
    chainBy: 0,
    setBy: 0,
    chainUntil: -1,
    labArmed: false,
    log: { kind: BrandtEvent.None, frame: 0, a: 0, b: 0 },
  };
}

function log(world: World, r: BrandtRec, kind: number, a = 0, b = 0): void {
  r.log = { kind, frame: world.frame, a, b };
}

/** Appends the record to the canonical encoding (only Brandt's fight has one). */
export function encodeBrandt(
  w: { i32(v: number): void; u8(v: number): void; u32(v: number): void },
  r: BrandtRec,
): void {
  for (const v of [
    r.windows,
    r.windowAt,
    r.recover,
    r.target,
    r.recovered,
    r.stopped,
    r.heldAt,
    r.lastGun,
    r.tossAt,
    r.grenade,
    r.disarms,
    r.shieldAt,
    r.shieldX,
    r.shieldZ,
    r.line,
    r.reveal,
    r.extract,
    r.extractAt,
    r.defendUntil,
    r.chain,
    r.chainBy,
    r.setBy,
    r.chainUntil,
    r.log.kind,
    r.log.frame,
    r.log.a,
    r.log.b,
  ])
    w.i32(v);
  w.u8(r.labArmed ? 1 : 0);
}

// --- every frame (before his own step, even in custody) ----------------------------------------

/**
 * The shield's break and where it lies, the chain's deadline and its completion with the live
 * capture. Runs from stepBoss before anything else, so it also sees him in custody.
 */
export function brandtFrame(world: World, f: Fighter): void {
  const r = brandtOf(world);
  if (!r) return;
  if (r.shieldAt < 0 && gearBroken(f)) {
    r.shieldAt = world.frame;
    r.shieldX = f.x + f.facing * fx(60);
    r.shieldZ = f.z + fx(12);
    log(world, r, BrandtEvent.ShieldBroken);
  }
  if (r.chain === ChainState.Armed && world.frame > r.chainUntil) expire(world, r);
  const c = custodyRecord(world, f.id);
  // Guo 2026-12-23 (M36e): beaten in Cut the Line before the reveal's calm frame, he no longer
  // walks on by his own step (it used to play the reveal from there); the reveal is still due,
  // once nothing hostile is under way.
  const b = world.encounter?.boss;
  if (r.reveal < 0 && b?.phase === 2 && c && c.state !== CustodyState.Combatant && calm(world)) {
    r.reveal = world.frame;
    log(world, r, BrandtEvent.Reveal);
  }
  if (r.chain === ChainState.Set && c && c.state !== CustodyState.Combatant) {
    r.chain = ChainState.Complete;
    log(world, r, BrandtEvent.ChainComplete, 0, r.setBy);
  }
}

function expire(world: World, r: BrandtRec): void {
  r.chain = ChainState.Expired;
  log(world, r, BrandtEvent.ChainExpired, 0, r.chainBy);
}

// --- his step (actionable, before defense planning and attacks) --------------------------------

const quiet = (f: Fighter) => {
  f.vx = 0;
  f.vz = 0;
  if (f.state !== MoveState.Guard) f.state = MoveState.Idle;
};

function nearestHero(world: World, f: Fighter): Fighter | undefined {
  let best: Fighter | undefined;
  let bestD = 0;
  for (const h of livingHeroes(world)) {
    const d = Math.abs(h.x - f.x) + Math.abs(h.z - f.z);
    if (!best || d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);

/** Nothing hostile is under way: no attack, hold, shot, live grenade, and no hero held. */
export function calm(world: World): boolean {
  for (const e of world.bodies) {
    if (e.team !== 'enemy' || e.ko) continue;
    if (e.state === MoveState.Attack || e.state === MoveState.Grabbing) return false;
  }
  if (world.projectiles.some((p) => world.bodies.find((o) => o.id === p.owner)?.team === 'enemy'))
    return false;
  if (world.items.some((i) => i.state !== ItemState.Gone && i.fuseAt !== undefined && i.fuseAt > 0))
    return false;
  return livingHeroes(world).every(
    (h) => h.state !== MoveState.Grabbed && h.state !== MoveState.Restrained,
  );
}

/**
 * One actionable frame of Brandt before his defense planning and attacks: the withdrawal order
 * and the reveal, the extraction attempt, the recovery windows, tossing an empty firearm and
 * steering the disarm counter. Returns true while he is busy with one of them.
 */
export function stepBrandt(
  world: World,
  f: Fighter,
  prof: EnemyProfile,
  target: Fighter | undefined,
): boolean {
  const b = world.encounter?.boss;
  const r = b?.brandt;
  if (!b || !r || b.id !== f.id || b.pending || b.shift > 0 || b.stagger > 0) return false;
  const frame = world.frame;
  // An emptied firearm is tossed aside (RECOVER 3); nothing refills it.
  const held = heldItem(world, f);
  const long = r.heldAt >= 0 && frame - r.heldAt >= BRANDT.holdLimit;
  if (held && WEAPONS[held.def]?.class === 'firearm' && (held.ammo <= 0 || long)) {
    dropAhead(world, f, fx(90));
    r.tossAt = frame;
    r.heldAt = -1;
    log(world, r, BrandtEvent.Tossed, held.id, held.ammo);
  }
  if (frame - r.tossAt < BRANDT.toss && r.tossAt >= 0) {
    quiet(f);
    return true;
  }
  if (b.phase === 2) return stepCutTheLine(world, f, prof, b, r, target);
  if (b.phase === 1) return stepReclaim(world, f, prof, r, target);
  return false;
}

/** Puts the held item down ahead of him, inside the room. */
function dropAhead(world: World, f: Fighter, ahead: number): void {
  const item = heldItem(world, f);
  if (!item) return;
  letGo(f, item);
  item.state = ItemState.Ground;
  item.flight = Flight.Drop;
  item.x = clampX(world, f.x + f.facing * ahead);
  item.z = f.z;
  item.y = 0;
  item.vx = 0;
  item.vy = 0;
  f.wkit = -1;
}

const clampX = (world: World, x: number) =>
  Math.max(
    world.bounds.minX + fx(BRANDT.margin),
    Math.min(world.bounds.maxX - fx(BRANDT.margin), x),
  );

// --- Reclaim the Assets --------------------------------------------------------------------------

/** A firearm on the floor he may recover (exact rounds left, not reserved for a hero). */
export function recoverable(
  world: World,
  avoid = 0,
): { id: number; x: number; z: number } | undefined {
  let best: { id: number; x: number; z: number } | undefined;
  // The firearm he last set down only when no other lies on the floor.
  for (const i of [...world.items].sort(
    (p, q) => Number(p.id === avoid) - Number(q.id === avoid),
  )) {
    if (i.state !== ItemState.Ground || i.ammo <= 0) continue;
    if (!RECOVERABLE.has(WEAPONS[i.def]?.id ?? '')) continue;
    if (i.reserveFor !== 0 && world.frame < i.reserveUntil) continue;
    if (!best) best = { id: i.id, x: i.x, z: i.z };
  }
  return best;
}

function stepReclaim(
  world: World,
  f: Fighter,
  prof: EnemyProfile,
  r: BrandtRec,
  target: Fighter | undefined,
): boolean {
  const frame = world.frame;
  if (r.windowAt < 0) r.windowAt = frame + BRANDT.firstWindow;
  if (r.recover === BrandtRecover.Walk) {
    const it = world.items.find((i) => i.id === r.target);
    if (!it || it.state !== ItemState.Ground || frame - r.windowAt > BRANDT.walkLimit) {
      // A hero took it (or it is out of his way): the window closes.
      endWindow(world, r);
      return false;
    }
    const side = f.x <= it.x ? -1 : 1;
    const there = walkStep(f, prof, it.x + side * fx(40), it.z, fx(12), fx(10));
    if (!there) return true;
    f.facing = side > 0 ? -1 : 1;
    const i = actionIndex(f, 'brandt-recover');
    if (i < 0) return false;
    startAction(f, i);
    f.aiAttack = -1;
    f.special = Special.Recover;
    r.recover = BrandtRecover.Crouch;
    return true;
  }
  if (r.recover === BrandtRecover.None && r.windows < BRANDT.windows && frame >= r.windowAt) {
    if (f.item !== 0) return false;
    const it = recoverable(world, r.lastGun);
    if (!it) {
      r.windowAt = frame + BRANDT.windowRetry;
      if ((frame - BRANDT.firstWindow) % 600 === 0)
        log(world, r, BrandtEvent.WindowPassed, r.windows + 1);
      return false;
    }
    r.windows += 1;
    r.recover = BrandtRecover.Walk;
    r.target = it.id;
    r.windowAt = frame;
    log(world, r, BrandtEvent.Window, r.windows, it.id);
    return true;
  }
  // A recovered firearm is fired (warned) until it is empty, then tossed aside.
  const gun = heldItem(world, f);
  const gunId = gun ? WEAPONS[gun.def]?.id : '';
  if (gunId === 'compact-auto') steer(world, f, 'brandt-auto-burst');
  else if (gunId === 'six-round-sidearm') steer(world, f, 'brandt-revolver-shot');
  // The disarm counter: against a hero holding a weapon, its slot comes up next.
  else if (target && heldItem(world, target)) steer(world, f, 'brandt-disarm');
  return false;
}

function endWindow(world: World, r: BrandtRec): void {
  r.recover = BrandtRecover.None;
  r.target = 0;
  r.windowAt = world.frame + BRANDT.windowGap;
}

/** Walks like walkTo (the profile's walk speed), returning true when there. */
function walkStep(
  f: Fighter,
  prof: EnemyProfile,
  x: number,
  z: number,
  tolX: number,
  tolZ: number,
): boolean {
  const dx = x - f.x;
  const dz = z - f.z;
  const sx = Math.abs(dx) > tolX ? sign(dx) : 0;
  const sz = Math.abs(dz) > tolZ ? sign(dz) : 0;
  f.vx = Math.min(Math.abs(dx), prof.walkX) * sx;
  f.vz = Math.min(Math.abs(dz), prof.walkZ) * sz;
  f.state = sx !== 0 || sz !== 0 ? MoveState.Walk : MoveState.Idle;
  f.x += f.vx;
  f.z += f.vz;
  if (sx !== 0) f.facing = sx;
  return sx === 0 && sz === 0;
}

/** The slot of `action` comes up next in his rotation (the director still decides). */
function steer(world: World, f: Fighter, action: string): void {
  const b = world.encounter!.boss!;
  const list = profileOf(f)?.boss?.phases[b.phase]?.attacks ?? [];
  const slot = list.findIndex((a) => a.action === action);
  if (slot < 0 || f.threat > 0) return;
  if (world.frame < (f.readyAt[slot % 8] ?? 0)) return;
  f.aiStep = slot;
}

/** The recovery crouch ran to its end: he takes the firearm with its exact rounds. */
function recoverDone(world: World, f: Fighter, r: BrandtRec): void {
  const it = world.items.find((i) => i.id === r.target);
  if (it && it.state === ItemState.Ground && f.item === 0 && Math.abs(it.x - f.x) <= fx(140)) {
    claim(world, f, it);
    r.recovered += 1;
    r.heldAt = world.frame;
    r.lastGun = it.id;
    log(world, r, BrandtEvent.Recovered, it.id, it.ammo);
  }
  endWindow(world, r);
}

// --- Cut the Line ------------------------------------------------------------------------------

function stepCutTheLine(
  world: World,
  f: Fighter,
  prof: EnemyProfile,
  b: BossState,
  r: BrandtRec,
  target: Fighter | undefined,
): boolean {
  const frame = world.frame;
  // The withdrawal order: the earpiece thrown down; a firearm in his hands drops loose.
  if (r.line < 0) {
    r.line = frame;
    let dropped = 0;
    const it = heldItem(world, f);
    if (it && WEAPONS[it.def]?.class === 'firearm') {
      dropAhead(world, f, fx(90));
      dropped = 1;
    }
    r.heldAt = -1;
    r.recover = BrandtRecover.None;
    const h = nearestHero(world, f);
    if (h) f.facing = h.x >= f.x ? 1 : -1;
    log(world, r, BrandtEvent.Order, dropped);
  }
  if (frame - r.line < BRANDT.order) {
    quiet(f);
    return true;
  }
  // *The Line Is Cut*: only once nothing hostile is under way (the game holds the clock).
  if (r.reveal < 0) {
    quiet(f);
    if (!calm(world)) return true;
    r.reveal = frame;
    log(world, r, BrandtEvent.Reveal);
    return true;
  }
  if (frame - r.reveal < BRANDT.revealGrace) {
    quiet(f);
    return true;
  }
  // The short visible defence after a completed extraction.
  if (frame < r.defendUntil) {
    const h = nearestHero(world, f);
    if (h && f.state !== MoveState.Guard) {
      f.vx = 0;
      f.vz = 0;
      enter(f, MoveState.Guard, 0);
      f.guardX = h.x >= f.x ? 1 : -1;
      f.guardZ = 0;
      f.guardNeutral = false;
      f.facing = f.guardX;
    }
    f.guardUntil = r.defendUntil;
    return true;
  }
  switch (r.extract) {
    case BrandtExtract.None: {
      if (b.resolve * 100 > BRANDT.extractBelow * b.resolveMax || f.threat > 0) return false;
      r.extract = BrandtExtract.Signal;
      r.extractAt = frame;
      log(world, r, BrandtEvent.Signal);
      return stepSignal(world, f, prof, r, target);
    }
    case BrandtExtract.Signal:
      return stepSignal(world, f, prof, r, target);
    case BrandtExtract.Run:
      return stepRun(world, f, r);
    default:
      return false;
  }
}

/** The signal: the designated setup attack goes to its hero (or the run starts without it). */
function stepSignal(
  world: World,
  f: Fighter,
  prof: EnemyProfile,
  r: BrandtRec,
  target: Fighter | undefined,
): boolean {
  const t = target ?? nearestHero(world, f);
  const i = actionIndex(f, 'brandt-wrist-control');
  if (!t || i < 0 || world.frame - r.extractAt > BRANDT.signalLimit) {
    startRun(world, r);
    return true;
  }
  const a = kitOf(f)!.actions[i]!;
  const reachX = a.hitbox.x + a.hitbox.w - fx(10);
  const side = t.x >= f.x ? 1 : -1;
  if (Math.abs(t.x - f.x) > reachX || Math.abs(t.z - f.z) > a.hitbox.depth) {
    walkStep(f, prof, t.x - side * (reachX - fx(20)), t.z, fx(10), fx(8));
    return true;
  }
  f.facing = side;
  startAction(f, i);
  f.aiAttack = -1;
  f.special = Special.Setup;
  return true;
}

function startRun(world: World, r: BrandtRec): void {
  r.extract = BrandtExtract.Run;
  r.extractAt = world.frame;
  log(world, r, BrandtEvent.Run);
}

/** The perimeter service gate of the room (the right edge when the room names none). */
export function gateOf(world: World): { x: number; z: number } {
  const a = ARENAS[world.encounter?.arena ?? -1];
  const g = a?.marshal?.gate;
  return g ? { x: fx(g.x), z: fx(g.z) } : { x: world.bounds.maxX - fx(160), z: fx(760) };
}

/** The run to the gate, then the channel there. */
function stepRun(world: World, f: Fighter, r: BrandtRec): boolean {
  const g = gateOf(world);
  const dx = g.x - f.x;
  const dz = g.z - f.z;
  const reach = fx(BRANDT.gateReach);
  const there = Math.abs(dx) <= reach && Math.abs(dz) <= fx(10);
  if (!there && world.frame - r.extractAt <= BRANDT.runLimit) {
    f.vx = Math.abs(dx) <= reach ? 0 : sign(dx) * Math.min(Math.abs(dx), fx(BRANDT.runX));
    f.vz = Math.abs(dz) <= fx(10) ? 0 : sign(dz) * Math.min(Math.abs(dz), fx(BRANDT.runZ));
    f.x += f.vx;
    f.z += f.vz;
    if (f.vx !== 0) f.facing = f.vx > 0 ? 1 : -1;
    f.state = MoveState.Walk;
    return true;
  }
  const i = actionIndex(f, 'brandt-extract');
  if (i < 0) return false;
  f.vx = 0;
  f.vz = 0;
  startAction(f, i);
  f.aiAttack = -1;
  f.special = Special.Extract;
  r.extract = BrandtExtract.Channel;
  r.extractAt = world.frame;
  log(world, r, BrandtEvent.Channel);
  return true;
}

// --- specials: completed or interrupted ----------------------------------------------------------

/** One of his specials ran to its end (completeSpecial). Returns true when it was his. */
export function brandtSpecialDone(world: World, f: Fighter, kind: number): boolean {
  const r = isBrandt(world, f) ? brandtOf(world) : undefined;
  if (!r) return false;
  if (kind === Special.Recover) recoverDone(world, f, r);
  else if (kind === Special.Setup) startRun(world, r);
  else if (kind === Special.Extract) {
    r.extract = BrandtExtract.Completed;
    r.extractAt = world.frame;
    r.defendUntil = world.frame + BRANDT.defend;
    // Back to neutral: an armed chain that was not set has run out.
    if (r.chain === ChainState.Armed) expire(world, r);
    log(world, r, BrandtEvent.ExtractDone);
  } else return false;
  return true;
}

/**
 * One of his specials was interrupted without a hit reaching bossHit (a grab, a knockdown):
 * handled when he can act again (specialInterrupted). Returns true when it was his.
 */
export function brandtSpecialStopped(world: World, f: Fighter, kind: number): boolean {
  const r = isBrandt(world, f) ? brandtOf(world) : undefined;
  if (!r) return false;
  if (kind === Special.Recover) {
    r.stopped += 1;
    log(world, r, BrandtEvent.RecoverStopped, r.target, f.lastHitBy);
    endWindow(world, r);
  } else if (kind === Special.Setup) startRun(world, r);
  else if (kind === Special.Extract) stopExtract(world, f, r);
  else return false;
  return true;
}

function stopExtract(world: World, f: Fighter, r: BrandtRec): void {
  r.extract = BrandtExtract.Interrupted;
  r.extractAt = world.frame;
  log(world, r, BrandtEvent.ExtractStopped, 0, f.lastHitBy);
  if (r.chain === ChainState.Armed) {
    if (world.frame <= r.chainUntil) {
      r.chain = ChainState.Set;
      r.setBy = f.lastHitBy;
      log(world, r, BrandtEvent.ChainSet, 0, r.setBy);
    } else expire(world, r);
  }
}

/** What a hit on him does beyond the shared boss rules (bossHit reads it). */
export const BrandtHit = { None: 0, RecoverPunish: 1, ExtractPunish: 2 } as const;

/**
 * A hit on Brandt (from bossHit, before his Resolve pays): a recovery crouch or the extraction
 * channel is stopped at once (the chain reads this frame), and while his Health is held at the
 * phase floor with the shield still up, the hit wears the shield too.
 */
export function brandtHit(world: World, t: Fighter, dmg: number): number {
  const r = isBrandt(world, t) ? brandtOf(world) : undefined;
  if (!r) return BrandtHit.None;
  const b = world.encounter!.boss!;
  if (b.phase === 0 && t.ext && t.ext.gear[0]! > 0) {
    const floor = phaseFloor(world, t);
    if (floor > 0 && t.health <= floor)
      t.ext.gear[0] = Math.max(0, t.ext.gear[0]! - Math.max(1, dmg));
  }
  if (t.state !== MoveState.Attack) return BrandtHit.None;
  if (t.special === Special.Recover) {
    t.special = Special.None;
    r.stopped += 1;
    log(world, r, BrandtEvent.RecoverStopped, r.target, t.lastHitBy);
    endWindow(world, r);
    return BrandtHit.RecoverPunish;
  }
  if (t.special === Special.Extract) {
    t.special = Special.None;
    stopExtract(world, t, r);
    return BrandtHit.ExtractPunish;
  }
  return BrandtHit.None;
}

/** The punish window of an interrupted recovery (after the shared flinch). */
export function recoverPunish(t: Fighter, dir: number): void {
  interrupt(t);
  enter(t, MoveState.Hitstun, BRANDT.recoverPunish);
  t.vx = dir * fx(3);
  t.vz = 0;
}

// --- the chain ---------------------------------------------------------------------------------

/**
 * An Exact Block or a Counter by hero `t` on Brandt's running action (defense.ts): the setup
 * attack after the extraction signal arms the Reversal Chain (or arms it again after it ran out).
 */
export function brandtDefended(world: World, att: Fighter, t: Fighter): void {
  const r = isBrandt(world, att) ? brandtOf(world) : undefined;
  if (!r || att.special !== Special.Setup || r.extract !== BrandtExtract.Signal) return;
  if (r.chain !== ChainState.None && r.chain !== ChainState.Expired) return;
  r.chain = ChainState.Armed;
  r.chainBy = t.id;
  r.setBy = 0;
  r.chainUntil = world.frame + BRANDT.chainWindow;
  log(world, r, BrandtEvent.ChainArmed, 0, t.id);
}

/** Lab: arms the chain for testing (recorded as a fact, never an award). */
export function labArmChain(world: World, slot = 0): boolean {
  const r = brandtOf(world);
  if (!r || r.chain === ChainState.Set || r.chain === ChainState.Complete) return false;
  const h = livingHeroes(world).find((x) => x.slot === slot) ?? livingHeroes(world)[0];
  r.chain = ChainState.Armed;
  r.chainBy = h?.id ?? 0;
  r.chainUntil = world.frame + BRANDT.chainWindow;
  r.labArmed = true;
  log(world, r, BrandtEvent.ChainArmed, 1, r.chainBy);
  return true;
}

/** The run's eligibility for awards (§24.1): integrity paths record facts but never award. */
export interface AwardRun {
  continued: boolean;
  partyChanged: boolean;
}

/**
 * *Leverage Reversed* (§24.1): the chain is complete and the run is eligible: no cheat, no
 * continue, no party change, and not armed by the Lab button. `credited` names every hero who
 * armed or set it (in co-op both, shared credit).
 */
export function leverageReversed(
  world: World,
  run: AwardRun = { continued: false, partyChanged: false },
): { complete: boolean; awarded: boolean; credited: number[] } {
  const r = brandtOf(world);
  if (!r) return { complete: false, awarded: false, credited: [] };
  const complete = r.chain === ChainState.Complete;
  const c = world.cheats;
  const cheat = c.marked || c.used !== 0 || c.session !== 0 || c.hero.some((x) => x !== 0);
  const awarded = complete && !cheat && !run.continued && !run.partyChanged && !r.labArmed;
  const credited = complete ? [...new Set([r.chainBy, r.setBy].filter((x) => x !== 0))] : [];
  return { complete, awarded, credited };
}

// --- the grenade and the disarm ----------------------------------------------------------------

/** The grenade slot committed: the one grenade is spent (never a second). */
export function grenadeCommitted(world: World, f: Fighter): void {
  const r = isBrandt(world, f) ? brandtOf(world) : undefined;
  if (r) r.grenade = 1;
}

/** Slots that do not apply to Brandt now (attackSkipped). */
export function brandtSkips(world: World, f: Fighter, a: ActionDef): boolean {
  const r = isBrandt(world, f) ? brandtOf(world) : undefined;
  if (!r) return false;
  if (a.tags.includes('grenade')) return r.grenade > 0 || f.item !== 0;
  if (a.tags.includes('safeDisarm')) {
    const t = world.bodies.find((x) => x.id === f.targetId);
    return !t || !heldItem(world, t);
  }
  const gun = heldItem(world, f);
  const id = gun ? WEAPONS[gun.def]?.id : '';
  if (a.tags.includes('revolver')) return id !== 'six-round-sidearm';
  if (a.tags.includes('automatic')) return id !== 'compact-auto';
  return false;
}

/** The grenade leaves his hand on the action's first active frame, underarm toward the hero. */
export function brandtActionFrame(world: World, f: Fighter, a: ActionDef, n: number): void {
  if (!a.tags.includes('grenade') || n !== a.startup + 1) return;
  const r = isBrandt(world, f) ? brandtOf(world) : undefined;
  if (!r) return;
  const def = weaponIndex('m24-concussion');
  if (def < 0) return;
  const w = WEAPONS[def]!;
  const item = spawnItem(world, def, f.x + f.facing * fx(40), f.z);
  item.state = ItemState.Flying;
  item.flight = Flight.Throw;
  item.owner = f.id;
  item.lastHolder = f.id;
  item.y = fx(90);
  const t = world.bodies.find((x) => x.id === f.targetId) ?? nearestHero(world, f);
  // A lob that lands about where the hero stands (at most the throw's own speed).
  const air = Math.max(1, Math.trunc((2 * w.throw.lift) / ITEM.gravity) + 6);
  const dist = t ? Math.abs(t.x - item.x) : fx(300);
  item.vx = f.facing * Math.min(w.throw.speed, Math.max(fx(3), Math.trunc(dist / air)));
  item.vy = w.throw.lift;
  item.hitIds = [];
  log(world, r, BrandtEvent.Grenade, item.id);
}

/**
 * The disarm counter's hit (`safeDisarm`, from tryDisarm): the hero's weapon is set down at a
 * safe spot within reach. Never broken, never removed, never out of the room.
 */
export function safeDisarm(world: World, att: Fighter, t: Fighter): void {
  const item = heldItem(world, t);
  if (!item) return;
  const def = WEAPONS[item.def];
  if (!def || def.class === 'objective') return;
  letGo(t, item);
  t.wkit = -1;
  const away = t.x >= att.x ? 1 : -1;
  item.state = ItemState.Ground;
  item.flight = Flight.Drop;
  item.x = clampX(world, t.x + away * fx(70));
  item.z = Math.max(world.bounds.minZ + fx(20), Math.min(world.bounds.maxZ - fx(20), t.z));
  item.y = 0;
  item.vx = 0;
  item.vy = 0;
  item.lastHolder = t.id;
  item.reserveFor = t.id;
  item.reserveUntil = world.frame + ITEM.reclaim;
  logWeapon(world, t, WeaponEvent.Disarmed, item.id);
  logWeapon(world, att, WeaponEvent.Disarm, item.id);
  const r = brandtOf(world);
  if (r && isBrandt(world, att)) {
    r.disarms += 1;
    log(world, r, BrandtEvent.Disarmed, item.id, t.id);
  }
}
