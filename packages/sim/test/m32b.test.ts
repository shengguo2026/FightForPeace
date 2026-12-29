import { describe, expect, test } from 'vitest';
import { heroIndex } from '../src/combat/roster';
import { ARENAS } from '../src/enemies/data';
import { CORRIDORS } from '../src/mounted/pursuit';
import { STAGES, restoreCheckpoint, stageResults } from '../src/stage/run';
import { RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { stage3BotInput } from './stage3Bot';

/**
 * M32b Stage 5 *The Bell Before Dawn* (Stage 5 spec; plan
 * docs/superpowers/plans/2026-12-06-m32b-stage5-journey.md): the route as data, the registry
 * order, the population, the grade, the four ledgers in the results, the injury exactly once
 * in every route, the hand-over and the supporter, the transition snapshot, determinism.
 */
const S5 = STAGES.find((s) => s.id === 'stage5')!;
const SHENG = 'young-sheng-guo';
const LIANG = 'liang-zhen';
const MAX = 60 * 60 * 40;

/** How many players a test world has (the second joins with their first input). */
const PLAYERS = new WeakMap<World, number>();

function world(heroes: string[], opts: { seed?: number; beat?: number } = {}): World {
  const w = createWorld(opts.seed ?? 7, {
    stage: 'stage5',
    difficulty: 'medium',
    heroes,
    beat: opts.beat ?? 0,
  } as never);
  PLAYERS.set(w, heroes.length);
  return w;
}

/** Plays with the heroes kept on their feet (the route, not the bot's fighting). */
function play(
  w: World,
  branches: boolean,
  until: (x: World) => boolean = () => false,
  frames = MAX,
): number {
  const n = PLAYERS.get(w) ?? 1;
  let i = 0;
  for (; i < frames && w.run!.phase !== RunPhase.Complete && !until(w); i += 1) {
    for (const b of w.bodies) if (b.team === 'hero' && !b.ko) b.health = b.maxHealth;
    step(
      w,
      Array.from({ length: n }, (_, s) => stage3BotInput(w, s, { branches })),
    );
  }
  return i;
}

const beatOf = (id: string) => S5.beats.findIndex((b) => b.id === id);

/** The main-route arenas (branches aside). */
const spine = () =>
  S5.beats
    .filter((b) => !b.branch && b.arena !== undefined && b.arena >= 0)
    .map((b) => ARENAS[b.arena!]!);

describe('M32b Stage 5 route', () => {
  test('fifteen beats, two branches, five checkpoints, Rovan withdraws once', () => {
    expect(S5.beats.map((b) => b.id)).toEqual([
      'ledger-annex',
      'weight-mismatch',
      'false-colours',
      'old-gate',
      'relay-ride',
      'reserve',
      'ledger-holds',
      'buckets',
      'wagon-passage',
      'riders',
      'storehouse-line',
      'interception',
      'warning-endures',
      'last-approach',
      'road-cutter',
    ]);
    expect(S5.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'ledger-holds',
      'warning-endures',
    ]);
    expect(S5.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'weight-mismatch',
      'relay-ride',
      'wagon-passage',
      'interception',
      'road-cutter',
    ]);
    for (const b of S5.beats) {
      if (b.id === 'relay-ride') {
        expect(b.corridor).toBe('s5-relay-ride');
        continue;
      }
      expect(ARENAS[b.arena!]!.id).toBe(`s5-${b.id}`);
    }
    expect(S5.beats.filter((b) => b.withdraw).map((b) => [b.id, b.withdraw])).toEqual([
      ['interception', 'rovan-withdraws'],
    ]);
    expect(S5.roster).toEqual([SHENG, LIANG]);
  });

  test('registry order is append only: the Stage 5 arenas come after the M32a Lab rooms (G1)', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.findIndex((a) => a.startsWith('s5-'));
    const lastLab = ids.map((a) => a.startsWith('lab-m32')).lastIndexOf(true);
    expect(first).toBeGreaterThan(lastLab);
    // M34d appends the Medicine Road's Harrier Run after it, M36c the Courier Pursuit.
    const c = CORRIDORS.map((x) => x.id).filter(
      (x) =>
        !x.startsWith('mr-') &&
        x !== 'pursuit-s6' &&
        x !== 'pursuit-s7' &&
        !x.startsWith('pursuit-s8'),
    );
    expect(c.indexOf('s5-relay-ride')).toBe(c.length - 1);
    expect(c.indexOf('s5-relay-ride')).toBeGreaterThan(c.indexOf('relay-test-ride'));
  });

  test('every breakable structure stands in the back row (lesson O1)', () => {
    for (const a of spine())
      for (const b of a.scenery?.breakables ?? [])
        if (!b.unbreakable) expect(b.z, `${a.id} ${b.name ?? b.x}`).toBeLessThanOrEqual(710);
  });

  test('population (§10.4): solo 18 / 24 / 30 / 34 / 38 ordinary enemies, co-op more', () => {
    const count = (d: number, coop: boolean) =>
      spine().reduce(
        (n, a) =>
          n +
          a.waves
            .flatMap((w) => w.enemies)
            .filter((e) => e.minDifficulty <= d && (coop || !e.coop) && e.kit !== 'rovan').length,
        0,
      );
    expect([0, 1, 2, 3, 4].map((d) => count(d, false))).toEqual([18, 24, 30, 34, 38]);
    for (const d of [0, 1, 2, 3, 4]) expect(count(d, true)).toBeGreaterThan(count(d, false));
  });

  test('the grade is 30 / 25 / 20 / 10 / 10 / 5, S 90, A 75, B 60; SAFEPASSAGE is not applicable', () => {
    const g = S5.grade!;
    expect(g.categories.map((c) => [c.id, c.measure, c.weight])).toEqual([
      ['combat', 'combat', 30],
      ['people', 'people', 25],
      ['reserve', 'reserve', 20],
      ['infrastructure', 'collateral', 10],
      ['transport', 'transport', 10],
      ['boss', 'boss', 5],
    ]);
    expect(g.ranks).toEqual([90, 75, 60]);
    expect(S5.notApplicable).toEqual(['SAFEPASSAGE']);
  });
});

