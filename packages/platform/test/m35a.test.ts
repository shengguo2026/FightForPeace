import { describe, expect, test } from 'vitest';
import { HEROES, PROGRESSION, PICKABLE_HEROES, type LessonDef } from '@ffp/sim';
import {
  ACADEMY_CHAPTERS,
  ACADEMY_MENU_MUSIC,
  ACADEMY_MUSIC,
  ACADEMY_SFX,
  ACADEMY_STINGERS,
  AC_F01,
  COURSES,
  LIANG_EXPRESSION,
  LIANG_PAVILION_X,
  LIANG_SPOT_X,
  LIANG_TEACH_CELL,
  MUSEUM,
  academyCourses,
  academyLessonMusic,
  advanceLesson,
  completeStage,
  createProfile,
  guestBeforeUnlock,
  guestFacts,
  lessonHeroes,
  lessonStateCap,
  liangLine,
  liangPose,
  packageTag,
  paysCredits,
  routeOfLesson,
  storyRevealed,
} from '../src/index';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker, enemyArt } from '../src/assets/sprites';
import manifest from '../src/assets/manifest.json';

/**
 * M35a Academy frame (plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md; review 23
 * AC-1, AC-5, AC-6, AC-9, AC-12 to AC-15; review 24 checks 2, 4 to 7).
 */
const ROUTES = PROGRESSION.academy;
const reg = new AssetRegistry();
const ids = new Set(Object.keys((manifest as { assets: Record<string, unknown> }).assets));

const atStage = (n: number) => {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].slice(0, n).entries())
    completeStage(p, s, null, i + 1);
  return p;
};

describe('the course view (AC-1, review 24 check 2)', () => {
  test('seven sections in spec order, every lesson exactly once', () => {
    const sections = academyCourses(ROUTES);
    expect(sections.map((s) => s.course)).toEqual([...COURSES]);
    expect(COURSES).toHaveLength(7);
    const shown = sections.flatMap((s) => s.lessons.map((l) => l.lesson.id));
    const all = ROUTES.flatMap((r) => r.lessons.map((l) => l.id));
    expect([...shown].sort()).toEqual([...all].sort());
    expect(new Set(shown).size).toBe(all.length);
  });

  test('inside a section lessons follow package order; closed packages are left out', () => {
    const order = ROUTES.map((r) => r.id);
    for (const s of academyCourses(ROUTES)) {
      const pk = s.lessons.map((l) => order.indexOf(l.route.id));
      expect(pk).toEqual([...pk].sort((a, b) => a - b));
    }
    const firstOnly = academyCourses(ROUTES, (r) => r.id === 'academy.first-steps');
    expect(
      firstOnly.flatMap((s) => s.lessons).every((l) => l.route.id === 'academy.first-steps'),
    ).toBe(true);
    expect(firstOnly).toHaveLength(7);
  });

  test('the four mount and weapon lessons sit in Resources, with their own package tag', () => {
    const res = academyCourses(ROUTES).find((s) => s.course === 'resources')!;
    for (const id of [
      'academy.stage2.mounted',
      'academy.stage2.revolver',
      'academy.stage3.mounted',
      'academy.stage4.road-control',
    ]) {
      const l = res.lessons.find((x) => x.lesson.id === id);
      expect(l, id).toBeDefined();
      expect(packageTag(l!.route)).toBe(id.split('.')[1]);
    }
    expect(routeOfLesson('academy.first-steps.move')?.id).toBe('academy.first-steps');
  });
});

