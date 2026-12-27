import { describe, expect, test } from 'vitest';
import { Cheat, newCheatState } from '../src/cheats/cheats';
import { ARENAS } from '../src/enemies/data';
import { WEAPONS } from '../src/combat/armory';
import { RULES_VERSION } from '../src/replay';
import { STAGES, exitOpen, restoreCheckpoint, stageResults } from '../src/stage/run';
import {
  LEAVE_CONFIRM,
  confirmSoloContinuation,
  keepsStage6,
  rejoinAtAnchor,
  stage6Integrity,
} from '../src/stage/stage6';
import { packS6Record, unpackS6Record } from '../src/objectives/s6ledger';
import { ItemState, RunPhase, type FrameInput, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { medicineBotInput } from './medicineBot';

/**
 * M36e (plan Tests): Stage 6 *The Price of Leverage* on the stage engine. The route from the
 * district walk to custody solo and co-op, branches taken and declined, the checkpoints and
 * the restore invariants, provisions per profile, the grade from the live record, the
 * integrity classes, the heavy-gun boundary, the fixed escape, and no Story Highlights.
 */
const S6 = STAGES.find((s) => s.id === 'stage6')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const beatAt = (id: string) => S6.beats.findIndex((b) => b.id === id);

const PLAYERS = new WeakMap<World, number>();
function world(
  heroes: string[],
  opts: { beat?: number; cheats?: boolean; difficulty?: string } = {},
) {
  const w = createWorld(11, {
    stage: 'stage6',
    difficulty: opts.difficulty ?? 'medium',
    heroes,
    ...(opts.beat !== undefined ? { beat: opts.beat } : {}),
    ...(opts.cheats === false ? {} : { cheats: { hero: heroes.map(() => SAFE), session: 0 } }),
  });
  PLAYERS.set(w, heroes.length);
  return w;
}

function play(w: World, until: (w: World) => boolean, max = 60 * 60 * 40, branches = true) {
  // The second hero joins on the second player's first input.
  const n = PLAYERS.get(w) ?? 1;
  for (let i = 0; i < max && !until(w); i += 1)
    step(
      w,
      Array.from({ length: n }, (_, s) => medicineBotInput(w, s, { branches })),
    );
}
const done = (w: World) => w.run!.phase === RunPhase.Complete;
const idle: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

describe('M36e the stage file', () => {
  test('fourteen beats, nine encounters and the district walk, two branches, seven checkpoints', () => {
    expect(S6.status).toBeUndefined();
    expect(keepsStage6(S6)).toBe(true);
    expect(S6.beats.map((b) => b.id)).toEqual([
      'district-walk',
      'open-crossing',
      'bridge-controls',
      'courier-pursuit',
      'false-maintenance',
      'keep-the-current',
      'break-hijack',
      'freight-spine',
      'evacuation-line',
      'every-helping-hand',
      'service-gate',
      'extraction-line',
      'preserve-record',
      'marshal',
    ]);
    expect(S6.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'open-crossing',
      'courier-pursuit',
      'break-hijack',
      'evacuation-line',
      'extraction-line',
      'preserve-record',
      'marshal',
    ]);
    expect(S6.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'keep-the-current',
      'every-helping-hand',
    ]);
    // The forks: the upper lane takes the branch, the lower lane goes on.
    expect(S6.beats[beatAt('false-maintenance')]!.next).toEqual([
      beatAt('keep-the-current'),
      beatAt('break-hijack'),
    ]);
    expect(S6.beats[beatAt('evacuation-line')]!.next).toEqual([
      beatAt('every-helping-hand'),
      beatAt('service-gate'),
    ]);
    expect(S6.beats[beatAt('courier-pursuit')]!.corridor).toBe('pursuit-s6');
    expect(RULES_VERSION).toBe('m38d-rider');
  });

  test('provisions as §25.2 places them (co-op: two owned portions of each)', () => {
    const food = (id: string) =>
      ARENAS.find((a) => a.id === id)!.district!.food.map((f) => f.weapon);
    expect(food('s6-bridge-controls')).toEqual(['greenhouse-wrap']);
    expect(food('s6-false-maintenance')).toEqual(['aquaponic-broth']);
    expect(food('s6-break-hijack')).toEqual(['fruit-gel']);
    expect(food('s6-freight-spine')).toEqual(['greenhouse-wrap']);
    expect(food('s6-evacuation-line')).toEqual(['greenhouse-wrap']);
    expect(food('s6-service-gate')).toEqual(['aquaponic-broth']);
    expect(food('s6-extraction-line')).toEqual(['fruit-gel']);
    expect(food('s6-marshal')).toEqual(['village-meal']);
    // In the room: one item solo, two owned halves in co-op.
    const count = (heroes: string[], half: boolean) => {
      const w = world(heroes, { beat: beatAt('bridge-controls') });
      // The second player's first input: the partner joins and the provisions become halves.
      if (heroes.length > 1) step(w, [idle, { ...idle, moveX: 1 }]);
      const id = half ? 'greenhouse-wrap-half' : 'greenhouse-wrap';
      const def = WEAPONS.findIndex((x) => x.id === id);
      return w.items.filter((i) => i.def === def && i.state === ItemState.Ground).length;
    };
    expect(count(['wind'], false)).toBe(1);
    expect(count(['wind', 'fire'], true)).toBe(2);
    expect(count(['wind', 'fire'], false)).toBe(0);
  });
});

