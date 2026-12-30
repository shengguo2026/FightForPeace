/**
 * M40b *Fight for Peace* civilians, Employee Services and the support network (plan
 * docs/superpowers/plans/2026-12-29-m40b-stage8-civilians-services-and-support.md; spec §5, §6,
 * §11, §12, §15, §20; review 34 checks 3, 7, 8 and 9): Open the Forum Doors, the public cohort's
 * lifecycle through `applyPk`, the three warned once-only pylons, the Jammer's exit indicators as
 * tactical pressure only, the solo and co-op channel budget, the support corridor's partitions,
 * Isolation Lock and Emergency Re-seal, Wenshou's four effects with disruption, retry and
 * suppression, the property ledger, pickups and provisions, *Care Must Continue*; determinism and
 * the snapshot in every M40b Lab room. Hostiles not under test are parked every frame (lesson AV4).
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit, DirBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, profileOf } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { addBreakPower } from '../src/combat/environment';
import { enter } from '../src/combat/reactions';
import {
  PK_COHORTS,
  PK_EFFECTS,
  PkCohortState,
  PkCondition,
  PkRobotState,
  pkCohortCondition,
} from '../src/objectives/intervention';
import {
  CareMode,
  CohortMode,
  M40Event,
  PkHold,
  PkJob,
  PkWenshouMode,
  SecurityMode,
  encodePkRecord,
} from '../src/shared/m40state';
import { PK8, PK_WENSHOU_COVER_ID, m40Hint, pkHoldNeed, pkMarked, pkRole } from '../src/shared/m40';
import { ByteWriter } from '../src/state/encode';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';
import { Result } from '../src/enemies/encounter';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = ARENAS.filter((a) => a.id.startsWith('lab-m40-')).map((a) => a.id);
const C = (id: string) => PK_COHORTS.indexOf(id);
const PUBLIC = C('cohort.public');
const EMPLOYEE = C('cohort.employee');

const players = new WeakMap<World, number>();
const parked = new WeakMap<World, readonly string[]>();
const hooks = new WeakMap<World, () => void>();
function pin(w: World, f: World['bodies'][number], x: number, z: number): void {
  hooks.set(w, () => {
    f.x = x;
    f.z = z;
    f.vx = 0;
    f.vz = 0;
  });
}
function lab(arena: string, heroes = ['mountain'], difficulty = 'medium'): World {
  const w = createWorld(40, {
    arena,
    difficulty,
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
const force = (w: World, role: string) => w.bodies.filter((b) => pkRole(b) === role);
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
/** One hold: the press, then Interact held for `n` frames. */
function hold(w: World, n: number): void {
  frame(w, PRESS);
  for (let i = 0; i < n; i += 1) frame(w, HOLD);
  frame(w, IDLE);
}
const cohort = (w: World, i: number) => w.m40!.record.cohorts[i]!;
const recordBytes = (w: World) => {
  const b = new ByteWriter();
  encodePkRecord(b, w.m40!.record);
  return [...b.bytes()];
};
const room = (id: string) => ARENAS.find((a) => a.id === id)!;
/** Keeps one listed role on screen beside the hero, all others parked. */
/** Every hostile down, every frame (later waves included). */
function clearAll(w: World): void {
  hooks.set(w, () => {
    for (const f of w.bodies) if (f.team === 'enemy') f.health = 0;
  });
}
function keepOne(w: World, role: string): World['bodies'][number] {
  const f = force(w, role)[0]!;
  park(w, [role]);
  for (const b of force(w, role)) if (b !== f) b.health = 0;
  return f;
}

