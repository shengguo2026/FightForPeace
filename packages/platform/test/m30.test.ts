import { describe, expect, test } from 'vitest';
import { type StageResults } from '@ffp/sim';
import {
  ACHIEVEMENTS,
  MUSEUM,
  STORM_CHAPTERS,
  STORM_MUSIC,
  STORM_STINGERS,
  STORM_STINGER_SOURCES,
  achievementMet,
  completeMissionStage,
  completeStage,
  contentIdOf,
  createProfile,
  missionOfStage,
  missionPackage,
  missionState,
  profileRewards,
  stageOfContent,
  stormMediaIds,
  type Profile,
  type RunReport,
  heroDrawScale,
} from '../src/index';
import { AssetRegistry } from '../src/assets/registry';

/**
 * M30 *Storm over Qinglan* on the platform: the Hub card opens after Stage 3 and launches
 * the stage file; the run is archived as the Curated Mission; the Museum record opens on
 * any clear and the branches expand it; the emblem (first A) and title (first S) are
 * granted once and never to a Cheat-Assisted run; the eight achievements; the media.
 */
const ID = 'curated.storm-over-qinglan';
const reg = new AssetRegistry();

function rescue(id: string, stateId: string, recovered = false) {
  const state = ['secure', 'strained', 'critical'].indexOf(stateId);
  return { id, beat: 0, state, stateId, share: [100, 50, 0][state]!, branch: false, recovered };
}

function results(over: Partial<StageResults> = {}): StageResults {
  return {
    stage: 'storm',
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
      rescues: ['lu-ya', 'bao-shun', 'teacher'].map((id) => rescue(id, 'secure', true)),
      record: 'documented',
      story: ['turnout'],
      storyClear: ['anchor'],
      breaks: 0,
      redirects: 0,
      brake: 'held',
    },
    ...over,
  } as StageResults;
}

function report(r: StageResults, mode: 'solo' | 'coop' = 'solo'): RunReport {
  return {
    contentId: ID,
    results: r,
    mode,
    heroes: mode === 'solo' ? ['mountain'] : ['mountain', 'river'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.30.0',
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
  artifact: id === 'signal' ? 'storm-relay-log' : 'storehouse-ledger',
  outcome: 1,
});

describe('M30 the Hub card launches the stage file', () => {
  test('the card opens with Stage 3 and names the stage file', () => {
    const m = missionPackage(ID)!;
    expect(m.stage).toBe('storm');
    expect(missionState(atStage3(false), m)).toBe('locked');
    expect(missionState(atStage3(), m)).not.toBe('locked');
    expect(missionOfStage('storm')?.id).toBe(ID);
    expect(missionOfStage('stage3')).toBeNull();
    // The run is archived as the mission's package; its achievements follow Stage 3.
    expect(contentIdOf('storm')).toBe(ID);
    expect(stageOfContent(ID)).toBe('stage3');
  });
});

describe('M30 mission completion', () => {
  test('any clear opens the Museum record; each completed branch adds its artifact', () => {
    const p = atStage3();
    const c = completeMissionStage(p, missionPackage(ID)!, results(), 10);
    expect(c.first).toBe(true);
    expect(c.unlocked).toContain('collection.qinglan-community-rescue-archive');
    expect(c.unlocked).toContain('cinema.storm.after');
    expect(c.unlocked).not.toContain('collection.storm-relay-log');
    const again = completeMissionStage(
      p,
      missionPackage(ID)!,
      results({ branches: [branch('signal', 3), branch('storehouse', 8)] } as never),
      20,
    );
    expect(again.first).toBe(false);
    expect(again.unlocked.sort()).toEqual([
      'collection.storehouse-ledger',
      'collection.storm-relay-log',
    ]);
  });

  test('first A grants the emblem, first S the title, each once; never Cheat-Assisted', () => {
    const p = atStage3();
    const m = missionPackage(ID)!;
    const cheat = completeMissionStage(p, m, results({ overall: 'S', cheatAssisted: true }));
    expect(cheat.rewards).toEqual([]);
    expect(cheat.unlocked.length).toBeGreaterThan(0);
    expect(completeMissionStage(p, m, results({ overall: 'B' })).rewards).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'A' })).rewards).toEqual([
      'emblem.qinglan-rescue-knot',
    ]);
    expect(completeMissionStage(p, m, results({ overall: 'A' })).rewards).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'S' })).rewards).toEqual([
      'title.storm-responder',
    ]);
    expect(completeMissionStage(p, m, results({ overall: 'S' })).rewards).toEqual([]);
    expect(profileRewards(p).map((r) => r.kind)).toEqual(['emblem', 'title']);
  });

  test('a first S grants both at once', () => {
    const p = atStage3();
    const c = completeMissionStage(p, missionPackage(ID)!, results({ overall: 'S' }));
    expect(c.rewards).toEqual(['emblem.qinglan-rescue-knot', 'title.storm-responder']);
  });
});

