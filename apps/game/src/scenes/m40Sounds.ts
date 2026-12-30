import { M40Event, type M40State, PK_EFFECTS, PK_KINDS, PkJob } from '@ffp/sim';

/** What the sounds read of an Intervention room (the M40Snapshot's state and jobs). */
export interface M40SoundView {
  state: M40State;
  jobs: ReadonlyMap<number, { kind: number; working: boolean; site: string }>;
}

/** A sound of the Intervention record (`sfx.peace.*`, stage8sfx.ts) and its mix category. */
export type PkSound = [id: string, category: 'critical' | 'contact' | 'confirm' | 'ui'];

/** The record changes that sound (the PK_KINDS name of a Write). */
const WRITE_SOUNDS: Partial<Record<string, PkSound>> = {
  'cohort-action': ['sfx.peace.pylon-done', 'critical'],
  'council-safe': ['sfx.peace.handoff', 'confirm'],
  'robot-request': ['sfx.ledger.wenshou-servo', 'ui'],
  'robot-suppress': ['sfx.ledger.wenshou-suppressed', 'critical'],
  custody: ['sfx.peace.custody', 'confirm'],
};
/** An activation's sound by its effect (PK_EFFECTS order): the M24 machine's cover and latch,
 *  and the two Stage 8 effects. */
const EFFECT_SOUNDS: Record<(typeof PK_EFFECTS)[number], PkSound> = {
  cover: ['sfx.ledger.wenshou-cover', 'confirm'],
  interference: ['sfx.ledger.wenshou-latch', 'confirm'],
  guidance: ['sfx.peace.wenshou-guidance', 'confirm'],
  relay: ['sfx.peace.wenshou-relay', 'confirm'],
};
/** A hostile action's warning by its site (the cohort action id of intervention.yaml). */
function warnOf(site: string): PkSound {
  if (site === 'isolation-lock') return ['sfx.peace.isolation-warn', 'critical'];
  if (site === 'emergency-re-seal') return ['sfx.peace.reseal-warn', 'critical'];
  return ['sfx.peace.pylon-warn', 'critical'];
}

/**
 * M40b: the sounds of one frame. A Compact job starting its marked work warns once (a pylon, the
 * Isolation Lock, the Re-seal, a jam, the suppression); a new log entry plays its sound. `seen`
 * holds the working jobs already warned (actor ids) and is updated.
 */
export function m40Sounds(m: M40SoundView, seen: Set<number>, lastLog: number): PkSound[] {
  const out: PkSound[] = [];
  for (const [id, j] of m.jobs) {
    if (!j.working || seen.has(id)) continue;
    seen.add(id);
    out.push(j.kind === PkJob.Action ? warnOf(j.site) : ['sfx.peace.jammer-box', 'critical']);
  }
  for (const id of seen) if (!m.jobs.get(id)?.working) seen.delete(id);
  const log = m.state.log;
  if (log.frame === lastLog) return out;
  switch (log.kind) {
    case M40Event.Authenticated:
      out.push(['sfx.peace.order-authenticated', 'confirm']);
      break;
    case M40Event.Released:
      out.push(['sfx.peace.exit-released', 'confirm']);
      break;
    case M40Event.JobStopped:
      if (log.a === PkJob.Action) out.push(['sfx.peace.pylon-stop', 'confirm']);
      break;
    case M40Event.Partition:
      if (log.b === 1) out.push(['sfx.peace.partition', 'confirm']);
      break;
    case M40Event.Write: {
      const kind = PK_KINDS[log.a] ?? '';
      if (kind === 'robot-activate') {
        const robot = m.state.record.robot[log.b];
        const effect = robot && robot.effect >= 0 ? PK_EFFECTS[robot.effect] : undefined;
        if (effect) out.push(EFFECT_SOUNDS[effect]);
      } else {
        const snd = WRITE_SOUNDS[kind];
        if (snd) out.push(snd);
      }
      break;
    }
    // M40d (Guo 2026-12-29): the escort's warned shot is heard, its warning too.
    case M40Event.Escort:
      if (log.a === 0) out.push(['sfx.peace.pylon-warn', 'critical']);
      if (log.a === 1) out.push(['sfx.weapon.shot', 'critical']);
      break;
    // M40e: the command floor, Han's warned attempts, the transport and Rhea's warnings.
    case M40Event.Command:
    case M40Event.Transport:
      out.push(['sfx.peace.exit-released', 'confirm']);
      break;
    case M40Event.Han:
      if (log.a === 0) out.push(['sfx.peace.reseal-warn', 'critical']);
      if (log.a === 2) out.push(['sfx.peace.pylon-stop', 'confirm']);
      break;
    case M40Event.Rhea:
      if (log.a === 5 || log.a === 9) out.push(['sfx.peace.pylon-warn', 'critical']);
      break;
    default:
      break;
  }
  return out;
}
