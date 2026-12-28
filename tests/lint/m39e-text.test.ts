import {
  M39E_DE,
  M39E_EN,
  M39E_STAGE_DE,
  M39E_STAGE_ZH,
  M39E_ZH,
} from '../../apps/game/src/text/strings.m39e';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M39e: every briefing line, Ledger Report line, Guide card, exit call-out, Museum exhibit,
 * Chronicle entry, reward and data name of Stage 7 exists in English, Chinese and German. No
 * line shown before the clear names the Compact or its leaders (spec §25.4), none shows anyone
 * badly hurt, and none names a key (lesson AC3).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

/** Shown only after the clear (the Chronicle, the Three Ledgers exhibit). */
const AFTER_CLEAR = /^(m32c\.chron\.s7-|museum\.collection\.stage7-three-ledgers)/;

test('every M39e key exists in all three languages', () => {
  const en = Object.keys(M39E_EN).sort();
  expect(Object.keys(M39E_ZH).sort()).toEqual(en);
  expect(Object.keys(M39E_DE).sort()).toEqual(en);
  expect(Object.keys(M39E_STAGE_DE).sort()).toEqual(Object.keys(M39E_STAGE_ZH).sort());
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('no M39e line names the Compact before the clear, shows harm, or names a key', () => {
  for (const cat of [M39E_EN, M39E_ZH, M39E_DE, M39E_STAGE_DE, M39E_STAGE_ZH] as Record<
    string,
    string
  >[])
    for (const [k, v] of Object.entries(cat)) {
      if (!AFTER_CLEAR.test(k))
        expect(v, k).not.toMatch(
          /Compact|Meridian|Damon|Rhea|Han Weiming|契约|经纬|达蒙|瑞亚|韩维明|Pakt/,
        );
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|dead|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});

test('the Ledger Report names every grade cap and every exit reason', () => {
  for (const c of [
    'core',
    'core-two',
    'not-preserved',
    'disrupted',
    'extracted',
    'damaged',
    'damaged-two',
    'purge',
  ])
    expect(M39E_EN[`m39e.cap.stage7.${c}` as keyof typeof M39E_EN]).toBeTruthy();
  for (let i = 1; i <= 7; i++)
    expect(M39E_EN[`m39e.exit.${i}` as keyof typeof M39E_EN]).toBeTruthy();
});