describe('lesson heroes (AC-5, review 24 check 4)', () => {
  const lesson = (over: Partial<LessonDef>): LessonDef => ({
    ...ROUTES[0]!.lessons[0]!,
    hero: undefined,
    heroes: [],
    ...over,
  });

  test('a fixed hero, a short list, or every hero Free Practice offers', () => {
    const p = atStage(4);
    const base = PICKABLE_HEROES;
    expect(lessonHeroes(p, lesson({ hero: 'wind' }), ROUTES[0], base)).toEqual(['wind']);
    expect(lessonHeroes(p, lesson({ heroes: ['mountain', 'river'] }), ROUTES[0], base)).toEqual([
      'mountain',
      'river',
    ]);
    expect(lessonHeroes(p, lesson({}), ROUTES[0], base)).toEqual([...base]);
  });

  test('the Stage 5 clear adds the historical heroes; the Lin unlock adds Lin Lan', () => {
    const p = atStage(5);
    const list = lessonHeroes(p, lesson({}), ROUTES[0], PICKABLE_HEROES, guestFacts(p));
    expect(list).toEqual(expect.arrayContaining(['young-sheng-guo', 'liang-zhen']));
    expect(list).not.toContain('lin-lan');
    p.progress.progress['heroes.lin-lan.unlocked'] = ['5'];
    expect(lessonHeroes(p, lesson({}), ROUTES[0], PICKABLE_HEROES, guestFacts(p))).toContain(
      'lin-lan',
    );
  });

  test('a guest-only package offers its guest before the unlock', () => {
    const p = atStage(4);
    const route = { ...ROUTES[0]!, id: 'academy.reedwater', guestOnly: true };
    const lin = HEROES.find((h) => h.id === 'lin-lan')!;
    expect(lin.access).toBe('guest');
    expect(lessonHeroes(p, lesson({}), route, PICKABLE_HEROES, guestFacts(p))).toContain('lin-lan');
    expect(lessonHeroes(p, lesson({}), ROUTES[0], PICKABLE_HEROES, guestFacts(p))).not.toContain(
      'lin-lan',
    );
  });

  test('guest Lin Lan is held at Certified until her unlock', () => {
    const p = atStage(4);
    const id = 'academy.first-steps.move';
    expect(guestBeforeUnlock(p, 'lin-lan')).toBe(true);
    expect(lessonStateCap(p, 'lin-lan')).toBe('certified');
    expect(lessonStateCap(p, 'mountain')).toBe('mastered');
    advanceLesson(p, id, 'certified', 1, 'lin-lan');
    expect(advanceLesson(p, id, 'mastered', 2, 'lin-lan').state).toBe('certified');
    expect(p.progress.academy[id]).toBe('certified');
    p.progress.progress['heroes.lin-lan.unlocked'] = ['5'];
    expect(advanceLesson(p, id, 'mastered', 3, 'lin-lan').state).toBe('mastered');
  });
});

describe('No Credits (AC-6, review 24 check 5)', () => {
  test('the paying packages pay; a credits: false package records states and achievements', () => {
    // M35b: the mission drills and the Acquisition Challenges pay none; every other package does.
    const unpaid = [
      'academy.storm',
      'academy.reedwater',
      'academy.medicine-road',
      'academy.acquisition',
      // M37d: the Survey Recovery Drill pays none either (Vanishing Survey §26).
      'academy.vanishing-survey',
      'academy.vanishing-survey-after',
      // M38d: Kael's Chosen Road after the Chronicle pays none either.
      'academy.road-between-after',
    ];
    for (const r of ROUTES) expect(paysCredits(r), r.id).toBe(!unpaid.includes(r.id));
    const route = ROUTES.find((r) => r.id === 'academy.first-steps')!;
    const was = route.credits;
    (route as { credits?: boolean }).credits = false;
    try {
      const p = createProfile('Guo', 'en');
      const before = p.progress.credits;
      const a = advanceLesson(p, 'academy.first-steps.move', 'certified', 1);
      expect(a.state).toBe('certified');
      expect(p.progress.academy['academy.first-steps.move']).toBe('certified');
      expect(a.achievements).toContain('ach.academy.first-lesson');
      // Only the achievement's own Credits: no Certified payout, nothing claimed.
      expect(p.progress.credits - before).toBe(a.credits);
      expect(p.progress.claimed.some((k) => k.startsWith('academy:'))).toBe(false);
      const m = advanceLesson(p, 'academy.first-steps.move', 'mastered', 2);
      expect(m.state).toBe('mastered');
      expect(m.credits).toBe(0);
    } finally {
      (route as { credits?: boolean }).credits = was;
    }
  });
});

