import {
  BRIDGE,
  MICROGRID,
  Optional,
  S6,
  S6_ASSETS,
  TERMINAL,
  applyS6Ledger,
  newS6Ledger,
  stage6Inserts,
  type S6Insert,
  type S6Ledger,
  type S6LedgerEvent,
} from '@ffp/sim';
import type { CinematicDef, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { TitleLoopDef } from './medicineroad';
import type { MusicCueDef } from './music';
import { STAGE6_AMBIENCE_BEDS } from './stage6sfx';

/**
 * M36a Stage 6 *The Price of Leverage* frame (plan docs/superpowers/plans/2026-12-16-m36a-
 * stage6-frame.md, decisions 5-8; spec §6, §20, §29-§30 and §35.4): the S6-F01 loop behind the
 * stage select entry, the briefing's drawn map labels and Sheng Guo's priorities, the three
 * still sequences with the evidence labels and the record's inserts, and the *A Village Tested
 * Again* score with its seven stingers. M36e plays them from the stage; until then the stage
 * select, the briefing preview and the Lab's *Stage 6* panel use them.
 *
 * Guardrail: the asset ids (`story.stage6.*`, `mus.stage6.*`) and cinematic ids are stable
 * (§35.3); never rename them.
 */

/** S6-F01: the empty new bridge at first light (7.98 s, seamless, quiet river sound). */
export const S6_F01: TitleLoopDef = {
  clip: 'cine.stage6.title-loop',
  still: 'story.stage6.title-loop',
};

const NARRATOR = 'speaker.narrator';
const ELDER = 'speaker.elder';
const TOMAS = 'speaker.tomas';
const DENG = 'speaker.denghao';
const BRANDT = 'speaker.brandt';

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
const l = (n: string) => `s6.line.${n}`;

/** A still-sequence shot: `story.stage6.<code>` cross-fading to its `-end` picture. */
const scene = (code: string, ms: number, cues: SubtitleCue[], extra: Partial<ShotDef> = {}) =>
  ({
    id: `shot.stage6.${code}`,
    still: `story.stage6.${code}`,
    end: `story.stage6.${code}-end`,
    ms,
    cues,
    ...extra,
  }) satisfies ShotDef;
/** A single picture (an insert). */
const still = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.stage6.${code}`,
  still: `story.stage6.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

/**
 * The three warnings of RN04 in §6.1 order (the coordination room's radio; Sheng Guo reads
 * them). The third is only an unexplained gap in regional tracking: it never names who is
 * missing or why.
 */
export const S6_WARNINGS = ['s6.warning.1', 's6.warning.2', 's6.warning.3'] as const;
const RN04_MS = 12000;
const rn04Cues: SubtitleCue[] = [
  { at: 400, until: 3900, text: S6_WARNINGS[0], speaker: ELDER },
  { at: 4100, until: 7700, text: S6_WARNINGS[1], speaker: ELDER },
  { at: 7900, until: RN04_MS - 250, text: S6_WARNINGS[2], speaker: ELDER },
];

/**
 * *Morning of Renewal* (§6.1, §35.4): traffic on the new bridge, the district waking, robots
 * and people working together, then the three warnings. Sheng Guo's portrait (the elder) lays
 * over his lines; no still shows a playable hero.
 */
export const S6_MORNING_OF_RENEWAL: CinematicDef = {
  id: 'cine.stage6.morning-of-renewal',
  music: { cue: 'mus.stage6.renewal-in-motion', state: 'intro' },
  shots: [
    scene('rn01', 9000, two(9000, 4600, [l('rn01a'), NARRATOR], [l('rn01b'), NARRATOR])),
    scene('rn02', 9000, two(9000, 4600, [l('rn02a'), NARRATOR], [l('rn02b'), ELDER]), {
      portraits: ['elder'],
    }),
    scene('rn03', 9000, two(9000, 4600, [l('rn03a'), NARRATOR], [l('rn03b'), NARRATOR])),
    scene('rn04', RN04_MS, rn04Cues, { portraits: ['elder'] }),
  ],
};

/**
 * The five documents on the evidence insert S6-I00 (§20.1), left to right as drawn; the
 * picture's documents are blank and the game labels them (`s6.evidence.<id>`). Positions are
 * fractions of the 16:9 picture, measured on the approved still: the labels sit under each
 * document (the documents end at about 70 % down).
 */
export const S6_EVIDENCE: readonly { id: string; x: number; y: number }[] = [
  { id: 'header', x: 0.187, y: 0.745 },
  { id: 'cutouts', x: 0.346, y: 0.745 },
  { id: 'subsidies', x: 0.49, y: 0.745 },
  { id: 'seizures', x: 0.664, y: 0.745 },
  { id: 'extraction', x: 0.848, y: 0.745 },
];

/**
 * *The Line Is Cut* (§20, §35.4): Tomas alone in his command van, the intercepted packet, the
 * van leaving by the service route, then the heroes' recovered evidence (S6-I00, its five
 * labels drawn by the game). Tomas's escape is fixed canon and never the players' fault.
 */
export const S6_LINE_IS_CUT: CinematicDef = {
  id: 'cine.stage6.line-is-cut',
  music: { cue: 'mus.stage6.recovery-order', state: 'e' },
  shots: [
    scene('lc01', 9000, two(9000, 4600, [l('lc01a'), NARRATOR], [l('lc01b'), TOMAS])),
    scene('lc02', 9000, two(9000, 4600, [l('lc02a'), NARRATOR], [l('lc02b'), TOMAS])),
    scene('lc03', 9000, two(9000, 4600, [l('lc03a'), TOMAS], [l('lc03b'), NARRATOR])),
    still('i00', 8000, one(8000, l('i00'), NARRATOR)),
  ],
};

/** The shot that carries the evidence labels. */
export const S6_EVIDENCE_SHOT = 'shot.stage6.i00';

/**
 * *Leverage Retained* (§20, §35.4): Hollis Brandt in custody and assessed, technicians and
 * robots back at work, the inserts the record earns (story state `s6Insert.<id>` 1, plan
 * decision 7), the bridge at sunset, and Tomas alone with his copy.
 */
export const S6_LEVERAGE_RETAINED: CinematicDef = {
  id: 'cine.stage6.leverage-retained',
  music: { cue: 'mus.stage6.leverage-retained', state: 'coda' },
  shots: [
    // M36d: Brandt's portrait line (ENM-BRANDT-PORTRAIT) beside his subtitle.
    scene('lr01', 9000, two(9000, 4600, [l('lr01a'), DENG], [l('lr01b'), BRANDT]), {
      portraits: ['brandt'],
    }),
    scene('lr02', 9000, two(9000, 4600, [l('lr02a'), NARRATOR], [l('lr02b'), ELDER]), {
      portraits: ['elder'],
    }),
    ...(['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07', 'i08'] as const).map((id) =>
      still(id, 6000, one(6000, l(id), NARRATOR), [{ key: `s6Insert.${id}`, atLeast: 1 }]),
    ),
    scene('lr03', 9000, two(9000, 4600, [l('lr03a'), NARRATOR], [l('lr03b'), ELDER]), {
      portraits: ['elder'],
    }),
    scene('lr04', 9000, two(9000, 4600, [l('lr04a'), TOMAS], [l('lr04b'), NARRATOR])),
  ],
};

/** The three cinematics in story order (Museum Cinema, M36e). */
export const STAGE6_CHAPTERS: readonly CinematicDef[] = [
  S6_MORNING_OF_RENEWAL,
  S6_LINE_IS_CUT,
  S6_LEVERAGE_RETAINED,
];

/** The story state that shows a record's inserts in *Leverage Retained*. */
export function stage6InsertState(inserts: readonly S6Insert[]): StoryState {
  return Object.fromEntries(inserts.map((id) => [`s6Insert.${id}`, 1]));
}

// --- the Lab's records (plan decision 6) -----------------------------------------------------

/** Applies a list of ledger changes; a refused change is a bug in the list. */
function play(steps: readonly [S6LedgerEvent, 'channel' | 'canon'][]): S6Ledger {
  let x = newS6Ledger();
  for (const [e, src] of steps) {
    const r = applyS6Ledger(x, e, src);
    if (!r.ok) throw new Error(`${e.kind}: ${r.reason}`);
    x = r.ledger;
  }
  return x;
}
/** The first `n` authority channels of an asset completed (n 1: Functional, 2: Bypass). */
const hit = (asset: number, n: number): [S6LedgerEvent, 'channel'][] =>
  S6.assets[asset]!.authority.slice(0, n).map((channel) => [
    { kind: 'complete', asset, channel },
    'channel',
  ]);
const branches: [S6LedgerEvent, 'canon'][] = [
  [{ kind: 'optional', result: 0, value: Optional.First }, 'canon'],
  [{ kind: 'optional', result: 1, value: Optional.First }, 'canon'],
];

export interface Stage6LabRecord {
  id: string;
  ledger: S6Ledger;
}

/**
 * The records the Lab's *Stage 6 stills* entry plays the ending with: a clean run (every asset
 * Protected, no branch), one Functional asset, every asset in Emergency Bypass, both branches,
 * and everything at once (the Bridge Functional, the Terminal in Emergency Bypass, both
 * branches).
 */
export const S6_LAB_RECORDS: readonly Stage6LabRecord[] = [
  { id: 'clean', ledger: play([]) },
  { id: 'functional', ledger: play(hit(MICROGRID, 1)) },
  { id: 'bypass', ledger: play(S6_ASSETS.flatMap((_, a) => hit(a, 2))) },
  { id: 'branches', ledger: play(branches) },
  { id: 'everything', ledger: play([...hit(BRIDGE, 1), ...hit(TERMINAL, 2), ...branches]) },
];

/** The inserts and story state of a Lab record. */
export function stage6LabState(id: string): { inserts: S6Insert[]; state: StoryState } {
  const r = S6_LAB_RECORDS.find((x) => x.id === id) ?? S6_LAB_RECORDS[0]!;
  const inserts = stage6Inserts(r.ledger);
  return { inserts, state: stage6InsertState(inserts) };
}

// --- the briefing (plan decision 5, §6.2) ----------------------------------------------------

/**
 * The briefing backdrop (`story.stage6.brief`, S6-BRIEF: the coordination room, no people,
 * no writing) has a blank wall map at 67-97 % across and 5-60 % down, with the river running
 * down it and the bridge at about (0.79, 0.30). The game draws the six zone names of the route
 * (§5.3) on it, the five asset markers (`asset` the index on the ledger) and the two
 * spoiler-safe branch indicators.
 */
export const S6_BRIEF_ZONES: readonly { id: string; x: number; y: number; asset?: number }[] = [
  { id: 'district', x: 0.72, y: 0.14 },
  { id: 'bridge', x: 0.79, y: 0.27, asset: 0 },
  { id: 'solar', x: 0.885, y: 0.15, asset: 1 },
  { id: 'concourse', x: 0.73, y: 0.42, asset: 2 },
  { id: 'robot-bay', x: 0.855, y: 0.37, asset: 3 },
  { id: 'terminal', x: 0.83, y: 0.53, asset: 4 },
];
/** The two branch indicators (by zone): *Keep the Current* and *Every Helping Hand*. */
export const S6_BRIEF_BRANCHES: readonly { zone: string; branch: string }[] = [
  { zone: 'solar', branch: 'branch.stage6.keep-the-current' },
  { zone: 'robot-bay', branch: 'branch.stage6.every-helping-hand' },
];
/** Sheng Guo's four priorities (§6.2), in order. */
export const S6_PRIORITIES = [
  's6.priority.1',
  's6.priority.2',
  's6.priority.3',
  's6.priority.4',
] as const;

// --- the score (§30, §35.4) ------------------------------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.stage6.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *A Village Tested Again* (tools/audio/build_stage6_score.py). Bar counts and tempi are the
 * built loops'. M02 and M03 each give two parts in one cue (same tempo, crossfaded on the
 * beat); Brandt's cue has the five sections A-E of the long file.
 */
