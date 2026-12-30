/**
 * M40b Stage 8 *Fight for Peace* civilians, Employee Services and the support network (plan
 * docs/superpowers/plans/2026-12-29-m40b-stage8-civilians-services-and-support.md; spec §5, §6,
 * §11, §12, §15, §20; review 34 checks 3, 7, 8, 9): the room's copy of the M40a Intervention record
 * (written only through `applyPk`), the heroes' holds, the cohorts on their routes, the exit
 * indicators and safe partitions, Forum security and the exits, the Compact force's warned jobs,
 * Wenshou and *Care Must Continue*. A world that uses none of it has no `m40` field and encodes
 * exactly as before, so every golden replay keeps its hash (lesson P2).
 *
 * This module imports only the M40a record (pure data), so it is always initialised first.
 */
import type { ByteWriter } from '../state/encode';
import type { World } from '../world/types';
import {
  type PkEvent,
  type PkRecord,
  type PkRefusal,
  applyPk,
  copyPkRecord,
  newPkRecord,
} from '../objectives/intervention';

/** What a hero's Stage 8 hold is doing. Numbers are encoded; never renumber. */
export const PkHold = {
  None: 0,
  /** Authenticating the intervention order at its stand (Open the Forum Doors). */
  Order: 1,
  /** Releasing an exit once the order is authenticated. */
  Release: 2,
  /** Opening a cohort's routes at its control (writes `routes-open`). */
  Routes: 3,
  /** Restoring a safe partition by hand (Employee Services). */
  Partition: 4,
  /** Relighting an exit indicator a Systems Jammer disabled. */
  Indicator: 5,
  /** Choosing Wenshou's effect at its marked point (Left and Right, Interact confirms). */
  Choose: 6,
  /** *Care Must Continue*: accepting at the wing's door (`branch-step`). */
  Accept: 7,
  /** *Care Must Continue*: declining at the decline point (`branch-skip`). */
  Decline: 8,
  /** *Care Must Continue*: settling one care zone for the move. */
  Care: 9,
  /** M40c Preserve the Physical Record: securing one archive group (target: the group). */
  Secure: 10,
  /** M40c: handing the secured records to Council custody. */
  Transfer: 11,
  /** M40c Hold the Data Spine: isolating a backup node at its panel (the manual path up). */
  Isolate: 12,
  /** M40c: isolating a backup node at its slower manual key switch. */
  Fallback: 13,
  /** M40c: restoring the manual transmission path at its patch panel. */
  Path: 14,
  /** M40c: sending the victim and asset index to the Council over the manual path. */
  Preserve: 15,
  /** M40c *Accounts for Every Victim*: turning a vault key (the first accepts the branch). */
  Key: 16,
  /** M40c: declining the vault at its decline point (`branch-skip`). */
  VaultDecline: 17,
  /** M40c: securing the victim index in the vault. */
  VaultIndex: 18,
  /** M40c: securing one asset-record folio (target: the folio). */
  Folio: 19,
  /** M40c: handing the vault's records to Council custody. */
  VaultCustody: 20,
  /** M40c Damon's Last Transaction: securing a suite control (target: the control). */
  Control: 21,
  /** M40c: opening the suite lawfully. */
  Suite: 22,
  /** M40c: Damon's assessment, rights notification and live custody (non-QTE). */
  Custody: 23,
  /** M40d Break the Command Line: disabling a command platform (target: the platform). */
  Platform: 24,
  /** M40d Open the Transport Route: securing a route seal box (target: the seal). */
  SealBox: 25,
  /** M40d: securing the manual override. */
  Override: 26,
  /** M40d: protecting the Hub credentials (after the override). */
  Credentials: 27,
  /** M40e Secure the Command Floor: securing a command control (target: the control). */
  CommandControl: 28,
  /** M40e: opening a noncombatant exit (target: the exit). */
  CommandExit: 29,
  /** M40e End the Withdrawal: securing a custody-record cabinet (target: the cabinet). */
  Records: 30,
  /** M40e: securing a transport control (target: the control). */
  Transport: 31,
} as const;