describe('M40b data and setup', () => {
  test('the rules version and the M40b rooms, loaded after every arena of 0.40.0', () => {
    expect(RULES_VERSION).toBe('m40f');
    expect(ROOMS.slice(0, 8)).toEqual([
      'lab-m40-doors',
      'lab-m40-atrium',
      'lab-m40-pylons',
      'lab-m40-corridor',
      'lab-m40-wenshou',
      'lab-m40-property',
      'lab-m40-care',
      'lab-m40-conditions',
    ]);
    const stage7 = Math.max(...ARENAS.map((a, i) => (a.id.startsWith('lab-m39-') ? i : -1)));
    expect(ARENAS.findIndex((a) => a.id === ROOMS[0])).toBeGreaterThan(stage7);
  });

  test('the pickups and the four provisions (spec §20); FULLPANTRY takes ordinary ones only', () => {
    const staff = WEAPONS[weaponIndex('response-staff')]!;
    expect(staff.class).toBe(WEAPONS[weaponIndex('hiking-staff')]!.class);
    for (const id of ['six-round-sidearm', 'compact-auto', 'm24-concussion'])
      expect(weaponIndex(id)).toBeGreaterThanOrEqual(0);
    const meal = WEAPONS[weaponIndex('employee-meal-pack')]!.provision!;
    expect(meal.health).toBeGreaterThan(0);
    expect(WEAPONS[weaponIndex('hydration-pouch')]!.provision!.defense).toBeGreaterThan(0);
    expect(WEAPONS[weaponIndex('energy-chew')]!.provision!.meter).toBeGreaterThan(0);
    const balanced = WEAPONS[weaponIndex('coordination-meal')]!.provision!;
    expect([balanced.health, balanced.defense, balanced.meter].every((x) => x > 0)).toBe(true);
    expect(balanced.pantry).toBe(false);
  });

  test('a room starts from its preset; rooms without `peace` have no m40 state', () => {
    const w = lab('lab-m40-conditions');
    expect(pkCohortCondition(cohort(w, PUBLIC))).toBe(PkCondition.Delayed);
    expect(pkCohortCondition(cohort(w, EMPLOYEE))).toBe(PkCondition.EmergencyAssisted);
    expect(w.m40!.cohorts[0]!.route).toBe(PkCondition.Delayed);
    expect(w.m40!.cohorts[1]!.route).toBe(PkCondition.EmergencyAssisted);
    expect(lab('lab-m39-ledger').m40).toBeUndefined();
  });

  test('every breakable names a ledger or is exempt Compact equipment (§12)', () => {
    const r = room('lab-m40-property');
    const owned = new Set([...r.peace!.property.map((p) => p.cluster), ...r.peace!.exempt]);
    for (const b of r.scenery!.breakables) expect(owned.has(b.cluster ?? 0)).toBe(true);
  });
});

describe('Open the Forum Doors', () => {
  test('the order: marked hostiles, security answers, an assisting guard holds an exit', () => {
    const w = lab('lab-m40-doors');
    park(w);
    expect(pkMarked(w)).toBe(false);
    put(w, 0, 1100, 760);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Order);
    hold(w, PK8.order);
    expect(w.m40!.ordered).toBe(true);
    expect(pkMarked(w)).toBe(true);
    until(w, () => w.m40!.security.every((g) => g.mode !== SecurityMode.Going), 900);
    expect(w.m40!.security.map((g) => g.mode)).toEqual([
      SecurityMode.Withdrawn,
      SecurityMode.Surrendered,
      SecurityMode.Assisting,
    ]);
    expect(w.m40!.exits).toEqual([false, true]);
    // Forum security is never a body and never counted.
    expect(w.m40!.record.custody).toBe(0);
  });

  test('a hero releases the other exit; the result waits for both', () => {
    const w = lab('lab-m40-doors');
    park(w);
    put(w, 0, 2700, 700);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    put(w, 0, 1100, 760);
    hold(w, PK8.order);
    clearAll(w);
    idle(w, 30);
    expect(w.encounter!.result).toBe(Result.Running);
    put(w, 0, 2700, 700);
    hold(w, PK8.release);
    expect(w.m40!.exits[0]).toBe(true);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
  });
});

