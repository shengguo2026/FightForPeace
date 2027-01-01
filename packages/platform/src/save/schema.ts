import type { Bindings, BindableInput } from '../input/actions';
import { ACTION_NAMES, DIRECTIONS } from '../input/actions';
import type { LayoutName } from '../input/layout';
import { isLocale, type Locale } from '../i18n/i18n';
import { emptyProgress, normalizeProgress, type ProgressRecord } from './progress';
import { normalizeOps, normalizeRunOps, type OpsRecord, type RunOpsFacts } from './operations';

/**
 * Profile schema (spec §15.1). Version 1 (M10); version 2 (M11) adds `progress` and the
 * cheat preference fields; version 3 (M21) adds `campaign` and gives the reserved Museum,
 * Sponsor Dossier and research slots their records; version 4 (M26) gives the Run Archive
 * its full entries (mode, canon label, package version, labels, pin) and adds Chronicle
 * authentication. Every change to this shape bumps
 * SAVE_VERSION and adds a migration in migrate.ts; old saves are migrated on load and the
 * original is kept until the migrated copy is written.
 *
 * Guardrails (roadmap M10): the story choice record (first entry Kael's reunion,
 * campaign review G6), mission records keyed by content ID (`story.stageN.<name>`,
 * `curated.<name>`, `chronicle.<name>`), a Run Archive slot, and reserved Museum, Sponsor
 * Dossier and research-milestone records.
 */
export const SAVE_VERSION = 4;

export type PromptStyle = 'auto' | 'xbox' | 'playstation' | 'nintendo' | 'generic';
export type FacingPreference = 'manual' | 'assisted';

export interface ProfileSettings {
  /** Gameplay (Profile scope). */
  facing: FacingPreference;
  /** Controls (Profile scope). */
  promptStyle: PromptStyle;
  layout: LayoutName | null;
  /** Accessibility: presentation only, never the simulation (Profile scope). */
  hudScale: number;
  highContrast: boolean;
  reducedFlashing: boolean;
  reducedShake: boolean;
  readableFont: boolean;
  subtitleSize: 'small' | 'medium' | 'large';
  subtitleBackground: boolean;
  speakerLabels: boolean;
  /** Audio levels, 0–100 (Profile scope). */
  volumeMaster: number;
  volumeMusic: number;
  volumeEffects: number;
  volumeVoice: number;
  /** M13: ambience and interface sounds, 0–100 (Profile scope). */
  volumeAmbience: number;
  volumeInterface: number;
  /** M32c (Stage 5 §18.3): the warning bells' own level. */
  volumeBell: number;
  /** M13: cinematics as video clips, or as their still artwork with the same subtitles. */
  cinematics: 'video' | 'stills';
  /** M13: cosmetic sparks and particles (impact cores, telegraphs and cues always stay). */
  particles: 'full' | 'reduced' | 'off';
  /**
   * M22: the language narration and dialogue are spoken in, independent of the text
   * language ('text' follows it; 'off' keeps subtitles only).
   */
  voiceLanguage: 'text' | 'en' | 'zh-CN' | 'de' | 'off';
  /** M22: speak lines without a voice file with the system voice (temporary, off by default). */
  systemVoice: boolean;
}

export const DEFAULT_SETTINGS: ProfileSettings = {
  facing: 'manual',
  promptStyle: 'auto',
  layout: null,
  hudScale: 100,
  highContrast: false,
  reducedFlashing: false,
  reducedShake: false,
  readableFont: false,
  subtitleSize: 'medium',
  subtitleBackground: true,
  speakerLabels: true,
  volumeMaster: 80,
  volumeMusic: 70,
  volumeEffects: 80,
  volumeVoice: 80,
  volumeAmbience: 80,
  volumeInterface: 80,
  volumeBell: 80,
  cinematics: 'video',
  particles: 'full',
  voiceLanguage: 'text',
  systemVoice: false,
};

/** A saved Continue point: the last checkpoint the profile reached in a stage. */
export interface CheckpointRecord {
  stage: string;
  difficulty: string;
  beat: number;
  heroes: string[];
  players: number;
  savedAt: number;
  /** M11: the run's cheats (canonical codes) and its Cheat-Assisted mark, or null. */
  cheats?: CheckpointCheats | null;
  /** M11: Standard (default) or Open run: the store ids of equipped techniques per slot. */
  loadout?: string[][];
  /** M31b: the run's Assisted aids (Aid bits of the simulation; absent: none). */
  aids?: number;
  /** M32c: the Mission Mode package the run was started as (Canonical Replay, Remix). */
  mission?: string;
}

