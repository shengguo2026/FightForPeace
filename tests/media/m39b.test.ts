import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARENAS, HL_KINDS, HlJob, M39Event, newM39 } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { S7_ROOM_AREA, stage7LayerIds } from '../../packages/platform/src/media/stage7';
import { STAGE7_RECIPES } from '../../packages/platform/src/media/stage7sfx';
import { m39Sounds } from '../../apps/game/src/scenes/m39Sounds';
import { familyOf } from '../../apps/game/src/scenes/artPlan';
import { hasWeaponPose } from '../../packages/platform/src/assets/sprites';
import { WEAPONS } from '../../packages/sim/src/combat/armory';

/**
 * M39b *The Hidden Ledger* art (plan "Art"; lessons W2, AD1, AR4, AS1, AT4): the B5 people at
 * adult height, Wenshou's actions and states at the drive loop's scale, the vehicles at the
 * cargo bike's, the B7 and B8 props with their light rim recoloured, the two breakable sheets
 * cut into their three states, the Control Baton's floor picture, the twelve places' layers and
 * every M39 Lab room on one; the sounds of the record.
 */
type Sheet = { scale?: number; cells: ({ y0: number; foot: number } | null)[] };
type Entry = { url: string; sheet?: Sheet; provenance?: { source: string; edits?: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const drawn = (e: Entry, cell: number) => {
  const c = e.sheet!.cells[cell]!;
  return (c.foot - c.y0) * (e.sheet!.scale ?? 1);
};
const median = (e: Entry) => {
  const hs = e.sheet!.cells.filter((c) => c).map((c) => (c!.foot - c!.y0) * (e.sheet!.scale ?? 1));
  return hs.sort((a, b) => a - b)[Math.floor(hs.length / 2)]!;
};

describe('M39b art', () => {
  test('the witnesses, Kong Rui and Tomas stand at adult height (296 px)', () => {
    for (const k of [
      'npc.s7-auditor.walk',
      'npc.s7-staff.walk',
      'npc.s7-analyst.walk',
      'npc.s7-dispatch.walk',
      'npc.s7-worker.walk',
      'npc.s7-clerk.walk',
      'npc.s7-forumsec.walk',
      'npc.tomas-s7.escort-walk',
    ]) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(Math.abs(median(e) - 296), k).toBeLessThan(4);
    }
    expect(Math.abs(median(assets['npc.s7-archivist.walk']!) - 281)).toBeLessThan(4);
    expect(Math.abs(drawn(assets['npc.s7-witness.states']!, 1) - 296)).toBeLessThan(4);
    expect(Math.abs(drawn(assets['npc.tomas-s7.handover']!, 1) - 296)).toBeLessThan(4);
  });

  test("the Council custody officer who takes Tomas's annex (playtest M39b)", () => {
    // The Stage 5 officer's own pictures, loaded with the Stage 7 rooms.
    expect(assets['npc.s7-custody']!.url).toBe(assets['npc.rw-council']!.url);
    expect(assets['npc.s7-custody.walk']!.url).toBe(assets['npc.rw-officer.walk']!.url);
    expect(Math.abs(drawn(assets['npc.s7-custody']!, 5) - 296)).toBeLessThan(8);
    expect(Math.abs(median(assets['npc.s7-custody.walk']!) - 296)).toBeLessThan(6);
    expect(familyOf('npc.s7-custody')).toBe('s7');
    expect(familyOf('npc.s7-custody.walk')).toBe('s7');
  });

  test("Wenshou's actions and states at the drive loop's scale; the vehicles at the bike's", () => {
    const drive = assets['robot.wenshou.drive']!.sheet!.scale;
    for (const k of ['robot.wenshou.actions', 'robot.wenshou.states'])
      expect(assets[k]!.sheet!.scale, k).toBe(drive);
    const bike = assets['hero.mountain.s3.sheet.cbike-ride']!.sheet!.scale ?? 1;
    for (const k of [
      'vehicle.s7-cbike.states',
      'vehicle.s7-credbike.states',
      'vehicle.s7-cart.loop',
      'vehicle.s7-lift.states',
      'vehicle.s7-van.states',
    ])
      expect(assets[k]!.sheet!.scale ?? 1, k).toBe(bike);
  });

  test('every prop and machine sheet had its light rim recoloured (AS1)', () => {
    for (const k of [
      'prop.s7-consult',
      'prop.s7-freight',
      'prop.s7-forum',
      'prop.s7-archive',
      'prop.s7-city',
      'prop.s7-food',
      'prop.s7-weapons',
      'robot.wenshou.actions',
      'robot.wenshou.states',
      'vehicle.s7-cbike.states',
      ...['breaka', 'breakb'].flatMap((n) =>
        ['', '-damaged', '-broken'].map((s) => `prop.s7-${n}${s}`),
      ),
    ]) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(e.provenance?.edits, k).toMatch(/defringe_env/);
    }
  });

  test('the breakable sheets hold five objects in each state and one fragment', () => {
    for (const n of ['breaka', 'breakb']) {
      for (const s of ['', '-damaged', '-broken']) {
        const cells = assets[`prop.s7-${n}${s}`]!.sheet!.cells;
        for (let i = 0; i < 5; i += 1) expect(cells[i], `${n}${s} ${i}`).not.toBeNull();
      }
      expect(assets[`prop.s7-${n}`]!.sheet!.cells[5]).not.toBeNull();
      // Broken objects lie lower than intact ones.
      const tall = (s: string) => drawn(assets[`prop.s7-${n}${s}`]!, 0);
      expect(tall('-broken')).toBeLessThan(tall(''));
    }
  });

  test('the Control Baton lies flat, open and closed', () => {
    const e = assets['prop.s7-weapons']!;
    for (const c of [0, 1]) {
      const cell = e.sheet!.cells[c]!;
      expect(cell.foot - cell.y0).toBeLessThan(60);
    }
  });

  test('the compact automatic and the concussion device have floor pictures (playtest M39d)', () => {
    // Guo 2026-12-28: a dropped Short Automatic was invisible (no floor picture), in every room.
    const e = assets['prop.s7-weapons']!;
    for (const c of [2, 3, 4]) expect(e.sheet!.cells[c], `cell ${c}`).not.toBeNull();
    expect(familyOf('prop.s7-weapons')).toBe('core');
  });

  test('every Control Baton action swings the baton (playtest M39b)', () => {
    const baton = WEAPONS.find((w) => w.id === 'control-baton')!;
    for (const a of baton.actions) expect(hasWeaponPose(a.id), a.id).toBe(true);
  });

  test('the Stage 7 art loads with the Stage 7 rooms (family s7)', () => {
    for (const k of ['npc.s7-auditor.walk', 'robot.wenshou.actions', 'npc.tomas-s7.handover'])
      expect(familyOf(k), k).toBe('s7');
  });

  test('every M39 Lab room stands on a Stage 7 place with its four layers (AT4)', () => {
    const rooms = ARENAS.map((a) => a.id).filter((id) => id.startsWith('lab-m39-'));
    expect(rooms).toHaveLength(21); // M39c added six, M39d six more
    for (const id of rooms) expect(S7_ROOM_AREA[id], id).toBeDefined();
    const ids = stage7LayerIds();
    expect(ids).toHaveLength(48);
    for (const id of ids) {
      const e = assets[id];
      expect(e, id).toBeDefined();
      expect(existsSync(pub(e!.url)), id).toBe(true);
      expect(e!.provenance?.source).toMatch(/^environments\/stage7\/ENV-S7-/);
    }
  });
});

