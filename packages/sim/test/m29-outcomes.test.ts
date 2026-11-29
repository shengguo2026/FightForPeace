import { describe, expect, test } from 'vitest';
import { STAGES, beatOf, journeyRescues, stageResults } from '../src/stage/run';
import { snapshotWorld, restoreWorld } from '../src/net/snapshot';
import { MoveState, RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { UnitPhase } from '../src/objectives/state';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { Cheat } from '../src/cheats/cheats';
import { stage3BotInput } from './stage3Bot';

/**
 * M29 outcome coverage for Stage 3 (spec §17, §19) that M27 and M28 do not already pin:
 * every checkpoint resumes deterministically (snapshot and restore, and a continue); a
 * continue keeps every rescue, its condition band and the research record, never repeats
 * them, and gives back the weapon carried into the checkpoint with its exact rounds; the
 * damaged invoice appears only after Garran's capture, is required for the results and is
 * counted once; the Extreme and Ultimate roles appear only where approved; the last
 * continue spent restarts the stage cleanly (D8). Covered elsewhere, listed in
 * docs/review/12-stage3-acceptance.md: Garran's phases, disarm, grab interruption, Combo
 * Breaker, winch warnings and redirect (m27), branches, Tomas's moments, epilogue and the
 * Cheat-Assisted grade (m28), the clean path (m29-paths).
 */
const S3 = STAGES.find((s) => s.id === 'stage3')!;
const CHECKPOINTS = S3.beats.flatMap((b, i) => (b.checkpoint ? [i] : []));
const BEAT = (id: string) => S3.beats.findIndex((b) => b.id === id);
const IDLE = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 } as const;

function world(heroes: string[], beat: number, difficulty = 'medium', seed = 11): World {
  return createWorld(seed, { stage: 'stage3', difficulty, heroes, beat });
}

function play(w: World, n: number, alive = false): void {
  const heroes = w.bodies.filter((b) => b.team === 'hero').length;
  for (let i = 0; i < n && w.run!.phase !== RunPhase.Complete; i += 1) {
    if (alive) for (const h of w.bodies) if (h.team === 'hero' && !h.ko) h.health = h.maxHealth;
    step(
      w,
      Array.from({ length: heroes }, (_, s) => stage3BotInput(w, s)),
    );
  }
}

/** Plays (heroes kept alive) until the run leaves beat `beat`. */
function clearBeat(w: World, beat: number): void {
  for (let i = 0; i < 60 * 60 * 10 && w.run!.beat === beat; i += 1) play(w, 1, true);
  expect(w.run!.beat, `left ${S3.beats[beat]!.id}`).not.toBe(beat);
}

function defeat(w: World): void {
  for (const h of w.bodies.filter((b) => b.team === 'hero')) {
    h.health = 0;
    h.ko = true;
    h.state = MoveState.Defeated;
  }
  const n = w.bodies.filter((b) => b.team === 'hero').length;
  for (let i = 0; i < S3.rules.defeatHold + S3.rules.transition + 30; i += 1)
    step(
      w,
      Array.from({ length: n }, () => IDLE),
    );
}

