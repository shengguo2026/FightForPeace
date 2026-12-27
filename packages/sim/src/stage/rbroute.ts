/**
 * M38d: *The Road Between*'s route record beside the Chronicle record (`RunJourney.rbr`, the
 * M38a `RbRecord` in `RunJourney.rb`): new, copy, the continue's merge and the hash bytes. Kept
 * apart from the Chronicle module so the world encoder imports it without a cycle.
 */
import type { RbRecord } from '../objectives/rbledger';
import type { RunRbRoute } from '../world/types';

type Writer = { u8(v: number): void; u32(v: number): void; i32(v: number): void };

export function newRbRoute(): RunRbRoute {
  return {
    branchFrames: 0,
    counted: [],
    custody: [],
    fled: [],
    entry: [0, 0],
    highlights: [],
    party: -1,
    rejoin: -1,
    solo: 0,
    coop: 0,
  };
}

export function copyRbRoute(r: RunRbRoute): RunRbRoute {
  return {
    ...r,
    counted: [...r.counted],
    custody: [...r.custody],
    fled: [...r.fled],
    entry: [r.entry[0], r.entry[1]],
    highlights: r.highlights.map((h) => ({ ...h })),
  };
}

/**
 * A continue's merge: nothing reverses. A property cluster written stays written, each beat's
 * racket counts keep their highest attempt (a member who fled stays fled, a re-fought room never
 * counts twice), the Highlights and the time stay.
 */
export function mergeRbRoute(_back: RunRbRoute, now: RunRbRoute): RunRbRoute {
  return copyRbRoute(now);
}

/** The route record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeRbRoute(w: Writer, r: RunRbRoute): void {
  w.u8(0x8d);
  for (const v of [r.branchFrames, r.party, r.rejoin, r.solo, r.coop, r.entry[0], r.entry[1]])
    w.i32(v);
  for (const list of [r.counted, r.custody, r.fled]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.u32(r.highlights.length);
  for (const h of r.highlights) for (const v of [h.family, h.beat, h.frame]) w.i32(v);
}

/** The Chronicle record's bytes (absent: nothing written). */
export function encodeRbRecord(w: Writer, r: RbRecord): void {
  w.u8(0x8c);
  w.u8(r.truck);
  w.u32(r.crates.length);
  for (const c of r.crates) {
    w.u8(c.state);
    w.u8(c.condition);
  }
  w.u32(r.travellers.length);
  for (const g of r.travellers) w.u8((g.stumbled ? 1 : 0) | (g.left ? 2 : 0));
  w.i32(r.custody);
  w.i32(r.fled);
  w.u8(r.disarm);
  w.u8((r.captured ? 1 : 0) | (r.delivered ? 2 : 0) | (r.branch ? 4 : 0));
  w.u32(r.property.length);
  for (const p of r.property) w.i32(p);
}
