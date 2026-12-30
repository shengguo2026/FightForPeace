import {
  PK_DATA,
  PK_LINKS,
  applyPk,
  newPkRecord,
  peaceInserts,
  pkFacts,
  type PkEvent,
  type PkInsert,
  type PkRecord,
} from '@ffp/sim';
import type { CinematicDef, Condition, ShotDef, StoryState, SubtitleCue } from './cinematic';
import type { TitleLoopDef } from './medicineroad';
import type { MusicCueDef } from './music';
import { STAGE8_AMBIENCE_BEDS } from './stage8sfx';

/**
 * M40a Stage 8 *Fight for Peace* frame (plan docs/superpowers/plans/2026-12-29-m40a-stage8-
 * frame.md, decisions 5–9; spec 1.1 §4, §21, §24, §27.4, §27.5): the S8-F01 loop behind the stage
 * select entry, the briefing's drawn labels (the seven links, Sheng Guo's four priorities and the
 * voluntary note), every still sequence (*Mandate to Protect*, the three reviews, *The Last Order
 * Ends* with its record inserts, and *Peace Is Built* in three chapters around Kael's choice) and
 * the *Strength in Service of Peace* score with its fifteen stingers. M40f plays them from the
 * stage; until then the stage select, the briefing preview and the Lab's *Stage 8* panel use them.
 *
 * The sequences read the Intervention record (through the story state of `stage8State`) and
 * never write it (review 34 check 12).
 *
 * Guardrail: the asset ids (`story.stage8.*`, `mus.stage8.*`, `ui.s8.*`) and the cinematic ids
 * are stable (spec §27.4); never rename them.
 */

/** S8-F01: the empty Public Atrium of the Meridian Forum at first light (7.98 s, seamless). */
export const S8_F01: TitleLoopDef = {
  clip: 'cine.stage8.title-loop',
  still: 'story.stage8.title-loop',
};

/** The heroes Stage 8 offers (spec §4), in roster order. */
export const S8_HEROES = ['mountain', 'river', 'wind', 'fire', 'kael'] as const;

/** Kael's choice (spec §21, §27.4): the existing story choice and its three answers. */
export const S8_CHOICE_ID = 'story.stage8.kael-reunion';
export const S8_CHOICE_OPTIONS = ['meet_now', 'meet_later', 'not_yet'] as const;
export type Stage8Answer = (typeof S8_CHOICE_OPTIONS)[number];
/** The text-free cards of UI-S8-CHOICE: the invitation, then one per answer. */
export const S8_CHOICE_CARDS: Readonly<Record<'invitation' | Stage8Answer, string>> = {
  invitation: 'ui.s8.choice.invitation',
  meet_now: 'ui.s8.choice.meet-now',
  meet_later: 'ui.s8.choice.meet-later',
  not_yet: 'ui.s8.choice.not-yet',
};

const NARRATOR = 'speaker.narrator';
const ELDER = 'speaker.elder';
const KAEL = 'speaker.kael';
const XU = 'speaker.xulian';
const RUAN = 'speaker.ruanqiu';
const DENG = 'speaker.denghao';
const YE = 'speaker.yeqing';
const BAI = 'speaker.baishulan';

const l = (n: string) => `s8.line.${n}`;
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

/** A still-sequence shot: `story.stage8.<code>` cross-fading to its `-end` picture. */
const scene = (
  code: string,
  ms: number,
  lines: readonly [string, string][],
  extra: Partial<ShotDef> = {},
) =>
  ({
    id: `shot.stage8.${extra.id ?? code}`,
    still: `story.stage8.${code}`,
    end: `story.stage8.${code}-end`,
    ms,
    cues: cues(ms, lines),
    ...extra,
    ...(extra.id ? { id: `shot.stage8.${extra.id}` } : {}),
  }) satisfies ShotDef;

/** A single still (an insert, an answer) shown when its conditions hold. */
const single = (
  code: string,
  ms: number,
  lines: readonly [string, string][],
  when: readonly Condition[],
): ShotDef => ({
  id: `shot.stage8.${code}`,
  still: `story.stage8.${code}`,
  ms,
  cues: cues(ms, lines),
  when,
});

