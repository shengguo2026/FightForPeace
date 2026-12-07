import { describe, expect, test } from 'vitest';
import { type StageResults } from '@ffp/sim';
import {
  ACHIEVEMENTS,
  CAMPAIGN,
  aidBlocked,
  achievementMet,
  completeStage,
  contentIdOf,
  createProfile,
  grantRankRewards,
  profileRewards,
  recordCategory,
  settleRun,
  stageCompleted,
  stageOpen,
  whatsNewDue,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M31b Stage 4 *The Weight of Inheritance* on the platform: the campaign unlock after
 * Stage 3, Stage 5's gate through any clear, the eight achievements with their aid
 * eligibility, the Assisted records, and the emblem and title granted once.
 */
const STAGE4 = 'story.stage4.weight-of-inheritance';

function person(id: string, stateId: string, branch = false) {
  const state = ['protected', 'disrupted'].indexOf(stateId);
  return { id, beat: 0, state, stateId, share: [100, 60][state]!, branch };
}

function results(
  over: Partial<StageResults> = {},
  custody: Record<string, unknown> = {},
): StageResults {
  return {
    stage: 'stage4',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 80,
    capped: null,
    score: 9000,
    stats: {
      frames: 1800 * 60,
      defeated: 20,
      surrendered: 6,
      fled: 2,
      damageTaken: 600,
      food: 3,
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
      bestHits: 9,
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
    capture: { route: 1 } as never,
    epilogue: [],
    aids: [],
    journey: {
      rescues: ['archivist', 'travelers', 'waystation'].map((id) => person(id, 'protected')),
      record: 'documented',
      story: ['transfer', 'soren', 'chen', 'kael'],
      storyClear: ['final-withdrawal'],
      breaks: 0,
      redirects: 0,
      custody: {
        originals: 'documented',
        recorder: 'lost',
        breaches: 0,
        disruptions: 0,
        spineDisruptions: 0,
        share: 80,
        ...custody,
      } as never,
      withdrawals: ['soren-withdraws', 'chen-withdraws'],
    },
    ...over,
  };
}

function report(r: StageResults, mode: 'solo' | 'coop' = 'solo'): RunReport {
  return {
    contentId: STAGE4,
    results: r,
    mode,
    heroes: mode === 'coop' ? ['mountain', 'river'] : ['mountain'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.31.1',
  };
}

function atStage4(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3'].entries()) completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.stage4.${id}`)!;

describe('M31b campaign', () => {
  test('Stage 4 opens after Stage 3 with its What’s New cards; any clear completes it', () => {
    expect(CAMPAIGN.map((c) => c.id).slice(0, 4)).toEqual(['stage1', 'stage2', 'stage3', 'stage4']);
    expect(contentIdOf('stage4')).toBe(STAGE4);
    const p = createProfile('Guo', 'en');
    completeStage(p, 'stage1', null, 1);
    completeStage(p, 'stage2', null, 2);
    expect(stageOpen(p, 'stage4')).toBe(false);
    completeStage(p, 'stage3', null, 3);
    expect(stageOpen(p, 'stage4')).toBe(true);
    expect(whatsNewDue(p, 'stage4')).toEqual([
      'chain',
      'people',
      'tools',
      'bikes',
      'rivals',
      'kael',
    ]);
    // Stage 5's gate is the clear itself (a Cheat-Assisted one included), never the grade.
    expect(stageCompleted(p, 'stage4')).toBe(false);
    completeStage(p, 'stage4', results({ cheatAssisted: true, overall: '-' }), 4);
    expect(stageCompleted(p, 'stage4')).toBe(true);
  });
});

describe('M31b achievements and aids', () => {
  test('eight achievements with the §15 names; the aids disable exactly the ones §15 names', () => {
    expect(
      ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage4.')).map((a) => [a.name, a.aids]),
    ).toEqual([
      ['The Weight of Inheritance', []],
      ['No One Left at the Waystation', []],
      ['The Record Survives', []],
      ['People and Proof Preserved', []],
      ['Unbroken Chain', ['protection']],
      ['Safe Testimony', ['protection']],
      ['Broken Road, Unbroken Ride', ['road']],
      ['Together on the Road', ['grapple']],
    ]);
    const aided = report(results({ aids: ['protection'] }));
    expect(aidBlocked(ach('unbroken-chain'), aided)).toBe(true);
    expect(aidBlocked(ach('safe-testimony'), aided)).toBe(true);
    expect(aidBlocked(ach('broken-road'), aided)).toBe(false);
    expect(aidBlocked(ach('weight-of-inheritance'), aided)).toBe(false);
  });

  test('Unbroken Chain needs no breach, Safe Testimony no disruption, the ride no break', () => {
    const p = atStage4();
    expect(achievementMet(p, ach('unbroken-chain'), report(results()))).toBe(true);
    expect(achievementMet(p, ach('unbroken-chain'), report(results({}, { breaches: 1 })))).toBe(
      false,
    );
    expect(achievementMet(p, ach('safe-testimony'), report(results()))).toBe(true);
    expect(achievementMet(p, ach('safe-testimony'), report(results({}, { disruptions: 1 })))).toBe(
      false,
    );
    expect(achievementMet(p, ach('broken-road'), report(results()))).toBe(true);
    const broke = results();
    broke.journey!.breaks = 1;
    expect(achievementMet(p, ach('broken-road'), report(broke))).toBe(false);
    expect(achievementMet(p, ach('together-on-the-road'), report(results()))).toBe(false);
    expect(achievementMet(p, ach('together-on-the-road'), report(results(), 'coop'))).toBe(true);
    const both = results({
      branches: [
        { beat: 5, id: 'no-one-left', artifact: 'road-guardian-token', outcome: 1 },
        { beat: 9, id: 'record-survives', artifact: 'convoy-recorder', outcome: 1 },
      ],
    });
    expect(achievementMet(p, ach('people-and-proof'), report(both))).toBe(true);
  });

  test('an Assisted run is settled in its own records and earns only what its aids allow', () => {
    expect(recordCategory(true, 'solo', 'medium', true)).toBe('assisted.solo.medium');
    const p = atStage4();
    const s = settleRun(p, report(results({ aids: ['protection'] })), 10);
    expect(s.category).toBe('assisted.solo.medium');
    expect(s.total).toBeGreaterThan(0);
    expect(s.achievements).toContain('ach.stage4.weight-of-inheritance');
    expect(s.achievements).toContain('ach.stage4.broken-road');
    expect(s.achievements).not.toContain('ach.stage4.unbroken-chain');
    expect(s.achievements).not.toContain('ach.stage4.safe-testimony');
    // A plain run afterwards can still earn them.
    const t = settleRun(p, report(results()), 20);
    expect(t.category).toBe('standard.solo.medium');
    expect(t.achievements).toEqual(
      expect.arrayContaining(['ach.stage4.unbroken-chain', 'ach.stage4.safe-testimony']),
    );
  });

  test('a rival’s withdrawal never adds to the payout (only the run counters do)', () => {
    const a = settleRun(atStage4(), report(results()), 10);
    const r = results();
    r.journey!.withdrawals = [];
    const b = settleRun(atStage4(), report(r), 10);
    expect(a.total).toBe(b.total);
  });
});

describe('M31b rewards', () => {
  test('Verified Passage at the first A, Keeper of the Chain at the first S, once', () => {
    const p = atStage4();
    expect(grantRankRewards(p, STAGE4, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'A' }))).toEqual([
      'emblem.verified-passage',
    ]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'A' }))).toEqual([]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'S' }))).toEqual([
      'title.keeper-of-the-chain',
    ]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'S' }))).toEqual([]);
    expect(profileRewards(p).map((r) => r.id)).toEqual([
      'emblem.verified-passage',
      'title.keeper-of-the-chain',
    ]);
  });

  test('never for a Cheat-Assisted or a continued run; an Assisted S still earns them', () => {
    const p = atStage4();
    expect(grantRankRewards(p, STAGE4, results({ overall: 'S', cheatAssisted: true }))).toEqual([]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'S', continuesUsed: 1 }))).toEqual([]);
    expect(grantRankRewards(p, STAGE4, results({ overall: 'S', aids: ['road'] }))).toEqual([
      'emblem.verified-passage',
      'title.keeper-of-the-chain',
    ]);
  });
});
