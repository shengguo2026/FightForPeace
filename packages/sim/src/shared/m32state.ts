/**
 * M32 Stage 5 systems state (plan decisions 4–6, 9, 10, 14): the carried-boss record of a
 * withdrawal, burning structures, sourced structure events, the protected hand-over
 * transition, the Field Protector's support set and story actors. A world that uses none
 * of it has no `m32` field and encodes exactly as before, so every replay keeps its hash.
 */
import type { ByteWriter } from '../state/encode';
import type { Fighter, World } from '../world/types';

/**
 * Late-bound engine functions the M32 systems call (installed by their own modules when they
 * load: this module has no runtime imports, so it is always initialised first).
 */
export const m32Hooks: {
  addPower: ((world: World, id: number, power: number, by: number) => void) | null;
  spawn: ((world: World, kit: number, x: number, z: number) => Fighter) | null;
  handOver:
    ((world: World, slot: number, id: string, opts?: { protect?: number }) => boolean) | null;
  supporter: ((world: World, slot: number, count?: number) => boolean) | null;
  heroIds: () => readonly string[];
} = { addPower: null, spawn: null, handOver: null, supporter: null, heroIds: () => [] };

/** Who changed a structure's state (Stage 5 §12.4). Numbers are encoded; never renumber. */
export const Source = { Hero: 0, Enemy: 1, Canon: 2 } as const;

/** M32 events for the Lab, captions and tests. Numbers are encoded; never renumber. */
export const M32Event = {
  None: 0,
  Withdraw: 1,
  Resume: 2,
  Burning: 3,
  Doused: 4,
  Burned: 5,
  Braced: 6,
  Support: 7,
  Injury: 8,
  ActorStart: 9,
  ActorArrived: 10,
  Protected: 11,
  ProvisionDropped: 12,
} as const;

/** A boss who withdrew: what the next arena resumes him from (nothing refills, §11.4). */
export interface CarriedBoss {
  /** Enemy kit index. */
  kit: number;
  health: number;
  defense: number;
  resolve: number;
  /** The phase he resumes in (0-based). */
  phase: number;
  breaks: number;
}

export interface Burning {
  /** Breakable scenery id. */
  id: number;
  /** Frame of its next state loss. */
  next: number;
}

export interface SourcedEvent {
  frame: number;
  source: number;
  /** Breakable scenery id and the state it reached. */
  prop: number;
  state: number;
}

export interface StoryActor {
  /** Body id (0 = not placed). */
  id: number;
  /** Next route point; started; arrived. */
  point: number;
  active: boolean;
  done: boolean;
}

export interface M32Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M32State {
  carried: CarriedBoss | null;
  burning: Burning[];
  events: SourcedEvent[];
  /** The protected transition holds every fighter and channel until this frame. */
  protectUntil: number;
  /** Brace the Gate: tagged gates lose no state until this frame. */
  braceUntil: number;
  /** Warn the Lane: the next marked lanes (riders, movers) warn twice as long. */
  warnBoost: number;
  /** Redirect the Debris: the supporter whose call redirects the next debris mover (0 = none). */
  redirectBy: number;
  /** Support selection cursor and the frame the next support action may be used. */
  cursor: number;
  supportReady: number;
  /** The injury event has run. */
  injured: boolean;
  actors: StoryActor[];
  log: M32Log;
}

export function newM32(): M32State {
  return {
    carried: null,
    burning: [],
    events: [],
    protectUntil: 0,
    braceUntil: 0,
    warnBoost: 0,
    redirectBy: 0,
    cursor: 0,
    supportReady: 0,
    injured: false,
    actors: [],
    log: { kind: 0, frame: 0, a: 0, b: 0 },
  };
}

export function ensureM32(world: World): M32State {
  world.m32 ??= newM32();
  return world.m32;
}

export function m32Log(world: World, kind: number, a = 0, b = 0): void {
  ensureM32(world).log = { kind, frame: world.frame, a, b };
}

/** The protected hand-over transition is running (every fighter and channel holds). */
export function protecting(world: World): boolean {
  return !!world.m32 && world.frame < world.m32.protectUntil;
}

/** Appends the M32 state to the canonical encoding (nothing when absent). */
export function encodeM32(w: ByteWriter, world: World): void {
  const s = world.m32;
  if (!s) return;
  w.u8(0xa5);
  const c = s.carried;
  w.u8(c ? 1 : 0);
  if (c) for (const v of [c.kit, c.health, c.defense, c.resolve, c.phase, c.breaks]) w.i32(v);
  w.u32(s.burning.length);
  for (const b of s.burning) {
    w.u32(b.id);
    w.i32(b.next);
  }
  w.u32(s.events.length);
  for (const e of s.events) for (const v of [e.frame, e.source, e.prop, e.state]) w.i32(v);
  for (const v of [
    s.protectUntil,
    s.braceUntil,
    s.warnBoost,
    s.redirectBy,
    s.cursor,
    s.supportReady,
  ])
    w.i32(v);
  w.u8(s.injured ? 1 : 0);
  w.u32(s.actors.length);
  for (const a of s.actors) {
    w.u32(a.id);
    w.u32(a.point);
    w.u8((a.active ? 1 : 0) | (a.done ? 2 : 0));
  }
  w.u8(s.log.kind);
  w.i32(s.log.frame);
  w.i32(s.log.a);
  w.i32(s.log.b);
}
