import { ACHIEVEMENTS, packageTag } from '../../packages/platform/src/index';
import { PROGRESSION } from '../../packages/sim/src/index';
import { M35B_DE, M35B_EN, M35B_ZH } from '../../apps/game/src/text/strings.m35b';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M35b (plan docs/superpowers/plans/2026-12-14-m35b-academy-courses-and-drills.md): every new
 * Academy string exists in English, Chinese and German; every new lesson, package, goal and
 * achievement has its words; Chinese calls the Academy 武馆; no caption names a key; and the
 * Stage 5 package, open before the Stage 5 clear, gives nothing away (AC-9).
 */
const CATS = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
const NEW = [
  'academy.core',
  'academy.two-paths',
  'academy.stage1',
  'academy.stage5',
  'academy.storm',
  'academy.reedwater',
  'academy.medicine-road',
  'academy.lin-lan',
  'academy.acquisition',
];
const GOALS = [
  'impact',
  'fragment',
  'hazardGuard',
  'coopRedirect',
  'handoff',
  'stabilize',
  'shelter',
  'debrisRedirect',
  'evacuate',
  'restrain',
  'hookControl',
  'gateInterrupt',
  'barrierClear',
  'caseRecover',
  'repairGuard',
  'safeDismount',
];

test('every M35b key exists in all three languages', () => {
  const en = Object.keys(M35B_EN).sort();
  expect(Object.keys(M35B_ZH).sort()).toEqual(en);
  expect(Object.keys(M35B_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of CATS()) expect(cat[k], k).toBeTruthy();
});

test('every new package, lesson, goal and achievement is written', () => {
  const routes = PROGRESSION.academy.filter((r) => NEW.includes(r.id));
  const keys = [
    ...routes.flatMap((r) => [`academy.package.${packageTag(r)}`, `${r.id}.name`]),
    ...routes.flatMap((r) => r.lessons.map((l) => `${l.id}.name`)),
    ...GOALS.map((g) => `m35b.goal.${g}`),
    ...ACHIEVEMENTS.filter((a) => a.group === 'academy').map((a) => `${a.id}.name`),
    'm35b.acquisition.name',
    'm35b.techniqueGranted',
    'm35b.twoPaths',
  ];
  for (const k of keys) for (const cat of CATS()) expect(cat[k], k).toBeTruthy();
});

test('placeholders survive translation; Chinese calls the Academy 武馆', () => {
  const tokens = (v: string) => (v.match(/\{[^}]+\}/g) ?? []).sort();
  for (const [k, v] of Object.entries(M35B_EN)) {
    expect(tokens(M35B_ZH[k]!), k).toEqual(tokens(v));
    expect(tokens(M35B_DE[k]!), k).toEqual(tokens(v));
  }
  for (const [k, v] of Object.entries(M35B_ZH)) expect(v, k).not.toContain('学院');
});

test('nothing here names Liang Zhen’s past, Rovan, the wagon or an injury (AC-9)', () => {
  const spoiler = /Liang Zhen|Rovan|wagon|Wagen|injur|verletz|梁震|罗万|马车|受伤|伤了/i;
  for (const cat of [M35B_EN, M35B_ZH, M35B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) expect(v, k).not.toMatch(spoiler);
});

test('no caption names a key', () => {
  for (const cat of [M35B_EN, M35B_ZH, M35B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape|Ctrl)\b/);
      expect(v, k).not.toMatch(/\bpress\b/i);
    }
});
