import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARENAS, ENEMIES } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { M38Event, RB_KINDS, RacketJob, newM38 } from '../../packages/sim/src/index';
import { RB_ROOM_AREA, roadBetweenLayerIds } from '../../packages/platform/src/media/roadbetween';
import { m38Sounds } from '../../apps/game/src/scenes/m38Sounds';

/**
 * M38c *The Road Between* racket, Ren Qiao and caravan art (plan "Art"; lessons W2, A2, B2,
 * AS1): every racket role's sheets and Ren Qiao's twelve at their idle's scale (the M38a
 * scale), the people, the truck's states, the camp, pass, breakable, food, branch and crate
 * props and the effects sheet; every file exists and names its source, every cut-out prop had
 * its light rim recoloured (defringe_env), and the Lab rooms load after The Vanishing Survey.
 */
type Sheet = { scale?: number; cells: ({ y0: number; foot: number } | null)[] };
type Entry = { url: string; sheet?: Sheet; provenance?: { source: string; edits?: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const drawn = (e: Entry, cell: number) => {
  const c = e.sheet!.cells[cell]!;
  return (c.foot - c.y0) * (e.sheet!.scale ?? 1);
};

const ROLES: [string, string[]][] = [
  ['passtout', ['attack', 'hit', 'walk', 'flee']],
  ['staffguide', ['attack', 'hit', 'walk', 'flee']],
  ['cratelifter', ['carry', 'carry-run', 'hit', 'walk', 'flee']],
  ['whistle', ['signal', 'hit', 'walk', 'flee']],
  [
    'renqiao',
    [
      'walk',
      'walk-empty',
      'staff-a',
      'staff-b',
      'disarm',
      'empty',
      'guard',
      'hit',
      'custody',
      'custody-walk',
    ],
  ],
];

describe('M38c the racket and Ren Qiao', () => {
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
    // The Crate Lifter waits crouched (IDLE 0): his upright cell is IDLE 3.
    const upright = kit === 'cratelifter' ? 3 : 0;
    expect(
      Math.abs(drawn(assets[`enemy.${kit}.sheet.walk`]!, 0) / drawn(idle, upright) - 1),
    ).toBeLessThanOrEqual(0.03);
    expect(ENEMIES.some((k) => k.id === kit)).toBe(true);
  });

  test('Ren Qiao stands about a head taller than the racket (the spec line-up)', () => {
    const ren = drawn(assets['enemy.renqiao.sheet.idle']!, 0);
    const tout = drawn(assets['enemy.passtout.sheet.idle']!, 0);
    expect(ren).toBeGreaterThan(tout * 0.95);
    expect(ren).toBeLessThan(tout * 1.2);
  });
});

describe('M38c people, truck, props and effects', () => {
  test('the travellers, Yao Shun, Ma Lihua and Old Tan', () => {
    for (const k of [
      'npc.rb-travellers.sheet',
      'npc.rb-granny.walk',
      'npc.rb-father.walk',
      'npc.rb-student.walk',
      'npc.rb-porter.walk',
      'npc.rb-yao.walk',
      'npc.rb-yao.work',
      'npc.rb-ma.sheet',
      'npc.rb-tan.sheet',
    ]) {
      const e = assets[k]!;
      expect(e, k).toBeDefined();
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(e.provenance?.source).toMatch(/^npcs\//);
    }
  });

  test('the truck states (2 x 2) at the drive scale', () => {
    const st = assets['vehicle.rb-truck.states']!;
    expect(st.sheet!.cells).toHaveLength(4);
    expect(st.sheet!.scale).toBe(assets['vehicle.rb-truck.move']!.sheet!.scale);
  });

  test('the props: every file exists and its light rim was recoloured (AS1)', () => {
    for (const k of [
      'prop.rb-camp',
      'prop.rb-pass',
      'prop.rb-break',
      'prop.rb-food',
      'prop.rb-branch',
      'prop.rb-crate',
      'vehicle.rb-truck.states',
    ]) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(e.provenance?.edits, k).toMatch(/defringe_env/);
    }
    expect(existsSync(pub(assets['vfx.rb.sheet']!.url))).toBe(true);
    // The crate: the front view and its Scuffed state.
    expect(assets['prop.rb-crate']!.sheet!.cells[0]).not.toBeNull();
    expect(assets['prop.rb-crate']!.sheet!.cells[1]).not.toBeNull();
  });

  test('the M38c Lab rooms', () => {
    const ids = ARENAS.map((a) => a.id);
    const rooms = ids.filter((id) => id.startsWith('lab-m38-'));
    expect(rooms).toHaveLength(12);
    expect(ids.indexOf(rooms[0]!)).toBeGreaterThan(ids.indexOf('vanishingsurvey'));
  });
});

describe("M38c Guo's review (2026-12-27)", () => {
  test('every M38 Lab room stands on a Road Between place with its four layers', () => {
    const rooms = ARENAS.map((a) => a.id).filter((id) => id.startsWith('lab-m38-'));
    for (const id of rooms) expect(RB_ROOM_AREA[id], id).toBeDefined();
    const ids = roadBetweenLayerIds();
    expect(ids).toHaveLength(24);
    for (const id of ids) {
      const e = assets[id];
      expect(e, id).toBeDefined();
      expect(existsSync(pub(e!.url)), id).toBe(true);
      expect(e!.provenance?.source).toMatch(/^environments\/roadbetween\/ENV-RB-/);
    }
    for (const area of Object.values(RB_ROOM_AREA))
      expect(ids).toContain(`bg.road-between.${area}.floor`);
  });

  test('the whistle call sounds once when it starts; record writes sound', () => {
    const state = newM38();
    const seen = new Set<number>();
    const call = new Map([[7, { kind: RacketJob.Call }]]);
    expect(m38Sounds({ state, jobs: call }, seen, -1)).toEqual([
      ['sfx.rb.whistle-call', 'critical'],
    ]);
    expect(m38Sounds({ state, jobs: call }, seen, -1)).toEqual([]);
    state.log = { kind: M38Event.Write, frame: 50, a: RB_KINDS.indexOf('snatch'), b: 0 };
    expect(m38Sounds({ state, jobs: new Map() }, seen, 49)).toEqual([
      ['sfx.rb.crate-snatch', 'critical'],
    ]);
    expect(m38Sounds({ state, jobs: new Map() }, seen, 50)).toEqual([]);
    // A new call by the same spotter later sounds again.
    expect(m38Sounds({ state, jobs: call }, seen, 50)).toHaveLength(1);
  });

  test("Ren Qiao's kneels are scaled to her standing body", () => {
    const hit = assets['enemy.renqiao.sheet.hit'] as Entry & { sheet: { cellScale?: number[] } };
    expect(hit.sheet.cellScale).toEqual([1, 1, 1, 0.8, 0.8, 0.78]);
  });
});
