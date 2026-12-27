import { describe, expect, test } from 'vitest';
import { newPilot, pilotInput, stepsFromIds } from '../src/academy/pilot';
import { DEPTH_GOAL, newTracker, stepGuided } from '../src/academy/lesson';
import { weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { METER } from '../src/combat/meter';
import { HEROES, PROGRESSION } from '../src/combat/roster';
import type { LessonGoal } from '../src/combat/types';
import { ActionBit } from '../src/input/bits';
import { fx } from '../src/math/fixed';
import { RULES_VERSION } from '../src/replay';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { dummyOf } from './bot';
import { idle, inp, press, repeat } from './helpers';

/**
 * M35a Academy frame (plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md, decision
 * 5; review 24 check 3): each new core goal is met in the yard by a scripted input, never by
 * idling (lesson Q1); the lesson data keeps every 0.33.2 lesson id.
 */
const MOUNTAIN = HEROES[0]!;

/** The yard: one dummy right in front of the hero (counter-hit for trip openers). */
function yard(counterHit = false, options: Parameters<typeof createWorld>[1] = {}): World {
  const w = createWorld(5, { dummies: 1, counterHit, heroes: ['mountain'], ...options });
  const h = heroOf(w, 0)!;
  const d = dummyOf(w);
  h.x = d.x - fx(80);
  h.z = d.z;
  h.facing = 1;
  return w;
}

/** Steps `frames` and returns the goals the tracker met (one goal asked: never completes). */
function play(
  w: World,
  frames: readonly FrameInput[] | ((w: World) => FrameInput),
  goal: LessonGoal,
  n = 0,
  technique: string | null = null,
): LessonGoal[] {
  const t = newTracker(w, 0);
  const list = typeof frames === 'function' ? null : frames;
  const count = list ? list.length : n;
  for (let i = 0; i < count; i += 1) {
    step(w, [list ? list[i]! : (frames as (w: World) => FrameInput)(w)]);
    stepGuided(w, 0, t, [goal], null, technique);
  }
  return t.met;
}

/** Plays action ids (with "jump" chase steps) on the hero through the demonstration pilot. */
function pilot(ids: string[]): (w: World) => FrameInput {
  const steps = stepsFromIds(MOUNTAIN.actions, ids);
  const st = newPilot();
  return (w) => pilotInput(w, 0, steps, st);
}

describe('M35a core goals: met by input, never by idling', () => {
  test('rules m36b (M35b, M35c, M36a and M36b bumped them after M35a)', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
  });

  test('idling meets none of the nine new goals', () => {
    const goals: LessonGoal[] = [
      'depth',
      'pickup',
      'eat',
      'aerial',
      'low',
      'ground',
      'throw',
      'weaponHit',
      'technique',
    ];
    const w = yard(false, { armory: true });
    const t = newTracker(w, 0);
    for (let i = 0; i < 600; i += 1) {
      step(w, [idle]);
      stepGuided(w, 0, t, goals, null, 'rivergate-oath');
    }
    expect(t.met).toEqual([]);
  });

  test('depth: walking into the depth lanes', () => {
    const w = yard();
    expect(play(w, repeat(inp({ moveZ: 1 }), 90), 'depth')).toContain('depth');
    expect(Math.abs(heroOf(w, 0)!.z - dummyOf(w).z)).toBeGreaterThanOrEqual(DEPTH_GOAL);
  });

  test('pickup: Interact beside a weapon on the floor', () => {
    const w = yard();
    const h = heroOf(w, 0)!;
    h.x -= fx(300); // out of the partner's grab reach
    spawnItem(w, weaponIndex('workstaff'), h.x, h.z);
    expect(play(w, [press('Interact'), ...repeat(idle, 10)], 'pickup')).toContain('pickup');
    expect(h.item).not.toBe(0);
  });

  test('eat: a provision held and eaten (Interact + Up)', () => {
    const w = yard();
    const h = heroOf(w, 0)!;
    h.x -= fx(300);
    h.health = 100;
    claim(w, h, spawnItem(w, weaponIndex('camp-meal'), h.x, h.z));
    const met = play(
      w,
      [inp({ pressed: ActionBit.Interact, moveZ: -1 }), ...repeat(idle, 10)],
      'eat',
    );
    expect(met).toContain('eat');
    expect(h.health).toBeGreaterThan(100);
  });

  test('throw: grab with Interact, throw with Interact', () => {
    const w = yard();
    let i = 0;
    const met = play(
      w,
      (x) => {
        i += 1;
        const h = heroOf(x, 0)!;
        return i === 1 || (h.state === MoveState.Grabbing && i % 4 === 0)
          ? press('Interact')
          : idle;
      },
      'throw',
      80,
    );
    expect(met).toContain('throw');
  });

  test('aerial: the aerial conversion lands its air attack', () => {
    const r = MOUNTAIN.recipes.find((x) => x.id === 'aerial-conversion')!;
    const w = yard();
    const st = newPilot();
    expect(play(w, (x) => pilotInput(x, 0, r.steps, st), 'aerial', 300)).toContain('aerial');
  });

  test('low and ground: the trip, then the hit on the downed partner', () => {
    const r = MOUNTAIN.recipes.find((x) => x.id === 'low-to-ground')!;
    for (const goal of ['low', 'ground'] as const) {
      const w = yard(true);
      heroOf(w, 0)!.x -= fx(120);
      const st = newPilot();
      expect(
        play(w, (x) => pilotInput(x, 0, r.steps, st), goal, 400),
        goal,
      ).toContain(goal);
    }
  });

  test('weaponHit: a held weapon wears on contact', () => {
    const w = yard();
    const h = heroOf(w, 0)!;
    claim(w, h, spawnItem(w, weaponIndex('workstaff'), h.x, h.z));
    let i = 0;
    const met = play(w, () => ((i += 1) % 12 === 1 ? press('Attack') : idle), 'weaponHit', 240);
    expect(met).toContain('weaponHit');
  });

  test('technique: the named move lands; another special does not count', () => {
    const route = ['masons-touch', 'brace-elbow', 'gatepost-hammer', 'rivergate-oath'];
    const run = (technique: string) => {
      const w = yard();
      heroOf(w, 0)!.meter = METER.max;
      return play(w, pilot(route), 'technique', 300, technique);
    };
    expect(run('rivergate-oath')).toContain('technique');
    expect(run('not-this-move')).not.toContain('technique');
  });

  test('lesson goals read the world and never change it', () => {
    const a = yard(false, { armory: true });
    const b = yard(false, { armory: true });
    const t = newTracker(a, 0);
    const input = pilot(['masons-touch', 'brace-elbow', 'gatepost-hammer']);
    for (let i = 0; i < 200; i += 1) {
      const f = input(a);
      step(a, [f]);
      step(b, [f]);
      stepGuided(a, 0, t, ['depth', 'weaponHit', 'technique'], null, 'rivergate-oath');
    }
    expect(hashWorld(a)).toBe(hashWorld(b));
  });
});

