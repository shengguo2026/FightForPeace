import type { Fighter, World } from '../world/types';

/**
 * M40e (Stage 8 §14, §19): what the defense reports to the stage modules. Its own module with
 * type imports only (lesson V2), so combat/defense.ts and shared/m40e.ts load it in any order.
 *
 * `answered`: a hero's Exact Block or Counter of `att`'s running action (once per action for an
 * Exact Block's reward, every successful Counter).
 */
export const defenseHooks: {
  answered: ((world: World, att: Fighter, t: Fighter) => void) | null;
} = { answered: null };
