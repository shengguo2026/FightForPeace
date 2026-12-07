/**
 * M32 Stage 5 systems (plan decisions 5, 6, 9, 10, 14), generic and data-driven:
 *
 * - Boss withdraw and resume: a phase marked `withdraw` ends with the boss walking off; his
 *   values go into the carried-boss record, and an arena entry with `resume` starts him from
 *   it (nothing refills).
 * - Structures: hostile channels may target a named breakable (one state per completed
 *   action); a breakable with `burn` catches fire and loses a state per step until a Fire
 *   Bucket (`opens: [fire]`) puts it out; `unbreakable` stops at Critical; every state change
 *   is recorded with its source (hero, enemy, canon). The M24 incident count stays hero-only.
 * - Field Protector Support: the arena's authored set (warn the lane, brace the gate,
 *   redirect the debris, hand over a provision), each once, chosen by a direction plus
 *   Attack or by cycling with Guard.
 * - The injury event and the protected transition; story actors.
 */
import { fx } from '../math/fixed';
import {
  type Breakable,
  type Fighter,
  type FrameInput,
  ItemState,
  MoveState,
  type World,
} from '../world/types';
import { ActionBit } from '../input/bits';
import { WEAPONS } from '../combat/armory';
import { ENEMIES } from '../combat/roster';
import { BreakState } from '../world/types';
import { ARENAS, livingHeroes } from '../enemies/data';
import { toActionable } from '../combat/reactions';
import { MoverPhase, type Mover, SharedEvent, extOf, sharedLog } from './state';
import { M32Event, Source, ensureM32, m32Hooks, m32Log, protecting } from './m32state';

export { protecting };

/** Support action codes (the M24 placeholders 0–3, Stage 5's four). Encoded; never renumber. */
export const Support = {
  Heal: 0,
  Guard: 1,
  Delay: 2,
  Stagger: 3,
  WarnLane: 4,
  BraceGate: 5,
  RedirectDebris: 6,
  HandProvision: 7,
} as const;

/** Frames between two support actions (no rapid repeat, §18.3) and the brace window. */
export const SUPPORT_GAP = 45;
export const BRACE_FRAMES = 600;
/** Where a handed-over provision lands beside the partner. */
const HAND_X = fx(70);

function arenaOf(world: World) {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena] : undefined;
}

/** Does the arena use any M32 system (then the world gets its `m32` state)? */
function usesM32(world: World): boolean {
  const a = arenaOf(world);
  if (!a) return false;
  const named = (a.scenery?.breakables ?? []).some((b) => b.name || b.burn || b.unbreakable);
  return (
    named ||
    !!a.support ||
    !!a.injury ||
    !!a.actors ||
    a.waves.some((w) => w.enemies.some((e) => e.resume))
  );
}

/** Arena setup: the M32 state (when used) and the story actors, placed where they wait. */
export function setupM32(world: World): void {
  if (!usesM32(world)) return;
  const s = ensureM32(world);
  s.burning = [];
  s.injured = false;
  s.actors = [];
  const a = arenaOf(world)!;
  for (const def of a.actors ?? []) {
    const kit = ENEMIES.findIndex((k) => k.id === def.kit);
    const f = spawnActor(world, kit, fx(def.x), fx(def.z));
    s.actors.push({ id: f ? f.id : 0, point: 0, active: false, done: false });
  }
}

function spawnActor(world: World, kit: number, x: number, z: number): Fighter | null {
  if (kit < 0 || !m32Hooks.spawn) return null;
  const f = m32Hooks.spawn(world, kit, x, z);
  extOf(world, f);
  return f;
}

/** A story actor's body (it walks its route instead of any AI). */
export function storyActor(world: World, f: Fighter): boolean {
  return !!world.m32 && world.m32.actors.some((a) => a.id === f.id);
}

/** Starts the actors and the injury listening to `trigger`. */
function fire(world: World, trigger: string): void {
  const s = world.m32;
  const a = arenaOf(world);
  if (!s || !a) return;
  (a.actors ?? []).forEach((def, i) => {
    const st = s.actors[i];
    if (!st || st.active || st.done || def.trigger !== trigger) return;
    st.active = true;
    m32Log(world, M32Event.ActorStart, st.id, i);
  });
  if (a.injury && a.injury.trigger === trigger) injury(world);
}

