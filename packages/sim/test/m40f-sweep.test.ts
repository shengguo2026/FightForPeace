import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { peaceBotInput } from './peaceBot';

/**
 * M40f acceptance sweep (spec §25, plan Acceptance): the five Stage 8 heroes solo and the ten
 * pairs clear *Fight for Peace* at Medium with both branches, both cohorts Council Safe and
 * Damon, Rhea and Han in live custody; one hero clears all five difficulties. The stage bot plays with SAFEHEART and SOFTERBLOWS: the runs prove the route,
 * not the balance (lesson AB1). Each run is deterministic.
 */
const S8 = STAGES.find((s) => s.id === 'stage8')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const HEROES = ['mountain', 'river', 'wind', 'fire', 'kael'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));

function runStage8(heroes: string[], difficulty = 'medium') {
  const w = createWorld(11, {
    stage: 'stage8',
    difficulty,
    heroes,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
  for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      heroes.map((_, s) => peaceBotInput(w, s, { branches: true })),
    );
  return w;
}

describe('Fight for Peace, every configuration at Medium (bot, safety cheats)', () => {
  for (const heroes of [...HEROES.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = runStage8(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(S8.beats[w.run!.beat]!.id).toBe('rhea-calder');
        const r = stageResults(w)!;
        expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(2);
        const s8 = r.journey!.stage8!;
        expect(s8.cohorts.every((c) => c.state === 'council-safe')).toBe(true);
        expect(s8.leaders.every((l) => l.captured)).toBe(true);
        expect(s8.valid).toBe(true);
        expect(s8.integrity).toBe('cheat');
        expect(r.overall).toBe('-');
        if (heroes.length === 1) expect(hashWorld(runStage8(heroes))).toBe(hashWorld(w));
      },
      1_800_000,
    );

  // All five difficulties solo for one hero (§22).
  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(`river at ${difficulty}`, () => {
      const w = runStage8(['river'], difficulty);
      expect(w.run!.phase).toBe(RunPhase.Complete);
      expect(stageResults(w)!.journey!.stage8!.leaders.every((l) => l.captured)).toBe(true);
    }, 1_800_000);
});
