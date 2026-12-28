import { describe, expect, test } from 'vitest';
import { BranchOutcome, STAGES, type StageResults } from '@ffp/sim';
import {
  ACADEMY_ROUTES,
  ACHIEVEMENTS,
  CAMPAIGN,
  MUSEUM,
  STAGE7_UNLOCKS,
  SUSPEND_STAGES,
  achievementMet,
  chronicleView,
  completeStage,
  createProfile,
  grantRankRewards,
  museumState,
  noteStageStart,
  packageOpen,
  settleRun,
  stage7ComingLater,
  stage7FactUnlocked,
  stageOpen,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M39e Stage 7 *The Hidden Ledger* on the platform (plan docs/superpowers/plans/2026-12-27-
 * m39e-stage7-full-route.md; spec §15 to §17, §20, §25): the stage launches after Stage 6;
 * Standard clears pay and earn achievements, Continued clears are ranked and paid but earn no
 * achievement or rank reward, Cheat-Assisted and Party Changed keep only access; the eight
 * achievements read the sim's verdicts; the Three Keys emblem, the two titles; the Museum
 * exhibits by branch; the Ledger Protection Drill; the Chronicle; the unlock facts.
 */
const ID = 'story.stage7.hidden-ledger';

function stage7(over: Record<string, unknown> = {}, awards: Record<string, boolean> = {}) {
  return {
    ledgers: [],
    groups: [],
    property: [],
    robot: [],
    gates: 3,
    setup: 'denied',
    nodeIncidents: 0,
    purge: 0,
    captured: true,
    custody: 20,
    fled: 0,
    branches: [],
    seconds: 900,
    branchSeconds: 0,
    causes: [],
    inserts: [],
    integrity: 'standard',
    valid: true,
    score: 95_000,
    branchPoints: 0,
    awards: {
      eligible: true,
      nothingErased: true,
      everyVoiceSafe: true,
      publicTrust: true,
      lastRedaction: true,
      voices: false,
      routes: false,
      manyWitnesses: false,
      ...awards,
    },
    archive: { solo: 1, coop: 0, party: -1, rejoin: -1 },
    players: 1,
    ...over,
  };
}

function results(
  over: Partial<StageResults> = {},
  s: Record<string, unknown> = {},
  awards: Record<string, boolean> = {},
): StageResults {
  return {
    stage: 'stage7',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 85,
    capped: null,
    score: 85_000,
    stats: {
      frames: 900 * 60,
      defeated: 30,
      surrendered: 20,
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
      evidence: 3,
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
    branches: [],
    capture: null,
    epilogue: [],
    aids: [],
    journey: { stage7: stage7(s, awards) },
    ...over,
  } as unknown as StageResults;
}

const both = [
  { id: 'voices-behind-the-door', outcome: BranchOutcome.Completed },
  { id: 'routes-of-the-forgotten', outcome: BranchOutcome.Completed },
];

function report(r: StageResults, hero = 'mountain'): RunReport {
  return {
    contentId: ID,
    results: r,
    mode: 'solo',
    heroes: [hero],
    hero,
    loadout: [],
    gameVersion: '0.39.4',
  };
}

function afterStage6(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.stage7.${id}`)!;

describe('M39e the stage', () => {
  test('Stage 7 launches after Stage 6, suspends, and has no planned status', () => {
    const c = CAMPAIGN.find((x) => x.id === 'stage7')!;
    expect(c.status).toBeUndefined();
    expect(stageOpen(createProfile('Guo', 'en'), 'stage7')).toBe(false);
    expect(stageOpen(afterStage6(), 'stage7')).toBe(true);
    expect(SUSPEND_STAGES).toContain('stage7');
    expect(STAGES.find((s) => s.id === 'stage7')!.beats.length).toBe(13);
  });
});

describe('M39e achievements (§17)', () => {
  test('eight achievements with the spec names, none needing co-op, each unbroken', () => {
    const list = ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage7.'));
    expect(list.map((a) => a.name)).toEqual([
      'The Hidden Ledger',
      'Voices Behind the Door',
      'Routes of the Forgotten',
      'Truth Has Many Witnesses',
      'Nothing Erased',
      'Every Voice Safe',
      'Public Trust Preserved',
      'The Last Redaction Stopped',
    ]);
    for (const a of list) {
      expect(a.rule.coop ?? false, a.id).toBe(false);
      expect(a.unbroken, a.id).toBe(true);
    }
  });

  test('each rule reads its verdict or its branches', () => {
    const p = afterStage6();
    expect(achievementMet(p, ach('hidden-ledger'), report(results()))).toBe(true);
    for (const id of ['nothing-erased', 'every-voice-safe', 'public-trust', 'last-redaction']) {
      expect(achievementMet(p, ach(id), report(results())), id).toBe(true);
      const key = {
        'nothing-erased': 'nothingErased',
        'every-voice-safe': 'everyVoiceSafe',
        'public-trust': 'publicTrust',
        'last-redaction': 'lastRedaction',
      }[id]!;
      expect(achievementMet(p, ach(id), report(results({}, {}, { [key]: false }))), id).toBe(false);
    }
    expect(achievementMet(p, ach('voices-behind-the-door'), report(results()))).toBe(false);
    const r = results({ branches: both as never });
    expect(achievementMet(p, ach('voices-behind-the-door'), report(r))).toBe(true);
    expect(achievementMet(p, ach('routes-of-the-forgotten'), report(r))).toBe(true);
    expect(achievementMet(p, ach('many-witnesses'), report(r))).toBe(true);
    expect(
      achievementMet(p, ach('many-witnesses'), report(results({ branches: [both[0]] as never }))),
    ).toBe(false);
  });

  test('a Standard clear earns; a Continued one is paid but earns no achievement', () => {
    const s = settleRun(afterStage6(), report(results()), 10);
    expect(s.achievements).toContain('ach.stage7.hidden-ledger');
    const c = settleRun(
      afterStage6(),
      report(results({ continuesUsed: 1 }, { integrity: 'continued' }, { eligible: false })),
      10,
    );
    expect(c.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
    expect(c.achievements.filter((a) => a.startsWith('ach.stage7.'))).toEqual([]);
  });

  test('Party Changed and Cheat-Assisted keep only access', () => {
    for (const [integrity, over] of [
      ['party', { overall: '-' }],
      ['cheat', { cheatAssisted: true, overall: '-' }],
    ] as const) {
      const p = afterStage6();
      const s = settleRun(p, report(results(over, { integrity }, { eligible: false })), 10);
      expect(s.achievements, integrity).toEqual([]);
      expect(
        s.lines.every((l) => l.suppressed),
        integrity,
      ).toBe(true);
      expect(grantRankRewards(p, ID, results({ overall: 'S' }, { integrity })), integrity).toEqual(
        [],
      );
      // Access is narrative: the clear still opens what it opens.
      completeStage(p, 'stage7', results(over, { integrity }), 20);
      expect(stage7FactUnlocked(p, 'curated.kael.unlocked'), integrity).toBe(true);
    }
  });
});

describe('M39e rewards (§17)', () => {
  test('Three Keys at the first A, Guardian of the Record at the first S, Witness at Ultimate', () => {
    const p = afterStage6();
    expect(grantRankRewards(p, ID, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, ID, results({ overall: 'A' }))).toEqual(['emblem.three-keys']);
    expect(grantRankRewards(p, ID, results({ overall: 'S' }))).toEqual([
      'title.guardian-of-the-record',
    ]);
    expect(grantRankRewards(p, ID, results({ overall: 'B', difficulty: 4 }))).toEqual([
      'title.witness-to-the-truth',
    ]);
    // A continued or invalid clear rewards nothing.
    const q = afterStage6();
    expect(grantRankRewards(q, ID, results({ overall: 'S', continuesUsed: 1 }))).toEqual([]);
    expect(grantRankRewards(q, ID, results({ overall: 'S' }, { valid: false }))).toEqual([]);
  });
});

describe('M39e Museum, Academy, Chronicle, unlocks (§20, §25)', () => {
  test('the Public History with either branch, the Gallery with both, the Ledgers with the clear', () => {
    const state = (p: Profile, id: string) =>
      museumState(
        p,
        MUSEUM.find((e) => e.id === id)!,
      );
    const p = afterStage6();
    noteStageStart(p, 'stage7', 1);
    expect(state(p, 'picture.s7-ct01')).toBe('unlocked');
    expect(state(p, 'picture.s7-nb01')).toBe('locked');
    completeStage(p, 'stage7', results(), 2);
    expect(state(p, 'picture.s7-nb01')).toBe('unlocked');
    expect(state(p, 'collection.stage7-three-ledgers')).toBe('unlocked');
    expect(state(p, 'collection.stage7-public-history')).toBe('locked');
    completeStage(p, 'stage7', results({ branches: [both[1]] as never }), 3);
    expect(state(p, 'collection.stage7-public-history')).toBe('unlocked');
    expect(state(p, 'collection.stage7-accountability-gallery')).toBe('locked');
    completeStage(p, 'stage7', results({ branches: both as never }), 4);
    expect(state(p, 'collection.stage7-accountability-gallery')).toBe('unlocked');
  });

  test('the drill opens with the stage, its last lesson after the clear', () => {
    const now = ACADEMY_ROUTES.find((r) => r.id === 'academy.stage7')!;
    const after = ACADEMY_ROUTES.find((r) => r.id === 'academy.stage7-after')!;
    const p = createProfile('Guo', 'en');
    expect(packageOpen(p, now)).toBe(false);
    const q = afterStage6();
    expect(packageOpen(q, now)).toBe(true);
    expect(packageOpen(q, after)).toBe(false);
    completeStage(q, 'stage7', results(), 5);
    expect(packageOpen(q, after)).toBe(true);
    expect(now.lessons.length).toBe(4);
  });

  test('the Chronicle names the Compact only after the clear', () => {
    const p = afterStage6();
    expect(chronicleView(p).some((e) => e.id.startsWith('s7-'))).toBe(false);
    completeStage(p, 'stage7', results(), 5);
    const s7 = chronicleView(p).filter((e) => e.id.startsWith('s7-'));
    expect(s7.map((e) => [e.id, e.label])).toEqual([
      ['s7-records', 'confirmed'],
      ['s7-compact', 'confirmed'],
      ['s7-statement', 'confirmed'],
      ['s7-circle', 'unresolved'],
    ]);
  });

  test('four unlock facts; only Kael in Curated Missions is built now', () => {
    expect(STAGE7_UNLOCKS.map((u) => u.id)).toEqual([
      'stage8.unlocked',
      'challenge.stage7.unlocked',
      'random.wayfarers.unlocked',
      'curated.kael.unlocked',
    ]);
    expect(STAGE7_UNLOCKS.filter((u) => !stage7ComingLater(u.id)).map((u) => u.id)).toEqual([
      'curated.kael.unlocked',
    ]);
    const p = afterStage6();
    expect(stage7FactUnlocked(p, 'stage8.unlocked')).toBe(false);
    completeStage(p, 'stage7', results(), 5);
    expect(stage7FactUnlocked(p, 'stage8.unlocked')).toBe(true);
  });
});
