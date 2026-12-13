/**
 * M33a *No Escape at Reedwater* systems (plan decisions 4, 8–13), generic and data-driven:
 *
 * - The Escape-Network Ledger (review 19 check 7): `relay`, `winch`, `motorbike`, each
 *   Active → Disabled, or Active → Used → Pending → Consumed (only these moves). Relay and
 *   winch are M25 hostile channels against an arena asset, worked only by their authority
 *   kits; interrupting the commit, or taking the asset's lieutenant into custody first,
 *   disables it. Used reserves the consequence once: a wave marked `consequence` consumes it
 *   (the relay: one Toll Enforcer group, two on Easy and Medium and three from Hard; the
 *   winch: hidden `winch-cover` scenery appears). The motorbike is Cassian's ride phase:
 *   Stability 0 first disables it; reaching the barrier after his passes uses it, and his
 *   counterable deck entry consumes it as the next phase opens.
 * - Civilian zones: Occupied → Evacuating → Cleared, one `disrupted` bit set by a completed
 *   intimidation channel; the timeout snaps the civilians to the boundary (no disruption).
 * - Escape runs: a key lieutenant below its line makes one warned, interruptible run toward
 *   its asset (never leaving the arena); reaching it while the asset is Active uses it.
 * - The emergency gate: Cassian's one attempt (a `deviceBelow` device); an interrupt
 *   staggers him, success reveals the hidden `gate` scenery (a narrowed lane, one cover).
 * - The tools' deny list (`never:`) and the Mooring Hook's pull (`pulls:`).
 */
import { fx } from '../math/fixed';
import { BreakState, type Breakable, type Fighter, MoveState, type World } from '../world/types';
import { PropertyClass } from '../world/stage';
import { WEAPONS } from '../combat/armory';
import { ENEMIES } from '../combat/roster';
import { enter } from '../combat/reactions';
import { startAction } from '../combat/actions';
import type { EnemyProfile } from '../combat/types';
import { ARENAS, actionIndex, bossPhase, profileOf } from '../enemies/data';
import { walkTo, face } from '../enemies/ai';
import { arrive } from '../enemies/stage2';
import { m32Hooks } from './m32state';
import { mounted } from './riders';
import { PassPhase } from './state';
import { custodyHooks, stepCustody } from '../combat/custody';
import {
  Asset,
  CustodyState,
  LedgerState,
  EscapePhase,
  GateState,
  LEDGER_MOVES,
  M33Event,
  ZoneState,
  custodyRecord,
  ensureM33,
  m33Hooks,
  m33Log,
} from './m33state';

/** Frames of the stagger an interrupted gate attempt costs Cassian. */
export const GATE_STAGGER = 70;
/** An escape run is reached this close to its asset (each axis). */
const ESCAPE_X = fx(40);
const ESCAPE_Z = fx(30);
/** Escape-run walking speed bonus is the kit's own; the run gives up after this long. */
const ESCAPE_LIMIT = 600;
/** How far the Mooring Hook pulls a tagged prop toward the hero. */
const PULL = fx(60);
/** The relay's reinforcements enter at the far edge. */
const RELAY_KIT = 'tollenforcer';

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** Does the arena use any M33 system (then the world gets its `m33` state)? */
export function usesM33(world: World): boolean {
  const a = arenaOf(world);
  if (!a) return false;
  if (a.assets || a.zones || a.custody) return true;
  if (a.devices.some((d) => d.kind === 'emergency-gate')) return true;
  return a.waves.some((w) =>
    w.enemies.some((e) => {
      const k = ENEMIES.findIndex((x) => x.id === e.kit);
      return k >= 0 && !!profileOf({ team: 'enemy', hero: k })?.custody;
    }),
  );
}

/** Arena setup: the M33 state (when used), hidden scenery, the zones' civilians. */
export function setupM33(world: World): void {
  if (!usesM33(world)) return;
  const s = ensureM33(world);
  s.custody = [];
  s.zones = [];
  s.escapes = [];
  s.keys = [];
  s.passes = 0;
  s.entry = false;
  s.gate = GateState.Ready;
  for (const b of world.environment.breakables) if ((b.tags ?? []).includes('hidden')) hide(b);
  const a = arenaOf(world)!;
  for (const z of a.zones ?? []) {
    const ids = z.kits.map((kit, i) => {
      const k = ENEMIES.findIndex((e) => e.id === kit);
      if (k < 0 || !m32Hooks.spawn) return 0;
      const f = m32Hooks.spawn(world, k, fx(z.x + i * 70), fx(z.z + i * 20));
      const enc = world.encounter!;
      enc.waveIds = enc.waveIds.filter((id) => id !== f.id);
      return f.id;
    });
    s.zones.push({
      state: ZoneState.Occupied,
      disrupted: false,
      a: ids[0] ?? 0,
      b: ids[1] ?? 0,
      point: 0,
      at: 0,
    });
  }
}

