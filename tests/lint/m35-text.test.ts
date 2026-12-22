import {
  ACADEMY_CHAPTERS,
  ACADEMY_MUSIC,
  COURSES,
  packageTag,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { PROGRESSION } from '../../packages/sim/src/index';
import { M35_DE, M35_EN, M35_ZH } from '../../apps/game/src/text/strings.m35';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M35a (plan decision 2; review 23 AC-9, AC-18): every Academy frame string exists in English,
 * Chinese and German; Chinese calls the Academy 武馆; no caption names a key (lesson AC3; the
 * shared prompt-text lint also runs); and nothing shown before the Stage 5 clear gives away who
 * Master Liang is (the spoiler rule).
 */
const CATS = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const GOALS = [
  'depth',
  'pickup',
  'eat',
  'aerial',
  'low',
  'ground',
  'throw',
  'weaponHit',
  'technique',
];

test('every M35 key exists in all three languages', () => {
  const en = Object.keys(M35_EN).sort();
  // Chinese also renames 学院 to 武馆 in older strings (AC-18): those keys exist in English.
  expect(
    Object.keys(M35_ZH)
      .filter((k) => k in M35_EN)
      .sort(),
  ).toEqual(en);
  for (const k of Object.keys(M35_ZH)) expect(baseCatalog()[k], k).toBeTruthy();
  expect(Object.keys(M35_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of CATS()) expect(cat[k], k).toBeTruthy();
});

test('every course, package, goal, line, chapter and cue title is written', () => {
  const keys = new Set<string>([
    ...COURSES.flatMap((c) => [`academy.courseName.${c}`, `academy.course.${c}`]),
    ...PROGRESSION.academy.map((r) => `academy.package.${packageTag(r)}`),
    ...GOALS.map((g) => `m35.goal.${g}`),
    ...['demo', 'guided', 'trial', 'mastery', 'done', 'retry'].map((p) => `academy.liang.${p}`),
    ...ACADEMY_CHAPTERS.flatMap(lines),
    ...ACADEMY_CHAPTERS.map((c) => `m22.chapter.${c.id.split('.').pop()}`),
    ...ACADEMY_MUSIC.map((c) => c.title!),
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of CATS()) expect(cat[k], k).toBeTruthy();
});

test('Chinese calls the Academy 武馆 (AC-18); the partner replaces the Training Enemy', () => {
  const zh = CATALOGS['zh-CN']!;
  expect(zh['academy.title']).toBe('武馆');
  for (const [k, v] of Object.entries(M35_ZH)) expect(v, k).not.toContain('学院');
  expect(baseCatalog()['enemy.trainer.name']).toBe('Sparring Partner');
});

test('nothing shown before the Stage 5 clear names Liang Zhen, Rovan, the wagon or an injury', () => {
  const after = new Set([
    'academy.liang.full',
    'museum.collection.academy-master-liang.name',
    'museum.collection.academy-master-liang.desc',
  ]);
  const spoiler = /Liang Zhen|Rovan|wagon|Wagen|injur|verletz|梁震|罗万|马车|受伤|伤了/i;
  for (const cat of [M35_EN, M35_ZH, M35_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      if (after.has(k)) continue;
      expect(v, k).not.toMatch(spoiler);
    }
  // The revealed description does name him (so the rule is real).
  expect(M35_EN['academy.liang.full']).toMatch(/Liang Zhen/);
});

test('no Academy caption names a key', () => {
  for (const cat of [M35_EN, M35_ZH, M35_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape|Ctrl)\b/);
      expect(v, k).not.toMatch(/\bpress\b/i);
    }
});
