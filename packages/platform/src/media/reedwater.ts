import type { CinematicDef, ShotDef, SubtitleCue } from './cinematic';
import type { MusicCueDef } from './music';

/**
 * M33b *No Escape at Reedwater* media (plan decisions 12–13): the area backdrop of every
 * Reedwater arena and of the M33 Lab rooms of the same places (environments/reedwater,
 * imported by `tools/art/import_reedwater_media.py` as `bg.reedwater.<area>.<layer>`), the
 * two still-sequence cinematics, the coda inserts, the briefing backdrops and the two
 * picture-in-picture moments over the fight. M33c: the RW-F01 loop behind the case page and
 * the briefing, and the nine-cue score with its five stingers (§23, §34.6).
 *
 * Guardrail: the area ids are the importer's, and the logical ids below are the Museum's
 * index; neither ever changes.
 */
export const REEDWATER_ROOM_AREA: Readonly<Record<string, string>> = {
  'rw-market-toll-line': 'market',
  'rw-market-evacuation': 'market',
  'rw-toll-office': 'tolloffice',
  'rw-warehouse-approach': 'warehouse',
  'rw-relay-control': 'warehouse',
  'rw-crane-yard-entry': 'craneyard',
  'rw-winch-control': 'craneyard',
  'rw-line-store': 'linestore',
  'rw-loading-approach': 'platform',
  'rw-bike-captain': 'platform',
  'rw-toll-run': 'platform',
  'rw-ferry-deck': 'deck',
  'lab-m33-reed-warden': 'market',
  'lab-m33-arsenal': 'warehouse',
  'lab-m33-restraint': 'market',
  'lab-m33-tollenforcer': 'market',
  'lab-m33-signalrunner': 'warehouse',
  'lab-m33-cargoctl': 'craneyard',
  'lab-m33-bikeint': 'platform',
  'lab-m33-ferryfeint': 'deck',
  'lab-m33-lockcpt': 'deck',
  'lab-m33-relay': 'warehouse',
  'lab-m33-relay-end': 'warehouse',
  'lab-m33-winch': 'craneyard',
  'lab-m33-winch-end': 'craneyard',
  'lab-m33-market': 'market',
  'lab-m33-ivo': 'warehouse',
  'lab-m33-hu': 'craneyard',
  'lab-m33-nadia': 'platform',
  'lab-m33-crane-yard': 'craneyard',
  'lab-m33-cassian-ride': 'platform',
  'lab-m33-cassian-deck': 'deck',
  'lab-m33-cassian-gate': 'deck',
  'lab-m33-tollmaster': 'deck',
  'lab-m33-tollmaster-end': 'deck',
  'lab-m33-toll-band': 'market',
};

const RW_NARRATOR = 'speaker.narrator';
const RW_LIN = 'speaker.lin-lan';
const RW_RUAN = 'speaker.ruanqiu';
const RW_CASSIAN = 'speaker.cassian';
const RW_PENG = 'speaker.pengshou';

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
const l = (n: string) => `rw.line.${n}`;

