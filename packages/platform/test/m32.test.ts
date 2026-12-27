import {
  ENEMIES,
  type Fighter,
  HEROES,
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
import { SpritePicker } from '../src/assets/sprites';
import { raiderHorseCell } from '../src/assets/mounted';
import { SFX_GROUPS, STAGE5_SFX, renderCodedSfx } from '../src/media/codedSfx';
import { ACTION_START } from '../src/media/stage3Sounds';

/**
 * M32a Stage 5 systems art: the six raider roles, Rovan Kest and Qiao Lan draw every state
 * and every action phase from their own sheets; every moving state plays a cycle (lesson
 * T1); young Sheng Guo and Liang Zhen draw their kits, the four Stage 5 weapons, the horse
 * and the supporter; the modern heroes draw the Stage 5 weapons in both outfits (the saber
 * on their own sheets, the rest through the weapon's `as`); items and props have pictures.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const S5 = ['merchant', 'torch', 'guard', 'veteran', 'fieldcaptain', 'raidrider', 'rovan'];
const HISTORICAL = ['young-sheng-guo', 'liang-zhen'];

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
  const w = createWorld(1, { heroes: [id] });
  return heroOf(w, 0)!;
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

describe('M32a Stage 5 art', () => {
  test('every Stage 5 kit and variant draws from its own sheets in every state', () => {
    const kits = ENEMIES.filter((k) => S5.some((b) => k.id === b || k.id.startsWith(`${b}-`)));
    expect(kits.length).toBeGreaterThanOrEqual(S5.length + 5);
    for (const k of kits) {
      const art = k.art ?? k.id;
      for (const st of STATES) {
        const sheet = drawable(enemy(k.id, st));
        expect(sheet.startsWith(`enemy.${art}.`), `${k.id} state ${st}: ${sheet}`).toBe(true);
      }
    }
  });

  test('no Stage 5 kit vanishes in any state', () => {
    const kits = ENEMIES.filter((k) => S5.some((b) => k.id === b || k.id.startsWith(`${b}-`)));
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

  test('every action of every Stage 5 kit is drawn with its own pose in every phase', () => {
    for (const id of S5) {
      const k = ENEMIES.find((e) => e.id === id)!;
      k.actions.forEach((a, i) => {
        const f = enemy(id, MoveState.Attack);
        f.action = i;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          const sheet = drawable(f);
          expect(sheet, `${id} ${a.id}`).not.toMatch(/\.idle-walk$/);
        }
      });
    }
  });

  test("Rovan's weapons are drawn on his POLE and SABER sheets", () => {
    for (const [weapon, sheet] of [
      ['rovan-pole', 'pole'],
      ['rovan-saber', 'saber'],
    ] as const) {
      const w = WEAPONS.find((x) => x.id === weapon)!;
      for (const a of w.actions) {
        const f = enemy('rovan', MoveState.Attack);
        f.wkit = WEAPONS.indexOf(w);
        const kit = kitOf(f)!;
        f.action = kit.actions.findIndex((x) => x.id === a.id);
        if (f.action < 0) continue;
        expect(pick.fighter(f, 0)!.sheet, a.id).toBe(`enemy.rovan.sheet.${sheet}`);
      }
    }
  });

  test('every moving Stage 5 body steps through a cycle (lesson T1)', () => {
    const held: string[] = [];
    for (const id of [...S5, 'qiao'])
      for (const state of [MoveState.Walk, MoveState.Flee]) {
        if (id === 'qiao' && state === MoveState.Flee) continue;
        const f = enemy(id, state);
        f.stateFrame = 200;
        const cells = new Set<string>();
        for (let t = 0; t < 60; t += 2) {
          const s = pick.fighter(f, t);
          expect(s, `${id} state ${state}`).not.toBeNull();
          cells.add(`${s!.sheet}#${s!.cell}`);
        }
        if (cells.size < 4) held.push(`${id} state ${state}: ${[...cells].join(' ')}`);
      }
    // Rovan withdraws with empty hands (Guo 2026-12-27): until ENM-ROVAN-WITHDRAW-EMPTY is
    // drawn he steps between two empty-handed poses, never the saber on WITHDRAW.
    const interim = reg.sheet('enemy.rovan.sheet.withdraw-empty')
      ? []
      : [
          `rovan state ${MoveState.Flee}: enemy.rovan.sheet.laststand-b#2 enemy.rovan.sheet.laststand-b#1`,
        ];
    expect(held).toEqual(interim);
    // The raiders flee on their FLEE runs, Rovan withdraws on his WITHDRAW run while he
    // still holds the saber.
    for (const id of S5.filter((k) => k !== 'raidrider' && k !== 'rovan'))
      expect(pick.fighter(enemy(id, MoveState.Flee), 0)!.sheet).toBe(`enemy.${id}.sheet.flee`);
    const armed = enemy('rovan', MoveState.Flee);
    armed.item = 1;
    expect(pick.fighter(armed, 0)!.sheet).toBe('enemy.rovan.sheet.withdraw');
    expect(pick.fighter(enemy('qiao', MoveState.Walk), 0)!.sheet).toBe('npc.s5-qiao.walk');
  });

  test('Rovan never shows a weapon that has left his hands (Guo 2026-12-27)', () => {
    // POLE, SABER, WALK, WITHDRAW, SABER-IDLE and SABER-WALK hold a weapon; IDLE 0-4 the pole.
    const poleSheets = ['pole', 'walk', 'idle'];
    const saberSheets = ['saber', 'saber-idle', 'saber-walk', 'withdraw'];
    const states = [
      MoveState.Idle,
      MoveState.Walk,
      MoveState.Guard,
      MoveState.Blockstun,
      MoveState.Counter,
      MoveState.Hitstun,
      MoveState.Flee,
    ];
    const sheetOf = (look: number, state: number, item: number) => {
      const f = enemy('rovan', state);
      f.item = item;
      const boss = { id: f.id, phase: look - 1, shift: 0, shiftFrames: 100, stagger: 0, look };
      const s = pick.fighter(f, 30, boss as never)!;
      expect(s, `look ${look} state ${state}`).not.toBeNull();
      return { name: s.sheet.replace('enemy.rovan.sheet.', ''), cell: s.cell };
    };
    for (const state of states) {
      // Mounted Road-Cutter on foot after the pole was knocked away: no pole.
      const a = sheetOf(1, state, 0);
      expect(poleSheets.includes(a.name) && !(a.name === 'idle' && a.cell === 5), `${state}`).toBe(
        false,
      );
      // Convoy Weapon Control without the saber: no weapon at all.
      const b = sheetOf(2, state, 0);
      expect([...poleSheets, ...saberSheets], `${state} ${b.name}`).not.toContain(b.name);
    }
    // With the saber in hand he guards with it, not with the pole and saber of IDLE 4.
    expect(sheetOf(2, MoveState.Guard, 1).name).toBe('saber-idle');
  });

  test('Rovan keeps his coat through his shifts (Guo 2026-12-27)', () => {
    const shift = (item: number, withdrawing: boolean) => {
      const f = enemy('rovan', MoveState.PhaseShift);
      f.item = item;
      const boss = { id: f.id, phase: 1, shift: 40, shiftFrames: 100, stagger: 0, look: 2 };
      const s = pick.fighter(f, 30, { ...boss, withdrawing } as never)!;
      return `${s.sheet.replace('enemy.rovan.sheet.', '')}#${s.cell}`;
    };
    // IDLE 5 (the torn shirt) never: into the Last Stand he takes his rough guard.
    expect(shift(1, false)).toBe('laststand-a#5');
    expect(shift(1, true)).toBe('saber-idle#3');
    expect(shift(0, true)).toBe('laststand-a#5');
  });

  test('the False Merchant walks in disguise until he reveals', () => {
    const f = enemy('merchant', MoveState.Walk);
    f.ext = { ...(f.ext ?? {}), disguised: true } as Fighter['ext'];
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.merchant.sheet.disguise-walk');
    f.state = MoveState.Idle;
    expect(pick.fighter(f, 0)).toMatchObject({ sheet: 'enemy.merchant.sheet.idle', cell: 0 });
    f.ext = { ...(f.ext ?? {}), disguised: false } as Fighter['ext'];
    expect([4, 5]).toContain(pick.fighter(f, 0)!.cell);
    f.state = MoveState.Walk;
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.merchant.sheet.walk');
  });

  test('Rovan rides, dismounts, fights on foot and is captured on his own sheets', () => {
    const f = enemy('rovan', MoveState.Walk);
    const rider = (phase: number) =>
      ({ ...(f.ext ?? {}), rider: { phase } }) as unknown as Fighter['ext'];
    f.ext = rider(PassPhase.Warn);
    expect(pick.fighter(f, 0)).toMatchObject({ sheet: 'enemy.rovan.sheet.mount-charge', cell: 0 });
    f.ext = rider(PassPhase.Pass);
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.rovan.sheet.mount-gallop');
    f.ext = rider(PassPhase.Dismounted);
    // On foot with the pole in hand.
    f.item = 1;
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.rovan.sheet.walk');
    // He is already off the horse when the shift starts: no horse under him (Guo 2026-12-06).
    const boss = { id: f.id, phase: 0, shift: 50, shiftFrames: 100, stagger: 0, look: 1 };
    expect(pick.fighter(f, 0, boss as never)).toMatchObject({
      sheet: 'enemy.rovan.sheet.idle',
      cell: 3,
    });
    // Convoy Weapon Control: the saber-only idle and walk, no pole (Guo 2026-12-06).
    const saber = { ...boss, phase: 1, shift: 0, look: 2 };
    expect(pick.fighter(f, 0, saber as never)!.sheet).toBe('enemy.rovan.sheet.saber-walk');
    f.state = MoveState.Idle;
    expect(pick.fighter(f, 0, saber as never)!.sheet).toBe('enemy.rovan.sheet.saber-idle');
    const last = { ...boss, phase: 2, shift: 0, look: 3 };
    // Guo 2026-12-27: in his coat and with empty hands, standing and walking alike.
    expect(pick.fighter(f, 0, last as never)).toMatchObject({
      sheet: 'enemy.rovan.sheet.laststand-a',
      cell: 5,
    });
    f.state = MoveState.Walk;
    expect(pick.fighter(f, 0, last as never)!.sheet).toMatch(/withdraw-empty|laststand-b/);
    f.state = MoveState.Guard;
    expect(pick.fighter(f, 0, last as never)!.sheet).toBe('enemy.rovan.sheet.laststand-b');
    f.state = MoveState.Surrender;
    const cells = [0, 60, 120, 200, 300].map((age) =>
      pick.fighter(f, 0, { ...last, capture: 1, captureAge: age } as never)!,
    );
    expect(cells.every((c) => c.sheet === 'enemy.rovan.sheet.capture')).toBe(true);
    expect(new Set(cells.map((c) => c.cell)).size).toBe(5);
  });

  test("the historical heroes' attacks play the whole six-pose sequence, strike included", () => {
    for (const id of HISTORICAL) {
      const f = hero(id);
      const actions = kitOf(f)!.actions;
      const i = actions.findIndex((a) => a.pose === `hero.${id}.pose.standing.${a.id}`);
      expect(i, id).toBeGreaterThanOrEqual(0);
      f.state = MoveState.Attack;
      f.action = i;
      const seen = new Set<number>();
      for (let t = 0; t < totalFrames(actions[i]!); t += 1) {
        f.stateFrame = t;
        const s = pick.fighter(f, 0)!;
        expect(s.sheet).toBe(actions[i]!.pose);
        seen.add(s.cell);
      }
      // The strike (pose 3, cell 2) is shown, not only ready, wind-up and return.
      expect(seen.has(2), `${id} ${actions[i]!.id}`).toBe(true);
    }
  });

  test("Rovan's dropped weapons are evidence, each with its own picture", () => {
    const w = createWorld(1, { heroes: ['mountain'] });
    const sheets = ['rovan-pole', 'rovan-saber'].map((id) => {
      const item = spawnItem(w, weaponIndex(id), 0, 0);
      item.state = ItemState.Ground;
      return pick.item(item, 0)!;
    });
    expect(sheets[0]!.cell).not.toBe(sheets[1]!.cell);
    expect(sheets.every((s) => s.cell !== 5)).toBe(true);
  });

  test('the Mounted Raider rides its horse in the arena and on the relay ride', () => {
    const f = enemy('raidrider', MoveState.Walk);
    f.ext = { ...(f.ext ?? {}), rider: { phase: PassPhase.Pass } } as unknown as Fighter['ext'];
    expect(pick.fighter(f, 0)!.sheet).toBe('enemy.raidrider.sheet.mount-gallop');
    for (const state of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const c = raiderHorseCell(
        { boss: false, state, critical: false, attack: 0, frame: 12, gallop: true },
        'raidrider',
      );
      expect(c.sheet.startsWith('enemy.raidrider.sheet.mount-'), c.sheet).toBe(true);
      expect(reg.sheet(c.sheet)?.sheet.cells[c.cell], `${c.sheet} ${c.cell}`).toBeTruthy();
    }
  });

  test('young Sheng Guo and Liang Zhen draw every state and every action from their sheets', () => {
    for (const id of HISTORICAL) {
      for (const outfit of ['base', 's3'] as const) {
        pick.setOutfit(outfit);
        for (const st of [...STATES.filter((s) => s !== MoveState.Flee), MoveState.Dash])
          expect(drawable(Object.assign(hero(id), { state: st })).startsWith(`hero.${id}.`)).toBe(
            true,
          );
        // Their own walk and run in every outfit setting (one outfit only).
        const f = hero(id);
        f.state = MoveState.Walk;
        expect(pick.fighter(f, 0)!.sheet).toBe(`hero.${id}.sheet.walk`);
      }
      pick.setOutfit('base');
      const h = HEROES.find((x) => x.id === id)!;
      const missing: string[] = [];
      h.actions.forEach((a, i) => {
        const f = hero(id);
        f.state = MoveState.Attack;
        f.action = i;
        for (const t of [0, totalFrames(a) - 1]) {
          f.stateFrame = t;
          const s = pick.fighter(f, 0);
          if (!s || !reg.sheet(s.sheet)) missing.push(a.id);
          else if (s.sheet.endsWith('.sheet.idle')) missing.push(`${a.id} (idle)`);
        }
      });
      expect(missing, id).toEqual([]);
    }
  });

  test('the historical heroes hold, walk and swing the four Stage 5 weapons', () => {
    const sheets = {
      'village-staff': 'vstaff',
      'work-axe': 'waxe',
      'raider-saber': 'saber',
      'wagon-hook': 'whook',
    } as const;
    for (const id of HISTORICAL)
      for (const [weapon, sheet] of Object.entries(sheets)) {
        const f = hero(id);
        f.wkit = WEAPONS.findIndex((x) => x.id === weapon);
        f.state = MoveState.Idle;
        expect(pick.fighter(f, 0), `${id} ${weapon}`).toMatchObject({
          sheet: `hero.${id}.sheet.${sheet}`,
          cell: 1,
        });
        f.state = MoveState.Walk;
        const steps = [0, 6, 12, 18, 24, 30].map((t) => pick.fighter(f, t)!);
        expect(steps.every((c) => c.sheet === `hero.${id}.sheet.${sheet}-walk`)).toBe(true);
        expect(pick.heldProp(f)).toBeNull();
        f.state = MoveState.Attack;
        kitOf(f)!.actions.forEach((a, i) => {
          if (!a.pose.startsWith('weapon.')) return;
          f.action = i;
          f.stateFrame = 0;
          expect(pick.fighter(f, 0)!.sheet, `${id} ${a.id}`).toBe(`hero.${id}.sheet.${sheet}`);
        });
      }
  });

  test("Sheng Guo's hook pole swings never show the rope-coiled hook (WHOOK 4, Guo 2026-12-27)", () => {
    const f = hero('young-sheng-guo');
    f.wkit = WEAPONS.findIndex((x) => x.id === 'wagon-hook');
    f.state = MoveState.Attack;
    const shown: string[] = [];
    kitOf(f)!.actions.forEach((a, i) => {
      if (!a.pose.startsWith('weapon.')) return;
      f.action = i;
      for (let t = 0; t < totalFrames(a); t += 1) {
        f.stateFrame = t;
        const s = pick.fighter(f, 0)!;
        shown.push(`${s.sheet}#${s.cell}`);
      }
    });
    expect(shown.length).toBeGreaterThan(0);
    expect(shown).not.toContain('hero.young-sheng-guo.sheet.whook#4');
  });

  test('the modern heroes draw the Stage 5 weapons in both outfits', () => {
    const mapped = {
      'village-staff': 'hike',
      'work-axe': 'axe',
      'wagon-hook': 'hookstaff',
      'raider-saber': 'saber',
    } as const;
    for (const id of ['mountain', 'river', 'wind', 'fire'])
      for (const [weapon, sheet] of Object.entries(mapped))
        for (const outfit of ['s3', 'base'] as const) {
          pick.setOutfit(outfit);
          const f = hero(id);
          f.wkit = WEAPONS.findIndex((x) => x.id === weapon);
          f.state = MoveState.Idle;
          const want =
            outfit === 's3' ? `hero.${id}.sheet.${sheet}` : `hero.${id}.base.sheet.${sheet}`;
          expect(pick.fighter(f, 0)!.sheet, `${id} ${weapon} ${outfit}`).toBe(want);
          f.state = MoveState.Attack;
          kitOf(f)!.actions.forEach((a, i) => {
            if (!a.pose.startsWith('weapon.') || a.category === 'weaponThrow') return;
            f.action = i;
            f.stateFrame = 0;
            expect(pick.fighter(f, 0)!.sheet, `${id} ${a.id} ${outfit}`).toBe(want);
          });
        }
    pick.setOutfit('base');
  });

  test('the supporter sits out on the SUPPORT sheet; the horse and injury sheets exist', () => {
    const f = hero('liang-zhen');
    f.ext = { ...(f.ext ?? {}), support: { used: 0, count: 3 } } as unknown as Fighter['ext'];
    expect(pick.fighter(f, 0)).toMatchObject({ sheet: 'hero.liang-zhen.sheet.support', cell: 0 });
    expect(reg.sheet('hero.liang-zhen.sheet.wagon-injury')).toBeDefined();
    for (const id of HISTORICAL)
      for (const k of ['ride', 'gallop', 'attack', 'defense', 'special', 'ultimate', 'stability'])
        expect(reg.sheet(`hero.${id}.sheet.horse-${k}`), `${id} horse-${k}`).toBeDefined();
  });

  test('loose weapons, evidence and provisions have pictures; people and props exist', () => {
    const w = createWorld(1, { heroes: ['mountain'] });
    for (const id of [
      'village-staff',
      'work-axe',
      'raider-saber',
      'wagon-hook',
      'rovan-pole',
      'rovan-saber',
      'grain-bun',
      'warm-tea',
      'sesame-cake',
      'communal-stew',
    ]) {
      const it = spawnItem(w, weaponIndex(id), 0, 0);
      expect(it.state).toBe(ItemState.Ground);
      const s = pick.item(it, 0);
      expect(s, id).not.toBeNull();
      expect(reg.sheet(s!.sheet), id).toBeDefined();
    }
    for (const p of [
      'weapons',
      'food',
      'evidence',
      'entrance',
      'reserve',
      'storehouse',
      'gate',
      'wagon',
      'horses',
      'fire',
      'warnings',
    ])
      expect(reg.sheet(`prop.s5-${p}`), p).toBeDefined();
    for (const n of ['qiao', 'oren'])
      for (const k of ['sheet', 'walk']) expect(reg.sheet(`npc.s5-${n}.${k}`)).toBeDefined();
    for (const n of ['workers', 'reserve', 'evacuees', 'clerks'])
      expect(reg.sheet(`npc.s5-${n}.walk`), n).toBeDefined();
  });

  test('every Stage 5 sound is a coded recipe in the Lab group "Stage 5"', () => {
    expect(SFX_GROUPS.find((g) => g.group === 'stage5')?.stage).toBe(5);
    expect(STAGE5_SFX.length).toBeGreaterThanOrEqual(25);
    const ids = new Set(STAGE5_SFX.map((d) => d.id));
    for (const d of STAGE5_SFX) {
      expect(d.group).toBe('stage5');
      const pcm = renderCodedSfx(d.id)!;
      expect(pcm.length, d.id).toBeGreaterThan(0);
      expect(
        pcm.some((v) => v !== 0),
        d.id,
      ).toBe(true);
    }
    // Every Stage 5 weapon action and raider tell starts a Stage 5 sound.
    for (const w of ['village-staff', 'work-axe', 'raider-saber', 'wagon-hook']) {
      const def = WEAPONS.find((x) => x.id === w)!;
      for (const a of def.actions)
        if (a.category !== 'weaponThrow')
          expect(ids.has(ACTION_START[a.id] ?? ''), `${w} ${a.id}`).toBe(true);
    }
    expect(ACTION_START['formation-signal']).toBe('sfx.village.raider-whistle');
  });
});
