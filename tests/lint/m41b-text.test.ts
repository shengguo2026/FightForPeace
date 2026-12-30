import { M41B_DE, M41B_EN, M41B_ZH } from '../../apps/game/src/text/strings.m41b';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';
import { OPS_CACHES, OpsCacheBlock, OpsGuideStep } from '@ffp/sim';

/**
 * M41b: every *Defeat* line (the act banner, the intermission and its caches, the call-outs, the
 * guide lines and the result) exists in English, Chinese and German. None shows anyone hurt, none
 * names a key (lesson AC3), and every guide line starts with the next step (lesson AZ5b).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M41b key exists in all three languages', () => {
  const en = Object.keys(M41B_EN).sort();
  expect(Object.keys(M41B_ZH).sort()).toEqual(en);
  expect(Object.keys(M41B_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every cache, cache block and guide step has its line', () => {
  for (const id of OPS_CACHES) {
    expect(M41B_EN).toHaveProperty(`ops.cache.${id}`);
    expect(M41B_EN).toHaveProperty(`ops.cache.desc.${id}`);
  }
  for (const b of Object.values(OpsCacheBlock))
    if (b !== OpsCacheBlock.None) expect(M41B_EN).toHaveProperty(`ops.cache.block.${b}`);
  for (const step of Object.values(OpsGuideStep))
    expect(M41B_EN).toHaveProperty(`guide.next.${step}`);
});

test('no M41b line shows harm or names a key; guide lines name the next step', () => {
  for (const cat of [M41B_EN, M41B_ZH, M41B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /blood|bleed|wound|dying|dead|kill|血|伤口|垂死|杀|Blut|Wunde|sterbend|töten/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
  for (const [k, v] of Object.entries(M41B_EN))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^Next: /);
  for (const [k, v] of Object.entries(M41B_ZH))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^下一步：/);
  for (const [k, v] of Object.entries(M41B_DE))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^Als Nächstes: /);
});
