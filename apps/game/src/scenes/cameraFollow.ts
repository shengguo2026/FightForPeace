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

/**
 * The ride camera (bike and horse pursuits). The simulation moves it forward with the riders
 * (at most 12 px per frame), and it jumps ahead when a co-op rider leaves the road. Ordinary
 * movement is followed exactly; a jump pans at `RIDE_MAX_STEP`. A move backwards or by more
 * than a screen is a new ride or corridor, so the camera is placed there at once.
 */
export const RIDE_MAX_STEP = 24;

export function followRide(current: number, target: number, screen: number): number {
  const d = target - current;
  if (d < 0 || d > screen) return target;
  return current + Math.min(RIDE_MAX_STEP, d);
}
