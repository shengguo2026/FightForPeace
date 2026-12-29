/**
 * M40e Stage 8 *Fight for Peace*: Secure the Command Floor, End the Withdrawal, Han Weiming and
 * Rhea Calder in the Combat Lab (plan docs/superpowers/plans/2026-12-29-m40e-stage8-rhea-calder-
 * and-han.md; spec §10, §11, §14, §16, §17, §19, §27; review 34 checks 5, 7 and 10, reading c).
 * Every record change goes through `writePk` (`applyPk`, each by its listed source). `m40.ts`
 * calls this module for the holds, the result, the solids and the wave hold; this module never
 * imports `m40.ts` (its rules come in through the setters below).
 *
 * - **Secure the Command Floor** (Encounter 10): the command formation, three command controls a
 *   hero secures by hand, the noncombatant exits a hero opens, and the Hub's bounded escort
 *   result. An active escort keeps its finite Guard and ammunition (M40d) and becomes inert for
 *   good once the three controls are secured (they disconnect it); it never persists past the
 *   room. The room waits for the controls, the exits and an escort that is not active.
 * - **End the Withdrawal** (Encounter 11): Han Weiming is never a body (the Tomas rule: no
 *   Health, no attack, no shield, no escape, never a boss). At the records station he works two
 *   warned custody-record destruction attempts, one at each cabinet; a hero who secures a cabinet
 *   stops the attempt there for good; each completed attempt writes its own once-only Custody
 *   Incident Ledger entry (`han-record-1`, `han-record-2`, by `han`). With both attempts resolved
 *   he takes his untargetable fixed transition to the protected chamber. With the transport
 *   controls secured, Han in the chamber and Rhea's last ordinary formation defeated, the
 *   withdrawal is complete: any Compact member still there stands down into group custody and
 *   Rhea's wave is released (no adds come with her).
 * - **Rhea Calder** (§14): her three phases are the boss profile's (packages/data/enemies/
 *   rhea.yaml). Each wearable break is written once (`wearable-break`, by `hero`); at *Last Order*
 *   the baton is removed (`baton-removed`, by `canon`) and every surviving wearable disconnects
 *   (no benefit and no record entry: an intact piece never punishes), and each earlier break has
 *   shortened that transition. The designated answers (an Exact Block or a Counter against
 *   Cross-Axis Palm, Directive Arc or Final Vector Strike, by either hero) are `answer`, once
 *   each. Her one warned disarm is `disarm` (once, by `rhea`) when she commits it, and it comes
 *   only against a hero holding a weapon. Her one warned suppression of Wenshou's active effect
 *   (a raised open hand) is `robot-suppress` (by `rhea`); a hit during the tell stops it, and it
 *   is spent either way. Live custody (the M33 pipeline) writes `capture` (by `hero`).
 * - **No mid-fight checkpoint** (§17, reading c): the record as Rhea entered is kept (`preBoss`);
 *   a restart of her fight copies it back exactly (`WorldOptions.pkRecord`), which clears the
 *   answers and restores her allocation.
 * - **Han's live custody** (§10): once Rhea is in custody the Council performs Han's non-QTE
 *   custody at the chamber door (assessment, rights notification, restraint: `capture`, by
 *   `canon`, after Rhea's: `order`) and leads him out. He never escapes, fights or destroys proof.
 */
import { fx } from '../math/fixed';
import { type Fighter, MoveState, type World } from '../world/types';
import type { ActionDef, FloorPointDef, PeaceRoomDef } from '../combat/types';
import { enter, interrupt } from '../combat/reactions';
import { ARENAS, profileOf } from '../enemies/data';
import { ENEMIES, kitOf } from '../combat/roster';
import { heldItem } from '../combat/held';
import { copyPkRecord, type PkRecord, PK_LEADERS } from '../objectives/intervention';
import { CustodyState, custodyRecord } from './m33state';
import { defenseHooks } from './defenseHooks';
import {
  EscortMode,
  HanMode,
  type HanRec,
  M40Event,
  type M40State,
  type M40eState,
  PkHold,
  PkWenshouMode,
  m40Log,
  writePk,
} from './m40state';