/** A Compact force job. Numbers are encoded; never renumber. */
export const PkJob = {
  /** A cohort's warned hostile action (a pylon, the Isolation Lock, the Emergency Re-seal). */
  Action: 1,
  /** Systems Jammer: disabling an exit indicator (tactical pressure, never the record). */
  Jam: 2,
  /** Systems Jammer: the warned suppression of Wenshou's active effect (`robot-suppress`). */
  Suppress: 3,
  /** M40c: a relocation or an inventory corruption of an archive group (target: the action). */
  Archive: 4,
  /** M40c: a deletion of a node's backups or of the index (target: the deletion). */
  Delete: 5,
  /** M40c: a Jammer's cut of the manual transmission path (tactical pressure only). */
  Cut: 6,
  /** M40d: a warned route seal at its box (target: the seal; writes `seal`). */
  Seal: 7,
} as const;

/** M40c: Damon on the floor (never a body, the Tomas rule). Numbers are encoded. */
export const DamonMode = {
  /** At his console in the suite, working his warned actions. */
  Suite: 0,
  /** The suite is open: hands raised, the case set down. */
  Raised: 1,
  /** Led out in live custody. */
  Escorted: 2,
  /** Out of the room with the Council. */
  Out: 3,
} as const;

/** A cohort on the floor. Numbers are encoded; never renumber. */
export const CohortMode = {
  /** Waiting in its shelter. */
  Sheltered: 0,
  /** Routes open: the Council calls the people out. */
  Called: 1,
  /** Walking its route. */
  Walking: 2,
  /** Standing a moment while its route changes (alternate or slower extraction). */
  Rerouting: 3,
  /** With the Council at the handoff (Council Safe). */
  Safe: 4,
} as const;

/** Wenshou on the floor (the allocation's state is the record's). Numbers are encoded. */
export const PkWenshouMode = { Docked: 0, Approach: 1, Active: 2, Return: 3 } as const;

/** Ordinary Forum security on the floor. Numbers are encoded; never renumber. */
export const SecurityMode = {
  Post: 0,
  Going: 1,
  Withdrawn: 2,
  Surrendered: 3,
  Assisting: 4,
} as const;
/** The answers of the data (`withdraw`, `surrender`, `assist`). */
export const PkAnswer = { Withdraw: 0, Surrender: 1, Assist: 2 } as const;
/** The protected assets of the data (`medical`, `access`, `emergency`). */
export const PkAsset = { Medical: 0, Access: 1, Emergency: 2 } as const;

/** The care group of *Care Must Continue*. Numbers are encoded; never renumber. */
export const CareMode = { Waiting: 0, Walking: 1, Out: 2 } as const;

