/**
 * M39b Stage 7 *The Hidden Ledger*: evidence, witnesses and Wenshou in the Combat Lab (plan
 * docs/superpowers/plans/2026-12-27-m39b-stage7-evidence-witnesses-and-wenshou.md; spec §5, §6,
 * §8, §9, §12, §25; review 32 checks 3 to 6, readings b and c). The room's M39a record lives in
 * `world.m39` and changes only through `writeHl` (`applyHl`, each change by its listed source).
 * Generic and data-driven (an arena's `hidden`), proved with Lab stand-ins of the cleanup crew
 * (the `suppressor`, `grabber`, `disabler` and `eraser` kits) before M39c gives them their own
 * sheets and fighting (lesson W2):
 *
 * - **The three ledgers** (§5): a record lies on the floor and is never taken in hand. Interact
 *   beside it: Search (Unlocated, `identify`), the safe review (untimed; ids, timestamps,
 *   signatures, routing and custody side by side, nothing to guess; Interact confirms), then
 *   Stabilize (`stabilize`) and Secure (`secure`). An Archive Suppressor's warned erasure starts
 *   on an Identified or Stabilized record (`erasure-start`), any hit stops it
 *   (`erasure-interrupt`, source `hero`), and run to its end it lowers integrity one step
 *   (`erasure-complete`). At Essential Core the record refuses (`core`) and the room restores
 *   its anchor (reading b). On Extreme and Ultimate an Erasure Specialist speeds up one working
 *   erasure, never one at Essential Core.
 * - **Protected Transfer** (§6): a witness group shelters until a hero opens its route at the
 *   control (`route-authorize`); the Council then walks it out (`transfer`) along the authored
 *   route of its condition and hands it over at the end (`council-safe`). A Witness Grabber
 *   tampers with the route control, never with a person: each completed action (`route-action`)
 *   moves the group to the authored alternate route, then to the slower emergency exit; an
 *   interrupted one writes nothing. People have no Health, body or grab state. Solo and co-op
 *   thresholds are the same.
 * - **Wenshou** (§8, reading c): Interact at the marked point chooses one effect (Mobile Cover,
 *   Objective Interference, Reserve Delay; `robot-request`); Wenshou drives out from its dock and
 *   a crew member standing in its way disrupts it (`robot-disrupt`: the first retracts it for a
 *   cooldown and one retry, the second consumes it). Arrived, the effect runs
 *   (`robot-activate`): a non-damaging cover panel, a pause (never a cancel) of one hostile job,
 *   or the next wave held back (never deleted). A Technology Disabler's signal box ends the
 *   active effect only (`robot-suppress`); otherwise it ends on its own (`robot-end`).
 * - **Property** (§9): every authored object's cluster is on one property ledger or `cleanup`
 *   (the loader checks it); a hero's first damage to a protected cluster writes `property` once.
 * - **Budget** (§6, §14): one evidence or civilian job at a time solo, two staggered on separate
 *   targets in co-op; one specialist action at a time; nothing while a hero reviews a record or a
 *   restraint runs (the protected interval); nothing off screen.
 * - **Tomas's handover** (§12): at the Forward Office table, then his escorted walk out.
 * - **Custody**: a crew member seated in group custody writes `custody`; one who flees to the
 *   room's edge writes `fled` (lesson AT6).
 */
import { fx } from '../math/fixed';
import { BODY_HALF_D, BODY_HALF_W } from '../movement/profile';
import { ActionBit, DirBit } from '../input/bits';
import { type Fighter, type FrameInput, MoveState, type World } from '../world/types';
import type { EnemyProfile, HiddenGroupDef, HiddenRoomDef } from '../combat/types';
import { ENEMY_VARIANTS } from '../combat/heroes.gen';
import { ENEMIES } from '../combat/roster';
import { nonCombatant } from '../combat/damage';
import { inReaction } from '../combat/reactions';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { face, walkTo } from '../enemies/ai';
import { onScreen } from '../enemies/director';
import {
  HIDDEN_LEDGER,
  HL_EFFECTS,
  HlCondition,
  HlGroupState,
  HlIntegrity,
  HlLedgerState,
  type HlRecord,
  HlRobotState,
  copyHlRecord,
  exchangeSetup,
  newHlRecord,
} from '../objectives/hlledger';
import { CustodyState, custodyRecord, restraining } from './m33state';
import {
  HL_REFUSALS,
  HlHold,
  type HlJobRec,
  HlJob,
  M39Event,
  type M39State,
  TomasStep,
  WenshouMode,
  type WitnessRec,
  WitnessMode,
  idleHlHold,
  m39Log,
  newM39,
  writeHl,
} from './m39state';
import {
  HL_C,
  cartCollide,
  changeBarrier,
  corruptIndex,
  freightAt,
  freightControl,
  freightPaused,
  handshakeNeed,
  m39Reserve,
  newM39c,
  orderForum,
  pauseFreight,
  placeM39c,
  doorReach,
  resetFreight,
  stepCarts,
  stepForum,
  stepLifts,
  updateReserves,
} from './m39c';
import {
  completeNodeJob,
  m39dHooks,
  m39dWaveHeld,
  newM39d,
  nodeForJob,
  nodeInReach,
  m39dFootprints,
  nodeJobValid,
  nodeSpot,
  nodeTell,
  pausePurge,
  revealing,
  stepM39d,
  stepNodeHold,
  stopNodeJob,
  unpausePurge,
  usesM39d,
} from './m39d';

/** M39b candidates (frames at 60 Hz, px). Combat Lab numbers; M39e may move them to data. */
export const HL = {
  /** Hero holds. */
  search: 60,
  stabilize: 72,
  secure: 60,
  authorize: 60,
  /** A hero this close (x, z) to a record, a route control or Wenshou's point can work it. */
  reachX: 100,
  reachZ: 60,
  /** The Witness Grabber's route tamper and the Disabler's signal box (tells). */
  routeTell: 240,
  suppressTell: 180,
  /** After a stopped job, the same target waits this long; a completed route action longer. */
  retry: 240,
  routeCooldown: 600,
  /** Co-op: the second job's warning starts at least this long after the first. */
  spacing: 90,
  /** Nothing before this many frames into the room. */
  firstJob: 240,
  /** An Erasure Specialist's acceleration: extra erasure frames per frame. */
  accelerate: 1,
  /** A witness group's pace (px per frame) on its route, and on the emergency exit. */
  walk: 2.4,
  emergency: 1.5,
  /** A standing crew member this close (x, z) holds a walking group where it is. */
  holdX: 260,
  holdZ: 200,
  /** The moment a group stands while its route changes. */
  reroute: 60,
  /** Wenshou: speed (px per frame), the shortest approach, each effect's length, the cooldown. */
  robotSpeed: 5,
  approachMin: 90,
  cover: 600,
  interference: 480,
  delay: 600,
  cooldown: 360,
  /** A crew member this close (x, z) to Wenshou on its approach disrupts it (he is solid, so
   *  this reaches past his footprint and a body standing against him). */
  disruptX: 140,
  disruptZ: 60,
  /** A Disabler works the signal box this far from Wenshou. */
  suppressReach: 170,
  /** Tomas: a hero this close (x) starts the handover; its steps; his escorted pace. */
  tomasReach: 420,
  handover: 360,
  signing: 180,
  tomasWalk: 2,
  /** A fleeing crew member this close to the room's edge has fled (`fled`, lesson AT6). */
  fledEdge: 60,
} as const;

