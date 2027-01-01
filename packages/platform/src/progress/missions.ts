import {
  HEROES,
  PICKABLE_HEROES,
  MISSIONS,
  OPS_DATA,
  OPS_PACKAGES,
  heroOffered,
  opsSignature,
  OPS_GENERATOR_VERSION,
  opsChecksum,
  opsDecode,
  opsGenerate,
  opsUsedPackages,
  type OpsManifest,
  type GuestFacts,
  type MissionPackageDef,
  type OfferMode,
  type StoryChoiceDef,
} from '@ffp/sim';
import type { Profile, RunArchiveEntry, RunCanon, RunLabel, RunMode } from '../save/schema';
import { recordClear } from '../save/schema';
import { CAMPAIGN, MUSEUM, completedBranches, stageCompleted } from './campaign';
import type { StageResults } from '@ffp/sim';

/**
 * M26 Mission Hub (expanded game modes spec §5, §7, §9.2): content packages with stable IDs,
 * eligibility rules, Chronicle authentication, the Run Archive and the story choice record.
 * Everything is data in missions.yaml; these are pure reads and changes of a profile (the
 * shell saves).
 *
 * Eligibility is content access, never mastery (spec §5.4.3): a gate is a story stage
 * completed (Cheat-Assisted included) or a Chronicle authenticated; never a score, rank,
 * difficulty, Credits or another optional package.
 */
export const MISSION_PACKAGES: readonly MissionPackageDef[] = MISSIONS.packages;
export const STORY_TIMELINE: readonly string[] = MISSIONS.timeline;
export const STORY_CHOICES: readonly StoryChoiceDef[] = MISSIONS.storyChoices;
export const MISSION_FAMILIES = ['chronicle', 'remix', 'curated', 'operation'] as const;
export type MissionFamilyId = (typeof MISSION_FAMILIES)[number];

/** A package's state on the Hub. */
export type MissionState = 'locked' | 'notInstalled' | 'open';

export function missionPackage(id: string): MissionPackageDef | undefined {
  return MISSION_PACKAGES.find((m) => m.id === id);
}

/** Position on the story timeline (sort key): the stage it follows, then its place. */
export function timelineKey(m: MissionPackageDef): number {
  return STORY_TIMELINE.indexOf(m.after) * 100 + m.place;
}

/**
 * The packages one Hub destination shows, in timeline order. Lab test packages show only
 * in the M26 Lab profiles (`lab`).
 */
export function hubEntries(family: string, lab: boolean): MissionPackageDef[] {
  return MISSION_PACKAGES.filter((m) => m.family === family && (lab || !m.lab)).sort(
    (a, b) => timelineKey(a) - timelineKey(b),
  );
}

/** Is a story stage completed on this profile (a timeline stage beyond the campaign too)? */
export function storyCompleted(p: Profile, stage: string): boolean {
  return CAMPAIGN.some((c) => c.id === stage)
    ? stageCompleted(p, stage)
    : p.campaign.completed.includes(stage);
}

export function chronicleAuthenticated(p: Profile, id: string): boolean {
  return p.chronicles[id] !== undefined;
}

/** Is the package's gate met (its story stage completed, or its Chronicle authenticated)? */
export function gateMet(p: Profile, m: MissionPackageDef): boolean {
  if (m.gate.chronicle) return chronicleAuthenticated(p, m.gate.chronicle);
  return m.gate.stage ? storyCompleted(p, m.gate.stage) : true;
}

/**
 * Locked until its gate is met (the Hub shows only its spoiler-safe clue); then open when
 * its content is in this build, else Not installed. A late install opens at once when the
 * gate is already met.
 */
export function missionState(p: Profile, m: MissionPackageDef): MissionState {
  if (!gateMet(p, m)) return 'locked';
  return m.status === 'available' ? 'open' : 'notInstalled';
}

/** Playable roster ids (unique heroes, spec §3.2). */
// M38a: a hero whose sheets are not imported yet (`planned`) is never eligible.
const ROSTER = HEROES.filter((h) => !h.planned).map((h) => h.id);

/**
 * M33c (Reedwater §6.2, review 19 check 2): the guest facts of the local profiles: the guests
 * any of them unlocked, and the guest packages this build has installed (a package whose
 * content is available; the portable build always has Reedwater, §34.7).
 */
