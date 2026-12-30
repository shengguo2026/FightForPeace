import { describe, expect, test } from 'vitest';
import { ARENAS } from '../src/enemies/data';
import { STAGES, restoreCheckpoint, stageResults } from '../src/stage/run';
import { type FrameInput, ItemState, MoveState, RunPhase, type World } from '../src/world/types';
import { kitOf } from '../src/combat/roster';
import { enter } from '../src/combat/reactions';
import { fx } from '../src/math/fixed';
import { WEAPONS } from '../src/combat/armory';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { Cheat } from '../src/cheats/cheats';
import { HEROES } from '../src/combat/roster';
import { LedgerState, ZoneState } from '../src/shared/m33state';
import { KEY_TARGETS, reedwaterLedgers } from '../src/stage/reedwater';
import { reedwaterBotInput } from './reedwaterBot';

/**
 * M33b *No Escape at Reedwater* as a mission (plan
 * docs/superpowers/plans/2026-12-11-m33b-reedwater-mission.md): the beat graph, the load
 * order, the population, tools and provisions, the checkpoints and their snapshot, Lin's
 * guest access, determinism.
 */
const RW = STAGES.find((s) => s.id === 'reedwater')!;
const beatOf = (id: string) => RW.beats.findIndex((b) => b.id === id);
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

function world(heroes: string[], opts: { seed?: number; beat?: number; safe?: boolean } = {}) {
  return createWorld(opts.seed ?? 7, {
    stage: 'reedwater',
    difficulty: 'medium',
    heroes,
    beat: opts.beat ?? 0,
    ...(opts.safe === false ? {} : { cheats: { hero: heroes.map(() => SAFE), session: 0 } }),
  });
}

function play(w: World, until: (w: World) => boolean, max = 60 * 60 * 30): void {
  const n = w.playerHero.length;
  for (let i = 0; i < max && !until(w) && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      Array.from({ length: n }, (_, s) => reedwaterBotInput(w, s, { branches: true })),
    );
}

/** The mandatory beats' arenas. */
function spine() {
  return RW.beats.filter((b) => !b.branch && b.arena >= 0).map((b) => ARENAS[b.arena]!);
}

describe('the route as data', () => {
  test('five links, twelve beats, two branches returning to the next mandatory beat', () => {
    expect(RW.beats.map((b) => b.id)).toEqual([
      'market-toll-line',
      'market-evacuation',
      'toll-office',
      'warehouse-approach',
      'relay-control',
      'crane-yard-entry',
      'winch-control',
      'line-store',
      'loading-approach',
      'bike-captain',
      'toll-run',
      'ferry-deck',
    ]);
    expect(RW.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'right-to-passage',
      'secure-every-line',
    ]);
    // Branch exits: the branch first, the next mandatory beat second; branches rejoin it.
    expect(RW.beats[beatOf('market-evacuation')]!.next).toEqual([
      beatOf('toll-office'),
      beatOf('warehouse-approach'),
    ]);
    expect(RW.beats[beatOf('toll-office')]!.next).toEqual([beatOf('warehouse-approach')]);
    expect(RW.beats[beatOf('winch-control')]!.next).toEqual([
      beatOf('line-store'),
      beatOf('loading-approach'),
    ]);
    // Checkpoints: CP1 after Ivo, CP2 after Hu (either way), CP3 after Nadia, CP4 the deck.
    expect(RW.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'crane-yard-entry',
      'line-store',
      'loading-approach',
      'toll-run',
      'ferry-deck',
    ]);
    expect(RW.beats[RW.beats.length - 1]!.evidence).toBeTruthy();
    expect(RW.roster).toEqual(['mountain', 'river', 'wind', 'fire']);
    expect(RW.guests).toEqual(['lin-lan']);
    expect(RW.notApplicable).toEqual(['STEADYRIDE', 'SAFEPASSAGE']);
  });

  test('load order: every Reedwater arena after every earlier arena', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.findIndex((id) => id.startsWith('rw-'));
    expect(first).toBeGreaterThan(0);
    const earlier = ids
      .slice(first)
      .filter(
        (id) =>
          !id.startsWith('rw-') &&
          !id.startsWith('reedwater.') &&
          !/^(lab-m34-|mr-|medicineroad\.|lab-m36-|s6-|stage6\.|lab-m37-|vs-|vanishingsurvey\.|lab-m38-|rb-|roadbetween\.|lab-m39-|s7-|stage7\.|lab-m40-|s8-|stage8\.|ops-arena\.)/.test(
            id,
          ),
      );
    expect(earlier).toEqual([]);
    for (const b of RW.beats) expect(b.arena).toBeGreaterThanOrEqual(first);
  });

  test('population (decision 5): 17 / 23 / 26 / 28 / 31; co-op adds ordinary pressure only', () => {
    const LEADS = ['relaylt', 'winchlt', 'bikecpt', 'lockcpt', 'ferryfeint', 'cassian'];
    const count = (d: number, coop: boolean) =>
      spine().reduce(
        (n, a) =>
          n +
          a.waves
            .flatMap((w) => w.enemies)
            .filter((e) => e.minDifficulty <= d && (coop || !e.coop) && e.kit !== 'cassian').length,
        0,
      );
    expect([0, 1, 2, 3, 4].map((d) => count(d, false))).toEqual([17, 23, 26, 28, 31]);
    for (const d of [0, 1, 2, 3, 4]) {
      const extra = count(d, true) - count(d, false);
      expect(extra / count(d, false)).toBeGreaterThan(0.2);
      expect(extra / count(d, false)).toBeLessThan(0.5);
    }
    // Co-op never duplicates a lieutenant, specialist or the boss.
    for (const a of spine())
      for (const e of a.waves.flatMap((w) => w.enemies))
        if (e.coop) expect(LEADS, `${a.id} ${e.kit}`).not.toContain(e.kit);
    // Ferry Feinters from Extreme, the Lockdown Captain only on Ultimate, never on the deck.
    for (const a of spine())
      for (const e of a.waves.flatMap((w) => w.enemies)) {
        if (e.kit === 'ferryfeint') expect(e.minDifficulty).toBeGreaterThanOrEqual(3);
        if (e.kit === 'lockcpt') expect(e.minDifficulty).toBe(4);
      }
    const deck = ARENAS[RW.beats[beatOf('ferry-deck')]!.arena]!;
    expect(deck.waves.flatMap((w) => w.enemies).map((e) => e.kit)).toEqual(['cassian']);
  });

  test('every custody arena names its officer and medic; key targets are custody: key', () => {
    for (const a of ARENAS.filter((x) => x.id.startsWith('rw-')))
      expect(a.custody, a.id).toBeTruthy();
    expect(KEY_TARGETS).toEqual(['relaylt', 'winchlt', 'bikecpt', 'cassian']);
  });

  test('Lin Lan is a guest of the Reedwater package', () => {
    const lin = HEROES.find((h) => h.id === 'lin-lan')!;
    expect(lin.access).toBe('guest');
    expect(lin.guest).toBe('reedwater');
  });
});

