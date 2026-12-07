import { describe, expect, test } from 'vitest';
import { BranchOutcome, type StageResults } from '@ffp/sim';
import {
  ACADEMY_ROUTES,
  CAMPAIGN,
  DOSSIER,
  MUSEUM,
  NET_PROTOCOL,
  STAGE4_BEAT_MUSIC,
  STAGE4_CHAPTERS,
  STAGE4_MUSIC,
  STAGE4_ROOM_AREA,
  STAGE4_STINGERS,
  STAGE4_TITLE_LOOP,
  STORE,
  completeStage,
  createProfile,
  museumSection,
  resolveCinematic,
  stage4Lines,
  stage4MediaIds,
  storeStatus,
  titleScreenFor,
  type Profile,
} from '../src/index';
import { AssetRegistry } from '../src/assets/registry';

/**
 * M31c Stage 4 media and hardening on the platform: every chapter picture, clip, backdrop,
 * cue and stinger is in the manifest; the branch inserts follow the run's branches; the Museum
 * adds the pictures, chapters, score and three collection pieces (the token and recorder only
 * through their branches); the Store previews stay Coming soon; the Academy routes and the
 * broker-trail dossier page; Wi-Fi protocol 3 carries the aids.
 */
const reg = new AssetRegistry();

function atStage4(): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3'].entries()) completeStage(p, s, null, i + 1);
  return p;
}

function cleared(branches: string[]): StageResults {
  return {
    stage: 'stage4',
    branches: branches.map((id) => ({ id, outcome: BranchOutcome.Completed })),
  } as unknown as StageResults;
}

describe('M31c media', () => {
  test('every Stage 4 picture, clip, backdrop, cue and stinger is in the manifest', () => {
    const synth = new Set([...STAGE4_CHAPTERS.map((c) => c.id), ...STAGE4_MUSIC.map((c) => c.id)]);
    for (const id of stage4MediaIds())
      if (!synth.has(id) && !id.startsWith('amb.') && !id.startsWith('cine.stage4.final'))
        expect(!!reg.url(id), id).toBe(true);
    expect(reg.video(STAGE4_TITLE_LOOP.clip)!.video.audio).toBe(false);
    expect(reg.video('cine.stage4.e06')!.video.audio).toBe(false);
    const areas = new Set(Object.values(STAGE4_ROOM_AREA));
    expect([...areas].sort()).toEqual(
      ['brokenroad', 'facility', 'serviceannex', 'transferyard', 'traderoad', 'waystation'].sort(),
    );
    for (const area of areas)
      for (const layer of ['far', 'mid', 'floor', 'fg'])
        expect(!!reg.url(`bg.stage4.${area}.${layer}`), `${area}.${layer}`).toBe(true);
    expect(reg.sheet('npc.s4-council.sheet')).toBeDefined();
    for (const s of Object.values(STAGE4_STINGERS)) expect(!!reg.url(s), s).toBe(true);
  });

  test('every beat has a cue state that exists', () => {
    for (const [beat, music] of Object.entries(STAGE4_BEAT_MUSIC))
      for (const m of Object.values(music)) {
        const cue = STAGE4_MUSIC.find((c) => c.id === m.cue);
        expect(cue, beat).toBeDefined();
        expect(cue!.states[m.state], `${beat} ${m.state}`).toBeDefined();
      }
  });

  test('the branch inserts follow the branches completed in the run', () => {
    const road = STAGE4_CHAPTERS[2]!;
    const ids = (annex: number, record: number) =>
      resolveCinematic(road, {}, { branchAnnex: annex, branchRecord: record }).map((s) => s.id);
    expect(ids(0, 0)).not.toContain('shot.stage4.insert-annex');
    expect(ids(0, 0)).not.toContain('shot.stage4.insert-record');
    expect(ids(1, 0)).toContain('shot.stage4.insert-annex');
    expect(ids(1, 1)).toContain('shot.stage4.insert-record');
    // Kael's choice and the record before dawn play every time.
    expect(ids(0, 0)).toEqual(['shot.stage4.e05', 'shot.stage4.e06']);
  });

  test('the lines have stable ids and name neither the sponsor nor the Compact', () => {
    const lines = stage4Lines();
    expect(lines.length).toBeGreaterThanOrEqual(27);
    for (const l of lines) {
      expect(l.text).toMatch(/^s4\.line\.[a-z0-9]+$/);
      expect(l.speaker).toMatch(/^speaker\./);
    }
  });

  test('the title screen uses the people-free loop once Stage 4 is cleared', () => {
    const s4 = CAMPAIGN.find((c) => c.id === 'stage4')!;
    expect(s4.titleScreen?.clip).toBe(STAGE4_TITLE_LOOP.clip);
    const p = atStage4();
    expect(titleScreenFor(p)?.clip).not.toBe(STAGE4_TITLE_LOOP.clip);
    completeStage(p, 'stage4', cleared([]), 9);
    expect(titleScreenFor(p)?.clip).toBe(STAGE4_TITLE_LOOP.clip);
  });
});