/** An insert the record earns (story state `pkInsert.<id>` 1). */
const insert = (id: PkInsert): ShotDef =>
  single(id, 6000, [[l(id), NARRATOR]], [{ key: `pkInsert.${id}`, atLeast: 1 }]);

/**
 * The heroes who speak over a shot: the selected Stage 8 heroes, at most two, in pick order;
 * with none chosen (the Museum, a Lab preview with other heroes) Kael speaks.
 */
export function stage8Speakers(heroes: readonly string[]): string[] {
  const who = heroes.filter((h) => (S8_HEROES as readonly string[]).includes(h)).slice(0, 2);
  return who.length ? who : ['kael'];
}
const heroLines = (shot: string, who: readonly string[]): [string, string][] =>
  who.map((h) => [l(`${shot}.${h}`), `speaker.${h}`]);

/**
 * *Mandate to Protect* (spec §4, §27.5; 35 s, small motion, captions only): MP01 the Stage 7
 * records safe off-site; MP02 the lawful order signed under review; MP03 an ordinary morning at
 * the Forum; MP04 the Council approaching openly; MP05 the lockdown, with the selected heroes'
 * portraits and lines. Nobody frames the Forum as an enemy.
 */
export function mandateToProtect(heroes: readonly string[] = []): CinematicDef {
  const who = stage8Speakers(heroes);
  return {
    id: 'cine.stage8.mandate-to-protect',
    music: { cue: 'mus.stage8.mandate', state: 'intro' },
    shots: [
      scene('mp01', 7000, [[l('mp01'), NARRATOR]]),
      scene('mp02', 7000, [
        [l('mp02a'), NARRATOR],
        [l('mp02b'), YE],
      ]),
      scene('mp03', 7000, [[l('mp03'), NARRATOR]]),
      scene('mp04', 7000, [[l('mp04'), NARRATOR]]),
      scene('mp05', 7000, [[l('mp05'), NARRATOR], ...heroLines('mp05', who)], {
        portraits: who,
      }),
    ],
  };
}

/**
 * The Evacuation Review (RV01; spec §3): both cohorts handed to the Council. Its line says
 * whether every cohort stayed Secure or a slower protected route was taken (`pk.delayed`).
 */
export const S8_EVACUATION_REVIEW: CinematicDef = {
  id: 'cine.stage8.evacuation-review',
  music: { cue: 'mus.stage8.last-order', state: 'review' },
  shots: [
    scene('rv01', 8000, [[l('rv01.secure'), BAI]], { when: [{ key: 'pk.delayed', below: 1 }] }),
    scene('rv01', 8000, [[l('rv01.slower'), BAI]], {
      id: 'rv01-slower',
      when: [{ key: 'pk.delayed', atLeast: 1 }],
    }),
  ],
};

/** The Archive Review (RV02): its line names the Archive condition (`pk.tokens`). */
export const S8_ARCHIVE_REVIEW: CinematicDef = {
  id: 'cine.stage8.archive-review',
  music: { cue: 'mus.stage8.last-order', state: 'review' },
  shots: [
    scene('rv02', 8000, [[l('rv02.complete'), RUAN]], { when: [{ key: 'pk.tokens', below: 1 }] }),
    scene('rv02', 8000, [[l('rv02.reconstructed'), RUAN]], {
      id: 'rv02-reconstructed',
      when: [
        { key: 'pk.tokens', atLeast: 1 },
        { key: 'pk.tokens', below: 2 },
      ],
    }),
    scene('rv02', 8000, [[l('rv02.essential'), RUAN]], {
      id: 'rv02-essential',
      when: [{ key: 'pk.tokens', atLeast: 2 }],
    }),
  ],
};

/** The Leader Custody Review (RV03): Damon Kess led out in live custody. */
export const S8_LEADER_CUSTODY_REVIEW: CinematicDef = {
  id: 'cine.stage8.leader-custody-review',
  music: { cue: 'mus.stage8.last-order', state: 'review' },
  shots: [
    scene('rv03', 8000, [
      [l('rv03a'), NARRATOR],
      [l('rv03b'), DENG],
    ]),
  ],
};

