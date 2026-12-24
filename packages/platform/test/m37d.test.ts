import { describe, expect, test } from 'vitest';
import { PROGRESSION, STAGES, type StageResults } from '@ffp/sim';
import {
  ACHIEVEMENTS,
  MUSEUM,
  SUSPEND_STAGES,
  achievementMet,
  completeMissionStage,
  completeStage,
  contentIdOf,
  createProfile,
  grantRankRewards,
  missionPackage,
  missionState,
  museumState,
  packageOpen,
  settleRun,
  surveyPatrolPreview,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M37d *The Vanishing Survey* on the platform (plan, Vanishing Survey §21-§27): the package
 * launches after Stage 6; the eight achievements read the sim's eligible-run verdicts;
 * Continued, Party Changed and Cheat-Assisted clears keep access and narrative records only;
 * the Survey Triangle, the Survey Line Patrol fact and the Ultimate title; the four Museum
 * exhibits (the restoration needs both branches in one run); the Survey Recovery Drill and its
 * after-clear lesson.
 */
const VS = 'curated.vanishing-survey';

function survey(over: Record<string, unknown> = {}, awards: Record<string, boolean> = {}) {
  return {
    items: [],
    decoys: [],
    groups: [],
    property: [],
    escape: 0,
    captured: true,
    branches: [true, true],
    wrongMarks: 0,
    decoysIdentified: 6,
    debitSeconds: 0,
    seconds: 2200,
    branchSeconds: 300,
    causes: [],
    inserts: [],
    integrity: 'standard',
    valid: true,
    score: 90_000,
    branchPoints: 10,
    awards: {
      eligible: true,
      warningBench: true,
      routesMargin: true,
      everyRoute: true,
      everyCaseIntact: true,
      noFalseTrail: true,
      marketWithoutHarm: true,
      lastLiftStopped: true,
      ...awards,
    },
    work: [],
    highlights: [],
    archive: { solo: 1, coop: 0, party: -1, rejoin: -1 },
    players: 1,
    ...over,
  };
}

function results(
  over: Partial<StageResults> = {},
  s: Record<string, unknown> = {},
  awards: Record<string, boolean> = {},
) {
  return {
    stage: 'vanishingsurvey',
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
      { id: 'warning-bench', outcome: 1 },
      { id: 'routes-margin', outcome: 1 },
    ],
    capture: null,
    epilogue: [],
    aids: [],
    journey: { survey: survey(s, awards) },
    ...over,
  } as unknown as StageResults;
}

