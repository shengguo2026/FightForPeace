import { describe, expect, test } from 'vitest';
import { ARENAS, PROGRESSION, STAGES, type StageResults } from '@ffp/sim';
import {
  ACHIEVEMENTS,
  CHRONICLE,
  CHRONICLE_STAGE6,
  MUSEUM,
  STAGE6_ROOM_AREA,
  STORE,
  SUSPEND_STAGES,
  achievementMet,
  campaignStage,
  chronicleView,
  completeStage,
  contentIdOf,
  createProfile,
  grantRankRewards,
  museumState,
  packageOpen,
  revealed,
  settleRun,
  stage6BeatMusic,
  stageOpen,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M36e Stage 6 *The Price of Leverage* on the platform (plan decisions 1, 9-11): the stage
 * launches after Stage 5; the eight achievements need an eligible run; Continued, Party
 * Changed and Cheat-Assisted clears keep access and catalogue only; the emblem and the title;
 * the Wardrobe previews; the Museum exhibits (one needs both branches); the Chronicle; the two
 * Academy packages; Suspend; music per beat.
 */
const STAGE6 = 'story.stage6.price-of-leverage';
const ASSETS = ['bridge', 'microgrid', 'logistics', 'robot-bay', 'terminal'];

function s6(over: Record<string, unknown> = {}) {
  return {
    assets: ASSETS.map((id) => ({ id: `asset.${id}`, condition: 'protected', causes: [] })),
    microgrid: 'stabilized',
    robots: 'protected',
    cargo: [],
    loads: [],
    pressure: { count: 3, denied: true, sealed: true },
    robot: [],
    collateral: 100,
    incidents: 0,
    escorts: 0,
    bikes: [{ available: true, stability: 80 }],
    tomas: true,
    reversal: 'complete',
    leverageReversed: true,
    branchSeconds: 0,
    inserts: [],
    integrity: 'standard',
    score: 90_000,
    bonus: 5000,
    archive: { solo: 1, coop: 0, party: -1, rejoin: -1 },
    players: 1,
    ...over,
  };
}

function results(over: Partial<StageResults> = {}, stage6: Record<string, unknown> = {}) {
  return {
    stage: 'stage6',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 85,
    capped: null,
    score: 85_000,
    stats: {
      frames: 2400 * 60,
      defeated: 40,
      surrendered: 6,
      fled: 2,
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
    branches: [
      { id: 'keep-the-current', outcome: 1 },
      { id: 'every-helping-hand', outcome: 1 },
    ],
    capture: null,
    epilogue: [],
    aids: [],
    journey: { stage6: s6(stage6) },
    ...over,
  } as unknown as StageResults;
}

function report(r: StageResults): RunReport {
  return {
    contentId: STAGE6,
    results: r,
    mode: 'solo',
    heroes: ['mountain'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.36.4',
  };
}

function atStage6(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.stage6.${id}`)!;

describe('M36e campaign', () => {
  test('Stage 6 opens after Stage 5, launches, and its content id is the story package', () => {
    expect(campaignStage('stage6')!.status).toBeUndefined();
    expect(STAGES.find((s) => s.id === 'stage6')!.status).toBeUndefined();
    expect(contentIdOf('stage6')).toBe(STAGE6);
    const p = atStage6();
    expect(stageOpen(p, 'stage6')).toBe(true);
    expect(SUSPEND_STAGES).toContain('stage6');
  });

  test('every Stage 6 room has its B10 area; music follows the beat, Brandt and the results', () => {
    for (const s of STAGES.find((x) => x.id === 'stage6')!.beats) {
      const id = s.arena !== undefined && s.arena >= 0 ? ARENAS[s.arena]!.id : (s.corridor ?? '');
      expect(STAGE6_ROOM_AREA[id], id).toBeTruthy();
    }
    expect(stage6BeatMusic('marshal', { results: true })).toEqual({
      cue: 'mus.stage6.leverage-retained',
      state: 'ending',
    });
    expect(stage6BeatMusic('marshal', { custody: true })!.state).toBe('e');
    expect(stage6BeatMusic('open-crossing', {})).not.toBeNull();
  });
});

describe('M36e achievements (§24.1)', () => {
  test('eight achievements with the spec names, none needing co-op, all unbroken', () => {
    const list = ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage6.'));
    expect(list.map((a) => a.name)).toEqual([
      'The Price of Leverage',
      'Every Lane Open',
      'Keep the Current',
      'Every Helping Hand',
      'Systems in Harmony',
      'Renewal Defended',
      'Close Pursuit',
      'Leverage Reversed',
    ]);
    for (const a of list) expect(a.unbroken, a.id).toBe(true);
    for (const a of list) expect(a.rule.coop ?? false, a.id).toBe(false);
  });

  test('the record rules: a Protected bridge, all five Protected, the pursuit, the chain', () => {
    const p = atStage6();
    const ok = report(results());
    for (const id of ['every-lane-open', 'renewal-defended', 'close-pursuit', 'leverage-reversed'])
      expect(achievementMet(p, ach(id), ok), id).toBe(true);
    const bypass = results();
    (bypass.journey!.stage6!.assets[0] as { condition: string }).condition = 'functional';
    expect(achievementMet(p, ach('every-lane-open'), report(bypass))).toBe(false);
    expect(achievementMet(p, ach('renewal-defended'), report(bypass))).toBe(false);
    const robot = results();
    (robot.journey!.stage6!.assets[3] as { condition: string }).condition = 'bypass';
    expect(achievementMet(p, ach('every-lane-open'), report(robot))).toBe(true);
    expect(achievementMet(p, ach('renewal-defended'), report(robot))).toBe(false);
    expect(achievementMet(p, ach('close-pursuit'), report(results({}, { escorts: 1 })))).toBe(
      false,
    );
    expect(
      achievementMet(
        p,
        ach('close-pursuit'),
        report(results({}, { bikes: [{ available: false, stability: 0 }] })),
      ),
    ).toBe(false);
    expect(
      achievementMet(p, ach('leverage-reversed'), report(results({}, { leverageReversed: false }))),
    ).toBe(false);
    expect(achievementMet(p, ach('systems-in-harmony'), ok)).toBe(true);
  });

  test('a first eligible clear pays (Continued too); Party Changed and Cheat-Assisted keep only access', () => {
    // Guo 2026-12-23: a continued run is ranked and paid like any other stage's.
    {
      const p = atStage6();
      const s = settleRun(p, report(results({ continuesUsed: 1 }, { integrity: 'continued' })), 10);
      expect(s.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
      expect(p.progress.records[STAGE6]).toBeDefined();
    }
    for (const [integrity, over] of [
      ['party', { overall: '-' }],
      ['cheat', { cheatAssisted: true, overall: '-' }],
    ] as const) {
      const p = atStage6();
      const s = settleRun(p, report(results(over, { integrity })), 10);
      expect(s.achievements, integrity).toEqual([]);
      expect(
        s.lines.every((l) => l.suppressed),
        integrity,
      ).toBe(true);
      expect(p.progress.records[STAGE6], integrity).toBeUndefined();
      expect(
        grantRankRewards(p, STAGE6, results({ overall: 'S' }, { integrity })),
        integrity,
      ).toEqual([]);
    }
    const p = atStage6();
    const s = settleRun(p, report(results()), 20);
    expect(s.achievements).toEqual(
      expect.arrayContaining(
        ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage6.')).map((a) => a.id),
      ),
    );
    expect(s.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
  });
});

describe('M36e rewards and previews (§24.3)', () => {
  test('the bridge-and-sun emblem at the first eligible A, the title at the first S, once', () => {
    const p = atStage6();
    expect(grantRankRewards(p, STAGE6, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, STAGE6, results({ overall: 'A' }))).toEqual(['emblem.bridge-sun']);
    expect(grantRankRewards(p, STAGE6, results({ overall: 'S' }))).toEqual([
      'title.guardian-of-the-renewal',
    ]);
    expect(grantRankRewards(p, STAGE6, results({ overall: 'S' }))).toEqual([]);
  });

  test('two Coming-soon families for each village hero, shown after a Stage 6 clear', () => {
    const fam = STORE.filter((s) => /infrastructure-response|renewal-festival/.test(s.id));
    expect(fam).toHaveLength(8);
    for (const f of fam) expect(f.soon, f.id).toBe(true);
    const p = atStage6();
    for (const f of fam) expect(revealed(p, f), f.id).toBe(false);
    settleRun(p, report(results()), 30);
    completeStage(p, 'stage6', results(), 31);
    for (const f of fam) expect(revealed(p, f), f.id).toBe(true);
  });
});

describe('M36e Museum, Chronicle and Academy (§26, §27)', () => {
  const entry = (id: string) => MUSEUM.find((m) => m.id === id)!;

  test('the Abandoned Instrument on any clear; the upgrades follow the branches', () => {
    const one = atStage6();
    completeStage(
      one,
      'stage6',
      results({
        cheatAssisted: true,
        overall: '-',
        branches: [{ id: 'keep-the-current', outcome: 1 }] as never,
      }),
      40,
    );
    expect(museumState(one, entry('collection.stage6-abandoned-instrument'))).toBe('unlocked');
    expect(museumState(one, entry('collection.stage6-power-in-balance'))).toBe('unlocked');
    expect(museumState(one, entry('collection.stage6-old-helper'))).not.toBe('unlocked');
    expect(museumState(one, entry('collection.stage6-renewal-cooperation'))).not.toBe('unlocked');
    // Replay recovers missed content: both branches in one run open the combined exhibit.
    completeStage(one, 'stage6', results(), 41);
    expect(museumState(one, entry('collection.stage6-old-helper'))).toBe('unlocked');
    expect(museumState(one, entry('collection.stage6-renewal-cooperation'))).toBe('unlocked');
  });

  test('the Chronicle adds the order, the larger organization and the unauthenticated fragment', () => {
    const p = atStage6();
    expect(chronicleView(p)).toEqual(CHRONICLE);
    completeStage(p, 'stage6', results(), 50);
    expect(chronicleView(p).map((e) => e.id)).toEqual([
      ...CHRONICLE.map((e) => e.id),
      ...CHRONICLE_STAGE6.map((e) => e.id),
    ]);
    expect(CHRONICLE_STAGE6.map((e) => e.label)).toEqual([
      'confirmed',
      'corroborated',
      'unresolved',
    ]);
  });

  test('four lessons open with the stage, two after the clear', () => {
    const route = (id: string) => PROGRESSION.academy.find((r) => r.id === id)!;
    const p = createProfile('Guo', 'en');
    expect(packageOpen(p, route('academy.stage6'))).toBe(false);
    for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].entries())
      completeStage(p, s, null, i + 1);
    expect(packageOpen(p, route('academy.stage6'))).toBe(true);
    expect(packageOpen(p, route('academy.stage6-after'))).toBe(false);
    completeStage(p, 'stage6', results(), 60);
    expect(packageOpen(p, route('academy.stage6-after'))).toBe(true);
    expect(route('academy.stage6').lessons).toHaveLength(4);
    expect(route('academy.stage6-after').lessons).toHaveLength(2);
  });
});
