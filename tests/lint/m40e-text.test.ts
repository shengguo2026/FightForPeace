import { ARENAS, ENEMIES } from '../../packages/sim/src/index';
import { M40E_DE, M40E_EN, M40E_ZH } from '../../apps/game/src/text/strings.m40e';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40e: every hold, hint, warning, console, Han and Rhea line, event, guide line, the Lab rooms
 * and Rhea's name, phases and actions exist in English, Chinese and German; no line shows anyone
 * hurt, killed or healed, or names a key.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M40e key exists in all three languages', () => {
  const en = Object.keys(M40E_EN).sort();
  expect(Object.keys(M40E_ZH).sort()).toEqual(en);
  expect(Object.keys(M40E_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('the seven M40e Lab rooms and Rhea are named', () => {
  for (const r of [
    'command-floor',
    'withdrawal',
    'han-quick',
    'rhea',
    'rhea-baton',
    'rhea-last-order',
    'final',
  ]) {
    expect(
      ARENAS.some((a) => a.id === `lab-m40-${r}`),
      r,
    ).toBe(true);
    for (const cat of cats()) expect(cat[`arena.lab-m40-${r}.name`], r).toBeTruthy();
  }
  const kit = ENEMIES.find((k) => k.id === 'rhea')!;
  for (const cat of cats()) {
    expect(cat['enemy.rhea.name']).toBeTruthy();
    for (const a of kit.actions) expect(cat[`enemy.rhea.action.${a.id}`], a.id).toBeTruthy();
    for (const i of [0, 1, 2]) expect(cat[`enemy.rhea.phase.${i}`]).toBeTruthy();
  }
});

test('no M40e line shows anyone hurt, killed or healed, or names a key', () => {
  for (const cat of [M40E_EN, M40E_ZH, M40E_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
