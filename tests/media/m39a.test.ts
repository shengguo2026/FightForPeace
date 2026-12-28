import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  S7_BRIEF_RECORDS,
  S7_BRIEF_ROUTE,
  S7_F01,
  S7_HEROES,
  S7_LAB_RECORDS,
  S7_PRIORITIES,
  STAGE7_AMBIENCE,
  STAGE7_MUSIC,
  STAGE7_STINGERS,
  convergingTestimony,
  ledgerName,
  nameBehindTheLedger,
  stage7LabState,
  stage7MediaIds,
  stage7SoundIds,
  stage7Speakers,
} from '../../packages/platform/src/media/stage7';
import { STAGE7_AMBIENCE_BEDS } from '../../packages/platform/src/media/stage7sfx';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { STAGE7_SFX, SFX_GROUPS, codedSfx } from '../../packages/platform/src/media/codedSfx';
import { campaignStage } from '../../packages/platform/src/index';
import { HL_LEDGERS } from '../../packages/sim/src/objectives/hlledger';
import { M39_EN } from '../../apps/game/src/text/strings.m39';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M39a Stage 7 frame (plan decisions 5–8): the planned stage with its loop, both still sequences
 * naming only approved pictures that exist, CT04, NB02 and NB06 laying the selected heroes over
 * the picture, the ending showing the inserts its record earns, every cue and stinger a delivered
 * file, the briefing labels, and every sound a coded recipe with a caption.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const en = M39_EN as Record<string, string>;
const shotIds = (shots: readonly { id: string }[]) => shots.map((s) => s.id.split('.').pop());
const total = (c: { shots: readonly unknown[] }) =>
  c.shots.reduce<number>((n, s) => n + ((s as { ms?: number }).ms ?? 0), 0);

describe('M39a the stage entry (decision 5)', () => {
  test('Stage 7 opens after Stage 6 (launching since M39e) and loops S7-F01', () => {
    const s = campaignStage('stage7')!;
    expect(s.status).toBeUndefined();
    expect(s.opens).toBe('stage6');
    expect(assets[S7_F01.clip]!.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(assets[S7_F01.clip]!.url))).toBe(true);
    expect(existsSync(pub(assets[S7_F01.still]!.url))).toBe(true);
  });

  test('every picture, the briefing, the loop start and the menu picture exist', () => {
    for (const id of stage7MediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    // Four and six start/end pairs, eight inserts, the briefing, the loop and the menu.
    expect(stage7MediaIds().length).toBe(4 * 2 + 6 * 2 + 8 + 3);
  });
});