describe('M36e the route', () => {
  test('solo: the district walk to custody, both branches, Tomas canon, no Story Highlights', () => {
    const w = world(['mountain']);
    const seen: number[] = [];
    play(w, (x) => {
      if (!seen.includes(x.run!.beat)) seen.push(x.run!.beat);
      return done(x);
    });
    expect(done(w)).toBe(true);
    expect(seen).toEqual(S6.beats.map((_, i) => i));
    const r = stageResults(w)!;
    const s6 = r.journey!.stage6!;
    expect(s6.microgrid).toBe('stabilized');
    expect(s6.robots).toBe('protected');
    expect(s6.tomas).toBe(true);
    expect(s6.inserts).toContain('i06');
    expect(s6.inserts).toContain('i07');
    // No Story Highlights (§31): neither the field nor a detector.
    expect(r.journey!.medicine).toBeUndefined();
    expect('highlights' in s6).toBe(false);
    // Tomas's escape is canon: the record has no cause field.
    expect(w.run!.journey!.s6!.tomas).toBe('canon');
    expect(Object.keys(w.run!.journey!.s6!)).not.toContain('cause');
  }, 1_800_000);

  test('branches declined: Emergency Isolation Used and Robot Losses, the route goes on', () => {
    const w = world(['river']);
    const seen: number[] = [];
    play(
      w,
      (x) => {
        if (!seen.includes(x.run!.beat)) seen.push(x.run!.beat);
        return done(x);
      },
      60 * 60 * 40,
      false,
    );
    expect(done(w)).toBe(true);
    expect(seen).not.toContain(beatAt('keep-the-current'));
    expect(seen).not.toContain(beatAt('every-helping-hand'));
    const s6 = stageResults(w)!.journey!.stage6!;
    expect(s6.microgrid).toBe('isolation');
    expect(s6.robots).toBe('losses');
    expect(s6.inserts).not.toContain('i06');
    expect(s6.inserts).not.toContain('i07');
  }, 1_800_000);

  test('co-op: the pair clears the route (host authority is the one simulation)', () => {
    const w = world(['mountain', 'fire']);
    play(w, done);
    expect(done(w)).toBe(true);
    const s6 = stageResults(w)!.journey!.stage6!;
    expect(s6.players).toBe(2);
    expect(s6.archive.coop).toBeGreaterThan(0);
    expect(s6.archive.solo).toBe(0);
  }, 1_800_000);

  test('a branch left unfinished needs the confirmation at the exit', () => {
    const w = world(['wind'], { beat: beatAt('keep-the-current') });
    // Clear the room by the bot, but never stabilize: step aside before step 3.
    let guard = 0;
    while (!exitOpen(w) && guard < 60 * 60 * 6) {
      guard += 1;
      const e = w.bodies.some((b) => b.team === 'enemy' && !b.ko);
      step(w, [e || w.run!.phase !== RunPhase.Walk ? medicineBotInput(w, 0) : idle]);
      if (!e && w.run!.phase === RunPhase.Walk && w.run!.locksDone > 0) break;
    }
    // Walk to the exit: it stays closed until LEAVE_CONFIRM frames there.
    const h = w.bodies.find((b) => b.team === 'hero')!;
    h.x = (S6.beats[w.run!.beat]!.width - 100) * 65536;
    step(w, [idle]);
    if (w.m36!.result === 0) {
      expect(exitOpen(w)).toBe(false);
      for (let i = 0; i < LEAVE_CONFIRM + 2; i += 1) step(w, [idle]);
      expect(w.run!.journey!.s6r!.leaving).toBeGreaterThanOrEqual(LEAVE_CONFIRM);
    }
  }, 600_000);
});

