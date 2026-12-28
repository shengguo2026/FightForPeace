/**
 * M39e: Stage 7's route record beside the Hidden Ledger record (`RunJourney.hlr`, the M39a
 * `HlRecord` in `RunJourney.hl`): new, copy, the continue's merge and the hash bytes. Kept apart
 * from the stage module so the world encoder imports it without a cycle.
 */
import { type HlRecord, copyHlRecord } from '../objectives/hlledger';
import { encodeHlRecord } from '../shared/m39state';
import type { ByteWriter } from '../state/encode';
import type { RunHlRoute } from '../world/types';

export function newHlRoute(): RunHlRoute {
  return {
    branchFrames: 0,
    debit: 0,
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

export function copyHlRoute(r: RunHlRoute): RunHlRoute {
  return {
    ...r,
    counted: [...r.counted],
    custody: [...r.custody],
    fled: [...r.fled],
    entry: [r.entry[0], r.entry[1]],
    preBoss: r.preBoss ? copyHlRecord(r.preBoss) : null,
  };
}

/**
 * A continue's merge: nothing reverses. A property cluster written stays written, each beat's
 * crew counts keep their highest attempt (a member who fled stays fled, a re-fought room never
 * counts twice), the branch time, the debit and the Archive stay.
 */
export function mergeHlRoute(_back: RunHlRoute, now: RunHlRoute): RunHlRoute {
  return copyHlRoute(now);
}

/**
 * A continue's merge of the record (spec §15): nothing improves, reopens or repeats, so the
 * record is the latest one. The one exception is Silas's room (`silas`): his fight restarts Phase
 * 1 from the exact Three Keys anchor (no mid-boss checkpoint), Wenshou's boss allocation and the
 * purge steps of the lost attempt included.
 */
export function mergeHlRecord(back: HlRecord, now: HlRecord, silas: boolean): HlRecord {
  return copyHlRecord(silas ? back : now);
}

/** The route record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeHlRoute(w: ByteWriter, r: RunHlRoute): void {
  w.u8(0xbe);
  for (const v of [
    r.branchFrames,
    r.debit,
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
  if (r.preBoss) encodeHlRecord(w, r.preBoss);
}

/** The run's Hidden Ledger record (absent: nothing written). */
export function encodeHlRun(w: ByteWriter, r: HlRecord): void {
  w.u8(0xbd);
  encodeHlRecord(w, r);
}
