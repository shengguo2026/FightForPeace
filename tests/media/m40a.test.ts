import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  S8_ARCHIVE_REVIEW,
  S8_BRIEF_MARKERS,
  S8_BRIEF_ROUTE,
  S8_CHOICE_CARDS,
  S8_CHOICE_ID,
  S8_CHOICE_OPTIONS,
  S8_EVACUATION_REVIEW,
  S8_F01,
  S8_HEROES,
  S8_LAB_RECORDS,
  S8_LEADER_CUSTODY_REVIEW,
  S8_PEACE_ANSWER,
  S8_PEACE_INVITATION,
  S8_PRIORITIES,
  STAGE8_AMBIENCE,
  STAGE8_CHAPTERS,
  STAGE8_MUSIC,
  STAGE8_STINGERS,
  lastOrderEnds,
  mandateToProtect,
  peaceAccountability,
  peaceHomecoming,
  stage8LabState,
  stage8MediaIds,
  stage8SoundIds,
  stage8Speakers,
} from '../../packages/platform/src/media/stage8';
import { STAGE8_AMBIENCE_BEDS } from '../../packages/platform/src/media/stage8sfx';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { STAGE8_SFX, SFX_GROUPS, codedSfx } from '../../packages/platform/src/media/codedSfx';
import { campaignStage } from '../../packages/platform/src/index';
import { PK_LINKS } from '../../packages/sim/src/objectives/intervention';
import { M40_EN } from '../../apps/game/src/text/strings.m40';
import { M40F_EN } from '../../apps/game/src/text/strings.m40f';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M40a Stage 8 frame (plan decisions 5–8): the planned stage with its loop, every still sequence
 * naming only approved pictures that exist, the selected heroes laid over MP05, LO03, LO04, PB03,
 * PB08 and PB09, the reviews and the ending reading the record (never writing it), Kael's answer
 * choosing one still, every cue and stinger a delivered file, the briefing labels, and every sound
 * a coded recipe with a caption.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
// M40f adds the credits medley's title.
const en = { ...M40_EN, ...M40F_EN } as Record<string, string>;
const shotIds = (shots: readonly unknown[]) =>
  shots.map((s) => (s as { id: string }).id.split('.').pop());
const total = (c: { shots: readonly unknown[] }) =>
  c.shots.reduce<number>((n, s) => n + ((s as { ms?: number }).ms ?? 0), 0);
const portraits = (s: unknown) => (s as { portraits?: string[] }).portraits;

describe('M40a the stage entry (decision 5)', () => {
  test('Stage 8 launches (M40f), opens after Stage 7 and loops S8-F01', () => {
    const s = campaignStage('stage8')!;
    expect(s.status).toBeUndefined();
    expect(s.opens).toBe('stage7');
    expect(assets[S8_F01.clip]!.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(assets[S8_F01.clip]!.url))).toBe(true);
    expect(existsSync(pub(assets[S8_F01.still]!.url))).toBe(true);
  });

  test('every picture, card, the briefing, the credits, the loop start and the menu exist', () => {
    for (const id of stage8MediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    // 21 start/end pairs, 7 inserts, 3 answers, 4 cards, the briefing, the credits, loop, menu.
    expect(stage8MediaIds().length).toBe(21 * 2 + 7 + 3 + 4 + 4);
  });
});

