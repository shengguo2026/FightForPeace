import type { World } from '../world/types';
import type { Station } from './state';

/**
 * M36c (Stage 6 §13): the Stage 6 steps of an Interact station (`disrupt`, `ready`,
 * `activate`, `end`), set by shared/m36crew.ts. Its own module with type imports only, so
 * that robot.ts and m36crew.ts can both load it in any order (no import cycle).
 */
export const stationHooks: {
  step:
    ((world: World, st: Station, step: 'disrupt' | 'ready' | 'activate' | 'end') => void) | null;
} = { step: null };
