import { describe, expect, test } from 'vitest';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M32b bot runs of the whole of Stage 5 *The Bell Before Dawn* without cheats and without
 * help: the bot fights for itself, uses continues and, when they run out, starts the stage
 * again, as a player would. Each line-up passes when one of the bot's habits finishes within
 * three hours of game time. Hard and above are covered by Guo's manual runs (as for Stage 4:
 * the bot does not dodge the Ultimate lineups well enough to be a fair measure).
 */
const STAGE5 = STAGES.find((s) => s.id === 'stage5')!;
const CAP = 60 * 60 * 180;
const STYLES = [{ branches: true }, {}, { guardEvery: 3, attackEvery: 9, branches: true }];

function clears(difficulty: string, heroes: string[]): boolean {
  for (const style of STYLES) {
    const w = createWorld(7, { stage: 'stage5', difficulty, heroes });
    for (let i = 0; i < CAP && w.run!.phase !== RunPhase.Complete; i += 1)
      step(
        w,
        heroes.map((_, s) => stage3BotInput(w, s, style)),
      );
    if (w.run!.phase !== RunPhase.Complete) continue;
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(false);
    expect(r.capture).toBeTruthy();
    expect(r.journey!.stage5!.injured).toBe(true);
    expect(STAGE5.beats[w.run!.beat]!.id).toBe('road-cutter');
    // Guo 2026-12-27 (rider crash): Liang Zhen becomes the supporter only if he is standing
    // when the injury happens; a bot habit whose partner was down then (or that fell back
    // past it) finished the stage, but not the co-op journey this test is about.
    if (r.journey!.stage5!.supporter !== (heroes.length > 1 ? 1 : -1)) continue;
    return true;
  }
  return false;
}

describe('Stage 5 from the Ledger Annex to Rovan Kest, without cheats', () => {
  for (const heroes of [['young-sheng-guo'], ['liang-zhen'], ['young-sheng-guo', 'liang-zhen']])
    test(`medium, ${heroes.join(' + ')}`, () => {
      expect(clears('medium', heroes)).toBe(true);
    }, 1_800_000);
});
