import { M41_DE, M41_EN, M41_ZH } from '../../apps/game/src/text/strings.m41';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';
import { OPS_DATA } from '@ffp/sim';
import { OPERATIONS_MUSIC } from '../../packages/platform/src/media/operations';
import { OPERATIONS_SFX } from '../../packages/platform/src/media/codedSfx';

/**
 * M41a: every board, briefing, guide, arena, target, condition, cue and caption line of Random
 * Operations exists in English, Chinese and German. None shows anyone hurt, none names a key
 * (lesson AC3), every guide line starts with the next step (lesson AZ5b), and no arena name
 * carries a person's name or a story secret (§19.1).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M41a key exists in all three languages', () => {
  const en = Object.keys(M41_EN).sort();
  expect(Object.keys(M41_ZH).sort()).toEqual(en);
  expect(Object.keys(M41_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every arena, target, cue title and sound has its line', () => {
  for (const a of OPS_DATA.arenas) expect(M41_EN).toHaveProperty(`ops.arena.${a.id.slice(10)}`);
  for (const t of OPS_DATA.targets) expect(M41_EN).toHaveProperty(`ops.target.${t.id.slice(11)}`);
  for (const c of OPERATIONS_MUSIC) expect(M41_EN).toHaveProperty(c.title);
  for (const s of OPERATIONS_SFX) expect(M41_EN).toHaveProperty(`ops.caption.${s.id.slice(8)}`);
});

test('no M41a line shows harm or names a key; guide lines name the next step', () => {
  for (const cat of [M41_EN, M41_ZH, M41_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /blood|bleed|wound|dying|dead|kill|血|伤口|垂死|杀|Blut|Wunde|sterbend|töten/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
  for (const [k, v] of Object.entries(M41_EN))
    if (k.startsWith('ops.guide.')) expect(v, k).toMatch(/^Next: /);
  for (const [k, v] of Object.entries(M41_ZH))
    if (k.startsWith('ops.guide.')) expect(v, k).toMatch(/^下一步：/);
  for (const [k, v] of Object.entries(M41_DE))
    if (k.startsWith('ops.guide.')) expect(v, k).toMatch(/^Als Nächstes: /);
});

test('arena names carry no person and no story boss', () => {
  const names = Object.entries(M41_EN).filter(([k]) => k.startsWith('ops.arena.'));
  expect(names).toHaveLength(21);
  for (const [k, v] of names)
    expect(v, k).not.toMatch(
      /Marek|Garran|Kael|Cassian|Luo Jian|Brandt|Ivo|Ren Qiao|Silas|Rhea|Damon|Han Weiming/,
    );
});
