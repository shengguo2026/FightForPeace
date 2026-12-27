import {
  RB_CRATES,
  applyRb,
  newRbRecord,
  roadInserts,
  type RbEvent,
  type RbInsert,
  type RbRecord,
} from '@ffp/sim';
import type { CinematicDef, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { TitleLoopDef } from './medicineroad';
import type { MusicCueDef } from './music';
import { ROAD_BETWEEN_AMBIENCE_BEDS } from './roadbetweensfx';

/**
 * M38a *The Road Between* frame (plan docs/superpowers/plans/2026-12-27-m38a-road-between-
 * frame.md, decisions 8–10; spec 1.0 §11, §12): the RB-F01 loop behind the Chronicle page, the
 * briefing's drawn labels (the three links on the dashed route, the five crates and the
 * Wayfarer Watch's three rules), both still sequences with the ending's record inserts, and the
 * *Three Paths, One Road* score with its twelve stingers. M38d plays them from the Chronicle;
 * until then the Chronicle page and the Lab's *Road Between* panel use them.
 *
 * Guardrail: the asset ids (`story.road-between.*`, `mus.road-between.*`) and the cinematic
 * ids are stable (spec §15); never rename them.
 */
export const ROAD_BETWEEN_ID = 'chronicle.road-between';

/** RB-F01: Lantern Pass at dawn, the unlit lantern post and the empty road (8 s, seamless). */
export const RB_F01: TitleLoopDef = {
  clip: 'cine.road-between.f01',
  still: 'story.road-between.f01-start',
};
/** The Chronicle card's key art (KEYART-RB-TITLE: the three walking up the pass). */
export const RB_CARD_STILL = 'keyart-rb-card';

/** The three founders, playable heroes in roster order (spec §3). */
export const RB_HEROES = ['kael', 'soren', 'chen-yue'] as const;

/**
 * The shell portrait of a hero (`art/shell/<file>.webp`): the founders' playable portraits are
 * `portrait-wayfarer-<id>` because `portrait-kael` and its kin are the Stage 4 enemy portraits
 * (plan decision 9), which stay as they are.
 */
export function shellPortrait(hero: string): string {
  if (hero === 'elder') return 'elder-portrait';
  return (RB_HEROES as readonly string[]).includes(hero)
    ? `portrait-wayfarer-${hero}`
    : `portrait-${hero}`;
}

const NARRATOR = 'speaker.narrator';
const MA = 'speaker.malihua';
const YAO = 'speaker.yaoshun';
const REN = 'speaker.renqiao';
const TOUT = 'speaker.passtout';
const OFFICER = 'speaker.rb-officer';

const l = (n: string) => `rb.line.${n}`;
/** Cues spread evenly over a shot, 400 ms in and 250 ms before its end. */
function cues(ms: number, lines: readonly [text: string, speaker: string][]): SubtitleCue[] {
  const span = (ms - 650) / lines.length;
  return lines.map(([text, speaker], i) => ({
    at: Math.round(400 + i * span),
    until: Math.round(400 + (i + 1) * span - (i === lines.length - 1 ? 0 : 150)),
    text,
    speaker,
  }));
}

/** A still-sequence shot: `story.road-between.<code>` cross-fading to its `-end` picture. */
const scene = (
  code: string,
  ms: number,
  lines: readonly [string, string][],
  extra: Partial<ShotDef> = {},
) =>
  ({
    id: `shot.road-between.${code}`,
    still: `story.road-between.${code}`,
    end: `story.road-between.${code}-end`,
    ms,
    cues: cues(ms, lines),
    ...extra,
  }) satisfies ShotDef;

/** The founders who speak over FC02 and RB03: the selected ones, at most two, in pick order. */
function speakers(heroes: readonly string[]): string[] {
  return heroes.filter((h) => (RB_HEROES as readonly string[]).includes(h)).slice(0, 2);
}

/**
 * *The First Contract* (spec §11, about 30 s): FC01 the room above the tea house with the fee
 * notice pinned; FC02 Ma Lihua's request, answered by the selected founders (with no founder
 * chosen, the Museum and a Lab preview, Kael answers); FC03 the caravan at dawn; FC04 the
 * "fee" at the bend.
 */
export function firstContract(heroes: readonly string[] = []): CinematicDef {
  const who = speakers(heroes);
  const answer = who.length ? who : ['kael'];
  return {
    id: 'cine.road-between.first-contract',
    music: { cue: 'mus.road-between.first-contract', state: 'intro' },
    shots: [
      scene('fc01', 7000, [[l('fc01'), NARRATOR]]),
      scene(
        'fc02',
        8500,
        [[l('fc02'), MA], ...answer.map((h): [string, string] => [l(`fc02.${h}`), `speaker.${h}`])],
        { portraits: answer },
      ),
      scene('fc03', 7000, [[l('fc03'), YAO]]),
      scene('fc04', 7500, [
        [l('fc04a'), TOUT],
        [l('fc04b'), NARRATOR],
      ]),
    ],
  };
}
/** The opening with no hero chosen (Museum Cinema, the manifest test). */
export const RB_FIRST_CONTRACT: CinematicDef = firstContract();

/**
 * *Nothing Taken, Nothing Owed* (spec §11): RB01 Ren Qiao assessed by Chen; RB02 the Council
 * officer's handoff; RB03 the refused envelope and the bag of dried apricots, with the selected
 * founders' lines (Kael when none is chosen); the inserts the record earns (story state
 * `rbInsert.<id>` 1); RB04 the three walking on at evening.
 */
export function nothingTaken(heroes: readonly string[] = []): CinematicDef {
  const who = speakers(heroes);
  const answer = who.length ? who : ['kael'];
  return {
    id: 'cine.road-between.nothing-taken',
    music: { cue: 'mus.road-between.nothing-taken', state: 'coda' },
    shots: [
      scene('rb01', 9000, [
        [l('rb01a'), NARRATOR],
        [l('rb01b'), REN],
      ]),
      scene('rb02', 9000, [
        [l('rb02a'), OFFICER],
        [l('rb02b'), MA],
      ]),
      scene(
        'rb03',
        9500,
        [[l('rb03'), MA], ...answer.map((h): [string, string] => [l(`rb03.${h}`), `speaker.${h}`])],
        { portraits: answer },
      ),
      ...(['i01', 'i02', 'i03', 'i04', 'i05'] as const).map((id): ShotDef => ({
        id: `shot.road-between.${id}`,
        still: `story.road-between.${id}`,
        ms: 6000,
        cues: cues(6000, [[l(id), NARRATOR]]),
        when: [{ key: `rbInsert.${id}`, atLeast: 1 }],
      })),
      scene('rb04', 9000, [
        [l('rb04a'), YAO],
        [l('rb04b'), NARRATOR],
      ]),
    ],
  };
}
/** The ending with no hero chosen (Museum Cinema, the manifest test). */
export const RB_NOTHING_TAKEN: CinematicDef = nothingTaken();

/** Both cinematics in story order (Museum Cinema, M38d). */
export const ROAD_BETWEEN_CHAPTERS: readonly CinematicDef[] = [RB_FIRST_CONTRACT, RB_NOTHING_TAKEN];

/** The story state that shows a record's inserts in *Nothing Taken, Nothing Owed*. */
export function roadInsertState(inserts: readonly RbInsert[]): StoryState {
  return Object.fromEntries(inserts.map((id) => [`rbInsert.${id}`, 1]));
}

// --- the Lab's records (plan decision 9) -----------------------------------------------------

type Step = [RbEvent, string];

/** Applies a list of (change, source) pairs; a refused change is a bug in the list. */
function play(steps: readonly Step[]): RbRecord {
  let r = newRbRecord();
  for (const [e, src] of steps) {
    const x = applyRb(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const SEED_1 = RB_CRATES.indexOf('crate.seed-1');
const SEED_2 = RB_CRATES.indexOf('crate.seed-2');
/** A Crate Lifter snatches a crate and runs with it (Scuffed); a hero carries it back. */
const scuffed = (crate: number): Step[] => [
  [{ kind: 'snatch', crate }, 'cratelifter'],
  [{ kind: 'rough', crate }, 'cratelifter'],
  [{ kind: 'set-down', crate }, 'cratelifter'],
  [{ kind: 'pickup', crate }, 'hero'],
  [{ kind: 'load', crate }, 'hero'],
];
/** A Crate Lifter carries a crate off the route. */
const lost = (crate: number): Step[] => [
  [{ kind: 'snatch', crate }, 'cratelifter'],
  [{ kind: 'escape', crate }, 'cratelifter'],
];
const disturbed: Step[] = [[{ kind: 'property', ledger: 0 }, 'hero']];
const branch: Step[] = [[{ kind: 'branch' }, 'hero']];
const finish = (before: Step[] = [], after: Step[] = []): RbRecord =>
  play([
    ...before,
    [{ kind: 'custody' }, 'hero'],
    [{ kind: 'deliver' }, 'canon'],
    [{ kind: 'disarm', warned: true }, 'hero'],
    [{ kind: 'capture' }, 'hero'],
    ...after,
  ]);

export interface RoadLabRecord {
  id: string;
  record: RbRecord;
}

/**
 * The records the Lab's *Road Between* panel plays the ending with (decision 9): a clean run, a
 * scuffed crate, a lost crate with a Disturbed route, the branch, and everything at once.
 */
export const RB_LAB_RECORDS: readonly RoadLabRecord[] = [
  { id: 'clean', record: finish() },
  { id: 'scuffed', record: finish(scuffed(SEED_1)) },
  { id: 'lost', record: finish([...lost(SEED_2), ...disturbed]) },
  { id: 'branch', record: finish([], branch) },
  { id: 'everything', record: finish([...scuffed(SEED_1), ...lost(SEED_2), ...disturbed], branch) },
];

/** The inserts and story state of a Lab record. */
export function roadLabState(id: string): { inserts: RbInsert[]; state: StoryState } {
  const r = RB_LAB_RECORDS.find((x) => x.id === id) ?? RB_LAB_RECORDS[0]!;
  const inserts = roadInserts(r.record);
  return { inserts, state: roadInsertState(inserts) };
}

// --- the briefing (plan decision 8) ------------------------------------------------------------

/**
 * The briefing backdrop (`story.road-between.brief`, RB-BRIEF: the tea-stall table, the blank
 * map, three tokens) has no writing; the game draws the three link names beside the tokens on
 * the dashed route, the five crate names on a tag card above the crate and the Watch's three
 * rules on a card on the stones below the table. Positions are fractions of the 16:9 picture,
 * measured on the approved still: the tokens sit at 35 %/73 %, 47 %/66 % and 56 %/58 %, the
 * strapped crate at 78–97 % across and 46–70 % down.
 */
export const RB_BRIEF_LINKS: readonly { id: string; x: number; y: number }[] = [
  { id: 'camp', x: 0.354, y: 0.665 },
  { id: 'gorge', x: 0.469, y: 0.595 },
  { id: 'pass', x: 0.563, y: 0.52 },
];
/** The five crates, listed on a card above the strapped crate. */
export const RB_BRIEF_CRATES = { x: 0.8, y: 0.2, ids: RB_CRATES } as const;
/** The Wayfarer Watch's three rules (spec §11). */
export const RB_BRIEF_RULES = {
  x: 0.3,
  y: 0.86,
  ids: ['rb.brief.rule.fee', 'rb.brief.rule.left', 'rb.brief.rule.surrender'],
} as const;

// --- the score (spec §12, plan decision 10) ----------------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.road-between.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Three Paths, One Road* (tools/audio/build_roadbetween_score.py). Bar counts and tempi are the
 * built loops' (keys as delivered; 03B one semitone down to meet 03A at the disarm). M03 plays
 * the standalone 03A to 03C files: 03A at 128 BPM, 03B and 03C at 130 BPM.
 */
export const ROAD_BETWEEN_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.road-between.first-contract',
    title: 'music.road-between.1',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      brief: loop('first-contract.brief', 8),
      intro: once('first-contract.intro', 10),
      camp: loop('first-contract.camp', 16),
    },
  },
  {
    id: 'mus.road-between.old-pass',
    title: 'music.road-between.2',
    bpm: 110,
    beatsPerBar: 4,
    states: {
      gorge: loop('old-pass.gorge', 32),
      shelter: loop('old-pass.shelter', 32),
    },
  },
  {
    id: 'mus.road-between.pass-keeper',
    title: 'music.road-between.3',
    bpm: 128,
    beatsPerBar: 4,
    states: {
      toll: loop('pass-keeper.toll', 32),
      'no-guide': loop('pass-keeper.no-guide', 32, 130),
      custody: once('pass-keeper.custody', 15, 130),
    },
  },
  {
    id: 'mus.road-between.nothing-taken',
    title: 'music.road-between.4',
    bpm: 72,
    beatsPerBar: 4,
    states: {
      ending: loop('nothing-taken.ending', 12),
      coda: once('nothing-taken.coda', 62),
    },
  },
];
export const REN_QIAO_CUE = 'mus.road-between.pass-keeper';
/** Ren Qiao's phase (0 Toll of the Staff, 1 No Guide Left). */
export const REN_QIAO_PHASE_STATES = ['toll', 'no-guide'] as const;

/** The three coded ambience beds (spec §12), by link; M38d plays them on the route. */
export const ROAD_BETWEEN_AMBIENCE: Readonly<Record<string, string>> = {
  camp: ROAD_BETWEEN_AMBIENCE_BEDS[0],
  gorge: ROAD_BETWEEN_AMBIENCE_BEDS[1],
  pass: ROAD_BETWEEN_AMBIENCE_BEDS[2],
};

/** The twelve event stingers (spec §12; each under 3 s, faded, none like a warning). */
export const ROAD_BETWEEN_STINGERS = {
  checkpoint: 'mus.road-between.sting.checkpoint',
  cleared: 'mus.road-between.sting.cleared',
  'crate-secured': 'mus.road-between.sting.crate-secured',
  'crate-recovered': 'mus.road-between.sting.crate-recovered',
  rocks: 'mus.road-between.sting.rocks',
  repaired: 'mus.road-between.sting.repaired',
  travellers: 'mus.road-between.sting.travellers',
  branch: 'mus.road-between.sting.branch',
  phase: 'mus.road-between.sting.phase',
  disarm: 'mus.road-between.sting.disarm',
  resolve: 'mus.road-between.sting.resolve',
  rank: 'mus.road-between.sting.rank',
} as const;
export type RoadBetweenStinger = keyof typeof ROAD_BETWEEN_STINGERS;

/** Every stable score and stinger id (the manifest test; never renamed). */
export function roadBetweenSoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of ROAD_BETWEEN_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(ROAD_BETWEEN_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still the Chronicle names, with the briefing and the loop's start (manifest test). */
export function roadBetweenMediaIds(): string[] {
  const shots = [firstContract(['kael', 'soren']), nothingTaken(['kael', 'soren'])].flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [...new Set([...shots, 'story.road-between.brief', RB_F01.still])];
}

/**
 * M38c (Guo 2026-12-27): the place (backdrop area) of each M38 Lab room, `bg.road-between.<area>.<layer>`
 * (tools/art/import_roadbetween_backdrops.py, APPROVED_VARIANTS #215 to #238): the Caravan Camp, the
 * Meltwater Gorge, the Old Arch Bridge, the Cache Hut, the Lantern Pass Shelter and the Pass Gate.
 */
export const RB_ROOM_AREA: Readonly<Record<string, string>> = {
  'lab-m38-passtout': 'gorge',
  'lab-m38-staffguide': 'gorge',
  'lab-m38-cratelifter': 'camp',
  'lab-m38-crate-recovered': 'camp',
  'lab-m38-whistle': 'shelter',
  'lab-m38-racket': 'bridge',
  'lab-m38-ren-1': 'gate',
  'lab-m38-ren-2': 'gate',
  'lab-m38-ren': 'gate',
  'lab-m38-escort': 'gorge',
  'lab-m38-custody': 'cache',
  'lab-m38-custody-coop': 'cache',
  // M38d: the Chronicle's rooms (spec §4) and the Academy drill.
  'rb-fee-at-dawn': 'camp',
  'rb-scattered-crates': 'gorge',
  'rb-rockfall-detour': 'gorge',
  'rb-old-arch-bridge': 'bridge',
  'rb-returned-fees': 'cache',
  'rb-shelter-ambush': 'shelter',
  'rb-lantern-post': 'shelter',
  'rb-pass-gate': 'gate',
  'rb-drill-chosen-road': 'gorge',
};

/** Every backdrop layer id of the six places (the manifest test). */
export function roadBetweenLayerIds(): string[] {
  return ['camp', 'gorge', 'bridge', 'cache', 'shelter', 'gate'].flatMap((a) =>
    ['far', 'mid', 'floor', 'fg'].map((x) => `bg.road-between.${a}.${x}`),
  );
}

/**
 * M38d (spec §12): the Chronicle's link per beat (the ambience bed and the score's part):
 * the Caravan Camp, the Meltwater Gorge with the bridge and the Cache Hut, the Lantern Pass.
 */
export const ROAD_BETWEEN_BEAT_LINK: Readonly<Record<string, 'camp' | 'gorge' | 'pass'>> = {
  'fee-at-dawn': 'camp',
  'scattered-crates': 'gorge',
  'rockfall-detour': 'gorge',
  'old-arch-bridge': 'gorge',
  'returned-fees': 'gorge',
  'shelter-ambush': 'pass',
  'lantern-post': 'pass',
  'pass-gate': 'pass',
};

/**
 * M38d (spec §12): the score in a Chronicle run. M01 *The First Contract* in the Caravan Camp,
 * M02 *Over the Old Pass* part 1 in the gorge and on the bridge and part 2 (*Lantern Shelter*)
 * on the pass, M03 at the Pass Gate (*Toll of the Staff*, *No Guide Left* by Ren Qiao's phase,
 * *Custody* once she is held) and M04 *Nothing Taken, Nothing Owed* on the results.
 */
export function roadBetweenBeatMusic(
  beatId: string,
  o: { results?: boolean; phase?: number; custody?: boolean } = {},
): { cue: string; state: string } | null {
  if (o.results) return { cue: 'mus.road-between.nothing-taken', state: 'ending' };
  if (beatId === 'pass-gate') {
    if (o.custody) return { cue: REN_QIAO_CUE, state: 'custody' };
    if (o.phase !== undefined)
      return { cue: REN_QIAO_CUE, state: REN_QIAO_PHASE_STATES[o.phase] ?? 'toll' };
  }
  const link = ROAD_BETWEEN_BEAT_LINK[beatId];
  if (!link) return null;
  if (link === 'camp') return { cue: 'mus.road-between.first-contract', state: 'camp' };
  return { cue: 'mus.road-between.old-pass', state: link === 'gorge' ? 'gorge' : 'shelter' };
}
