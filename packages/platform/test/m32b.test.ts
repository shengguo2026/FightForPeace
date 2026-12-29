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
  settleRun,
  stageCompleted,
  stageOpen,
  whatsNewDue,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M32b Stage 5 *The Bell Before Dawn* on the platform: the campaign unlock after Stage 4, the
 * eight achievements (every one needs an unbroken run) with their aid eligibility, and the
 * emblem and title granted once, never for a continued run.
 */
const STAGE5 = 'story.stage5.bell-before-dawn';

function person(id: string, stateId: string, branch = false) {
  const state = ['protected', 'disrupted'].indexOf(stateId);
  return { id, beat: 0, state, stateId, share: [100, 60][state]!, branch };
}

function results(
  over: Partial<StageResults> = {},
  stage5: Record<string, unknown> = {},
): StageResults {
  return {
    stage: 'stage5',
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
      rescues: ['du-shan-workers', 'fang-ru-staff', 'tan-xiu-evacuees'].map((id) =>
        person(id, 'protected'),
      ),
      record: 'documented',
      story: ['opening', 'rovan', 'last-stand'],
      storyClear: ['warning', 'stew'],
      breaks: 0,
      redirects: 0,
      withdrawals: ['rovan-withdraws'],
      stage5: {
        reserve: ['grain', 'seed', 'medicine', 'tools', 'strongbox'].map((id) => ({
          id,
          state: 'secured',
          share: 100,
        })),
        reservePct: 100,
        warning: true,
        perimeter: 'contained',
        anchors: [],
        incidents: 0,
        wagon: 'intact',
        dismounts: 0,
        boss: 100,
        bound: 3,
        bonus: 0,
        injured: true,
        supporter: -1,
        supportUsed: 0,
        ...stage5,
      } as never,
    },
    ...over,
  };
}

function report(r: StageResults, mode: 'solo' | 'coop' = 'solo'): RunReport {
  return {
    contentId: STAGE5,
    results: r,
    mode,
    heroes: mode === 'coop' ? ['young-sheng-guo', 'liang-zhen'] : ['young-sheng-guo'],
    hero: 'young-sheng-guo',
    loadout: [],
    gameVersion: '0.32.1',
  };
}

function atStage5(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4'].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.stage5.${id}`)!;

describe('M32b campaign', () => {
  test('Stage 5 opens after Stage 4 with its What’s New cards; any clear completes it', () => {
    expect(CAMPAIGN.map((c) => c.id)).toEqual([
      'stage1',
      'stage2',
      'stage3',
      'stage4',
      'stage5',
      'stage6',
      // M39a: Stage 7 (planned until M39e).
      'stage7',
      // M40a: Stage 8 (planned until M40f).
      'stage8',
    ]);
    expect(contentIdOf('stage5')).toBe(STAGE5);
    const p = createProfile('Guo', 'en');
    for (const [i, s] of ['stage1', 'stage2', 'stage3'].entries()) completeStage(p, s, null, i + 1);
    expect(stageOpen(p, 'stage5')).toBe(false);
    completeStage(p, 'stage4', null, 4);
    expect(stageOpen(p, 'stage5')).toBe(true);
    expect(whatsNewDue(p, 'stage5')).toEqual([
      'two-defenders',
      'ledgers',
      'warning',
      'reserve-wagon',
      'field-protector',
      'rovan',
    ]);
    expect(stageCompleted(p, 'stage5')).toBe(false);
    completeStage(p, 'stage5', results({ cheatAssisted: true, overall: '-' }), 5);
    expect(stageCompleted(p, 'stage5')).toBe(true);
  });
});

describe('M32b achievements and aids', () => {
  test('eight achievements with the §15.2 names; the aids disable exactly the ones §15.2 names', () => {
    expect(
      ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.stage5.')).map((a) => [a.name, a.aids]),
    ).toEqual([
      ['The Bell Before Dawn', []],
      ['The Ledger Holds', []],
      ['The Warning Endures', []],
      ['Memory Defended', []],
      ['Every Evacuee Safe', ['protection']],
      ['Reserve for Tomorrow', ['protection']],
      ['Steady Through the Alarm', ['road']],
      ['The Road-Cutter Bound', ['grapple']],
    ]);
    const aided = report(results({ aids: ['protection'] }));
    expect(aidBlocked(ach('every-evacuee-safe'), aided)).toBe(true);
    expect(aidBlocked(ach('reserve-for-tomorrow'), aided)).toBe(true);
    expect(aidBlocked(ach('steady-through-the-alarm'), aided)).toBe(false);
  });

  test('the ledger rules: people Secure, the reserve kept, no forced dismount, Rovan bound', () => {
    const p = atStage5();
    expect(achievementMet(p, ach('every-evacuee-safe'), report(results()))).toBe(true);
    const strained = results();
    strained.journey!.rescues[1] = person('fang-ru-staff', 'disrupted');
    expect(achievementMet(p, ach('every-evacuee-safe'), report(strained))).toBe(false);
    expect(achievementMet(p, ach('reserve-for-tomorrow'), report(results()))).toBe(true);
    const lost = results(
      {},
      {
        reserve: [{ id: 'grain', state: 'contested', share: 40 }],
      },
    );
    expect(achievementMet(p, ach('reserve-for-tomorrow'), report(lost))).toBe(false);
    expect(achievementMet(p, ach('steady-through-the-alarm'), report(results()))).toBe(true);
    expect(
      achievementMet(p, ach('steady-through-the-alarm'), report(results({}, { dismounts: 1 }))),
    ).toBe(false);
    expect(
      achievementMet(
        p,
        ach('steady-through-the-alarm'),
        report(results({}, { wagon: 'critical' })),
      ),
    ).toBe(false);
    expect(achievementMet(p, ach('road-cutter-bound'), report(results()))).toBe(true);
    expect(achievementMet(p, ach('road-cutter-bound'), report(results({}, { bound: 1 })))).toBe(
      false,
    );
  });

  test('every Stage 5 achievement needs an unbroken run (no continue)', () => {
    const p = atStage5();
    const s = settleRun(p, report(results({ continuesUsed: 1 })), 10);
    expect(s.achievements.filter((a) => a.startsWith('ach.stage5.'))).toEqual([]);
    const t = settleRun(p, report(results()), 20);
    expect(t.achievements).toEqual(
      expect.arrayContaining(['ach.stage5.bell-before-dawn', 'ach.stage5.every-evacuee-safe']),
    );
  });
});

describe('M32b rewards', () => {
  test('Warning Bell at the first A, Keeper of the First Warning at the first S, once', () => {
    const p = atStage5();
    expect(grantRankRewards(p, STAGE5, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, STAGE5, results({ overall: 'A' }))).toEqual(['emblem.warning-bell']);
    expect(grantRankRewards(p, STAGE5, results({ overall: 'A' }))).toEqual([]);
    expect(grantRankRewards(p, STAGE5, results({ overall: 'S' }))).toEqual([
      'title.keeper-of-the-first-warning',
    ]);
    expect(profileRewards(p).map((r) => r.id)).toEqual([
      'emblem.warning-bell',
      'title.keeper-of-the-first-warning',
    ]);
    const q = atStage5();
    expect(grantRankRewards(q, STAGE5, results({ overall: 'S', continuesUsed: 1 }))).toEqual([]);
    expect(grantRankRewards(q, STAGE5, results({ overall: 'S', cheatAssisted: true }))).toEqual([]);
  });
});
