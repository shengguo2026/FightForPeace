/**
 * M40c Stage 8 *Fight for Peace*: the archive, the Data Spine, Damon and the custody ledger in the
 * Combat Lab (plan docs/superpowers/plans/2026-12-29-m40c-stage8-archive-damon-and-custody.md;
 * spec §7, §15, §17, §18; review 34 checks 4, 5 and 9, reading b). Every record change goes
 * through `writePk` (`applyPk`, each by its listed source). `m40.ts` calls this module for the
 * holds, jobs, collision and the result; this module never imports `m40.ts`.
 *
 * - **Preserve the Physical Record** (Encounter 4): three physical archive groups on the back wall.
 *   A Formation Guard's warned relocation or a Systems Jammer's warned inventory corruption of a
 *   group (each authored action once) spends the Physical Record (`token-spend`), or counts one
 *   repeat incident once it is spent (efficiency only). Heroes secure each group by hand and then
 *   hand the records to Council custody. Records are never breakables, items or environment.
 * - **Hold the Data Spine** (Encounter 5): three authenticated backup nodes. Each is isolated at
 *   its panel while the manual transmission path is up, or always at its slower manual key switch.
 *   A Jammer's warned deletion of a node's backups spends the Backup Set; of the victim and asset
 *   index, the Transmission Index. A Jammer's cut of the manual path is tactical pressure only (the
 *   panels and the index wait for the path; the record is untouched). Heroes restore the path and
 *   send the index to the Council over it. Wenshou's Spine allocation works as in M40b.
 * - **The special recovery** (reading b): when a third distinct token would be spent the record
 *   refuses (`special-recovery`). The room then restores its encounter boundary with the record
 *   exactly as it was (two tokens, every unrelated incident), the time and the consumed resources
 *   kept; every hold and job stops, the objectives on the floor stand as at the start, completed
 *   hostile actions stay completed, the heroes return to the start and the room's clocks restart
 *   (lesson AV2). The refused action can be tried again and is refused again: nothing improves.
 * - ***Accounts for Every Victim*** (§15): dual authorization at the vault's two keys (the first
 *   accepts), the bounded clear, the victim index, three indestructible folios, Council custody and
 *   the rejoin, each a `branch-step`; declined at its point (`branch-skip`) from None or Accepted.
 * - **Damon's Last Transaction** (Encounter 6): Damon Kess is never a body (the Tomas rule): no
 *   Health, no attack, no shield, no escape. At his console he works three warned actions on the
 *   suite's controls: the index deletion (the Transmission Index, or a repeat once it is spent),
 *   the asset-key transfer (the Custody Incident Ledger's `damon-key-transfer`) and the sealing
 *   (`suite-seal`, efficiency only: the suite then takes longer to open). A hero who secures a
 *   control stops the action there for good. With his protection defeated and every control
 *   secured or spent, a hero opens the suite lawfully and performs the non-QTE custody
 *   (assessment, rights notification, restraint: `capture` of Damon); the Council leads him out.
 */
import { fx } from '../math/fixed';
import { type Fighter, MoveState, type World } from '../world/types';
import type { FloorPointDef, PeaceRoomDef } from '../combat/types';
import { ARENAS, livingHeroes } from '../enemies/data';
import { PK_BRANCHES, PK_TOKENS, pkBranchDone } from '../objectives/intervention';
import {
  DamonMode,
  M40Event,
  type M40State,
  type M40cState,
  PkHold,
  PkJob,
  type PkJobRec,
  PkSecured,
  idlePkHold,
  m40Log,
  writePk,
} from './m40state';