describe('M39a still sequences (decision 6)', () => {
  test('Converging Testimony runs 25 to 35 s; CT04 lays the selected heroes over the picture', () => {
    const ms = total(convergingTestimony());
    expect(ms).toBeGreaterThanOrEqual(25000);
    expect(ms).toBeLessThanOrEqual(35000);
    const ct04 = (h: string[]) => convergingTestimony(h).shots[3] as { portraits?: string[] };
    expect(ct04(['river', 'kael']).portraits).toEqual(['river', 'kael']);
    // Only the Stage 7 heroes speak; with none, Kael (in every still) speaks.
    expect(ct04(['soren', 'fire']).portraits).toEqual(['fire']);
    expect(ct04([]).portraits).toEqual(['kael']);
    expect(stage7Speakers(['mountain', 'river', 'wind'])).toEqual(['mountain', 'river']);
    expect([...S7_HEROES]).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
  });

  test('the ending shows exactly the inserts each Lab record earns, in order', () => {
    const want: Record<string, string[]> = {
      clean: ['i01', 'i02', 'i04'],
      reconstructed: ['i01', 'i03'],
      core: ['i08', 'i01', 'i03', 'i05'],
      branches: ['i01', 'i02', 'i04', 'i06', 'i07'],
      everything: ['i08', 'i01', 'i03', 'i05', 'i06', 'i07'],
    };
    expect(S7_LAB_RECORDS.map((r) => r.id)).toEqual(Object.keys(want));
    for (const r of S7_LAB_RECORDS) {
      const { inserts, state } = stage7LabState(r.id);
      expect(inserts, r.id).toEqual(want[r.id]);
      const shots = resolveCinematic(nameBehindTheLedger(['wind']), {}, state);
      const ins = want[r.id]!;
      const before = ins.includes('i08') ? ['i08'] : [];
      const after = ins.filter((i) => i !== 'i08');
      expect(shotIds(shots), r.id).toEqual([
        'nb01',
        ...before,
        'nb02',
        ...after,
        'nb03',
        'nb04',
        'nb05',
        'nb06',
      ]);
    }
    const nb = nameBehindTheLedger(['fire', 'mountain']).shots;
    expect((nb[2] as { portraits?: string[] }).portraits).toEqual(['fire', 'mountain']);
    expect((nb.at(-1) as { portraits?: string[] }).portraits).toEqual([
      'elder',
      'fire',
      'mountain',
    ]);
  });

  test('the briefing names the six links, the three records neutrally and four priorities', () => {
    expect(S7_BRIEF_ROUTE.ids).toHaveLength(6);
    expect(S7_BRIEF_RECORDS.map((r) => r.id)).toEqual([...HL_LEDGERS]);
    expect(S7_PRIORITIES).toHaveLength(4);
    for (const r of S7_BRIEF_RECORDS) {
      expect(ledgerName(r.id, false)).toMatch(/\.neutral$/);
      expect(ledgerName(r.id, true)).toMatch(/\.named$/);
      expect(en[ledgerName(r.id, false)], r.id).toBeTruthy();
      expect(en[ledgerName(r.id, true)], r.id).toBeTruthy();
      expect(r.x).toBeGreaterThan(0.2);
      expect(r.x).toBeLessThan(0.95);
    }
  });
});

describe('M39a music and sound (decisions 7 and 8)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of stage7SoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(Object.keys(STAGE7_STINGERS)).toHaveLength(12);
    for (const s of Object.values(STAGE7_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    const intro = assets['mus.stage7.converging-testimony.intro']!.audio!.ms;
    expect(intro).toBeGreaterThanOrEqual(25000);
    expect(intro).toBeLessThanOrEqual(35000);
    for (const c of STAGE7_MUSIC) expect(en[c.title!], c.id).toBeTruthy();
    for (const c of STAGE7_MUSIC)
      for (const st of Object.values(c.states)) {
        if ((st as { once?: boolean }).once) continue;
        const bpm = (st as { bpm?: number }).bpm ?? c.bpm;
        const want = (st.bars * 4 * 60_000) / bpm;
        const got = assets[st.asset]!.audio!.ms;
        expect(Math.abs(got - want) / want, st.asset).toBeLessThan(0.02);
      }
  });

  test('every Stage 7 sound is a coded recipe with a caption in its own Lab group', () => {
    expect(SFX_GROUPS.find((g) => g.group === 'stage7')?.label).toBe('Stage 7');
    expect(STAGE7_SFX.length).toBe(26);
    for (const d of STAGE7_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.group).toBe('stage7');
      expect(d.ms).toBeLessThanOrEqual(1500);
      expect(en[`s7.sfx.${d.id.split('.').pop()}`], d.id).toBeTruthy();
    }
    const warns = STAGE7_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of [
      'erasure-warn',
      'route-warn',
      'emitter-warn',
      'purge-warn',
      'wenshou-suppressed',
    ])
      expect(warns).toContain(`sfx.ledger.${w}`);
    expect(new Set(Object.values(STAGE7_AMBIENCE))).toEqual(new Set(STAGE7_AMBIENCE_BEDS));
    for (const s of Object.keys(STAGE7_STINGERS)) expect(en[`s7.caption.${s}`], s).toBeTruthy();
  });
});