/** M40b events for the Lab, captions, sounds and tests (the last one is kept). Never renumber. */
export const M40Event = {
  None: 0,
  /** A record change was written (a: the PkEvent kind's index in PK_KINDS, b: its target). */
  Write: 1,
  /** A record change was refused (a: the kind's index, b: the PK_REFUSALS index). */
  Refused: 2,
  JobStart: 3,
  JobStopped: 4,
  /** The intervention order was authenticated: marked hostiles, security answers. */
  Authenticated: 5,
  /** An exit was released (a: the exit). */
  Released: 6,
  /** A cohort's route changed (a: the cohort, b: its new route 1 or 2). */
  Rerouted: 7,
  /** An exit indicator went dark, or a hero relit it (a: the indicator, b: 0 dark, 1 lit). */
  Indicator: 8,
  /** Both indicators of a cohort dark: the people wait (tactical pressure only, a: cohort). */
  Held: 9,
  /** A safe partition restored by hand, or closed again by a Re-seal (a: it, b: 1 open, 0 shut). */
  Partition: 10,
  /** Wenshou's request was refused (a: the PK_REFUSALS index). */
  RobotRefused: 11,
  /** Objective Interference paused a hostile job (a: the job kind). */
  Paused: 12,
  /** Evacuation Guidance extended a hostile job's window (a: frames added). */
  Guided: 13,
  /** Recovery Relay shortened a hero's interaction (a: frames taken off). */
  Relayed: 14,
  /** The partner already works this (a: the hold kind). */
  Busy: 15,
  /** *Care Must Continue* moved on (a: the branch step reached, -1 declined). */
  Care: 16,
  /** M40c: the special recovery (a third distinct token refused): the encounter boundary is
   *  restored with the record unchanged (a: the refused token). */
  Recovered: 17,
  /** M40c: an archive token spent (a: the token). */
  Spent: 18,
  /** M40c: a completed action against a spent token: efficiency only (a: the token). */
  Repeat: 19,
  /** M40c: something secured (a: what, PkSecured; b: its index). */
  Secured: 20,
  /** M40c: the manual transmission path (b: 1 restored, 0 cut). */
  Path: 21,
  /** M40c: one of Damon's actions (a: the action; b: 0 started, 1 completed, 2 stopped). */
  Damon: 22,
  /** M40c: the suite (a: 0 opened; 1 assessment, 2 rights, 3 custody; 4 led out). */
  Suite: 23,
  /** M40c: *Accounts for Every Victim* moved on (a: the branch step reached, -1 declined). */
  Accounts: 24,
  /** M40d: a command platform (a: it; b: 0 tell, 1 benefit, 2 dark, 3 disabled). */
  Platform: 25,
  /** M40d: the Command pair's link (a: the pair; b: 0 command, 1 up, 2 broken, 3 spent). */
  Link: 26,
  /** M40d: a route seal (a: it; b: 0 box secured, 1 completed, 2 refused route-locked). */
  Seal: 27,
  /** M40d: the transport route (a: 0 override, 1 credentials, 2 convoy at the Hub). */
  Route: 28,
  /** M40d: the escort position (a: 0 tell, 1 shot, 2 Guard hit, 3 inert). */
  Escort: 29,
  /** M40e: the command floor (a: 0 control secured, 1 exit opened, 2 secured; b: its index). */
  Command: 30,
  /** M40e: Han (a: 0 attempt warned, 1 attempt completed, 2 attempt stopped, 3 transition,
   *  4 in the chamber, 5 custody step, 6 led out; b: the attempt or the custody step). */
  Han: 31,
  /** M40e: Rhea (a: 0 wearable broken, 1 disconnected, 2 baton removed, 3 answer, 4 disarm,
   *  5 suppression warned, 6 suppression done, 7 suppression stopped, 8 captured, 9 grab
   *  warned, 10 the withdrawal cleared; b: the piece or the answer). */
  Rhea: 32,
  /** M40e: a transport control secured (a: it). */
  Transport: 33,
} as const;

/** M40c: what a `Secured` event names. */
export const PkSecured = {
  Group: 0,
  Transfer: 1,
  Node: 2,
  Index: 3,
  Folio: 4,
  Control: 5,
  Key: 6,
} as const;

/** The record's change kinds in a fixed order (the log names them by index). */
export const PK_KINDS: readonly PkEvent['kind'][] = [
  'routes-open',
  'evacuate',
  'council-safe',
  'cohort-action',
  'token-spend',
  'custody-entry',
  'suite-seal',
  'seal',
  'gate',
  'property',
  'robot-request',
  'robot-disrupt',
  'robot-activate',
  'robot-end',
  'robot-suppress',
  'branch-step',
  'branch-skip',
  'capture',
  'wearable-break',
  'baton-removed',
  'disarm',
  'answer',
  'custody',
  'fled',
];

