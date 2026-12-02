/**
 * M31c Stage 4 media (Stage 4 spec §17, §24.5; review 13, S4-4 and S4-12): the three story
 * chapters as still sequences (every scene with people is its approved start picture with a
 * slow zoom and a cross-fade to its end picture), the F01 title loop and the E06 clip (both
 * people-free Flow clips, each with its still fallback), the five-generation **Burden of
 * Blood** score with Kael's three phases and the capture ending, the event stingers, and the
 * area backdrop of every arena and the broken-road corridor.
 *
 * Chapters: *Three Who Stand Between* (O01–O03, the false premise) before the briefing;
 * *Truth Under Seal* (custody, the four seal groups, the three backstory memories, the
 * elder's distinction, Xu Lian's records) and *A Road Chosen Freely* (the two branch inserts,
 * Kael's choice, the record before dawn) after the epilogue cards. Only the inserts vary with
 * the run, never a fact (§5.4). No line names the sponsor or the Compact (§24.5).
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
const KAEL = 'speaker.kael';
const SOREN = 'speaker.soren';
const CHEN = 'speaker.chenyue';
const WEN = 'speaker.wenshuyi';
const COURIER = 'speaker.courier';
const MOUNTAIN = 'speaker.mountain';

/** A still-sequence shot: `story.stage4.<code>` cross-fading to `story.stage4.<code>-end`. */
const scene = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.stage4.${code}`,
  still: `story.stage4.${code}`,
  end: `story.stage4.${code}-end`,
  ms,
  cues,
  ...(when ? { when } : {}),
});
/** A single picture (an insert, the four seal groups, Kael at the final approach). */
const insert = (
  code: string,
  ms: number,
  cues: SubtitleCue[],
  when?: ShotDef['when'],
): ShotDef => ({
  id: `shot.stage4.${code}`,
  still: `story.stage4.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

const l = (n: string) => `s4.line.${n}`;

/**
 * Chapter 1 · Three Who Stand Between (§5.1): Kael, Soren and Chen protect unrelated
 * travelers and take no reward; Tomas's courier delivers the manipulated instructions.
 */
export const S4_OPENING: CinematicDef = {
  id: 'cine.stage4.opening',
  music: { cue: 'mus.stage4.three-who-stand-together', state: 'opening' },
  shots: [
    scene('o01', 9000, two(9000, 4600, [l('o01a'), NARRATOR], [l('o01b'), KAEL])),
    scene('o02', 9000, two(9000, 4600, [l('o02a'), CHEN], [l('o02b'), NARRATOR])),
    scene('o03', 10000, two(10000, 5100, [l('o03a'), COURIER], [l('o03b'), SOREN])),
  ],
};

/**
 * Chapter 2 · Truth Under Seal (§5.3): custody and treatment, the four authenticated groups,
 * the three still memories (warm, faded, no violence: §24.5), Sheng Guo's distinction and
 * Xu Lian's records. Told the same way after every clear.
 */
export const S4_TRUTH: CinematicDef = {
  id: 'cine.stage4.truth',
  music: { cue: 'mus.stage4.truth-under-seal', state: 'review' },
  shots: [
    scene('e01', 9000, two(9000, 4600, [l('e01a'), NARRATOR], [l('e01b'), MOUNTAIN])),
    scene('e02', 9000, two(9000, 4600, [l('e02a'), WEN], [l('e02b'), WEN])),
    insert('seals', 8000, two(8000, 4100, [l('sealsa'), WEN], [l('sealsb'), WEN])),
    scene('b01', 8000, one(8000, l('b01'), NARRATOR)),
    scene('b02', 8000, one(8000, l('b02'), NARRATOR)),
    scene('b03', 8000, one(8000, l('b03'), NARRATOR)),
    scene('e03', 10000, two(10000, 5100, [l('e03a'), ELDER], [l('e03b'), ELDER])),
    scene('e04', 9000, two(9000, 4600, [l('e04a'), WEN], [l('e04b'), NARRATOR])),
  ],
};

