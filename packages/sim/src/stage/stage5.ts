/**
 * M32b · Stage 5 *The Bell Before Dawn* on the arena-beat journey (plan
 * docs/superpowers/plans/2026-12-06-m32b-stage5-journey.md, decisions 3–8; review 17 checks
 * 4, 5 and 8). Everything here is data-driven by the arenas' M32 fields and runs only for a
 * stage that keeps the Stage 5 record (`journey.s5`: a stage with an injury arena):
 *
 * - The M32 systems in a stage arena (setupM32), with the run record as the authority for
 *   what must never repeat or reverse: the injury, the Broken Wagon's one run, Rovan's carried
 *   record, the supporter and the support actions it used.
 * - The ledgers the results need: Qiao's warning, the gate channels (the perimeter), hero
 *   incident clusters, the supply wagon's worst state, Exact Block and Counter against Rovan.
 * - The measures Reserve Stewardship, Infrastructure Discipline, Transport Control and Boss
 *   Discipline, and the Stage 5 part of the results.
 */
import { fx } from '../math/fixed';
import type { BeatDef, StageDef } from '../combat/types';
import { spawnItem } from '../combat/held';
import { ARENAS } from '../enemies/data';
import { fireTrigger, injury, setupM32 } from '../shared/m32';
import { ensureM32 } from '../shared/m32state';
import { becomeSupporter } from '../shared/handover';
import { MoverPhase } from '../shared/state';
import { outcomeOf } from '../objectives/state';
import { caseOutcome } from '../objectives/results';
import {
  BranchOutcome,
  DefEvent,
  type RunBoss,
  type RunJourney,
  type RunStage5,
  type StageRun,
  type World,
} from '../world/types';

/** Does a stage keep the Stage 5 record (one of its arena beats has an injury event)? */
export function keepsStage5(def: StageDef): boolean {
  return def.beats.some((b) => b.arena >= 0 && !!ARENAS[b.arena]?.injury);
}

export function newStage5(picks: readonly number[]): RunStage5 {
  return {
    warning: 0,
    gate: 0,
    incidents: 0,
    wagon: 0,
    injured: 0,
    supporter: -1,
    supportUsed: 0,
    picks: [...picks],
    bound: 0,
    carried: null,
    snapshot: null,
  };
}

const copyBoss = (b: RunBoss | null): RunBoss | null => (b ? { ...b } : null);

export function copyStage5(s: RunStage5): RunStage5 {
  return {
    ...s,
    picks: [...s.picks],
    carried: copyBoss(s.carried),
    snapshot: copyBoss(s.snapshot),
  };
}

/**
 * A continue's merge (review 17 check 8): the checkpoint's copy, keeping what may never
 * repeat or reverse since: the warning, the injury and the support actions used.
 */
export function mergeStage5(back: RunStage5, now: RunStage5): RunStage5 {
  const s = copyStage5(back);
  s.warning = Math.max(s.warning, now.warning);
  s.injured = Math.max(s.injured, now.injured);
  s.supporter = now.supporter;
  s.supportUsed = now.supportUsed;
  s.picks = [...now.picks];
  return s;
}

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/**
 * An arena beat starts: the M32 systems (story actors, structures, support) and, from the
 * run record, the injury already taken, Rovan's carried values (or the snapshot's), the spent
 * Broken Wagon and the co-op supporter.
 */
export function enterStage5(world: World): void {
  const j = world.run?.journey;
  setupM32(world);
  const s5 = j?.s5;
  const a = arenaOf(world);
  if (!s5 || !a) return;
  const m = ensureM32(world);
  // The run record decides Rovan's values: the snapshot in the injury arena, else the record
  // his withdrawal left (nothing refills, nothing is shown twice).
  const snap = a.injury && s5.snapshot ? s5.snapshot : null;
  m.carried = copyBoss(snap ?? (a.injury ? null : s5.carried));
  if (s5.injured) {
    m.injured = true;
    // The Broken Wagon ran once in this run: never again (its device is spent).
    if (a.injury)
      for (const mv of world.shared?.movers ?? [])
        if (mv.trigger === a.injury.trigger && mv.cycles > 0) {
          mv.done = mv.cycles;
          mv.phase = MoverPhase.Done;
        }
    if (s5.supporter >= 0) {
      const f = world.bodies.find((b) => b.team === 'hero' && b.slot === s5.supporter);
      if (f && !f.ext?.support && becomeSupporter(world, s5.supporter))
        f.ext!.support!.used = s5.supportUsed;
    }
  }
}

/** The arena's encounter was cleared: Qiao's warning runs if no gate channel started it. */
export function clearStage5(world: World): void {
  const a = arenaOf(world);
  if (world.run?.journey?.s5 && a?.actors?.some((x) => x.trigger === 'gate'))
    fireTrigger(world, 'gate');
}