describe('Stage 3 checkpoints', () => {
  test('there are five, as spec §5 places them', () => {
    expect(CHECKPOINTS.map((b) => S3.beats[b]!.id)).toEqual([
      'switchback-ride',
      'drying-racks',
      'loose-scaffold',
      'ridge-ride',
      'terrace',
    ]);
  });

  for (const beat of CHECKPOINTS)
    for (const heroes of [['wind'], ['mountain', 'fire']])
      test(`${S3.beats[beat]!.id}, ${heroes.join(' + ')}: a snapshot resumes to the same hash`, () => {
        const w = world(heroes, beat);
        play(w, 400);
        const copy = restoreWorld(snapshotWorld(w));
        expect(hashWorld(copy)).toBe(hashWorld(w));
        play(w, 900);
        play(copy, 900);
        expect(hashWorld(copy)).toBe(hashWorld(w));
      });

  for (const [n, beat] of CHECKPOINTS.entries()) {
    const id = S3.beats[beat]!.id;
    test(`a continue anywhere after ${id} returns to it, keeping what the run achieved since`, () => {
      const next = CHECKPOINTS[n + 1] ?? S3.beats.length;
      const w = world(['fire'], beat, 'easy');
      const saved = JSON.stringify(w.run!.checkpoint);
      // On to the segment's last beat (the terrace is a one-beat segment: its own beat).
      while (w.run!.beat < next - 1) clearBeat(w, w.run!.beat);
      if (beat === BEAT('terrace')) play(w, 600, true);
      expect(JSON.stringify(w.run!.checkpoint)).toBe(saved);
      const j = w.run!.journey!;
      const rescues = JSON.stringify(j.rescues);
      const cases = JSON.stringify(j.cases);
      const story = JSON.stringify(j.story);
      const used = w.run!.continuesUsed;
      defeat(w);
      expect(w.run!.continuesUsed).toBe(used + 1);
      expect(beatOf(w)!.id).toBe(id);
      // The checkpoint itself is unchanged, and the run keeps every rescue and record.
      expect(JSON.stringify(w.run!.checkpoint)).toBe(saved);
      expect(JSON.stringify(w.run!.journey!.rescues)).toBe(rescues);
      expect(JSON.stringify(w.run!.journey!.cases)).toBe(cases);
      expect(JSON.stringify(w.run!.journey!.story)).toBe(story);
    });
  }

  test('the last continue spent: the stage starts again at the switchback with fresh continues', () => {
    const w = world(['river'], BEAT('loose-scaffold'));
    const continues = w.run!.continues;
    for (let k = 0; k <= continues; k += 1) defeat(w);
    expect(beatOf(w)!.id).toBe('switchback-ride');
    expect(w.run!.continues).toBe(continues);
    expect(w.run!.continuesUsed).toBe(0);
    expect(w.run!.journey!.rescues).toEqual([]);
    expect(w.run!.journey!.cases).toEqual([]);
    for (let i = 0; i < 60 * 60 * 20 && w.run!.phase !== RunPhase.Complete; i += 1)
      play(w, 1, true);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    expect(stageResults(w)!.journey!.rescues.filter((r) => !r.branch)).toHaveLength(4);
  });
});

describe('rescues at every condition band (spec §7, §19)', () => {
  // Gao Wen and Tao Min (Two Voices in the Mist): the counted hostile actions decide the
  // band (Secure 0, Strained 1, Critical 2+); the band commits the moment they are safe.
  for (const [count, band] of [
    [0, 'secure'],
    [1, 'strained'],
    [2, 'critical'],
    [5, 'critical'],
  ] as const)
    test(`${band} (${count} hostile actions) commits, survives a continue and is never repeated`, () => {
      const beat = BEAT('two-voices');
      const w = world(['mountain'], beat, 'easy');
      for (const u of w.objectives!.units) u.count = count;
      // Free them (heroes kept alive; the band is held: no further hostile action counts),
      // then wait while they walk to shelter, where the band commits.
      const o = w.objectives!;
      for (
        let i = 0;
        i < 60 * 60 * 10 && o.units.some((u) => u.phase === UnitPhase.Captive);
        i += 1
      ) {
        for (const u of o.units) u.count = count;
        play(w, 1, true);
      }
      expect(w.run!.beat).toBe(beat);
      for (let i = 0; i < 60 * 60 * 2 && o.units.some((u) => !u.locked); i += 1) {
        for (const e of w.bodies) if (e.team === 'enemy') e.health = 0;
        for (const u of o.units) if (!u.locked) u.count = count;
        step(w, [IDLE]);
      }
      expect(o.units.every((u) => u.phase === UnitPhase.Safe && u.locked)).toBe(true);
      const committed = journeyRescues(w.run!, S3).filter((r) => r.beat === beat);
      expect(committed.map((r) => [r.id, r.stateId]).sort()).toEqual([
        ['gao-wen', band],
        ['tao-min', band],
      ]);
      // A continue (this test run started at the basin, its first checkpoint): Gao and Tao
      // wait at shelter, already safe, with the band they had.
      defeat(w);
      expect(w.run!.continuesUsed).toBe(1);
      expect(w.run!.beat).toBe(beat);
      expect(w.objectives!.units.every((u) => u.phase === UnitPhase.Safe && u.locked)).toBe(true);
      clearBeat(w, beat);
      const again = journeyRescues(w.run!, S3).filter((r) => r.beat === beat);
      expect(again.map((r) => [r.id, r.stateId]).sort()).toEqual([
        ['gao-wen', band],
        ['tao-min', band],
      ]);
    });

  test('no hidden timer: a captive left alone for ten minutes is still there to be freed', () => {
    const beat = BEAT('cart-rails');
    const w = world(['wind'], beat, 'easy');
    // Clear the fight, then stand still well away from An Bo.
    for (let i = 0; i < 60 * 60 * 5 && w.run!.phase === RunPhase.Locked; i += 1) play(w, 1, true);
    for (let i = 0; i < 60 * 60 * 10; i += 1) step(w, [IDLE]);
    expect(w.objectives!.units.every((u) => u.phase === UnitPhase.Captive)).toBe(true);
    clearBeat(w, beat);
    expect(journeyRescues(w.run!, S3).find((r) => r.id === 'an-bo')).toBeDefined();
  });
});

