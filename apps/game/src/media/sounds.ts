import {
  REEDWATER_STINGERS,
  reedwaterStingers,
  medicineRoadStingers,
  MEDICINE_ROAD_STINGERS,
  type MedicineStingView,
  type ReedwaterStingView,
  STAGE4_STINGERS,
  STAGE5_STINGERS,
  STORM_STINGERS,
  type PresentationEvent,
  type SfxCategory,
} from '@ffp/platform';
import {
  BranchOutcome,
  type Fighter,
  M36Event,
  type M36State,
  kitOf,
  Custody,
  RepairState,
  RiderState,
  RunEvent,
  unpackMedLedger,
  type Pursuit,
  type StageRun,
} from '@ffp/sim';
import { signal } from '@preact/signals';
import { audio } from './audio';

/**
 * M32c (Stage 5 §18.3): the caption of the last meaningful Stage 5 sound (the bell, the
 * reserve, Rovan's withdrawal...): its stinger key and when it played (ms).
 */
export const soundCaption = signal<{ key: string; at: number } | null>(null);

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

/**
 * M31c: the Stage 4 event stinger of a run event (music_prompts_stage4.md): a checkpoint,
 * a person reaching the convoy's safety (convoy released), an arena's exit opening (encounter
 * cleared), a completed branch (the recorder recovered in *The Record Survives*, else branch
 * complete), a rival's withdrawal, and the four seals ready after Kael's custody (evidence
 * authenticated). `beat` is the id of the beat the event happened in. Null: none.
 */
export function stage4Stinger(e: PresentationEvent, beat: string): string | null {
  if (e.kind !== 'run') return null;
  switch (e.event) {
    case RunEvent.Checkpoint:
      return STAGE4_STINGERS.checkpoint;
    case RunEvent.Rescued:
      return STAGE4_STINGERS.released;
    case RunEvent.ExitOpen:
      return STAGE4_STINGERS.cleared;
    case RunEvent.BranchEnd:
      if (e.detail !== BranchOutcome.Completed) return null;
      return beat === 'record-survives' ? STAGE4_STINGERS.recorder : STAGE4_STINGERS.branch;
    case RunEvent.Story:
      return e.detail === 2 ? STAGE4_STINGERS.withdraws : null;
    case RunEvent.EvidenceReady:
      return STAGE4_STINGERS.authenticated;
    default:
      return null;
  }
}

/**
 * M31c: counts heroes whose Council bike reached zero Stability since the last frame (their
 * safe dismount: the rider goes on foot). Presentation only; a new world starts afresh.
 */
export class DismountWatch {
  private generation = -1;
  private onFoot: boolean[] = [];

  update(generation: number, pursuit: Pursuit | null): number {
    if (generation !== this.generation || !pursuit) {
      this.generation = generation;
      this.onFoot = pursuit ? pursuit.riders.map((r) => r.state === RiderState.OnFoot) : [];
      return 0;
    }
    let n = 0;
    pursuit.riders.forEach((r, i) => {
      const now = r.state === RiderState.OnFoot;
      if (now && !this.onFoot[i]) n += 1;
      this.onFoot[i] = now;
    });
    return n;
  }
}

/** M31c: plays the Stage 4 stingers of the events and of new safe dismounts (UI bus). */
export function playStage4Stingers(
  events: readonly PresentationEvent[],
  beat: string,
  dismounts: number,
): void {
  for (const e of events) {
    const id = stage4Stinger(e, beat);
    if (id) audio.sfx(id, 'ui');
  }
  if (dismounts > 0) audio.sfx(STAGE4_STINGERS.dismount, 'ui');
}

/**
 * M32c: the Stage 5 stinger of a run event (presentation only): checkpoint (Reserve Secured
 * at the wagon passage), Warning Raised (Qiao's run, the story moment of *Hold the Old Gate*),
 * arena cleared, branch complete, Rovan withdraws and the evidence committed.
 */
export function stage5Stinger(e: PresentationEvent, beat: string): string | null {
  if (e.kind !== 'run') return null;
  switch (e.event) {
    case RunEvent.Checkpoint:
      return beat === 'wagon-passage' ? STAGE5_STINGERS.reserve : STAGE5_STINGERS.checkpoint;
    case RunEvent.ExitOpen:
      return STAGE5_STINGERS.cleared;
    case RunEvent.BranchEnd:
      return e.detail === BranchOutcome.Completed ? STAGE5_STINGERS.branch : null;
    case RunEvent.Story:
      if (e.detail === 2) return STAGE5_STINGERS.withdraws;
      return beat === 'old-gate' ? STAGE5_STINGERS.warning : null;
    case RunEvent.EvidenceReady:
      return STAGE5_STINGERS.committed;
    default:
      return null;
  }
}

/** M32c: plays the Stage 5 stingers of the events and of new dismounts on the relay road. */
export function playStage5Stingers(
  events: readonly PresentationEvent[],
  beat: string,
  dismounts: number,
): void {
  for (const e of events) {
    const id = stage5Stinger(e, beat);
    // The warning stinger carries the near bell: it plays on the Bell level (§18.3).
    if (id) {
      audio.sfx(id, 'ui', id === STAGE5_STINGERS.warning ? { bell: true } : {});
      caption(id);
    }
  }
  if (dismounts > 0) {
    audio.sfx(STAGE5_STINGERS.dismount, 'ui');
    caption(STAGE5_STINGERS.dismount);
  }
}

