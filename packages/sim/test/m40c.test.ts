/**
 * M40c *Fight for Peace*: the archive, the Data Spine, Damon and the custody ledger (plan
 * docs/superpowers/plans/2026-12-29-m40c-stage8-archive-damon-and-custody.md; spec §7, §15, §17,
 * §18; review 34 checks 4, 5 and 9, reading b): every archive condition from real hostile actions
 * (relocation, inventory corruption, backup and index deletion, Damon's index deletion), the
 * repeat incident, the special recovery (the record unchanged, time and resources kept, the room's
 * clocks restarted, no better second attempt), the manual path as tactical pressure only,
 * *Accounts for Every Victim*, Damon's three actions interrupted and completed, the Custody
 * Incident Ledger rising above zero in a real room (lesson AX7), Damon's lawful custody, solid
 * back-wall pieces (lesson AZ3), determinism and the snapshot. Hostiles not under test are parked
 * every frame (lesson AV4).
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit, DirBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { enter } from '../src/combat/reactions';
import {
  PK_TOKENS,
  PkArchive,
  pkArchiveCondition,
  pkBranchDone,
} from '../src/objectives/intervention';
import { DamonMode, M40Event, PkHold, PkJob, encodePkRecord } from '../src/shared/m40state';
import { m40Hint, pkRole } from '../src/shared/m40';
import { PK8C, PK_ACCOUNTS, pkDamonAction } from '../src/shared/m40c';
import { ByteWriter } from '../src/state/encode';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';
import { Result } from '../src/enemies/encounter';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const M40C = [
  'lab-m40-archive',
  'lab-m40-spine',
  'lab-m40-recovery',
  'lab-m40-accounts',
  'lab-m40-damon',
  'lab-m40-damon-quick',
];
const T = (id: string) => PK_TOKENS.indexOf(id);
const PHYSICAL = T('archive.physical-record');
const BACKUP = T('archive.backup-set');
const INDEX = T('archive.transmission-index');

const players = new WeakMap<World, number>();
const parked = new WeakMap<World, readonly string[]>();
const hooks = new WeakMap<World, () => void>();
function lab(arena: string, heroes = ['mountain']): World {
  const w = createWorld(40, {
    arena,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
  });
  players.set(w, heroes.length);
  for (let i = 0; i < 400 && (w.encounter?.wave ?? 0) < 0; i += 1) frame(w, IDLE);
  return w;
}
function frame(w: World, i: FrameInput): void {
  const keep = parked.get(w);
  if (keep) away(w, keep);
  hooks.get(w)?.();
  step(
    w,
    Array.from({ length: players.get(w) ?? 1 }, (_, k) => (k === 0 ? i : IDLE)),
  );
}
function idle(w: World, n: number): void {
  for (let i = 0; i < n; i += 1) frame(w, IDLE);
}
function until(w: World, done: () => boolean, max: number, i: FrameInput = IDLE): void {
  for (let k = 0; k < max && !done(); k += 1) frame(w, i);
  expect(done()).toBe(true);
}
function put(w: World, slot: number, x: number, z: number): void {
  const h = heroOf(w, slot)!;
  h.x = fx(x);
  h.z = fx(z);
  h.vx = 0;
  h.vz = 0;
}
/** Keeps every hostile but the listed roles far out of the room, every frame (lesson AV4). */
function park(w: World, keep: readonly string[] = []): void {
  parked.set(w, keep);
  away(w, keep);
}
function away(w: World, keep: readonly string[]): void {
  for (const b of w.bodies)
    if (b.team === 'enemy' && !keep.includes(pkRole(b))) {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
/** Every hostile down, every frame (later waves included). */
function clearAll(w: World): void {
  hooks.set(w, () => {
    for (const f of w.bodies) if (f.team === 'enemy') f.health = 0;
  });
}
/** One hold: the press, then Interact held for `n` frames. */
function hold(w: World, n: number): void {
  frame(w, PRESS);
  for (let i = 0; i < n; i += 1) frame(w, HOLD);
  frame(w, IDLE);
}
/** Stands in front of a back-wall object (it is solid from the wall to its face). */
function at(w: World, p: { x: number; z: number }): void {
  put(w, 0, p.x, p.z + 40);
}
const room = (id: string) => ARENAS.find((a) => a.id === id)!.peace!;
const rec = (w: World) => w.m40!.record;
const recordBytes = (w: World) => {
  const b = new ByteWriter();
  encodePkRecord(b, w.m40!.record);
  return [...b.bytes()];
};
const archive = (w: World) => w.m40!.c!.archive!;
const spine = (w: World) => w.m40!.c!.spine!;
const damon = (w: World) => w.m40!.c!.damon!;
const accounts = () => PK_ACCOUNTS;

describe('M40c data and setup', () => {
  test('the rules version and the M40c rooms, loaded after the M40b rooms', () => {
    expect(RULES_VERSION).toBe('m41b');
    const ids = ARENAS.map((a) => a.id);
    const at = ids.indexOf('lab-m40-archive');
    expect(ids.slice(at, at + 6)).toEqual(M40C);
    expect(ids.indexOf('lab-m40-archive')).toBe(ids.indexOf('lab-m40-conditions') + 1);
  });

  test('a room starts from its preset tokens; M40b rooms have no M40c part', () => {
    const w = lab('lab-m40-recovery');
    expect(rec(w).tokens[BACKUP]).toBe(true);
    expect(rec(w).tokens[INDEX]).toBe(true);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.EssentialSet);
    expect(lab('lab-m40-atrium').m40!.c).toBeNull();
  });

  test('records, folios and the index are never breakables or items (§7, §15)', () => {
    for (const id of M40C) {
      const a = ARENAS.find((x) => x.id === id)!;
      const v = a.peace!;
      const records = [
        ...(v.archive?.groups ?? []),
        ...(v.accounts?.folios ?? []),
        ...(v.accounts ? [v.accounts.index] : []),
        ...(v.spine ? [v.spine.index] : []),
      ];
      for (const r of records) {
        for (const b of a.scenery?.breakables ?? [])
          expect(Math.abs(b.x - r.x) >= 120 || Math.abs(b.z - r.z) >= 60).toBe(true);
        for (const it of a.scenery?.items ?? [])
          expect(Math.abs(it.x - r.x) >= 120 || Math.abs(it.z - r.z) >= 60).toBe(true);
      }
    }
  });
});

describe('Preserve the Physical Record', () => {
  test('three groups secured by hand, then Council custody; the result waits for it', () => {
    const w = lab('lab-m40-archive');
    park(w);
    const v = room('lab-m40-archive').archive!;
    at(w, v.groups[0]!);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Secure);
    at(w, v.custody);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    for (const g of v.groups) {
      at(w, g);
      hold(w, PK8C.secure);
    }
    expect(archive(w).secured).toEqual([true, true, true]);
    clearAll(w);
    idle(w, 60);
    expect(w.encounter!.result).toBe(Result.Running);
    at(w, v.custody);
    hold(w, PK8C.transfer);
    expect(archive(w).transferred).toBe(true);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Complete);
  });

  test('a relocation spends the Physical Record; a corruption then is a repeat (efficiency)', () => {
    const w = lab('lab-m40-archive');
    park(w, ['formguard', 'sysjammer']);
    put(w, 0, 700, 980);
    until(w, () => rec(w).tokens[PHYSICAL] === true, 3000);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Reconstructed);
    expect(archive(w).hit.filter(Boolean).length).toBe(1);
    expect(w.m40!.log.kind).toBe(M40Event.Spent);
    // Nothing off screen (§13): the next group comes into view.
    put(w, 0, 1700, 980);
    until(w, () => rec(w).repeats === 1, 3000);
    expect(w.m40!.log.kind).toBe(M40Event.Repeat);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Reconstructed);
    expect(rec(w).tokens.filter(Boolean).length).toBe(1);
  });

  test('a hit stops an action: nothing is written, the site retries later', () => {
    const w = lab('lab-m40-archive');
    park(w, ['formguard']);
    put(w, 0, 700, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Archive && j.working), 2400);
    const j = w.m40!.jobs.find((x) => x.kind === PkJob.Archive)!;
    const before = recordBytes(w);
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 2);
    expect(recordBytes(w)).toEqual(before);
    expect(archive(w).actionAt[j.target]).toBeGreaterThan(w.frame + PK8C.retry - 10);
  });

  test('a secured group is never worked again', () => {
    const w = lab('lab-m40-archive');
    park(w, ['formguard', 'sysjammer']);
    for (const g of room('lab-m40-archive').archive!.groups) {
      at(w, g);
      hold(w, PK8C.secure);
    }
    put(w, 0, 700, 980);
    idle(w, 1800);
    expect(w.m40!.jobs.some((j) => j.kind === PkJob.Archive)).toBe(false);
    expect(rec(w).tokens[PHYSICAL]).toBe(false);
  });
});

