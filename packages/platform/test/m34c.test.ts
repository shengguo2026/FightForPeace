import {
  BaiMode,
  CUSTODY,
  CustodyState,
  ENEMIES,
  type Fighter,
  MoveState,
  PassPhase,
  SharedEvent,
  createWorld,
  spawnItem,
  totalFrames,
  weaponIndex,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import {
  type BossView,
  SpritePicker,
  gangDismounting,
  gangRiders,
  m34View,
} from '../src/assets/sprites';

/**
 * M34c *The Medicine Road* road gang and Luo Jian: every kit (variants included) draws every
 * state and every action phase from its own sheets; the moving states play a cycle (lesson T1);
 * the bikes ride, warn, strike, kick and are laid down; Luo draws armed, bare, disarmed and in
 * custody; Deng Hao assesses and writes; Fang, the staff and the bikes have pictures; every
 * character keeps one height across its sheets (lesson B5).
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const ROLES = ['roadbuilder', 'harrier', 'casesnatch', 'ridgelook', 'towchain', 'gangdisp'];
const KITS = ENEMIES.filter((k) => ROLES.includes(k.art ?? k.id) || k.id === 'luojian');

const W = createWorld(1, { arena: 'lab-m34-harrier', heroes: ['mountain'], difficulty: 'medium' });
const BODY = W.bodies[0]!;

function enemy(id: string): Fighter {
  const f = structuredClone(BODY) as Fighter;
  f.id = 77;
  f.team = 'enemy';
  f.hero = ENEMIES.findIndex((k) => k.id === id);
  f.state = MoveState.Idle;
  f.stateFrame = 0;
  f.item = 0;
  f.wkit = -1;
  return f;
}

function drawn(f: Fighter, frame = 0, boss?: BossView) {
  const s = pick.fighter(f, frame, boss);
  expect(s, `state ${f.state}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!;
}

function boss(over: Partial<BossView> = {}): BossView {
  return {
    id: 77,
    phase: 0,
    stagger: 0,
    shift: 0,
    shiftFrames: 90,
    look: 1,
    capture: 0,
    captureAge: 0,
    ...over,
  };
}

function height(key: string, cell: number): number {
  const e = reg.sheet(key)!.sheet;
  const c = e.cells[cell]!;
  const own = (e.cellScale as readonly number[] | undefined)?.[cell] ?? 1;
  return (c.foot - c.y0) * (e.scale ?? 1) * own;
}

const NO_M33 = {
  custody: new Map(),
  medics: new Map(),
  restraining: new Set<number>(),
} as unknown as Parameters<SpritePicker['setM33']>[0];

afterEach(() => {
  pick.setM33(null);
  pick.setM34(null);
  pick.setRiders(new Map());
});

test('every road-gang kit and Luo Jian draw each state and action phase on their own sheets', () => {
  expect(KITS.length).toBe(12);
  for (const k of KITS) {
    const own = new RegExp(`^enemy\\.${k.art ?? k.id}\\.`);
    const b = k.id === 'luojian' ? boss({ phase: 2 }) : undefined;
    for (const state of [
      MoveState.Idle,
      MoveState.Walk,
      MoveState.Guard,
      MoveState.Hitstun,
      MoveState.Down,
      MoveState.GetUp,
      MoveState.Launched,
      MoveState.Flee,
      MoveState.Grabbed,
      MoveState.Pickup,
    ]) {
      const f = enemy(k.id);
      f.state = state;
      expect(drawn(f, 0, b).sheet, `${k.id} state ${state}`).toMatch(own);
    }
    k.actions.forEach((a, i) => {
      const f = enemy(k.id);
      f.state = MoveState.Attack;
      f.action = i;
      for (const at of [0, a.startup, totalFrames(a) - 1]) {
        f.stateFrame = at;
        expect(drawn(f, 0, b).sheet, `${k.id} ${a.id} at ${at}`).toMatch(own);
      }
    });
  }
});

test('walking plays the walk cycle (lesson T1)', () => {
  for (const k of KITS) {
    const f = enemy(k.id);
    f.state = MoveState.Walk;
    const cells = new Set<string>();
    for (let t = 0; t < 72; t += 1) {
      const s = drawn(f, t, k.id === 'luojian' ? boss({ phase: 1 }) : undefined);
      cells.add(`${s.sheet} ${s.cell}`);
    }
    expect(cells.size, k.id).toBeGreaterThanOrEqual(4);
  }
});

test('the bikes ride, warn, strike and kick, and are laid down by their riders', () => {
  for (const id of ['harrier', 'luojian']) {
    const f = enemy(id);
    const b = id === 'luojian' ? boss() : undefined;
    f.ext = {
      ...(f.ext ?? {}),
      rider: {
        stability: 50,
        max: 50,
        phase: PassPhase.Pass,
        frame: 5,
        lane: f.z,
        dir: 1,
        hitIds: [],
        gang: { passes: 1, hold: 0, lean: 0, todo: 0, to: f.z, leftX: 0, leftZ: 0 },
      },
    } as Fighter['ext'];
    const r = f.ext!.rider!;
    f.state = MoveState.Walk;
    const ride = new Set<number>();
    for (let t = 0; t < 48; t += 1) {
      const s = drawn(f, t, b);
      expect(s.sheet).toBe(`enemy.${id}.sheet.mount-ride`);
      ride.add(s.cell);
    }
    expect(ride.size).toBe(4);
    r.phase = PassPhase.Warn;
    expect(drawn(f, 0, b).sheet).toBe(`enemy.${id}.sheet.mount-attack`);
    r.phase = PassPhase.Pass;
    const kick = gangRiders([f], 10, { kind: SharedEvent.BarrierKick, frame: 8, a: f.id });
    expect(kick.get(f.id)).toBe('kick');
    pick.setRiders(kick);
    const kicking = drawn(f, 0, b);
    const hero = structuredClone(BODY) as Fighter;
    hero.x = f.x + 256 * 60;
    hero.z = f.z;
    const strike = gangRiders([f, hero], 10, null);
    expect(strike.get(f.id)).toBe('strike');
    pick.setRiders(strike);
    const striking = drawn(f, 0, b);
    expect(kicking.sheet).toBe(`enemy.${id}.sheet.mount-attack`);
    expect(striking.sheet).toBe(`enemy.${id}.sheet.mount-attack`);
    expect(striking.cell).not.toBe(kicking.cell);
    pick.setRiders(new Map());
    // The safe dismount: the pictures with the bike while he is still beside it.
    r.phase = PassPhase.Dismounted;
    r.gang!.leftX = f.x;
    r.gang!.leftZ = f.z;
    f.state = MoveState.Down;
    f.stateFrame = 20;
    expect(gangDismounting(f)).toBe(true);
    expect(drawn(f, 0, b).sheet).toBe(`enemy.${id}.sheet.mount-dismount`);
    // On foot, a later fall is an ordinary one.
    f.x += 5000;
    expect(gangDismounting(f)).toBe(false);
    expect(drawn(f, 0, b).sheet).not.toMatch(/mount/);
  }
});

test('Luo draws armed, bare and disarmed by phase', () => {
  const f = enemy('luojian');
  f.item = 9;
  const armed = drawn(f, 0, boss({ phase: 1 }));
  f.item = 0;
  const bare = drawn(f, 0, boss({ phase: 2 }));
  expect(bare.sheet).toBe('enemy.luojian.sheet.fists-a');
  expect(armed.sheet).not.toBe(bare.sheet);
  const beats = new Set<number>();
  for (let s = 90; s > 0; s -= 5) {
    const d = drawn(f, 0, boss({ phase: 1, shift: s }));
    expect(d.sheet).toBe('enemy.luojian.sheet.disarm');
    beats.add(d.cell);
  }
  expect(beats.size).toBe(6);
  expect(drawn(f, 0, boss({ phase: 1, stagger: 30 })).sheet).toBe('enemy.luojian.sheet.guard');
});

test('custody: Luo from Resolve broken to the hand-off, the gang kneeling and seated', () => {
  const at = (f: Fighter, state: number, age = 0) => {
    pick.setM33({ ...NO_M33!, custody: new Map([[f.id, { state, age }]]) } as never);
    return drawn(f, 0, f.hero === luo.hero ? boss({ phase: 2 }) : undefined);
  };
  const luo = enemy('luojian');
  expect(at(luo, CustodyState.ResolveBroken).sheet).toBe('enemy.luojian.sheet.hit');
  expect(at(luo, CustodyState.ControlledIncapacitation).cell).toBe(5);
  for (const s of [
    CustodyState.RestraintProtected,
    CustodyState.Assessment,
    CustodyState.DocumentedCustody,
    CustodyState.HandedOff,
  ])
    expect(at(luo, s).sheet, `${s}`).toBe('enemy.luojian.sheet.custody');
  luo.state = MoveState.Walk;
  expect(at(luo, CustodyState.HandedOff).sheet).toBe('enemy.luojian.sheet.custody-walk');
  for (const id of ROLES) {
    const f = enemy(id);
    expect(at(f, CustodyState.GroupSurrender)).toMatchObject({
      sheet: `enemy.${id}.sheet.hit`,
      cell: 3,
    });
    expect(at(f, CustodyState.GroupSeated).cell).toBe(4);
  }
});

test('Deng Hao checks the pulse, then the eyes, then writes the admission down', () => {
  const f = enemy('mr-denghao');
  const cell = (state: number, age: number) => {
    pick.setM33({ ...NO_M33!, medics: new Map([[f.id, { state, age }]]) } as never);
    return drawn(f);
  };
  expect(cell(CustodyState.Assessment, 0)).toEqual({ sheet: 'npc.mr-denghao', cell: 0 });
  expect(cell(CustodyState.Assessment, CUSTODY.assessment - 1).cell).toBe(1);
  expect(cell(CustodyState.DocumentedCustody, 0).cell).toBe(3);
  f.state = MoveState.Walk;
  expect(drawn(f).sheet).toBe('npc.mr-denghao.walk');
});

test('a role at its channel shows the warning, the work and the commit; a Snatcher carries', () => {
  for (const [id, target, sheet] of [
    ['roadbuilder', 'vehicle', 'attack'],
    ['roadbuilder', 'obstruction', 'build'],
    ['casesnatch', 'case', 'snatch'],
    ['towchain', 'loose', 'chain'],
  ] as const) {
    const f = enemy(id);
    const cells = new Set<number>();
    for (const share of [0, 0.6, 0.98]) {
      pick.setM34({
        work: new Map(),
        cases: new Map(),
        gang: new Map([[f.id, { target, share }]]),
        carrying: new Set(),
      });
      const s = drawn(f);
      expect(s.sheet, `${id} ${target}`).toBe(`enemy.${id}.sheet.${sheet}`);
      cells.add(s.cell);
    }
    expect(cells.size, `${id} ${target}`).toBeGreaterThanOrEqual(2);
  }
  const f = enemy('casesnatch');
  f.state = MoveState.Walk;
  pick.setM34({ work: new Map(), cases: new Map(), gang: new Map(), carrying: new Set([f.id]) });
  expect(drawn(f).sheet).toBe('enemy.casesnatch.sheet.carry-run');
});

test('the view names each worker and its target', () => {
  const w = createWorld(1, { arena: 'lab-m34-snatch', heroes: ['mountain'], difficulty: 'medium' });
  const v = m34View(w.m34, w.bodies, 0)!;
  expect(v.gang.size).toBe(0);
  w.m34!.cases[0]!.carrier = 12;
  expect(m34View(w.m34, w.bodies, 0)!.carrying.has(12)).toBe(true);
});

test('Fang, the clinic staff, the bikes, the baton and the warnings have pictures', () => {
  for (const [key, cells] of [
    ['npc.mr-fang', 6],
    ['npc.mr-fang.walk', 6],
    ['npc.mr-clinic-staff', 6],
    ['vehicle.mr-bikes', 5],
    ['prop.mr-vfx', 6],
  ] as const)
    for (let i = 0; i < cells; i += 1)
      expect(reg.sheet(key)?.sheet.cells[i], `${key} ${i}`).toBeTruthy();
  expect(BaiMode.Shelter).toBeGreaterThan(0);
  const it = spawnItem(W, weaponIndex('luo-baton'), 0, 0);
  expect(pick.item(it, 0)?.sheet).toBe('prop.s4-weapons');
});

test('one height for each character across its sheets (lesson B5)', () => {
  // Standing cells only: idle against the walk's upright passing step.
  for (const id of ['luojian', 'gangdisp', 'ridgelook', 'harrier']) {
    const idle = height(`enemy.${id}.sheet.idle`, 0);
    const walk = height(`enemy.${id}.sheet.walk`, 0);
    expect(Math.abs(walk / idle - 1), id).toBeLessThan(0.04);
  }
  const luo = height('enemy.luojian.sheet.idle', 0);
  expect(Math.abs(height('enemy.luojian.sheet.custody', 5) / luo - 1)).toBeLessThan(0.04);
  const fang = height('npc.mr-fang', 5);
  expect(Math.abs(height('npc.mr-fang.walk', 0) / fang - 1)).toBeLessThan(0.05);
});

test('nobody grows when hit: every reeling figure stands no taller than his idle', () => {
  // Guo 2026-12-21: Luo Jian's HIT sheet was drawn 15 % too large and he grew when struck. A
  // figure thrown back or doubled over is lower than one standing straight.
  for (const id of ['luojian', 'roadbuilder', 'harrier', 'ridgelook', 'towchain', 'gangdisp']) {
    const idle = height(`enemy.${id}.sheet.idle`, 0);
    for (const cell of [0, 1]) {
      const k = height(`enemy.${id}.sheet.hit`, cell) / idle;
      expect(k, `${id} hit ${cell}`).toBeLessThan(0.98);
      // Luo reads 0.83 (thrown back) and 0.77 (doubled over) once his heads match CUSTODY
      // (Guo 2026-12-22).
      expect(k, `${id} hit ${cell}`).toBeGreaterThan(0.75);
    }
  }
});

test('nobody grows when running away or snatching a case', () => {
  // Guo 2026-12-21: the Cargo Snatcher grew when she crouched for a case. A leaning runner is
  // clearly lower than a standing figure; the importer had fitted both to one height. Her idle
  // cell 0 is a crouch, so she is compared with her standing cell 1.
  for (const id of ROLES) {
    const stand = height(`enemy.${id}.sheet.idle`, id === 'casesnatch' ? 1 : 0);
    for (let cell = 0; cell < 6; cell += 1) {
      const k = height(`enemy.${id}.sheet.flee`, cell) / stand;
      expect(k, `${id} flee ${cell}`).toBeLessThan(0.93);
      expect(k, `${id} flee ${cell}`).toBeGreaterThan(0.8);
    }
  }
  const stand = height('enemy.casesnatch.sheet.idle', 1);
  expect(height('enemy.casesnatch.sheet.snatch', 0) / stand).toBeLessThan(0.75);
  for (let cell = 0; cell < 6; cell += 1)
    expect(height('enemy.casesnatch.sheet.carry-run', cell) / stand, `${cell}`).toBeLessThan(0.97);
});
