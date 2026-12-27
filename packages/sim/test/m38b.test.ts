/**
 * M38b The three Wayfarer kits (plan docs/superpowers/plans/2026-12-27-m38b-road-between-wayfarer-kits.md;
 * spec 1.0 §8; builder review 30 checks 3 and 5): every action of Kael, Soren and Chen Yue is
 * reachable and plays through, nothing restores Health, each kit keeps its role (Kael pressure,
 * Soren reach, Chen throws and protection), Wayfarer Strike for two founders and Confluence
 * Strike with every other partner, every weapon arms each kit and both mounts carry their own
 * six moves. Determinism across a snapshot.
 */
import { describe, expect, test } from 'vitest';
import { startAction } from '../src/combat/actions';
import { HEROES, heroIndex, heroOffered, kitOf, totalFrames } from '../src/combat/roster';
import { WEAPONS, armedKit } from '../src/combat/armory';
import type { ActionDef, HeroDef } from '../src/combat/types';
import { TEAM_FINISHERS } from '../src/coop/data';
import { finisherFor } from '../src/coop/team';
import { fx } from '../src/math/fixed';
import { mountedKit } from '../src/mounted/pursuit';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { dummyOf } from './bot';
import { hero, idle, inp } from './helpers';

const FOUNDERS = ['kael', 'soren', 'chen-yue'] as const;
const kit = (id: string): HeroDef => HEROES[heroIndex(id)]!;
const act = (id: string, a: string): ActionDef => kit(id).actions.find((x) => x.id === a)!;
const STRIKES = ['neutral', 'chain'];

function solo(id: string, gap = 90): World {
  const w = createWorld(1, { dummies: 1, heroes: [id] });
  step(w, [idle]);
  const d = dummyOf(w);
  const h = hero(w);
  h.x = d.x - fx(gap);
  h.z = d.z;
  h.facing = 1;
  d.facing = -1;
  return w;
}

describe('M38b the founders are heroes of the Lab (review 30 check 3)', () => {
  test('lesson AP4: the sheets are imported, so no founder is planned and the Lab offers each', () => {
    for (const id of FOUNDERS) {
      expect(kit(id).planned, id).toBeUndefined();
      expect(heroOffered(kit(id), 'lab'), id).toBe(true);
      // Every other picker still asks the M38a rule: nothing before the unlock.
      for (const mode of ['story', 'challenge', 'academy', 'remix', 'random', 'curated'] as const)
        expect(heroOffered(kit(id), mode, {}), `${id} ${mode}`).toBe(false);
    }
  });

  test('every action is reachable: an input of its own, a conversion, or a team row', () => {
    for (const id of FOUNDERS) {
      const h = kit(id);
      const inputs = new Set<string>();
      for (const a of h.actions) {
        if (a.context === 'script') {
          const from = h.actions.find((x) => x.convert && h.actions[x.convert.to]?.id === a.id);
          expect(from, `${id} ${a.id} is converted into`).toBeDefined();
          continue;
        }
        if (a.context === 'team') {
          expect(
            TEAM_FINISHERS.some((f) => f.move === a.id),
            `${id} ${a.id} has a team row`,
          ).toBe(true);
          continue;
        }
        // Chain hits are reached through their links from the hit before.
        if (a.context === 'chain') {
          expect(
            h.actions.some((x) => x.links.some((l) => h.actions[l.to]?.id === a.id)),
            `${id} ${a.id} is a link target`,
          ).toBe(true);
          continue;
        }
        const key = `${a.context}/${a.dir}`;
        expect(inputs.has(key), `${id} ${a.id} shares ${key}`).toBe(false);
        inputs.add(key);
      }
    }
  });

  test('every action plays through against a dummy and nothing restores Health', () => {
    for (const id of FOUNDERS) {
      const h0 = kit(id);
      h0.actions.forEach((a, i) => {
        if (a.context === 'team' || a.context === 'script') return;
        const w = solo(id);
        const h = hero(w);
        const d = dummyOf(w);
        const hp = h.health;
        const dhp = d.health;
        startAction(h, i);
        let max = h.health;
        let dmin = d.health;
        let left = false;
        for (let t = 0; t < totalFrames(a) + 60; t += 1) {
          step(w, [idle]);
          max = Math.max(max, h.health);
          dmin = Math.min(dmin, d.health);
          if (h.state !== MoveState.Attack) left = true;
        }
        expect(left, `${id} ${a.id} ends`).toBe(true);
        // (A Lab dummy refills itself when the combo closes; the hero never does.)
        expect(max, `${id} ${a.id} hero Health`).toBeLessThanOrEqual(hp);
        if (STRIKES.includes(a.context) && a.damage > 0)
          expect(dmin, `${id} ${a.id} lands`).toBeLessThan(dhp);
      });
    }
  });

  test('no healing anywhere in the data: no kit action, weapon move or mounted move restores', () => {
    for (const id of FOUNDERS) {
      for (const a of kit(id).actions) {
        expect(a.damage, `${id} ${a.id}`).toBeGreaterThanOrEqual(0);
        expect(
          a.tags.some((t) => /heal|restore/i.test(t)),
          `${id} ${a.id}`,
        ).toBe(false);
      }
      for (const m of mountedKit(heroIndex(id)))
        expect(m.damage, `${id} ${m.id}`).toBeGreaterThanOrEqual(0);
    }
    // Steady Hands restrains and steadies: armour through the startup, a ground window.
    const s = act('chen-yue', 'steady-hands');
    expect(s.armor[1]).toBeGreaterThan(s.armor[0]);
    expect(s.tags).toContain('opensGroundWindow');
  });
});

