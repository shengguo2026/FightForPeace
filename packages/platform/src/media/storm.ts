/**
 * M30 *Storm over Qinglan* media (Storm spec §19, plan decisions 11 and 12): the two story
 * chapters as still sequences, the five-cue *Hands through the Rain* score with Mara's three
 * states and the capture ending, the six event stingers, and the area backdrop of every
 * arena.
 *
 * Chapters: *Storm Warning* (W01 and W02, the people-free Flow clips, then the W03 still
 * pair) before the briefing; *After the Storm* (A01–A03 with the A-SECURE or A-STRAINED
 * insert) after the epilogue cards. There is no title loop (decided 2026-11-16): the Hub
 * card's key art is the mission's title picture.
 *
 * Guardrail: the logical ids below are the Museum's index and never change.
 */
import type { CinematicDef, ShotDef, SubtitleCue } from './cinematic';
import type { MusicCueDef } from './music';

const one = (ms: number, text: string, speaker: string): SubtitleCue[] => [
  { at: 400, until: ms - 250, text, speaker },
];
const two = (
  ms: number,
  split: number,
  a: [text: string, speaker: string],
  b: [text: string, speaker: string],
): SubtitleCue[] => [
  { at: 400, until: split - 150, text: a[0], speaker: a[1] },
  { at: split, until: ms - 250, text: b[0], speaker: b[1] },
];

const NARRATOR = 'speaker.narrator';
const ELDER = 'speaker.elder';
const GAO = 'speaker.gaowen';
const LUYA = 'speaker.luya';

/** A still-sequence shot: `story.storm.<code>` cross-fading to `story.storm.<code>-end`. */
const scene = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.storm.${code}`,
  still: `story.storm.${code}`,
  end: `story.storm.${code}-end`,
  ms,
  cues,
  ...(when ? { when } : {}),
});
/** A single picture (the Secure or Strained insert). */
const insert = (
  code: string,
  ms: number,
  cues: SubtitleCue[],
  when?: ShotDef['when'],
): ShotDef => ({
  id: `shot.storm.${code}`,
  still: `story.storm.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

const l = (n: string) => `sq.line.${n}`;

/**
 * *Storm Warning* (spec §19.1, 25–35 s, skippable): the storm reaching Qinglan and the
 * clinic van trapped (the W01 and W02 clips play as their still pairs here; the Museum
 * shows the same pictures), then the distress call. Sheng Guo authorizes the operation and
 * Gao Wen is the on-site coordinator.
 */
export const SQ_WARNING: CinematicDef = {
  id: 'cine.storm.warning',
  music: { cue: 'mus.storm.rain-over-qinglan', state: 'intro' },
  shots: [
    scene('w01', 9000, two(9000, 4600, [l('w01a'), NARRATOR], [l('w01b'), NARRATOR])),
    scene('w02', 9000, two(9000, 4600, [l('w02a'), LUYA], [l('w02b'), NARRATOR])),
    scene('w03', 10000, two(10000, 5100, [l('w03a'), GAO], [l('w03b'), ELDER])),
  ],
};

/**
 * *After the Storm* (spec §19.3, 30–45 s): shelter and relief distribution, Mara's medical
 * check and custody, the bridge repaired at sunrise. The insert reflects the groups' final
 * condition (story state `rescueStrained`: groups that ended Strained or Critical).
 */
export const SQ_AFTER: CinematicDef = {
  id: 'cine.storm.after',
  music: { cue: 'mus.storm.shelter-lights', state: 'ending' },
  shots: [
    scene('a01', 9000, two(9000, 4600, [l('a01a'), NARRATOR], [l('a01b'), GAO])),
    insert('a-secure', 5000, one(5000, l('asecure'), NARRATOR), [
      { key: 'rescueStrained', below: 1 },
    ]),
    insert('a-strained', 5000, one(5000, l('astrained'), NARRATOR), [
      { key: 'rescueStrained', atLeast: 1 },
    ]),
    scene('a02', 9000, two(9000, 4600, [l('a02a'), LUYA], [l('a02b'), NARRATOR])),
    scene('a03', 10000, two(10000, 5100, [l('a03a'), NARRATOR], [l('a03b'), ELDER])),
  ],
};