/** M40e candidates (frames at 60 Hz, px). Combat Lab numbers; M40f may move them to data. */
export const PK8E = {
  /** Hero holds. */
  control: 90,
  exit: 60,
  records: 90,
  transport: 120,
  /** After a stopped attempt (its cabinet secured), Han tries the other after this. */
  hanRetry: 300,
  /** Han's pace on his fixed transition and when the Council leads him out (px per frame). */
  hanWalk: 2,
  /** The Council's assessment, rights notification and restraint of Han, one third each. */
  custody: 180,
  /** Her raised open hand against Wenshou's active effect (the tell), and how near she must be. */
  suppressTell: 150,
  suppressRange: 1100,
  /** Frames each earlier wearable break takes off the transition into Last Order. */
  shorten: 30,
} as const;

/** Rhea's phases by index (her kit's order). */
export const RheaPhase = { Authority: 0, Baton: 1, LastOrder: 2 } as const;

/** The designated answers in the record's order (spec §14: one per phase). */
export const RHEA_ANSWERS: readonly string[] = [
  'rhea-cross-axis-palm',
  'rhea-directive-arc',
  'rhea-final-vector',
];
/** Her warned desperation grab (Last Order). */
export const RHEA_GRAB = 'rhea-desperation-grab';

const RHEA = 'rhea';
const RHEA_LEADER = PK_LEADERS.indexOf(RHEA);
const HAN_LEADER = PK_LEADERS.indexOf('han');
/** Han's two entries in the Custody Incident Ledger (intervention.yaml `custody` 1 and 2). */
const HAN_ENTRY = [1, 2] as const;

/** Half widths (px) of the M40e back-wall pieces. */
const CONTROL_HALF_W = 70;
const EXIT_HALF_W = 110;
const CABINET_HALF_W = 70;
const TRANSPORT_HALF_W = 70;

/** A Compact member still in the fight (m40.ts hands over its rule once; no import cycle). */
type Standing = (world: World, f: Fighter) => boolean;
let fighting: Standing = () => false;
export function setM40eStanding(rule: Standing): void {
  fighting = rule;
}

/** Late-bound (m40.ts): end Wenshou's active effect after Rhea's suppression. */
export const m40eHooks: { endEffect: ((world: World) => void) | null } = { endEffect: null };

function peace(world: World): PeaceRoomDef | undefined {
  const enc = world.encounter;
  return enc ? ARENAS[enc.arena]?.peace : undefined;
}

/** Does the room have M40e parts? */
export function usesM40e(v: PeaceRoomDef): boolean {
  return !!v.command || !!v.withdrawal || !!v.rhea;
}

// --- setup -------------------------------------------------------------------------------------

function newHan(v: PeaceRoomDef, start: number, frame: number): HanRec | null {
  const w = v.withdrawal;
  const at = w ? w.han : v.rhea?.chamber;
  if (!at) return null;
  return {
    x: fx(at.x),
    z: fx(at.z),
    mode: w ? HanMode.Station : HanMode.Chamber,
    facing: 1,
    since: frame,
    act: -1,
    progress: 0,
    actAt: (w?.attempts ?? []).map((a) => start + a.start),
    done: (w?.attempts ?? []).map(() => false),
    secured: (w?.attempts ?? []).map(() => false),
    custody: 0,
    point: 0,
  };
}