describe('M38b balance as tested data (review 30 check 5)', () => {
  const standing = (id: string) =>
    kit(id).actions.filter((a) => a.category === 'standing' && a.context !== 'script');
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const reach = (id: string) => mean(standing(id).map((a) => a.hitbox.x + a.hitbox.w));
  const hurt = (id: string, c: string) =>
    mean(
      kit(id)
        .actions.filter((a) => a.category === c)
        .map((a) => a.damage),
    );

  test('Kael is the pressure grappler: short reach, hard standing hits, fast starters', () => {
    expect(reach('kael')).toBeLessThan(reach('chen-yue'));
    expect(hurt('kael', 'standing')).toBeGreaterThan(hurt('chen-yue', 'standing'));
    expect(hurt('kael', 'standing')).toBeGreaterThan(hurt('soren', 'standing'));
    expect(act('kael', 'measured-jab').startup).toBeLessThan(act('soren', 'lead-fouette').startup);
    // Committed air moves weaker than Wind Sentinel's.
    expect(hurt('kael', 'aerial')).toBeLessThan(hurt('wind', 'aerial'));
    expect(kit('kael').health).toBeGreaterThan(kit('soren').health!);
  });

  test('Soren is the long-range kicker: the longest reach, weaker up close', () => {
    expect(reach('soren')).toBeGreaterThan(reach('kael') * 1.3);
    expect(reach('soren')).toBeGreaterThan(reach('chen-yue') * 1.2);
    expect(act('soren', 'shoulder-catch').hitbox.w).toBeLessThan(
      act('kael', 'collar-tie').hitbox.w,
    );
    expect(hurt('soren', 'throw')).toBeLessThan(hurt('kael', 'throw'));
    const u = act('soren', 'clear-road-ahead').hitbox;
    expect(u.x + u.w).toBeGreaterThan(act('kael', 'the-chosen-road').hitbox.w + 100);
  });

  test('Chen Yue is the thrower and protector: the strongest throws, a fast rescue step', () => {
    expect(hurt('chen-yue', 'throw')).toBeGreaterThan(hurt('kael', 'throw'));
    expect(act('chen-yue', 'body-drop').bodyDamage).toBeGreaterThan(
      act('kael', 'lane-toss').bodyDamage,
    );
    expect(act('chen-yue', 'sleeve-grip').startup).toBeLessThanOrEqual(5);
    const r = act('chen-yue', 'rescue-step');
    expect(r.startup).toBeLessThan(act('kael', 'pursuit-combination').startup);
    expect(r.invulnerable[1]).toBeGreaterThanOrEqual(r.startup);
  });
});

describe('M38b team attacks with every partner', () => {
  test('two founders: Wayfarer Strike; a founder and anyone else: Confluence Strike', () => {
    const wayfarer = TEAM_FINISHERS.findIndex((f) => f.id === 'wayfarer-strike');
    const confluence = TEAM_FINISHERS.findIndex((f) => f.id === 'confluence');
    expect(wayfarer).toBeGreaterThanOrEqual(0);
    for (const a of FOUNDERS)
      for (const b of HEROES.map((h) => h.id)) {
        if (a === b) continue;
        const w = createWorld(1, { dummies: 1, heroes: [a, b] });
        step(w, [idle, idle]);
        const both = (FOUNDERS as readonly string[]).includes(b);
        const got = finisherFor(hero(w, 0), hero(w, 1));
        const fin = TEAM_FINISHERS[got]!;
        // The Stage 5 heroes keep Two Defenders only together; with a founder, Confluence.
        expect(got, `${a}+${b}`).toBe(both ? wayfarer : confluence);
        // Each side performs its own kit's move.
        for (const s of [0, 1]) {
          const k = kitOf(hero(w, s))!;
          expect(
            k.actions.some((x) => x.id === fin.move && x.category === 'team'),
            `${a}+${b} slot ${s}`,
          ).toBe(true);
        }
      }
  });
});

describe('M38b armed and mounted kits', () => {
  test('every weapon arms each founder with the weapon’s own actions', () => {
    for (const id of FOUNDERS) {
      const base = kit(id);
      WEAPONS.forEach((w, i) => {
        const k = armedKit(base, `hero/${heroIndex(id)}`, i);
        for (const a of w.actions)
          if (!w.as?.[id])
            expect(
              k.actions.some((x) => x.id === a.id),
              `${id} ${w.id} ${a.id}`,
            ).toBe(true);
      });
    }
  });

  test('horse and motorbike: six moves of their own per founder, one per slot', () => {
    for (const id of FOUNDERS) {
      const m = mountedKit(heroIndex(id));
      expect(m.map((a) => a.slot)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(new Set(m.map((a) => a.id)).size).toBe(6);
      expect(m[0]!.id).not.toBe(mountedKit(0)[0]!.id);
    }
  });
});

describe('M38b determinism', () => {
  test('two founders in co-op against dummies: same hash across a snapshot', () => {
    const script = (t: number): FrameInput[] => [
      inp({ moveX: t % 90 < 30 ? 1 : 0, pressed: t % 7 === 0 ? 1 : 0 }),
      inp({ moveX: t % 70 < 20 ? -1 : 0, pressed: t % 11 === 0 ? 1 : 0 }),
    ];
    const make = () => createWorld(9, { dummies: 2, heroes: ['soren', 'chen-yue'] });
    const a = make();
    for (let t = 0; t < 400; t += 1) step(a, script(t));
    const snap = snapshotWorld(a);
    for (let t = 400; t < 900; t += 1) step(a, script(t));
    const b = make();
    for (let t = 0; t < 900; t += 1) step(b, script(t));
    expect(hashWorld(b)).toBe(hashWorld(a));
    const c = restoreWorld(snap);
    for (let t = 400; t < 900; t += 1) step(c, script(t));
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});
