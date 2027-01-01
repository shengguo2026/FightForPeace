import { M41D_DE, M41D_EN, M41D_ZH } from '../../apps/game/src/text/strings.m41d';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';
import { ACHIEVEMENTS } from '../../packages/platform/src/index';

/**
 * M41d: every Random Operations records and sharing line (saves, the code and file with their
 * reasons, the missing-content report, variants, rewards, the Scoreboard, the four achievements,
 * the Guide card and the Wi-Fi lobby) exists in English, Chinese and German. None shows anyone
 * hurt, none names a key (lesson AC3), and no missing-content line names an enemy, a place or a
 * target: only a stage number or a mission the Hub already shows (§19.4).
 */
const cats = () => [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];

test('every M41d key exists in all three languages', () => {
  const en = Object.keys(M41D_EN).sort();
  expect(Object.keys(M41D_ZH).sort()).toEqual(en);
  expect(Object.keys(M41D_DE).sort()).toEqual(en);
  for (const k of en) for (const cat of cats()) expect(cat[k], k).toBeTruthy();
});

test('every code and file error, Wi-Fi block and reward line has its text', () => {
  for (const e of ['length', 'characters', 'checksum', 'values', 'none'])
    expect(M41D_EN).toHaveProperty(`opsd.code.error.${e}`);
  for (const e of ['size', 'json', 'format', 'schema', 'checksum', 'manifest', 'invalid'])
    expect(M41D_EN).toHaveProperty(`opsd.file.error.${e}`);
  for (const e of ['version', 'manifest', 'content'])
    expect(M41D_EN).toHaveProperty(`opsd.net.block.${e}`);
  for (const e of ['completion', 'firstClear', 'rank', 'mastery', 'achievement'])
    expect(M41D_EN).toHaveProperty(`opsd.rewards.${e}`);
  const ops = ACHIEVEMENTS.filter((a) => a.group === 'operations');
  expect(ops.map((a) => a.id)).toEqual([
    'ach.ops.line-held',
    'ach.ops.help-arrived',
    'ach.ops.seasoned',
    'ach.ops.shared-duty',
  ]);
  for (const a of ops) for (const cat of cats()) expect(cat[`${a.id}.name`], a.id).toBeTruthy();
});

test('no M41d line shows harm or names a key; missing-content lines name no content', () => {
  for (const cat of [M41D_EN, M41D_ZH, M41D_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(
        /blood|bleed|wound|dying|dead|kill|血|伤口|垂死|杀|Blut|Wunde|sterbend|töten/i,
      );
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape|Ctrl)\b|\bpress\b/i);
    }
  for (const cat of [M41D_EN, M41D_ZH, M41D_DE] as Record<string, string>[]) {
    expect(cat['opsd.missing.stage']).toMatch(/\{n\}/);
    expect(cat['opsd.missing.mission']).toMatch(/\{name\}/);
    for (const k of ['opsd.missing.stage', 'opsd.missing.mission'])
      expect(cat[k]!.replace(/\{[a-z]+\}/g, '')).not.toMatch(/\{/);
  }
});