/**
 * *The Last Order Ends*, the Final Accountability Review (spec §21, §24, §27.5): LO01 Rhea orders
 * the stand-down; LO02 Han leaves the chamber; I01 or I02; LO03 the archives secured, with the
 * selected heroes' lines; I03 or I04; I05 and I06 each completed branch; I07 Peace without Ruin;
 * LO04 the Forum under independent administration, with the heroes' lines.
 */
export function lastOrderEnds(heroes: readonly string[] = []): CinematicDef {
  const who = stage8Speakers(heroes);
  return {
    id: 'cine.stage8.last-order-ends',
    music: { cue: 'mus.stage8.last-order', state: 'coda' },
    shots: [
      scene('lo01', 9000, [
        [l('lo01a'), NARRATOR],
        [l('lo01b'), NARRATOR],
      ]),
      scene('lo02', 8500, [[l('lo02'), NARRATOR]]),
      insert('i01'),
      insert('i02'),
      scene('lo03', 9500, [[l('lo03'), RUAN], ...heroLines('lo03', who)], { portraits: who }),
      insert('i03'),
      insert('i04'),
      insert('i05'),
      insert('i06'),
      insert('i07'),
      scene('lo04', 9500, [[l('lo04'), YE], ...heroLines('lo04', who)], { portraits: who }),
    ],
  };
}

/** *Peace Is Built*, chapter 1 (PB01 proceedings, PB02 restitution, PB03 the Forum works again). */
export function peaceAccountability(heroes: readonly string[] = []): CinematicDef {
  const who = stage8Speakers(heroes);
  return {
    id: 'cine.stage8.peace-accountability',
    music: { cue: 'mus.stage8.peace', state: 'repair' },
    shots: [
      scene('pb01', 9000, [
        [l('pb01a'), NARRATOR],
        [l('pb01b'), NARRATOR],
      ]),
      scene('pb02', 9000, [[l('pb02'), NARRATOR]]),
      scene('pb03', 9500, [[l('pb03'), NARRATOR], ...heroLines('pb03', who)], { portraits: who }),
    ],
  };
}

/** *Peace Is Built*, chapter 2 opens: PB04, Ruan Qiu brings Xu Lian's invitation to Kael. */
export const S8_PEACE_INVITATION: CinematicDef = {
  id: 'cine.stage8.peace-invitation',
  music: { cue: 'mus.stage8.peace', state: 'choice' },
  shots: [
    scene('pb04', 9000, [
      [l('pb04a'), RUAN],
      [l('pb04b'), XU],
    ]),
  ],
};

/** After Kael's choice: the answer's still (PB05A, B or C by `story.stage8.kael-reunion`). */
export const S8_PEACE_ANSWER: CinematicDef = {
  id: 'cine.stage8.peace-answer',
  music: { cue: 'mus.stage8.peace', state: 'choice' },
  shots: [
    single('pb05a', 7000, [[l('pb05a'), KAEL]], [{ key: S8_CHOICE_ID, is: 'meet_now' }]),
    single('pb05b', 7000, [[l('pb05b'), KAEL]], [{ key: S8_CHOICE_ID, is: 'meet_later' }]),
    single('pb05c', 7000, [[l('pb05c'), KAEL]], [{ key: S8_CHOICE_ID, is: 'not_yet' }]),
  ],
};

/**
 * *Peace Is Built*, chapter 3: PB06 the rule against collective punishment; PB07 the Wayfarer
 * Watch's own road; PB08 the festival and PB09 the training yard (the village heroes, with the
 * selected heroes' portraits and lines); PB10 the bridge at sunrise with Sheng Guo's closing line.
 */