export function guestFacts(...profiles: readonly (Profile | null | undefined)[]): GuestFacts {
  const unlocked = new Set<string>();
  for (const p of profiles) if (p) for (const h of unlockedGuests(p)) unlocked.add(h);
  // M38d (review 30 check 12): a wayfarer hero's `storyAfter` stage cleared on a local profile
  // (Kael in Curated Missions once Stage 7 is cleared).
  const cleared = new Set<string>();
  for (const p of profiles)
    if (p) for (const s of STORY_TIMELINE) if (storyCompleted(p, s)) cleared.add(s);
  return {
    unlocked: [...unlocked],
    installed: MISSION_PACKAGES.filter((m) => m.status === 'available' && m.stage).map(
      (m) => m.stage!,
    ),
    cleared: [...cleared],
  };
}

/** M33c: the §6.2 offer mode of a package's hero picker. */
export function offerModeOf(m: MissionPackageDef): OfferMode {
  if (m.family === 'chronicle') return 'story';
  if (m.family === 'remix') return 'remix';
  if (m.family === 'operation') return 'random';
  return 'curated';
}

/**
 * M33c: the guest heroes a package offers on top of its list: an unlocked guest whose
 * package is installed in every curated, remix and operation package, and a guest in its
 * own package (Lin Lan in Reedwater). A Chronicle never offers one.
 */
export function guestsOffered(m: MissionPackageDef, facts: GuestFacts = {}): string[] {
  const mode = m.stage && HEROES.some((h) => h.guest === m.stage) ? 'package' : offerModeOf(m);
  const f = { ...facts, package: m.stage ?? undefined };
  // M38d: and the Wayfarer Watch founders once the Chronicle's clear unlocked them.
  return HEROES.filter(
    (h) => (h.access === 'guest' || h.access === 'wayfarer') && heroOffered(h, mode, f),
  ).map((h) => h.id);
}

/**
 * Who may play the package with `players` players: `fixed` lists the historically correct
 * participants per seat (no choice); `eligible` the heroes the players choose from (each
 * hero once). Characters that are not playable yet never appear in `eligible`. M33c: a pool
 * or `any` package also offers the guests `facts` open (guestsOffered).
 */
export function missionHeroes(
  m: MissionPackageDef,
  players: number,
  facts: GuestFacts = {},
): { fixed: string[] | null; eligible: string[] } {
  const r = m.heroes;
  if (r.rule === 'fixed') {
    // M32c (Stage 5 §4): `soloPick` lets one player pick any one of the fixed heroes.
    if (r.soloPick && players === 1)
      return { fixed: null, eligible: r.list.filter((h) => ROSTER.includes(h)) };
    // M38a (Road Between §3, review 30 check 2): co-op picks two different heroes of the list.
    if (r.coopPick && players === 2)
      return { fixed: null, eligible: r.list.filter((h) => ROSTER.includes(h)) };
    const fixed = r.list.slice(0, players);
    return { fixed, eligible: fixed.filter((h) => ROSTER.includes(h)) };
  }
  const withGuests = (list: string[]) => [
    ...list,
    ...guestsOffered(m, facts).filter((h) => !list.includes(h)),
  ];
  // M34a (MR-1): a guest the list names from another package (Lin Lan in *The Medicine
  // Road*) is offered only when the shared rule offers her (unlocked and installed).
  const offered = guestsOffered(m, facts);
  const listed = (h: string) => {
    const def = HEROES.find((x) => x.id === h);
    if (!def) return false;
    return def.access !== 'guest' || def.guest === m.stage || offered.includes(h);
  };
  if (r.rule === 'pool') return { fixed: null, eligible: withGuests(r.list.filter(listed)) };
  // M32a: 'any' offers the pickable heroes (historical heroes come through a stage roster).
  // M32c: plus the package's own list (the Stage 5 Remix adds young Sheng and Liang, S5-2).
  return {
    fixed: null,
    eligible: withGuests([...PICKABLE_HEROES, ...r.list.filter((h) => ROSTER.includes(h))]),
  };
}

/** Why the package cannot be launched with `players` players (null: it can). */
export function launchBlock(
  p: Profile,
  m: MissionPackageDef,
  players: number,
  facts: GuestFacts = guestFacts(p),
): 'locked' | 'notInstalled' | 'players' | 'heroes' | null {
  const s = missionState(p, m);
  if (s !== 'open') return s;
  if (!m.players.includes(players)) return 'players';
  const h = missionHeroes(m, players, facts);
  if (
    h.fixed ? h.fixed.length < players || h.eligible.length < players : h.eligible.length < players
  )
    return 'heroes';
  return null;
}

