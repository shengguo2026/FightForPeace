/**
 * How the arena camera follows the simulation's view (presentation only, never fed back).
 *
 * The simulation centres its 1920 px view on the living heroes. When one of two heroes is
 * knocked out (or stands up again), that centre jumps by up to a whole half screen in one
 * frame, and easing by a fifth per frame still crossed it in about a quarter of a second, so
 * the room seemed to throw the other hero to the middle of the screen (Guo, Defeat, 2026-12-30).
 * The step is now also capped: faster than a hero runs or dashes, so ordinary following is
 * unchanged, but a jump becomes a calm pan of about a second.
 */

/** Pixels per frame the camera may move at most (a hero runs 6 and dashes at most 14). */
export const CAMERA_MAX_STEP = 16;

/** The camera's next left edge, easing from `current` toward the view's `target`. */
export function followCamera(current: number, target: number): number {
  const d = target - current;
  if (Math.abs(d) < 2) return target;
  const step = d * 0.2;
  return current + Math.max(-CAMERA_MAX_STEP, Math.min(CAMERA_MAX_STEP, step));
}
