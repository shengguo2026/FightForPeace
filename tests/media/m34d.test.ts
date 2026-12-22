import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { type MedicineResult, type StageResults } from '../../packages/sim/src/index';
import {
  MEDICINE_ROAD_BEAT_MUSIC,
  MEDICINE_ROAD_ID,
  MEDICINE_ROAD_MUSIC,
  MEDICINE_ROAD_ROOM_AREA,
  MR_CARD_STILL,
  medicineRoadAmbience,
  medicineRoadLayerIds,
  medicineRoadStingers,
  type MedicineStingView,
} from '../../packages/platform/src/media/medicineroad';
import {
  ACHIEVEMENTS,
  MUSEUM,
  achievementMet,
  clinicPatrolPreview,
  completeMissionStage,
  completeStage,
  contentIdOf,
  missionOfStage,
  missionPackage,
  missionState,
  profileRewards,
  type Profile,
  type RunReport,
} from '../../packages/platform/src/index';
import { createProfile } from '../../packages/platform/src/save/schema';
import { ARENAS, STAGES } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M34d *The Medicine Road* on the platform: the Hub card opens after Stage 5 and launches the
 * stage file; any clear opens the record, each branch its artifact; the first A, first S and
 * first Ultimate clear grant the emblem, the Wardrobe preview fact and the title once (never
 * Cheat-Assisted); the four achievements read explicit run facts; every room has its B7
 * backdrops and every shell picture exists; the score follows the route and the stingers fire
 * on what changed.
 */
type Entry = { url: string; layer?: unknown };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);

function medicine(over: Partial<MedicineResult> = {}): MedicineResult {
  return {
    vehicle: 'roadworthy',
    cases: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) => ({
      id,
      custody: 'delivered',
      seal: 'intact',
      history: false,
    })),
    repairs: [
      { id: 'brake-line', state: 'completed', interruptions: 0 },
      { id: 'cooling', state: 'completed', interruptions: 0 },
    ],
    obstructions: { total: 3, reopened: 0, fallbacks: 0 },
    incidents: 0,
    collateral: 0,
    parts: { cargo: 20, vehicle: 10, repairs: 10, route: 5 },
    causes: [],
    inserts: ['i01'],
    bikes: [],
    beacon: false,
    parcel: false,
    branchSeconds: 0,
    work: [{ repairs: 2, clears: 3, recovered: 0, racked: 0 }],
    luoPhases: [0, 1, 2],
    luoCustody: true,
    highlights: [],
    bonus: 0,
    players: 1,
    ...over,
  } as MedicineResult;
}

function results(over: Partial<StageResults> = {}, med: Partial<MedicineResult> = {}) {
  return {
    stage: 'medicineroad',
    difficulty: 1,
    startBeat: 0,
    grades: [],
    overall: 'B',
    points: 70,
    capped: null,
    score: 9000,
    stats: { frames: 1800 * 60, bestHits: 4 },
    continuesUsed: 0,
    standard: true,
    cheatAssisted: false,
    cheatCodes: [],
    cheatFirstBeat: -1,
    branches: [],
    journey: { rescues: [], record: null, story: [], storyClear: [], medicine: medicine(med) },
    ...over,
  } as unknown as StageResults;
}

const branch = (id: string, beat: number) => ({ beat, id, artifact: id, outcome: 1 });

function report(r: StageResults, mode: 'solo' | 'coop' = 'solo'): RunReport {
  return {
    contentId: MEDICINE_ROAD_ID,
    results: r,
    mode,
    heroes: mode === 'solo' ? ['mountain'] : ['mountain', 'river'],
    hero: 'mountain',
    loadout: [],
    gameVersion: '0.34.3',
  };
}

function atStage5(done = true): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4'].entries())
    completeStage(p, s, null, i + 1);
  if (done) completeStage(p, 'stage5', null, 5);
  return p;
}

describe('M34d the Hub card launches the stage file', () => {
  test('the card opens with Stage 5 and names the Medicine Road stage', () => {
    const m = missionPackage(MEDICINE_ROAD_ID)!;
    expect(m.status).toBe('available');
    expect(m.stage).toBe('medicineroad');
    expect(STAGES.some((s) => s.id === 'medicineroad')).toBe(true);
    expect(missionState(atStage5(false), m)).toBe('locked');
    expect(missionState(atStage5(), m)).toBe('open');
    expect(missionOfStage('medicineroad')?.id).toBe(MEDICINE_ROAD_ID);
    expect(contentIdOf('medicineroad')).toBe(MEDICINE_ROAD_ID);
  });
});