describe('M36e checkpoints and restore (§22.2)', () => {
  test('every checkpoint round trip keeps the record exactly (never repairs or improves)', () => {
    const w = world(['fire']);
    const restored: string[] = [];
    let last = -1;
    play(w, (x) => {
      const b = x.run!.beat;
      if (b !== last && S6.beats[b]!.checkpoint && x.run!.checkpoint?.beat === b) {
        last = b;
        // A little into the beat, then a restore.
        for (let i = 0; i < 240; i += 1) step(x, [medicineBotInput(x, 0)]);
        if (x.run!.beat !== b) return done(x);
        const before = JSON.stringify(x.run!.journey!.s6);
        const r6 = x.run!.journey!.s6r!;
        const incidents = r6.incidents + r6.live;
        const taken = [...r6.taken];
        restoreCheckpoint(x);
        expect(x.run!.beat).toBe(b);
        expect(JSON.stringify(x.run!.journey!.s6)).toBe(before);
        expect(x.run!.journey!.s6r!.incidents).toBeGreaterThanOrEqual(incidents);
        taken.forEach((v, i) => expect((x.run!.journey!.s6r!.taken[i] ?? 0) & v).toBe(v));
        // The record the room starts from is the run's.
        if (x.m36)
          expect(JSON.stringify(packS6Record(x.m36.record).assets)).toBe(
            JSON.stringify(x.run!.journey!.s6!.assets),
          );
        restored.push(S6.beats[b]!.id);
      }
      return done(x);
    });
    expect(done(w)).toBe(true);
    expect(restored).toEqual([
      'open-crossing',
      'courier-pursuit',
      'break-hijack',
      'evacuation-line',
      'extraction-line',
      'preserve-record',
      'marshal',
    ]);
  }, 1_800_000);

  test('a carried load comes back dropped at its marker; a taken provision stays taken', () => {
    const w = world(['mountain'], { beat: beatAt('extraction-line') });
    // A Striker carries a load (the record says so) when the attempt ends.
    const s6 = w.run!.journey!.s6!;
    const rec = unpackS6Record(s6);
    rec.loads[0] = { state: 1, history: [0, 1] };
    w.run!.journey!.s6 = { ...packS6Record(rec), ...(s6.tomas ? { tomas: s6.tomas } : {}) };
    w.m36!.record = unpackS6Record(w.run!.journey!.s6!);
    // The Gel was eaten.
    const gel = WEAPONS.findIndex((x) => x.id === 'fruit-gel');
    const it = w.items.find((i) => i.def === gel)!;
    it.state = ItemState.Gone;
    step(w, [idle]);
    restoreCheckpoint(w);
    expect(w.m36!.record.loads[0]!.state).toBe(2);
    expect(w.items.some((i) => i.def === gel && i.state === ItemState.Ground)).toBe(false);
  });
});