/** The room's M40e state at the encounter boundary (null in rooms without M40e parts). */
export function newM40e(v: PeaceRoomDef, start: number, frame: number): M40eState | null {
  if (!usesM40e(v)) return null;
  return {
    command: v.command
      ? {
          controls: v.command.controls.map(() => false),
          exits: v.command.exits.map(() => false),
          secured: false,
        }
      : null,
    transport: v.withdrawal ? v.withdrawal.transport.map(() => false) : null,
    cleared: !v.withdrawal,
    han: newHan(v, start, frame),
    rhea: {
      id: 0,
      pieces: [false, false, false],
      disconnected: false,
      shortened: false,
      suppress: 0,
      suppressSince: 0,
      captured: false,
      preBoss: null,
    },
  };
}

// --- who is who --------------------------------------------------------------------------------

/** Is this fighter Rhea (her kit)? */
export function isRhea(f: Fighter): boolean {
  return f.team === 'enemy' && ENEMIES[f.hero]?.id === RHEA;
}

/** Rhea as the room's boss (or undefined). */
export function rheaBoss(world: World): Fighter | undefined {
  const b = world.encounter?.boss;
  if (!b) return undefined;
  const f = world.bodies.find((x) => x.id === b.id);
  return f && isRhea(f) ? f : undefined;
}

function runningAction(f: Fighter): ActionDef | undefined {
  return f.state === MoveState.Attack && f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
}

// --- the frame ---------------------------------------------------------------------------------

/** One frame of the M40e parts (after the M40b to M40d parts). */
export function stepM40e(world: World, s: M40State, v: PeaceRoomDef, paused: boolean): void {
  const e = s.e;
  if (!e) return;
  if (e.command && v.command) stepCommand(world, s, e);
  if (e.han) stepHan(world, s, e, v, paused);
  if (!e.cleared && v.withdrawal) stepWithdrawal(world, e);
  stepRhea(world, s, e);
}

function stepCommand(world: World, s: M40State, e: M40eState): void {
  const c = e.command!;
  const esc = s.d?.escort;
  // The three controls disconnect an active escort position: inert cover for good.
  if (c.controls.every(Boolean) && esc && esc.mode === EscortMode.Active) {
    esc.mode = EscortMode.Inert;
    esc.phase = 0;
    m40Log(world, M40Event.Escort, 3);
  }
  if (c.secured) return;
  const escortDone = !esc || esc.mode !== EscortMode.Active;
  if (c.controls.every(Boolean) && c.exits.every(Boolean) && escortDone) {
    c.secured = true;
    m40Log(world, M40Event.Command, 2);
  }
}

function walkHan(h: HanRec, p: FloorPointDef): boolean {
  const sp = Math.trunc(fx(PK8E.hanWalk));
  const tx = fx(p.x);
  const tz = fx(p.z);
  const dx = Math.max(-sp, Math.min(sp, tx - h.x));
  const dz = Math.max(-sp, Math.min(sp, tz - h.z));
  h.x += dx;
  h.z += dz;
  if (dx !== 0) h.facing = dx > 0 ? 1 : -1;
  return h.x === tx && h.z === tz;
}

