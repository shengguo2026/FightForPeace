import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  HEROES,
  MountedSlot,
  MoveState,
  RiderState,
  WEAPONS,
  createWorld,
  heroOf,
  heroOffered,
  kitOf,
  totalFrames,
} from '../../packages/sim/src/index';
import { AssetRegistry } from '../../packages/platform/src/assets/registry';
import { SpritePicker } from '../../packages/platform/src/assets/sprites';
import { heroMountCell } from '../../packages/platform/src/assets/mounted';
import { RB_HEROES, shellPortrait } from '../../packages/platform/src/media/roadbetween';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M38b (plan docs/superpowers/plans/2026-12-27-m38b-road-between-wayfarer-kits.md): the three
 * founders draw every key a picker can ask for from their own sheets: every action in every
 * phase, every weapon's stance and armed walk with no picture laid over their poses, both
 * mounts in every slot and rider state, and the shell pictures. Their art files never share a
 * name with the Stage 4 enemies' (lesson AQ1).
 */
type Cell = { y0: number; foot: number } | null;
type Entry = { url: string; sheet?: { cells: Cell[]; scale?: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);

function founder(id: string, wkit = -1) {
  const f = heroOf(createWorld(1, { heroes: [id] }), 0)!;
  f.wkit = wkit;
  return f;
}

function sheetOf(f: ReturnType<typeof founder>, frame = 0): string {
  const s = pick.fighter(f, frame);
  expect(s, `state ${f.state}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!.sheet;
}

// Provisions are carried over the plain poses by every hero (FOOD_GRIP); the flat cart door
// and polymer panel are carried as their own pictures (M36b). Every other pickup is drawn on a
// sheet of the founder's own.
const FLAT = new Set(['cart-door', 'polymer-panel']);
const HELD = WEAPONS.map((w, i) => ({ w, i })).filter(
  ({ w }) => w.class !== 'provision' && !FLAT.has(w.id),
);

describe('M38b the founders are drawn from their own sheets', () => {
  test('lesson AP4: no founder is still planned, and the Lab offers each', () => {
    for (const id of RB_HEROES) {
      const h = HEROES.find((x) => x.id === id)!;
      expect(h.planned, id).toBeUndefined();
      expect(heroOffered(h, 'lab'), id).toBe(true);
    }
  });

  for (const id of RB_HEROES) {
    const own = new RegExp(`^hero\\.${id}\\.`);
    test(`${id}: every action of the kit in every phase`, () => {
      pick.setOutfit('base');
      const f = founder(id);
      kitOf(f)!.actions.forEach((a, k) => {
        f.state = MoveState.Attack;
        f.action = k;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          expect(sheetOf(f), `${a.id} @${t}`).toMatch(own);
        }
      });
    });

    test(`${id}: every move with a sheet of its own has it (no fallback to a shared pose)`, () => {
      // Lesson AQ5: two Ultimate files drop a word of the action id (CHOSEN-ROAD, CLEAR-ROAD);
      // a pose file the importer cannot find would leave the move on a shared fallback.
      const own = ['standing', 'aerial', 'ground', 'dash', 'low', 'special', 'ultimate'];
      const f = founder(id);
      for (const a of kitOf(f)!.actions) {
        if (!own.includes(a.category) || a.context === 'script') continue;
        expect(assets[`hero.${id}.pose.${a.category}.${a.id}`], a.id).toBeDefined();
      }
    });

    test(`${id}: movement and reaction states`, () => {
      const f = founder(id);
      for (const s of [
        MoveState.Idle,
        MoveState.Walk,
        MoveState.Air,
        MoveState.Dash,
        MoveState.Down,
      ]) {
        f.state = s;
        expect(sheetOf(f), `state ${s}`).toMatch(own);
      }
      f.state = MoveState.Idle;
      expect(sheetOf(f)).toBe(`hero.${id}.sheet.idle`);
    });

    test(`${id}: every weapon's stance and armed walk, nothing laid over the pose`, () => {
      pick.setOutfit('base');
      expect(HELD.length).toBeGreaterThan(30);
      for (const { w, i } of HELD) {
        const f = founder(id, i);
        // M39e playtest (Guo 2026-12-28): a hand grenade is held in the fist on the plain
        // poses, never in the handwheel carry (it turned into a wheel in hand).
        if (w.id === 'breaching-grenade' || w.id === 'm24-concussion') {
          f.state = MoveState.Idle;
          expect(sheetOf(f), `${w.id} idle`).toMatch(new RegExp(`^hero\\.${id}\\.sheet\\.idle$`));
          expect(pick.heldProp(f)?.cell, `${w.id} in the fist`).toBe(4);
          continue;
        }
        f.state = MoveState.Idle;
        const idle = sheetOf(f);
        expect(idle, `${w.id} idle`).toMatch(new RegExp(`^hero\\.${id}\\.sheet\\.`));
        expect(idle, `${w.id} idle`).not.toBe(`hero.${id}.sheet.idle`);
        // M38c: the seed crate is drawn over the case of the CARGO poses (PROP-RB-CRATES).
        if (w.id !== 'seed-crate')
          expect(pick.heldProp(f), `${w.id} drawn over the pose`).toBeNull();
        f.state = MoveState.Walk;
        const walk = sheetOf(f);
        expect(walk, `${w.id} walk`).toMatch(new RegExp(`^hero\\.${id}\\.sheet\\.[a-z-]+-walk$`));
        if (w.id !== 'seed-crate')
          expect(pick.heldProp(f), `${w.id} carried over the walk`).toBeNull();
      }
    });

    test(`${id}: every weapon action in every phase`, () => {
      pick.setOutfit('base');
      for (const { w, i } of HELD) {
        const f = founder(id, i);
        const kit = kitOf(f)!;
        kit.actions.forEach((a, k) => {
          if (!w.actions.some((x) => x.id === a.id)) return;
          f.state = MoveState.Attack;
          f.action = k;
          for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
            f.stateFrame = t;
            expect(sheetOf(f), `${w.id} ${a.id} @${t}`).toMatch(own);
          }
        });
      }
    });

    test(`${id}: both mounts, every slot and rider state`, () => {
      const ride = {
        state: RiderState.Ride,
        critical: false,
        slot: -1,
        actionAge: 0,
        actionLength: 30,
        steer: 0,
        braking: false,
        frame: 0,
        gallop: true,
        stateAge: 0,
      };
      const views = [
        ride,
        { ...ride, steer: 40 },
        { ...ride, steer: -40 },
        { ...ride, braking: true },
        { ...ride, critical: true },
        { ...ride, state: RiderState.Crash },
        { ...ride, state: RiderState.Downed },
        ...Object.values(MountedSlot).flatMap((slot) =>
          [0, 10, 20, 29].map((age) => ({
            ...ride,
            state: RiderState.Action,
            slot,
            actionAge: age,
          })),
        ),
      ];
      for (const horse of [false, true])
        for (const v of views) {
          const p = heroMountCell(id, v, horse)!;
          expect(p.sheet).toMatch(
            new RegExp(`^hero\\.${id}\\.sheet\\.${horse ? 'horse' : 'mount'}-`),
          );
          const meta = reg.sheet(p.sheet)?.sheet;
          expect(meta, p.sheet).toBeDefined();
          expect(meta!.cells[p.cell], `${p.sheet} ${p.cell}`).toBeTruthy();
        }
    });
  }

  test('Guo 2026-12-27: Chen Yue stands at 85-90 % of Mountain; no run is taller than its idle', () => {
    const drawn = (k: string, c?: number): number => {
      const e = assets[k]!.sheet!;
      const hs = e.cells.filter((x): x is NonNullable<Cell> => !!x).map((x) => x.foot - x.y0);
      const h = c === undefined ? hs.sort((a, b) => a - b)[hs.length >> 1]! : hs[c]!;
      return h * (e.scale ?? 1);
    };
    const mountain = drawn('hero.mountain.sheet.idle', 0);
    const chen = drawn('hero.chen-yue.sheet.idle', 0) / mountain;
    expect(chen).toBeGreaterThanOrEqual(0.85);
    expect(chen).toBeLessThanOrEqual(0.9);
    for (const id of RB_HEROES)
      expect(drawn(`hero.${id}.sheet.run`) / drawn(`hero.${id}.sheet.idle`, 0), id).toBeLessThan(
        0.975,
      );
  });

  test('Guo 2026-12-27: holding the handwheel, the normals shove with the wheel', () => {
    const wheel = WEAPONS.findIndex((w) => w.id === 'handwheel');
    for (const id of RB_HEROES) {
      const f = founder(id, wheel);
      const kit = kitOf(f)!;
      kit.actions.forEach((a, k) => {
        if (!['standing', 'aerial', 'low', 'dash', 'ground'].includes(a.category)) return;
        if (a.context === 'script') return;
        f.state = MoveState.Attack;
        f.action = k;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          expect(sheetOf(f), `${id} ${a.id} @${t}`).toBe(`hero.${id}.sheet.handwheel`);
        }
      });
      // The Specials keep their own pictures.
      const sp = kit.actions.findIndex((a) => a.category === 'special');
      f.action = sp;
      f.stateFrame = 0;
      expect(sheetOf(f)).toMatch(new RegExp(`^hero\\.${id}\\.pose\\.special\\.`));
    }
  });

  test('101 pictures per founder, each file present under a wayfarer- name (lesson AQ1)', () => {
    for (const id of RB_HEROES) {
      const keys = Object.keys(assets).filter((k) => k.startsWith(`hero.${id}.`));
      // 97 manifest sheets + the select render, expressions and portrait (shell) = 100, and the
      // idle from M38a is among the 97: 101 with the portrait's M38a twin counted once.
      expect(keys.length, id).toBeGreaterThanOrEqual(97);
      for (const k of keys) {
        const url = assets[k]!.url;
        expect(url, k).toMatch(new RegExp(`^art/wayfarer-${id}-`));
        expect(existsSync(pub(url)), url).toBe(true);
      }
      for (const name of [`select-${id}`, `expressions-wayfarer-${id}`, shellPortrait(id)])
        expect(existsSync(pub(`art/shell/${name}.webp`)), name).toBe(true);
      expect(shellPortrait(id)).toBe(`portrait-wayfarer-${id}`);
    }
  });

  test('every gameplay sheet keeps the idle scale or a refit within the line-up check', () => {
    for (const id of RB_HEROES) {
      const idle = assets[`hero.${id}.sheet.idle`]!.sheet!.scale!;
      for (const [k, e] of Object.entries(assets)) {
        // M39c: the cargo bike sheets are mounted sheets too (drawn at the mounted scale).
        if (!k.startsWith(`hero.${id}.`) || !e.sheet || /\.(horse|mount|cbike)-/.test(k)) continue;
        const s = e.sheet.scale ?? 1;
        // Lesson AL3: the idle's scale; a sheet drawn larger is refitted by at most 10 %.
        expect(s / idle, k).toBeGreaterThan(0.89);
        expect(s / idle, k).toBeLessThanOrEqual(1.0001);
      }
    }
  });
});
