import { describe, expect, test } from 'vitest';
import { BranchOutcome, STAGES, type StageResults } from '@ffp/sim';
import {
  ACADEMY_ROUTES,
  ACHIEVEMENTS,
  CAMPAIGN,
  CREDITS,
  CREDITS_CHAPTERS,
  MUSEUM,
  STAGE8_UNLOCKS,
  SUSPEND_STAGES,
  achievementMet,
  campaignCompleted,
  chronicleView,
  commitCampaignCompleted,
  completeStage,
  createProfile,
  grantRankRewards,
  museumState,
  packageOpen,
  recordKaelAnswer,
  settleRun,
  stage8ComingLater,
  stage8FactUnlocked,
  stage8InsertState,
  stageOpen,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M40f Stage 8 *Fight for Peace* on the platform (plan docs/superpowers/plans/2026-12-29-m40f-
 * stage8-stage-ending-and-campaign-completed.md; spec §17 to §23): the stage launches after
 * Stage 7; Standard clears pay and earn achievements, Continued clears are ranked and paid but
 * earn none, Cheat-Assisted and Party Changed keep only access; the eight achievements read the
 * sim's verdicts; the Open Hands emblem and the two titles; Campaign Completed is written once;
 * Kael's answer once per playback and only in the Chronicle; the Museum by branch; the credits.
 */
const ID = 'story.stage8.fight-for-peace';
const ALL = [
  'fight-for-peace',
  'everyone-returns-safely',
  'the-full-account',
  'peace-without-ruin',
  'every-vector-answered',
];

function stage8(over: Record<string, unknown> = {}) {
  return {
    cohorts: [],
    archive: 'complete',
    tokens: [],
    repeats: 0,
    custodyEntries: 0,
    sealed: true,
    route: 'secured',
    gates: 3,
    escort: 'none',
    property: [],
    robot: [],
    leaders: [],
    wearables: 0,
    answers: 3,
    custody: 20,
    fled: 0,
    branches: [],
    seconds: 1500,
    branchSeconds: 0,
    causes: [],
    inserts: [],
    integrity: 'standard',
    valid: true,
    score: 95_000,
    branchPoints: 0,
    achievements: ALL,
    eligible: true,
    record: { solo: 1, coop: 0, party: -1, rejoin: -1 },
    players: 1,
    ...over,
  };
}

function results(over: Partial<StageResults> = {}, s: Record<string, unknown> = {}): StageResults {
  return {
    stage: 'stage8',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 85,
    capped: null,
    score: 85_000,
    stats: {
      frames: 1500 * 60,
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
      evidence: 0,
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
    journey: { stage8: stage8(s) },
    ...over,
  } as unknown as StageResults;
}

const both = [
  { id: 'care-must-continue', outcome: BranchOutcome.Completed },
  { id: 'accounts-for-every-victim', outcome: BranchOutcome.Completed },
];

function report(r: StageResults, hero = 'mountain'): RunReport {
  return {
    contentId: ID,
    results: r,
    mode: 'solo',
    heroes: [hero],
    hero,
    loadout: [],
    gameVersion: '0.40.5',
  };
}

function afterStage7(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of [
    'stage1',
    'stage2',
    'stage3',
    'stage4',
    'stage5',
    'stage6',
    'stage7',
  ].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.stage8.${id}`)!;

describe('M40f the stage', () => {
  test('Stage 8 launches after Stage 7, suspends, and has no planned status', () => {
    expect(CAMPAIGN.find((x) => x.id === 'stage8')!.status).toBeUndefined();
    expect(stageOpen(createProfile('Guo', 'en'), 'stage8')).toBe(false);
    expect(stageOpen(afterStage7(), 'stage8')).toBe(true);
    expect(SUSPEND_STAGES).toContain('stage8');
    expect(STAGES.find((s) => s.id === 'stage8')!.beats.length).toBe(15);
  });
});

describe('M40f achievements (§19)', () => {
  test('eight achievements with the spec names, none needing co-op, each unbroken', () => {
    const list = ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage8.'));
    expect(list.map((a) => a.name)).toEqual([
      'Fight for Peace',
      'Care Must Continue',
      'Accounts for Every Victim',
      'No One Left Unrecorded',
      'Everyone Returns Safely',
      'The Full Account',
      'Peace without Ruin',
      'Every Vector Answered',
    ]);
    for (const a of list) {
      expect(a.rule.coop ?? false, a.id).toBe(false);
      expect(a.unbroken, a.id).toBe(true);
    }
  });

  test('each rule reads its verdict or its branches', () => {
    const p = afterStage7();
    expect(achievementMet(p, ach('fight-for-peace'), report(results()))).toBe(true);
    for (const id of ALL.slice(1)) {
      expect(achievementMet(p, ach(id), report(results())), id).toBe(true);
      const less = results({}, { achievements: ALL.filter((x) => x !== id) });
      expect(achievementMet(p, ach(id), report(less)), id).toBe(false);
    }
    expect(achievementMet(p, ach('care-must-continue'), report(results()))).toBe(false);
    const r = results({ branches: both as never });
    expect(achievementMet(p, ach('care-must-continue'), report(r))).toBe(true);
    expect(achievementMet(p, ach('accounts-for-every-victim'), report(r))).toBe(true);
    expect(achievementMet(p, ach('no-one-left-unrecorded'), report(r))).toBe(true);
    const one = results({ branches: [both[0]] as never });
    expect(achievementMet(p, ach('no-one-left-unrecorded'), report(one))).toBe(false);
  });

  test('a Standard clear earns; a Continued one is paid but earns no achievement', () => {
    const s = settleRun(afterStage7(), report(results()), 10);
    expect(s.achievements).toContain('ach.stage8.fight-for-peace');
    const c = settleRun(
      afterStage7(),
      report(
        results(
          { continuesUsed: 1 },
          { integrity: 'continued', achievements: [], eligible: false },
        ),
      ),
      10,
    );
    expect(c.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
    expect(c.achievements.filter((a) => a.startsWith('ach.stage8.'))).toEqual([]);
  });

  test('Party Changed and Cheat-Assisted keep only access', () => {
    for (const [integrity, over] of [
      ['party', { overall: '-' }],
      ['cheat', { cheatAssisted: true, overall: '-' }],
    ] as const) {
      const p = afterStage7();
      const s8 = { integrity, achievements: [], eligible: false };
      const s = settleRun(p, report(results(over, s8)), 10);
      expect(s.achievements, integrity).toEqual([]);
      expect(
        s.lines.every((l) => l.suppressed),
        integrity,
      ).toBe(true);
      expect(grantRankRewards(p, ID, results({ overall: 'S' }, s8)), integrity).toEqual([]);
      completeStage(p, 'stage8', results(over, s8), 20);
      expect(stage8FactUnlocked(p, 'credits.unlocked'), integrity).toBe(true);
    }
  });
});

describe('M40f rewards (§19)', () => {
  test('Open Hands at the first A, Guardian of Peace at the first S, Peacekeeper at Ultimate', () => {
    const p = afterStage7();
    expect(grantRankRewards(p, ID, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, ID, results({ overall: 'A' }))).toEqual(['emblem.open-hands']);
    expect(grantRankRewards(p, ID, results({ overall: 'S' }))).toEqual(['title.guardian-of-peace']);
    expect(grantRankRewards(p, ID, results({ overall: 'B', difficulty: 4 }))).toEqual([
      'title.peacekeeper-of-the-eight-paths',
    ]);
    const q = afterStage7();
    expect(grantRankRewards(q, ID, results({ overall: 'S', continuesUsed: 1 }))).toEqual([]);
    expect(grantRankRewards(q, ID, results({ overall: 'S' }, { valid: false }))).toEqual([]);
  });
});

describe('M40f Campaign Completed, Kael, Chronicle (§21, §23)', () => {
  test('Campaign Completed is written once, by the first clear', () => {
    const p = afterStage7();
    expect(campaignCompleted(p)).toBe(false);
    expect(stage8FactUnlocked(p, 'campaign.completed')).toBe(false);
    expect(commitCampaignCompleted(p, '0.40.5')).toBe(true);
    expect(commitCampaignCompleted(p, '0.40.6')).toBe(false);
    expect(p.progress.progress['campaign:completed']).toEqual(['0.40.5']);
    expect(campaignCompleted(p)).toBe(true);
  });

  test('the Challenge and the Remix say coming in a later update; the rest is built', () => {
    expect(STAGE8_UNLOCKS.filter((u) => stage8ComingLater(u.id)).map((u) => u.id)).toEqual([
      'challenge.stage8.unlocked',
      'remix.completed.unlocked',
    ]);
  });

  test("Kael's answer is written once per playback and changes only the Chronicle note", () => {
    const p = afterStage7();
    completeStage(p, 'stage8', results(), 5);
    const base = chronicleView(p).map((e) => e.id);
    expect(base.filter((id) => id.startsWith('s8-'))).toEqual([
      's8-custody',
      's8-archive',
      's8-forum',
    ]);
    const playback = { written: false };
    expect(recordKaelAnswer(p, 'meet_later', playback)).toBe(true);
    expect(recordKaelAnswer(p, 'meet_now', playback)).toBe(false);
    expect(chronicleView(p).at(-1)!.id).toBe('s8-kael-meet-later');
    // A new playback may change it; the latest stands. An unknown answer is refused.
    expect(recordKaelAnswer(p, 'not_yet', { written: false })).toBe(true);
    expect(chronicleView(p).at(-1)!.id).toBe('s8-kael-not-yet');
    expect(recordKaelAnswer(p, 'never', { written: false })).toBe(false);
    expect(chronicleView(p).length).toBe(base.length + 1);
  });

  test('the Chronicle shows nothing of Stage 8 before the clear', () => {
    const p = afterStage7();
    expect(chronicleView(p).some((e) => e.id.startsWith('s8-'))).toBe(false);
  });

  test('the inserts become story state', () => {
    expect(stage8InsertState(['all-secure', 'peace-without-ruin'])).toEqual({
      'pkInsert.all-secure': 1,
      'pkInsert.peace-without-ruin': 1,
    });
  });
});

describe('M40f Museum, Academy, credits (§19, §22, §23)', () => {
  test('the Archive with either branch, the Collection with both, the Final Exhibit with the clear', () => {
    const state = (p: Profile, id: string) =>
      museumState(
        p,
        MUSEUM.find((e) => e.id === id)!,
      );
    const p = afterStage7();
    expect(state(p, 'collection.stage8-final-exhibit')).toBe('locked');
    completeStage(p, 'stage8', results(), 2);
    expect(state(p, 'collection.stage8-final-exhibit')).toBe('unlocked');
    expect(state(p, 'collection.stage8-accountability-archive')).toBe('locked');
    completeStage(p, 'stage8', results({ branches: [both[0]] as never }), 3);
    expect(state(p, 'collection.stage8-accountability-archive')).toBe('unlocked');
    expect(state(p, 'collection.stage8-peacekeeping-collection')).toBe('locked');
    completeStage(p, 'stage8', results({ branches: both as never }), 4);
    expect(state(p, 'collection.stage8-peacekeeping-collection')).toBe('unlocked');
  });

  test('the course opens with the stage, its trial after the clear', () => {
    const now = ACADEMY_ROUTES.find((r) => r.id === 'academy.stage8')!;
    const after = ACADEMY_ROUTES.find((r) => r.id === 'academy.stage8-after')!;
    expect(packageOpen(createProfile('Guo', 'en'), now)).toBe(false);
    const q = afterStage7();
    expect(packageOpen(q, now)).toBe(true);
    expect(packageOpen(q, after)).toBe(false);
    completeStage(q, 'stage8', results(), 5);
    expect(packageOpen(q, after)).toBe(true);
    expect(now.lessons.length).toBe(7);
  });

  test('the credits have five chapters and name every approved batch', () => {
    expect(CREDITS_CHAPTERS).toEqual(['heroes', 'people', 'makers', 'media', 'summary']);
    expect(CREDITS.media.batches.length).toBeGreaterThan(20);
    expect(CREDITS.heroes.length).toBeGreaterThan(4);
  });
});