describe('the damaged invoice (spec §12, §19)', () => {
  const terrace = BEAT('terrace');

  test('cannot appear before the capture, nor be skipped; examined once, one card', () => {
    const w = world(['mountain'], terrace);
    let examinedBeforeCapture = false;
    for (let i = 0; i < 60 * 60 * 10 && w.run!.phase !== RunPhase.Complete; i += 1) {
      const garran = w.bodies.find(
        (b) => b.team === 'enemy' && ENEMIES[b.hero]!.id.startsWith('garran'),
      );
      if (garran && !garran.ko && w.run!.evidence !== 0) examinedBeforeCapture = true;
      // The heroes try to reach the case spot during the whole fight.
      play(w, 1, true);
    }
    expect(examinedBeforeCapture).toBe(false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.capture).not.toBeNull();
    expect(r.stats.evidence).toBe(1);
    expect(r.epilogue.filter((c) => c === 'invoice')).toHaveLength(1);
    // Nothing more happens after the results: no second examination.
    play(w, 600, true);
    expect(stageResults(w)!.stats.evidence).toBe(1);
  });

  test('the stage never ends without it: the case waits however long the heroes wait', () => {
    const w = world(['fire'], terrace, 'easy');
    for (let i = 0; i < 60 * 60 * 10 && w.run!.evidence === 0; i += 1) play(w, 1, true);
    expect(w.run!.evidence).toBe(1);
    expect(w.run!.capture).not.toBeNull();
    for (let i = 0; i < 60 * 60 * 5; i += 1) step(w, [IDLE]);
    expect(w.run!.phase).not.toBe(RunPhase.Complete);
    expect(w.run!.evidence).toBe(1);
  });

  test('is not a weapon or item: nothing in the world can carry, break or duplicate it', () => {
    const w = world(['river'], terrace);
    for (let i = 0; i < 60 * 60 * 10 && w.run!.evidence === 0; i += 1) play(w, 1, true);
    for (const item of w.items) expect(WEAPONS[item.def]!.id).not.toMatch(/invoice|case/);
  });
});

