import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ActionBit, DirBit } from '../src/input/bits';
import { ARENAS } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { METER } from '../src/combat/meter';
import { DEFENSE } from '../src/combat/defense';
import { nonCombatant } from '../src/combat/damage';
import { Result } from '../src/enemies/encounter';
import {
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_PACKAGES,
  opsGenerate,
  opsSignature,
  type OpsManifest,
} from '../src/operations/generate';
import {
  OPS_CACHES,
  OpsCacheBlock,
  OpsPhase,
  opsCacheBlock,
  opsFloorCap,
  opsIsCaptain,
  opsView,
} from '../src/operations/defeat';
import { opsDefeatResult } from '../src/operations/ledger';
import { opsValidate } from '../src/operations/validate';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { opsBotInput } from './opsBot';

/**
 * M41b *Defeat* (plan docs/superpowers/plans/2026-12-30-m41b-random-operations-defeat.md;
 * review 36 checks 6, 7, 11 and 13): the registry arenas, the five acts on the floor, the
 * captain and the withdrawal, the intermissions with unanimous readiness and the caches, co-op
 * split pressure, the Defeat ledger, determinism, and one bot run per Defeat category.
 */
const ALL = opsSignature(OPS_PACKAGES);
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function manifest(seed: number, difficulty = 'medium', players = 1, pool = ALL): OpsManifest {
  const m = opsGenerate({ seed, objective: 'defeat', difficulty, players, pool });
  if (!m) throw new Error('no manifest');
  return m;
}

function world(m: OpsManifest, safe = true, heroes = ['mountain', 'river']): World {
  return createWorld(3, {
    operation: m,
    heroes,
    ...(safe ? { cheats: { hero: [SAFE, SAFE], session: 0 } } : {}),
  });
}

function run(w: World, frames = 60 * 60 * 30, onFrame?: (w: World) => void): World {
  const n = w.ops!.manifest.players;
  for (let i = 0; i < frames && w.encounter!.result === Result.Running; i += 1) {
    step(
      w,
      Array.from({ length: n }, (_, s) => opsBotInput(w, s)),
    );
    onFrame?.(w);
  }
  return w;
}

/** Steps until the operation reaches `phase` (and, given, act `act`). */
function until(w: World, phase: number, act = -2, limit = 60 * 60 * 20): void {
  const n = w.ops!.manifest.players;
  for (let i = 0; i < limit; i += 1) {
    const s = w.ops!;
    if (s.phase === phase && (act === -2 || s.act === act)) return;
    step(
      w,
      Array.from({ length: n }, (_, k) =>
        s.phase === OpsPhase.Intermission ? IDLE : opsBotInput(w, k),
      ),
    );
  }
  throw new Error(`phase ${phase} act ${act} not reached`);
}

describe('M41b registry arenas (review 36 reading c)', () => {
  const ops = ARENAS.filter((a) => a.id.startsWith('ops-arena.'));
  test('one per operation profile, appended after every earlier arena', () => {
    expect(ops.map((a) => a.id)).toEqual(OPS_DATA.arenas.map((a) => a.id));
    const first = ARENAS.findIndex((a) => a.id.startsWith('ops-arena.'));
    expect(first).toBe(ARENAS.length - ops.length);
  });
  test('the place, floor and protected scenery of the source; no waves, story or scripted parts', () => {
    for (const a of ops) {
      const p = OPS_DATA.arenas.find((x) => x.id === a.id)!;
      const src = ARENAS.find((x) => x.id === p.source)!;
      expect(a.width).toBe(p.width);
      expect(a.area).toBe(src.area);
      expect(a.heroX).toBe(p.target.x);
      expect(a.waves).toEqual([]);
      expect(a.stage).toBe(true);
      expect(a.devices).toEqual([]);
      expect(a.surge).toBeNull();
      expect(a.objectives).toBeNull();
      const sc = a.scenery!;
      expect(sc.hazards).toEqual([]);
      expect(sc.movers ?? []).toEqual([]);
      expect(sc.platforms ?? []).toEqual([]);
      expect(sc.stations ?? []).toEqual([]);
      for (const i of sc.items) {
        expect(OPS_DATA.weapons).toContain(i.weapon);
        expect(i.x).toBeLessThan(a.width);
      }
      for (const k of ['custody', 'district', 'survey', 'hidden', 'peace', 'road', 'actors'])
        expect((a as unknown as Record<string, unknown>)[k]).toBeUndefined();
    }
  });
});

