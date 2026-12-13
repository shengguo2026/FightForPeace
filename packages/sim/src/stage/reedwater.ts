/**
 * M33b · *No Escape at Reedwater* on the arena-beat journey (plan
 * docs/superpowers/plans/2026-12-11-m33b-reedwater-mission.md, decisions 3–11; review 19
 * checks 2, 5, 7 and 9). Everything here is data-driven by the arenas' M33 fields and runs
 * only for a stage that keeps the Reedwater record (`journey.rw`: a stage whose arena beats
 * declare a custody team):
 *
 * - The M33 systems in a stage arena (setupM33), with the run record as the authority for
 *   what must never repeat, reopen or reverse: the Ledger, zones already Cleared (and their
 *   disruption), key targets already handed off, Cassian's carried values, the gate.
 * - The deck entry a Used motorbike owes, the recovery card of Secure Every Line, the
 *   co-op custody and partner-defense facts (Guardians at the Crossing).
 * - The four measures of the Apprehension Grade, the Ledger caps' facts, and the Reedwater
 *   part of the results.
 */
import { fx } from '../math/fixed';
import type { BeatDef, StageDef } from '../combat/types';
import { spawnItem } from '../combat/held';
import { weaponIndex } from '../combat/armory';
import { ENEMIES } from '../combat/roster';
import { ARENAS, profileOf } from '../enemies/data';
import { setupM33 } from '../shared/m33';
import { EVIDENCE_IDS } from '../shared/weapons';
import { ensureM32 } from '../shared/m32state';
import {
  ASSET_NAMES,
  Asset,
  CustodyState,
  GateState,
  LedgerState,
  ZoneState,
  m33Hooks,
} from '../shared/m33state';
import {
  BranchOutcome,
  MoveState,
  type RunBoss,
  type RunJourney,
  type RunReedwater,
  type StageRun,
  type World,
} from '../world/types';

/** Key targets by kit and their custody bit (Ivo, Hu, Nadia, Cassian). */
export const KEY_TARGETS = ['relaylt', 'winchlt', 'bikecpt', 'cassian'] as const;
/** The recovery card's provisions (Life, Defense, Momentum), in choice order. */
export const RECOVERY = ['fish-rice-bowl', 'citrus-barley-tea', 'peanut-sesame-crisp'] as const;
/** Partner defense during a co-op restraint (Guardians at the Crossing): the guardians bit. */
export const PARTNER_DEFENSE = 4;
/** How close (each axis) a partner's strike must land to the restrainer to count as defense. */
const GUARD_X = fx(260);
const GUARD_Z = fx(80);

/** Does a stage keep the Reedwater record (an arena beat with a custody team)? */
export function keepsReedwater(def: StageDef): boolean {
  return def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.custody);
}

export function newReedwater(): RunReedwater {
  return {
    ledger: [LedgerState.Active, LedgerState.Active, LedgerState.Active],
    zones: [],
    custody: 0,
    guardians: 0,
    carried: null,
    gate: GateState.Ready,
    incidents: 0,
    live: 0,
    deck: 0,
    custodyFrames: 0,
    evidence: 0,
    recovery: [0, 0],
    card: [],
  };
}

const copyBoss = (b: RunBoss | null): RunBoss | null => (b ? { ...b } : null);

export function copyReedwater(r: RunReedwater): RunReedwater {
  return {
    ...r,
    ledger: [...r.ledger],
    zones: r.zones.map((z) => ({ ...z })),
    carried: copyBoss(r.carried),
    recovery: [...r.recovery],
    card: [...r.card],
  };
}

/**
 * A continue's merge (spec §25, review 19 check 9): restore never rerolls, repeats, reopens,
 * repairs or improves. The Ledger, zones, custody, gate, collateral, custody time, recovery
 * choices and the co-op facts stay as they are now; Cassian's carried values are the
 * checkpoint's (CP4 holds his exact state).
 */