/** M40c candidates (frames at 60 Hz, px). Combat Lab numbers; M40f may move them to data. */
export const PK8C = {
  /** Hero holds. */
  secure: 90,
  transfer: 120,
  isolate: 60,
  fallback: 150,
  path: 72,
  preserve: 120,
  key: 60,
  vaultDecline: 30,
  vaultIndex: 120,
  folio: 60,
  vaultCustody: 90,
  control: 60,
  suite: 120,
  /** A sealed suite takes this long to open lawfully (the sealing's efficiency cost). */
  sealed: 240,
  /** Assessment, rights notification and restraint, one third each. */
  custody: 180,
  /** After a stopped archive action or deletion, its site waits this long. */
  retry: 300,
  /** The Jammer's next cut of the manual path waits this long. */
  cutRetry: 480,
  /** After Damon is stopped short of finishing, he tries again (another control) after this. */
  damonRetry: 360,
  /** The first job or action waits this long into the room (and after a recovery). */
  firstJob: 240,
  /** Damon's escorted pace (px per frame). */
  escortWalk: 1.6,
  /** A hero this close (x) to the vault's exit rejoins the route. */
  rejoinReach: 160,
  /** A worker stands this far in front of a back-wall object (px). */
  front: 70,
} as const;

/** The archive token indices (intervention.yaml). */
const PHYSICAL = PK_TOKENS.indexOf('archive.physical-record');
const BACKUP = PK_TOKENS.indexOf('archive.backup-set');
const INDEX = PK_TOKENS.indexOf('archive.transmission-index');
/** *Accounts for Every Victim*'s branch index. */
export const PK_ACCOUNTS = PK_BRANCHES.indexOf('branch.stage8.accounts-for-every-victim');

/** The roles that work each M40c job (the record's authority narrows it further). */
export const PK_ARCHIVE_ROLES: readonly (readonly string[])[] = [['formguard'], ['sysjammer']];
export const PK_DELETE_ROLES: readonly string[] = ['sysjammer'];

/** Half widths of the M40c back-wall pieces (their drawn width, px). */
const GROUP_HALF_W = 105;
const NODE_HALF_W = 96;
const PANEL_HALF_W = 64;
const TERMINAL_HALF_W = 70;
const KEY_HALF_W = 57;
const FOLIO_HALF_W = 57;
const CONTROL_HALF_W = 90;
const CONSOLE_HALF_W = 90;
const SUITE_DOOR_HALF_W = 120;
/** Damon's footprint at his console (half width, half depth). */
export const PK_DAMON_HALF_W = 60;
export const PK_DAMON_HALF_D = 16;

// --- setup -------------------------------------------------------------------------------------

/** Does the room have an M40c part? */
export function usesM40c(v: PeaceRoomDef): boolean {
  return !!(v.archive || v.spine || v.accounts || v.damon);
}

/** The floor at the encounter boundary; `start` is when the room's clock begins. */
export function newM40c(v: PeaceRoomDef, start: number, frame: number): M40cState | null {
  if (!usesM40c(v)) return null;
  const at = (n: number) => start + Math.max(n, PK8C.firstJob);
  return {
    archive: v.archive
      ? {
          secured: v.archive.groups.map(() => false),
          hit: v.archive.groups.map(() => false),
          done: v.archive.actions.map(() => false),
          actionAt: v.archive.actions.map((a) => at(a.start)),
          transferred: false,
        }
      : null,
    spine: v.spine
      ? {
          isolated: v.spine.nodes.map(() => false),
          hit: v.spine.nodes.map(() => false),
          done: v.spine.deletions.map(() => false),
          deleteAt: v.spine.deletions.map((d) => at(d.start)),
          path: true,
          cutAt: v.spine.cut ? at(v.spine.cut.start) : 0,
          preserved: false,
          indexHit: false,
        }
      : null,
    accounts: v.accounts
      ? {
          keys: v.accounts.keys.map(() => false),
          index: false,
          folios: v.accounts.folios.map(() => false),
        }
      : null,
    damon: v.damon
      ? {
          x: fx(v.damon.x),
          z: fx(v.damon.z),
          mode: DamonMode.Suite,
          facing: 1,
          since: frame,
          act: -1,
          progress: 0,
          actAt: v.damon.actions.map((a) => at(a.start)),
          done: v.damon.actions.map(() => false),
          secured: v.damon.controls.map(() => false),
          custody: 0,
          point: 0,
        }
      : null,
    recoveries: 0,
  };
}