/** The cleanup crew and Silas by kit id (the record's sources). */
export const HL_ROLES = [
  'suppressor',
  'grabber',
  'escort',
  'disabler',
  'eraser',
  'cntrcpt',
  'silas',
] as const;
/** The id of the cover panel Wenshou raises (a surface). */
export const WENSHOU_COVER_ID = 0x3900;

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** The room's Hidden Ledger part (or undefined). */
export function hiddenOf(world: World): HiddenRoomDef | undefined {
  return arenaOf(world)?.hidden;
}

/** Does the room keep the Hidden Ledger record (then the world gets its `m39` state)? */
export function usesM39(world: World): boolean {
  return !!hiddenOf(world);
}

/**
 * M39e (Stage 7 §7.3): is the room's Exchange opening (from the record the corridor wrote,
 * `exchangeSetup`) one of `setups`? A room without the record has no corridor result.
 */
export function hlSetupHas(world: World, setups: readonly string[]): boolean {
  const s = world.m39;
  return !!s && setups.includes(exchangeSetup(s.record));
}

/** The Stage 7 role of a fighter by its kit (variants share it), '' for anyone else. */
export function hlRole(f: Fighter): string {
  if (f.team !== 'enemy') return '';
  const id = ENEMIES[f.hero]?.id ?? '';
  return HL_ROLES.find((k) => k === id || (ENEMY_VARIANTS[k] ?? []).some(([v]) => v === id)) ?? '';
}

const S = HlLedgerState;

// --- setup -------------------------------------------------------------------------------------

/**
 * The record a Lab room starts from (`preset`): what earlier links wrote, built the way the
 * ladder writes it (each step through `applyHl` by its listed source).
 */
export function hlPreset(v: HiddenRoomDef): HlRecord {
  const w = { m39: newM39() } as unknown as World;
  const put = (e: Parameters<typeof writeHl>[1], src: string) => writeHl(w, e, src);
  for (const p of v.preset.ledgers) {
    put({ kind: 'identify', ledger: p.ledger }, 'hero');
    for (let i = 0; i < p.integrity; i += 1) {
      put({ kind: 'erasure-start', ledger: p.ledger }, 'suppressor');
      put({ kind: 'erasure-complete', ledger: p.ledger }, 'suppressor');
    }
    if (p.state >= S.Stabilized) put({ kind: 'stabilize', ledger: p.ledger }, 'hero');
    if (p.state >= S.Secured) put({ kind: 'secure', ledger: p.ledger }, 'hero');
  }
  for (const p of v.preset.groups)
    for (let i = 0; i < p.actions; i += 1) put({ kind: 'route-action', group: p.group }, 'grabber');
  // M39d: a Silas room starts after the reveal (the loader checks the three are secured).
  if (v.preset.authenticated) put({ kind: 'authenticate' }, 'canon');
  return w.m39!.record;
}

function witnessAt(g: HiddenGroupDef, rec: HlRecord, frame: number): WitnessRec {
  const r = rec.groups[g.group]!;
  const route = Math.min(r.actions, HlCondition.EmergencyExtracted);
  if (r.state === HlGroupState.CouncilSafe) {
    const end = g.routes[route]!.at(-1)!;
    return {
      x: fx(end.x),
      z: fx(end.z),
      mode: WitnessMode.Safe,
      route,
      point: g.routes[route]!.length,
      since: frame,
      facing: 1,
    };
  }
  return {
    x: fx(g.x),
    z: fx(g.z),
    mode: WitnessMode.Sheltered,
    route,
    point: 0,
    since: frame,
    facing: 1,
  };
}

/** Arena setup: the record (the room's preset, or a run's record), its anchor and the floor. */
export function setupM39(world: World, record?: HlRecord): void {
  const v = hiddenOf(world);
  if (!v) return;
  const s = newM39(record ? copyHlRecord(record) : hlPreset(v));
  s.anchor = copyHlRecord(s.record);
  world.m39 = s;
  // M39c: the formation, Forum security, the freight floor and the Strategy Index.
  s.c = newM39c(world, v);
  // M39d: the nodes, the reveal and Silas.
  if (usesM39d(v)) s.d = newM39d(world, v, s.record);
  placeFloor(world, s, v);
  placeM39c(world, s, v);
}

