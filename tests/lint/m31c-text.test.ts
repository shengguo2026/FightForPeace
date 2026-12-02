import { STAGE4_MUSIC, stage4Lines } from '../../packages/platform/src/index';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M31c (Stage 4 §17.1, §24.5): every Stage 4 subtitle, speaker and cue title is written in
 * English, Chinese and German, and no Stage 4 text names the Compact.
 */
test('every Stage 4 line, speaker and cue title is translated', () => {
  const base = baseCatalog();
  const keys = new Set<string>();
  for (const l of stage4Lines()) keys.add(l.text).add(l.speaker);
  for (const c of STAGE4_MUSIC) keys.add(c.title!);
  for (const k of keys) {
    expect(base[k], k).toBeTruthy();
    for (const l of ['zh-CN', 'de'] as const) expect(CATALOGS[l]![k], `${l} ${k}`).toBeTruthy();
  }
  expect(CATALOGS['zh-CN']!['guide.chain.title']).toBe('守护证据链');
  expect(CATALOGS.de!['guide.chain.title']).toBe('Schützt die Beweiskette');
});

test('no Stage 4 text names the Compact', () => {
  const stage4 =
    /^(s4\.|m31b\.|m31c\.|epilogue\.stage4|dossier\.(page\.broker|fact\.broker|fact\.altered|theory\.brokered)|museum\..*(stage4|s4-|four-seals|road-guardian|convoy-recorder))/;
  for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
    for (const [k, v] of Object.entries(cat))
      if (stage4.test(k)) expect(v, k).not.toMatch(/Compact|盟约|Pakt/);
});
