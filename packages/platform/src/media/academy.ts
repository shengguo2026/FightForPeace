import type { CinematicDef, ShotDef, SubtitleCue } from './cinematic';
import type { MusicCueDef } from './music';
import type { TitleLoopDef } from './medicineroad';

/**
 * M35a Academy frame media (plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md,
 * decisions 8 to 10; review 23 AC-9, AC-13 to AC-15): the AC-F01 title loop, the two still
 * sequences (*The Yard Opens*, *Two Paths*), the *Stone and Current* score with its stingers,
 * and Master Liang's presentation in the yard and the lesson panel.
 *
 * Master Liang is presentation only: never a body in the simulation, never hit, never in a
 * replay hash. Everything here is a pure function of the lesson's phase and the frame.
 *
 * Guardrail: the asset ids (`story.academy.*`, `mus.academy.*`, `npc.ac-liang.*`) and the
 * cinematic ids are stable; never rename them.
 */

/** AC-13: the approved AC-F01 empty-yard loop (7.96 s, seamless) and its start still. */
export const AC_F01: TitleLoopDef = {
  clip: 'cine.academy.title-loop',
  still: 'story.academy.f01-start',
};
/** The start still as a shell picture (reduced motion, video off). */
export const AC_F01_STILL = 'ac-f01-start';

const LIANG = 'speaker.ac-liang';
const NARRATOR = 'speaker.narrator';

const two = (
  ms: number,
  split: number,
  a: [text: string, speaker: string],
  b: [text: string, speaker: string],
): SubtitleCue[] => [
  { at: 400, until: split - 150, text: a[0], speaker: a[1] },
  { at: split, until: ms - 250, text: b[0], speaker: b[1] },
];

/** A still-sequence shot: `story.academy.<code>` cross-fading to its `-end` picture. */
const scene = (code: string, ms: number, cues: SubtitleCue[]): ShotDef => ({
  id: `shot.academy.${code}`,
  still: `story.academy.${code}`,
  end: `story.academy.${code}-end`,
  ms,
  cues,
});

/**
 * AC-14 *The Yard Opens* (AC-W01): Master Liang unlocks the gate of the empty yard before
 * sunrise and steps in. Shown once on the first Academy visit of a persistent profile (a
 * Guest sees it every session), replayable from the Academy. No spoiler.
 */
export const AC_THE_YARD_OPENS: CinematicDef = {
  id: 'cine.academy.the-yard-opens',
  music: { cue: 'mus.academy.training-yard', state: 'story' },
  shots: [
    scene(
      'w01',
      10000,
      two(
        10000,
        5000,
        ['academy.line.yard-opens-a', NARRATOR],
        ['academy.line.yard-opens-b', LIANG],
      ),
    ),
  ],
};

/**
 * AC-14 *Two Paths* (AC-W02): Master Liang with the Mountain Guardian and the River Scout.
 * M35b: *Stone and Current: Two Paths* plays it once when one of its lessons is first opened
 * (replayable from the Academy).
 */
export const AC_TWO_PATHS: CinematicDef = {
  id: 'cine.academy.two-paths',
  music: { cue: 'mus.academy.training-yard', state: 'story' },
  shots: [
    scene(
      'w02',
      10000,
      two(10000, 5000, ['academy.line.two-paths-a', LIANG], ['academy.line.two-paths-b', LIANG]),
    ),
  ],
};

/** Both Academy cinematics (Museum-ready ids; M35b adds them to the Museum). */
export const ACADEMY_CHAPTERS: readonly CinematicDef[] = [AC_THE_YARD_OPENS, AC_TWO_PATHS];

/** The story flag of *The Yard Opens* (kept in the profile's `campaign.whatsNewSeen`). */
export const YARD_OPENS_SEEN = 'academy.the-yard-opens';

/** M35b: the story flag of *Two Paths* (played once when its course is first opened). */
export const TWO_PATHS_SEEN = 'academy.two-paths';

// --- the score (AC-15, plan decision 10) -------------------------------------------------------

const loop = (id: string, bars: number) => ({ asset: `mus.academy.${id}`, bars });
const once = (id: string, bars: number) => ({ ...loop(id, bars), once: true });

/**
 * *Stone and Current* (tools/audio/build_academy_score.py): M01 *The Training Yard* (part 1
 * for the Academy screens, part 2 for the still sequences, the sparse section under the
 * Demonstration) and M02 *Practice Rhythm* (low, main and mastery loops at one tempo, switched
 * on four-bar boundaries). Bar counts and tempi are the built loops'.
 */