/** Places the people, Wenshou and the erasure timers; `start` is when the room's clock begins. */
function placeFloor(
  world: World,
  s: M39State,
  v: HiddenRoomDef,
  start = world.encounter?.start ?? world.frame,
): void {
  s.erasureAt = [
    ...v.erasures.map((e) => start + e.start),
    ...v.groups.map(() => start + HL.firstJob),
  ];
  s.witnesses = v.groups.map((g) => witnessAt(g, s.record, world.frame));
  s.wenshou = v.wenshou
    ? {
        x: fx(v.wenshou.dock.x),
        z: fx(v.wenshou.dock.z),
        mode: WenshouMode.Docked,
        since: world.frame,
        readyAt: 0,
        cover: 0,
        paused: 0,
        facing: v.wenshou.station.x >= v.wenshou.dock.x ? 1 : -1,
      }
    : null;
  if (v.tomas && !s.tomas)
    s.tomas = { x: fx(v.tomas.x), z: fx(v.tomas.z), step: TomasStep.Waiting, since: world.frame };
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame (after the M38 step): holds, custody counts, property, people, jobs, Wenshou. */
export function stepM39(world: World): void {
  const s = world.m39;
  if (!s) return;
  const v = hiddenOf(world)!;
  // A hero knocked out of a hold (a hit, a grab) drops it.
  for (const f of world.bodies)
    if (f.team === 'hero' && s.hold[f.slot]?.kind && f.state !== MoveState.Channel)
      s.hold[f.slot] = idleHlHold();
  countHostiles(world, s);
  updateReserves(world, s, (b) => standing(world, b));
  stepProperty(world, s, v);
  if (s.c) {
    stepForum(world, s, v);
    stepLifts(world, s, v);
    stepCarts(world, s, v);
  }
  stepWitnesses(world, s, v);
  stepJobs(world, s, v);
  offerJobs(world, s, v);
  stepWenshou(world, s, v);
  stepTomas(world, s, v);
  if (s.d) stepM39d(world);
}

/** Wenshou's footprint (half width and half depth, px): bodies walk round him, not through. */
const WENSHOU_HALF_W = 90;
const WENSHOU_HALF_D = 22;
/**
 * A record's footprint (half width by ledger, half depth, px). M39e playtest (Guo 2026-12-28:
 * the solid lift door could be walked through at its edge): wider, toward the drawn desk or
 * terminal (the acquisition desk 77 px each side, the freight terminal 123, the catalogue desk
 * about 90), but short of the crew's erasure spot (120 px right of the record). A hero against a record still works it (recordInReach measures from
 * the footprint's edge, not its centre).
 */
const RECORD_HALF_W: readonly number[] = [70, 80, 80];
const RECORD_HALF_D = 16;
/** How far beyond a record's footprint (px, past a body's half width) Interact reaches it. */
const RECORD_REACH = 24;

/** Pushes a standing body out of a footprint centred on (x, z), along the shorter way. */
function pushFrom(f: Fighter, x: number, z: number, halfW: number, halfD: number): void {
  const hw = BODY_HALF_W + fx(halfW);
  const hd = BODY_HALF_D + fx(halfD);
  const dx = f.x - x;
  const dz = f.z - z;
  const px = hw - Math.abs(dx);
  const pz = hd - Math.abs(dz);
  if (px <= 0 || pz <= 0) return;
  // A body met at the side stops there; one deep inside (Wenshou drove onto it) steps to the front.
  if (px < pz * 2) f.x += dx >= 0 ? px : -px;
  else f.z += dz >= 0 ? pz : -pz;
}

/**
 * Playtest M39b (Guo 2026-12-28): Wenshou and the records are solid. After movement, a standing
 * body inside one's footprint is pushed out (Wenshou's cover body stays with him).
 */
export function m39Collide(world: World): void {
  const s = world.m39;
  const v = hiddenOf(world);
  if (!s || !v) return;
  const w = s.wenshou;
  const props = m39dFootprints(v);
  for (const f of [...world.bodies].sort((a, b) => a.id - b.id)) {
    if (f.id === WENSHOU_COVER_ID || f.y > 0) continue;
    for (const r of v.records)
      pushFrom(f, fx(r.x), fx(r.z), RECORD_HALF_W[r.ledger] ?? 50, RECORD_HALF_D);
    for (const p of props) pushFrom(f, fx(p.x), fx(p.z), p.w, p.d);
    if (w) pushFrom(f, w.x, w.z, WENSHOU_HALF_W, WENSHOU_HALF_D);
  }
  cartCollide(world, s);
}

/** A hostile still in the fight (standing, not surrendered, fleeing, seated or a story body). */
function standing(world: World, f: Fighter): boolean {
  if (f.team !== 'enemy' || f.ko || nonCombatant(f)) return false;
  if (f.state === MoveState.Surrender || f.state === MoveState.Flee) return false;
  const c = custodyRecord(world, f.id);
  return !c || c.state === CustodyState.Combatant;
}

const atEdge = (world: World, f: Fighter) =>
  f.x <= world.bounds.minX + fx(HL.fledEdge) || f.x >= world.bounds.maxX - fx(HL.fledEdge);

/** Each crew member counted once: seated in custody (`custody`) or fled to the edge (`fled`). */
function countHostiles(world: World, s: M39State): void {
  for (const f of world.bodies) {
    // M39e: a noncombatant by kit (a civilian), not by state: seated, surrendered and fleeing
    // crew are out of the fight and are exactly the ones counted here (the M39b check skipped
    // them all, so nothing was ever counted).
    if (f.team !== 'enemy' || profileOf(f)?.noncombatant || s.hostiles.includes(f.id)) continue;
    if (world.encounter?.boss?.id === f.id) continue;
    const c = custodyRecord(world, f.id);
    // M39e: the last crew member's morale surrender (standing, hands up, never a fight again)
    // is a custody too: the stage bot runs counted none of them (spec §16 Combat).
    const gaveUp = !c && f.state === MoveState.Surrender && !f.ko && !!profileOf(f)?.custody;
    if ((c && c.state === CustodyState.GroupSeated) || gaveUp) {
      s.hostiles.push(f.id);
      writeHl(world, { kind: 'custody' }, 'hero');
    } else if (f.state === MoveState.Flee && atEdge(world, f)) {
      s.hostiles.push(f.id);
      writeHl(world, { kind: 'fled' }, 'canon');
    }
  }
}

/** A hero's first damage to a protected cluster writes its property ledger once (§9). */
function stepProperty(world: World, s: M39State, v: HiddenRoomDef): void {
  for (const inc of world.shared?.incidents ?? []) {
    if (s.counted.includes(inc.cluster)) continue;
    const p = v.property.find((x) => x.cluster === inc.cluster);
    if (!p) continue;
    s.counted.push(inc.cluster);
    writeHl(world, { kind: 'property', ledger: p.ledger }, 'hero');
  }
}

// --- the anchor (reading b) --------------------------------------------------------------------

/**
 * An erasure at Essential Core was refused: the room goes back to its anchor. The record is the
 * anchor's again, every job and hold stops, the people and Wenshou stand where the anchor has
 * them, and the heroes return to the room's start. Nothing is lost below Essential Core.
 */
function restoreAnchor(world: World, s: M39State, ledger: number): void {
  const v = hiddenOf(world)!;
  s.record = copyHlRecord(s.anchor);
  s.jobs = [];
  s.hold = s.hold.map(() => idleHlHold());
  dropCover(world, s);
  s.delayUntil = 0;
  s.wenshou = null;
  s.pressureAt = world.frame + HL.firstJob;
  // The room's clock starts again: every erasure waits its authored start once more.
  placeFloor(world, s, v, world.frame);
  if (s.c) {
    const commanded = s.c.commanded;
    s.c = newM39c(world, v);
    s.c.commanded = commanded;
    placeM39c(world, s, v);
  }
  const start = fx(arenaOf(world)!.heroX);
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    if (f.state === MoveState.Channel) {
      f.state = MoveState.Idle;
      f.stateFrame = 0;
    }
    f.x = start + fx(f.slot * 120);
  }
  s.restores += 1;
  m39Log(world, M39Event.Restored, ledger);
}

// --- heroes ------------------------------------------------------------------------------------

const near = (f: Fighter, x: number, z: number) =>
  Math.abs(fx(x) - f.x) <= fx(HL.reachX) && Math.abs(fx(z) - f.z) <= fx(HL.reachZ);

function enterChannel(f: Fighter, x: number): void {
  f.state = MoveState.Channel;
  f.stateFrame = 0;
  f.vx = 0;
  f.vz = 0;
  f.action = -1;
  f.attackKind = 0;
  if (x !== f.x) f.facing = x > f.x ? 1 : -1;
}

/** The record (index into `records`) a hero stands beside, or -1. */
export function recordInReach(world: World, f: Fighter): number {
  const v = hiddenOf(world);
  return v
    ? v.records.findIndex(
        (r) =>
          Math.abs(fx(r.x) - f.x) <=
            Math.max(fx(HL.reachX), fx((RECORD_HALF_W[r.ledger] ?? 50) + 36 + RECORD_REACH)) &&
          Math.abs(fx(r.z) - f.z) <= fx(HL.reachZ),
      )
    : -1;
}

/** Someone else holds this target already (the first valid interaction wins, §14). */
function taken(s: M39State, f: Fighter, kind: number, target: number): boolean {
  // Record holds (Search to Secure) share their record; every other hold its own kind.
  const cls = (k: number) => (k >= HlHold.Search && k <= HlHold.Secure ? HlHold.Search : k);
  return s.hold.some(
    (h, slot) =>
      slot !== f.slot &&
      h.kind !== HlHold.None &&
      cls(kind) === cls(h.kind) &&
      h.kind !== HlHold.Choose &&
      h.target === target,
  );
}

/** The hold a record offers in its state (None: nothing to do, or under erasure). */
export function recordHold(state: number): number {
  return state === S.Unlocated
    ? HlHold.Search
    : state === S.Identified
      ? HlHold.Review
      : state === S.Stabilized
        ? HlHold.Secure
        : HlHold.None;
}

/**
 * Interact (neutral) beside a record, a sheltered group's route control or Wenshou's marked
 * point starts its hold; true when the press was used.
 */
