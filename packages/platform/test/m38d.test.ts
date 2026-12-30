import { describe, expect, test } from 'vitest';
import { STAGES, type StageResults } from '@ffp/sim';
import {
  ACADEMY_ROUTES,
  ACHIEVEMENTS,
  MUSEUM,
  SUSPEND_STAGES,
  achievementMet,
  completeMissionStage,
  completeStage,
  contentIdOf,
  createProfile,
  grantRankRewards,
  guestFacts,
  missionHeroes,
  missionPackage,
  missionState,
  museumState,
  operationPool,
  packageOpen,
  practiceHeroes,
  settleRun,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M38d *The Road Between* on the platform (plan docs/superpowers/plans/2026-12-27-m38d-road-
 * between-chronicle.md; spec §3, §10, §13): the Chronicle launches after Stage 6 with the three
 * founders; its clear unlocks them (Kael never in Curated Missions before Stage 7), authenticates
 * the Chronicle and opens its Remix; the four achievements, the Three Paths emblem and the
 * title; the Museum record; Kael's Chosen Road after the clear. The picker rules change (lesson
 * AC2).
 */
const RB = 'chronicle.road-between';
const REMIX = 'remix.road-between';
const FOUNDERS = ['kael', 'soren', 'chen-yue'];

function road(over: Record<string, unknown> = {}, awards: Record<string, boolean> = {}) {
  return {
    truck: 'sound',
    crates: [],
    travellers: [],
    custody: 9,
    fled: 0,
    disarm: 'warned',
    captured: true,
    delivered: true,
    property: [],
    branch: true,
    seconds: 1500,
    branchSeconds: 200,
    causes: [],
    inserts: [],
    integrity: 'standard',
    valid: true,
    score: 95_000,
    branchPoints: 5,
    awards: { eligible: true, returnedFees: true, cleanHands: true, ...awards },
    highlights: [],
    archive: { solo: 1, coop: 0, party: -1, rejoin: -1 },
    players: 1,
    ...over,
  };
}

function results(
  over: Partial<StageResults> = {},
  r: Record<string, unknown> = {},
  awards: Record<string, boolean> = {},
) {
  return {
    stage: 'roadbetween',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 85,
    capped: null,
    score: 85_000,
    stats: {
      frames: 1500 * 60,
      defeated: 20,
      surrendered: 9,
      fled: 0,
      damageTaken: 900,
      food: 4,
      downs: 0,
      revives: 0,
      reciprocal: 0,
      accord: 0,
      calls: 0,
      callsBroken: 0,
      breachesStopped: 0,
      breachesDone: 0,
      grenadeDamage: 0,
      workersFreed: 0,
      clues: 0,
      evidence: 1,
      bestHits: 12,
      bestDamage: 300,
    },
    continuesUsed: 0,
    workersTotal: 0,
    cluesTotal: 0,
    standard: true,
    cheatAssisted: false,
    cheatCodes: [],
    cheatFirstBeat: -1,
    preservation: null,
    response: null,
    branches: [{ id: 'returned-fees', outcome: 1 }],
    capture: null,
    epilogue: [],
    aids: [],
    journey: { road: road(r, awards) },
    ...over,
  } as unknown as StageResults;
}

function report(r: StageResults, hero = 'kael'): RunReport {
  return {
    contentId: RB,
    results: r,
    mode: 'solo',
    heroes: [hero],
    hero,
    loadout: [],
    gameVersion: '0.38.3',
  };
}

