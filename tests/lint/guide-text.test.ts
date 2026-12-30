import { GuideStep } from '../../packages/sim/src/stage/guide';
import { GUIDE_DE, GUIDE_EN, GUIDE_ZH } from '../../apps/game/src/text/strings.guide';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * Playtest M40d: the Stages 1 to 6 guide line has a text for every step in English, Chinese
 * and German; it names the Grab action as the controls bar does in each language (Grab, 擒拿,
 * Packen), never a key, and shows no one hurt, killed or healed.
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every guide step has its line in all three languages', () => {
  const en = Object.keys(GUIDE_EN).sort();
  expect(Object.keys(GUIDE_ZH).sort()).toEqual(en);
  expect(Object.keys(GUIDE_DE).sort()).toEqual(en);
  expect(en).toEqual(
    Object.values(GuideStep)
      .map((n) => `guide.next.${n}`)
      .sort(),
  );
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('the guide names Grab as the controls bar does, and no key', () => {
  const grab: [Record<string, string>, RegExp, RegExp][] = [
    [GUIDE_EN, /Grab/, /Interact/],
    [GUIDE_ZH, /擒拿/, /抓取/],
    [GUIDE_DE, /Packen/, /Greifen/],
  ];
  for (const [cat, name, wrong] of grab)
    for (const [k, v] of Object.entries(cat)) {
      if (/Grab/.test(GUIDE_EN[k as keyof typeof GUIDE_EN])) expect(v, k).toMatch(name);
      expect(v, k).not.toMatch(wrong);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
      expect(v, k).not.toMatch(
        /\b(blood|bleed|wound|wounded|dying|dead|death|kill|killed|heal|healing|Blut|Wunde|sterbend|tot|Tod|töten|heilen)\b|血|伤口|垂死|死亡|杀|治疗/i,
      );
    }
});

test('the Stage 7 and Stage 8 guide lines name Grab as the controls bar does too', () => {
  for (const [cat, wrong] of [
    [CATALOGS['zh-CN']!, /抓取/],
    [CATALOGS.de!, /Greifen/],
  ] as const)
    for (const [k, v] of Object.entries(cat))
      if (/^m(39|40)\w*\.next\./.test(k)) expect(v, k).not.toMatch(wrong);
});
