import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARENAS, ENEMIES, WEAPONS } from '../../packages/sim/src/index';
import { SpritePicker } from '../../packages/platform/src/assets/sprites';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M37b *The Vanishing Survey* art (plan "Art"; lessons W2, A2, B2): the Tripod, its walk, the
 * Pry Bar, its walk and the inspection sheet for all eleven looks at their outfit idle's scale
 * (refitted only beyond 3 %), the Decoy Carrier's six sheets at its idle's scale, the one case
 * sheet with every candidate, its wear and the Bay, the tools and the provisions; every file
 * exists and names its source.
 */
type Sheet = { scale?: number; cells: ({ y0: number; foot: number } | null)[] };
type Entry = { url: string; sheet?: Sheet; provenance?: { source: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);

const LOOKS = [
  'hero.mountain.s3.sheet',
  'hero.mountain.sheet',
  'hero.river.s3.sheet',
  'hero.river.sheet',
  'hero.wind.s3.sheet',
  'hero.wind.sheet',
  'hero.fire.s3.sheet',
  'hero.fire.sheet',
  'hero.lin-lan.sheet',
  'hero.young-sheng-guo.sheet',
  'hero.liang-zhen.sheet',
];
const SHEETS: [string, number][] = [
  ['tripod', 1],
  ['tripod-walk', 0],
  ['prybar', 1],
  ['prybar-walk', 0],
  ['inspect', 4],
];
const drawn = (e: Entry, cell: number) => {
  const c = e.sheet!.cells[cell]!;
  return (c.foot - c.y0) * (e.sheet!.scale ?? 1);
};

describe('M37b hero tool sheets (eleven looks)', () => {
  test.each(LOOKS)('%s: five sheets, upright cells within 4 % of the idle', (look) => {
    const idle = drawn(assets[`${look}.idle`]!, 0);
    for (const [key, cell] of SHEETS) {
      const e = assets[`${look}.${key}`];
      expect(e, `${look}.${key}`).toBeDefined();
      expect(existsSync(pub(e!.url)), e!.url).toBe(true);
      expect(e!.provenance?.source).toMatch(/^heroes\//);
      expect(Math.abs(drawn(e!, cell) / idle - 1), `${look}.${key}`).toBeLessThanOrEqual(0.04);
    }
  });

  test('the approved redraws are the ones used', () => {
    expect(assets['hero.mountain.s3.sheet.tripod']!.provenance!.source).toMatch(/TRIPOD_v2/);
    expect(assets['hero.mountain.sheet.tripod']!.provenance!.source).toMatch(/BASE-TRIPOD_v2/);
    expect(assets['hero.mountain.sheet.inspect']!.provenance!.source).toMatch(/BASE-INSPECT_v2/);
    expect(assets['hero.river.s3.sheet.inspect']!.provenance!.source).toMatch(/RIV-INSPECT_v2/);
    expect(assets['hero.river.sheet.tripod']!.provenance!.source).toMatch(/BASE-TRIPOD_v2/);
  });
});

describe('M37b Decoy Carrier and props', () => {
  test('the Decoy Carrier: six sheets at the idle scale, upright walks within 3 %', () => {
    const idle = assets['enemy.decoycarrier.sheet.idle']!;
    for (const k of ['carry', 'carry-walk', 'long-walk', 'hit', 'walk', 'flee']) {
      const e = assets[`enemy.decoycarrier.sheet.${k}`];
      expect(e, k).toBeDefined();
      expect(existsSync(pub(e!.url))).toBe(true);
      expect(e!.sheet!.scale).toBe(idle.sheet!.scale);
    }
    for (const [k, cell] of [
      ['carry', 2],
      ['walk', 0],
      ['carry-walk', 0],
    ] as const)
      expect(
        Math.abs(drawn(assets[`enemy.decoycarrier.sheet.${k}`]!, cell) / drawn(idle, 0) - 1),
      ).toBeLessThanOrEqual(0.03);
  });

  test('the five case sheets hold every candidate, its wear, the tag and the Bay', () => {
    for (const k of [
      'prop.vs-cases',
      'prop.vs-wear-a',
      'prop.vs-wear-b',
      'prop.vs-decoys-a',
      'prop.vs-decoys-b',
    ]) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(
        e.sheet!.cells.every((c) => c !== null),
        k,
      ).toBe(true);
      expect(e.sheet!.scale, k).toBe(1);
    }
    for (const k of ['prop.vs-tools', 'prop.vs-food', 'prop.vs-yard'])
      expect(existsSync(pub(assets[k]!.url)), k).toBe(true);
  });

  test('every M37b weapon on the floor has a picture; the Decoy Carrier has its kit', () => {
    const picker = new SpritePicker({
      sheet: (id: string) => (assets[id]?.sheet ? (assets[id] as never) : undefined),
    } as never);
    for (const id of [
      'surveyor-tripod',
      'salvage-pry-bar',
      'terrace-vegetable-bun',
      'mineral-barley-tea',
      'dried-fruit-seed-bar',
      'survey-crew-lunchbox',
    ]) {
      const def = WEAPONS.findIndex((w) => w.id === id);
      expect(def, id).toBeGreaterThanOrEqual(0);
      const pick = picker.item(
        { def, state: 0, integrity: WEAPONS[def]!.integrity?.max ?? 100, ammo: 0 } as never,
        0,
      );
      expect(pick?.sheet, id).toMatch(/^prop\.vs-/);
    }
    expect(ENEMIES.some((k) => k.id === 'decoycarrier')).toBe(true);
    expect(ARENAS.filter((a) => a.id.startsWith('lab-m37-')).length).toBeGreaterThanOrEqual(6);
  });
});
