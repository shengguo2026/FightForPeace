import { ARENAS } from '@ffp/sim';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * Guo (M37d): a branch case read "m25.case.margin-folios", because the objective view builds
 * its label key from the case id and no catalogue test knew the ids. Every objective case and
 * protected unit of every arena has its name in English, Chinese and German (lesson AP6).
 */
test('every objective case and unit of every arena is named in all three languages', () => {
  const cats = [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
  const missing: string[] = [];
  for (const a of ARENAS) {
    const o = a.objectives;
    if (!o) continue;
    const keys = [
      ...(o.cases ?? []).map((c) => `m25.case.${c.id}`),
      ...(o.units ?? []).map((u) => `m25.unit.${u.id}`),
    ];
    for (const k of keys)
      cats.forEach((cat, i) => {
        if (!cat[k]) missing.push(`${a.id}: ${k} (${['en', 'zh', 'de'][i]})`);
      });
  }
  expect([...new Set(missing)]).toEqual([]);
});
