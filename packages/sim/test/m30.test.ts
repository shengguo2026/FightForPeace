import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ARENAS } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { WEAPONS } from '../src/combat/armory';
import { MISSIONS } from '../src/combat/roster';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { snapshotWorld, restoreWorld } from '../src/net/snapshot';
import { stage3BotInput } from './stage3Bot';

/**
 * M30 Curated Mission *Storm over Qinglan* (Storm spec §5–§18): the route as data, the
 * three rescue groups and their recoveries, the bridge anchor, Mara's one-shot brake, the
 * four-component grade with its condition caps, Cheat-Assisted runs, determinism.
 */
const STORM = STAGES.find((s) => s.id === 'storm')!;
const MAX = 60 * 60 * 30;

function world(heroes: string[], seed = 7, cheats = 0): World {
  return createWorld(seed, {
    stage: 'storm',
    difficulty: 'medium',
    heroes,
    ...(cheats ? { cheats: { hero: heroes.map(() => cheats), session: 0, marked: false } } : {}),
  } as never);
}

/** Plays with the heroes kept on their feet (the route, not the bot's fighting). */
function play(w: World, n: number, branches: boolean, frames = MAX): number {
  let i = 0;
  for (; i < frames && w.run!.phase !== RunPhase.Complete; i += 1) {
    for (const b of w.bodies) if (b.team === 'hero' && !b.ko) b.health = b.maxHealth;
    step(
      w,
      Array.from({ length: n }, (_, s) => stage3BotInput(w, s, { branches })),
    );
  }
  return i;
}

describe('M30 Storm over Qinglan route', () => {
  test('eleven beats over five segments, two branches, four checkpoints on the spine', () => {
    expect(STORM.beats.map((b) => b.id)).toEqual([
      'yard',
      'runoff',
      'clinic',
      'signal',
      'bridge-entrance',
      'anchor',
      'lower-tunnel',
      'stabilize',
      'storehouse',
      'wagon',
      'mara',
    ]);
    expect(new Set(STORM.beats.map((b) => b.segment))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(STORM.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'signal',
      'storehouse',
    ]);
    const spine = STORM.beats.filter((b) => !b.branch && b.checkpoint).map((b) => b.id);
    expect(spine).toEqual(['bridge-entrance', 'lower-tunnel', 'wagon', 'mara']);
    // Every beat runs its own sq- arena, as wide as the beat.
    for (const b of STORM.beats) {
      const a = ARENAS[b.arena!]!;
      expect(a.id).toBe(`sq-${b.id}`);
    }
  });

  test('registry order is append only: the Storm files come after Stage 3 (lesson G1)', () => {
    const ids = ARENAS.map((a) => a.id);
    const firstSq = ids.findIndex((a) => a.startsWith('sq-'));
    const lastS3 = ids.map((a) => /^(s3-|stage3\.)/.test(a)).lastIndexOf(true);
    expect(firstSq).toBeGreaterThan(lastS3);
    for (const k of [
      'brawler',
      'snatcher',
      'hooklooter',
      'breaker',
      'rainfeinter',
      'caller',
      'mara',
    ])
      expect(ENEMIES.findIndex((e) => e.id === k)).toBeGreaterThan(
        ENEMIES.findIndex((e) => e.id === 'garran'),
      );
    for (const w of ['rescue-hook-pole', 'wooden-cudgel', 'utility-hook', 'mara-hook'])
      expect(WEAPONS.findIndex((x) => x.id === w)).toBeGreaterThan(
        WEAPONS.findIndex((x) => x.id === 'quarry-hookstaff'),
      );
  });

  test('the mission launches the stage file from its Hub card', () => {
    const m = MISSIONS.packages.find((p) => p.id === 'curated.storm-over-qinglan')!;
    expect(m.status).toBe('available');
    expect(m.stage).toBe('storm');
    expect(m.arena).toBeNull();
  });

  test('the grade is spec §17: 45 / 20 / 25 / 10, Strained caps A and Critical caps B', () => {
    const g = STORM.grade!;
    expect(g.categories.map((c) => [c.id, c.measure, c.weight])).toEqual([
      ['rescue', 'rescues', 45],
      ['route', 'route', 20],
      ['combat', 'combat', 25],
      ['efficiency', 'efficiency', 10],
    ]);
    expect(g.ranks).toEqual([90, 75, 60]);
    expect(g.cheat).toBe('none');
  });
});

describe('M30 Storm over Qinglan journey', () => {
  test('solo: three groups sheltered, the anchor, Mara captured, the epilogue', () => {
    const w = world(['mountain']);
    play(w, 1, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(false);
    expect(r.capture).toBeTruthy();
    const j = r.journey!;
    expect(j.rescues.map((x) => x.id)).toEqual(['lu-ya', 'bao-shun', 'teacher']);
    expect(['documented', 'recovered']).toContain(j.record);
    expect(['held', 'released']).toContain(j.brake);
    expect(j.story).toEqual(['turnout']);
    expect(j.storyClear).toEqual(['anchor']);
    expect(r.epilogue[0]).toMatch(/^capture\./);
    expect(r.epilogue.at(-1)).toBe('handover');
    expect(r.branches.every((b) => b.outcome === 0)).toBe(true);
  });

  test('co-op with both branches: the relay and the storehouse expand the record', () => {
    const w = world(['river', 'fire'], 11);
    play(w, 2, true);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.branches.map((b) => b.outcome)).toEqual([1, 1]);
    expect(r.epilogue).toContain('branch.signal');
    expect(r.epilogue).toContain('branch.storehouse');
    // The relay counts towards route protection.
    const route = r.grades.find((g) => g.id === 'route')!;
    expect(route.points).toBeGreaterThan(0);
  });

  test('a Strained group caps the rank at A, a Critical one at B; a recovery wins a band back', () => {
    const w = world(['mountain'], 3);
    play(w, 1, true);
    const j = w.run!.journey!;
    expect(j.rescues).toHaveLength(3);
    // One completed hostile action and no recovery: Strained.
    j.rescues[0]!.count = 1;
    j.rescues[0]!.recovered = 0;
    let r = stageResults(w)!;
    expect(r.journey!.rescues[0]!.stateId).toBe('strained');
    if (r.points >= 75) expect(r.overall).toBe('A');
    expect(['A', 'B', 'C']).toContain(r.overall);
    // Two: Critical, capped at B.
    j.rescues[0]!.count = 2;
    r = stageResults(w)!;
    expect(r.journey!.rescues[0]!.stateId).toBe('critical');
    expect(['B', 'C']).toContain(r.overall);
    // The clinic case won one band back: Strained again.
    j.rescues[0]!.recovered = 1;
    r = stageResults(w)!;
    expect(r.journey!.rescues[0]!.stateId).toBe('strained');
    expect(r.journey!.rescues[0]!.recovered).toBe(true);
  });

  test('a Cheat-Assisted run is completed but receives no grade', () => {
    const w = world(['wind'], 5, Cheat.SAFEHEART);
    play(w, 1, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(true);
    expect(r.overall).toBe('-');
  });

  test('the journey is deterministic and survives a snapshot mid-mission', () => {
    const a = world(['mountain'], 5);
    const b = world(['mountain'], 5);
    play(a, 1, true, 60 * 200);
    play(b, 1, true, 60 * 200);
    expect(a.run!.beat).toBeGreaterThan(3);
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    for (let i = 0; i < 600; i += 1) {
      step(a, [stage3BotInput(a, 0, { branches: true })]);
      step(c, [stage3BotInput(c, 0, { branches: true })]);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});
