import {
  VANISHING_SURVEY_CHAPTERS,
  VANISHING_SURVEY_MUSIC,
  VANISHING_SURVEY_STINGERS,
  VS_BRIEF_ITEMS,
  VS_BRIEF_LINKS,
  VS_BRIEF_PRIORITIES,
  VS_HEROES,
  linesThatProtect,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { M37_DE, M37_EN, M37_ZH } from '../../apps/game/src/text/strings.m37';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M37a (plan decision 10): every *Vanishing Survey* name, subtitle, speaker, cue title,
 * briefing label and caption exists in English, Chinese and German; no line links the ring to
 * Tomas or the sponsor, shows anyone hurt, or names a key (lesson AC3; the shared prompt-text
 * lint also runs).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M37 key exists in all three languages', () => {
  const en = Object.keys(M37_EN).sort();
  expect(Object.keys(M37_ZH).sort()).toEqual(en);
  expect(Object.keys(M37_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and drawn label is written', () => {
  const keys = new Set<string>([
    ...VANISHING_SURVEY_CHAPTERS.flatMap(lines),
    ...VS_HEROES.flatMap((h) => lines(linesThatProtect([h]))),
    ...lines(linesThatProtect(['mountain', 'lin-lan'])),
    ...VANISHING_SURVEY_MUSIC.map((c) => c.title!),
    ...VS_BRIEF_ITEMS.map((p) => `vs.item.${p.id.replace('case.', '')}`),
    ...VS_BRIEF_LINKS.map((p) => `vs.link.${p.id}`),
    ...VS_BRIEF_PRIORITIES.ids,
    ...Object.keys(VANISHING_SURVEY_STINGERS).map((r) => `vs.caption.${r}`),
  ]);
  keys.delete('');
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['vs.title']).toBe('消失的勘测资料');
  expect(CATALOGS.de!['vs.title']).toBe('Die verschwundene Vermessung');
  // §34.5: the engineer is 温淑仪, a different person from Stage 4's archivist 温书仪.
  expect(CATALOGS['zh-CN']!['speaker.vs-wenshuyi']).toBe('温淑仪');
  expect(CATALOGS['zh-CN']!['speaker.wenshuyi']).toBe('温书仪');
});

test('no Vanishing Survey line names Tomas or the sponsor, shows anyone hurt, or names a key', () => {
  for (const cat of [M37_EN, M37_ZH, M37_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/Tomas|Compact|Meridian|Damon|托马斯|盟约|子午/);
      // Word bounds: "verschwundene" holds "wunde".
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|dying|dead|Blut|Wunde|sterbend)\b|血|伤口|垂死/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
