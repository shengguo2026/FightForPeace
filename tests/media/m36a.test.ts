import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { STAGES } from '../../packages/sim/src/index';
import {
  BRANDT_PHASE_STATES,
  S6_BRIEF_BRANCHES,
  S6_BRIEF_ZONES,
  S6_EVIDENCE,
  S6_F01,
  S6_LAB_RECORDS,
  S6_LEVERAGE_RETAINED,
  S6_LINE_IS_CUT,
  S6_MORNING_OF_RENEWAL,
  S6_PRIORITIES,
  S6_WARNINGS,
  STAGE6_AMBIENCE,
  STAGE6_CUE_NAMES,
  STAGE6_MUSIC,
  STAGE6_STINGERS,
  stage6LabState,
  stage6MediaIds,
  stage6SoundIds,
} from '../../packages/platform/src/media/stage6';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { STAGE6_SFX, codedSfx, renderCodedSfx } from '../../packages/platform/src/media/codedSfx';
import { STAGE6_AMBIENCE_BEDS } from '../../packages/platform/src/media/stage6sfx';
import {
  CAMPAIGN,
  campaignList,
  completeStage,
  titleScreenFor,
} from '../../packages/platform/src/progress/campaign';
import {
  STAGE6_UNLOCKS,
  stage6FactUnlocked,
  stage6UnlockFacts,
} from '../../packages/platform/src/progress/stage6';
import { createProfile } from '../../packages/platform/src/save/schema';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { M36_EN } from '../../apps/game/src/text/strings.m36';

