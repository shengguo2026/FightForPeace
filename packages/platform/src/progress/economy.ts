import {
  DIFFICULTIES,
  GunLost,
  HEROES,
  PROGRESSION,
  type AchievementDef,
  type LessonDef,
  type RunStatName,
  type LoadoutChange,
  type StageResults,
  type StoreItemDef,
} from '@ffp/sim';
import type { Profile } from '../save/schema';
import type { LessonState, ProgressRecord, StageRecord } from '../save/progress';
import { stageCompleted, stageOfContent, stageOpen } from './campaign';
import { COURSES, lessonStateCap, packageOpen, paysCredits, routeOfLesson } from './academy';

export { contentIdOf } from './campaign';

/**
 * M11 progression rules (spec §15.2–15.4, F&D §9): the Layered Result Payout, one-time
 * bonuses, Hero Mastery, achievements, Standard/Open records, the bounded store and the
 * Academy lesson states. Everything here is a pure change of a profile; the shell saves.
 */
const P = PROGRESSION;
const RANKS = ['C', 'B', 'A', 'S'] as const;
const DIFF_IDS = DIFFICULTIES.map((d) => d.id);
const LESSON_ORDER: readonly LessonState[] = ['available', 'practiced', 'certified', 'mastered'];
const LEDGER_CAP = 60;

export const STORE: readonly StoreItemDef[] = P.store;
export const ACHIEVEMENTS: readonly AchievementDef[] = P.achievements;
export const ACADEMY_ROUTES = P.academy;

export interface PayoutLine {
  /** completion, difficulty, rank, firstClear, firstRank.S, allClues, achievement, mastery. */
  id: string;
  amount: number;
  /** Achievement id or hero id the line is for. */
  ref?: string;
  /** Shown but not paid (Cheat-Assisted run). */
  suppressed: boolean;
}

export interface RunReport {
  contentId: string;
  results: StageResults;
  /** 'solo' or 'coop'. */
  mode: 'solo' | 'coop';
  /** Heroes of the run, per player slot. */
  heroes: string[];
  /** The hero this profile's player used. */
  hero: string;
  /** Store ids of the catalogue moves equipped by every player of the run. */
  loadout: string[];
  gameVersion: string;
}

export interface Settlement {
  /** No rewards at all: a practice run from a later beat (Lab). */
  practice: boolean;
  cheatAssisted: boolean;
  lines: PayoutLine[];
  /** Credits actually paid. */
  total: number;
  /** Record category of the run, e.g. `standard.solo.medium`. */
  category: string;
  /** The run beat this category's best score. */
  newBest: boolean;
  achievements: string[];
  /** Hero Mastery points gained and the hero's level before and after. */
  mastery: { hero: string; gained: number; from: number; to: number };
  /** Techniques granted by reaching their Hero Mastery level. */
  granted: string[];
}

export function itemDef(id: string): StoreItemDef | undefined {
  return STORE.find((s) => s.id === id);
}

function pay(pr: ProgressRecord, kind: string, amount: number, ref: string, now: number): void {
  if (amount === 0) return;
  pr.credits = Math.max(0, pr.credits + amount);
  pr.ledger = [{ at: now, kind, amount, ref }, ...pr.ledger].slice(0, LEDGER_CAP);
}

/** Hero Mastery level for a point total (level 1 at 0 points). */
export function masteryLevel(points: number): number {
  return Math.min(P.mastery.maxLevel, 1 + Math.trunc(points / P.mastery.perLevel));
}

export function rankIndex(rank: string): number {
  return Math.max(0, RANKS.indexOf(rank as (typeof RANKS)[number]));
}

/**
 * Record category: Standard or Open loadout, solo or co-op, difficulty. M31b: a run with any
 * Assisted aid keeps its records apart, in `assisted.*` (Stage 4 spec §15, §18.2).
 */
export function recordCategory(
  standard: boolean,
  mode: 'solo' | 'coop',
  difficulty: string,
  assisted = false,
): string {
  return `${assisted ? 'assisted' : standard ? 'standard' : 'open'}.${mode}.${difficulty}`;
}

/** M31b: an achievement the run's Assisted aids make unavailable (spec §15). */
export function aidBlocked(a: AchievementDef, report: RunReport | null): boolean {
  const aids = report?.results.aids ?? [];
  return (a.aids ?? []).some((x) => aids.includes(x));
}

/**
 * Validated results → the profile: records, Credits, Hero Mastery and achievements.
 * Practice runs get nothing; Cheat-Assisted runs keep only the separate highest
 * Cheat-Assisted difficulty and narrative Story achievements, without Credits.
 */
