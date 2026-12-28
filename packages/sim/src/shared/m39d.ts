/**
 * M39d Stage 7 *The Hidden Ledger*: the Three Keys, the reveal and Silas Kern in the Combat Lab
 * (plan docs/superpowers/plans/2026-12-27-m39d-stage7-silas-and-the-reveal.md; spec §7.9, §8,
 * §11, §12, §15, §25; review 32 checks 5 and 10). The room's M39a record lives in `world.m39`
 * and changes only through `writeHl`; this module adds a room's `nodes` and `silas` parts:
 *
 * - **Hold the Three Keys** (§7.9): once the three records are Secured, a hero aligns each node
 *   at its stand (Interact, the progress kept on the node between holds). A crew member's warned
 *   reset (any role on the record's `node-incident` list; within the evidence budget, one solo and
 *   two staggered in co-op) puts one node's progress back to 0 and writes one node incident; it
 *   never touches integrity, and an aligned node is locked. The three aligned write `authenticate`
 *   (canon): the reveal. For its length nothing hostile acts; any crew member still standing
 *   lays down and surrenders into group custody (their orders are void; never a flee), so Silas
 *   enters at once, with no ordinary wave and no adds.
 * - **Silas Kern** (§11): *Controlled Access* ends the moment the projection shield's finite
 *   Guard breaks (it never comes back). *Suppression Geometry* sets the three emitters down at
 *   their fixed points: one warned lane at a time solo, two staggered in co-op, always on
 *   different emitters so one depth stays safe; a lane strikes heroes only (never evidence,
 *   people or controls), each hero once per firing, and a normal guard facing it blocks. He may
 *   visibly suppress Wenshou's active effect with a raised hand (`robot-suppress`, source
 *   `silas`); a hit stops it and he does not try again during that effect. *Last Redaction* is
 *   one sequence at the purge console: Seal Supplemental Archive, Divert Emergency Power, Trigger
 *   Purge, each a warned channel; any hit stops the sequence in a short stagger, each completed
 *   step writes `purge-step` (one Archive Preservation Incident), all three trigger the emergency
 *   isolation. Either way *Closed File* follows at once: no retry, no shield or emitters, no adds,
 *   nothing replenished. Live custody (the M33 pipeline) writes `capture` (source `hero`).
 * - **The boss allocation** (§8): Wenshou's `robot.stage7.silas` spans every phase and never
 *   refreshes (Mobile Cover, or Objective Interference pausing the active Last Redaction step,
 *   never cancelling or completing it). The record as Silas entered is kept (`preBoss`): a
 *   restart of his fight from it restores the allocation exactly (`WorldOptions.hlRecord`).
 * - **Tomas's statement** (§12): once Silas is handed off, Tomas walks in with the Council officer
 *   and makes his statement line by line; the room's result waits for it.
 */
import { fx } from '../math/fixed';
import { BODY_HALF_W } from '../movement/profile';
import { type Fighter, MoveState, type World } from '../world/types';
import type { EnemyProfile, HiddenRoomDef } from '../combat/types';
import { enter, interrupt } from '../combat/reactions';
import { hazardStrike } from '../combat/environment';
import { ARENAS, livingHeroes, profileOf } from '../enemies/data';
import { ENEMIES } from '../combat/roster';
import { walkTo } from '../enemies/ai';
import { HlLedgerState, type HlRecord, copyHlRecord } from '../objectives/hlledger';
import { gearBroken } from './fighters';
import { CustodyState, custodyRecord, restraining } from './m33state';
import {
  HlJob,
  type HlJobRec,
  LaneMode,
  M39Event,
  type M39State,
  type M39dState,
  type NodeRec,
  PurgeMode,
  type SilasRec,
  StatementStep,
  WenshouMode,
  m39Log,
  writeHl,
} from './m39state';

