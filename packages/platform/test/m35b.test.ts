import { describe, expect, test } from 'vitest';
import { HEROES, PROGRESSION } from '@ffp/sim';
import {
  ACADEMY_CHAPTERS,
  ACHIEVEMENTS,
  MUSEUM,
  STORE,
  TWO_PATHS_SEEN,
  YARD_OPENS_SEEN,
  achievementMet,
  achievementProgress,
  advanceLesson,
  completeStage,
  createProfile,
  grantTechnique,
  lessonState,
  packageOpen,
  paysCredits,
  unlockGuest,
} from '../src/index';

/**
 * M35b Academy courses and drills (plan docs/superpowers/plans/2026-12-14-m35b-academy-courses-
 * and-drills.md, decisions 1, 2, 10 and 11; review 23 AC-6, AC-8, AC-16): the package gates, the
 * conversion tags, the Acquisition Challenges and the four Academy achievements.
 */
const ROUTES = PROGRESSION.academy;
const route = (id: string) => ROUTES.find((r) => r.id === id)!;
const atStage = (n: number) => {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].slice(0, n).entries())
    completeStage(p, s, null, i + 1);
  return p;
};
const openIds = (p: ReturnType<typeof createProfile> | null) =>
  ROUTES.filter((r) => packageOpen(p, r)).map((r) => r.id);

describe('package gates (plan decision 1)', () => {
  test('a new profile opens the curriculum, Two Paths, Stage 1 and the Acquisition Challenges', () => {
    expect(openIds(createProfile('Guo', 'en'))).toEqual([
      'academy.first-steps',
      'academy.core',
      'academy.two-paths',
      'academy.stage1',
      'academy.acquisition',
    ]);
    expect(openIds(null)).toEqual(openIds(createProfile('Guo', 'en')));
  });

  test('stage packages open with their stage, mission drills with their mission', () => {
    const s3 = openIds(atStage(3));
    for (const id of ['academy.stage2', 'academy.stage3', 'academy.storm', 'academy.reedwater'])
      expect(s3, id).toContain(id);
    for (const id of ['academy.stage5', 'academy.medicine-road', 'academy.kael-matchup'])
      expect(s3, id).not.toContain(id);
    const s5 = openIds(atStage(5));
    for (const id of ['academy.stage5', 'academy.kael-matchup', 'academy.medicine-road'])
      expect(s5, id).toContain(id);
    expect(s5).not.toContain('academy.lin-lan');
  });

  test('the Lin Lan package opens with her unlock', () => {
    const p = atStage(3);
    expect(packageOpen(p, route('academy.lin-lan'))).toBe(false);
    unlockGuest(p, 'lin-lan', 1);
    expect(packageOpen(p, route('academy.lin-lan'))).toBe(true);
  });
});

describe('conversion tags (plan decision 2)', () => {
  test('every kit with recipes tags its launch, low-to-ground and cancel routes', () => {
    for (const h of HEROES.filter((x) => x.recipes.length > 0)) {
      const tags = h.recipes.flatMap((r) => [...(r.tags ?? [])]);
      for (const tag of ['launch', 'low-ground', 'cancel'])
        expect(tags, `${h.id} ${tag}`).toContain(tag);
      const cancel = h.recipes.find((r) => r.id === 'cancel-route')!;
      expect(cancel.family, h.id).toBe('cancel');
    }
  });
});

describe('Acquisition Challenges (plan decision 10, AC-8)', () => {
  const acq = route('academy.acquisition');
  const techniques = STORE.filter((s) => s.group === 'technique' && s.hero && s.action);

  test('one challenge per Store technique, its hero fixed, no Mastery Goal, no Credits', () => {
    expect(acq.lessons.map((l) => l.grants)).toEqual(techniques.map((s) => s.id));
    for (const l of acq.lessons) {
      const s = techniques.find((x) => x.id === l.grants)!;
      expect(l.hero).toBe(s.hero);
      expect(l.technique).toBe(s.action);
      expect(l.mastery).toBeNull();
      expect(l.trial).toEqual({ goals: ['technique'], count: 3, frames: 1800 });
    }
    expect(paysCredits(acq)).toBe(false);
  });

  test('Certified grants the technique, owned without Credits, with a ledger line', () => {
    const p = createProfile('Guo', 'en');
    const l = acq.lessons[0]!;
    const credits = p.progress.credits;
    const a = advanceLesson(p, l.id, 'certified', 5, l.hero!);
    expect(a.granted).toBe(l.grants);
    expect(p.progress.owned).toContain(l.grants);
    expect(p.progress.credits - credits).toBe(a.credits);
    expect(p.progress.ledger.some((e) => e.kind === 'academy' && e.ref === l.grants)).toBe(true);
    expect(grantTechnique(p, l.grants!)).toBe(false);
  });

  test('an owned technique shows its challenge as done', () => {
    const p = createProfile('Guo', 'en');
    const l = acq.lessons[1]!;
    expect(lessonState(p, l.id)).toBe('available');
    p.progress.owned.push(l.grants!);
    expect(lessonState(p, l.id)).toBe('certified');
    expect(advanceLesson(p, l.id, 'certified', 1).granted).toBeUndefined();
  });
});