/** A Remix opened by this Chronicle (and every other package it gates). */
export function gatedBy(chronicle: string): MissionPackageDef[] {
  return MISSION_PACKAGES.filter((m) => m.gate.chronicle === chronicle);
}

/** Does the profile hold a record of an older version of this package (a Legacy record)? */
export function hasLegacy(p: Profile, m: MissionPackageDef): boolean {
  return p.runArchive.some((r) => r.contentId === m.id && r.packageVersion < m.version);
}

/** Is a Run Archive entry from an older package version than the current one? */
export function isLegacy(r: RunArchiveEntry): boolean {
  const m = missionPackage(r.contentId);
  return !!m && r.packageVersion < m.version;
}

// --- Random Operations board (spec §5.5.1: Spoiler-Safe Validated Content Pool) ---------

export interface OperationPool {
  /** Story stages whose content entered the pool (cleared ones, in story order). */
  stages: string[];
  /** M41a (RO-1): every package in the pool (stages, Curated Missions, the Chronicle), in bit order. */
  packages: string[];
  /** M41a (RO-14): the pool signature, one bit per package (`opsSignature`). */
  signature: number;
  /** Operation arena profiles of those packages (RO-2). */
  arenas: number;
  /** Enemy kits the pool may draw, by id (no boss, named person, mount or civilian; RO-3). */
  enemies: string[];
  /** Heroes eligible for generated operations. */
  heroes: string[];
}

/**
 * M41a (RO-1, review 36 check 2): is a pool package cleared on this profile? A Story stage by
 * its own completion; a Curated Mission or the Chronicle by a clear of its Hub package.
 */
export function opsPackageCleared(p: Profile, id: string): boolean {
  const def = OPS_DATA.packages.find((x) => x.id === id);
  if (!def) return false;
  if (def.clear === 'stage') return storyCompleted(p, id);
  return (p.missions[def.clear]?.clears ?? 0) > 0;
}

/**
 * The content a generated operation may draw from (spec §5.5.1, §19.1): only cleared content
 * enters (Story stages, Curated Missions and Chronicles since M41a); bosses, named people,
 * mounts and civilians never do. The Lab packages never enter.
 */
export function operationPool(p: Profile, partner?: Profile | null): OperationPool {
  const stages = STORY_TIMELINE.filter((s) => storyCompleted(p, s));
  const packages = OPS_PACKAGES.filter((id) => opsPackageCleared(p, id));
  const arenas = OPS_DATA.arenas.filter((a) => packages.includes(a.origin));
  const enemies = OPS_DATA.enemies
    .filter((e) => e.exclude === null && e.origin !== null && packages.includes(e.origin))
    .map((e) => e.kit)
    .sort();
  // M41a follow-up (Guo, 2026-12-30): every playable hero can go on an operation, without the
  // guest, founder or historical unlock rules of the other modes (spec §19.1 as amended).
  void partner;
  const heroes = HEROES.filter((h) => !h.planned).map((h) => h.id);
  return {
    stages,
    packages,
    signature: opsSignature(packages),
    arenas: arenas.length,
    enemies,
    heroes,
  };
}

// --- Run Archive (spec §7) --------------------------------------------------------------

/** Unpinned entries kept; older unpinned ones compact away, pinned ones never do. */
export const ARCHIVE_KEEP = 100;

export interface ArchiveReport {
  contentId: string;
  packageVersion: number;
  mode: RunMode;
  canon: RunCanon;
  outcome: 'cleared' | 'failed';
  grade: string | null;
  points: number | null;
  difficulty: string;
  heroes: string[];
  players: number;
  timeFrames: number | null;
  labels: RunLabel[];
  gameVersion: string;
}

/** Writes a finished run to the Run Archive (newest first) and returns its entry. */
export function archiveRun(p: Profile, r: ArchiveReport, now = Date.now()): RunArchiveEntry {
  let id = `r${now.toString(36)}`;
  for (let n = 1; p.runArchive.some((e) => e.id === id); n += 1) id = `r${now.toString(36)}-${n}`;
  const entry: RunArchiveEntry = {
    id,
    ...r,
    heroes: [...r.heroes],
    labels: [...r.labels],
    endedAt: now,
    pinned: false,
  };
  p.runArchive = compactArchive([entry, ...p.runArchive]);
  return entry;
}