export const STAGE6_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.stage6.renewal-in-motion',
    title: 'music.stage6.1',
    bpm: 84,
    beatsPerBar: 4,
    states: {
      title: loop('renewal-in-motion.title', 16),
      brief: loop('renewal-in-motion.brief', 12),
      intro: once('renewal-in-motion.intro', 14),
    },
  },
  {
    id: 'mus.stage6.across-the-new-bridge',
    title: 'music.stage6.2',
    bpm: 120,
    beatsPerBar: 4,
    states: {
      bridge: loop('across-the-new-bridge.bridge', 32),
      strain: loop('across-the-new-bridge.strain', 24),
    },
  },
  {
    id: 'mus.stage6.freight-spine',
    title: 'music.stage6.4',
    bpm: 120,
    beatsPerBar: 4,
    states: {
      freight: loop('freight-spine.freight', 24),
      hands: loop('freight-spine.hands', 24),
    },
  },
  {
    id: 'mus.stage6.recovery-order',
    title: 'music.stage6.6',
    bpm: 132,
    beatsPerBar: 4,
    states: {
      a: loop('recovery-order.a', 24),
      b: loop('recovery-order.b', 24),
      c: loop('recovery-order.c', 24),
      d: loop('recovery-order.d', 24),
      e: once('recovery-order.e', 16),
    },
  },
  {
    id: 'mus.stage6.leverage-retained',
    title: 'music.stage6.8',
    bpm: 69,
    beatsPerBar: 4,
    states: {
      ending: loop('leverage-retained.ending', 12),
      coda: once('leverage-retained.coda', 59),
    },
  },
];