export const STORM_INTRO: readonly CinematicDef[] = [SQ_WARNING];
export const STORM_ENDING: readonly CinematicDef[] = [SQ_AFTER];
/** Both chapters (Museum Cinema). */
export const STORM_CHAPTERS: readonly CinematicDef[] = [SQ_WARNING, SQ_AFTER];

/** The W01 and W02 Flow clips (people-free, audio stripped), for the Museum. */
export const STORM_CLIPS = ['cine.storm.w01', 'cine.storm.w02'] as const;

/**
 * In-stage moments shown as a picture-in-picture over the fight (the fight never stops):
 * Mara's entrance at the turnout. The anchor's moment is its stinger only.
 */
export const SQ_MOMENTS: CinematicDef = {
  id: 'cine.storm.moments',
  music: { cue: 'mus.storm.the-storm-jackal', state: 'hook' },
  shots: [
    insert('mara-entrance', 7000, two(7000, 3600, [l('maraa'), NARRATOR], [l('marab'), GAO])),
  ],
};

/** The story moment flag of a beat (`story` / `storyClear` in storm.yaml) → its shot. */
export const STORM_STORY_SHOTS: Readonly<Record<string, string>> = {
  turnout: 'shot.storm.mara-entrance',
};

/** The briefing's still per line (the operation map). */
export const STORM_BRIEF_STILLS = ['sq-brief', 'sq-brief', 'sq-brief', 'sq-brief', 'sq-brief'];

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.storm.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Hands through the Rain* (tools/audio/build_storm_score.py). Bar counts and tempi are the
 * built loops'.
 */
export const STORM_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.storm.rain-over-qinglan',
    title: 'music.storm.1',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      brief: loop('rain-over-qinglan.brief', 16),
      intro: once('rain-over-qinglan.intro', 39),
    },
  },
  {
    id: 'mus.storm.road-beneath-the-runoff',
    title: 'music.storm.2',
    bpm: 120,
    beatsPerBar: 4,
    states: {
      explore: loop('road-beneath-the-runoff.explore', 16),
      combat: loop('road-beneath-the-runoff.combat', 32),
    },
  },
  {
    id: 'mus.storm.guide-them-home',
    title: 'music.storm.3',
    bpm: 70,
    beatsPerBar: 4,
    states: { danger: loop('guide-them-home.danger', 32) },
  },
  {
    id: 'mus.storm.the-storm-jackal',
    title: 'music.storm.4',
    bpm: 108,
    beatsPerBar: 4,
    states: {
      hook: loop('the-storm-jackal.hook', 32),
      clinch: loop('the-storm-jackal.clinch', 32, 120),
      brake: loop('the-storm-jackal.brake', 24, 125),
      capture: once('the-storm-jackal.capture', 12, 125),
    },
  },
  {
    id: 'mus.storm.shelter-lights',
    title: 'music.storm.5',
    bpm: 78,
    beatsPerBar: 4,
    states: {
      ending: loop('shelter-lights.ending', 16),
      coda: once('shelter-lights.coda', 58),
    },
  },
];
export const MARA_CUE = 'mus.storm.the-storm-jackal';

/**
 * The six event stingers (review 13; the cuts Guo accepted on 2026-11-25): people sheltered
 * 06-C2, checkpoint 06-C3, optional task done 06-C5, anchor secured 06-C1, boss captured
 * 06-C4, and the difficult-but-safe result (the last chord of 05 Shelter Lights).
 */
export const STORM_STINGERS = {
  sheltered: 'mus.storm.sting.sheltered',
  checkpoint: 'mus.storm.sting.checkpoint',
  branch: 'mus.storm.sting.branch',
  anchor: 'mus.storm.sting.anchor',
  capture: 'mus.storm.sting.capture',
  difficult: 'mus.storm.sting.difficult',
} as const;
/** The source cut behind each stinger role (Pictures repository, music/storm). */
export const STORM_STINGER_SOURCES: Readonly<Record<keyof typeof STORM_STINGERS, string>> = {
  sheltered: '06-C2_Storm stinger.mp3',
  checkpoint: '06-C3_Storm stinger.mp3',
  branch: '06-C5_Storm stinger.mp3',
  anchor: '06-C1_Storm stinger.mp3',
  capture: '06-C4_Storm stinger.mp3',
  difficult: '05_Shelter Lights.mp3',
};

