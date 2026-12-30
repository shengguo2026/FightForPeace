import {
  M40F_DE,
  M40F_EN,
  M40F_STAGE_DE,
  M40F_STAGE_ZH,
  M40F_ZH,
} from '../../apps/game/src/text/strings.m40f';
import { CATALOGS, baseCatalog, dataCatalog } from '../../apps/game/src/text/i18n';

/**
 * M40f: every briefing line, Intervention Report line, Guide card, review recap, Campaign
 * Completed and credits line, Museum exhibit, Chronicle entry, reward and data name of Stage 8
 * exists in English, Chinese and German. None shows anyone badly hurt and none names a key
 * (lesson AC3). Stage 8 has no spoiler rule (spec §27.5): the Compact and its leaders are known
 * after Stage 7.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M40f key exists in all three languages', () => {
  const en = Object.keys(M40F_EN).sort();
  expect(Object.keys(M40F_ZH).sort()).toEqual(en);
  expect(Object.keys(M40F_DE).sort()).toEqual(en);
  expect(Object.keys(M40F_STAGE_DE).sort()).toEqual(Object.keys(M40F_STAGE_ZH).sort());
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every Stage 8 data name has a Chinese and a German line', () => {
  const data = Object.keys(dataCatalog()).filter((k) => /^arena\.s8-|^stage\.stage8\./.test(k));
  expect(data.length).toBeGreaterThan(40);
  for (const k of data) {
    expect(CATALOGS['zh-CN']![k], k).toBeTruthy();
    expect(CATALOGS.de![k], k).toBeTruthy();
  }
});

test('no M40f line shows harm or names a key', () => {
  for (const cat of [M40F_EN, M40F_ZH, M40F_DE, M40F_STAGE_DE, M40F_STAGE_ZH] as Record<
    string,
    string
  >[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|dead|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});

test('the Intervention Report names every grade cap, exit reason and Kael answer', () => {
  for (const c of [
    'delayed',
    'assisted',
    'reconstructed',
    'essential',
    'damaged',
    'damaged-two',
    'custody',
  ])
    expect(M40F_EN[`m40f.cap.stage8.${c}` as keyof typeof M40F_EN]).toBeTruthy();
  expect(M40F_EN['m40f.exit.1']).toBeTruthy();
  for (const a of ['meet-now', 'meet-later', 'not-yet'])
    expect(M40F_EN[`m32c.chron.s8-kael-${a}` as keyof typeof M40F_EN]).toBeTruthy();
});
