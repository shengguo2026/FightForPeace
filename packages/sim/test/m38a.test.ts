import { describe, expect, test } from 'vitest';
import {
  HEROES,
  NO_RANK,
  PICKABLE_HEROES,
  RB_CRATES,
  RB_INSERTS,
  RB_PROPERTY,
  RB_TRAVELLERS,
  ROAD_BETWEEN,
  RbCrateCondition,
  RbCrateState,
  RbDisarm,
  RbTruck,
  applyRb,
  heroIndex,
  heroOffered,
  newRbRecord,
  pickable,
  rbFacts,
  roadCaps,
  roadInserts,
  wayfarerGrade,
  type OfferMode,
  type RbEvent,
  type RbMeasures,
  type RbRecord,
} from '../src/index';
import { MISSIONS } from '../src/combat/roster';

/**
 * M38a · The Road Between frame (plan docs/superpowers/plans/2026-12-27-m38a-road-between-
 * frame.md; review 30 checks 2 to 6, 10 and 12): the founders hold roster indices 7 to 9 and
 * are offered by the wayfarer rule; the escort's records follow their ladders through
 * `applyRb` only; the Wayfarer Escort Grade over every reachable fact set.
 */

const FOUNDERS = ['kael', 'soren', 'chen-yue'] as const;
const MODES: OfferMode[] = [
  'lab',
  'package',
  'story',
  'challenge',
  'academy',
  'curated',
  'remix',
  'random',
  'wifi',
  'ordinary',
];

describe('M38a the founders as heroes', () => {
  test('appended to the roster: every earlier index unchanged', () => {
    expect(HEROES.map((h) => h.id)).toEqual([
      'mountain',
      'river',
      'wind',
      'fire',
      'young-sheng-guo',
      'liang-zhen',
      'lin-lan',
      'kael',
      'soren',
      'chen-yue',
    ]);
    expect(FOUNDERS.map((h) => heroIndex(h))).toEqual([7, 8, 9]);
  });

  // M38b imported the sheets and removed `planned` (lesson AC2: this test follows it).
  test('wayfarer access of the road-between package, no longer planned after M38b; Kael waits for Stage 7', () => {
    for (const id of FOUNDERS) {
      const h = HEROES[heroIndex(id)]!;
      expect(h.access).toBe('wayfarer');
      expect(h.package).toBe('road-between');
      expect(h.planned).toBeUndefined();
      expect(pickable(h)).toBe(false);
      expect(PICKABLE_HEROES).not.toContain(id);
    }
    expect(HEROES[heroIndex('kael')]!.storyAfter).toBe('stage7');
    expect(HEROES[heroIndex('soren')]!.storyAfter).toBeUndefined();
  });

  test('every kit has the full structure: 15 normals, counter, three specials, one ultimate, grab family, team', () => {
    for (const id of FOUNDERS) {
      const h = HEROES[heroIndex(id)]!;
      const by = (c: string) => h.actions.filter((a) => a.context === c).length;
      expect(
        by('neutral') + by('chain') + by('air') + by('groundFocus') + by('dash') + by('dashLow'),
      ).toBe(15);
      expect(by('counter')).toBe(1);
      expect(by('special')).toBe(3);
      expect(by('ultimate')).toBe(1);
      expect(by('grab') + by('grabExtension') + by('grabRelease') + by('grabThrow')).toBe(5);
      // M38b: Wayfarer Strike (with another founder) beside Confluence Strike.
      expect(by('team')).toBe(2);
    }
    // Review 29 §4 names (one per founder).
    const names = (id: string) => HEROES[heroIndex(id)]!.actions.map((a) => a.name);
    expect(names('kael')).toContain('The Chosen Road');
    expect(names('soren')).toContain('Clear Road Ahead');
    expect(names('chen-yue')).toContain('Steady Hands');
  });

  test('the offer rule: planned hides everywhere; then package and lab, unlock, Kael after Stage 7', () => {
    const def = (id: string) => ({ ...HEROES[heroIndex(id)]!, planned: undefined });
    const planned = (id: string) => ({ ...HEROES[heroIndex(id)]!, planned: 'M38b' });
    for (const id of FOUNDERS)
      for (const mode of MODES) expect(heroOffered(planned(id), mode, {})).toBe(false);
    const locked = { package: 'road-between' };
    const unlocked = { unlocked: [...FOUNDERS] };
    for (const id of FOUNDERS) {
      const h = def(id);
      expect(heroOffered(h, 'lab')).toBe(true);
      expect(heroOffered(h, 'package', locked)).toBe(true);
      expect(heroOffered(h, 'package', { package: 'reedwater' })).toBe(false);
      for (const mode of ['academy', 'remix', 'random', 'wifi', 'ordinary', 'curated'] as const)
        expect(heroOffered(h, mode, {})).toBe(false);
      for (const mode of ['story', 'challenge'] as const)
        expect(heroOffered(h, mode, { ...unlocked, cleared: ['stage7'] })).toBe(false);
      for (const mode of ['academy', 'remix', 'random', 'wifi', 'ordinary'] as const)
        expect(heroOffered(h, mode, unlocked)).toBe(true);
    }
    expect(heroOffered(def('kael'), 'curated', unlocked)).toBe(false);
    expect(heroOffered(def('kael'), 'curated', { ...unlocked, cleared: ['stage7'] })).toBe(true);
    expect(heroOffered(def('soren'), 'curated', unlocked)).toBe(true);
  });

  test('the Chronicle: fixed trio, solo and co-op pick, available since M38d; no mirror match in the Kael lab', () => {
    const m = MISSIONS.packages.find((p) => p.id === 'chronicle.road-between')!;
    expect(m.heroes).toEqual({
      rule: 'fixed',
      list: ['kael', 'soren', 'chen-yue'],
      soloPick: true,
      coopPick: true,
    });
    expect(m.status).toBe('available');
    expect(m.objective).toBe('escort');
  });
});