/** M32b: starts the listeners of a story trigger (Qiao's `gate`). */
export function fireTrigger(world: World, trigger: string): void {
  fire(world, trigger);
}

/**
 * M32b (Stage 5 plan decision 4): a hostile channel against a structure began its tell. The
 * first one against a `gate` starts Qiao's warning (the `gate` trigger).
 */
export function structureChannelStart(world: World, index: number): void {
  const b = namedBreakable(world, index);
  if (b && (b.tags ?? []).includes('gate')) fire(world, 'gate');
}

/** M32b: a completed hostile channel against a `gate` strains the Stage 5 perimeter. */
export function structureChannelDone(world: World, index: number): void {
  const b = namedBreakable(world, index);
  const s5 = world.run?.journey?.s5;
  if (b && s5 && (b.tags ?? []).includes('gate')) s5.gate += 1;
}

/** A triggered mover ended its run (the Broken Wagon): its listeners start. */
export function moverFinished(world: World, m: Mover): void {
  if (world.m32 && m.trigger) fire(world, m.trigger);
}

/** One frame (after the encounter step): start triggers, story actors walk, fires burn. */
export function stepM32(world: World): void {
  const s = world.m32;
  if (!s) return;
  const enc = world.encounter;
  if (enc && enc.wave >= 0) fire(world, 'start');
  const a = arenaOf(world);
  (a?.actors ?? []).forEach((def, i) => {
    const st = s.actors[i];
    const f = st ? world.bodies.find((b) => b.id === st.id) : undefined;
    if (!st || !f) return;
    f.vx = 0;
    f.vz = 0;
    if (!st.active || st.done) {
      f.state = MoveState.Idle;
      return;
    }
    const p = def.route[st.point]!;
    const tx = fx(p.x);
    const tz = fx(p.z);
    const sp = fx(def.speed);
    const dx = Math.max(-sp, Math.min(sp, tx - f.x));
    const dz = Math.max(-sp, Math.min(sp, tz - f.z));
    f.x += dx;
    f.z += dz;
    if (dx !== 0) f.facing = dx > 0 ? 1 : -1;
    f.state = MoveState.Walk;
    f.stateFrame += 1;
    if (f.x === tx && f.z === tz) {
      st.point += 1;
      if (st.point >= def.route.length) {
        st.done = true;
        st.active = false;
        f.state = MoveState.Idle;
        m32Log(world, M32Event.ActorArrived, st.id, i);
      }
    }
  });
  // Burning structures lose a state per step until a bucket puts them out.
  for (const b of [...s.burning]) {
    if (world.frame < b.next) continue;
    const br = world.environment.breakables.find((x) => x.id === b.id);
    if (!br || br.state === BreakState.Broken || atCap(br)) {
      s.burning = s.burning.filter((x) => x !== b);
      continue;
    }
    nextState(world, br, 0, Source.Enemy);
    b.next = world.frame + (br.burn ?? 600);
    m32Log(world, M32Event.Burned, br.id, br.state);
  }
}

// --- structures ------------------------------------------------------------------------------

/** An unbreakable structure at Critical goes no further. */
function atCap(b: Breakable): boolean {
  return !!b.unbreakable && b.state >= BreakState.Critical;
}

/** Break power to the next state. */
function toNext(b: Breakable): number {
  const t = b.thresholds[Math.min(2, b.state)]!;
  return Math.max(1, t - b.power);
}

/** Forced source of the next recorded change (channels, fire, canon events). */
let forced = -1;

/** Moves a structure one state on, recorded with `source`. */
export function nextState(world: World, b: Breakable, by: number, source: number): void {
  if (b.state === BreakState.Broken || atCap(b) || !m32Hooks.addPower) return;
  forced = source;
  m32Hooks.addPower(world, b.id, toNext(b), by);
  forced = -1;
}

/** A canon event (a story beat) costs a structure one state. */
export function canonBreak(world: World, name: string): boolean {
  const b = world.environment.breakables.find((x) => x.name === name);
  if (!b) return false;
  nextState(world, b, 0, Source.Canon);
  return true;
}

/** The structure holds this hit (a braced gate, or an unbreakable one at its cap). */
export function structureHolds(world: World, b: Breakable): boolean {
  if (atCap(b)) return true;
  const s = world.m32;
  if (s && world.frame < s.braceUntil && (b.tags ?? []).includes('gate')) {
    m32Log(world, M32Event.Braced, b.id);
    return true;
  }
  return false;
}