function stepHan(world: World, s: M40State, e: M40eState, v: PeaceRoomDef, paused: boolean): void {
  const h = e.han!;
  const chamber = v.withdrawal?.chamber ?? v.rhea?.chamber;
  switch (h.mode) {
    case HanMode.Station: {
      const w = v.withdrawal!;
      const enc = world.encounter;
      if (!enc || enc.wave < 0) return;
      // Both attempts resolved (completed, or their cabinets secured): the fixed transition.
      if (h.done.every((d, i) => d || h.secured[i])) {
        h.mode = HanMode.Transition;
        h.act = -1;
        h.since = world.frame;
        m40Log(world, M40Event.Han, 3);
        return;
      }
      if (paused) return;
      if (h.act < 0) {
        const i = h.done.findIndex((d, k) => !d && !h.secured[k] && world.frame >= h.actAt[k]!);
        if (i < 0) return;
        h.act = i;
        h.progress = 0;
        h.since = world.frame;
        h.facing = w.records[i]!.x >= w.han.x ? 1 : -1;
        m40Log(world, M40Event.Han, 0, i);
        return;
      }
      h.progress += 1;
      if (h.progress < w.attempts[h.act]!.tell) return;
      const i = h.act;
      h.act = -1;
      h.progress = 0;
      h.done[i] = true;
      writePk(world, { kind: 'custody-entry', entry: HAN_ENTRY[i]! }, 'han');
      m40Log(world, M40Event.Han, 1, i);
      return;
    }
    case HanMode.Transition:
      if (!chamber || !walkHan(h, chamber)) return;
      h.mode = HanMode.Chamber;
      h.since = world.frame;
      m40Log(world, M40Event.Han, 4);
      return;
    case HanMode.Chamber:
      // After Rhea's capture the Council performs his custody at the chamber door.
      if (!s.record.captured[RHEA_LEADER]) return;
      h.mode = HanMode.Custody;
      h.custody = 0;
      h.since = world.frame;
      m40Log(world, M40Event.Han, 5, 0);
      return;
    case HanMode.Custody: {
      const step = Math.trunc(PK8E.custody / 3);
      if (world.frame - h.since < step * (h.custody + 1)) return;
      h.custody += 1;
      if (h.custody < 3) {
        m40Log(world, M40Event.Han, 5, h.custody);
        return;
      }
      writePk(world, { kind: 'capture', leader: HAN_LEADER }, 'canon');
      h.mode = HanMode.Escorted;
      h.since = world.frame;
      m40Log(world, M40Event.Han, 6);
      return;
    }
    case HanMode.Escorted: {
      const out = v.rhea?.exit;
      if (!out || walkHan(h, out)) {
        h.mode = HanMode.Out;
        h.since = world.frame;
      }
      return;
    }
    default:
      return;
  }
}

function stepWithdrawal(world: World, e: M40eState): void {
  const h = e.han;
  if (!e.transport?.every(Boolean) || !h || h.mode < HanMode.Chamber) return;
  const enc = world.encounter;
  const arena = enc ? ARENAS[enc.arena] : undefined;
  if (!enc || !arena || enc.wave < 0) return;
  // Rhea's last ordinary formation: every wave before hers in and none of it standing.
  const last = Math.max(0, arena.waves.length - (hasRheaWave(world) ? 2 : 1));
  if (enc.wave < last) return;
  const rhea = rheaBoss(world)?.id;
  if (world.bodies.some((b) => b.team === 'enemy' && b.id !== rhea && fighting(world, b))) return;
  e.cleared = true;
  m40Log(world, M40Event.Rhea, 10);
  // Every add is cleared: whoever is still on the floor stands down into group custody.
  for (const f of world.bodies) {
    if (f.team !== 'enemy' || f.ko || f.id === rhea || !profileOf(f) || profileOf(f)!.boss)
      continue;
    if (profileOf(f)!.custody !== 'group' || custodyRecord(world, f.id)) continue;
    interrupt(f);
    f.health = 0;
    f.ko = true;
    f.threat = 0;
    f.vx = 0;
    f.vz = 0;
    enter(f, MoveState.Surrender, 0);
  }
}

/** Does the room's last wave bring Rhea? */
function hasRheaWave(world: World): boolean {
  const enc = world.encounter;
  const w = enc ? ARENAS[enc.arena]?.waves.at(-1) : undefined;
  return !!w?.enemies.some((x) => x.kit === RHEA);
}

/** The next wave is held: Rhea's wave waits for the withdrawal to be complete (§10). */
export function m40eWaveHeld(world: World, next: number): boolean {
  const e = world.m40?.e;
  const enc = world.encounter;
  if (!e || e.cleared || !enc) return false;
  const arena = ARENAS[enc.arena];
  return !!arena && next === arena.waves.length - 1 && hasRheaWave(world);
}

