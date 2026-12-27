import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  RB_BRIEF_CRATES,
  RB_BRIEF_LINKS,
  RB_BRIEF_RULES,
  RB_F01,
  RB_HEROES,
  RB_LAB_RECORDS,
  REN_QIAO_CUE,
  REN_QIAO_PHASE_STATES,
  ROAD_BETWEEN_AMBIENCE,
  ROAD_BETWEEN_ID,
  ROAD_BETWEEN_MUSIC,
  ROAD_BETWEEN_STINGERS,
  firstContract,
  nothingTaken,
  roadBetweenMediaIds,
  roadBetweenSoundIds,
  roadLabState,
  shellPortrait,
} from '../../packages/platform/src/media/roadbetween';
import { ROAD_BETWEEN_AMBIENCE_BEDS } from '../../packages/platform/src/media/roadbetweensfx';
import { resolveCinematic } from '../../packages/platform/src/media/cinematic';
import { ROAD_BETWEEN_SFX, SFX_GROUPS, codedSfx } from '../../packages/platform/src/media/codedSfx';
import { missionPackage } from '../../packages/platform/src/progress/missions';
import { RB_CRATES } from '../../packages/sim/src/objectives/rbledger';
import { M38_EN } from '../../apps/game/src/text/strings.m38';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M38a *The Road Between* frame (plan decisions 8–11): both still sequences name only approved
 * pictures that exist, FC02 and RB03 lay the selected founders over the picture, the ending
 * shows the inserts its record earns, every cue and stinger is a delivered file, the briefing
 * labels the route, the crates and the rules, and every sound is a coded recipe with a caption.
 */
