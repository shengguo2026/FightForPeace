/**
 * M40f: Stage 8's route record beside the Intervention record (`RunJourney.pkr`, the M40a
 * `PkRecord` in `RunJourney.pk`): new, copy, the continue's merge and the hash bytes. Kept apart
 * from the stage module so the world encoder imports it without a cycle.
 */
import { type PkRecord, copyPkRecord } from '../objectives/intervention';
import { encodePkRecord } from '../shared/m40state';
import type { ByteWriter } from '../state/encode';
import type { RunPkRoute } from '../world/types';

export function newPkRoute(): RunPkRoute {
  return {
    branchFrames: 0,
    counted: [],
    custody: [],
    fled: [],
    entry: [0, 0],
    combo: 0,
    preBoss: null,
    party: -1,
    rejoin: -1,
    solo: 0,
    coop: 0,
  };
}

export function copyPkRoute(r: RunPkRoute): RunPkRoute {
  return {
    ...r,
    counted: [...r.counted],
    custody: [...r.custody],
    fled: [...r.fled],
    entry: [r.entry[0], r.entry[1]],
    preBoss: r.preBoss ? copyPkRecord(r.preBoss) : null,
  };
}

/**
 * A continue's merge: nothing reverses. A property cluster written stays written, each beat's
 * Compact counts keep their highest attempt (a member who fled stays fled, a re-fought room never
 * counts twice), and the branch time stays.
 */
export function mergePkRoute(_back: RunPkRoute, now: RunPkRoute): RunPkRoute {
  return copyPkRoute(now);
}

/**
 * A continue's merge of the record (spec §17): nothing improves, rerolls, replenishes or reopens,
 * so the record is the latest one. The one exception is Rhea's room (`rhea`): there is no mid-Rhea
 * checkpoint, so her fight restarts Phase 1 from the exact Command Complex Contained anchor, the
 * attempt's wearable breaks, answers, disarm and Wenshou's boss allocation included.
 */
export function mergePkRecord(back: PkRecord, now: PkRecord, rhea: boolean): PkRecord {
  return copyPkRecord(rhea ? back : now);
}

/** The route record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodePkRoute(w: ByteWriter, r: RunPkRoute): void {
  w.u8(0xd1);
  for (const v of [
    r.branchFrames,
    r.entry[0],
    r.entry[1],
    r.combo,
    r.party,
    r.rejoin,
    r.solo,
    r.coop,
  ])
    w.i32(v);
  for (const list of [r.counted, r.custody, r.fled]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.u8(r.preBoss ? 1 : 0);
  if (r.preBoss) encodePkRecord(w, r.preBoss);
}

/** The run's Intervention record (absent: nothing written). */
export function encodePkRun(w: ByteWriter, r: PkRecord): void {
  w.u8(0xd0);
  encodePkRecord(w, r);
}