/**
 * M32c Suspend Stage: a whole running world (the simulation snapshot: state format, rules
 * version, frame, hash and the world's JSON) and what the shell needs to resume it.
 */
export interface SuspendRecord {
  stage: string;
  difficulty: string;
  heroes: string[];
  savedAt: number;
  /** The Mission Mode package the run was started as (Canonical Replay), if any. */
  mission?: string;
  snapshot: { format: number; rules: string; frame: number; hash: number; world: string };
}

export interface CheckpointCheats {
  hero: string[][];
  session: string[];
  marked: boolean;
  firstBeat: number;
}

/** Per content ID (e.g. `story.stage1.broken-water-pact`). */
export interface MissionRecord {
  clears: number;
  bestGrade: string | null;
  bestTimeFrames: number | null;
  highestDifficulty: string | null;
  lastPlayedAt: number;
}

/** M26: the kind of activity a Run Archive entry records. */
export type RunMode = 'story' | 'chronicle' | 'remix' | 'curated' | 'operation';
export const RUN_MODES: readonly RunMode[] = [
  'story',
  'chronicle',
  'remix',
  'curated',
  'operation',
];
export type RunCanon = 'canonical' | 'side-story' | 'remix' | 'generated';
export const RUN_CANONS: readonly RunCanon[] = ['canonical', 'side-story', 'remix', 'generated'];
/**
 * Result labels (spec §3.4: result or ruleset labels, never canon labels): Cheat-Assisted,
 * Continued (resumed from a checkpoint), Practice (Lab practice from a later beat), Open
 * Loadout (bought techniques equipped).
 */
export const RUN_LABELS = ['cheat-assisted', 'continued', 'practice', 'open-loadout'] as const;
export type RunLabel = (typeof RUN_LABELS)[number];

/**
 * M26 Run Archive entry (spec §7): compact metadata of every finished run, competitive or
 * not; labels keep noncompetitive runs from masquerading as scores. Never rewritten.
 */
export interface RunArchiveEntry {
  /** Unique within the profile. */
  id: string;
  contentId: string;
  /** The content package version the run was played on (story stages: 1). */
  packageVersion: number;
  mode: RunMode;
  canon: RunCanon;
  endedAt: number;
  outcome: 'cleared' | 'failed';
  grade: string | null;
  /** 100-point grade total, or null (no grade). */
  points: number | null;
  difficulty: string;
  heroes: string[];
  players: number;
  timeFrames: number | null;
  labels: RunLabel[];
  gameVersion: string;
  /** Pinned entries are never compacted away. */
  pinned: boolean;
  /** M41d: a Random Operations result's facts (spec §5.5.6): code, seed, versions, name, facts. */
  ops?: RunOpsFacts;
}

/** M21 campaign progress: stages completed and started, What's New briefings seen. */
export interface CampaignRecord {
  completed: string[];
  started: string[];
  whatsNewSeen: string[];
}

/** M21 Museum: unlocked entry ids (when) and the entries the player has opened. */
export interface MuseumRecord {
  unlocked: Record<string, number>;
  viewed: string[];
}

export interface DossierRecord {
  unlocked: Record<string, number>;
  /** M28: Dossier pages the player opened (Paper Trail). */
  opened?: string[];
}

/** M21 formula research: completed milestones and recorded inputs (when). */
export interface ResearchRecord {
  milestones: Record<string, number>;
  inputs: Record<string, number>;
}

export function emptyCampaign(): CampaignRecord {
  return { completed: [], started: [], whatsNewSeen: [] };
}