function caption(id: string): void {
  const key = Object.entries(STAGE5_STINGERS).find(([, v]) => v === id)?.[0];
  if (key) soundCaption.value = { key, at: performance.now() };
}

/**
 * M33c (§23): Reedwater's five stingers from the M33 state between frames (a Ledger asset
 * disabled or used, a zone cleared, a key custody documented, the gate interrupted), each
 * with its caption (`m33c.caption.<role>`). Presentation only; a new world starts afresh.
 */
export class ReedwaterStingWatch {
  private generation = -1;
  private prev: ReedwaterStingView | null = null;

  update(generation: number, m33: ReedwaterStingView | null | undefined): void {
    if (!m33) {
      this.prev = null;
      return;
    }
    const next: ReedwaterStingView = {
      ledger: [...m33.ledger],
      zones: m33.zones.map((z) => ({ state: z.state })),
      custody: m33.custody.map((c) => ({ id: c.id, key: c.key, state: c.state })),
      gate: m33.gate,
    };
    const prev = generation === this.generation ? this.prev : null;
    this.generation = generation;
    this.prev = next;
    for (const role of reedwaterStingers(prev, next)) {
      audio.sfx(REEDWATER_STINGERS[role], 'ui');
      soundCaption.value = { key: `rw.${role}`, at: performance.now() };
    }
  }
}

/**
 * M34d (§21): the Medicine Road's five stingers from the run between frames (a checkpoint, a
 * repair Completed, a case Recovered, a branch done, Luo Jian's dismount), each with its
 * caption (`mr.caption.<role>`). Presentation only; a new world starts afresh.
 */
export class MedicineStingWatch {
  private generation = -1;
  private prev: MedicineStingView | null = null;

  update(generation: number, run: StageRun | null | undefined): void {
    const j = run?.journey;
    if (!run || !j?.mr || !j.mrd) {
      this.prev = null;
      return;
    }
    const l = unpackMedLedger(j.mr);
    const next: MedicineStingView = {
      checkpoint: run.checkpoint?.beat ?? -1,
      repairs: l.repairs.filter((r) => r.state === RepairState.Completed).length,
      recovered: l.cases.filter((c) => c.custody === Custody.Recovered).length,
      branches: run.branches.filter((b) => b === BranchOutcome.Completed).length,
      dismount: (j.mrd.luo & 2) !== 0,
    };
    const prev = generation === this.generation ? this.prev : null;
    this.generation = generation;
    this.prev = next;
    for (const role of medicineRoadStingers(prev, next)) {
      audio.sfx(MEDICINE_ROAD_STINGERS[role], 'ui');
      soundCaption.value = { key: `mr.${role}`, at: performance.now() };
    }
  }
}

/** M36b: the district events' sounds (STAGE6_RECIPES) with their captions (`s6.sfx.<id>`). */
const M36_SOUNDS: Partial<Record<number, [string, SfxCategory]>> = {
  [M36Event.DeviceStart]: ['channel-start', 'critical'],
  [M36Event.DeviceDone]: ['override-progress', 'confirm'],
  [M36Event.RigBroken]: ['override-lock', 'confirm'],
  [M36Event.CargoPosition]: ['aim-warn', 'critical'],
  [M36Event.CargoBreach]: ['breach-warn', 'critical'],
  [M36Event.CartMoved]: ['cart-motor', 'debris'],
  [M36Event.CartBraked]: ['cart-brake', 'debris'],
  // Keep the Current (§10.2): every step has a sound as well as its shape and colour.
  [M36Event.StepDone]: ['override-lock', 'confirm'],
  [M36Event.Stabilized]: ['gate-power', 'confirm'],
  [M36Event.JammerBroken]: ['override-lock', 'confirm'],
};

/**
 * M36b: the Stage 6 district's sounds from the M36 log between frames, and the compact
 * automatic's burst (or empty click) as it fires. Presentation only; a new world starts afresh.
 */
export class M36SoundWatch {
  private generation = -1;
  private lastLog = -1;
  private readonly fired = new Map<number, number>();

  update(generation: number, s: M36State | null, bodies: readonly Fighter[], frame: number): void {
    if (generation !== this.generation) {
      this.generation = generation;
      this.lastLog = s?.log.frame ?? -1;
      this.fired.clear();
      return;
    }
    if (s && s.log.frame !== this.lastLog) {
      this.lastLog = s.log.frame;
      const snd = M36_SOUNDS[s.log.kind];
      if (snd) {
        audio.sfx(`sfx.leverage.${snd[0]}`, snd[1]);
        if (snd[1] !== 'debris')
          soundCaption.value = { key: `s6.${snd[0]}`, at: performance.now() };
      }
    }
    for (const f of bodies) {
      if (f.action < 0) continue;
      const a = kitOf(f)?.actions[f.action];
      if (!a || !a.id.startsWith('auto-')) continue;
      const at = a.id === 'auto-stock' ? 0 : a.startup;
      const start = frame - f.stateFrame;
      if (f.stateFrame !== at || this.fired.get(f.id) === start) continue;
      this.fired.set(f.id, start);
      if (a.id.startsWith('auto-burst')) audio.sfx('sfx.leverage.auto-burst', 'weapon');
      else if (a.id === 'auto-stock') audio.sfx('sfx.leverage.auto-empty', 'weapon');
    }
  }
}
