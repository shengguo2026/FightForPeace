import {
  CustodyState,
  ENEMIES,
  type Fighter,
  GateState,
  ItemState,
  MoveState,
  PassPhase,
  WEAPONS,
  createWorld,
  heroOf,
  kitOf,
  spawnItem,
  totalFrames,
  weaponIndex,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { type M33View, SpritePicker } from '../src/assets/sprites';
import { REEDWATER_SFX, SFX_GROUPS, renderCodedSfx } from '../src/media/codedSfx';

/**
 * M33a Reedwater systems art: every Reedwater kit draws from its own sheets in every state
 * and action phase; every moving state plays a cycle (lesson T1); live custody, channels,
 * bikes and the gate have their poses; Lin Lan draws her kit and both tools; the four heroes
 * draw both tools with their hookstaff and baton sheets in both outfits and restrain on their
 * RESTRAIN sheets; heroes keep their height across sheets (B5); props, bikes and people have
 * pictures; every Reedwater sound exists as a recipe.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const RW = [
  'tollenforcer',
  'signalrunner',
  'cargoctl',
  'bikeint',
  'ferryfeint',
  'lockcpt',
  'relaylt',
  'winchlt',
  'bikecpt',
  'cassian',
];
const PEOPLE = [
  'rw-gufen',
  'rw-taoyu',
  'rw-makun',
  'rw-luqing',
  'rw-heping',
  'rw-yubo',
  'rw-peng',
  'rw-ada',
  'rw-officer',
  'rw-medic',
];
const FOUNDERS = ['mountain', 'river', 'wind', 'fire'];
const EMPTY: M33View = {
  restraining: new Set(),
  custody: new Map(),
  medics: new Map(),
  working: new Map(),
  disrupted: new Set(),
  gate: GateState.Ready,
};

function enemy(id: string, state: number): Fighter {
  const w = createWorld(1, { heroes: ['mountain'] });
  const f = heroOf(w, 0)!;
  f.team = 'enemy';
  f.hero = ENEMIES.findIndex((e) => e.id === id);
  f.wkit = -1;
  f.item = 0;
  f.state = state as MoveState;
  return f;
}

function hero(id: string): Fighter {
  return heroOf(createWorld(1, { heroes: [id] }), 0)!;
}

function drawable(f: Fighter, frame = 0, boss?: unknown): string {
  const s = pick.fighter(f, frame, boss as never);
  expect(s, `state ${f.state} action ${f.action}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!.sheet;
}

const STATES = [
  MoveState.Idle,
  MoveState.Walk,
  MoveState.Guard,
  MoveState.Hitstun,
  MoveState.Launched,
  MoveState.Down,
  MoveState.GetUp,
  MoveState.Blockstun,
  MoveState.Flee,
  MoveState.Surrender,
];

describe('M33a Reedwater art', () => {
  afterEach(() => pick.setM33(null));

  test('every Reedwater kit and variant draws from its own sheets in every state', () => {
    const kits = ENEMIES.filter((k) => RW.some((b) => k.id === b || k.id.startsWith(`${b}-`)));
    expect(kits.length).toBeGreaterThanOrEqual(RW.length + 1);
    for (const k of kits) {
      const art = k.art ?? k.id;
      for (const st of STATES) {
        const sheet = drawable(enemy(k.id, st));
        expect(sheet.startsWith(`enemy.${art}.`), `${k.id} state ${st}: ${sheet}`).toBe(true);
      }
    }
  });

  test('no Reedwater body vanishes in any state', () => {
    const kits = ENEMIES.filter(
      (k) => RW.some((b) => k.id === b || k.id.startsWith(`${b}-`)) || k.id.startsWith('rw-'),
    );
    for (const k of kits)
      for (const st of Object.values(MoveState))
        for (const action of [-1, 0, 1])
          for (const t of [0, 20]) {
            const f = enemy(k.id, st);
            f.action = action;
            f.stateFrame = t;
            drawable(f);
          }
  });

  test('every action of every Reedwater kit is drawn with its own pose in every phase', () => {
    for (const id of RW) {
      const k = ENEMIES.find((e) => e.id === id)!;
      k.actions.forEach((a, i) => {
        const f = enemy(id, MoveState.Attack);
        f.action = i;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          const sheet = drawable(f);
          expect(sheet, `${id} ${a.id}`).not.toMatch(/\.idle$/);
        }
      });
    }
  });

  test('every moving Reedwater body steps through a cycle (lesson T1)', () => {
    const held: string[] = [];
    for (const id of [...RW, ...PEOPLE])
      for (const state of [MoveState.Walk, MoveState.Flee]) {
        const f = enemy(id, state);
        f.stateFrame = 200;
        const cells = new Set<string>();
        for (let t = 0; t < 60; t += 2) cells.add(`${drawable(f, t)}#${pick.fighter(f, t)!.cell}`);
        if (cells.size < 4) held.push(`${id} state ${state}: ${[...cells].join(' ')}`);
      }
    expect(held).toEqual([]);
    // The band flees on its FLEE runs (the Signal Runner on its RUN).
    for (const id of ['tollenforcer', 'cargoctl', 'bikeint', 'ferryfeint', 'lockcpt'])
      expect(pick.fighter(enemy(id, MoveState.Flee), 0)!.sheet).toBe(`enemy.${id}.sheet.flee`);
    expect(pick.fighter(enemy('signalrunner', MoveState.Flee), 0)!.sheet).toBe(
      'enemy.signalrunner.sheet.run',
    );
  });

  test('live custody: each state has its pose, and the custody walk is a cycle', () => {
    for (const id of ['relaylt', 'winchlt', 'bikecpt', 'cassian']) {
      const seen = new Set<string>();
      for (const state of [
        CustodyState.ResolveBroken,
        CustodyState.ControlledIncapacitation,
        CustodyState.RestraintProtected,
        CustodyState.Assessment,
        CustodyState.DocumentedCustody,
      ]) {
        const f = enemy(id, MoveState.Surrender);
        pick.setM33({ ...EMPTY, custody: new Map([[f.id, { state, age: 0 }]]) });
        const s = pick.fighter(f, 0)!;
        drawable(f);
        seen.add(`${s.sheet}#${s.cell}`);
      }
      expect(seen.size, id).toBeGreaterThanOrEqual(4);
      const f = enemy(id, MoveState.Walk);
      pick.setM33({
        ...EMPTY,
        custody: new Map([[f.id, { state: CustodyState.HandedOff, age: 0 }]]),
      });
      const cells = new Set([0, 10, 20, 30, 40, 50].map((t) => pick.fighter(f, t)!.cell));
      expect(pick.fighter(f, 0)!.sheet).toBe(`enemy.${id}.sheet.custody-walk`);
      expect(cells.size).toBeGreaterThanOrEqual(4);
    }
    // The band's group custody: kneeling, seated, standing to be led.
    const g = enemy('tollenforcer', MoveState.Surrender);
    const cells = [CustodyState.GroupSurrender, CustodyState.GroupSeated].map((state) => {
      pick.setM33({ ...EMPTY, custody: new Map([[g.id, { state, age: 0 }]]) });
      return pick.fighter(g, 0)!;
    });
    expect(cells.map((c) => c.cell)).toEqual([3, 4]);
  });

  test('a channel shows its warning, then its commit; the bikes ride on their own grids', () => {
    for (const [id, sheet] of [
      ['relaylt', 'relay'],
      ['winchlt', 'winch'],
      ['signalrunner', 'signal'],
      ['cargoctl', 'winch'],
      ['tollenforcer', 'intimidate'],
      ['lockcpt', 'barrier'],
    ] as const) {
      const f = enemy(id, MoveState.Idle);
      pick.setM33({ ...EMPTY, working: new Map([[f.id, true]]) });
      const warn = pick.fighter(f, 0)!;
      pick.setM33({ ...EMPTY, working: new Map([[f.id, false]]) });
      const commit = pick.fighter(f, 0)!;
      expect(warn.sheet).toBe(`enemy.${id}.sheet.${sheet}`);
      expect(commit.sheet).toBe(warn.sheet);
      expect(commit.cell).not.toBe(warn.cell);
    }
    for (const id of ['bikeint', 'bikecpt', 'cassian']) {
      const f = enemy(id, MoveState.Walk);
      f.ext = { ...(f.ext ?? {}), rider: { phase: PassPhase.Pass } } as unknown as Fighter['ext'];
      expect(pick.fighter(f, 0)!.sheet).toBe(`enemy.${id}.sheet.mount-ride`);
      f.ext = { ...(f.ext ?? {}), rider: { phase: PassPhase.Warn } } as unknown as Fighter['ext'];
      expect(pick.fighter(f, 0)).toMatchObject({
        sheet: `enemy.${id}.sheet.mount-attack`,
        cell: 0,
      });
      f.ext = { ...(f.ext ?? {}), rider: { phase: PassPhase.Pass } } as unknown as Fighter['ext'];
      f.state = MoveState.Hitstun;
      expect(pick.fighter(f, 0)!.sheet).toBe(`enemy.${id}.sheet.mount-dismount`);
    }
  });

  test('Cassian: the gate attempt and its interruption, the stagger and the counter', () => {
    const f = enemy('cassian', MoveState.Attack);
    const kit = kitOf(f)!;
    f.action = kit.actions.findIndex((a) => a.id === 'winch-crank');
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.cassian.sheet.lastgate');
    f.state = MoveState.Hitstun;
    f.action = -1;
    pick.setM33({ ...EMPTY, gate: GateState.Interrupted });
    const boss = { id: f.id, phase: 2, shift: 0, shiftFrames: 60, stagger: 0 };
    expect(pick.fighter(f, 0, boss as never)).toMatchObject({
      sheet: 'enemy.cassian.sheet.lastgate',
      cell: 4,
    });
    pick.setM33(null);
    f.state = MoveState.Idle;
    expect(pick.fighter(f, 0, { ...boss, stagger: 30 } as never)).toMatchObject({
      sheet: 'enemy.cassian.sheet.guard',
      cell: 4,
    });
    f.state = MoveState.Counter;
    expect(pick.fighter(f, 0, boss as never)!.sheet).toBe('enemy.cassian.sheet.attack-b');
  });

  test('the civilians stand in their zone poses (disrupted when the zone is), the Council team in theirs', () => {
    PEOPLE.forEach((id) => drawable(enemy(id, MoveState.Idle)));
    const f = enemy('rw-gufen', MoveState.Idle);
    expect(pick.fighter(f, 0)).toMatchObject({ sheet: 'npc.rw-zone-states', cell: 0 });
    pick.setM33({ ...EMPTY, disrupted: new Set([f.id]) });
    expect(pick.fighter(f, 0)).toMatchObject({ sheet: 'npc.rw-zone-disrupted', cell: 0 });
    expect(pick.fighter(enemy('rw-yubo', MoveState.Idle), 0)!.cell).toBe(5);
    expect(pick.fighter(enemy('rw-officer', MoveState.Idle), 0)!.sheet).toBe('npc.rw-council');
    expect(pick.fighter(enemy('rw-steward', MoveState.Walk), 0)!.sheet).toBe('npc.rw-council');
  });

  test('Lin Lan draws every state and every action from her own sheets', () => {
    for (const outfit of ['base', 's3'] as const) {
      pick.setOutfit(outfit);
      for (const st of [...STATES.filter((s) => s !== MoveState.Flee), MoveState.Dash])
        expect(drawable(Object.assign(hero('lin-lan'), { state: st }))).toMatch(/^hero\.lin-lan\./);
      const f = hero('lin-lan');
      f.state = MoveState.Walk;
      expect(pick.fighter(f, 0)!.sheet).toBe('hero.lin-lan.sheet.walk');
    }
    pick.setOutfit('base');
    const f = hero('lin-lan');
    const actions = kitOf(f)!.actions;
    actions.forEach((a, i) => {
      f.state = MoveState.Attack;
      f.action = i;
      for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
        f.stateFrame = t;
        expect(drawable(f), a.id).toMatch(/^hero\.lin-lan\./);
      }
    });
  });

  test('every playable hero draws both tools with its hookstaff and baton sheets, in both outfits', () => {
    // Guo 2026-12-13: Sheng Guo and Liang Zhen held the hook as a bare prop (missing `art`).
    for (const id of [...FOUNDERS, 'lin-lan', 'young-sheng-guo', 'liang-zhen'])
      for (const outfit of ['base', 's3'] as const) {
        pick.setOutfit(outfit);
        for (const [tool, sheet] of [
          ['mooring-hook', 'hookstaff'],
          ['restraint-baton', 'baton'],
        ] as const) {
          const f = hero(id);
          f.wkit = weaponIndex(tool);
          f.state = MoveState.Idle;
          expect(drawable(f), `${id} ${outfit} ${tool}`).toMatch(new RegExp(`\\.${sheet}$`));
          f.state = MoveState.Walk;
          expect(drawable(f), `${id} ${outfit} ${tool} walk`).toMatch(
            new RegExp(`\\.${sheet}-walk$`),
          );
          const kit = kitOf(f)!;
          kit.actions.forEach((a, i) => {
            if (!WEAPONS[weaponIndex(tool)]!.actions.some((x) => x.id === a.id)) return;
            f.state = MoveState.Attack;
            f.action = i;
            f.stateFrame = 0;
            expect(drawable(f), `${id} ${a.id}`).toMatch(new RegExp(`\\.${sheet}$`));
          });
        }
      }
    // Lin holds the hook ready in cell 1 (her cell 0 is the pick-up).
    pick.setOutfit('base');
    const lin = hero('lin-lan');
    lin.wkit = weaponIndex('mooring-hook');
    expect(pick.fighter(lin, 0)!.cell).toBe(1);
  });

  test('a restraining hero kneels through RESTRAIN in both outfits', () => {
    for (const id of [...FOUNDERS, 'lin-lan'])
      for (const outfit of ['base', 's3'] as const) {
        pick.setOutfit(outfit);
        const f = hero(id);
        f.state = MoveState.Channel;
        pick.setM33({ ...EMPTY, restraining: new Set([f.id]) });
        const cells = new Set<number>();
        for (const t of [0, 30, 60, 89]) {
          f.stateFrame = t;
          expect(drawable(f), `${id} ${outfit}`).toMatch(/\.restrain$/);
          cells.add(pick.fighter(f, 0)!.cell);
        }
        expect(cells.size).toBe(4);
        if (id !== 'lin-lan')
          expect(pick.fighter(f, 0)!.sheet).toBe(
            outfit === 'base' ? `hero.${id}.base.sheet.restrain` : `hero.${id}.sheet.restrain`,
          );
      }
    pick.setOutfit('base');
  });

  test('heroes keep their height across the new sheets (B5)', () => {
    const height = (key: string, cell: number) => {
      const e = reg.sheet(key)!.sheet;
      const c = e.cells[cell]!;
      return (c.foot - c.y0) * (e.scale ?? 1);
    };
    const idle = height('hero.lin-lan.sheet.idle', 0);
    expect(idle / height('hero.mountain.sheet.idle', 0)).toBeCloseTo(0.97, 1);
    for (const [k, c] of [
      ['walk', 0],
      ['hookstaff-walk', 0],
      ['baton-walk', 0],
      ['restrain', 5],
      ['guard', 0],
    ] as const)
      expect(Math.abs(height(`hero.lin-lan.sheet.${k}`, c) / idle - 1), k).toBeLessThan(0.08);
    expect(
      height('enemy.cassian.sheet.idle', 0) / height('hero.mountain.sheet.idle', 0),
    ).toBeCloseTo(1.05, 1);
  });

  test('tools, provisions and evidence have pictures; tools wear by condition', () => {
    const w = createWorld(1, { heroes: ['mountain'] });
    for (const id of [
      'mooring-hook',
      'restraint-baton',
      'toll-baton',
      'fish-rice-bowl',
      'citrus-barley-tea',
      'peanut-sesame-crisp',
      'reedwater-lunchbox',
      'rw-permits',
      'rw-bag',
      'rw-mooring-line',
    ]) {
      const item = spawnItem(w, weaponIndex(id), 0, 0);
      item.state = ItemState.Ground;
      const s = pick.item(item, 0);
      expect(s, id).not.toBeNull();
      expect(reg.sheet(s!.sheet)?.sheet.cells[s!.cell], id).toBeTruthy();
    }
    const hook = spawnItem(w, weaponIndex('mooring-hook'), 0, 0);
    hook.state = ItemState.Ground;
    const fresh = pick.item(hook, 0)!.cell;
    hook.integrity = 1;
    expect(pick.item(hook, 0)!.cell).not.toBe(fresh);
    for (const key of ['prop.rw-relay', 'prop.rw-winch', 'prop.rw-bikes', 'prop.rw-vfx'])
      expect(reg.sheet(key), key).toBeDefined();
  });

  test('every Reedwater sound exists as a recipe in its own Lab group', () => {
    expect(SFX_GROUPS.some((g) => g.group === 'reedwater')).toBe(true);
    expect(REEDWATER_SFX.length).toBeGreaterThanOrEqual(25);
    for (const d of REEDWATER_SFX) {
      expect(d.group).toBe('reedwater');
      const pcm = renderCodedSfx(d.id)!;
      expect(pcm.length, d.id).toBeGreaterThan(0);
      expect(
        pcm.some((v) => Math.abs(v) > 0.01),
        d.id,
      ).toBe(true);
    }
    for (const id of [
      'sfx.rw.relay-warn',
      'sfx.rw.winch-warn',
      'sfx.rw.bike-warn',
      'sfx.rw.civilian-warn',
      'sfx.rw.gate-warn',
      'sfx.rw.restrain-strap',
    ])
      expect(
        REEDWATER_SFX.some((d) => d.id === id),
        id,
      ).toBe(true);
  });
});