/**
 * The §30 names of the score's moments, in order (the Lab's *Music* list and the Museum Music
 * Hall): each is a cue and state. Cue 4 is *Freight Spine* (§35.4).
 */
export const STAGE6_CUE_NAMES: readonly { title: string; cue: string; state: string }[] = [
  { title: 'music.stage6.1', cue: 'mus.stage6.renewal-in-motion', state: 'title' },
  { title: 'music.stage6.2', cue: 'mus.stage6.across-the-new-bridge', state: 'bridge' },
  { title: 'music.stage6.3', cue: 'mus.stage6.across-the-new-bridge', state: 'strain' },
  { title: 'music.stage6.4', cue: 'mus.stage6.freight-spine', state: 'freight' },
  { title: 'music.stage6.5', cue: 'mus.stage6.freight-spine', state: 'hands' },
  { title: 'music.stage6.6', cue: 'mus.stage6.recovery-order', state: 'a' },
  { title: 'music.stage6.7', cue: 'mus.stage6.recovery-order', state: 'd' },
  { title: 'music.stage6.8', cue: 'mus.stage6.leverage-retained', state: 'ending' },
];

/** Brandt's phases (0 Control the Perimeter, 1 Reclaim the Assets, 2 Cut the Line) → state. */
export const BRANDT_PHASE_STATES = ['b', 'c', 'd'] as const;