/** Clamp after power was added: an unbreakable structure never reaches Broken. */
export function capPower(b: Breakable): void {
  if (b.unbreakable) b.power = Math.min(b.power, b.thresholds[2] - 1);
}

/** Records a state change with its source (heroes, enemies through their actions, canon). */
export function recordChange(world: World, b: Breakable, by: number, before: number): void {
  const s = world.m32;
  if (!s || b.state === before) return;
  let source = forced;
  if (source < 0) {
    const f = world.bodies.find((x) => x.id === by);
    const item = f ? undefined : world.items.find((i) => i.id === by);
    const who =
      f ?? (item ? world.bodies.find((x) => x.id === (item.owner || item.lastHolder)) : undefined);
    source = who?.team === 'hero' ? Source.Hero : who ? Source.Enemy : Source.Canon;
  }
  s.events.push({ frame: world.frame, source, prop: b.id, state: b.state });
}

/** A completed hostile channel against a structure: one state; a burnable one catches fire. */
export function channelAgainst(world: World, index: number, actor: number): void {
  const named = namedBreakable(world, index);
  if (!named) return;
  nextState(world, named, actor, Source.Enemy);
  if (named.burn && named.state !== BreakState.Broken && !atCap(named)) {
    const s = ensureM32(world);
    if (!s.burning.some((x) => x.id === named.id)) {
      s.burning.push({ id: named.id, next: world.frame + named.burn });
      m32Log(world, M32Event.Burning, named.id, actor);
    }
  }
}

/** The arena breakable at `index` of its layout. */
export function namedBreakable(world: World, index: number): Breakable | undefined {
  return world.environment.breakables[index];
}

/** A channel against a structure has nothing left to do (Broken, or at its cap). */
export function structureDone(world: World, index: number): boolean {
  const b = namedBreakable(world, index);
  return !b || b.state === BreakState.Broken || atCap(b);
}

/** A held Fire Bucket's strike on a burning structure puts the fire out (no damage). */
export function douse(world: World, att: Fighter, b: Breakable): boolean {
  if (att.item === 0) return false;
  const held = world.items.find((i) => i.id === att.item);
  if (!held || !(WEAPONS[held.def]?.opens ?? []).includes('fire')) return false;
  const s = world.m32;
  if (s && s.burning.some((x) => x.id === b.id)) {
    s.burning = s.burning.filter((x) => x.id !== b.id);
    m32Log(world, M32Event.Doused, b.id, att.id);
  }
  // A bucket never damages a structure, burning or not.
  return true;
}

/** The held weapon spares protected, objective and required property (the work axe). */
export function spared(world: World, att: Fighter, b: Breakable): boolean {
  if (att.item === 0 || !b.property) return false;
  const held = world.items.find((i) => i.id === att.item);
  return !!(held && WEAPONS[held.def]?.spares);
}

/** Structure events by source (tests and the Lab): hero, enemy, canon. */
export function sourcedCounts(world: World): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  for (const e of world.m32?.events ?? []) out[e.source as 0 | 1 | 2] += 1;
  return out;
}

// --- injury, hand-over protection and support --------------------------------------------

/**
 * The injury event (Stage 5 §9.2–§9.3): solo, control passes to the successor (the
 * protected hand-over); with the successor already in play, the transition alone runs (the
 * injured hero is a story actor). Co-op: the injured hero's player becomes the supporter.
 */
export function injury(world: World): void {
  const s = ensureM32(world);
  const a = arenaOf(world);
  if (s.injured || !a?.injury) return;
  // M32c (S5-1): in a Mission Remix nobody is injured; the Broken Wagon stays a warned hazard.
  if (world.run?.remix) return;
  s.injured = true;
  const inj = a.injury;
  const heroes = livingHeroes(world).sort((p, q) => p.slot - q.slot);
  const injuredIdx = m32Hooks.heroIds().indexOf(inj.injured);
  if (heroes.length >= 2) {
    const who = heroes.find((h) => h.hero === injuredIdx) ?? heroes[heroes.length - 1]!;
    m32Hooks.supporter?.(world, who.slot);
    s.protectUntil = world.frame + inj.protect;
  } else if (heroes.length === 1) {
    const h = heroes[0]!;
    if (h.hero === injuredIdx)
      m32Hooks.handOver?.(world, h.slot, inj.successor, { protect: inj.protect });
    else s.protectUntil = world.frame + inj.protect;
  }
  m32Log(world, M32Event.Injury, heroes.length);
}

