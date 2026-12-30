import type { Profile, SuspendRecord } from '../save/schema';

/**
 * M32c Suspend Stage (Stage 5 spec §19.1, M32b plan decision 16): one transactional record of
 * a whole running world in the profile, created from the pause menu outside a locked fight
 * and consumed when the run is resumed. Built for every journey stage, offered first for
 * Stage 5, (M36e) Stage 6 and (M37d) The Vanishing Survey. Solo, local play only (a Wi-Fi or local co-op run is not suspended).
 */
export const SUSPEND_STAGES: readonly string[] = [
  'stage5',
  'stage6',
  'vanishingsurvey',
  // M38d: The Road Between (about 25 minutes on a first clear).
  'roadbetween',
  // M39e: Stage 7 (48 to 56 minutes on a first clear).
  'stage7',
  // M40f: Stage 8 (about an hour on a first clear).
  'stage8',
];

/** Whether the pause menu offers Suspend Stage now. */
export function canSuspend(o: {
  stage: string | undefined;
  locked: boolean;
  complete: boolean;
  players: number;
  net: boolean;
  guest: boolean;
}): boolean {
  return (
    !!o.stage &&
    SUSPEND_STAGES.includes(o.stage) &&
    !o.locked &&
    !o.complete &&
    o.players === 1 &&
    !o.net &&
    !o.guest
  );
}

/** Writes the one suspend record (a newer suspend replaces the older one). */
export function suspendStage(p: Profile, rec: SuspendRecord): void {
  p.suspended = rec;
}

/**
 * Takes the suspend record out of the profile (consumed before the run resumes, so it can
 * never be resumed twice), or null when there is none.
 */
export function takeSuspended(p: Profile): SuspendRecord | null {
  const rec = p.suspended ?? null;
  delete p.suspended;
  return rec;
}
