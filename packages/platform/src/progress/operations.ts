import {
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_GENERATOR_VERSION,
  PROGRESSION,
  opsChecksum,
  opsCode,
  opsDifficultyIndex,
  opsManifestOf,
  opsPlayable,
  opsSanitizeName,
  opsUnknownIds,
  opsUsedPackages,
  type OpsDefeatResult,
  type OpsManifest,
} from '@ffp/sim';
import type { Profile, RunArchiveEntry, RunLabel } from '../save/schema';
import {
  OPS_SAVED_LIMIT,
  emptyOps,
  type OpsRecord,
  type RunOpsFacts,
  type SavedOperation,
} from '../save/operations';
import { ACHIEVEMENTS, STORE, masteryLevel, rankIndex, type PayoutLine } from './economy';
import { archiveRun, gateMet, missionPackage, opsPackageCleared } from './missions';

/**
 * M41d · Random Operations records, rewards and saves (expanded game modes spec §5.5.6 to §5.5.8,
 * §7, §10, §12; review 35 RO-14, RO-17, RO-18; plan
 * docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md). Pure changes of
 * a profile; the shell saves.
 *
 * Completion-Bound Integrity (§5.5.8): nothing reads a clock for eligibility, there is no daily
 * limit, energy or expiring bonus; generating, saving, sharing and importing pay nothing; a
 * first-clear bonus is paid once per objective, difficulty and player count (never per seed); a
 * better rank on the same operation pays only the difference; a failure or a Cheat-Assisted run
 * pays nothing and earns no record, rank or achievement.
 */

/** RO-17: the operation payouts (about a Curated Mission replay; tuned here, data only). */
export const OPS_REWARDS = {
  /** Completion Credits by difficulty (Easy to Ultimate). */
  completion: [150, 200, 250, 300, 350],
  /** Once per objective, difficulty and player count. */
  firstClear: 300,
  /** Rank value; a better rank on the same operation pays the difference only. */
  rank: { C: 0, B: 50, A: 100, S: 150 } as Record<string, number>,
  /** Bounded Hero Mastery: a fraction of a stage clear's 100 + 25 per rank step. */
  mastery: { clear: 40, perRank: 10 },
} as const;

export const opsOf = (p: Profile): OpsRecord => (p.operations ??= emptyOps());

/** A Scoreboard category (spec §7 layer 1). */
export function opsCategory(m: OpsManifest, loadout: 'standard' | 'open'): string {
  return `${m.objective}.${m.players > 1 ? 'coop' : 'solo'}.${m.difficulty}.${loadout}`;
}

/** The comparable-result key: the same code (seed, version, difficulty, players, options) and loadout category (§5.5.8). */
export function opsBestKey(m: OpsManifest, loadout: 'standard' | 'open'): string {
  return `${opsCode(m)}|${loadout}`;
}

// --- saved operations (§5.5.7) ------------------------------------------------------------------

function newId(p: Profile, now: number): string {
  let id = `o${now.toString(36)}`;
  for (let n = 1; opsOf(p).saved.some((s) => s.id === id); n += 1) id = `o${now.toString(36)}-${n}`;
  return id;
}

/** Save Operation: keeps the manifest and the optional name; null when the list is full. */
export function opsSave(
  p: Profile,
  m: OpsManifest,
  name: string,
  source: SavedOperation['source'],
  now = Date.now(),
): SavedOperation | null {
  const o = opsOf(p);
  if (o.saved.length >= OPS_SAVED_LIMIT) return null;
  const s: SavedOperation = {
    id: newId(p, now),
    name: opsSanitizeName(name),
    manifest: JSON.parse(JSON.stringify(m)) as OpsManifest,
    source,
    savedAt: now,
  };
  o.saved = [s, ...o.saved];
  return s;
}

/** The saved operation with this manifest (same canonical checksum), if any. */
export function opsSavedOf(p: Profile, m: OpsManifest): SavedOperation | undefined {
  const c = opsChecksum(m);
  return opsOf(p).saved.find((s) => opsChecksum(s.manifest) === c);
}

/** Update Name. */
export function opsRename(p: Profile, id: string, name: string): boolean {
  const s = opsOf(p).saved.find((x) => x.id === id);
  if (!s) return false;
  s.name = opsSanitizeName(name);
  return true;
}

/** Save as Copy: the same manifest under a new entry (and name). */
export function opsSaveCopy(
  p: Profile,
  id: string,
  name: string,
  now = Date.now(),
): SavedOperation | null {
  const s = opsOf(p).saved.find((x) => x.id === id);
  return s ? opsSave(p, s.manifest, name || s.name, s.source, now) : null;
}

