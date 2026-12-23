/**
 * M36e: Stage 6's route record beside the run record (`RunJourney.s6r`): new, copy, the
 * continue's merge and the hash bytes. Kept apart from the stage module so the world encoder
 * imports it without a cycle.
 */
import type { RunS6Route } from '../world/types';

export function newS6Route(): RunS6Route {
  return {
    escorts: -1,
    bikes: [],
    incidents: 0,
    live: 0,
    waits: 0,
    reroutes: 0,
    branchFrames: 0,
    leaving: 0,
    taken: [],
    party: -1,
    rejoin: -1,
    solo: 0,
    coop: 0,
  };
}

export function copyS6Route(r: RunS6Route): RunS6Route {
  return { ...r, bikes: r.bikes.map((b) => ({ ...b })), taken: [...r.taken] };
}

/**
 * A continue's merge (§22.2): nothing reverses. The incidents of the attempt stay counted, a
 * placement taken stays taken, the escorts and bikes stay as the ride left them.
 */
export function mergeS6Route(_back: RunS6Route, now: RunS6Route): RunS6Route {
  const r = copyS6Route(now);
  r.incidents += r.live;
  r.live = 0;
  r.leaving = 0;
  return r;
}

/** The route record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeS6Route(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunS6Route,
): void {
  w.u8(0x6e);
  for (const v of [r.escorts, r.incidents, r.live, r.waits, r.reroutes, r.branchFrames])
    w.i32(v);
  for (const v of [r.leaving, r.party, r.rejoin, r.solo, r.coop]) w.i32(v);
  w.u32(r.bikes.length);
  for (const b of r.bikes) {
    w.u8(b.available ? 1 : 0);
    w.i32(b.stability);
    w.i32(b.parkedAt);
  }
  w.u32(r.taken.length);
  for (const v of r.taken) w.i32(v);
}