// --- the record --------------------------------------------------------------------------------

/**
 * A completed hostile action against an archive token. Returns false when the record refused a
 * third distinct token: the room has then gone back to its encounter boundary (reading b).
 */
function spend(world: World, s: M40State, v: PeaceRoomDef, token: number, role: string): boolean {
  const was = s.record.tokens[token] === true;
  const no = writePk(world, { kind: 'token-spend', token }, role);
  if (no === 'special-recovery') {
    pkRecover(world, s, v, token);
    return false;
  }
  if (no === null) m40Log(world, was ? M40Event.Repeat : M40Event.Spent, token);
  return true;
}

/**
 * The special recovery (review 34 reading b, lesson AV2): the record stays exactly as it is (the
 * one that refused); every job and hold stops; the floor's objectives stand as at the encounter
 * boundary, completed hostile actions stay completed; the heroes go back to the room's start and
 * every timer of the room starts again. Time, Health, items and defeated hostiles are kept.
 */
export function pkRecover(world: World, s: M40State, v: PeaceRoomDef, token: number): void {
  const old = s.c!;
  const fresh = newM40c(v, world.frame, world.frame)!;
  if (old.archive && fresh.archive) {
    fresh.archive.hit = [...old.archive.hit];
    fresh.archive.done = [...old.archive.done];
  }
  if (old.spine && fresh.spine) {
    fresh.spine.hit = [...old.spine.hit];
    fresh.spine.done = [...old.spine.done];
    fresh.spine.indexHit = old.spine.indexHit;
  }
  if (old.accounts && fresh.accounts) fresh.accounts = old.accounts;
  if (old.damon && fresh.damon) fresh.damon.done = [...old.damon.done];
  fresh.recoveries = old.recoveries + 1;
  s.c = fresh;
  s.jobs = [];
  s.hold = s.hold.map(() => idlePkHold());
  s.pressureAt = world.frame + PK8C.firstJob;
  const arena = world.encounter ? ARENAS[world.encounter.arena] : undefined;
  const start = fx(arena?.heroX ?? 500);
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    if (f.state === MoveState.Channel) {
      f.state = MoveState.Idle;
      f.stateFrame = 0;
    }
    f.x = start + fx(f.slot * 120);
    f.vx = 0;
    f.vz = 0;
  }
  m40Log(world, M40Event.Recovered, token);
}

// --- holds -------------------------------------------------------------------------------------

type Near = (f: Fighter, p: FloorPointDef) => boolean;

/** The M40c hold Interact starts here, its target and the x it faces (or null). */
export function m40cHoldHere(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  f: Fighter,
  near: Near,
): { kind: number; target: number; x: number } | null {
  const c = s.c;
  if (!c) return null;
  const hold = (kind: number, target: number, p: FloorPointDef) =>
    holdValid(world, s, v, kind, target) && near(f, p) ? { kind, target, x: fx(p.x) } : null;
  const first = (list: (ReturnType<typeof hold> | undefined)[]) => list.find((h) => !!h) ?? null;
  if (v.archive)
    return first([
      ...v.archive.groups.map((p, k) => hold(PkHold.Secure, k, p)),
      hold(PkHold.Transfer, 0, v.archive.custody),
    ]);
  if (v.spine)
    return first([
      hold(PkHold.Path, 0, v.spine.path),
      ...v.spine.nodes.map((p, k) => hold(PkHold.Isolate, k, p)),
      ...v.spine.nodes.map((p, k) => hold(PkHold.Fallback, k, p.fallback)),
      hold(PkHold.Preserve, 0, v.spine.index),
    ]);
  if (v.accounts)
    return first([
      ...v.accounts.keys.map((p, k) => hold(PkHold.Key, k, p)),
      hold(PkHold.VaultDecline, 0, v.accounts.skip),
      hold(PkHold.VaultIndex, 0, v.accounts.index),
      ...v.accounts.folios.map((p, k) => hold(PkHold.Folio, k, p)),
      hold(PkHold.VaultCustody, 0, v.accounts.custody),
    ]);
  if (v.damon && c.damon) {
    const d = v.damon;
    const at = { x: Math.round(c.damon.x / 256), z: Math.round(c.damon.z / 256) + PK8C.front };
    return first([
      ...d.controls.map((p, k) => hold(PkHold.Control, k, p)),
      hold(PkHold.Suite, 0, d.door),
      hold(PkHold.Custody, 0, at),
    ]);
  }
  return null;
}