export function settleRun(p: Profile, report: RunReport, now = Date.now()): Settlement {
  const pr = p.progress;
  const r = report.results;
  const diff = DIFF_IDS[r.difficulty] ?? 'medium';
  const category = recordCategory(r.standard, report.mode, diff, (r.aids ?? []).length > 0);
  const out: Settlement = {
    practice: r.startBeat > 0,
    cheatAssisted: r.cheatAssisted,
    lines: [],
    total: 0,
    category,
    newBest: false,
    achievements: [],
    mastery: { hero: report.hero, gained: 0, from: 0, to: 0 },
    granted: [],
  };
  const lvl = masteryLevel(pr.mastery[report.hero] ?? 0);
  out.mastery.from = lvl;
  out.mastery.to = lvl;
  if (out.practice) return out;
  const cid = report.contentId;
  // M36e (Stage 6 §22.4, §24.3): a Continued or Party Changed Stage 6 clear keeps access,
  // catalogue and mandatory records only, like a Cheat-Assisted one (no Credits, achievements,
  // rank rewards or records).
  const integrity = r.journey?.stage6?.integrity;
  // Guo 2026-12-23 (M36e): a continued Stage 6 run is ranked and paid like any other stage's.
  // M37d (Vanishing Survey §21, §27): a Cheat-Assisted or Party Changed survey run keeps
  // access and narrative records only; a continued one is ranked and paid (Guo, as Stage 6).
  const survey = r.journey?.survey?.integrity;
  // M38d (Road Between §10): the same for the Chronicle's own record.
  const road = r.journey?.road?.integrity;
  // M39e (Stage 7 §17): the same for the Hidden Ledger's record.
  const s7 = r.journey?.stage7?.integrity;
  // M40f (Stage 8 §17, §22): and for the Intervention record.
  const s8 = r.journey?.stage8?.integrity;
  const suppressed =
    r.cheatAssisted ||
    integrity === 'cheat' ||
    integrity === 'party' ||
    survey === 'cheat' ||
    survey === 'party' ||
    road === 'cheat' ||
    road === 'party' ||
    s7 === 'cheat' ||
    s7 === 'party' ||
    s8 === 'cheat' ||
    s8 === 'party';
  const line = (id: string, amount: number, ref?: string) => {
    if (amount > 0) out.lines.push({ id, amount, ref, suppressed });
  };
  // Hero progress for achievements (only real clears count).
  if (!suppressed) {
    const list = pr.progress[`heroes:${cid}`] ?? [];
    if (!list.includes(report.hero)) pr.progress[`heroes:${cid}`] = [...list, report.hero];
  }
  // Base payout, repeatable: completion, difficulty, rank.
  line('completion', P.payout.completion);
  line('difficulty', P.payout.difficulty[r.difficulty] ?? 0);
  line('rank', P.payout.rank[r.overall as 'S'] ?? 0);
  // One-time bonuses (never claimed by a Cheat-Assisted run).
  const once = (key: string, id: string, amount: number) => {
    if (pr.claimed.includes(key)) return;
    line(id, amount);
    if (!suppressed) pr.claimed.push(key);
  };
  once(`firstClear:${cid}`, 'firstClear', P.payout.once.firstClear);
  for (const step of ['B', 'A', 'S'] as const)
    if (rankIndex(r.overall) >= rankIndex(step))
      once(`firstRank:${cid}:${step}`, `firstRank.${step}`, P.payout.once.firstRank[step]);
  if (r.cluesTotal > 0 && r.stats.clues + r.stats.evidence >= r.cluesTotal)
    once(`allClues:${cid}`, 'allClues', P.payout.once.allClues);
  if (suppressed && r.cheatAssisted) {
    // Noncompetitive record: highest Cheat-Assisted completion difficulty only.
    const prev = pr.cheatHighest[cid];
    if (!prev || DIFF_IDS.indexOf(diff) > DIFF_IDS.indexOf(prev)) pr.cheatHighest[cid] = diff;
  } else if (!suppressed) {
    out.newBest = updateRecord(pr, cid, category, report, now);
    // Hero Mastery: only the hero this player used.
    const gained = P.mastery.clear + P.mastery.perRank * rankIndex(r.overall);
    const before = pr.mastery[report.hero] ?? 0;
    pr.mastery[report.hero] = before + gained;
    out.mastery.gained = gained;
    out.mastery.to = masteryLevel(before + gained);
    for (let l = lvl + 1; l <= out.mastery.to; l += 1) {
      const key = `mastery:${report.hero}:${l}`;
      if (pr.claimed.includes(key)) continue;
      pr.claimed.push(key);
      line('mastery', P.payout.masteryLevel, report.hero);
    }
    out.granted = grantMasteryTechniques(pr, report.hero, out.mastery.to);
  }
  // Achievements earned by this run (Cheat-Assisted: narrative ones only, no Credits).
  for (const a of ACHIEVEMENTS) {
    if (pr.achievements[a.id] !== undefined) continue;
    if (suppressed && !a.narrative) continue;
    if (aidBlocked(a, report)) continue;
    // M32b (Stage 5 §15.3): a Continued run earns no competitive achievement.
    if (a.unbroken && r.continuesUsed > 0) continue;
    if (!achievementMet(p, a, report)) continue;
    pr.achievements[a.id] = now;
    out.achievements.push(a.id);
    line('achievement', a.credits, a.id);
  }
  out.lines.forEach((l) => (l.suppressed = suppressed));
  if (!suppressed) {
    out.total = out.lines.reduce((n, l) => n + l.amount, 0);
    for (const l of out.lines)
      pay(pr, l.id === 'achievement' ? 'achievement' : 'payout', l.amount, l.ref ?? l.id, now);
  }
  return out;
}