function stepRhea(world: World, s: M40State, e: M40eState): void {
  const r = e.rhea;
  const f = world.bodies.find((x) => isRhea(x));
  if (!f) return;
  if (r.id === 0) {
    // She enters: the pre-attempt anchor (what a restart of her fight restores, §17).
    r.id = f.id;
    r.preBoss = copyPkRecord(s.record);
  }
  const b = world.encounter?.boss;
  if (b && b.id === f.id && !r.captured) bossFrame(world, s, e, f);
  if (!r.captured) {
    const c = custodyRecord(world, f.id);
    if (c && c.state !== CustodyState.Combatant) {
      r.captured = true;
      r.suppress = r.suppress === 1 ? 2 : r.suppress;
      if (writePk(world, { kind: 'capture', leader: RHEA_LEADER }, 'hero') === null)
        m40Log(world, M40Event.Rhea, 8, f.id);
    }
  }
}

function bossFrame(world: World, s: M40State, e: M40eState, f: Fighter): void {
  const b = world.encounter!.boss!;
  const r = e.rhea;
  const gear = f.ext?.gear;
  // Each legal wearable break: one record entry (the break's one stagger is the gear's own).
  if (gear && !r.disconnected) {
    gear.forEach((g, i) => {
      if (g > 0 || r.pieces[i]) return;
      r.pieces[i] = true;
      if (writePk(world, { kind: 'wearable-break', wearable: i }, 'hero') === null)
        m40Log(world, M40Event.Rhea, 0, i);
    });
  }
  // Each earlier break shortens the transition into Last Order (never lengthens it).
  if (b.phase === RheaPhase.Baton && b.shift > 1 && !r.shortened) {
    r.shortened = true;
    const breaks = r.pieces.filter(Boolean).length;
    const cut = Math.min(b.shift - 1, breaks * PK8E.shorten);
    b.shift -= cut;
    f.stateFrame += cut;
  }
  if (b.phase >= RheaPhase.LastOrder) {
    if (!r.disconnected) {
      // Every surviving function disconnects: no benefit, no record entry.
      r.disconnected = true;
      if (gear) for (let i = 0; i < gear.length; i += 1) gear[i] = 0;
      m40Log(world, M40Event.Rhea, 1);
    }
    if (!s.record.batonRemoved && writePk(world, { kind: 'baton-removed' }, 'canon') === null)
      m40Log(world, M40Event.Rhea, 2);
  }
  const a = runningAction(f);
  // The warned disarm: once, when she commits it.
  if (a?.tags.includes('safeDisarm') && !s.record.disarmed) {
    if (writePk(world, { kind: 'disarm' }, RHEA) === null) m40Log(world, M40Event.Rhea, 4);
  }
  if (a?.id === RHEA_GRAB && f.stateFrame === 1) m40Log(world, M40Event.Rhea, 9);
  // Her raised hand ends with the effect (an effect that ends on its own leaves it unused).
  if (r.suppress === 1 && s.wenshou?.mode !== PkWenshouMode.Active) r.suppress = 0;
}

// --- her step (the AI hook) --------------------------------------------------------------------

/**
 * One actionable frame of Rhea before her defense planning and attacks: the one warned
 * suppression of Wenshou's active effect. True while busy with it.
 */
export function stepRheaAi(world: World, f: Fighter): boolean {
  const s = world.m40;
  const e = s?.e;
  const v = peace(world);
  const b = world.encounter?.boss;
  if (!s || !e || !v?.wenshou || !b || b.id !== f.id || !isRhea(f)) return false;
  if (b.pending || b.shift > 0 || b.stagger > 0) return false;
  const r = e.rhea;
  const w = s.wenshou;
  if (!w || w.mode !== PkWenshouMode.Active || r.suppress === 2) return false;
  if (r.suppress === 0) {
    if (Math.abs(w.x - f.x) > fx(PK8E.suppressRange)) return false;
    r.suppress = 1;
    r.suppressSince = world.frame;
    m40Log(world, M40Event.Rhea, 5, f.id);
  }
  f.vx = 0;
  f.vz = 0;
  f.state = MoveState.Idle;
  f.threat = 0;
  f.facing = w.x >= f.x ? 1 : -1;
  if (world.frame - r.suppressSince < PK8E.suppressTell) return true;
  r.suppress = 2;
  if (writePk(world, { kind: 'robot-suppress', robot: v.wenshou.robot }, RHEA) === null) {
    m40Log(world, M40Event.Rhea, 6, f.id);
    m40eHooks.endEffect?.(world);
  }
  return true;
}

