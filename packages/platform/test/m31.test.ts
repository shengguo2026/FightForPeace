import {
  ENEMIES,
  type Fighter,
  ItemState,
  MoveState,
  PassPhase,
  WEAPONS,
  createWorld,
  heroOf,
  spawnItem,
  totalFrames,
  weaponIndex,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker } from '../src/assets/sprites';
import { ACTION_START } from '../src/media/stage3Sounds';
import { STAGE3_SFX, STAGE5_SFX } from '../src/media/codedSfx';

/**
 * M31a Stage 4 systems art: the road crew, Soren Beck, Chen Yue and Kael Rell draw every
 * state and every action phase from their approved sheets; the Bike Pursuer rides its
 * mounted sheets; the Folding Road Baton and the Tire Iron are drawn in both outfits; the
 * people, the evidence and the provisions have their pictures.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const S4 = [
  'blocker',
  'interceptor',
  'pursuer',
  'restrainer',
  'cbreaker',
  'grappler',
  'soren',
  'chenyue',
  'kael',
];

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

function drawable(f: Fighter, frame = 0): string {
  const s = pick.fighter(f, frame);
  expect(s, `state ${f.state} action ${f.action}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!.sheet;
}

describe('M31a Stage 4 art', () => {
  test('every Stage 4 kit and variant draws from its own sheets in every state', () => {
    const kits = ENEMIES.filter((k) => S4.some((b) => k.id === b || k.id.startsWith(`${b}-`)));
    expect(kits.length).toBeGreaterThanOrEqual(S4.length + 5);
    for (const k of kits) {
      const art = k.art ?? k.id;
      for (const st of [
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
      ]) {
        const sheet = drawable(enemy(k.id, st));
        expect(sheet.startsWith(`enemy.${art}.`), `${k.id} state ${st}: ${sheet}`).toBe(true);
      }
    }
  });

  test('no Stage 4 kit vanishes in any state (Guo 2026-12-01: the Combo Breaker)', () => {
    const kits = ENEMIES.filter((k) => S4.some((b) => k.id === b || k.id.startsWith(`${b}-`)));
    for (const k of kits)
      for (const st of Object.values(MoveState))
        for (const action of [-1, 0, 1])
          for (const t of [0, 20]) {
            const f = enemy(k.id, st);
            f.action = action;
            f.stateFrame = t;
            drawable(f);
          }
    expect(pick.fighter(enemy('grappler', MoveState.Breaker), 0)).toMatchObject({
      sheet: 'enemy.grappler.sheet.idle',
      cell: 4,
    });
  });

  test('every action of every Stage 4 kit is drawn with its own pose in every phase', () => {
    for (const id of S4) {
      const k = ENEMIES.find((e) => e.id === id)!;
      k.actions.forEach((a, i) => {
        const f = enemy(id, MoveState.Attack);
        f.action = i;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          const sheet = drawable(f);
          expect(sheet, `${id} ${a.id}`).not.toMatch(/idle-walk$/);
        }
      });
    }
  });

  test('walking uses the separate WALK sheet; Kael rests in Burdened Resolve', () => {
    for (const id of S4.filter((k) => k !== 'pursuer'))
      expect(pick.fighter(enemy(id, MoveState.Walk), 0)!.sheet).toBe(`enemy.${id}.sheet.walk`);
    const kael = enemy('kael', MoveState.Idle);
    const boss = {
      id: kael.id,
      phase: 2,
      look: 3,
      shift: 0,
      shiftFrames: 60,
      stagger: 0,
      capture: 0,
    };
    expect(pick.fighter(kael, 0, boss as never)!.sheet).toBe('enemy.kael.sheet.resolve');
    // Guo 2026-12-06 (MW01): in Burdened Resolve he walks with the jacket tied round the waist.
    kael.state = MoveState.Walk;
    const steps = [0, 7, 14, 21, 28, 35].map((t) => pick.fighter(kael, t, boss as never)!);
    expect(steps.every((c) => c.sheet === 'enemy.kael.sheet.resolve-walk')).toBe(true);
    expect(new Set(steps.map((c) => c.cell)).size).toBe(6);
  });

  test("Kael's capture plays the CAPTURE sheet; a rival at the floor stands on HIT 5", () => {
    const kael = enemy('kael', MoveState.Surrender);
    const boss = { id: kael.id, phase: 2, shift: 0, shiftFrames: 60, stagger: 0 };
    const cells = [0, 60, 120, 200, 300].map((age) =>
      pick.fighter(kael, 0, { ...boss, capture: 1, captureAge: age } as never)!,
    );
    expect(cells.every((c) => c.sheet === 'enemy.kael.sheet.capture')).toBe(true);
    expect(new Set(cells.map((c) => c.cell)).size).toBe(5);
    for (const id of ['soren', 'chenyue']) {
      const f = enemy(id, MoveState.Idle);
      f.ext = { ...(f.ext ?? {}), floorAt: 10 } as Fighter['ext'];
      expect(pick.fighter(f, 0)).toEqual({
        sheet: `enemy.${id}.sheet.hit`,
        cell: 5,
        drawnLeft: false,
      });
      // Guo 2026-12-06: the rival turns (WITHDRAW 0), then walks off with its legs
      // alternating (WALK cycle), never holding one WITHDRAW pose while it moves.
      const w = enemy(id, MoveState.Flee);
      w.stateFrame = 0;
      expect(pick.fighter(w, 0)).toEqual({
        sheet: `enemy.${id}.sheet.withdraw`,
        cell: 0,
        drawnLeft: false,
      });
      w.stateFrame = 200;
      const walk = [0, 5, 10, 15, 20, 25].map((t) => pick.fighter(w, t)!);
      expect(walk.every((c) => c.sheet === `enemy.${id}.sheet.walk`)).toBe(true);
      expect(new Set(walk.map((c) => c.cell)).size).toBe(6);
    }
  });

  test('the walks added for lesson T1 are used (MW02 to MW05)', () => {
    // Garran without the Hookstaff (item 0), the Rainstep Feinter and the Crew Caller.
    for (const [id, sheet] of [
      ['garran', 'disarmed-walk'],
      ['rainfeinter', 'walk'],
      ['caller', 'walk'],
      ['glassrunner', 'run'],
    ] as const) {
      const f = enemy(id, MoveState.Walk);
      const steps = [0, 7, 14, 21, 28, 35].map((t) => pick.fighter(f, t)!);
      expect(
        steps.every((c) => c.sheet === `enemy.${id}.sheet.${sheet}`),
        id,
      ).toBe(true);
      expect(new Set(steps.map((c) => c.cell)).size, id).toBe(6);
    }
  });

  test('every enemy kit steps through a cycle while it walks or flees, never one held pose', () => {
    // Guo 2026-12-06 (lesson T1): the Storm roles slid off on IDLE-WALK 2, the Snatcher had
    // no flee pose, and the rivals held a WITHDRAW pose while they moved.
    const held: string[] = [];
    for (const kit of ENEMIES) {
      // The M24 Lab kits without art of their own draw as placeholder boxes.
      if (pick.fighter(enemy(kit.id, MoveState.Idle), 0) === null) continue;
      for (const state of [MoveState.Walk, MoveState.Flee]) {
        const f = enemy(kit.id, state);
        f.stateFrame = 200;
        const cells = new Set<string>();
        for (let t = 0; t < 60; t += 2) {
          const s = pick.fighter(f, t);
          expect(s, `${kit.id} state ${state}`).not.toBeNull();
          cells.add(`${s!.sheet}#${s!.cell}`);
        }
        if (cells.size < 2) held.push(`${kit.id} state ${state}: ${[...cells].join(' ')}`);
      }
    }
    expect(held).toEqual([]);
  });

  test('the Bike Pursuer rides its mounted sheets until it dismounts', () => {
    const f = enemy('pursuer', MoveState.Idle);
    const rider = (phase: number) =>
      ({ ...(f.ext ?? {}), rider: { phase } }) as unknown as Fighter['ext'];
    f.ext = rider(PassPhase.Warn);
    expect(pick.fighter(f, 0)).toMatchObject({
      sheet: 'enemy.pursuer.sheet.mount-attack',
      cell: 0,
    });
    f.ext = rider(PassPhase.Pass);
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.pursuer.sheet.mount-ride');
    f.ext = rider(PassPhase.Dismounted);
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.pursuer.sheet.foot');
  });

  test('the tools are drawn in both outfits; loose tools and provisions have pictures', () => {
    for (const h of ['mountain', 'river', 'wind', 'fire'])
      for (const k of ['baton', 'tireiron']) {
        expect(reg.sheet(`hero.${h}.sheet.${k}`), `${h} ${k}`).toBeDefined();
        expect(reg.sheet(`hero.${h}.base.sheet.${k}`), `${h} base ${k}`).toBeDefined();
      }
    const w = createWorld(1, { heroes: ['mountain'] });
    for (const id of [
      'road-baton',
      'tire-iron',
      'noodle-box',
      'electrolyte-drink',
      'nut-bar',
      'convoy-lunchbox',
    ]) {
      const it = spawnItem(w, weaponIndex(id), 0, 0);
      expect(it.state).toBe(ItemState.Ground);
      const s = pick.item(it, 0);
      expect(s, id).not.toBeNull();
      expect(reg.sheet(s!.sheet), id).toBeDefined();
    }
    // An armed hero holds each tool in its ready stance.
    const hero = heroOf(w, 0)!;
    pick.setOutfit('s3');
    for (const [id, sheet] of [
      ['road-baton', 'hero.mountain.sheet.baton'],
      ['tire-iron', 'hero.mountain.sheet.tireiron'],
    ] as const) {
      hero.wkit = WEAPONS.findIndex((x) => x.id === id);
      hero.state = MoveState.Idle;
      expect(pick.fighter(hero, 0)!.sheet).toBe(sheet);
      pick.setOutfit('base');
      expect(pick.fighter(hero, 0)!.sheet).toBe(sheet.replace('.sheet.', '.base.sheet.'));
      pick.setOutfit('s3');
    }
    pick.setOutfit('base');
  });

  test('a delivered tool walk sheet replaces the tool drawn in hand (Guo 2026-12-01)', () => {
    const w = createWorld(1, { heroes: ['mountain'] });
    const hero = heroOf(w, 0)!;
    pick.setOutfit('s3');
    hero.wkit = WEAPONS.findIndex((x) => x.id === 'road-baton');
    hero.state = MoveState.Walk;
    expect(pick.fighter(hero, 0)!.sheet).toBe('hero.mountain.sheet.baton-walk');
    expect(pick.heldProp(hero)).toBeNull();
    pick.setOutfit('base');
  });

  test('the protected people, evidence, roadside and convoy pictures are in the manifest', () => {
    for (const id of ['archivist', 'travelers', 'waystation', 'annex']) {
      expect(reg.sheet(`npc.s4-${id}.sheet`), id).toBeDefined();
      expect(reg.sheet(`npc.s4-${id}.walk`), id).toBeDefined();
    }
    for (const p of ['weapons', 'food', 'evidence', 'roadside', 'facility', 'convoy'])
      expect(reg.sheet(`prop.s4-${p}`), p).toBeDefined();
  });

  test('every Stage 4 action sound is a coded recipe', () => {
    // M32a: Stage 5 sounds join the same tracker (their own recipes).
    const ids = new Set([...STAGE3_SFX, ...STAGE5_SFX].map((s) => s.id));
    for (const sound of Object.values(ACTION_START)) expect(ids.has(sound), sound).toBe(true);
  });
});
