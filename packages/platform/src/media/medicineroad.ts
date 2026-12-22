import {
  FRAME,
  WHEEL,
  applyMed,
  medicineInserts,
  newMedLedger,
  type MedEvent,
  type MedInsert,
  type MedLedger,
} from '@ffp/sim';
import type { CinematicDef, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { MusicCueDef } from './music';

/**
 * M34a *The Medicine Road* frame (plan docs/superpowers/plans/2026-12-14-m34a-medicine-road-
 * frame.md, decisions 5–8; spec §20, §21, §32.5): the MR-F01 loop behind the case page, the
 * briefing's drawn map labels, case tags and manifest, both still-sequence cinematics with the
 * coda's state inserts, Luo Jian's demand, and the *Roads of Care* score with its five
 * stingers. M34d plays them from the mission; until then the case page, the Lab's *Medicine
 * Road* panel and the Museum-ready ids below use them.
 *
 * Guardrail: the asset ids (`story.medicine-road.*`, `mus.medicine-road.*`) and cinematic ids
 * are stable (§32.4); never rename them.
 */
export const MEDICINE_ROAD_ID = 'curated.medicine-road';

/** A Curated Mission's title loop: the clip and its start still (reduced motion, video off). */
export interface TitleLoopDef {
  clip: string;
  still: string;
}

/** MR-7: the approved MR-F01 forest-switchbacks loop (7.96 s, seamless, with its breeze). */
export const MR_F01: TitleLoopDef = {
  clip: 'cine.medicine-road.f01',
  still: 'story.medicine-road.f01-start',
};
/** The Hub card's key art (KEYART-MR-CARD, #194; M34a showed BL04 until it arrived). */
export const MR_CARD_STILL = 'keyart-mr-card';

const NARRATOR = 'speaker.narrator';
const SU = 'speaker.suwanqing';
const BAI = 'speaker.baijing';
const SHAO = 'speaker.shaomei';
const DENG = 'speaker.denghao';
const LUO = 'speaker.luojian';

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
const l = (n: string) => `mr.line.${n}`;

/** A still-sequence shot: `story.medicine-road.<code>` cross-fading to its `-end` picture. */
const scene = (code: string, ms: number, cues: SubtitleCue[], extra: Partial<ShotDef> = {}) =>
  ({
    id: `shot.medicine-road.${code}`,
    still: `story.medicine-road.${code}`,
    end: `story.medicine-road.${code}-end`,
    ms,
    cues,
    ...extra,
  }) satisfies ShotDef;
/** A single picture (an insert, Luo's demand). */
const still = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.medicine-road.${code}`,
  still: `story.medicine-road.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

/** The heroes who may speak over BL03 (the five of §32.1), in roster order. */
export const MR_HEROES = ['mountain', 'river', 'wind', 'fire', 'lin-lan'] as const;

/**
 * BL03, the bikes ready beside the loaded truck (§32.5: no still shows a playable hero): the
 * selected heroes' portraits and their own lines over the picture, one after the other. With
 * no hero (the Museum, a Lab preview) the narrator says it.
 */
function bikesReady(heroes: readonly string[]): ShotDef {
  const speakers = heroes.filter((h) => (MR_HEROES as readonly string[]).includes(h)).slice(0, 2);
  const ms = 9000;
  const cues =
    speakers.length === 0
      ? one(ms, l('bl03'), NARRATOR)
      : speakers.length === 1
        ? one(ms, l(`bl03.${speakers[0]}`), `speaker.${speakers[0]}`)
        : two(
            ms,
            4600,
            [l(`bl03.${speakers[0]}`), `speaker.${speakers[0]}`],
            [l(`bl03.${speakers[1]}`), `speaker.${speakers[1]}`],
          );
  return scene('bl03', ms, cues, speakers.length ? { portraits: speakers } : {});
}

/**
 * *Before the Long Road* (§20.1): the six cases checked at the Dispatch Yard, Su Wanqing on
 * the remote need, the bikes ready with the selected heroes' lines, the dawn departure.
 */
export function beforeTheLongRoad(heroes: readonly string[] = []): CinematicDef {
  return {
    id: 'cine.medicine-road.before-the-long-road',
    music: { cue: 'mus.medicine-road.dawn-dispatch', state: 'intro' },
    shots: [
      scene('bl01', 9000, two(9000, 4600, [l('bl01a'), BAI], [l('bl01b'), SU])),
      scene('bl02', 9000, two(9000, 4600, [l('bl02a'), SU], [l('bl02b'), SU])),
      bikesReady(heroes),
      scene('bl04', 9000, two(9000, 4600, [l('bl04a'), NARRATOR], [l('bl04b'), NARRATOR])),
    ],
  };
}
/** The opening with no hero lines (Museum Cinema, the manifest test). */
export const MR_BEFORE_THE_LONG_ROAD: CinematicDef = beforeTheLongRoad();

/**
 * *The Road Reaches Them* (§20.4): Luo Jian in custody and assessed, the cases received, the
 * inserts the record earns (story state `mrInsert.<id>` 1), distribution beginning, and the
 * truck readied for the next route.
 */
export const MR_ROAD_REACHES_THEM: CinematicDef = {
  id: 'cine.medicine-road.road-reaches-them',
  music: { cue: 'mus.medicine-road.road-reaches-them', state: 'coda' },
  shots: [
    scene('rr01', 9000, two(9000, 4600, [l('rr01a'), DENG], [l('rr01b'), LUO])),
    scene('rr02', 9000, two(9000, 4600, [l('rr02a'), SHAO], [l('rr02b'), BAI])),
    ...(['i01', 'i02', 'i03', 'i04', 'i05'] as const).map((id) =>
      still(id, 6000, one(6000, l(id), NARRATOR), [{ key: `mrInsert.${id}`, atLeast: 1 }]),
    ),
    scene('rr03', 9000, two(9000, 4600, [l('rr03a'), SHAO], [l('rr03b'), NARRATOR])),
    scene('rr04', 9000, two(9000, 4600, [l('rr04a'), BAI], [l('rr04b'), NARRATOR])),
  ],
};

/** Luo Jian's demand at the clinic street (§20.3): one still with his lines, before his fight. */
export const MR_LUO_DEMAND: CinematicDef = {
  id: 'cine.medicine-road.luo-demand',
  shots: [still('luo-demand', 8000, two(8000, 4200, [l('demanda'), LUO], [l('demandb'), LUO]))],
};

/** Both cinematics in story order (Museum Cinema, M34d). */
export const MEDICINE_ROAD_CHAPTERS: readonly CinematicDef[] = [
  MR_BEFORE_THE_LONG_ROAD,
  MR_ROAD_REACHES_THEM,
];

/** The story state that shows a record's inserts in *The Road Reaches Them*. */
export function medicineInsertState(inserts: readonly MedInsert[]): StoryState {
  return Object.fromEntries(inserts.map((id) => [`mrInsert.${id}`, 1]));
}

// --- the Lab's records (plan decision 7) -----------------------------------------------------

/** Applies a list of (change, source) pairs; a refused change is a bug in the list. */
function play(steps: readonly [MedEvent, string][]): MedLedger {
  let x = newMedLedger(2);
  for (const [e, src] of steps) {
    const r = applyMed(x, e, src);
    if (!r.ok) throw new Error(`${e.kind}: ${r.reason}`);
    x = r.ledger;
  }
  return x;
}
const repairs: [MedEvent, string][] = [
  [{ kind: 'repair-complete', repair: WHEEL }, 'hero'],
  [{ kind: 'repair-complete', repair: FRAME }, 'hero'],
];
const scuff = (i: number): [MedEvent, string][] => [
  [{ kind: 'case-displace', case: i }, 'casesnatch'],
  [{ kind: 'case-scuff', case: i }, 'casesnatch'],
  [{ kind: 'case-recover', case: i }, 'hero'],
];
const damage: [MedEvent, string][] = [[{ kind: 'vehicle-damage' }, 'roadbuilder']];

export interface MedicineLabRecord {
  id: string;
  ledger: MedLedger;
  branches: { beacon: boolean; parcel: boolean };
}

/**
 * The records the Lab's *Medicine Road stills* entry plays the coda with: a clean run, one
 * Scuffed seal, the truck Stabilized, both branches, and everything at once (a Scuffed seal,
 * Stabilized and both branches).
 */
export const MR_LAB_RECORDS: readonly MedicineLabRecord[] = [
  { id: 'clean', ledger: play(repairs), branches: { beacon: false, parcel: false } },
  {
    id: 'scuffed',
    ledger: play([...scuff(3), ...repairs]),
    branches: { beacon: false, parcel: false },
  },
  {
    id: 'stabilized',
    ledger: play([...damage, ...repairs]),
    branches: { beacon: false, parcel: false },
  },
  { id: 'branches', ledger: play(repairs), branches: { beacon: true, parcel: true } },
  {
    id: 'everything',
    ledger: play([...scuff(0), ...damage, ...repairs]),
    branches: { beacon: true, parcel: true },
  },
];

/** The inserts and story state of a Lab record. */
export function labRecordState(id: string): { inserts: MedInsert[]; state: StoryState } {
  const r = MR_LAB_RECORDS.find((x) => x.id === id) ?? MR_LAB_RECORDS[0]!;
  const inserts = medicineInserts(r.ledger, r.branches);
  return { inserts, state: medicineInsertState(inserts) };
}

// --- the briefing (plan decision 5) ------------------------------------------------------------

/**
 * The briefing backdrop (`story.medicine-road.brief`, MR-BRIEF) has no writing; the game draws
 * the route map's place names and the six case tags over it. Positions are fractions of the
 * 16:9 picture, measured on the approved still: the map spans 20–71 % across and 44–61 % down,
 * the tags sit at 63–69 % down.
 */
export const MR_BRIEF_PLACES: readonly { id: string; x: number; y: number }[] = [
  { id: 'yard', x: 0.31, y: 0.455 },
  { id: 'switchbacks', x: 0.4, y: 0.53 },
  { id: 'tunnel', x: 0.5, y: 0.485 },
  { id: 'viaduct', x: 0.565, y: 0.545 },
  { id: 'clinic', x: 0.655, y: 0.585 },
];
/** The six tags' centres across the picture (y 0.66), in case order. */
export const MR_BRIEF_TAGS: readonly number[] = [0.325, 0.383, 0.441, 0.499, 0.558, 0.615];

// --- the score (§21, MR-8) -------------------------------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.medicine-road.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Roads of Care* (tools/audio/build_medicineroad_score.py). Bar counts and tempi are the
 * built loops'. M02 and M03 each have two parts in one cue (same key and tempo, crossfaded on
 * the beat change); Luo Jian's cue follows his three phases and his custody, all on the D
 * tonic.
 */
