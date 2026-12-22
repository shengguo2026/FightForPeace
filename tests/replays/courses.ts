import { type FrameInput, type LessonDef, type World, heroOf, step, hashWorld } from '@ffp/sim';
import { newTracker, stepGuided, stepPhase } from '../../packages/sim/src/academy/lesson';
import { partnerInput } from '../../packages/sim/src/academy/partner';
import { placePartner } from '../../packages/sim/src/academy/setup';
import { METER } from '../../packages/sim/src/combat/meter';
import { allLessons, lessonBotInput, lessonWorld, newBot } from '../../packages/sim/test/lessonBot';

/**
 * M35c golden replay `academy-courses` (review 23 AC-20, plan decision 2): the M35b lesson
 * bot over a fixed set of lessons, one from each kind of room the Academy builds (the
 * training yard, the working mill, a partner lesson, a mission drill room, a guest lesson
 * and an Acquisition Challenge). A lesson world is not a plain `createWorld` (the Academy
 * places the hero, the partner and the meter after it), so each lesson phase is replayed
 * through `lessonWorld` and the runner's per-frame steps (partner seat, meter refill), and the
 * hash folds every phase's final world hash in order.
 */
export const COURSE_SET: readonly [lesson: string, hero: string][] = [
  ['academy.core.grab-throw', 'mountain'],
  ['academy.two-paths.protect-partner', 'river'],
  ['academy.stage1.mill', 'wind'],
  ['academy.stage5.measured-hand', 'young-sheng-guo'],
  ['academy.reedwater.restraint', 'fire'],
  ['academy.medicine-road.snatch', 'river'],
  ['academy.lin-lan.circle-restrain', 'lin-lan'],
];

export interface CoursePhase {
  lesson: string;
  hero: string;
  phase: 'guided' | 'trial';
  seed: number;
  frames: FrameInput[][];
  hash: number;
}

function lessonDef(id: string): LessonDef {
  const def = allLessons().find((l) => l.id === id);
  if (!def) throw new Error(`no lesson ${id}`);
  return def;
}

/** The runner's own steps after the simulation step: the partner's seat and the meter. */
function after(w: World, def: LessonDef, joined: boolean): boolean {
  const j = placePartner(w, def, joined);
  if (def.meter > 0)
    for (const s of [0, 1]) {
      const x = heroOf(w, s);
      if (x && x.action < 0 && x.meter < METER.max) x.meter = METER.max;
    }
  return j;
}

/** Plays one recorded phase and returns its world's hash. */
export function playCoursePhase(p: Omit<CoursePhase, 'hash'>): number {
  const def = lessonDef(p.lesson);
  const w = lessonWorld(def, p.hero, p.seed);
  let joined = false;
  for (const f of p.frames) {
    step(w, f);
    joined = after(w, def, joined);
  }
  return hashWorld(w);
}

/** Folds the phase hashes (FNV-1a over their 32-bit values). */
export function courseHash(hashes: readonly number[]): number {
  let h = 0x811c9dc5;
  for (const x of hashes)
    for (let i = 0; i < 4; i += 1) {
      h ^= (x >>> (i * 8)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h >>> 0;
}

/** Records the guided phase and the Independent Trial of every lesson in the set. */
export function recordCourses(budget = 7200): CoursePhase[] {
  const out: CoursePhase[] = [];
  for (const [id, hero] of COURSE_SET) {
    const def = lessonDef(id);
    for (const [phase, seed] of [
      ['guided', 7],
      ['trial', 8],
    ] as const) {
      const w = lessonWorld(def, hero, seed);
      const t = newTracker(w, 0);
      const bot = newBot();
      const frames: FrameInput[][] = [];
      let joined = false;
      let done = false;
      for (let f = 0; f < budget && !done; f += 1) {
        const goals = phase === 'trial' ? def.trial.goals : def.guided;
        const open = goals.filter((g) => !t.met.includes(g));
        const inputs = [lessonBotInput(w, def, open, bot)];
        if (def.partner) inputs.push(partnerInput(w, 1));
        frames.push(inputs);
        step(w, inputs);
        joined = after(w, def, joined);
        if (heroOf(w, 0)?.ko) throw new Error(`${id} (${hero}, ${phase}): the hero went down`);
        done =
          phase === 'guided'
            ? stepGuided(w, 0, t, def.guided, def.recipe, def.technique ?? null)
            : stepPhase(w, 0, t, def.trial, def.recipe, def.technique ?? null) === 'complete';
      }
      if (!done) throw new Error(`${id} (${hero}, ${phase}): not finished in ${budget} frames`);
      out.push({ lesson: id, hero, phase, seed, frames, hash: hashWorld(w) });
    }
  }
  return out;
}