/** The frames an M40c hold needs (0: not an M40c hold). */
export function m40cNeed(s: M40State | undefined, kind: number): number {
  switch (kind) {
    case PkHold.Secure:
      return PK8C.secure;
    case PkHold.Transfer:
      return PK8C.transfer;
    case PkHold.Isolate:
      return PK8C.isolate;
    case PkHold.Fallback:
      return PK8C.fallback;
    case PkHold.Path:
      return PK8C.path;
    case PkHold.Preserve:
      return PK8C.preserve;
    case PkHold.Key:
      return PK8C.key;
    case PkHold.VaultDecline:
      return PK8C.vaultDecline;
    case PkHold.VaultIndex:
      return PK8C.vaultIndex;
    case PkHold.Folio:
      return PK8C.folio;
    case PkHold.VaultCustody:
      return PK8C.vaultCustody;
    case PkHold.Control:
      return PK8C.control;
    case PkHold.Suite:
      return s?.record.sealed ? PK8C.sealed : PK8C.suite;
    case PkHold.Custody:
      return PK8C.custody;
    default:
      return 0;
  }
}

/** Hero-performed protected interactions Recovery Relay may shorten (never the decline). */
export const PK_RELAYED_C: readonly number[] = [
  PkHold.Secure,
  PkHold.Transfer,
  PkHold.Isolate,
  PkHold.Fallback,
  PkHold.Path,
  PkHold.Preserve,
  PkHold.Key,
  PkHold.VaultIndex,
  PkHold.Folio,
  PkHold.VaultCustody,
  PkHold.Control,
  PkHold.Suite,
  PkHold.Custody,
];

/** A Compact member still in the fight (the caller's rule, M40b `standing`). */
export type PkStanding = (world: World, f: Fighter) => boolean;
let fighting: PkStanding = () => false;
/** m40.ts hands over its rule for "still in the fight" once (no import cycle). */
export function setM40cStanding(rule: PkStanding): void {
  fighting = rule;
}
const anyStanding = (world: World) => world.bodies.some((b) => fighting(world, b));

/** Is an M40c hold's target still waiting for it? */
export function m40cHoldValid(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  kind: number,
  t: number,
): boolean {
  return holdValid(world, s, v, kind, t);
}

function holdValid(world: World, s: M40State, v: PeaceRoomDef, kind: number, t: number): boolean {
  const c = s.c;
  if (!c) return false;
  const a = c.archive;
  const p = c.spine;
  const acc = c.accounts;
  const d = c.damon;
  const b = s.record.branches[PK_ACCOUNTS];
  const open = !!b && !b.skipped && !pkBranchDone(s.record, PK_ACCOUNTS);
  switch (kind) {
    case PkHold.Secure:
      return !!a && !a.transferred && a.secured[t] === false;
    case PkHold.Transfer:
      return !!a && !a.transferred && a.secured.every(Boolean);
    case PkHold.Isolate:
      return !!p && p.path && p.isolated[t] === false;
    case PkHold.Fallback:
      return !!p && p.isolated[t] === false;
    case PkHold.Path:
      return !!p && !p.path;
    case PkHold.Preserve:
      return !!p && p.path && !p.preserved;
    case PkHold.Key:
      return !!acc && open && b!.step <= 1 && acc.keys[t] === false;
    case PkHold.VaultDecline:
      return !!acc && open && b!.step <= 1;
    case PkHold.VaultIndex:
      return !!acc && open && b!.step === 3 && !acc.index;
    case PkHold.Folio:
      return !!acc && open && b!.step === 4 && acc.folios[t] === false;
    case PkHold.VaultCustody:
      return !!acc && open && b!.step === 5;
    case PkHold.Control:
      return !!d && d.mode === DamonMode.Suite && d.secured[t] === false && d.done[t] === false;
    case PkHold.Suite:
      return (
        !!d &&
        d.mode === DamonMode.Suite &&
        !anyStanding(world) &&
        d.secured.every((x, i) => x || d.done[i])
      );
    case PkHold.Custody:
      return !!d && d.mode === DamonMode.Raised && !s.record.captured[0];
    default:
      return !!v;
  }
}

