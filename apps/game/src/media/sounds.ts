import { STORM_STINGERS, type PresentationEvent, type SfxCategory } from '@ffp/platform';
import { BranchOutcome, RunEvent } from '@ffp/sim';
import { audio } from './audio';

const RUN_SOUNDS: Partial<Record<number, string>> = {
  [RunEvent.Checkpoint]: 'sfx.run.checkpoint',
  [RunEvent.WorkerFreed]: 'sfx.run.worker-freed',
  [RunEvent.CacheOpen]: 'sfx.run.cache',
  [RunEvent.Food]: 'sfx.run.food',
  [RunEvent.Clue]: 'sfx.run.clue',
  [RunEvent.Evidence]: 'sfx.run.evidence',
  [RunEvent.RiverRestored]: 'sfx.run.river-restored',
  [RunEvent.Downed]: 'sfx.run.downed',
  [RunEvent.Revived]: 'sfx.run.revived',
};

/** The logical sound id and mix category for a presentation event (null: silent). */
export function soundOf(
  e: PresentationEvent,
): { id: string; category: SfxCategory; own?: boolean } | null {
  switch (e.kind) {
    case 'hit':
      return {
        id: e.tier >= 2 ? 'sfx.hit.heavy' : e.tier === 1 ? 'sfx.hit.medium' : 'sfx.hit.light',
        category: 'contact',
        own: e.own,
      };
    case 'defense':
      if (e.what === 'guard') return { id: 'sfx.guard.block', category: 'contact' };
      if (e.what === 'armor') return { id: 'sfx.armor.clank', category: 'contact' };
      if (e.what === 'crush') return { id: 'sfx.crush.break', category: 'critical' };
      return { id: `sfx.${e.what}.confirm`, category: 'confirm' };
    case 'grab':
      if (e.what === 'grabbed') return { id: 'sfx.grab.hold', category: 'critical' };
      if (e.what === 'throw') return { id: 'sfx.throw.release', category: 'contact' };
      return { id: 'sfx.rescue.free', category: 'confirm' };
    case 'dash':
      return { id: 'sfx.dash.step', category: e.own ? 'contact' : 'crowd', own: e.own };
    case 'land':
      return { id: 'sfx.land.step', category: 'debris' };
    case 'knockdown':
      return { id: 'sfx.knockdown.fall', category: 'debris' };
    case 'ultimate':
      return { id: 'sfx.ultimate.start', category: 'confirm' };
    case 'team':
      return { id: 'sfx.team.finisher', category: 'confirm' };
    case 'bossPhase':
      return { id: 'sfx.phase.boss', category: 'critical' };
    case 'firearm':
      // M22: the raise is an essential warning (mixer priority, captioned on screen).
      if (e.what === 'aim') return { id: 'sfx.warn.aim', category: 'critical' };
      return {
        id: e.what === 'burst' ? 'sfx.weapon.burst' : 'sfx.weapon.shot',
        category: 'weapon',
      };
    case 'run': {
      const id = RUN_SOUNDS[e.event];
      return id ? { id, category: 'ui' } : null;
    }
  }
}

/** Plays the events' sounds through the priority mix. */
export function playEventSounds(events: readonly PresentationEvent[]): void {
  for (const e of events) {
    const s = soundOf(e);
    if (s) audio.sfx(s.id, s.category, s.own === undefined ? {} : { own: s.own });
  }
}

/**
 * M30: the Storm over Qinglan event stinger of a run event (review 13 roles): a group
 * sheltered, a checkpoint, an optional task done, the anchor secured (the anchor beat's
 * clear moment), Mara captured (her evidence ready). Null: none.
 */
export function stormStinger(e: PresentationEvent): string | null {
  if (e.kind !== 'run') return null;
  switch (e.event) {
    case RunEvent.Rescued:
      return STORM_STINGERS.sheltered;
    case RunEvent.Checkpoint:
      return STORM_STINGERS.checkpoint;
    case RunEvent.BranchEnd:
      return e.detail === BranchOutcome.Completed ? STORM_STINGERS.branch : null;
    case RunEvent.Story:
      return e.detail === 1 ? STORM_STINGERS.anchor : null;
    case RunEvent.EvidenceReady:
      return STORM_STINGERS.capture;
    default:
      return null;
  }
}

/** M30: plays the Storm stingers of the events (UI bus, over the score). */
export function playStormStingers(events: readonly PresentationEvent[]): void {
  for (const e of events) {
    const id = stormStinger(e);
    if (id) audio.sfx(id, 'ui');
  }
}
