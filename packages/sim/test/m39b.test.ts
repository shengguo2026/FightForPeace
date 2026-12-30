/**
 * M39b *The Hidden Ledger* evidence, witnesses and Wenshou (plan
 * docs/superpowers/plans/2026-12-27-m39b-stage7-evidence-witnesses-and-wenshou.md; spec §5–§9,
 * §12, review 32 readings b and c): the record ladder by hero holds, warned erasures interrupted
 * and completed, the Essential Core restore, the Erasure Specialist, Protected Transfer and both
 * route changes, Wenshou's three effects with disruption, retry and suppression, the property
 * ledgers and cleanup, the pickups and provisions, Tomas's handover; determinism and the
 * snapshot in every M39b Lab room.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit, DirBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { addBreakPower } from '../src/combat/environment';
import { enter } from '../src/combat/reactions';
import {
  HL_EFFECTS,
  HL_GROUPS,
  HL_LEDGERS,
  HlCondition,
  HlGroupState,
  HlIntegrity,
  HlLedgerState,
  HlRobotState,
} from '../src/objectives/hlledger';
import {
  HlHold,
  HlJob,
  M39Event,
  TomasStep,
  WenshouMode,
  WitnessMode,
} from '../src/shared/m39state';
import { HL, WENSHOU_COVER_ID, hlRole, recordInReach } from '../src/shared/m39';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
// The nine M39b rooms (M39c appends six after them).
const ROOMS = ARENAS.filter((a) => a.id.startsWith('lab-m39-'))
  .map((a) => a.id)
  .slice(0, 9);
const L = (id: string) => HL_LEDGERS.indexOf(id);
const G = (id: string) => HL_GROUPS.indexOf(id);

const players = new WeakMap<World, number>();
/** Rooms whose hostiles stay parked (all but the listed roles), every frame. */
const parked = new WeakMap<World, readonly string[]>();
/** Runs before every frame (pins a body in place). */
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
  const w = createWorld(39, {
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
const crew = (w: World, role: string) => w.bodies.filter((b) => hlRole(b) === role);
/**
 * Keeps every hostile but the listed roles far out of the room, every frame from now on
 * (nothing near a record, a group or Wenshou).
 */
function park(w: World, keep: readonly string[] = []): void {
  parked.set(w, keep);
  away(w, keep);
}
function away(w: World, keep: readonly string[]): void {
  for (const b of w.bodies)
    if (b.team === 'enemy' && !keep.includes(hlRole(b))) {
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
const ledger = (w: World, id: string) => w.m39!.record.ledgers[L(id)]!;
const group = (w: World, id: string) => w.m39!.record.groups[G(id)]!;

describe('M39b data and setup', () => {
  test('the rules version and the M39b rooms, loaded after every earlier arena', () => {
    expect(RULES_VERSION).toBe('m41c');
    expect(ROOMS).toEqual([
      'lab-m39-ledger',
      'lab-m39-records',
      'lab-m39-core',
      'lab-m39-eraser',
      'lab-m39-witnesses',
      'lab-m39-routes',
      'lab-m39-wenshou',
      'lab-m39-property',
      'lab-m39-handover',
    ]);
    const last38 = Math.max(...ARENAS.map((a, i) => (a.id.startsWith('lab-m38-') ? i : -1)));
    expect(ARENAS.findIndex((a) => a.id === ROOMS[0])).toBeGreaterThan(last38);
  });

  test('the pickups and the four provisions (spec §25.2)', () => {
    const baton = WEAPONS[weaponIndex('control-baton')]!;
    expect(baton.class).toBe(WEAPONS[weaponIndex('road-baton')]!.class);
    for (const id of ['six-round-sidearm', 'compact-auto', 'm24-concussion'])
      expect(weaponIndex(id)).toBeGreaterThanOrEqual(0);
    for (const id of ['yunzhou-rice-bowl', 'mineral-hydration', 'cocoa-nut-bar', 'coop-meal-box'])
      expect(WEAPONS[weaponIndex(id)]!.provision).not.toBeNull();
    expect(WEAPONS[weaponIndex('yunzhou-rice-bowl')]!.provision!.health).toBeGreaterThan(0);
    expect(WEAPONS[weaponIndex('mineral-hydration')]!.provision!.defense).toBeGreaterThan(0);
    expect(WEAPONS[weaponIndex('cocoa-nut-bar')]!.provision!.meter).toBeGreaterThan(0);
  });

  test('a room keeps the record from its preset; rooms without `hidden` have no m39 state', () => {
    const w = lab('lab-m39-records');
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Unlocated);
    expect(ledger(w, 'ledger.operations').state).toBe(HlLedgerState.Identified);
    expect(ledger(w, 'ledger.strategy').state).toBe(HlLedgerState.Stabilized);
    expect(ledger(w, 'ledger.strategy').integrity).toBe(HlIntegrity.Reconstructed);
    expect(lab('lab-m38-passtout').m39).toBeUndefined();
  });
});

describe('The evidence ladder', () => {
  test('search, an untimed review, stabilize and secure, each by a hero hold', () => {
    const w = lab('lab-m39-ledger');
    park(w);
    put(w, 0, 1700, 760);
    hold(w, HL.search);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
    // The review: no timer, nothing to guess; the panel waits for the confirming press.
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Review);
    idle(w, 900);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Review);
    expect(heroOf(w, 0)!.state).toBe(MoveState.Channel);
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Stabilize);
    for (let i = 0; i < HL.stabilize; i += 1) frame(w, HOLD);
    frame(w, IDLE);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Stabilized);
    hold(w, HL.secure);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Secured);
  });

  test('letting go early writes nothing; stepping back closes the review', () => {
    const w = lab('lab-m39-ledger');
    park(w);
    put(w, 0, 1700, 760);
    hold(w, HL.search - 10);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Unlocated);
    hold(w, HL.search);
    frame(w, PRESS);
    frame(w, { ...IDLE, pressed: ActionBit.Guard });
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.None);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
  });

  test('a tap on the review stabilizes on its own; Guard stops it (playtest M39b)', () => {
    const w = lab('lab-m39-ledger');
    park(w);
    put(w, 0, 1700, 760);
    hold(w, HL.search);
    frame(w, PRESS);
    frame(w, IDLE);
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Stabilize);
    idle(w, HL.stabilize + 2);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Stabilized);
    // A second record: stepping back mid-way leaves it identified.
    const v = lab('lab-m39-ledger');
    park(v);
    put(v, 0, 1700, 760);
    hold(v, HL.search);
    frame(v, PRESS);
    frame(v, IDLE);
    frame(v, PRESS);
    idle(v, 10);
    frame(v, { ...IDLE, pressed: ActionBit.Guard });
    expect(v.m39!.hold[0]!.kind).toBe(HlHold.None);
    idle(v, HL.stabilize);
    expect(ledger(v, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
  });

  test('a record is solid, and a hero against it can still work it (playtest M39b)', () => {
    const w = lab('lab-m39-ledger');
    park(w);
    put(w, 0, 1400, 760);
    for (let i = 0; i < 120; i += 1) frame(w, { ...IDLE, moveX: 1 });
    expect(heroOf(w, 0)!.x).toBeLessThan(fx(1700 - 50));
    expect(recordInReach(w, heroOf(w, 0)!)).toBe(0);
    hold(w, HL.search);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
  });

  test('the warned erasure: an interrupt returns the record; a completion lowers integrity', () => {
    const w = lab('lab-m39-ledger');
    put(w, 0, 1700, 760);
    hold(w, HL.search);
    put(w, 0, 500, 900);
    until(w, () => w.m39!.jobs.some((j) => j.kind === HlJob.Erasure && j.working), 2400);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.UnderErasure);
    const j = w.m39!.jobs.find((x) => x.kind === HlJob.Erasure)!;
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 2);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
    expect(ledger(w, 'ledger.acquisition').integrity).toBe(HlIntegrity.Preserved);
    // Left alone, the next attempt completes: one integrity step, the state kept.
    until(w, () => ledger(w, 'ledger.acquisition').integrity === HlIntegrity.Reconstructed, 3000);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
  });

  test('every record can be worked and erased in its own state', () => {
    const w = lab('lab-m39-records');
    park(w, ['suppressor']);
    put(w, 0, 2300, 760);
    hold(w, 0);
    // Identified: the first press opens the review.
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Review);
    frame(w, PRESS);
    for (let i = 0; i < HL.stabilize; i += 1) frame(w, HOLD);
    frame(w, IDLE);
    expect(ledger(w, 'ledger.operations').state).toBe(HlLedgerState.Stabilized);
    put(w, 0, 3300, 760);
    hold(w, HL.secure);
    expect(ledger(w, 'ledger.strategy').state).toBe(HlLedgerState.Secured);
    // A secured record is beyond erasure; an unlocated one is never a target.
    idle(w, 2400);
    expect(ledger(w, 'ledger.strategy').state).toBe(HlLedgerState.Secured);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Unlocated);
  });

  test('no erasure starts while a hero reviews (the protected interval)', () => {
    const w = lab('lab-m39-ledger');
    // One Suppressor stands on screen, free for the job, but never reaches the hero.
    const s = crew(w, 'suppressor')[0]!;
    park(w, ['suppressor']);
    for (const b of crew(w, 'suppressor')) if (b !== s) b.health = 0;
    pin(w, s, fx(2200), fx(800));
    put(w, 0, 1700, 760);
    hold(w, HL.search);
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Review);
    idle(w, 1500);
    expect(w.m39!.jobs.length).toBe(0);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
    // Closing the review lets the warned job begin.
    frame(w, { ...IDLE, pressed: ActionBit.Guard });
    until(w, () => w.m39!.jobs.some((j) => j.actor === s.id), 600);
  });

  test('Essential Core: a completed erasure there restores the room checkpoint (reading b)', () => {
    const w = lab('lab-m39-core');
    expect(ledger(w, 'ledger.acquisition').integrity).toBe(HlIntegrity.EssentialCore);
    put(w, 0, 900, 900);
    until(w, () => w.m39!.restores === 1, 2400);
    expect(w.m39!.record).toEqual(w.m39!.anchor);
    expect(ledger(w, 'ledger.acquisition').state).toBe(HlLedgerState.Identified);
    expect(w.m39!.jobs.length).toBe(0);
    expect(heroOf(w, 0)!.x).toBe(fx(ARENAS.find((a) => a.id === 'lab-m39-core')!.heroX));
    expect(w.m39!.log.kind).toBe(M39Event.Restored);
  });

  test('the Erasure Specialist: Extreme and Ultimate only, sped up but never past the core', () => {
    const fast = lab('lab-m39-eraser', ['mountain'], 'extreme');
    park(fast, ['suppressor', 'eraser']);
    put(fast, 0, 500, 900);
    until(fast, () => fast.m39!.jobs.some((j) => j.kind === HlJob.Accelerate), 2400);
    const t0 = fast.frame;
    until(fast, () => ledger(fast, 'ledger.strategy').integrity === HlIntegrity.Reconstructed, 900);
    const sped = fast.frame - t0;
    expect(sped).toBeLessThan(480);
    // Medium: the room is Extreme-only, so no eraser job is ever offered on lower settings.
    const slow = lab('lab-m39-eraser', ['mountain'], 'hard');
    idle(slow, 1500);
    expect(slow.m39?.jobs.some((j) => j.kind === HlJob.Accelerate) ?? false).toBe(false);
  });
});