describe('M32b ledgers, the injury and the hand-over', () => {
  test('solo Sheng: the canon runs to custody, the four ledgers are in the results', () => {
    const w = world([SHENG]);
    play(w, true);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.capture).toBeTruthy();
    const l = r.journey!.stage5!;
    expect(l.warning).toBe(true);
    expect(l.injured).toBe(true);
    expect(l.anchors.map((a) => a.id)).toEqual([
      'su-yan-receipts',
      'concealed-weapons',
      'brann-testimony',
      'route-records',
    ]);
    expect(l.reserve.map((x) => x.id)).toEqual(['grain', 'seed', 'medicine', 'tools', 'strongbox']);
    expect(['contained', 'strained']).toContain(l.perimeter);
    expect(l.supporter).toBe(-1);
    // The epilogue keeps its fixed order; only the inserts vary.
    const cards = r.epilogue.map((c) => c.split('.')[0]);
    expect(cards[0]).toBe('capture');
    expect(cards.slice(-4)).toEqual(['oren', 'reckoning', 'present', 'stage6']);
  });

  test('solo Liang: the injury hands the fight to Sheng, once; the checkpoint becomes the snapshot', () => {
    const w = world([LIANG], { beat: beatOf('interception') });
    play(w, false, (x) => !!x.run!.journey!.s5!.injured);
    expect(w.run!.journey!.s5!.injured).toBe(1);
    // The transition snapshot: this beat, with Rovan's values (or his carried record).
    const cp = w.run!.checkpoint!;
    expect(cp.beat).toBe(beatOf('interception'));
    expect(cp.journey!.s5!.injured).toBe(1);
    // A restore never repeats the injury nor returns Liang.
    restoreCheckpoint(w);
    expect(w.m32!.injured).toBe(true);
    const heroes = w.bodies.filter((b) => b.team === 'hero' && !b.ko);
    expect(heroes.map((h) => h.hero)).toEqual([heroIndex(SHENG)]);
    play(w, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    expect(stageResults(w)!.journey!.stage5!.injured).toBe(true);
  });

  test('co-op: Liang’s player becomes the Field Protector; the defeat check ignores him', () => {
    const w = world([SHENG, LIANG], { beat: beatOf('interception') });
    play(w, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const l = stageResults(w)!.journey!.stage5!;
    expect(l.injured).toBe(true);
    expect(l.supporter).toBe(1);
  });

  test('the journey is deterministic and survives a snapshot mid-stage', () => {
    const a = world([SHENG], { seed: 5 });
    const b = world([SHENG], { seed: 5 });
    play(a, true, undefined, 60 * 200);
    play(b, true, undefined, 60 * 200);
    expect(a.run!.beat).toBeGreaterThan(2);
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    for (let i = 0; i < 600; i += 1) {
      // The bot keeps its own memory per world: both worlds take the same input.
      const input = [stage3BotInput(a, 0, { branches: true })];
      step(a, input);
      step(c, input);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});