export function opsDelete(p: Profile, id: string): boolean {
  const o = opsOf(p);
  const n = o.saved.length;
  o.saved = o.saved.filter((s) => s.id !== id);
  return o.saved.length < n;
}

// --- access and the missing-content report (§5.5.7, §19.4) -------------------------------------

/**
 * What a profile still has to clear, spoiler-safely: a Story stage by its number ("Complete
 * Stage 6"), a Curated Mission or Chronicle by its Hub name only once it shows on this profile's
 * Hub, otherwise the Story stage that opens it. Never an enemy, a place or a target.
 */
export type OpsMissingHint = { kind: 'stage'; n: number } | { kind: 'mission'; id: string };

const stageNumber = (id: string) => Number(/^stage(\d+)$/.exec(id)?.[1] ?? 0);

function hintFor(p: Profile, clear: string, depth = 0): OpsMissingHint | null {
  if (/^stage\d+$/.test(clear)) return { kind: 'stage', n: stageNumber(clear) };
  const m = missionPackage(clear);
  if (!m) return null;
  if (gateMet(p, m)) return { kind: 'mission', id: m.id };
  if (m.gate.stage) return { kind: 'stage', n: stageNumber(m.gate.stage) };
  if (m.gate.chronicle && depth < 4) return hintFor(p, m.gate.chronicle, depth + 1);
  return null;
}

export interface OpsAccess {
  /** This game can play it as it is and the profile has cleared all its content. */
  playable: boolean;
  /** From another generator version: kept and exportable; Create Updated Variant plays it. */
  legacy: boolean;
  /** Ids this game does not know (missing content, never substituted). */
  unknown: string[];
  /** What the profile must still clear (spoiler-safe). */
  missing: OpsMissingHint[];
}

export function opsAccess(p: Profile, m: OpsManifest): OpsAccess {
  const unknown = opsUnknownIds(m);
  const legacy = m.generator !== OPS_GENERATOR_VERSION;
  const missing: OpsMissingHint[] = [];
  for (const pkg of opsUsedPackages(m)) {
    if (opsPackageCleared(p, pkg)) continue;
    const def = OPS_DATA.packages.find((x) => x.id === pkg);
    const h = def ? hintFor(p, def.clear === 'stage' ? pkg : def.clear) : null;
    if (
      h &&
      !missing.some((x) =>
        x.kind === 'stage' && h.kind === 'stage'
          ? x.n === h.n
          : x.kind === 'mission' && h.kind === 'mission' && x.id === h.id,
      )
    )
      missing.push(h);
  }
  missing.sort((a, b) =>
    a.kind === b.kind
      ? a.kind === 'stage' && b.kind === 'stage'
        ? a.n - b.n
        : 0
      : a.kind === 'stage'
        ? -1
        : 1,
  );
  const playable = !legacy && unknown.length === 0 && missing.length === 0 && opsPlayable(m);
  return { playable, legacy, unknown, missing };
}

// --- results, rewards and records (§5.5.6, §5.5.8, RO-16 to RO-18) ----------------------------

export interface OpsRunReport {
  manifest: OpsManifest;
  result: OpsDefeatResult;
  /** Heroes of the run by seat, and the one this profile's player used. */
  heroes: string[];
  hero: string;
  loadout: 'standard' | 'open';
  labels: RunLabel[];
  gameVersion: string;
  /** Opened from a share code or a `.ffp-operation` file (Shared Duty). */
  shared: boolean;
  /** The saved operation's name, if any. */
  name: string;
}

export interface OpsSettlement {
  entry: RunArchiveEntry;
  /** Why nothing was paid: a failure or a Cheat-Assisted run (null: paid). */
  withheld: 'failed' | 'cheat' | null;
  lines: PayoutLine[];
  total: number;
  category: string;
  firstClear: boolean;
  /** A better result of this very operation in its loadout category. */
  newBest: boolean;
  /** The best rank this operation had before the run (null: first clear of it). */
  previousRank: string | null;
  achievements: string[];
  mastery: { hero: string; gained: number; from: number; to: number };
}

function pay(p: Profile, kind: string, amount: number, ref: string, now: number): void {
  if (amount <= 0) return;
  const pr = p.progress;
  pr.credits = Math.max(0, pr.credits + amount);
  pr.ledger = [{ at: now, kind, amount, ref }, ...pr.ledger].slice(0, 60);
}

