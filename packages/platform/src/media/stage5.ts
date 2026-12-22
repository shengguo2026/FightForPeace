import type { CinematicDef, ShotDef, SubtitleCue } from './cinematic';
import type { MusicCueDef } from './music';
/**
 * M32b Stage 5 media (plan decision 17): the area backdrop of every Stage 5 arena, the
 * Reserve Relay Ride and the M32 Lab rooms of the same places (environments/stage5, imported
 * by `tools/art/import_stage5_backdrops.py` as `bg.stage5.<area>.<layer>`). Stills, F01,
 * the *Warning Remembered* score and the ambience come with M32c (below).
 *
 * Guardrail: the area ids are the importer's and never change.
 */
export const STAGE5_ROOM_AREA: Readonly<Record<string, string>> = {
  's5-ledger-annex': 'ledgerannex',
  's5-weight-mismatch': 'ledgerannex',
  's5-false-colours': 'tradeentrance',
  's5-old-gate': 'tradeentrance',
  's5-relay-ride': 'relayroad',
  's5-reserve': 'reserve',
  's5-ledger-holds': 'ledgerannex',
  's5-buckets': 'reserve',
  's5-wagon-passage': 'storehouse',
  's5-riders': 'storehouse',
  's5-storehouse-line': 'storehouse',
  's5-interception': 'storehouse',
  's5-warning-endures': 'workshop',
  's5-last-approach': 'warninggate',
  's5-road-cutter': 'warninggate',
  'relay-test-ride': 'relayroad',
  'lab-m32-merchant': 'tradeentrance',
  'lab-m32-torch': 'reserve',
  'lab-m32-guard': 'storehouse',
  'lab-m32-raidrider': 'relayroad',
  'lab-m32-veteran': 'storehouse',
  'lab-m32-fieldcaptain': 'tradeentrance',
  'lab-m32-two-defenders': 'ledgerannex',
  'lab-m32-tools': 'workshop',
  'lab-m32-buckets': 'reserve',
  'lab-m32-wagon': 'storehouse',
  'lab-m32-broken-wagon': 'storehouse',
  'lab-m32-support': 'warninggate',
  'lab-m32-rovan-mounted': 'relayroad',
  'lab-m32-rovan-weapons': 'storehouse',
  'lab-m32-rovan-last-stand': 'warninggate',
  'lab-m32-road-cutter': 'storehouse',
  'lab-m32-road-cutter-end': 'warninggate',
  'lab-m32-raiders': 'reserve',
};

// --- M32c: the Stage 5 story media, score and stingers ------------------------------------
//
// Plan docs/superpowers/plans/2026-12-06-m32c-stage5-chronicle-remix-media.md, decisions 4–6
// (spec §5, §17, §24.2): nine chapters of still sequences (37 pictures; every scene with people
// is its approved start picture with a slow zoom and a cross-fade to its end picture), the F01
// title loop with its own sound, the *Warning Remembered* score and the event stingers. Her
// death and his wound are never drawn or described (content test). No line names the modern
// sponsor. Guardrail: the logical ids below are the Museum's index and never change.

const one5 = (ms: number, text: string, speaker: string): SubtitleCue[] => [
  { at: 400, until: ms - 250, text, speaker },
];
const two5 = (
  ms: number,
  split: number,
  a: [text: string, speaker: string],
  b: [text: string, speaker: string],
): SubtitleCue[] => [
  { at: 400, until: split - 150, text: a[0], speaker: a[1] },
  { at: split, until: ms - 250, text: b[0], speaker: b[1] },
];

const S5_NARRATOR = 'speaker.narrator';
const S5_ELDER = 'speaker.elder';
const S5_WEN = 'speaker.wenshuyi';
const S5_KAEL = 'speaker.kael';
const S5_SHENG = 'speaker.young-sheng-guo';
const S5_LIANG = 'speaker.liang-zhen';
const S5_OREN = 'speaker.oren';
const S5_ZHAO = 'speaker.zhaoheng';
const S5_CHENWEI = 'speaker.chenwei';
const S5_ROVAN = 'speaker.rovan';
const S5_SUYAN = 'speaker.suyan';

