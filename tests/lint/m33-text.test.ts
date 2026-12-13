import { ARENAS } from '../../packages/sim/src/index';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M33a (Guo 2026-12-13): every word the Reedwater rooms put on screen exists in all three
 * languages. A hostile channel's label is built from its kind (`m25.channel.<kind>`), so a
 * new kind without its line showed the raw key over the Toll Enforcer.
 */
test('every hostile channel kind in an M33 room has its label in all three languages', () => {
  const base = baseCatalog();
  const kinds = new Set<string>();
  for (const a of ARENAS.filter((x) => x.id.startsWith('lab-m33-')))
    for (const c of a.objectives?.channels ?? []) kinds.add(c.kind);
  expect(kinds.size).toBeGreaterThan(0);
  for (const k of kinds) {
    // The working line, and the spot's own words before and after (Guo 2026-12-13: "Done").
    for (const key of ['', '.wait', '.done', '.closed'].map((x) => `m25.channel.${k}${x}`)) {
      expect(base[key], key).toBeTruthy();
      for (const l of ['zh-CN', 'de'] as const)
        expect(CATALOGS[l]![key], `${l} ${key}`).toBeTruthy();
    }
  }
});

test('the emergency gate says what it is and what to do, in all three languages', () => {
  for (const key of ['m33.gate.spot', 'm33.gate.hint', 'm33.gate.stop'])
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[key], key).toBeTruthy();
});