describe('Hold the Public Atrium', () => {
  test('Sheltered → Routes Open → Evacuating → Council Safe, Secure on the primary route', () => {
    const w = lab('lab-m40-atrium');
    park(w);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.Sheltered);
    put(w, 0, 1250, 700);
    hold(w, PK8.routes);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.RoutesOpen);
    expect(w.m40!.cohorts[0]!.mode).toBe(CohortMode.Called);
    until(w, () => cohort(w, PUBLIC).state === PkCohortState.Evacuating, PK8.called + 5);
    until(w, () => cohort(w, PUBLIC).state === PkCohortState.CouncilSafe, 2400);
    expect(pkCohortCondition(cohort(w, PUBLIC))).toBe(PkCondition.Secure);
    expect(w.m40!.cohorts[0]!.mode).toBe(CohortMode.Safe);
  });

  test('letting go early writes nothing', () => {
    const w = lab('lab-m40-atrium');
    park(w);
    put(w, 0, 1250, 700);
    hold(w, PK8.routes - 10);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.Sheltered);
  });

  test('a standing Compact member near the people holds them where they are', () => {
    const w = lab('lab-m40-atrium');
    park(w);
    put(w, 0, 1250, 700);
    hold(w, PK8.routes);
    idle(w, PK8.called + 60);
    const g = keepOne(w, 'formguard');
    const c = w.m40!.cohorts[0]!;
    pin(w, g, c.x + fx(150), c.z);
    idle(w, 2);
    const x = c.x;
    idle(w, 60);
    expect(c.x).toBe(x);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.Evacuating);
  });

  test('pylons: the first completion gives Delayed, the second Emergency, never a third', () => {
    const w = lab('lab-m40-pylons');
    park(w, ['formguard', 'batonint']);
    put(w, 0, 1000, 980);
    until(w, () => pkCohortCondition(cohort(w, PUBLIC)) === PkCondition.Delayed, 2400);
    idle(w, 1);
    expect(w.m40!.cohorts[0]!.route).toBe(PkCondition.Delayed);
    until(w, () => pkCohortCondition(cohort(w, PUBLIC)) === PkCondition.EmergencyAssisted, 3000);
    idle(w, 1);
    expect(w.m40!.cohorts[0]!.route).toBe(PkCondition.EmergencyAssisted);
    idle(w, 1200);
    expect(w.m40!.jobs.some((j) => j.kind === PkJob.Action)).toBe(false);
    expect(cohort(w, PUBLIC).done.toString(2).split('1').length - 1).toBe(2);
  });

  test('a hit stops a pylon: nothing is written, the site retries later', () => {
    const w = lab('lab-m40-pylons');
    park(w, ['formguard']);
    put(w, 0, 1000, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Action && j.working), 2400);
    const j = w.m40!.jobs.find((x) => x.kind === PkJob.Action)!;
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 2);
    expect(cohort(w, PUBLIC).done).toBe(0);
    expect(w.m40!.log.kind).toBe(M40Event.JobStopped);
  });

  test('solo: one hostile channel at a time; co-op: two, staggered on different sites', () => {
    const solo = lab('lab-m40-pylons');
    park(solo, ['formguard', 'batonint']);
    put(solo, 0, 1000, 980);
    let most = 0;
    for (let i = 0; i < 900; i += 1) {
      frame(solo, IDLE);
      most = Math.max(most, solo.m40!.jobs.filter((j) => j.kind === PkJob.Action).length);
    }
    expect(most).toBe(1);
    const coop = lab('lab-m40-pylons', ['mountain', 'river']);
    park(coop, ['formguard', 'batonint']);
    put(coop, 0, 1000, 980);
    put(coop, 1, 1100, 980);
    const starts: number[] = [];
    let both = false;
    for (let i = 0; i < 900; i += 1) {
      const n = coop.m40!.jobs.length;
      frame(coop, IDLE);
      const jobs = coop.m40!.jobs.filter((j) => j.kind === PkJob.Action);
      if (coop.m40!.jobs.length > n) starts.push(coop.frame);
      if (jobs.length === 2) {
        both = true;
        expect(jobs[0]!.target).not.toBe(jobs[1]!.target);
      }
    }
    expect(both).toBe(true);
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(PK8.spacing);
  });

  test('the Jammer darkens the indicators: the people wait, the record never changes', () => {
    const w = lab('lab-m40-pylons');
    const j = keepOne(w, 'sysjammer');
    put(w, 0, 1400, 980);
    const c = w.m40!.cohorts[0]!;
    // The hero stays where both indicators are on screen.
    pin(w, heroOf(w, 0)!, fx(1400), fx(980));
    until(w, () => c.indicators.every((x) => !x), 6000);
    hooks.delete(w);
    j.health = 0;
    park(w);
    put(w, 0, 1250, 700);
    hold(w, PK8.routes);
    until(w, () => cohort(w, PUBLIC).state === PkCohortState.Evacuating, PK8.called + 5);
    const before = recordBytes(w);
    const x = c.x;
    idle(w, 120);
    expect(c.x).toBe(x);
    expect(w.m40!.log.kind).toBe(M40Event.Held);
    expect(recordBytes(w)).toEqual(before);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.Evacuating);
    // A hero relights one: the people walk on.
    put(w, 0, 2100, 620);
    hold(w, PK8.indicator);
    expect(c.indicators[0]).toBe(true);
    idle(w, 30);
    expect(c.x).not.toBe(x);
  });
});

