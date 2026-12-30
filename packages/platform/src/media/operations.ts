import type { MusicCueDef } from './music';
import type { TitleLoopDef } from './medicineroad';
import { OPERATIONS_AMBIENCE_BEDS } from './operationssfx';

/**
 * M41a Random Operations frame media (plan
 * docs/superpowers/plans/2026-12-30-m41a-random-operations-frame-and-generator.md, decisions 5
 * and 6; review 35 RO-20, RO-21): the RO-F01 duty-room title loop, the board's pictures and the
 * operations score with its stingers. Presentation only: nothing here enters the simulation, a
 * manifest or a replay hash.
 *
 * Guardrail: the asset ids (`cine.operations.*`, `story.operations.*`, `mus.ops.*`, `ui.ro-*`)
 * are stable; never rename them.
 */

/** RO-21: the approved RO-F01 duty-room loop (7.58 s, its join smoothed at the import) and its start still. */
export const OPS_F01: TitleLoopDef = {
  clip: 'cine.operations.title-loop',
  still: 'story.operations.f01-start',
};
/** The start still as a shell picture (reduced motion, video off). */
export const OPS_F01_STILL = 'ro-f01-start';
/** The board card's key art and the board's backdrop (shell pictures). */
export const OPS_CARD_STILL = 'keyart-ro-card';
export const OPS_BOARD_BG = 'ro-board-bg';
/** The six board icons, in the order of the sheet. */
export const OPS_ICONS = ['defeat', 'safeguard', 'saved', 'code', 'import', 'regenerate'] as const;
export type OpsIcon = (typeof OPS_ICONS)[number];
export const opsIcon = (icon: OpsIcon): string => `ro-icon-${icon}`;

/**
 * The coded duty-room bed (rain, radio hiss, the lamp hum): in the Lab only since Guo's playtest
 * (2026-12-30: no rain or water sound on the board, only the music).
 */
export const OPS_DUTY_ROOM = OPERATIONS_AMBIENCE_BEDS[0];

// --- the score (RO-20, plan decision 6) ---------------------------------------------------------

const loop = (id: string, bars: number) => ({ asset: `mus.ops.${id}`, bars });
const once = (id: string, bars: number) => ({ ...loop(id, bars), once: true });

/**
 * The four cues (tools/audio/build_operations_score.py): M01 *Operations Board* (the board loop,
 * *Operation Assembled*, *Safeguard Assigned*), M02 *Five Waves, One Stand* (the intermission
 * bed and the four Defeat states), M03 *Until Help Arrives* (the four Safeguard states) and M04
 * *Field Secured / Safe Transfer*. Tempi are the tracked ones (lesson S2); bar counts the built
 * loops'. M02 and M03 switch on four-bar lines (the prompts' clear four-bar boundaries).
 */
export const OPERATIONS_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.ops.board',
    title: 'music.ops.1',
    // Tracked at the build (88 asked).
    bpm: 90,
    beatsPerBar: 4,
    states: {
      loop: loop('board.loop', 16),
      assembled: once('board.assembled', 12),
      assigned: once('board.assigned', 12),
    },
  },
  {
    id: 'mus.ops.waves',
    title: 'music.ops.2',
    bpm: 132,
    beatsPerBar: 4,
    switchBars: 4,
    states: {
      intermission: loop('waves.intermission', 8),
      'first-contact': loop('waves.first-contact', 16),
      'pressure-rising': loop('waves.pressure-rising', 16),
      breakpoint: loop('waves.breakpoint', 16),
      'final-wave': loop('waves.final-wave', 16),
    },
  },
  {
    id: 'mus.ops.help',
    title: 'music.ops.3',
    // Tracked at the build (112 asked).
    bpm: 110,
    beatsPerBar: 4,
    switchBars: 4,
    states: {
      perimeter: loop('help.perimeter', 16),
      threats: loop('help.threats', 16),
      'hold-the-line': loop('help.hold-the-line', 16),
      extraction: loop('help.extraction', 16),
    },
  },
  {
    id: 'mus.ops.secured',
    title: 'music.ops.4',
    bpm: 84,
    beatsPerBar: 4,
    states: {
      'field-secured': loop('secured.field-secured', 16),
      'safe-transfer': { ...loop('secured.safe-transfer', 12), bpm: 83.35 },
    },
  },
];

/** The board and the briefing. */
export const OPS_BOARD_MUSIC = { cue: 'mus.ops.board', state: 'loop' } as const;

/** The state after Generate: *Operation Assembled* (Defeat) or *Safeguard Assigned*. */
export function opsGeneratedMusic(objective: 'defeat' | 'safeguard'): {
  cue: string;
  state: string;
} {
  return { cue: 'mus.ops.board', state: objective === 'defeat' ? 'assembled' : 'assigned' };
}

/** The stingers cut from M01 to M04 (each under 3 s, faded; none like a warning). */
export const OPERATIONS_STINGERS = {
  generated: 'mus.ops.sting.generated',
  saved: 'mus.ops.sting.saved',
  waveStart: 'mus.ops.sting.wave-start',
  waveCleared: 'mus.ops.sting.wave-cleared',
  cache: 'mus.ops.sting.cache',
  captain: 'mus.ops.sting.captain',
  retryDefeat: 'mus.ops.sting.retry-defeat',
  perimeter: 'mus.ops.sting.perimeter',
  interrupted: 'mus.ops.sting.interrupted',
  stabilized: 'mus.ops.sting.stabilized',
  responders: 'mus.ops.sting.responders',
  retrySafeguard: 'mus.ops.sting.retry-safeguard',
  rank: 'mus.ops.sting.rank',
  achievement: 'mus.ops.sting.achievement',
} as const;
export type OperationsStinger = keyof typeof OPERATIONS_STINGERS;