/** A hero's hit on Rhea (from bossHit): it stops her raised hand; the suppression is spent. */
export function rheaStruck(world: World, t: Fighter): void {
  const r = world.m40?.e?.rhea;
  if (!r || r.suppress !== 1 || !isRhea(t)) return;
  r.suppress = 2;
  m40Log(world, M40Event.Rhea, 7, t.id);
}

/** Her disarm comes only against a hero holding a weapon, and only once (attackSkipped). */
export function rheaSkips(world: World, f: Fighter, a: ActionDef): boolean {
  if (!a.tags.includes('safeDisarm') || !isRhea(f)) return false;
  if (world.m40?.record.disarmed) return true;
  const t = world.bodies.find((x) => x.id === f.targetId);
  return !t || !heldItem(world, t);
}

/** Is her raised open hand up now (the view)? */
export function rheaSuppressing(world: World): boolean {
  return world.m40?.e?.rhea.suppress === 1;
}

// --- the designated answers (defense hook) -----------------------------------------------------

/**
 * An Exact Block or a Counter by a hero against Rhea's running action: a designated action is
 * answered (once each, by `hero`; refused after her capture).
 */
function answered(world: World, att: Fighter, t: Fighter): void {
  if (t.team !== 'hero' || !isRhea(att) || !world.m40?.e) return;
  const a = att.action >= 0 ? kitOf(att)?.actions[att.action] : undefined;
  const i = a ? RHEA_ANSWERS.indexOf(a.id) : -1;
  if (i < 0 || world.m40.record.answers[i]) return;
  if (writePk(world, { kind: 'answer', answer: i }, 'hero') === null)
    m40Log(world, M40Event.Rhea, 3, i);
}
defenseHooks.answered = answered;

// --- holds -------------------------------------------------------------------------------------

type Near = (f: Fighter, p: FloorPointDef) => boolean;

/** The M40e hold Interact starts here, its target and the x it faces (or null). */
export function m40eHoldHere(
  s: M40State,
  v: PeaceRoomDef,
  f: Fighter,
  near: Near,
): { kind: number; target: number; x: number } | null {
  const hold = (kind: number, target: number, p: FloorPointDef) =>
    holdValid(s, kind, target) && near(f, p) ? { kind, target, x: fx(p.x) } : null;
  const first = (list: (ReturnType<typeof hold> | undefined)[]) => list.find((h) => !!h) ?? null;
  const out: (ReturnType<typeof hold> | undefined)[] = [];
  if (v.command) {
    out.push(...v.command.controls.map((p, k) => hold(PkHold.CommandControl, k, p)));
    out.push(...v.command.exits.map((p, k) => hold(PkHold.CommandExit, k, p)));
  }
  if (v.withdrawal) {
    out.push(...v.withdrawal.records.map((p, k) => hold(PkHold.Records, k, p)));
    out.push(...v.withdrawal.transport.map((p, k) => hold(PkHold.Transport, k, p)));
  }
  return first(out);
}

/** The frames an M40e hold needs (0: not an M40e hold). */
export function m40eNeed(kind: number): number {
  switch (kind) {
    case PkHold.CommandControl:
      return PK8E.control;
    case PkHold.CommandExit:
      return PK8E.exit;
    case PkHold.Records:
      return PK8E.records;
    case PkHold.Transport:
      return PK8E.transport;
    default:
      return 0;
  }
}

