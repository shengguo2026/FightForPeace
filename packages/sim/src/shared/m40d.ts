/**
 * M40d Stage 8 *Fight for Peace*: the Compact force's caps, the Operations Yard and the Hub's
 * bounded escort result in the Combat Lab (plan
 * docs/superpowers/plans/2026-12-29-m40d-stage8-compact-force-yard-and-hub.md; spec §8, §9, §10,
 * §13, §16; review 34 checks 6 and 8). Every record change goes through `writePk` (`applyPk`, each
 * by its listed source). `m40.ts` calls this module for the holds, jobs, collision and the result;
 * this module never imports `m40.ts`.
 *
 * - **The caps (§13)**: standing Compact members beyond the difficulty's cap (solo 4, 5, 6, 6, 6;
 *   co-op 6, 7, 8, 8, 8) are reserves: they may reposition, never commit. A ranged aim runs solo
 *   only when no other aim runs; co-op at most two, never two on one hero, the second staggered.
 * - **The Command pair (§13, Ultimate)**: a Command Anchor gives the link command (a readable
 *   tell), then the link holds for finite frames. It breaks for a rest when the two are pushed
 *   apart, when the Anchor is hit during the command, or when its frames run out; after its finite
 *   links it is spent. Only while it holds may the Striker use his linked rush, and never while an
 *   objective channel is being worked (no overlap). The link revives nobody and shares nothing.
 * - **Break the Command Line (§8)**: three back-wall command platforms, each with one benefit
 *   (formation timing: Compact cooldowns run 4/5; defensive positioning: their guard rate 5/4;
 *   reserve-route guidance: reserves walk to the reserve point). Each pulses a finite number of
 *   times, every pulse a readable tell of amber lamps before its benefit window, and then stays
 *   dark. Benefits never raise Health, hide a warning or pass the director's budget. A hero
 *   disables a platform by hand; Wenshou can never complete it (no Recovery Relay either). The room
 *   waits for all three.
 * - **Open the Transport Route (§8)**: two route seal boxes. A Formation Guard or Systems Jammer
 *   works a warned seal (`seal`, by its kit); stopped, the box waits; a hero who secures the box
 *   ends its attempts. Then the manual override and the Hub credentials, each a hero hold. The
 *   convoy is fixed: it always reaches the Hub. The Yard has no civilians.
 * - **The escort result (§9, §10)**: `peaceHubOutcome` of the room's record decides what stands at
 *   the escort's place: nothing, one disabled neutral-cover vehicle, or one active defensive
 *   position with finite Guard and finite ammunition firing warned shots along its marked lane
 *   (guard, step out of the lane). Out of Guard or ammunition it becomes inert cover for good; it
 *   never persists past the room. The barrier is a solid warned surface with a marked alternate
 *   approach: it never damages, never blocks a gate, a wave or canon.
 */
import { fx } from '../math/fixed';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { type Fighter, MoveState, Threat, type World } from '../world/types';
import {
  type EnemyProfile,
  type FloorPointDef,
  PkBenefit,
  type PeaceRoomDef,
} from '../combat/types';
import { ENEMY_VARIANTS } from '../combat/heroes.gen';
import { ENEMIES } from '../combat/roster';
import { inReaction } from '../combat/reactions';
import { hazardStrike } from '../combat/environment';
import { ARENAS, livingHeroes } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { PK_DATA, peaceHubOutcome } from '../objectives/intervention';
import {
  EscortMode,
  LinkPhase,
  M40Event,
  type M40State,
  type M40dState,
  PkHold,
  PkJob,
  type PkJobRec,
  PlatformPhase,
  m40Log,
  writePk,
} from './m40state';