describe('Hold the Data Spine', () => {
  test('nodes isolated (panel or slower key switch), the path restored, the index sent', () => {
    const w = lab('lab-m40-spine');
    park(w);
    const v = room('lab-m40-spine').spine!;
    at(w, v.nodes[0]!);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Isolate);
    hold(w, PK8C.isolate);
    // The manual path down (a Jammer's cut): the panels and the index wait for it.
    spine(w).path = false;
    at(w, v.nodes[1]!);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    put(w, 0, v.nodes[1]!.fallback.x, v.nodes[1]!.fallback.z);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Fallback);
    hold(w, PK8C.isolate);
    expect(spine(w).isolated[1]).toBe(false);
    hold(w, PK8C.fallback);
    expect(spine(w).isolated[1]).toBe(true);
    at(w, v.index);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    at(w, v.path);
    hold(w, PK8C.path);
    expect(spine(w).path).toBe(true);
    at(w, v.nodes[2]!);
    hold(w, PK8C.isolate);
    clearAll(w);
    idle(w, 30);
    expect(w.encounter!.result).toBe(Result.Running);
    at(w, v.index);
    hold(w, PK8C.preserve);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Complete);
  });

  test('deletions: the Backup Set, then the Transmission Index (Essential Set), then repeats', () => {
    const w = lab('lab-m40-spine');
    park(w, ['sysjammer']);
    put(w, 0, 700, 980);
    // Keep the path up: a hero would restore it; here it is restored by hand each frame.
    hooks.set(w, () => {
      spine(w).path = true;
    });
    until(w, () => rec(w).tokens[BACKUP] === true, 4000);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Reconstructed);
    // The far node and the index come into view (nothing off screen, §13).
    put(w, 0, 3000, 980);
    until(w, () => rec(w).repeats === 1, 4000);
    expect(spine(w).hit[2]).toBe(true);
    put(w, 0, 3700, 980);
    until(w, () => rec(w).tokens[INDEX] === true, 4000);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.EssentialSet);
    expect(spine(w).indexHit).toBe(true);
  });

  test('the cut of the manual path is tactical pressure only: the record is unchanged', () => {
    const w = lab('lab-m40-spine');
    park(w, ['sysjammer']);
    put(w, 0, 1500, 980);
    // Every deletion site is closed, so only the cut is left to the Jammer.
    for (let k = 0; k < 3; k += 1) spine(w).isolated[k] = true;
    spine(w).preserved = true;
    // The Jammer is not engaged with the hero (he would fight first, then work).
    hooks.set(w, () => {
      for (const b of w.bodies) if (pkRole(b) === 'sysjammer') b.threat = 0;
      put(w, 0, 1500, 980);
    });
    const before = recordBytes(w);
    until(w, () => !spine(w).path, 3000);
    expect(w.m40!.log.kind).toBe(M40Event.Path);
    expect(recordBytes(w)).toEqual(before);
  });

  test("Wenshou's Objective Interference pauses a deletion (the Spine allocation)", () => {
    const w = lab('lab-m40-spine');
    park(w, ['sysjammer']);
    const station = ARENAS.find((a) => a.id === 'lab-m40-spine')!.peace!.wenshou!.station;
    // Wenshou is called once a deletion works (the Jammer busy, so he cannot suppress it).
    put(w, 0, 700, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Delete && j.working), 3000);
    put(w, 0, station.x, station.z);
    frame(w, PRESS);
    frame(w, IDLE);
    expect(w.m40!.hold[0]!.kind).toBe(PkHold.Choose);
    // Right once: Objective Interference (cover, interference, guidance, relay).
    frame(w, { ...IDLE, dirPressed: DirBit.right });
    frame(w, IDLE);
    frame(w, PRESS);
    frame(w, IDLE);
    expect(w.m40!.record.robot[2]!.effect).toBe(1);
    put(w, 0, 700, 980);
    until(w, () => w.m40!.jobs.some((j) => j.paused), 3000);
    const j = w.m40!.jobs.find((x) => x.paused)!;
    expect([PkJob.Delete, PkJob.Cut]).toContain(j.kind);
    const p = j.progress;
    idle(w, 60);
    expect(j.progress).toBe(p);
  });
});

