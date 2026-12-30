import { describe, expect, test } from 'vitest';
import { PROGRESSION } from '../src/combat/roster';
import type { LessonDef } from '../src/combat/types';
import { offeredHeroes, runLesson } from './lessonBot';

/**
 * M40f (Stage 7 spec §20): the Ledger Protection Drill. Four spoiler-safe lessons open
 * with the stage, *Break the Projection Shield* after the clear; a scripted player takes every
 * one through the Independent Trial and the Mastery Goal in its M39 Lab room.
 */
const routes = PROGRESSION.academy.filter((r) => r.id.startsWith('academy.stage8'));
const lessons: LessonDef[] = routes.flatMap((r) => [...r.lessons]);

describe('M40f Academy', () => {
  test('two packages: seven lessons with the stage, one after the clear', () => {
    expect(routes.map((r) => [r.id, r.lessons.length])).toEqual([
      ['academy.stage8', 7],
      ['academy.stage8-after', 1],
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