/** The supporter's action set: the arena's authored one, or the M24 placeholders. */
export function supportSet(world: World): readonly number[] {
  return arenaOf(world)?.support ?? [Support.Heal, Support.Guard, Support.Delay, Support.Stagger];
}

/**
 * Stage 5 selection: a direction plus Attack picks an action (up, forward, down, back in
 * the set's order); Guard moves the cursor to the next unused action and Attack alone uses
 * the cursor's. Returns the chosen index, or -1.
 */
export function chooseSupport(
  world: World,
  f: Fighter,
  input: FrameInput,
  used: number,
  count: number,
): number {
  const s = ensureM32(world);
  const unused = (i: number) => i < count && (used & (1 << i)) === 0;
  if (input.pressed & ActionBit.Guard) {
    for (let k = 1; k <= count; k += 1) {
      const i = (s.cursor + k) % count;
      if (unused(i)) {
        s.cursor = i;
        break;
      }
    }
    return -1;
  }
  if ((input.pressed & ActionBit.Attack) === 0) return -1;
  if (world.frame < s.supportReady) return -2;
  const fwd = input.moveX * f.facing;
  const pick = input.moveZ < 0 ? 0 : fwd > 0 ? 1 : input.moveZ > 0 ? 2 : fwd < 0 ? 3 : s.cursor;
  if (!unused(pick)) return -2;
  s.supportReady = world.frame + SUPPORT_GAP;
  return pick;
}

/** Applies a Stage 5 support action. Returns false for the M24 placeholder codes. */
export function stage5Support(world: World, f: Fighter, kind: number): boolean {
  const s = ensureM32(world);
  if (kind === Support.WarnLane) s.warnBoost += 1;
  else if (kind === Support.BraceGate) s.braceUntil = world.frame + BRACE_FRAMES;
  else if (kind === Support.RedirectDebris) {
    const live = world.shared?.movers.find(
      (m) => m.tags.includes('debris') && m.phase === MoverPhase.Warn && m.redirectedBy === 0,
    );
    if (live) {
      live.redirectedBy = f.id;
      sharedLog(world, SharedEvent.Redirect, live.id, f.id);
    } else s.redirectBy = f.id;
  } else if (kind === Support.HandProvision) {
    const partner = world.bodies.find((b) => b.team === 'hero' && b.id !== f.id && !b.ko);
    let best = -1;
    let bestD = 0;
    world.items.forEach((it, i) => {
      if (it.state !== ItemState.Ground || !WEAPONS[it.def]?.provision) return;
      const d = Math.abs(it.x - f.x) + Math.abs(it.z - f.z);
      if (best < 0 || d < bestD) {
        best = i;
        bestD = d;
      }
    });
    const it = best >= 0 ? world.items[best] : undefined;
    if (it && partner) {
      it.x = Math.max(
        world.bounds.minX,
        Math.min(world.bounds.maxX, partner.x - partner.facing * HAND_X),
      );
      it.z = partner.z;
    }
  } else return false;
  m32Log(world, M32Event.Support, f.id, kind);
  return true;
}

/** Warn the Lane: a lane warning that starts now lasts twice as long (returns its bonus). */
export function warnBonus(world: World, warn: number): number {
  const s = world.m32;
  if (!s || s.warnBoost <= 0) return 0;
  s.warnBoost -= 1;
  return warn;
}

/** Redirect the Debris: a debris mover starting its warning is turned by the supporter. */
export function debrisCalled(world: World, m: Mover): void {
  const s = world.m32;
  if (!s || s.redirectBy === 0 || !m.tags.includes('debris')) return;
  m.redirectedBy = s.redirectBy;
  sharedLog(world, SharedEvent.Redirect, m.id, s.redirectBy);
  s.redirectBy = 0;
}

/** The protected transition: every fighter holds in place, in a neutral state. */
export function holdAll(world: World): void {
  for (const f of world.bodies) {
    f.vx = 0;
    f.vz = 0;
    if (f.team === 'hero' && f.state !== MoveState.Idle && !f.ko && f.y === 0) {
      f.action = -1;
      f.attackKind = 0;
      toActionable(f);
    }
  }
}
