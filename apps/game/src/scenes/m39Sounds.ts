import { HL_KINDS, HlJob, M39Event, type M39State } from '@ffp/sim';

/** What the sounds read of a Hidden Ledger room (the M39Snapshot's state and jobs). */
export interface M39SoundView {
  state: M39State;
  jobs: ReadonlyMap<number, { kind: number; working: boolean }>;
}

/** A sound of the Hidden Ledger record (`sfx.ledger.*`, stage7sfx.ts) and its mix category. */
export type HlSound = [id: string, category: 'critical' | 'contact' | 'confirm' | 'ui'];

/** The record changes that sound (the HL_KINDS name of a Write). */
const WRITE_SOUNDS: Partial<Record<string, HlSound>> = {
  'erasure-start': ['sfx.ledger.erasure-start', 'critical'],
  'erasure-interrupt': ['sfx.ledger.erasure-stop', 'confirm'],
  'erasure-complete': ['sfx.ledger.erasure-done', 'critical'],
  stabilize: ['sfx.ledger.stabilize', 'contact'],
  secure: ['sfx.ledger.secured', 'confirm'],
  'route-authorize': ['sfx.ledger.route-restored', 'confirm'],
  'council-safe': ['sfx.ledger.handoff', 'confirm'],
  'robot-request': ['sfx.ledger.wenshou-servo', 'ui'],
  'robot-suppress': ['sfx.ledger.wenshou-suppressed', 'critical'],
  custody: ['sfx.ledger.custody', 'confirm'],
};
/** An activation's sound by its effect (HL_EFFECTS order). */
const EFFECT_SOUNDS: readonly HlSound[] = [
  ['sfx.ledger.wenshou-cover', 'confirm'],
  ['sfx.ledger.wenshou-latch', 'confirm'],
  ['sfx.ledger.wenshou-tape', 'confirm'],
];

/**
 * M39b: the sounds of one frame. A crew job starting its marked work warns once (an erasure,
 * a route tamper, the signal box); a new log entry plays its record change's sound. `seen` holds
 * the working jobs already warned (actor ids) and is updated.
 */
export function m39Sounds(m: M39SoundView, seen: Set<number>, lastLog: number): HlSound[] {
  const out: HlSound[] = [];
  for (const [id, j] of m.jobs) {
    if (!j.working || seen.has(id)) continue;
    seen.add(id);
    if (j.kind === HlJob.Erasure || j.kind === HlJob.Accelerate)
      out.push(['sfx.ledger.erasure-warn', 'critical']);
    else if (j.kind === HlJob.Route) out.push(['sfx.ledger.route-warn', 'critical']);
    else if (j.kind === HlJob.Suppress) out.push(['sfx.ledger.signal-box', 'critical']);
  }
  for (const id of seen) if (!m.jobs.get(id)?.working) seen.delete(id);
  const log = m.state.log;
  if (log.frame !== lastLog && log.kind === M39Event.Write) {
    const kind = HL_KINDS[log.a] ?? '';
    if (kind === 'robot-activate') {
      const robot = m.state.record.robot[log.b];
      const snd = robot ? EFFECT_SOUNDS[robot.effect] : undefined;
      if (snd) out.push(snd);
    } else {
      const snd = WRITE_SOUNDS[kind];
      if (snd) out.push(snd);
    }
  }
  return out;
}
