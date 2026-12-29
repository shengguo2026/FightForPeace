import { ARENAS, CORRIDORS, ENEMIES } from '../../packages/sim/src/index';
import { M40D_DE, M40D_EN, M40D_ZH } from '../../apps/game/src/text/strings.m40d';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40d: every hold, hint, warning, platform, seal, link, escort, event, guide and Hub line, the
 * Lab rooms, the Hub corridors and the seven Compact roles exist in English, Chinese and German;
 * no line shows anyone hurt, killed or healed, or names a key.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M40d key exists in all three languages', () => {
  const en = Object.keys(M40D_EN).sort();
  expect(Object.keys(M40D_ZH).sort()).toEqual(en);
  expect(Object.keys(M40D_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('the eight M40d Lab rooms and three Hub corridors are named', () => {
  const ids = [
    'roles',
    'link',
    'formations',
    'command-line',
    'route',
    'seals',
    'escort',
    'neutral',
  ];
  for (const r of ids) {
    expect(
      ARENAS.some((a) => a.id === `lab-m40-${r}`),
      r,
    ).toBe(true);
    for (const cat of cats()) expect(cat[`arena.lab-m40-${r}.name`], r).toBeTruthy();
  }
  for (const id of ['pursuit-s8', 'pursuit-s8-disrupted', 'pursuit-s8-forced']) {
    expect(
      CORRIDORS.some((c) => c.id === id),
      id,
    ).toBe(true);
    for (const cat of cats()) {
      expect(cat[`corridor.${id}.name`], id).toBeTruthy();
      expect(cat[`corridor.${id}.goal`], id).toBeTruthy();
    }
  }
});

test('the seven Compact roles and every action of theirs are named', () => {
  for (const id of [
    'formguard',
    'batonint',
    'shieldctl',
    'sysjammer',
    'vectorlt',
    'cmdanchor',
    'cmdstriker',
  ]) {
    const kit = ENEMIES.find((k) => k.id === id)!;
    expect(kit, id).toBeTruthy();
    for (const cat of cats()) {
      expect(cat[`enemy.${id}.name`], id).toBeTruthy();
      for (const a of kit.actions) expect(cat[`enemy.${id}.action.${a.id}`], a.id).toBeTruthy();
    }
  }
});

test('no M40d line shows anyone hurt, killed or healed, or names a key', () => {
  for (const cat of [M40D_EN, M40D_ZH, M40D_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