/** The record's refusals in a fixed order (the log names them by index). */
export const PK_REFUSALS: readonly PkRefusal[] = [
  'source',
  'unknown',
  'cohort-state',
  'safe',
  'action-done',
  'assisted',
  'special-recovery',
  'entry-done',
  'sealed',
  'seal-done',
  'route-locked',
  'gate',
  'robot-state',
  'not-applicable',
  'branch-done',
  'branch-skip',
  'order',
  'captured',
  'done',
  'count',
];

export interface PkHoldRec {
  kind: number;
  /** The exit, cohort, partition (cohort * 4 + index), indicator, care zone or effect index. */
  target: number;
  progress: number;
  /** Frame the hold began (a press on that frame does not end it). */
  since: number;
  /** Recovery Relay took this many frames off the hold's need (0: none). */
  cut: number;
}

export interface PkJobRec {
  /** The Compact member doing it (fighter id). */
  actor: number;
  kind: number;
  /** The cohort (Action: cohort * 4 + action), the indicator (cohort * 4 + index), or -1. */
  target: number;
  /** Frames worked (0 while walking to the spot). */
  progress: number;
  working: boolean;
  /** Wenshou's interference holds it (paused, never cancelled). */
  paused: boolean;
  /** Evacuation Guidance extended its window by this many frames (once). */
  extra: number;
}

export interface CohortRec {
  /** Fixed-point position of the group's lead. */
  x: number;
  z: number;
  mode: number;
  /** The route it walks (0 Secure, 1 Delayed, 2 Emergency Assisted) and its next point. */
  route: number;
  point: number;
  since: number;
  facing: number;
  /** Each partition restored (open for the move), and each indicator lit. */
  partitions: boolean[];
  indicators: boolean[];
  /** No new action at site i before this frame (its start, then its retry). */
  actionAt: number[];
  /** No new jam of indicator i before this frame. */
  jamAt: number[];
}

export interface PkWenshouRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  /** No retry before this frame (the cooldown after a disruption). */
  readyAt: number;
  /** The id of the cover panel it raised (0: none). */
  cover: number;
  /** The hostile job its interference pauses or its guidance extended (actor id, 0: none). */
  held: number;
  /** Recovery Relay: 1 waiting for a hero's interaction, 2 used. */
  relay: number;
  facing: number;
}

export interface SecurityRec {
  x: number;
  z: number;
  mode: number;
  since: number;
  facing: number;
}

export interface CareRec {
  /** The wing door is open (after Accepted). */
  open: boolean;
  /** Each care zone settled. */
  zones: boolean[];
  /** The care group (the assisted worker and the care worker). */
  x: number;
  z: number;
  mode: number;
  point: number;
  since: number;
  facing: number;
}

/** M40c: Preserve the Physical Record on the floor. */
export interface ArchiveRec {
  secured: boolean[];
  /** A completed hostile action tipped this group's cage (the records reconstructed). */
  hit: boolean[];
  /** Each authored action completed (once). */
  done: boolean[];
  /** No new attempt of action i before this frame (its start, then its retry). */
  actionAt: number[];
  transferred: boolean;
}

/** M40c: Hold the Data Spine on the floor. */
export interface SpineRec {
  isolated: boolean[];
  /** A completed deletion took this node's backups. */
  hit: boolean[];
  done: boolean[];
  deleteAt: number[];
  /** The manual transmission path is up. */
  path: boolean;
  cutAt: number;
  preserved: boolean;
  /** A completed deletion hit the index. */
  indexHit: boolean;
}

/** M40c: *Accounts for Every Victim* on the floor. */
export interface AccountsRec {
  keys: boolean[];
  index: boolean;
  folios: boolean[];
}

/** M40c: Damon on the floor (no body: never attacked, never a shield, never an escape). */
export interface DamonRec {
  x: number;
  z: number;
  mode: number;
  facing: number;
  since: number;
  /** The action he works now (-1: none) and its frames. */
  act: number;
  progress: number;
  /** No new attempt of action i before this frame. */
  actAt: number[];
  /** Each action completed (once) or its control secured (he cannot work it again). */
  done: boolean[];
  secured: boolean[];
  /** The custody steps done (0 to 3: assessment, rights notification, restraint). */
  custody: number;
  point: number;
}