/** A completed M40c hold. */
export function m40cComplete(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  kind: number,
  t: number,
): void {
  const c = s.c!;
  const step = (source: string) => {
    if (writePk(world, { kind: 'branch-step', branch: PK_ACCOUNTS }, source) !== null) return false;
    m40Log(world, M40Event.Accounts, s.record.branches[PK_ACCOUNTS]!.step);
    return true;
  };
  switch (kind) {
    case PkHold.Secure:
      c.archive!.secured[t] = true;
      m40Log(world, M40Event.Secured, PkSecured.Group, t);
      return;
    case PkHold.Transfer:
      c.archive!.transferred = true;
      m40Log(world, M40Event.Secured, PkSecured.Transfer, 0);
      return;
    case PkHold.Isolate:
    case PkHold.Fallback:
      c.spine!.isolated[t] = true;
      m40Log(world, M40Event.Secured, PkSecured.Node, t);
      return;
    case PkHold.Path:
      c.spine!.path = true;
      c.spine!.cutAt = world.frame + PK8C.cutRetry;
      m40Log(world, M40Event.Path, 0, 1);
      return;
    case PkHold.Preserve:
      c.spine!.preserved = true;
      m40Log(world, M40Event.Secured, PkSecured.Index, 0);
      return;
    case PkHold.Key: {
      const acc = c.accounts!;
      // The first key accepts the branch (Accepted); both keys are the dual authorization.
      if (s.record.branches[PK_ACCOUNTS]!.step === 0 && !step('hero')) return;
      acc.keys[t] = true;
      m40Log(world, M40Event.Secured, PkSecured.Key, t);
      if (acc.keys.every(Boolean)) step('hero');
      return;
    }
    case PkHold.VaultDecline:
      if (writePk(world, { kind: 'branch-skip', branch: PK_ACCOUNTS }, 'hero') === null)
        m40Log(world, M40Event.Accounts, -1);
      return;
    case PkHold.VaultIndex:
      if (step('hero')) c.accounts!.index = true;
      return;
    case PkHold.Folio: {
      const acc = c.accounts!;
      acc.folios[t] = true;
      m40Log(world, M40Event.Secured, PkSecured.Folio, t);
      if (acc.folios.every(Boolean)) step('hero');
      return;
    }
    case PkHold.VaultCustody:
      step('hero');
      return;
    case PkHold.Control: {
      const d = c.damon!;
      d.secured[t] = true;
      if (d.act === t) {
        // Stopped short of finishing: nothing is written; he tries another control later.
        d.act = -1;
        d.progress = 0;
        for (let i = 0; i < d.actAt.length; i += 1)
          d.actAt[i] = Math.max(d.actAt[i]!, world.frame + PK8C.damonRetry);
        m40Log(world, M40Event.Damon, t, 2);
      } else m40Log(world, M40Event.Secured, PkSecured.Control, t);
      return;
    }
    case PkHold.Suite: {
      const d = c.damon!;
      d.mode = DamonMode.Raised;
      d.since = world.frame;
      d.act = -1;
      m40Log(world, M40Event.Suite, 0);
      return;
    }
    case PkHold.Custody: {
      const d = c.damon!;
      if (writePk(world, { kind: 'capture', leader: 0 }, 'hero') !== null) return;
      d.custody = 3;
      d.mode = DamonMode.Escorted;
      d.since = world.frame;
      m40Log(world, M40Event.Suite, 3);
      return;
    }
    default:
      return;
  }
}

