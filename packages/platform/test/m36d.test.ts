import {
  BrandtExtract,
  CustodyState,
  ENEMIES,
  type Fighter,
  MoveState,
  Special,
  createWorld,
  newBrandt,
  totalFrames,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { type BossView, SpritePicker } from '../src/assets/sprites';
import { S6_LEVERAGE_RETAINED } from '../src/media/stage6';

/**
 * M36d Hollis Brandt: every B3 sheet is imported and drawn, at his idle's scale; every state,
 * action phase, custody step and fight beat of his picks a cell on his own sheets; the fallen
 * shield prop exists; *Leverage Retained* LR01 carries his portrait line.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const KIT = ENEMIES.find((k) => k.id === 'brandt')!;
const SHEETS = [
  'idle',
  'walk',
  'walk-baton',
  'shield-a',
  'shield-b',
  'shield-break',
  'baton-a',
  'recover',
  'line',
  'extract',
  'guard',
  'hit',
  'custody',
  'custody-walk',
];

const W = createWorld(1, { arena: 'lab-m36-brandt', heroes: ['mountain'], difficulty: 'medium' });
const BODY = W.bodies[0]!;

function brandt(): Fighter {
  const f = structuredClone(BODY) as Fighter;
  f.id = 77;
  f.team = 'enemy';
  f.hero = ENEMIES.indexOf(KIT);
  f.state = MoveState.Idle;
  f.stateFrame = 0;
  f.item = 0;
  f.wkit = -1;
  return f;
}
const view = (phase: number, extra: Partial<BossView> = {}): BossView => ({
  id: 77,
  phase,
  stagger: 0,
  shift: 0,
  shiftFrames: 90,
  brandt: newBrandt(),
  frame: 1000,
  ...extra,
});
const own = /^enemy\.brandt\.sheet\./;

function drawn(f: Fighter, boss: BossView, frame = 0) {
  const s = pick.fighter(f, frame, boss);
  expect(s, `state ${f.state}`).not.toBeNull();
  expect(s!.sheet).toMatch(own);
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!;
}

test('every B3 sheet is imported at his idle scale, and the fallen shield prop exists', () => {
  const idle = reg.sheet('enemy.brandt.sheet.idle')!.sheet;
  for (const key of SHEETS) {
    const s = reg.sheet(`enemy.brandt.sheet.${key}`)?.sheet;
    expect(s, key).toBeDefined();
    expect(s!.cells.filter(Boolean).length, key).toBe(6);
    expect(Math.abs((s!.scale ?? 1) / (idle.scale ?? 1) - 1), key).toBeLessThanOrEqual(0.03);
  }
  expect(reg.sheet('prop.s6-brandt-shield')?.sheet.cells[0]).toBeTruthy();
});

test('each state and action phase of every phase picks his own sheets', () => {
  for (const phase of [0, 1, 2]) {
    for (const state of [
      MoveState.Idle,
      MoveState.Walk,
      MoveState.Guard,
      MoveState.Blockstun,
      MoveState.Breaker,
      MoveState.Hitstun,
      MoveState.Launched,
      MoveState.Down,
      MoveState.GetUp,
      MoveState.Surrender,
    ]) {
      const f = brandt();
      f.state = state;
      if (phase > 0) f.ext = { ...(f.ext ?? {}), gear: [0] } as Fighter['ext'];
      drawn(f, view(phase));
    }
  }
  KIT.actions.forEach((a, i) => {
    const f = brandt();
    f.state = MoveState.Attack;
    f.action = i;
    for (const at of [0, a.startup, totalFrames(a) - 1]) {
      f.stateFrame = at;
      drawn(f, view(1));
    }
  });
});

test('the shield break, the recovery, the order, the extraction and custody have their cells', () => {
  const f = brandt();
  expect(drawn(f, view(0, { shift: 45 })).sheet).toBe('enemy.brandt.sheet.shield-break');
  const r = newBrandt();
  r.tossAt = 990;
  expect(drawn(f, view(1, { brandt: r })).sheet).toBe('enemy.brandt.sheet.recover');
  const line = newBrandt();
  line.line = 980;
  expect(drawn(f, view(2, { brandt: line }))).toEqual(
    expect.objectContaining({ sheet: 'enemy.brandt.sheet.line', cell: 0 }),
  );
  const run = newBrandt();
  run.extract = BrandtExtract.Run;
  const w = brandt();
  w.state = MoveState.Walk;
  // Guo 2026-12-23 (M36e): the run to the gate moves his legs (the baton walk at a run).
  expect(drawn(w, view(2, { brandt: run })).sheet).toBe('enemy.brandt.sheet.walk-baton');
  expect(
    new Set([0, 4, 8, 12, 16, 20].map((fr) => drawn(w, view(2, { brandt: run }), fr).cell)).size,
  ).toBeGreaterThan(2);
  const rec = brandt();
  rec.state = MoveState.Attack;
  rec.action = KIT.actions.findIndex((a) => a.id === 'brandt-recover');
  rec.special = Special.Recover;
  expect(drawn(rec, view(1)).sheet).toBe('enemy.brandt.sheet.recover');
  for (const state of [
    CustodyState.ResolveBroken,
    CustodyState.ControlledIncapacitation,
    CustodyState.RestraintProtected,
    CustodyState.Assessment,
    CustodyState.DocumentedCustody,
    CustodyState.HandedOff,
  ]) {
    pick.setM33({
      restraining: new Set(),
      custody: new Map([[77, { state, age: 10 }]]),
      medics: new Map(),
      working: new Map(),
      disrupted: new Set(),
      gate: 0,
    });
    const c = brandt();
    c.state = state === CustodyState.HandedOff ? MoveState.Walk : MoveState.Idle;
    expect(drawn(c, view(2)).sheet, `custody ${state}`).toMatch(/\.(hit|custody|custody-walk)$/);
  }
  pick.setM33(null);
});

test('Leverage Retained LR01 carries his portrait line', () => {
  const shots = S6_LEVERAGE_RETAINED.shots as readonly { id?: string; portraits?: string[] }[];
  const lr01 = shots.find((s) => s.id?.endsWith('lr01'))!;
  expect(lr01.portraits).toEqual(['brandt']);
});

test('Guo 2026-12-23: in a Stagger Break he draws his stagger in every state, never nothing', () => {
  for (const phase of [0, 1, 2]) {
    for (const state of Object.values(MoveState).filter(
      (v) => typeof v === 'number',
    ) as MoveState[]) {
      const f = brandt();
      f.state = state;
      f.stateFrame = 3;
      f.action = state === MoveState.Attack ? 0 : f.action;
      const s = drawn(f, view(phase, { stagger: 40 }));
      if (state !== MoveState.Launched && state !== MoveState.Down)
        expect(s.sheet).toBe('enemy.brandt.sheet.hit');
    }
  }
});

test('Guo 2026-12-23: once the shield is gone no pose or move draws a shield', () => {
  const SHIELDED = new Set(['enemy.brandt.sheet.idle', 'enemy.brandt.sheet.walk']);
  const shieldSheets = /sheet\.shield-[ab]$/;
  for (const phase of [0, 1, 2])
    for (const state of Object.values(MoveState)) {
      // Attacks are checked move by move below.
      if (state === MoveState.Attack) continue;
      const f = brandt();
      f.state = state;
      f.ext = { ...(f.ext ?? {}), gear: [0] } as Fighter['ext'];
      const s = pick.fighter(f, 0, view(phase));
      if (!s) continue;
      expect(SHIELDED.has(s.sheet), `phase ${phase} state ${state}: ${s.sheet}`).toBe(false);
    }
  KIT.actions.forEach((a, i) => {
    const f = brandt();
    f.state = MoveState.Attack;
    f.action = i;
    f.ext = { ...(f.ext ?? {}), gear: [0] } as Fighter['ext'];
    for (const at of [0, a.startup, totalFrames(a) - 1]) {
      f.stateFrame = at;
      const s = pick.fighter(f, 0, view(0));
      expect(s && shieldSheets.test(s.sheet), `${a.id} ${s?.sheet}`).toBe(false);
    }
  });
});