export function peaceHomecoming(heroes: readonly string[] = []): CinematicDef {
  const who = stage8Speakers(heroes);
  return {
    id: 'cine.stage8.peace-homecoming',
    music: { cue: 'mus.stage8.peace', state: 'homecoming' },
    shots: [
      scene('pb06', 9000, [[l('pb06'), NARRATOR]]),
      scene('pb07', 9000, [
        [l('pb07a'), NARRATOR],
        [l('pb07b'), KAEL],
      ]),
      scene('pb08', 9000, [[l('pb08'), NARRATOR], ...heroLines('pb08', who)], { portraits: who }),
      scene('pb09', 9000, [[l('pb09'), NARRATOR], ...heroLines('pb09', who)], { portraits: who }),
      scene('pb10', 11000, [
        [l('pb10a'), NARRATOR],
        [l('pb10b'), ELDER],
      ]),
    ],
  };
}

/** Every Stage 8 sequence with no hero chosen, in story order (Museum Cinema, M40f). */
export const STAGE8_CHAPTERS: readonly CinematicDef[] = [
  mandateToProtect(),
  S8_EVACUATION_REVIEW,
  S8_ARCHIVE_REVIEW,
  S8_LEADER_CUSTODY_REVIEW,
  lastOrderEnds(),
  peaceAccountability(),
  S8_PEACE_INVITATION,
  S8_PEACE_ANSWER,
  peaceHomecoming(),
];

/**
 * The story state a record gives the sequences: `pkInsert.<id>` for each earned insert,
 * `pk.delayed` (cohorts Delayed or worse) and `pk.tokens` (spent archive tokens), and Kael's
 * answer when one is given.
 */
export function stage8State(r: PkRecord, answer?: Stage8Answer): StoryState {
  const f = pkFacts(r);
  return {
    ...Object.fromEntries(peaceInserts(r).map((id) => [`pkInsert.${id}`, 1])),
    'pk.delayed': f.delayed,
    'pk.tokens': f.tokens,
    ...(answer ? { [S8_CHOICE_ID]: answer } : {}),
  };
}

// --- the Lab's records (plan decision 6) -----------------------------------------------------

type Step = [PkEvent, string];