/** Keeps every pinned entry and the newest ARCHIVE_KEEP unpinned ones, in order. */
export function compactArchive(list: RunArchiveEntry[]): RunArchiveEntry[] {
  let unpinned = 0;
  return list.filter((e) => e.pinned || (unpinned += 1) <= ARCHIVE_KEEP);
}

export function pinRun(p: Profile, id: string, pinned: boolean): void {
  const e = p.runArchive.find((x) => x.id === id);
  if (e) e.pinned = pinned;
  if (!pinned) p.runArchive = compactArchive(p.runArchive);
}

/** Archive entries of a mode (all: every mode), newest first. */
export function archiveOf(p: Profile, mode: RunMode | 'all'): RunArchiveEntry[] {
  return p.runArchive.filter((e) => mode === 'all' || e.mode === mode);
}

/** What replaying an archived run starts, or why it cannot be replayed now. */
export type ReplayTarget =
  | { kind: 'story'; stage: string; difficulty: string; heroes: string[]; players: number }
  | { kind: 'mission'; id: string; difficulty: string; heroes: string[]; players: number }
  | {
      kind: 'operation';
      manifest: OpsManifest;
      difficulty: string;
      heroes: string[];
      players: number;
      loadout: 'standard' | 'open';
      name: string;
      shared: boolean;
    }
  | { kind: 'blocked'; reason: 'locked' | 'notInstalled' | 'players' | 'heroes' | 'unknown' };

/**
 * Replay from the Archive: the same content, difficulty, player count and heroes again,
 * as a new run under the current version (a Legacy entry plays the current package).
 */
export function replayTarget(p: Profile, e: RunArchiveEntry, lab = true): ReplayTarget {
  const base = { difficulty: e.difficulty, heroes: [...e.heroes], players: e.players };
  if (e.mode === 'story') {
    const c = CAMPAIGN.find((x) => x.content === e.contentId);
    if (!c) return { kind: 'blocked', reason: 'notInstalled' };
    const open = c.opens === null || stageCompleted(p, c.opens);
    return open ? { kind: 'story', stage: c.id, ...base } : { kind: 'blocked', reason: 'locked' };
  }
  // M41d (spec §5.5.7): an operation replays from its code when this version regenerates the
  // same manifest (the checksum matches) and the profile has cleared its content.
  if (e.mode === 'operation') {
    const o = e.ops;
    const d = o ? opsDecode(o.code) : null;
    if (!o || !d?.ok || d.generator !== OPS_GENERATOR_VERSION)
      return { kind: 'blocked', reason: 'unknown' };
    const m = opsGenerate(d.request);
    if (!m || opsChecksum(m) !== o.checksum) return { kind: 'blocked', reason: 'unknown' };
    const used = opsUsedPackages(m);
    if (!used.every((x) => opsPackageCleared(p, x))) return { kind: 'blocked', reason: 'locked' };
    return {
      kind: 'operation',
      manifest: m,
      ...base,
      difficulty: m.difficulty,
      loadout: o.loadout,
      name: o.name,
      shared: o.shared,
    };
  }
  const m = missionPackage(e.contentId);
  if (!m || (m.lab && !lab)) return { kind: 'blocked', reason: 'unknown' };
  const block = launchBlock(p, m, e.players);
  if (block) return { kind: 'blocked', reason: block };
  const difficulty = m.difficulties.includes(e.difficulty) ? e.difficulty : m.difficulties[0]!;
  return { kind: 'mission', id: m.id, ...base, difficulty };
}

// --- mission results --------------------------------------------------------------------

export interface MissionOutcome {
  entry: RunArchiveEntry;
  /** A Chronicle's first completion authenticated its record (spec §5.2). */
  authenticated: boolean;
  /** Packages that this completion opened (the Chronicle's Remix). */
  opened: string[];
}

/**
 * A Mission Mode run finished. Every run enters the Run Archive with its labels; a clean
 * clear updates the package's mission record (Remix keeps its own content ID, so it never
 * replaces the canonical participants' record); a Chronicle's first completion
 * (Cheat-Assisted included: content access is narrative) authenticates it and opens its
 * Remix at once, with no purchase, score, rank or difficulty requirement.
 */
