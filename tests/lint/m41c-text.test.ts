import { M41C_DE, M41C_EN, M41C_ZH } from '../../apps/game/src/text/strings.m41c';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';
import { GuardGuideStep, OPS_DATA } from '@ffp/sim';

/**
 * M41c: every *Safeguard* line (phases, the extraction, the target's conditions, the warned
 * channel, stabilization, the responders, the guide lines and the result) exists in English,
 * Chinese and German. None shows anyone hurt, none names a key (lesson AC3), and every guide line
 * starts with the next step (lesson AZ5b).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M41c key exists in all three languages', () => {
  const en = Object.keys(M41C_EN).sort();
  expect(Object.keys(M41C_ZH).sort()).toEqual(en);
  expect(Object.keys(M41C_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every guide step, condition band and target has its line', () => {
  for (const step of Object.values(GuardGuideStep))
    expect(M41C_EN).toHaveProperty(`guide.next.${step}`);
  for (const kind of ['person', 'object'])
    for (const b of [0, 1, 2, 3]) expect(M41C_EN).toHaveProperty(`ops.band.${kind}.${b}`);
  for (const t of OPS_DATA.targets)
    for (const cat of cats())
      expect(cat[`ops.target.${t.id.replace(/^ops-target\./, '')}`], t.id).toBeTruthy();
});

test('no M41c line shows harm or names a key; guide lines name the next step', () => {
  for (const cat of [M41C_EN, M41C_ZH, M41C_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /blood|bleed|wound|dying|dead|kill|血|伤口|垂死|杀|Blut|Wunde|sterbend|töten/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
  for (const [k, v] of Object.entries(M41C_EN))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^Next: /);
  for (const [k, v] of Object.entries(M41C_ZH))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^下一步：/);
  for (const [k, v] of Object.entries(M41C_DE))
    if (k.startsWith('guide.next.')) expect(v, k).toMatch(/^Als Nächstes: /);
});