describe('Protect the Support Corridor', () => {
  test('the routes open only with all three partitions restored', () => {
    const w = lab('lab-m40-corridor');
    park(w);
    put(w, 0, 2500, 700);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    for (const x of [1300, 1700, 2100]) {
      put(w, 0, x, 700);
      hold(w, PK8.partition);
    }
    expect(w.m40!.cohorts[0]!.partitions).toEqual([true, true, true]);
    put(w, 0, 2500, 700);
    hold(w, PK8.routes);
    expect(cohort(w, EMPLOYEE).state).toBe(PkCohortState.RoutesOpen);
  });

  test('the Emergency Re-seal closes its restored partition once; Isolation Lock writes too', () => {
    const w = lab('lab-m40-corridor');
    const f = keepOne(w, 'formguard');
    for (const x of [1300, 1700, 2100]) {
      put(w, 0, x, 700);
      hold(w, PK8.partition);
    }
    put(w, 0, 2300, 980);
    pin(w, f, f.x, f.z);
    hooks.delete(w);
    until(w, () => cohort(w, EMPLOYEE).done !== 0, 4000);
    until(w, () => pkCohortCondition(cohort(w, EMPLOYEE)) === PkCondition.EmergencyAssisted, 5000);
    expect(w.m40!.cohorts[0]!.partitions[1]).toBe(false);
    // Partitions never crush or trap: a hero put on the closed one is pushed out in front and walks on.
    put(w, 0, 1700, 700);
    frame(w, IDLE);
    expect(heroOf(w, 0)!.z).toBeGreaterThan(fx(720));
    for (let i = 0; i < 150; i += 1) frame(w, { ...IDLE, moveX: -1 });
    expect(heroOf(w, 0)!.x).toBeLessThan(fx(1500));
  });
});