describe('the four Academy achievements (plan decision 11, AC-16)', () => {
  const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;
  const certifyAll = (p: ReturnType<typeof createProfile>, ids: string[], state = 'certified') => {
    for (const id of ids) advanceLesson(p, id, state as 'certified', 1);
  };

  test('they exist in the Academy group; Every Drill pays nothing', () => {
    for (const id of [
      'ach.academy.seven-courses',
      'ach.academy.two-paths',
      'ach.academy.every-drill',
      'ach.academy.masters-nod',
    ])
      expect(ach(id).group, id).toBe('academy');
    expect(ach('ach.academy.every-drill').credits).toBe(0);
  });

  test('Seven Courses: one Certified lesson in each course', () => {
    const p = createProfile('Guo', 'en');
    const courses = new Map<string, string>();
    for (const r of ROUTES)
      for (const l of r.lessons) if (!courses.has(l.course)) courses.set(l.course, l.id);
    const ids = [...courses.values()];
    certifyAll(p, ids.slice(0, -1));
    expect(achievementProgress(p, ach('ach.academy.seven-courses'))).toEqual({ n: 6, of: 7 });
    expect(p.progress.achievements['ach.academy.seven-courses']).toBeUndefined();
    const a = advanceLesson(p, ids.at(-1)!, 'certified', 2);
    expect(a.achievements).toContain('ach.academy.seven-courses');
  });

  test('Two Paths: all five lessons of the course Certified', () => {
    const p = createProfile('Guo', 'en');
    const ids = route('academy.two-paths').lessons.map((l) => l.id);
    expect(ids).toHaveLength(5);
    certifyAll(p, ids.slice(0, 4));
    expect(achievementMet(p, ach('ach.academy.two-paths'), null)).toBe(false);
    expect(advanceLesson(p, ids[4]!, 'certified', 2).achievements).toContain(
      'ach.academy.two-paths',
    );
  });

  test('Every Drill: every open stage and mission drill Certified (without Credits)', () => {
    const p = createProfile('Guo', 'en');
    const ids = route('academy.stage1').lessons.map((l) => l.id);
    const a = advanceLesson(p, ids[0]!, 'certified', 1);
    expect(a.achievements).toContain('ach.academy.every-drill');
    // The achievement's own Credits are none: the lesson's Certified payout and First Lesson.
    const first = ACHIEVEMENTS.find((x) => x.id === 'ach.academy.first-lesson')!.credits;
    expect(a.credits).toBe(PROGRESSION.payout.academy.certified + first);
    // Opening Stage 3 brings more drills: a fresh profile there is not done yet.
    const q = atStage(3);
    certifyAll(q, ids);
    expect(achievementMet(q, ach('ach.academy.every-drill'), null)).toBe(false);
  });

  test("The Master's Nod: every open lesson Mastered (a challenge counts once Certified)", () => {
    const p = createProfile('Guo', 'en');
    const open = ROUTES.filter((r) => packageOpen(p, r)).flatMap((r) => [...r.lessons]);
    for (const l of open.slice(0, -1))
      advanceLesson(p, l.id, l.mastery ? 'mastered' : 'certified', 1);
    expect(achievementMet(p, ach('ach.academy.masters-nod'), null)).toBe(false);
    const last = open.at(-1)!;
    const a = advanceLesson(p, last.id, last.mastery ? 'mastered' : 'certified', 2);
    expect(a.achievements).toContain('ach.academy.masters-nod');
  });
});

describe('no Credits from mission drills (AC-6)', () => {
  test('a mission drill records its states and pays nothing', () => {
    const p = atStage(3);
    const before = p.progress.credits;
    for (const id of ['academy.storm', 'academy.reedwater', 'academy.medicine-road']) {
      expect(paysCredits(route(id)), id).toBe(false);
      const l = route(id).lessons[0]!;
      const a = advanceLesson(p, l.id, 'mastered', 1);
      expect(a.state).toBe('mastered');
      expect(
        a.credits -
          a.achievements.reduce(
            (n, x) => n + (ACHIEVEMENTS.find((y) => y.id === x)?.credits ?? 0),
            0,
          ),
      ).toBe(0);
    }
    expect(
      p.progress.claimed.filter((k) => k.includes('storm') || k.includes('reedwater')),
    ).toEqual([]);
    expect(p.progress.credits).toBeGreaterThanOrEqual(before);
  });
});

describe('the films (AC-14)', () => {
  test('Two Paths has its own seen flag and both films are in the Museum', () => {
    expect(TWO_PATHS_SEEN).not.toBe(YARD_OPENS_SEEN);
    for (const c of ACADEMY_CHAPTERS)
      expect(
        MUSEUM.some((e) => e.section === 'cinema' && e.asset === c.id),
        c.id,
      ).toBe(true);
  });
});
