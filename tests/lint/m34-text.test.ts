import {
  MEDICINE_ROAD_MUSIC,
  MR_BRIEF_PLACES,
  MR_HEROES,
  MR_LUO_DEMAND,
  MR_ROAD_REACHES_THEM,
  beforeTheLongRoad,
  type CinematicDef,
} from '../../packages/platform/src/index';
import { M34_DE, M34_EN, M34_ZH } from '../../apps/game/src/text/strings.m34';
import { CATALOGS, baseCatalog } from '../../apps/game/src/text/i18n';

/**
 * M34a (plan decision 10): every *Medicine Road* name, subtitle, speaker, cue title and
 * briefing label exists in English, Chinese and German; no line describes a patient as ill or
 * hurt (§32.5); no caption names a key (lesson AC3; the shared prompt-text lint also runs).
 */
const lines = (c: CinematicDef) =>
  c.shots.flatMap((s) => ('motif' in s ? [] : s.cues.flatMap((q) => [q.text, q.speaker ?? ''])));

test('every M34 key exists in all three languages', () => {
  const en = Object.keys(M34_EN).sort();
  expect(Object.keys(M34_ZH).sort()).toEqual(en);
  expect(Object.keys(M34_DE).sort()).toEqual(en);
  for (const k of en)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
});

test('every subtitle, speaker, cue title and briefing label is written', () => {
  const keys = new Set<string>([
    ...lines(beforeTheLongRoad()),
    ...MR_HEROES.flatMap((h) => lines(beforeTheLongRoad([h]))),
    ...lines(MR_ROAD_REACHES_THEM),
    ...lines(MR_LUO_DEMAND),
    ...MEDICINE_ROAD_MUSIC.map((c) => c.title!),
    ...MR_BRIEF_PLACES.map((p) => `mr.place.${p.id}`),
    ...['medicine', 'diagnostic', 'supply'].map((c) => `mr.case.${c}`),
  ]);
  keys.delete('');
  for (const k of keys)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
  expect(CATALOGS['zh-CN']!['enemy.roadbuilder.name']).toBe('设卡手');
  expect(CATALOGS.de!['enemy.roadbuilder.name']).toBe('Sperrenbauer');
});

test('no Medicine Road line shows anyone ill or hurt, or names a key', () => {
  for (const cat of [M34_EN, M34_ZH, M34_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});

test('M34b: every Lab room, hold, channel spot, drive state and Ledger word is written', async () => {
  const { ARENAS, HoldKind } = await import('../../packages/sim/src/index');
  const { M34B_DE, M34B_EN, M34B_ZH } = await import('../../apps/game/src/text/strings.m34b');
  const en = Object.keys(M34B_EN).sort();
  expect(Object.keys(M34B_ZH).sort()).toEqual(en);
  expect(Object.keys(M34B_DE).sort()).toEqual(en);
  const kinds: Record<string, number> = {
    clear: HoldKind.Clear,
    lights: HoldKind.Lights,
    beacon: HoldKind.Beacon,
    deliver: HoldKind.Deliver,
  };
  const keys = new Set<string>(['m34.hold.fallback', 'm34.hold.rack', 'm34.carry']);
  for (const a of ARENAS.filter((x) => x.id.startsWith('lab-m34-'))) {
    keys.add(`arena.${a.id}.name`);
    if (a.convoy?.repairs.length)
      keys.add(`m34.hold.${HoldKind.Repair}`).add(`m34.hint.${HoldKind.Repair}`);
    for (const r of a.convoy?.repairs ?? []) keys.add(`m34.repair.${r.id}`);
    for (const h of a.holds ?? [])
      keys.add(`m34.hold.${kinds[h.kind]}`).add(`m34.hint.${kinds[h.kind]}`);
    for (const c of a.objectives?.channels ?? [])
      for (const s of ['', '.wait', '.done', '.closed']) keys.add(`m25.channel.${c.kind}${s}`);
  }
  for (const d of [0, 1, 2, 3]) keys.add(`m34.drive.${d}`);
  for (const k of keys)
    for (const cat of [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!])
      expect(cat[k], k).toBeTruthy();
  for (const cat of [M34B_EN, M34B_ZH, M34B_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});

test('M34c: every road-gang and Luo Jian word is written in all three languages', async () => {
  const { ARENAS, ENEMIES } = await import('../../packages/sim/src/index');
  const { M34C_DE, M34C_EN, M34C_ZH } = await import('../../apps/game/src/text/strings.m34c');
  const cats = [baseCatalog(), CATALOGS['zh-CN']!, CATALOGS.de!];
  for (const k of Object.keys(M34C_EN)) for (const cat of cats) expect(cat[k], k).toBeTruthy();
  for (const a of ARENAS.filter((x) => x.id.startsWith('lab-m34-')))
    for (const cat of cats) expect(cat[`arena.${a.id}.name`], a.id).toBeTruthy();
  // English names and moves fall back to the data; Chinese and German need every one.
  const roles = ['roadbuilder', 'harrier', 'casesnatch', 'ridgelook', 'towchain', 'gangdisp'];
  const kits = ENEMIES.filter(
    (k) => roles.includes(k.art ?? k.id) || k.id === 'luojian' || k.id === 'mr-denghao',
  );
  expect(kits.length).toBe(13);
  for (const cat of cats.slice(1)) {
    for (const k of kits) {
      expect(cat[`enemy.${k.id}.name`], k.id).toBeTruthy();
      for (const a of k.actions)
        expect(cat[`enemy.${k.id}.action.${a.id}`], `${k.id} ${a.id}`).toBeTruthy();
    }
    for (const p of [0, 1, 2]) expect(cat[`enemy.luojian.phase.${p}`]).toBeTruthy();
    expect(cat['weapon.luo-baton.name']).toBeTruthy();
  }
  for (const cat of [M34C_EN, M34C_ZH, M34C_DE] as Record<string, string>[])
    for (const [k, v] of Object.entries(cat)) {
      expect(v, k).not.toMatch(/blood|bleed|wound|dying|血|伤口|垂死|Blut|Wunde|sterbend/i);
      expect(v, k).not.toMatch(/\b(Space|Enter|Shift|Esc|Escape)\b|\bpress\b/i);
    }
});
