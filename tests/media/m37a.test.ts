import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { HEROES } from '../../packages/sim/src/index';
import {
  IVO_CUE,
  IVO_PHASE_STATES,
  VANISHING_SURVEY_AMBIENCE,
  VANISHING_SURVEY_ID,
  VANISHING_SURVEY_MUSIC,
  VANISHING_SURVEY_STINGERS,
  VS_BRIEF_ITEMS,
  VS_BRIEF_LINKS,
  VS_EVERY_LINE_RESTORED,
  VS_F01,
  VS_LAB_RECORDS,
  linesThatProtect,
  surveyLabState,
  vanishingSurveyMediaIds,
  vanishingSurveySoundIds,
} from '../../packages/platform/src/media/vanishingsurvey';
import { VANISHING_SURVEY_AMBIENCE_BEDS } from '../../packages/platform/src/media/vanishingsurveysfx';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { VANISHING_SURVEY_SFX, codedSfx } from '../../packages/platform/src/media/codedSfx';
import {
  guestFacts,
  guestsOffered,
  missionHeroes,
  missionPackage,
  unlockGuest,
} from '../../packages/platform/src/progress/missions';
import { createProfile } from '../../packages/platform/src/save/schema';
import { VS_ITEMS, VS_LINKS } from '../../packages/sim/src/objectives/vsledger';
import { M37_EN } from '../../apps/game/src/text/strings.m37';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M37a *The Vanishing Survey* frame (plan decisions 4–9): the pool gains Lin Lan, both still
 * sequences name only approved pictures that exist, the ending shows the inserts its record
 * earns, every cue and stinger is a delivered file, the briefing labels every item and link,
 * and every sound is a coded recipe with a caption.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const en = M37_EN as Record<string, string>;

describe('M37a who can play (§34.1, review 28 check 2)', () => {
  const m = missionPackage(VANISHING_SURVEY_ID)!;
  const fresh = () => createProfile('Guo', 'en');

  test('the four heroes always; Lin Lan only after her unlock; Sheng and Liang never', () => {
    // M37d: the mission launches (status available).
    expect(m.status).toBe('available');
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

describe('M37a story (decisions 5–7)', () => {
  test('every picture, the briefing, the key art and the loop are approved files that exist', () => {
    for (const id of vanishingSurveyMediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(vanishingSurveyMediaIds().length).toBe(3 * 2 + 4 * 2 + 7 + 2);
    expect(assets[VS_F01.clip]!.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(assets[VS_F01.clip]!.url))).toBe(true);
    expect(existsSync(pub(assets['story.vanishing-survey.keyart']!.url))).toBe(true);
  });

  test('LP03 lays the picked heroes over the route trace; with none the narrator speaks', () => {
    const lp03 = (h: string[]) => linesThatProtect(h).shots[2] as { portraits?: string[] };
    expect(lp03(['mountain', 'lin-lan']).portraits).toEqual(['mountain', 'lin-lan']);
    expect(lp03([]).portraits).toBeUndefined();
    const ms = linesThatProtect().shots.reduce((n, s) => n + ('ms' in s ? s.ms : 0), 0);
    expect(ms).toBeGreaterThanOrEqual(16000);
    expect(ms).toBeLessThanOrEqual(24000);
  });

  test('the ending shows exactly the inserts each Lab record earns, between ER02 and ER03', () => {
    const want: Record<string, string[]> = {
      clean: ['i01', 'i04'],
      scuffed: ['i01', 'i02', 'i04'],
      damaged: ['i01', 'i02', 'i03', 'i04'],
      branches: ['i01', 'i04', 'i05', 'i06', 'i07'],
      everything: ['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'],
    };
    expect(VS_LAB_RECORDS.map((r) => r.id)).toEqual(Object.keys(want));
    for (const r of VS_LAB_RECORDS) {
      const { inserts, state } = surveyLabState(r.id);
      expect(inserts, r.id).toEqual(want[r.id]);
      const shots = resolveCinematic(VS_EVERY_LINE_RESTORED, {}, state).map((s) =>
        s.id.split('.').pop(),
      );
      expect(shots, r.id).toEqual(['er01', 'er02', ...want[r.id]!, 'er03', 'er04']);
    }
  });

  test('the briefing labels all five items and all five links', () => {
    expect(VS_BRIEF_ITEMS.map((i) => i.id).sort()).toEqual([...VS_ITEMS].sort());
    expect(VS_BRIEF_LINKS.map((l) => l.id)).toEqual([...VS_LINKS]);
    for (const p of [...VS_BRIEF_ITEMS, ...VS_BRIEF_LINKS]) {
      expect(p.x).toBeGreaterThan(0.5);
      expect(p.x).toBeLessThan(1);
      expect(p.y).toBeGreaterThan(0.1);
      expect(p.y).toBeLessThan(0.65);
    }
  });
});

describe('M37a music and sound (decisions 8 and 9)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of vanishingSurveySoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(Object.keys(VANISHING_SURVEY_STINGERS)).toHaveLength(15);
    for (const s of Object.values(VANISHING_SURVEY_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    const custody = assets['mus.vanishing-survey.brokers-last-lift.custody']!.audio!.ms;
    expect(custody).toBeGreaterThanOrEqual(15000);
    expect(custody).toBeLessThanOrEqual(30000);
    const ivo = VANISHING_SURVEY_MUSIC.find((c) => c.id === IVO_CUE)!;
    for (const st of [...IVO_PHASE_STATES, 'custody']) expect(ivo.states[st], st).toBeDefined();
    for (const c of VANISHING_SURVEY_MUSIC) expect(en[c.title!], c.id).toBeTruthy();
  });

  test('every Vanishing Survey sound is a coded recipe with a caption in its own Lab group', () => {
    expect(VANISHING_SURVEY_SFX.length).toBeGreaterThanOrEqual(30);
    for (const d of VANISHING_SURVEY_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.group).toBe('vanishingsurvey');
      expect(d.ms).toBeLessThanOrEqual(1500);
      expect(en[`vs.sfx.${d.id.split('.').pop()}`], d.id).toBeTruthy();
    }
    const warns = VANISHING_SURVEY_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of ['rough-warn', 'hook-warn', 'crane-warn', 'safety-brake'])
      expect(warns).toContain(`sfx.vs.${w}`);
    expect(new Set(Object.values(VANISHING_SURVEY_AMBIENCE))).toEqual(
      new Set(VANISHING_SURVEY_AMBIENCE_BEDS),
    );
    for (const s of Object.keys(VANISHING_SURVEY_STINGERS))
      expect(en[`vs.caption.${s}`], s).toBeTruthy();
  });
});