/** M39d candidates (frames at 60 Hz, px). Combat Lab numbers; M39e may move them to data. */
export const HL_D = {
  /** The reveal: the three dossier portraits and the leaders' names on the records. */
  reveal: 480,
  /** Suppression Geometry's lanes: half depth, warning, firing, the gap after one, the co-op
   *  stagger of the second lane's warning, and the damage of a lane's strike. */
  laneHalf: 55,
  laneWarn: 96,
  laneActive: 48,
  /** Playtest (Guo 2026-12-28: "the ground was marked yellow, but nothing came"): a firing
   *  lane's beam runs from its emitter to the room's far edge in this long, striking each hero
   *  in the band as its front passes; the whole band stays live for the rest of laneActive. */
  laneSweep: 30,
  laneGap: 150,
  laneStagger: 72,
  laneDamage: 40,
  /** No lane before this long into Suppression Geometry (the emitters being set down). */
  laneFirst: 120,
  /** A struck hero is safe from lanes for this long (anti-trapping). */
  laneSafe: 120,
  /** His raised hand against Wenshou's active effect (the tell), and how near he must be. */
  suppressTell: 150,
  suppressRange: 1100,
  /** Each Last Redaction step's warned channel, in order. */
  purge: [150, 150, 180] as readonly number[],
  /** A stopped sequence: the short punishable stagger. */
  purgeStagger: 90,
  /** He works the console from this far beside it (outside its footprint, CONSOLE_HALF). */
  consoleGap: 145,
  /** Tomas's walk in with the officer, and each line of his statement. */
  tomasWalk: 2,
  line: 300,
} as const;

/**
 * Playtest (Guo 2026-12-28: "the hero could go through all key nodes, make them solid"; the
 * supplemental archive and the purge console too). Footprints (half width and half depth, px)
 * that m39Collide pushes standing bodies out of. A node stand's stays inside Interact's reach
 * (HL.reachX 100 less a body's half width 36), so a hero against it still aligns it.
 */
// M39e playtest: 64, the drawn stand's base (71 px left of its point, 60 right).
export const NODE_HALF = { w: 64, d: 16 } as const;
export const CONSOLE_HALF = { w: 100, d: 20 } as const;
export const SHUTTER_HALF = { w: 100, d: 20 } as const;

/** The room's solid M39d props: each footprint's centre and half sizes (px). */
export function m39dFootprints(v: HiddenRoomDef): { x: number; z: number; w: number; d: number }[] {
  const out: { x: number; z: number; w: number; d: number }[] = (v.nodes?.stands ?? []).map(
    (p) => ({ x: p.x, z: p.z, ...NODE_HALF }),
  );
  if (v.silas) {
    out.push({ ...v.silas.console, ...CONSOLE_HALF });
    out.push({ ...v.silas.shutter, ...SHUTTER_HALF });
  }
  return out;
}

/** The lines of Tomas's statement (spec §12): `s7.statement.<n>`. */
export const HL_STATEMENT_LINES = 9;

/** The Silas phases by index (his kit's order). */
export const SilasPhase = { Access: 0, Geometry: 1, Redaction: 2, ClosedFile: 3 } as const;

const SILAS = 'silas';

function hidden(world: World): HiddenRoomDef | undefined {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena]?.hidden : undefined;
}

/** Does the room have M39d parts (nodes or Silas)? */
export function usesM39d(v: HiddenRoomDef): boolean {
  return !!v.nodes || !!v.silas;
}

const authenticated = (r: HlRecord) =>
  r.ledgers.every((l) => l.state === HlLedgerState.Authenticated);
const allSecured = (r: HlRecord) => r.ledgers.every((l) => l.state === HlLedgerState.Secured);

function newSilas(): SilasRec {
  return {
    id: 0,
    planted: false,
    lanes: [],
    laneAt: 0,
    suppress: 0,
    suppressSince: 0,
    purge: PurgeMode.None,
    step: 0,
    progress: 0,
    paused: false,
    isolated: false,
    captured: false,
  };
}

