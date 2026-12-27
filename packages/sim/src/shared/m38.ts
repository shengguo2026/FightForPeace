/**
 * M38c *The Road Between* racket and caravan (plan
 * docs/superpowers/plans/2026-12-27-m38c-road-between-racket-and-caravan.md; spec §5–§7, review
 * 30 checks 6–9). The room's M38a record lives in `world.m38` and changes only through
 * `writeRb` (`applyRb`, each change by its listed source). The caravan truck and the seed crates
 * are the M34 convoy systems in their road mode (`convoy.road`, see m34.ts); this module adds
 * what only the Road Between has:
 *
 * - **The traveller groups** (§5): story actors without bodies (no Health, collision, grab or
 *   target state) walking behind the truck, sheltering while a standing hostile is near. Too
 *   far behind when the truck arrives, a group is `left` (source `canon`).
 * - **The racket's marked jobs** (§6): a Pass Tout, Staff Guide or Whistle Spotter walks to a
 *   group and shoves it (a warned tell, interruptible by any hit): the group stumbles once
 *   (`stumble`, nobody hurt). A Whistle Spotter's warned call brings one Pass Tout (two in
 *   co-op) from the far edge, once per Spotter; a hit during the call stops it and nothing
 *   comes. One job at a time solo, two in co-op; none during a protected interval.
 * - **Surrender and custody** (M33): a racket member seated in group custody writes `custody`
 *   (source `hero`); one who flees writes `fled` (source `canon`), each counted once.
 * - **Ren Qiao** (§7): her staff guard broken, a warned window (DISARM 0–3) and the staff lands
 *   behind her at a safe distance (`bossOnly`: never a hero pickup); `disarm` is written with
 *   `warned: true`. Any other end of *Toll of the Staff* writes `warned: false`. Once she leaves
 *   the fight in live custody, `capture` (source `hero`).
 * - **The delivery**: the truck parked at its last anchor writes `deliver` (source `canon`).
 */
import { fx } from '../math/fixed';
import { type Fighter, MoveState, type World } from '../world/types';
import type { EnemyProfile } from '../combat/types';
import { nonCombatant } from '../combat/damage';
import { inReaction } from '../combat/reactions';
import { heldItem } from '../combat/held';
import { WEAPONS } from '../combat/armory';
import { ARENAS, livingHeroes } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { spawnEnemy } from '../enemies/boss';
import { armOnSpawn, dropHeld, variantKit } from '../enemies/stage2';
import { ENEMIES } from '../combat/roster';
import {
  RB_TRAVELLERS,
  RbCrateState,
  RbTruck,
  type RbRecord,
  copyRbRecord,
} from '../objectives/rbledger';
import { convoyOf } from '../objectives/convoy';
import { CustodyState, custodyRecord, restraining } from './m33state';
import { gangRole } from './m34gang';
import { gearBroken } from './fighters';
import {
  type JobRec,
  M38Event,
  RacketJob,
  TravMode,
  type TravellerRec,
  m38Log,
  newM38,
  writeRb,
} from './m38state';

/** M38c candidates (frames at 60 Hz, px). */
export const RB = {
  /** A traveller group's walking pace (fixed point, px per frame). */
  walk: fx(3),
  /** A group's place behind the truck: the first, then one more step for each next group. */
  behind: 300,
  step: 120,
  /** A standing hostile this close (x, z) sends a group to shelter. */
  shelterX: 300,
  shelterZ: 220,
  /** Frames a stumble pauses the group. */
  stumble: 120,
  /** The marked shove's tell and the whistle call's tell. */
  shoveTell: 90,
  callTell: 120,
  /** No new shove sooner than this after the last one ended (completed / stopped). */
  shoveSpacing: 600,
  shoveRetry: 240,
  /** Nothing before this many frames into the room. */
  firstJob: 240,
  /** A racket member takes a shove job only this close to the group (x). */
  jobReach: 1200,
  /** A Spotter calls only with a hero this close. */
  callReach: 1400,
  /** Farther behind than this when the truck arrives: the group is left behind. */
  leftBehind: 1000,
  /** Ren Qiao's warned disarm window after her staff guard breaks. */
  jar: 40,
  /** How far behind her the staff lands. */
  staffBack: 170,
  /** M38d: a fleeing racket member this close to the edge has fled (`fled`). */
  fledEdge: 60,
} as const;

