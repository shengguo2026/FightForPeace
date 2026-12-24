/**
 * M37d: The Vanishing Survey's route record beside the Survey record (`RunJourney.vsr`): new,
 * copy, the continue's merge and the hash bytes. Kept apart from the mission module so the world
 * encoder imports it without a cycle.
 */
import type { RunVsRoute } from '../world/types';

export function newVsRoute(): RunVsRoute {
  return {
    branchFrames: 0,
    depotFrames: 0,
    counted: [],
    work: [0, 0, 0, 0, 0, 0],
    highlights: [],
    party: -1,
    rejoin: -1,
    solo: 0,
    coop: 0,
  };
}

export function copyVsRoute(r: RunVsRoute): RunVsRoute {
  return {
    ...r,
    counted: [...r.counted],
    work: [...r.work],
    highlights: r.highlights.map((h) => ({ ...h })),
  };
}

/**
 * A continue's merge (§21): nothing reverses. A property cluster written stays written (the
 * rebuilt room never counts it twice), the attribution, the Highlights and the time stay.
 */
export function mergeVsRoute(_back: RunVsRoute, now: RunVsRoute): RunVsRoute {
  return copyVsRoute(now);
}

/** The route record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeVsRoute(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunVsRoute,
): void {
  w.u8(0x7d);
  for (const v of [r.branchFrames, r.depotFrames, r.party, r.rejoin, r.solo, r.coop]) w.i32(v);
  for (const list of [r.counted, r.work]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.u32(r.highlights.length);
  for (const h of r.highlights) for (const v of [h.family, h.beat, h.frame]) w.i32(v);
}
