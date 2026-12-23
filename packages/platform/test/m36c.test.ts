import { ENEMIES, EnemyState, type Fighter, MoveState, createWorld, totalFrames } from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker } from '../src/assets/sprites';
import { s6CourierCell, s6EscortCell } from '../src/assets/mounted';

/**
 * M36c Stage 6 crew and retrieval team: every role (variants included) draws every state and
 * every action phase from its own sheets; the courier and his escorts have their bike cells;
 * every crew picture the renderer names exists (lesson B5: one height per character).
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const ROLES = ['striker', 'retshield', 'hijacktech', 'gunner', 'recspec', 'breacher', 'courier'];
const KITS = ENEMIES.filter((k) => ROLES.includes(k.art ?? k.id));

const W = createWorld(1, { arena: 'lab-m36-striker', heroes: ['mountain'], difficulty: 'medium' });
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

function drawn(f: Fighter, frame = 0) {
  const s = pick.fighter(f, frame);
  expect(s, `state ${f.state}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!;
}

test('every Stage 6 role draws each state and action phase on its own sheets', () => {
  expect(KITS.length).toBeGreaterThanOrEqual(16);
  for (const k of KITS) {
    const own = new RegExp(`^enemy\\.${k.art ?? k.id}\\.`);
    for (const state of [
      MoveState.Idle,
      MoveState.Walk,
      MoveState.Hitstun,
      MoveState.Down,
      MoveState.GetUp,
      MoveState.Flee,
    ]) {
      const f = enemy(k.id);
      f.state = state;
      expect(drawn(f).sheet, `${k.id} state ${state}`).toMatch(own);
    }
    k.actions.forEach((a, i) => {
      const f = enemy(k.id);
      f.state = MoveState.Attack;
      f.action = i;
      for (const at of [0, a.startup, totalFrames(a) - 1]) {
        f.stateFrame = at;
        expect(drawn(f).sheet, `${k.id} ${a.id} at ${at}`).toMatch(own);
      }
    });
  }
});

test('the courier and the escorts ride their own bike cells', () => {
  const base = { id: 1, x: 0, z: 0, critical: false, boss: false, attack: 0, frame: 0 };
  for (const state of [
    EnemyState.Approach,
    EnemyState.Windup,
    EnemyState.Strike,
    EnemyState.Crash,
    EnemyState.Down,
  ]) {
    for (const screening of [false, true]) {
      const p = s6EscortCell({ ...base, state } as Parameters<typeof s6EscortCell>[0], screening);
      expect(reg.sheet(p.sheet)?.sheet.cells[p.cell], `${p.sheet} ${p.cell}`).toBeTruthy();
    }
  }
  for (const state of [0, 1, 2, 3])
    for (const pressured of [false, true]) {
      const p = s6CourierCell(state, pressured, 13);
      expect(reg.sheet(p.sheet)?.sheet.cells[p.cell], `${p.sheet} ${p.cell}`).toBeTruthy();
    }
});

test('Guo 2026-12-23: an escort that escaped rides away on the ride loop, never standing', () => {
  const base = { id: 1, x: 0, z: 0, critical: false, boss: false, attack: 0 };
  const cells = new Set<number>();
  for (const frame of [0, 8, 16, 24]) {
    const p = s6EscortCell(
      { ...base, state: EnemyState.Leave, frame } as Parameters<typeof s6EscortCell>[0],
      false,
    );
    expect(p.sheet).toBe('enemy.striker.sheet.mount-ride');
    cells.add(p.cell);
  }
  expect(cells.size).toBe(4);
  // The technicians' standing pictures exist beside their walks.
  for (const who of ['techa', 'techb'])
    expect(reg.sheet(`npc.s6-${who}.idle`)?.sheet.cells[0]).toBeTruthy();
  expect(reg.sheet('prop.s2-bike-parked')?.sheet.cells[0]).toBeTruthy();
});

test('every crew picture the renderer draws is in the manifest', () => {
  const need: [string, number][] = [
    ['prop.s6-cargo', 5],
    ['prop.s6-terminal', 5],
    ['prop.s6-robotbay', 5],
    ['prop.s6-robot-vfx', 4],
    ['vehicle.s6-extract.states', 3],
    ['robot.crawler.loop', 3],
    ['robot.lifter.loop', 3],
    ['robot.carrier.loop', 3],
    ['robot.stopped', 3],
    ['robot.tieniu.drive', 3],
    ['robot.tieniu.actions', 3],
    ['robot.tieniu.states', 3],
  ];
  for (const [sheet, cell] of need)
    expect(reg.sheet(sheet)?.sheet.cells[cell], `${sheet} ${cell}`).toBeTruthy();
});