describe('Protected Transfer', () => {
  test('authorize, the walk on the first route, Council Safe: Protected', () => {
    const w = lab('lab-m39-witnesses');
    park(w);
    put(w, 0, 1300, 680);
    hold(w, HL.authorize);
    expect(group(w, 'group.consultancy').state).toBe(HlGroupState.ProtectedTransfer);
    expect(w.m39!.witnesses[0]!.mode).toBe(WitnessMode.Walking);
    until(w, () => group(w, 'group.consultancy').state === HlGroupState.CouncilSafe, 2400);
    expect(group(w, 'group.consultancy').actions).toBe(HlCondition.Protected);
    expect(w.m39!.witnesses[0]!.mode).toBe(WitnessMode.Safe);
  });

  test('a standing crew member near the group holds it where it is', () => {
    const w = lab('lab-m39-witnesses');
    park(w);
    put(w, 0, 1300, 680);
    hold(w, HL.authorize);
    const g = crew(w, 'grabber')[0]!;
    pin(w, g, fx(2200), fx(700));
    idle(w, 600);
    const x = w.m39!.witnesses[0]!.x;
    idle(w, 60);
    expect(w.m39!.witnesses[0]!.x).toBe(x);
    expect(group(w, 'group.consultancy').state).toBe(HlGroupState.ProtectedTransfer);
  });

  test('the Witness Grabber: one action reroutes to the alternate, two to the emergency exit', () => {
    const w = lab('lab-m39-witnesses');
    put(w, 0, 400, 980);
    until(w, () => group(w, 'group.consultancy').actions === HlCondition.Disrupted, 2400);
    idle(w, 1);
    expect(w.m39!.witnesses[0]!.route).toBe(HlCondition.Disrupted);
    until(w, () => group(w, 'group.consultancy').actions === HlCondition.EmergencyExtracted, 3000);
    idle(w, 1);
    expect(w.m39!.witnesses[0]!.route).toBe(HlCondition.EmergencyExtracted);
    // No further action can worsen it.
    idle(w, 1200);
    expect(w.m39!.jobs.some((j) => j.kind === HlJob.Route)).toBe(false);
  });

  test('a hit stops the route tamper: nothing is written', () => {
    const w = lab('lab-m39-witnesses');
    put(w, 0, 400, 980);
    until(w, () => w.m39!.jobs.some((j) => j.kind === HlJob.Route && j.working), 2400);
    const j = w.m39!.jobs.find((x) => x.kind === HlJob.Route)!;
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 2);
    expect(group(w, 'group.consultancy').actions).toBe(0);
  });

  test('a walking group rerouted mid-route stands a moment, then takes the new route', () => {
    const w = lab('lab-m39-witnesses');
    park(w);
    put(w, 0, 1300, 680);
    hold(w, HL.authorize);
    idle(w, 60);
    // A completed route action (by its listed source, as the Grabber's job writes it).
    const g = crew(w, 'grabber')[0]!;
    g.x = fx(1340);
    g.z = fx(680);
    w.m39!.jobs.push({
      actor: g.id,
      kind: HlJob.Route,
      target: 0,
      progress: HL.routeTell - 1,
      working: true,
      paused: false,
    });
    idle(w, 2);
    park(w);
    expect(group(w, 'group.consultancy').actions).toBe(HlCondition.Disrupted);
    expect(w.m39!.witnesses[0]!.mode).toBe(WitnessMode.Rerouting);
    until(w, () => group(w, 'group.consultancy').state === HlGroupState.CouncilSafe, 3000);
    expect(group(w, 'group.consultancy').actions).toBe(HlCondition.Disrupted);
  });

  test('the three conditions side by side', () => {
    const w = lab('lab-m39-routes');
    park(w);
    for (const [x, z] of [
      [1100, 660],
      [2100, 660],
      [3100, 660],
    ] as const) {
      put(w, 0, x, z);
      hold(w, HL.authorize);
    }
    for (const id of ['group.consultancy', 'group.freight', 'group.forum'])
      expect(group(w, id).state).toBe(HlGroupState.ProtectedTransfer);
    until(
      w,
      () => HL_GROUPS.slice(0, 3).every((id) => group(w, id).state === HlGroupState.CouncilSafe),
      4000,
    );
    expect(group(w, 'group.consultancy').actions).toBe(HlCondition.Protected);
    expect(group(w, 'group.freight').actions).toBe(HlCondition.Disrupted);
    expect(group(w, 'group.forum').actions).toBe(HlCondition.EmergencyExtracted);
  });
});