function achievementFor(kind: string, r: OpsRunReport, o: OpsRecord): boolean {
  const g = r.result.guard;
  switch (kind) {
    case 'opsLineHeld':
      return r.manifest.objective === 'defeat';
    case 'opsHelpArrived':
      return r.manifest.objective === 'safeguard' && !!g && g.band === 0;
    case 'opsSeasoned':
      return o.seasoned.includes('defeat') && o.seasoned.includes('safeguard');
    case 'opsSharedDuty':
      return r.shared;
    default:
      return false;
  }
}

/** Facts of the run for the Run Archive (spec §5.5.6). */
export function opsRunFacts(r: OpsRunReport): RunOpsFacts {
  const m = r.manifest;
  const x = r.result;
  return {
    code: opsCode(m),
    name: opsSanitizeName(r.name),
    seed: m.seed,
    generator: m.generator,
    checksum: opsChecksum(m),
    objective: m.objective,
    arena: m.arena,
    target: m.target,
    loadout: r.loadout,
    activeSeconds: x.activeSeconds,
    lostPercent: x.lostPercent,
    defeated: x.defeated,
    surrendered: x.surrendered,
    withdrawn: x.withdrawn,
    caches: x.caches.length,
    band: x.guard ? x.guard.band : null,
    worst: x.guard ? x.guard.worst : null,
    started: x.guard?.started ?? 0,
    interrupted: x.guard?.interrupted ?? 0,
    stabilized: x.guard?.stabilized ?? false,
    shared: r.shared,
  };
}

/**
 * An operation finished on this profile: the Run Archive entry (every run, with its labels and
 * facts), then for an eligible clear the Scoreboard records, Credits (completion, first clear of
 * the category, rank improvement only), bounded Hero Mastery and the four Operations
 * achievements. A failure stores its progress facts only; a Cheat-Assisted run likewise.
 */
export function recordOperationRun(p: Profile, r: OpsRunReport, now = Date.now()): OpsSettlement {
  const m = r.manifest;
  const x = r.result;
  const cleared = x.outcome === 'cleared';
  const cheat = x.cheat || r.labels.includes('cheat-assisted');
  const pkg = missionPackage(`operation.${m.objective}`);
  const entry = archiveRun(
    p,
    {
      contentId: `operation.${m.objective}`,
      packageVersion: pkg?.version ?? 1,
      mode: 'operation',
      canon: 'generated',
      outcome: x.outcome,
      grade: cleared && !cheat && x.ledger.overall !== '-' ? x.ledger.overall : null,
      points: cleared && !cheat && x.ledger.overall !== '-' ? x.ledger.points : null,
      difficulty: m.difficulty,
      heroes: r.heroes,
      players: m.players,
      timeFrames: x.activeSeconds * 60,
      labels: r.labels,
      gameVersion: r.gameVersion,
    },
    now,
  );
  entry.ops = opsRunFacts(r);
  const pr = p.progress;
  const o = opsOf(p);
  const category = opsCategory(m, r.loadout);
  const lvl = masteryLevel(pr.mastery[r.hero] ?? 0);
  const out: OpsSettlement = {
    entry,
    withheld: !cleared ? 'failed' : cheat ? 'cheat' : null,
    lines: [],
    total: 0,
    category,
    firstClear: false,
    newBest: false,
    previousRank: null,
    achievements: [],
    mastery: { hero: r.hero, gained: 0, from: lvl, to: lvl },
  };
  if (out.withheld) return out;
  const line = (id: string, amount: number, ref?: string) => {
    if (amount > 0) out.lines.push({ id, amount, ref, suppressed: false });
  };
  const d = Math.max(0, opsDifficultyIndex(m.difficulty));
  const rank = x.ledger.overall;
  line('completion', OPS_REWARDS.completion[d] ?? 0);
  // First clear per objective, difficulty and player count (§5.5.8: never per seed).
  const firstKey = `opsFirst:${m.objective}.${m.players}.${m.difficulty}`;
  if (!pr.claimed.includes(firstKey)) {
    pr.claimed.push(firstKey);
    out.firstClear = true;
    line('firstClear', OPS_REWARDS.firstClear);
  }
  // The same operation's best result: a better rank pays only the difference.
  const key = opsBestKey(m, r.loadout);
  const best = o.best[key];
  out.previousRank = best?.rank ?? null;
  const before = best ? (OPS_REWARDS.rank[best.rank] ?? 0) : 0;
  const after = OPS_REWARDS.rank[rank] ?? 0;
  if (after > before) line('rank', after - before);
  if (!best || x.ledger.points > best.points) {
    out.newBest = true;
    o.best[key] = {
      points: x.ledger.points,
      rank: best && rankIndex(best.rank) > rankIndex(rank) ? best.rank : rank,
      heroes: [...r.heroes],
      activeSeconds: x.activeSeconds,
      at: now,
      version: r.gameVersion,
    };
  } else if (rankIndex(rank) > rankIndex(best.rank)) best.rank = rank;
  const cat = (o.categories[category] ??= { clears: 0, bestRank: rank, bestPoints: 0 });
  cat.clears += 1;
  if (rankIndex(rank) > rankIndex(cat.bestRank)) cat.bestRank = rank;
  cat.bestPoints = Math.max(cat.bestPoints, x.ledger.points);
  if (d >= OPS_DIFFICULTIES.indexOf('hard') && !o.seasoned.includes(m.objective))
    o.seasoned.push(m.objective);
  // Bounded Hero Mastery: only the hero this player used.
  const gained = OPS_REWARDS.mastery.clear + OPS_REWARDS.mastery.perRank * rankIndex(rank);
  const had = pr.mastery[r.hero] ?? 0;
  pr.mastery[r.hero] = had + gained;
  out.mastery.gained = gained;
  out.mastery.to = masteryLevel(had + gained);
  for (let l = lvl + 1; l <= out.mastery.to; l += 1) {
    const k = `mastery:${r.hero}:${l}`;
    if (pr.claimed.includes(k)) continue;
    pr.claimed.push(k);
    line('mastery', PROGRESSION.payout.masteryLevel, r.hero);
  }
  for (const s of STORE)
    if (
      s.hero === r.hero &&
      s.mastery > 0 &&
      out.mastery.to >= s.mastery &&
      !pr.owned.includes(s.id)
    )
      pr.owned.push(s.id);
  for (const a of ACHIEVEMENTS) {
    if (a.group !== 'operations' || pr.achievements[a.id] !== undefined) continue;
    if (!achievementFor(a.rule.kind, r, o)) continue;
    pr.achievements[a.id] = now;
    out.achievements.push(a.id);
    line('achievement', a.credits, a.id);
  }
  out.total = out.lines.reduce((n, l) => n + l.amount, 0);
  for (const l of out.lines)
    pay(p, l.id === 'achievement' ? 'achievement' : 'payout', l.amount, l.ref ?? l.id, now);
  return out;
}