describe('M41b the five acts on the floor', () => {
  test('acts enter in order under the floor cap, and the operation clears after act 5', () => {
    const w = world(manifest(12345));
    const cap = opsFloorCap(w);
    let most = 0;
    const acts: number[] = [];
    run(w, undefined, (x) => {
      const standing = x.bodies.filter(
        (b) => b.team === 'enemy' && !b.ko && !nonCombatant(b),
      ).length;
      most = Math.max(most, standing);
      const s = x.ops!;
      if (s.phase === OpsPhase.Act && acts.at(-1) !== s.act) acts.push(s.act);
    });
    expect(w.encounter!.result).toBe(Result.Cleared);
    expect(acts).toEqual([0, 1, 2, 3, 4]);
    expect(most).toBeLessThanOrEqual(cap);
    expect(w.ops!.phase).toBe(OpsPhase.Done);
    expect(w.ops!.clean).toEqual([1, 1, 1, 1, 1]);
  });

  test('every unit of every act enters (or withdraws with its captain)', () => {
    const m = manifest(4242, 'hard');
    const w = world(m);
    const seen = new Set<number>();
    run(w, undefined, (x) => {
      for (const b of x.bodies) if (b.team === 'enemy') seen.add(b.id);
    });
    const total = m.acts.reduce((n, a) => n + a.units.reduce((k, u) => k + u.count, 0), 0);
    expect(seen.size).toBeLessThanOrEqual(total);
    // Only act 5 can end early (its captain down): acts 1 to 4 bring every unit.
    const early = m.acts
      .slice(0, 4)
      .reduce((n, a) => n + a.units.reduce((k, u) => k + u.count, 0), 0);
    expect(seen.size).toBeGreaterThanOrEqual(early);
  });

  test('co-op: one more unit on the floor, the shared budget, the same five acts', () => {
    const solo = world(manifest(77, 'medium', 1));
    const coop = world(manifest(77, 'medium', 2));
    const capOf = (x: World) =>
      OPS_DATA.arenas.find((a) => a.id === x.ops!.manifest.arena)!.pressureCap;
    expect(opsFloorCap(solo)).toBe(capOf(solo));
    expect(opsFloorCap(coop)).toBe(capOf(coop) + OPS_DATA.defeat.coopFloor);
    const sum = (m: OpsManifest) => m.acts.reduce((n, a) => n + a.budget, 0);
    expect(sum(coop.ops!.manifest)).toBeGreaterThan(sum(solo.ops!.manifest));
    run(coop);
    expect(coop.encounter!.result).toBe(Result.Cleared);
  });
});

describe('M41b the Operation Captain and the withdrawal (RO-4)', () => {
  test('act 5 brings its captain first; when he is down his escorts withdraw', () => {
    const m = manifest(2024, 'medium');
    expect(m.acts[4]!.captain).not.toBeNull();
    const w = world(m);
    until(w, OpsPhase.Act, 4);
    // The first unit of act 5 to enter is the captain, and he carries the marker.
    for (let i = 0; i < 600 && w.ops!.captain === 0; i += 1) step(w, [opsBotInput(w, 0)]);
    const cap = w.bodies.find((b) => b.id === w.ops!.captain)!;
    expect(ENEMIES[cap.hero]!.id.startsWith(m.acts[4]!.captain!)).toBe(true);
    expect(opsIsCaptain(w, cap)).toBe(true);
    // Let a few escorts arrive, then the captain goes down.
    for (let i = 0; i < 240; i += 1) step(w, [IDLE]);
    const escorts = w.bodies.filter(
      (b) => b.team === 'enemy' && b.id !== cap.id && !b.ko && !nonCombatant(b),
    ).length;
    expect(escorts).toBeGreaterThan(0);
    cap.health = 0;
    cap.ko = true;
    for (let i = 0; i < 4; i += 1) step(w, [IDLE]);
    expect(w.ops!.captainDown).toBe(true);
    expect(w.ops!.queue).toEqual([]);
    expect(opsIsCaptain(w, cap)).toBe(false);
    for (let i = 0; i < 600; i += 1) step(w, [IDLE]);
    const left = w.bodies.filter((b) => b.team === 'enemy' && !b.ko && !nonCombatant(b));
    expect(
      left.map(
        (b) =>
          `${ENEMIES[b.hero]!.id} ${b.state} ${b.x >> 8} ${b.z >> 8} w${w.ops!.withdrawing.join()}`,
      ),
    ).toEqual([]);
    expect(w.ops!.withdrawn).toBeGreaterThanOrEqual(escorts);
    for (let i = 0; i < 1200 && w.encounter!.result === Result.Running; i += 1) step(w, [IDLE]);
    expect(w.encounter!.result).toBe(Result.Cleared);
  });
});

