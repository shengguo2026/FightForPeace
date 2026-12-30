import { ActionBit } from '../src/input/bits';
import { OpsPhase } from '../src/operations/defeat';
import type { FrameInput, World } from '../src/world/types';
import { botInput } from './arenaBot';

/**
 * M41b: the arena bot for a Random Operations run. On the floor it fights like the arena bot;
 * in an intermission it presses Attack once in a while (takes the highlighted cache, then says
 * ready), a little apart for each seat so readiness is not always simultaneous.
 */
export function opsBotInput(w: World, slot = 0): FrameInput {
  const s = w.ops;
  if (s && (s.phase === OpsPhase.Intermission || s.phase === OpsPhase.Countdown))
    return {
      moveX: 0,
      moveZ: 0,
      pressed:
        s.phase === OpsPhase.Intermission && w.frame % 30 === slot * 11 ? ActionBit.Attack : 0,
      held: 0,
      dirPressed: 0,
    };
  return botInput(w, slot);
}