// --- the Compact force's M40c jobs ------------------------------------------------------------

/** The M40c pressure jobs (each counts in the solo and co-op budget, Wenshou can hold them). */
export const PK_PRESSURE_C: readonly number[] = [PkJob.Archive, PkJob.Delete, PkJob.Cut];

/** The frames a job's marked tell takes before Evacuation Guidance (0: not an M40c job). */
export function m40cTell(v: PeaceRoomDef, j: PkJobRec): number {
  if (j.kind === PkJob.Archive) return v.archive?.actions[j.target]?.tell ?? 1;
  if (j.kind === PkJob.Delete) return v.spine?.deletions[j.target]?.tell ?? 1;
  if (j.kind === PkJob.Cut) return v.spine?.cut?.tell ?? 1;
  return 0;
}

/** Is an M40c job's target still open? */
export function m40cJobValid(s: M40State, v: PeaceRoomDef, j: PkJobRec): boolean {
  const c = s.c;
  if (!c) return false;
  if (j.kind === PkJob.Archive) {
    const a = c.archive;
    const def = v.archive?.actions[j.target];
    return !!a && !!def && !a.done[j.target] && !a.secured[def.group] && !a.transferred;
  }
  const p = c.spine;
  if (!p || !v.spine) return false;
  if (j.kind === PkJob.Cut) return p.path;
  const d = v.spine.deletions[j.target];
  if (!d || p.done[j.target]) return false;
  return d.kind === 0 ? !p.isolated[d.node] : !p.preserved;
}

/** Where an M40c job's actor works it: in front of the object (it is solid to the wall). */
export function m40cSpot(v: PeaceRoomDef, j: PkJobRec): FloorPointDef | null {
  if (j.kind === PkJob.Archive) {
    const a = v.archive!.actions[j.target]!;
    return v.archive!.groups[a.group]!;
  }
  if (j.kind === PkJob.Cut) return v.spine!.path;
  if (j.kind === PkJob.Delete) {
    const d = v.spine!.deletions[j.target]!;
    return d.kind === 0 ? v.spine!.nodes[d.node]! : v.spine!.index;
  }
  return null;
}

/** A stopped M40c job: its site waits before the next attempt. */
export function m40cJobStopped(world: World, s: M40State, j: PkJobRec): void {
  const c = s.c;
  if (j.kind === PkJob.Archive && c?.archive)
    c.archive.actionAt[j.target] = world.frame + PK8C.retry;
  else if (j.kind === PkJob.Delete && c?.spine)
    c.spine.deleteAt[j.target] = world.frame + PK8C.retry;
  else if (j.kind === PkJob.Cut && c?.spine) c.spine.cutAt = world.frame + PK8C.cutRetry;
}

/** A completed M40c job (its tell ran out with nobody stopping it). */
export function m40cJobDone(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  j: PkJobRec,
  role: string,
): void {
  const c = s.c!;
  if (j.kind === PkJob.Archive) {
    const a = c.archive!;
    const def = v.archive!.actions[j.target]!;
    a.actionAt[j.target] = world.frame + PK8C.retry;
    if (!spend(world, s, v, PHYSICAL, role)) return;
    a.done[j.target] = true;
    a.hit[def.group] = true;
    return;
  }
  const p = c.spine!;
  if (j.kind === PkJob.Cut) {
    p.path = false;
    p.cutAt = world.frame + PK8C.cutRetry;
    m40Log(world, M40Event.Path, 0, 0);
    return;
  }
  const d = v.spine!.deletions[j.target]!;
  p.deleteAt[j.target] = world.frame + PK8C.retry;
  if (!spend(world, s, v, d.kind === 0 ? BACKUP : INDEX, role)) return;
  p.done[j.target] = true;
  if (d.kind === 0) p.hit[d.node] = true;
  else p.indexHit = true;
}

/**
 * Offers the next M40c pressure job, if any site is open (the caller checked the budget and the
 * spacing). True when one was offered.
 */
