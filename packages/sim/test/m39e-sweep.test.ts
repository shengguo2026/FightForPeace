import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { hiddenLedgerBotInput } from './hiddenLedgerBot';

/**
 * M39e acceptance sweep (spec §22, plan Acceptance): the five Stage 7 heroes solo and the ten
 * pairs clear *The Hidden Ledger* at Medium with both branches, the three records
 * authenticated, every group Council Safe and Silas in live custody; one hero clears all five
 * difficulties. The stage bot plays with SAFEHEART and SOFTERBLOWS: the runs prove the route,
 * not the balance (lesson AB1). Each run is deterministic.
 */
const S7 = STAGES.find((s) => s.id === 'stage7')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const HEROES = ['mountain', 'river', 'wind', 'fire', 'kael'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));

function runStage7(heroes: string[], difficulty = 'medium') {
  const w = createWorld(11, {
    stage: 'stage7',
    difficulty,
    heroes,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
  for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      heroes.map((_, s) => hiddenLedgerBotInput(w, s, { branches: true })),
    );
  return w;
}

describe('The Hidden Ledger, every configuration at Medium (bot, safety cheats)', () => {
  for (const heroes of [...HEROES.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = runStage7(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(S7.beats[w.run!.beat]!.id).toBe('silas-kern');
        const r = stageResults(w)!;
        expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(2);
        const s7 = r.journey!.stage7!;
        expect(s7.ledgers.every((l) => l.state === 'authenticated')).toBe(true);
        expect(s7.groups.every((g) => g.state === 'council-safe')).toBe(true);
        expect(s7.captured).toBe(true);
        expect(s7.integrity).toBe('cheat');
        expect(r.overall).toBe('-');
        if (heroes.length === 1) expect(hashWorld(runStage7(heroes))).toBe(hashWorld(w));
      },
      1_800_000,
    );

  // All five difficulties solo for one hero (§22).
  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(`river at ${difficulty}`, () => {
      const w = runStage7(['river'], difficulty);
      expect(w.run!.phase).toBe(RunPhase.Complete);
      expect(stageResults(w)!.journey!.stage7!.captured).toBe(true);
    }, 1_800_000);
});