describe('Wenshou (reading c)', () => {
  function choose(w: World, effect: string): void {
    put(w, 0, 1700, 900);
    frame(w, PRESS);
    frame(w, IDLE);
    expect(w.m40!.hold[0]!.kind).toBe(PkHold.Choose);
    const k = PK_EFFECTS.indexOf(effect as never);
    for (let i = 0; i < k; i += 1) {
      frame(w, { ...IDLE, dirPressed: DirBit.right });
      frame(w, IDLE);
    }
    frame(w, PRESS);
    frame(w, IDLE);
  }
  const robot = (w: World) => w.m40!.record.robot[room('lab-m40-wenshou').peace!.wenshou!.robot]!;

  test('Mobile Cover: a panel (a surface) while active, gone after', () => {
    const w = lab('lab-m40-wenshou');
    park(w);
    choose(w, 'cover');
    expect(robot(w).state).toBe(PkRobotState.Approaching);
    until(w, () => w.m40!.wenshou!.mode === PkWenshouMode.Active, 600);
    expect(w.environment.surfaces.some((s) => s.id === PK_WENSHOU_COVER_ID)).toBe(true);
    until(w, () => w.m40!.wenshou!.mode === PkWenshouMode.Return, PK8.cover + 5);
    expect(w.environment.surfaces.some((s) => s.id === PK_WENSHOU_COVER_ID)).toBe(false);
    expect(robot(w).state).toBe(PkRobotState.Consumed);
  });

  test('Objective Interference pauses one hostile channel (never cancels it)', () => {
    const w = lab('lab-m40-wenshou');
    keepOne(w, 'formguard');
    put(w, 0, 2600, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Action && j.working), 3000);
    choose(w, 'interference');
    until(w, () => w.m40!.jobs.some((j) => j.paused), 600);
    const j = w.m40!.jobs.find((x) => x.paused)!;
    const p = j.progress;
    idle(w, 60);
    expect(j.progress).toBe(p);
    expect(w.m40!.jobs).toContain(j);
  });

  test('Evacuation Guidance extends one current interruption window', () => {
    const w = lab('lab-m40-wenshou');
    keepOne(w, 'formguard');
    put(w, 0, 2600, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Action && j.working), 3000);
    choose(w, 'guidance');
    until(w, () => w.m40!.jobs.some((j) => j.extra > 0), 600);
    expect(w.m40!.jobs.find((j) => j.extra > 0)!.extra).toBe(PK8.guidanceExtra);
  });

  test('Recovery Relay shortens one hero interaction, never completes it', () => {
    const w = lab('lab-m40-wenshou');
    park(w);
    choose(w, 'relay');
    until(w, () => w.m40!.wenshou!.mode === PkWenshouMode.Active, 600);
    put(w, 0, 1250, 700);
    frame(w, PRESS);
    frame(w, HOLD);
    expect(w.m40!.hold[0]!.cut).toBe(Math.trunc(pkHoldNeed(PkHold.Routes) / 3));
    // Released: nothing completes for the hero.
    frame(w, IDLE);
    expect(cohort(w, PUBLIC).state).toBe(PkCohortState.Sheltered);
    expect(w.m40!.wenshou!.relay).toBe(2);
  });

  test('disruption on the approach retracts it once (a retry), then consumes it', () => {
    const w = lab('lab-m40-wenshou');
    const f = keepOne(w, 'formguard');
    choose(w, 'cover');
    pin(w, f, fx(1100), fx(940));
    until(w, () => robot(w).state === PkRobotState.Retracted, 600);
    hooks.delete(w);
    park(w);
    until(w, () => w.m40!.wenshou!.mode === PkWenshouMode.Docked, 600);
    idle(w, PK8.cooldown);
    park(w, ['formguard']);
    choose(w, 'cover');
    pin(w, f, fx(1100), fx(940));
    until(w, () => robot(w).state === PkRobotState.Consumed, 600);
    expect(robot(w).disruptions).toBe(2);
  });

  test("the Jammer's warned suppression ends the active effect only", () => {
    const w = lab('lab-m40-wenshou');
    const j = keepOne(w, 'sysjammer');
    choose(w, 'cover');
    until(w, () => w.m40!.wenshou!.mode === PkWenshouMode.Active, 600);
    put(w, 0, 900, 980);
    j.x = fx(2100);
    j.z = fx(900);
    const before = cohort(w, PUBLIC).done;
    until(w, () => w.m40!.jobs.some((x) => x.kind === PkJob.Suppress && x.actor === j.id), 600);
    until(w, () => robot(w).suppressed, PK8.suppressTell + 300);
    expect(w.m40!.wenshou!.mode).toBe(PkWenshouMode.Return);
    expect(cohort(w, PUBLIC).done).toBe(before);
  });
});