export function m40cOffer(
  world: World,
  s: M40State,
  v: PeaceRoomDef,
  pick: (roles: readonly string[], x: number, z: number) => Fighter | undefined,
  add: (f: Fighter, kind: number, target: number) => void,
  inView: (x: number) => boolean,
): boolean {
  const c = s.c;
  if (!c) return false;
  const busy = (kind: number, t: number) => s.jobs.some((j) => j.kind === kind && j.target === t);
  const offer = (kind: number, t: number, p: FloorPointDef, roles: readonly string[]): boolean => {
    if (busy(kind, t) || !inView(fx(p.x))) return false;
    if (!m40cJobValid(s, v, { kind, target: t } as PkJobRec)) return false;
    const f = pick(roles, p.x, p.z);
    if (!f) return false;
    add(f, kind, t);
    return true;
  };
  if (v.archive && c.archive) {
    const a = c.archive;
    for (let i = 0; i < v.archive.actions.length; i += 1) {
      const def = v.archive.actions[i]!;
      if (world.frame < a.actionAt[i]!) continue;
      const roles = PK_ARCHIVE_ROLES[def.kind]!;
      if (offer(PkJob.Archive, i, v.archive.groups[def.group]!, roles)) return true;
    }
  }
  if (v.spine && c.spine) {
    const p = c.spine;
    for (let i = 0; i < v.spine.deletions.length; i += 1) {
      if (world.frame < p.deleteAt[i]!) continue;
      const spot = m40cSpot(v, { kind: PkJob.Delete, target: i } as PkJobRec)!;
      if (offer(PkJob.Delete, i, spot, PK_DELETE_ROLES)) return true;
    }
    if (v.spine.cut && world.frame >= p.cutAt && offer(PkJob.Cut, 0, v.spine.path, PK_DELETE_ROLES))
      return true;
  }
  return false;
}

// --- the frame: the vault's clear and rejoin, Damon -------------------------------------------

/** One frame of the M40c parts (after M40b's holds and jobs). */
export function stepM40c(world: World, s: M40State, v: PeaceRoomDef, paused: boolean): void {
  const c = s.c;
  if (!c) return;
  if (v.accounts && c.accounts) stepAccounts(world, s, v);
  if (v.damon && c.damon) stepDamon(world, s, v, paused);
}

function stepAccounts(world: World, s: M40State, v: PeaceRoomDef): void {
  const b = s.record.branches[PK_ACCOUNTS]!;
  if (b.skipped || pkBranchDone(s.record, PK_ACCOUNTS)) return;
  const enc = world.encounter;
  const arena = enc ? ARENAS[enc.arena] : undefined;
  // The bounded clear: every wave in and no Compact member standing.
  if (b.step === 2 && enc && arena && enc.wave >= arena.waves.length - 1) {
    if (
      !anyStanding(world) &&
      writePk(world, { kind: 'branch-step', branch: PK_ACCOUNTS }, 'canon') === null
    )
      m40Log(world, M40Event.Accounts, s.record.branches[PK_ACCOUNTS]!.step);
    return;
  }
  const exit = v.accounts!.exit;
  if (
    b.step === 6 &&
    livingHeroes(world).some((h) => Math.abs(h.x - fx(exit.x)) <= fx(PK8C.rejoinReach)) &&
    writePk(world, { kind: 'branch-step', branch: PK_ACCOUNTS }, 'hero') === null
  )
    m40Log(world, M40Event.Accounts, s.record.branches[PK_ACCOUNTS]!.step);
}