describe('M41b intermissions and caches (RO-5, §5.5.3)', () => {
  test('caches only after acts 2 and 4; heroes are held; the first open cache is highlighted', () => {
    const w = world(manifest(31, 'medium'));
    until(w, OpsPhase.Intermission, 0);
    expect(opsView(w)!.cacheOffered).toBe(false);
    const h = heroOf(w, 0)!;
    // A move begun before the act ended (a dash, a recoil) runs out first.
    for (let i = 0; i < 40; i += 1) step(w, [IDLE]);
    const x = h.x;
    for (let i = 0; i < 30; i += 1) step(w, [{ ...IDLE, moveX: 1 }]);
    expect(h.x).toBe(x);
    step(w, [{ ...IDLE, pressed: ActionBit.Attack }]);
    until(w, OpsPhase.Intermission, 1);
    expect(opsView(w)!.cacheOffered).toBe(true);
    until(w, OpsPhase.Intermission, 2);
    expect(opsView(w)!.cacheOffered).toBe(false);
    until(w, OpsPhase.Intermission, 3);
    expect(opsView(w)!.cacheOffered).toBe(true);
  });

  test('ownership-aware: a full bar cannot be refilled; a chosen cache restores its share', () => {
    const w = world(manifest(31, 'medium'));
    until(w, OpsPhase.Intermission, 1);
    const h = heroOf(w, 0)!;
    h.health = h.maxHealth;
    h.defense = 10;
    h.meter = METER.max;
    expect(opsCacheBlock(h, 0)).toBe(OpsCacheBlock.HealthFull);
    expect(opsCacheBlock(h, 1)).toBe(OpsCacheBlock.None);
    expect(opsCacheBlock(h, 2)).toBe(OpsCacheBlock.MeterFull);
    const seat = w.ops!.seats[0]!;
    seat.cursor = 0;
    // Attack on a blocked cache takes nothing and does not say ready.
    step(w, [{ ...IDLE, pressed: ActionBit.Attack }]);
    expect(seat.cache).toBe(-1);
    expect(seat.ready).toBe(false);
    step(w, [{ ...IDLE, dirPressed: DirBit.down }]);
    expect(seat.cursor).toBe(1);
    step(w, [{ ...IDLE, pressed: ActionBit.Attack }]);
    expect(seat.cache).toBe(1);
    expect(seat.ready).toBe(true);
    const share = OPS_DATA.caches[1]!.percent;
    expect(h.defense).toBe(10 + Math.trunc((DEFENSE.max * share) / 100));
    expect(OPS_CACHES[seat.cache]).toBe('ops-cache.defense');
    expect(w.ops!.caches.slice(-3)).toEqual([1, 0, 1]);
  });

  test('co-op readiness is unanimous; the time limit takes a cache for a hero who chose none', () => {
    const w = world(manifest(55, 'medium', 2));
    until(w, OpsPhase.Intermission, 1);
    const start = w.ops!.since;
    step(w, [{ ...IDLE, pressed: ActionBit.Attack }, IDLE]);
    expect(w.ops!.seats[0]!.ready).toBe(true);
    for (let i = 0; i < 60; i += 1) step(w, [IDLE, IDLE]);
    expect(w.ops!.phase).toBe(OpsPhase.Intermission);
    // Player 2 never answers: the intermission ends at its limit with a cache for them.
    for (
      let i = 0;
      i < OPS_DATA.defeat.intermission && w.ops!.phase === OpsPhase.Intermission;
      i += 1
    )
      step(w, [IDLE, IDLE]);
    expect(w.ops!.phase).toBe(OpsPhase.Countdown);
    expect(w.ops!.since - start).toBeGreaterThanOrEqual(OPS_DATA.defeat.intermission);
    expect(w.ops!.seats[1]!.cache).toBeGreaterThanOrEqual(0);
  });

  test('both ready skips the rest of the intermission', () => {
    const w = world(manifest(55, 'medium', 2));
    until(w, OpsPhase.Intermission, 0);
    const start = w.ops!.since;
    step(w, [{ ...IDLE, pressed: ActionBit.Attack }, IDLE]);
    step(w, [IDLE, { ...IDLE, pressed: ActionBit.Attack }]);
    step(w, [IDLE, IDLE]);
    expect(w.ops!.phase).toBe(OpsPhase.Countdown);
    expect(w.ops!.since - start).toBeLessThan(10);
  });

  test('a co-op hero down in an act stands up at the intermission', () => {
    const w = world(manifest(55, 'medium', 2));
    until(w, OpsPhase.Act, 0);
    const p2 = heroOf(w, 1)!;
    p2.health = 0;
    p2.ko = true;
    p2.state = MoveState.Defeated;
    until(w, OpsPhase.Intermission, 0);
    expect(p2.ko).toBe(false);
    expect(p2.health).toBe(Math.trunc((p2.maxHealth * OPS_DATA.defeat.reviveAt) / 100));
    expect(w.ops!.clean).toEqual([0]);
  });
});