export function m39Interact(world: World, f: Fighter): boolean {
  const s = world.m39;
  const v = hiddenOf(world);
  if (!s || !v || f.team !== 'hero' || f.ko) return false;
  const begin = (kind: number, target: number, x: number) => {
    if (taken(s, f, kind, target)) {
      m39Log(world, M39Event.Busy, target, f.id);
      return true;
    }
    s.hold[f.slot] = { kind, target, progress: 0, since: world.frame };
    enterChannel(f, x);
    return true;
  };
  const r = recordInReach(world, f);
  if (r >= 0) {
    const rec = v.records[r]!;
    const kind = recordHold(s.record.ledgers[rec.ledger]!.state);
    if (kind === HlHold.None) return false;
    return begin(kind, r, fx(rec.x));
  }
  // M39d: an authentication node's stand (the three records Secured).
  const n = nodeInReach(world, f, HL.reachX, HL.reachZ);
  if (n >= 0) return begin(HlHold.Node, n, fx(v.nodes!.stands[n]!.x));
  const g = v.groups.findIndex((x) => near(f, x.control.x, x.control.z));
  if (g >= 0) {
    const def = v.groups[g]!;
    if (s.record.groups[def.group]!.state !== HlGroupState.Sheltered) return false;
    // A Witness Grabber at the control holds it until a hero stops him.
    if (s.jobs.some((j) => j.kind === HlJob.Route && j.target === g && j.working)) return false;
    return begin(HlHold.Authorize, g, fx(def.control.x));
  }
  const w = v.wenshou;
  if (w && s.wenshou && near(f, w.station.x, w.station.z)) {
    const a = s.record.robot[w.robot]!;
    const free = a.state === HlRobotState.Available || a.state === HlRobotState.Retracted;
    if (!free || s.wenshou.mode !== WenshouMode.Docked || world.frame < s.wenshou.readyAt) {
      m39Log(world, M39Event.RobotRefused, HL_REFUSALS.indexOf('robot-state'), f.id);
      return true;
    }
    return begin(HlHold.Choose, 0, fx(w.station.x));
  }
  const c = cHint(world, s, v, f);
  if (c) return begin(c.kind, c.target, c.x);
  return false;
}

/**
 * M39c: the Forum, freight and Index hold a hero would start where it stands (or null): the
 * order to Kong Rui, the Strategy Index handshake, a paused control's manual reset, a cart's
 * tagged redirect.
 */
function cHint(
  world: World,
  s: M39State,
  v: HiddenRoomDef,
  f: Fighter,
): { kind: number; target: number; x: number } | null {
  const c = s.c;
  if (!c) return null;
  if (v.forum && !c.ordered) {
    const k = c.guards.at(-1)!;
    if (Math.abs(k.x - f.x) <= fx(HL.reachX) && Math.abs(k.z - f.z) <= fx(HL.reachZ))
      return { kind: HlHold.Order, target: 0, x: k.x };
  }
  if (v.index && c.index && !c.index.done && doorReach(v.index.panel, f.x, f.z, HL.reachZ))
    return { kind: HlHold.Handshake, target: 0, x: fx(v.index.panel.x) };
  const n = v.lifts.length + v.carts.length;
  for (let t = 0; t < n; t += 1) {
    const ctl = freightControl(v, t);
    if (!near(f, ctl.x, ctl.z)) continue;
    if (freightPaused(s, t)) return { kind: HlHold.Reset, target: t, x: fx(ctl.x) };
    if (t >= v.lifts.length) return { kind: HlHold.Redirect, target: t, x: fx(ctl.x) };
  }
  return null;
}

/**
 * The hold Interact would start for this hero where it stands (HlHold.None: nothing here), for
 * the on-screen hint. Mirrors `m39Interact` without starting anything.
 */
export function m39Hint(world: World, f: Fighter): number {
  const s = world.m39;
  const v = hiddenOf(world);
  if (!s || !v || f.team !== 'hero' || f.ko) return HlHold.None;
  const r = recordInReach(world, f);
  if (r >= 0) return recordHold(s.record.ledgers[v.records[r]!.ledger]!.state);
  if (nodeInReach(world, f, HL.reachX, HL.reachZ) >= 0) return HlHold.Node;
  const g = v.groups.findIndex((x) => near(f, x.control.x, x.control.z));
  if (g >= 0)
    return s.record.groups[v.groups[g]!.group]!.state === HlGroupState.Sheltered
      ? HlHold.Authorize
      : HlHold.None;
  const w = v.wenshou;
  if (w && s.wenshou && near(f, w.station.x, w.station.z)) {
    const a = s.record.robot[w.robot]!;
    const free = a.state === HlRobotState.Available || a.state === HlRobotState.Retracted;
    return free && s.wenshou.mode === WenshouMode.Docked && world.frame >= s.wenshou.readyAt
      ? HlHold.Choose
      : HlHold.None;
  }
  return cHint(world, s, v, f)?.kind ?? HlHold.None;
}

/** The hero's Channel belongs to a Stage 7 hold. */
export function m39Holding(world: World, f: Fighter): boolean {
  return (world.m39?.hold[f.slot]?.kind ?? HlHold.None) !== HlHold.None;
}

function stopHold(world: World, f: Fighter): void {
  world.m39!.hold[f.slot] = idleHlHold();
  if (f.state === MoveState.Channel) {
    f.state = MoveState.Idle;
    f.stateFrame = 0;
  }
}

/** Wenshou's effects this room's allocation may run (spec §8). */
export function wenshouEffects(v: HiddenRoomDef): readonly string[] {
  return v.wenshou ? HIDDEN_LEDGER.robot[v.wenshou.robot]!.effects : [];
}

/** One frame of a Stage 7 hold for the holding hero. */
export function stepM39Hold(world: World, f: Fighter, input: FrameInput): void {
  const s = world.m39!;
  const v = hiddenOf(world)!;
  const h = s.hold[f.slot]!;
  f.stateFrame += 1;
  f.vx = 0;
  f.vz = 0;
  const held = (input.held & ActionBit.Interact) !== 0;
  const pressed = (input.pressed & ActionBit.Interact) !== 0 && world.frame > h.since;
  const cancel =
    (input.pressed & (ActionBit.Guard | ActionBit.Jump | ActionBit.Attack)) !== 0 ||
    (input.dirPressed & (DirBit.up | DirBit.down)) !== 0;
  switch (h.kind) {
    case HlHold.Review: {
      // Untimed: the panel stays until the hero confirms or steps back (nothing to guess).
      if (cancel) return stopHold(world, f);
      const l = s.record.ledgers[v.records[h.target]!.ledger]!;
      if (l.state !== S.Identified) return stopHold(world, f);
      if (pressed) {
        h.kind = HlHold.Stabilize;
        h.progress = 0;
        f.stateFrame = 0;
      }
      return;
    }
    case HlHold.Choose: {
      const effects = wenshouEffects(v);
      if (cancel) return stopHold(world, f);
      if (input.dirPressed & DirBit.left)
        h.target = (h.target + effects.length - 1) % effects.length;
      if (input.dirPressed & DirBit.right) h.target = (h.target + 1) % effects.length;
      if (!pressed) return;
      requestWenshou(world, s, v, effects[h.target] as (typeof HL_EFFECTS)[number], f);
      return stopHold(world, f);
    }
    default:
      break;
  }
  // Playtest M39b: Stabilize follows the review's confirming press and runs on its own (a tap
  // on the review used to end it at once and reopen the review); Guard or a move still stops it.
  if (h.kind === HlHold.Stabilize ? cancel : !held) return stopHold(world, f);
  h.progress += 1;
  // M39d: the node's progress is the node's (kept between holds, reset by the crew).
  if (h.kind === HlHold.Node) {
    if (stepNodeHold(world, h.target)) stopHold(world, f);
    return;
  }
  if (h.kind >= HlHold.Handshake) return stepCHold(world, s, v, f, h);
  if (h.kind === HlHold.Authorize) {
    const g = v.groups[h.target]!;
    if (s.record.groups[g.group]!.state !== HlGroupState.Sheltered) return stopHold(world, f);
    if (h.progress < HL.authorize) return;
    if (writeHl(world, { kind: 'route-authorize', group: g.group }, 'hero') === null)
      startTransfer(world, s, v, h.target);
    return stopHold(world, f);
  }
  const rec = v.records[h.target]!;
  const l = s.record.ledgers[rec.ledger]!;
  const need =
    { [HlHold.Search]: HL.search, [HlHold.Stabilize]: HL.stabilize }[h.kind] ?? HL.secure;
  const want =
    h.kind === HlHold.Search
      ? S.Unlocated
      : h.kind === HlHold.Stabilize
        ? S.Identified
        : S.Stabilized;
  if (l.state !== want) return stopHold(world, f);
  if (h.progress < need) return;
  const kind =
    h.kind === HlHold.Search ? 'identify' : h.kind === HlHold.Stabilize ? 'stabilize' : 'secure';
  writeHl(world, { kind, ledger: rec.ledger }, 'hero');
  return stopHold(world, f);
}

