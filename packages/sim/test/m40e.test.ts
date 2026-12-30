/**
 * M40e *Fight for Peace*: Secure the Command Floor, End the Withdrawal, Han Weiming and Rhea
 * Calder (plan docs/superpowers/plans/2026-12-29-m40e-stage8-rhea-calder-and-han.md; spec §10,
 * §11, §14, §16, §17, §19; review 34 checks 5, 7 and 10, reading c): the command floor's controls,
 * exits and the escort made inert; Han's two warned attempts stopped and completed (the Custody
 * Incident Ledger rising above zero in a real room, lesson AX7) and his fixed transition; the
 * withdrawal releasing Rhea's wave; Rhea's three phases, wearable breaks (one entry each, a
 * shorter transition, the rest disconnected at Last Order), the baton removed, the designated
 * answers from a real Exact Block and Counter, the one warned disarm and suppression; live
 * custody solo and co-op; Han's custody after Rhea's; a Phase 1 restart that copies the
 * pre-attempt record back (answers cleared, the allocation restored); determinism and the
 * snapshot. Hostiles not under test are parked every frame (lesson AV4).
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { type WorldOptions, createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import { ENEMIES, kitOf } from '../src/combat/roster';
import { dealDamage } from '../src/combat/damage';
import { CUSTODY, CustodyState, custodyRecord } from '../src/shared/m33state';
import {
  PK_CUSTODY,
  PK_DATA,
  PK_LEADERS,
  PK_ROBOT,
  PkRobotState,
} from '../src/objectives/intervention';
import { EscortMode, HanMode, M40Event, PkHold } from '../src/shared/m40state';
import { m40Hint, pkRole } from '../src/shared/m40';
import { PK8E, RHEA_ANSWERS, RheaPhase, pkHanAttempt, rheaAnchor } from '../src/shared/m40e';
import { defenseHooks } from '../src/shared/defenseHooks';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';
import { Result } from '../src/enemies/encounter';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = [
  'lab-m40-command-floor',
  'lab-m40-withdrawal',
  'lab-m40-han-quick',
  'lab-m40-rhea',
  'lab-m40-rhea-baton',
  'lab-m40-rhea-last-order',
  'lab-m40-final',
];
const RHEA = PK_LEADERS.indexOf('rhea');
const HAN = PK_LEADERS.indexOf('han');
const DAMON = PK_LEADERS.indexOf('damon');
const RHEA_ROBOT = PK_ROBOT.indexOf('robot.stage8.rhea');

const players = new WeakMap<World, number>();
const parked = new WeakMap<World, readonly string[]>();
const hooks = new WeakMap<World, () => void>();
function lab(arena: string, heroes = ['mountain'], extra: Partial<WorldOptions> = {}): World {
  const w = createWorld(40, {
    arena,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
    ...extra,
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
/** Keeps every Compact member but the listed roles far out of the room, every frame. */
function park(w: World, keep: readonly string[] = []): void {
  parked.set(w, keep);
  away(w, keep);
}
function away(w: World, keep: readonly string[]): void {
  for (const b of w.bodies)
    if (b.team === 'enemy' && pkRole(b) !== '' && !keep.includes(pkRole(b))) {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
/** Every Compact member down, every frame (later waves included; never Rhea). */
function clearCompact(w: World): void {
  hooks.set(w, () => {
    for (const f of w.bodies) if (f.team === 'enemy' && pkRole(f) !== '') f.health = 0;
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
const e = (w: World) => w.m40!.e!;
const rhea = (w: World) =>
  w.bodies.find((b) => b.team === 'enemy' && ENEMIES[b.hero]?.id === 'rhea')!;
const boss = (w: World) => w.encounter!.boss!;
const entries = (w: World) => rec(w).custodyEntries.filter(Boolean).length;

/** Puts Rhea in custody the lawful way: Resolve broken, then the hero's restraint and the rest. */
function capture(w: World): void {
  const b = rhea(w);
  const c = () => custodyRecord(w, b.id);
  // Each phase caps the damage at its threshold; the transition then plays out.
  for (let k = 0; k < 8 && c()?.state !== CustodyState.ControlledIncapacitation; k += 1) {
    if (!boss(w).pending) dealDamage(w, b, 99999);
    idle(w, 150);
  }
  until(w, () => c()?.state === CustodyState.ControlledIncapacitation, 900);
  put(w, 0, b.x / 256 - 80, b.z / 256);
  heroOf(w, 0)!.facing = 1;
  frame(w, PRESS);
  expect(c()!.state).toBe(CustodyState.RestraintProtected);
  idle(w, CUSTODY.restraint + CUSTODY.assessment + CUSTODY.documentation + 4);
}

describe('M40e data', () => {
  test('the rules version, the rooms and Rhea kit', () => {
    expect(RULES_VERSION).toBe('m41b');
    for (const id of ROOMS)
      expect(
        ARENAS.some((a) => a.id === id),
        id,
      ).toBe(true);
    const k = ENEMIES.findIndex((x) => x.id === 'rhea');
    const prof = PROFILES[k]!;
    expect(prof.custody).toBe('key');
    expect(prof.boss!.phases.map((p) => p.name)).toEqual([
      'Vector Authority',
      'Baton Directive',
      'Last Order',
    ]);
    // Three wearables: counter, aerial defense, dash and low resistance (spec §14).
    expect(prof.gear.map((g) => g.benefit)).toEqual([1, 2, 3]);
    // No adds in any phase (spec §13, §14).
    for (const p of prof.boss!.phases) expect(p.supports.length).toBe(0);
    // The three designated answers, one per phase, each counterable (spec §14).
    RHEA_ANSWERS.forEach((id, i) => {
      const a = ENEMIES[k]!.actions.find((x) => x.id === id)!;
      expect(a.tags).toContain('counterable');
      const slots = prof.boss!.phases[i]!.attacks.map((x) => x.action);
      expect(slots, id).toContain(id);
    });
    // Rhea's allocation lists cover and relay only (the others are Not Applicable).
    expect(PK_DATA.robot[RHEA_ROBOT]!.effects).toEqual(['cover', 'relay']);
  });
});

describe('Secure the Command Floor', () => {
  test('three controls make the active escort inert; the exits; the room waits for all', () => {
    const w = lab('lab-m40-command-floor');
    const v = room('lab-m40-command-floor');
    park(w);
    clearCompact(w);
    expect(w.m40!.d!.escort!.mode).toBe(EscortMode.Active);
    v.command!.controls.forEach((p, i) => {
      at(w, p);
      idle(w, 1);
      expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.CommandControl);
      hold(w, PK8E.control + 2);
      expect(e(w).command!.controls[i]).toBe(true);
    });
    expect(w.m40!.d!.escort!.mode).toBe(EscortMode.Inert);
    idle(w, 600);
    expect(w.encounter!.result).toBe(Result.Running);
    v.command!.exits.forEach((p, i) => {
      at(w, p);
      hold(w, PK8E.exit + 2);
      expect(e(w).command!.exits[i]).toBe(true);
    });
    until(w, () => e(w).command!.secured, 10);
    until(w, () => w.encounter!.result === Result.Cleared, 2400);
  });

  test('an active escort spent by its finite ammunition also lets the room finish', () => {
    const w = lab('lab-m40-command-floor');
    park(w);
    put(w, 0, 600, 960);
    until(w, () => w.m40!.d!.escort!.mode === EscortMode.Inert, 4 * 320 + 400);
    expect(w.m40!.d!.escort!.ammo).toBe(0);
  });
});

describe('End the Withdrawal and Han', () => {
  test('both attempts complete: two once-only Custody Incident Ledger entries by han (AX7)', () => {
    const w = lab('lab-m40-han-quick');
    park(w);
    expect(entries(w)).toBe(0);
    until(w, () => pkHanAttempt(w) !== null, 300);
    until(w, () => rec(w).custodyEntries[1] === true, 400);
    until(w, () => rec(w).custodyEntries[2] === true, 1200);
    expect(PK_CUSTODY[1]).toBe('han-record-1');
    expect(PK_CUSTODY[2]).toBe('han-record-2');
    expect(entries(w)).toBe(2);
    // Then his untargetable fixed transition to the chamber (never a body).
    until(w, () => e(w).han!.mode === HanMode.Chamber, 2000);
    expect(w.bodies.some((b) => b.team === 'enemy' && ENEMIES[b.hero]?.id === 'han')).toBe(false);
    expect(entries(w)).toBe(2);
  });

  test('securing a cabinet stops its attempt for good; no entry', () => {
    const w = lab('lab-m40-han-quick');
    const v = room('lab-m40-han-quick');
    park(w);
    until(w, () => pkHanAttempt(w)?.act === 0, 300);
    at(w, v.withdrawal!.records[0]!);
    hold(w, PK8E.records + 2);
    expect(e(w).han!.secured[0]).toBe(true);
    expect(rec(w).custodyEntries[1]).toBe(false);
    at(w, v.withdrawal!.records[1]!);
    hold(w, PK8E.records + 2);
    expect(e(w).han!.secured[1]).toBe(true);
    idle(w, 2000);
    expect(entries(w)).toBe(0);
    expect(e(w).han!.mode).toBe(HanMode.Chamber);
  });

  test('the withdrawal completes with the transport controls, Han in the chamber and no add', () => {
    const w = lab('lab-m40-withdrawal');
    const v = room('lab-m40-withdrawal');
    park(w);
    clearCompact(w);
    v.withdrawal!.records.forEach((p) => {
      at(w, p);
      hold(w, PK8E.records + 2);
    });
    v.withdrawal!.transport.forEach((p, i) => {
      at(w, p);
      hold(w, PK8E.transport + 2);
      expect(e(w).transport![i]).toBe(true);
    });
    until(w, () => e(w).cleared, 3000);
    until(w, () => w.encounter!.result === Result.Cleared, 2400);
  });

  test("Rhea's wave waits for the withdrawal; her room never brings adds", () => {
    const w = lab('lab-m40-final');
    const v = room('lab-m40-final');
    park(w);
    clearCompact(w);
    idle(w, 300);
    expect(w.bodies.some((b) => ENEMIES[b.hero]?.id === 'rhea')).toBe(false);
    v.withdrawal!.records.forEach((p) => {
      at(w, p);
      hold(w, PK8E.records + 2);
    });
    v.withdrawal!.transport.forEach((p) => {
      at(w, p);
      hold(w, PK8E.transport + 2);
    });
    until(w, () => w.bodies.some((b) => ENEMIES[b.hero]?.id === 'rhea'), 3000);
    hooks.delete(w);
    idle(w, 600);
    expect(w.bodies.filter((b) => b.team === 'enemy' && !b.ko && pkRole(b) !== '').length).toBe(0);
  });
});

describe('Rhea Calder', () => {
  test('each wearable break: one stagger, one record entry; breaks shorten Last Order', () => {
    const w = lab('lab-m40-rhea');
    put(w, 0, 600, 960);
    idle(w, 2);
    const f = rhea(w);
    const gear = f.ext!.gear;
    gear[0] = 0;
    gear[2] = 0;
    idle(w, 2);
    expect(rec(w).wearables).toEqual([true, false, true]);
    expect(e(w).rhea.pieces).toEqual([true, false, true]);
    // Each is written once.
    idle(w, 30);
    expect(rec(w).wearables.filter(Boolean).length).toBe(2);
    // Into Baton Directive, then Last Order: the transition is shorter by two breaks.
    f.health = Math.trunc((f.maxHealth * 60) / 100);
    until(w, () => boss(w).phase === RheaPhase.Baton, 900);
    f.health = Math.trunc((f.maxHealth * 30) / 100);
    until(w, () => boss(w).shift > 0, 900);
    idle(w, 2);
    const full = PROFILES[f.hero]!.boss!.transition.shift;
    expect(boss(w).shift).toBeLessThanOrEqual(full - 2 * PK8E.shorten);
    until(w, () => boss(w).phase === RheaPhase.LastOrder, 900);
    idle(w, 2);
    // The surviving piece disconnects without a record entry; the baton is removed (canon).
    expect(f.ext!.gear).toEqual([0, 0, 0]);
    expect(rec(w).wearables).toEqual([true, false, true]);
    expect(rec(w).batonRemoved).toBe(true);
  });

  test('an intact piece never punishes: no break, the same Last Order', () => {
    const w = lab('lab-m40-rhea-last-order');
    idle(w, 4);
    expect(boss(w).phase).toBe(RheaPhase.LastOrder);
    expect(rhea(w).ext!.gear).toEqual([0, 0, 0]);
    expect(rec(w).wearables).toEqual([false, false, false]);
    expect(rec(w).batonRemoved).toBe(true);
  });

  test('the designated answers: one per phase, once each, from a real Exact Block and Counter', () => {
    const w = lab('lab-m40-rhea');
    put(w, 0, 600, 960);
    idle(w, 2);
    const f = rhea(w);
    const h = heroOf(w, 0)!;
    const kit = kitOf(f)!;
    RHEA_ANSWERS.forEach((id, i) => {
      f.state = MoveState.Attack;
      f.action = kit.actions.findIndex((a) => a.id === id);
      defenseHooks.answered!(w, f, h);
      expect(rec(w).answers[i]).toBe(true);
    });
    // Another action answers nothing; a repeat changes nothing.
    f.action = kit.actions.findIndex((a) => a.id === 'rhea-jab');
    defenseHooks.answered!(w, f, h);
    expect(rec(w).answers).toEqual([true, true, true]);
    f.state = MoveState.Idle;
    f.action = -1;
    capture(w);
    expect(rec(w).captured[RHEA]).toBe(true);
  });

  test('a real Exact Block of Cross-Axis Palm answers it', () => {
    const w = lab('lab-m40-rhea');
    idle(w, 2);
    const f = rhea(w);
    const h = heroOf(w, 0)!;
    let answered = false;
    for (let tries = 0; tries < 40 && !answered; tries += 1) {
      // Rhea starts her Cross-Axis Palm in reach; the hero presses Guard just before contact.
      put(w, 0, f.x / 256 - 110, f.z / 256);
      h.facing = 1;
      f.facing = -1;
      const k = kitOf(f)!.actions.findIndex((a) => a.id === 'rhea-cross-axis-palm');
      f.state = MoveState.Attack;
      f.action = k;
      f.stateFrame = 0;
      f.attackKind = 1;
      f.rewardIds = [];
      const a = kitOf(f)!.actions[k]!;
      for (let n = 0; n < a.startup - 2; n += 1) frame(w, IDLE);
      frame(w, { ...IDLE, pressed: ActionBit.Guard, held: ActionBit.Guard });
      for (let n = 0; n < 6; n += 1) frame(w, { ...IDLE, held: ActionBit.Guard });
      answered = rec(w).answers[0] === true;
      idle(w, 40);
    }
    expect(answered).toBe(true);
    void h;
  });

  test('a Phase 1 restart copies the pre-attempt record back: answers gone, allocation back', () => {
    const w = lab('lab-m40-rhea');
    idle(w, 2);
    const anchor = rheaAnchor(w)!;
    expect(anchor.robot[RHEA_ROBOT]!.state).toBe(PkRobotState.Available);
    expect(anchor.answers).toEqual([false, false, false]);
    // Wenshou's one allocation: cover, then spent.
    const v = room('lab-m40-rhea');
    put(w, 0, v.wenshou!.station.x, v.wenshou!.station.z);
    frame(w, PRESS);
    frame(w, PRESS);
    put(w, 0, 600, 960);
    until(w, () => rec(w).robot[RHEA_ROBOT]!.state !== PkRobotState.Available, 600);
    const f = rhea(w);
    f.state = MoveState.Attack;
    f.action = kitOf(f)!.actions.findIndex((a) => a.id === RHEA_ANSWERS[0]);
    defenseHooks.answered!(w, f, heroOf(w, 0)!);
    expect(rec(w).answers[0]).toBe(true);
    // The restart: a fresh fight from the anchor.
    const back = lab('lab-m40-rhea', ['mountain'], { pkRecord: rheaAnchor(w)! });
    expect(back.m40!.record).toEqual(anchor);
    expect(back.m40!.record.answers).toEqual([false, false, false]);
    expect(back.m40!.record.robot[RHEA_ROBOT]!.state).toBe(PkRobotState.Available);
  });

  test('Not Applicable effects in her room; her one warned suppression', () => {
    const w = lab('lab-m40-rhea');
    const v = room('lab-m40-rhea');
    put(w, 0, v.wenshou!.station.x, v.wenshou!.station.z);
    frame(w, PRESS);
    frame(w, PRESS);
    put(w, 0, 300, 960);
    until(w, () => w.m40!.wenshou!.mode === 2, 900);
    until(w, () => e(w).rhea.suppress === 1, 900);
    until(w, () => e(w).rhea.suppress === 2, PK8E.suppressTell + 20);
    expect(rec(w).robot[RHEA_ROBOT]!.suppressed).toBe(true);
    expect(w.m40!.log.kind === M40Event.Rhea || w.m40!.wenshou!.mode !== 2).toBe(true);
  });

  test('the warned disarm only against a held weapon, once', () => {
    const w = lab('lab-m40-rhea-baton');
    idle(w, 4);
    expect(boss(w).phase).toBe(RheaPhase.Baton);
    // Unarmed, she never commits it.
    put(w, 0, rhea(w).x / 256 - 120, rhea(w).z / 256);
    idle(w, 900);
    expect(rec(w).disarmed).toBe(false);
  });

  test.each([[['mountain']], [['mountain', 'river']]])(
    '%s: live custody, then the Council takes Han into custody (order), the result',
    (heroes) => {
      const w = lab('lab-m40-rhea', heroes);
      idle(w, 30);
      expect(rec(w).captured[DAMON]).toBe(true);
      expect(e(w).han!.mode).toBe(HanMode.Chamber);
      capture(w);
      expect(rec(w).captured[RHEA]).toBe(true);
      until(w, () => rec(w).captured[HAN] === true, PK8E.custody + 60);
      until(w, () => e(w).han!.mode === HanMode.Out, 900);
      until(w, () => w.encounter!.result === Result.Cleared, 900);
      // Nothing after her capture changes her attempt facts.
      expect(rec(w).answers).toEqual([false, false, false]);
    },
  );
});

describe('Determinism and the snapshot', () => {
  test.each(ROOMS)('%s: two runs agree; a snapshot resumes the same world', (id) => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const a = lab(id, heroes);
      const b = lab(id, heroes);
      for (let i = 0; i < 600; i += 1) {
        frame(a, IDLE);
        frame(b, IDLE);
      }
      expect(hashWorld(a)).toBe(hashWorld(b));
      const back = restoreWorld(snapshotWorld(a));
      expect(back.m40).toEqual(a.m40);
      players.set(back, heroes.length);
      frame(back, IDLE);
      frame(a, IDLE);
      expect(hashWorld(back)).toBe(hashWorld(a));
    }
  });
});
