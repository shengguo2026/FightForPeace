import { describe, expect, test } from 'vitest';
import { STAGES, restoreWorld, snapshotWorld, createWorld } from '@ffp/sim';
import {
  CAMPAIGN,
  CHRONICLE,
  DOSSIER,
  MUSEUM,
  NET_PROTOCOL,
  STAGE5_CHAPTERS,
  STAGE5_MUSIC,
  STAGE5_TITLE_LOOP,
  STORE,
  authenticateStoryChronicle,
  canSuspend,
  chronicleAuthenticated,
  chronicleView,
  completeStage,
  createProfile,
  isStageRemix,
  launchBlock,
  missionHeroes,
  missionOfStage,
  missionPackage,
  normalizeProfile,
  practiceHeroes,
  resolveCinematic,
  stage5Lines,
  stage5MediaIds,
  storeStatus,
  suspendStage,
  takeSuspended,
  titleScreenFor,
  type Profile,
} from '../src/index';
import { AssetRegistry } from '../src/assets/registry';

/**
 * M32c Stage 5 Chronicle, Remix and media on the platform: the Story clear authenticates the
 * Chronicle and opens the Remix; the packages' hero rules; every chapter picture, the title
 * clip and the score are in the manifest; the Museum, dossier, Campaign Chronicle, Store
 * previews and Free Practice access; Suspend Stage; Wi-Fi protocol 4.
 */
const CHRON = 'chronicle.bell-before-dawn';
const REMIX = 'remix.bell-before-dawn';
const reg = new AssetRegistry();

function upTo(stage: number): Profile {
  const p = createProfile('Guo', 'en');
  for (const [i, s] of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].slice(0, stage).entries())
    completeStage(p, s, null, i + 1);
  return p;
}

describe('M32c Chronicle and Remix', () => {
  test('the Story clear authenticates the Chronicle once and opens the Remix', () => {
    const p = upTo(5);
    expect(chronicleAuthenticated(p, CHRON)).toBe(false);
    const r = authenticateStoryChronicle(p, 'stage5', 1000);
    expect(r).toEqual({ chronicle: CHRON, opened: [REMIX] });
    expect(chronicleAuthenticated(p, CHRON)).toBe(true);
    expect(authenticateStoryChronicle(p, 'stage5', 2000)).toBeNull();
    expect(p.chronicles[CHRON]).toBe(1000);
    // A stage without a Chronicle authenticates nothing.
    expect(authenticateStoryChronicle(p, 'stage1')).toBeNull();
  });

  test('both packages launch stage5; only the Remix carries the Remix rule', () => {
    const c = missionPackage(CHRON)!;
    const m = missionPackage(REMIX)!;
    expect(c.stage).toBe('stage5');
    expect(m.stage).toBe('stage5');
    expect(isStageRemix(c)).toBe(false);
    expect(isStageRemix(m)).toBe(true);
    // Story Mode archives as the story (the campaign stage has no stage-file package).
    expect(missionOfStage('stage5')).toBeNull();
  });

  test('the Chronicle: solo picks either historical hero, co-op takes both', () => {
    const c = missionPackage(CHRON)!;
    expect(missionHeroes(c, 1)).toEqual({
      fixed: null,
      eligible: ['young-sheng-guo', 'liang-zhen'],
    });
    expect(missionHeroes(c, 2).fixed).toEqual(['young-sheng-guo', 'liang-zhen']);
  });

  test('the Remix offers the modern heroes and the historical heroes', () => {
    const h = missionHeroes(missionPackage(REMIX)!, 1);
    expect(h.fixed).toBeNull();
    for (const id of ['mountain', 'river', 'wind', 'fire', 'young-sheng-guo', 'liang-zhen'])
      expect(h.eligible).toContain(id);
  });

  test('the Remix stays locked until the Chronicle is authenticated', () => {
    const p = upTo(5);
    expect(launchBlock(p, missionPackage(REMIX)!, 1)).toBe('locked');
    authenticateStoryChronicle(p, 'stage5');
    expect(launchBlock(p, missionPackage(REMIX)!, 1)).toBeNull();
  });
});