export function mergeReedwater(back: RunReedwater, now: RunReedwater): RunReedwater {
  const r = copyReedwater(now);
  r.carried = copyBoss(back.carried ?? now.carried);
  r.card = [];
  return r;
}

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** A body's key-target bit (0: not a key target). */
function keyBit(f: { team: string; hero: number }): number {
  if (f.team !== 'enemy') return 0;
  const i = KEY_TARGETS.indexOf(ENEMIES[f.hero]?.id as never);
  return i < 0 ? 0 : 1 << i;
}

/** A key target the run already handed off is not spawned again (a continue). */
m33Hooks.skipSpawn = (world, kit) => {
  const rw = world.run?.journey?.rw;
  const i = KEY_TARGETS.indexOf(kit as never);
  return !!rw && i >= 0 && (rw.custody & (1 << i)) !== 0;
};

/**
 * An arena beat starts: the M33 systems with the run record's Ledger, zones already
 * Cleared (their civilians wait at the boundary), Cassian's carried values and the deck
 * entry a Used motorbike owes.
 */
export function enterReedwater(world: World): void {
  const run = world.run;
  const rw = run?.journey?.rw;
  if (!run || !rw) return;
  rw.card = [];
  setupM33(world);
  const s = world.m33;
  const a = arenaOf(world);
  if (!s || !a) return;
  s.ledger = [...rw.ledger];
  for (const z of rw.zones) {
    if (z.beat !== run.beat) continue;
    const rec = s.zones[z.zone];
    const def = a.zones?.[z.zone];
    if (!rec || !def) continue;
    rec.disrupted = z.disrupted > 0;
    if (z.state !== ZoneState.Cleared) continue;
    rec.state = ZoneState.Cleared;
    rec.point = def.route.length;
    const last = def.route[def.route.length - 1]!;
    [rec.a, rec.b].forEach((id, k) => {
      const f = world.bodies.find((b) => b.id === id);
      if (!f) return;
      f.x = fx(last.x + k * 60);
      f.z = fx(last.z);
    });
  }
  // Cassian resumes from the toll run's record (CP4: his exact values).
  if (a.waves.some((w) => w.enemies.some((e) => e.resume)))
    ensureM32(world).carried = copyBoss(rw.carried);
  // A Used motorbike owes its counterable deck entry once, as the deck phase opens.
  if (a.waves.some((w) => w.enemies.some((e) => e.resume)))
    s.entry = s.ledger[Asset.Motorbike] === LedgerState.Pending;
}

/** The record of the beat's zone `i`, created when first needed. */
function zoneRecord(rw: RunReedwater, beat: number, i: number) {
  let z = rw.zones.find((x) => x.beat === beat && x.zone === i);
  if (!z) {
    z = { beat, zone: i, state: ZoneState.Occupied, disrupted: 0 };
    rw.zones.push(z);
  }
  return z;
}

/**
 * One frame (after everyone moved): the Ledger, zones, custody hand-offs and custody time,
 * the gate, the co-op guardians facts and the recovery card go into the run record.
 */
