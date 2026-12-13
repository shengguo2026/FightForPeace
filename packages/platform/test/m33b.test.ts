import { describe, expect, test } from 'vitest';
import { type ReedwaterLedgers, type StageResults } from '@ffp/sim';
import {
  ACHIEVEMENTS,
  MUSEUM,
  achievementMet,
  completeMissionStage,
  completeStage,
  contentIdOf,
  createProfile,
  guestsOfPackage,
  missionOfStage,
  missionPackage,
  missionState,
  profileRewards,
  stageOfContent,
  unlockedGuests,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M33b *No Escape at Reedwater* on the platform: the Hub card opens after Stage 3 and
 * launches the stage file; the run is archived as the Curated Mission; the Museum record
 * opens on any clear, each branch adds its artifact and either opens the Civic Passage
 * Archive; Lin Lan's unlock fact is written once by any valid clear (Cheat-Assisted
 * included); the emblem (first A) and title (first S) are granted once and never to a
 * Cheat-Assisted run; the eight achievements read explicit run facts.
 */
const ID = 'curated.no-escape-at-reedwater';

function ledgers(over: Partial<ReedwaterLedgers> = {}): ReedwaterLedgers {
  return {
    assets: [
      { id: 'relay', state: 'disabled' },
      { id: 'winch', state: 'disabled' },
      { id: 'motorbike', state: 'disabled' },
    ],
    zones: ['market', 'workers', 'passengers'].map((id) => ({
      id,
      cleared: true,
      disrupted: false,
    })),
    custody: ['relaylt', 'winchlt', 'bikecpt', 'cassian'],
    gate: 'interrupted',
    incidents: 0,
    deck: 0,
    used: 0,
    disabled: 3,
    disrupted: 0,
    undisrupted: 3,
    recovery: [0, 0],
    guardians: false,
    custodyFrames: 600,
    evidence: [],
    bonus: 0,
    causes: [],
    ...over,
  };
}

function results(over: Partial<StageResults> = {}): StageResults {
  return {
    stage: 'reedwater',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'A',
    points: 80,
    capped: null,
    score: 9000,
    stats: {
      frames: 1800 * 60,
      defeated: 40,
      surrendered: 4,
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
    cluesTotal: 2,
    standard: true,
    cheatAssisted: false,
    cheatCodes: [],
    cheatFirstBeat: -1,
    preservation: null,
    response: null,
    branches: [],
    capture: null,
    epilogue: [],
    journey: {
      rescues: [],
      record: null,
      story: ['toll-at-dawn'],
      storyClear: ['records'],
      reedwater: ledgers(),
    },
    ...over,
  } as StageResults;
}

function report(r: StageResults, mode: 'solo' | 'coop' = 'solo'): RunReport {
  return {
    contentId: ID,
    results: r,
    mode,
    heroes: mode === 'solo' ? ['lin-lan'] : ['lin-lan', 'river'],
    hero: 'lin-lan',
    loadout: [],
    gameVersion: '0.33.1',
  };
}

function atStage3(done = true): Profile {
  const p = createProfile('Guo', 'en');
  completeStage(p, 'stage1', null, 1);
  completeStage(p, 'stage2', null, 2);
  if (done) completeStage(p, 'stage3', null, 3);
  return p;
}

const branch = (id: string, beat: number) => ({
  beat,
  id,
  artifact: id === 'right-to-passage' ? 'returned-permits' : 'emergency-mooring-line',
  outcome: 1,
});

describe('M33b the Hub card launches the stage file', () => {
  test('the card opens with Stage 3, names the stage file and offers Lin', () => {
    const m = missionPackage(ID)!;
    expect(m.stage).toBe('reedwater');
    expect(missionState(atStage3(false), m)).toBe('locked');
    expect(missionState(atStage3(), m)).toBe('open');
    expect(missionOfStage('reedwater')?.id).toBe(ID);
    expect(contentIdOf('reedwater')).toBe(ID);
    expect(stageOfContent(ID)).toBe('stage3');
    expect(guestsOfPackage(m)).toEqual(['lin-lan']);
  });
});

describe('M33b mission completion', () => {
  test('any clear opens the record; each branch its artifact; either branch the archive', () => {
    const p = atStage3();
    const c = completeMissionStage(p, missionPackage(ID)!, results(), 10);
    expect(c.first).toBe(true);
    expect(c.unlocked.sort()).toEqual([
      'cinema.reedwater.passage-restored',
      'cinema.reedwater.toll-at-dawn',
      'collection.cassians-toll-baton',
      // M33c: the four Reedwater score entries open with any clear too.
      'music.reedwater.before-the-bell',
      'music.reedwater.close-the-crossing',
      'music.reedwater.passage-restored',
      'music.reedwater.tollmasters-last-run',
    ]);
    const one = completeMissionStage(
      p,
      missionPackage(ID)!,
      results({ branches: [branch('secure-every-line', 7)] } as never),
      20,
    );
    expect(one.unlocked.sort()).toEqual([
      'collection.emergency-mooring-line',
      'collection.reedwater-civic-passage-archive',
    ]);
    const other = completeMissionStage(
      p,
      missionPackage(ID)!,
      results({ branches: [branch('right-to-passage', 2)] } as never),
      30,
    );
    expect(other.unlocked).toEqual(['collection.returned-permits']);
    expect(
      MUSEUM.filter(
        (e) =>
          e.id.includes('reedwater') ||
          (e.unlock.kind === 'mission' && (e.unlock as { mission?: string }).mission === ID),
      ).length,
    ).toBe(10); // M33c adds the four score entries
  });

  test("Lin Lan's unlock fact: written once by any valid clear, Cheat-Assisted included", () => {
    const p = atStage3();
    expect(unlockedGuests(p)).toEqual([]);
    const cheat = completeMissionStage(p, missionPackage(ID)!, results({ cheatAssisted: true }), 5);
    expect(cheat.heroes).toEqual(['lin-lan']);
    expect(unlockedGuests(p)).toEqual(['lin-lan']);
    expect(p.progress.progress['heroes.lin-lan.unlocked']).toEqual(['5']);
    const again = completeMissionStage(p, missionPackage(ID)!, results(), 9);
    expect(again.heroes).toBeUndefined();
    expect(p.progress.progress['heroes.lin-lan.unlocked']).toEqual(['5']);
  });

  test('first A grants Open Passage, first S Keeper of Safe Passage, once; never Cheat-Assisted', () => {
    const p = atStage3();
    const m = missionPackage(ID)!;
    expect(
      completeMissionStage(p, m, results({ overall: 'S', cheatAssisted: true })).rewards,
    ).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'B' })).rewards).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'A' })).rewards).toEqual([
      'emblem.open-passage',
    ]);
    expect(completeMissionStage(p, m, results({ overall: 'A' })).rewards).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'S' })).rewards).toEqual([
      'title.keeper-of-safe-passage',
    ]);
    expect(profileRewards(p).map((r) => r.kind)).toEqual(['emblem', 'title']);
  });
});