/** The Operations part of the Scoreboard: every category with a clear, in a fixed order. */
export function opsScoreboard(
  p: Profile,
): { category: string; record: OpsRecord['categories'][string] }[] {
  const cats = opsOf(p).categories;
  const order: string[] = [];
  for (const o of ['defeat', 'safeguard'])
    for (const pl of ['solo', 'coop'])
      for (const d of OPS_DIFFICULTIES)
        for (const l of ['standard', 'open']) order.push(`${o}.${pl}.${d}.${l}`);
  return order.filter((c) => cats[c]).map((category) => ({ category, record: cats[category]! }));
}

/** Progress of Seasoned Responders (objectives cleared on Hard or higher, of two). */
export function opsSeasonedProgress(p: Profile): { n: number; of: number } {
  return { n: opsOf(p).seasoned.length, of: 2 };
}

// --- Wi-Fi readiness (§11, §19.4, RO-24) ------------------------------------------------------

/** Why this computer cannot be ready for the host's operation (null: it can). */
export type OpsLobbyBlock =
  | { reason: 'version' }
  | { reason: 'manifest' }
  | { reason: 'content'; unknown: string[] }
  | { reason: 'missing'; missing: OpsMissingHint[] };

/**
 * The guest's check of the host's operation: the same generator version, a manifest of the right
 * form whose checksum and pool signature match what the host announced, only known ids, the
 * static check clean, and content this profile has cleared (reported spoiler-safely).
 */
export function opsLobbyBlock(
  p: Profile | null,
  op: { manifest: unknown; generator: number; pool: number; checksum: number },
): OpsLobbyBlock | null {
  if (op.generator !== OPS_GENERATOR_VERSION) return { reason: 'version' };
  const m = opsManifestOf(op.manifest);
  if (!m || m.generator !== op.generator || m.pool !== op.pool || opsChecksum(m) !== op.checksum)
    return { reason: 'manifest' };
  const unknown = opsUnknownIds(m);
  if (unknown.length > 0) return { reason: 'content', unknown };
  if (!opsPlayable(m)) return { reason: 'manifest' };
  if (p) {
    const a = opsAccess(p, m);
    if (a.missing.length > 0) return { reason: 'missing', missing: a.missing };
  }
  return null;
}