describe('M40a still sequences (decision 6)', () => {
  test('Mandate to Protect runs 30 to 40 s; MP05 lays the selected heroes over the picture', () => {
    const ms = total(mandateToProtect());
    expect(ms).toBeGreaterThanOrEqual(30000);
    expect(ms).toBeLessThanOrEqual(40000);
    const mp05 = (h: string[]) => portraits(mandateToProtect(h).shots[4]);
    expect(mp05(['river', 'kael'])).toEqual(['river', 'kael']);
    expect(mp05(['soren', 'fire'])).toEqual(['fire']);
    expect(mp05([])).toEqual(['kael']);
    expect(stage8Speakers(['mountain', 'river', 'wind'])).toEqual(['mountain', 'river']);
    expect([...S8_HEROES]).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
  });

  test('the reviews and the ending show what each Lab record earns, in order', () => {
    const want: Record<string, { ins: string[]; rv01: string; rv02: string }> = {
      clean: { ins: ['i01', 'i03', 'i07'], rv01: 'rv01', rv02: 'rv02' },
      delayed: { ins: ['i02', 'i04', 'i07'], rv01: 'rv01-slower', rv02: 'rv02-reconstructed' },
      assisted: { ins: ['i02', 'i04', 'i07'], rv01: 'rv01-slower', rv02: 'rv02-essential' },
      branches: { ins: ['i01', 'i03', 'i05', 'i06', 'i07'], rv01: 'rv01', rv02: 'rv02' },
      everything: {
        ins: ['i02', 'i04', 'i05', 'i06'],
        rv01: 'rv01-slower',
        rv02: 'rv02-essential',
      },
    };
    expect(S8_LAB_RECORDS.map((r) => r.id)).toEqual(Object.keys(want));
    for (const r of S8_LAB_RECORDS) {
      const { inserts, state } = stage8LabState(r.id);
      const w = want[r.id]!;
      expect(inserts, r.id).toEqual(w.ins);
      expect(shotIds(resolveCinematic(S8_EVACUATION_REVIEW, {}, state))).toEqual([w.rv01]);
      expect(shotIds(resolveCinematic(S8_ARCHIVE_REVIEW, {}, state))).toEqual([w.rv02]);
      expect(shotIds(resolveCinematic(S8_LEADER_CUSTODY_REVIEW, {}, state))).toEqual(['rv03']);
      const a = w.ins.filter((i) => i === 'i01' || i === 'i02');
      const b = w.ins.filter((i) => !(a as string[]).includes(i));
      expect(shotIds(resolveCinematic(lastOrderEnds(['wind']), {}, state)), r.id).toEqual([
        'lo01',
        'lo02',
        ...a,
        'lo03',
        ...b,
        'lo04',
      ]);
    }
    const lo = lastOrderEnds(['fire', 'mountain']).shots;
    expect(portraits(lo.find((s) => (s as { id: string }).id === 'shot.stage8.lo03'))).toEqual([
      'fire',
      'mountain',
    ]);
    expect(portraits(lo.at(-1))).toEqual(['fire', 'mountain']);
  });

  test("Peace Is Built: three chapters around Kael's choice; each answer shows its own still", () => {
    expect(shotIds(peaceAccountability().shots)).toEqual(['pb01', 'pb02', 'pb03']);
    expect(shotIds(S8_PEACE_INVITATION.shots)).toEqual(['pb04']);
    expect(shotIds(peaceHomecoming().shots)).toEqual(['pb06', 'pb07', 'pb08', 'pb09', 'pb10']);
    const home = peaceHomecoming(['wind']).shots;
    expect(portraits(home[2])).toEqual(['wind']);
    expect(portraits(home[3])).toEqual(['wind']);
    expect(portraits(home[4])).toBeUndefined();
    expect(portraits(peaceAccountability(['river']).shots[2])).toEqual(['river']);
    expect([...S8_CHOICE_OPTIONS]).toEqual(['meet_now', 'meet_later', 'not_yet']);
    expect(S8_CHOICE_ID).toBe('story.stage8.kael-reunion');
    const still = { meet_now: 'pb05a', meet_later: 'pb05b', not_yet: 'pb05c' } as const;
    for (const o of S8_CHOICE_OPTIONS) {
      const shots = resolveCinematic(S8_PEACE_ANSWER, {}, stage8LabState('clean', o).state);
      expect(shotIds(shots), o).toEqual([still[o]]);
      expect(assets[S8_CHOICE_CARDS[o]], o).toBeDefined();
    }
    // The last picture is the bridge at sunrise with Sheng Guo's line.
    const pb10 = home[4] as unknown as { cues: { text: string; speaker?: string }[] };
    expect(pb10.cues.at(-1)).toMatchObject({ text: 's8.line.pb10b', speaker: 'speaker.elder' });
    expect(en['s8.line.pb10b']).toBe(
      'Strength does not create peace. It protects the chance to build it.',
    );
  });

  test('every cinematic id is unique by its last segment (lessons I1, S1)', () => {
    const last = STAGE8_CHAPTERS.map((c) => c.id.split('.').pop());
    expect(new Set(last).size).toBe(last.length);
    expect(last).toContain('mandate-to-protect');
    expect(last).toContain('last-order-ends');
  });

  test('the briefing names the seven links, two places, four priorities and the voluntary note', () => {
    expect([...S8_BRIEF_ROUTE.ids]).toEqual([...PK_LINKS]);
    expect(S8_BRIEF_ROUTE.ids).toHaveLength(7);
    expect(S8_PRIORITIES).toHaveLength(4);
    for (const m of S8_BRIEF_MARKERS) {
      expect(en[`s8.brief.marker.${m.id}`], m.id).toBeTruthy();
      expect(m.x).toBeGreaterThan(0.2);
      expect(m.x).toBeLessThan(0.95);
    }
    expect(en['s8.brief.voluntary']).toMatch(/own choice/);
  });
});

describe('M40a music and sound (decisions 7 and 8)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of stage8SoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(Object.keys(STAGE8_STINGERS)).toHaveLength(15);
    for (const s of Object.values(STAGE8_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    const intro = assets['mus.stage8.mandate.intro']!.audio!.ms;
    expect(intro).toBeGreaterThanOrEqual(30000);
    expect(intro).toBeLessThanOrEqual(40000);
    for (const c of STAGE8_MUSIC) expect(en[c.title!], c.id).toBeTruthy();
    for (const c of STAGE8_MUSIC)
      for (const st of Object.values(c.states)) {
        if ((st as { once?: boolean }).once) continue;
        const bpm = (st as { bpm?: number }).bpm ?? c.bpm;
        const want = (st.bars * 4 * 60_000) / bpm;
        const got = assets[st.asset]!.audio!.ms;
        expect(Math.abs(got - want) / want, st.asset).toBeLessThan(0.02);
      }
  });

  test('every Stage 8 sound is a coded recipe with a caption in its own Lab group', () => {
    expect(SFX_GROUPS.find((g) => g.group === 'stage8')?.label).toBe('Stage 8');
    expect(STAGE8_SFX.length).toBe(30);
    for (const d of STAGE8_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.id.startsWith('sfx.peace.'), d.id).toBe(true);
      expect(d.group).toBe('stage8');
      expect(d.ms).toBeLessThanOrEqual(1500);
      expect(en[`s8.sfx.${d.id.split('.').pop()}`], d.id).toBeTruthy();
    }
    const warns = STAGE8_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of [
      'pylon-warn',
      'isolation-warn',
      'reseal-warn',
      'token-warn',
      'seal-warn',
      'baton-warn',
      'grab-warn',
    ])
      expect(warns).toContain(`sfx.peace.${w}`);
    // Guo 2026-12-30: the riverside bed is no longer played in Stage 8.
    expect(new Set(Object.values(STAGE8_AMBIENCE))).toEqual(
      new Set(STAGE8_AMBIENCE_BEDS.filter((b) => b !== 'amb.stage8.riverside')),
    );
    for (const s of Object.keys(STAGE8_STINGERS)) expect(en[`s8.caption.${s}`], s).toBeTruthy();
  });
});