/** M39c: one frame of the order, the handshake, a manual reset or a cart redirect. */
function stepCHold(
  world: World,
  s: M39State,
  v: HiddenRoomDef,
  f: Fighter,
  h: M39State['hold'][number],
): void {
  const c = s.c!;
  switch (h.kind) {
    case HlHold.Order:
      if (c.ordered) return stopHold(world, f);
      if (h.progress < HL_C.order) return;
      orderForum(world, s);
      return stopHold(world, f);
    case HlHold.Handshake: {
      const i = c.index!;
      if (i.done) return stopHold(world, f);
      // The progress is the Index's, kept between holds (a corruption resets it).
      i.progress += 1;
      if (i.progress < handshakeNeed(s, v)) return;
      i.done = true;
      m39Log(world, M39Event.Handshake, 1);
      return stopHold(world, f);
    }
    case HlHold.Reset:
      if (!freightPaused(s, h.target)) return stopHold(world, f);
      if (h.progress < HL_C.reset) return;
      resetFreight(world, s, h.target);
      return stopHold(world, f);
    default: {
      const k = c.carts[h.target - v.lifts.length]!;
      if (k.paused) return stopHold(world, f);
      if (h.progress < HL_C.redirect) return;
      k.want = 1 - k.want;
      return stopHold(world, f);
    }
  }
}

// --- witness groups ----------------------------------------------------------------------------

function startTransfer(world: World, s: M39State, v: HiddenRoomDef, i: number): void {
  const g = v.groups[i]!;
  if (writeHl(world, { kind: 'transfer', group: g.group }, 'canon') !== null) return;
  const w = s.witnesses[i]!;
  w.mode = WitnessMode.Walking;
  w.route = Math.min(s.record.groups[g.group]!.actions, HlCondition.EmergencyExtracted);
  w.point = 0;
  w.since = world.frame;
}