export interface Profile {
  id: string;
  name: string;
  /** Temporary Guests are never written. */
  guest: boolean;
  createdAt: number;
  updatedAt: number;
  locale: Locale;
  settings: ProfileSettings;
  /** Remapped controls per device type; missing means the defaults. */
  bindings: { keyboard?: Bindings; keyboardP2?: Bindings; gamepad?: Bindings };
  /** The heroes picked last, per player slot. */
  lastHeroes: string[];
  checkpoint: CheckpointRecord | null;
  /** M32c: the one Suspend Stage record (absent: none). */
  suspended?: SuspendRecord;
  missions: Record<string, MissionRecord>;
  /** Story decisions by stable ID, e.g. `story.stage3.kael-reunion` → `meet_now`. */
  storyChoices: Record<string, string>;
  runArchive: RunArchiveEntry[];
  /** M26: Chronicles authenticated by a first completion (when): opens their Remix. */
  chronicles: Record<string, number>;
  /** M21: campaign progress, Museum, Sponsor Dossier and formula research. */
  campaign: CampaignRecord;
  museum: MuseumRecord;
  sponsorDossier: DossierRecord;
  research: ResearchRecord;
  /**
   * Versioned cheat-registry state (Elder's Secrets, M11): reusable hero-scoped
   * preferences per hero id (canonical codes). A new run starts without them unless the
   * player chooses to reuse them.
   */
  cheats: { registryVersion: number; enabled: string[]; heroPrefs: Record<string, string[]> };
  /** M11: Credits, store, Hero Mastery, achievements, records, Academy, My Combos. */
  progress: ProgressRecord;
  /** M41d: saved Random Operations, their best results and the Scoreboard categories. */
  operations?: OpsRecord;
}

/** Saved on the device, not in a profile: which profile was last used, first-launch done. */
export interface DeviceRecord {
  version: number;
  setupDone: boolean;
  lastProfile: string | null;
  locale: Locale;
  uiScale: number;
}

export const DEFAULT_DEVICE: DeviceRecord = {
  version: SAVE_VERSION,
  setupDone: false,
  lastProfile: null,
  locale: 'en',
  uiScale: 100,
};

export const STORY_STAGE1 = 'story.stage1.broken-water-pact';

let counter = 0;
/** A profile id that is unique on this device (time plus a counter plus randomness). */
export function newProfileId(now = Date.now()): string {
  counter = (counter + 1) % 1296;
  const rnd = Math.floor(Math.random() * 46656).toString(36);
  return `p${now.toString(36)}${counter.toString(36)}${rnd}`;
}

export function createProfile(name: string, locale: Locale, now = Date.now()): Profile {
  return {
    id: newProfileId(now),
    name,
    guest: false,
    createdAt: now,
    updatedAt: now,
    locale,
    settings: { ...DEFAULT_SETTINGS },
    bindings: {},
    lastHeroes: ['mountain', 'river'],
    checkpoint: null,
    missions: {},
    storyChoices: {},
    runArchive: [],
    chronicles: {},
    campaign: emptyCampaign(),
    museum: { unlocked: {}, viewed: [] },
    sponsorDossier: { unlocked: {}, opened: [] },
    research: { milestones: {}, inputs: {} },
    cheats: { registryVersion: 1, enabled: [], heroPrefs: {} },
    progress: emptyProgress(),
  };
}

export function createGuest(locale: Locale, now = Date.now()): Profile {
  return { ...createProfile('Guest', locale, now), id: 'guest', guest: true };
}

// --- validation -------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const pick = <T extends string>(v: unknown, options: readonly T[], d: T): T =>
  typeof v === 'string' && (options as readonly string[]).includes(v) ? (v as T) : d;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normalizeSettings(raw: unknown): ProfileSettings {
  const r = isObj(raw) ? raw : {};
  const d = DEFAULT_SETTINGS;
  const vol = (k: keyof ProfileSettings) => clamp(Math.round(num(r[k], d[k] as number)), 0, 100);
  return {
    facing: pick(r.facing, ['manual', 'assisted'] as const, d.facing),
    promptStyle: pick(
      r.promptStyle,
      ['auto', 'xbox', 'playstation', 'nintendo', 'generic'] as const,
      d.promptStyle,
    ),
    layout:
      r.layout === null ? null : pick(r.layout, ['qwerty', 'qwertz', 'azerty'] as const, 'qwerty'),
    hudScale: clamp(Math.round(num(r.hudScale, d.hudScale)), 75, 150),
    highContrast: bool(r.highContrast, d.highContrast),
    reducedFlashing: bool(r.reducedFlashing, d.reducedFlashing),
    reducedShake: bool(r.reducedShake, d.reducedShake),
    readableFont: bool(r.readableFont, d.readableFont),
    subtitleSize: pick(r.subtitleSize, ['small', 'medium', 'large'] as const, d.subtitleSize),
    subtitleBackground: bool(r.subtitleBackground, d.subtitleBackground),
    speakerLabels: bool(r.speakerLabels, d.speakerLabels),
    volumeMaster: vol('volumeMaster'),
    volumeMusic: vol('volumeMusic'),
    volumeEffects: vol('volumeEffects'),
    volumeVoice: vol('volumeVoice'),
    volumeAmbience: vol('volumeAmbience'),
    volumeInterface: vol('volumeInterface'),
    volumeBell: vol('volumeBell'),
    cinematics: pick(r.cinematics, ['video', 'stills'] as const, d.cinematics),
    particles: pick(r.particles, ['full', 'reduced', 'off'] as const, d.particles),
    voiceLanguage: pick(
      r.voiceLanguage,
      ['text', 'en', 'zh-CN', 'de', 'off'] as const,
      d.voiceLanguage,
    ),
    systemVoice: bool(r.systemVoice, d.systemVoice),
  };
}

