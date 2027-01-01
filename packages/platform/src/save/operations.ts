import { OPS_DIFFICULTIES, opsManifestOf, opsSanitizeName, type OpsManifest } from '@ffp/sim';

/**
 * M41d · what a profile keeps of Random Operations (expanded game modes spec §5.5.6, §5.5.7, §7,
 * §12; plan docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md): the
 * saved operations with their resolved manifests and names, the best comparable result of each
 * operation and the Scoreboard categories. A saved manifest is never rewritten (§12): one from an
 * older generator or with content this copy does not know stays visible and exportable.
 */
export interface SavedOperation {
  /** Unique within the profile. */
  id: string;
  /** The player's name for it (sanitized, at most 32 characters), or '' (none). */
  name: string;
  manifest: OpsManifest;
  /** How it came to this profile: generated on the board, typed as a code, or read from a file. */
  source: 'generated' | 'code' | 'file';
  savedAt: number;
}

/** The best comparable result of one operation (same code, so the same seed, version, difficulty, player profile and options) and loadout category. */
export interface OpsBest {
  points: number;
  rank: string;
  heroes: string[];
  activeSeconds: number;
  at: number;
  /** The game version of the run. */
  version: string;
}

/** One Scoreboard category: objective, player profile, difficulty and loadout category. */
export interface OpsCategoryRecord {
  clears: number;
  bestRank: string;
  bestPoints: number;
}

export interface OpsRecord {
  saved: SavedOperation[];
  /** Key `<code>|<standard|open>` (opsBestKey). */
  best: Record<string, OpsBest>;
  /** Key `<objective>.<solo|coop>.<difficulty>.<standard|open>` (opsCategory). */
  categories: Record<string, OpsCategoryRecord>;
  /** Objectives cleared on Hard or higher (Seasoned Responders). */
  seasoned: string[];
}

/** Saved operations a profile keeps at most. */
export const OPS_SAVED_LIMIT = 50;

export function emptyOps(): OpsRecord {
  return { saved: [], best: {}, categories: {}, seasoned: [] };
}

/** The Run Archive facts of an operation result (spec §5.5.6). */
export interface RunOpsFacts {
  code: string;
  name: string;
  seed: number;
  generator: number;
  /** 32-bit checksum of the canonical manifest. */
  checksum: number;
  objective: 'defeat' | 'safeguard';
  arena: string;
  target: string | null;
  loadout: 'standard' | 'open';
  activeSeconds: number;
  /** Health lost, as a percent of the team's full Health. */
  lostPercent: number;
  defeated: number;
  surrendered: number;
  withdrawn: number;
  caches: number;
  /** Safeguard: final and lowest band, warned channels begun and stopped, stabilization. */
  band: number | null;
  worst: number | null;
  started: number;
  interrupted: number;
  stabilized: boolean;
  /** Opened from a share code or a file. */
  shared: boolean;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown, d: number, lo = 0, hi = 1e9) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;
const RANKS = ['C', 'B', 'A', 'S'];
const rank = (v: unknown) => (typeof v === 'string' && RANKS.includes(v) ? v : 'C');

/** An operations record from a save; anything malformed is dropped, never guessed. */
export function normalizeOps(raw: unknown): OpsRecord {
  const out = emptyOps();
  if (!isObj(raw)) return out;
  if (Array.isArray(raw.saved))
    for (const s of raw.saved.slice(0, OPS_SAVED_LIMIT)) {
      if (!isObj(s)) continue;
      const manifest = opsManifestOf(s.manifest);
      const id = typeof s.id === 'string' && /^o[a-z0-9-]{1,40}$/.test(s.id) ? s.id : null;
      if (!manifest || !id || out.saved.some((x) => x.id === id)) continue;
      out.saved.push({
        id,
        name: opsSanitizeName(s.name),
        manifest,
        source: s.source === 'code' || s.source === 'file' ? s.source : 'generated',
        savedAt: int(s.savedAt, 0, 0, 1e15),
      });
    }
  if (isObj(raw.best))
    for (const [k, v] of Object.entries(raw.best)) {
      if (!isObj(v) || !/^[0-9A-Z-]{23}\|(standard|open)$/.test(k)) continue;
      out.best[k] = {
        points: int(v.points, 0, 0, 100),
        rank: rank(v.rank),
        heroes: Array.isArray(v.heroes)
          ? v.heroes.filter((h): h is string => typeof h === 'string').slice(0, 2)
          : [],
        activeSeconds: int(v.activeSeconds, 0),
        at: int(v.at, 0, 0, 1e15),
        version: typeof v.version === 'string' ? v.version.slice(0, 20) : '',
      };
    }
  if (isObj(raw.categories))
    for (const [k, v] of Object.entries(raw.categories)) {
      const [o, p, d, l] = k.split('.');
      if (
        !isObj(v) ||
        (o !== 'defeat' && o !== 'safeguard') ||
        (p !== 'solo' && p !== 'coop') ||
        !OPS_DIFFICULTIES.includes(d as never) ||
        (l !== 'standard' && l !== 'open')
      )
        continue;
      out.categories[k] = {
        clears: int(v.clears, 0),
        bestRank: rank(v.bestRank),
        bestPoints: int(v.bestPoints, 0, 0, 100),
      };
    }
  if (Array.isArray(raw.seasoned))
    out.seasoned = raw.seasoned.filter((x): x is string => x === 'defeat' || x === 'safeguard');
  return out;
}

/** The operation facts of an archived run from a save, or undefined. */
export function normalizeRunOps(raw: unknown): RunOpsFacts | undefined {
  if (!isObj(raw) || typeof raw.code !== 'string' || !/^[0-9A-Z-]{23}$/.test(raw.code))
    return undefined;
  const opt = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? int(v, 0, 0, 3) : null;
  return {
    code: raw.code,
    name: opsSanitizeName(raw.name),
    seed: int(raw.seed, 0, 0, 2 ** 40 - 1),
    generator: int(raw.generator, 0, 0, 63),
    checksum: int(raw.checksum, 0, 0, 2 ** 32 - 1),
    objective: raw.objective === 'safeguard' ? 'safeguard' : 'defeat',
    arena: typeof raw.arena === 'string' ? raw.arena.slice(0, 80) : '',
    target: typeof raw.target === 'string' ? raw.target.slice(0, 80) : null,
    loadout: raw.loadout === 'open' ? 'open' : 'standard',
    activeSeconds: int(raw.activeSeconds, 0),
    lostPercent: int(raw.lostPercent, 0),
    defeated: int(raw.defeated, 0),
    surrendered: int(raw.surrendered, 0),
    withdrawn: int(raw.withdrawn, 0),
    caches: int(raw.caches, 0),
    band: opt(raw.band),
    worst: opt(raw.worst),
    started: int(raw.started, 0),
    interrupted: int(raw.interrupted, 0),
    stabilized: raw.stabilized === true,
    shared: raw.shared === true,
  };
}