describe('checkpoints and snapshots', () => {
  test('CP1 holds the Ledger and the zone; a restore never improves it', () => {
    const w = world(['mountain']);
    play(w, (x) => x.run!.beat === beatOf('crane-yard-entry') && !!x.run!.checkpoint);
    expect(w.run!.beat).toBe(beatOf('crane-yard-entry'));
    const cp = w.run!.checkpoint!;
    expect(cp.beat).toBe(beatOf('crane-yard-entry'));
    const rw = cp.journey!.rw!;
    expect(rw.ledger[0]).not.toBe(LedgerState.Active);
    expect(rw.custody & 1).toBe(1);
    expect(rw.zones.some((z) => z.state === ZoneState.Cleared)).toBe(true);
    // Worse after the checkpoint: the restore keeps it (lesson O2).
    const now = w.run!.journey!.rw!;
    now.incidents = 2;
    restoreCheckpoint(w);
    expect(w.run!.journey!.rw!.incidents).toBe(2);
    expect(w.run!.journey!.rw!.ledger[0]).toBe(rw.ledger[0]);
  });

  test('the journey is deterministic and survives a snapshot mid-mission', () => {
    const a = world(['river'], { seed: 5 });
    const b = world(['river'], { seed: 5 });
    play(a, () => false, 60 * 200);
    play(b, () => false, 60 * 200);
    expect(a.run!.beat).toBeGreaterThan(2);
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    for (let i = 0; i < 600; i += 1) {
      const input = [reedwaterBotInput(a, 0, { branches: true })];
      step(a, input);
      step(c, input);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
  });

  test('the deck: a clear records the four custodies and the evidence', () => {
    const w = world(['fire'], { beat: beatOf('toll-run') });
    play(w, () => false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.journey!.reedwater!.custody).toContain('cassian');
    expect(['interrupted', 'success', 'ready']).toContain(r.journey!.reedwater!.gate);
  });
});

describe('the evidence is a collectable (Guo 2026-12-13)', () => {
  test('a hero who touches the forged permits collects them: gone, never held, recorded', () => {
    const w = world(['mountain'], { beat: beatOf('toll-office') });
    for (let i = 0; i < 5; i += 1) step(w, [IDLE]);
    const item = w.items.find((it) => it.state === ItemState.Ground && isPermits(it.def));
    expect(item).toBeDefined();
    const hero = w.bodies.find((b) => b.team === 'hero')!;
    hero.x = item!.x;
    hero.z = item!.z;
    step(w, [IDLE]);
    const left = w.items.find((it) => it.id === item!.id);
    expect(left === undefined || left.state === ItemState.Gone).toBe(true);
    expect(hero.item).toBe(0);
    expect(w.run!.journey!.rw!.evidence & 1).toBe(1);
    expect(reedwaterLedgers(w.run!, RW)!.evidence).toEqual(['rw-permits']);
  });
});

function isPermits(def: number): boolean {
  return WEAPONS[def]?.id === 'rw-permits';
}

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

describe('a fleeing enemy leaves the arena (Guo 2026-12-13)', () => {
  test('a runner fleeing into the market crate stack steps round it and leaves', () => {
    const w = world(['wind'], { beat: beatOf('market-evacuation') });
    for (let i = 0; i < 2000 && !w.bodies.some((b) => kitOf(b)?.id === 'signalrunner'); i += 1)
      step(w, [{ ...IDLE, moveX: 1 }]);
    const r = w.bodies.find((b) => kitOf(b)?.id === 'signalrunner')!;
    // Right in front of the crate (x 2600, z 940) on its line.
    r.x = fx(2480);
    r.z = fx(940);
    enter(r, MoveState.Flee, 0);
    for (let i = 0; i < 600 && w.bodies.includes(r); i += 1) step(w, [IDLE]);
    expect(w.bodies.includes(r)).toBe(false);
  });
});
