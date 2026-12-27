import { M38Event, RB_KINDS, RacketJob, type M38State } from '@ffp/sim';

/** What the sounds read of a Road Between room (the M38Snapshot's state and jobs). */
export interface M38SoundView {
  state: M38State;
  jobs: ReadonlyMap<number, { kind: number }>;
}

/** A sound of the Road Between record (`sfx.rb.*`, roadbetweensfx.ts) and its mix category. */
export type RbSound = [
  id: string,
  category: 'critical' | 'contact' | 'confirm' | 'debris' | 'weapon',
];

/** The record change kinds that sound (the RB_KINDS name of a Write). */
const WRITE_SOUNDS: Partial<Record<string, RbSound>> = {
  'truck-hit': ['sfx.rb.truck-hit', 'critical'],
  'truck-repair': ['sfx.rb.crate-strap', 'confirm'],
  snatch: ['sfx.rb.crate-snatch', 'critical'],
  'set-down': ['sfx.rb.crate-down', 'contact'],
  pickup: ['sfx.rb.crate-lift', 'contact'],
  load: ['sfx.rb.crate-load', 'confirm'],
  deliver: ['sfx.rb.truck-horn', 'confirm'],
  custody: ['sfx.rb.custody', 'confirm'],
};

/**
 * M38c (Guo 2026-12-27): the sounds of one frame. A whistle call starting (a new Call job) plays
 * the whistle (RB-16: a sound effect, never part of the music); a new log entry plays its event's
 * sound. `seen` holds the call jobs already sounded (actor ids) and is updated.
 */
export function m38Sounds(m: M38SoundView, seen: Set<number>, lastLog: number): RbSound[] {
  const out: RbSound[] = [];
  for (const [id, j] of m.jobs)
    if (j.kind === RacketJob.Call && !seen.has(id)) {
      seen.add(id);
      out.push(['sfx.rb.whistle-call', 'critical']);
    }
  for (const id of seen) if (m.jobs.get(id)?.kind !== RacketJob.Call) seen.delete(id);
  const log = m.state.log;
  if (log.frame !== lastLog) {
    if (log.kind === M38Event.Write) {
      const snd = WRITE_SOUNDS[RB_KINDS[log.a] ?? ''];
      if (snd) out.push(snd);
    } else if (log.kind === M38Event.Disarmed) out.push(['sfx.rb.staff-lands', 'debris']);
    else if (log.kind === M38Event.Captured) out.push(['sfx.rb.custody', 'confirm']);
  }
  return out;
}
