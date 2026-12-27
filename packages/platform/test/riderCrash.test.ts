import { describe, expect, test } from 'vitest';
import {
  ActionBit,
  type FrameInput,
  MoveState,
  SharedEvent,
  createWorld,
  heroOf,
  step,
} from '@ffp/sim';
import { Stage3SoundTracker, type Stage3Snapshot } from '../src/media/stage3Sounds';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/** The sounds a room plays while the hero stands (or guards) where it is. */
function sounds(
  arena: string,
  guard: boolean,
  seen: { blocked: number; struck: number; crashes: number } = {
    blocked: 0,
    struck: 0,
    crashes: 0,
  },
): Set<string> {
  const w = createWorld(27, { arena, difficulty: 'medium', heroes: ['mountain'] });
  const t = new Stage3SoundTracker();
  const out = new Set<string>();
  const snap = (): Stage3Snapshot => ({
    frame: w.frame,
    generation: 1,
    fighters: w.bodies,
    items: w.items,
    shared: w.shared ?? null,
    breakables: w.environment.breakables,
    boss: null,
  });
  t.update(snap());
  let last = -1;
  for (let i = 0; i < 2400; i += 1) {
    const h = heroOf(w, 0)!;
    const r = w.bodies.find((b) => b.team === 'enemy' && b.ext?.rider);
    const side = r && r.x >= h.x ? 1 : -1;
    const input = guard
      ? {
          ...IDLE,
          held: ActionBit.Guard,
          pressed: h.state === MoveState.Guard ? 0 : ActionBit.Guard,
          moveX: (h.facing === side ? 0 : side) as FrameInput['moveX'],
        }
      : IDLE;
    step(w, [input]);
    for (const s of t.update(snap())) {
      out.add(s.id);
      if (s.id === 'sfx.raider.run-down') seen.crashes += 1;
    }
    const l = w.shared?.log;
    if (l && l.kind === SharedEvent.PassHit && l.frame !== last) {
      last = l.frame;
      if (h.state === MoveState.Blockstun) seen.blocked += 1;
      else seen.struck += 1;
    }
  }
  return out;
}

describe('Guo 2026-12-27: a mount running down a hero has its sound', () => {
  test('a horse and a motorbike each sound their own crash', () => {
    expect(sounds('lab-m24-riders', false).has('sfx.raider.run-down')).toBe(true);
    expect(sounds('lab-m31-pursuer', false).has('sfx.raider.bike-hit')).toBe(true);
  });

  test('a guarded pass plays no crash, a pass that gets through does', () => {
    const seen = { blocked: 0, struck: 0, crashes: 0 };
    sounds('lab-m24-riders', true, seen);
    expect(seen.blocked).toBeGreaterThan(0);
    expect(seen.crashes).toBe(seen.struck);
  });
});
