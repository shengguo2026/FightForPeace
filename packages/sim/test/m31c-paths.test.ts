import { describe, expect, test } from 'vitest';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M31c acceptance (Stage 4 §21): with m31b-journey.test.ts, every hero alone and all six pairs
 * clear Stage 4 on Medium without cheats: the bot fights for itself, uses continues and, when
 * they run out, starts the stage again. Every clear keeps the canon: originals in custody,
 * every mandatory group cleared, both rivals withdrawn, Kael captured, Truth Under Seal told.
 */
const STAGE4 = STAGES.find((s) => s.id === 'stage4')!;
const CAP = 60 * 60 * 180;
const STYLES = [
  {},
  { branches: true },
  { guardEvery: 3, attackEvery: 9, branches: true },
  { guardEvery: 2, attackEvery: 6 },
];

function clears(heroes: string[]): boolean {
  for (const style of STYLES) {
    const w = createWorld(11, { stage: 'stage4', difficulty: 'medium', heroes });
    for (let i = 0; i < CAP && w.run!.phase !== RunPhase.Complete; i += 1)
      step(
        w,
        heroes.map((_, s) => stage3BotInput(w, s, style)),
      );
    if (w.run!.phase !== RunPhase.Complete) continue;
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(false);
    expect(r.capture).toBeTruthy();
    expect(r.journey!.custody!.originals).not.toBe('disturbed');
    expect(r.journey!.withdrawals).toEqual(['soren-withdraws', 'chen-withdraws']);
    expect(r.journey!.rescues.filter((p) => !p.branch).map((p) => p.id)).toEqual([
      'archivist',
      'travelers',
      'waystation',
    ]);
    expect(r.epilogue.some((e) => e.startsWith('stage5'))).toBe(true);
    expect(STAGE4.beats[w.run!.beat]!.id).toBe('kael');
    return true;
  }
  return false;
}

describe('Stage 4 on Medium: every hero and every pair (§21)', () => {
  for (const heroes of [
    ['river'],
    ['wind'],
    ['fire'],
    ['mountain', 'river'],
    ['mountain', 'wind'],
    ['mountain', 'fire'],
    ['river', 'wind'],
    ['wind', 'fire'],
  ])
    test(
      heroes.join(' + '),
      () => {
        expect(clears(heroes)).toBe(true);
      },
      1_800_000,
    );
});