describe('The special recovery (reading b)', () => {
  test('a third distinct token is refused: the boundary returns, the record does not change', () => {
    const w = lab('lab-m40-recovery');
    park(w, ['formguard']);
    const v = room('lab-m40-recovery').archive!;
    // A group secured before the refusal stands open again after it (the encounter boundary).
    at(w, v.groups[2]!);
    hold(w, PK8C.secure);
    expect(archive(w).secured[2]).toBe(true);
    const hero = heroOf(w, 0)!;
    put(w, 0, 900, 980);
    hero.health -= 50;
    const health = hero.health;
    const before = recordBytes(w);
    until(w, () => w.m40!.c!.recoveries === 1, 2400);
    expect(w.m40!.log.kind).toBe(M40Event.Recovered);
    expect(w.m40!.log.a).toBe(PHYSICAL);
    // The record is the one that refused: two tokens, no repeat, nothing else moved.
    expect(recordBytes(w)).toEqual(before);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.EssentialSet);
    // The floor's objectives at the boundary; the time and the hero's Health are kept.
    expect(archive(w).secured).toEqual([false, false, false]);
    expect(archive(w).done).toEqual([false, false]);
    expect(w.m40!.jobs).toEqual([]);
    expect(heroOf(w, 0)!.health).toBe(health);
    expect(heroOf(w, 0)!.x).toBe(fx(500));
    expect(w.frame).toBeGreaterThan(400);
    // Lesson AV2: the room's clocks restarted.
    for (const t of archive(w).actionAt) expect(t).toBeGreaterThanOrEqual(w.frame + 200);
  });

  test('the second attempt is refused the same way: no better record, no farming', () => {
    const w = lab('lab-m40-recovery');
    park(w, ['formguard', 'sysjammer']);
    put(w, 0, 900, 980);
    const before = recordBytes(w);
    until(w, () => w.m40!.c!.recoveries === 1, 2400);
    put(w, 0, 900, 980);
    until(w, () => w.m40!.c!.recoveries === 2, 2400);
    expect(recordBytes(w)).toEqual(before);
    expect(rec(w).repeats).toBe(0);
  });

  test('stopping the action in time keeps the room going: secure, custody, cleared', () => {
    const w = lab('lab-m40-recovery');
    park(w);
    const v = room('lab-m40-recovery').archive!;
    for (const g of v.groups) {
      at(w, g);
      hold(w, PK8C.secure);
    }
    at(w, v.custody);
    hold(w, PK8C.transfer);
    clearAll(w);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
    expect(w.m40!.c!.recoveries).toBe(0);
  });
});