export function recordMissionRun(
  p: Profile,
  m: MissionPackageDef,
  r: Omit<ArchiveReport, 'contentId' | 'packageVersion' | 'mode' | 'canon'>,
  difficultyOrder: readonly string[],
  now = Date.now(),
): MissionOutcome {
  const entry = archiveRun(
    p,
    {
      ...r,
      contentId: m.id,
      packageVersion: m.version,
      mode: m.family as RunMode,
      canon: m.canon as RunCanon,
    },
    now,
  );
  const cleared = r.outcome === 'cleared';
  if (cleared && !r.labels.includes('cheat-assisted'))
    recordClear(
      p,
      m.id,
      {
        grade: r.grade,
        timeFrames: r.timeFrames ?? 0,
        difficulty: r.difficulty,
        heroes: r.heroes,
      },
      difficultyOrder,
      now,
    );
  let authenticated = false;
  const opened: string[] = [];
  if (cleared && m.family === 'chronicle' && !chronicleAuthenticated(p, m.id)) {
    p.chronicles[m.id] = now;
    authenticated = true;
    for (const g of gatedBy(m.id)) opened.push(g.id);
  }
  return { entry, authenticated, opened };
}

// --- story choice record (campaign review G6, spec §9.2 Personal Paths) -----------------

export function storyChoice(id: string): StoryChoiceDef | undefined {
  return STORY_CHOICES.find((c) => c.id === id);
}

/**
 * Records a personal story choice by its stable ID (the latest choice stands). Unknown ids
 * or options are refused; a choice never changes the canonical campaign.
 */
export function recordStoryChoice(p: Profile, id: string, option: string): boolean {
  const c = storyChoice(id);
  if (!c || !c.options.includes(option)) return false;
  p.storyChoices[id] = option;
  return true;
}

/** Personal Paths: the recorded choices with their definitions, in story order. */
export function personalPaths(p: Profile): { def: StoryChoiceDef; option: string }[] {
  return STORY_CHOICES.filter((c) => p.storyChoices[c.id] !== undefined)
    .sort((a, b) => STORY_TIMELINE.indexOf(a.stage) - STORY_TIMELINE.indexOf(b.stage))
    .map((def) => ({ def, option: p.storyChoices[def.id]! }));
}

// --- M30: a Curated Mission played as a stage file (Storm over Qinglan) -----------------

/** M30: the package a stage file launches (null: the stage is not a mission's). */
export function missionOfStage(stage: string): MissionPackageDef | null {
  // M32c: a story stage's Chronicle and Remix launch the stage file too; a run of the stage
  // itself is Story Mode (the shell names the package it started).
  if (CAMPAIGN.some((c) => c.id === stage)) return null;
  return MISSION_PACKAGES.find((m) => m.stage === stage) ?? null;
}

/**
 * M32c (plan decision 1): the Chronicle a story stage's first clear authenticates (Stage 5:
 * *The Bell Before Dawn*), or null.
 */
export function chronicleOfStage(stage: string): MissionPackageDef | null {
  return (
    MISSION_PACKAGES.find((m) => m.family === 'chronicle' && m.stage === stage && !m.lab) ?? null
  );
}

/**
 * M32c: a full Story Mode clear (Cheat-Assisted included: access is narrative) authenticates
 * the stage's Chronicle once and opens its Remix at once. Idempotent: returns what it opened
 * now (empty when already authenticated or the stage has no Chronicle).
 */
export function authenticateStoryChronicle(
  p: Profile,
  stage: string,
  now = Date.now(),
): { chronicle: string; opened: string[] } | null {
  const c = chronicleOfStage(stage);
  if (!c || chronicleAuthenticated(p, c.id)) return null;
  p.chronicles[c.id] = now;
  return { chronicle: c.id, opened: gatedBy(c.id).map((g) => g.id) };
}

/** M32c: is the package a Mission Remix of a stage file (its run carries the Remix rule)? */
export function isStageRemix(m: MissionPackageDef | null | undefined): boolean {
  return !!m && m.stage !== null && m.rules === 'remix';
}

/**
 * M30: the one-time profile rewards of a Curated Mission (spec §18): emblem and title. M31b:
 * the same table keys a story stage by its content ID (Stage 4 spec §15: Verified Passage at
 * the first A, Keeper of the Chain at the first S; a continued run earns neither).
 */