export interface StormBeatMusic {
  explore: { cue: string; state: string };
  combat: { cue: string; state: string };
  /** While a hostile action is under way against a group or the anchor. */
  danger?: { cue: string; state: string };
}
const brief = { cue: 'mus.storm.rain-over-qinglan', state: 'brief' };
const road = { cue: 'mus.storm.road-beneath-the-runoff', state: 'explore' };
const fight = { cue: 'mus.storm.road-beneath-the-runoff', state: 'combat' };
const guide = { cue: 'mus.storm.guide-them-home', state: 'danger' };

/** Beat id → music (Mara's beat is her cue, chosen by her phase in the director). */
export const STORM_BEAT_MUSIC: Readonly<Record<string, StormBeatMusic>> = {
  yard: { explore: brief, combat: fight },
  runoff: { explore: road, combat: fight },
  clinic: { explore: road, combat: fight, danger: guide },
  signal: { explore: road, combat: fight },
  'bridge-entrance': { explore: road, combat: fight },
  anchor: { explore: road, combat: fight, danger: guide },
  'lower-tunnel': { explore: road, combat: fight },
  stabilize: { explore: road, combat: fight, danger: guide },
  storehouse: { explore: road, combat: fight },
  wagon: { explore: road, combat: fight },
};

/**
 * Area of every Storm arena (environments/storm, imported as `bg.storm.<area>.<layer>`;
 * the relay branch uses the Stage 3 signal hut).
 */
export const STORM_ROOM_AREA: Readonly<Record<string, string>> = {
  'sq-yard': 'staging',
  'sq-runoff': 'runoff',
  'sq-clinic': 'runoff',
  'sq-signal': 'signalhut',
  'sq-bridge-entrance': 'stormbridge',
  'sq-anchor': 'stormbridge',
  'sq-lower-tunnel': 'tunnel',
  'sq-stabilize': 'tunnel',
  'sq-storehouse': 'storehouse',
  'sq-wagon': 'turnout',
  'sq-mara': 'turnout',
};

/** The backdrop prefix of an area: `storm.<area>`, or a Stage 3 area the mission borrows. */
export function stormBackdrop(area: string): string {
  return area === 'signalhut' ? 'stage3.signalhut' : `storm.${area}`;
}

/** Ambience per area (synthesized placeholders until recordings with these ids arrive). */
export const STORM_AMBIENCE: Readonly<Record<string, string>> = {
  staging: 'amb.storm.rain',
  runoff: 'amb.storm.runoff',
  signalhut: 'amb.storm.rain',
  stormbridge: 'amb.storm.wind',
  tunnel: 'amb.storm.tunnel',
  storehouse: 'amb.storm.rain',
  turnout: 'amb.storm.rain',
};

/** Every narration and dialogue line of the two chapters (subtitles and transcripts). */
export function stormLines(): { text: string; speaker: string }[] {
  const out = new Map<string, string>();
  for (const c of [...STORM_CHAPTERS, SQ_MOMENTS])
    for (const s of c.shots)
      if (!('motif' in s)) for (const q of s.cues) out.set(q.text, q.speaker ?? NARRATOR);
  return [...out].map(([text, speaker]) => ({ text, speaker }));
}

/** Every stable Storm media id (the Museum index; changing one is a breaking change). */
export function stormMediaIds(): string[] {
  const ids = new Set<string>();
  for (const c of [...STORM_CHAPTERS, SQ_MOMENTS]) {
    ids.add(c.id);
    for (const s of c.shots) {
      if ('motif' in s) continue;
      ids.add(s.still);
      if (s.end) ids.add(s.end);
    }
  }
  for (const c of STORM_CLIPS) ids.add(c);
  for (const c of STORM_MUSIC) {
    ids.add(c.id);
    for (const s of Object.values(c.states)) ids.add(s.asset);
  }
  for (const s of Object.values(STORM_STINGERS)) ids.add(s);
  for (const a of Object.values(STORM_AMBIENCE)) ids.add(a);
  return [...ids].sort();
}