describe('Accounts for Every Victim', () => {
  test('dual authorization, the clear, the index, three folios, custody, rejoined', () => {
    const w = lab('lab-m40-accounts');
    park(w);
    const v = room('lab-m40-accounts').accounts!;
    const b = () => rec(w).branches[accounts()]!;
    at(w, v.keys[0]!);
    hold(w, PK8C.key);
    expect(b().step).toBe(1);
    at(w, v.keys[1]!);
    hold(w, PK8C.key);
    expect(b().step).toBe(2);
    clearAll(w);
    until(w, () => b().step === 3, 1200);
    at(w, v.index);
    hold(w, PK8C.vaultIndex);
    expect(b().step).toBe(4);
    for (const f of v.folios) {
      at(w, f);
      hold(w, PK8C.folio);
    }
    expect(b().step).toBe(5);
    at(w, v.custody);
    hold(w, PK8C.vaultCustody);
    expect(b().step).toBe(6);
    put(w, 0, v.exit.x, v.exit.z);
    until(w, () => pkBranchDone(rec(w), accounts()), 10);
    until(w, () => w.encounter!.result === Result.Cleared, 600);
  });

  test('declined from Accepted: skipped, the result does not wait', () => {
    const w = lab('lab-m40-accounts');
    park(w);
    const v = room('lab-m40-accounts').accounts!;
    at(w, v.keys[0]!);
    hold(w, PK8C.key);
    put(w, 0, v.skip.x, v.skip.z);
    hold(w, PK8C.vaultDecline);
    expect(rec(w).branches[accounts()]!.skipped).toBe(true);
    clearAll(w);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
  });

  test('the folios are indestructible: no breakable and no item in the room', () => {
    const a = ARENAS.find((x) => x.id === 'lab-m40-accounts')!;
    expect(a.scenery?.breakables ?? []).toEqual([]);
    expect(a.scenery?.items ?? []).toEqual([]);
    const w = lab('lab-m40-accounts');
    for (const f of a.peace!.accounts!.folios)
      expect(w.items.some((i) => Math.abs(i.x - fx(f.x)) < fx(120))).toBe(false);
  });
});