/**
 * Chapter 3 · A Road Chosen Freely (§5.4): the branch inserts (story state `branchAnnex`,
 * `branchRecord`: the two optional branches completed in this run), Kael's choice at dawn and
 * the record before dawn (E06: the people-free clip, or its still pair) leading to Stage 5.
 */
export const S4_ROAD: CinematicDef = {
  id: 'cine.stage4.road',
  music: { cue: 'mus.stage4.a-road-chosen-freely', state: 'coda' },
  shots: [
    insert('insert-annex', 6000, one(6000, l('annex'), NARRATOR), [
      { key: 'branchAnnex', atLeast: 1 },
    ]),
    insert('insert-record', 6000, one(6000, l('record'), WEN), [
      { key: 'branchRecord', atLeast: 1 },
    ]),
    scene('e05', 10000, two(10000, 5100, [l('e05a'), KAEL], [l('e05b'), NARRATOR])),
    // The people-free Flow clip (audio stripped) when video cinematics are on, else its
    // still pair (the same shot either way).
    {
      ...scene('e06', 7900, two(7900, 4000, [l('e06a'), NARRATOR], [l('e06b'), ELDER])),
      clip: 'cine.stage4.e06',
    },
  ],
};

export const STAGE4_INTRO: readonly CinematicDef[] = [S4_OPENING];
export const STAGE4_ENDING: readonly CinematicDef[] = [S4_TRUTH, S4_ROAD];
/** All three chapters (Museum Cinema). */
export const STAGE4_CHAPTERS: readonly CinematicDef[] = [S4_OPENING, S4_TRUTH, S4_ROAD];

/**
 * In-stage moments shown as a picture-in-picture over the fight (the fight never stops, so
 * co-op and Wi-Fi stay in step): Kael alone at the facility gate after the final withdrawal,
 * shown as his beat begins.
 */
export const S4_MOMENTS: CinematicDef = {
  id: 'cine.stage4.final-approach',
  music: { cue: 'mus.stage4.three-who-stand-together', state: 'rival' },
  shots: [
    insert('kael-stands', 7000, two(7000, 3600, [l('standsa'), SOREN], [l('standsb'), KAEL])),
  ],
};

/** The story moment flag of a beat (`story` / `storyClear` in stage4.yaml) → its shot. */
export const STAGE4_STORY_SHOTS: Readonly<Record<string, string>> = {
  kael: 'shot.stage4.kael-stands',
};

export const STAGE4_TITLE_LOOP = {
  clip: 'cine.stage4.title-loop',
  still: 'story.stage4.title-loop',
};

/** The people-free E06 clip (A Road Chosen Freely plays it; its still pair is the fallback). */
export const STAGE4_CLIPS = ['cine.stage4.e06'] as const;

/** The briefing's still per line (the Council transfer room, then the examination room). */
export const STAGE4_BRIEF_STILLS = ['s4-brief', 's4-brief', 's4-brief', 's4-seals', 's4-seals'];

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.stage4.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Burden of Blood* (tools/audio/build_stage4_score.py). Five generations cover spec
 * §17.2's seven cues: *Doubt at the Waystation* is the low passage of *Records in Transit*
 * (its `brief` state), and *Kael · Inherited Weight* is one file cut into his three phases
 * and the capture ending, with two-bar stingers between them. Bar counts and tempi are the
 * built loops'.
 */