describe('M34d completion and rewards', () => {
  test('any clear opens the record, cinemas and score; each branch adds its artifact', () => {
    const p = atStage5();
    const m = missionPackage(MEDICINE_ROAD_ID)!;
    const c = completeMissionStage(p, m, results(), 10);
    expect(c.first).toBe(true);
    expect(c.unlocked.sort()).toEqual([
      'cinema.medicine-road.before-the-long-road',
      'cinema.medicine-road.road-reaches-them',
      'collection.medicine-road-clinic-network',
      'music.medicine-road.dawn-dispatch',
      'music.medicine-road.roadmasters-demand',
    ]);
    expect(
      completeMissionStage(p, m, results({ branches: [branch('beacon', 5)] } as never), 20)
        .unlocked,
    ).toEqual(['collection.medicine-road-beacon-lens']);
    expect(
      completeMissionStage(p, m, results({ branches: [branch('one-more-clinic', 9)] } as never), 30)
        .unlocked,
    ).toEqual(['collection.medicine-road-route-token']);
    expect(MUSEUM.filter((e) => e.id.includes('medicine-road')).length).toBeGreaterThanOrEqual(7);
  });

  test('first A the emblem, first S the Wardrobe preview, first Ultimate clear the title', () => {
    const p = atStage5();
    const m = missionPackage(MEDICINE_ROAD_ID)!;
    expect(
      completeMissionStage(p, m, results({ overall: 'S', difficulty: 4, cheatAssisted: true }))
        .rewards,
    ).toEqual([]);
    expect(clinicPatrolPreview(p)).toBe(false);
    expect(completeMissionStage(p, m, results({ overall: 'B' })).rewards).toEqual([]);
    expect(completeMissionStage(p, m, results({ overall: 'A' })).rewards).toEqual([
      'emblem.six-case-convoy',
    ]);
    expect(completeMissionStage(p, m, results({ overall: 'S' })).rewards).toEqual([
      'fact.clinic-route-patrol',
    ]);
    expect(clinicPatrolPreview(p)).toBe(true);
    expect(completeMissionStage(p, m, results({ overall: 'C', difficulty: 4 })).rewards).toEqual([
      'title.road-of-care',
    ]);
    expect(completeMissionStage(p, m, results({ overall: 'S', difficulty: 4 })).rewards).toEqual(
      [],
    );
    expect(profileRewards(p).filter((r) => /convoy|patrol|care/.test(r.id))).toEqual([
      { id: 'emblem.six-case-convoy', kind: 'emblem' },
      { id: 'fact.clinic-route-patrol', kind: 'fact' },
      { id: 'title.road-of-care', kind: 'title' },
    ]);
  });
});

describe('M34d achievements', () => {
  const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === `ach.medicine-road.${id}`)!;

  test('four achievements, each reading explicit run facts', () => {
    expect(ACHIEVEMENTS.filter((a) => a.id.startsWith('ach.medicine-road.')).length).toBe(4);
    const p = atStage5();
    const r = results();
    expect(achievementMet(p, ach('delivery-arrives'), report(r))).toBe(true);
    expect(achievementMet(p, ach('every-seal-intact'), report(r))).toBe(true);
    const scuffed = medicine().cases.map((c, i) => (i === 2 ? { ...c, seal: 'scuffed' } : c));
    for (const bad of [
      { cases: scuffed },
      { vehicle: 'damaged' },
      { repairs: [{ id: 'brake-line', state: 'interrupted', interruptions: 1 }] },
    ] as Partial<MedicineResult>[])
      expect(achievementMet(p, ach('every-seal-intact'), report(results({}, bad)))).toBe(false);
    const both = results({
      branches: [branch('beacon', 5), branch('one-more-clinic', 9)],
    } as never);
    expect(achievementMet(p, ach('care-every-road'), report(both))).toBe(true);
    expect(achievementMet(p, ach('care-every-road'), report(r))).toBe(false);
    expect(achievementMet(p, ach('guardian'), report(results({ overall: 'S' })))).toBe(false);
    expect(
      achievementMet(p, ach('guardian'), report(results({ overall: 'S', difficulty: 2 }))),
    ).toBe(true);
    expect(
      achievementMet(p, ach('guardian'), report(results({ overall: 'A', difficulty: 4 }))),
    ).toBe(false);
  });
});

