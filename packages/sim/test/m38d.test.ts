/**
 * M38d · *The Road Between* Chronicle, unlocks and acceptance (plan
 * docs/superpowers/plans/2026-12-27-m38d-road-between-chronicle.md; spec §3–§10; builder review
 * 30 checks 1, 10 and 11): the stage file on the arena-beat journey, the Chronicle record as the
 * run's authority across rooms and continues, the room exits, the branch, the finale, the grade,
 * the results and the integrity classes; the acceptance sweep (the three founders solo, the
 * three pairs and the five difficulties clear the caravan, the branch and Ren Qiao's custody,
 * deterministically). The road bot plays with SAFEHEART and SOFTERBLOWS: the runs prove the
 * route, not the balance (lesson AB1).
 */
import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ARENAS } from '../src/enemies/data';
import { STAGES, enterBeat, exitOpen, stageResults } from '../src/stage/run';
import { RULES_VERSION } from '../src/replay';
import { ItemState, MoveState, RunPhase, type FrameInput, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { enter } from '../src/combat/reactions';
import {
  ROAD_BETWEEN,
  RB_CRATES,
  RbCrateState,
  RbDisarm,
  RbTruck,
  newRbRecord,
} from '../src/objectives/rbledger';
import {
  RB_BRANCH,
  RoadExitShut,
  keepsRoad,
  roadExitShut,
  roadIntegrity,
} from '../src/stage/roadbetween';
import { keepsMedicine } from '../src/stage/medicineroad';
import { rbRole } from '../src/shared/m38';
import { roadBotInput } from './roadBot';

const RB = STAGES.find((s) => s.id === 'roadbetween')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const FOUNDERS = ['kael', 'soren', 'chen-yue'];
const PAIRS = [
  ['kael', 'soren'],
  ['kael', 'chen-yue'],
  ['soren', 'chen-yue'],
];
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const beatIndex = (id: string) => RB.beats.findIndex((b) => b.id === id);

function world(heroes: string[], difficulty = 'medium', beat = 0): World {
  return createWorld(11, {
    stage: 'roadbetween',
    difficulty,
    heroes,
    beat,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
}

function play(
  heroes: string[],
  o: { difficulty?: string; branches?: boolean; until?: (w: World) => boolean } = {},
): World {
  const w = world(heroes, o.difficulty);
  for (
    let i = 0;
    i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete && !(o.until?.(w) ?? false);
    i += 1
  )
    step(
      w,
      heroes.map((_, s) => roadBotInput(w, s, { branches: o.branches ?? true })),
    );
  return w;
}

const idle = (w: World, n: number) => {
  for (let i = 0; i < n; i += 1) step(w, [IDLE]);
};

/** The results without the safety cheats (the grade's own reading of the same record). */
function clean(w: World) {
  w.cheats.marked = false;
  w.cheats.used = 0;
  w.cheats.session = 0;
  w.cheats.hero = w.cheats.hero.map(() => 0);
  return stageResults(w)!;
}

describe('M38d the Chronicle as data', () => {
  test('rules m38d; the stage file loads after The Vanishing Survey and keeps the record', () => {
    expect(RULES_VERSION).toBe('m40e');
    // M39a: the planned Stage 7 file (no arenas) loads after it.
    // M40a (lesson AQ2): by name, so the planned Stage 8 file after it never breaks it.
    const ids = STAGES.map((s) => s.id);
    expect(ids.indexOf('roadbetween')).toBe(ids.indexOf('vanishingsurvey') + 1);
    expect(keepsRoad(RB)).toBe(true);
    // The caravan keeps its own record, not the Medicine Road's (builder review 30 check 1).
    expect(keepsMedicine(RB)).toBe(false);
    for (const s of STAGES) if (s.id !== 'roadbetween') expect(keepsRoad(s)).toBe(false);
    // Three links, six encounters, the branch and Ren Qiao (spec §4).
    expect(RB.beats.map((b) => b.id)).toEqual([
      'fee-at-dawn',
      'scattered-crates',
      'rockfall-detour',
      'old-arch-bridge',
      'returned-fees',
      'shelter-ambush',
      'lantern-post',
      'pass-gate',
    ]);
    expect(RB.beats.map((b) => b.segment)).toEqual([1, 2, 2, 2, 2, 3, 3, 3]);
    expect(RB.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([RB_BRANCH]);
    // Three checkpoints on the mandatory route (the branch takes its link's anchor too).
    expect(RB.beats.filter((b) => b.checkpoint && !b.branch).map((b) => b.id)).toEqual([
      'scattered-crates',
      'shelter-ambush',
      'pass-gate',
    ]);
    expect(RB.beats[RB.beats.length - 1]!.evidence).toBeTruthy();
    expect(RB.roster).toEqual(FOUNDERS);
    // Only the Lantern Post is the depot (lesson AT2: no other room delivers).
    const depots = RB.beats.filter((b) => ARENAS[b.arena]!.road?.depot && ARENAS[b.arena]!.convoy);
    expect(depots.map((b) => b.id)).toEqual(['lantern-post']);
    // Every convoy room carries all five crates.
    for (const b of RB.beats) {
      const c = ARENAS[b.arena]!.convoy;
      if (c) expect(c.cases).toEqual(RB_CRATES);
    }
    expect(RB.timePar).toEqual(ROAD_BETWEEN.grade.timePar);
  });

  test('a fresh run keeps the record and the route facts; other stages keep neither', () => {
    const w = world(['kael']);
    expect(w.run!.journey!.rb).toEqual(newRbRecord());
    expect(w.run!.journey!.rbr).toBeDefined();
    const vs = createWorld(11, { stage: 'vanishingsurvey', heroes: ['mountain'] });
    expect(vs.run!.journey!.rb).toBeUndefined();
    expect(vs.run!.journey!.rbr).toBeUndefined();
  });
});

describe('M38d room exits and the record across rooms', () => {
  test('the exit holds while a crate is off the truck, and says why (lesson AP5)', () => {
    const w = world(['kael'], 'medium', beatIndex('scattered-crates'));
    idle(w, 4);
    w.m38!.record.crates[0]!.state = RbCrateState.Dropped;
    expect(roadExitShut(w)).toBe(RoadExitShut.Crate);
    expect(exitOpen(w)).toBe(false);
    w.m38!.record.crates[0]!.state = RbCrateState.OnTruck;
    // The truck has not driven its leg yet.
    expect(roadExitShut(w)).toBe(RoadExitShut.Truck);
  });

  test('rocks across the road hold the exit until they are cleared', () => {
    const w = world(['kael'], 'medium', beatIndex('rockfall-detour'));
    idle(w, 4);
    expect(roadExitShut(w)).toBe(RoadExitShut.Rocks);
  });

  test('the record decides the room: the truck keeps its condition, a Lost crate is gone', () => {
    const w = world(['kael'], 'medium', beatIndex('fee-at-dawn'));
    idle(w, 2);
    const j = w.run!.journey!;
    j.rb!.truck = RbTruck.Worn;
    j.rb!.crates[2]!.state = RbCrateState.Lost;
    j.rb!.crates[3]!.state = RbCrateState.Carried;
    j.rb!.travellers[1]!.left = true;
    enterBeat(w, beatIndex('scattered-crates'), false);
    expect(w.m38!.record.truck).toBe(RbTruck.Worn);
    // The Lost crate is not on the road; the one a defeat left off the bed waits at the node.
    const item = (ledger: number) =>
      w.items.find((i) => i.id === w.m34!.cases.find((k) => k.ledger === ledger)!.item)!;
    expect(item(2).state).toBe(ItemState.Gone);
    expect(w.m38!.record.crates[3]!.state).toBe(RbCrateState.Dropped);
    expect(w.m34!.cases.find((k) => k.ledger === 3)!.racked).toBe(false);
    expect(roadExitShut(w)).toBe(RoadExitShut.Crate);
    // A group left behind stays behind.
    expect(w.m38!.travellers[1]).toBeNull();
    expect(w.m38!.travellers[0]).not.toBeNull();
  });

  test('the whole route carries the record from room to room and through a snapshot', () => {
    const w = play(['kael'], { until: (x) => RB.beats[x.run!.beat]!.id === 'rockfall-detour' });
    const r = w.run!.journey!.rb!;
    // The racket of the first two rooms counted once each (custody or fled).
    expect(r.custody + r.fled).toBeGreaterThan(0);
    expect(
      r.crates.every((c) => c.state === RbCrateState.OnTruck || c.state === RbCrateState.Lost),
    ).toBe(true);
    const snap = snapshotWorld(w);
    const back = restoreWorld(snap);
    expect(hashWorld(back)).toBe(hashWorld(w));
  }, 600_000);

  test('a fleeing racket member counts as fled only at the room edge, once', () => {
    const w = world(['kael'], 'medium', beatIndex('fee-at-dawn'));
    for (let i = 0; i < 600 && !w.bodies.some((x) => rbRole(x)); i += 1)
      step(w, [{ ...IDLE, moveX: 1 }]);
    const b = w.bodies.find((x) => rbRole(x) === 'passtout')!;
    enter(b, MoveState.Flee, 0);
    idle(w, 1);
    expect(w.m38!.record.fled).toBe(0);
    b.x = w.bounds.maxX - 10 * 256;
    idle(w, 2);
    expect(w.run!.journey!.rb!.fled).toBe(1);
    expect(w.run!.journey!.rbr!.fled[w.run!.beat]).toBe(1);
  });
});

describe('M38d the whole Chronicle (bot, safety cheats)', () => {
  test('solo Kael: the caravan delivered, the branch, Ren Qiao in custody, deterministic', () => {
    const w = play(['kael']);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    const v = r.journey!.road!;
    expect(v.valid).toBe(true);
    expect(v.delivered).toBe(true);
    expect(v.captured).toBe(true);
    expect(v.disarm).not.toBe('none');
    expect(v.branch).toBe(true);
    expect(v.crates.every((c) => c.state === 'delivered' || c.state === 'lost')).toBe(true);
    expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(1);
    expect(v.inserts[0]).toBe('i01');
    expect(v.inserts).toContain('i03');
    // Cheat-Assisted (the safety cheats): canon and records, no rank, no score, no awards.
    expect(v.integrity).toBe('cheat');
    expect(r.overall).toBe('-');
    expect(r.score).toBe(0);
    expect(v.awards.eligible).toBe(false);
    expect(hashWorld(play(['kael']))).toBe(hashWorld(w));
    // The same record without the cheats is ranked, with the branch points after the rank.
    const g = clean(w);
    expect(g.overall).not.toBe('-');
    expect(g.grades.map((x) => x.id)).toEqual(['caravan', 'travellers', 'conduct', 'efficiency']);
    expect(g.journey!.road!.integrity).toBe('standard');
    expect(g.journey!.road!.branchPoints).toBe(ROAD_BETWEEN.grade.branchPoints);
    expect(g.score).toBe((g.points + g.journey!.road!.branchPoints) * 1000);
    expect(g.journey!.road!.awards.returnedFees).toBe(true);
  }, 600_000);

  test('declining the branch leaves its bit unwritten and no I03 insert', () => {
    const w = play(['soren'], { branches: false });
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const v = clean(w).journey!.road!;
    expect(v.branch).toBe(false);
    expect(v.inserts).not.toContain('i03');
    expect(v.branchPoints).toBe(0);
  }, 600_000);

  test('integrity: Party Changed, then cheats, then a continue, else standard', () => {
    const w = world(['kael']);
    const run = w.run!;
    expect(roadIntegrity(run, false)).toBe('standard');
    run.continuesUsed = 1;
    expect(roadIntegrity(run, false)).toBe('continued');
    expect(roadIntegrity(run, true)).toBe('cheat');
    run.journey!.rbr!.party = 3;
    expect(roadIntegrity(run, true)).toBe('party');
  });

  test('an invalid clear (Ren Qiao not in custody) has no grade', () => {
    const w = world(['kael']);
    const j = w.run!.journey!;
    j.rb!.delivered = true;
    j.rb!.disarm = RbDisarm.Warned;
    expect(clean(w).overall).toBe('-');
    j.rb!.captured = true;
    expect(clean(w).overall).not.toBe('-');
  });
});

describe('M38d acceptance: three solo founders, three pairs, five difficulties (spec §3)', () => {
  for (const heroes of [...FOUNDERS.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = play(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        const v = stageResults(w)!.journey!.road!;
        expect(v.valid).toBe(true);
        expect(v.branch).toBe(true);
        expect(v.players).toBe(heroes.length);
      },
      600_000,
    );

  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(`chen-yue at ${difficulty}`, () => {
      const w = play(['chen-yue'], { difficulty });
      expect(w.run!.phase).toBe(RunPhase.Complete);
      expect(stageResults(w)!.journey!.road!.valid).toBe(true);
    }, 600_000);
});

describe('M38d · a joining partner never gets Player 1’s hero (Guo 2026-12-27)', () => {
  test('a solo Søren start gives the partner seat another roster hero', () => {
    const w = createWorld(38, { stage: 'roadbetween', heroes: ['soren', 'mountain'] });
    expect(w.playerHero[0]).not.toBe(w.playerHero[1]);
    const idle: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
    step(w, [idle, idle]);
    const heroes = w.bodies.filter((b) => b.team === 'hero');
    expect(heroes).toHaveLength(2);
    expect(heroes[0]!.hero).not.toBe(heroes[1]!.hero);
  });
});
