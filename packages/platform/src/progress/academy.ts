import { HEROES, PROGRESSION, heroOffered, type AcademyRouteDef, type LessonDef } from '@ffp/sim';
import type { GuestFacts } from '@ffp/sim';
import type { Profile } from '../save/schema';
import { practiceHeroes, stageCompleted, stageOpen } from './campaign';
import { missionPackage, missionState, unlockedGuests } from './missions';

/**
 * M35a Academy frame (plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md, decisions
 * 1, 3, 4 and 8; review 23 AC-1, AC-5, AC-6, AC-9; review 24 checks 2, 4, 5 and 7).
 *
 * Reading a of review 24: the routes of `progression.yaml` stay the storage and unlock unit
 * (a route is a package: its gate, its tag); the Academy screen is built from each lesson's
 * `course`, so no lesson id moves and no profile needs a migration. Pure functions of the
 * data and a profile; the shell decides what is open.
 */

/** The seven courses of spec §8.1, in screen order (review 23 §4). */
export const COURSES = [
  'orientation',
  'foundations',
  'defense',
  'conversion',
  'resources',
  'specialization',
  'mastery',
] as const;
export type CourseId = (typeof COURSES)[number];

/** A lesson in a course section, with the package (route) it belongs to. */
export interface CourseLesson {
  lesson: LessonDef;
  route: AcademyRouteDef;
}

export interface CourseSection {
  course: CourseId;
  lessons: CourseLesson[];
}

/**
 * The seven course sections (always seven, in spec order). Inside a section the lessons
 * follow package order, then their order in the package; `open` says which packages are
 * shown (a closed package's lessons are left out).
 */
export function academyCourses(
  routes: readonly AcademyRouteDef[],
  open: (route: AcademyRouteDef) => boolean = () => true,
): CourseSection[] {
  return COURSES.map((course) => ({
    course,
    lessons: routes
      .filter(open)
      .flatMap((route) =>
        route.lessons.filter((l) => l.course === course).map((lesson) => ({ lesson, route })),
      ),
  }));
}

/** The package (route) a lesson is stored in. */
export function routeOfLesson(
  lessonId: string,
  routes: readonly AcademyRouteDef[] = PROGRESSION.academy,
): AcademyRouteDef | undefined {
  return routes.find((r) => r.lessons.some((l) => l.id === lessonId));
}

/**
 * The short tag of a package on the course screen (`First Steps`, `Stage 2`, …): the last
 * part of the route id, which names its string `academy.package.<tag>`.
 */
export function packageTag(route: AcademyRouteDef): string {
  return route.id.replace(/^academy\./, '');
}

/**
 * M35b (plan decision 1): whether a package is open on a profile, read from its `opens`
 * data: from the start, a stage reached (`stage`) or cleared (`complete`), a mission package
 * open (its gate met), or a guest hero unlocked. No profile: only the start packages.
 */
export function packageOpen(p: Profile | null | undefined, route: AcademyRouteDef): boolean {
  const opens = route.opens ?? 'start';
  if (opens === 'start') return true;
  if (!p) return false;
  if ('stage' in opens) return stageOpen(p, opens.stage);
  if ('complete' in opens) return stageCompleted(p, opens.complete);
  if ('mission' in opens) {
    const m = missionPackage(opens.mission);
    return !!m && missionState(p, m) === 'open';
  }
  // M37d: after the mission's first clear (any valid clear, Cheat-Assisted included).
  if ('cleared' in opens) return (p.progress.progress[`clears:${opens.cleared}`] ?? []).length > 0;
  return unlockedGuests(p).includes(opens.hero);
}

/** AC-6: whether a package pays Credits for Certified and Mastered (mission drills do not). */
export function paysCredits(route: AcademyRouteDef | undefined): boolean {
  return route?.credits !== false;
}

/**
 * Plan decision 8 (AC-9 spoiler rule): the story a stage tells is revealed once it was
 * completed on the profile (any clear, Cheat-Assisted included: story is narrative). Before
 * the Stage 5 clear the Academy calls Master Liang only "the village's old teacher".
 */
export function storyRevealed(p: Profile | null | undefined, stage: string): boolean {
  return !!p && stageCompleted(p, stage);
}

/** A guest hero whose unlock fact is not on the profile yet (Lin Lan before her unlock). */
export function guestBeforeUnlock(p: Profile | null | undefined, hero: string): boolean {
  const h = HEROES.find((x) => x.id === hero);
  if (!h || h.access !== 'guest') return false;
  return !((p?.progress.progress[`heroes.${hero}.unlocked`] ?? []).length > 0);
}

/**
 * AC-5 (review 24 check 4): the heroes a lesson may be taken with. A fixed `hero` is the only
 * one; a `heroes` list is offered as it is; otherwise the lesson offers the heroes Free
 * Practice offers (`practiceHeroes`), and a `guestOnly` package adds its guest hero before
 * her unlock (Lin Lan in the Reedwater drill).
 */
export function lessonHeroes(
  p: Profile | null | undefined,
  lesson: LessonDef,
  route: AcademyRouteDef | undefined,
  base: readonly string[],
  facts: GuestFacts = {},
): string[] {
  if (lesson.hero) return [lesson.hero];
  if (lesson.heroes && lesson.heroes.length > 0) return [...lesson.heroes];
  // M38a (review 30 check 4): a package may leave heroes out (no Kael in the Kael Matchup Lab).
  const out = new Set(route?.excludeHeroes ?? []);
  const list = practiceHeroes(p ?? null, base, facts).filter((h) => !out.has(h));
  if (route?.guestOnly) {
    // The package's own guest (its route names her package: academy.reedwater -> reedwater).
    const pkg = route.id.replace(/^academy\./, '');
    for (const h of HEROES)
      if (
        h.access === 'guest' &&
        h.guest === pkg &&
        heroOffered(h, 'package', { ...facts, package: pkg }) &&
        !list.includes(h.id)
      )
        list.push(h.id);
  }
  return list;
}

/**
 * AC-5: the learning state a lesson may reach with `hero`: a guest hero before her unlock
 * earns no Mastery (Reedwater §26.2), so `mastered` is held at `certified`.
 */
export function lessonStateCap(
  p: Profile | null | undefined,
  hero: string | undefined,
): 'certified' | 'mastered' {
  return hero && guestBeforeUnlock(p, hero) ? 'certified' : 'mastered';
}
