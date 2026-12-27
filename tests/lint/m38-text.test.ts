import {
  RB_BRIEF_CRATES,
  RB_BRIEF_LINKS,
  RB_BRIEF_RULES,
  RB_HEROES,
  RB_LAB_RECORDS,
  ROAD_BETWEEN_CHAPTERS,
  ROAD_BETWEEN_MUSIC,
  ROAD_BETWEEN_STINGERS,
  firstContract,
  nothingTaken,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { HEROES, MOUNTED } from '../../packages/sim/src/index';
import {
  M38_DE,
  M38_EN,
  M38_HERO_DE,
  M38_HERO_ZH,
  M38_ZH,
} from '../../apps/game/src/text/strings.m38';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M38a (plan decision 12): every *Road Between* name, subtitle, speaker, cue title, briefing
 * label and caption exists in English, Chinese and German; the founders' hero, move and mounted
 * names exist in Chinese and German; the Hub title is 行路之间; no line shows anyone hurt,
 * mentions healing or names a key (lesson AC3; the shared prompt-text lint also runs).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M38 key exists in all three languages', () => {
  const en = Object.keys(M38_EN).sort();
  expect(Object.keys(M38_ZH).sort()).toEqual(en);
  expect(Object.keys(M38_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and drawn label is written', () => {
  const keys = new Set<string>([
    ...ROAD_BETWEEN_CHAPTERS.flatMap(lines),
    ...RB_HEROES.flatMap((h) => [...lines(firstContract([h])), ...lines(nothingTaken([h]))]),
    ...ROAD_BETWEEN_MUSIC.map((c) => c.title!),
    ...RB_BRIEF_LINKS.map((p) => `rb.link.${p.id}`),
    ...RB_BRIEF_CRATES.ids.map((id) => `rb.${id}`),
    ...RB_BRIEF_RULES.ids,
    ...Object.keys(ROAD_BETWEEN_STINGERS).map((r) => `rb.caption.${r}`),
    ...RB_LAB_RECORDS.map((r) => `rb.lab.record.${r.id}`),
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['mission.chronicle.road-between.name']).toBe('行路之间');
  expect(CATALOGS.de!['mission.chronicle.road-between.name']).toBe('Der Weg dazwischen');
  expect(CATALOGS['zh-CN']!['rb.watch']).toBe('行者守望');
});

test("the founders' hero, move and mounted names are in Chinese and German", () => {
  const base = baseCatalog();
  for (const id of RB_HEROES) {
    const h = HEROES.find((x) => x.id === id)!;
    const keys = [
      `hero.${id}.name`,
      ...h.actions.map((a) => `hero.${id}.action.${a.id}`),
      ...MOUNTED.heroes[HEROES.indexOf(h)]!.map((m) => `mounted.${id}.${m.id}`),
    ];
    for (const k of keys) {
      expect(base[k], k).toBeTruthy();
      expect(M38_HERO_ZH[k], k).toBeTruthy();
      expect(M38_HERO_DE[k], k).toBeTruthy();
    }
  }
  expect(M38_HERO_ZH['hero.kael.action.the-chosen-road']).toBe('自择之路');
  expect(M38_HERO_ZH['hero.chen-yue.action.steady-hands']).toBe('稳手');
  expect(M38_HERO_DE['hero.soren.action.clear-road-ahead']).toBe('Freie Straße voraus');
});

test('no Road Between line shows anyone hurt, heals anyone or names a key', () => {
  for (const cat of [M38_EN, M38_ZH, M38_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|dying|dead|heal|healing|Blut|Wunde|sterbend|heilen)\b|血|伤口|垂死|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
