import { ARENAS, CORRIDORS, ROOMS, STAGES } from '@ffp/sim';
import { AssetRegistry } from '../../packages/platform/src/index';
import { describe, expect, test } from 'vitest';
import { artPlan, familyOf, reachableBeats, stagePlan } from '../../apps/game/src/scenes/artPlan';
import {
  CALM_FRAMES,
  LoadGate,
  MID_RUN_AFTER_MS,
  SHOW_AFTER_MS,
  COVER,
} from '../../apps/game/src/scenes/loading';

/**
 * Stage loading screen (2026-12-20): every run plans the pictures it will draw, and the
 * loading screen holds the run until they are in.
 */
const assets = new AssetRegistry();
const FAMILIES = new Set(assets.sheets().map((s) => familyOf(s.id)));
const AREAS = new Set(assets.layers().map((l) => l.id.split('.').slice(1, 3).join('.')));
const HEROES = ['mountain', 'river'];

describe('artPlan', () => {
  test('every stage plans its heroes, enemies and backdrops, all of them real art', () => {
    STAGES.forEach((stage, i) => {
      // M36a: a planned stage (Stage 6 until M36e) has no beats yet.
      if (stage.status === 'planned') return;
      const plan = artPlan({ run: { stage: i, beat: 0 }, encounter: null, heroes: HEROES });
      expect(plan.families, stage.id).toContain('hero.mountain');
      expect(plan.families, stage.id).toContain('hero.river');
      expect(
        plan.families.some((f) => f.startsWith('enemy.')),
        stage.id,
      ).toBe(true);
      for (const f of plan.families) expect(FAMILIES.has(f), `${stage.id} ${f}`).toBe(true);
      for (const a of plan.areas) expect(AREAS.has(a), `${stage.id} ${a}`).toBe(true);
    });
  });

  test('stages after Stage 1 plan their backdrop areas; Stage 3 adds the Stage 3 outfit', () => {
    const plan = (id: string) =>
      artPlan({
        run: { stage: STAGES.findIndex((s) => s.id === id), beat: 0 },
        encounter: null,
        heroes: HEROES,
      });
    for (const id of ['stage2', 'stage3', 'storm', 'stage4', 'stage5', 'reedwater'])
      expect(plan(id).areas.length, id).toBeGreaterThan(0);
    expect(plan('stage1').families).not.toContain('hero.mountain.s3');
    expect(plan('stage3').families).toContain('hero.mountain.s3');
    expect(plan('reedwater').families).toContain('rw');
  });

  test('a later beat plans only the beats it can still reach', () => {
    const i = STAGES.findIndex((s) => s.id === 'stage2');
    const all = reachableBeats(i, 0);
    expect(all.length).toBe(STAGES[i]!.beats.length);
    const last = STAGES[i]!.beats.length - 1;
    expect(reachableBeats(i, last)).toEqual([last]);
  });

  test('a single arena, room or corridor plans that place (missions, Academy, Lab rooms)', () => {
    const arena = ARENAS.findIndex((a) => a.id.startsWith('s3-'));
    const a = artPlan({ run: null, encounter: { arena } as never, heroes: ['wind'] });
    expect(a.families).toContain('hero.wind.s3');
    expect(a.families.some((f) => f.startsWith('enemy.'))).toBe(true);
    const room = ROOMS.findIndex((r) => r.arena >= 0);
    expect(artPlan({ run: null, encounter: null, room, heroes: ['fire'] }).areas.length).toBe(1);
    const corridor = CORRIDORS.findIndex((c) => c.boss !== null);
    const c = artPlan({ run: null, encounter: null, corridor, heroes: ['fire'] });
    expect(c.families).toContain('enemy.marek');
    // Free Practice and the Lab: just the heroes.
    expect(artPlan({ run: null, encounter: null, heroes: ['fire'] })).toEqual({
      families: ['hero.fire'],
      areas: [],
    });
  });
});

