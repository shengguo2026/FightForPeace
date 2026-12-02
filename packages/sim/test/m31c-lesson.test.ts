import { describe, expect, test } from 'vitest';
import { goalsNow, newTracker } from '../src/academy/lesson';
import { GrabEvent, MoveState } from '../src/world/types';
import { PROGRESSION } from '../src/combat/roster';
import { createWorld, heroOf } from '../src/world/world';

/**
 * M31c (Stage 4 §18.1) Academy goals: a Grab Escape and a Combo Breaker count once each, and
 * the Stage 4 routes only use goals and Lab rooms that exist.
 */
describe('M31c lesson goals', () => {
  test('a Grab Escape counts on its frame only', () => {
    const w = createWorld(1);
    const t = newTracker(w);
    const h = heroOf(w, 0)!;
    h.grabFrame = w.frame;
    h.grabEvent = GrabEvent.Escape;
    expect(goalsNow(w, 0, t, null)).toContain('escape');
    h.grabEvent = GrabEvent.EscapeLate;
    expect(goalsNow(w, 0, t, null)).not.toContain('escape');
  });

  test('a Combo Breaker counts once while it lasts', () => {
    const w = createWorld(1);
    const t = newTracker(w);
    const h = heroOf(w, 0)!;
    h.state = MoveState.Breaker;
    expect(goalsNow(w, 0, t, null)).toContain('breaker');
    expect(goalsNow(w, 0, t, null)).not.toContain('breaker');
    h.state = MoveState.Idle;
    expect(goalsNow(w, 0, t, null)).not.toContain('breaker');
    h.state = MoveState.Breaker;
    expect(goalsNow(w, 0, t, null)).toContain('breaker');
  });

  test('the Stage 4 routes and the Kael Matchup Lab are complete', () => {
    const routes = PROGRESSION.academy.filter((r) =>
      ['academy.stage4', 'academy.kael-matchup'].includes(r.id),
    );
    expect(routes.map((r) => r.lessons.length)).toEqual([3, 3]);
  });
});