describe("Damon's Last Transaction", () => {
  test('Damon is never a body: nobody can attack, grab or shield with him', () => {
    const w = lab('lab-m40-damon');
    expect(w.bodies.some((b) => pkRole(b) === '' && b.team === 'enemy')).toBe(false);
    expect(damon(w).mode).toBe(DamonMode.Suite);
  });

  test('all three actions complete: the index, the custody ledger above zero, the seal', () => {
    const w = lab('lab-m40-damon-quick');
    park(w);
    put(w, 0, 700, 980);
    until(w, () => damon(w).done.every(Boolean), 3000);
    expect(rec(w).tokens[INDEX]).toBe(true);
    // Lesson AX7: the Custody Incident Ledger rises above zero in a real room.
    expect(rec(w).custodyEntries.filter(Boolean).length).toBe(1);
    expect(rec(w).sealed).toBe(true);
    // A sealed suite takes longer to open.
    const v = room('lab-m40-damon-quick').damon!;
    clearAll(w);
    idle(w, 5);
    at(w, v.door);
    hold(w, PK8C.suite);
    expect(damon(w).mode).toBe(DamonMode.Suite);
    hold(w, PK8C.sealed);
    expect(damon(w).mode).toBe(DamonMode.Raised);
  });

  test('a secured control stops his action there: nothing written, never again', () => {
    const w = lab('lab-m40-damon');
    park(w);
    const v = room('lab-m40-damon').damon!;
    put(w, 0, 700, 980);
    until(w, () => pkDamonAction(w)?.act === 0, 1200);
    const before = recordBytes(w);
    at(w, v.controls[0]!);
    hold(w, PK8C.control);
    expect(damon(w).secured[0]).toBe(true);
    expect(damon(w).act).toBe(-1);
    expect(recordBytes(w)).toEqual(before);
    expect(w.m40!.log.kind).toBe(M40Event.Damon);
    expect(w.m40!.log.b).toBe(2);
    idle(w, 1500);
    expect(damon(w).done[0]).toBe(false);
    expect(rec(w).tokens[INDEX]).toBe(false);
  });

  test('his index deletion against a spent Transmission Index is a repeat (efficiency only)', () => {
    const w = lab('lab-m40-damon-quick');
    park(w);
    w.m40!.record.tokens[INDEX] = true;
    put(w, 0, 700, 980);
    until(w, () => damon(w).done[0] === true, 1200);
    expect(rec(w).repeats).toBe(1);
    expect(pkArchiveCondition(rec(w))).toBe(PkArchive.Reconstructed);
  });

  test('protection defeated, controls secured, the suite opened, live custody, led out', () => {
    const w = lab('lab-m40-damon');
    park(w);
    const v = room('lab-m40-damon').damon!;
    for (const c of v.controls) {
      at(w, c);
      hold(w, PK8C.control);
    }
    expect(damon(w).secured).toEqual([true, true, true]);
    // The suite stays shut while his protection stands.
    parked.delete(w);
    at(w, v.door);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    clearAll(w);
    idle(w, 5);
    at(w, v.door);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Suite);
    hold(w, PK8C.suite);
    expect(damon(w).mode).toBe(DamonMode.Raised);
    put(w, 0, v.x, v.z + PK8C.front);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Custody);
    hold(w, PK8C.custody);
    expect(rec(w).captured[0]).toBe(true);
    expect(damon(w).mode).toBe(DamonMode.Escorted);
    expect(w.encounter!.result).toBe(Result.Running);
    until(w, () => damon(w).mode === DamonMode.Out, 2400);
    until(w, () => w.encounter!.result === Result.Cleared, 600);
    expect(rec(w).custodyEntries.some(Boolean)).toBe(false);
    expect(rec(w).sealed).toBe(false);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(M40C)('%s: two runs match and the snapshot round-trips', (id) => {
    const run = () => {
      const w = lab(id, ['mountain', 'river']);
      put(w, 0, 1250, 800);
      idle(w, 900);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    idle(a, 120);
    players.set(c, 2);
    idle(c, 120);
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});

describe('back-wall pieces are solid (lesson AZ3)', () => {
  const cases: [string, number, number][] = [];
  const add = (id: string, list: readonly { x: number; z: number }[]) => {
    for (const p of list) cases.push([id, p.x, p.z]);
  };
  const a = room('lab-m40-archive').archive!;
  add('lab-m40-archive', [...a.groups, a.custody]);
  const s = room('lab-m40-spine').spine!;
  add('lab-m40-spine', [...s.nodes, s.path, s.index]);
  const v = room('lab-m40-accounts').accounts!;
  add('lab-m40-accounts', [...v.keys, v.index, ...v.folios, v.custody]);
  const d = room('lab-m40-damon').damon!;
  add('lab-m40-damon', [...d.controls, d.door]);
  for (const [arena, x, z] of cases)
    test(`${arena} at ${x}: nobody stands behind or inside it, straight or diagonally`, () => {
      for (const [mx, sx] of [
        [0, x],
        [1, x - 260],
        [-1, x + 260],
      ] as const) {
        const w = lab(arena);
        for (const b of w.bodies) if (b.team === 'enemy') b.x = fx(4100);
        put(w, 0, sx, 960);
        for (let i = 0; i < 240; i += 1) frame(w, { ...IDLE, moveX: mx, moveZ: -1 });
        const h = heroOf(w, 0)!;
        const inside = Math.abs(h.x - fx(x)) < fx(50);
        if (inside) expect(h.z, `${mx}`).toBeGreaterThan(fx(z + 14));
      }
    });
});