describe('M39b sounds', () => {
  test('a working crew job warns once; record writes sound', () => {
    const state = newM39();
    const seen = new Set<number>();
    const work = new Map([[7, { kind: HlJob.Erasure, working: true }]]);
    expect(m39Sounds({ state, jobs: work }, seen, -1)).toEqual([
      ['sfx.ledger.erasure-warn', 'critical'],
    ]);
    expect(m39Sounds({ state, jobs: work }, seen, -1)).toEqual([]);
    state.log = { kind: M39Event.Write, frame: 50, a: HL_KINDS.indexOf('secure'), b: 0 };
    expect(m39Sounds({ state, jobs: new Map() }, seen, 49)).toEqual([
      ['sfx.ledger.secured', 'confirm'],
    ]);
    expect(m39Sounds({ state, jobs: new Map() }, seen, 50)).toEqual([]);
  });

  test('every sound the record plays is a coded Stage 7 sound', () => {
    const ids = new Set(STAGE7_RECIPES.map((s) => s.id));
    const state = newM39();
    for (const [kind, i] of HL_KINDS.map((k, i) => [k, i] as const)) {
      state.log = { kind: M39Event.Write, frame: i + 1, a: i, b: 0 };
      for (const [id] of m39Sounds({ state, jobs: new Map() }, new Set(), i))
        expect(ids.has(id), kind).toBe(true);
    }
    for (const kind of [HlJob.Erasure, HlJob.Route, HlJob.Suppress]) {
      const out = m39Sounds(
        { state, jobs: new Map([[1, { kind, working: true }]]) },
        new Set(),
        -2,
      );
      for (const [id] of out) expect(ids.has(id)).toBe(true);
    }
  });
});
