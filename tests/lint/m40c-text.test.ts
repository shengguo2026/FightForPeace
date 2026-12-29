import { ARENAS } from '../../packages/sim/src/index';
import { M40C_DE, M40C_EN, M40C_ZH } from '../../apps/game/src/text/strings.m40c';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40c: every hold, hint, warning, state, Lab room, enemy and pickup name of the Forum rooms exists
 * in English, Chinese and German; no line shows anyone hurt, killed or healed, or names a key.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M40c key exists in all three languages', () => {
  const en = Object.keys(M40C_EN).sort();
  expect(Object.keys(M40C_ZH).sort()).toEqual(en);
  expect(Object.keys(M40C_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('the six M40c Lab rooms are named', () => {
  const ids = ['archive', 'spine', 'recovery', 'accounts', 'damon', 'damon-quick'].map(
    (r) => `lab-m40-${r}`,
  );
  expect(ARENAS.filter((a) => ids.includes(a.id))).toHaveLength(6);
  for (const id of ids) for (const cat of cats()) expect(cat[`arena.${id}.name`], id).toBeTruthy();
});

test('no M40c line shows anyone hurt, killed or healed, or names a key', () => {
  for (const cat of [M40C_EN, M40C_ZH, M40C_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