function updateRecord(
  pr: ProgressRecord,
  cid: string,
  category: string,
  report: RunReport,
  now: number,
): boolean {
  const r = report.results;
  const all = (pr.records[cid] ??= {});
  const old: StageRecord | undefined = all[category];
  const rec: StageRecord = old
    ? { ...old }
    : {
        bestScore: -1,
        bestRank: 'C',
        bestPoints: 0,
        fastestFrames: r.stats.frames,
        bestComboHits: 0,
        bestComboDamage: 0,
        leastDamageTaken: r.stats.damageTaken,
        clears: 0,
        heroes: [],
        loadout: [],
        version: report.gameVersion,
        at: now,
      };
  const better = r.score > rec.bestScore;
  rec.clears += 1;
  if (better) {
    rec.bestScore = r.score;
    rec.heroes = [...report.heroes];
    rec.loadout = [...report.loadout];
    rec.version = report.gameVersion;
    rec.at = now;
  }
  if (!old || rankIndex(r.overall) > rankIndex(rec.bestRank)) rec.bestRank = r.overall;
  rec.bestPoints = Math.max(rec.bestPoints, r.points);
  rec.fastestFrames = Math.min(rec.fastestFrames, r.stats.frames);
  rec.bestComboHits = Math.max(rec.bestComboHits, r.stats.bestHits);
  rec.bestComboDamage = Math.max(rec.bestComboDamage, r.stats.bestDamage);
  rec.leastDamageTaken = Math.min(rec.leastDamageTaken, r.stats.damageTaken);
  all[category] = rec;
  return better;
}

/** Techniques of `hero` whose Hero Mastery level is reached: owned without Credits. */
function grantMasteryTechniques(pr: ProgressRecord, hero: string, level: number): string[] {
  const out: string[] = [];
  for (const s of STORE)
    if (s.hero === hero && s.mastery > 0 && level >= s.mastery && !pr.owned.includes(s.id)) {
      pr.owned.push(s.id);
      out.push(s.id);
    }
  return out;
}

function lessonsAtLeast(pr: ProgressRecord, state: LessonState): number {
  const want = LESSON_ORDER.indexOf(state);
  return Object.values(pr.academy).filter((s) => LESSON_ORDER.indexOf(s) >= want).length;
}

/**
 * M35b (plan decision 11): a package that drills a stage or a mission (Stage 1 to 5, the
 * Kael matchup and the three Curated Missions), not the curriculum, a hero package or the
 * Acquisition Challenges.
 */
function drillPackage(r: (typeof P.academy)[number]): boolean {
  const opens = r.opens ?? 'start';
  if (opens === 'start') return r.id === 'academy.stage1';
  return !('hero' in opens);
}

/**
 * M35b: progress of a scoped Academy achievement. `courses`: courses with a lesson at the
 * state (of the seven); `route`: the package's lessons at it; `drills`: lessons of every open
 * stage and mission drill package; `open`: every lesson of every open package (a lesson
 * without a Mastery Goal counts once Certified).
 */