type Entry = { url: string; audio?: { ms: number }; video?: { ms: number } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const en = M38_EN as Record<string, string>;
const shotIds = (shots: readonly { id: string }[]) => shots.map((s) => s.id.split('.').pop());

describe('M38a the Chronicle page (decision 8)', () => {
  test('the Chronicle is still planned (M38d launches it) and keeps the fixed trio', () => {
    const m = missionPackage(ROAD_BETWEEN_ID)!;
    expect(m.status).toBe('planned');
    expect(m.heroes).toMatchObject({
      rule: 'fixed',
      list: [...RB_HEROES],
      soloPick: true,
      coopPick: true,
    });
  });

  test('every picture, the briefing, the key art, the portraits and the loop exist', () => {
    for (const id of roadBetweenMediaIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(roadBetweenMediaIds().length).toBe(4 * 2 + 4 * 2 + 5 + 2);
    expect(assets[RB_F01.clip]!.video!.ms).toBeGreaterThan(7000);
    expect(existsSync(pub(assets[RB_F01.clip]!.url))).toBe(true);
    expect(existsSync(pub(assets['story.road-between.keyart']!.url))).toBe(true);
    for (const h of RB_HEROES) {
      expect(shellPortrait(h)).toBe(`portrait-wayfarer-${h}`);
      expect(existsSync(pub(`art/shell/${shellPortrait(h)}.webp`)), h).toBe(true);
    }
    // The Stage 4 enemy portraits and every other hero's keep their names.
    expect(shellPortrait('mountain')).toBe('portrait-mountain');
    expect(shellPortrait('elder')).toBe('elder-portrait');
  });
});

describe('M38a still sequences (decision 9)', () => {
  test('The First Contract runs about 30 s; FC02 lays the selected founders over the picture', () => {
    const fc02 = (h: string[]) => firstContract(h).shots[1] as { portraits?: string[] };
    expect(fc02(['soren', 'chen-yue']).portraits).toEqual(['soren', 'chen-yue']);
    // Only founders speak: another Lab hero is left out; with none Kael answers.
    expect(fc02(['mountain', 'chen-yue']).portraits).toEqual(['chen-yue']);
    expect(fc02([]).portraits).toEqual(['kael']);
    const ms = firstContract().shots.reduce((n, s) => n + ('ms' in s ? s.ms : 0), 0);
    expect(ms).toBeGreaterThanOrEqual(26000);
    expect(ms).toBeLessThanOrEqual(34000);
    expect(shotIds(firstContract().shots as readonly { id: string }[])).toEqual([
      'fc01',
      'fc02',
      'fc03',
      'fc04',
    ]);
  });

  test('the ending shows exactly the inserts each Lab record earns, between RB03 and RB04', () => {
    const want: Record<string, string[]> = {
      clean: ['i01', 'i04', 'i05'],
      scuffed: ['i01', 'i02', 'i04', 'i05'],
      lost: ['i01', 'i04', 'i05'],
      branch: ['i01', 'i03', 'i04', 'i05'],
      everything: ['i01', 'i02', 'i03', 'i04', 'i05'],
    };
    expect(RB_LAB_RECORDS.map((r) => r.id)).toEqual(Object.keys(want));
    for (const r of RB_LAB_RECORDS) {
      const { inserts, state } = roadLabState(r.id);
      expect(inserts, r.id).toEqual(want[r.id]);
      const shots = resolveCinematic(nothingTaken(['kael']), {}, state);
      expect(shotIds(shots), r.id).toEqual(['rb01', 'rb02', 'rb03', ...want[r.id]!, 'rb04']);
    }
    const rb03 = nothingTaken(['chen-yue', 'kael']).shots[2] as { portraits?: string[] };
    expect(rb03.portraits).toEqual(['chen-yue', 'kael']);
  });

  test('the briefing labels the three links, the five crates and the three rules', () => {
    expect(RB_BRIEF_LINKS.map((l) => l.id)).toEqual(['camp', 'gorge', 'pass']);
    expect([...RB_BRIEF_CRATES.ids]).toEqual([...RB_CRATES]);
    expect(RB_BRIEF_RULES.ids).toHaveLength(3);
    for (const p of [...RB_BRIEF_LINKS, RB_BRIEF_CRATES, RB_BRIEF_RULES]) {
      expect(p.x).toBeGreaterThan(0.2);
      expect(p.x).toBeLessThan(0.95);
      expect(p.y).toBeGreaterThan(0.1);
      expect(p.y).toBeLessThan(0.95);
    }
  });
});

describe('M38a music and sound (decisions 10 and 11)', () => {
  test('every cue state and stinger is a delivered file', () => {
    for (const id of roadBetweenSoundIds()) {
      expect(assets[id], id).toBeDefined();
      expect(existsSync(pub(assets[id]!.url)), id).toBe(true);
    }
    expect(Object.keys(ROAD_BETWEEN_STINGERS)).toHaveLength(12);
    for (const s of Object.values(ROAD_BETWEEN_STINGERS))
      expect(assets[s]!.audio!.ms, s).toBeLessThan(3000);
    const intro = assets['mus.road-between.first-contract.intro']!.audio!.ms;
    expect(intro).toBeGreaterThanOrEqual(25000);
    expect(intro).toBeLessThanOrEqual(35000);
    const ren = ROAD_BETWEEN_MUSIC.find((c) => c.id === REN_QIAO_CUE)!;
    for (const st of [...REN_QIAO_PHASE_STATES, 'custody'])
      expect(ren.states[st], st).toBeDefined();
    for (const c of ROAD_BETWEEN_MUSIC) expect(en[c.title!], c.id).toBeTruthy();
    // A loop's length is its bars at its tempo (within 2 %).
    for (const c of ROAD_BETWEEN_MUSIC)
      for (const st of Object.values(c.states)) {
        if ((st as { once?: boolean }).once) continue;
        const bpm = (st as { bpm?: number }).bpm ?? c.bpm;
        const want = (st.bars * 4 * 60_000) / bpm;
        const got = assets[st.asset]!.audio!.ms;
        expect(Math.abs(got - want) / want, st.asset).toBeLessThan(0.02);
      }
  });

  test('every Road Between sound is a coded recipe with a caption in its own Lab group', () => {
    expect(SFX_GROUPS.find((g) => g.group === 'roadbetween')?.label).toBe('Road Between');
    expect(ROAD_BETWEEN_SFX.length).toBe(22);
    for (const d of ROAD_BETWEEN_SFX) {
      expect(codedSfx(d.id), d.id).toBeDefined();
      expect(d.group).toBe('roadbetween');
      expect(d.ms).toBeLessThanOrEqual(1500);
      expect(en[`rb.sfx.${d.id.split('.').pop()}`], d.id).toBeTruthy();
    }
    const warns = ROAD_BETWEEN_SFX.filter((d) => d.category === 'critical').map((d) => d.id);
    for (const w of ['truck-hit', 'rockfall', 'disarm-warn', 'whistle-call', 'crate-snatch'])
      expect(warns).toContain(`sfx.rb.${w}`);
    expect(new Set(Object.values(ROAD_BETWEEN_AMBIENCE))).toEqual(
      new Set(ROAD_BETWEEN_AMBIENCE_BEDS),
    );
    for (const s of Object.keys(ROAD_BETWEEN_STINGERS))
      expect(en[`rb.caption.${s}`], s).toBeTruthy();
  });
});