describe('Wenshou (reading c)', () => {
  function request(w: World, effect: (typeof HL_EFFECTS)[number]): void {
    put(w, 0, 1700, 900);
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Choose);
    const robot = w.m39 && ARENAS.find((a) => a.id === 'lab-m39-wenshou')!.hidden!.wenshou!.robot;
    expect(robot).toBeGreaterThanOrEqual(0);
    const effects = ['cover', 'interference', 'delay'];
    for (let i = 0; i < effects.indexOf(effect); i += 1)
      frame(w, { ...IDLE, dirPressed: DirBit.right });
    frame(w, PRESS);
  }
  const robotOf = (w: World) =>
    w.m39!.record.robot[ARENAS.find((a) => a.id === 'lab-m39-wenshou')!.hidden!.wenshou!.robot]!;

  test('Deploy Cover: the approach, a cover surface for its time, then consumed', () => {
    const w = lab('lab-m39-wenshou');
    park(w);
    request(w, 'cover');
    expect(robotOf(w).state).toBe(HlRobotState.Approaching);
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Active, 600);
    expect(w.environment.surfaces.some((s) => s.id === WENSHOU_COVER_ID)).toBe(true);
    until(w, () => robotOf(w).state === HlRobotState.Consumed, HL.cover + 10);
    expect(w.environment.surfaces.some((s) => s.id === WENSHOU_COVER_ID)).toBe(false);
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Docked, 900);
    // One allocation: Consumed refuses another request.
    put(w, 0, 1700, 900);
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.None);
    expect(w.m39!.log.kind).toBe(M39Event.RobotRefused);
  });

  test('Reserve Delay holds the next wave back without deleting it', () => {
    const w = lab('lab-m39-wenshou');
    request(w, 'delay');
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Active, 600);
    expect(w.m39!.delayUntil).toBeGreaterThan(w.frame);
    for (const b of w.bodies) if (b.team === 'enemy') b.health = 0;
    idle(w, 120);
    expect(w.encounter!.wave).toBe(0);
    until(w, () => w.encounter!.wave === 1, HL.delay + 600);
  });

  test('Objective Interference pauses one working job (never cancels it)', () => {
    const w = lab('lab-m39-wenshou');
    park(w, ['suppressor']);
    put(w, 0, 2600, 760);
    put(w, 0, 500, 960);
    until(w, () => w.m39!.jobs.some((j) => j.kind === HlJob.Erasure && j.working), 2400);
    request(w, 'interference');
    until(w, () => w.m39!.jobs.some((j) => j.paused), 600);
    const j = w.m39!.jobs.find((x) => x.paused)!;
    const p = j.progress;
    idle(w, 60);
    expect(j.progress).toBe(p);
    until(w, () => robotOf(w).state === HlRobotState.Consumed, HL.interference + 10);
    expect(w.m39!.jobs.includes(j) && !j.paused).toBe(true);
  });

  test('Wenshou is solid: a hero walking into him stops at his side (playtest M39b)', () => {
    const w = lab('lab-m39-wenshou');
    park(w);
    const r = w.m39!.wenshou!;
    put(w, 0, Math.trunc(r.x / 256) - 300, Math.trunc(r.z / 256));
    for (let i = 0; i < 120; i += 1) frame(w, { ...IDLE, moveX: 1 });
    const h = heroOf(w, 0)!;
    expect(h.x).toBeLessThan(r.x - fx(90));
  });

  test('a crew member on its path disrupts the approach; one retry, then consumed', () => {
    const w = lab('lab-m39-wenshou');
    park(w);
    request(w, 'cover');
    const s = crew(w, 'suppressor')[0]!;
    pin(w, s, w.m39!.wenshou!.x + fx(40), w.m39!.wenshou!.z);
    idle(w, 2);
    expect(robotOf(w).state).toBe(HlRobotState.Retracted);
    hooks.delete(w);
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Docked, 900);
    until(w, () => w.frame >= w.m39!.wenshou!.readyAt, HL.cooldown + 10);
    request(w, 'cover');
    expect(robotOf(w).state).toBe(HlRobotState.Approaching);
    pin(w, s, w.m39!.wenshou!.x + fx(40), w.m39!.wenshou!.z);
    idle(w, 2);
    expect(robotOf(w).state).toBe(HlRobotState.Consumed);
    expect(robotOf(w).disruptions).toBe(2);
  });

  test('the Technology Disabler works the signal box against an active effect only', () => {
    const w = lab('lab-m39-wenshou');
    park(w, ['disabler']);
    idle(w, 600);
    expect(w.m39!.jobs.some((j) => j.kind === HlJob.Suppress)).toBe(false);
    for (const b of crew(w, 'disabler')) {
      b.x = fx(2400);
      b.z = fx(900);
    }
    request(w, 'cover');
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Active, 600);
    // Wenshou is solid and pushed the hero aside; the hero steps away so the box is free.
    put(w, 0, 1100, 900);
    until(w, () => robotOf(w).suppressed, HL.cover);
    expect(robotOf(w).state).toBe(HlRobotState.Consumed);
    expect(w.environment.surfaces.some((s) => s.id === WENSHOU_COVER_ID)).toBe(false);
  });
});