function academyScope(p: Profile, a: AchievementDef): { n: number; of: number } {
  const rule = a.rule;
  const state = rule.state ?? 'certified';
  const at = (l: LessonDef, s: LessonState = state) =>
    LESSON_ORDER.indexOf(lessonState(p, l.id)) >= LESSON_ORDER.indexOf(s);
  const reach = (l: LessonDef) => at(l, state === 'mastered' && !l.mastery ? 'certified' : state);
  if (rule.scope === 'courses') {
    const lessons = P.academy.flatMap((r) => [...r.lessons]);
    const n = COURSES.filter((c) => lessons.some((l) => l.course === c && at(l))).length;
    return { n, of: COURSES.length };
  }
  const routes =
    rule.scope === 'route'
      ? P.academy.filter((r) => r.id === rule.academyRoute)
      : P.academy.filter((r) => packageOpen(p, r) && (rule.scope === 'open' || drillPackage(r)));
  const lessons = routes.flatMap((r) => [...r.lessons]);
  return { n: lessons.filter(reach).length, of: lessons.length };
}

function academyMet(p: Profile, a: AchievementDef): boolean {
  if (!a.rule.scope) return lessonsAtLeast(p.progress, a.rule.state ?? 'certified') >= a.rule.count;
  const { n, of } = academyScope(p, a);
  return of > 0 && n >= of;
}