describe('M30 achievements', () => {
  const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.storm.${id}`)!;

  test('eight achievements with the spec §18 names', () => {
    expect(ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.storm.')).map((a) => a.name)).toEqual([
      'After the Storm',
      'Signal Through the Rain',
      'Every Crate Accounted For',
      'Qinglan Stands Together',
      'Everyone Sheltered',
      'Hook, Brace, Rescue',
      'The Wagon Holds',
      'Guardians in the Downpour',
    ]);
  });

  test('each rule reads the run', () => {
    const p = atStage3();
    const r = results();
    expect(achievementMet(p, ach('after-the-storm'), report(r))).toBe(true);
    expect(achievementMet(p, ach('everyone-sheltered'), report(r))).toBe(true);
    const strained = results({
      journey: {
        ...r.journey!,
        rescues: [rescue('lu-ya', 'strained'), ...r.journey!.rescues.slice(1)],
      },
    });
    expect(achievementMet(p, ach('everyone-sheltered'), report(strained))).toBe(false);
    expect(achievementMet(p, ach('hook-brace-rescue'), report(r))).toBe(true);
    const two = results({
      journey: {
        ...r.journey!,
        rescues: [rescue('lu-ya', 'secure'), ...r.journey!.rescues.slice(1)],
      },
    });
    expect(achievementMet(p, ach('hook-brace-rescue'), report(two))).toBe(false);
    expect(achievementMet(p, ach('the-wagon-holds'), report(r))).toBe(true);
    const released = results({ journey: { ...r.journey!, brake: 'released' } });
    expect(achievementMet(p, ach('the-wagon-holds'), report(released))).toBe(false);
    const both = results({ branches: [branch('signal', 3), branch('storehouse', 8)] } as never);
    expect(achievementMet(p, ach('signal-through-the-rain'), report(both))).toBe(true);
    expect(achievementMet(p, ach('every-crate-accounted-for'), report(both))).toBe(true);
    expect(achievementMet(p, ach('qinglan-stands-together'), report(both))).toBe(true);
    expect(achievementMet(p, ach('qinglan-stands-together'), report(r))).toBe(false);
    expect(achievementMet(p, ach('guardians-in-the-downpour'), report(r))).toBe(false);
    expect(achievementMet(p, ach('guardians-in-the-downpour'), report(r, 'coop'))).toBe(true);
  });
});

describe('M30 media', () => {
  test('every Museum entry of the record resolves to its chapter or cue (pictures: tests/release)', () => {
    const entries = MUSEUM.filter(
      (e) => e.unlock.kind === 'mission' && (e.unlock as { mission?: string }).mission === ID,
    );
    expect(entries.length).toBeGreaterThanOrEqual(17);
    const cinema = new Set(STORM_CHAPTERS.map((c) => c.id));
    const cues = new Set(STORM_MUSIC.map((c) => c.id));
    for (const e of entries) {
      if (e.section === 'cinema') expect(cinema.has(e.asset)).toBe(true);
      if (e.section === 'music') expect(cues.has(e.asset.split(':')[0]!)).toBe(true);
    }
  });

  test('every story, music and stinger id is in the manifest', () => {
    const synth = new Set([
      ...STORM_CHAPTERS.map((c) => c.id),
      'cine.storm.moments',
      ...STORM_MUSIC.map((c) => c.id),
    ]);
    for (const id of stormMediaIds())
      if (!synth.has(id) && !id.startsWith('amb.')) expect(!!reg.url(id), id).toBe(true);
    for (const id of Object.values(STORM_STINGERS)) expect(!!reg.url(id), id).toBe(true);
    expect(Object.keys(STORM_STINGER_SOURCES).sort()).toEqual(Object.keys(STORM_STINGERS).sort());
  });

  test('the outfit matrix: every Stage 3 weapon and horse sheet has its base twin', () => {
    for (const hero of ['mountain', 'river', 'wind', 'fire'])
      for (const k of ['axe', 'hammer', 'hookstaff', 'horse-ride', 'horse-attack', 'horse-gallop'])
        expect(reg.sheet(`hero.${hero}.base.sheet.${k}`), `${hero} ${k}`).toBeTruthy();
  });

  // Guo, 2026-11-29: Mara looked smaller than the heroes. The boss stands at least as tall
  // as every hero's idle figure (drawn height = figure px x sheet scale x hero factor).
  test('Mara Venn is drawn no smaller than the heroes', () => {
    const drawn = (key: string) => {
      const s = reg.sheet(key)!.sheet;
      const figs = s.cells.filter((c) => c).map((c) => c!.foot - c!.y0);
      figs.sort((a, b) => a - b);
      return figs[Math.floor(figs.length / 2)]! * (s.scale ?? 1) * heroDrawScale(key);
    };
    const mara = drawn('enemy.mara.sheet.idle-walk');
    for (const hero of ['mountain', 'river', 'wind', 'fire'])
      expect(mara, hero).toBeGreaterThanOrEqual(drawn(`hero.${hero}.sheet.idle`));
    expect(mara).toBeLessThan(drawn('enemy.garran.sheet.idle-walk'));
  });

  // Guo, 2026-11-29: Mara grew at each phase change. Her action sheets were packed with a
  // larger figure than her idle and walk; each is drawn down to the idle's size.
  test("Mara's phase stances are drawn at her idle size", () => {
    const scale = (k: string) => reg.sheet(`enemy.mara.sheet.${k}`)!.sheet.scale ?? 1;
    expect(scale('idle-walk')).toBe(1);
    expect(scale('walk')).toBe(1);
    for (const k of [
      'hook-a',
      'hook-b',
      'hook-jam',
      'brake',
      'clinch',
      'strikes',
      'defense',
      'hit',
    ]) {
      expect(scale(k), k).toBeLessThan(1);
      expect(scale(k), k).toBeGreaterThan(0.75);
    }
    // Guo, 2026-11-29: her guard (DEFENSE) looked smaller than her stances at 0.88.
    expect(scale('defense')).toBeGreaterThan(scale('brake'));
  });
});