function hide(b: Breakable): void {
  b.power = b.thresholds[2];
  b.state = BreakState.Broken;
  b.spawned = true;
}

function reveal(world: World, tag: string): number {
  let n = 0;
  for (const b of world.environment.breakables) {
    if (!(b.tags ?? []).includes(tag) || b.state !== BreakState.Broken) continue;
    b.power = 0;
    b.state = BreakState.Intact;
    n += 1;
  }
  return n;
}

/** A hidden prop not yet revealed (the renderer leaves it out). */
export function hiddenProp(world: World, b: Breakable): boolean {
  return !!world.m33 && (b.tags ?? []).includes('hidden') && b.state === BreakState.Broken;
}

// --- the Ledger ---------------------------------------------------------------------------

/** Moves an asset on, only along a legal Ledger edge. Returns whether it moved. */
export function ledgerMove(world: World, asset: number, to: number): boolean {
  const s = ensureM33(world);
  const from = s.ledger[asset] ?? LedgerState.Active;
  if (!(LEDGER_MOVES[from] ?? []).includes(to)) return false;
  s.ledger[asset] = to;
  m33Log(world, M33Event.Ledger, asset, to);
  return true;
}

export function assetState(world: World, asset: number): number {
  return world.m33?.ledger[asset] ?? LedgerState.Active;
}

/** A hostile channel against an asset completed: the asset is Used (its consequence reserved). */
export function assetCommitted(world: World, asset: number): void {
  ledgerMove(world, asset, LedgerState.Used);
}

/** A working commit was interrupted: the asset is Disabled for good. */
export function assetInterrupted(world: World, asset: number): void {
  ledgerMove(world, asset, LedgerState.Disabled);
}

/** A channel's target is done: the asset is no longer Active, or the zone is settled. */
export function m33TargetLocked(world: World, d: { asset?: number; zone?: number }): boolean {
  if (d.asset !== undefined) return assetState(world, d.asset) !== LedgerState.Active;
  if (d.zone !== undefined) {
    const z = world.m33?.zones[d.zone];
    return !z || z.disrupted || z.state === ZoneState.Cleared;
  }
  return false;
}

/** A completed intimidation channel disrupts its zone once (the zone still clears). */
export function zoneIntimidated(world: World, zone: number): void {
  const z = world.m33?.zones[zone];
  if (!z || z.disrupted || z.state === ZoneState.Cleared) return;
  z.disrupted = true;
  m33Log(world, M33Event.Disrupted, zone);
}

/** A lieutenant taken into custody first disables the asset it commands. */
custodyHooks.entered = (world, f) => {
  const asset = profileOf(f)?.escape?.asset;
  if (asset) ledgerMove(world, asset === 'relay' ? Asset.Relay : Asset.Winch, LedgerState.Disabled);
};

/**
 * A wave marked `consequence` starts: a Pending asset's reserved consequence is consumed
 * once (the relay's reinforcements, the winch's position and cover).
 */
export function waveConsequence(world: World, asset: number | undefined): void {
  if (asset === undefined || !world.m33) return;
  // M33b (spec §9.3, plan decision 4): never during an evacuation or a custody; the reserved
  // consequence waits for a safe frame of the same wave (stepM33 tries again).
  if (assetState(world, asset) !== LedgerState.Pending || !consequenceSafe(world)) return;
  if (!ledgerMove(world, asset, LedgerState.Consumed)) return;
  const enc = world.encounter!;
  if (asset === Asset.Relay) {
    const kit = ENEMIES.findIndex((e) => e.id === RELAY_KIT);
    const n = enc.difficulty >= 2 ? 3 : 2;
    for (let i = 0; i < n && kit >= 0 && m32Hooks.spawn; i += 1) {
      const f = m32Hooks.spawn(world, kit, world.bounds.maxX - fx(120 + i * 90), fx(700 + i * 90));
      arrive(world, f);
    }
    m33Log(world, M33Event.Consequence, asset, n);
  } else if (asset === Asset.Winch) {
    m33Log(world, M33Event.Consequence, asset, reveal(world, 'winch-cover'));
  }
}

