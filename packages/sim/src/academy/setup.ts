import { fx } from '../math/fixed';
import { weaponIndex } from '../combat/armory';
import { spawnItem } from '../combat/held';
import type { LessonDef } from '../combat/types';
import { HEROES } from '../combat/roster';
import type { World } from '../world/types';
import { heroOf, type WorldOptions } from '../world/world';

/**
 * M35b: the pieces of a lesson's world that are lesson data rather than app state, shared by
 * the Academy runner and the lesson tests (plan decisions 2 to 9).
 */

/** The yard's training partners: who attacks, at what rhythm (a `trainer` lesson). */
export function yardTrainer(def: LessonDef): WorldOptions['trainer'] {
  const attackers = def.attackers ?? (def.trainer ? 1 : 0);
  return attackers > 0
    ? { attackers, pattern: -1, interval: 70, approach: true, arm: -1 }
    : { attackers: 0 };
}

/** Training dummies in a yard lesson (two for the two-partner defense lesson). */
export function yardDummies(def: LessonDef): number {
  return (def.attackers ?? 0) >= 2 ? 2 : 1;
}

/**
 * The hero the demonstration partner plays beside `hero`: the other half of a pair (Mountain
 * and River, the twins, the two defenders), else the Mountain Guardian (the River Scout beside
 * him).
 */
export function partnerHeroFor(hero: string): string {
  const pairs: Record<string, string> = {
    mountain: 'river',
    river: 'mountain',
    wind: 'fire',
    fire: 'wind',
    'young-sheng-guo': 'liang-zhen',
    'liang-zhen': 'young-sheng-guo',
  };
  return pairs[hero] ?? 'mountain';
}

/**
 * The yard's dummy takes counter-hits when the lesson's recipe opens with a counter-trip
 * (low to ground) or asks for a low and a ground attack (the four heights).
 */
export function lessonCounterHit(def: LessonDef, hero: string): boolean {
  const goals = [...def.guided, ...def.trial.goals, ...(def.mastery?.goals ?? [])];
  if (goals.includes('ground')) return true;
  const kit = HEROES.find((h) => h.id === hero);
  return !!kit?.recipes.find((r) => r.id === def.recipe)?.counterHit;
}

/** The heroes a lesson's world starts with (the partner joins a `partner` lesson). */
export function lessonHeroList(def: LessonDef, hero: string, partner?: string): string[] {
  return def.partner ? [hero, partner ?? partnerHeroFor(hero)] : [hero];
}

/**
 * A `partner` lesson in the yard: Player 2 (or the demonstration partner) joins with the first
 * step, beside Player 1; this moves the newcomer to the training dummy's far side, facing it,
 * so the two of you surround it. Call after each step; it acts once, on the join.
 */
export function placePartner(world: World, def: LessonDef, joined: boolean): boolean {
  const p = heroOf(world, 1);
  if (joined || !p || !def.partner || def.drill || def.place === 'mill') return joined || !!p;
  const d = world.bodies.find((b) => b.team === 'enemy');
  if (d) {
    p.x = d.x + fx(140);
    p.z = d.z;
    p.facing = -1;
  }
  return true;
}

/** Provisions laid beside the hero in the pick-up lesson (eaten with Interact and Up). */
export const LESSON_PROVISIONS = ['camp-meal', 'camp-meal', 'camp-meal'] as const;

/**
 * After the lesson's world exists: lays the lesson's loaned tool in front of the hero and the
 * pick-up lesson's provisions behind it (out of the training partner's reach).
 */
export function setupLessonWorld(world: World, def: LessonDef): void {
  const h = heroOf(world, 0);
  if (!h) return;
  if (def.loan) spawnItem(world, weaponIndex(def.loan), h.x + h.facing * fx(60), h.z);
  if (!def.provisions) return;
  LESSON_PROVISIONS.forEach((w, i) =>
    spawnItem(world, weaponIndex(w), h.x - h.facing * fx(120 + 70 * i), h.z),
  );
}