/** Is an achievement's rule met (by this run, or by the profile for Academy rules)? */
export function achievementMet(p: Profile, a: AchievementDef, report: RunReport | null): boolean {
  const pr = p.progress;
  const rule = a.rule;
  if (rule.kind === 'academy') return academyMet(p, a);
  // M28 Paper Trail: the stage was completed (the invoice examined) and its page opened.
  if (rule.kind === 'dossier') {
    const stage = rule.content ? stageOfContent(rule.content) : null;
    return (
      !!rule.entry &&
      (p.sponsorDossier.opened ?? []).includes(rule.entry) &&
      (!stage || stageCompleted(p, stage))
    );
  }
  if (!report || (rule.content && rule.content !== report.contentId)) return false;
  const r = report.results;
  if (r.startBeat > 0) return false;
  switch (rule.kind) {
    case 'clear':
      // M30: a co-op clear (Guardians in the Downpour).
      if (rule.coop && report.mode !== 'coop') return false;
      if (rule.rank && rankIndex(r.overall) < rankIndex(rule.rank)) return false;
      // A higher difficulty also completes a lower one.
      if (rule.difficulty && r.difficulty < DIFF_IDS.indexOf(rule.difficulty)) return false;
      return true;
    case 'heroes':
      return (pr.progress[`heroes:${report.contentId}`] ?? []).length >= rule.count;
    case 'stat': {
      if (rule.coop && report.mode !== 'coop') return false;
      if (!rule.stat) return false;
      return runStat(r, rule.stat) >= rule.min;
    }
    // --- M21 Stage 2 rules (spec §14.1) ---
    case 'preservation':
      return !!r.preservation && r.preservation.grade === rule.grade;
    case 'response':
      return (
        !!r.response &&
        rankIndex(r.response.grade) >= rankIndex(rule.rank ?? 'S') &&
        r.response.rewinds <= (rule.rewinds ?? 0)
      );
    case 'stats':
      if (rule.coop && report.mode !== 'coop') return false;
      if (rule.difficulty && r.difficulty < DIFF_IDS.indexOf(rule.difficulty)) return false;
      return (rule.all ?? []).every((x) => {
        const v = runStat(r, x.stat);
        return (x.min === null || v >= x.min) && (x.max === null || v <= x.max);
      });
    case 'capture': {
      const c = r.capture;
      if (!c) return false;
      if (rule.route && c.route !== (rule.route === 'surrender' ? 1 : 2)) return false;
      if (rule.gun) {
        const want = {
          disarmed: GunLost.Disarmed,
          broken: GunLost.Broken,
          emptied: GunLost.Emptied,
        };
        if (c.gunLost !== want[rule.gun] || c.gunAmmo < (rule.rounds ?? 0)) return false;
      }
      // A completed Scorched Claim (state 3) is not a clean capture.
      if (rule.scorch === false && c.scorch === 3) return false;
      return true;
    }
    case 'branch':
      return r.branches.some((b) => b.id === rule.branch && b.outcome === 1);
    case 'branches':
      return r.branches.filter((b) => b.outcome === 1).length >= rule.count;
    // --- M28 Stage 3 rules (spec §22.3) ---
    case 'rescues': {
      // Every rescue group of the main route Secure in this run (branch rescues aside).
      if (rule.difficulty && r.difficulty < DIFF_IDS.indexOf(rule.difficulty)) return false;
      const spine = (r.journey?.rescues ?? []).filter((x) => !x.branch);
      return spine.length >= rule.count && spine.every((x) => x.stateId === 'secure');
    }
    // --- M30 Storm over Qinglan rules (spec §18) ---
    case 'recoveries':
      // Every group's contextual recovery done before it reached shelter.
      return (
        (r.journey?.rescues ?? []).filter((x) => !x.branch && x.recovered).length >= rule.count
      );
    case 'brake':
      // Mara's brake never released (the wagon holds).
      return r.journey?.brake === 'held';
    case 'steady':
      if (rule.difficulty && r.difficulty < DIFF_IDS.indexOf(rule.difficulty)) return false;
      return !!r.journey && r.journey.breaks === 0;
    // --- M31b Stage 4 rules (spec §15) ---
    case 'chain':
      // Unbroken Chain: no breach of the originals in the whole run.
      return !!r.journey?.custody && r.journey.custody.breaches === 0;
    case 'testimony':
      // Safe Testimony: no protected group disrupted, branches included.
      return !!r.journey?.custody && r.journey.custody.disruptions === 0;
    // --- M32b Stage 5 rules (spec §15.2) ---
    case 'people': {
      // Every Evacuee Safe: every tracked People group Secure and Cleared.
      const spine = (r.journey?.rescues ?? []).filter((x) => !x.branch);
      return !!r.journey?.stage5 && spine.length >= 3 && spine.every((x) => x.state === 0);
    }
    case 'reserve':
      // Reserve for Tomorrow: every avoidable reserve category secured.
      return (
        !!r.journey?.stage5 &&
        r.journey.stage5.reserve.every((c) => c.state === 'secured' || c.state === 'recovered')
      );
    case 'alarm':
      // Steady Through the Alarm: no forced ride dismount, the supply wagon never Critical.
      return (
        !!r.journey?.stage5 &&
        r.journey.stage5.dismounts === 0 &&
        r.journey.stage5.wagon !== 'critical'
      );
    case 'bound':
      // The Road-Cutter Bound: custody after an Exact Block and a Counter in his encounter.
      return !!r.capture && (r.journey?.stage5?.bound ?? 0) === 3;
    // --- M33b No Escape at Reedwater rules (spec §21) ---
    case 'routes':
      // Every Route Closed: the relay, the winch and the motorbike all Disabled.
      return !!r.journey?.reedwater && r.journey.reedwater.disabled === 3;
    case 'passage':
      // Safe Passage for All: no zone disrupted and protected collateral in the S band.
      return (
        !!r.journey?.reedwater &&
        r.journey.reedwater.disrupted === 0 &&
        r.journey.reedwater.incidents === 0
      );
    case 'gate':
      // The Last Gate Stays Open: the emergency gate interrupted, the deck unharmed.
      return (
        !!r.journey?.reedwater &&
        r.journey.reedwater.gate === 'interrupted' &&
        r.journey.reedwater.deck === 0
      );
    case 'guardians':
      // Guardians at the Crossing: in co-op, a partner defended during a restraint.
      return report.mode === 'coop' && !!r.journey?.reedwater?.guardians;
    // --- M34d The Medicine Road rule (spec §19.3) ---
    case 'seals': {
      // Every Seal Intact: six Intact seals, both repairs Completed, never left Damaged.
      const m = r.journey?.medicine;
      return (
        !!m &&
        m.cases.length === 6 &&
        m.cases.every((c) => c.seal === 'intact') &&
        m.repairs.every((x) => x.state === 'completed') &&
        m.vehicle !== 'damaged'
      );
    }
    // --- M36e Stage 6 rules (spec §24.1) ---
    case 'lanes': {
      // Every Lane Open: the three corridors reached safety and the bridge stayed Protected.
      const s6 = r.journey?.stage6;
      return !!s6 && s6.assets[0]?.condition === 'protected';
    }
    case 'renewal':
      // Renewal Defended: all five assets Protected.
      return (
        !!r.journey?.stage6 && r.journey.stage6.assets.every((a) => a.condition === 'protected')
      );
    case 'pursuit': {
      // Close Pursuit: every escort stopped and every assigned bike kept.
      const s6 = r.journey?.stage6;
      return !!s6 && s6.escorts === 0 && s6.bikes.length > 0 && s6.bikes.every((b) => b.available);
    }
    case 'reversed':
      // Leverage Reversed: the Reversal Chain completed in an eligible run (the sim's verdict).
      return !!r.journey?.stage6?.leverageReversed;
    // --- M37d The Vanishing Survey rules (spec §23), the sim's eligible-run verdicts ---
    case 'intact':
      // Every Case Intact: every genuine item Tagged or Council, Intact, no Damaged ever.
      return !!r.journey?.survey?.awards.everyCaseIntact;
    case 'trail':
      // No False Trail: no wrong Genuine or Decoy mark in the run.
      return !!r.journey?.survey?.awards.noFalseTrail;
    case 'market':
      // Market without Harm: every market group Cleared, none disrupted.
      return !!r.journey?.survey?.awards.marketWithoutHarm;
    case 'lift':
      // The Last Lift Stopped: Ivo caught before any escape step completed.
      return !!r.journey?.survey?.awards.lastLiftStopped;
    // --- M38d The Road Between rule (spec §13) ---
    case 'cleanHands':
      // Clean Hands: no property damaged and every racket member and Ren Qiao in custody.
      return !!r.journey?.road?.awards.cleanHands;
    // --- M39e Stage 7 rules (spec §17), the sim's eligible-run verdicts ---
    case 'nothingErased':
      // Nothing Erased: all three mandatory ledgers Preserved.
      return !!r.journey?.stage7?.awards.nothingErased;
    case 'everyVoiceSafe':
      // Every Voice Safe: the three mandatory groups Protected (the branch witnesses aside).
      return !!r.journey?.stage7?.awards.everyVoiceSafe;
    case 'publicTrust':
      // Public Trust Preserved: all three property ledgers Protected.
      return !!r.journey?.stage7?.awards.publicTrust;
    case 'lastRedaction':
      // The Last Redaction Stopped: no purge step completed and Silas in live custody.
      return !!r.journey?.stage7?.awards.lastRedaction;
    // --- M40f Stage 8 rules (spec §19), the sim's eligible-run verdicts ---
    case 'everyoneReturns':
      return !!r.journey?.stage8?.achievements.includes('everyone-returns-safely');
    case 'fullAccount':
      return !!r.journey?.stage8?.achievements.includes('the-full-account');
    case 'peaceWithoutRuin':
      return !!r.journey?.stage8?.achievements.includes('peace-without-ruin');
    case 'everyVector':
      return !!r.journey?.stage8?.achievements.includes('every-vector-answered');
    default:
      return false;
  }
}