/** M40d candidates (frames at 60 Hz, px). Combat Lab numbers; M40f may move them to data. */
export const PK8D = {
  /** Hero holds. */
  platform: 120,
  sealBox: 90,
  override: 120,
  credentials: 120,
  /** A stopped seal's box waits this long. */
  sealRetry: 300,
  /** Between a platform's pulses. */
  pulseGap: 240,
  /** The Command pair: the command's tell, the link's frames, the rest after a break, the
   *  distance (x) that breaks it and the finite links. */
  linkCommand: 45,
  linkFrames: 360,
  linkRest: 240,
  linkRange: 700,
  links: 3,
  /** Formation timing (cooldowns × 4/5) and defensive positioning (guard rate × 5/4). */
  timing: [4, 5],
  positioning: [5, 4],
  /** Co-op: the second ranged aim waits this long after the first (staggered channels). */
  aimSpacing: 40,
  /** A worker stands this far in front of a back-wall box (px). */
  front: 70,
} as const;

/** The Compact roles (the record's sources), by kit id. */
const ROLES = PK_DATA.authority['seal'] ?? [];
/** The roles that work a route seal (the record's authority narrows it further). */
export const PK_SEAL_ROLES: readonly string[] = ['formguard', 'sysjammer'];
/** The M40d pressure jobs (each counts in the solo and co-op budget, Wenshou can hold them). */
export const PK_PRESSURE_D: readonly number[] = [PkJob.Seal];
/** Hero-performed protected interactions Recovery Relay may shorten (never a platform: §8). */
export const PK_RELAYED_D: readonly number[] = [
  PkHold.SealBox,
  PkHold.Override,
  PkHold.Credentials,
];
/** The id the escort position takes in a strike's `propHits` (once per action). */
export const PK_ESCORT_ID = 0x4100;
/** Half sizes (px) of the M40d pieces. */
const PLATFORM_HALF_W = 100;
const BOX_HALF_W = 60;
const CABINET_HALF_W = 70;
const CASE_HALF_W = 60;
// Guo 2026-12-29 ("the van is too small compared to the hero"): drawn at 1.7 times the cell.
export const PK_ESCORT_HALF_W = 240;
export const PK_ESCORT_HALF_D = 50;
/** The stopped convoy van (drawn at 1.5, a little shorter than the escort van at 1.7). */
export const PK_CONVOY_HALF_W = 220;

function roleOf(f: Fighter): string {
  if (f.team !== 'enemy') return '';
  const id = ENEMIES[f.hero]?.id ?? '';
  return ROLES.find((k) => k === id || (ENEMY_VARIANTS[k] ?? []).some(([v]) => v === id)) ?? '';
}

/** A Compact member still in the fight (m40.ts hands over its rule once; no import cycle). */
type Standing = (world: World, f: Fighter) => boolean;
let fighting: Standing = () => false;
export function setM40dStanding(rule: Standing): void {
  fighting = rule;
}

// --- setup -------------------------------------------------------------------------------------

/** The M40d state at the encounter boundary (every Stage 8 room has the caps). */
export function newM40d(s: M40State, v: PeaceRoomDef, start: number): M40dState {
  const at = (n: number) => start + n;
  const hub = peaceHubOutcome(s.record);
  const e = v.escort;
  return {
    reserves: [],
    platforms: v.yard
      ? v.yard.platforms.map((p) => ({
          phase: PlatformPhase.Idle,
          pulses: p.pulses,
          at: at(p.start),
        }))
      : null,
    links: [],
    route: v.route
      ? {
          boxes: v.route.seals.map((_, i) => s.record.seals[i] === true),
          sealAt: v.route.seals.map((x) => at(x.start)),
          override: false,
          credentials: false,
          convoyX: fx(v.route.convoy.from.x),
          convoyZ: fx(v.route.convoy.from.z),
          arrived: false,
        }
      : null,
    escort: e
      ? {
          mode:
            hub.escort === 'active'
              ? EscortMode.Active
              : hub.escort === 'neutral'
                ? EscortMode.Neutral
                : EscortMode.None,
          guard: e.guard,
          ammo: e.ammo,
          phase: 0,
          at: start + e.every,
          barrier: hub.barrier,
        }
      : null,
  };
}

// --- the caps (§13) ----------------------------------------------------------------------------

/** The formation cap for the room now. */
export function pkCap(world: World): number {
  const coop = livingHeroes(world).length >= 2 ? 1 : 0;
  const diff = Math.max(0, Math.min(4, world.encounter?.difficulty ?? 1));
  return PK_DATA.compact.caps[coop]![diff]!;
}

