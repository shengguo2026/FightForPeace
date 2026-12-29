import { ARENAS, ENEMIES } from '../../packages/sim/src/index';
import { WEAPONS } from '../../packages/sim/src/combat/armory';
import { M40B_DE, M40B_EN, M40B_ZH } from '../../apps/game/src/text/strings.m40b';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40b: every hold, hint, warning, state, Lab room, enemy and pickup name of the Forum rooms exists
 * in English, Chinese and German; no line shows anyone hurt, killed or healed, or names a key.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M40b key exists in all three languages', () => {
  const en = Object.keys(M40B_EN).sort();
  expect(Object.keys(M40B_ZH).sort()).toEqual(en);
  expect(Object.keys(M40B_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('the M40 Lab rooms, the stand-in crews and the pickups are named', () => {
  const keys = [
    ...ARENAS.filter((a) => a.id.startsWith('lab-m40-')).map((a) => `arena.${a.id}.name`),
    ...['formguard', 'batonint', 'sysjammer'].map((id) => `enemy.${id}.name`),
    ...[
      'response-staff',
      'employee-meal-pack',
      'hydration-pouch',
      'energy-chew',
      'coordination-meal',
    ].map((id) => `weapon.${id}.name`),
  ];
  expect(ENEMIES.filter((e) => ['formguard', 'batonint', 'sysjammer'].includes(e.id))).toHaveLength(
    3,
  );
  expect(WEAPONS.filter((w) => w.id === 'response-staff')).toHaveLength(1);
  for (const k of keys) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('no M40b line shows anyone hurt, killed or healed, or names a key', () => {
  for (const cat of [M40B_EN, M40B_ZH, M40B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