const INPUTS: readonly BindableInput[] = [...DIRECTIONS, ...ACTION_NAMES];

/** A binding set from a save, or undefined when it is not a complete, valid set. */
export function normalizeBindings(raw: unknown): Bindings | undefined {
  if (!isObj(raw) || (raw.device !== 'keyboard' && raw.device !== 'gamepad')) return undefined;
  if (!isObj(raw.codes)) return undefined;
  const codes = {} as Record<BindableInput, string[]>;
  for (const input of INPUTS) {
    const list = raw.codes[input];
    if (!Array.isArray(list) || !list.every((c) => typeof c === 'string')) return undefined;
    codes[input] = [...(list as string[])];
  }
  return { device: raw.device, codes };
}

function record<T>(raw: unknown, each: (v: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const val = each(v);
    if (val !== undefined) out[k] = val;
  }
  return out;
}

/** M32c: a stored suspend record, or null when it is missing or damaged. */
function normalizeSuspend(raw: unknown): SuspendRecord | null {
  if (!isObj(raw) || typeof raw.stage !== 'string' || !isObj(raw.snapshot)) return null;
  const s = raw.snapshot;
  if (typeof s.world !== 'string' || typeof s.rules !== 'string') return null;
  return {
    stage: raw.stage,
    difficulty: str(raw.difficulty, 'medium'),
    heroes: Array.isArray(raw.heroes)
      ? raw.heroes.filter((h): h is string => typeof h === 'string').slice(0, 2)
      : [],
    savedAt: num(raw.savedAt, 0),
    ...(typeof raw.mission === 'string' && /^[a-z]+\.[a-z0-9-]+$/.test(raw.mission)
      ? { mission: raw.mission }
      : {}),
    snapshot: {
      format: num(s.format, 0),
      rules: s.rules,
      frame: num(s.frame, 0),
      hash: num(s.hash, 0),
      world: s.world,
    },
  };
}

/**
 * Checks a current-version profile and fills fields a newer minor build may have added
 * with defaults. Throws when the profile is not usable (no id or name).
 */
