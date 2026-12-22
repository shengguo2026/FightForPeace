import { describe, expect, test } from 'vitest';
import { HEROES, PROGRESSION } from '../src/combat/roster';
import { newTracker, stepGuided } from '../src/academy/lesson';
import { partnerInput } from '../src/academy/partner';
import { placePartner } from '../src/academy/setup';
import type { LessonDef, LessonGoal } from '../src/combat/types';
import { heroOf, step } from '../src/world/world';
import type { FrameInput } from '../src/world/types';
import { lessonWorld, offeredHeroes, runLesson } from './lessonBot';

/**
 * M35b (plan docs/superpowers/plans/2026-12-14-m35b-academy-courses-and-drills.md; review 24
 * check 3): a scripted player takes every new lesson through Guided Practice, the Independent
 * Trial and the Mastery Goal with every hero it offers, and every package goal is met by
 * playing, never by standing still in the same room.
 */
const PACKAGES = [
  'academy.core',
  'academy.two-paths',
  'academy.stage1',
  'academy.stage5',
  'academy.storm',
  'academy.reedwater',
  'academy.medicine-road',
  'academy.lin-lan',
  'academy.acquisition',
];
const NEW_GOALS: readonly LessonGoal[] = [
  'impact',
  'fragment',
  'hazardGuard',
  'coopRedirect',
  'handoff',
  'stabilize',
  'shelter',
  'debrisRedirect',
  'evacuate',
  'restrain',
  'hookControl',
  'gateInterrupt',
  'barrierClear',
  'caseRecover',
  'repairGuard',
  'safeDismount',
];
const routes = PROGRESSION.academy.filter((r) => PACKAGES.includes(r.id));
const lessons: LessonDef[] = routes.flatMap((r) => [...r.lessons]);
const STORE_TECHNIQUES = PROGRESSION.store.filter(
  (s) => s.group === 'technique' && s.hero && s.action,
);
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

describe('M35b lessons', () => {
  test('the nine packages are there, with their lessons', () => {
    expect(routes.map((r) => r.id)).toEqual(PACKAGES);
    expect(lessons.length).toBe(33 + STORE_TECHNIQUES.length);
  });

  test.each(lessons.map((l) => [l.id, l] as const))(
    '%s: Certified and Mastered with every hero it offers',
    (_, def) => {
      for (const hero of offeredHeroes(def)) {
        const r = runLesson(def, hero);
        expect(r.certified, `${hero}: ${r.stuck}`).toBe(true);
        if (def.mastery) expect(r.mastered, `${hero}: ${r.stuck}`).toBe(true);
      }
    },
    120_000,
  );

  test('every new goal is practised somewhere', () => {
    const used = new Set(lessons.flatMap((l) => [...l.guided]));
    for (const g of NEW_GOALS) expect(used.has(g), g).toBe(true);
  });

  const withNew = lessons.filter((l) => l.guided.some((g) => NEW_GOALS.includes(g)));
  test.each(withNew.map((l) => [l.id, l] as const))(
    '%s: standing still for a minute meets none of its package goals',
    (_, def) => {
      const hero = offeredHeroes(def)[0]!;
      const w = lessonWorld(def, hero);
      const t = newTracker(w, 0);
      let joined = false;
      for (let f = 0; f < 3600; f += 1) {
        step(w, def.partner ? [IDLE, IDLE] : [IDLE]);
        joined = placePartner(w, def, joined);
        stepGuided(w, 0, t, def.guided, def.recipe, def.technique ?? null);
      }
      const own = [...def.guided, ...def.trial.goals, ...(def.mastery?.goals ?? [])];
      const met = t.met.filter((g) => NEW_GOALS.includes(g) && own.includes(g));
      expect(met, def.id).toEqual([]);
    },
    60_000,
  );

  test('the demonstration partner joins on the second seat and moves on its own', () => {
    const def = lessons.find((l) => l.id === 'academy.two-paths.protect-partner')!;
    const w = lessonWorld(def, 'mountain');
    let joined = false;
    const start = { x: 0 };
    for (let f = 0; f < 300; f += 1) {
      step(w, [IDLE, partnerInput(w, 1)]);
      joined = placePartner(w, def, joined);
      if (f === 0) start.x = heroOf(w, 1)!.x;
    }
    const p = heroOf(w, 1)!;
    expect(HEROES[p.hero]!.id).toBe('river'); // the River Scout beside the Mountain Guardian
    expect(p.x).not.toBe(start.x);
  });
});