describe('M34d pictures (B7, B8, B9)', () => {
  test('every room and the corridor have four backdrop layers that exist', () => {
    const rooms = STAGES.find((s) => s.id === 'medicineroad')!.beats.map((b) =>
      b.corridor ? b.corridor : ARENAS[b.arena]!.id,
    );
    for (const room of rooms) expect(MEDICINE_ROAD_ROOM_AREA[room], room).toBeDefined();
    const ids = medicineRoadLayerIds();
    expect(ids.length).toBe(32);
    for (const id of ids) {
      expect(assets[id]?.layer, id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
  });

  test('the card, badge, icons, artifacts, portraits and patrol outfits are shell files', () => {
    for (const name of [
      MR_CARD_STILL,
      'mr-brief',
      'mr-bl04',
      'badge-six-case',
      'icons-ach-mr',
      'icons-mr-vehicle',
      'icons-mr-cases',
      'icons-mr-route',
      'icons-mr-branch',
      'artifact-medicine-road-clinic-network',
      'artifact-medicine-road-beacon-lens',
      'artifact-medicine-road-route-token',
      'portraits-mr',
      'portrait-luojian',
      'expressions-luojian',
      'outfit-mr-patrol-mountain',
      'outfit-mr-patrol-river',
      'outfit-mr-patrol-wind',
      'outfit-mr-patrol-fire',
      'outfit-mr-patrol-lin-lan',
    ])
      expect(existsSync(pub(`art/shell/${name}.webp`)), name).toBe(true);
    expect(assets['story.medicine-road.keyart'], 'key art').toBeDefined();
  });
});

describe('M34d Luo Jian keeps his size into custody (Guo 2026-12-22)', () => {
  test('sitting with open hands is as big as sitting restrained', () => {
    type Sheet = { scale?: number; cells: { y0: number; foot: number }[] };
    const sheet = (k: string) => (assets[`enemy.luojian.sheet.${k}`] as { sheet?: Sheet }).sheet!;
    const h = (k: string, i: number) => {
      const s = sheet(k);
      return (s.cells[i]!.foot - s.cells[i]!.y0) * (s.scale ?? 1);
    };
    // HIT 5 (Controlled Incapacitation) is followed by CUSTODY 0 (Restraint Protected).
    expect(h('hit', 5) / h('custody', 0)).toBeGreaterThan(0.94);
    expect(h('hit', 5) / h('custody', 0)).toBeLessThan(1.08);
  });
});

describe('M34d score and stingers', () => {
  test('every beat names a delivered cue and state; branch places share their link bed', () => {
    const cues = new Map(MEDICINE_ROAD_MUSIC.map((c) => [c.id, c]));
    for (const beat of STAGES.find((s) => s.id === 'medicineroad')!.beats) {
      const m = MEDICINE_ROAD_BEAT_MUSIC[beat.id];
      expect(m, beat.id).toBeDefined();
      expect(cues.get(m!.cue)?.states[m!.state], `${beat.id} ${m!.state}`).toBeDefined();
    }
    expect(medicineRoadAmbience('beacon')).toBe(medicineRoadAmbience('tunnel'));
    expect(medicineRoadAmbience('footpath')).toBe(medicineRoadAmbience('switchbacks'));
    expect(medicineRoadAmbience('turnout')).toBe(medicineRoadAmbience('viaduct'));
    expect(medicineRoadAmbience(undefined)).toBeNull();
  });

  test('stingers fire once on each change, never on the first frame', () => {
    const v: MedicineStingView = {
      checkpoint: -1,
      repairs: 0,
      recovered: 0,
      branches: 0,
      dismount: false,
    };
    expect(medicineRoadStingers(null, v)).toEqual([]);
    expect(medicineRoadStingers(v, v)).toEqual([]);
    const next = { checkpoint: 4, repairs: 1, recovered: 1, branches: 1, dismount: true };
    expect(medicineRoadStingers(v, next)).toEqual([
      'checkpoint',
      'repair',
      'recovered',
      'branch',
      'dismount',
    ]);
    expect(medicineRoadStingers(next, next)).toEqual([]);
  });
});