/** No evacuation, restraint or unfinished key custody is running (a consequence may come). */
function consequenceSafe(world: World): boolean {
  const s = world.m33!;
  if (s.zones.some((z) => z.state === ZoneState.Evacuating)) return false;
  return !s.custody.some(
    (c) => c.key && c.state !== CustodyState.HandedOff && c.state !== CustodyState.Combatant,
  );
}

/** The current wave's consequence is reserved and still waits for a safe frame. */
export function consequenceOwed(world: World): boolean {
  const enc = world.encounter;
  if (!world.m33 || !enc || enc.wave < 0) return false;
  const asset = ARENAS[enc.arena]?.waves[enc.wave]?.consequence;
  if (asset === undefined) return false;
  const st = assetState(world, asset);
  return st === LedgerState.Pending || st === LedgerState.Used;
}

// --- the frame -----------------------------------------------------------------------------

/** One frame (after the encounter step): custody, Ledger, zones, escape runs, Cassian. */
export function stepM33(world: World): void {
  const s = world.m33;
  if (!s) return;
  stepCustody(world);
  // Used reserves its consequence at once (Used → Pending).
  s.ledger.forEach((v, i) => {
    if (v === LedgerState.Used) ledgerMove(world, i, LedgerState.Pending);
  });
  // M33b: a consequence the wave reserved comes on its first safe frame.
  const enc = world.encounter;
  if (enc && enc.wave >= 0) waveConsequence(world, ARENAS[enc.arena]?.waves[enc.wave]?.consequence);
  stepZones(world);
  stepEscapes(world);
  stepCassian(world);
}

function stepZones(world: World): void {
  const s = world.m33!;
  const a = arenaOf(world);
  const enc = world.encounter;
  if (!a || !enc) return;
  (a.zones ?? []).forEach((def, i) => {
    const z = s.zones[i];
    if (!z) return;
    const bodies = [z.a, z.b].map((id) => world.bodies.find((b) => b.id === id));
    for (const f of bodies) {
      if (!f) continue;
      f.vx = 0;
      f.vz = 0;
    }
    if (z.state === ZoneState.Cleared) {
      for (const f of bodies) if (f) enter(f, MoveState.Idle, 0);
      return;
    }
    if (z.state === ZoneState.Occupied) {
      for (const f of bodies) if (f) f.state = MoveState.Idle;
      if (enc.wave >= 0 && world.frame >= enc.start + def.start) {
        z.state = ZoneState.Evacuating;
        z.at = world.frame;
        m33Log(world, M33Event.Zone, i, z.state);
      }
      return;
    }
    // Evacuating: both walk the route; the timeout snaps them to the boundary.
    const last = def.route[def.route.length - 1]!;
    if (world.frame - z.at >= def.timeout) {
      bodies.forEach((f, k) => {
        if (!f) return;
        f.x = fx(last.x + k * 60);
        f.z = fx(last.z);
        f.vx = 0;
        f.vz = 0;
      });
      clear(world, i);
      return;
    }
    const p = def.route[z.point]!;
    let there = true;
    bodies.forEach((f, k) => {
      if (!f) return;
      const tx = fx(p.x + k * 60);
      const tz = fx(p.z);
      const sp = fx(def.speed);
      const dx = Math.max(-sp, Math.min(sp, tx - f.x));
      const dz = Math.max(-sp, Math.min(sp, tz - f.z));
      f.x += dx;
      f.z += dz;
      if (dx !== 0) f.facing = dx > 0 ? 1 : -1;
      f.state = dx !== 0 || dz !== 0 ? MoveState.Walk : MoveState.Idle;
      f.stateFrame += 1;
      if (f.x !== tx || f.z !== tz) there = false;
    });
    if (!there) return;
    z.point += 1;
    if (z.point >= def.route.length) clear(world, i);
  });
}

function clear(world: World, i: number): void {
  const z = world.m33!.zones[i]!;
  z.state = ZoneState.Cleared;
  m33Log(world, M33Event.Zone, i, z.state);
}

