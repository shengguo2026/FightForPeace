import type { Profile } from '../save/schema';
import { stageCompleted } from './campaign';

/**
 * M39e (Stage 7 spec §17, §25; plan Results): what a canonical Stage 7 clear unlocks, as data.
 * Any canonical clear counts, Cheat-Assisted, Continued and Party Changed included (access is
 * never taken away). The results write the clear (`completeStage`); every fact here is read
 * from it, so there is no separate store to keep in step.
 *
 * - `stage8.unlocked`: Stage 8 (shown as "coming in a later update" until M40 builds it).
 * - `challenge.stage7.unlocked`: the Stage 7 Chapter Challenge (M42).
 * - `random.wayfarers.unlocked`: Soren's and Chen Yue's approved Remix and Random Operations
 *   path (M41); never their Story selection.
 * - `curated.kael.unlocked`: Kael in Curated Missions (`storyAfter: stage7`, read by the hero
 *   picker from the cleared stages).
 */
export interface Stage7Unlock {
  id: string;
  /** What the fact opens: a stage, a Chapter Challenge, a mode path or a hero's mode. */
  kind: 'stage' | 'challenge' | 'path' | 'hero';
  /** The content it opens (stage id, challenge id, path or hero). */
  target: string;
  /** The milestone that builds the content; until then the game says "coming in a later update". */
  builtIn: string;
}

export const STAGE7_UNLOCKS: readonly Stage7Unlock[] = [
  { id: 'stage8.unlocked', kind: 'stage', target: 'stage8', builtIn: 'M40' },
  {
    id: 'challenge.stage7.unlocked',
    kind: 'challenge',
    target: 'challenge.stage7',
    builtIn: 'M42',
  },
  { id: 'random.wayfarers.unlocked', kind: 'path', target: 'soren,chen-yue', builtIn: 'M41' },
  { id: 'curated.kael.unlocked', kind: 'hero', target: 'kael', builtIn: 'M39e' },
];

/** The facts a canonical Stage 7 clear unlocks (the same for every clear: access only). */
export function stage7UnlockFacts(): string[] {
  return STAGE7_UNLOCKS.map((u) => u.id);
}

/** Is the fact unlocked on this profile (Stage 7 completed at least once, any kind of run)? */
export function stage7FactUnlocked(p: Profile, fact: string): boolean {
  return STAGE7_UNLOCKS.some((u) => u.id === fact) && stageCompleted(p, 'stage7');
}

/** A fact whose content is not built yet shows "coming in a later update". */
export function stage7ComingLater(fact: string): boolean {
  const u = STAGE7_UNLOCKS.find((x) => x.id === fact);
  return !!u && u.builtIn !== 'M39e';
}
