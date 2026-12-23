import { describe, expect, test } from 'vitest';
import { PROGRESSION } from '../src/combat/roster';
import type { LessonDef } from '../src/combat/types';
import { offeredHeroes, runLesson } from './lessonBot';

/**
 * M36e (Stage 6 spec §27; plan decision 11): the Infrastructure Defense Drill. Four
 * spoiler-safe lessons open with the stage, two more after the clear; a scripted player takes
 * every one through the Independent Trial and the Mastery Goal in its M36 Lab room.
 */
const routes = PROGRESSION.academy.filter((r) => r.id.startsWith('academy.stage6'));
const lessons: LessonDef[] = routes.flatMap((r) => [...r.lessons]);

describe('M36e Academy', () => {
  test('two packages: four lessons with the stage, two after the clear', () => {
    expect(routes.map((r) => [r.id, r.lessons.length])).toEqual([
      ['academy.stage6', 4],
      ['academy.stage6-after', 2],
    ]);
    expect(lessons.map((l) => l.drill?.arena)).toEqual([
      'lab-m36-bridge',
      'lab-m36-pursuit',
      'lab-m36-arms',
      'lab-m36-formation',
      'lab-m36-bay',
      'lab-m36-brandt-3',
    ]);
  });

  test.each(lessons.map((l) => [l.id, l] as const))(
    '%s: Certified and Mastered',
    (_, def) => {
      const hero = offeredHeroes(def)[0]!;
      const r = runLesson(def, hero);
      expect(r.certified, `${hero}: ${r.stuck}`).toBe(true);
      if (def.mastery) expect(r.mastered, `${hero}: ${r.stuck}`).toBe(true);
    },
    180_000,
  );
});