/** A zone civilian's body (it walks its route instead of any AI). */
export function zoneActor(world: World, f: Fighter): boolean {
  return !!world.m33?.zones.some((z) => z.a === f.id || z.b === f.id);
}

function assetSpot(world: World, asset: number): { x: number; z: number } | undefined {
  const a = arenaOf(world)?.assets?.find((x) => x.id === asset);
  return a ? { x: fx(a.x), z: fx(a.z) } : undefined;
}

function stepEscapes(world: World): void {
  const s = world.m33!;
  for (const f of world.bodies) {
    const esc = f.team === 'enemy' ? profileOf(f)?.escape : undefined;
    if (!esc || f.ko || custodyRecord(world, f.id) || s.escapes.some((e) => e.id === f.id))
      continue;
    if (f.health * 100 > esc.below * f.maxHealth) continue;
    const asset = esc.asset === 'relay' ? Asset.Relay : Asset.Winch;
    if (!assetSpot(world, asset) || assetState(world, asset) !== LedgerState.Active) continue;
    s.escapes.push({ id: f.id, asset, phase: EscapePhase.Warn, since: world.frame });
    m33Log(world, M33Event.EscapeWarn, f.id, asset);
  }
  for (const e of s.escapes) {
    if (e.phase !== EscapePhase.Warn && e.phase !== EscapePhase.Run) continue;
    const f = world.bodies.find((b) => b.id === e.id);
    const moving = !!f && (f.state === MoveState.Idle || f.state === MoveState.Walk);
    if (
      !f ||
      f.ko ||
      !moving ||
      custodyRecord(world, f.id) ||
      world.frame - e.since > ESCAPE_LIMIT
    ) {
      e.phase = EscapePhase.Interrupted;
      e.since = world.frame;
      m33Log(world, M33Event.EscapeStopped, e.id);
    }
  }
}

/**
 * The enemy AI's hook: a lieutenant on its escape run stands warned, then runs for its
 * asset. Returns true while the run owns the enemy.
 */
export function stepEscapeRun(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const e = world.m33?.escapes.find(
    (x) => x.id === f.id && (x.phase === EscapePhase.Warn || x.phase === EscapePhase.Run),
  );
  if (!e || !prof.escape) return false;
  const spot = assetSpot(world, e.asset);
  if (!spot) return false;
  f.threat = 0;
  if (e.phase === EscapePhase.Warn) {
    f.vx = 0;
    f.vz = 0;
    f.state = MoveState.Idle;
    face(f, spot.x);
    if (world.frame - e.since >= prof.escape.warn) {
      e.phase = EscapePhase.Run;
      e.since = world.frame;
    }
    return true;
  }
  if (!walkTo(f, prof, spot.x, spot.z, ESCAPE_X, ESCAPE_Z)) return true;
  e.phase = EscapePhase.Reached;
  e.since = world.frame;
  m33Log(world, M33Event.EscapeReached, f.id, e.asset);
  assetCommitted(world, e.asset);
  return true;
}

// --- Cassian -------------------------------------------------------------------------------

function bossBody(world: World): Fighter | undefined {
  const b = world.encounter?.boss;
  return b ? world.bodies.find((x) => x.id === b.id) : undefined;
}

/** A ride phase with a barrier counts its passes; enough of them reach the barrier. */
m33Hooks.passDone = (world, f) => {
  const ph = bossPhase(world, f);
  if (!ph?.barrier || !world.m33 || !mounted(f)) return;
  const s = world.m33;
  s.passes += 1;
  if (s.passes < ph.barrier.passes) return;
  if (!ledgerMove(world, Asset.Motorbike, LedgerState.Used)) return;
  // The barrier stop: he steps off at the barrier (never a crash) and owes his deck entry.
  const r = f.ext!.rider!;
  r.phase = PassPhase.Dismounted;
  r.frame = 0;
  enter(f, MoveState.Idle, 0);
  s.entry = true;
  m33Log(world, M33Event.Barrier, f.id, s.passes);
};

/** The emergency gate completed its count: the lane narrows and one cover appears. */
m33Hooks.deviceDone = (world, f, kind) => {
  if (kind !== 'emergency-gate' || !world.m33) return;
  if (world.m33.gate === GateState.Interrupted) return;
  world.m33.gate = GateState.Success;
  for (const d of world.encounter?.devices ?? []) if (d.kind === kind) d.active = false;
  m33Log(world, M33Event.Gate, f.id, reveal(world, 'gate'));
};