function updateReserves(world: World, d: M40dState): void {
  const boss = world.encounter?.boss?.id;
  const up = world.bodies
    .filter((b) => fighting(world, b) && b.id !== boss && roleOf(b) !== '')
    .sort((a, b) => a.id - b.id);
  d.reserves = up.slice(pkCap(world)).map((b) => b.id);
}

/** Is this Compact member held in reserve (it may reposition but never act)? */
export function pkReserve(world: World, f: Fighter): boolean {
  return !!world.m40?.d?.reserves.includes(f.id);
}

/**
 * The Stage 8 director rule for a commitment (null: no objection): a reserve never commits; a
 * ranged aim solo only when no other aim runs; co-op at most two, never two on one hero, the
 * second staggered after the first.
 */
export function pkVerdict(
  world: World,
  e: Fighter,
  target: number,
  aim: boolean,
): 'reserve' | 'aim' | null {
  const d = world.m40?.d;
  if (!d) return null;
  if (d.reserves.includes(e.id)) return 'reserve';
  if (!aim) return null;
  const aims = world.bodies.filter(
    (b) =>
      b.team === 'enemy' && b.id !== e.id && b.threat > 0 && (b.threatFlags & Threat.Aim) !== 0,
  );
  const coop = livingHeroes(world).length >= 2;
  if (aims.length >= (coop ? 2 : 1)) return 'aim';
  if (aims.some((b) => b.threatTarget === target)) return 'aim';
  if (aims.some((b) => b.stateFrame < PK8D.aimSpacing)) return 'aim';
  return null;
}

// --- the platforms' benefits ------------------------------------------------------------------

/** Is a platform with this benefit in its benefit window now (not disabled)? */
export function pkBenefit(world: World, benefit: number): boolean {
  const d = world.m40?.d;
  const v = world.encounter ? ARENAS[world.encounter.arena]?.peace?.yard : undefined;
  if (!d?.platforms || !v) return false;
  return d.platforms.some(
    (p, i) => p.phase === PlatformPhase.Benefit && v.platforms[i]!.benefit === benefit,
  );
}

/** Formation timing: a Compact member's cooldown while the timing platform pulses. */
export function pkPace(world: World, f: Fighter, frames: number): number {
  if (!world.m40?.d || roleOf(f) === '' || !pkBenefit(world, PkBenefit.Timing)) return frames;
  return Math.trunc((frames * PK8D.timing[0]) / PK8D.timing[1]);
}

/** Defensive positioning: a Compact member's guard rate while that platform pulses. */
export function pkGuardScale(world: World, f: Fighter, scale: number): number {
  if (!world.m40?.d || roleOf(f) === '' || !pkBenefit(world, PkBenefit.Positioning)) return scale;
  return Math.trunc((scale * PK8D.positioning[0]) / PK8D.positioning[1]);
}

/**
 * Reserve-route guidance (the enemy AI's hook): while that platform pulses, a reserve walks to
 * the reserve point and waits there (it never acts). True while it does.
 */
export function stepPkReserve(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const v = world.encounter ? ARENAS[world.encounter.arena]?.peace?.yard : undefined;
  if (!v || !pkReserve(world, f) || !pkBenefit(world, PkBenefit.Reserve)) return false;
  const slot = world.m40!.d!.reserves.indexOf(f.id);
  const x = fx(v.reserve.x + (slot % 3) * 90);
  const z = fx(v.reserve.z + Math.trunc(slot / 3) * 60);
  if (walkTo(f, prof, x, z, fx(16), fx(12))) {
    f.vx = 0;
    f.vz = 0;
    f.state = MoveState.Idle;
    const h = livingHeroes(world)[0];
    if (h) face(f, h.x);
  }
  return true;
}

// --- the Command pair's link ------------------------------------------------------------------