describe('Property and handover', () => {
  const room = () => ARENAS.find((a) => a.id === 'lab-m39-property')!;

  test('a hero damaging a protected cluster writes its property ledger once', () => {
    const w = lab('lab-m39-property');
    park(w);
    const hero = heroOf(w, 0)!.id;
    const bs = w.environment.breakables;
    addBreakPower(w, bs[0]!.id, 70, hero);
    addBreakPower(w, bs[0]!.id, 70, hero);
    idle(w, 2);
    const p = w.m39!.record.property;
    expect(p[0]).toBe(1);
    expect(p[1]).toBe(0);
    addBreakPower(w, bs[1]!.id, 70, hero);
    addBreakPower(w, bs[2]!.id, 70, hero);
    idle(w, 2);
    expect(w.m39!.record.property).toEqual([1, 1, 1]);
  });

  test('cleanup objects go Intact, Damaged, Broken, drop one fragment and write nothing', () => {
    const w = lab('lab-m39-property');
    park(w);
    const hero = heroOf(w, 0)!.id;
    const b = w.environment.breakables[3]!;
    const items = w.items.length;
    for (let i = 0; i < 3; i += 1) addBreakPower(w, b.id, 40, hero);
    idle(w, 2);
    expect(b.state).toBe(3);
    expect(w.items.length).toBe(items + 1);
    expect(w.m39!.record.property).toEqual([0, 0, 0]);
    expect(room().hidden!.cleanup).toContain(room().scenery!.breakables[3]!.cluster);
  });

  test('enemy damage to protected property never counts', () => {
    const w = lab('lab-m39-property');
    const e = w.bodies.find((b) => b.team === 'enemy')!;
    addBreakPower(w, w.environment.breakables[0]!.id, 200, e.id);
    idle(w, 2);
    expect(w.m39!.record.property).toEqual([0, 0, 0]);
  });

  test("Tomas's handover: the annex, signing, then the escorted walk out", () => {
    const w = lab('lab-m39-handover');
    park(w);
    expect(w.m39!.tomas!.step).toBe(TomasStep.Waiting);
    put(w, 0, 1300, 720);
    idle(w, 2);
    expect(w.m39!.tomas!.step).toBe(TomasStep.Handover);
    until(w, () => w.m39!.tomas!.step === TomasStep.Signing, HL.handover + 5);
    until(w, () => w.m39!.tomas!.step === TomasStep.Escort, HL.signing + 5);
    until(w, () => w.m39!.tomas!.step === TomasStep.Gone, 1200);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(ROOMS)('%s: two runs match and the snapshot round-trips', (id) => {
    const run = () => {
      const w = lab(id, ['mountain', 'river']);
      put(w, 0, 900, 800);
      idle(w, 900);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    const snap = snapshotWorld(a);
    const c = restoreWorld(snap);
    expect(hashWorld(c)).toBe(hashWorld(a));
    idle(a, 120);
    players.set(c, 2);
    idle(c, 120);
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});
