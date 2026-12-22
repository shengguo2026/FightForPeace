import { signal } from '@preact/signals';
import type { ArtPlan } from './artPlan';

/**
 * Online play loads the pictures a match will draw in the network lobby, and Ready waits
 * until they are in, before the match starts. A sheet decoded during a match (or a rejoin)
 * holds that computer's main thread for a moment while the other one runs on, and the
 * match has to resync (lessons_learned.md M1).
 *
 * M35a follow-up (lessons_learned.md AG5): the plan is the chosen stage's (both heroes, every
 * beat's enemies and places), not every sheet in the game. Every sheet was about 1.3
 * gigapixels of textures per game; two games on one computer lost their WebGL context as
 * the stage started, the restore held each page for about 35 s, and the link dropped.
 */
export const onlineArt = {
  /** The pictures the lobby's match will draw (null: none asked for). */
  plan: signal<ArtPlan | null>(null),
  /** Everything in `plan` has loaded. */
  ready: signal(false),
};

/** Asks for a new plan (the lobby's stage or heroes changed); Ready waits for it again. */
export function wantOnlineArt(plan: ArtPlan | null): void {
  const old = onlineArt.plan.value;
  const same =
    old !== null &&
    plan !== null &&
    old.families.join() === plan.families.join() &&
    old.areas.join() === plan.areas.join();
  if (same || (old === null && plan === null)) return;
  onlineArt.plan.value = plan;
  onlineArt.ready.value = false;
}