// --- the records ----------------------------------------------------------------------------

type Step = [RbEvent, string];
function play(steps: readonly Step[], from = newRbRecord()): RbRecord {
  let r = from;
  for (const [e, src] of steps) {
    const x = applyRb(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const refused = (r: RbRecord, e: RbEvent, src: string) => {
  const x = applyRb(r, e, src);
  return x.ok ? null : x.reason;
};

describe('M38a the escort records', () => {
  test('data: three links, five crates with the story crate, four groups, two ledgers', () => {
    expect(ROAD_BETWEEN.links).toEqual(['camp', 'gorge', 'pass']);
    expect(RB_CRATES).toHaveLength(5);
    expect(RB_CRATES).toContain('crate.cracked');
    expect(RB_TRAVELLERS).toHaveLength(4);
    expect(RB_PROPERTY).toEqual(['route', 'cache-hut']);
  });

  test('authority: an unlisted source is refused for every change', () => {
    const r = newRbRecord();
    expect(refused(r, { kind: 'truck-repair' }, 'cratelifter')).toBe('source');
    expect(refused(r, { kind: 'snatch', crate: 0 }, 'hero')).toBe('source');
    expect(refused(r, { kind: 'deliver' }, 'hero')).toBe('source');
    expect(refused(r, { kind: 'capture' }, 'canon')).toBe('source');
  });

  test('truck: one step per hit, repair only from Damaged and only to Worn', () => {
    let r = newRbRecord();
    expect(refused(r, { kind: 'truck-repair' }, 'hero')).toBe('truck-not-damaged');
    r = play([[{ kind: 'truck-hit' }, 'rockfall']], r);
    expect(r.truck).toBe(RbTruck.Worn);
    r = play([[{ kind: 'truck-hit' }, 'passtout']], r);
    expect(r.truck).toBe(RbTruck.Damaged);
    expect(refused(r, { kind: 'truck-hit' }, 'staffguide')).toBe('truck-damaged');
    r = play([[{ kind: 'truck-repair' }, 'hero']], r);
    expect(r.truck).toBe(RbTruck.Worn);
  });

  test('crates: snatch, rough once, set down, pickup, load; escape is final; nothing after delivery', () => {
    let r = play([
      [{ kind: 'snatch', crate: 1 }, 'cratelifter'],
      [{ kind: 'rough', crate: 1 }, 'cratelifter'],
    ]);
    expect(r.crates[1]).toEqual({
      state: RbCrateState.Snatched,
      condition: RbCrateCondition.Scuffed,
    });
    expect(refused(r, { kind: 'rough', crate: 1 }, 'cratelifter')).toBe('scuffed');
    expect(refused(r, { kind: 'pickup', crate: 1 }, 'hero')).toBe('crate-state');
    r = play(
      [
        [{ kind: 'set-down', crate: 1 }, 'cratelifter'],
        [{ kind: 'pickup', crate: 1 }, 'hero'],
        [{ kind: 'load', crate: 1 }, 'hero'],
      ],
      r,
    );
    expect(r.crates[1]!.state).toBe(RbCrateState.OnTruck);
    r = play(
      [
        [{ kind: 'snatch', crate: 2 }, 'cratelifter'],
        [{ kind: 'escape', crate: 2 }, 'cratelifter'],
      ],
      r,
    );
    expect(r.crates[2]!.state).toBe(RbCrateState.Lost);
    expect(refused(r, { kind: 'snatch', crate: 2 }, 'cratelifter')).toBe('crate-state');
    r = play([[{ kind: 'deliver' }, 'canon']], r);
    expect(r.crates.map((c) => c.state)).toEqual([4, 4, 5, 4, 4]);
    expect(refused(r, { kind: 'deliver' }, 'canon')).toBe('delivered');
    expect(refused(r, { kind: 'snatch', crate: 0 }, 'cratelifter')).toBe('delivered');
    expect(refused(r, { kind: 'snatch', crate: 9 }, 'cratelifter')).toBe('unknown');
  });

  test('travellers, custody, disarm, capture, property and the branch', () => {
    let r = play([[{ kind: 'stumble', group: 0 }, 'passtout']]);
    expect(refused(r, { kind: 'stumble', group: 0 }, 'whistle')).toBe('stumbled');
    r = play([[{ kind: 'left', group: 0 }, 'canon']], r);
    expect(refused(r, { kind: 'left', group: 0 }, 'canon')).toBe('left');
    expect(refused(r, { kind: 'capture' }, 'hero')).toBe('not-disarmed');
    r = play(
      [
        [{ kind: 'disarm', warned: true }, 'hero'],
        [{ kind: 'capture' }, 'hero'],
        [{ kind: 'custody' }, 'hero'],
        [{ kind: 'fled' }, 'canon'],
        [{ kind: 'property', ledger: 1 }, 'hero'],
        [{ kind: 'branch' }, 'hero'],
      ],
      r,
    );
    expect(r.disarm).toBe(RbDisarm.Warned);
    expect(refused(r, { kind: 'disarm', warned: false }, 'hero')).toBe('disarmed');
    expect(refused(r, { kind: 'capture' }, 'hero')).toBe('captured');
    expect(refused(r, { kind: 'branch' }, 'hero')).toBe('branch');
    expect(refused(r, { kind: 'property', ledger: 5 }, 'hero')).toBe('unknown');
    expect([r.custody, r.fled, r.property]).toEqual([1, 1, [0, 1]]);
  });
});

// --- the grade over every reachable fact set ------------------------------------------------

const M = (seconds = 1000, extra: Partial<RbMeasures> = {}): RbMeasures => ({
  seconds,
  cheat: false,
  continued: false,
  partyChanged: false,
  ...extra,
});

/** A crate's end: 0 delivered Intact, 1 delivered Scuffed, 2 lost on the run, 3 left on the road. */
function crateEnd(i: number, end: number): Step[] {
  if (end === 0) return [];
  const snatch: Step[] = [[{ kind: 'snatch', crate: i }, 'cratelifter']];
  if (end === 1)
    return [
      ...snatch,
      [{ kind: 'rough', crate: i }, 'cratelifter'],
      [{ kind: 'set-down', crate: i }, 'cratelifter'],
      [{ kind: 'pickup', crate: i }, 'hero'],
      [{ kind: 'load', crate: i }, 'hero'],
    ];
  if (end === 2) return [...snatch, [{ kind: 'escape', crate: i }, 'cratelifter']];
  return [...snatch, [{ kind: 'set-down', crate: i }, 'cratelifter']];
}
const truckEnd = (end: number): Step[] =>
  end === 0
    ? []
    : end === 1
      ? [[{ kind: 'truck-hit' }, 'rockfall']]
      : end === 2
        ? [
            [{ kind: 'truck-hit' }, 'rockfall'],
            [{ kind: 'truck-hit' }, 'passtout'],
          ]
        : // Damaged, repaired: Worn.
          [
            [{ kind: 'truck-hit' }, 'rockfall'],
            [{ kind: 'truck-hit' }, 'passtout'],
            [{ kind: 'truck-repair' }, 'hero'],
          ];
const groupEnd = (g: number, end: number): Step[] =>
  end === 0
    ? []
    : end === 1
      ? [[{ kind: 'stumble', group: g }, 'passtout']]
      : [[{ kind: 'left', group: g }, 'canon']];
const clear = (warned = true): Step[] => [
  [{ kind: 'disarm', warned }, 'hero'],
  [{ kind: 'capture' }, 'hero'],
  [{ kind: 'deliver' }, 'canon'],
];

describe('M38a Wayfarer Escort Grade', () => {
  test('a perfect run: 100 points, S, the branch adds 5 leaderboard points', () => {
    const r = play([...clear(), [{ kind: 'custody' }, 'hero'], [{ kind: 'branch' }, 'hero']]);
    const g = wayfarerGrade(r, M(1000));
    expect(g.points).toBe(100);
    expect(g.overall).toBe('S');
    expect(g.branchPoints).toBe(5);
    expect(g.leaderboard).toBe(105);
    expect(roadInserts(r)).toEqual(['i01', 'i03', 'i04', 'i05']);
  });

  test('no grade: cheats, a party change, an invalid clear; a continued run is ranked', () => {
    const r = play(clear());
    expect(wayfarerGrade(r, M(1000, { cheat: true })).overall).toBe(NO_RANK);
    expect(wayfarerGrade(r, M(1000, { partyChanged: true })).overall).toBe(NO_RANK);
    expect(wayfarerGrade(r, M(1000, { continued: true })).overall).toBe('S');
    const noCapture = play([[{ kind: 'deliver' }, 'canon']]);
    expect(wayfarerGrade(noCapture, M()).overall).toBe(NO_RANK);
    expect(wayfarerGrade(noCapture, M()).leaderboard).toBe(0);
  });

  test('every reachable fact set: points add up, ranks follow the thresholds, caps apply', () => {
    const g = ROAD_BETWEEN.grade;
    let n = 0;
    const seen = new Set<string>();
    // Crate ends over the five crates (multiset by count of each end, order does not matter).
    const crateSets: number[][] = [];
    for (let a = 0; a <= 5; a += 1)
      for (let b = 0; a + b <= 5; b += 1)
        for (let c = 0; a + b + c <= 5; c += 1)
          crateSets.push([
            ...Array(a).fill(0),
            ...Array(b).fill(1),
            ...Array(c).fill(2),
            ...Array(5 - a - b - c).fill(3),
          ]);
    for (const crates of crateSets)
      for (const truck of [0, 1, 2, 3])
        for (const groups of [
          [0, 0, 0, 0],
          [1, 0, 0, 0],
          [1, 1, 1, 1],
          [2, 0, 0, 0],
          [2, 1, 0, 0],
        ])
          for (const fled of [0, 2, 5])
            for (const warned of [true, false])
              for (const prop of [
                [0, 0],
                [1, 0],
                [3, 0],
                [2, 3],
              ]) {
                const steps: Step[] = [
                  ...crates.flatMap((e, i) => crateEnd(i, e)),
                  ...truckEnd(truck),
                  ...groups.flatMap((e, i) => groupEnd(i, e)),
                  ...Array(fled).fill([{ kind: 'fled' }, 'canon'] as Step),
                  ...prop.flatMap((k, l) =>
                    Array(k).fill([{ kind: 'property', ledger: l }, 'hero'] as Step),
                  ),
                  ...clear(warned),
                ];
                const r = play(steps);
                const f = rbFacts(r);
                for (const secs of [1000, 1300, 1600, 2000]) {
                  const out = wayfarerGrade(r, M(secs));
                  n += 1;
                  // Expected points straight from the spec's table.
                  const intact = crates.filter((e) => e === 0).length;
                  const scuffed = crates.filter((e) => e === 1).length;
                  const lost = 5 - intact - scuffed;
                  const caravan =
                    [15, 9, 3, 9][truck]! + g.crate[0]! * intact + g.crate[1]! * scuffed;
                  const share = groups.map((e) => [100, 50, 0][e]!);
                  const travellers = Math.trunc((25 * share.reduce((x, y) => x + y, 0)) / 4 / 100);
                  const bands = prop.map((k) => (k >= 3 ? 2 : k >= 1 ? 1 : 0));
                  const property = Math.trunc(
                    (8 * bands.map((b) => [100, 50, 0][b]!).reduce((x, y) => x + y, 0)) / 2 / 100,
                  );
                  const conduct = Math.max(0, 12 - 3 * fled) + (warned ? 5 : 0) + property;
                  const eff = [10, 7, 5, 2][[1000, 1300, 1600, 2000].indexOf(secs)]!;
                  const points = caravan + travellers + conduct + eff;
                  expect(out.points).toBe(points);
                  let rank = points >= 90 ? 'S' : points >= 75 ? 'A' : points >= 60 ? 'B' : 'C';
                  const order = ['C', 'B', 'A', 'S'];
                  const capTo = (c: string) => {
                    if (order.indexOf(rank) > order.indexOf(c)) rank = c;
                  };
                  if (lost >= 1) capTo('A');
                  if (bands.includes(2)) capTo('A');
                  if (lost >= 2) capTo('B');
                  if (groups.includes(2)) capTo('B');
                  expect(out.overall).toBe(rank);
                  expect(f.lost).toBe(lost);
                  expect(roadInserts(r).includes('i02')).toBe(scuffed > 0);
                  for (const i of roadInserts(r)) expect(RB_INSERTS).toContain(i);
                  seen.add(out.overall);
                }
              }
    expect(n).toBeGreaterThan(10000);
    expect([...seen].sort()).toEqual(['A', 'B', 'C', 'S']);
  }, 120_000);

  test('the story crate counts as Intact; caps name their cause', () => {
    const r = play([...crateEnd(4, 2), ...clear()]);
    const caps = roadCaps(rbFacts(r));
    expect(caps.map((c) => c.reason)).toEqual(['road.lost']);
    expect(wayfarerGrade(r, M()).overall).toBe('A');
    expect(newRbRecord().crates[4]!.condition).toBe(RbCrateCondition.Intact);
  });
});