/** A run counter by name (M11 and M21 counters; `allClues` 1 when every clue was found). */
export function runStat(r: RunReport['results'], stat: RunStatName): number {
  const s = r.stats;
  switch (stat) {
    case 'allClues':
      return r.cluesTotal > 0 && s.clues + s.evidence >= r.cluesTotal ? 1 : 0;
    case 'callsUnbroken':
      return Math.max(0, (s.calls ?? 0) - (s.callsBroken ?? 0));
    default:
      return s[stat] ?? 0;
  }
}

/** Progress text values of an achievement (e.g. heroes 1/2), or null. */
export function achievementProgress(
  p: Profile,
  a: AchievementDef,
): { n: number; of: number } | null {
  if (a.rule.kind === 'heroes')
    return { n: (p.progress.progress[`heroes:${a.rule.content}`] ?? []).length, of: a.rule.count };
  if (a.rule.kind === 'academy')
    return a.rule.scope
      ? academyScope(p, a)
      : { n: lessonsAtLeast(p.progress, a.rule.state ?? 'certified'), of: a.rule.count };
  return null;
}

// --- Academy ------------------------------------------------------------------------------

export interface AcademyAward {
  state: LessonState;
  credits: number;
  achievements: string[];
  /** M35b: the technique an Acquisition Challenge granted now (store id). */
  granted?: string;
}

/**
 * A lesson's state on a profile. M35b (plan decision 10): an Acquisition Challenge whose
 * technique is owned (bought, earned with Hero Mastery or granted) is done: Certified.
 */
export function lessonState(p: Profile, lessonId: string): LessonState {
  const s = p.progress.academy[lessonId] ?? 'available';
  const grants = lessonOf(lessonId)?.grants;
  if (grants && p.progress.owned.includes(grants) && LESSON_ORDER.indexOf(s) < 2)
    return 'certified';
  return s;
}

/** The lesson definition of an id (any package). */
function lessonOf(lessonId: string): LessonDef | undefined {
  return routeOfLesson(lessonId, P.academy)?.lessons.find((l) => l.id === lessonId);
}

/**
 * M35b (plan decision 10): an Acquisition Challenge passed grants its technique, owned as if
 * bought but without Credits (a ledger line `academy` of 0 says where it came from). False
 * when it was owned already or is no technique.
 */
export function grantTechnique(p: Profile, id: string, now = Date.now()): boolean {
  const item = itemDef(id);
  const pr = p.progress;
  if (!item || item.group !== 'technique' || pr.owned.includes(id)) return false;
  pr.owned.push(id);
  pr.ledger = [{ at: now, kind: 'academy', amount: 0, ref: id }, ...pr.ledger].slice(0, LEDGER_CAP);
  return true;
}