/** The room's M39d state (setupM39 calls it once the record is in place). */
export function newM39d(world: World, v: HiddenRoomDef, record: HlRecord): M39dState {
  const start = world.encounter?.start ?? world.frame;
  const done = authenticated(record);
  return {
    nodes: (v.nodes?.stands ?? []).map((): NodeRec => ({
      progress: 0,
      done,
      resetAt: start + (v.nodes?.start ?? 0),
    })),
    revealAt: -1,
    preBoss: null,
    silas: newSilas(),
    statement: null,
  };
}

// --- who is who --------------------------------------------------------------------------------

/** Is this fighter Silas (his kit)? */
export function isSilas(f: Fighter): boolean {
  return f.team === 'enemy' && ENEMIES[f.hero]?.id === SILAS;
}

/** Silas as the room's boss (or undefined). */
export function silasBoss(world: World): Fighter | undefined {
  const b = world.encounter?.boss;
  if (!b) return undefined;
  const f = world.bodies.find((x) => x.id === b.id);
  return f && isSilas(f) ? f : undefined;
}

// --- the nodes (§7.9) --------------------------------------------------------------------------

/** The reveal is running (nothing hostile acts). */
export function revealing(world: World): boolean {
  const d = world.m39?.d;
  return !!d && d.revealAt >= 0 && world.frame < d.revealAt + HL_D.reveal;
}

/** The node (index) whose stand is in reach of this hero and can be aligned now, or -1. */
export function nodeInReach(world: World, f: Fighter, reachX: number, reachZ: number): number {
  const s = world.m39;
  const v = hidden(world);
  if (!s?.d || !v?.nodes || !allSecured(s.record)) return -1;
  return v.nodes.stands.findIndex(
    (p, i) =>
      !s.d!.nodes[i]!.done &&
      Math.abs(fx(p.x) - f.x) <= fx(reachX) &&
      Math.abs(fx(p.z) - f.z) <= fx(reachZ),
  );
}

/** One frame of a hero's node hold: true when the node is aligned (the hold ends). */
export function stepNodeHold(world: World, node: number): boolean {
  const s = world.m39!;
  const d = s.d!;
  const v = hidden(world)!;
  const n = d.nodes[node]!;
  if (n.done) return true;
  // A crew member working this node holds its progress (it fills again once he is stopped).
  if (s.jobs.some((j) => j.kind === HlJob.Node && j.target === node && j.working)) return false;
  n.progress += 1;
  if (n.progress < v.nodes!.need) return false;
  n.done = true;
  m39Log(world, M39Event.NodeDone, node);
  if (d.nodes.every((x) => x.done)) authenticate(world, s);
  return true;
}

/** The three keys aligned: authenticate (canon), the reveal, the crew stands down. */
function authenticate(world: World, s: M39State): void {
  if (writeHl(world, { kind: 'authenticate' }, 'canon') !== null) return;
  const d = s.d!;
  d.revealAt = world.frame;
  s.jobs = [];
  m39Log(world, M39Event.Reveal, 0);
  // Their orders are void: any crew member still standing lays down and surrenders (group
  // custody, counted by the record's `custody`); never a flee, so nothing is lost.
  for (const f of world.bodies) {
    if (f.team !== 'enemy' || f.ko || !profileOf(f) || profileOf(f)!.noncombatant) continue;
    if (profileOf(f)!.custody !== 'group' || custodyRecord(world, f.id)) continue;
    interrupt(f);
    f.health = 0;
    f.ko = true;
    f.threat = 0;
    f.vx = 0;
    f.vz = 0;
    enter(f, MoveState.Surrender, 0);
  }
}

/** The next wave is held: the Silas wave waits for the reveal to end (§7.9). */
export function m39dWaveHeld(world: World): boolean {
  const s = world.m39;
  const v = hidden(world);
  if (!s?.d || !v?.nodes) return false;
  return !authenticated(s.record) || revealing(world);
}

