/**
 * The next-step guide for Stages 1 to 6 (playtest M40d, Guo 2026-12-29: "add the guide to the
 * previous stages"). Stage 7 (`m39Next`) and Stage 8 (`m40Next`) have their own guides in the
 * game's views; this one reads the stage run and the systems Stages 1 to 6 share, in the order
 * they hold the beat (`exitOpen`): bound workers, captives, the evidence cases, a key target's
 * custody, Stage 6's courier, then the fight, then what only needs waiting for (the people
 * crossing, the officer's hand-off, the loads), then on foot: the next camera lock, the
 * sponsor evidence, a clue (optional) and the exit. Read only: nothing here changes the world.
 */
import { fx } from '../math/fixed';
import { nonCombatant } from '../combat/damage';
import { type Fighter, RunPhase, WorkerState, type World } from '../world/types';
import { CaseState, UnitPhase, objectiveDefs } from '../objectives/state';
import { CustodyState, custodyRecord } from '../shared/m33state';
import { CorridorPhase } from '../shared/m36state';
import { districtOf } from '../shared/m36';
import { roleOf } from '../shared/m36crew';
import { STAGES, beatOf, exitOpen, isCorridorBeat, isRoomBeat, lockCount, nextBeat } from './run';
import { leavesBranch } from './stage6';

/** What the guide asks for. Numbers name the text (`guide.next.<n>`); never renumber. */
export const GuideStep = {
  /** Free a bound worker (Stage 1, Stage 2's villagers). */
  Worker: 1,
  /** Free a captive (hold Grab). */
  Captive: 2,
  /** Collect an evidence case. */
  Collect: 3,
  /** Recover a disturbed case. */
  Recover: 4,
  /** Seal a case that must be sealed (Stage 5's evidence anchors). */
  Seal: 5,
  /** Restrain a kneeling key target. */
  Restrain: 6,
  /** Stage 6: stop the courier and take him into custody. */
  Courier: 7,
  /** Stop the attackers still fighting. */
  Fight: 8,
  /** Stage 6: keep the bridge corridors clear while the people cross. */
  Corridors: 9,
  /** Wait while the Council officer takes a restrained target into custody. */
  Handoff: 10,
  /** Stage 6: wait while the loads are recovered. */
  Loads: 11,
  /** Walk on to the next fight. */
  Onward: 12,
  /** Secure the sponsor evidence (the stage's last beat). */
  Evidence: 13,
  /** Inspect the clue (optional). */
  Clue: 14,
  /** Walk to the exit. */
  Exit: 15,
  /** Stage 6: finish the side task, or stand at the exit to leave it unfinished. */
  Branch: 16,
} as const;

/** One step: what to do, how many are left (0: no count), and its place in pixels, if any. */
export interface GuideNext {
  step: number;
  left: number;
  x: number | null;
  z: number | null;
}

/** The stages this guide covers (Stage 7 and 8 have their own; the side modes have none yet). */
export const GUIDED_STAGES: ReadonlySet<string> = new Set([
  'stage1',
  'stage2',
  'stage3',
  'stage4',
  'stage5',
  'stage6',
]);

const px = (v: number) => Math.round(v / 256);
const at = (step: number, x: number, z: number, left = 0): GuideNext => ({
  step,
  left,
  x: px(x),
  z: px(z),
});

/** An enemy still in the fight: not down, fleeing, surrendered or in custody. */
function fighting(world: World, b: Fighter): boolean {
  if (b.team !== 'enemy' || b.ko || b.health <= 0 || nonCombatant(b)) return false;
  const c = custodyRecord(world, b.id);
  return !c || c.state === CustodyState.Combatant;
}

/** The enemy nearest the heroes (by x), so the arrow points to the closest fight. */
function nearest(world: World, list: readonly Fighter[]): Fighter | undefined {
  const heroes = world.bodies.filter((b) => b.team === 'hero' && !b.ko);
  const cx =
    heroes.length > 0 ? Math.trunc(heroes.reduce((s, h) => s + h.x, 0) / heroes.length) : 0;
  let best: Fighter | undefined;
  for (const f of list) if (!best || Math.abs(f.x - cx) < Math.abs(best.x - cx)) best = f;
  return best;
}

/**
 * The next thing the players must do in a Stage 1 to 6 beat, or null (no run of those stages,
 * a mounted pursuit, a fade, the defeat banner or the results).
 */