/**
 * A lesson reached `state` (Practiced after guided work, Certified after the trial,
 * Mastered after the mastery goal). States only rise; certification and mastery pay their
 * Credits once. Cheat Practice never calls this.
 *
 * M35a: a package with `credits: false` (the Curated Mission drills, AC-6) records the state
 * and checks achievements but pays nothing; with `hero`, a guest hero before her unlock is
 * held at Certified (AC-5, review 24 check 4).
 */
export function advanceLesson(
  p: Profile,
  lessonId: string,
  state: LessonState,
  now = Date.now(),
  hero?: string,
): AcademyAward {
  const pr = p.progress;
  const before = lessonState(p, lessonId);
  const out: AcademyAward = { state: before, credits: 0, achievements: [] };
  if (state === 'mastered' && lessonStateCap(p, hero) !== 'mastered') return out;
  if (LESSON_ORDER.indexOf(state) <= LESSON_ORDER.indexOf(before)) return out;
  pr.academy[lessonId] = state;
  out.state = state;
  // M35b: a passed Acquisition Challenge grants its technique (no Credits).
  const grants = lessonOf(lessonId)?.grants;
  if (grants && LESSON_ORDER.indexOf(state) >= 2 && grantTechnique(p, grants, now))
    out.granted = grants;
  const pays = paysCredits(routeOfLesson(lessonId, P.academy));
  for (const s of ['certified', 'mastered'] as const) {
    if (!pays) break;
    if (LESSON_ORDER.indexOf(state) < LESSON_ORDER.indexOf(s)) continue;
    const key = `academy:${lessonId}:${s}`;
    if (pr.claimed.includes(key)) continue;
    pr.claimed.push(key);
    const amount = P.payout.academy[s];
    out.credits += amount;
    pay(pr, 'academy', amount, lessonId, now);
  }
  for (const a of ACHIEVEMENTS) {
    if (a.rule.kind !== 'academy' || pr.achievements[a.id] !== undefined) continue;
    if (!achievementMet(p, a, null)) continue;
    pr.achievements[a.id] = now;
    out.achievements.push(a.id);
    out.credits += a.credits;
    pay(pr, 'achievement', a.credits, a.id, now);
  }
  return out;
}

/**
 * M28: the player opened a Sponsor Dossier page (the damaged invoice): remembered on the
 * profile, and any `dossier` achievement it completes is awarded with its Credits.
 */
export function openDossierPage(p: Profile, entry: string, now = Date.now()): string[] {
  const d = p.sponsorDossier;
  d.opened ??= [];
  if (!d.opened.includes(entry)) d.opened.push(entry);
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (a.rule.kind !== 'dossier' || p.progress.achievements[a.id] !== undefined) continue;
    if (!achievementMet(p, a, null)) continue;
    p.progress.achievements[a.id] = now;
    out.push(a.id);
    pay(p.progress, 'achievement', a.credits, a.id, now);
  }
  return out;
}

// --- store --------------------------------------------------------------------------------

export type StoreStatus = 'owned' | 'available' | 'locked' | 'hidden' | 'soon';

/** Revealed (visible) entries have met their reveal condition. */
export function revealed(p: Profile, item: StoreItemDef): boolean {
  // M21: entries of a later stage show once that stage is open.
  if (item.revealStage) return stageOpen(p, item.revealStage);
  if (!item.reveal) return true;
  return (
    (p.missions[item.reveal]?.clears ?? 0) > 0 ||
    p.progress.claimed.includes(`firstClear:${item.reveal}`)
  );
}

/**
 * owned; available (revealed, prerequisite met: buyable when the Credits suffice);
 * locked (revealed, its prerequisite achievement is still open); hidden (not revealed).
 */
export function storeStatus(p: Profile, item: StoreItemDef): StoreStatus {
  if (p.progress.owned.includes(item.id)) return 'owned';
  if (!revealed(p, item)) return 'hidden';
  // M28: Coming-soon previews are shown but cannot be bought (decision 2026-11-17).
  if (item.soon) return 'soon';
  if (item.requires && p.progress.achievements[item.requires] === undefined) return 'locked';
  return 'available';
}

export type BuyResult =
  'ok' | 'owned' | 'hidden' | 'locked' | 'soon' | 'credits' | 'guest' | 'unknown';