export const MEDICINE_ROAD_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.medicine-road.dawn-dispatch',
    title: 'music.medicine-road.1',
    bpm: 78,
    beatsPerBar: 4,
    states: {
      brief: loop('dawn-dispatch.brief', 16),
      intro: once('dawn-dispatch.intro', 19),
    },
  },
  {
    id: 'mus.medicine-road.wheels-along-changling',
    title: 'music.medicine-road.2',
    bpm: 110,
    beatsPerBar: 4,
    states: {
      travel: loop('wheels-along-changling.travel', 32),
      blockade: loop('wheels-along-changling.blockade', 32),
    },
  },
  {
    id: 'mus.medicine-road.service-tunnel',
    title: 'music.medicine-road.3',
    bpm: 110,
    beatsPerBar: 4,
    states: {
      tunnel: loop('service-tunnel.tunnel', 32),
      viaduct: loop('service-tunnel.viaduct', 32),
    },
  },
  {
    id: 'mus.medicine-road.roadmasters-demand',
    title: 'music.medicine-road.4',
    bpm: 136,
    beatsPerBar: 4,
    states: {
      run: loop('roadmasters-demand.run', 32, 136),
      baton: loop('roadmasters-demand.baton', 32, 122),
      cornered: loop('roadmasters-demand.cornered', 32, 135),
      custody: once('roadmasters-demand.custody', 17, 136),
    },
  },
  {
    id: 'mus.medicine-road.road-reaches-them',
    title: 'music.medicine-road.5',
    bpm: 74,
    beatsPerBar: 4,
    states: {
      ending: loop('road-reaches-them.ending', 12),
      coda: once('road-reaches-them.coda', 31),
    },
  },
];
export const LUO_CUE = 'mus.medicine-road.roadmasters-demand';
/** Luo Jian's phase (0 Road Closure Run, 1 Baton Interception, 2 Cornered Leader) → state. */
export const LUO_PHASE_STATES = ['run', 'baton', 'cornered'] as const;