/** A still-sequence shot: `story.stage5.<code>` cross-fading to `story.stage5.<code>-end`. */
const scene5 = (
  code: string,
  ms: number,
  cues: SubtitleCue[],
  when?: ShotDef['when'],
): ShotDef => ({
  id: `shot.stage5.${code}`,
  still: `story.stage5.${code}`,
  end: `story.stage5.${code}-end`,
  ms,
  cues,
  ...(when ? { when } : {}),
});
/** A single picture (an evidence close-up, a Month of Reckoning picture, an insert). */
const still5 = (
  code: string,
  ms: number,
  cues: SubtitleCue[],
  when?: ShotDef['when'],
): ShotDef => ({
  id: `shot.stage5.${code}`,
  still: `story.stage5.${code}`,
  ms,
  cues,
  ...(when ? { when } : {}),
});

const l5 = (n: string) => `s5.line.${n}`;

/**
 * Chapter 1 · *Records under Lamplight* (§5.1): the present-day evidence opening. Sheng Guo,
 * Kael and Wen Shuyi at the sealed records; the four contradictions Stage 4 left. Before the
 * briefing.
 */
export const S5_LAMPLIGHT: CinematicDef = {
  id: 'cine.stage5.lamplight',
  music: { cue: 'mus.stage5.records-under-lamplight', state: 'opening' },
  shots: [
    scene5('o01', 10000, two5(10000, 5100, [l5('o01a'), S5_WEN], [l5('o01b'), S5_ELDER])),
    still5(
      'records',
      10000,
      two5(10000, 5100, [l5('recordsa'), S5_WEN], [l5('recordsb'), S5_KAEL]),
    ),
  ],
};

/**
 * Chapter 2 · *Two Defenders* (§5.1): the transition into the corroborated past, labelled a
 * reconstruction (not time travel, not perfect memory). After the briefing.
 */
export const S5_TWO_DEFENDERS: CinematicDef = {
  id: 'cine.stage5.two-defenders',
  music: { cue: 'mus.stage5.before-the-bell', state: 'brief' },
  shots: [
    still5(
      'brief',
      8000,
      two5(8000, 4100, [l5('briefa'), S5_NARRATOR], [l5('briefb'), S5_NARRATOR]),
    ),
    scene5('t01', 9000, two5(9000, 4600, [l5('t01a'), S5_LIANG], [l5('t01b'), S5_SHENG])),
  ],
};

/** In-stage · *The Weight That Did Not Match* (§5.3): after the Ledger Annex comparison. */
export const S5_WEIGHT: CinematicDef = {
  id: 'cine.stage5.weight',
  music: { cue: 'mus.stage5.before-the-bell', state: 'explore' },
  shots: [scene5('l01', 8000, two5(8000, 4100, [l5('l01a'), S5_SHENG], [l5('l01b'), S5_OREN]))],
};

/** In-stage · *False Colours* (§5.2): the concealed weapons, after *False Colours Fall*. */
export const S5_FALSE_COLOURS: CinematicDef = {
  id: 'cine.stage5.false-colours',
  music: { cue: 'mus.stage5.false-colours-at-the-gate', state: 'reveal' },
  shots: [
    still5(
      'evidence',
      7000,
      two5(7000, 3600, [l5('evidencea'), S5_SUYAN], [l5('evidenceb'), S5_SHENG]),
    ),
  ],
};

/**
 * In-stage · *The Empty Post* (§5.3, S5-7): Qiao sees the sabotage and raises the warning;
 * the cutaway to the empty post at dawn; respect at the gate. Her death is never drawn or
 * described: the post is empty and the bell is still.
 */
export const S5_EMPTY_POST: CinematicDef = {
  id: 'cine.stage5.empty-post',
  music: { cue: 'mus.stage5.the-bell-carries', state: 'low' },
  shots: [
    scene5('q01', 6000, one5(6000, l5('q01'), S5_NARRATOR)),
    scene5('q02', 6000, one5(6000, l5('q02'), S5_NARRATOR)),
    scene5('q03', 7000, two5(7000, 3600, [l5('q03a'), S5_LIANG], [l5('q03b'), S5_SHENG])),
  ],
};

