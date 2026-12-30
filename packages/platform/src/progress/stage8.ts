import type { Profile } from '../save/schema';
import { stageCompleted } from './campaign';
import { recordStoryChoice } from './missions';

/**
 * M40f (Stage 8 spec §19, §23, §27.6): Campaign Completed and what a canonical Stage 8 clear
 * unlocks, as data. Any canonical clear counts, Cheat-Assisted, Continued and Party Changed
 * included (access is never taken away; only the competitive, economy, achievement and prestige
 * results depend on eligibility).
 *
 * **Campaign Completed** is a durable profile fact (`progress['campaign:completed']`), committed
 * in the same profile write as the stage clear and the Final Accountability Review
 * (`commitCampaignCompleted` inside the results' update), before *The Last Order Ends* plays.
 */
export const CAMPAIGN_COMPLETED = 'campaign:completed';

export interface Stage8Unlock {
  id: string;
  /** What the fact opens. */
  kind: 'campaign' | 'challenge' | 'remix' | 'museum' | 'credits' | 'chronicle' | 'academy';
  /** The content it opens. */
  target: string;
  /** The milestone that builds it; until then the game says "coming in a later update". */
  builtIn: string;
}

export const STAGE8_UNLOCKS: readonly Stage8Unlock[] = [
  { id: 'campaign.completed', kind: 'campaign', target: 'campaign', builtIn: 'M40f' },
  { id: 'credits.unlocked', kind: 'credits', target: 'cine.stage8.credits', builtIn: 'M40f' },
  { id: 'museum.final.unlocked', kind: 'museum', target: 'museum.stage8', builtIn: 'M40f' },
  { id: 'chronicle.stage8.unlocked', kind: 'chronicle', target: 'chronicle', builtIn: 'M40f' },
  {
    id: 'academy.stage8-after.unlocked',
    kind: 'academy',
    target: 'academy.stage8-after',
    builtIn: 'M40f',
  },
  {
    id: 'challenge.stage8.unlocked',
    kind: 'challenge',
    target: 'challenge.stage8',
    builtIn: 'M42',
  },
  { id: 'remix.completed.unlocked', kind: 'remix', target: 'remix', builtIn: 'M41' },
];

/** Has this profile completed the campaign (the fact, or any Stage 8 clear before M40f wrote it)? */
export function campaignCompleted(p: Profile): boolean {
  return (p.progress.progress[CAMPAIGN_COMPLETED] ?? []).length > 0 || stageCompleted(p, 'stage8');
}

/**
 * Writes Campaign Completed once (the first canonical clear). Returns true when this clear wrote
 * it (the Campaign Completed screen's "first" line). A later clear changes nothing.
 */
export function commitCampaignCompleted(p: Profile, gameVersion: string): boolean {
  if ((p.progress.progress[CAMPAIGN_COMPLETED] ?? []).length > 0) return false;
  p.progress.progress[CAMPAIGN_COMPLETED] = [gameVersion];
  return true;
}

/** The facts a canonical Stage 8 clear unlocks (the same for every clear: access only). */
export function stage8UnlockFacts(): string[] {
  return STAGE8_UNLOCKS.map((u) => u.id);
}

/** Is the fact unlocked on this profile (Campaign Completed)? */
export function stage8FactUnlocked(p: Profile, fact: string): boolean {
  return STAGE8_UNLOCKS.some((u) => u.id === fact) && campaignCompleted(p);
}

/** A fact whose content is not built yet shows "coming in a later update". */
export function stage8ComingLater(fact: string): boolean {
  const u = STAGE8_UNLOCKS.find((x) => x.id === fact);
  return !!u && u.builtIn !== 'M40f';
}

/**
 * Kael's answer (§21, §27.5) for one playback of *Peace Is Built*: the profile keeps the latest,
 * written once per playback (a second pick in the same playback is refused). Never changes the
 * canon, the stage outcome or rewards. Returns whether this call wrote it.
 */
export function recordKaelAnswer(
  p: Profile,
  answer: string,
  playback: { written: boolean },
): boolean {
  if (playback.written) return false;
  if (!recordStoryChoice(p, 'story.stage8.kael-reunion', answer)) return false;
  playback.written = true;
  return true;
}

/** The story state of the Stage 8 ending: `pkInsert.<id>` for each insert the run earned. */
export function stage8InsertState(inserts: readonly string[]): Record<string, number> {
  return Object.fromEntries(inserts.map((id) => [`pkInsert.${id}`, 1]));
}