describe('stagePlan (online lobby, M35a follow-up)', () => {
  // Every sheet in the game was about 1.3 gigapixels of textures per game: two games on one
  // computer lost their WebGL context as an online stage started (lessons_learned.md AH5).
  const pixels = (families: Iterable<string>) => {
    const want = new Set(families);
    let total = 0;
    for (const s of assets.sheets())
      if (want.has(familyOf(s.id)))
        total += (s.sheet.w ?? s.sheet.cell) * s.sheet.cols * s.sheet.cell * s.sheet.rows;
    return total;
  };
  test('covers every beat of the stage and only real art; an unknown stage has no plan', () => {
    STAGES.forEach((stage, i) => {
      // M36a: a planned stage (Stage 6 until M36e) has no beats yet.
      if (stage.status === 'planned') return;
      const plan = stagePlan(stage.id, HEROES)!;
      for (let beat = 0; beat < stage.beats.length; beat += 1)
        for (const f of artPlan({ run: { stage: i, beat }, encounter: null, heroes: HEROES })
          .families)
          expect(plan.families, `${stage.id} beat ${beat}`).toContain(f);
      for (const f of plan.families)
        expect(FAMILIES.has(f) || f.endsWith('.mr') || f.endsWith('.s3'), f).toBe(true);
    });
    expect(stagePlan('nowhere', HEROES)).toBeNull();
  });
  test('Stage 1 online loads under a fifth of every sheet in the game', () => {
    const plan = stagePlan('stage1', HEROES)!;
    expect(pixels(plan.families)).toBeLessThan(pixels(FAMILIES) / 5);
  });
});

describe('LoadGate', () => {
  const calm = { loading: false, missing: false };
  const busy = { loading: true, missing: false };

  test('a new world is held until nothing loads for a few frames', () => {
    const g = new LoadGate();
    g.open(0);
    expect(g.hold).toBe(false);
    g.frame(16, busy);
    expect(g.hold).toBe(true);
    for (let i = 1; i < CALM_FRAMES; i += 1) g.frame(16 + i * 16, calm);
    expect(g.hold).toBe(true);
    expect(g.frame(100, calm)).toBeNull();
    expect(g.hold).toBe(false);
    expect(g.opening).toBe(false);
  });

  test('the screen shows only when loading takes longer than a moment', () => {
    const g = new LoadGate();
    g.open(0);
    // Guo 2026-12-23 (M36e): before the bar is due a plain cover hides the loading scene.
    expect(g.frame(SHOW_AFTER_MS - 1, busy)).toBe(COVER);
    expect(g.frame(SHOW_AFTER_MS, busy)).toBe(0);
  });

  test('a world whose pictures are in memory is drawn at once (no cover, no flash)', () => {
    const g = new LoadGate();
    g.open(0);
    expect(g.frame(16, calm)).toBeNull();
    expect(g.hold).toBe(true);
  });

  test('the bar follows the files and never goes back', () => {
    const g = new LoadGate();
    g.open(0);
    for (let i = 0; i < 4; i += 1) g.added();
    g.finished();
    expect(g.frame(SHOW_AFTER_MS, busy)).toBe(0.25);
    g.finished();
    g.finished();
    expect(g.frame(SHOW_AFTER_MS + 16, busy)).toBe(0.75);
    // More files join the run: the bar keeps its place until they catch up.
    for (let i = 0; i < 4; i += 1) g.added();
    expect(g.frame(SHOW_AFTER_MS + 32, busy)).toBe(0.75);
    for (let i = 0; i < 5; i += 1) g.finished();
    expect(g.frame(SHOW_AFTER_MS + 48, busy)).toBe(1);
  });

  test('a missing picture in the middle of a run holds it, and shows the screen after a while', () => {
    const g = new LoadGate();
    g.open(0);
    for (let i = 0; i < CALM_FRAMES; i += 1) g.frame(i * 16, calm);
    const miss = { loading: true, missing: true };
    expect(g.frame(1000, miss)).toBeNull();
    expect(g.hold).toBe(true);
    expect(g.frame(1000 + MID_RUN_AFTER_MS, miss)).toBe(0);
    expect(g.frame(1400, calm)).toBeNull();
    expect(g.hold).toBe(false);
  });
});