function stepCassian(world: World): void {
  const s = world.m33!;
  const f = bossBody(world);
  const enc = world.encounter;
  if (!f || !enc?.boss || f.ko) return;
  const prof = profileOf(f)?.boss;
  const first = prof?.phases[0];
  // Stability 0 before the barrier: the motorbike is Disabled (he dismounted safely).
  if (
    first?.barrier &&
    enc.boss.phase === 0 &&
    f.ext?.rider?.phase === PassPhase.Dismounted &&
    !s.entry &&
    assetState(world, Asset.Motorbike) === LedgerState.Active
  )
    ledgerMove(world, Asset.Motorbike, LedgerState.Disabled);
  // The counterable deck entry, once, as the next phase opens.
  const ph = prof?.phases[enc.boss.phase];
  const entry = first?.barrier?.entry;
  if (
    s.entry &&
    entry &&
    enc.boss.phase > 0 &&
    enc.boss.shift === 0 &&
    (f.state === MoveState.Idle || f.state === MoveState.Walk)
  ) {
    const index = actionIndex(f, entry);
    s.entry = false;
    if (index >= 0) {
      startAction(f, index);
      f.aiAttack = -1;
    }
    ledgerMove(world, Asset.Motorbike, LedgerState.Consumed);
    m33Log(world, M33Event.DeckEntry, f.id);
  }
  // The gate: committed while he works it; any interruption staggers him (one attempt).
  if (ph?.device !== 'emergency-gate') return;
  const dev = enc.devices.find((d) => d.kind === 'emergency-gate');
  if (!dev) return;
  const working = f.state === MoveState.Attack && actionIndex(f, 'winch-crank') === f.action;
  if (s.gate === GateState.Ready && working) {
    s.gate = GateState.Commit;
    m33Log(world, M33Event.Gate, f.id, -1);
  } else if (s.gate === GateState.Commit && !working && dev.active) {
    s.gate = GateState.Interrupted;
    dev.active = false;
    enter(f, MoveState.Hitstun, GATE_STAGGER);
    m33Log(world, M33Event.Gate, f.id, -2);
  }
}

// --- tools ---------------------------------------------------------------------------------

function heldDef(world: World, att: Fighter) {
  if (att.item === 0) return undefined;
  const held = world.items.find((i) => i.id === att.item);
  return held ? WEAPONS[held.def] : undefined;
}

/**
 * The held tool's deny list stops this hit before damage (the tool glances off: the §15.2
 * fallback reaction, a short recoil). Returns true when it did.
 */
export function deniedHit(world: World, att: Fighter, t: Fighter): boolean {
  const never = heldDef(world, att)?.never;
  if (!never || never.length === 0) return false;
  const prof = t.team === 'enemy' ? profileOf(t) : undefined;
  const deny =
    (never.includes('boss') && world.encounter?.boss?.id === t.id) ||
    (never.includes('mount') && mounted(t)) ||
    (never.includes('custody') && !!custodyRecord(world, t.id)) ||
    (never.includes('civilian') && !!prof?.noncombatant);
  if (!deny) return false;
  enter(att, MoveState.Recoil, 14);
  att.action = -1;
  att.attackKind = 0;
  att.vx = -att.facing * fx(2);
  m33Log(world, M33Event.Glance, att.id, t.id);
  return true;
}

/**
 * The held tool spares protected property (its deny list) or pulls a tagged prop toward the
 * hero (the Mooring Hook: light barriers, lines, cargo) instead of damaging it.
 */
export function toolOnProp(world: World, att: Fighter, b: Breakable): boolean {
  const def = heldDef(world, att);
  if (!def) return false;
  if ((def.never ?? []).includes('protected') && b.property === PropertyClass.Protected) {
    m33Log(world, M33Event.Glance, att.id, -b.id);
    return true;
  }
  const tag = (b.tags ?? []).find((x) => (def.pulls ?? []).includes(x));
  if (!tag) return false;
  const dir = att.x >= b.x ? 1 : -1;
  const room = Math.abs(att.x - b.x) - b.hw - fx(40);
  b.x += dir * Math.max(0, Math.min(PULL, room));
  m33Log(world, M33Event.Pull, att.id, b.id);
  return true;
}
