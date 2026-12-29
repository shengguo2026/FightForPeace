import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { STAGES, beatOf, exitOpen, isCorridorBeat, lockCount } from '../src/stage/run';
import { GuideStep, stageGuide } from '../src/stage/guide';
import { RunPhase, WorkerState, type FrameInput, type World } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { stageBotInput } from './stageBot';
import { stage3BotInput } from './stage3Bot';
import { medicineBotInput } from './medicineBot';
import { idle } from './helpers';

/**
 * Playtest M40d (Guo 2026-12-29: "add the guide to the previous stages"): the Stage 7 and 8
 * next-step guide in Stages 1 to 6 (lesson AZ5). The stage bots play each stage with the safety
 * cheats; on every frame the guide is checked against what really holds the beat: whenever the
 * heroes stand in a beat whose exit is shut with nothing left to fight, the guide names a step
 * (it is never silent), and it only says "walk to the exit" when the exit is open.
 */
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const BOTS: Record<string, (w: World, slot: number) => FrameInput> = {
  stage1: (w, s) => stageBotInput(w, s),
  stage2: (w, s) => stageBotInput(w, s),
  stage3: (w, s) => stage3BotInput(w, s),
  stage4: (w, s) => stage3BotInput(w, s),
  stage5: (w, s) => stage3BotInput(w, s),
  stage6: (w, s) => medicineBotInput(w, s, { branches: true }),
};

function sweep(stage: string) {
  const w = createWorld(7, {
    stage,
    difficulty: 'medium',
    heroes: ['wind'],
    cheats: { hero: [SAFE], session: 0 },
  });
  const seen = new Set<number>();
  const silent: string[] = [];
  const wrongExit: string[] = [];
  for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1) {
    step(w, [BOTS[stage]!(w, 0)]);
    const run = w.run!;
    const beat = beatOf(w)!;
    const g = stageGuide(w);
    if (g) seen.add(g.step);
    if (isCorridorBeat(beat) || run.phase !== RunPhase.Walk) continue;
    if (g?.step === GuideStep.Exit && !exitOpen(w)) wrongExit.push(`${beat.id}@${w.frame}`);
    const held =
      !exitOpen(w) &&
      beat.next.length > 0 &&
      run.locksDone >= lockCount(beat) &&
      !run.workers.some((k) => k.state === WorkerState.Bound);
    if (held && !g) silent.push(`${beat.id}@${w.frame}`);
  }
  return { w, seen, silent, wrongExit };
}

describe('the next-step guide in Stages 1 to 6 (playtest M40d)', () => {
  for (const stage of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'])
    test(
      stage,
      () => {
        const { w, seen, silent, wrongExit } = sweep(stage);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        expect(silent, silent.slice(0, 5).join(' ')).toEqual([]);
        expect(wrongExit, wrongExit.slice(0, 5).join(' ')).toEqual([]);
        expect(seen.has(GuideStep.Fight)).toBe(true);
        expect(seen.has(GuideStep.Exit)).toBe(true);
        expect(seen.has(GuideStep.Evidence)).toBe(true);
      },
      1_800_000,
    );

  test('Stage 1 Worker Rescue: walk on, stop the attackers, free the workers, then the exit', () => {
    const beat = STAGES[0]!.beats.findIndex((b) => b.id === 'rescue');
    const w = createWorld(7, { stage: 'stage1', difficulty: 'medium', heroes: ['wind'], beat });
    step(w, [idle]);
    expect(stageGuide(w)?.step).toBe(GuideStep.Worker);
    expect(stageGuide(w)?.left).toBe(2);
    for (const k of w.run!.workers) k.state = WorkerState.Safe;
    expect(stageGuide(w)?.step).toBe(GuideStep.Onward);
  });

  test('Stage 7 keeps its own guide; the side modes have none yet', () => {
    for (const stage of ['stage7', 'reedwater', 'medicineroad', 'vanishingsurvey']) {
      const w = createWorld(7, { stage, difficulty: 'medium', heroes: ['wind'] });
      expect(stageGuide(w), stage).toBeNull();
    }
  });
});