export const MISSION_REWARDS: Readonly<
  Record<
    string,
    readonly {
      id: string;
      /** The rank it needs; 'clear' any valid clear (M34d: the first Ultimate title). */
      rank: 'A' | 'S' | 'clear';
      kind: 'emblem' | 'title' | 'fact';
      unbroken?: boolean;
      /** M34d: only a clear at Ultimate. */
      ultimate?: boolean;
    }[]
  >
> = {
  'curated.storm-over-qinglan': [
    { id: 'emblem.qinglan-rescue-knot', rank: 'A', kind: 'emblem' },
    { id: 'title.storm-responder', rank: 'S', kind: 'title' },
  ],
  'story.stage4.weight-of-inheritance': [
    { id: 'emblem.verified-passage', rank: 'A', kind: 'emblem', unbroken: true },
    { id: 'title.keeper-of-the-chain', rank: 'S', kind: 'title', unbroken: true },
  ],
  // M32b (Stage 5 spec §15.3): the text-free warning-bell emblem at the first A, Keeper of the
  // First Warning at the first S; never Cheat-Assisted, never a continued run.
  'story.stage5.bell-before-dawn': [
    { id: 'emblem.warning-bell', rank: 'A', kind: 'emblem', unbroken: true },
    { id: 'title.keeper-of-the-first-warning', rank: 'S', kind: 'title', unbroken: true },
  ],
  // M33b (Reedwater §21, plan decision 10): the Open Passage emblem at the first A, Keeper of
  // Safe Passage at the first S; never Cheat-Assisted.
  'curated.no-escape-at-reedwater': [
    { id: 'emblem.open-passage', rank: 'A', kind: 'emblem' },
    { id: 'title.keeper-of-safe-passage', rank: 'S', kind: 'title' },
  ],
  // M36e (Stage 6 spec §24.3): the text-free bridge-and-sun emblem at the first eligible A,
  // Guardian of the Renewal at the first eligible S (never Continued, Cheat-Assisted or Party
  // Changed: those runs have no rank).
  'story.stage6.price-of-leverage': [
    { id: 'emblem.bridge-sun', rank: 'A', kind: 'emblem', unbroken: true },
    { id: 'title.guardian-of-the-renewal', rank: 'S', kind: 'title', unbroken: true },
  ],
  // M39e (Stage 7 spec §17): the text-free Three Linked Keys emblem at the first eligible A,
  // Guardian of the Record at the first eligible S and Witness to the Truth at the first
  // eligible Ultimate clear (never Continued, Cheat-Assisted or Party Changed).
  'story.stage7.hidden-ledger': [
    { id: 'emblem.three-keys', rank: 'A', kind: 'emblem', unbroken: true },
    { id: 'title.guardian-of-the-record', rank: 'S', kind: 'title', unbroken: true },
    {
      id: 'title.witness-to-the-truth',
      rank: 'clear',
      kind: 'title',
      unbroken: true,
      ultimate: true,
    },
  ],
  // M40f (Stage 8 spec §19): the text-free Open Hands and Shield emblem at the first eligible A,
  // Guardian of Peace at the first eligible S and Peacekeeper of the Eight Paths at the first
  // eligible Ultimate clear (never Continued, Cheat-Assisted or Party Changed).
  'story.stage8.fight-for-peace': [
    { id: 'emblem.open-hands', rank: 'A', kind: 'emblem', unbroken: true },
    { id: 'title.guardian-of-peace', rank: 'S', kind: 'title', unbroken: true },
    {
      id: 'title.peacekeeper-of-the-eight-paths',
      rank: 'clear',
      kind: 'title',
      unbroken: true,
      ultimate: true,
    },
  ],
  // M34d (Medicine Road §19, plan decision 7): the Six-Case Convoy emblem at the first A, the
  // Clinic Route Patrol fact (the Wardrobe "Coming soon" colourway preview) at the first S, and
  // the Road of Care title at the first Ultimate clear; never Cheat-Assisted.
  'curated.medicine-road': [
    { id: 'emblem.six-case-convoy', rank: 'A', kind: 'emblem' },
    { id: 'fact.clinic-route-patrol', rank: 'S', kind: 'fact' },
    { id: 'title.road-of-care', rank: 'clear', kind: 'title', ultimate: true },
  ],
  // M37d (Vanishing Survey §23): the Survey Triangle emblem at the first A, the Survey Line
  // Patrol fact (the four heroes' cosmetic colourway, a Wardrobe preview) at the first S, and
  // the Keeper of the Safe Routes title at the first Ultimate clear; only a Standard run.
  'curated.vanishing-survey': [
    { id: 'emblem.survey-triangle', rank: 'A', kind: 'emblem' },
    { id: 'fact.survey-line-patrol', rank: 'S', kind: 'fact' },
    { id: 'title.keeper-of-the-safe-routes', rank: 'clear', kind: 'title', ultimate: true },
  ],
  // M38d (Road Between §10): the Three Paths emblem at the first A and the title Keeper of the
  // Open Road at the first S; never Cheat-Assisted or Party Changed.
  'chronicle.road-between': [
    { id: 'emblem.three-paths', rank: 'A', kind: 'emblem' },
    { id: 'title.keeper-of-the-open-road', rank: 'S', kind: 'title' },
  ],
};