export function stageGuide(world: World): GuideNext | null {
  const run = world.run;
  const beat = beatOf(world);
  if (!run || !beat) return null;
  const def = STAGES[run.stage]!;
  if (!GUIDED_STAGES.has(def.id) || isCorridorBeat(beat)) return null;
  if (run.phase !== RunPhase.Walk && run.phase !== RunPhase.Locked) return null;

  // 1. Things to do with Grab: bound workers, captives, cases, a kneeling key target.
  const bound = run.workers.filter((w) => w.state === WorkerState.Bound);
  if (bound.length > 0) return at(GuideStep.Worker, bound[0]!.x, bound[0]!.z, bound.length);
  const o = world.objectives;
  const defs = objectiveDefs(world);
  if (o && defs) {
    const captives = o.units.filter((u) => u.phase === UnitPhase.Captive);
    if (captives.length > 0)
      return at(GuideStep.Captive, captives[0]!.x, captives[0]!.z, captives.length);
    for (let i = 0; i < o.cases.length; i += 1) {
      const c = o.cases[i]!;
      const d = defs.cases[i];
      if (!d) continue;
      const [x, z] = [fx(d.x), fx(d.z)];
      if (c.state === CaseState.Present && !d.optional) return at(GuideStep.Collect, x, z);
      if (c.state === CaseState.Disturbed && d.commit) return at(GuideStep.Recover, x, z);
      if (d.required && (c.state === CaseState.Collected || c.state === CaseState.Recovered))
        return at(GuideStep.Seal, x, z);
    }
  }
  const custody = (world.m33?.custody ?? []).filter((c) => c.key);
  const body = (id: number) => world.bodies.find((b) => b.id === id);
  for (const c of custody) {
    const f = body(c.id);
    if (f && c.state === CustodyState.ControlledIncapacitation)
      return at(GuideStep.Restrain, f.x, f.z);
  }
  const s6 = world.m36;
  const district = districtOf(world);
  const crew = district?.crew && s6?.crew ? { def: district.crew, s: s6.crew } : null;
  const enemies = world.bodies.filter((b) => fighting(world, b));
  if (crew?.def.courier && !crew.s.lead) {
    const courier = enemies.find((b) => roleOf(b) === 'courier');
    if (courier) return at(GuideStep.Courier, courier.x, courier.z);
  }

  // 2. The fight.
  const foe = nearest(world, enemies);
  if (foe) return at(GuideStep.Fight, foe.x, foe.z, enemies.length);

  // 3. What only needs waiting for.
  if (s6 && district && district.corridors.length > 0) {
    const open = s6.corridors.filter((c) => c.phase !== CorridorPhase.Safe);
    if (open.length > 0) return at(GuideStep.Corridors, open[0]!.x, open[0]!.z, open.length);
  }
  for (const c of custody) {
    const f = body(c.id);
    if (
      f &&
      (c.state === CustodyState.RestraintProtected ||
        c.state === CustodyState.Assessment ||
        c.state === CustodyState.DocumentedCustody)
    )
      return at(GuideStep.Handoff, f.x, f.z);
  }
  if (crew && crew.def.loads.length > 0 && !crew.s.recovered)
    return { step: GuideStep.Loads, left: 0, x: null, z: null };
  if (run.phase !== RunPhase.Walk) return null;

  // 4. On foot: the next camera lock, the evidence, a clue, the exit.
  const lock =
    isRoomBeat(beat) || run.locksDone >= lockCount(beat) ? undefined : beat.locks[run.locksDone];
  if (lock) return { step: GuideStep.Onward, left: 0, x: lock.at, z: null };
  if (run.evidence === 1 && beat.evidence)
    return { step: GuideStep.Evidence, left: 0, x: beat.evidence.x, z: beat.evidence.z };
  if (run.clue === 1 && beat.clue)
    return { step: GuideStep.Clue, left: 0, x: beat.clue.x, z: beat.clue.z };
  // Stage 6: leaving a side task unfinished is confirmed by standing at the exit (its prompt).
  const confirm = !!run.journey?.s6r && leavesBranch(world, def, beat, nextBeat(world));
  if (beat.next.length > 0 && (exitOpen(world) || confirm))
    return {
      step: confirm && !exitOpen(world) ? GuideStep.Branch : GuideStep.Exit,
      left: 0,
      x: beat.width - def.rules.exitMargin,
      z: null,
    };
  return null;
}