/**
 * M36a Stage 6 frame (plan decisions 5-12): the stage select entry is planned with its loop,
 * the three still sequences name only approved pictures that exist, the ending shows the
 * inserts its record earns, every cue and stinger is a delivered file, every sound is a coded
 * recipe with a caption, and the unlock facts are defined.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number; audio?: boolean } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const en = M36_EN as Record<string, string>;

describe('M36a entry (decisions 5 and 11)', () => {
  test('Stage 6 follows Stage 5, launches (M36e), and offers the four village heroes', () => {
    const c = CAMPAIGN.find((x) => x.id === 'stage6')!;
    expect(c.opens).toBe('stage5');
    // M36e: the stage is available; M39e: Stage 7 launches too; M40a: Stage 8 is planned.
    expect(c.status).toBeUndefined();
    expect(CAMPAIGN.filter((x) => x.status === 'planned').map((x) => x.id)).toEqual(['stage8']);
    expect(STAGES.find((s) => s.id === 'stage6')!.roster).toEqual([
      'mountain',
      'river',
      'wind',
      'fire',
    ]);
    const p = createProfile('Guo', 'en');
    expect(campaignList(p).find((x) => x.def.id === 'stage6')!.open).toBe(false);
    p.campaign.completed.push('stage5');
    expect(campaignList(p).find((x) => x.def.id === 'stage6')!.open).toBe(true);
  });

  test('the S6-F01 loop, its still and the menu picture are delivered files', () => {
    const clip = assets[S6_F01.clip]!;
    expect(clip.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(clip.url))).toBe(true);
    for (const id of [S6_F01.still, 'story.stage6.menu-bg'])
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    const ts = CAMPAIGN.find((x) => x.id === 'stage6')!.titleScreen;
    expect(ts.clip).toBe(S6_F01.clip);
    expect(ts.still).toBe(S6_F01.still);
    expect(existsSync(pub(`art/shell/${ts.menuBg}.webp`))).toBe(true);
    const cue = STAGE6_MUSIC.find((c) => c.id === ts.music.cue)!;
    expect(cue.states[ts.music.state]).toBeDefined();
  });

  test('the briefing draws six zones, five asset markers, two branches and four priorities', () => {
    expect(S6_BRIEF_ZONES.map((z) => z.id)).toEqual([
      'district',
      'bridge',
      'solar',
      'concourse',
      'robot-bay',
      'terminal',
    ]);
    expect(S6_BRIEF_ZONES.flatMap((z) => (z.asset === undefined ? [] : [z.asset]))).toEqual([
      0, 1, 2, 3, 4,
    ]);
    expect(S6_BRIEF_BRANCHES).toHaveLength(2);
    expect(S6_PRIORITIES).toHaveLength(4);
    for (const z of S6_BRIEF_ZONES) {
      expect(z.x).toBeGreaterThan(0.66);
      expect(z.y).toBeLessThan(0.6);
    }
    expect(existsSync(pub(assets['story.stage6.brief']!.url))).toBe(true);
  });
});

describe('M36a story (decisions 6 and 7)', () => {
  test('every picture of the three sequences is an approved file that exists', () => {
    for (const id of stage6MediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(S6_MORNING_OF_RENEWAL.id).toBe('cine.stage6.morning-of-renewal');
    expect(S6_LINE_IS_CUT.id).toBe('cine.stage6.line-is-cut');
    expect(S6_LEVERAGE_RETAINED.id).toBe('cine.stage6.leverage-retained');
    expect(existsSync(pub('art/shell/elder-portrait.webp'))).toBe(true);
  });

  test('RN04 carries the three warnings in order; the third names no one', () => {
    const rn04 = S6_MORNING_OF_RENEWAL.shots[3] as unknown as { cues: { text: string }[] };
    expect(rn04.cues.map((c) => c.text)).toEqual([...S6_WARNINGS]);
    expect(en['s6.warning.3']).toMatch(/unexplained gap in regional tracking/);
    for (const v of Object.values(en)) expect(v).not.toMatch(/Compact(?! Lifter)|Meridian|Damon/);
  });

  test('the evidence insert closes The Line Is Cut with its five labels', () => {
    const ids = resolveCinematic(S6_LINE_IS_CUT, {}, {}).map((s) => s.id.split('.').pop());
    expect(ids).toEqual(['lc01', 'lc02', 'lc03', 'i00']);
    expect(S6_EVIDENCE.map((d) => d.id)).toEqual([
      'header',
      'cutouts',
      'subsidies',
      'seizures',
      'extraction',
    ]);
  });

  test('the ending shows exactly the inserts each Lab record earns', () => {
    const want: Record<string, string[]> = {
      clean: ['i01', 'i02', 'i03', 'i04'],
      functional: ['i01', 'i02', 'i03', 'i04', 'i08'],
      bypass: ['i08'],
      branches: ['i01', 'i02', 'i03', 'i04', 'i06', 'i07'],
      everything: ['i01', 'i02', 'i03', 'i04', 'i06', 'i07', 'i08'],
    };
    expect(S6_LAB_RECORDS.map((r) => r.id)).toEqual(Object.keys(want));
    for (const r of S6_LAB_RECORDS) {
      const { inserts, state } = stage6LabState(r.id);
      expect(inserts, r.id).toEqual(want[r.id]);
      const shots = resolveCinematic(S6_LEVERAGE_RETAINED, {}, state).map((s) =>
        s.id.split('.').pop(),
      );
      expect(shots, r.id).toEqual(['lr01', 'lr02', ...want[r.id]!, 'lr03', 'lr04']);
    }
  });
});

describe('M36a music and sound (decisions 8 and 9)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of stage6SoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    const custody = assets['mus.stage6.recovery-order.e']!.audio!.ms;
    expect(custody).toBe(30000);
    for (const s of Object.values(STAGE6_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    expect(Object.keys(STAGE6_STINGERS)).toHaveLength(7);
    const brandt = STAGE6_MUSIC.find((c) => c.id === 'mus.stage6.recovery-order')!;
    for (const st of ['a', ...BRANDT_PHASE_STATES, 'e'])
      expect(brandt.states[st], st).toBeDefined();
  });

  test('the eight §30 names, cue 4 Freight Spine', () => {
    expect(STAGE6_CUE_NAMES.map((c) => en[c.title])).toEqual([
      'Renewal in Motion',
      'Across the New Bridge',
      'Current under Strain',
      'Freight Spine',
      'Hands of Tomorrow',
      'The Recovery Order',
      "No One's Partner",
      'Leverage Retained',
    ]);
    for (const c of STAGE6_CUE_NAMES)
      expect(STAGE6_MUSIC.find((m) => m.id === c.cue)!.states[c.state], c.title).toBeDefined();
  });

  test('every Stage 6 sound is a coded recipe in its own Lab group with a caption', () => {
    expect(STAGE6_SFX.length).toBeGreaterThanOrEqual(29);
    for (const d of STAGE6_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.group).toBe('stage6');
      expect(renderCodedSfx(d.id)!.length, d.id).toBeGreaterThan(0);
      expect(en[`s6.sfx.${d.id.split('.').pop()}`], d.id).toBeTruthy();
    }
    const warns = STAGE6_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of ['channel-start', 'aim-warn', 'breach-warn', 'extract-warn', 'robot-confirm'])
      expect(warns).toContain(`sfx.leverage.${w}`);
    for (const role of Object.keys(STAGE6_STINGERS)) expect(en[`s6.caption.${role}`]).toBeTruthy();
    expect(new Set(Object.values(STAGE6_AMBIENCE))).toEqual(new Set(STAGE6_AMBIENCE_BEDS));
  });
});

describe('M36a unlock facts (decision 12, §24.2)', () => {
  test('a Stage 6 clear unlocks Stage 7, the Vanishing Survey, the challenge and two difficulty steps', () => {
    expect(stage6UnlockFacts()).toEqual([
      'stage7.unlocked',
      'mission.vanishing-survey.unlocked',
      'challenge.stage6.unlocked',
      'difficulty.extreme.unlocked',
      'difficulty.ultimate.unlocked',
    ]);
    expect(STAGE6_UNLOCKS.filter((u) => u.kind === 'difficulty').map((u) => u.target)).toEqual([
      'hard>extreme',
      'extreme>ultimate',
    ]);
    const p = createProfile('Guo', 'en');
    for (const f of stage6UnlockFacts()) expect(stage6FactUnlocked(p, f), f).toBe(false);
    completeStage(p, 'stage6', null);
    for (const f of stage6UnlockFacts()) expect(stage6FactUnlocked(p, f), f).toBe(true);
    expect(stage6FactUnlocked(p, 'stage8.unlocked')).toBe(false);
    expect(titleScreenFor(p).clip).toBe(S6_F01.clip);
  });
});
