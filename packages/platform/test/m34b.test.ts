import {
  type Fighter,
  HoldKind,
  ItemState,
  MoveState,
  PICKABLE_HEROES,
  WEAPONS,
  createWorld,
  heroOf,
  spawnItem,
  weaponIndex,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker, m34View } from '../src/assets/sprites';

/**
 * M34b *The Medicine Road* convoy art: every playable hero and guest carries a case on its own
 * CARGO and CARGO-WALK sheets and works every hold on its WORK sheet, in both outfits for the
 * founders (the base outfit plain, the Stage 3 outfit as the `s3` twin) (one outfit for Lin Lan, Young Sheng Guo and Liang Zhen); the carry walk is a
 * six-cell cycle (lesson T1); every new sheet keeps its hero's idle height within 3 % (lesson
 * B5); Young Sheng Guo and Liang Zhen restrain on their own RESTRAIN sheets; the truck, Bai
 * Jing, the cases, provisions and the Medicine Road props have pictures.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const FOUNDERS = ['mountain', 'river', 'wind', 'fire'];
const ONE = ['lin-lan', 'young-sheng-guo', 'liang-zhen'];
const ALL = [...FOUNDERS, ...ONE];

function hero(id: string): Fighter {
  return heroOf(createWorld(1, { heroes: [id] }), 0)!;
}

function carrying(id: string): Fighter {
  const w = createWorld(1, { heroes: [id] });
  const f = heroOf(w, 0)!;
  const it = spawnItem(w, weaponIndex('medicine-case'), f.x, f.z);
  it.state = ItemState.Held;
  f.item = it.id;
  f.wkit = it.def;
  return f;
}

function drawn(f: Fighter, frame = 0) {
  const s = pick.fighter(f, frame);
  expect(s).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!;
}

function height(key: string, cell: number): number {
  const e = reg.sheet(key)!.sheet;
  const c = e.cells[cell]!;
  return (c.foot - c.y0) * (e.scale ?? 1);
}

describe('M34b Medicine Road art', () => {
  afterEach(() => {
    pick.setM34(null);
    pick.setOutfit('base');
  });

  test('every playable hero and guest is in the table', () => {
    for (const id of PICKABLE_HEROES) expect(ALL, id).toContain(id);
  });

  test('a hero carrying a case stands and walks on its own CARGO sheets, in each outfit', () => {
    for (const id of ALL)
      for (const outfit of ['base', 's3'] as const) {
        pick.setOutfit(outfit);
        const f = carrying(id);
        f.state = MoveState.Idle;
        const stand = drawn(f);
        expect(stand.sheet, `${id} ${outfit}`).toMatch(/\.cargo$/);
        expect(stand.cell).toBe(1);
        if (FOUNDERS.includes(id))
          expect(stand.sheet).toBe(
            outfit === 'base' ? `hero.${id}.sheet.cargo` : `hero.${id}.s3.sheet.cargo`,
          );
        f.state = MoveState.Walk;
        const cells = new Set<number>();
        for (let t = 0; t < 60; t += 1) {
          const w = drawn(f, t);
          expect(w.sheet, `${id} ${outfit} walk`).toMatch(/\.cargo-walk$/);
          cells.add(w.cell);
        }
        // Lesson T1: the carry walk steps through all six cells.
        expect(cells.size, `${id} ${outfit}`).toBe(6);
        expect(pick.heldProp(f)).toBeNull();
      }
  });

  test('every hold has its WORK pose; the rack and the locker use CARGO', () => {
    const cases: [number, number][] = [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [5, 5],
    ];
    for (const id of ALL)
      for (const outfit of ['base', 's3'] as const) {
        pick.setOutfit(outfit);
        const f = hero(id);
        f.state = MoveState.Channel;
        for (const [work, cell] of cases) {
          pick.setM34({
            work: new Map([[f.id, work]]),
            cases: new Map(),
            gang: new Map(),
            carrying: new Set(),
          });
          const s = drawn(f);
          expect(s.sheet, `${id} ${outfit} ${work}`).toMatch(/\.work$/);
          expect(s.cell).toBe(cell);
        }
        pick.setM34({
          work: new Map([[f.id, 12]]),
          cases: new Map(),
          gang: new Map(),
          carrying: new Set(),
        });
        expect(drawn(f).sheet).toMatch(/\.cargo$/);
        expect(drawn(f).cell).toBe(2);
      }
  });

  test('the M34 view maps holds to poses and cases to their custody pictures', () => {
    const w = createWorld(1, { arena: 'lab-m34-tunnel-lights', heroes: ['mountain'] });
    const f = heroOf(w, 0)!;
    f.state = MoveState.Channel;
    w.m34!.hold[0] = { target: 0, fallback: false, since: 0 };
    expect(w.m34!.targets[0]!.kind).toBe(HoldKind.Lights);
    expect(m34View(w.m34, w.bodies, 0)!.work.get(f.id)).toBe(4);
    const c = createWorld(1, { arena: 'lab-m34-six-cases', heroes: ['mountain'] });
    const v = m34View(c.m34, c.bodies, 0)!;
    expect([...v.cases.values()]).toEqual([0, 0, 0, 0, 0, 0]);
    for (const k of c.m34!.cases) {
      const item = c.items.find((i) => i.id === k.item)!;
      pick.setM34(v);
      expect(pick.item(item, 0)?.sheet).toBe('prop.mr-cases');
    }
  });

  test('Young Sheng Guo and Liang Zhen restrain on their own RESTRAIN sheets', () => {
    for (const id of ['young-sheng-guo', 'liang-zhen']) {
      expect(reg.sheet(`hero.${id}.sheet.restrain`), id).toBeDefined();
      for (const c of [0, 1, 2, 3, 4, 5])
        expect(reg.sheet(`hero.${id}.sheet.restrain`)!.sheet.cells[c], `${id} ${c}`).toBeTruthy();
    }
  });

  test('every new hero sheet keeps its idle height within 3 % (B5)', () => {
    for (const id of ALL) {
      const looks = FOUNDERS.includes(id)
        ? [
            [`hero.${id}.s3.sheet`, `hero.${id}.s3.sheet.idle`],
            [`hero.${id}.sheet`, `hero.${id}.sheet.idle`],
          ]
        : [[`hero.${id}.sheet`, `hero.${id}.sheet.idle`]];
      for (const [prefix, idleKey] of looks) {
        const idle = height(idleKey!, 0);
        const sheets: [string, number[]][] = [
          ['cargo', [1, 3]],
          ['cargo-walk', [0, 3]],
          ['work', [5]],
        ];
        if (id === 'young-sheng-guo' || id === 'liang-zhen') sheets.push(['restrain', [5]]);
        for (const [k, cells] of sheets)
          for (const c of cells)
            expect(
              Math.abs(height(`${prefix}.${k}`, c) / idle - 1),
              `${prefix}.${k} ${c}`,
            ).toBeLessThan(0.03);
      }
    }
  });

  test('the truck, Bai Jing, the cases, provisions and props have pictures', () => {
    for (const key of [
      'vehicle.mr-clinic-truck.drive',
      'vehicle.mr-clinic-truck.states',
      'vehicle.mr-clinic-truck.rear',
      'npc.mr-baijing',
      'npc.mr-baijing.walk',
      'prop.mr-cases',
      'prop.mr-food',
      'prop.mr-barriers',
      'prop.mr-yard',
      'prop.mr-forest',
      'prop.mr-tunnel',
      'prop.mr-viaduct',
      'prop.mr-clinic',
      'prop.mr-branch',
      'prop.mr-vfx',
    ])
      expect(reg.sheet(key), key).toBeDefined();
    // One truck, one size: the states and rear are drawn at the drive sheet's scale.
    const drive = reg.sheet('vehicle.mr-clinic-truck.drive')!.sheet.scale;
    expect(reg.sheet('vehicle.mr-clinic-truck.states')!.sheet.scale).toBe(drive);
    // Bai Jing walks at her idle's height.
    expect(height('npc.mr-baijing.walk', 0) / height('npc.mr-baijing', 0)).toBeCloseTo(1, 1);
    const w = createWorld(1, { heroes: ['mountain'] });
    for (const id of [
      'relief-parcel',
      'ginger-chicken-congee',
      'salted-plum-drink',
      'sesame-peanut-cake',
      'clinic-route-lunchbox',
    ]) {
      const it = spawnItem(w, weaponIndex(id), 0, 0);
      expect(pick.item(it, 0)?.sheet, id).toMatch(/^prop\.mr-/);
    }
    expect(WEAPONS[weaponIndex('medicine-case')]!.class).toBe('objective');
  });
});