/** Is this crew job's node still a target (in progress, not aligned)? */
export function nodeJobValid(world: World, j: HlJobRec): boolean {
  const n = world.m39?.d?.nodes[j.target];
  return !!n && !n.done;
}

/** The node a crew job may target now (in progress, not aligned, its reset retry over), or -1. */
export function nodeForJob(world: World): number {
  const s = world.m39;
  const v = hidden(world);
  if (!s?.d || !v?.nodes || revealing(world) || authenticated(s.record)) return -1;
  return s.d.nodes.findIndex(
    (n, i) =>
      !n.done &&
      n.progress > 0 &&
      world.frame >= n.resetAt &&
      !s.jobs.some((j) => j.kind === HlJob.Node && j.target === i),
  );
}

/** A completed crew reset: the node's progress back to 0, one node incident (never integrity). */
export function completeNodeJob(world: World, j: HlJobRec, role: string): void {
  const s = world.m39!;
  const v = hidden(world)!;
  const n = s.d!.nodes[j.target]!;
  n.resetAt = world.frame + v.nodes!.retry;
  if (n.done) return;
  if (writeHl(world, { kind: 'node-incident', node: j.target }, role) !== null) return;
  n.progress = 0;
  m39Log(world, M39Event.NodeReset, j.target, j.actor);
}

/** A stopped crew reset waits its retry. */
export function stopNodeJob(world: World, j: HlJobRec): void {
  const v = hidden(world)!;
  const n = world.m39!.d!.nodes[j.target];
  if (n) n.resetAt = world.frame + v.nodes!.retry;
}

/** Where a crew member works a node reset (beside its stand), and what he faces. */
export function nodeSpot(
  world: World,
  j: HlJobRec,
  f: Fighter,
): { x: number; z: number; face: number } {
  const p = hidden(world)!.nodes!.stands[j.target]!;
  const side = f.x >= fx(p.x) ? 1 : -1;
  return { x: fx(p.x) + side * fx(90), z: fx(p.z) + fx(20), face: fx(p.x) };
}

