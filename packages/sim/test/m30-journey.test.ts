import { describe, expect, test } from 'vitest';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M30 bot runs of the whole of *Storm over Qinglan* without cheats and without help: the
 * bot fights for itself, uses continues and, when they run out, starts the mission again,
 * as a player would. Each line-up passes when one of the bot's habits finishes within three
 * hours of game time. Hard and above are covered by Guo's manual runs.
 */
const STORM = STAGES.find((s) => s.id === 'storm')!;
const CAP = 60 * 60 * 180;
const STYLES = [{}, { branches: true }, { guardEvery: 3, attackEvery: 9, branches: true }];

function clears(difficulty: string, heroes: string[]): boolean {
  for (const style of STYLES) {
    const w = createWorld(7, { stage: 'storm', difficulty, heroes });
    for (let i = 0; i < CAP && w.run!.phase !== RunPhase.Complete; i += 1)
      step(
        w,
        heroes.map((_, s) => stage3BotInput(w, s, style)),
      );
    if (w.run!.phase !== RunPhase.Complete) continue;
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(false);
    expect(r.journey!.rescues).toHaveLength(3);
    expect(r.capture).toBeTruthy();
    expect(STORM.beats[w.run!.beat]!.id).toBe('mara');
    return true;
  }
  return false;
}

describe('Storm over Qinglan from the staging yard to Mara, without cheats', () => {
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
