import {
  S8_BRIEF_MARKERS,
  S8_BRIEF_ROUTE,
  S8_CHOICE_OPTIONS,
  S8_HEROES,
  S8_LAB_RECORDS,
  S8_PRIORITIES,
  STAGE8_CHAPTERS,
  STAGE8_MUSIC,
  STAGE8_STINGERS,
  lastOrderEnds,
  mandateToProtect,
  peaceAccountability,
  peaceHomecoming,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { M40_DE, M40_EN, M40_ZH } from '../../apps/game/src/text/strings.m40';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40a (plan decision 9): every Stage 8 subtitle, speaker, cue title, briefing label, choice and
 * caption exists in English, Chinese and German; the stage name is 为和平而战 and *Kampf für den
 * Frieden*; no new line shows anyone hurt, killed or healed, or names a key (lesson AN2: whole
 * words only).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
const all = [M40_EN, M40_ZH, M40_DE] as Record<string, string>[];

test('every M40 key exists in all three languages', () => {
  const en = Object.keys(M40_EN).sort();
  expect(Object.keys(M40_ZH).sort()).toEqual(en);
  expect(Object.keys(M40_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title, choice and drawn label is written', () => {
  const keys = new Set<string>([
    ...S8_HEROES.flatMap((h) =>
      [mandateToProtect, lastOrderEnds, peaceAccountability, peaceHomecoming].flatMap((f) =>
        lines(f([h])),
      ),
    ),
    ...STAGE8_CHAPTERS.flatMap(lines),
    ...STAGE8_MUSIC.map((c) => c.title!),
    ...S8_BRIEF_ROUTE.ids.map((id) => `s8.link.${id}`),
    ...S8_BRIEF_MARKERS.map((m) => `s8.brief.marker.${m.id}`),
    ...S8_PRIORITIES,
    ...S8_CHOICE_OPTIONS.map((o) => `m26.option.${o}`),
    ...Object.keys(STAGE8_STINGERS).map((r) => `s8.caption.${r}`),
    ...S8_LAB_RECORDS.map((r) => `s8.lab.record.${r.id}`),
    's8.planned',
    's8.planned.note',
    's8.preview',
    's8.choice.question',
    's8.brief.voluntary',
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['stage.stage8.name']).toBe('为和平而战');
  expect(CATALOGS.de!['stage.stage8.name']).toBe('Kampf für den Frieden');
});

test('no Stage 8 line shows anyone hurt, killed or healed, or names a key', () => {
  for (const cat of all)
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