/** M34d: the Ultimate difficulty's index (the first-Ultimate reward). */
const ULTIMATE = 4;

/**
 * M33b (Reedwater §6.2, review 19 check 2): the guest heroes a package's valid clear unlocks
 * (Lin Lan for *No Escape at Reedwater*): every hero whose `guest` package is the stage the
 * package launches.
 */
export function guestsOfPackage(m: MissionPackageDef): string[] {
  // M38d (Road Between §3): the Chronicle's clear unlocks its three founders (`package`).
  if (m.family === 'chronicle')
    return HEROES.filter((h) => h.access === 'wayfarer' && `chronicle.${h.package}` === m.id).map(
      (h) => h.id,
    );
  return m.stage
    ? HEROES.filter((h) => h.access === 'guest' && h.guest === m.stage).map((h) => h.id)
    : [];
}

/** The profile fact a guest hero's unlock writes (`heroes.<id>.unlocked`). */
export const unlockFact = (hero: string): string => `heroes.${hero}.unlocked`;

/** Guest heroes whose unlock fact is on the profile (the GuestFacts `unlocked` list). */
export function unlockedGuests(p: Profile): string[] {
  // M38d: the Wayfarer Watch founders' unlock facts too (`heroes.kael.unlocked` and kin).
  return HEROES.filter(
    (h) =>
      (h.access === 'guest' || h.access === 'wayfarer') &&
      (p.progress.progress[unlockFact(h.id)] ?? []).length > 0,
  ).map((h) => h.id);
}

/**
 * Writes a guest hero's unlock fact once (idempotent; a Cheat-Assisted clear included, it
 * grants nothing else). Returns whether it was written now.
 */
export function unlockGuest(p: Profile, hero: string, now = Date.now()): boolean {
  const key = unlockFact(hero);
  if ((p.progress.progress[key] ?? []).length > 0) return false;
  p.progress.progress[key] = [String(now)];
  return true;
}

/**
 * The first eligible A and S of a mission or story stage grant its emblem and title once
 * (never Cheat-Assisted; `unbroken` rewards never for a run that used a continue).
 * Idempotent: returns only what it granted now.
 */
export function grantRankRewards(p: Profile, id: string, results: StageResults): string[] {
  const rewards: string[] = [];
  if (results.cheatAssisted) return rewards;
  // M36e (Stage 6 §24.3): a Continued or Party Changed Stage 6 run has no rank to reward.
  const integrity = results.journey?.stage6?.integrity;
  if (integrity === 'cheat' || integrity === 'party') return rewards;
  // M37d (Vanishing Survey §21): a Cheat-Assisted or Party Changed survey run has no grade to
  // reward; a continued one does (Guo, as Stage 6).
  const survey = results.journey?.survey?.integrity;
  if (survey === 'cheat' || survey === 'party') return rewards;
  // M38d (Road Between §10): the same for the Chronicle's record.
  const road = results.journey?.road?.integrity;
  if (road === 'cheat' || road === 'party') return rewards;
  // M39e (Stage 7 §17): and for the Hidden Ledger's (an invalid record rewards nothing).
  const s7 = results.journey?.stage7;
  if (s7 && (s7.integrity === 'cheat' || s7.integrity === 'party' || !s7.valid)) return rewards;
  // M40f (Stage 8 §19): and for the Intervention record's.
  const s8 = results.journey?.stage8;
  if (s8 && (s8.integrity === 'cheat' || s8.integrity === 'party' || !s8.valid)) return rewards;
  const rank = results.overall;
  const got = p.progress.progress[`rewards:${id}`] ?? [];
  for (const r of MISSION_REWARDS[id] ?? []) {
    const ok = r.rank === 'clear' || rank === 'S' || (r.rank === 'A' && rank === 'A');
    if (!ok || got.includes(r.id)) continue;
    if (r.ultimate && results.difficulty !== ULTIMATE) continue;
    if (r.unbroken && results.continuesUsed > 0) continue;
    got.push(r.id);
    rewards.push(r.id);
  }
  if (got.length > 0) p.progress.progress[`rewards:${id}`] = got;
  return rewards;
}