describe('M41b the Defeat ledger (RO-16)', () => {
  test('a clean clear: 30 for the acts, 15 for the scenery, ranked on 90/75/60', () => {
    const w = run(world(manifest(12345)));
    const r = opsDefeatResult(w)!;
    expect(r.outcome).toBe('cleared');
    expect(r.acts).toBe(5);
    expect(r.clean).toBe(5);
    // Cheat-Assisted: the record is kept, the ledger has no rank (§5.5.6, §10).
    expect(r.cheat).toBe(true);
    expect(r.ledger.overall).toBe('-');
    const obj = r.ledger.lines.find((l) => l.id === 'objective')!;
    expect(obj.points).toBe(
      r.scenery.of === 0 ? 45 : 30 + Math.trunc((15 * r.scenery.intact) / r.scenery.of),
    );
    expect(r.ledger.lines.map((l) => l.id)).toEqual([
      'objective',
      'combat',
      'efficiency',
      'difficulty',
    ]);
    expect(r.ledger.lines.map((l) => l.weight)).toEqual([45, 25, 20, 10]);
  });

  test('without cheats a clear is ranked; a failure has no score and no rank', () => {
    // M41c: generator version 4 drew new places for every seed; 12345 now gives a Stage 7
    // forum where the bot (walking straight) cannot reach a lookout behind scenery.
    const m = manifest(12346, 'easy');
    const w = world(m, false);
    // A clean run without cheats, the heroes kept safe by hand (not a cheat).
    run(w, undefined, (x) => {
      for (const b of x.bodies) if (b.team === 'hero') b.health = b.maxHealth;
    });
    const r = opsDefeatResult(w)!;
    expect(r.outcome).toBe('cleared');
    expect(r.cheat).toBe(false);
    expect(['S', 'A', 'B', 'C']).toContain(r.ledger.overall);
    expect(r.ledger.lines.find((l) => l.id === 'difficulty')!.points).toBe(2);
    const f = world(manifest(12345, 'ultimate'), false);
    for (let i = 0; i < 60 * 60 * 10 && f.encounter!.result === Result.Running; i += 1) {
      for (const b of f.bodies)
        if (b.team === 'hero' && f.ops!.phase === OpsPhase.Act && !b.ko) {
          b.health = 0;
          b.ko = true;
        }
      step(f, [IDLE]);
    }
    const fr = opsDefeatResult(f)!;
    expect(fr.outcome).toBe('failed');
    expect(fr.ledger.overall).toBe('-');
    expect(fr.ledger.points).toBe(0);
  });
});

describe('M41b determinism (RO-13, review 36 check 13)', () => {
  test('the same manifest and inputs give the same world; the manifest is a world option', () => {
    const m = manifest(999, 'hard', 2);
    const a = run(world(m), 60 * 60 * 3);
    const b = run(world(JSON.parse(JSON.stringify(m)) as OpsManifest), 60 * 60 * 3);
    expect(hashWorld(a)).toBe(hashWorld(b));
  });
});

describe('M41b one bot run per Defeat category (RO-23 played layer, lesson O1)', () => {
  for (const difficulty of OPS_DIFFICULTIES)
    for (const players of [1, 2])
      test(`${difficulty}, ${players === 1 ? 'solo' : 'co-op'}`, () => {
        const m = manifest(1000 + players * 7 + difficulty.length, difficulty, players);
        const w = world(m);
        let stall = 0;
        let last = '';
        run(w, 60 * 60 * 30, (x) => {
          const v = opsView(x)!;
          const key = `${v.act}/${v.phase}/${v.remaining}`;
          stall = key === last ? stall + 1 : 0;
          last = key;
          // Stall detector: nothing in the operation changes for two minutes.
          if (stall > 60 * 120) throw new Error(`stalled at ${key} in ${m.arena}`);
        });
        expect(w.encounter!.result).toBe(Result.Cleared);
        expect(w.ops!.clean).toHaveLength(5);
        // One cache per hero after acts 2 and 4, unless every bar of that hero was full.
        expect(w.ops!.caches.length % 3).toBe(0);
        expect(w.ops!.caches.length).toBeLessThanOrEqual(players * 2 * 3);
        expect(w.ops!.caches.length).toBeGreaterThan(0);
      }, 600_000);
});

