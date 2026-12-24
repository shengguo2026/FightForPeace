import {
  TABLET,
  VS_ITEMS,
  applyVs,
  newVsRecord,
  surveyInserts,
  type VsEvent,
  type VsInsert,
  type VsRecord,
} from '@ffp/sim';
import type { CinematicDef, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { TitleLoopDef } from './medicineroad';
import type { MusicCueDef } from './music';
import { VANISHING_SURVEY_AMBIENCE_BEDS } from './vanishingsurveysfx';

/**
 * M37a *The Vanishing Survey* frame (plan docs/superpowers/plans/2026-12-23-m37a-vanishing-
 * survey-frame.md, decisions 5–9; spec §28, §29, §34.6): the VS-F01 loop behind the case page,
 * the briefing's drawn labels (the manifest board's five items, the map's five links and Wen
 * Shuyi's three priorities), both still sequences with the ending's record inserts, and the
 * *Lines That Must Remain* score with its fifteen stingers. M37d plays them from the mission;
 * until then the case page and the Lab's *Vanishing Survey* panel use them.
 *
 * Guardrail: the asset ids (`story.vanishing-survey.*`, `mus.vanishing-survey.*`) and the
 * cinematic ids are stable (§34.7); never rename them.
 */
export const VANISHING_SURVEY_ID = 'curated.vanishing-survey';

/** VS-F01: the empty Old Cuiling Cableway at first light after rain (8 s, seamless). */
export const VS_F01: TitleLoopDef = {
  clip: 'cine.vanishing-survey.f01',
  still: 'story.vanishing-survey.f01-start',
};
/** The Hub card's key art (KEYART-VS-TITLE, #231). */
export const VS_CARD_STILL = 'keyart-vs-card';

const NARRATOR = 'speaker.narrator';
// The engineer of §34.5 (温淑仪), not Stage 4's archivist (温书仪, `speaker.wenshuyi`): the
// English and German names are spelled the same, so the speaker id differs.
const WEN = 'speaker.vs-wenshuyi';
const PAN = 'speaker.panyue';
const DENG = 'speaker.denghao';
const IVO = 'speaker.ivo';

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
const l = (n: string) => `vs.line.${n}`;

/** A still-sequence shot: `story.vanishing-survey.<code>` cross-fading to its `-end` picture. */
const scene = (code: string, ms: number, cues: SubtitleCue[], extra: Partial<ShotDef> = {}) =>
  ({
    id: `shot.vanishing-survey.${code}`,
    still: `story.vanishing-survey.${code}`,
    end: `story.vanishing-survey.${code}-end`,
    ms,
    cues,
    ...extra,
  }) satisfies ShotDef;
/** A single picture (an insert). */
const still = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.vanishing-survey.${code}`,
  still: `story.vanishing-survey.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

/** The heroes who may speak over LP03 (the pool of §34.1), in roster order. */
export const VS_HEROES = ['mountain', 'river', 'wind', 'fire', 'lin-lan'] as const;

/**
 * LP03, the route traced on a blank map (§34.6: no still shows a playable hero): the selected
 * heroes' portraits and their own lines over the picture, one after the other. With no hero
 * (the Museum, a Lab preview) the narrator says it.
 */
function routeTrace(heroes: readonly string[]): ShotDef {
  const speakers = heroes.filter((h) => (VS_HEROES as readonly string[]).includes(h)).slice(0, 2);
  const ms = 8000;
  const cues =
    speakers.length === 0
      ? one(ms, l('lp03'), NARRATOR)
      : speakers.length === 1
        ? one(ms, l(`lp03.${speakers[0]}`), `speaker.${speakers[0]}`)
        : two(
            ms,
            4100,
            [l(`lp03.${speakers[0]}`), `speaker.${speakers[0]}`],
            [l(`lp03.${speakers[1]}`), `speaker.${speakers[1]}`],
          );
  return scene('lp03', ms, cues, speakers.length ? { portraits: speakers } : {});
}

/**
 * *Lines That Protect* (§28.1, §34.6): the emptied depot rack, the manifest table with five
 * case outlines, the route traced on a blank map with the selected heroes' lines; about 22 s,
 * silent but for M01 and the lines.
 */
export function linesThatProtect(heroes: readonly string[] = []): CinematicDef {
  return {
    id: 'cine.vanishing-survey.lines-that-protect',
    music: { cue: 'mus.vanishing-survey.missing-measure', state: 'intro' },
    shots: [
      scene('lp01', 7000, one(7000, l('lp01'), WEN)),
      scene('lp02', 7000, one(7000, l('lp02'), WEN)),
      routeTrace(heroes),
    ],
  };
}
/** The opening with no hero lines (Museum Cinema, the manifest test). */
export const VS_LINES_THAT_PROTECT: CinematicDef = linesThatProtect();

/**
 * *Every Line Restored* (§28.3): Ivo in live custody with Deng Hao and the Council officer,
 * the cases loaded into the Council survey van, the inserts the record earns (story state
 * `vsInsert.<id>` 1, decision 7), a sensor back on the slope, and the market at evening.
 */
export const VS_EVERY_LINE_RESTORED: CinematicDef = {
  id: 'cine.vanishing-survey.every-line-restored',
  music: { cue: 'mus.vanishing-survey.every-line-restored', state: 'coda' },
  shots: [
    scene('er01', 9000, two(9000, 4600, [l('er01a'), DENG], [l('er01b'), IVO])),
    scene('er02', 9000, two(9000, 4600, [l('er02a'), PAN], [l('er02b'), WEN])),
    ...(['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'] as const).map((id) =>
      still(id, 6000, one(6000, l(id), NARRATOR), [{ key: `vsInsert.${id}`, atLeast: 1 }]),
    ),
    scene('er03', 9000, two(9000, 4600, [l('er03a'), WEN], [l('er03b'), NARRATOR])),
    scene('er04', 9000, two(9000, 4600, [l('er04a'), PAN], [l('er04b'), NARRATOR])),
  ],
};

/** Both cinematics in story order (Museum Cinema, M37d). */
export const VANISHING_SURVEY_CHAPTERS: readonly CinematicDef[] = [
  VS_LINES_THAT_PROTECT,
  VS_EVERY_LINE_RESTORED,
];

/** The story state that shows a record's inserts in *Every Line Restored*. */
export function surveyInsertState(inserts: readonly VsInsert[]): StoryState {
  return Object.fromEntries(inserts.map((id) => [`vsInsert.${id}`, 1]));
}

// --- the Lab's records (plan decision 6) -----------------------------------------------------

type Step = [VsEvent, string];

/** Applies a list of (change, source) pairs; a refused change is a bug in the list. */
function play(steps: readonly Step[]): VsRecord {
  let r = newVsRecord();
  for (const [e, src] of steps) {
    const x = applyVs(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const A = VS_ITEMS.indexOf('case.sensor-a');
const B = VS_ITEMS.indexOf('case.sensor-b');
const ITEMS = VS_ITEMS.map((_, i) => i);
/** Inspect, mark genuine, tag and hand over an item where it lies. */
const recover = (item: number): Step[] => [
  [{ kind: 'inspect', target: { item } }, 'hero'],
  [{ kind: 'mark', target: { item }, as: 'genuine' }, 'hero'],
  [{ kind: 'tag', item, owner: 0 }, 'hero'],
  [{ kind: 'handoff', item }, 'canon'],
];
/** A carrier lifts the item and throws it (Scuffed), then drops it; `hook` drags it too (Damaged). */
const worn = (item: number, hook: boolean): Step[] => [
  [{ kind: 'pickup', item }, 'decoycarrier'],
  [{ kind: 'rough-transfer', item }, 'decoycarrier'],
  ...(hook ? ([[{ kind: 'hook-drag', item }, 'hookrunner']] as Step[]) : []),
  [{ kind: 'drop', item }, 'hero'],
];
const cleared: Step[] = [0, 1, 2].flatMap((group) => [
  [{ kind: 'evacuate', group }, 'hero'] as Step,
  [{ kind: 'clear', group }, 'canon'] as Step,
]);
const finish = (before: Step[] = [], after: Step[] = []): VsRecord =>
  play([...before, ...ITEMS.flatMap(recover), ...cleared, [{ kind: 'capture' }, 'hero'], ...after]);
const market: Step[] = [
  [{ kind: 'property', ledger: 1 }, 'hero'],
  [{ kind: 'property', ledger: 1 }, 'hero'],
];
const branches: Step[] = [
  [{ kind: 'branch', branch: 0 }, 'hero'],
  [{ kind: 'branch', branch: 1 }, 'hero'],
];

export interface SurveyLabRecord {
  id: string;
  record: VsRecord;
}

/**
 * The records the Lab's *Vanishing Survey stills* entry plays the ending with (decision 6): a
 * clean run, one Scuffed case, one Damaged case with a Disturbed market, both branches, and
 * everything at once.
 */
export const VS_LAB_RECORDS: readonly SurveyLabRecord[] = [
  { id: 'clean', record: finish() },
  { id: 'scuffed', record: finish(worn(A, false)) },
  { id: 'damaged', record: finish(worn(B, true), market) },
  { id: 'branches', record: finish([], branches) },
  {
    id: 'everything',
    record: finish([...worn(A, false), ...worn(B, true)], [...market, ...branches]),
  },
];

/** The inserts and story state of a Lab record. */
export function surveyLabState(id: string): { inserts: VsInsert[]; state: StoryState } {
  const r = VS_LAB_RECORDS.find((x) => x.id === id) ?? VS_LAB_RECORDS[0]!;
  const inserts = surveyInserts(r.record);
  return { inserts, state: surveyInsertState(inserts) };
}

// --- the briefing (plan decision 5) ------------------------------------------------------------

/**
 * The briefing backdrop (`story.vanishing-survey.brief`, VS-BRIEF, the depot office) has no
 * writing; the game draws the manifest board's five item names, the map's five link names and
 * Wen Shuyi's three priorities over it. Positions are fractions of the 16:9 picture, measured
 * on the approved still: the board spans 50–79 % across and 16–62 % down (three cases above,
 * the long Archive and the slim Tablet below), the contour map 81–98 % across and 18–58 % down
 * with the river climbing from bottom left to top right.
 */
export const VS_BRIEF_ITEMS: readonly { id: string; x: number; y: number }[] = [
  { id: VS_ITEMS[0]!, x: 0.555, y: 0.405 },
  { id: VS_ITEMS[1]!, x: 0.63, y: 0.405 },
  { id: VS_ITEMS[2]!, x: 0.735, y: 0.43 },
  { id: VS_ITEMS[3]!, x: 0.585, y: 0.585 },
  { id: VS_ITEMS[TABLET]!, x: 0.72, y: 0.585 },
];
/** The five links up the map's river, Depot to Station. */
export const VS_BRIEF_LINKS: readonly { id: string; x: number; y: number }[] = [
  { id: 'depot', x: 0.845, y: 0.53 },
  { id: 'yard', x: 0.87, y: 0.445 },
  { id: 'market', x: 0.895, y: 0.36 },
  { id: 'incline', x: 0.925, y: 0.285 },
  { id: 'station', x: 0.95, y: 0.215 },
];
/** Wen Shuyi's three priorities, drawn as a card on the plain wall below the board. */
export const VS_BRIEF_PRIORITIES = {
  x: 0.6,
  y: 0.7,
  ids: ['vs.brief.priority.people', 'vs.brief.priority.cases', 'vs.brief.priority.evidence'],
} as const;

// --- the score (§29, VS-12) --------------------------------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.vanishing-survey.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Lines That Must Remain* (tools/audio/build_vanishingsurvey_score.py). Bar counts and tempi
 * are the built loops'. M02 and M03 each have two parts in one cue (same tempo); Ivo's cue
 * follows his three phases, *Final Appraisal* and his custody from the standalone 04A–04E
 * files, all in F-sharp minor at 130 BPM.
 */
export const VANISHING_SURVEY_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.vanishing-survey.missing-measure',
    title: 'music.vanishing-survey.1',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      brief: loop('missing-measure.brief', 12),
      intro: once('missing-measure.intro', 9),
      depot: loop('missing-measure.depot', 16),
    },
  },
  {
    id: 'mus.vanishing-survey.false-consignment',
    title: 'music.vanishing-survey.2',
    bpm: 115,
    beatsPerBar: 4,
    states: {
      yard: loop('false-consignment.yard', 32),
      market: loop('false-consignment.market', 32),
    },
  },
  {
    id: 'mus.vanishing-survey.above-the-old-cable',
    title: 'music.vanishing-survey.3',
    bpm: 116,
    beatsPerBar: 4,
    states: {
      incline: loop('above-the-old-cable.incline', 32),
      station: loop('above-the-old-cable.station', 24),
    },
  },
  {
    id: 'mus.vanishing-survey.brokers-last-lift',
    title: 'music.vanishing-survey.4',
    bpm: 130,
    beatsPerBar: 4,
    states: {
      inventory: loop('brokers-last-lift.inventory', 32),
      counter: loop('brokers-last-lift.counter', 32),
      'last-cable': loop('brokers-last-lift.last-cable', 24),
      final: loop('brokers-last-lift.final', 32),
      custody: once('brokers-last-lift.custody', 12),
    },
  },
  {
    id: 'mus.vanishing-survey.every-line-restored',
    title: 'music.vanishing-survey.5',
    bpm: 70,
    beatsPerBar: 4,
    states: {
      ending: loop('every-line-restored.ending', 12),
      coda: once('every-line-restored.coda', 60),
    },
  },
];
export const IVO_CUE = 'mus.vanishing-survey.brokers-last-lift';
/** Ivo's phase (0 Reinforced Inventory, 1 Appraiser's Counter, 2 The Last Cable, 3 Final Appraisal). */
export const IVO_PHASE_STATES = ['inventory', 'counter', 'last-cable', 'final'] as const;

/** The five coded ambience beds (VS-25), by link; M37d plays them on the route. */
export const VANISHING_SURVEY_AMBIENCE: Readonly<Record<string, string>> = {
  depot: VANISHING_SURVEY_AMBIENCE_BEDS[0],
  yard: VANISHING_SURVEY_AMBIENCE_BEDS[1],
  market: VANISHING_SURVEY_AMBIENCE_BEDS[2],
  incline: VANISHING_SURVEY_AMBIENCE_BEDS[3],
  station: VANISHING_SURVEY_AMBIENCE_BEDS[4],
};

/**
 * The fifteen event stingers (§29; each under 3 s, faded, with a caption). None is like a
 * warning, and none differs for a genuine case and a decoy.
 */
export const VANISHING_SURVEY_STINGERS = {
  checkpoint: 'mus.vanishing-survey.sting.checkpoint',
  manifest: 'mus.vanishing-survey.sting.manifest',
  cleared: 'mus.vanishing-survey.sting.cleared',
  resolved: 'mus.vanishing-survey.sting.resolved',
  tagged: 'mus.vanishing-survey.sting.tagged',
  group: 'mus.vanishing-survey.sting.group',
  branch: 'mus.vanishing-survey.sting.branch',
  cart: 'mus.vanishing-survey.sting.cart',
  sealed: 'mus.vanishing-survey.sting.sealed',
  phase: 'mus.vanishing-survey.sting.phase',
  brake: 'mus.vanishing-survey.sting.brake',
  resolve: 'mus.vanishing-survey.sting.resolve',
  rank: 'mus.vanishing-survey.sting.rank',
  atlas: 'mus.vanishing-survey.sting.atlas',
  preview: 'mus.vanishing-survey.sting.preview',
} as const;
export type VanishingSurveyStinger = keyof typeof VANISHING_SURVEY_STINGERS;

/** Every stable score, stinger and loop id (the manifest test; never renamed). */
export function vanishingSurveySoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of VANISHING_SURVEY_MUSIC)
    for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(VANISHING_SURVEY_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still the mission names, with the briefing and the loop's start (manifest test). */
export function vanishingSurveyMediaIds(): string[] {
  const shots = [linesThatProtect(['mountain', 'river']), VS_EVERY_LINE_RESTORED].flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [...new Set([...shots, 'story.vanishing-survey.brief', VS_F01.still])];
}

// --- M37d: the route's places, music by beat and ambience by link ------------------------------

/**
 * The backdrop area of each Vanishing Survey arena and of the M37 Lab rooms of the same places
 * (`bg.vanishing-survey.<area>.<layer>`, imported by tools/art/import_vanishingsurvey_m37d.py
 * from environments/vanishingsurvey).
 */
export const VS_ROOM_AREA: Readonly<Record<string, string>> = {
  'vs-depot': 'depot',
  'vs-false-consignment': 'yard',
  'vs-shutter-transfer': 'yard',
  'vs-warning-bench': 'bench',
  'vs-clear-the-terraces': 'market',
  'vs-archive-switchback': 'switchback',
  'vs-freight-rise': 'incline',
  'vs-counterweight': 'incline',
  'vs-routes-margin': 'margin',
  'vs-sorting-hall': 'station',
  'vs-seal-lift': 'station',
  'vs-ivo': 'lift',
  // M37d: the Survey Recovery Drill's lift room.
  'vs-drill-lift': 'lift',
  // The M37 Lab rooms of the same places.
  'lab-m37-depot': 'depot',
  'lab-m37-market': 'market',
  'lab-m37-property': 'market',
  'lab-m37-cablecar': 'incline',
  'lab-m37-crane': 'incline',
  'lab-m37-ivo-1': 'lift',
  'lab-m37-ivo-2': 'lift',
  'lab-m37-ivo-3': 'lift',
  'lab-m37-ivo': 'lift',
};

/** Every backdrop layer id the route draws (the manifest test). */
export function vanishingSurveyLayerIds(): string[] {
  const areas = [...new Set(Object.values(VS_ROOM_AREA))];
  return areas.flatMap((a) =>
    ['far', 'mid', 'floor', 'fg'].map((x) => `bg.vanishing-survey.${a}.${x}`),
  );
}

/** The ambience bed of an area (each place rides with its link's bed, VS-25). */
export function vanishingSurveyAmbience(area: string | undefined): string | null {
  const link: Record<string, string> = {
    depot: 'depot',
    yard: 'yard',
    bench: 'yard',
    market: 'market',
    switchback: 'market',
    incline: 'incline',
    margin: 'incline',
    station: 'station',
    lift: 'station',
  };
  const l = area ? link[area] : undefined;
  return l ? (VANISHING_SURVEY_AMBIENCE[l] ?? null) : null;
}

/** §29's cue map by beat (explore and fight share the part; Ivo's room follows his phase). */
export const VS_BEAT_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  depot: { cue: 'mus.vanishing-survey.missing-measure', state: 'depot' },
  'false-consignment': { cue: 'mus.vanishing-survey.false-consignment', state: 'yard' },
  'shutter-transfer': { cue: 'mus.vanishing-survey.false-consignment', state: 'yard' },
  'warning-bench': { cue: 'mus.vanishing-survey.false-consignment', state: 'yard' },
  'clear-the-terraces': { cue: 'mus.vanishing-survey.false-consignment', state: 'market' },
  'archive-switchback': { cue: 'mus.vanishing-survey.false-consignment', state: 'market' },
  'freight-rise': { cue: 'mus.vanishing-survey.above-the-old-cable', state: 'incline' },
  counterweight: { cue: 'mus.vanishing-survey.above-the-old-cable', state: 'incline' },
  'routes-margin': { cue: 'mus.vanishing-survey.above-the-old-cable', state: 'incline' },
  'sorting-hall': { cue: 'mus.vanishing-survey.above-the-old-cable', state: 'station' },
  'seal-lift': { cue: 'mus.vanishing-survey.above-the-old-cable', state: 'station' },
  ivo: { cue: IVO_CUE, state: 'inventory' },
};

/**
 * The cue of a beat now: the map above; in Ivo's room his phase, his custody once he is
 * captured; the results play *Every Line Restored*.
 */
export function vanishingSurveyBeatMusic(
  beatId: string,
  o: { results?: boolean; phase?: number; custody?: boolean },
): { cue: string; state: string } | null {
  if (o.results) return { cue: 'mus.vanishing-survey.every-line-restored', state: 'ending' };
  if (beatId === 'ivo' && o.custody) return { cue: IVO_CUE, state: 'custody' };
  if (beatId === 'ivo' && o.phase !== undefined)
    return { cue: IVO_CUE, state: IVO_PHASE_STATES[o.phase] ?? 'inventory' };
  return VS_BEAT_MUSIC[beatId] ?? null;
}