describe('weapons carried through a checkpoint (spec §17)', () => {
  test('the revolver comes back from a continue with its exact rounds, never twice', () => {
    const ren = BEAT('ren-enclosure');
    const w = world(['wind'], ren, 'easy');
    const h = heroOf(w, 0)!;
    const gun = spawnItem(w, weaponIndex('bandit-revolver'), h.x, h.z);
    gun.ammo = 3;
    claim(w, h, gun);
    // Keep the gun out of the fight: only the route matters here.
    for (let i = 0; i < 60 * 60 * 10 && w.run!.beat === ren; i += 1) {
      for (const b of w.bodies) if (b.team === 'enemy') b.health = Math.min(b.health, 1);
      play(w, 1, true);
    }
    expect(beatOf(w)!.id).toBe('terrace');
    const cp = w.run!.checkpoint!;
    const carried = cp.carry[0];
    expect(carried && WEAPONS[carried.def]!.id).toBe('bandit-revolver');
    const rounds = carried!.ammo;
    defeat(w);
    expect(beatOf(w)!.id).toBe('terrace');
    const hero = heroOf(w, 0)!;
    const held = w.items.find((i) => i.id === hero.item);
    expect(held && WEAPONS[held.def]!.id).toBe('bandit-revolver');
    expect(held!.ammo).toBe(rounds);
    const revolvers = w.items.filter((i) => WEAPONS[i.def]!.id === 'bandit-revolver');
    expect(revolvers).toHaveLength(1);
  });
});

describe('Extreme and Ultimate roles only where approved (spec §11)', () => {
  const kitsAt = (difficulty: number) =>
    S3.beats.flatMap((b) =>
      b.arena >= 0
        ? (ARENAS[b.arena]!.waves ?? []).flatMap((wave) =>
            wave.enemies.filter((e) => (e.minDifficulty ?? 0) <= difficulty).map((e) => e.kit),
          )
        : [],
    );

  test('Ridge Stalkers from Extreme, Pack Captains at Ultimate, by data', () => {
    for (const d of [0, 1, 2]) {
      expect(kitsAt(d)).not.toContain('stalker');
      expect(kitsAt(d)).not.toContain('captain');
    }
    expect(kitsAt(3)).toContain('stalker');
    expect(kitsAt(3)).not.toContain('captain');
    expect(kitsAt(4)).toContain('stalker');
    expect(kitsAt(4)).toContain('captain');
  });

  test('in play: an Ultimate wave brings a Pack Captain, the same wave on Hard does not', () => {
    const seen = (difficulty: string) => {
      const w = world(['mountain'], BEAT('watch-path'), difficulty);
      const kits = new Set<string>();
      for (let i = 0; i < 60 * 60 * 6 && w.run!.beat === BEAT('watch-path'); i += 1) {
        play(w, 1, true);
        // Higher difficulties field the -elite and -master variants of a kit.
        for (const b of w.bodies)
          if (b.team === 'enemy') kits.add(ENEMIES[b.hero]!.id.split('-')[0]!);
      }
      return kits;
    };
    const hard = seen('hard');
    expect(hard.has('stalker') || hard.has('captain')).toBe(false);
    const ultimate = seen('ultimate');
    expect(ultimate.has('captain')).toBe(true);
    expect(ultimate.has('stalker')).toBe(true);
  });
});

describe('clean and Cheat-Assisted runs, STEADYRIDE (spec §15, §19)', () => {
  test('STEADYRIDE: the switchback ride costs the horse no Stability, and marks the run', () => {
    const ride = (cheat: number) => {
      const w = createWorld(3, {
        stage: 'stage3',
        difficulty: 'hard',
        heroes: ['mountain'],
        cheats: { hero: [cheat], session: 0, marked: false },
      } as never);
      let crashes = 0;
      for (let i = 0; i < 60 * 60 * 6 && w.run!.beat === 0; i += 1) {
        step(w, [stage3BotInput(w, 0)]);
        crashes = Math.max(crashes, w.pursuit?.record.crashes ?? 0);
      }
      return { w, crashes };
    };
    const steady = ride(Cheat.STEADYRIDE);
    expect(steady.crashes).toBe(0);
    expect(steady.w.run!.beat).toBe(1);
    // The run is Cheat-Assisted from then on: no grade at the results (M28 pins the rest).
    for (let i = 0; i < 60 * 60 * 30 && steady.w.run!.phase !== RunPhase.Complete; i += 1)
      play(steady.w, 1, true);
    const r = stageResults(steady.w)!;
    expect(r.cheatAssisted).toBe(true);
    expect(r.cheatCodes).toContain('STEADYRIDE');
    expect(r.overall).toBe('-');
  });
});