/** The four coded ambience beds (MR-20), by area; M34d plays them on the route. */
export const MEDICINE_ROAD_AMBIENCE: Readonly<Record<string, string>> = {
  yard: 'amb.medicine-road.clinic-yard',
  switchbacks: 'amb.medicine-road.forest-wind',
  tunnel: 'amb.medicine-road.tunnel-hum',
  viaduct: 'amb.medicine-road.viaduct-wind',
  clinic: 'amb.medicine-road.clinic-yard',
};

/** The five event stingers (§21; each under 3 s, with a caption). */
export const MEDICINE_ROAD_STINGERS = {
  checkpoint: 'mus.medicine-road.sting.checkpoint',
  repair: 'mus.medicine-road.sting.repair',
  recovered: 'mus.medicine-road.sting.recovered',
  branch: 'mus.medicine-road.sting.branch',
  dismount: 'mus.medicine-road.sting.dismount',
} as const;
export type MedicineRoadStinger = keyof typeof MEDICINE_ROAD_STINGERS;

/** M34d: what the stingers compare between frames (presentation only). */
export interface MedicineStingView {
  /** The beat of the latest checkpoint (-1: none yet). */
  checkpoint: number;
  /** Repairs Completed on the run's Ledger. */
  repairs: number;
  /** Cases Recovered on the run's Ledger. */
  recovered: number;
  /** Branches completed. */
  branches: number;
  /** Luo Jian has dismounted (his second phase reached). */
  dismount: boolean;
}

