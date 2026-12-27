import { describe, expect, test } from 'vitest';
import { HEROES, MISSIONS, PICKABLE_HEROES, PROGRESSION, type LessonDef } from '@ffp/sim';
import { createProfile, lessonHeroes, missionHeroes } from '../src/index';

/**
 * M38a · The Road Between frame (review 30 checks 2 and 4): the fixed trio (solo picks one,
 * co-op two different ones; a founder still `planned` is never eligible) and the Kael Matchup
 * Lab's excluded heroes.
 */
const road = MISSIONS.packages.find((m) => m.id === 'chronicle.road-between')!;

describe('M38a the fixed trio', () => {
  // M38b removed `planned` from the founders (lesson AC2: this test follows it).
  test('solo and co-op offer the three to choose from once their sheets exist (M38b)', () => {
    expect(road.heroes.coopPick).toBe(true);
    const trio = ['kael', 'soren', 'chen-yue'];
    expect(missionHeroes(road, 1)).toEqual({ fixed: null, eligible: trio });
    expect(missionHeroes(road, 2)).toEqual({ fixed: null, eligible: trio });
  });

  test('once the sheets exist: solo any one of three, co-op two different (three pairs)', () => {
    const live = (ids: string[]) => ids.filter((h) => HEROES.some((x) => x.id === h));
    // The rule itself, with the planned flag lifted as M38b will.
    const trio = { ...road, heroes: { ...road.heroes, list: ['mountain', 'river', 'wind'] } };
    expect(missionHeroes(trio, 1)).toEqual({
      fixed: null,
      eligible: live(['mountain', 'river', 'wind']),
    });
    const co = missionHeroes(trio, 2);
    expect(co.fixed).toBeNull();
    const pairs = co.eligible.flatMap((a, i) => co.eligible.slice(i + 1).map((b) => `${a}+${b}`));
    expect(pairs).toEqual(['mountain+river', 'mountain+wind', 'river+wind']);
    // Without coopPick, co-op still takes the first two in order (Bell Before Dawn).
    const plain = { ...trio, heroes: { ...trio.heroes, coopPick: undefined } };
    expect(missionHeroes(plain, 2).fixed).toEqual(['mountain', 'river']);
  });
});

describe('M38a no mirror match', () => {
  const routes = PROGRESSION.academy;
  const lesson = (over: Partial<LessonDef>): LessonDef => ({
    ...routes[0]!.lessons[0]!,
    hero: undefined,
    heroes: [],
    ...over,
  });

  test('academy.kael-matchup never offers the playable Kael', () => {
    const kael = routes.find((r) => r.id === 'academy.kael-matchup')!;
    expect(kael.excludeHeroes).toEqual(['kael']);
    const p = createProfile('p', 'en');
    const base = [...PICKABLE_HEROES, 'kael'];
    expect(lessonHeroes(p, lesson({}), kael, base)).not.toContain('kael');
    expect(lessonHeroes(p, lesson({}), routes[0], base)).toContain('kael');
  });
});