/** M40c: the archive, the Data Spine, the vault branch and Damon (absent in M40b rooms). */
export interface M40cState {
  archive: ArchiveRec | null;
  spine: SpineRec | null;
  accounts: AccountsRec | null;
  damon: DamonRec | null;
  /** Special recoveries so far (each restores the encounter boundary, never the record). */
  recoveries: number;
}

/** M40d: a command platform's pulse. Numbers are encoded; never renumber. */
export const PlatformPhase = { Idle: 0, Tell: 1, Benefit: 2, Dark: 3, Disabled: 4 } as const;
export interface PlatformRec {
  phase: number;
  /** Pulses left (finite), and the frame the phase ends (or the next pulse starts). */
  pulses: number;
  at: number;
}

/** M40d: the Command pair's link. Numbers are encoded; never renumber. */
export const LinkPhase = { Rest: 0, Command: 1, Up: 2, Spent: 3 } as const;
export interface LinkRec {
  anchor: number;
  striker: number;
  phase: number;
  at: number;
  /** Links left (finite). */
  left: number;
}

export interface RouteRec {
  /** Seal boxes a hero secured (no further attempts). */
  boxes: boolean[];
  sealAt: number[];
  override: boolean;
  credentials: boolean;
  convoyX: number;
  convoyZ: number;
  arrived: boolean;
}

/** M40d: the escort position on the floor. Numbers are encoded; never renumber. */
export const EscortMode = { None: 0, Neutral: 1, Active: 2, Inert: 3 } as const;
export interface EscortRec {
  mode: number;
  guard: number;
  ammo: number;
  /** 0 waiting, 1 the warned tell; the frame it ends. */
  phase: number;
  at: number;
  barrier: boolean;
}

/** M40d: the formation caps' reserves, the yard, the link, the route and the escort. */
export interface M40dState {
  reserves: number[];
  platforms: PlatformRec[] | null;
  links: LinkRec[];
  route: RouteRec | null;
  escort: EscortRec | null;
}

/** M40e: Han Weiming on the floor (never a body, the Tomas rule). Numbers are encoded. */
export const HanMode = {
  /** At the records station, working his two warned destruction attempts. */
  Station: 0,
  /** The untargetable fixed transition to the protected chamber. */
  Transition: 1,
  /** In the protected chamber (he cannot leave, fight, shield or destroy proof). */
  Chamber: 2,
  /** The Council's non-QTE live custody at the chamber door (after Rhea's capture). */
  Custody: 3,
  /** Led out in live custody. */
  Escorted: 4,
  /** Out of the room with the Council. */
  Out: 5,
} as const;

export interface HanRec {
  x: number;
  z: number;
  mode: number;
  facing: number;
  since: number;
  /** The attempt he works now (-1: none) and its frames. */
  act: number;
  progress: number;
  /** No new try of attempt i before this frame. */
  actAt: number[];
  /** Each attempt completed (once) or its cabinet secured (he cannot work it again). */
  done: boolean[];
  secured: boolean[];
  /** The custody steps done (0 to 3: assessment, rights notification, restraint). */
  custody: number;
  point: number;
}

/** M40e: Secure the Command Floor on the floor. */
export interface CommandRec {
  controls: boolean[];
  exits: boolean[];
  /** Everything secured (written once, the call-out). */
  secured: boolean;
}

