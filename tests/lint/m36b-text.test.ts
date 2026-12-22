import { M36B_DE, M36B_EN, M36B_ZH } from '../../apps/game/src/text/strings.m36b';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M36b: every district label, channel line, hold hint, room name and caption exists in
 * English, Chinese and German; no line names the sponsor, shows anyone badly hurt, or names
 * a key (lesson AC3; the shared prompt-text lint also runs).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M36b key exists in all three languages', () => {
  const en = Object.keys(M36B_EN).sort();
  expect(Object.keys(M36B_ZH).sort()).toEqual(en);
  expect(Object.keys(M36B_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('no M36b line names the sponsor, shows anyone badly hurt, or names a key', () => {
  for (const cat of [M36B_EN, M36B_ZH, M36B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/Compact(?! Lifter)|Meridian|Damon|盟约|子午|Kompakt/);
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|dead|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