describe('Property, pickups and provisions', () => {
  test("a hero's damage writes its ledger once; exempt equipment and enemies write nothing", () => {
    const w = lab('lab-m40-property');
    park(w);
    const hero = heroOf(w, 0)!.id;
    const bs = w.environment.breakables;
    const e = w.bodies.find((b) => b.team === 'enemy')!;
    addBreakPower(w, bs[0]!.id, 200, e.id);
    addBreakPower(w, bs[2]!.id, 200, hero);
    addBreakPower(w, bs[3]!.id, 200, hero);
    idle(w, 2);
    expect(w.m40!.record.property).toEqual([0, 0, 0, 0]);
    // bs[0] is broken by the enemy already: only the untouched cluster counts, once.
    addBreakPower(w, bs[1]!.id, 70, hero);
    addBreakPower(w, bs[1]!.id, 70, hero);
    idle(w, 2);
    expect(w.m40!.record.property[0]).toBe(1);
  });

  test('the protected assets are solid scenery, never items', () => {
    const w = lab('lab-m40-property');
    park(w);
    const r = room('lab-m40-property');
    for (const a of r.peace!.assets)
      expect(w.items.some((i) => Math.abs(i.x - fx(a.x)) < fx(120))).toBe(false);
    put(w, 0, 3300, 640);
    for (let i = 0; i < 90; i += 1) frame(w, { ...IDLE, moveX: 1 });
    expect(heroOf(w, 0)!.x).toBeLessThan(fx(3500));
  });
});

describe('Care Must Continue', () => {
  test('accepted, access, the clear, three zones, evacuation, rejoined', () => {
    const w = lab('lab-m40-care');
    park(w);
    const b = () => w.m40!.record.branches[0]!;
    put(w, 0, 1200, 700);
    hold(w, PK8.accept);
    expect(b().step).toBe(2);
    expect(w.m40!.care!.open).toBe(true);
    clearAll(w);
    until(w, () => b().step === 3, 1200);
    for (const z of room('lab-m40-care').peace!.care!.zones) {
      put(w, 0, z.x, z.z);
      hold(w, PK8.care);
    }
    expect(b().step).toBe(4);
    expect(w.m40!.care!.mode).toBe(CareMode.Walking);
    until(w, () => b().step === 5, 2400);
    put(w, 0, 4400, 760);
    until(w, () => b().step === 6, 10);
    until(w, () => w.encounter!.result === Result.Cleared, 600);
  });

  test('declined at its point: skipped, the result does not wait', () => {
    const w = lab('lab-m40-care');
    park(w);
    put(w, 0, 900, 960);
    hold(w, PK8.decline);
    expect(w.m40!.record.branches[0]!.skipped).toBe(true);
    clearAll(w);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(ROOMS)('%s: two runs match and the snapshot round-trips', (id) => {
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

describe('back-wall pieces are solid (playtest M40b)', () => {
  // Guo 2026-12-29: heroes walked behind the Forum doors, through the safe partitions, behind the
  // cabinet and the care wing door. Each now blocks from the back wall to its front face.
  const cases: [string, number, number][] = [
    ['lab-m40-doors', 2700, 700],
    ['lab-m40-doors', 3500, 700],
    ['lab-m40-corridor', 1300, 700],
    ['lab-m40-corridor', 1700, 700],
    ['lab-m40-corridor', 2100, 700],
    ['lab-m40-care', 1200, 700],
    ['lab-m40-property', 2450, 700],
    ['lab-m40-property', 3800, 640],
  ];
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
        const inside = Math.abs(h.x - fx(x)) < fx(60);
        if (inside) expect(h.z, `${mx}`).toBeGreaterThan(fx(z + 14));
        expect(h.z > fx(z) || Math.abs(h.x - fx(x)) > fx(60), `${mx}`).toBe(true);
      }
    });
});

test('the Formation Guard carries his finite sidearm, so he drops it on giving up', () => {
  // Guo 2026-12-29: drawn as the Archive Suppressor he showed a gun he never dropped; he drops his
  // firearm when his morale breaks (lesson AZ4). M40d: his own sheets and the stage's finite
  // Security Sidearm (spec §12), with one warned aim.
  const w = lab('lab-m40-property');
  const kit = ENEMIES.findIndex((e) => e.id === 'formguard');
  const g = w.bodies.find((b) => b.team === 'enemy' && b.hero === kit)!;
  expect(g.item).not.toBe(0);
  expect((ENEMIES[kit] as { art?: string }).art ?? 'formguard').toBe('formguard');
  expect(profileOf(g)!.armed?.weapon).toBe('six-round-sidearm');
});
