import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ARENAS,
  M40Event,
  PK_EFFECTS,
  PK_KINDS,
  PkJob,
  newM40,
} from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { S8_ROOM_AREA, stage8LayerIds } from '../../packages/platform/src/media/stage8';
import { STAGE8_RECIPES } from '../../packages/platform/src/media/stage8sfx';
import { STAGE7_RECIPES } from '../../packages/platform/src/media/stage7sfx';
import { m40Sounds } from '../../apps/game/src/scenes/m40Sounds';
import { familyOf } from '../../apps/game/src/scenes/artPlan';
import { hasWeaponPose } from '../../packages/platform/src/assets/sprites';
import { WEAPONS } from '../../packages/sim/src/combat/armory';

/**
 * M40b art (plan "Art"; lessons AW5, AX5, AT4): the B4 people at the M40a cast's scale, Wenshou's
 * Stage 8 actions at the drive loop's scale, the B5 props defringed, the four B7 places' layers
 * and every M40 Lab room on one; the sounds of the Intervention record.
 */
type Sheet = { scale?: number; cells: ({ y0: number; foot: number } | null)[] };
type Entry = { url: string; sheet?: Sheet; provenance?: { source: string; edits?: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const median = (e: Entry) => {
  const hs = e.sheet!.cells.filter((c) => c).map((c) => (c!.foot - c!.y0) * (e.sheet!.scale ?? 1));
  return hs.sort((a, b) => a - b)[Math.floor(hs.length / 2)]!;
};

describe('M40b art', () => {
  test('the Forum people walk at adult height, measured pose by pose (AX5)', () => {
    for (const k of [
      'npc.s8-visitor.walk',
      'npc.s8-student.walk',
      'npc.s8-employee.walk',
      'npc.s8-care.walk',
      'npc.s8-analyst.walk',
      'npc.s8-clerk.walk',
      'npc.s8-han.walk',
      'npc.s8-han.escort-walk',
      'npc.s8-damon.escort-walk',
    ]) {
      const e = assets[k]!;
      expect(existsSync(pub(e.url)), k).toBe(true);
      expect(Math.abs(median(e) - 296), k).toBeLessThan(10);
      expect(e.provenance?.edits, k).toMatch(/defringe_env/);
    }
  });

  test("Wenshou's Stage 8 actions at the drive loop's scale", () => {
    const drive = assets['robot.wenshou.drive']!.sheet!.scale!;
    const s8 = assets['robot.wenshou.s8-actions']!.sheet!.scale!;
    expect(Math.abs(s8 / drive - 1)).toBeLessThan(0.1);
  });

  test('every Stage 8 prop sheet is defringed and the equipment has floor pictures', () => {
    for (const n of [
      'atrium',
      'services',
      'archive',
      'data',
      'yard',
      'command',
      'breaka',
      'breakb',
      'food',
      'equipment',
    ]) {
      const e = assets[`prop.s8-${n}`]!;
      expect(e, n).toBeDefined();
      expect(existsSync(pub(e.url)), n).toBe(true);
      expect(e.provenance?.edits, n).toMatch(/defringe_env/);
    }
    const eq = assets['prop.s8-equipment']!;
    for (const c of [0, 1, 2, 3, 4]) expect(eq.sheet!.cells[c], `cell ${c}`).not.toBeNull();
    for (const c of [0, 1, 2, 3]) expect(assets['prop.s8-food']!.sheet!.cells[c]).not.toBeNull();
  });

  test('every Response Staff action swings the staff', () => {
    const staff = WEAPONS.find((w) => w.id === 'response-staff')!;
    for (const a of staff.actions) expect(hasWeaponPose(a.id), a.id).toBe(true);
  });

  test('the Stage 8 art loads with the Stage 8 rooms (family s8)', () => {
    for (const k of ['npc.s8-visitor.walk', 'npc.s8-yeqing.sheet', 'prop.s8-atrium'])
      expect(familyOf(k), k).toBe('s8');
  });

  test('every M40 Lab room stands on a Stage 8 place with its four layers (AT4)', () => {
    const rooms = ARENAS.map((a) => a.id).filter((id) => id.startsWith('lab-m40-'));
    // M40c adds six rooms on four more places (the records, the spine, the vault, the suite);
    // M40d eight on three more (the Operations Yard, the transport route, the Hub); M40e seven
    // on two more (the command floor, the leadership chamber).
    expect(rooms).toHaveLength(29);
    for (const id of rooms) expect(S8_ROOM_AREA[id], id).toBeDefined();
    const ids = stage8LayerIds();
    // M40f adds the staging area's four layers.
    expect(ids).toHaveLength(56);
    for (const id of ids) {
      const e = assets[id];
      expect(e, id).toBeDefined();
      expect(existsSync(pub(e!.url)), id).toBe(true);
    }
  });
});

describe('M40b sounds', () => {
  const ids = new Set([...STAGE8_RECIPES, ...STAGE7_RECIPES].map((s) => s.id));

  test('a working Compact job warns once; record writes sound', () => {
    const state = newM40();
    const seen = new Set<number>();
    const work = new Map([[7, { kind: PkJob.Action, working: true, site: 'pylon-1' }]]);
    expect(m40Sounds({ state, jobs: work }, seen, -1)).toEqual([
      ['sfx.peace.pylon-warn', 'critical'],
    ]);
    expect(m40Sounds({ state, jobs: work }, seen, -1)).toEqual([]);
    state.log = { kind: M40Event.Authenticated, frame: 50, a: 0, b: 0 };
    expect(m40Sounds({ state, jobs: new Map() }, seen, 49)).toHaveLength(1);
    expect(m40Sounds({ state, jobs: new Map() }, seen, 50)).toEqual([]);
  });

  test('every sound the record plays is a coded sound', () => {
    const state = newM40();
    let f = 1;
    for (let kind = 1; kind <= 16; kind += 1)
      for (let a = 0; a < Math.max(PK_KINDS.length, PK_EFFECTS.length); a += 1) {
        state.log = { kind, frame: f, a, b: 0 };
        for (const [id] of m40Sounds({ state, jobs: new Map() }, new Set(), f - 1))
          expect(ids.has(id), `${kind}/${a}: ${id}`).toBe(true);
        f += 1;
      }
    for (const site of ['pylon-1', 'isolation-lock', 'emergency-re-seal'])
      for (const kind of [PkJob.Action, PkJob.Jam, PkJob.Suppress])
        for (const [id] of m40Sounds(
          { state, jobs: new Map([[1, { kind, working: true, site }]]) },
          new Set(),
          state.log.frame,
        ))
          expect(ids.has(id), id).toBe(true);
  });
});