/** The index of the point on `route` nearest to (x, z): the group carries on from there. */
function nearestPoint(route: readonly { x: number; z: number }[], x: number, z: number): number {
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

function stepWitnesses(world: World, s: M39State, v: HiddenRoomDef): void {
  s.witnesses.forEach((w, i) => {
    const g = v.groups[i]!;
    const rec = s.record.groups[g.group]!;
    const route = Math.min(rec.actions, HlCondition.EmergencyExtracted);
    if (w.mode === WitnessMode.Safe) return;
    if (w.mode === WitnessMode.Sheltered) {
      w.route = route;
      return;
    }
    if (w.mode === WitnessMode.Rerouting) {
      if (world.frame - w.since < HL.reroute) return;
      const r = g.routes[route]!;
      w.route = route;
      w.point = nearestPoint(r, w.x, w.z);
      w.mode = WitnessMode.Walking;
      w.since = world.frame;
    }
    if (w.route !== route) {
      // A completed route action while walking: the group stands a moment, then takes the
      // authored alternate route or the emergency exit.
      w.mode = WitnessMode.Rerouting;
      w.since = world.frame;
      m39Log(world, M39Event.Rerouted, g.group, route);
      return;
    }
    // A standing crew member near holds the group where it is (the heroes clear the route).
    const blocked = world.bodies.some(
      (b) =>
        standing(world, b) &&
        Math.abs(b.x - w.x) <= fx(HL.holdX) &&
        Math.abs(b.z - w.z) <= fx(HL.holdZ),
    );
    if (blocked) return;
    const pts = g.routes[w.route]!;
    const p = pts[w.point];
    if (!p) {
      if (writeHl(world, { kind: 'council-safe', group: g.group }, 'canon') === null) {
        w.mode = WitnessMode.Safe;
        w.since = world.frame;
      }
      return;
    }
    const speed = Math.trunc(
      fx(w.route === HlCondition.EmergencyExtracted ? HL.emergency : HL.walk),
    );
    const dx = Math.max(-speed, Math.min(speed, fx(p.x) - w.x));
    const dz = Math.max(-speed, Math.min(speed, fx(p.z) - w.z));
    w.x += dx;
    w.z += dz;
    if (dx !== 0) w.facing = dx > 0 ? 1 : -1;
    if (w.x === fx(p.x) && w.z === fx(p.z)) w.point += 1;
  });
}

// --- the crew's jobs ---------------------------------------------------------------------------

/** The job this crew member is doing, if any. */
export function hlJobOf(world: World, f: Fighter): HlJobRec | undefined {
  return world.m39?.jobs.find((j) => j.actor === f.id);
}

/** The protected interval: a hero reviewing a record or a restraint holds every job. */
export function hlProtected(world: World): boolean {
  const s = world.m39;
  if (!s) return false;
  if (world.m33 && restraining(world)) return true;
  // M39d: the reveal holds everything hostile.
  if (revealing(world)) return true;
  return s.hold.some((h) => h.kind === HlHold.Review);
}

const PRESSURE: readonly number[] = [HlJob.Erasure, HlJob.Route, HlJob.Corrupt, HlJob.Node];
const SPECIAL: readonly number[] = [
  HlJob.Accelerate,
  HlJob.Suppress,
  HlJob.Freight,
  HlJob.Barrier,
  HlJob.Command,
];
const WORKING: readonly number[] = [MoveState.Idle, MoveState.Walk];

/** The erasure tell of entry `i` (frames). */
export function erasureTell(v: HiddenRoomDef, i: number): number {
  return v.erasures[i]?.tell ?? 1;
}

/** Share (0–1000) of a job's tell done (the HUD and the marked warning). */
export function hlJobProgress(world: World, j: HlJobRec): number {
  const v = hiddenOf(world);
  if (!v || !j.working) return 0;
  if (j.kind === HlJob.Accelerate) {
    const e = world.m39!.jobs.find((x) => x.kind === HlJob.Erasure && x.target === j.target);
    return e ? hlJobProgress(world, e) : 0;
  }
  return Math.min(1000, Math.trunc((j.progress * 1000) / jobTell(v, j)));
}

/** The frames a job's marked tell takes. */
export function jobTell(v: HiddenRoomDef, j: HlJobRec): number {
  switch (j.kind) {
    case HlJob.Erasure:
      return erasureTell(v, j.target);
    case HlJob.Route:
      return HL.routeTell;
    case HlJob.Freight:
      return HL_C.freightTell;
    case HlJob.Barrier:
      return HL_C.barrierTell;
    case HlJob.Command:
      return HL_C.commandTell;
    case HlJob.Corrupt:
      return v.index?.tell ?? 1;
    case HlJob.Node:
      return v.nodes?.tell ?? 1;
    default:
      return HL.suppressTell;
  }
}

function stopJob(world: World, s: M39State, v: HiddenRoomDef, j: HlJobRec): void {
  if (j.kind === HlJob.Erasure) {
    s.erasureAt[j.target] = world.frame + v.erasures[j.target]!.cooldown;
    if (j.working) {
      const ledger = v.records[v.erasures[j.target]!.record]!.ledger;
      writeHl(world, { kind: 'erasure-interrupt', ledger }, 'hero');
    }
  } else if (j.kind === HlJob.Route)
    s.erasureAt[v.erasures.length + j.target] = world.frame + HL.retry;
  // M39c: the Captain's one command is spent even when it is interrupted (finite, §10).
  else if (j.kind === HlJob.Command && s.c && !s.c.commanded.includes(j.actor))
    s.c.commanded.push(j.actor);
  else if (j.kind === HlJob.Corrupt && s.c?.index)
    s.c.index.corruptAt = world.frame + HL_C.corruptRetry;
  else if (j.kind === HlJob.Node) stopNodeJob(world, j);
  m39Log(world, M39Event.JobStopped, j.kind, j.actor);
}

function stepJobs(world: World, s: M39State, v: HiddenRoomDef): void {
  const pause = hlProtected(world);
  const done: HlJobRec[] = [];
  s.jobs = s.jobs.filter((j) => {
    const f = world.bodies.find((b) => b.id === j.actor);
    const ok = !!f && standing(world, f) && WORKING.includes(f.state) && !inReaction(f);
    if (!ok) {
      stopJob(world, s, v, j);
      return false;
    }
    if (j.kind === HlJob.Suppress && s.wenshou?.mode !== WenshouMode.Active) {
      m39Log(world, M39Event.JobStopped, j.kind, j.actor);
      return false;
    }
    // M39c: a target that is no longer eligible ends the job (it never channels past it).
    if (
      (j.kind === HlJob.Freight && freightPaused(s, j.target)) ||
      (j.kind === HlJob.Barrier && s.c!.barriers[j.target]!.changed) ||
      (j.kind === HlJob.Corrupt && (s.c!.index!.done || s.c!.index!.manual)) ||
      (j.kind === HlJob.Node && !nodeJobValid(world, j))
    ) {
      m39Log(world, M39Event.JobStopped, j.kind, j.actor);
      return false;
    }
    if (j.kind === HlJob.Accelerate) {
      const e = s.jobs.find((x) => x.kind === HlJob.Erasure && x.target === j.target);
      if (!e) {
        m39Log(world, M39Event.JobStopped, j.kind, j.actor);
        return false;
      }
    }
    if (!j.working || pause || j.paused) return true;
    j.progress += 1;
    done.push(j);
    return true;
  });
  // Completions after every job has moved (an accelerated erasure counts its helper this frame).
  for (const j of done) {
    if (!s.jobs.includes(j)) continue;
    const f = world.bodies.find((b) => b.id === j.actor)!;
    if (j.kind === HlJob.Erasure) {
      const helper = s.jobs.find(
        (x) => x.kind === HlJob.Accelerate && x.target === j.target && x.working && !x.paused,
      );
      if (helper) j.progress += HL.accelerate;
      if (j.progress < erasureTell(v, j.target)) continue;
      const ledger = v.records[v.erasures[j.target]!.record]!.ledger;
      s.jobs = s.jobs.filter(
        (x) => x !== j && !(x.kind === HlJob.Accelerate && x.target === j.target),
      );
      s.erasureAt[j.target] = world.frame + v.erasures[j.target]!.cooldown;
      const no = writeHl(world, { kind: 'erasure-complete', ledger }, hlRole(f));
      if (no === 'core') return restoreAnchor(world, s, ledger);
    } else if (j.kind === HlJob.Route && j.progress >= HL.routeTell) {
      s.jobs = s.jobs.filter((x) => x !== j);
      s.erasureAt[v.erasures.length + j.target] = world.frame + HL.routeCooldown;
      writeHl(world, { kind: 'route-action', group: v.groups[j.target]!.group }, hlRole(f));
    } else if (j.kind === HlJob.Suppress && j.progress >= HL.suppressTell) {
      s.jobs = s.jobs.filter((x) => x !== j);
      if (writeHl(world, { kind: 'robot-suppress', robot: v.wenshou!.robot }, hlRole(f)) === null)
        endEffect(world, s);
    } else if (j.kind === HlJob.Node && j.progress >= nodeTell(world)) {
      s.jobs = s.jobs.filter((x) => x !== j);
      completeNodeJob(world, j, hlRole(f));
    } else if (j.kind >= HlJob.Freight && j.kind <= HlJob.Corrupt && j.progress >= jobTell(v, j)) {
      s.jobs = s.jobs.filter((x) => x !== j);
      completeCJob(world, s, v, j);
    }
  }
}

/** M39c: a completed signal box, coordination command or handshake corruption. */
function completeCJob(world: World, s: M39State, v: HiddenRoomDef, j: HlJobRec): void {
  const c = s.c!;
  switch (j.kind) {
    case HlJob.Freight:
      return pauseFreight(world, s, j.target);
    case HlJob.Barrier:
      return changeBarrier(world, s, v, j.target);
    case HlJob.Command:
      // Coordination: every waiting crew job may start now (the caps and budgets still hold).
      c.commanded.push(j.actor);
      s.erasureAt = s.erasureAt.map((t) => Math.min(t, world.frame));
      s.pressureAt = Math.min(s.pressureAt, world.frame);
      if (c.index) c.index.corruptAt = Math.min(c.index.corruptAt, world.frame);
      m39Log(world, M39Event.Command, j.actor);
      return;
    default:
      return corruptIndex(world, s, v);
  }
}

/** May this crew member take a job now (on screen, free, not carrying anything else)? */
function free(world: World, f: Fighter): boolean {
  if (!standing(world, f) || !WORKING.includes(f.state) || f.threat !== 0) return false;
  if (world.encounter?.boss?.id === f.id || hlJobOf(world, f)) return false;
  // M39c: a reserve beyond the formation cap never takes a job (§10).
  if (m39Reserve(world, f)) return false;
  return onScreen(world, f);
}

function nearest(world: World, role: string, x: number, z: number): Fighter | undefined {
  let best: Fighter | undefined;
  let bd = Infinity;
  for (const f of world.bodies) {
    if (hlRole(f) !== role || !free(world, f)) continue;
    const d = Math.abs(f.x - fx(x)) + Math.abs(f.z - fx(z));
    if (d < bd || (d === bd && best && f.id < best.id)) {
      bd = d;
      best = f;
    }
  }
  return best;
}

/** M39d: the roles the record lets reset a node (`node-incident`). */
const NODE_ROLES: readonly string[] = HIDDEN_LEDGER.authority['node-incident'] ?? [];

function nearestOf(
  world: World,
  roles: readonly string[],
  x: number,
  z: number,
): Fighter | undefined {
  let best: Fighter | undefined;
  for (const r of roles) {
    const f = nearest(world, r, x, z);
    if (!f) continue;
    const d = (g: Fighter) => Math.abs(g.x - fx(x)) + Math.abs(g.z - fx(z));
    if (!best || d(f) < d(best) || (d(f) === d(best) && f.id < best.id)) best = f;
  }
  return best;
}

function addJob(world: World, s: M39State, f: Fighter, kind: number, target: number): void {
  s.jobs.push({ actor: f.id, kind, target, progress: 0, working: false, paused: false });
  if (PRESSURE.includes(kind)) s.pressureAt = world.frame + HL.spacing;
  m39Log(world, M39Event.JobStart, kind, f.id);
}

function offerJobs(world: World, s: M39State, v: HiddenRoomDef): void {
  const enc = world.encounter;
  if (!enc || enc.wave < 0 || world.frame < enc.start + HL.firstJob || hlProtected(world)) return;
  const heroes = livingHeroes(world);
  if (heroes.length === 0) return;
  const coop = heroes.length >= 2;
  // Evidence and civilian pressure: one solo, two staggered in co-op (each on its own target).
  const pressure = s.jobs.filter((j) => PRESSURE.includes(j.kind)).length;
  if (pressure < (coop ? 2 : 1) && world.frame >= s.pressureAt) {
    let offered = false;
    v.erasures.forEach((e, i) => {
      if (offered || world.frame < s.erasureAt[i]!) return;
      if (s.jobs.some((j) => j.kind === HlJob.Erasure && j.target === i)) return;
      const l = s.record.ledgers[v.records[e.record]!.ledger]!;
      if (l.state !== S.Identified && l.state !== S.Stabilized) return;
      // A record a hero is working is held by that hero (no erasure starts under a hand).
      if (
        s.hold.some(
          (h) =>
            h.kind !== HlHold.None &&
            h.kind !== HlHold.Authorize &&
            h.kind !== HlHold.Choose &&
            h.target === e.record,
        )
      )
        return;
      const f = nearest(world, 'suppressor', e.x, e.z);
      if (!f) return;
      addJob(world, s, f, HlJob.Erasure, i);
      offered = true;
    });
    v.groups.forEach((g, i) => {
      if (offered || world.frame < s.erasureAt[v.erasures.length + i]!) return;
      if (s.jobs.some((j) => j.kind === HlJob.Route && j.target === i)) return;
      const rec = s.record.groups[g.group]!;
      if (rec.state === HlGroupState.CouncilSafe || rec.actions >= HlCondition.EmergencyExtracted)
        return;
      if (s.hold.some((h) => h.kind === HlHold.Authorize && h.target === i)) return;
      const f = nearest(world, 'grabber', g.control.x, g.control.z);
      if (!f) return;
      addJob(world, s, f, HlJob.Route, i);
      offered = true;
    });
    // M39d: the warned reset of an authentication node in progress (§7.9).
    const node = offered ? -1 : nodeForJob(world);
    if (node >= 0) {
      const p = v.nodes!.stands[node]!;
      const f = nearestOf(world, NODE_ROLES, p.x, p.z);
      if (f) {
        addJob(world, s, f, HlJob.Node, node);
        offered = true;
      }
    }
    // M39c: the warned corruption of the Strategy Index handshake (§7.7).
    const ix = s.c?.index;
    if (!offered && v.index && ix && !ix.done && !ix.manual && world.frame >= ix.corruptAt) {
      if (!s.jobs.some((j) => j.kind === HlJob.Corrupt)) {
        const f = nearest(world, 'suppressor', v.index.corrupt.x, v.index.corrupt.z);
        if (f) addJob(world, s, f, HlJob.Corrupt, 0);
      }
    }
  }
  // One specialist action at a time (§10).
  if (s.jobs.some((j) => SPECIAL.includes(j.kind))) return;
  // Extreme and Ultimate: an Erasure Specialist speeds up a working erasure, never one at
  // Essential Core (it cannot pass it).
  if (enc.difficulty >= 3) {
    const e = s.jobs.find((j) => {
      if (j.kind !== HlJob.Erasure || !j.working) return false;
      const l = s.record.ledgers[v.records[v.erasures[j.target]!.record]!.ledger]!;
      return l.integrity < HlIntegrity.EssentialCore;
    });
    if (e) {
      const def = v.erasures[e.target]!;
      const f = nearest(world, 'eraser', def.x, def.z);
      if (f) return addJob(world, s, f, HlJob.Accelerate, e.target);
    }
  }
  // A Technology Disabler against Wenshou's active effect only (§8, §10).
  if (s.wenshou?.mode === WenshouMode.Active) {
    const f = nearest(world, 'disabler', s.wenshou.x / 256, s.wenshou.z / 256);
    if (f) return addJob(world, s, f, HlJob.Suppress, -1);
  }
  offerCJobs(world, s, v);
}

/** The view's x-range holds this fixed-point x (nothing off screen, §10). */
function inView(world: World, x: number): boolean {
  const enc = world.encounter;
  return !enc || (x >= enc.viewMin && x <= enc.viewMax);
}

/**
 * M39c: the Disabler's closed list after Wenshou (an eligible freight control, then a temporary
 * barrier) and the Captain's one command on Ultimate. One specialist action at a time.
 */
function offerCJobs(world: World, s: M39State, v: HiddenRoomDef): void {
  const c = s.c;
  if (!c) return;
  const n = v.lifts.length + v.carts.length;
  for (let t = 0; t < n; t += 1) {
    if (freightPaused(s, t)) continue;
    const at = freightAt(s, v, t);
    if (!inView(world, at.x)) continue;
    const f = nearest(world, 'disabler', at.x / 256, at.z / 256);
    if (f) return addJob(world, s, f, HlJob.Freight, t);
  }
  for (let i = 0; i < v.barriers.length; i += 1) {
    const b = v.barriers[i]!;
    if (c.barriers[i]!.changed || !inView(world, fx(b.x))) continue;
    const f = nearest(world, 'disabler', b.x, b.z);
    if (f) return addJob(world, s, f, HlJob.Barrier, i);
  }
  if ((world.encounter?.difficulty ?? 0) >= 4) {
    for (const f of world.bodies) {
      if (hlRole(f) !== 'cntrcpt' || c.commanded.includes(f.id) || !free(world, f)) continue;
      return addJob(world, s, f, HlJob.Command, 0);
    }
  }
}

/** Where a job's actor works it. */
function spotOf(world: World, s: M39State, v: HiddenRoomDef, j: HlJobRec, f: Fighter) {
  switch (j.kind) {
    case HlJob.Erasure:
      return {
        x: fx(v.erasures[j.target]!.x),
        z: fx(v.erasures[j.target]!.z),
        face: fx(v.records[v.erasures[j.target]!.record]!.x),
      };
    case HlJob.Accelerate: {
      const e = v.erasures[j.target]!;
      const side = f.x >= fx(e.x) ? 1 : -1;
      return { x: fx(e.x) + side * fx(90), z: fx(e.z) + fx(20), face: fx(v.records[e.record]!.x) };
    }
    case HlJob.Route: {
      const c = v.groups[j.target]!.control;
      return { x: fx(c.x) + fx(40), z: fx(c.z), face: fx(c.x) };
    }
    case HlJob.Freight: {
      const at = freightAt(s, v, j.target);
      const side = f.x >= at.x ? 1 : -1;
      return { x: at.x + side * fx(HL_C.boxReach), z: at.z, face: at.x };
    }
    case HlJob.Barrier: {
      const b = v.barriers[j.target]!;
      const side = f.x >= fx(b.x) ? 1 : -1;
      return { x: fx(b.x) + side * fx(HL_C.boxReach), z: fx(b.z), face: fx(b.x) };
    }
    case HlJob.Command:
      return { x: f.x, z: f.z, face: f.x + f.facing };
    case HlJob.Corrupt: {
      const p = v.index!.corrupt;
      return { x: fx(p.x), z: fx(p.z), face: fx(v.index!.panel.x) };
    }
    case HlJob.Node:
      return nodeSpot(world, j, f);
    default: {
      const w = s.wenshou!;
      const side = f.x >= w.x ? 1 : -1;
      return { x: w.x + side * fx(HL.suppressReach), z: w.z, face: w.x };
    }
  }
}

/**
 * The enemy AI's hook: a crew member with a job walks to its spot and stands working it (the
 * marked tell), facing the target. True while busy.
 */
export function stepHlJob(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const j = hlJobOf(world, f);
  if (!j) return false;
  const s = world.m39!;
  const v = hiddenOf(world)!;
  f.threat = 0;
  const spot = spotOf(world, s, v, j, f);
  if (!j.working) {
    if (!walkTo(f, prof, spot.x, spot.z, fx(16), fx(12))) return true;
    j.working = true;
    j.progress = 0;
    if (j.kind === HlJob.Erasure) {
      const ledger = v.records[v.erasures[j.target]!.record]!.ledger;
      if (writeHl(world, { kind: 'erasure-start', ledger }, hlRole(f)) !== null) {
        s.jobs = s.jobs.filter((x) => x !== j);
        s.erasureAt[j.target] = world.frame + HL.retry;
        return true;
      }
    }
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  face(f, spot.face);
  return true;
}

// --- Wenshou (reading c) -----------------------------------------------------------------------

function requestWenshou(
  world: World,
  s: M39State,
  v: HiddenRoomDef,
  effect: (typeof HL_EFFECTS)[number],
  f: Fighter,
): void {
  const no = writeHl(world, { kind: 'robot-request', robot: v.wenshou!.robot, effect }, 'hero');
  if (no !== null) {
    m39Log(world, M39Event.RobotRefused, HL_REFUSALS.indexOf(no), f.id);
    return;
  }
  const w = s.wenshou!;
  w.mode = WenshouMode.Approach;
  w.since = world.frame;
}

function dropCover(world: World, s: M39State): void {
  const w = s.wenshou;
  if (!w || w.cover === 0) return;
  const i = world.environment.surfaces.findIndex((x) => x.id === w.cover);
  if (i >= 0) world.environment.surfaces.splice(i, 1);
  w.cover = 0;
}

/** The effect stopped (its end or a suppression): cover down, pause and delay over, back home. */
function endEffect(world: World, s: M39State): void {
  const w = s.wenshou!;
  dropCover(world, s);
  for (const j of s.jobs) j.paused = false;
  unpausePurge(world);
  w.paused = 0;
  s.delayUntil = 0;
  w.mode = WenshouMode.Return;
  w.since = world.frame;
}

function effectOf(s: M39State, v: HiddenRoomDef): string {
  const a = s.record.robot[v.wenshou!.robot]!;
  return a.effect >= 0 ? HL_EFFECTS[a.effect]! : '';
}

function effectFrames(effect: string): number {
  return effect === 'cover' ? HL.cover : effect === 'interference' ? HL.interference : HL.delay;
}

function moveToward(w: { x: number; z: number; facing: number }, x: number, z: number): boolean {
  const sp = fx(HL.robotSpeed);
  const dx = Math.max(-sp, Math.min(sp, x - w.x));
  const dz = Math.max(-sp, Math.min(sp, z - w.z));
  w.x += dx;
  w.z += dz;
  if (dx !== 0) w.facing = dx > 0 ? 1 : -1;
  return w.x === x && w.z === z;
}

function stepWenshou(world: World, s: M39State, v: HiddenRoomDef): void {
  const w = s.wenshou;
  const def = v.wenshou;
  if (!w || !def) return;
  const robot = def.robot;
  switch (w.mode) {
    case WenshouMode.Approach: {
      // A crew member in its way disrupts it before it arrives (reading c).
      const by = world.bodies.find(
        (b) =>
          hlRole(b) !== '' &&
          standing(world, b) &&
          Math.abs(b.x - w.x) <= fx(HL.disruptX) &&
          Math.abs(b.z - w.z) <= fx(HL.disruptZ),
      );
      if (by && writeHl(world, { kind: 'robot-disrupt', robot }, hlRole(by)) === null) {
        w.mode = WenshouMode.Return;
        w.since = world.frame;
        w.readyAt = world.frame + HL.cooldown;
        return;
      }
      const arrived = moveToward(w, fx(def.station.x), fx(def.station.z));
      if (!arrived || world.frame - w.since < HL.approachMin) return;
      if (writeHl(world, { kind: 'robot-activate', robot }, 'canon') !== null) return;
      w.mode = WenshouMode.Active;
      w.since = world.frame;
      w.facing = def.station.x >= def.dock.x ? 1 : -1;
      const effect = effectOf(s, v);
      if (effect === 'cover') {
        w.cover = WENSHOU_COVER_ID;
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
      } else if (effect === 'delay') s.delayUntil = world.frame + HL.delay;
      return;
    }
    case WenshouMode.Active: {
      const effect = effectOf(s, v);
      // Objective Interference pauses one hostile job (never cancels it): the working evidence
      // or civilian job nearest to the marked point, or the first one to start while it runs.
      if (effect === 'interference' && w.paused === 0) {
        let best: HlJobRec | undefined;
        let bd = Infinity;
        for (const j of s.jobs) {
          if (!PRESSURE.includes(j.kind) || !j.working) continue;
          const f = world.bodies.find((b) => b.id === j.actor);
          if (!f) continue;
          const d = Math.abs(f.x - w.x) + Math.abs(f.z - w.z);
          if (d < bd) {
            bd = d;
            best = j;
          }
        }
        if (best) {
          best.paused = true;
          w.paused = best.actor;
          m39Log(world, M39Event.Paused, best.kind, best.actor);
        } else if (s.d && pausePurge(world)) {
          // M39d (§8): during Silas it pauses the working Last Redaction step instead.
          w.paused = s.d.silas.id;
          m39Log(world, M39Event.Paused, 0, s.d.silas.id);
        }
      }
      if (world.frame - w.since < effectFrames(effect)) return;
      if (writeHl(world, { kind: 'robot-end', robot }, 'canon') === null) endEffect(world, s);
      return;
    }
    case WenshouMode.Return: {
      if (!moveToward(w, fx(def.dock.x), fx(def.dock.z))) return;
      w.mode = WenshouMode.Docked;
      w.since = world.frame;
      w.facing = def.station.x >= def.dock.x ? 1 : -1;
      return;
    }
    default:
      return;
  }
}

/** M39b: Reserve Delay holds the next wave back (it never deletes it). */
export function m39WaveHeld(world: World): boolean {
  if (!world.m39) return false;
  // M39d: the Silas wave waits for the three keys and the reveal.
  return world.frame < world.m39.delayUntil || m39dWaveHeld(world);
}

m39dHooks.endEffect = (world) => {
  if (world.m39?.wenshou?.mode === WenshouMode.Active) endEffect(world, world.m39);
};

// --- Tomas's handover (§12) --------------------------------------------------------------------

function stepTomas(world: World, s: M39State, v: HiddenRoomDef): void {
  const t = s.tomas;
  if (!t || !v.tomas) return;
  const go = (step: number) => {
    t.step = step;
    t.since = world.frame;
    m39Log(world, M39Event.TomasStep, step);
  };
  switch (t.step) {
    case TomasStep.Waiting:
      if (livingHeroes(world).some((h) => Math.abs(h.x - t.x) <= fx(HL.tomasReach)))
        go(TomasStep.Handover);
      return;
    case TomasStep.Handover:
      if (world.frame - t.since >= HL.handover) go(TomasStep.Signing);
      return;
    case TomasStep.Signing:
      if (world.frame - t.since >= HL.signing) go(TomasStep.Escort);
      return;
    case TomasStep.Escort: {
      const sp = fx(HL.tomasWalk);
      const ex = fx(v.tomas.exit.x);
      const ez = fx(v.tomas.exit.z);
      t.x += Math.max(-sp, Math.min(sp, ex - t.x));
      t.z += Math.max(-sp, Math.min(sp, ez - t.z));
      if (t.x === ex && t.z === ez) go(TomasStep.Gone);
      return;
    }
    default:
      return;
  }
}

/** A fresh record for tests and the Lab panel. */
export function hlRoomRecord(world: World): HlRecord {
  return world.m39 ? copyHlRecord(world.m39.record) : newHlRecord();
}