/** M40e: Rhea's fight on the floor (her record facts are the record's). */
export interface RheaRec {
  id: number;
  /** Each wearable's break seen (written to the record once, or disconnected at Last Order). */
  pieces: boolean[];
  disconnected: boolean;
  /** The transition into Last Order was shortened by the earlier breaks. */
  shortened: boolean;
  /** Her one warned suppression of Wenshou's active effect: 0 none, 1 the tell, 2 used. */
  suppress: number;
  suppressSince: number;
  captured: boolean;
  /** The record as she entered (what a restart of her fight from Phase 1 restores). */
  preBoss: PkRecord | null;
}

/** M40e: the command floor, the withdrawal, Han and Rhea (absent in earlier rooms). */
export interface M40eState {
  command: CommandRec | null;
  /** End the Withdrawal: each transport control secured (null: no withdrawal part). */
  transport: boolean[] | null;
  /** The withdrawal is complete: the adds cleared and Rhea's wave released. */
  cleared: boolean;
  han: HanRec | null;
  rhea: RheaRec;
}

export interface M40Log {
  kind: number;
  frame: number;
  a: number;
  b: number;
}

export interface M40State {
  /** The M40a record as the room writes it. */
  record: PkRecord;
  /** One hold per player slot. */
  hold: PkHoldRec[];
  jobs: PkJobRec[];
  /** No new pressure job (an action or a jam) before this frame (the warning spacing). */
  pressureAt: number;
  /** Open the Forum Doors: the order authenticated, each exit released. */
  ordered: boolean;
  exits: boolean[];
  security: SecurityRec[];
  /** One per room cohort, in room order. */
  cohorts: CohortRec[];
  wenshou: PkWenshouRec | null;
  care: CareRec | null;
  /** Clusters already written to a property ledger, and hostiles already counted. */
  counted: number[];
  hostiles: number[];
  log: M40Log;
  /** M40c: the room's archive, spine, vault and Damon parts (null in M40b rooms). */
  c: M40cState | null;
  /** M40d: the caps' reserves and the room's yard, link, route and escort parts. */
  d: M40dState | null;
  /** M40e: the command floor, the withdrawal, Han and Rhea (null before M40e rooms). */
  e: M40eState | null;
}

export function idlePkHold(): PkHoldRec {
  return { kind: PkHold.None, target: 0, progress: 0, since: 0, cut: 0 };
}

export function newM40(record: PkRecord = newPkRecord()): M40State {
  return {
    record,
    hold: [idlePkHold(), idlePkHold()],
    jobs: [],
    pressureAt: 0,
    ordered: false,
    exits: [],
    security: [],
    cohorts: [],
    wenshou: null,
    care: null,
    counted: [],
    hostiles: [],
    log: { kind: 0, frame: 0, a: 0, b: 0 },
    c: null,
    d: null,
    e: null,
  };
}

export function m40Log(world: World, kind: number, a = 0, b = 0): void {
  if (world.m40) world.m40.log = { kind, frame: world.frame, a, b };
}

/** The target an event names (for the log), or -1. */
function targetOf(e: PkEvent): number {
  if ('cohort' in e) return e.cohort;
  if ('robot' in e) return e.robot;
  if ('ledger' in e) return e.ledger;
  if ('branch' in e) return e.branch;
  return -1;
}

/**
 * Applies a record change by `source`. On a refusal nothing changes and the refusal is returned;
 * on success null.
 */
export function writePk(world: World, e: PkEvent, source: string): PkRefusal | null {
  const s = world.m40;
  if (!s) return 'unknown';
  const r = applyPk(s.record, e, source);
  if (!r.ok) {
    m40Log(world, M40Event.Refused, PK_KINDS.indexOf(e.kind), PK_REFUSALS.indexOf(r.reason));
    return r.reason;
  }
  s.record = r.record;
  m40Log(world, M40Event.Write, PK_KINDS.indexOf(e.kind), targetOf(e));
  return null;
}

