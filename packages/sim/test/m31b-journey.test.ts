import { describe, expect, test } from 'vitest';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M31b bot runs of the whole of Stage 4 *The Weight of Inheritance* without cheats and
 * without help: the bot fights for itself, uses continues and, when they run out, starts the
 * stage again, as a player would. Each line-up passes when one of the bot's habits finishes
 * within three hours of game time. Hard and above are covered by Guo's manual runs.
 */
const STAGE4 = STAGES.find((s) => s.id === 'stage4')!;
const CAP = 60 * 60 * 180;
const STYLES = [{}, { branches: true }, { guardEvery: 3, attackEvery: 9, branches: true }];

function clears(difficulty: string, heroes: string[]): boolean {
  for (const style of STYLES) {
    const w = createWorld(7, { stage: 'stage4', difficulty, heroes });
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
    expect(STAGE4.beats[w.run!.beat]!.id).toBe('kael');
    return true;
  }
  return false;
}

describe('Stage 4 from the Transfer Yard to Kael, without cheats', () => {
  for (const [d, heroes] of [
    ['easy', ['mountain']],
    ['medium', ['mountain']],
    ['easy', ['wind', 'fire']],
    ['medium', ['river', 'fire']],
  ] as const)
    test(`${d}, ${heroes.join(' + ')}`, () => {
      expect(clears(d, [...heroes])).toBe(true);
    }, 900_000);
});