export function stepReedwater(world: World): void {
  const run = world.run;
  const rw = run?.journey?.rw;
  const s = world.m33;
  if (!run || !rw || !s || !world.encounter) return;
  // The Ledger only ever moves forward; the run record follows the world's.
  rw.ledger = [...s.ledger];
  s.zones.forEach((z, i) => {
    if (z.state === ZoneState.Occupied && !z.disrupted) return;
    const rec = zoneRecord(rw, run.beat, i);
    rec.state = Math.max(rec.state, z.state);
    if (z.disrupted) rec.disrupted = 1;
  });
  let protecting = false;
  for (const c of s.custody) {
    if (!c.key) continue;
    const f = world.bodies.find((b) => b.id === c.id);
    if (c.state === CustodyState.HandedOff) {
      if (f) rw.custody |= keyBit(f);
      continue;
    }
    if (c.state !== CustodyState.Combatant) protecting = true;
    if (c.state !== CustodyState.RestraintProtected || c.by === 0) continue;
    // The restrainer (bit by slot), and a partner's strike landing near it (co-op).
    const h = world.bodies.find((b) => b.id === c.by);
    if (!h) continue;
    if (world.frame - c.since === 1) rw.guardians |= 1 << h.slot;
    const partner = world.bodies.find((b) => b.team === 'hero' && b.id !== h.id && !b.ko);
    if (!partner || partner.state !== MoveState.Attack) continue;
    const hit = world.bodies.some(
      (e) =>
        e.team === 'enemy' &&
        !e.ko &&
        e.state === MoveState.Hitstun &&
        e.stateFrame === 1 &&
        Math.abs(e.x - h.x) <= GUARD_X &&
        Math.abs(e.z - h.z) <= GUARD_Z,
    );
    if (hit) rw.guardians |= PARTNER_DEFENSE;
  }
  if (protecting) rw.custodyFrames += 1;
  rw.live = world.shared?.incidents.length ?? 0;
  if (world.encounter.devices.some((d) => d.kind === 'emergency-gate')) rw.deck = rw.live;
  if (s.gate === GateState.Interrupted || s.gate === GateState.Success)
    rw.gate = Math.max(rw.gate, s.gate);
  stepCard(world, rw);
}

/** The custody records of a key target count only after a hand-off (never from Health). */
export function handedOff(rw: RunReedwater): number {
  let n = 0;
  for (let i = 0; i < KEY_TARGETS.length; i += 1) if (rw.custody & (1 << i)) n += 1;
  return n;
}

// --- Secure Every Line: the recovery card -------------------------------------------------

/**
 * Once the line store's goal is met and its fight is over, each hero is offered the three
 * recovery provisions beside its lane; the first one taken is its choice and the other two
 * are put away. The choice is recorded per hero.
 */
function stepCard(world: World, rw: RunReedwater): void {
  const run = world.run!;
  const beat = STAGE_BEAT(world);
  if (!beat || beat.branch?.id !== 'secure-every-line') return;
  if (rw.card.length === 0) {
    if (run.locksDone < 1 || !branchMetHook?.(world, beat)) return;
    const heroes = world.bodies.filter((b) => b.team === 'hero').sort((a, b) => a.slot - b.slot);
    for (const h of heroes) {
      if (rw.recovery[h.slot]) continue;
      RECOVERY.forEach((id, k) => {
        const item = spawnItem(
          world,
          weaponIndex(id),
          fx(1700 + k * 160),
          fx(h.slot === 0 ? 760 : 940),
        );
        rw.card[h.slot * 3 + k] = item.id;
      });
    }
    for (let i = 0; i < 6; i += 1) rw.card[i] ??= 0;
    return;
  }
  for (const slot of [0, 1]) {
    if (rw.recovery[slot]) continue;
    const ids = rw.card.slice(slot * 3, slot * 3 + 3);
    if (ids.every((id) => id === 0)) continue;
    const taken = ids.findIndex((id) => {
      const it = world.items.find((i) => i.id === id);
      return !it || it.holder !== 0;
    });
    if (taken < 0) continue;
    rw.recovery[slot] = taken + 1;
    const rest = ids.filter((_, k) => k !== taken);
    world.items = world.items.filter((i) => !rest.includes(i.id) || i.holder !== 0);
  }
}

/** Late-bound helpers from the stage engine (avoids an import cycle). */
let STAGE_BEAT: (world: World) => BeatDef | null = () => null;
let branchMetHook: ((world: World, beat: BeatDef) => boolean) | null = null;
export function installReedwaterHooks(
  beatOf: (world: World) => BeatDef | null,
  branchMet: (world: World, beat: BeatDef) => boolean,
): void {
  STAGE_BEAT = beatOf;
  branchMetHook = branchMet;
}