function stepDamon(world: World, s: M40State, v: PeaceRoomDef, paused: boolean): void {
  const d = s.c!.damon!;
  const def = v.damon!;
  if (d.mode === DamonMode.Escorted) {
    const sp = Math.trunc(fx(PK8C.escortWalk));
    const tx = fx(def.exit.x);
    const tz = fx(def.exit.z);
    const dx = Math.max(-sp, Math.min(sp, tx - d.x));
    const dz = Math.max(-sp, Math.min(sp, tz - d.z));
    d.x += dx;
    d.z += dz;
    if (dx !== 0) d.facing = dx > 0 ? 1 : -1;
    if (d.x === tx && d.z === tz) {
      d.mode = DamonMode.Out;
      d.since = world.frame;
      m40Log(world, M40Event.Suite, 4);
    }
    return;
  }
  if (d.mode !== DamonMode.Suite) return;
  const enc = world.encounter;
  if (!enc || enc.wave < 0 || paused) return;
  if (d.act < 0) {
    const i = d.done.findIndex((x, k) => !x && !d.secured[k] && world.frame >= d.actAt[k]!);
    if (i < 0) return;
    d.act = i;
    d.progress = 0;
    d.since = world.frame;
    m40Log(world, M40Event.Damon, i, 0);
    return;
  }
  d.progress += 1;
  if (d.progress < def.actions[d.act]!.tell) return;
  const i = d.act;
  d.act = -1;
  d.progress = 0;
  d.actAt[i] = world.frame + PK8C.damonRetry;
  if (i === 0) {
    // The index deletion: the Transmission Index if unspent, otherwise a repeat (efficiency).
    if (!spend(world, s, v, INDEX, 'damon')) return;
  } else if (i === 1) writePk(world, { kind: 'custody-entry', entry: 0 }, 'damon');
  else writePk(world, { kind: 'suite-seal' }, 'damon');
  d.done[i] = true;
  m40Log(world, M40Event.Damon, i, 1);
}

/** Damon's warned action now: its index and share done (0 to 1000), or null. */
export function pkDamonAction(world: World): { act: number; share: number } | null {
  const d = world.m40?.c?.damon;
  const def = world.m40 && world.encounter ? ARENAS[world.encounter.arena]?.peace?.damon : null;
  if (!d || !def || d.act < 0) return null;
  const tell = def.actions[d.act]!.tell;
  return { act: d.act, share: Math.min(1000, Math.trunc((d.progress * 1000) / tell)) };
}

/** The room's M40c result waits: the records handed over, the spine held, the vault, Damon out. */
export function m40cHoldsResult(s: M40State, v: PeaceRoomDef): boolean {
  const c = s.c;
  if (!c) return false;
  if (c.archive && !c.archive.transferred) return true;
  if (c.spine && !(c.spine.isolated.every(Boolean) && c.spine.preserved)) return true;
  if (v.accounts) {
    const b = s.record.branches[PK_ACCOUNTS]!;
    if (!b.skipped && !pkBranchDone(s.record, PK_ACCOUNTS)) return true;
  }
  if (c.damon && c.damon.mode !== DamonMode.Out) return true;
  return false;
}

// --- collision ---------------------------------------------------------------------------------

/** The M40c back-wall pieces (x, z of the floor point, half width), px. */
export function m40cSolids(v: PeaceRoomDef): [number, number, number][] {
  const out: [number, number, number][] = [];
  const add = (list: readonly FloorPointDef[], hw: number) => {
    for (const p of list) out.push([p.x, p.z, hw]);
  };
  if (v.archive) {
    add(v.archive.groups, GROUP_HALF_W);
    add([v.archive.custody], CONSOLE_HALF_W);
  }
  if (v.spine) {
    add(v.spine.nodes, NODE_HALF_W);
    add([v.spine.path], PANEL_HALF_W);
    add([v.spine.index], TERMINAL_HALF_W);
  }
  if (v.accounts) {
    add(v.accounts.keys, KEY_HALF_W);
    add([v.accounts.index], TERMINAL_HALF_W);
    add(v.accounts.folios, FOLIO_HALF_W);
    add([v.accounts.custody], CONSOLE_HALF_W);
  }
  if (v.damon) {
    add(v.damon.controls, CONTROL_HALF_W);
    add([v.damon.door], SUITE_DOOR_HALF_W);
  }
  return out;
}

/** The token a log's Spent, Repeat or Recovered event names, by id (for captions). */
export function pkTokenId(i: number): string {
  return PK_TOKENS[i] ?? '';
}
