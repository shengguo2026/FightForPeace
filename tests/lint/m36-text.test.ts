import {
  S6_BRIEF_ZONES,
  S6_EVIDENCE,
  S6_PRIORITIES,
  STAGE6_CHAPTERS,
  STAGE6_CUE_NAMES,
  STAGE6_STINGERS,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { S6_ASSETS } from '../../packages/sim/src/index';
import { M36_DE, M36_EN, M36_ZH } from '../../apps/game/src/text/strings.m36';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M36a (plan decision 10): every Stage 6 name, subtitle, speaker, cue title, briefing label,
 * evidence label and caption exists in English, Chinese and German; no line names the
 * sponsor or shows anyone badly hurt; no caption names a key (lesson AC3; the shared
 * prompt-text lint also runs).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M36 key exists in all three languages', () => {
  const en = Object.keys(M36_EN).sort();
  expect(Object.keys(M36_ZH).sort()).toEqual(en);
  expect(Object.keys(M36_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and drawn label is written', () => {
  const keys = new Set<string>([
    ...STAGE6_CHAPTERS.flatMap(lines),
    ...STAGE6_CUE_NAMES.map((c) => c.title),
    ...S6_BRIEF_ZONES.map((z) => `s6.zone.${z.id}`),
    ...S6_ASSETS.map((a) => `s6.asset.${a.replace('asset.', '')}`),
    ...S6_EVIDENCE.map((d) => `s6.evidence.${d.id}`),
    ...S6_PRIORITIES,
    ...Object.keys(STAGE6_STINGERS).map((r) => `s6.caption.${r}`),
    'stage.stage6.name',
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['enemy.striker.name']).toBe('佣兵打手');
  expect(CATALOGS.de!['s6.state.bypass']).toBe('Notumgehung');
  expect(CATALOGS.de!['music.stage6.4']).toBe('Frachtachse');
});

test('no Stage 6 line names the sponsor, shows anyone badly hurt, or names a key', () => {
  for (const cat of [M36_EN, M36_ZH, M36_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/Compact(?! Lifter)|Meridian|Damon|盟约|子午/);
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|dead|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