/**
 * In-stage · *Lifted Clear* (§5.4, S5-7): inside the protected transition's fixed hold, over
 * the fight (both players see it in step; no tap-to-advance in play). His wound is never
 * drawn or described.
 */
export const S5_LIFTED_CLEAR: CinematicDef = {
  id: 'cine.stage5.lifted-clear',
  music: { cue: 'mus.stage5.timber-and-duty', state: 'wagon' },
  shots: [scene5('r01', 7000, two5(7000, 3600, [l5('r01a'), S5_SHENG], [l5('r01b'), S5_LIANG]))],
};

/** In-stage · *The Road-Cutter in Custody* (§5.5): after Rovan's custody, before the evidence. */
export const S5_CUSTODY: CinematicDef = {
  id: 'cine.stage5.custody',
  music: { cue: 'mus.stage5.rovan', state: 'capture' },
  shots: [scene5('c01', 8000, two5(8000, 4100, [l5('c01a'), S5_ROVAN], [l5('c01b'), S5_SHENG]))],
};

/**
 * Chapter 8 · *What Judgment Left Behind* (§5.6): the Month of Reckoning. The branch inserts
 * open it only when the run completed that branch (story state `branchLedger`,
 * `branchWarning`; never in Wi-Fi play). Told the same way after every clear.
 */
export const S5_RECKONING: CinematicDef = {
  id: 'cine.stage5.reckoning',
  music: { cue: 'mus.stage5.what-judgment-left-behind', state: 'reckoning' },
  shots: [
    still5('insert-ledger', 6000, one5(6000, l5('i01'), S5_SUYAN), [
      { key: 'branchLedger', atLeast: 1 },
    ]),
    still5('insert-warning', 6000, one5(6000, l5('i02'), S5_CHENWEI), [
      { key: 'branchWarning', atLeast: 1 },
    ]),
    still5('m01', 7000, one5(7000, l5('m01'), S5_NARRATOR)),
    still5('m02', 7000, one5(7000, l5('m02'), S5_NARRATOR)),
    still5('m03', 8000, two5(8000, 4100, [l5('m03a'), S5_SUYAN], [l5('m03b'), S5_NARRATOR])),
    still5('m04', 7000, one5(7000, l5('m04'), S5_NARRATOR)),
    scene5('m05', 9000, two5(9000, 4600, [l5('m05a'), S5_SHENG], [l5('m05b'), S5_CHENWEI])),
    scene5('m06', 9000, two5(9000, 4600, [l5('m06a'), S5_ZHAO], [l5('m06b'), S5_NARRATOR])),
    scene5('m07', 8000, one5(8000, l5('m07'), S5_NARRATOR)),
  ],
};

/**
 * Chapter 9 · *Both Truths* (§5.7): the present return. The elder recognizes both truths, the
 * record is sealed, and the bell at the rebuilt gate today (P03: a still pair; the optional
 * clip was skipped by Guo on 2026-12-06).
 */
export const S5_BOTH_TRUTHS: CinematicDef = {
  id: 'cine.stage5.both-truths',
  music: { cue: 'mus.stage5.records-under-lamplight', state: 'bed' },
  shots: [
    scene5('p01', 10000, two5(10000, 5100, [l5('p01a'), S5_ELDER], [l5('p01b'), S5_KAEL])),
    scene5('p02', 9000, two5(9000, 4600, [l5('p02a'), S5_WEN], [l5('p02b'), S5_ELDER])),
    scene5('p03', 8000, one5(8000, l5('p03'), S5_NARRATOR)),
  ],
};

/** M32c (S5-1): a Mission Remix replaces every chapter with a short card over the key art. */
export const S5_REMIX_OPENING: CinematicDef = {
  id: 'cine.stage5.remix-opening',
  music: { cue: 'mus.stage5.before-the-bell', state: 'title' },
  shots: [still5('keyart', 5000, one5(5000, l5('remix-opening'), S5_NARRATOR))],
};
export const S5_REMIX_ENDING: CinematicDef = {
  id: 'cine.stage5.remix-ending',
  music: { cue: 'mus.stage5.what-judgment-left-behind', state: 'ending' },
  shots: [still5('keyart', 5000, one5(5000, l5('remix-ending'), S5_NARRATOR))],
};