describe('M32c media', () => {
  test('every Stage 5 picture, the title clip and every cue are in the manifest', () => {
    const synth = new Set([...STAGE5_CHAPTERS.map((c) => c.id), ...STAGE5_MUSIC.map((c) => c.id)]);
    for (const id of stage5MediaIds())
      if (!synth.has(id) && !id.startsWith('amb.') && !id.startsWith('cine.stage5.remix'))
        expect(!!reg.url(id), id).toBe(true);
    // F01 keeps its approved sound (Guo).
    expect(reg.video(STAGE5_TITLE_LOOP.clip)!.video.audio).toBe(true);
  });

  test('37 story pictures in nine chapters', () => {
    expect(STAGE5_CHAPTERS).toHaveLength(9);
    const pictures = new Set<string>();
    for (const c of STAGE5_CHAPTERS)
      for (const s of c.shots) {
        if ('motif' in s) continue;
        pictures.add(s.still);
        if (s.end) pictures.add(s.end);
      }
    expect(pictures.size).toBe(37);
  });

  test('the branch inserts open What Judgment Left Behind only for their branch', () => {
    const reckoning = STAGE5_CHAPTERS.find((c) => c.id === 'cine.stage5.reckoning')!;
    const ids = (state: Record<string, unknown>) =>
      resolveCinematic(reckoning, {}, state as never).map((s) => s.id);
    expect(ids({})).not.toContain('shot.stage5.insert-ledger');
    expect(ids({ branchLedger: 1 })[0]).toBe('shot.stage5.insert-ledger');
    expect(ids({ branchLedger: 1, branchWarning: 1 }).slice(0, 2)).toEqual([
      'shot.stage5.insert-ledger',
      'shot.stage5.insert-warning',
    ]);
  });

  test('the title screen after a Stage 5 clear is F01 with Before the Bell', () => {
    const s = titleScreenFor(upTo(5));
    expect(s.clip).toBe('cine.stage5.title-loop');
    expect(s.menuBg).toBe('menu-bg-s5');
    expect(s.music.cue).toBe('mus.stage5.before-the-bell');
    expect(CAMPAIGN.find((c) => c.id === 'stage5')!.titleScreen.still).toBe(
      'story.stage5.title-loop',
    );
  });

  test('every line has a speaker and a stable s5.line id', () => {
    for (const l of stage5Lines()) {
      expect(l.text).toMatch(/^s5\.line\.[a-z0-9-]+$/);
      expect(l.speaker).toMatch(/^speaker\./);
    }
  });
});

