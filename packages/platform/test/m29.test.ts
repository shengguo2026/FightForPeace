import type { StageResults } from '@ffp/sim';
import { describe, expect, test } from 'vitest';
import {
  MemoryBackend,
  ProfileStore,
  completeStage,
  createProfile,
  dossierView,
  museumNew,
  researchView,
  settleRun,
  type Profile,
  type RunReport,
} from '../src/index';

/**
 * M29 (Stage 3 spec §17, §19): a Stage 3 completion awards its Credits, Museum folio and
 * artifacts, Dossier page, research and achievements once; a repeat, a resumed run and a
 * re-entered profile never award the one-time parts again; a branch done only on a later
 * run unlocks just its own artifact; a backup carries all Stage 3 progress through export
 * and import (merge and replace). The M23 checks for Stage 2, pointed at Stage 3.
 */
const STAGE3 = 'story.stage3.herb-mountain';

function rescue(id: string, stateId: string, branch = false) {
  const state = ['secure', 'strained', 'critical'].indexOf(stateId);
  return { id, beat: 0, state, stateId, share: [100, 50, 0][state]!, branch };
}

function results(over: Partial<StageResults> = {}): StageResults {
  return {
    stage: 'stage3',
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
      clues: 3,
      evidence: 1,
      bestHits: 9,
      bestDamage: 300,
    },
    continuesUsed: 0,
    workersTotal: 0,
    cluesTotal: 3,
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
      rescues: ['gao-wen', 'tao-min', 'an-bo', 'ren-xia'].map((id) => rescue(id, 'secure')),
      record: 'documented',
      story: ['radio', 'cabin'],
      storyClear: ['escape'],
      breaks: 0,
      redirects: 2,
    },
    ...over,
  };
}

function report(r: StageResults): RunReport {
  return {
    contentId: STAGE3,
    results: r,
    mode: 'solo',
    heroes: ['mountain'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.29.0',
  };
}

function atStage3(): Profile {
  const p = createProfile('Guo', 'de', 1);
  completeStage(p, 'stage1', null, 2);
  completeStage(p, 'stage2', null, 3);
  return p;
}

/** One finished Stage 3 run as the game records it: the campaign, then the settlement. */
function finish(p: Profile, r: StageResults, now: number) {
  return {
    completion: completeStage(p, 'stage3', r, now),
    settlement: settleRun(p, report(r), now),
  };
}

describe('Stage 3 rewards are awarded once', () => {
  test('a repeat clear unlocks nothing new and pays no one-time bonus again', () => {
    const p = atStage3();
    const first = finish(p, results(), 10);
    expect(first.completion.first).toBe(true);
    expect(first.completion.unlocked.length).toBeGreaterThan(0);
    expect(first.settlement.total).toBeGreaterThan(0);
    const museum = structuredClone(p.museum);
    const dossier = dossierView(p);
    const research = researchView(p);
    const achievements = [...Object.keys(p.progress.achievements)].sort();

    const again = finish(p, results(), 20);
    expect(again.completion.first).toBe(false);
    expect(again.completion.unlocked).toEqual([]);
    expect(again.settlement.achievements).toEqual([]);
    // Only the lines every clear pays (a Hero Mastery level reached on this run is its own
    // one-time line): no first clear, first rank, clue or achievement line again.
    expect(again.settlement.lines.map((l) => l.id).filter((id) => id !== 'mastery')).toEqual([
      'completion',
      'difficulty',
      'rank',
    ]);
    expect(p.museum).toEqual(museum);
    expect(dossierView(p)).toEqual(dossier);
    expect(researchView(p)).toEqual(research);
    expect(Object.keys(p.progress.achievements).sort()).toEqual(achievements);
    expect(p.campaign.completed.filter((s) => s === 'stage3')).toHaveLength(1);
  });

  test('a run resumed from a checkpoint counts as the same completion, once', () => {
    const p = atStage3();
    finish(p, results({ startBeat: 8 }), 10);
    expect(p.campaign.completed).toContain('stage3');
    const unlocked = Object.keys(p.museum.unlocked).length;
    finish(p, results({ startBeat: 16 }), 20);
    expect(Object.keys(p.museum.unlocked).length).toBe(unlocked);
  });

  test('a branch completed only on a later run unlocks just its own artifact', () => {
    const p = atStage3();
    finish(p, results({ branches: [] }), 10);
    const before = Object.keys(p.museum.unlocked);
    const later = finish(
      p,
      results({
        branches: [{ beat: 4, id: 'signal-hut', artifact: 'qinglan-rescue-bell', outcome: 1 }],
      }),
      20,
    );
    expect(later.completion.unlocked).toEqual(['collection.qinglan-rescue-bell']);
    expect(Object.keys(p.museum.unlocked).length).toBe(before.length + 1);
  });

  test('a Cheat-Assisted clear keeps story progress but pays no Credits', () => {
    const p = atStage3();
    const credits = p.progress.credits;
    const s = finish(p, results({ cheatAssisted: true, cheatCodes: ['STEADYRIDE'] }), 10);
    expect(s.completion.first).toBe(true);
    expect(s.settlement.total).toBe(0);
    expect(p.progress.credits).toBe(credits);
  });
});

describe('backup and import keep Stage 3 progress', () => {
  async function exported() {
    let now = Date.UTC(2026, 10, 14);
    const store = new ProfileStore(new MemoryBackend(), '0.29.0', () => (now += 1000));
    const p = atStage3();
    finish(p, results(), 10);

    await store.save(p);
    return { p, file: await store.exportBackup() };
  }

  function stage3Parts(p: Profile) {
    return {
      completed: p.campaign.completed,
      museum: p.museum.unlocked,
      dossier: p.sponsorDossier,
      research: p.research,
      records: p.progress.records,
      achievements: p.progress.achievements,
      owned: p.progress.owned,
      credits: p.progress.credits,
    };
  }

  test('merge import adds the profile with every Stage 3 record', async () => {
    const { p, file } = await exported();
    const store = new ProfileStore(new MemoryBackend(), '0.29.0', () => Date.UTC(2026, 10, 15));
    const res = await store.applyImport(file, { mode: 'merge' });
    expect(res.added).toHaveLength(1);
    const back = (await store.load(res.added[0]!)).profile!;
    expect(stage3Parts(back)).toEqual(stage3Parts(p));
    expect(museumNew(back)).toBe(museumNew(p));
  });

  test('replace import over an older copy brings the Stage 3 progress back', async () => {
    const { p, file } = await exported();
    const store = new ProfileStore(new MemoryBackend(), '0.29.0', () => Date.UTC(2026, 10, 15));
    const old = atStage3();
    old.id = p.id;
    await store.save(old);
    await store.applyImport(file, { mode: 'replace', ids: [p.id] });
    const back = (await store.load(p.id)).profile!;
    expect(stage3Parts(back)).toEqual(stage3Parts(p));
    expect(back.campaign.completed).toContain('stage3');
  });
});