/** The racket's roles (record sources) and who may shove a group. */
export const RB_RACKET: readonly string[] = ['passtout', 'staffguide', 'cratelifter', 'whistle'];
const SHOVERS: readonly string[] = ['passtout', 'staffguide', 'whistle'];

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** Does the arena keep the M38a record (then the world gets its `m38` state)? */
export function usesM38(world: World): boolean {
  const a = arenaOf(world);
  if (!a) return false;
  if (a.road) return true;
  // A room with the racket or Ren Qiao keeps the record too (their writes have somewhere to go).
  return a.waves.some((w) =>
    w.enemies.some((e) => {
      const k = ENEMIES.find((x) => x.id === e.kit);
      const role = k?.art ?? k?.id ?? '';
      return RB_RACKET.includes(role) || role === 'renqiao';
    }),
  );
}

const NO_ROAD = { travellers: [] as readonly string[], x: 600, z: 760, truck: 0, depot: true };

/** The racket role of an enemy ('' for anyone else). */
export function rbRole(f: Fighter): string {
  if (f.team !== 'enemy') return '';
  const r = gangRole(f);
  return RB_RACKET.includes(r) || r === 'renqiao' ? r : '';
}

/** Is this the caravan truck's room (the M34 convoy in its road mode)? */
export function roadConvoy(world: World): boolean {
  return !!convoyOf(world)?.road && !!world.m38;
}

/** The route's direction (+1: left to right). */
function routeDir(world: World): number {
  const c = convoyOf(world);
  if (!c || c.anchors.length < 2) return 1;
  return c.anchors[c.anchors.length - 1]!.x >= c.anchors[0]!.x ? 1 : -1;
}

/** Where group `i` (its order in the room) walks now. */
function travellerGoal(world: World, order: number): { x: number; z: number } {
  const a = arenaOf(world)!.road ?? NO_ROAD;
  const t = world.m34?.truck;
  const z = (t ? world.bounds.minZ + fx(40) : fx(a.z)) + fx((order % 2) * 34);
  if (!t) return { x: fx(a.x) - fx(order * RB.step), z };
  const x = t.x - routeDir(world) * fx(RB.behind + order * RB.step);
  return { x: Math.max(world.bounds.minX + fx(40), Math.min(world.bounds.maxX - fx(40), x)), z };
}

/**
 * Arena setup: the record, its starting truck condition and the room's traveller groups. M38d:
 * a Chronicle room passes the run's record instead (the truck keeps its condition, a group left
 * behind stays behind).
 */