/** The six coded ambience beds (§30, S6-24), by zone of the route; M36e plays them. */
export const STAGE6_AMBIENCE: Readonly<Record<string, string>> = {
  district: STAGE6_AMBIENCE_BEDS[0],
  bridge: STAGE6_AMBIENCE_BEDS[1],
  solar: STAGE6_AMBIENCE_BEDS[2],
  concourse: STAGE6_AMBIENCE_BEDS[3],
  'robot-bay': STAGE6_AMBIENCE_BEDS[4],
  terminal: STAGE6_AMBIENCE_BEDS[5],
};

/** The seven event stingers (§30; each under 3 s, with a caption `s6.caption.<role>`). */
export const STAGE6_STINGERS = {
  checkpoint: 'mus.stage6.sting.checkpoint',
  corridor: 'mus.stage6.sting.corridor',
  pressure: 'mus.stage6.sting.pressure',
  branch: 'mus.stage6.sting.branch',
  robot: 'mus.stage6.sting.robot',
  load: 'mus.stage6.sting.load',
  shield: 'mus.stage6.sting.shield',
} as const;
export type Stage6Stinger = keyof typeof STAGE6_STINGERS;

/** Every stable score and stinger id (the manifest test; never renamed). */
export function stage6SoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of STAGE6_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(STAGE6_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still the stage names, with the briefing, the loop's start and the menu picture. */
export function stage6MediaIds(): string[] {
  const shots = STAGE6_CHAPTERS.flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [...new Set([...shots, 'story.stage6.brief', S6_F01.still, 'story.stage6.menu-bg'])];
}

// --- M36e: the route's places, music by beat and ambience by link ----------------------------

/**
 * The B10 backdrop area of each Stage 6 arena, of the courier pursuit and of the M36 Lab rooms
 * of the same places (`bg.stage6.<area>.<layer>`, imported by tools/art/import_stage6_m36e.py
 * from environments/stage6).
 */
export const STAGE6_ROOM_AREA: Readonly<Record<string, string>> = {
  's6-district-walk': 'district',
  's6-open-crossing': 'bridge',
  's6-bridge-controls': 'bridge',
  'pursuit-s6': 'serviceroad',
  's6-false-maintenance': 'solar',
  's6-keep-the-current': 'solar',
  's6-break-hijack': 'concourse',
  's6-freight-spine': 'concourse',
  's6-evacuation-line': 'robotbay',
  's6-every-helping-hand': 'robotbay',
  's6-service-gate': 'robotbay',
  's6-extraction-line': 'apron',
  's6-preserve-record': 'terminal',
  's6-marshal': 'perimeter',
  // The M36 Lab rooms of the same places.
  'lab-m36-bridge': 'bridge',
  'lab-m36-solar': 'solar',
  'lab-m36-concourse': 'concourse',
  'lab-m36-terminal-devices': 'terminal',
  'lab-m36-pursuit': 'serviceroad',
  'lab-m36-apron': 'apron',
  'lab-m36-bay': 'robotbay',
  'lab-m36-brandt-1': 'perimeter',
  'lab-m36-brandt-2': 'perimeter',
  'lab-m36-brandt-3': 'perimeter',
  'lab-m36-brandt': 'perimeter',
};

/** Every B10 backdrop layer id the route draws (the manifest test). */
export function stage6LayerIds(): string[] {
  const areas = [...new Set(Object.values(STAGE6_ROOM_AREA))];
  return areas.flatMap((a) => ['far', 'mid', 'floor', 'fg'].map((x) => `bg.stage6.${a}.${x}`));
}

/** The ambience bed of an area (each link's zone; the service road rides with the bridge). */
export function stage6Ambience(area: string | undefined): string | null {
  const zone: Record<string, string> = {
    district: 'district',
    bridge: 'bridge',
    serviceroad: 'bridge',
    solar: 'solar',
    concourse: 'concourse',
    robotbay: 'robot-bay',
    apron: 'terminal',
    terminal: 'terminal',
    perimeter: 'terminal',
  };
  const z = area ? zone[area] : undefined;
  return z ? (STAGE6_AMBIENCE[z] ?? null) : null;
}

/**
 * M36a plan decision 8's cue map by beat (explore and fight share the part; the Marshal follows
 * Brandt's phase, see `stage6BeatMusic`).
 */
export const STAGE6_BEAT_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  'district-walk': { cue: 'mus.stage6.across-the-new-bridge', state: 'bridge' },
  'open-crossing': { cue: 'mus.stage6.across-the-new-bridge', state: 'bridge' },
  'bridge-controls': { cue: 'mus.stage6.across-the-new-bridge', state: 'bridge' },
  'courier-pursuit': { cue: 'mus.stage6.across-the-new-bridge', state: 'strain' },
  'false-maintenance': { cue: 'mus.stage6.across-the-new-bridge', state: 'strain' },
  'keep-the-current': { cue: 'mus.stage6.across-the-new-bridge', state: 'strain' },
  'break-hijack': { cue: 'mus.stage6.freight-spine', state: 'freight' },
  'freight-spine': { cue: 'mus.stage6.freight-spine', state: 'freight' },
  'evacuation-line': { cue: 'mus.stage6.freight-spine', state: 'hands' },
  'every-helping-hand': { cue: 'mus.stage6.freight-spine', state: 'hands' },
  'service-gate': { cue: 'mus.stage6.freight-spine', state: 'hands' },
  'extraction-line': { cue: 'mus.stage6.recovery-order', state: 'a' },
  'preserve-record': { cue: 'mus.stage6.recovery-order', state: 'a' },
  marshal: { cue: 'mus.stage6.recovery-order', state: 'a' },
};

/**
 * The cue of a Stage 6 beat now: the map above, and in the Marshal Brandt's phase (B, C, D),
 * his custody (E) once he is down or captured; the results play *Leverage Retained*.
 */
export function stage6BeatMusic(
  beatId: string,
  o: { results?: boolean; phase?: number; custody?: boolean },
): { cue: string; state: string } | null {
  if (o.results) return { cue: 'mus.stage6.leverage-retained', state: 'ending' };
  if (beatId === 'marshal' && o.custody) return { cue: 'mus.stage6.recovery-order', state: 'e' };
  if (beatId === 'marshal' && o.phase !== undefined)
    return { cue: 'mus.stage6.recovery-order', state: BRANDT_PHASE_STATES[o.phase] ?? 'b' };
  return STAGE6_BEAT_MUSIC[beatId] ?? null;
}
