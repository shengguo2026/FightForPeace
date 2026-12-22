import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { medicineBotInput } from './medicineBot';

/**
 * M34d acceptance sweep (§28.1, plan Acceptance): every solo hero (Mountain, River, Wind, Fire,
 * Lin Lan) and every unique pair complete every mandatory objective and both branches at
 * Medium. The stage bot plays with SAFEHEART and SOFTERBLOWS: the runs prove the route, not
 * the balance (lesson AB1; Guo's manual runs measure that). Each run is deterministic.
 */
const MR = STAGES.find((s) => s.id === 'medicineroad')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const HEROES = ['mountain', 'river', 'wind', 'fire', 'lin-lan'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));

function run(heroes: string[], difficulty = 'medium') {
  const w = createWorld(11, {
    stage: 'medicineroad',
    difficulty,
    heroes,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
  for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      heroes.map((_, s) => medicineBotInput(w, s, { branches: true })),
    );
  return w;
}

describe('The Medicine Road, every configuration at Medium (bot, safety cheats)', () => {
  for (const heroes of [...HEROES.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = run(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(MR.beats[w.run!.beat]!.id).toBe('clinic-gate');
        const r = stageResults(w)!;
        expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(2);
        const m = r.journey!.medicine!;
        expect(m.cases.every((c) => c.custody !== 'displaced')).toBe(true);
        expect(m.repairs.every((x) => x.state === 'completed')).toBe(true);
        expect(m.luoCustody).toBe(true);
        if (heroes.length === 1) expect(hashWorld(run(heroes))).toBe(hashWorld(w));
      },
      1_800_000,
    );

  // All five difficulties solo for one hero (§28.1).
  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(`fire at ${difficulty}`, () => {
      const w = run(['fire'], difficulty);
      expect(w.run!.phase).toBe(RunPhase.Complete);
      expect(stageResults(w)!.journey!.medicine!.luoCustody).toBe(true);
    }, 1_800_000);
});