export function setupM38(world: World, record?: RbRecord): void {
  if (!usesM38(world)) return;
  const a = arenaOf(world)!.road ?? NO_ROAD;
  const s = newM38(record ? copyRbRecord(record) : undefined);
  if (!record) s.record.truck = Math.max(RbTruck.Sound, Math.min(RbTruck.Damaged, a.truck));
  world.m38 = s;
  let order = 0;
  s.travellers = RB_TRAVELLERS.map((id, i) => {
    if (!a.travellers.includes(id) || s.record.travellers[i]?.left) return null;
    const g = travellerGoal(world, order);
    order += 1;
    return { x: g.x, z: g.z, mode: TravMode.Walk, since: world.frame, facing: routeDir(world) };
  });
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame (after the M34 step): Ren Qiao, custody counts, groups, jobs, the delivery. */
export function stepM38(world: World): void {
  const s = world.m38;
  if (!s) return;
  renFrame(world);
  countRacket(world);
  stepTravellers(world);
  stepJobs(world);
  offerJobs(world);
  const c = convoyOf(world);
  const t = world.m34?.truck;
  if (
    c?.road &&
    c.legs.length > 0 &&
    t &&
    !s.record.delivered &&
    t.anchor >= c.anchors.length - 1 &&
    (arenaOf(world)?.road ?? NO_ROAD).depot
  )
    deliver(world);
}

/** A standing hostile (not surrendered, fleeing, seated or a story actor). */
function standingHostile(world: World, f: Fighter): boolean {
  if (f.team !== 'enemy' || f.ko || nonCombatant(f)) return false;
  if (f.state === MoveState.Surrender || f.state === MoveState.Flee) return false;
  const c = custodyRecord(world, f.id);
  return !c || c.state === CustodyState.Combatant;
}

/** A fleeing member this close to the room's edge has left it. */
const atEdge = (world: World, f: Fighter) =>
  f.x <= world.bounds.minX + fx(RB.fledEdge) || f.x >= world.bounds.maxX - fx(RB.fledEdge);

/** Each racket member counted once: seated in custody (`custody`) or fled (`fled`). */
function countRacket(world: World): void {
  const s = world.m38!;
  for (const f of world.bodies) {
    const role = rbRole(f);
    if (!role || role === 'renqiao' || s.counted.includes(f.id)) continue;
    const c = custodyRecord(world, f.id);
    if (c && c.state === CustodyState.GroupSeated) {
      s.counted.push(f.id);
      writeRb(world, { kind: 'custody' }, 'hero');
    } else if (f.state === MoveState.Flee && atEdge(world, f)) {
      // M38d: counted once the member reaches the room's edge (a fleeing member a hero catches
      // and brings down is still taken into custody).
      s.counted.push(f.id);
      writeRb(world, { kind: 'fled' }, 'canon');
    }
  }
}

function travMode(world: World, t: TravellerRec, mode: number): void {
  if (t.mode === mode) return;
  t.mode = mode;
  t.since = world.frame;
}

function stepTravellers(world: World): void {
  const s = world.m38!;
  let order = 0;
  s.travellers.forEach((t) => {
    if (!t) return;
    const here = order;
    order += 1;
    if (t.mode === TravMode.Arrived || t.mode === TravMode.Left) return;
    if (t.mode === TravMode.Stumble && world.frame - t.since < RB.stumble) return;
    const near = world.bodies.some(
      (b) =>
        standingHostile(world, b) &&
        Math.abs(b.x - t.x) <= fx(RB.shelterX) &&
        Math.abs(b.z - t.z) <= fx(RB.shelterZ),
    );
    if (near) {
      travMode(world, t, TravMode.Shelter);
      return;
    }
    travMode(world, t, TravMode.Walk);
    const g = travellerGoal(world, here);
    const dx = Math.max(-RB.walk, Math.min(RB.walk, g.x - t.x));
    const dz = Math.max(-RB.walk, Math.min(RB.walk, g.z - t.z));
    t.x += dx;
    t.z += dz;
    if (dx !== 0) t.facing = dx > 0 ? 1 : -1;
  });
}

/** The truck parked at the depot: the crates on it are delivered; far-behind groups are left. */
function deliver(world: World): void {
  const s = world.m38!;
  const t = world.m34!.truck!;
  if (!writeRb(world, { kind: 'deliver' }, 'canon')) return;
  m38Log(world, M38Event.Delivered);
  s.travellers.forEach((g, i) => {
    if (!g) return;
    if (
      Math.abs(g.x - t.x) > fx(RB.leftBehind) &&
      writeRb(world, { kind: 'left', group: i }, 'canon')
    ) {
      travMode(world, g, TravMode.Left);
      m38Log(world, M38Event.Left, i);
    } else {
      travMode(world, g, TravMode.Arrived);
      m38Log(world, M38Event.Arrived, i);
    }
  });
}

// --- the racket's jobs -------------------------------------------------------------------------

/** The job this racket member is doing, if any. */
export function racketJobOf(world: World, f: Fighter): JobRec | undefined {
  return world.m38?.jobs.find((j) => j.actor === f.id);
}

/** A racket member busy with a job (channels and other jobs pass them by). */
export function racketBusy(world: World, f: Fighter): boolean {
  return !!racketJobOf(world, f);
}

/** A protected interval holds every racket job (a solo restraint or repair). */
function held(world: World): boolean {
  if (world.m33 && restraining(world)) return true;
  const s = world.m34;
  if (!s || livingHeroes(world).length !== 1) return false;
  const h = s.hold[livingHeroes(world)[0]!.slot];
  return !!h && h.target >= 0;
}

const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

function stepJobs(world: World): void {
  const s = world.m38!;
  const pause = held(world);
  s.jobs = s.jobs.filter((j) => {
    const f = world.bodies.find((b) => b.id === j.actor);
    const ok = !!f && standingHostile(world, f) && WORKING.includes(f.state) && !inReaction(f);
    const g = j.group >= 0 ? s.travellers[j.group] : null;
    const gone =
      j.kind === RacketJob.Stumble &&
      (!g || g.mode === TravMode.Arrived || g.mode === TravMode.Left);
    if (!ok || gone) {
      if (j.kind === RacketJob.Stumble)
        s.stumbleAt = Math.max(s.stumbleAt, world.frame + RB.shoveRetry);
      m38Log(world, M38Event.JobStopped, j.kind, j.actor);
      return false;
    }
    if (!j.working || pause) return true;
    j.progress += 1;
    if (j.kind === RacketJob.Stumble && j.progress >= RB.shoveTell) {
      if (writeRb(world, { kind: 'stumble', group: j.group }, rbRole(f!))) {
        travMode(world, g!, TravMode.Stumble);
        m38Log(world, M38Event.Stumbled, j.group, j.actor);
      }
      s.stumbleAt = world.frame + RB.shoveSpacing;
      return false;
    }
    if (j.kind === RacketJob.Call && j.progress >= RB.callTell) {
      call(world, f!);
      return false;
    }
    return true;
  });
}

/** The call answered: one Pass Tout (two in co-op) from the edge away from the Spotter. */
function call(world: World, f: Fighter): void {
  const enc = world.encounter!;
  const n = livingHeroes(world).length >= 2 ? 2 : 1;
  const left = f.x - world.bounds.minX > world.bounds.maxX - f.x;
  for (let i = 0; i < n; i += 1) {
    const x = left ? world.bounds.minX + fx(60) : world.bounds.maxX - fx(60);
    const e = spawnEnemy(world, variantKit('passtout', enc.difficulty), x, fx(780 + i * 120));
    armOnSpawn(world, e);
  }
  m38Log(world, M38Event.Called, n, f.id);
}

/** May this racket member take a job now? */
function free(world: World, f: Fighter): boolean {
  if (!standingHostile(world, f) || !WORKING.includes(f.state) || f.threat !== 0) return false;
  if (world.encounter?.boss?.id === f.id || racketBusy(world, f)) return false;
  if (world.objectives?.channels.some((c) => c.actor === f.id)) return false;
  if (world.m34?.cases.some((k) => k.carrier === f.id)) return false;
  return true;
}

function offerJobs(world: World): void {
  const s = world.m38!;
  const enc = world.encounter;
  if (!enc || enc.wave < 0 || world.frame < enc.start + RB.firstJob || held(world)) return;
  const heroes = livingHeroes(world);
  if (heroes.length === 0 || s.jobs.length >= (heroes.length >= 2 ? 2 : 1)) return;
  // The whistle call: once per Spotter, one at a time, with a hero in reach.
  for (const f of world.bodies) {
    if (s.jobs.some((j) => j.kind === RacketJob.Call)) break;
    if (rbRole(f) !== 'whistle' || s.called.includes(f.id) || !free(world, f)) continue;
    if (!heroes.some((h) => Math.abs(h.x - f.x) <= fx(RB.callReach))) continue;
    s.called.push(f.id);
    s.jobs.push({ actor: f.id, kind: RacketJob.Call, group: -1, progress: 0, working: true });
    m38Log(world, M38Event.JobStart, RacketJob.Call, f.id);
    return;
  }
  // The marked shove at a walking group not yet stumbled.
  if (world.frame < s.stumbleAt || s.jobs.some((j) => j.kind === RacketJob.Stumble)) return;
  let best: { f: Fighter; g: number; d: number } | null = null;
  s.travellers.forEach((t, g) => {
    if (!t || t.mode !== TravMode.Walk) return;
    const rec = s.record.travellers[g];
    if (!rec || rec.stumbled || rec.left) return;
    for (const f of world.bodies) {
      if (!SHOVERS.includes(rbRole(f)) || !free(world, f)) continue;
      const d = Math.abs(f.x - t.x) + Math.abs(f.z - t.z);
      if (Math.abs(f.x - t.x) > fx(RB.jobReach)) continue;
      if (!best || d < best.d || (d === best.d && f.id < best.f.id)) best = { f, g, d };
    }
  });
  if (!best) return;
  const b = best as { f: Fighter; g: number };
  s.jobs.push({ actor: b.f.id, kind: RacketJob.Stumble, group: b.g, progress: 0, working: false });
  m38Log(world, M38Event.JobStart, RacketJob.Stumble, b.f.id);
}

/**
 * The enemy AI's hook: a racket member with a job walks to the group and stands working the
 * shove (the marked tell) facing it, or stands blowing the whistle. True while busy.
 */
export function stepRacketJob(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const j = racketJobOf(world, f);
  if (!j) return false;
  f.threat = 0;
  if (j.kind === RacketJob.Stumble) {
    const t = world.m38!.travellers[j.group]!;
    if (!j.working) {
      const side = f.x >= t.x ? 1 : -1;
      if (!walkTo(f, prof, t.x + side * fx(80), t.z, fx(16), fx(12))) return true;
      j.working = true;
      j.progress = 0;
    }
    f.vx = 0;
    f.vz = 0;
    f.state = MoveState.Idle;
    face(f, t.x);
    return true;
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  return true;
}

/** Share (0–1000) of a job's tell done (the HUD and the marked warning). */
export function jobProgress(j: JobRec): number {
  const tell = j.kind === RacketJob.Call ? RB.callTell : RB.shoveTell;
  return j.working ? Math.trunc((j.progress * 1000) / tell) : 0;
}

// --- Ren Qiao ----------------------------------------------------------------------------------

/** Is this fighter Ren Qiao (her kit)? */
export function isRen(f: Fighter): boolean {
  return f.team === 'enemy' && gangRole(f) === 'renqiao';
}

/** Ren Qiao's staff is in her hands. */
function holdsStaff(world: World, f: Fighter): boolean {
  const item = heldItem(world, f);
  return !!item && WEAPONS[item.def]?.id === 'pass-keeper-staff';
}

/** In the warned disarm window: frames since it opened (DISARM 0–3), else -1. */
export function renJarred(world: World): number {
  const r = world.m38?.ren;
  if (!r || r.jarred === 0 || r.disarmed) return -1;
  return world.frame - r.jarred;
}

function renFrame(world: World): void {
  const s = world.m38!;
  const f = world.bodies.find((b) => isRen(b));
  if (!f) return;
  const enc = world.encounter;
  const b = enc?.boss;
  const bossNow = !!b && b.id === f.id;
  // A Lab room that starts her in *No Guide Left* counts the warned break as done before it.
  const labStart = !s.ren && bossNow && b!.phase >= 1;
  if (!s.ren) s.ren = { jarred: 0, disarmed: false, captured: false, staff: 0 };
  const r = s.ren;
  if (!r.disarmed) {
    if (
      bossNow &&
      b!.phase === 0 &&
      r.jarred === 0 &&
      f.ext &&
      f.ext.gear.length > 0 &&
      gearBroken(f)
    ) {
      // The staff guard broke: the warned window (she is jarred, DISARM 0–3).
      r.jarred = world.frame;
      m38Log(world, M38Event.Jarred, 0, f.id);
    } else if (bossNow && b!.phase === 0 && r.jarred > 0 && world.frame - r.jarred >= RB.jar) {
      // The staff lands behind her at a safe distance: never offered to a hero (`bossOnly`).
      const item = holdsStaff(world, f) ? dropHeld(world, f, -fx(RB.staffBack)) : undefined;
      r.staff = item?.id ?? 0;
      disarm(world, f, true);
      if (!b!.pending && b!.shift === 0) {
        b!.pending = true;
        b!.pendingSince = world.frame;
      }
    } else if (!bossNow || b!.phase >= 1) {
      // Toll of the Staff ended another way (her Health threshold): a forced disarm.
      disarm(world, f, r.jarred > 0 || labStart);
    }
  }
  const c = custodyRecord(world, f.id);
  if (!r.captured && c && c.state !== CustodyState.Combatant) {
    r.captured = true;
    if (!r.disarmed) disarm(world, f, false);
    if (writeRb(world, { kind: 'capture' }, 'hero')) m38Log(world, M38Event.Captured, 0, f.id);
  }
}

function disarm(world: World, f: Fighter, warned: boolean): void {
  const r = world.m38!.ren!;
  r.disarmed = true;
  if (f.ext) f.ext.gear = f.ext.gear.map(() => 0);
  writeRb(world, { kind: 'disarm', warned }, 'hero');
  m38Log(world, M38Event.Disarmed, warned ? 1 : 0, f.id);
}

/** The record's crate entry of an M34 case record in a caravan room (else undefined). */
export function rbCrate(world: World, ledger: number) {
  return roadConvoy(world) ? world.m38!.record.crates[ledger] : undefined;
}

/** A crate the racket may still lift: on the truck or set down on the road. */
export function liftable(world: World, ledger: number): boolean {
  const c = rbCrate(world, ledger);
  return !!c && (c.state === RbCrateState.OnTruck || c.state === RbCrateState.Dropped);
}