/** Before the briefing / after it (Story Mode and Canonical Replay). */
export const STAGE5_INTRO: readonly CinematicDef[] = [S5_LAMPLIGHT];
export const STAGE5_AFTER_BRIEF: readonly CinematicDef[] = [S5_TWO_DEFENDERS];
export const STAGE5_ENDING: readonly CinematicDef[] = [S5_RECKONING, S5_BOTH_TRUTHS];
/** The in-stage moments, shown as a picture-in-picture over the fight. */
export const STAGE5_MOMENTS: readonly CinematicDef[] = [
  S5_WEIGHT,
  S5_FALSE_COLOURS,
  S5_EMPTY_POST,
  S5_LIFTED_CLEAR,
  S5_CUSTODY,
];
/** All nine chapters in story order (Museum Cinema). */
export const STAGE5_CHAPTERS: readonly CinematicDef[] = [
  S5_LAMPLIGHT,
  S5_TWO_DEFENDERS,
  S5_WEIGHT,
  S5_FALSE_COLOURS,
  S5_EMPTY_POST,
  S5_LIFTED_CLEAR,
  S5_CUSTODY,
  S5_RECKONING,
  S5_BOTH_TRUTHS,
];
export const STAGE5_REMIX_CARDS: readonly CinematicDef[] = [S5_REMIX_OPENING, S5_REMIX_ENDING];

/**
 * When each in-stage moment shows (the view reads the run): `enter` the first frame of a beat,
 * `flag` a story flag of the run (`warning`: Qiao's run to the bell; `injury`: the hand-over;
 * `custody`: Rovan in custody at the Warning Gate). Never in a Remix.
 */
export const STAGE5_MOMENT_TRIGGERS: readonly {
  cine: string;
  on: { enter: string } | { flag: 'warning' | 'injury' | 'custody' };
}[] = [
  { cine: 'cine.stage5.weight', on: { enter: 'weight-mismatch' } },
  { cine: 'cine.stage5.false-colours', on: { enter: 'old-gate' } },
  { cine: 'cine.stage5.empty-post', on: { flag: 'warning' } },
  { cine: 'cine.stage5.lifted-clear', on: { flag: 'injury' } },
  { cine: 'cine.stage5.custody', on: { flag: 'custody' } },
];

export const STAGE5_TITLE_LOOP = {
  clip: 'cine.stage5.title-loop',
  still: 'story.stage5.title-loop',
};

/** F01 in Museum Cinema: the warning-gate loop with its sound (its still with video off). */
export const S5_F01: CinematicDef = {
  id: 'cine.stage5.title-loop',
  shots: [
    { id: 'f01', clip: STAGE5_TITLE_LOOP.clip, still: STAGE5_TITLE_LOOP.still, ms: 7936, cues: [] },
  ],
};

/**
 * The two-layer briefing (§18.1): the present orientation over the four contradictions (lines
 * 1–2), then the historical deployment over the old village before dawn (lines 3–5).
 */
export const STAGE5_BRIEF_STILLS = ['s5-records', 's5-records', 's5-brief', 's5-brief', 's5-brief'];

const loop5 = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.stage5.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once5 = (id: string, bars: number, bpm?: number) => ({ ...loop5(id, bars, bpm), once: true });

/**
 * *Warning Remembered* (tools/audio/build_stage5_score.py; spec §17.2, §24.6). Five
 * generations cover the seven cues: *Records under Lamplight* is the quiet opening of M05 and
 * *False Colours at the Gate* the opening of M02; Rovan's cue is the four standalone parts
 * 04A–04D, one state per phase and the capture, with two-bar stingers between them. Bar counts
 * and tempi are the built loops'.
 */