/** Is an M40e hold's target still waiting for it? */
export function m40eHoldValid(s: M40State, kind: number, t: number): boolean {
  return holdValid(s, kind, t);
}

function holdValid(s: M40State, kind: number, t: number): boolean {
  const e = s.e;
  if (!e) return false;
  switch (kind) {
    case PkHold.CommandControl:
      return e.command?.controls[t] === false;
    case PkHold.CommandExit:
      return e.command?.exits[t] === false;
    case PkHold.Records: {
      const h = e.han;
      return !!h && h.mode === HanMode.Station && h.secured[t] === false && h.done[t] === false;
    }
    case PkHold.Transport:
      return e.transport?.[t] === false;
    default:
      return false;
  }
}

/** A completed M40e hold. */
export function m40eComplete(world: World, s: M40State, kind: number, t: number): void {
  const e = s.e!;
  switch (kind) {
    case PkHold.CommandControl:
      e.command!.controls[t] = true;
      m40Log(world, M40Event.Command, 0, t);
      return;
    case PkHold.CommandExit:
      e.command!.exits[t] = true;
      m40Log(world, M40Event.Command, 1, t);
      return;
    case PkHold.Records: {
      const h = e.han!;
      h.secured[t] = true;
      if (h.act === t) {
        h.act = -1;
        h.progress = 0;
      }
      m40Log(world, M40Event.Han, 2, t);
      // The other attempt waits a moment after the one he lost.
      h.actAt = h.actAt.map((x) => Math.max(x, world.frame + PK8E.hanRetry));
      return;
    }
    case PkHold.Transport:
      e.transport![t] = true;
      m40Log(world, M40Event.Transport, t);
      return;
    default:
      return;
  }
}

/** Hero-performed protected interactions Recovery Relay may shorten (§11). */
export const PK_RELAYED_E: readonly number[] = [
  PkHold.CommandControl,
  PkHold.CommandExit,
  PkHold.Records,
  PkHold.Transport,
];

// --- the result, the solids, the anchor --------------------------------------------------------

/**
 * The room's M40e result waits: the command floor secured; the withdrawal complete; Han led out
 * (Rhea's room: after her capture the Council's custody of Han comes before the result).
 */
export function m40eHoldsResult(s: M40State, v: PeaceRoomDef): boolean {
  const e = s.e;
  if (!e) return false;
  if (e.command && !e.command.secured) return true;
  if (!e.cleared) return true;
  if (v.rhea && e.han && e.han.mode !== HanMode.Out) return true;
  return false;
}

/** The M40e back-wall pieces (x, z of the floor point, half width), px. */
export function m40eSolids(v: PeaceRoomDef): [number, number, number][] {
  const out: [number, number, number][] = [];
  if (v.command) {
    for (const p of v.command.controls) out.push([p.x, p.z, CONTROL_HALF_W]);
    for (const p of v.command.exits) out.push([p.x, p.z, EXIT_HALF_W]);
  }
  if (v.withdrawal) {
    for (const p of v.withdrawal.records) out.push([p.x, p.z, CABINET_HALF_W]);
    for (const p of v.withdrawal.transport) out.push([p.x, p.z, TRANSPORT_HALF_W]);
  }
  return out;
}

/** The pre-attempt anchor of a restart of Rhea's fight (or null before she entered). */
export function rheaAnchor(world: World): PkRecord | null {
  const a = world.m40?.e?.rhea.preBoss;
  return a ? copyPkRecord(a) : null;
}

/** Han's warned attempt now: its index and share done (0 to 1000), or null. */
export function pkHanAttempt(world: World): { act: number; share: number } | null {
  const h = world.m40?.e?.han;
  const w = peace(world)?.withdrawal;
  if (!h || !w || h.act < 0) return null;
  const tell = w.attempts[h.act]!.tell;
  return { act: h.act, share: Math.min(1000, Math.trunc((h.progress * 1000) / tell)) };
}