/**
 * One frame (after everyone moved). Returns true on the frame the injury first happened in
 * this run (the run then writes the transition snapshot).
 */
export function stepStage5(world: World): boolean {
  const s5 = world.run?.journey?.s5;
  const m = world.m32;
  if (!s5 || !m) return false;
  const a = arenaOf(world);
  // Qiao started her run: Warning Raised (a story flag).
  if (a?.actors && m.actors.some((x) => x.active || x.done)) s5.warning = 1;
  // Rovan withdrew before his device ran: the canon injury still happens, exactly once.
  if (a?.injury && !m.injured && m.carried) injury(world);
  // A hand-over's cache: the held weapon lies beside the new hero, to claim once.
  for (const c of world.shared?.caches ?? []) {
    if (c.claimed) continue;
    const h = world.bodies.find((b) => b.team === 'hero' && b.slot === c.slot);
    c.claimed = true;
    if (!h || c.weapon < 0) continue;
    const it = spawnItem(world, c.weapon, h.x - h.facing * fx(80), h.z);
    it.integrity = c.integrity;
    it.ammo = c.ammo;
  }
  // The supporter and the actions it used ride in the run record.
  const sup = world.bodies.find((b) => b.team === 'hero' && b.ext?.support);
  if (sup) {
    s5.supporter = sup.slot;
    s5.supportUsed = sup.ext!.support!.used;
  }
  // Exact Block and Counter in Rovan's encounters (The Road-Cutter Bound).
  const boss = world.encounter?.boss;
  if (boss)
    for (const h of world.bodies) {
      if (h.team !== 'hero' || h.defFrame !== world.frame) continue;
      if (h.defEvent === DefEvent.Exact || h.defEvent === DefEvent.ExactBreak) s5.bound |= 1;
      if (h.defEvent === DefEvent.Counter) s5.bound |= 2;
    }
  if (m.injured && !s5.injured) {
    s5.injured = 1;
    return true;
  }
  return false;
}

/** Rovan's values now (the transition snapshot), or null without a boss. */
export function bossNow(world: World): RunBoss | null {
  const enc = world.encounter;
  const b = enc?.boss;
  const f = b ? world.bodies.find((x) => x.id === b.id) : undefined;
  if (!b || !f) return null;
  return {
    kit: f.hero,
    health: f.health,
    defense: f.defense,
    resolve: b.resolve,
    phase: b.phase,
    breaks: b.breaks,
  };
}

/** The beat is left: hero incidents, the wagon's worst state and Rovan's carried record. */
export function leaveStage5(world: World): void {
  const s5 = world.run?.journey?.s5;
  if (!s5) return;
  s5.incidents += world.shared?.incidents.length ?? 0;
  for (const b of world.environment.breakables)
    if (b.unbreakable && b.property === 2) s5.wagon = Math.max(s5.wagon, Math.min(2, b.state));
  if (world.m32?.carried) s5.carried = copyBoss(world.m32.carried);
}

// --- ledgers, measures and results ------------------------------------------------------

/** Each beat's arena cases with a given outcome table, and the recorded outcome. */
function casesOf(run: StageRun, def: StageDef, outcome: string) {
  return def.beats.flatMap((b, bi) => {
    if (b.arena < 0 || b.branch) return [];
    return (ARENAS[b.arena]?.objectives?.cases ?? []).flatMap((d, ci) => {
      if (d.outcome !== outcome || d.optional) return [];
      const rec = run.journey?.cases.find((c) => c.beat === bi && c.case === ci);
      // Started in the heroes' care: never recorded means it was never touched (secured).
      const o = rec
        ? caseOutcome({ state: rec.state, disturbed: rec.disturbed })
        : d.start === 'collected'
          ? 'documented'
          : 'missing';
      return [{ id: d.id, outcome: o, share: outcomeOf(outcome)[o] }];
    });
  });
}

/** Reserve category state names (Stage 5 §7.2, §24.5). */
const RESERVE_STATE = {
  documented: 'secured',
  recovered: 'recovered',
  disturbed: 'contested',
  missing: 'lost',
} as const;