describe('M36e grade and integrity (§22.4, §23)', () => {
  test('ranked from the live record (Continued too); Cheat-Assisted and Party Changed unranked', () => {
    const w = world(['wind']);
    play(w, done);
    expect(done(w)).toBe(true);
    // The safety cheats: Cheat-Assisted.
    let r = stageResults(w)!;
    expect(r.journey!.stage6!.integrity).toBe('cheat');
    expect(r.overall).toBe('-');
    expect(r.score).toBe(0);
    // The same record without cheats is ranked: points × 1,000 and the branch bonus.
    w.cheats = newCheatState();
    r = stageResults(w)!;
    expect(r.grades.map((g) => g.id)).toEqual([
      'combat',
      'infrastructure',
      'response',
      'discipline',
      'resilience',
    ]);
    expect(r.overall).not.toBe('-');
    expect(r.score).toBe(r.points * 1000);
    expect(r.journey!.stage6!.bonus).toBe(5000);
    expect(r.journey!.stage6!.integrity).toBe('standard');
    // A continue: Continued, ranked like every other stage (Guo 2026-12-23).
    w.run!.continuesUsed = 1;
    r = stageResults(w)!;
    expect(r.overall).not.toBe('-');
    expect(r.journey!.stage6!.integrity).toBe('continued');
    expect(r.journey!.stage6!.bonus).toBe(5000);
    w.run!.continuesUsed = 0;
    // The host confirms solo continuation: Party Changed at once; a rejoin never restores it.
    confirmSoloContinuation(w);
    rejoinAtAnchor(w);
    r = stageResults(w)!;
    expect(r.overall).toBe('-');
    expect(r.journey!.stage6!.integrity).toBe('party');
    expect(r.journey!.stage6!.leverageReversed).toBe(false);
    expect(stage6Integrity(w.run!, false)).toBe('party');
  }, 1_800_000);
});

describe('M36e the apron and the Marshal', () => {
  test('the heavy gun never leaves the apron (boundary, never carried into the next beat)', () => {
    const w = world(['mountain'], { beat: beatAt('extraction-line') });
    const crew = w.m36!.crew!;
    expect(crew.gun).not.toBe(0);
    const h = w.bodies.find((b) => b.team === 'hero')!;
    const gun = w.items.find((i) => i.id === crew.gun)!;
    gun.state = ItemState.Held;
    gun.holder = h.id;
    h.item = gun.id;
    h.x = 3550 * 65536;
    for (let i = 0; i < 60; i += 1) step(w, [{ ...idle, moveX: 1 }]);
    expect(h.x).toBeLessThanOrEqual(3600 * 65536);
  });

  test('the same stage run twice is the same world', () => {
    const a = world(['wind'], { beat: beatAt('open-crossing') });
    const b = world(['wind'], { beat: beatAt('open-crossing') });
    play(a, (x) => x.run!.beat !== beatAt('open-crossing'), 60 * 60 * 3);
    play(b, (x) => x.run!.beat !== beatAt('open-crossing'), 60 * 60 * 3);
    expect(hashWorld(a)).toBe(hashWorld(b));
  });
});

describe('M36e per-beat probes without cheats (lesson AB1)', () => {
  for (const difficulty of ['easy', 'medium'])
    for (const id of S6.beats.map((b) => b.id).filter((id) => id !== 'courier-pursuit'))
      test(`${id} at ${difficulty}`, () => {
        const start = beatAt(id);
        const w = world(['mountain'], { beat: start, cheats: false, difficulty });
        play(w, (x) => x.run!.beat !== start || done(x), 60 * 60 * 12);
        expect(w.run!.beat !== start || done(w)).toBe(true);
      }, 600_000);
});

describe('M36e cheats (§28)', () => {
  const food = (w: World, id: string) => {
    const def = WEAPONS.findIndex((x) => x.id === id);
    return w.items.filter((i) => i.def === def && i.state === ItemState.Ground).length;
  };
  const at = (beat: string, session: number) => {
    const w = createWorld(11, {
      stage: 'stage6',
      difficulty: 'medium',
      heroes: ['mountain'],
      beat: beatAt(beat),
      cheats: { hero: [0], session },
    });
    for (let i = 0; i < 90; i += 1) step(w, [idle]);
    return w;
  };

  test('FULLPANTRY copies the first ordinary provision, never the Balanced Village Meal', () => {
    expect(food(at('bridge-controls', Cheat.FULLPANTRY), 'greenhouse-wrap')).toBe(
      food(at('bridge-controls', 0), 'greenhouse-wrap') + 1,
    );
    expect(food(at('marshal', Cheat.FULLPANTRY), 'village-meal')).toBe(
      food(at('marshal', 0), 'village-meal'),
    );
  });

  test('SAFEPASSAGE is Not Applicable in This Stage', () => {
    expect(S6.notApplicable).toContain('SAFEPASSAGE');
  });
});