describe('M35a lesson data (review 24 check 2)', () => {
  // Every lesson id before M35a, in package order: no id moves (reading a).
  const IDS_BEFORE = [
    'academy.first-steps.move',
    'academy.first-steps.chain',
    'academy.first-steps.guard',
    'academy.first-steps.resources',
    'academy.stage2.wind',
    'academy.stage2.fire',
    'academy.stage2.handoff',
    'academy.stage2.accord',
    'academy.stage2.mounted',
    'academy.stage2.revolver',
    'academy.stage2.grenade',
    'academy.stage2.support-gun',
    'academy.stage2.preservation',
    'academy.stage2.containers',
    'academy.stage2.signal',
    'academy.stage2.saboteur',
    'academy.stage3.mounted',
    'academy.stage3.rescue',
    'academy.stage3.stalker',
    'academy.stage3.hookstaff',
    'academy.stage3.winch',
    'academy.stage4.convoy-interruption',
    'academy.stage4.road-control',
    'academy.stage4.break-the-hold',
    'academy.kael-matchup.pursuit',
    'academy.kael-matchup.chain',
    'academy.kael-matchup.resolve',
  ];

  test('every lesson id is unchanged and every lesson has one of the seven courses', () => {
    const all = PROGRESSION.academy.flatMap((r) => r.lessons);
    // M35b adds packages; the M35a lessons keep their ids and their order.
    expect(all.map((l) => l.id).filter((id) => IDS_BEFORE.includes(id))).toEqual(IDS_BEFORE);
    const courses = new Set([
      'orientation',
      'foundations',
      'defense',
      'conversion',
      'resources',
      'specialization',
      'mastery',
    ]);
    for (const l of all) expect(courses.has(l.course), l.id).toBe(true);
  });

  test('the four mount and weapon lessons are retagged Resources', () => {
    const course = (id: string) =>
      PROGRESSION.academy.flatMap((r) => r.lessons).find((l) => l.id === id)?.course;
    for (const id of [
      'academy.stage2.mounted',
      'academy.stage2.revolver',
      'academy.stage3.mounted',
      'academy.stage4.road-control',
    ])
      expect(course(id), id).toBe('resources');
  });

  test('lessons without a drill stand in the yard; every M35a package pays Credits', () => {
    // M35b adds the mission drill packages (no Credits) and the mill lesson.
    const before = PROGRESSION.academy.filter((r) =>
      r.lessons.some((l) => IDS_BEFORE.includes(l.id)),
    );
    for (const r of before) {
      expect(r.credits, r.id).toBe(true);
      expect(r.guestOnly, r.id).toBe(false);
      for (const l of r.lessons) expect(l.place, l.id).toBe(l.drill ? null : 'yard');
    }
  });
});