/**
 * M34d (§21): the stingers between two frames' views (pure): a checkpoint, a repair, a
 * recovery, a branch and Luo's dismount. A view from another world (`prev` null) plays nothing.
 */
export function medicineRoadStingers(
  prev: MedicineStingView | null,
  next: MedicineStingView,
): MedicineRoadStinger[] {
  if (!prev) return [];
  const out: MedicineRoadStinger[] = [];
  if (next.checkpoint !== prev.checkpoint && next.checkpoint >= 0) out.push('checkpoint');
  if (next.repairs > prev.repairs) out.push('repair');
  if (next.recovered > prev.recovered) out.push('recovered');
  if (next.branches > prev.branches) out.push('branch');
  if (next.dismount && !prev.dismount) out.push('dismount');
  return out;
}

/** M34d: the score's cue and state for a beat of the route (§21, plan decision 9). */
export const MEDICINE_ROAD_BEAT_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  'dispatch-test': { cue: 'mus.medicine-road.wheels-along-changling', state: 'travel' },
  'first-bend': { cue: 'mus.medicine-road.wheels-along-changling', state: 'travel' },
  'cedar-rest': { cue: 'mus.medicine-road.wheels-along-changling', state: 'travel' },
  'harrier-run': { cue: 'mus.medicine-road.wheels-along-changling', state: 'blockade' },
  'tunnel-breakdown': { cue: 'mus.medicine-road.service-tunnel', state: 'tunnel' },
  beacon: { cue: 'mus.medicine-road.service-tunnel', state: 'tunnel' },
  'tunnel-exit': { cue: 'mus.medicine-road.service-tunnel', state: 'tunnel' },
  'viaduct-seizure': { cue: 'mus.medicine-road.service-tunnel', state: 'viaduct' },
  'turnout-siege': { cue: 'mus.medicine-road.service-tunnel', state: 'viaduct' },
  'one-more-clinic': { cue: 'mus.medicine-road.service-tunnel', state: 'viaduct' },
  'road-closure': { cue: LUO_CUE, state: 'run' },
  'clinic-gate': { cue: LUO_CUE, state: 'baton' },
};