export const STAGE4_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.stage4.records-in-transit',
    title: 'music.stage4.1',
    bpm: 112,
    beatsPerBar: 4,
    states: {
      title: loop('records-in-transit.title', 16),
      brief: loop('records-in-transit.brief', 16),
      explore: loop('records-in-transit.explore', 32),
    },
  },
  {
    id: 'mus.stage4.wheels-under-pressure',
    title: 'music.stage4.2',
    bpm: 116,
    beatsPerBar: 4,
    states: {
      combat: loop('wheels-under-pressure.combat', 32, 118),
      pursuit: loop('wheels-under-pressure.pursuit', 32, 120),
      low: loop('wheels-under-pressure.low', 12, 120),
    },
  },
  {
    id: 'mus.stage4.three-who-stand-together',
    title: 'music.stage4.3',
    bpm: 103,
    beatsPerBar: 4,
    states: {
      opening: once('three-who-stand-together.opening', 32),
      rival: loop('three-who-stand-together.rival', 16, 106),
      withdraw: once('three-who-stand-together.withdraw', 13),
    },
  },
  {
    id: 'mus.stage4.kael-inherited-weight',
    title: 'music.stage4.4',
    bpm: 126,
    beatsPerBar: 4,
    states: {
      pursuit: loop('kael-inherited-weight.pursuit', 32),
      chain: loop('kael-inherited-weight.chain', 12),
      resolve: loop('kael-inherited-weight.resolve', 12),
      capture: once('kael-inherited-weight.capture', 16),
    },
    stingers: [
      { to: 'chain', asset: 'mus.stage4.kael-inherited-weight.sting-chain', bars: 2 },
      { to: 'resolve', asset: 'mus.stage4.kael-inherited-weight.sting-resolve', bars: 2 },
      { to: 'capture', asset: 'mus.stage4.kael-inherited-weight.sting-capture', bars: 2 },
    ],
  },
  {
    id: 'mus.stage4.truth-under-seal',
    title: 'music.stage4.5',
    bpm: 74,
    beatsPerBar: 4,
    states: { review: once('truth-under-seal.review', 48) },
  },
  {
    id: 'mus.stage4.a-road-chosen-freely',
    title: 'music.stage4.6',
    bpm: 74,
    beatsPerBar: 4,
    states: {
      ending: loop('a-road-chosen-freely.ending', 16, 73),
      coda: once('a-road-chosen-freely.coda', 30),
    },
  },
];
export const KAEL_CUE = 'mus.stage4.kael-inherited-weight';

/**
 * The event stingers (music_prompts_stage4.md, presentation only): checkpoint, convoy
 * released (a person reached the convoy's safety), encounter cleared, recorder recovered,
 * safe dismount, rival withdraws, evidence authenticated (the four seals ready after Kael's
 * custody) and branch complete. Kael's phase changes are stingers of his own cue.
 */
export const STAGE4_STINGERS = {
  checkpoint: 'mus.stage4.sting.checkpoint',
  released: 'mus.stage4.sting.released',
  cleared: 'mus.stage4.sting.cleared',
  recorder: 'mus.stage4.sting.recorder',
  dismount: 'mus.stage4.sting.dismount',
  withdraws: 'mus.stage4.sting.withdraws',
  authenticated: 'mus.stage4.sting.authenticated',
  branch: 'mus.stage4.sting.branch',
} as const;

export interface Stage4BeatMusic {
  explore: { cue: string; state: string };
  combat: { cue: string; state: string };
  /** While a hostile action is under way against the originals or a group. */
  danger?: { cue: string; state: string };
}
const roadBed = { cue: 'mus.stage4.records-in-transit', state: 'explore' };
const doubt = { cue: 'mus.stage4.records-in-transit', state: 'brief' };
const fight = { cue: 'mus.stage4.wheels-under-pressure', state: 'combat' };
const ride = { cue: 'mus.stage4.wheels-under-pressure', state: 'pursuit' };
const tension = { cue: 'mus.stage4.wheels-under-pressure', state: 'low' };
const rivals = { cue: 'mus.stage4.three-who-stand-together', state: 'rival' };

/**
 * Beat id → music (Kael's beat is his cue, chosen by his phase in the director; while
 * Soren or Chen Yue is in the fight, the rivals' cue plays).
 */
export const STAGE4_BEAT_MUSIC: Readonly<Record<string, Stage4BeatMusic>> = {
  'seals-gate': { explore: roadBed, combat: fight, danger: tension },
  'convoy-release': { explore: roadBed, combat: fight, danger: tension },
  'changling-barrier': { explore: roadBed, combat: fight },
  'travelers-shoulder': { explore: roadBed, combat: fight, danger: tension },
  'shutters-down': { explore: doubt, combat: fight, danger: tension },
  annex: { explore: doubt, combat: fight, danger: tension },
  'evacuation-corridor': { explore: doubt, combat: fight, danger: tension },
  'broken-road-ride': { explore: ride, combat: ride },
  'broken-road-riders': { explore: roadBed, combat: ride },
  'record-survives': { explore: roadBed, combat: ride, danger: tension },
  'road-gives-way': { explore: roadBed, combat: ride },
  'dividers-carts': { explore: roadBed, combat: fight, danger: tension },
  'last-barrier': { explore: rivals, combat: rivals },
};
/** The rivals' cue while Soren or Chen Yue is in the fight. */
export const STAGE4_RIVAL_MUSIC = rivals;