function stepLinks(world: World, s: M40State, d: M40dState): void {
  const body = (id: number) => world.bodies.find((b) => b.id === id);
  // Pair each new Anchor with the nearest free Striker (both standing), in id order.
  const taken = new Set(d.links.flatMap((l) => [l.anchor, l.striker]));
  for (const a of [...world.bodies].sort((x, y) => x.id - y.id)) {
    if (roleOf(a) !== 'cmdanchor' || taken.has(a.id) || !fighting(world, a)) continue;
    let best: Fighter | undefined;
    for (const b of world.bodies) {
      if (roleOf(b) !== 'cmdstriker' || taken.has(b.id) || !fighting(world, b)) continue;
      if (!best || Math.abs(b.x - a.x) < Math.abs(best.x - a.x)) best = b;
    }
    if (!best) continue;
    taken.add(a.id);
    taken.add(best.id);
    d.links.push({
      anchor: a.id,
      striker: best.id,
      phase: LinkPhase.Rest,
      at: world.frame + PK8D.linkRest,
      left: PK8D.links,
    });
  }
  d.links.forEach((l, i) => {
    if (l.phase === LinkPhase.Spent) return;
    const a = body(l.anchor);
    const b = body(l.striker);
    const brk = (why: number) => {
      l.at = world.frame + PK8D.linkRest;
      l.phase = l.left > 0 ? LinkPhase.Rest : LinkPhase.Spent;
      m40Log(world, M40Event.Link, i, l.phase === LinkPhase.Spent ? 3 : why);
    };
    if (!a || !b || !fighting(world, a) || !fighting(world, b)) {
      l.phase = LinkPhase.Spent;
      m40Log(world, M40Event.Link, i, 3);
      return;
    }
    const apart = Math.abs(a.x - b.x) > fx(PK8D.linkRange);
    if (l.phase === LinkPhase.Rest) {
      if (world.frame < l.at || apart || inReaction(a) || s.jobs.some((j) => j.actor === a.id))
        return;
      l.phase = LinkPhase.Command;
      l.at = world.frame + PK8D.linkCommand;
      l.left -= 1;
      m40Log(world, M40Event.Link, i, 0);
      return;
    }
    if (l.phase === LinkPhase.Command) {
      // Hit while she gives the command: it fails (one of the finite links is used).
      if (inReaction(a) || apart) return brk(2);
      if (world.frame < l.at) return;
      l.phase = LinkPhase.Up;
      l.at = world.frame + PK8D.linkFrames;
      m40Log(world, M40Event.Link, i, 1);
      return;
    }
    if (apart || world.frame >= l.at) brk(2);
  });
}

/** Is this Striker's link up (and no objective channel being worked: no overlap)? */
export function pkLinked(world: World, f: Fighter): boolean {
  const s = world.m40;
  const l = s?.d?.links.find((x) => x.striker === f.id);
  if (!s || !l || l.phase !== LinkPhase.Up) return false;
  return !s.jobs.some((j) => j.working);
}