/** The Intervention record's bytes (the room state and, M40f, the run record). */
export function encodePkRecord(w: ByteWriter, r: PkRecord): void {
  w.u32(r.cohorts.length);
  for (const c of r.cohorts) {
    w.u8(c.state);
    w.u8(c.done);
  }
  for (const list of [r.tokens, r.custodyEntries, r.seals, r.gates, r.captured, r.wearables]) {
    w.u32(list.length);
    for (const v of list) w.u8(v ? 1 : 0);
  }
  w.u8(r.repeats);
  w.u8(r.sealed ? 1 : 0);
  w.u32(r.property.length);
  for (const p of r.property) w.u8(p);
  w.u32(r.robot.length);
  for (const a of r.robot) {
    w.u8(a.state);
    w.u8(a.disruptions);
    w.i32(a.effect);
    w.u8(a.suppressed ? 1 : 0);
  }
  w.u32(r.branches.length);
  for (const b of r.branches) {
    w.u8(b.step);
    w.u8(b.skipped ? 1 : 0);
  }
  w.u32(r.answers.length);
  for (const v of r.answers) w.u8(v ? 1 : 0);
  w.u8(r.batonRemoved ? 1 : 0);
  w.u8(r.disarmed ? 1 : 0);
  w.u8(r.custody);
  w.u8(r.fled);
}