/** Applies a list of (change, source) pairs; a refused change is a bug in the list. */
function play(steps: readonly Step[]): PkRecord {
  let r = newPkRecord();
  for (const [e, src] of steps) {
    const x = applyPk(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
/** A cohort taken to Council Safe after `actions` completed hostile actions. */
const safe = (cohort: number, actions = 0): Step[] => [
  [{ kind: 'routes-open', cohort }, 'hero'],
  ...Array.from({ length: actions }, (_, action): Step => [
    { kind: 'cohort-action', cohort, action },
    cohort === 0 ? 'sysjammer' : 'batonint',
  ]),
  [{ kind: 'evacuate', cohort }, 'canon'],
  [{ kind: 'council-safe', cohort }, 'canon'],
];
const spend = (token: number): Step => [
  { kind: 'token-spend', token },
  token === 2 ? 'damon' : 'sysjammer',
];
const branch = (b: number): Step[] =>
  Array.from({ length: 1 + PK_DATA.branches[b]!.steps.length }, (): Step => [
    { kind: 'branch-step', branch: b },
    'hero',
  ]);
/** A valid clear with the given cohort actions, tokens, custody entries, branches and damage. */
const finish = (
  o: {
    actions?: number[];
    tokens?: number[];
    entries?: number[];
    branches?: number[];
    property?: number[];
  } = {},
): PkRecord =>
  play([
    ...[0, 1].flatMap((c) => safe(c, o.actions?.[c] ?? 0)),
    ...(o.tokens ?? []).map(spend),
    ...(o.entries ?? []).map((entry): Step => [
      { kind: 'custody-entry', entry },
      PK_DATA.custody[entry]!.source,
    ]),
    ...(o.property ?? []).flatMap((n, ledger) =>
      Array.from({ length: n }, (): Step => [{ kind: 'property', ledger }, 'hero']),
    ),
    ...(o.branches ?? []).flatMap(branch),
    ...[0, 1, 2].map((leader): Step => [{ kind: 'capture', leader }, 'hero']),
  ]);

export interface Stage8LabRecord {
  id: string;
  record: PkRecord;
}

/**
 * The records the Lab's *Stage 8* panel plays the reviews and the ending with (decision 6): a
 * clean run; a Delayed cohort and a Reconstructed archive; an Emergency Assisted cohort with an
 * Essential Set archive and custody entries; both branches; everything at once.
 */
export const S8_LAB_RECORDS: readonly Stage8LabRecord[] = [
  { id: 'clean', record: finish() },
  { id: 'delayed', record: finish({ actions: [1, 0], tokens: [0] }) },
  { id: 'assisted', record: finish({ actions: [0, 2], tokens: [0, 2], entries: [0, 1] }) },
  { id: 'branches', record: finish({ branches: [0, 1] }) },
  {
    id: 'everything',
    record: finish({
      actions: [2, 1],
      tokens: [1, 2],
      entries: [0, 1, 2],
      branches: [0, 1],
      property: [1, 0, 0, 0],
    }),
  },
];

/** The inserts and story state of a Lab record (with Kael's answer for chapter 2). */
export function stage8LabState(
  id: string,
  answer?: Stage8Answer,
): { inserts: PkInsert[]; state: StoryState } {
  const r = S8_LAB_RECORDS.find((x) => x.id === id) ?? S8_LAB_RECORDS[0]!;
  return { inserts: peaceInserts(r.record), state: stage8State(r.record, answer) };
}

// --- the briefing (plan decision 5, spec §4) --------------------------------------------------

/**
 * The briefing backdrop (`story.stage8.brief`, S8-BRIEF: the staging canopy on the riverside
 * promenade, its map table, the Council vans and Wenshou parked, the Forum across the river, no
 * people) has no writing. The game draws the seven links on a route card on the paving at the
 * bottom left, two place markers (the staging canopy at about 53 % across and 64 % down, the
 * Forum's glass front at 80 % and 20 %), Sheng Guo's four priorities on a card at the bottom
 * right, and the note that Kael and the Wayfarer Watch coordinate voluntarily.
 */
export const S8_BRIEF_ROUTE = { x: 0.03, y: 0.5, ids: PK_LINKS } as const;
export const S8_BRIEF_MARKERS: readonly { id: string; x: number; y: number }[] = [
  { id: 'staging', x: 0.53, y: 0.64 },
  { id: 'forum', x: 0.8, y: 0.2 },
];
/** Sheng Guo's four priorities (spec §4): people, evidence, stopping coercion, live capture. */
export const S8_PRIORITIES = [
  's8.priority.1',
  's8.priority.2',
  's8.priority.3',
  's8.priority.4',
] as const;

// --- the score (spec §24, §27.5; plan decision 7) ---------------------------------------------

const loop = (id: string, bars: number, bpm?: number) => ({
  asset: `mus.stage8.${id}`,
  bars,
  ...(bpm ? { bpm } : {}),
});
const once = (id: string, bars: number, bpm?: number) => ({ ...loop(id, bars, bpm), once: true });

/**
 * *Strength in Service of Peace* (tools/audio/build_stage8_score.py). Bar counts and tempi are
 * the built loops' (keys as delivered). M01 tracks at 53 BPM (two thirds of its pulse, so a
 * tracked bar is a bar and a half), M02 at 120, M03 at 124, Rhea's 04A to 04D at 140, M05 at 72
 * and M06 at 68. M02, M03 and M06 each give several parts in one cue.
 */
export const STAGE8_MUSIC: readonly MusicCueDef[] = [
  {
    id: 'mus.stage8.mandate',
    title: 'music.stage8.1',
    bpm: 53,
    beatsPerBar: 4,
    states: {
      title: loop('mandate.title', 8),
      intro: once('mandate.intro', 8),
      staging: loop('mandate.staging', 16),
    },
  },
  {
    id: 'mus.stage8.service',
    title: 'music.stage8.2',
    bpm: 120,
    beatsPerBar: 4,
    states: {
      'forum-doors': loop('service.forum-doors', 32),
      'hold-what-remains': loop('service.hold-what-remains', 32),
    },
  },
  {
    id: 'mus.stage8.command',
    title: 'music.stage8.4',
    bpm: 124,
    beatsPerBar: 4,
    states: {
      'command-line': loop('command.command-line', 32),
      withdrawal: loop('command.withdrawal', 32),
    },
  },
  {
    id: 'mus.stage8.vector',
    title: 'music.stage8.6',
    bpm: 140,
    beatsPerBar: 4,
    states: {
      authority: loop('vector.authority', 32),
      baton: loop('vector.baton', 32),
      'last-order': loop('vector.last-order', 16),
      custody: once('vector.custody', 17),
    },
    stingers: [
      { to: 'baton', asset: 'mus.stage8.sting.phase', bars: 1 },
      { to: 'last-order', asset: 'mus.stage8.sting.phase', bars: 1 },
      { to: 'custody', asset: 'mus.stage8.sting.resolve', bars: 1 },
    ],
  },
  {
    id: 'mus.stage8.last-order',
    title: 'music.stage8.7',
    bpm: 72,
    beatsPerBar: 4,
    states: {
      review: loop('last-order.review', 8, 70.3),
      coda: once('last-order.coda', 45),
      results: loop('last-order.results', 8),
    },
  },
  {
    id: 'mus.stage8.peace',
    title: 'music.stage8.8',
    bpm: 68,
    beatsPerBar: 4,
    states: {
      repair: once('peace.repair', 28),
      choice: loop('peace.choice', 8),
      homecoming: once('peace.homecoming', 30),
      ending: loop('peace.ending', 8),
    },
  },
  {
    id: 'mus.stage8.river-returned',
    title: 'music.stage8.9',
    bpm: 84,
    beatsPerBar: 4,
    states: {
      theme: loop('river-returned.theme', 16),
      whole: once('river-returned.whole', 42),
    },
  },
  {
    // M40f: *Those Who Built Peace*, the eight-family credits medley (River Returned opens it,
    // Peace Is Built's last chapter closes it; tools/audio/build_stage8_medley.py). Played once at
    // a nominal 60 BPM (a bar is 4 s).
    id: 'mus.stage8.credits',
    title: 'music.stage8.10',
    bpm: 60,
    beatsPerBar: 4,
    states: {
      medley: once('credits.medley', 50),
    },
  },
];

/**
 * The spec §24 names of the score's moments, in order (the Lab's *Music* list and the Museum
 * Music Hall): each is a cue and state. The medley *Those Who Built Peace* is M40f's.
 */
export const STAGE8_CUE_NAMES: readonly { title: string; cue: string; state: string }[] = [
  { title: 'music.stage8.1', cue: 'mus.stage8.mandate', state: 'title' },
  { title: 'music.stage8.2', cue: 'mus.stage8.service', state: 'forum-doors' },
  { title: 'music.stage8.3', cue: 'mus.stage8.service', state: 'hold-what-remains' },
  { title: 'music.stage8.4', cue: 'mus.stage8.command', state: 'command-line' },
  { title: 'music.stage8.5', cue: 'mus.stage8.command', state: 'withdrawal' },
  { title: 'music.stage8.6', cue: 'mus.stage8.vector', state: 'authority' },
  { title: 'music.stage8.7', cue: 'mus.stage8.last-order', state: 'coda' },
  { title: 'music.stage8.8', cue: 'mus.stage8.peace', state: 'ending' },
];

/** The seven coded ambience beds (spec §27.5), by link; M40b to M40e play them on the route. */
export const STAGE8_AMBIENCE: Readonly<Record<string, string>> = {
  // Guo 2026-12-30 (M40f playtest): no riverside bed under the staging music; the staging
  // link plays the score alone. The bed stays delivered (STAGE8_AMBIENCE_BEDS[0]) but unused.
  atrium: STAGE8_AMBIENCE_BEDS[1],
  services: STAGE8_AMBIENCE_BEDS[2],
  spine: STAGE8_AMBIENCE_BEDS[3],
  yard: STAGE8_AMBIENCE_BEDS[4],
  hub: STAGE8_AMBIENCE_BEDS[5],
  command: STAGE8_AMBIENCE_BEDS[6],
};

/** M40f: the seven links (spec §3) of the stage's beats (ambience and music by link). */
export const STAGE8_BEAT_LINK: Readonly<Record<string, string>> = {
  staging: 'staging',
  'open-the-forum-doors': 'atrium',
  'hold-the-public-atrium': 'atrium',
  'protect-the-support-corridor': 'services',
  'care-must-continue': 'services',
  'preserve-the-physical-record': 'spine',
  'hold-the-data-spine': 'spine',
  'accounts-for-every-victim': 'spine',
  'damons-last-transaction': 'spine',
  'break-the-command-line': 'yard',
  'open-the-transport-route': 'yard',
  'cut-off-the-withdrawal': 'hub',
  'secure-the-command-floor': 'command',
  'end-the-withdrawal': 'command',
  'rhea-calder': 'command',
};

const LINK_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  staging: { cue: 'mus.stage8.mandate', state: 'staging' },
  atrium: { cue: 'mus.stage8.service', state: 'forum-doors' },
  services: { cue: 'mus.stage8.service', state: 'forum-doors' },
  spine: { cue: 'mus.stage8.service', state: 'hold-what-remains' },
  yard: { cue: 'mus.stage8.command', state: 'command-line' },
  hub: { cue: 'mus.stage8.command', state: 'withdrawal' },
  command: { cue: 'mus.stage8.command', state: 'command-line' },
};

/**
 * M40f: *Strength in Service of Peace* in a Stage 8 run (spec §24): each link's cue (M01 at the
 * staging area, M02's two parts from the doors to Damon's suite, M03's two parts in the Yard and
 * the Hub, M03 again on the command floor), *Vector Command* while Rhea fights (`rhea`, from the
 * Lab's rheaMusic), and the results bed of *The Last Order Ends*.
 */
export function stage8BeatMusic(
  beatId: string,
  o: { results?: boolean; rhea?: { cue: string; state: string } | null } = {},
): { cue: string; state: string } | null {
  if (o.results) return { cue: 'mus.stage8.last-order', state: 'results' };
  if (o.rhea) return o.rhea;
  const link = STAGE8_BEAT_LINK[beatId];
  return link ? (LINK_MUSIC[link] ?? null) : null;
}

/** The fifteen event stingers (spec §24; each under 3 s, faded, none like a warning). */
export const STAGE8_STINGERS = {
  checkpoint: 'mus.stage8.sting.checkpoint',
  briefing: 'mus.stage8.sting.briefing',
  cleared: 'mus.stage8.sting.cleared',
  cohort: 'mus.stage8.sting.cohort',
  token: 'mus.stage8.sting.token',
  branch: 'mus.stage8.sting.branch',
  gate: 'mus.stage8.sting.gate',
  withdrawal: 'mus.stage8.sting.withdrawal',
  phase: 'mus.stage8.sting.phase',
  resolve: 'mus.stage8.sting.resolve',
  custody: 'mus.stage8.sting.custody',
  rank: 'mus.stage8.sting.rank',
  achievement: 'mus.stage8.sting.achievement',
  museum: 'mus.stage8.sting.museum',
  campaign: 'mus.stage8.sting.campaign',
} as const;
export type Stage8Stinger = keyof typeof STAGE8_STINGERS;

/** Every stable score and stinger id (the manifest test; never renamed). */
export function stage8SoundIds(): string[] {
  const ids = new Set<string>();
  for (const c of STAGE8_MUSIC) for (const st of Object.values(c.states)) ids.add(st.asset);
  for (const s of Object.values(STAGE8_STINGERS)) ids.add(s);
  return [...ids].sort();
}

/**
 * Every story still the stage names (each sequence's start and end pictures, the inserts and the
 * answers), with the briefing, the credits backdrop, the choice cards, the loop's start and the
 * menu picture.
 */
export function stage8MediaIds(): string[] {
  const shots = STAGE8_CHAPTERS.flatMap((c) =>
    c.shots.flatMap((s) => ('motif' in s ? [] : [s.still, ...(s.end ? [s.end] : [])])),
  );
  return [
    ...new Set([
      ...shots,
      'story.stage8.brief',
      'story.stage8.credits',
      ...Object.values(S8_CHOICE_CARDS),
      S8_F01.still,
      'story.stage8.menu-bg',
    ]),
  ];
}

/**
 * M40b (lesson AT4): the Stage 8 place (backdrop area) of each M40 Lab room,
 * `bg.stage8.<place>.<layer>` (tools/art/import_stage8_m40b.py, B9 layers of the four M40b places;
 * the other places come with the milestones that use them).
 */
export const S8_ROOM_AREA: Readonly<Record<string, string>> = {
  'lab-m40-doors': 'entry',
  'lab-m40-atrium': 'atrium',
  'lab-m40-pylons': 'atrium',
  'lab-m40-corridor': 'services',
  'lab-m40-wenshou': 'atrium',
  'lab-m40-property': 'services',
  'lab-m40-care': 'carewing',
  'lab-m40-conditions': 'atrium',
  // M40c (tools/art/import_stage8_m40c.py): the archive, the Data Spine, the vault and the suite.
  'lab-m40-archive': 'records',
  'lab-m40-spine': 'spine',
  'lab-m40-recovery': 'records',
  'lab-m40-accounts': 'vault',
  'lab-m40-damon': 'suite',
  'lab-m40-damon-quick': 'suite',
  // M40d (tools/art/import_stage8_m40d.py): the Operations Yard, the transport route, the Hub.
  'lab-m40-roles': 'yard',
  'lab-m40-link': 'yard',
  'lab-m40-formations': 'yard',
  'lab-m40-command-line': 'yard',
  'lab-m40-route': 'route',
  'lab-m40-seals': 'route',
  'lab-m40-escort': 'hub',
  'lab-m40-neutral': 'hub',
  // M40e (tools/art/import_stage8_m40e.py): the command floor and the leadership chamber.
  'lab-m40-command-floor': 'cmdfloor',
  'lab-m40-withdrawal': 'cmdfloor',
  'lab-m40-han-quick': 'cmdfloor',
  'lab-m40-rhea': 'chamber',
  'lab-m40-rhea-baton': 'chamber',
  'lab-m40-rhea-last-order': 'chamber',
  'lab-m40-final': 'chamber',
  'pursuit-s8': 'hub',
  'pursuit-s8-disrupted': 'hub',
  'pursuit-s8-forced': 'hub',
  // M40f: the stage's own rooms (encounters/stage8.yaml), the staging area's layers imported by
  // tools/art/import_stage8_m40f.py.
  's8-staging': 'staging',
  's8-open-the-forum-doors': 'entry',
  's8-hold-the-public-atrium': 'atrium',
  's8-protect-the-support-corridor': 'services',
  's8-care-must-continue': 'carewing',
  's8-preserve-the-physical-record': 'records',
  's8-hold-the-data-spine': 'spine',
  's8-accounts-for-every-victim': 'vault',
  's8-damons-last-transaction': 'suite',
  's8-break-the-command-line': 'yard',
  's8-open-the-transport-route': 'route',
  's8-secure-the-command-floor': 'cmdfloor',
  's8-end-the-withdrawal': 'cmdfloor',
  's8-rhea-calder': 'chamber',
};

/** M40b: the Stage 8 places whose layers are imported (M40c to M40e their own; M40f the staging area). */
export const S8_PLACES = [
  'staging',
  'entry',
  'atrium',
  'services',
  'carewing',
  'records',
  'spine',
  'vault',
  'suite',
  'yard',
  'route',
  'hub',
  'cmdfloor',
  'chamber',
] as const;

/** Every backdrop layer id of the imported Stage 8 places (the manifest test). */
export function stage8LayerIds(): string[] {
  return S8_PLACES.flatMap((a) => ['far', 'mid', 'floor', 'fg'].map((x) => `bg.stage8.${a}.${x}`));
}