/** The profile rewards a mission granted (the order they were earned). */
export function missionRewards(p: Profile, id: string): string[] {
  return [...(p.progress.progress[`rewards:${id}`] ?? [])];
}

/** Every emblem and title the profile holds (Records). */
export function profileRewards(p: Profile): { id: string; kind: 'emblem' | 'title' | 'fact' }[] {
  return Object.entries(MISSION_REWARDS).flatMap(([id, list]) => {
    const got = missionRewards(p, id);
    return list.filter((r) => got.includes(r.id)).map((r) => ({ id: r.id, kind: r.kind }));
  });
}

/**
 * M34d (§19, §32.5): the Clinic Route Patrol colourway shows as a Wardrobe "Coming soon"
 * preview once the first S of *The Medicine Road* wrote its fact (never wearable yet).
 */
export function clinicPatrolPreview(p: Profile): boolean {
  return missionRewards(p, 'curated.medicine-road').includes('fact.clinic-route-patrol');
}

/** M37d (§23): the Survey Line Patrol colourway preview, after the survey's first S. */
export function surveyPatrolPreview(p: Profile): boolean {
  return missionRewards(p, 'curated.vanishing-survey').includes('fact.survey-line-patrol');
}

export interface MissionCompletion {
  /** The package's first clear on this profile (Cheat-Assisted included). */
  first: boolean;
  /** Museum entries the clear unlocked (the archive, each completed branch's page). */
  unlocked: string[];
  /** Emblem and title ids granted now (first A, first S; never Cheat-Assisted). */
  rewards: string[];
  /** M33b: guest heroes whose unlock fact this clear wrote now (Lin Lan, once). */
  heroes?: string[];
}

/**
 * M30: a full run of a stage-file mission finished (spec §18). Its Museum record opens on
 * any clear (narrative access, Cheat-Assisted included), each completed branch expands it,
 * and the first eligible A and S grant the emblem and the title once. Idempotent: a repeat
 * grants nothing it already granted.
 */
export function completeMissionStage(
  p: Profile,
  m: MissionPackageDef,
  results: StageResults,
  now = Date.now(),
): MissionCompletion {
  const key = `clears:${m.id}`;
  const first = (p.progress.progress[key] ?? []).length === 0;
  if (first) p.progress.progress[key] = ['1'];
  const branches = completedBranches(results);
  const unlocked: string[] = [];
  for (const e of MUSEUM) {
    const u = e.unlock;
    if (u.kind !== 'mission' || u.mission !== m.id || p.museum.unlocked[e.id] !== undefined)
      continue;
    if (u.branch && !branches.includes(u.branch)) continue;
    // M33b: the Reedwater archive opens with either branch.
    if (u.anyBranch && !u.anyBranch.some((b) => branches.includes(b))) continue;
    // M37d: the restored Hazard Atlas needs both branches in the same run.
    if (u.allBranches && !u.allBranches.every((b) => branches.includes(b))) continue;
    p.museum.unlocked[e.id] = now;
    unlocked.push(e.id);
  }
  // M38d (Road Between §3): a Character Chronicle played as a stage file authenticates itself
  // with its first valid clear (Cheat-Assisted included: access is narrative) and opens its
  // Remix at once (Record Authenticated on the results).
  if (m.family === 'chronicle' && m.stage && !chronicleAuthenticated(p, m.id)) {
    p.chronicles[m.id] = now;
    unlocked.push(`chronicle:${m.id}`, ...gatedBy(m.id).map((g) => `opened:${g.id}`));
  }
  const rewards = grantRankRewards(p, m.id, results);
  // M33b: every valid clear (Cheat-Assisted included) writes the guest's unlock fact once.
  const heroes = guestsOfPackage(m).filter((h) => unlockGuest(p, h, now));
  return { first, unlocked, rewards, ...(heroes.length > 0 ? { heroes } : {}) };
}
