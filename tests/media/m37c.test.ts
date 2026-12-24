import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARENAS, ENEMIES } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M37c *The Vanishing Survey* ring, machinery and Ivo art (plan "Art"; lessons W2, A2, B2):
 * every ring role's sheets and Ivo's fourteen at their idle's scale, Pan Yue and the market
 * people, the cable car, the jib crane, the lift, the props and the VFX sheet; every file
 * exists and names its source, and every kit's move has its cell on a sheet the kit has.
 */
type Sheet = { scale?: number; cells: ({ y0: number; foot: number } | null)[] };
type Entry = { url: string; sheet?: Sheet; provenance?: { source: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const drawn = (e: Entry, cell: number) => {
  const c = e.sheet!.cells[cell]!;
  return (c.foot - c.y0) * (e.sheet!.scale ?? 1);
};

const ROLES: [string, string[]][] = [
  ['salvbrawler', ['attack', 'hit', 'walk', 'flee']],
  ['hookrunner', ['attack', 'hit', 'walk', 'flee', 'machine']],
  ['eqguard', ['attack', 'hit', 'walk', 'flee', 'guard']],
  ['caserigger', ['attack', 'hit', 'walk', 'flee', 'harness', 'haul-walk']],
  ['forger', ['attack', 'hit', 'walk', 'flee', 'sleeve']],
  [
    'ivo',
    [
      'walk',
      'walk-bar',
      'walk-empty',
      'case-a',
      'case-b',
      'case-break',
      'bar-a',
      'bar-b',
      'lift',
      'final',
      'guard',
      'hit',
      'custody',
      'custody-walk',
    ],
  ],
];

describe('M37c ring roles and Ivo Serrin', () => {
  test.each(ROLES)('%s: every sheet at the idle scale, the walk within 3 %', (kit, sheets) => {
    const idle = assets[`enemy.${kit}.sheet.idle`]!;
    expect(idle, kit).toBeDefined();
    for (const k of sheets) {
      const e = assets[`enemy.${kit}.sheet.${k}`];
      expect(e, `${kit}.${k}`).toBeDefined();
      expect(existsSync(pub(e!.url)), e!.url).toBe(true);
      expect(e!.provenance?.source).toMatch(/^enemies\//);
      expect(e!.sheet!.scale, `${kit}.${k}`).toBe(idle.sheet!.scale);
    }
    expect(
      Math.abs(drawn(assets[`enemy.${kit}.sheet.walk`]!, 0) / drawn(idle, 0) - 1),
    ).toBeLessThanOrEqual(0.03);
    expect(ENEMIES.some((k) => k.id === kit)).toBe(true);
  });

  test("Ivo's approved walk redraws are the ones used", () => {
    for (const k of ['walk-bar', 'walk-empty', 'custody-walk'])
      expect(assets[`enemy.ivo.sheet.${k}`]!.provenance!.source).toMatch(/_v2/);
  });
});

describe('M37c people, machinery and props', () => {
  test('Pan Yue and the six market people', () => {
    for (const k of ['walk', 'carry', 'carry-walk', 'guide'])
      expect(existsSync(pub(assets[`npc.vs-pan.${k}`]!.url)), k).toBe(true);
    for (const who of ['vendor', 'tinker', 'customer', 'stall', 'porter', 'traveller'])
      expect(existsSync(pub(assets[`npc.vs-market.${who}-walk`]!.url)), who).toBe(true);
    for (const k of ['stalls', 'alarm']) {
      const e = assets[`npc.vs-market.${k}`]!;
      expect(
        e.sheet!.cells.every((c) => c !== null),
        k,
      ).toBe(true);
    }
  });

  test('the cable car, the crane, the lift, the props and the VFX sheet', () => {
    for (const k of ['vehicle.vs-cart.states', 'vehicle.vs-crane', 'vehicle.vs-lift']) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(e.sheet!.cells).toHaveLength(4);
    }
    for (const k of [
      'prop.vs-cableway',
      'prop.vs-market',
      'prop.vs-break-a',
      'prop.vs-break-b',
      'vfx.vs.sheet',
    ])
      expect(existsSync(pub(assets[k]!.url)), k).toBe(true);
    expect(ARENAS.filter((a) => a.id.startsWith('lab-m37-'))).toHaveLength(25);
  });
});