export const ACADEMY_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.academy.training-yard',
    title: 'music.academy.1',
    // Tracked at the build (76 asked; tools/audio/build_academy_score.py, lesson S2).
    bpm: 99,
    beatsPerBar: 4,
    states: {
      menu: loop('training-yard.menu', 16),
      story: once('training-yard.story', 16),
      demo: loop('training-yard.demo', 8),
    },
  },
  {
    id: 'mus.academy.practice-rhythm',
    title: 'music.academy.2',
    // Tracked at the build (100 asked): 16 bars in 36.8 to 37.2 s.
    bpm: 104,
    beatsPerBar: 4,
    switchBars: 4,
    states: {
      low: loop('practice-rhythm.low', 16),
      main: loop('practice-rhythm.main', 16),
      mastery: loop('practice-rhythm.mastery', 16),
    },
  },
];
export const ACADEMY_MENU_MUSIC = { cue: 'mus.academy.training-yard', state: 'menu' } as const;

/** The stingers cut from M01 and M02 (each under 5 s, faded). */
export const ACADEMY_STINGERS = {
  practised: 'mus.academy.sting.practised',
  certified: 'mus.academy.sting.certified',
  mastered: 'mus.academy.sting.mastered',
  technique: 'mus.academy.sting.technique',
  retry: 'mus.academy.sting.retry',
  course: 'mus.academy.sting.course',
  achievement: 'mus.academy.sting.achievement',
} as const;
export type AcademyStinger = keyof typeof ACADEMY_STINGERS;

/** A lesson phase as the runner names it. */
export type AcademyPhase = 'demo' | 'guided' | 'trial' | 'mastery' | 'done';

/**
 * Plan decision 10: the score under a lesson phase. Demonstration plays M01's sparse section;
 * Guided Practice and Free Practice M02 low, the Independent Trial M02 main, the Mastery Goal
 * M02 mastery; a finished lesson rests on the low loop.
 */
export function academyLessonMusic(phase: AcademyPhase | 'practice'): {
  cue: string;
  state: string;
} {
  if (phase === 'demo') return { cue: 'mus.academy.training-yard', state: 'demo' };
  const state = phase === 'trial' ? 'main' : phase === 'mastery' ? 'mastery' : 'low';
  return { cue: 'mus.academy.practice-rhythm', state };
}

/** The stinger a learning state plays when it is reached. */
export function lessonStinger(state: string): AcademyStinger {
  return state === 'mastered' ? 'mastered' : state === 'certified' ? 'certified' : 'practised';
}

// --- Master Liang (AC-9, plan decision 8) ------------------------------------------------------

/** Teaching cells (NPC-AC-LIANG-TEACH_v2) by phase: watch, explain, at ease, Stone, nod. */
export const LIANG_TEACH_CELL: Readonly<Record<AcademyPhase, number>> = {
  demo: 4,
  guided: 1,
  trial: 0,
  mastery: 2,
  done: 5,
};
/** Expressions (NPC-AC-LIANG-EXPRESSIONS: calm, explaining, amused, stern, proud, thoughtful). */
export const LIANG_EXPRESSION: Readonly<Record<AcademyPhase | 'retry', number>> = {
  demo: 1,
  guided: 0,
  trial: 5,
  mastery: 3,
  done: 4,
  retry: 2,
};
/** His walk: six cells at eight frames each, from the pavilion mark to his spot. */
export const LIANG_WALK = { cells: 6, frames: 8 } as const;
/** Screen x (px) of the pavilion mark and of his spot at the yard's left edge. */
export const LIANG_PAVILION_X = 70;
export const LIANG_SPOT_X = 210;
/** His walking pace (px per frame): a slow cane walk, about 2.4 s for the 140 px. */
export const LIANG_PACE = 1;

export interface LiangPose {
  sheet: 'npc.ac-liang.teach' | 'npc.ac-liang.walk';
  cell: number;
  /** Screen x of his feet. */
  x: number;
  /** Faces right (toward the student) in every pose. */
  walking: boolean;
}

/**
 * Where Master Liang stands and which cell he shows, `frames` after a yard lesson began: he
 * walks from the pavilion mark to his spot first (walk cycle), then teaches with the phase's
 * cell. Pure: the yard's renderer calls it every frame; nothing reaches the simulation.
 */
export function liangPose(phase: AcademyPhase, frames: number): LiangPose {
  const walkFrames = Math.ceil((LIANG_SPOT_X - LIANG_PAVILION_X) / LIANG_PACE);
  if (frames < walkFrames) {
    const step = Math.floor(Math.max(0, frames) / LIANG_WALK.frames) % LIANG_WALK.cells;
    return {
      sheet: 'npc.ac-liang.walk',
      cell: step,
      x: LIANG_PAVILION_X + Math.max(0, frames) * LIANG_PACE,
      walking: true,
    };
  }
  return {
    sheet: 'npc.ac-liang.teach',
    cell: LIANG_TEACH_CELL[phase],
    x: LIANG_SPOT_X,
    walking: false,
  };
}

/** His line key for a phase (core courses only; drill packages show no speaker). */
export function liangLine(phase: AcademyPhase | 'retry'): string {
  return `academy.liang.${phase}`;
}