describe('the Sparring Partner and the recruit (AC-12, review 24 check 6)', () => {
  test('the training kit draws the partner, the recruit his own sheets', () => {
    expect(enemyArt('trainer', null, (id) => reg.sheet(id) !== undefined)).toBe('sparring');
    expect(enemyArt('trainer', null, () => false)).toBe('recruit');
    expect(enemyArt('recruit', 'trainer')).toBe('recruit');
    for (const k of ['idle-walk', 'attack', 'react', 'exit', 'flee']) {
      expect(ids.has(`enemy.sparring.sheet.${k}`), k).toBe(true);
      expect(ids.has(`enemy.recruit.sheet.${k}`), k).toBe(true);
    }
    expect(new SpritePicker(reg)).toBeDefined();
  });
});

describe('Master Liang, the yard and the spoiler rule (AC-9, AC-11, review 24 check 7)', () => {
  test('his sheets, the yard layers and the stills are in the manifest', () => {
    for (const id of [
      'npc.ac-liang.teach',
      'npc.ac-liang.walk',
      'bg.academy.yard.far',
      'bg.academy.yard.mid',
      'bg.academy.yard.floor',
      'bg.academy.yard.fg',
      AC_F01.clip,
      AC_F01.still,
    ])
      expect(ids.has(id), id).toBe(true);
    for (const c of ACADEMY_CHAPTERS)
      for (const s of c.shots) {
        if ('motif' in s) continue;
        expect(ids.has(s.still!), s.still).toBe(true);
        expect(ids.has(s.end!), s.end).toBe(true);
      }
  });

  test('he walks from the pavilion to his spot, then shows the phase cell (a pure function)', () => {
    const start = liangPose('demo', 0);
    expect(start.sheet).toBe('npc.ac-liang.walk');
    expect(start.x).toBe(LIANG_PAVILION_X);
    const later = liangPose('trial', 10_000);
    expect(later).toEqual({
      sheet: 'npc.ac-liang.teach',
      cell: LIANG_TEACH_CELL.trial,
      x: LIANG_SPOT_X,
      walking: false,
    });
    expect(liangPose('trial', 10_000)).toEqual(later);
    for (const phase of ['demo', 'guided', 'trial', 'mastery', 'done', 'retry'] as const) {
      expect(LIANG_EXPRESSION[phase]).toBeGreaterThanOrEqual(0);
      expect(LIANG_EXPRESSION[phase]).toBeLessThan(6);
      expect(liangLine(phase)).toBe(`academy.liang.${phase}`);
    }
  });

  test('the story is revealed by the Stage 5 clear, which opens his Museum record', () => {
    expect(storyRevealed(atStage(4), 'stage5')).toBe(false);
    expect(storyRevealed(atStage(5), 'stage5')).toBe(true);
    const rec = MUSEUM.find((m) => m.id === 'collection.academy-master-liang')!;
    expect(rec).toMatchObject({
      section: 'collection',
      stage: 'stage5',
      unlock: { kind: 'complete' },
    });
  });
});

describe('the score and the sounds (AC-15)', () => {
  test('every cue state, stinger and Academy sound exists', () => {
    for (const c of ACADEMY_MUSIC)
      for (const s of Object.values(c.states)) expect(ids.has(s.asset), s.asset).toBe(true);
    for (const s of Object.values(ACADEMY_STINGERS)) expect(ids.has(s), s).toBe(true);
    expect(ACADEMY_MUSIC.map((c) => c.id)).toContain(ACADEMY_MENU_MUSIC.cue);
    for (const phase of ['demo', 'guided', 'trial', 'mastery', 'done', 'practice'] as const) {
      const m = academyLessonMusic(phase);
      const cue = ACADEMY_MUSIC.find((c) => c.id === m.cue)!;
      expect(cue.states[m.state], phase).toBeDefined();
    }
    expect(ACADEMY_SFX.map((s) => s.id).sort()).toEqual(
      ['sfx.ac.bell', 'sfx.ac.mat', 'sfx.ac.retry', 'sfx.ac.staff', 'sfx.ac.stick'].sort(),
    );
  });
});
