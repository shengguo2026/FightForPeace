import { M36E_DE, M36E_EN, M36E_ZH } from '../../apps/game/src/text/strings.m36e';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M36e: every briefing line, results line, Guide card, Museum exhibit, Chronicle entry,
 * reward and data name of Stage 6 exists in English, Chinese and German; no line names the
 * organization behind the order, shows anyone badly hurt, or names a key (Stage 6 spec §26:
 * no exhibit names the Compact or its leaders before Stage 7).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M36e key exists in all three languages', () => {
  const en = Object.keys(M36E_EN).sort();
  expect(Object.keys(M36E_ZH).sort()).toEqual(en);
  expect(Object.keys(M36E_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('no M36e line names the organization, shows anyone badly hurt, or names a key', () => {
  for (const cat of [M36E_EN, M36E_ZH, M36E_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/Compact(?! Lifter)|Meridian|Damon|盟约|子午|Kompakt/);
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|dead|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});

test('the Abandoned Instrument has its six fields and three source classes', () => {
  for (const f of ['header', 'cutouts', 'subsidy', 'seizure', 'extraction', 'testimony'])
    expect(M36E_EN[`m36e.instrument.${f}.label` as keyof typeof M36E_EN]).toBeTruthy();
  for (const c of ['confirmed', 'corroborated', 'unresolved'])
    expect(M36E_EN[`m36e.source.${c}` as keyof typeof M36E_EN]).toBeTruthy();
});