describe('M32c Museum, dossier, Chronicle, Store and Academy', () => {
  test('the Museum adds the pictures, chapters, score and four collection pieces', () => {
    // M34d files *The Medicine Road* (gated by Stage 5) under stage5 too, and M35a Master
    // Liang's record (opened by the Stage 5 clear): leave them out here.
    const s5 = MUSEUM.filter(
      (m) => m.stage === 'stage5' && !m.id.includes('medicine-road') && !m.id.includes('academy'),
    );
    const by = (section: string) => s5.filter((m) => m.section === section).map((m) => m.id);
    expect(by('cinema')).toHaveLength(10);
    expect(by('music')).toHaveLength(7);
    expect(by('collection').sort()).toEqual(
      [
        'collection.qiao-mallet',
        'collection.trade-ledger',
        'collection.warning-bell',
        'collection.warning-catch',
      ].sort(),
    );
    const branch = (id: string) => s5.find((m) => m.id === id)!.unlock;
    expect(branch('collection.qiao-mallet')).toMatchObject({ branch: 'warning-endures' });
    expect(branch('collection.warning-catch')).toMatchObject({ branch: 'warning-endures' });
  });

  test('the road-cutter dossier page and its facts', () => {
    const d = DOSSIER.filter((x) => x.stage === 'stage5').map((x) => x.id);
    expect(d).toEqual([
      'page.road-cutter-routes',
      'fact.road-cutter-routes',
      'fact.mountain-depot',
      'theory.old-pattern',
    ]);
  });

  test('the Campaign Chronicle labels and opens after the Stage 5 clear', () => {
    expect(chronicleView(upTo(4))).toEqual([]);
    const v = chronicleView(upTo(5));
    expect(v.length).toBe(CHRONICLE.length);
    for (const e of v)
      expect(['confirmed', 'corroborated', 'unresolved', 'locked']).toContain(e.label);
    // Oren's proven guilt and the exile's inherited blame are separate entries.
    expect(v.find((e) => e.id === 'oren')!.label).toBe('confirmed');
    expect(v.find((e) => e.id === 'exile')!.label).toBe('corroborated');
    expect(v.find((e) => e.id === 'stage6')!.label).toBe('locked');
    for (const tl of ['present', 'reconstructed', 'link'])
      expect(v.some((e) => e.timeline === tl)).toBe(true);
  });

  test('four Coming-soon previews once Stage 5 is open', () => {
    const items = STORE.filter((s) => /civic-defender|archive-commemoration/.test(s.id));
    expect(items).toHaveLength(4);
    expect(storeStatus(upTo(3), items[0]!)).toBe('hidden');
    for (const s of items) expect(storeStatus(upTo(4), s)).toBe('soon');
  });

  test('Free Practice offers the historical heroes after the first Stage 5 clear', () => {
    const base = ['mountain', 'river', 'wind', 'fire'];
    expect(practiceHeroes(upTo(4), base)).toEqual(base);
    expect(practiceHeroes(upTo(5), base)).toEqual([...base, 'young-sheng-guo', 'liang-zhen']);
    expect(practiceHeroes(null, base)).toEqual(base);
  });
});

describe('M32c Suspend Stage', () => {
  const offer = {
    stage: 'stage5',
    locked: false,
    complete: false,
    players: 1,
    net: false,
    guest: false,
  };

  test('offered for a solo local Stage 5 run outside a locked fight', () => {
    expect(canSuspend(offer)).toBe(true);
    expect(canSuspend({ ...offer, stage: 'stage4' })).toBe(false);
    expect(canSuspend({ ...offer, locked: true })).toBe(false);
    expect(canSuspend({ ...offer, complete: true })).toBe(false);
    expect(canSuspend({ ...offer, players: 2 })).toBe(false);
    expect(canSuspend({ ...offer, net: true })).toBe(false);
    expect(canSuspend({ ...offer, guest: true })).toBe(false);
  });

  test('one record, kept through a save, consumed on resume, the exact world restored', () => {
    const w = createWorld(3, { stage: 'stage5', difficulty: 'medium', heroes: ['liang-zhen'] });
    const p = upTo(4);
    suspendStage(p, {
      stage: 'stage5',
      difficulty: 'medium',
      heroes: ['liang-zhen'],
      savedAt: 5,
      snapshot: snapshotWorld(w),
    });
    const saved = normalizeProfile(JSON.parse(JSON.stringify(p)));
    expect(saved.suspended?.stage).toBe('stage5');
    const rec = takeSuspended(saved)!;
    expect(saved.suspended).toBeUndefined();
    expect(takeSuspended(saved)).toBeNull();
    const back = restoreWorld(rec.snapshot);
    expect(STAGES[back.run!.stage]!.id).toBe('stage5');
    expect(back.frame).toBe(w.frame);
  });

  test('a damaged record is dropped when the profile loads, and other rules refuse it', () => {
    const p = upTo(4);
    (p as { suspended?: unknown }).suspended = { stage: 'stage5', snapshot: { rules: 'm32c' } };
    expect(normalizeProfile(JSON.parse(JSON.stringify(p))).suspended).toBeUndefined();
    const w = createWorld(3, { stage: 'stage5', difficulty: 'medium', heroes: ['liang-zhen'] });
    expect(() => restoreWorld({ ...snapshotWorld(w), rules: 'm32b' })).toThrow();
  });
});

test('Wi-Fi protocol 4 (Historical Role Reassignment)', () => {
  expect(NET_PROTOCOL).toBeGreaterThanOrEqual(4);
});