function report(r: StageResults): RunReport {
  return {
    contentId: VS,
    results: r,
    mode: 'solo',
    heroes: ['mountain'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.37.3',
  };
}

function afterStage6(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'].entries())
    completeStage(p, s, null, i + 1);
  return p;
}

const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.vanishing-survey.${id}`)!;

describe('M37d package', () => {
  test('the mission is installed, opens after Stage 6 and is its own content id', () => {
    const m = missionPackage(VS)!;
    expect(m.status).toBe('available');
    expect(m.stage).toBe('vanishingsurvey');
    expect(contentIdOf('vanishingsurvey')).toBe(VS);
    expect(missionState(createProfile('Guo', 'en'), m)).toBe('locked');
    expect(missionState(afterStage6(), m)).toBe('open');
    expect(STAGES.find((s) => s.id === 'vanishingsurvey')!.notApplicable).toEqual([
      'STEADYRIDE',
      'SAFEPASSAGE',
    ]);
    expect(SUSPEND_STAGES).toContain('vanishingsurvey');
  });
});

describe('M37d achievements (§23)', () => {
  test('eight achievements with the spec names, none needing co-op', () => {
    const list = ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.vanishing-survey.'));
    expect(list.map((a) => a.name)).toEqual([
      'The Vanishing Survey',
      'The Warning Bench',
      'Routes in the Margin',
      'Every Route Remembered',
      'Every Case Intact',
      'No False Trail',
      'Market without Harm',
      'The Last Lift Stopped',
    ]);
    for (const a of list) expect(a.rule.coop ?? false, a.id).toBe(false);
  });

  test('each record rule reads its own verdict', () => {
    const p = afterStage6();
    const ok = report(results());
    for (const id of [
      'clear',
      'warning-bench',
      'routes-margin',
      'every-route',
      'every-case-intact',
      'no-false-trail',
      'market-without-harm',
      'last-lift-stopped',
    ])
      expect(achievementMet(p, ach(id), ok), id).toBe(true);
    const pairs = [
      ['every-case-intact', 'everyCaseIntact'],
      ['no-false-trail', 'noFalseTrail'],
      ['market-without-harm', 'marketWithoutHarm'],
      ['last-lift-stopped', 'lastLiftStopped'],
    ] as const;
    for (const [id, key] of pairs)
      expect(achievementMet(p, ach(id), report(results({}, {}, { [key]: false }))), id).toBe(false);
    const one = results({ branches: [{ id: 'warning-bench', outcome: 1 }] as never });
    expect(achievementMet(p, ach('warning-bench'), report(one))).toBe(true);
    expect(achievementMet(p, ach('routes-margin'), report(one))).toBe(false);
    expect(achievementMet(p, ach('every-route'), report(one))).toBe(false);
  });

  test('a Standard or Continued clear pays; Party Changed and Cheat-Assisted keep only access', () => {
    // Guo (M37d), as for Stage 6: a continued run is ranked, paid and recorded.
    const c = afterStage6();
    const sc = settleRun(c, report(results({ continuesUsed: 1 }, { integrity: 'continued' })), 10);
    expect(sc.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
    expect(
      grantRankRewards(
        c,
        VS,
        results({ overall: 'A', continuesUsed: 1 }, { integrity: 'continued' }),
      ),
    ).toEqual(['emblem.survey-triangle']);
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
      expect(p.progress.records[VS], integrity).toBeUndefined();
      expect(grantRankRewards(p, VS, results({ overall: 'S' }, { integrity })), integrity).toEqual(
        [],
      );
    }
    const p = afterStage6();
    const s = settleRun(p, report(results()), 20);
    expect(s.achievements).toEqual(
      expect.arrayContaining(
        ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.vanishing-survey.')).map((a) => a.id),
      ),
    );
    expect(s.lines.some((l) => !l.suppressed && l.amount > 0)).toBe(true);
    expect(p.progress.records[VS]).toBeDefined();
  });
});

describe('M37d rewards (§23)', () => {
  test('the Survey Triangle at the first A, the colourway fact at the first S, the title on Ultimate', () => {
    const p = afterStage6();
    expect(grantRankRewards(p, VS, results({ overall: 'B' }))).toEqual([]);
    expect(grantRankRewards(p, VS, results({ overall: 'A' }))).toEqual(['emblem.survey-triangle']);
    expect(surveyPatrolPreview(p)).toBe(false);
    expect(grantRankRewards(p, VS, results({ overall: 'S' }))).toEqual(['fact.survey-line-patrol']);
    expect(surveyPatrolPreview(p)).toBe(true);
    expect(grantRankRewards(p, VS, results({ overall: 'C', difficulty: 4 }))).toEqual([
      'title.keeper-of-the-safe-routes',
    ]);
    expect(grantRankRewards(p, VS, results({ overall: 'S', difficulty: 4 }))).toEqual([]);
  });
});

describe('M37d Museum and Academy (§19, §26)', () => {
  const entry = (id: string) => MUSEUM.find((m) => m.id === `collection.vanishing-survey-${id}`)!;

  test('the Atlas on any clear, each branch its exhibit, the restoration both in one run', () => {
    const p = afterStage6();
    const m = missionPackage(VS)!;
    completeMissionStage(
      p,
      m,
      results({
        cheatAssisted: true,
        overall: '-',
        branches: [{ id: 'warning-bench', outcome: 1 }] as never,
      }),
      40,
    );
    expect(museumState(p, entry('hazard-atlas'))).toBe('unlocked');
    expect(museumState(p, entry('calibration-bench'))).toBe('unlocked');
    expect(museumState(p, entry('margin-folios'))).not.toBe('unlocked');
    expect(museumState(p, entry('atlas-restoration'))).not.toBe('unlocked');
    // The other branch alone in a later run does not restore the Atlas.
    completeMissionStage(
      p,
      m,
      results({ branches: [{ id: 'routes-margin', outcome: 1 }] as never }),
      41,
    );
    expect(museumState(p, entry('margin-folios'))).toBe('unlocked');
    expect(museumState(p, entry('atlas-restoration'))).not.toBe('unlocked');
    completeMissionStage(p, m, results(), 42);
    expect(museumState(p, entry('atlas-restoration'))).toBe('unlocked');
  });

  test('five drill lessons open with the mission, Break the Broker’s Escape after the clear', () => {
    const route = (id: string) => PROGRESSION.academy.find((r) => r.id === id)!;
    const drill = route('academy.vanishing-survey');
    const after = route('academy.vanishing-survey-after');
    expect(drill.credits).toBe(false);
    expect(after.credits).toBe(false);
    expect(drill.lessons.map((l) => l.name)).toEqual([
      'Read the Case',
      'Stop the Carrier',
      'Protect the Condition',
      'Clear the Market',
      'Work the Cableway',
    ]);
    expect(after.lessons.map((l) => l.name)).toEqual(["Break the Broker's Escape"]);
    const p = createProfile('Guo', 'en');
    expect(packageOpen(p, drill)).toBe(false);
    const q = afterStage6();
    expect(packageOpen(q, drill)).toBe(true);
    expect(packageOpen(q, after)).toBe(false);
    completeMissionStage(q, missionPackage(VS)!, results(), 50);
    expect(packageOpen(q, after)).toBe(true);
  });
});