/** Appends the M40 state to the canonical encoding (nothing when absent). */
export function encodeM40(w: ByteWriter, world: World): void {
  const s = world.m40;
  if (!s) return;
  w.u8(0xc0);
  encodePkRecord(w, s.record);
  w.u32(s.hold.length);
  for (const h of s.hold) for (const v of [h.kind, h.target, h.progress, h.since, h.cut]) w.i32(v);
  w.u32(s.jobs.length);
  for (const j of s.jobs) {
    for (const v of [j.actor, j.kind, j.target, j.progress, j.extra]) w.i32(v);
    w.u8((j.working ? 1 : 0) | (j.paused ? 2 : 0));
  }
  w.i32(s.pressureAt);
  w.u8(s.ordered ? 1 : 0);
  w.u32(s.exits.length);
  for (const e of s.exits) w.u8(e ? 1 : 0);
  w.u32(s.security.length);
  for (const g of s.security) for (const v of [g.x, g.z, g.mode, g.since, g.facing]) w.i32(v);
  w.u32(s.cohorts.length);
  for (const c of s.cohorts) {
    for (const v of [c.x, c.z, c.mode, c.route, c.point, c.since, c.facing]) w.i32(v);
    for (const list of [c.partitions, c.indicators]) {
      w.u32(list.length);
      for (const v of list) w.u8(v ? 1 : 0);
    }
    for (const list of [c.actionAt, c.jamAt]) {
      w.u32(list.length);
      for (const v of list) w.i32(v);
    }
  }
  w.u8(s.wenshou ? 1 : 0);
  if (s.wenshou) {
    const r = s.wenshou;
    for (const v of [r.x, r.z, r.mode, r.since, r.readyAt, r.cover, r.held, r.relay, r.facing])
      w.i32(v);
  }
  w.u8(s.care ? 1 : 0);
  if (s.care) {
    const c = s.care;
    w.u8(c.open ? 1 : 0);
    w.u32(c.zones.length);
    for (const z of c.zones) w.u8(z ? 1 : 0);
    for (const v of [c.x, c.z, c.mode, c.point, c.since, c.facing]) w.i32(v);
  }
  for (const list of [s.counted, s.hostiles]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  for (const v of [s.log.kind, s.log.frame, s.log.a, s.log.b]) w.i32(v);
  // M40c: only when present, so every M40b room encodes as before.
  if (s.c) encodeM40c(w, s.c);
  if (s.d) encodeM40d(w, s.d);
  // M40e: only when the room has an M40e part, so every earlier room encodes as before.
  if (s.e) encodeM40e(w, s.e);
}

function encodeM40e(w: ByteWriter, e: M40eState): void {
  w.u8(0xc3);
  const c = e.command;
  w.u8(c ? 1 : 0);
  if (c) {
    flags(w, c.controls);
    flags(w, c.exits);
    w.u8(c.secured ? 1 : 0);
  }
  w.u8(e.transport ? 1 : 0);
  if (e.transport) flags(w, e.transport);
  w.u8(e.cleared ? 1 : 0);
  const h = e.han;
  w.u8(h ? 1 : 0);
  if (h) {
    for (const x of [h.x, h.z, h.mode, h.facing, h.since, h.act, h.progress, h.custody, h.point])
      w.i32(x);
    ints(w, h.actAt);
    flags(w, h.done);
    flags(w, h.secured);
  }
  const r = e.rhea;
  w.i32(r.id);
  flags(w, r.pieces);
  w.u8((r.disconnected ? 1 : 0) | (r.shortened ? 2 : 0) | (r.captured ? 4 : 0));
  w.i32(r.suppress);
  w.i32(r.suppressSince);
  w.u8(r.preBoss ? 1 : 0);
  if (r.preBoss) encodePkRecord(w, r.preBoss);
}

function encodeM40d(w: ByteWriter, d: M40dState): void {
  w.u8(0xc2);
  ints(w, d.reserves);
  w.u8(d.platforms ? 1 : 0);
  if (d.platforms) {
    w.u32(d.platforms.length);
    for (const p of d.platforms) for (const v of [p.phase, p.pulses, p.at]) w.i32(v);
  }
  w.u32(d.links.length);
  for (const l of d.links) for (const v of [l.anchor, l.striker, l.phase, l.at, l.left]) w.i32(v);
  const r = d.route;
  w.u8(r ? 1 : 0);
  if (r) {
    flags(w, r.boxes);
    ints(w, r.sealAt);
    w.u8((r.override ? 1 : 0) | (r.credentials ? 2 : 0) | (r.arrived ? 4 : 0));
    w.i32(r.convoyX);
    w.i32(r.convoyZ);
  }
  const e = d.escort;
  w.u8(e ? 1 : 0);
  if (e) {
    for (const v of [e.mode, e.guard, e.ammo, e.phase, e.at]) w.i32(v);
    w.u8(e.barrier ? 1 : 0);
  }
}

function flags(w: ByteWriter, list: readonly boolean[]): void {
  w.u32(list.length);
  for (const v of list) w.u8(v ? 1 : 0);
}
function ints(w: ByteWriter, list: readonly number[]): void {
  w.u32(list.length);
  for (const v of list) w.i32(v);
}

function encodeM40c(w: ByteWriter, c: M40cState): void {
  w.u8(0xc1);
  w.i32(c.recoveries);
  const a = c.archive;
  w.u8(a ? 1 : 0);
  if (a) {
    for (const list of [a.secured, a.hit, a.done]) flags(w, list);
    ints(w, a.actionAt);
    w.u8(a.transferred ? 1 : 0);
  }
  const p = c.spine;
  w.u8(p ? 1 : 0);
  if (p) {
    for (const list of [p.isolated, p.hit, p.done]) flags(w, list);
    ints(w, p.deleteAt);
    w.u8((p.path ? 1 : 0) | (p.preserved ? 2 : 0) | (p.indexHit ? 4 : 0));
    w.i32(p.cutAt);
  }
  const v = c.accounts;
  w.u8(v ? 1 : 0);
  if (v) {
    flags(w, v.keys);
    flags(w, v.folios);
    w.u8(v.index ? 1 : 0);
  }
  const d = c.damon;
  w.u8(d ? 1 : 0);
  if (d) {
    for (const x of [d.x, d.z, d.mode, d.facing, d.since, d.act, d.progress, d.custody, d.point])
      w.i32(x);
    ints(w, d.actAt);
    flags(w, d.done);
    flags(w, d.secured);
  }
}

/** A copy of the room's record (tests and the Lab panel). */
export function m40Record(world: World): PkRecord {
  return world.m40 ? copyPkRecord(world.m40.record) : newPkRecord();
}