describe('M33b achievements', () => {
  const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.reedwater.${id}`)!;

  test('eight achievements with the plan decision 10 names', () => {
    expect(
      ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.reedwater.')).map((a) => a.name),
    ).toEqual([
      'No Escape at Reedwater',
      'The Right to Passage',
      'Secure Every Line',
      'Reedwater Stands Free',
      'Every Route Closed',
      'Safe Passage for All',
      'The Last Gate Stays Open',
      'Guardians at the Crossing',
    ]);
    expect(
      ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.reedwater.')).some((a) => a.narrative),
    ).toBe(false);
  });

  test('each rule reads explicit run facts', () => {
    const p = atStage3();
    const r = results();
    const with_ = (o: Partial<ReedwaterLedgers>) =>
      results({ journey: { ...r.journey!, reedwater: ledgers(o) } } as never);
    expect(achievementMet(p, ach('no-escape'), report(r))).toBe(true);
    expect(achievementMet(p, ach('every-route-closed'), report(r))).toBe(true);
    expect(
      achievementMet(p, ach('every-route-closed'), report(with_({ disabled: 2, used: 1 }))),
    ).toBe(false);
    expect(achievementMet(p, ach('safe-passage'), report(r))).toBe(true);
    expect(achievementMet(p, ach('safe-passage'), report(with_({ disrupted: 1 })))).toBe(false);
    expect(achievementMet(p, ach('safe-passage'), report(with_({ incidents: 1 })))).toBe(false);
    expect(achievementMet(p, ach('last-gate'), report(r))).toBe(true);
    expect(achievementMet(p, ach('last-gate'), report(with_({ gate: 'success' })))).toBe(false);
    expect(achievementMet(p, ach('last-gate'), report(with_({ deck: 1 })))).toBe(false);
    const both = results({
      branches: [branch('right-to-passage', 2), branch('secure-every-line', 7)],
    } as never);
    expect(achievementMet(p, ach('right-to-passage'), report(both))).toBe(true);
    expect(achievementMet(p, ach('secure-every-line'), report(both))).toBe(true);
    expect(achievementMet(p, ach('stands-free'), report(both))).toBe(true);
    expect(achievementMet(p, ach('stands-free'), report(r))).toBe(false);
    const guarded = with_({ guardians: true });
    expect(achievementMet(p, ach('guardians'), report(guarded))).toBe(false);
    expect(achievementMet(p, ach('guardians'), report(guarded, 'coop'))).toBe(true);
    expect(achievementMet(p, ach('guardians'), report(r, 'coop'))).toBe(false);
  });
});
