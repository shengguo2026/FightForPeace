/**
 * M36d: the Marshal Confrontation around Brandt's fight (plan decisions 6, 8 and 9).
 *
 * - **No boss-phase checkpoint (§22.1).** The fight's checkpoint (CP7) is the world as the
 *   Marshal Confrontation begins: a defeat in any phase restores it and restarts Phase 1 with
 *   exactly the pre-boss weapons, rounds, food and Defense (nothing refilled or improved). A
 *   restore also clears the Reversal Chain (it is part of the restored boss state).
 * - **The reveal (§20).** *The Line Is Cut* plays at the Phase 3 entry once nothing hostile is
 *   under way; the simulation records the frame (`BrandtRec.reveal`) and the game holds its
 *   clock while the stills play. Tomas Rell's escape is canon: the run record stores
 *   `tomas: 'canon'` with no cause field, and the results never attribute it.
 */
import type { World } from '../world/types';
import { ChainState } from '../world/types';
import { type WorldSnapshot, restoreWorld, snapshotWorld } from '../net/snapshot';
import { brandtOf } from '../enemies/brandt';
import type { RunStage6 } from '../objectives/s6ledger';

/** CP7: the checkpoint taken as the Marshal Confrontation begins. */
export function marshalCheckpoint(world: World): WorldSnapshot {
  return snapshotWorld(world);
}

/** A defeat (or the Lab's Restore): back to CP7, Phase 1, nothing improved. */
export function restartMarshal(cp: WorldSnapshot): World {
  return restoreWorld(cp);
}

/**
 * *The Line Is Cut* is due now: the step just taken recorded it (the world's frame counts up at
 * the end of a step, so the recorded frame is the previous one).
 */
export function revealDue(world: World): boolean {
  const r = brandtOf(world);
  return !!r && r.reveal >= 0 && r.reveal === world.frame - 1;
}

/** Has the reveal been recorded (the Phase 3 entry reached it)? */
export function revealed(world: World): boolean {
  return (brandtOf(world)?.reveal ?? -1) >= 0;
}

/** The run record after the fight: Tomas's canon escape and the chain's facts. */
export function recordMarshal(rec: RunStage6, world: World): RunStage6 {
  const r = brandtOf(world);
  if (!r) return rec;
  return {
    ...rec,
    ...(r.reveal >= 0 ? { tomas: 'canon' as const } : {}),
    ...(r.chain !== ChainState.None ? { reversal: r.chain } : {}),
  };
}
