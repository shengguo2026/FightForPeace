import {
  S7_BRIEF_ROUTE,
  S7_HEROES,
  S7_LAB_RECORDS,
  S7_PRIORITIES,
  STAGE7_MUSIC,
  STAGE7_STINGERS,
  convergingTestimony,
  nameBehindTheLedger,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { M39_DE, M39_EN, M39_ZH } from '../../apps/game/src/text/strings.m39';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M39a (plan decisions 9 and 10): every Stage 7 name, subtitle, speaker, cue title, briefing
 * label and caption exists in English, Chinese and German; the stage name is 隐秘账簿 and
 * *Das verborgene Hauptbuch*; nothing shown before authentication names the Compact or the
 * steering circle (spec §25.4); no line shows anyone hurt, heals anyone or names a key.
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
const all = [M39_EN, M39_ZH, M39_DE] as Record<string, string>[];

test('every M39 key exists in all three languages', () => {
  const en = Object.keys(M39_EN).sort();
  expect(Object.keys(M39_ZH).sort()).toEqual(en);
  expect(Object.keys(M39_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and drawn label is written', () => {
  const keys = new Set<string>([
    ...S7_HEROES.flatMap((h) => [
      ...lines(convergingTestimony([h])),
      ...lines(nameBehindTheLedger([h])),
    ]),
    ...STAGE7_MUSIC.map((c) => c.title!),
    ...S7_BRIEF_ROUTE.ids.map((id) => `s7.link.${id}`),
    ...S7_PRIORITIES,
    ...Object.keys(STAGE7_STINGERS).map((r) => `s7.caption.${r}`),
    ...S7_LAB_RECORDS.map((r) => `s7.lab.record.${r.id}`),
    's7.planned',
    's7.planned.note',
    's7.preview',
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['stage.stage7.name']).toBe('隐秘账簿');
  expect(CATALOGS.de!['stage.stage7.name']).toBe('Das verborgene Hauptbuch');
});

test('nothing shown before authentication names the Compact or the steering circle', () => {
  // The ending (its lines and inserts, I01 the reveal) and the named record names come after.
  const after = (k: string) =>
    k.endsWith('.named') ||
    /^s7\.line\.(nb|i0)/.test(k) ||
    k === 'music.stage7.5' ||
    k === 'music.stage7.7';
  const spoiler =
    /\b(Compact|Pakt|Han|Rhea|Damon|Kess|Calder|Weiming)\b|契约|韩|瑞亚|达蒙|经纬契约/;
  for (const cat of all)
    for (const [k, v] of Object.entries(cat)) if (!after(k)) expect(v, k).not.toMatch(spoiler);
  // The opening's lines in every language, whoever is picked.
  for (const h of S7_HEROES)
    for (const k of lines(convergingTestimony([h])))
      for (const cat of cats()) if (cat[k]) expect(cat[k], k).not.toMatch(spoiler);
});

test('no Stage 7 line shows anyone hurt, heals anyone or names a key', () => {
  for (const cat of all)
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|dying|dead|heal|healing|Blut|Wunde|sterbend|heilen)\b|血|伤口|垂死|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