export const STAGE5_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.stage5.records-under-lamplight',
    title: 'music.stage5.1',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      opening: once5('records-under-lamplight.opening', 6),
      bed: loop5('records-under-lamplight.bed', 3),
    },
  },
  {
    id: 'mus.stage5.before-the-bell',
    title: 'music.stage5.2',
    bpm: 75,
    beatsPerBar: 4,
    states: {
      title: loop5('before-the-bell.title', 8),
      explore: loop5('before-the-bell.explore', 16),
      brief: loop5('before-the-bell.brief', 6),
    },
  },
  {
    id: 'mus.stage5.false-colours-at-the-gate',
    title: 'music.stage5.3',
    bpm: 80,
    beatsPerBar: 4,
    states: { reveal: once5('false-colours-at-the-gate.reveal', 8) },
  },
  {
    id: 'mus.stage5.the-bell-carries',
    title: 'music.stage5.4',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      combat: loop5('the-bell-carries.combat', 16),
      ride: loop5('the-bell-carries.ride', 16),
      low: loop5('the-bell-carries.low', 6),
    },
  },
  {
    id: 'mus.stage5.timber-and-duty',
    title: 'music.stage5.5',
    bpm: 75,
    beatsPerBar: 4,
    states: {
      combat: loop5('timber-and-duty.combat', 24),
      wagon: loop5('timber-and-duty.wagon', 16),
    },
  },
  {
    id: 'mus.stage5.rovan',
    title: 'music.stage5.6',
    bpm: 126,
    beatsPerBar: 4,
    states: {
      mounted: loop5('rovan.mounted', 32),
      weapons: loop5('rovan.weapons', 32, 130),
      'last-stand': loop5('rovan.last-stand', 24, 125),
      capture: once5('rovan.capture', 16),
    },
    stingers: [
      { to: 'weapons', asset: 'mus.stage5.rovan.sting-weapons', bars: 2 },
      { to: 'last-stand', asset: 'mus.stage5.rovan.sting-last-stand', bars: 2 },
      { to: 'capture', asset: 'mus.stage5.rovan.sting-capture', bars: 2 },
    ],
  },
  {
    id: 'mus.stage5.what-judgment-left-behind',
    title: 'music.stage5.7',
    bpm: 80,
    beatsPerBar: 4,
    states: {
      reckoning: once5('what-judgment-left-behind.reckoning', 34),
      ending: loop5('what-judgment-left-behind.ending', 8),
    },
  },
];
export const ROVAN_CUE = 'mus.stage5.rovan';
/** Rovan's cue state per boss phase (Mounted Road-Cutter, Convoy Weapon Control, Last Stand). */
export const ROVAN_PHASE_STATES = ['mounted', 'weapons', 'last-stand'] as const;

/**
 * The event stingers (presentation only): checkpoint, Warning Raised (with the near bell),
 * arena cleared, a rider dismounted, reserve secured (the Reserve Secured checkpoint), Rovan
 * withdraws, evidence committed (the final comparison) and branch complete.
 */
export const STAGE5_STINGERS = {
  checkpoint: 'mus.stage5.sting.checkpoint',
  warning: 'mus.stage5.sting.warning',
  cleared: 'mus.stage5.sting.cleared',
  dismount: 'mus.stage5.sting.dismount',
  reserve: 'mus.stage5.sting.reserve',
  withdraws: 'mus.stage5.sting.withdraws',
  committed: 'mus.stage5.sting.committed',
  branch: 'mus.stage5.sting.branch',
} as const;

export interface Stage5BeatMusic {
  explore: { cue: string; state: string };
  combat: { cue: string; state: string };
  /** While a hostile action is under way against the people, the reserve or the gate. */
  danger?: { cue: string; state: string };
}
const s5Investigate = { cue: 'mus.stage5.before-the-bell', state: 'explore' };
const s5Reveal = { cue: 'mus.stage5.false-colours-at-the-gate', state: 'reveal' };
const s5Fight = { cue: 'mus.stage5.the-bell-carries', state: 'combat' };
const s5Ride = { cue: 'mus.stage5.the-bell-carries', state: 'ride' };
const s5Low = { cue: 'mus.stage5.the-bell-carries', state: 'low' };
const s5Timber = { cue: 'mus.stage5.timber-and-duty', state: 'combat' };
const s5Wagon = { cue: 'mus.stage5.timber-and-duty', state: 'wagon' };

