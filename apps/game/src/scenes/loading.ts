import { signal } from '@preact/signals';

/**
 * The loading screen (2026-12-20): the share of the run's pictures that has loaded (0 to 1)
 * while the loading screen shows, COVER while a new world loads before the bar is due, or
 * null when the game is drawn. StageScene sets it; the
 * screen itself is ui/LoadingScreen.tsx. Every way into play (Story Mode, Chronicles,
 * Curated Missions, Remixes, Random Operations, the Academy, Free Practice, Move Preview,
 * a restart from a checkpoint, a resumed run) starts a new world, and every new world opens
 * the gate, so all modes share this one screen.
 */
export const loadingScreen = signal<number | null>(null);

/** The screen shows only when loading takes longer than this (no flash for art in memory). */
export const SHOW_AFTER_MS = 150;
/** A wait for art in the middle of a run shows the screen after this long. */
export const MID_RUN_AFTER_MS = 250;
/** Frames in a row with nothing loading and nothing missing before the game is shown. */
export const CALM_FRAMES = 3;

/**
 * The loading screen's plain cover (no title, no bar): a new world is still loading but the
 * bar is not due yet (SHOW_AFTER_MS).
 */
export const COVER = -1;

/** What the scene reports each drawn frame. */
export interface GateFrame {
  /** Files are still loading (the run's plan, or anything else asked for). */
  loading: boolean;
  /** Something the current frame draws is not loaded yet (a sprite sheet or the backdrop). */
  missing: boolean;
}

/**
 * Holds the run while its pictures load. `open` is called when a new world starts; the gate
 * then stays shut until nothing is loading and nothing on screen is missing for
 * CALM_FRAMES frames in a row. In the middle of a run, a missing picture holds the run too
 * (as artLoader.ts always did) and shows the same screen when it takes longer than
 * MID_RUN_AFTER_MS. Progress counts the files queued since the gate opened.
 */
export class LoadGate {
  private active = false;
  private since = 0;
  private calm = 0;
  private missingSince = -1;
  private queued = 0;
  private done = 0;
  private shown = 0;
  private holding = false;
  private visible = false;

  /** A new world starts: hold it until its pictures are in (`inFlight`: files already queued). */
  open(now: number, inFlight = 0): void {
    this.active = true;
    this.since = now;
    this.calm = 0;
    this.resetProgress();
    this.queued = inFlight;
  }

  /** The loader queued a file. */
  added(): void {
    this.queued += 1;
  }

  /** The loader finished a file (loaded or failed). */
  finished(): void {
    if (this.done < this.queued) this.done += 1;
  }

  /** Whether the run is held (the gate is open or a picture on screen is missing). */
  get hold(): boolean {
    return this.holding;
  }

  /** Whether the gate is still open after a new world started. */
  get opening(): boolean {
    return this.active;
  }

  /** The share shown on the bar (never goes back while one screen shows). */
  get progress(): number {
    const now = this.queued === 0 ? 0 : this.done / this.queued;
    this.shown = Math.max(this.shown, Math.min(1, now));
    return this.shown;
  }

  /** Called once per drawn frame; returns the bar to show (0 to 1) or null for the game. */
  frame(now: number, f: GateFrame): number | null {
    if (this.active) {
      this.calm = f.loading || f.missing ? 0 : this.calm + 1;
      if (this.calm >= CALM_FRAMES) this.active = false;
    }
    if (this.active) {
      this.holding = true;
      this.missingSince = -1;
      this.visible = now - this.since >= SHOW_AFTER_MS;
      // Guo 2026-12-23 (M36e): until the bar is due, a plain cover hides a scene that is still
      // loading (its placeholder figures and floor flashed for a moment after Get Ready); a
      // world whose pictures are all in memory is drawn at once.
      if (this.visible) return this.progress;
      return f.loading || f.missing ? COVER : null;
    }
    if (!f.missing) {
      this.holding = false;
      this.missingSince = -1;
      this.visible = false;
      return null;
    }
    this.holding = true;
    if (this.missingSince < 0) {
      this.missingSince = now;
      if (!this.visible) this.resetProgress();
    }
    this.visible = this.visible || now - this.missingSince >= MID_RUN_AFTER_MS;
    return this.visible ? this.progress : null;
  }

  private resetProgress(): void {
    this.queued = 0;
    this.done = 0;
    this.shown = 0;
  }
}
