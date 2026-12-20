import {
  MEDICINE_ROAD_MUSIC,
  MR_BRIEF_PLACES,
  MR_HEROES,
  MR_LUO_DEMAND,
  MR_ROAD_REACHES_THEM,
  beforeTheLongRoad,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { M34_DE, M34_EN, M34_ZH } from '../../apps/game/src/text/strings.m34';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M34a (plan decision 10): every *Medicine Road* name, subtitle, speaker, cue title and
 * briefing label exists in English, Chinese and German; no line describes a patient as ill or
 * hurt (§32.5); no caption names a key (lesson AC3; the shared prompt-text lint also runs).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));

test('every M34 key exists in all three languages', () => {
  const en = Object.keys(M34_EN).sort();
  expect(Object.keys(M34_ZH).sort()).toEqual(en);
  expect(Object.keys(M34_DE).sort()).toEqual(en);
  for (const k of en)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and briefing label is written', () => {
  const keys = new Set<string>([
    ...lines(beforeTheLongRoad()),
    ...MR_HEROES.flatMap((h) => lines(beforeTheLongRoad([h]))),
    ...lines(MR_ROAD_REACHES_THEM),
    ...lines(MR_LUO_DEMAND),
    ...MEDICINE_ROAD_MUSIC.map((c) => c.title!),
    ...MR_BRIEF_PLACES.map((p) => `mr.place.${p.id}`),
    ...['medicine', 'diagnostic', 'supply'].map((c) => `mr.case.${c}`),
  ]);
  keys.delete('');
  for (const k of keys)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['enemy.roadbuilder.name']).toBe('设卡手');
  expect(CATALOGS.de!['enemy.roadbuilder.name']).toBe('Sperrenbauer');
});

test('no Medicine Road line shows anyone ill or hurt, or names a key', () => {
  for (const cat of [M34_EN, M34_ZH, M34_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