/** The beat is left: hero incidents, the zone records and Cassian's carried record. */
export function leaveReedwater(world: World): void {
  const rw = world.run?.journey?.rw;
  if (!rw) return;
  rw.incidents += world.shared?.incidents.length ?? 0;
  rw.live = 0;
  if (world.m32?.carried && profileOf({ team: 'enemy', hero: world.m32.carried.kit })?.custody)
    rw.carried = copyBoss(world.m32.carried);
  rw.card = [];
}

// --- facts, measures and results ------------------------------------------------------------

/** Zones of the mandatory beats (branch beats' witnesses never enter the grade). */
function mandatoryZones(def: StageDef): { beat: number; zone: number; id: string }[] {
  return def.beats.flatMap((b, bi) =>
    b.arena < 0 || b.branch
      ? []
      : (ARENAS[b.arena]?.zones ?? []).map((z, zi) => ({ beat: bi, zone: zi, id: z.id })),
  );
}

export interface ReedwaterLedgers {
  /** The three assets: active, disabled, used (consequence pending) or consumed. */
  assets: { id: string; state: 'active' | 'disabled' | 'used' | 'consumed' }[];
  /** Each mandatory zone: cleared or not, and its disruption. */
  zones: { id: string; cleared: boolean; disrupted: boolean }[];
  /** Key targets handed off (ids), of four. */
  custody: string[];
  /** The emergency gate: ready (never tried), interrupted or success. */
  gate: 'ready' | 'interrupted' | 'success';
  /** Hero-caused protected collateral incident clusters (the deck's on their own too). */
  incidents: number;
  /** Incident clusters on the ferry deck (The Last Gate Stays Open needs none). */
  deck: number;
  /** Fact counts the caps read. */
  used: number;
  disabled: number;
  disrupted: number;
  undisrupted: number;
  /** Recovery card choices per slot (0 none, 1 Life, 2 Defense, 3 Momentum). */
  recovery: number[];
  /** Co-op: both heroes restrained a target and a partner defended (Guardians). */
  guardians: boolean;
  /** Frames of protected custody (not active time). */
  custodyFrames: number;
  /** Evidence collected on touch (weapon ids, in EVIDENCE_IDS order). */
  evidence: string[];
  /** Leaderboard bonus points from completed branches (never in the rank). */
  bonus: number;
  /** Every cap the run met (its cause id), lowest rank first, then by id. */
  causes: string[];
}

const ASSET_STATE = ['active', 'disabled', 'used', 'used', 'consumed'] as const;

export function reedwaterLedgers(run: StageRun, def: StageDef): ReedwaterLedgers | null {
  const rw = run.journey?.rw;
  if (!rw) return null;
  const assets = ASSET_NAMES.map((id, i) => ({ id, state: ASSET_STATE[rw.ledger[i] ?? 0]! }));
  const zones = mandatoryZones(def).map((z) => {
    const r = rw.zones.find((x) => x.beat === z.beat && x.zone === z.zone);
    return {
      id: z.id,
      cleared: r?.state === ZoneState.Cleared,
      disrupted: (r?.disrupted ?? 0) > 0,
    };
  });
  const used = assets.filter((a) => a.state === 'used' || a.state === 'consumed').length;
  const disabled = assets.filter((a) => a.state === 'disabled').length;
  const disrupted = zones.filter((z) => z.disrupted).length;
  const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
  const l: ReedwaterLedgers = {
    assets,
    zones,
    custody: KEY_TARGETS.filter((_, i) => (rw.custody & (1 << i)) !== 0),
    gate:
      rw.gate === GateState.Success
        ? 'success'
        : rw.gate === GateState.Interrupted
          ? 'interrupted'
          : 'ready',
    incidents: rw.incidents + rw.live,
    deck: rw.deck,
    used,
    disabled,
    disrupted,
    undisrupted: zones.length - disrupted,
    recovery: [...rw.recovery],
    guardians: (rw.guardians & 3) === 3 && (rw.guardians & PARTNER_DEFENSE) !== 0,
    custodyFrames: rw.custodyFrames,
    evidence: EVIDENCE_IDS.filter((_, i) => (rw.evidence & (1 << i)) !== 0),
    bonus: done * (def.branchBonus ?? 0),
    causes: [],
  };
  l.causes = ledgerCaps(l, def).map((c) => c.reason);
  return l;
}

