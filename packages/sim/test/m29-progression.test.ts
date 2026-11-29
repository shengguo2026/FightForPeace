import { describe, expect, test } from 'vitest';
import { DIFFICULTIES } from '../src/enemies/data';
import { STAGES, beatOf } from '../src/stage/run';
import { BranchOutcome, RunPhase, type World } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { CaseState, UnitPhase } from '../src/objectives/state';
import { stage3BotInput } from './stage3Bot';

/**
 * M29 progression-blocker sweep for Stage 3 (spec §19: "no hidden execution timer,
 * unavoidable downgrade, escort softlock, or inaccessible shelter"), the M23 sweep pointed
 * at Stage 3: from every one of its seventeen beats at every difficulty, with each of the
 * four heroes solo and each of the six pairs, on the spine and on the upper lane that takes
 * both optional branches. The heroes are kept alive, so the sweep tests the route (horse
 * corridors, arenas, rescues, the record, Garran's capture, the invoice, the results), not
 * the bot's fighting. A stall detector fails a run when nothing advances for 60 seconds
 * outside a fight.
 */
const STAGE3 = STAGES.find((s) => s.id === 'stage3')!;
const CAP = 60 * 60 * 20;
const STALL = 60 * 60;

function signature(w: World): string {
  const r = w.run!;
  const o = w.objectives;
  const safe = o ? o.units.filter((u) => u.phase !== UnitPhase.Captive).length : 0;
  const cases = o ? o.cases.map((c) => c.state).join('') : '';
  const enemies = w.bodies.filter((b) => b.team === 'enemy' && !b.ko).length;
  return [r.beat, r.phase, r.locksDone, safe, cases, r.clue, r.evidence, enemies].join('/');
}

interface Outcome {
  done: boolean;
  stall: string | null;
  world: World;
}

function sweep(difficulty: string, heroes: string[], beat: number, branches = false): Outcome {
  const w = createWorld(7, { stage: 'stage3', difficulty, heroes, beat });
  let sig = signature(w);
  let lastChange = 0;
  let farthest = 0;
  for (let i = 0; i < CAP; i += 1) {
    if (w.run!.phase === RunPhase.Complete) return { done: true, stall: null, world: w };
    for (const b of w.bodies) if (b.team === 'hero' && !b.ko) b.health = b.maxHealth;
    step(
      w,
      heroes.map((_, slot) => stage3BotInput(w, slot, { branches })),
    );
    const now = signature(w);
    const x = Math.max(...w.bodies.filter((b) => b.team === 'hero').map((b) => b.x));
    if (now !== sig || x > farthest + 256 * 40) {
      sig = now;
      farthest = Math.max(farthest, x);
      lastChange = i;
    }
    // A long fight is not a stall (the bot's fighting is the balance harness's subject);
    // the clock starts when the fight pauses (Garran's phase shift is a pause).
    const fighting = w.bodies.some((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e));
    if (fighting) lastChange = i;
    if (!fighting && i - lastChange > STALL)
      return { done: false, stall: `${beatOf(w)?.id}: ${now}`, world: w };
  }
  return { done: false, stall: `cap at ${beatOf(w)?.id}: ${signature(w)}`, world: w };
}

const SOLO = ['mountain', 'river', 'wind', 'fire'].map((h) => [h]);
const PAIRS: string[][] = [
  ['mountain', 'river'],
  ['mountain', 'wind'],
  ['mountain', 'fire'],
  ['river', 'wind'],
  ['river', 'fire'],
  ['wind', 'fire'],
];

describe('Stage 3 can be finished from every beat', () => {
  for (const d of DIFFICULTIES)
    for (const heroes of [...SOLO, ...PAIRS])
      test(`${d.id}, ${heroes.join(' + ')}`, () => {
        const failures: string[] = [];
        STAGE3.beats.forEach((b, beat) => {
          const o = sweep(d.id, heroes, beat);
          if (!o.done) failures.push(`from ${b.id}: ${o.stall}`);
          // Every captive the run met reached safety; the record was never left behind.
          else if (beat === 0) {
            const j = o.world.run!.journey!;
            const main = j.rescues.filter((r) => !STAGE3.beats[r.beat]!.branch);
            expect(main.length, `${d.id} ${heroes.join('+')}`).toBe(4);
            expect(j.cases.map((c) => c.state)).not.toContain(CaseState.Present);
          }
        });
        expect(failures).toEqual([]);
      }, 600_000);
});

describe('both optional branches can be entered and left at every difficulty', () => {
  const branches = STAGE3.beats.flatMap((b, i) => (b.branch ? [i] : []));
  for (const d of DIFFICULTIES)
    for (const heroes of [['wind'], ['mountain', 'fire']])
      test(`${d.id}, ${heroes.join(' + ')}, upper lane`, () => {
        const visited = new Set<number>();
        const failures: string[] = [];
        const starts = [0, ...branches.map((b) => b - 1)];
        for (const beat of [...new Set(starts)]) {
          const o = sweep(d.id, heroes, beat, true);
          if (!o.done) failures.push(`from ${STAGE3.beats[beat]!.id}: ${o.stall}`);
          o.world.run!.branches.forEach((outcome, i) => {
            if (outcome !== BranchOutcome.Skipped) visited.add(i);
          });
        }
        expect(failures).toEqual([]);
        expect([...visited].sort((a, b) => a - b)).toEqual(branches);
      }, 600_000);
});