export interface Stage5Ledgers {
  /** Each reserve category: secured, recovered, contested (an avoidable loss) or lost. */
  reserve: { id: string; state: string; share: number }[];
  /** Average of the five categories (Reserve Stewardship). */
  reservePct: number;
  /** Warning Raised (always, in every run) and the perimeter's state. */
  warning: boolean;
  perimeter: 'contained' | 'strained';
  /** The four evidence anchors and how many are committed (all, at the clear). */
  anchors: { id: string; state: string }[];
  /** Hero incident clusters, the wagon's worst state, forced ride dismounts. */
  incidents: number;
  wagon: 'intact' | 'damaged' | 'critical';
  dismounts: number;
  /** Rovan: Resolve surrender / Stagger final blow (1) or forced (2); 0 not in custody. */
  boss: number;
  /** The Exact Block and Counter bits in Rovan's encounters. */
  bound: number;
  /** Leaderboard bonus points from completed branches (never in the rank). */
  bonus: number;
  /** The injury happened, and the active hero per slot after it. */
  injured: boolean;
  /** Co-op: the supporter's slot (-1 solo) and the support actions used. */
  supporter: number;
  supportUsed: number;
}

export function stage5Ledgers(run: StageRun, def: StageDef): Stage5Ledgers | null {
  const s5 = run.journey?.s5;
  if (!s5) return null;
  const reserve = casesOf(run, def, 'reserve').map((c) => ({
    id: c.id,
    state: RESERVE_STATE[c.outcome as keyof typeof RESERVE_STATE],
    share: c.share,
  }));
  const reservePct =
    reserve.length === 0
      ? 100
      : Math.trunc(reserve.reduce((n, c) => n + c.share, 0) / reserve.length);
  const anchors = casesOf(run, def, 'anchor5').map((c) => ({
    id: c.id,
    state: c.outcome === 'missing' ? 'identified' : run.capture ? 'committed' : 'authenticated',
  }));
  const done = run.branches.filter((b) => b === BranchOutcome.Completed).length;
  return {
    reserve,
    reservePct,
    warning: s5.warning > 0,
    perimeter: s5.gate > 0 ? 'strained' : 'contained',
    anchors,
    incidents: s5.incidents,
    wagon: (['intact', 'damaged', 'critical'] as const)[Math.min(2, s5.wagon)]!,
    dismounts: run.journey?.breaks ?? 0,
    boss: run.capture?.route ?? 0,
    bound: s5.bound,
    bonus: done * (def.branchBonus ?? 0),
    injured: s5.injured > 0,
    supporter: s5.supporter,
    supportUsed: s5.supportUsed,
  };
}

/** The four Stage 5 measures (0–100 and the value shown), or null for another measure. */
export function stage5Measure(
  measure: string,
  run: StageRun,
  def: StageDef,
): { pct: number; value: string } | null {
  const l = stage5Ledgers(run, def);
  switch (measure) {
    case 'reserve': {
      const pct = l?.reservePct ?? 100;
      const secured = l?.reserve.filter((c) => c.state === 'secured').length ?? 0;
      return { pct, value: `${secured}/${l?.reserve.length ?? 0}` };
    }
    case 'collateral': {
      const n = l?.incidents ?? 0;
      return { pct: Math.max(0, 100 - 20 * n), value: `${n}` };
    }
    case 'transport': {
      const d = l?.dismounts ?? 0;
      const w = l?.wagon === 'critical' ? 50 : l?.wagon === 'damaged' ? 25 : 0;
      return { pct: Math.max(0, 100 - 50 * d - w), value: `${d}` };
    }
    case 'boss': {
      const pct = !run.capture ? 0 : run.capture.route === 1 ? 100 : 50;
      return { pct, value: `${pct}%` };
    }
    default:
      return null;
  }
}

/** The reserve's band for the epilogue insert: whole, recovered or diminished. */
export function reserveBand(l: Stage5Ledgers): string {
  if (l.reserve.every((c) => c.state === 'secured')) return 'whole';
  if (l.reserve.every((c) => c.state === 'secured' || c.state === 'recovered')) return 'recovered';
  return 'diminished';
}

/** Units of an arena beat on a protected-people ladder (testimony or people). */
export function peopleUnits(b: BeatDef) {
  return (ARENAS[b.arena]?.objectives?.units ?? []).filter(
    (u) => u.ladder === 'testimony' || u.ladder === 'people',
  );
}

/** Is a Stage 5 branch's goal met (every case taken, the named structures standing)? */
export function stage5BranchMet(world: World, beat: BeatDef): boolean {
  const b = beat.branch;
  if (!b) return true;
  if (b.cases) {
    const cases = world.objectives?.cases ?? [];
    // Present 0 (never taken) and Disturbed 3 (taken from the heroes) fail it.
    if (cases.some((c) => c.state === 0 || c.state === 3)) return false;
  }
  for (const id of b.holds ?? []) {
    const br = world.environment.breakables.find((x) => x.name === id);
    if (!br || br.state >= 3) return false;
  }
  return true;
}

/** Journey copies (checkpoints) carry the Stage 5 record. */
export function withStage5(j: RunJourney): Pick<RunJourney, 's5'> {
  return j.s5 ? { s5: copyStage5(j.s5) } : {};
}