const RANK_ORDER = ['C', 'B', 'A', 'S'];

/**
 * The Ledger caps that apply (spec §20.2): order-independent, each with its own cause, the
 * lowest rank first and then by id, so the first is the cap the results name.
 */
export function ledgerCaps(
  l: Pick<ReedwaterLedgers, 'used' | 'disabled' | 'disrupted' | 'undisrupted' | 'incidents'>,
  def: StageDef,
): { reason: string; rank: string }[] {
  const facts = {
    used: l.used,
    disabled: l.disabled,
    disrupted: l.disrupted,
    undisrupted: l.undisrupted,
    collateral: l.incidents,
  };
  return (def.grade.ledgerCaps ?? [])
    .filter((c) => {
      const v = facts[c.fact];
      return (c.min === undefined || v >= c.min) && (c.max === undefined || v <= c.max);
    })
    .map((c) => ({ reason: `reedwater.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) =>
        RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** Collateral share by incident clusters: none 100, one 75, two 50, three or more (major) 0. */
export function collateralShare(incidents: number): number {
  return incidents <= 0 ? 100 : incidents === 1 ? 75 : incidents === 2 ? 50 : 0;
}

/** Seconds of active-time allowance a completed branch adds (the branch is compensated). */
export const RW_BRANCH_ALLOWANCE = 240;

/** The four Reedwater measures (0–100 and the value shown), or null for another measure. */
export function reedwaterMeasure(
  measure: string,
  run: StageRun,
  def: StageDef,
): { pct: number; value: string } | null {
  const l = reedwaterLedgers(run, def);
  if (!l) return null;
  const s = run.stats;
  switch (measure) {
    case 'apprehension': {
      // Custody records (70 at an authenticated clear), 10 per Disabled asset, the gate's
      // success costs 10.
      const custody = Math.trunc((l.custody.length * 70) / KEY_TARGETS.length);
      const gate = l.gate === 'success' ? 10 : 0;
      const pct = Math.max(0, Math.min(100, custody + 10 * l.disabled - gate));
      return { pct, value: `${l.custody.length}/${KEY_TARGETS.length}` };
    }
    case 'civilian': {
      // Undisrupted zones 55, collateral restraint 45 (branches never enter the rank, §13).
      const zones = l.zones.length > 0 ? Math.trunc((55 * l.undisrupted) / l.zones.length) : 55;
      const pct = Math.min(100, zones + Math.trunc((collateralShare(l.incidents) * 45) / 100));
      return { pct, value: `${l.undisrupted}/${l.zones.length}` };
    }
    case 'mastery': {
      const pct = Math.max(0, 100 - 20 * run.continuesUsed - 5 * s.downs);
      return { pct, value: `${pct}%` };
    }
    case 'resources': {
      // Active time against the par: protected custody is not active time, each completed
      // branch adds its allowance; 20 points per continue.
      const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
      const secs = Math.max(
        0,
        Math.trunc((s.frames - l.custodyFrames) / 60) - done * RW_BRANCH_ALLOWANCE,
      );
      const par = def.timePar;
      const time = secs <= par[0]! ? 100 : secs <= par[1]! ? 75 : secs <= par[2]! ? 50 : 25;
      const pct = Math.max(0, time - 20 * run.continuesUsed);
      return { pct, value: `${Math.trunc(secs / 60)}:${String(secs % 60).padStart(2, '0')}` };
    }
    default:
      return null;
  }
}

/** Journey copies (checkpoints) carry the Reedwater record. */
export function withReedwater(j: RunJourney): Pick<RunJourney, 'rw'> {
  return j.rw ? { rw: copyReedwater(j.rw) } : {};
}
