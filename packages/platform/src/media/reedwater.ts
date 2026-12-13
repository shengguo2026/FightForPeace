import type { CinematicDef, ShotDef, SubtitleCue } from './cinematic';

/**
 * M33b *No Escape at Reedwater* media (plan decisions 12–13): the area backdrop of every
 * Reedwater arena and of the M33 Lab rooms of the same places (environments/reedwater,
 * imported by `tools/art/import_reedwater_media.py` as `bg.reedwater.<area>.<layer>`), the
 * two still-sequence cinematics, the coda inserts, the briefing backdrops and the two
 * picture-in-picture moments over the fight. The F01 loop and the score are M33c (the Storm
 * cues play until then).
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
  music: { cue: 'mus.storm.rain-over-qinglan', state: 'intro' },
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
  music: { cue: 'mus.storm.shelter-lights', state: 'ending' },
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
