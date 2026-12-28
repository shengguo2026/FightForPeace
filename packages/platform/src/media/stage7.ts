import {
  HIDDEN_LEDGER,
  HL_LEDGERS,
  applyHl,
  hiddenLedgerInserts,
  newHlRecord,
  type HlEvent,
  type HlInsert,
  type HlRecord,
} from '@ffp/sim';
import type { CinematicDef, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { TitleLoopDef } from './medicineroad';
import type { MusicCueDef } from './music';
import { STAGE7_AMBIENCE_BEDS } from './stage7sfx';

/**
 * M39a Stage 7 *The Hidden Ledger* frame (plan docs/superpowers/plans/2026-12-27-m39a-stage7-
 * frame.md, decisions 5–10; spec 1.1 §4, §20, §25.4, §25.5): the S7-F01 loop behind the stage
 * select entry, the briefing's drawn labels (the six links, the three records by their neutral
 * names and Sheng Guo's four priorities), both still sequences with the selected heroes'
 * portraits and lines and the ending's record inserts, and the *Lines behind the Ledger* score
 * with its twelve stingers. M39e plays them from the stage; until then the stage select, the
 * briefing preview and the Lab's *Stage 7* panel use them.
 *
 * Guardrail: the asset ids (`story.stage7.*`, `mus.stage7.*`) and the cinematic ids are stable
 * (spec §25.4); never rename them.
 */

/** S7-F01: the Meridian Forum's empty colonnade and wet plaza at grey dawn (7.96 s, seamless). */
export const S7_F01: TitleLoopDef = {
  clip: 'cine.stage7.title-loop',
  still: 'story.stage7.title-loop',
};

/** The heroes Stage 7 offers (spec §4, §25.1), in roster order. */
export const S7_HEROES = ['mountain', 'river', 'wind', 'fire', 'kael'] as const;

const NARRATOR = 'speaker.narrator';
const ELDER = 'speaker.elder';
const TOMAS = 'speaker.tomas';
const DENG = 'speaker.denghao';
const RUAN = 'speaker.ruanqiu';
const KAEL = 'speaker.kael';
const XU = 'speaker.xulian';

const l = (n: string) => `s7.line.${n}`;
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

/** A still-sequence shot: `story.stage7.<code>` cross-fading to its `-end` picture. */
const scene = (
  code: string,
  ms: number,
  lines: readonly [string, string][],
  extra: Partial<ShotDef> = {},
) =>
  ({
    id: `shot.stage7.${code}`,
    still: `story.stage7.${code}`,
    end: `story.stage7.${code}-end`,
    ms,
    cues: cues(ms, lines),
    ...extra,
  }) satisfies ShotDef;

/** An insert the record earns (story state `hlInsert.<id>` 1). */
const insert = (id: HlInsert): ShotDef => ({
  id: `shot.stage7.${id}`,
  still: `story.stage7.${id}`,
  ms: 6000,
  cues: cues(6000, [[l(id), NARRATOR]]),
  when: [{ key: `hlInsert.${id}`, atLeast: 1 }],
});

/**
 * The heroes who speak over a shot: the selected Stage 7 heroes, at most two, in pick order;
 * with none chosen (the Museum, a Lab preview with other heroes) Kael speaks, as he is in every
 * still (spec §25.5).
 */
export function stage7Speakers(heroes: readonly string[]): string[] {
  const who = heroes.filter((h) => (S7_HEROES as readonly string[]).includes(h)).slice(0, 2);
  return who.length ? who : ['kael'];
}
const heroLines = (shot: string, who: readonly string[]): [string, string][] =>
  who.map((h) => [l(`${shot}.${h}`), `speaker.${h}`]);

/**
 * *Converging Testimony* (spec §4, §25.5; about 30 s, no speech in the pictures, captions only):
 * CT01 records locked in an empty office at night; CT02 freight diverted in the rain; CT03 Tomas
 * arriving unarmed at the Council checkpoint; CT04 the Wayfarer Watch taking the witness calls,
 * with the selected heroes' portraits and lines. Nothing in it names the Compact or the leaders
 * (decision 10's lint).
 */
export function convergingTestimony(heroes: readonly string[] = []): CinematicDef {
  const who = stage7Speakers(heroes);
  return {
    id: 'cine.stage7.converging-testimony',
    music: { cue: 'mus.stage7.converging-testimony', state: 'intro' },
    shots: [
      scene('ct01', 7000, [[l('ct01'), NARRATOR]]),
      scene('ct02', 7000, [[l('ct02'), NARRATOR]]),
      scene('ct03', 7500, [
        [l('ct03a'), NARRATOR],
        [l('ct03b'), TOMAS],
      ]),
      scene('ct04', 8500, [[l('ct04'), NARRATOR], ...heroLines('ct04', who)], {
        portraits: who,
      }),
    ],
  };
}
/** The opening with no hero chosen (Museum Cinema, the manifest test). */
export const S7_CONVERGING_TESTIMONY: CinematicDef = convergingTestimony();

/**
 * *The Name behind the Ledger* (spec §20, §25.5): NB01 Silas Kern in custody; I08 when any purge
 * step completed; NB02 the proof secured, with the selected heroes' lines; I01 the three keys
 * (every valid clear); I02 all three Preserved or I03 a reconstructed record; I04 every voice
 * safe; I05 the emergency exit; I06 and I07 each branch; NB03 Tomas's statement; NB04 Kael's own
 * road; NB05 Xu Lian's notice; NB06 preparing for what comes next, with the heroes' lines.
 */
export function nameBehindTheLedger(heroes: readonly string[] = []): CinematicDef {
  const who = stage7Speakers(heroes);
  return {
    id: 'cine.stage7.name-behind-the-ledger',
    music: { cue: 'mus.stage7.name-behind', state: 'coda' },
    shots: [
      scene('nb01', 9000, [
        [l('nb01a'), NARRATOR],
        [l('nb01b'), DENG],
      ]),
      insert('i08'),
      scene('nb02', 9500, [[l('nb02'), RUAN], ...heroLines('nb02', who)], { portraits: who }),
      ...(['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'] as const).map(insert),
      scene('nb03', 10000, [
        [l('nb03a'), TOMAS],
        [l('nb03b'), TOMAS],
      ]),
      scene('nb04', 9000, [
        [l('nb04a'), KAEL],
        [l('nb04b'), NARRATOR],
      ]),
      scene('nb05', 9000, [
        [l('nb05a'), NARRATOR],
        [l('nb05b'), XU],
      ]),
      scene('nb06', 9500, [[l('nb06'), ELDER], ...heroLines('nb06', who)], {
        portraits: ['elder', ...who],
      }),
    ],
  };
}
/** The ending with no hero chosen (Museum Cinema, the manifest test). */
export const S7_NAME_BEHIND_THE_LEDGER: CinematicDef = nameBehindTheLedger();

/** Both cinematics in story order (Museum Cinema, M39e). */
export const STAGE7_CHAPTERS: readonly CinematicDef[] = [
  S7_CONVERGING_TESTIMONY,
  S7_NAME_BEHIND_THE_LEDGER,
];

/** The story state that shows a record's inserts in *The Name behind the Ledger*. */
export function stage7InsertState(inserts: readonly HlInsert[]): StoryState {
  return Object.fromEntries(inserts.map((id) => [`hlInsert.${id}`, 1]));
}

/**
 * Plan decision 10 (spec §25.4): a record's shown name. Before authentication the neutral name
 * (`s7.ledger.<id>.neutral`: Acquisition Ledger, Operations Register, Strategy Memorandum); after
 * it the named one (`s7.ledger.<id>.named`).
 */
export function ledgerName(id: string, authenticated: boolean): string {
  return `s7.ledger.${id.replace('ledger.', '')}.${authenticated ? 'named' : 'neutral'}`;
}

// --- the Lab's records (plan decision 6) -----------------------------------------------------

type Step = [HlEvent, string];

/** Applies a list of (change, source) pairs; a refused change is a bug in the list. */
function play(steps: readonly Step[]): HlRecord {
  let r = newHlRecord();
  for (const [e, src] of steps) {
    const x = applyHl(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
/** A ledger secured after `erasures` completed erasures (0 Preserved, 1 Reconstructed, 2 Core). */
const secure = (ledger: number, erasures = 0): Step[] => [
  [{ kind: 'identify', ledger }, 'hero'],
  ...Array.from({ length: erasures }, (): Step[] => [
    [{ kind: 'erasure-start', ledger }, 'eraser'],
    [{ kind: 'erasure-complete', ledger }, 'eraser'],
  ]).flat(),
  [{ kind: 'stabilize', ledger }, 'hero'],
  [{ kind: 'secure', ledger }, 'hero'],
];
/** A group taken to Council Safe after `actions` completed route actions. */
const safe = (group: number, actions = 0): Step[] => [
  [{ kind: 'route-authorize', group }, 'hero'],
  ...Array.from({ length: actions }, (): Step => [{ kind: 'route-action', group }, 'grabber']),
  [{ kind: 'transfer', group }, 'canon'],
  [{ kind: 'council-safe', group }, 'canon'],
];
const branch = (b: number): Step[] =>
  Array.from({ length: 1 + HIDDEN_LEDGER.branches[b]!.steps.length }, (): Step => [
    { kind: 'branch-step', branch: b },
    'hero',
  ]);
const purge = (n: number): Step[] =>
  Array.from({ length: n }, (): Step => [{ kind: 'purge-step' }, 'silas']);
/** A valid clear: the ledgers with the given erasures, the groups with the given actions. */
const finish = (
  o: { erasures?: number[]; actions?: number[]; purge?: number; branches?: number[] } = {},
): HlRecord =>
  play([
    ...HL_LEDGERS.flatMap((_, i) => secure(i, o.erasures?.[i] ?? 0)),
    ...[0, 1, 2].flatMap((g) => safe(g, o.actions?.[g] ?? 0)),
    ...(o.branches ?? []).flatMap(branch),
    [{ kind: 'authenticate' }, 'canon'],
    ...purge(o.purge ?? 0),
    [{ kind: 'capture' }, 'hero'],
  ]);

export interface Stage7LabRecord {
  id: string;
  record: HlRecord;
}

/**
 * The records the Lab's *Stage 7* panel plays the ending with (decision 6): a clean run, one
 * Reconstructed ledger and one Disrupted group, an Essential Core ledger with an Emergency
 * Extracted group and a stopped purge after one step, both branches, and everything at once.
 */
export const S7_LAB_RECORDS: readonly Stage7LabRecord[] = [
  { id: 'clean', record: finish() },
  { id: 'reconstructed', record: finish({ erasures: [1, 0, 0], actions: [0, 1, 0] }) },
  { id: 'core', record: finish({ erasures: [0, 2, 0], actions: [0, 0, 2], purge: 1 }) },
  { id: 'branches', record: finish({ branches: [0, 1] }) },
  {
    id: 'everything',
    record: finish({ erasures: [1, 2, 0], actions: [1, 0, 2], purge: 3, branches: [0, 1] }),
  },
];

/** The inserts and story state of a Lab record. */
export function stage7LabState(id: string): { inserts: HlInsert[]; state: StoryState } {
  const r = S7_LAB_RECORDS.find((x) => x.id === id) ?? S7_LAB_RECORDS[0]!;
  const inserts = hiddenLedgerInserts(r.record);
  return { inserts, state: stage7InsertState(inserts) };
}

// --- the briefing (plan decision 5, spec §4) --------------------------------------------------

/**
 * The briefing backdrop (`story.stage7.brief`, S7-BRIEF: the Forward Office's long table at grey
 * dawn, no people) has no writing. The game draws the six links of the route on a card on the
 * glass wall at the left, the three records by their neutral names over the three grey document
 * crates (the record markers; positions are fractions of the 16:9 picture, measured on the
 * approved still: the crates' tops at about 52 % down, 58 %, 67 % and 77 % across) and Sheng
 * Guo's four priorities on a card at the bottom left.
 */
export const S7_BRIEF_ROUTE = { x: 0.04, y: 0.12, ids: HIDDEN_LEDGER.links } as const;
export const S7_BRIEF_RECORDS: readonly { id: string; x: number; y: number }[] = [
  { id: 'ledger.acquisition', x: 0.582, y: 0.47 },
  { id: 'ledger.operations', x: 0.668, y: 0.42 },
  { id: 'ledger.strategy', x: 0.767, y: 0.47 },
];
/** Sheng Guo's four priorities (spec §4): people, original records, live capture, proportion. */
export const S7_PRIORITIES = [
  's7.priority.1',
  's7.priority.2',
  's7.priority.3',
  's7.priority.4',
] as const;

// --- the score (spec §20, §25.5; plan decision 7) ---------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.stage7.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Lines behind the Ledger* (tools/audio/build_stage7_score.py). Bar counts and tempi are the
 * built loops' (keys as delivered: M01 to M03 in C-sharp minor). M02 and M03 each give two parts
 * in one cue (same tempo, crossfaded on the beat). M39d: Silas's cue (M04, A minor, 136 BPM),
 * one layer for each of his parts and the custody tail.
 */
export const STAGE7_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.stage7.converging-testimony',
    title: 'music.stage7.1',
    bpm: 76,
    beatsPerBar: 4,
    states: {
      title: loop('converging-testimony.title', 8),
      intro: once('converging-testimony.intro', 10),
      office: loop('converging-testimony.office', 16),
    },
  },
  {
    id: 'mus.stage7.ledger-lines',
    title: 'music.stage7.2',
    bpm: 115,
    beatsPerBar: 4,
    states: {
      'locked-offices': loop('ledger-lines.locked-offices', 32),
      'freight-under-seal': loop('ledger-lines.freight-under-seal', 32),
    },
  },
  {
    id: 'mus.stage7.public-face',
    title: 'music.stage7.4',
    bpm: 120,
    beatsPerBar: 4,
    states: {
      'public-face': loop('public-face.public-face', 32),
      'three-keys': loop('public-face.three-keys', 32),
    },
  },
  {
    id: 'mus.stage7.erasure-chief',
    title: 'music.stage7.6',
    bpm: 136,
    beatsPerBar: 4,
    states: {
      access: loop('erasure-chief.access', 32),
      geometry: loop('erasure-chief.geometry', 16),
      redaction: loop('erasure-chief.redaction', 32),
      'closed-file': loop('erasure-chief.closed-file', 24),
      custody: once('erasure-chief.custody', 17),
    },
  },
  {
    id: 'mus.stage7.name-behind',
    title: 'music.stage7.7',
    bpm: 70,
    beatsPerBar: 4,
    states: {
      ending: loop('name-behind.ending', 8),
      coda: once('name-behind.coda', 60),
    },
  },
];

/**
 * The §20 names of the score's moments, in order (the Lab's *Music* list and the Museum Music
 * Hall): each is a cue and state. Cue 6, *The Erasure Chief*, came with Silas in M39d.
 */
export const STAGE7_CUE_NAMES: readonly { title: string; cue: string; state: string }[] = [
  { title: 'music.stage7.1', cue: 'mus.stage7.converging-testimony', state: 'title' },
  { title: 'music.stage7.2', cue: 'mus.stage7.ledger-lines', state: 'locked-offices' },
  { title: 'music.stage7.3', cue: 'mus.stage7.ledger-lines', state: 'freight-under-seal' },
  { title: 'music.stage7.4', cue: 'mus.stage7.public-face', state: 'public-face' },
  { title: 'music.stage7.5', cue: 'mus.stage7.public-face', state: 'three-keys' },
  { title: 'music.stage7.6', cue: 'mus.stage7.erasure-chief', state: 'access' },
  { title: 'music.stage7.7', cue: 'mus.stage7.name-behind', state: 'ending' },
];

/** The five coded ambience beds (spec §25.5), by link; M39e plays them on the route. */
export const STAGE7_AMBIENCE: Readonly<Record<string, string>> = {
  'forward-office': STAGE7_AMBIENCE_BEDS[0],
  consultancy: STAGE7_AMBIENCE_BEDS[1],
  corridor: STAGE7_AMBIENCE_BEDS[0],
  exchange: STAGE7_AMBIENCE_BEDS[2],
  forum: STAGE7_AMBIENCE_BEDS[3],
  archive: STAGE7_AMBIENCE_BEDS[4],
};

/** The twelve event stingers (spec §20; each under 3 s, faded, none like a warning). */
export const STAGE7_STINGERS = {
  checkpoint: 'mus.stage7.sting.checkpoint',
  cleared: 'mus.stage7.sting.cleared',
  'record-secured': 'mus.stage7.sting.record-secured',
  authenticated: 'mus.stage7.sting.authenticated',
  witnesses: 'mus.stage7.sting.witnesses',
  route: 'mus.stage7.sting.route',
  gate: 'mus.stage7.sting.gate',
  robot: 'mus.stage7.sting.robot',
  branch: 'mus.stage7.sting.branch',
  phase: 'mus.stage7.sting.phase',
  resolve: 'mus.stage7.sting.resolve',
  rank: 'mus.stage7.sting.rank',
} as const;
export type Stage7Stinger = keyof typeof STAGE7_STINGERS;

/** Every stable score and stinger id (the manifest test; never renamed). */
export function stage7SoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of STAGE7_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(STAGE7_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still the stage names, with the briefing, the loop's start and the menu picture. */
export function stage7MediaIds(): string[] {
  const shots = [convergingTestimony(['mountain']), nameBehindTheLedger(['mountain'])].flatMap(
    (c) => c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [...new Set([...shots, 'story.stage7.brief', S7_F01.still, 'story.stage7.menu-bg'])];
}

/**
 * M39b (lesson AT4): the Stage 7 place (backdrop area) of each M39 Lab room,
 * `bg.stage7.<place>.<layer>` (tools/art/import_stage7_m39b.py, APPROVED_VARIANTS #198 to #245).
 */
export const S7_ROOM_AREA: Readonly<Record<string, string>> = {
  'lab-m39-ledger': 'consult',
  'lab-m39-records': 'suite',
  'lab-m39-core': 'archive',
  'lab-m39-eraser': 'library',
  'lab-m39-witnesses': 'consult',
  'lab-m39-routes': 'dispatch',
  'lab-m39-wenshou': 'bay',
  'lab-m39-property': 'forum',
  'lab-m39-handover': 'forward',
  // M39c: the crew in the cleanup suite, Forum security on the Forum floor, the lifts and
  // carts in the dispatch hall, the Index in the archive, the Captain in the library; the
  // cargo bike corridor on its own place.
  'lab-m39-crew': 'suite',
  'lab-m39-formation': 'gallery',
  'lab-m39-forum': 'forum',
  'lab-m39-freight': 'dispatch',
  'lab-m39-index': 'archive',
  'lab-m39-captain': 'library',
  'pursuit-s7': 'corridor',
  // M39d: the Three Keys and Silas in the key hall.
  'lab-m39-keys': 'keyhall',
  'lab-m39-silas-1': 'keyhall',
  'lab-m39-silas-2': 'keyhall',
  'lab-m39-silas-3': 'keyhall',
  'lab-m39-silas-4': 'keyhall',
  'lab-m39-silas': 'keyhall',
  // M39e: the stage's rooms, one place each, in route order (spec §3).
  's7-forward-office': 'forward',
  's7-safe-route': 'consult',
  's7-voices-behind-the-door': 'maint',
  's7-acquisition-ledger': 'suite',
  's7-dispatch-floor': 'dispatch',
  's7-orders-in-transit': 'bay',
  's7-routes-of-the-forgotten': 'gallery',
  's7-public-wing': 'forum',
  's7-strategy-index': 'library',
  's7-hidden-ledger': 'archive',
  's7-three-keys': 'keyhall',
  's7-silas-kern': 'keyhall',
};

/** The twelve Stage 7 places (spec §2), in route order. */
export const S7_PLACES = [
  'forward',
  'consult',
  'suite',
  'corridor',
  'dispatch',
  'gallery',
  'bay',
  'maint',
  'forum',
  'library',
  'archive',
  'keyhall',
] as const;

/** Every backdrop layer id of the twelve places (the manifest test). */
export function stage7LayerIds(): string[] {
  return S7_PLACES.flatMap((a) => ['far', 'mid', 'floor', 'fg'].map((x) => `bg.stage7.${a}.${x}`));
}

/** M39e: the link each Stage 7 beat belongs to (the ambience bed, spec §3, §25.5). */
export const STAGE7_BEAT_LINK: Readonly<Record<string, string>> = {
  'forward-office': 'forward-office',
  'safe-route': 'consultancy',
  'voices-behind-the-door': 'consultancy',
  'acquisition-ledger': 'consultancy',
  'cleanup-convoy': 'corridor',
  'dispatch-floor': 'exchange',
  'orders-in-transit': 'exchange',
  'routes-of-the-forgotten': 'exchange',
  'public-wing': 'forum',
  'strategy-index': 'forum',
  'hidden-ledger': 'archive',
  'three-keys': 'archive',
  'silas-kern': 'archive',
};

const SILAS_STATES = ['access', 'geometry', 'redaction', 'closed-file'] as const;

/**
 * M39e (Stage 7 §20, plan decision 9): *Lines behind the Ledger* on the route. The Forward
 * Office plays *Converging Testimony*'s office loop; the consultancy *Locked Offices*; the
 * corridor and the exchange *Freight under Seal*; the forum and the Hidden Ledger *The Public
 * Face*; the Three Keys its own part; Silas's room follows his phase and his custody; the
 * results play *The Name behind the Ledger*.
 */
export function stage7BeatMusic(
  beatId: string,
  o: { results?: boolean; phase?: number; custody?: boolean } = {},
): { cue: string; state: string } | null {
  if (o.results) return { cue: 'mus.stage7.name-behind', state: 'ending' };
  if (beatId === 'silas-kern') {
    if (o.custody) return { cue: 'mus.stage7.erasure-chief', state: 'custody' };
    return {
      cue: 'mus.stage7.erasure-chief',
      state: SILAS_STATES[Math.max(0, Math.min(3, o.phase ?? 0))]!,
    };
  }
  if (beatId === 'three-keys') return { cue: 'mus.stage7.public-face', state: 'three-keys' };
  const link = STAGE7_BEAT_LINK[beatId];
  if (!link) return null;
  if (link === 'forward-office') return { cue: 'mus.stage7.converging-testimony', state: 'office' };
  if (link === 'consultancy') return { cue: 'mus.stage7.ledger-lines', state: 'locked-offices' };
  if (link === 'corridor' || link === 'exchange')
    return { cue: 'mus.stage7.ledger-lines', state: 'freight-under-seal' };
  return { cue: 'mus.stage7.public-face', state: 'public-face' };
}
