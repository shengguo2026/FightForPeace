import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { medicineBotInput } from './medicineBot';

/**
 * M36e acceptance sweep (§33.1, plan Acceptance): the four village heroes and the six pairs
 * complete every mandatory objective and both branches of *The Price of Leverage* at Medium,
 * and one hero clears all five difficulties. The stage bot (the Medicine Road bot with the
 * Stage 6 habits: steps in order, robots once the room is quiet, custody first) plays with
 * SAFEHEART and SOFTERBLOWS: the runs prove the route, not the balance (lesson AB1). Each
 * run is deterministic.
 */
const S6 = STAGES.find((s) => s.id === 'stage6')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const HEROES = ['mountain', 'river', 'wind', 'fire'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));

function runStage6(heroes: string[], difficulty = 'medium', branches = true) {
  const w = createWorld(11, {
    stage: 'stage6',
    difficulty,
    heroes,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
  for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      heroes.map((_, s) => medicineBotInput(w, s, { branches })),
    );
  return w;
}

describe('The Price of Leverage, every configuration at Medium (bot, safety cheats)', () => {
  for (const heroes of [...HEROES.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = runStage6(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(S6.beats[w.run!.beat]!.id).toBe('marshal');
        const r = stageResults(w)!;
        expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(2);
        const s6 = r.journey!.stage6!;
        expect(s6.microgrid).toBe('stabilized');
        expect(s6.robots).toBe('protected');
        expect(s6.tomas).toBe(true);
        expect(s6.pressure.sealed).toBe(true);
        expect(s6.loads.every((l) => l.state === 'apron' || l.state === 'recovered')).toBe(true);
        // Cheat-Assisted (the safety cheats): canon and records, no rank and no score.
        expect(s6.integrity).toBe('cheat');
        expect(r.overall).toBe('-');
        if (heroes.length === 1) expect(hashWorld(runStage6(heroes))).toBe(hashWorld(w));
      },
      1_800_000,
    );

  // All five difficulties solo for one hero (§33.1).
  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(
      `fire at ${difficulty}`,
      () => {
        const w = runStage6(['fire'], difficulty);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(stageResults(w)!.journey!.stage6!.tomas).toBe(true);
      },
      1_800_000,
    );
});