/** A still-sequence shot: `story.reedwater.<code>` cross-fading to its `-end` picture. */
const scene = (code: string, ms: number, cues: SubtitleCue[]): ShotDef => ({
  id: `shot.reedwater.${code}`,
  still: `story.reedwater.${code}`,
  end: `story.reedwater.${code}-end`,
  ms,
  cues,
});
/** A single picture (an insert, a moment over the fight). */
const still = (code: string, ms: number, cues: SubtitleCue[], when?: ShotDef['when']): ShotDef => ({
  id: `shot.reedwater.${code}`,
  still: `story.reedwater.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

/**
 * *The Toll at Dawn* (RW-12): an ordinary morning at the ferry, the illegal toll line, the
 * escape network (no people), and the Council authorization reaching Lin Lan. Before the
 * briefing.
 */
export const RW_TOLL_AT_DAWN: CinematicDef = {
  id: 'cine.reedwater.toll-at-dawn',
  music: { cue: 'mus.reedwater.before-the-bell', state: 'intro' },
  shots: [
    scene('td01', 9000, two(9000, 4600, [l('td01a'), RW_NARRATOR], [l('td01b'), RW_NARRATOR])),
    scene('td02', 9000, two(9000, 4600, [l('td02a'), RW_CASSIAN], [l('td02b'), RW_PENG])),
    scene('td03', 8000, one(8000, l('td03'), RW_NARRATOR)),
    scene('td04', 9000, two(9000, 4600, [l('td04a'), RW_RUAN], [l('td04b'), RW_LIN])),
  ],
};

/** The coda's state inserts, in the order they are chosen (at most two, canon-safe). */
export const RW_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05'] as const;
export type ReedwaterInsert = (typeof RW_INSERTS)[number];

/**
 * *Passage Restored* (RW-12): Cassian in live custody, the property returned, the toll
 * barrier coming down, and the ferry sailing with Lin watching the crossing; up to two state
 * inserts (story state `rwInsert.<id>` 1) open it.
 */
export const RW_PASSAGE_RESTORED: CinematicDef = {
  id: 'cine.reedwater.passage-restored',
  music: { cue: 'mus.reedwater.passage-restored', state: 'coda' },
  shots: [
    ...RW_INSERTS.map((id) =>
      still(id, 6000, one(6000, l(id), RW_NARRATOR), [{ key: `rwInsert.${id}`, atLeast: 1 }]),
    ),
    scene('pr01', 9000, two(9000, 4600, [l('pr01a'), RW_CASSIAN], [l('pr01b'), RW_LIN])),
    scene('pr02', 8000, one(8000, l('pr02'), RW_PENG)),
    scene('pr03', 8000, one(8000, l('pr03'), RW_NARRATOR)),
    scene('pr04', 9000, two(9000, 4600, [l('pr04a'), RW_LIN], [l('pr04b'), RW_NARRATOR])),
  ],
};

/** The two moments over the fight: Cassian's entrance and the recovered records. */
export const RW_ENTRANCE: CinematicDef = {
  id: 'cine.reedwater.entrance',
  shots: [still('cassian-entrance', 5000, one(5000, l('entrance'), RW_CASSIAN))],
};
export const RW_RECORDS: CinematicDef = {
  id: 'cine.reedwater.records',
  shots: [still('records', 5000, one(5000, l('records'), RW_LIN))],
};
export const REEDWATER_MOMENTS: readonly CinematicDef[] = [RW_ENTRANCE, RW_RECORDS];
/** When each moment shows: entering the Toll Run, and Cassian handed off on the deck. */
export const REEDWATER_MOMENT_TRIGGERS: readonly {
  cine: string;
  on: { enter: string } | { custody: string };
}[] = [
  { cine: 'cine.reedwater.entrance', on: { enter: 'toll-run' } },
  { cine: 'cine.reedwater.records', on: { custody: 'cassian' } },
];

export const REEDWATER_INTRO: readonly CinematicDef[] = [RW_TOLL_AT_DAWN];
export const REEDWATER_ENDING: readonly CinematicDef[] = [RW_PASSAGE_RESTORED];
/** Both cinematics in story order (Museum Cinema). */
export const REEDWATER_CHAPTERS: readonly CinematicDef[] = [RW_TOLL_AT_DAWN, RW_PASSAGE_RESTORED];

/**
 * The briefing backdrop (§6.3): the command post, then Lin at the map table when she is not
 * selected or the dispatcher Ruan Qiu when she is, so no frame shows her twice.
 */
export function reedwaterBriefStills(linSelected: boolean): string[] {
  const second = linSelected ? 'rw-brief-dispatch' : 'rw-brief-lin';
  return ['rw-brief', 'rw-brief', second, second, second];
}

/** The briefing's speaker (§6.3): Lin briefs unless she is playing; then Ruan Qiu. */
export function reedwaterBriefSpeaker(linSelected: boolean): string {
  return linSelected ? RW_RUAN : RW_LIN;
}

/**
 * The coda inserts a run earns, at most two (canon-safe): the route outcome first (every
 * route closed, or a route was used, never both), then safe passage, then the branches.
 */
export function reedwaterInserts(
  l: { disabled: number; used: number; disrupted: number; incidents: number } | undefined,
  branches: readonly string[],
): ReedwaterInsert[] {
  if (!l) return [];
  const out: ReedwaterInsert[] = [];
  if (l.disabled === 3) out.push('i01');
  else if (l.used > 0) out.push('i02');
  if (l.disrupted === 0 && l.incidents === 0) out.push('i03');
  if (branches.includes('right-to-passage')) out.push('i04');
  if (branches.includes('secure-every-line')) out.push('i05');
  return out.slice(0, 2);
}

/**
 * M33c (RW-6): the approved RW-F01 ferry-crossing loop (7.9 s, seamless, with its water and
 * reed sound) behind the Reedwater case page in the Mission Hub and behind the briefing; its
 * start still under reduced motion or with video off. The title screen keeps the latest
 * story stage's loop.
 */
export const RW_F01 = { clip: 'cine.reedwater.f01', still: 'story.reedwater.f01-start' } as const;

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.reedwater.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * The Reedwater score (tools/audio/build_reedwater_score.py, §34.6). Bar counts and tempi are
 * the built loops'. Links 1 and 2 play *Close the Crossing* part 1, links 3 and 4 part 2 (the
 * same key, crossfaded on the beat change); Cassian's cue follows his three phases and his
 * custody.
 */
export const REEDWATER_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.reedwater.before-the-bell',
    title: 'music.reedwater.1',
    bpm: 82,
    beatsPerBar: 4,
    states: {
      brief: loop('before-the-bell.brief', 16),
      intro: once('before-the-bell.intro', 24),
    },
  },
  {
    id: 'mus.reedwater.close-the-crossing',
    title: 'music.reedwater.2',
    bpm: 124,
    beatsPerBar: 4,
    states: {
      explore: loop('close-the-crossing.explore', 16, 124),
      combat: loop('close-the-crossing.combat', 32, 125),
      lines: loop('close-the-crossing.lines', 16, 120),
      'lines-combat': loop('close-the-crossing.lines-combat', 32, 120),
    },
  },
  {
    id: 'mus.reedwater.tollmasters-last-run',
    title: 'music.reedwater.3',
    bpm: 128,
    beatsPerBar: 4,
    states: {
      ride: loop('tollmasters-last-run.ride', 32, 134),
      deck: loop('tollmasters-last-run.deck', 32, 128),
      gate: loop('tollmasters-last-run.gate', 32, 120),
      custody: once('tollmasters-last-run.custody', 16, 132),
      full: once('tollmasters-last-run.full', 96, 132),
    },
  },
  {
    id: 'mus.reedwater.passage-restored',
    title: 'music.reedwater.4',
    bpm: 74,
    beatsPerBar: 4,
    states: {
      ending: loop('passage-restored.ending', 12),
      coda: once('passage-restored.coda', 18),
    },
  },
];
export const CASSIAN_CUE = 'mus.reedwater.tollmasters-last-run';
/** Cassian's phase (0 Mounted Toll Run, 1 Deck Counter-Control, 2 The Last Tollgate) → state. */
export const CASSIAN_PHASE_STATES = ['ride', 'deck', 'gate'] as const;

/** Beat id → the score's link: 1 and 2 play part 1, 3 and 4 part 2 (`lines`). */
export const REEDWATER_BEAT_LINES: Readonly<Record<string, boolean>> = {
  'market-toll-line': false,
  'market-evacuation': false,
  'toll-office': false,
  'warehouse-approach': false,
  'relay-control': false,
  'crane-yard-entry': true,
  'winch-control': true,
  'line-store': true,
  'loading-approach': true,
  'bike-captain': true,
  'toll-run': true,
  'ferry-deck': true,
};

/** The five event stingers (§23, each with a caption; cut at a beat of its source). */
export const REEDWATER_STINGERS = {
  disabled: 'mus.reedwater.sting.disabled',
  used: 'mus.reedwater.sting.used',
  cleared: 'mus.reedwater.sting.cleared',
  custody: 'mus.reedwater.sting.custody',
  gate: 'mus.reedwater.sting.gate',
} as const;
export type ReedwaterStinger = keyof typeof REEDWATER_STINGERS;

/** What the stinger watch reads of the M33 state each frame (presentation only). */
export interface ReedwaterStingView {
  ledger: readonly number[];
  zones: readonly { state: number }[];
  custody: readonly { id: number; key: boolean; state: number }[];
  gate: number;
}

/**
 * The stingers between two frames' views (pure): a Ledger asset Disabled (1) or Used (2), a
 * civilian zone Cleared (2), a key custody reaching Documented Custody (5), and the emergency
 * gate Interrupted (2). A view from another world (`prev` null) plays nothing.
 */
export function reedwaterStingers(
  prev: ReedwaterStingView | null,
  next: ReedwaterStingView,
): ReedwaterStinger[] {
  if (!prev) return [];
  const out: ReedwaterStinger[] = [];
  next.ledger.forEach((s, i) => {
    if (s === prev.ledger[i]) return;
    if (s === 1) out.push('disabled');
    else if (s === 2) out.push('used');
  });
  next.zones.forEach((z, i) => {
    if (z.state === 2 && prev.zones[i] && prev.zones[i]!.state !== 2) out.push('cleared');
  });
  for (const c of next.custody) {
    if (!c.key || c.state < 5 || c.state > 6) continue;
    const before = prev.custody.find((x) => x.id === c.id);
    if (!before || before.state < 5) out.push('custody');
  }
  if (next.gate === 2 && prev.gate !== 2) out.push('gate');
  return out;
}

/** Every stable score, stinger and loop id (the manifest test; never renamed). */
export function reedwaterSoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of REEDWATER_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(REEDWATER_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/** Every story still and backdrop layer the mission names (the manifest test). */
export function reedwaterMediaIds(): string[] {
  const shots = [...REEDWATER_CHAPTERS, ...REEDWATER_MOMENTS].flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  const areas = [...new Set(Object.values(REEDWATER_ROOM_AREA))];
  const layers = areas.flatMap((a) =>
    ['far', 'mid', 'floor', 'fg'].map((x) => `bg.reedwater.${a}.${x}`),
  );
  return [...shots, ...layers];
}
