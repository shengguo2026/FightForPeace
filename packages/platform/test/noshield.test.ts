import { ENEMIES, type Fighter, MoveState, createWorld, totalFrames } from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker } from '../src/assets/sprites';

/**
 * Guo 2026-12-24: once an enemy's shield breaks it disappears in every state. The Wagon Guard
 * and the Toll Enforcer (and their variants) draw only the NOSHIELD sheets after the break, the HIT sheet's surrender
 * (kneeling, hands raised) aside; with the shield intact nothing changes.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const W = createWorld(1, { arena: 'lab-m36-striker', heroes: ['mountain'], difficulty: 'medium' });
const BODY = W.bodies[0]!;
const ARTS = ['guard', 'tollenforcer'];
const KITS = ENEMIES.filter((k) => ARTS.includes(k.art ?? k.id));

function enemy(id: string, shield: number): Fighter {
  const f = structuredClone(BODY) as Fighter;
  f.id = 77;
  f.team = 'enemy';
  f.hero = ENEMIES.findIndex((k) => k.id === id);
  f.state = MoveState.Idle;
  f.stateFrame = 0;
  f.item = 0;
  f.wkit = -1;
  f.ext = { ...(f.ext ?? {}), gear: [shield] } as Fighter['ext'];
  return f;
}

const STATES = [
  MoveState.Idle,
  MoveState.Walk,
  MoveState.Flee,
  MoveState.Guard,
  MoveState.Blockstun,
  MoveState.GuardCrush,
  MoveState.Hitstun,
  MoveState.Recoil,
  MoveState.Grabbed,
  MoveState.Restrained,
  MoveState.Launched,
  MoveState.Down,
  MoveState.GetUp,
  MoveState.Recover,
  MoveState.Defeated,
];

test('a Wagon Guard or Toll Enforcer whose shield broke draws no shield in any state or attack', () => {
  expect(KITS.length).toBeGreaterThanOrEqual(2);
  for (const k of KITS) {
    const art = k.art ?? k.id;
    const attack = reg.sheet(`enemy.${art}.sheet.noshield-attack`)
      ? `enemy.${art}.sheet.noshield-attack`
      : `enemy.${art}.sheet.noshield`;
    for (const state of STATES) {
      for (const sf of [0, 10]) {
        const f = enemy(k.id, 0);
        f.state = state;
        f.stateFrame = sf;
        const s = pick.fighter(f, 7);
        expect(s?.sheet, `${k.id} state ${state}`).toMatch(
          new RegExp(`^enemy\\.${art}\\.sheet\\.noshield`),
        );
        expect(reg.sheet(s!.sheet)?.sheet?.cells[s!.cell], `${s!.sheet} ${s!.cell}`).toBeTruthy();
      }
    }
    k.actions.forEach((a, i) => {
      for (const at of [0, a.startup, totalFrames(a) - 1]) {
        const f = enemy(k.id, 0);
        f.state = MoveState.Attack;
        f.action = i;
        f.stateFrame = at;
        expect(pick.fighter(f, 0)?.sheet, `${k.id} ${a.id} @${at}`).toBe(attack);
      }
    });
  }
});

test('with the shield intact both keep their shield sheets', () => {
  for (const id of ARTS)
    for (const state of [MoveState.Idle, MoveState.Walk, MoveState.Guard, MoveState.Hitstun]) {
      const f = enemy(id, 140);
      f.state = state;
      expect(pick.fighter(f, 0)?.sheet).not.toMatch(/noshield/);
    }
});
