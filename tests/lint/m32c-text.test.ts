import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { MUSEUM, STAGE5_MUSIC, stage5Lines } from '../../packages/platform/src/index';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M32c (Stage 5 §17, §24.5, plan decisions 4 and 9): every Stage 5 subtitle, speaker and cue
 * title is written in English, Chinese and German; no Stage 5 text names the modern sponsor;
 * Qiao Lan's death and Liang Zhen's wound are never described; every collection piece has its
 * picture.
 */
const STAGE5 =
  /^(s5\.|m32c\.(?!chron\.s7-)|guide\.bell\.|epilogue\.stage5|dossier\.(page|fact|theory)\.(road-cutter|mountain-depot|old-pattern)|museum\..*(stage5|s5-|warning-bell|trade-ledger|qiao-mallet|warning-catch|young-sheng-guo|liang-zhen|rovan))/;

test('every Stage 5 line, speaker and cue title is translated', () => {
  const base = baseCatalog();
  const keys = new Set<string>();
  for (const l of stage5Lines()) keys.add(l.text).add(l.speaker);
  for (const c of STAGE5_MUSIC) keys.add(c.title!);
  for (const k of keys) {
    expect(base[k], k).toBeTruthy();
    for (const l of ['zh-CN', 'de'] as const) expect(CATALOGS[l]![k], `${l} ${k}`).toBeTruthy();
  }
  expect(CATALOGS['zh-CN']!['guide.bell.title']).toBe('应钟而行');
  expect(CATALOGS.de!['guide.bell.title']).toBe('Dem Ruf der Glocke folgen');
});

test('every new Stage 5 key exists in all three languages', () => {
  const base = baseCatalog();
  for (const k of Object.keys(base).filter((x) => STAGE5.test(x)))
    for (const l of ['zh-CN', 'de'] as const) expect(CATALOGS[l]![k], `${l} ${k}`).toBeTruthy();
});

test('no Stage 5 text names the sponsor or describes the death or the wound', () => {
  for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
    for (const [k, v] of Object.entries(cat))
      if (STAGE5.test(k)) {
        expect(v, k).not.toMatch(/Compact|盟约|Pakt|sponsor|赞助|Geldgeber/i);
        expect(v, k).not.toMatch(/blood|bleed|wound|corpse|血|尸|伤口|Blut|Wunde|Leiche/i);
      }
});

test('every Stage 5 collection piece has its picture', () => {
  for (const m of MUSEUM.filter((x) => x.stage === 'stage5' && x.section === 'collection'))
    expect(
      existsSync(join(__dirname, `../../apps/game/public/art/shell/artifact-${m.asset}.webp`)),
      m.id,
    ).toBe(true);
});