/**
 * Beat id → music (plan decision 6). Act 1 *Before the Bell*; act 2 *False Colours at the
 * Gate* for the reveal, then *The Bell Carries*; act 3 *The Bell Carries* (the ride on its own
 * loop); act 4 *Timber and Duty*; Rovan's beats are his cue by phase (in the director).
 */
export const STAGE5_BEAT_MUSIC: Readonly<Record<string, Stage5BeatMusic>> = {
  'ledger-annex': { explore: s5Investigate, combat: s5Fight },
  'weight-mismatch': { explore: s5Investigate, combat: s5Fight, danger: s5Low },
  'false-colours': { explore: s5Reveal, combat: s5Fight, danger: s5Low },
  'old-gate': { explore: s5Low, combat: s5Fight, danger: s5Low },
  'relay-ride': { explore: s5Ride, combat: s5Ride },
  reserve: { explore: s5Low, combat: s5Fight, danger: s5Low },
  'ledger-holds': { explore: s5Low, combat: s5Fight, danger: s5Low },
  buckets: { explore: s5Low, combat: s5Fight, danger: s5Low },
  'wagon-passage': { explore: s5Wagon, combat: s5Wagon },
  riders: { explore: s5Wagon, combat: s5Timber },
  'storehouse-line': { explore: s5Wagon, combat: s5Timber, danger: s5Wagon },
  interception: { explore: s5Wagon, combat: s5Timber },
  'warning-endures': { explore: s5Investigate, combat: s5Fight, danger: s5Low },
  'last-approach': { explore: s5Low, combat: s5Fight },
  'road-cutter': { explore: s5Low, combat: s5Fight },
};

/**
 * Ambience per area (a layer under the music: lanterns and night insects in the lanes, the
 * reserve's sacks and carts, the storehouse timbers, wind at the gate). No recordings are
 * delivered: each id plays a synthesized placeholder until a file with the same id exists.
 */
export const STAGE5_AMBIENCE: Readonly<Record<string, string>> = {
  ledgerannex: 'amb.stage5.lanes',
  tradeentrance: 'amb.stage5.lanes',
  relayroad: 'amb.stage5.lanes',
  reserve: 'amb.stage5.reserve',
  storehouse: 'amb.stage5.storehouse',
  warninggate: 'amb.stage5.gate',
  workshop: 'amb.stage5.reserve',
};

/** Every narration and dialogue line of the chapters, moments and Remix cards. */
export function stage5Lines(): { text: string; speaker: string }[] {
  const out = new Map<string, string>();
  for (const c of [...STAGE5_CHAPTERS, ...STAGE5_REMIX_CARDS])
    for (const s of c.shots)
      if (!('motif' in s)) for (const q of s.cues) out.set(q.text, q.speaker ?? S5_NARRATOR);
  return [...out].map(([text, speaker]) => ({ text, speaker }));
}

/** Every stable Stage 5 media id (the Museum index; changing one is a breaking change). */
export function stage5MediaIds(): string[] {
  const ids = new Set<string>();
  for (const c of [...STAGE5_CHAPTERS, ...STAGE5_REMIX_CARDS]) {
    ids.add(c.id);
    for (const s of c.shots) {
      if ('motif' in s) continue;
      ids.add(s.still);
      if (s.end) ids.add(s.end);
    }
  }
  ids.add(STAGE5_TITLE_LOOP.clip);
  ids.add(STAGE5_TITLE_LOOP.still);
  for (const c of STAGE5_MUSIC) {
    ids.add(c.id);
    for (const s of Object.values(c.states)) ids.add(s.asset);
    for (const s of c.stingers ?? []) ids.add(s.asset);
  }
  for (const s of Object.values(STAGE5_STINGERS)) ids.add(s);
  for (const a of Object.values(STAGE5_AMBIENCE)) ids.add(a);
  return [...ids].sort();
}