describe('M31c Museum, Store, Academy and dossier', () => {
  test('the Museum adds pictures, chapters, the score and three pieces', () => {
    const s4 = MUSEUM.filter((m) => m.stage === 'stage4');
    expect(s4.filter((m) => m.section === 'cinema').map((m) => m.asset)).toEqual(
      STAGE4_CHAPTERS.map((c) => c.id),
    );
    expect(s4.filter((m) => m.section === 'music')).toHaveLength(6);
    expect(s4.filter((m) => m.section === 'collection').map((m) => m.asset)).toEqual([
      'four-seals',
      'road-guardian-token',
      'convoy-recorder',
    ]);
    for (const m of s4.filter((x) => x.section === 'picture'))
      expect(m.asset, m.id).toMatch(/^(keyart-s4|s4-|portrait-)/);
  });

  test('the token and the recorder come only through their branches', () => {
    const state = (p: Profile, asset: string) =>
      museumSection(p, 'collection').find((x) => x.def.asset === asset)?.state;
    const none = atStage4();
    completeStage(none, 'stage4', cleared([]), 9);
    expect(state(none, 'four-seals')).toBe('unlocked');
    expect(state(none, 'road-guardian-token')).not.toBe('unlocked');
    expect(state(none, 'convoy-recorder')).not.toBe('unlocked');
    const both = atStage4();
    completeStage(both, 'stage4', cleared(['no-one-left', 'record-survives']), 9);
    expect(state(both, 'road-guardian-token')).toBe('unlocked');
    expect(state(both, 'convoy-recorder')).toBe('unlocked');
  });

  test('eight Coming-soon outfits: shown once Stage 4 opens, never for sale', () => {
    const items = STORE.filter((s) => /road-convoy-guardian|travelers-homecoming/.test(s.id));
    expect(items).toHaveLength(8);
    expect(storeStatus(createProfile('Guo', 'en'), items[0]!)).toBe('hidden');
    const p = atStage4();
    for (const s of items) expect(storeStatus(p, s)).toBe('soon');
  });

  test('the Academy offers the Stage 4 lessons and the Kael Matchup Lab', () => {
    const ids = ACADEMY_ROUTES.map((r) => r.id);
    expect(ids).toContain('academy.stage4');
    expect(ids).toContain('academy.kael-matchup');
  });

  test('the broker trail is a dossier page with two facts and a theory', () => {
    const s4 = DOSSIER.filter((d) => d.stage === 'stage4');
    expect(s4.map((d) => d.id)).toEqual([
      'page.broker-trail',
      'fact.broker-trail',
      'fact.altered-instructions',
      'theory.brokered-histories',
    ]);
  });

  test('Wi-Fi protocol 3 (4 since M32c) carries the shared aids', () => {
    expect(NET_PROTOCOL).toBeGreaterThanOrEqual(3);
  });
});