export function normalizeProfile(raw: unknown): Profile {
  if (!isObj(raw)) throw new Error('profile is not an object');
  if (typeof raw.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(raw.id))
    throw new Error('profile id is invalid');
  if (typeof raw.name !== 'string') throw new Error('profile name is missing');
  const b = isObj(raw.bindings) ? raw.bindings : {};
  const cp = isObj(raw.checkpoint) ? raw.checkpoint : null;
  const cheats = isObj(raw.cheats) ? raw.cheats : {};
  return {
    id: raw.id,
    name: raw.name.slice(0, 40),
    guest: false,
    createdAt: num(raw.createdAt, 0),
    updatedAt: num(raw.updatedAt, 0),
    locale: isLocale(raw.locale) ? raw.locale : 'en',
    settings: normalizeSettings(raw.settings),
    bindings: {
      keyboard: normalizeBindings(b.keyboard),
      keyboardP2: normalizeBindings(b.keyboardP2),
      gamepad: normalizeBindings(b.gamepad),
    },
    lastHeroes: Array.isArray(raw.lastHeroes)
      ? raw.lastHeroes.filter((h): h is string => typeof h === 'string').slice(0, 4)
      : ['mountain', 'river'],
    checkpoint:
      cp && typeof cp.stage === 'string'
        ? {
            stage: cp.stage,
            difficulty: str(cp.difficulty, 'medium'),
            beat: Math.max(0, Math.round(num(cp.beat, 0))),
            heroes: Array.isArray(cp.heroes)
              ? cp.heroes.filter((h): h is string => typeof h === 'string')
              : [],
            players: clamp(Math.round(num(cp.players, 1)), 1, 2),
            savedAt: num(cp.savedAt, 0),
            cheats: isObj(cp.cheats)
              ? {
                  hero: Array.isArray(cp.cheats.hero)
                    ? cp.cheats.hero
                        .slice(0, 2)
                        .map((l) =>
                          Array.isArray(l)
                            ? l.filter((c): c is string => typeof c === 'string')
                            : [],
                        )
                    : [],
                  session: Array.isArray(cp.cheats.session)
                    ? cp.cheats.session.filter((c): c is string => typeof c === 'string')
                    : [],
                  marked: bool(cp.cheats.marked, false),
                  firstBeat: Math.round(num(cp.cheats.firstBeat, -1)),
                }
              : null,
            loadout: Array.isArray(cp.loadout)
              ? cp.loadout
                  .slice(0, 2)
                  .map((l) =>
                    Array.isArray(l) ? l.filter((c): c is string => typeof c === 'string') : [],
                  )
              : [],
            ...(num(cp.aids, 0) > 0 ? { aids: clamp(Math.round(num(cp.aids, 0)), 0, 7) } : {}),
            ...(typeof cp.mission === 'string' && /^[a-z]+\.[a-z0-9-]+$/.test(cp.mission)
              ? { mission: cp.mission }
              : {}),
          }
        : null,
    ...(normalizeSuspend(raw.suspended) ? { suspended: normalizeSuspend(raw.suspended)! } : {}),
    missions: record(raw.missions, (v) =>
      isObj(v)
        ? {
            clears: Math.max(0, Math.round(num(v.clears, 0))),
            bestGrade: typeof v.bestGrade === 'string' ? v.bestGrade : null,
            bestTimeFrames: typeof v.bestTimeFrames === 'number' ? v.bestTimeFrames : null,
            highestDifficulty: typeof v.highestDifficulty === 'string' ? v.highestDifficulty : null,
            lastPlayedAt: num(v.lastPlayedAt, 0),
          }
        : undefined,
    ),
    storyChoices: record(raw.storyChoices, (v) => (typeof v === 'string' ? v : undefined)),
    runArchive: Array.isArray(raw.runArchive)
      ? raw.runArchive.filter(isObj).map((e, i) => normalizeRun(e, i))
      : [],
    chronicles: stamps(raw.chronicles),
    campaign: normalizeCampaign(raw.campaign),
    museum: {
      unlocked: stamps(isObj(raw.museum) ? raw.museum.unlocked : null),
      viewed: strings(isObj(raw.museum) ? raw.museum.viewed : null, 500),
    },
    sponsorDossier: {
      unlocked: stamps(isObj(raw.sponsorDossier) ? raw.sponsorDossier.unlocked : null),
      opened: strings(isObj(raw.sponsorDossier) ? raw.sponsorDossier.opened : null, 100),
    },
    research: {
      milestones: stamps(isObj(raw.research) ? raw.research.milestones : null),
      inputs: stamps(isObj(raw.research) ? raw.research.inputs : null),
    },
    cheats: {
      registryVersion: Math.max(1, Math.round(num(cheats.registryVersion, 1))),
      enabled: Array.isArray(cheats.enabled)
        ? cheats.enabled.filter((c): c is string => typeof c === 'string')
        : [],
      heroPrefs: record(cheats.heroPrefs, (v) =>
        Array.isArray(v)
          ? v.filter((c): c is string => typeof c === 'string').slice(0, 12)
          : undefined,
      ),
    },
    progress: normalizeProgress(raw.progress),
    ...(isObj(raw.operations) ? { operations: normalizeOps(raw.operations) } : {}),
  };
}