/**
 * Area of every Stage 4 arena and corridor (environments/stage4, imported as
 * `bg.stage4.<area>.<layer>`); the M31a Lab rooms of the same places use them too.
 */
export const STAGE4_ROOM_AREA: Readonly<Record<string, string>> = {
  's4-seals-gate': 'transferyard',
  's4-convoy-release': 'transferyard',
  's4-changling-barrier': 'traderoad',
  's4-travelers-shoulder': 'traderoad',
  's4-shutters-down': 'waystation',
  's4-annex': 'serviceannex',
  's4-evacuation-corridor': 'waystation',
  's4-broken-road': 'brokenroad',
  's4-broken-road-riders': 'brokenroad',
  's4-record-survives': 'brokenroad',
  's4-road-gives-way': 'brokenroad',
  's4-dividers-carts': 'facility',
  's4-last-barrier': 'facility',
  's4-kael': 'facility',
  'broken-road-track': 'brokenroad',
  'lab-m31-chain': 'transferyard',
  'lab-m31-roadside': 'traderoad',
  'lab-m31-crew': 'traderoad',
  'lab-m31-soren': 'traderoad',
  'lab-m31-chen': 'waystation',
  'lab-m31-kael-pursuit': 'facility',
  'lab-m31-kael-chain': 'facility',
  'lab-m31-kael-resolve': 'facility',
  'lab-m31-kael': 'facility',
};

/**
 * Ambience per area (a layer under the music: the yard's engines idling far off, road wind,
 * the waystation's shutters, the facility's hum). No recordings are delivered yet: each id
 * plays a synthesized placeholder until a file with the same id is in the manifest.
 */
export const STAGE4_AMBIENCE: Readonly<Record<string, string>> = {
  transferyard: 'amb.stage4.yard',
  traderoad: 'amb.stage4.road-wind',
  waystation: 'amb.stage4.waystation',
  serviceannex: 'amb.stage4.waystation',
  brokenroad: 'amb.stage4.road-wind',
  facility: 'amb.stage4.facility',
};

/** Every narration and dialogue line of the chapters and moments (subtitles and transcripts). */
export function stage4Lines(): { text: string; speaker: string }[] {
  const out = new Map<string, string>();
  for (const c of [...STAGE4_CHAPTERS, S4_MOMENTS])
    for (const s of c.shots)
      if (!('motif' in s)) for (const q of s.cues) out.set(q.text, q.speaker ?? NARRATOR);
  return [...out].map(([text, speaker]) => ({ text, speaker }));
}

/** Every stable Stage 4 media id (the Museum index; changing one is a breaking change). */
export function stage4MediaIds(): string[] {
  const ids = new Set<string>();
  for (const c of [...STAGE4_CHAPTERS, S4_MOMENTS]) {
    ids.add(c.id);
    for (const s of c.shots) {
      if ('motif' in s) continue;
      ids.add(s.still);
      if (s.end) ids.add(s.end);
    }
  }
  ids.add(STAGE4_TITLE_LOOP.clip);
  ids.add(STAGE4_TITLE_LOOP.still);
  for (const c of STAGE4_CLIPS) ids.add(c);
  for (const c of STAGE4_MUSIC) {
    ids.add(c.id);
    for (const s of Object.values(c.states)) ids.add(s.asset);
    for (const s of c.stingers ?? []) ids.add(s.asset);
  }
  for (const s of Object.values(STAGE4_STINGERS)) ids.add(s);
  for (const a of Object.values(STAGE4_AMBIENCE)) ids.add(a);
  return [...ids].sort();
}
