import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HEROES } from '../../packages/sim/src/index';
import {
  LUO_CUE,
  LUO_PHASE_STATES,
  MEDICINE_ROAD_AMBIENCE,
  MEDICINE_ROAD_ID,
  MEDICINE_ROAD_MUSIC,
  MEDICINE_ROAD_STINGERS,
  MR_F01,
  MR_LAB_RECORDS,
  MR_ROAD_REACHES_THEM,
  PLATE_FLOOR,
  PLATE_FLOOR_OVERRIDES,
  beforeTheLongRoad,
  labRecordState,
  medicineRoadMediaIds,
  medicineRoadSoundIds,
  plateFloor,
} from '../../packages/platform/src/media/medicineroad';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { MEDICINE_ROAD_SFX, codedSfx } from '../../packages/platform/src/media/codedSfx';
import {
  guestFacts,
  guestsOffered,
  missionHeroes,
  missionPackage,
  unlockGuest,
} from '../../packages/platform/src/progress/missions';
import { createProfile } from '../../packages/platform/src/save/schema';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M34a *The Medicine Road* frame (plan decisions 3 and 5–11): the pool gains Lin Lan, both
 * still sequences name only approved pictures that exist, the coda shows the inserts its record
 * earns, every cue, stinger and loop is a delivered file, and the coded sounds exist.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);

describe('M34a who can play (§32.1, review 22 check 2)', () => {
  const m = missionPackage(MEDICINE_ROAD_ID)!;
  const fresh = () => createProfile('Guo', 'en');

  test('the four heroes always; Lin Lan only after her unlock; Sheng and Liang never', () => {
    const before = missionHeroes(m, 1, guestFacts(fresh())).eligible;
    expect(before).toEqual(['mountain', 'river', 'wind', 'fire']);
    const p = fresh();
    unlockGuest(p, 'lin-lan', 1);
    const after = missionHeroes(m, 2, guestFacts(p)).eligible;
    expect(after).toEqual(['mountain', 'river', 'wind', 'fire', 'lin-lan']);
    expect(guestsOffered(m, guestFacts(fresh()))).toEqual([]);
    for (const h of HEROES.filter((x) => /sheng|liang/.test(x.id)))
      expect(after, h.id).not.toContain(h.id);
  });
});

describe('M34a story (decisions 6 and 7)', () => {
  test('every picture, the briefing and the loop are approved files that exist', () => {
    for (const id of medicineRoadMediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(assets[MR_F01.clip]!.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(assets[MR_F01.clip]!.url))).toBe(true);
  });

  test('BL03 lays the picked heroes over the bikes; with none the narrator speaks', () => {
    const bl03 = (h: string[]) => beforeTheLongRoad(h).shots[2] as { portraits?: string[] };
    expect(bl03(['mountain', 'lin-lan']).portraits).toEqual(['mountain', 'lin-lan']);
    expect(bl03([]).portraits).toBeUndefined();
    for (const h of ['mountain', 'river', 'wind', 'fire', 'lin-lan'])
      expect(existsSync(pub(`art/shell/portrait-${h}.webp`)), h).toBe(true);
  });

  test('the coda shows exactly the inserts each Lab record earns', () => {
    const want: Record<string, string[]> = {
      clean: ['i01'],
      scuffed: ['i02'],
      stabilized: ['i01', 'i03'],
      branches: ['i01', 'i04', 'i05'],
      everything: ['i02', 'i03', 'i04', 'i05'],
    };
    for (const r of MR_LAB_RECORDS) {
      const { inserts, state } = labRecordState(r.id);
      expect(inserts, r.id).toEqual(want[r.id]);
      const shots = resolveCinematic(MR_ROAD_REACHES_THEM, {}, state).map((s) =>
        s.id.split('.').pop(),
      );
      expect(shots, r.id).toEqual(['rr01', 'rr02', ...want[r.id]!, 'rr03', 'rr04']);
    }
  });
});

describe('M34a music and sound (decisions 8 and 9)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of medicineRoadSoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    const custody = assets['mus.medicine-road.roadmasters-demand.custody']!.audio!.ms;
    expect(custody).toBeGreaterThanOrEqual(20000);
    expect(custody).toBeLessThanOrEqual(40000);
    for (const s of Object.values(MEDICINE_ROAD_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    const luo = MEDICINE_ROAD_MUSIC.find((c) => c.id === LUO_CUE)!;
    for (const st of [...LUO_PHASE_STATES, 'custody']) expect(luo.states[st], st).toBeDefined();
  });

  test('every Medicine Road sound is a coded recipe in its own Lab group', () => {
    expect(MEDICINE_ROAD_SFX.length).toBeGreaterThanOrEqual(25);
    for (const d of MEDICINE_ROAD_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.group).toBe('medicineroad');
    }
    const warns = MEDICINE_ROAD_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of ['case-displaced', 'repair-warn', 'barrier-warn', 'sling-warn', 'luo-pass'])
      expect(warns).toContain(`sfx.mr.${w}`);
    expect(new Set(Object.values(MEDICINE_ROAD_AMBIENCE)).size).toBe(4);
  });

  test('the tunnel plate sets its own floor line; every other plate keeps 0.62', () => {
    expect(plateFloor('mr-tunnel')).toBeCloseTo(0.71);
    expect(Object.keys(PLATE_FLOOR_OVERRIDES)).toEqual(['mr-tunnel']);
    for (const a of ['mr-yard', 'mr-switchbacks', 'mr-viaduct', 'mr-clinic', undefined])
      expect(plateFloor(a)).toBe(PLATE_FLOOR);
    expect(PLATE_FLOOR).toBe(0.62);
  });
});