/** The Command Anchor giving the link command, or holding it (the view's LINK poses). */
export function pkLinkOf(world: World, f: Fighter): { phase: number; striker: boolean } | null {
  const l = world.m40?.d?.links.find((x) => x.anchor === f.id || x.striker === f.id);
  return l ? { phase: l.phase, striker: l.striker === f.id } : null;
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame of the M40d parts (after the M40b jobs and holds). */
export function stepM40d(world: World, s: M40State, v: PeaceRoomDef, paused: boolean): void {
  const d = s.d;
  if (!d) return;
  updateReserves(world, d);
  stepLinks(world, s, d);
  const enc = world.encounter;
  const live = !!enc && enc.wave >= 0 && !paused;
  if (live && d.platforms && v.yard) stepPlatforms(world, d, v);
  if (d.route && v.route) stepConvoy(world, d, v);
  if (live && d.escort && v.escort) stepEscort(world, d, v);
}

function stepPlatforms(world: World, d: M40dState, v: PeaceRoomDef): void {
  d.platforms!.forEach((p, i) => {
    const def = v.yard!.platforms[i]!;
    if (p.phase === PlatformPhase.Disabled || p.phase === PlatformPhase.Dark) return;
    if (world.frame < p.at) return;
    if (p.phase === PlatformPhase.Idle) {
      if (p.pulses <= 0) {
        p.phase = PlatformPhase.Dark;
        m40Log(world, M40Event.Platform, i, 2);
        return;
      }
      p.pulses -= 1;
      p.phase = PlatformPhase.Tell;
      p.at = world.frame + def.tell;
      m40Log(world, M40Event.Platform, i, 0);
    } else if (p.phase === PlatformPhase.Tell) {
      p.phase = PlatformPhase.Benefit;
      p.at = world.frame + def.window;
      m40Log(world, M40Event.Platform, i, 1);
    } else {
      p.phase = PlatformPhase.Idle;
      p.at = world.frame + PK8D.pulseGap;
    }
  });
}

function stepConvoy(world: World, d: M40dState, v: PeaceRoomDef): void {
  const r = d.route!;
  const c = v.route!.convoy;
  const enc = world.encounter;
  if (r.arrived || !enc || world.frame < enc.start + c.start) return;
  const sp = Math.trunc(fx(c.speed));
  const tx = fx(c.to.x);
  const tz = fx(c.to.z);
  r.convoyX += Math.max(-sp, Math.min(sp, tx - r.convoyX));
  r.convoyZ += Math.max(-sp, Math.min(sp, tz - r.convoyZ));
  if (r.convoyX === tx && r.convoyZ === tz) {
    r.arrived = true;
    m40Log(world, M40Event.Route, 2);
  }
}

/** Is a hero inside the escort's warned lane? */
function inLane(v: PeaceRoomDef, f: Fighter): boolean {
  const l = v.escort!.lane;
  return f.x >= fx(l.from) && f.x <= fx(l.to) && Math.abs(f.z - fx(l.z)) <= fx(l.hd);
}

function stepEscort(world: World, d: M40dState, v: PeaceRoomDef): void {
  const e = d.escort!;
  const def = v.escort!;
  if (e.mode !== EscortMode.Active || world.frame < e.at) return;
  if (e.phase === 0) {
    e.phase = 1;
    e.at = world.frame + def.tell;
    m40Log(world, M40Event.Escort, 0);
    return;
  }
  // The warned shot along the lane: each hero in it once (guard facing it blocks, §10).
  for (const h of livingHeroes(world))
    if (inLane(v, h)) hazardStrike(world, h, fx(def.x), fx(def.z), def.damage, PK_ESCORT_ID);
  e.ammo -= 1;
  e.phase = 0;
  e.at = world.frame + def.every;
  m40Log(world, M40Event.Escort, 1, e.ammo);
  if (e.ammo <= 0) inert(world, e);
}

function inert(world: World, e: NonNullable<M40dState['escort']>): void {
  e.mode = EscortMode.Inert;
  e.phase = 0;
  m40Log(world, M40Event.Escort, 3);
}

/** The escort's warned shot now: share of its tell done (0 to 1000), or -1. */
export function pkEscortTell(world: World): number {
  const e = world.m40?.d?.escort;
  const def = world.encounter ? ARENAS[world.encounter.arena]?.peace?.escort : undefined;
  if (!e || !def || e.mode !== EscortMode.Active || e.phase !== 1) return -1;
  return Math.min(1000, Math.trunc(((def.tell - (e.at - world.frame)) * 1000) / def.tell));
}

/**
 * A hero's strike reaching an active escort position spends one of its finite Guard (once per
 * action); at zero it is inert cover for good (from `strikeScenery`).
 */
export function strikePkEscort(
  world: World,
  att: Fighter,
  box: { x0: number; x1: number; y0: number; z: number; depth: number },
): void {
  const e = world.m40?.d?.escort;
  const def = world.encounter ? ARENAS[world.encounter.arena]?.peace?.escort : undefined;
  if (!e || !def || e.mode !== EscortMode.Active || att.team !== 'hero') return;
  if (att.propHits.includes(PK_ESCORT_ID)) return;
  const x = fx(def.x);
  if (box.x0 >= x + fx(PK_ESCORT_HALF_W) || box.x1 <= x - fx(PK_ESCORT_HALF_W)) return;
  if (box.y0 >= fx(400) || Math.abs(box.z - fx(def.z)) > box.depth + fx(PK_ESCORT_HALF_D)) return;
  att.propHits.push(PK_ESCORT_ID);
  e.guard -= 1;
  m40Log(world, M40Event.Escort, 2, e.guard);
  if (e.guard <= 0) inert(world, e);
}

// --- holds -------------------------------------------------------------------------------------

type Near = (f: Fighter, p: FloorPointDef) => boolean;

/** The M40d hold Interact starts here, its target and the x it faces (or null). */
export function m40dHoldHere(
  s: M40State,
  v: PeaceRoomDef,
  f: Fighter,
  near: Near,
): { kind: number; target: number; x: number } | null {
  const hold = (kind: number, target: number, p: FloorPointDef) =>
    holdValid(s, kind, target) && near(f, p) ? { kind, target, x: fx(p.x) } : null;
  const first = (list: (ReturnType<typeof hold> | undefined)[]) => list.find((h) => !!h) ?? null;
  if (v.yard) return first(v.yard.platforms.map((p, k) => hold(PkHold.Platform, k, p)));
  if (v.route)
    return first([
      ...v.route.seals.map((p, k) => hold(PkHold.SealBox, k, p)),
      hold(PkHold.Override, 0, v.route.override),
      hold(PkHold.Credentials, 0, v.route.credentials),
    ]);
  return null;
}

/** The frames an M40d hold needs (0: not an M40d hold). */
export function m40dNeed(kind: number): number {
  switch (kind) {
    case PkHold.Platform:
      return PK8D.platform;
    case PkHold.SealBox:
      return PK8D.sealBox;
    case PkHold.Override:
      return PK8D.override;
    case PkHold.Credentials:
      return PK8D.credentials;
    default:
      return 0;
  }
}

/** Is an M40d hold's target still waiting for it? */
export function m40dHoldValid(s: M40State, kind: number, t: number): boolean {
  return holdValid(s, kind, t);
}

function holdValid(s: M40State, kind: number, t: number): boolean {
  const d = s.d;
  if (!d) return false;
  const r = d.route;
  switch (kind) {
    case PkHold.Platform: {
      const p = d.platforms?.[t];
      return !!p && p.phase !== PlatformPhase.Disabled;
    }
    case PkHold.SealBox:
      return !!r && r.boxes[t] === false && s.record.seals[t] === false;
    case PkHold.Override:
      return !!r && !r.override;
    case PkHold.Credentials:
      return !!r && r.override && !r.credentials;
    default:
      return false;
  }
}

/** A completed M40d hold. */
export function m40dComplete(world: World, s: M40State, kind: number, t: number): void {
  const d = s.d!;
  switch (kind) {
    case PkHold.Platform:
      d.platforms![t]!.phase = PlatformPhase.Disabled;
      m40Log(world, M40Event.Platform, t, 3);
      return;
    case PkHold.SealBox:
      d.route!.boxes[t] = true;
      m40Log(world, M40Event.Seal, t, 0);
      return;
    case PkHold.Override:
      d.route!.override = true;
      m40Log(world, M40Event.Route, 0);
      return;
    case PkHold.Credentials:
      d.route!.credentials = true;
      m40Log(world, M40Event.Route, 1);
      return;
    default:
      return;
  }
}

// --- the route seals (jobs) --------------------------------------------------------------------

/** The frames a seal's marked tell takes (0: not an M40d job). */
export function m40dTell(v: PeaceRoomDef, j: PkJobRec): number {
  return j.kind === PkJob.Seal ? (v.route?.seals[j.target]?.tell ?? 1) : 0;
}

/** Is a seal still open (not completed, its box not secured, no gate yet: route-locked)? */
export function m40dJobValid(s: M40State, j: PkJobRec): boolean {
  const r = s.d?.route;
  if (j.kind !== PkJob.Seal || !r) return false;
  return !r.boxes[j.target] && !s.record.seals[j.target] && !s.record.gates.some(Boolean);
}

export function m40dSpot(v: PeaceRoomDef, j: PkJobRec): FloorPointDef | null {
  return j.kind === PkJob.Seal ? (v.route?.seals[j.target] ?? null) : null;
}

export function m40dJobStopped(world: World, s: M40State, j: PkJobRec): void {
  const r = s.d?.route;
  if (j.kind === PkJob.Seal && r) r.sealAt[j.target] = world.frame + PK8D.sealRetry;
}

/** A completed seal (its tell ran out with nobody stopping it): `seal`, by its kit. */
export function m40dJobDone(world: World, s: M40State, j: PkJobRec, role: string): void {
  const r = s.d!.route!;
  r.sealAt[j.target] = world.frame + PK8D.sealRetry;
  const no = writePk(world, { kind: 'seal', seal: j.target }, role);
  m40Log(world, M40Event.Seal, j.target, no === null ? 1 : 2);
}

/** Offers the next route seal, if a box is open (the caller checked budget and spacing). */
export function m40dOffer(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  pick: (roles: readonly string[], x: number, z: number) => Fighter | undefined,
  add: (f: Fighter, kind: number, target: number) => void,
  inView: (x: number) => boolean,
): boolean {
  const r = s.d?.route;
  if (!r || !v.route) return false;
  for (let i = 0; i < v.route.seals.length; i += 1) {
    const p = v.route.seals[i]!;
    if (world.frame < r.sealAt[i]! || !inView(fx(p.x))) continue;
    if (s.jobs.some((j) => j.kind === PkJob.Seal && j.target === i)) continue;
    if (!m40dJobValid(s, { kind: PkJob.Seal, target: i } as PkJobRec)) continue;
    const f = pick(PK_SEAL_ROLES, p.x, p.z);
    if (!f) continue;
    add(f, PkJob.Seal, i);
    return true;
  }
  return false;
}

// --- the result and collision ------------------------------------------------------------------

/** The room's M40d result waits: every platform disabled; the route opened and the convoy in. */
export function m40dHoldsResult(s: M40State): boolean {
  const d = s.d;
  if (!d) return false;
  if (d.platforms?.some((p) => p.phase !== PlatformPhase.Disabled)) return true;
  const r = d.route;
  if (r) {
    if (r.boxes.some((b, i) => !b && !s.record.seals[i])) return true;
    if (!r.override || !r.credentials || !r.arrived) return true;
  }
  return false;
}

/** The M40d back-wall pieces (x, z of the floor point, half width), px. */
export function m40dSolids(v: PeaceRoomDef): [number, number, number][] {
  const out: [number, number, number][] = [];
  if (v.yard) for (const p of v.yard.platforms) out.push([p.x, p.z, PLATFORM_HALF_W]);
  if (v.route) {
    for (const p of v.route.seals) out.push([p.x, p.z, BOX_HALF_W]);
    out.push([v.route.override.x, v.route.override.z, CABINET_HALF_W]);
    out.push([v.route.credentials.x, v.route.credentials.z, CASE_HALF_W]);
  }
  return out;
}

function pushOut(f: Fighter, x: number, z: number, halfW: number, halfD: number): void {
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

/** The escort vehicle (any mode but None) and the barrier are solid; nobody walks through. */
export function m40dCollide(world: World, f: Fighter): void {
  // M40e playtest (Guo 2026-12-30: "hero can go through the van at the end of this room"): the
  // convoy van, once stopped at the Hub, is solid like the escort van.
  const r = world.m40?.d?.route;
  if (r?.arrived && f.y <= 0) pushOut(f, r.convoyX, r.convoyZ, PK_CONVOY_HALF_W, PK_ESCORT_HALF_D);
  const e = world.m40?.d?.escort;
  const def = world.encounter ? ARENAS[world.encounter.arena]?.peace?.escort : undefined;
  if (!e || !def || f.y > 0) return;
  if (e.mode !== EscortMode.None)
    pushOut(f, fx(def.x), fx(def.z), PK_ESCORT_HALF_W, PK_ESCORT_HALF_D);
  if (e.barrier) pushOut(f, fx(def.barrier.x), fx(def.barrier.z), def.barrier.hw, def.barrier.hd);
}