/** A Run Archive entry from a save; fields an older entry lacks get their defaults. */
export function normalizeRun(e: Record<string, unknown>, index = 0): RunArchiveEntry {
  const contentId = str(e.contentId, '');
  const endedAt = num(e.endedAt, 0);
  const heroes = Array.isArray(e.heroes)
    ? e.heroes.filter((h): h is string => typeof h === 'string').slice(0, 4)
    : [];
  const prefix = contentId.split('.')[0] ?? '';
  const mode = pick(
    e.mode,
    RUN_MODES,
    (RUN_MODES as readonly string[]).includes(prefix) ? (prefix as RunMode) : 'story',
  );
  const canonOf: Record<RunMode, RunCanon> = {
    story: 'canonical',
    chronicle: 'canonical',
    remix: 'remix',
    curated: 'side-story',
    operation: 'generated',
  };
  return {
    id: typeof e.id === 'string' && e.id ? e.id.slice(0, 40) : `r${endedAt.toString(36)}-${index}`,
    contentId,
    packageVersion: Math.max(1, Math.round(num(e.packageVersion, 1))),
    mode,
    canon: pick(e.canon, RUN_CANONS, canonOf[mode]),
    endedAt,
    outcome: e.outcome === 'failed' ? 'failed' : 'cleared',
    grade: typeof e.grade === 'string' ? e.grade : null,
    points: typeof e.points === 'number' && Number.isFinite(e.points) ? e.points : null,
    difficulty: str(e.difficulty, 'medium'),
    heroes,
    players: clamp(Math.round(num(e.players, Math.max(1, heroes.length))), 1, 2),
    timeFrames:
      typeof e.timeFrames === 'number' && Number.isFinite(e.timeFrames) ? e.timeFrames : null,
    labels: Array.isArray(e.labels)
      ? e.labels.filter((l): l is RunLabel => (RUN_LABELS as readonly unknown[]).includes(l))
      : [],
    gameVersion: str(e.gameVersion, ''),
    pinned: bool(e.pinned, false),
    ...(normalizeRunOps(e.ops) ? { ops: normalizeRunOps(e.ops)! } : {}),
  };
}

function strings(v: unknown, max = 100): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max) : [];
}

function stamps(v: unknown): Record<string, number> {
  return record(v, (x) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined));
}

export function normalizeCampaign(raw: unknown): CampaignRecord {
  const r = isObj(raw) ? raw : {};
  return {
    completed: strings(r.completed),
    started: strings(r.started),
    whatsNewSeen: strings(r.whatsNewSeen),
  };
}

export function normalizeDevice(raw: unknown): DeviceRecord {
  const r = isObj(raw) ? raw : {};
  return {
    version: SAVE_VERSION,
    setupDone: bool(r.setupDone, false),
    lastProfile: typeof r.lastProfile === 'string' ? r.lastProfile : null,
    locale: isLocale(r.locale) ? r.locale : 'en',
    uiScale: clamp(Math.round(num(r.uiScale, 100)), 75, 150),
  };
}

/**
 * Records a clear in the profile's mission record per content ID (grade order S > A > B >
 * C). The Run Archive entry is separate (`archiveRun`, M26).
 */
export function recordClear(
  p: Profile,
  contentId: string,
  r: { grade: string | null; timeFrames: number; difficulty: string; heroes: string[] },
  difficultyOrder: readonly string[],
  now = Date.now(),
): void {
  const order = ['C', 'B', 'A', 'S'];
  const m = p.missions[contentId] ?? {
    clears: 0,
    bestGrade: null,
    bestTimeFrames: null,
    highestDifficulty: null,
    lastPlayedAt: now,
  };
  m.clears += 1;
  if (r.grade && (m.bestGrade === null || order.indexOf(r.grade) > order.indexOf(m.bestGrade)))
    m.bestGrade = r.grade;
  if (m.bestTimeFrames === null || r.timeFrames < m.bestTimeFrames) m.bestTimeFrames = r.timeFrames;
  if (
    m.highestDifficulty === null ||
    difficultyOrder.indexOf(r.difficulty) > difficultyOrder.indexOf(m.highestDifficulty)
  )
    m.highestDifficulty = r.difficulty;
  m.lastPlayedAt = now;
  p.missions[contentId] = m;
  // M26: the Run Archive entry is written separately for every finished run (archiveRun).
}