function afterStage6(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.road-between.${id}`)!;

describe('M38d package', () => {
  test('the Chronicle is installed, opens after Stage 6 and offers only the founders', () => {
    const m = missionPackage(RB)!;
    expect(m.status).toBe('available');
    expect(m.stage).toBe('roadbetween');
    expect(contentIdOf('roadbetween')).toBe(RB);
    expect(missionState(createProfile('Guo', 'en'), m)).toBe('locked');
    expect(missionState(afterStage6(), m)).toBe('open');
    expect(missionHeroes(m, 1).eligible).toEqual(FOUNDERS);
    expect(missionHeroes(m, 2).eligible).toEqual(FOUNDERS);
    expect(STAGES.find((s) => s.id === 'roadbetween')!.notApplicable).toEqual(['STEADYRIDE']);
    expect(SUSPEND_STAGES).toContain('roadbetween');
    // The Remix waits for the Chronicle's clear.
    expect(missionState(afterStage6(), missionPackage(REMIX)!)).toBe('locked');
  });
});

describe('M38d unlocks (§3, lesson AC2)', () => {
  test('before the clear the founders are offered nowhere but their Chronicle', () => {
    const p = afterStage6();
    const f = guestFacts(p);
    for (const h of FOUNDERS) {
      expect(practiceHeroes(p, ['mountain'], f), h).not.toContain(h);
      // M41a follow-up (Guo, 2026-12-30): Random Operations offers every playable hero.
      expect(operationPool(p).heroes, h).toContain(h);
    }
  });

  test('the clear unlocks the three founders, authenticates the Chronicle and opens the Remix', () => {
    const p = afterStage6();
    const c = completeMissionStage(p, missionPackage(RB)!, results(), 5);
    expect(c.heroes).toEqual(FOUNDERS);
    expect(c.unlocked).toEqual(expect.arrayContaining([`chronicle:${RB}`, `opened:${REMIX}`]));
    expect(missionState(p, missionPackage(REMIX)!)).toBe('open');
    const f = guestFacts(p);
    // Free Practice, Random Ops and every Remix offer all three.
    for (const h of FOUNDERS) {
      expect(practiceHeroes(p, ['mountain'], f), h).toContain(h);
      expect(operationPool(p).heroes, h).toContain(h);
      expect(missionHeroes(missionPackage(REMIX)!, 1, f).eligible, h).toContain(h);
    }
    // Curated Missions: Soren and Chen Yue, Kael only after Stage 7 (spoiler rule Y2).
    const curated = missionHeroes(missionPackage('curated.vanishing-survey')!, 1, f).eligible;
    expect(curated).toContain('soren');
    expect(curated).toContain('chen-yue');
    expect(curated).not.toContain('kael');
    expect(
      missionHeroes(missionPackage('curated.vanishing-survey')!, 1, {
        ...f,
        cleared: [...(f.cleared ?? []), 'stage7'],
      }).eligible,
    ).toContain('kael');
    // A second clear writes nothing again.
    expect(completeMissionStage(p, missionPackage(RB)!, results(), 6).heroes).toBeUndefined();
  });
});

describe('M38d achievements (§13)', () => {
  test('four achievements with the spec names, none needing co-op', () => {
    const list = ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.road-between.'));
    expect(list.map((a) => a.name)).toEqual([
      'The Road Between',
      'The Returned Fees',
      'Clean Hands',
      'Three Who Walk Together',
    ]);
    for (const a of list) expect(a.rule.coop ?? false, a.id).toBe(false);
  });

  test('each rule reads its own verdict', () => {
    const p = afterStage6();
    expect(achievementMet(p, ach('clear'), report(results()))).toBe(true);
    expect(achievementMet(p, ach('returned-fees'), report(results()))).toBe(true);
    expect(
      achievementMet(p, ach('returned-fees'), report(results({ branches: [] as never }))),
    ).toBe(false);
    expect(achievementMet(p, ach('clean-hands'), report(results()))).toBe(true);
    expect(
      achievementMet(p, ach('clean-hands'), report(results({}, {}, { cleanHands: false }))),
    ).toBe(false);
  });

  test('Three Who Walk Together needs a clear with each founder', () => {
    const p = afterStage6();
    expect(settleRun(p, report(results(), 'kael'), 1).achievements).not.toContain(
      'ach.road-between.three-together',
    );
    expect(settleRun(p, report(results(), 'soren'), 2).achievements).not.toContain(
      'ach.road-between.three-together',
    );
    expect(settleRun(p, report(results(), 'chen-yue'), 3).achievements).toContain(
      'ach.road-between.three-together',
    );
  });

  test('a Standard or Continued clear pays; Party Changed and Cheat-Assisted keep only access', () => {
    const c = afterStage6();
    const sc = settleRun(c, report(results({ continuesUsed: 1 }, { integrity: 'continued' })), 10);
    expect(sc.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
    for (const [integrity, over] of [
      ['party', { overall: '-' }],
      ['cheat', { cheatAssisted: true, overall: '-' }],
    ] as const) {
      const p = afterStage6();
      const s = settleRun(p, report(results(over, { integrity })), 10);
      expect(s.achievements, integrity).toEqual([]);
      expect(
        s.lines.every((l) => l.suppressed),
        integrity,
      ).toBe(true);
      expect(grantRankRewards(p, RB, results({ overall: 'S' }, { integrity })), integrity).toEqual(
        [],
      );
      // Access is narrative: the founders unlock all the same.
      expect(
        completeMissionStage(p, missionPackage(RB)!, results(over, { integrity })).heroes,
      ).toEqual(FOUNDERS);
    }
  });
});

describe('M38d rewards (§10)', () => {
  test('the Three Paths emblem at the first A, Keeper of the Open Road at the first S', () => {
    const p = afterStage6();
    expect(grantRankRewards(p, RB, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, RB, results({ overall: 'A' }))).toEqual(['emblem.three-paths']);
    expect(grantRankRewards(p, RB, results({ overall: 'A' }))).toEqual([]);
    expect(grantRankRewards(p, RB, results({ overall: 'S' }))).toEqual([
      'title.keeper-of-the-open-road',
    ]);
  });
});

describe('M38d Museum and Academy (§13)', () => {
  test('the logbook and the staff with the clear, the pouches with the branch', () => {
    const ids = MUSEUM.filter((e) => e.id.includes('road-between')).map((e) => e.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'collection.road-between-logbook',
        'collection.road-between-staff',
        'collection.road-between-pouches',
        'cinema.road-between.first-contract',
        'cinema.road-between.nothing-taken',
      ]),
    );
    const p = afterStage6();
    completeMissionStage(p, missionPackage(RB)!, results({ branches: [] as never }), 1);
    const state = (id: string) =>
      museumState(
        p,
        MUSEUM.find((e) => e.id === id)!,
      );
    expect(state('collection.road-between-logbook')).toBe('unlocked');
    expect(state('collection.road-between-staff')).toBe('unlocked');
    expect(state('collection.road-between-pouches')).not.toBe('unlocked');
    completeMissionStage(p, missionPackage(RB)!, results(), 2);
    expect(state('collection.road-between-pouches')).toBe('unlocked');
  });

  test("Kael's Chosen Road opens after the clear and is played as Kael", () => {
    const route = ACADEMY_ROUTES.find((r) => r.id === 'academy.road-between-after')!;
    const p = afterStage6();
    expect(packageOpen(p, route)).toBe(false);
    completeMissionStage(p, missionPackage(RB)!, results(), 1);
    expect(packageOpen(p, route)).toBe(true);
    expect(route.lessons.map((l) => l.hero)).toEqual(['kael']);
  });
});