/** The reset's tell. */
export function nodeTell(world: World): number {
  return hidden(world)?.nodes?.tell ?? 1;
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame (stepM39 calls it): Silas's parts, the lanes, the capture, Tomas's statement. */
export function stepM39d(world: World): void {
  const s = world.m39;
  const d = s?.d;
  const v = hidden(world);
  if (!s || !d || !v) return;
  const f = world.bodies.find((x) => isSilas(x));
  const r = d.silas;
  const b = world.encounter?.boss;
  if (f && r.id === 0) {
    // He enters: the pre-boss anchor (what a restart of his fight restores).
    r.id = f.id;
    d.preBoss = copyHlRecord(s.record);
  }
  if (f && b && b.id === f.id && v.silas) bossFrame(world, s, d, v, f);
  if (f && !r.captured) {
    const c = custodyRecord(world, f.id);
    if (c && c.state !== CustodyState.Combatant) {
      r.captured = true;
      r.lanes = [];
      if (writeHl(world, { kind: 'capture' }, 'hero') === null)
        m39Log(world, M39Event.SilasCaptured, 0, f.id);
    }
  }
  stepStatement(world, d, v, f);
}

function bossFrame(world: World, s: M39State, d: M39dState, v: HiddenRoomDef, f: Fighter): void {
  const b = world.encounter!.boss!;
  const r = d.silas;
  // Controlled Access ends the moment the shield breaks (whatever his Health).
  if (b.phase === SilasPhase.Access && gearBroken(f) && !b.pending && b.shift === 0) {
    b.pending = true;
    b.pendingSince = world.frame;
  }
  // The projection shield never comes back (spec §11: no shield recovery), also in a Lab room
  // that starts him after Controlled Access.
  if (b.phase >= SilasPhase.Geometry && f.ext?.gear && f.ext.gear[0]! > 0) f.ext.gear[0] = 0;
  if (b.phase >= SilasPhase.Geometry && !r.planted && b.shift === 0) {
    r.planted = true;
    r.laneAt = world.frame + HL_D.laneFirst;
  }
  // Last Redaction resolved (stopped or complete): Closed File follows at once.
  if (
    b.phase === SilasPhase.Redaction &&
    r.purge === PurgeMode.Done &&
    !b.pending &&
    b.shift === 0
  ) {
    b.pending = true;
    b.pendingSince = world.frame;
  }
  if (b.phase === SilasPhase.Geometry && b.shift === 0 && !f.ko) stepLanes(world, s, r, v);
  else r.lanes = [];
  // His raised hand ends once Wenshou's effect is no longer active.
  if (r.suppress === 1 && s.wenshou?.mode !== WenshouMode.Active) r.suppress = 0;
  if (s.wenshou?.mode !== WenshouMode.Active && r.suppress === 2) r.suppress = 0;
}

/** Where a firing lane's beam front is `t` frames after it fired (fixed point x). */
export function laneFront(world: World, emitterX: number, t: number): number {
  const ex = fx(emitterX);
  const k = Math.max(0, Math.min(t, HL_D.laneSweep));
  return ex - Math.trunc(((ex - world.bounds.minX) * k) / HL_D.laneSweep);
}

// --- Suppression Geometry's lanes --------------------------------------------------------------

function stepLanes(world: World, s: M39State, r: SilasRec, v: HiddenRoomDef): void {
  const em = v.silas!.emitters;
  const heroes = livingHeroes(world).sort((a, b) => a.slot - b.slot);
  // The protected interval (a restraint) holds the lanes.
  const hold = (world.m33 && restraining(world)) || heroes.length === 0;
  for (const l of r.lanes) {
    const t = world.frame - l.since;
    if (l.mode === LaneMode.Warn && t >= HL_D.laneWarn) {
      l.mode = LaneMode.Active;
      l.since = world.frame;
      l.hit = [];
      m39Log(world, M39Event.LaneFire, l.emitter);
    } else if (l.mode === LaneMode.Active) {
      const z = fx(em[l.emitter]!.z);
      const front = laneFront(world, em[l.emitter]!.x, t);
      for (const h of heroes) {
        if (l.hit.includes(h.id) || h.y > fx(120)) continue;
        if (Math.abs(h.z - z) > fx(HL_D.laneHalf)) continue;
        if (h.x - BODY_HALF_W > fx(em[l.emitter]!.x) || h.x + BODY_HALF_W < front) continue;
        l.hit.push(h.id);
        if (hazardStrike(world, h, h.x, z, HL_D.laneDamage, 0x3940 + l.emitter))
          m39Log(world, M39Event.LaneHit, l.emitter, h.id);
      }
      if (t >= HL_D.laneActive) l.mode = LaneMode.Off;
    }
  }
  r.lanes = r.lanes.filter((l) => l.mode !== LaneMode.Off);
  if (hold || world.frame < r.laneAt) return;
  // Solo one lane at a time; co-op two, the second's warning staggered after the first, never
  // on the same emitter: at least one of the three depths is always safe.
  const most = heroes.length >= 2 ? 2 : 1;
  if (r.lanes.length >= most) return;
  if (r.lanes.length === 1 && world.frame - r.lanes[0]!.since < HL_D.laneStagger) return;
  const target = heroes[r.lanes.length % heroes.length]!;
  let best = -1;
  let bd = Infinity;
  em.forEach((p, i) => {
    if (r.lanes.some((l) => l.emitter === i)) return;
    const dz = Math.abs(fx(p.z) - target.z);
    if (dz < bd) {
      bd = dz;
      best = i;
    }
  });
  if (best < 0) return;
  r.lanes.push({ emitter: best, mode: LaneMode.Warn, since: world.frame, hit: [] });
  m39Log(world, M39Event.LaneWarn, best);
  if (r.lanes.length >= most)
    r.laneAt = world.frame + HL_D.laneWarn + HL_D.laneActive + HL_D.laneGap;
}

// --- his step (the AI hook) --------------------------------------------------------------------

/**
 * One actionable frame of Silas before his defense planning and attacks: the Last Redaction
 * sequence and the raised hand against Wenshou's effect. True while busy with one of them.
 */
export function stepSilas(world: World, f: Fighter, prof: EnemyProfile): boolean {
  const s = world.m39;
  const d = s?.d;
  const v = hidden(world);
  const b = world.encounter?.boss;
  if (!s || !d || !v?.silas || !b || b.id !== f.id) return false;
  if (b.pending || b.shift > 0 || b.stagger > 0) return false;
  const r = d.silas;
  if (b.phase === SilasPhase.Redaction) return stepPurge(world, s, r, v, f, prof);
  if (b.phase === SilasPhase.Geometry) return stepSuppress(world, s, r, f);
  return false;
}

function quiet(f: Fighter): void {
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  f.threat = 0;
}

function stepSuppress(world: World, s: M39State, r: SilasRec, f: Fighter): boolean {
  const w = s.wenshou;
  if (!w || w.mode !== WenshouMode.Active || r.suppress === 2) return false;
  if (r.suppress === 0) {
    if (Math.abs(w.x - f.x) > fx(HL_D.suppressRange)) return false;
    r.suppress = 1;
    r.suppressSince = world.frame;
    m39Log(world, M39Event.SilasSuppress, 0, f.id);
  }
  quiet(f);
  f.facing = w.x >= f.x ? 1 : -1;
  if (world.frame - r.suppressSince < HL_D.suppressTell) return true;
  r.suppress = 2;
  const v = hidden(world)!;
  if (
    v.wenshou &&
    writeHl(world, { kind: 'robot-suppress', robot: v.wenshou.robot }, SILAS) === null
  ) {
    m39Log(world, M39Event.SilasSuppress, 1, f.id);
    m39dHooks.endEffect?.(world);
  }
  return true;
}

function stepPurge(
  world: World,
  s: M39State,
  r: SilasRec,
  v: HiddenRoomDef,
  f: Fighter,
  prof: EnemyProfile,
): boolean {
  if (r.purge === PurgeMode.Done) return false;
  const c = v.silas!.console;
  if (r.purge === PurgeMode.None) {
    r.purge = PurgeMode.Walk;
    r.step = 0;
    r.progress = 0;
    m39Log(world, M39Event.PurgeWarn, 0, f.id);
  }
  if (r.purge === PurgeMode.Walk) {
    f.threat = 0;
    // The console is solid: he works it from the side he comes from (never walks through it).
    const side = f.x <= fx(c.x) ? -1 : 1;
    if (!walkTo(f, prof, fx(c.x + side * HL_D.consoleGap), fx(c.z), fx(14), fx(10))) return true;
    r.purge = PurgeMode.Step;
    r.progress = 0;
  }
  quiet(f);
  f.facing = f.x <= fx(c.x) ? 1 : -1;
  // Objective Interference pauses the step (never cancels or completes it).
  if (r.paused || (world.m33 && restraining(world))) return true;
  r.progress += 1;
  if (r.progress < HL_D.purge[r.step]!) return true;
  writeHl(world, { kind: 'purge-step' }, SILAS);
  m39Log(world, M39Event.PurgeStep, r.step, f.id);
  r.step += 1;
  r.progress = 0;
  if (r.step >= HL_D.purge.length) {
    r.isolated = true;
    r.purge = PurgeMode.Done;
    m39Log(world, M39Event.Isolation, 0, f.id);
  } else m39Log(world, M39Event.PurgeWarn, r.step, f.id);
  return true;
}

/**
 * A hero's hit on Silas: during Last Redaction (walking to the console or at it) the sequence
 * stops in a short punishable stagger (true: the caller skips the ordinary reaction); a hit
 * during his raised hand stops it (false: the ordinary flinch follows).
 */
export function silasHit(world: World, t: Fighter): boolean {
  const s = world.m39;
  const d = s?.d;
  const b = world.encounter?.boss;
  if (!d || !b || b.id !== t.id || !isSilas(t)) return false;
  const r = d.silas;
  if (r.suppress === 1) {
    r.suppress = 2;
    m39Log(world, M39Event.SilasSuppress, 2, t.id);
    return false;
  }
  if (b.phase !== SilasPhase.Redaction) return false;
  if (r.purge !== PurgeMode.Walk && r.purge !== PurgeMode.Step) return false;
  r.purge = PurgeMode.Done;
  r.paused = false;
  m39Log(world, M39Event.PurgeStopped, r.step, t.id);
  interrupt(t);
  enter(t, MoveState.Hitstun, HL_D.purgeStagger);
  t.vx = 0;
  t.vz = 0;
  return true;
}

/** Last Redaction is resolved (phase `require: purge`). */
export function purgeResolved(world: World): boolean {
  return world.m39?.d?.silas.purge === PurgeMode.Done;
}

/** Objective Interference: pause Silas's working step (true when it paused it). */
export function pausePurge(world: World): boolean {
  const r = world.m39?.d?.silas;
  if (!r || r.purge !== PurgeMode.Step || r.paused) return false;
  r.paused = true;
  return true;
}

/** The interference's end (or a suppression): the step works on. */
export function unpausePurge(world: World): void {
  const r = world.m39?.d?.silas;
  if (r) r.paused = false;
}

/** Late-bound (m39.ts): end Wenshou's active effect after a suppression. */
export const m39dHooks: { endEffect: ((world: World) => void) | null } = { endEffect: null };

// --- Tomas's statement (§12) -------------------------------------------------------------------

function stepStatement(world: World, d: M39dState, v: HiddenRoomDef, f: Fighter | undefined): void {
  const at = v.silas?.statement;
  if (!at) return;
  if (!d.statement) {
    // Silas has been handed off (walked out, or out of the room).
    const c = f ? custodyRecord(world, f.id) : undefined;
    const out = !f || (c && c.state === CustodyState.HandedOff);
    if (!out || !d.silas.captured) return;
    d.statement = {
      x: fx(at.from.x),
      z: fx(at.from.z),
      step: StatementStep.Walking,
      line: 0,
      since: world.frame,
    };
    return;
  }
  const t = d.statement;
  if (t.step === StatementStep.Walking) {
    const sp = fx(HL_D.tomasWalk);
    const ex = fx(at.x);
    const ez = fx(at.z);
    t.x += Math.max(-sp, Math.min(sp, ex - t.x));
    t.z += Math.max(-sp, Math.min(sp, ez - t.z));
    if (t.x === ex && t.z === ez) {
      t.step = StatementStep.Speaking;
      t.since = world.frame;
      m39Log(world, M39Event.Statement, 0);
    }
    return;
  }
  if (t.step !== StatementStep.Speaking || world.frame - t.since < HL_D.line) return;
  t.line += 1;
  t.since = world.frame;
  if (t.line >= HL_STATEMENT_LINES) t.step = StatementStep.Done;
  else m39Log(world, M39Event.Statement, t.line);
}

/** The room's result waits for Tomas's statement (once Silas is in custody). */
export function m39dHoldsResult(world: World): boolean {
  const d = world.m39?.d;
  const v = hidden(world);
  if (!d || !v?.silas?.statement || !d.silas.captured) return false;
  return !d.statement || d.statement.step !== StatementStep.Done;
}

/** The pre-boss anchor of a restart (or null before Silas entered). */
export function silasAnchor(world: World): HlRecord | null {
  const a = world.m39?.d?.preBoss;
  return a ? copyHlRecord(a) : null;
}
