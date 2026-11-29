import { STAGES, createWorld, step } from '@ffp/sim';
import { describe, expect, test } from 'vitest';
import { stage3BotInput } from '../../packages/sim/test/stage3Bot';

/**
 * M29 stress (Stage 3 spec §19: "Reference profile targets 60 FPS"): the simulation's cost
 * per 60 Hz step in the heaviest Stage 3 situations, played by the Stage 3 bot. The browser
 * side (drawing, Auto Quality on a throttled CPU) is apps/game/e2e/m29.spec.ts.
 */
const S3 = STAGES.find((s) => s.id === 'stage3')!;
const BEAT = (id: string) => S3.beats.findIndex((b) => b.id === id);

/** Mean simulation milliseconds per step over `frames` steps of the Stage 3 bot. */
function stepCost(options: Parameters<typeof createWorld>[1], heroes: number, frames: number) {
  const w = createWorld(13, options);
  const input = () =>
    Array.from({ length: heroes }, (_, s) => stage3BotInput(w, s, { branches: true }));
  for (let i = 0; i < 60; i += 1) step(w, input());
  const t = performance.now();
  for (let i = 0; i < frames; i += 1) step(w, input());
  return { ms: (performance.now() - t) / frames, world: w };
}

describe('step cost in the heaviest Stage 3 situations (budget 4 ms of 16.7)', () => {
  const BUDGET = 4;
  test('crowded arenas on Ultimate in co-op (scaffold, carts, the fence, the enclosure)', () => {
    for (const id of ['loose-scaffold', 'cart-rails', 'outer-fence', 'ren-enclosure']) {
      const { ms } = stepCost(
        { stage: 'stage3', difficulty: 'ultimate', heroes: ['mountain', 'fire'], beat: BEAT(id) },
        2,
        1200,
      );
      expect(ms, id).toBeLessThan(BUDGET);
    }
  });

  test('both horse corridors in co-op', () => {
    for (const id of ['switchback-ride', 'ridge-ride']) {
      const { ms } = stepCost(
        { stage: 'stage3', difficulty: 'extreme', heroes: ['river', 'wind'], beat: BEAT(id) },
        2,
        1500,
      );
      expect(ms, id).toBeLessThan(BUDGET);
    }
  });

  test('Garran on the terrace, with the winch', () => {
    const { ms } = stepCost(
      { stage: 'stage3', difficulty: 'hard', heroes: ['wind', 'fire'], beat: BEAT('terrace') },
      2,
      3000,
    );
    expect(ms).toBeLessThan(BUDGET);
  });
});
