import type { Profile } from '../save/schema';
import { stageCompleted } from './campaign';

/**
 * M36a (plan decision 12; spec §24.2, §35.5): what a canonical Stage 6 clear unlocks, as data.
 * Any canonical clear counts, Cheat-Assisted and Continued included (access is never taken
 * away). M36e's results write the clear (`completeStage`); every fact here is read from it, so
 * there is no separate store to keep in step.
 *
 * - `stage7.unlocked`: Stage 7 (shown as "coming in a later update" until it exists).
 * - `mission.vanishing-survey.unlocked`: Curated Mission 3, *The Vanishing Survey* (M37).
 * - `challenge.stage6.unlocked`: the Stage 6 Chapter Challenge (M42).
 * - the two difficulty steps of normal progression, Hard→Extreme and Extreme→Ultimate: the
 *   game has no difficulty lock yet (runtime check, decision 0d), so they are recorded here as
 *   facts for the system that adds one.
 */
export interface Stage6Unlock {
  id: string;
  /** What the fact opens: a stage, a Curated Mission, a Chapter Challenge or a difficulty step. */
  kind: 'stage' | 'mission' | 'challenge' | 'difficulty';
  /** The content it opens (stage id, mission package, challenge id, or `from>to`). */
  target: string;
  /** The milestone that builds the content; until then the game says "coming in a later update". */
  builtIn: string;
}

export const STAGE6_UNLOCKS: readonly Stage6Unlock[] = [
  { id: 'stage7.unlocked', kind: 'stage', target: 'stage7', builtIn: 'M38' },
  {
    id: 'mission.vanishing-survey.unlocked',
    kind: 'mission',
    target: 'curated.vanishing-survey',
    builtIn: 'M37',
  },
  {
    id: 'challenge.stage6.unlocked',
    kind: 'challenge',
    target: 'challenge.stage6',
    builtIn: 'M42',
  },
  {
    id: 'difficulty.extreme.unlocked',
    kind: 'difficulty',
    target: 'hard>extreme',
    builtIn: 'M36e',
  },
  {
    id: 'difficulty.ultimate.unlocked',
    kind: 'difficulty',
    target: 'extreme>ultimate',
    builtIn: 'M36e',
  },
];

/** The facts a canonical Stage 6 clear unlocks (the same for every clear: access only). */
export function stage6UnlockFacts(): string[] {
  return STAGE6_UNLOCKS.map((u) => u.id);
}

/** Is the fact unlocked on this profile (Stage 6 completed at least once, any kind of run)? */
export function stage6FactUnlocked(p: Profile, fact: string): boolean {
  return STAGE6_UNLOCKS.some((u) => u.id === fact) && stageCompleted(p, 'stage6');
}