/** Every stable score, stinger and loop id (the manifest test; never renamed). */
export function medicineRoadSoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of MEDICINE_ROAD_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(MEDICINE_ROAD_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still the mission names, with the briefing and the loop's start (manifest test). */
export function medicineRoadMediaIds(): string[] {
  const shots = [
    beforeTheLongRoad(['mountain', 'river']),
    MR_ROAD_REACHES_THEM,
    MR_LUO_DEMAND,
  ].flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [...new Set([...shots, 'story.medicine-road.brief', MR_F01.still])];
}

// --- the route's places (M34d, plan decision 9) ----------------------------------------------

/**
 * The B7 backdrop area of each Medicine Road arena and of the Harrier Run corridor
 * (`bg.medicineroad.<area>.<layer>`, imported by tools/art/import_medicineroad_media.py from
 * environments/medicineroad): the five links, the two branch places and the turnout apart
 * from the viaduct.
 */
export const MEDICINE_ROAD_ROOM_AREA: Readonly<Record<string, string>> = {
  'mr-dispatch-test': 'yard',
  'mr-first-bend': 'switchbacks',
  'mr-cedar-rest': 'switchbacks',
  'mr-harrier-run': 'switchbacks',
  'mr-tunnel-breakdown': 'tunnel',
  'mr-beacon': 'beacon',
  'mr-tunnel-exit': 'tunnel',
  'mr-viaduct-seizure': 'viaduct',
  'mr-turnout-siege': 'turnout',
  'mr-one-more-clinic': 'footpath',
  'mr-road-closure': 'clinic',
  'mr-clinic-gate': 'clinic',
};

/** The ambience bed of an area (the branch places and the turnout share their link's). */
export function medicineRoadAmbience(area: string | undefined): string | null {
  const link: Record<string, string> = {
    beacon: 'tunnel',
    turnout: 'viaduct',
    footpath: 'switchbacks',
  };
  return area ? (MEDICINE_ROAD_AMBIENCE[link[area] ?? area] ?? null) : null;
}

/** Every B7 backdrop layer id the route draws (the manifest test). */
export function medicineRoadLayerIds(): string[] {
  const areas = [...new Set(Object.values(MEDICINE_ROAD_ROOM_AREA))];
  return areas.flatMap((a) =>
    ['far', 'mid', 'floor', 'fg'].map((x) => `bg.medicineroad.${a}.${x}`),
  );
}

// --- plates (plan decision 11) -----------------------------------------------------------------

/** The share of a backdrop plate's height where its walkable floor begins (most plates). */
export const PLATE_FLOOR = 0.62;
/**
 * Plates whose floor line sits elsewhere, by arena area. `ENV-MR-TUNNEL-PLATE` (#022) has its
 * floor at about 71 % of the height (Pictures note); every other Medicine Road plate keeps
 * 0.62. M34d names the route's areas `mr-<place>`.
 */
export const PLATE_FLOOR_OVERRIDES: Readonly<Record<string, number>> = {
  'mr-tunnel': 0.71,
};

/** The floor line of an area's plate. */
export function plateFloor(area: string | undefined): number {
  return (area && PLATE_FLOOR_OVERRIDES[area]) || PLATE_FLOOR;
}