/** Buys an entry for its published price. Purchases are explicit and deterministic. */
export function buy(p: Profile, id: string, now = Date.now()): BuyResult {
  const item = itemDef(id);
  if (!item) return 'unknown';
  if (p.guest) return 'guest';
  const st = storeStatus(p, item);
  if (st !== 'available') return st;
  if (p.progress.credits < item.price) return 'credits';
  pay(p.progress, 'purchase', -item.price, id, now);
  p.progress.owned.push(id);
  return 'ok';
}

export function toggleGoal(p: Profile, id: string): void {
  const g = p.progress.goals;
  p.progress.goals = g.includes(id) ? g.filter((x) => x !== id) : [...g, id];
}

function equipment(p: Profile, hero: string) {
  return (p.progress.equipped[hero] ??= { outfit: null, techniques: [] });
}

/** Wears an owned outfit (or the default clothes with null). */
export function wearOutfit(p: Profile, hero: string, id: string | null): boolean {
  if (id !== null) {
    const item = itemDef(id);
    if (!item || item.kind !== 'outfit' || item.hero !== hero || !p.progress.owned.includes(id))
      return false;
  }
  equipment(p, hero).outfit = id;
  return true;
}

/**
 * Equips or removes an owned technique. It goes into its own input slot, replacing any
 * other equipped technique there (the default move returns when it is removed).
 */
export function setTechnique(p: Profile, hero: string, id: string, on: boolean): boolean {
  const item = itemDef(id);
  if (!item || item.group !== 'technique' || item.hero !== hero) return false;
  if (on && !p.progress.owned.includes(id)) return false;
  const eq = equipment(p, hero);
  const slot = techniqueSlot(item);
  eq.techniques = eq.techniques.filter((t) => {
    const other = itemDef(t);
    return t !== id && !(other && other.kind === item.kind && techniqueSlot(other) === slot);
  });
  if (on) eq.techniques.push(id);
  return true;
}

/** The input slot (Dir code) a catalogue technique goes into: its own input direction. */
export function techniqueSlot(item: StoreItemDef): number {
  const kit = HEROES.find((h) => h.id === item.hero);
  return kit?.actions.find((a) => a.id === item.action)?.dir ?? 0;
}

/** Loadout changes for the simulation from a hero's equipped techniques. */
export function loadoutChanges(p: Profile | null, hero: string): LoadoutChange[] {
  if (!p) return [];
  return (p.progress.equipped[hero]?.techniques ?? [])
    .map(itemDef)
    .filter((i): i is StoreItemDef => !!i && p.progress.owned.includes(i.id))
    .map((i) => ({
      kind: i.kind as 'special' | 'ultimate',
      dir: techniqueSlot(i),
      action: i.action,
    }));
}

/** Equipped catalogue techniques of a hero (store ids). */
export function equippedTechniques(p: Profile | null, hero: string): string[] {
  if (!p) return [];
  return (p.progress.equipped[hero]?.techniques ?? []).filter((t) => p.progress.owned.includes(t));
}

/** The tint colour of a hero's worn outfit, or null (default clothes). */
export function outfitTint(p: Profile | null, hero: string): string | null {
  const id = p?.progress.equipped[hero]?.outfit;
  if (!id || !p?.progress.owned.includes(id)) return null;
  return itemDef(id)?.tint ?? null;
}

export function setBadge(p: Profile, id: string | null): boolean {
  if (id !== null) {
    const item = itemDef(id);
    if (!item || item.kind !== 'badge' || !p.progress.owned.includes(id)) return false;
  }
  p.progress.badge = id;
  return true;
}

// --- My Combos ----------------------------------------------------------------------------

export const MY_COMBOS_CAP = 20;

let comboCounter = 0;

/** Saves a recorded recipe (abstract actions) under a name. False when the list is full. */
export function saveCombo(
  p: Profile,
  c: Omit<import('../save/progress').MyCombo, 'id' | 'createdAt'>,
  now = Date.now(),
): string | null {
  const list = p.progress.combos;
  if (list.length >= MY_COMBOS_CAP || c.steps.length === 0) return null;
  comboCounter = (comboCounter + 1) % 1296;
  const id = `c${now.toString(36)}${comboCounter.toString(36)}`;
  list.push({ ...c, name: c.name.slice(0, 40) || 'Combo', id, createdAt: now });
  return id;
}

export function renameCombo(p: Profile, id: string, name: string): void {
  const c = p.progress.combos.find((x) => x.id === id);
  if (c) c.name = name.slice(0, 40) || c.name;
}

export function deleteCombo(p: Profile, id: string): void {
  p.progress.combos = p.progress.combos.filter((x) => x.id !== id);
}
