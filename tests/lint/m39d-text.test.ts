import { M39D_DE, M39D_EN, M39D_ZH } from '../../apps/game/src/text/strings.m39d';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M39d: every key exists in English, Chinese and German; only what is shown after the
 * authentication (the `.named` keys, the reveal and Tomas's statement) names the Compact or the
 * steering circle (spec §25.4); no line shows anyone hurt or names a key.
 */
const all = [M39D_EN, M39D_ZH, M39D_DE] as Record<string, string>[];

test('every M39d key exists in all three languages', () => {
  const en = Object.keys(M39D_EN).sort();
  expect(Object.keys(M39D_ZH).sort()).toEqual(en);
  expect(Object.keys(M39D_DE).sort()).toEqual(en);
  for (const k of en)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
});

test('only the reveal, the named keys and the statement name the Compact or the circle', () => {
  const after = (k: string) =>
    k.endsWith('.named') || k.startsWith('m39d.reveal.') || k.startsWith('m39d.statement.');
  const spoiler =
    /\b(Compact|Pakt|Pakts|Han|Rhea|Damon|Kess|Calder|Weiming)\b|契约|韩|瑞亚|达蒙|经纬契约/;
  for (const cat of all)
    for (const [k, v] of Object.entries(cat)) if (!after(k)) expect(v, k).not.toMatch(spoiler);
});

test('Tomas states every admission of spec §12, in nine lines', () => {
  const lines = Object.keys(M39D_EN).filter((k) => /^m39d\.statement\.\d$/.test(k));
  expect(lines).toHaveLength(9);
  const text = lines.map((k) => M39D_EN[k as keyof typeof M39D_EN]).join(' ');
  for (const w of [
    'raids',
    'Marek',
    'Garran',
    'Kael',
    'kidnapping',
    'ransom',
    'Xu Lian',
    'revenge',
    'annex',
    'restitution',
    'child',
  ])
    expect(text).toContain(w);
});

test('no M39d line shows anyone hurt, heals anyone or names a key', () => {
  for (const cat of all)
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|dying|dead|heal|healing|Blut|Wunde|sterbend|heilen)\b|血|伤口|垂死|治疗/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
