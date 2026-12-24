import { describe, expect, test } from 'vitest';
import { PROGRESSION } from '../src/combat/roster';
import type { LessonDef } from '../src/combat/types';
import { offeredHeroes, runLesson } from './lessonBot';

/**
 * M37d (Vanishing Survey spec §26): the Survey Recovery Drill. Five spoiler-safe lessons open
 * with the mission, *Break the Broker's Escape* after the clear; a scripted player takes every
 * one through the Independent Trial and the Mastery Goal in its M37 Lab room.
 */
const routes = PROGRESSION.academy.filter((r) => r.id.startsWith('academy.vanishing-survey'));
const lessons: LessonDef[] = routes.flatMap((r) => [...r.lessons]);

describe('M37d Academy', () => {
  test('two packages: five lessons with the mission, one after the clear', () => {
    expect(routes.map((r) => [r.id, r.lessons.length])).toEqual([
      ['academy.vanishing-survey', 5],
      ['academy.vanishing-survey-after', 1],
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
    300_000,
  );
});
