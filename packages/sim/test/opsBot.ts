import { ActionBit } from '../src/input/bits';
import { OpsPhase } from '../src/operations/defeat';
import type { FrameInput, World } from '../src/world/types';
import { botInput } from './arenaBot';
import { heroOf } from '../src/world/world';
import { solidAt } from '../src/combat/environment';
import { BODY_HALF_D, BODY_HALF_W } from '../src/movement/profile';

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
  return aroundCover(w, slot, botInput(w, slot));
}

/**
 * M41d: an arena with cover can put a crate or a board stack between the bot and the last
 * enemy, both pushing into it from either side (the 10,000-code sweep found one such run).
 * A player walks round it; so does the bot: blocked in depth, it walks along the obstacle to
 * its nearer end instead of pressing into it.
 */
function aroundCover(w: World, slot: number, input: FrameInput): FrameInput {
  const h = heroOf(w, slot);
  if (!h) return input;
  if (input.moveX !== 0) {
    // Blocked across (the extraction post, a barrier): it steps round in depth.
    const across = { x: h.x + input.moveX * 256 * 6, z: h.z, hw: BODY_HALF_W, hd: BODY_HALF_D };
    const s = solidAt(w, across, h.y);
    if (s) {
      const side = h.z >= s.z ? 1 : -1;
      const room = side > 0 ? w.bounds.maxZ - (s.z + s.hd) : s.z - s.hd - w.bounds.minZ;
      const dir = room > BODY_HALF_D * 3 ? side : -side;
      return { ...input, moveX: 0, moveZ: dir as -1 | 1, pressed: 0, held: 0, dirPressed: 0 };
    }
  }
  if (input.moveZ === 0) return input;
  const ahead = { x: h.x, z: h.z + input.moveZ * 256 * 6, hw: BODY_HALF_W, hd: BODY_HALF_D };
  const s = solidAt(w, ahead, h.y);
  if (!s) return input;
  const side = h.x >= s.x ? 1 : -1;
  const room = side > 0 ? w.bounds.maxX - (s.x + s.hw) : s.x - s.hw - w.bounds.minX;
  const dir = room > BODY_HALF_W * 3 ? side : -side;
  return { ...input, moveX: dir as -1 | 1, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
}