describe('M41b board extras (Guo 2026-12-30): cover, floor weapons, mounted troublemakers', () => {
  const extras = (
    seed: number,
    o: { cover?: boolean; arms?: boolean; mounted?: boolean },
    d = 'hard',
    players = 1,
  ) => opsGenerate({ seed, objective: 'defeat', difficulty: d, players, pool: ALL, ...o })!;

  test('extras are part of the draw, recorded in the manifest and validated', () => {
    const plain = extras(5150, {});
    expect(plain.extras).toEqual({
      cover: false,
      arms: false,
      mounted: false,
      props: [],
      items: [],
    });
    for (let seed = 0; seed < 200; seed += 1) {
      const m = extras(seed, { cover: true, arms: true, mounted: true });
      expect(m.extras.cover && m.extras.arms && m.extras.mounted).toBe(true);
      expect(opsValidate(m), `${seed}`).toEqual([]);
      const a = OPS_DATA.arenas.find((x) => x.id === m.arena)!;
      expect(m.extras.props.length).toBeLessThanOrEqual(3);
      expect(m.extras.items.length).toBeLessThanOrEqual(3);
      for (const p of [...m.extras.props, ...m.extras.items]) {
        expect(p.x).toBeGreaterThanOrEqual(520);
        expect(p.x).toBeLessThanOrEqual(a.width - 520);
        expect(Math.abs(p.x - a.target.x)).toBeGreaterThanOrEqual(300);
      }
      for (const i of m.extras.items) expect(OPS_DATA.weapons).toContain(i.weapon);
      // Riders only in wide places, from wave 3, at most one per wave.
      m.acts.forEach((act, i) => {
        const n = act.units.reduce(
          (k, u) =>
            k +
            (OPS_DATA.enemies.find((e) => e.kit === u.kit)!.exclude === 'mounted' ? u.count : 0),
          0,
        );
        if (i < 2 || a.width < 2880) expect(n).toBe(0);
        expect(n).toBeLessThanOrEqual(1);
      });
    }
  });

  test('riders appear across the draws, and never without the option', () => {
    let seen = 0;
    for (let seed = 0; seed < 100; seed += 1) {
      const kits = (m: OpsManifest) => m.acts.flatMap((a) => a.units.map((u) => u.kit));
      const rider = (k: string) => OPS_DATA.enemies.find((e) => e.kit === k)!.exclude === 'mounted';
      if (kits(extras(seed, { mounted: true })).some(rider)) seen += 1;
      expect(kits(extras(seed, {})).some(rider)).toBe(false);
    }
    expect(seen).toBeGreaterThan(30);
  });

  test('the world sets out the lent props and the floor weapons; lent props are never protected', () => {
    const m = extras(77, { cover: true, arms: true });
    const w = world(m);
    const base = ARENAS.find((a) => a.id === m.arena)!.scenery!;
    expect(w.environment.breakables.length).toBe(base.breakables.length + m.extras.props.length);
    const lent = w.environment.breakables.slice(base.breakables.length);
    for (const b of lent) expect(b.property ?? 0).toBe(0);
    expect(w.items.length).toBeGreaterThanOrEqual(m.extras.items.length);
  });

  for (const players of [1, 2])
    test(`a bot clears an operation with every extra (${players === 1 ? 'solo' : 'co-op'})`, () => {
      let m: OpsManifest | null = null;
      for (let seed = 300; !m; seed += 1) {
        const c = extras(seed, { cover: true, arms: true, mounted: true }, 'medium', players);
        if (
          c.acts.some((a) =>
            a.units.some(
              (u) => OPS_DATA.enemies.find((e) => e.kit === u.kit)!.exclude === 'mounted',
            ),
          )
        )
          m = c;
      }
      const w = world(m);
      let stall = 0;
      let last = '';
      run(w, 60 * 60 * 30, (x) => {
        const v = opsView(x)!;
        const key = `${v.act}/${v.phase}/${v.remaining}`;
        stall = key === last ? stall + 1 : 0;
        last = key;
        if (stall > 60 * 120) throw new Error(`stalled at ${key} in ${m.arena}`);
      });
      expect(w.encounter!.result).toBe(Result.Cleared);
    }, 600_000);
});
