/**
 * M36b Stage 6 district systems (plan
 * docs/superpowers/plans/2026-12-16-m36b-stage6-district-systems.md; review 26 checks 4, 5, 7,
 * 10, 11 and 16): the three bridge corridors on the protected-unit rule, device channels that
 * write only through the Stage 6 ledger (tethered, rigged, ended by a down), the budget and its
 * warning spacing, the jammer and the pressure toggle, *Keep the Current* in order with its two
 * exclusive results, Cargo Breach and its interruption, carts that brake and never hurt,
 * breakables with their fragments and Collateral Care, the compact automatic, the grenade carry
 * limit, the district provisions solo and co-op, determinism and the snapshot.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { BreakState, type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { pickupEligible } from '../src/combat/items';
import { addBreakPower } from '../src/combat/environment';
import { enter } from '../src/combat/reactions';
import { kitOf } from '../src/combat/roster';
import { ChannelPhase, HoldKind } from '../src/objectives/state';
import { CargoState, Optional, S6, S6_ASSETS } from '../src/objectives/s6ledger';
import { CorridorPhase, CurrentResult, M36Event } from '../src/shared/m36state';
import {
  WARN_SPACING,
  carryAllowed,
  collateralCare,
  corridorsSafe,
  currentResult,
  deviceAsset,
  markersHidden,
} from '../src/shared/m36';
import { m34Hint } from '../src/shared/m34';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain'], extra: Record<string, unknown> = {}): World {
  const w = createWorld(36, {
    arena,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
    ...extra,
  });
  players.set(w, heroes.length);
  return w;
}
const inputs = (w: World, i: FrameInput): FrameInput[] =>
  Array.from({ length: players.get(w) ?? 1 }, (_, k) => (k === 0 ? i : IDLE));
function idle(w: World, n: number): void {
  for (let i = 0; i < n; i += 1) step(w, inputs(w, IDLE));
}
function until(w: World, done: () => boolean, max = 4000, input: FrameInput = IDLE): void {
  for (let i = 0; i < max && !done(); i += 1) step(w, inputs(w, input));
  expect(done()).toBe(true);
}
/** Parks every hostile far outside the room (nothing works a channel or blocks a corridor). */
function quiet(w: World): void {
  for (const b of w.bodies)
    if (b.team === 'enemy') {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
function put(w: World, slot: number, x: number, z: number) {
  const h = heroOf(w, slot)!;
  h.x = fx(x);
  h.z = fx(z);
  h.vx = 0;
  h.vz = 0;
  h.state = MoveState.Idle;
  h.stateFrame = 0;
  return h;
}
const arena = (id: string) => ARENAS.find((a) => a.id === id)!;
const channel = (w: World, i: number) => w.objectives!.channels[i]!;
const actor = (w: World, i: number) => w.bodies.find((b) => b.id === channel(w, i).actor);
const assetOf = (name: string) => S6_ASSETS.indexOf(name);

describe('M36b data and registry', () => {
  test('rules m36b; six Lab rooms appended after The Medicine Road', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ARENAS.map((a) => a.id);
    const first = ids.indexOf('lab-m36-bridge');
    expect(first).toBeGreaterThan(
      ids.findLastIndex((id) => id.startsWith('mr-') || id.startsWith('medicineroad.')),
    );
    expect(ids.slice(first, first + 6)).toEqual([
      'lab-m36-bridge',
      'lab-m36-solar',
      'lab-m36-concourse',
      'lab-m36-terminal-devices',
      'lab-m36-arms',
      'lab-m36-property',
    ]);
  });

  test('every device names a channel on exactly one asset authority list', () => {
    for (const a of ARENAS.filter((x) => x.district))
      for (const d of a.district!.devices) {
        expect(deviceAsset(d.id)).toBeGreaterThanOrEqual(0);
        expect(S6.assets.filter((x) => x.authority.includes(d.id))).toHaveLength(1);
      }
  });

  test('the warning budget: district channel starts are WARN_SPACING apart in every room', () => {
    for (const a of ARENAS.filter((x) => x.id.startsWith('lab-m36-') && x.objectives)) {
      const starts = a.objectives!.channels.map((c) => c.start).sort((p, q) => p - q);
      for (let i = 1; i < starts.length; i += 1)
        expect(starts[i]! - starts[i - 1]!).toBeGreaterThanOrEqual(WARN_SPACING);
    }
  });

  test('the compact automatic: 24 exact rounds, bursts of three, angles, stock, throw', () => {
    const gun = WEAPONS[weaponIndex('compact-auto')]!;
    expect(gun.class).toBe('firearm');
    expect(gun.hands).toBe(2);
    expect(gun.ammo).toBe(24);
    const by = (id: string) => gun.actions.find((a) => a.id === id)!;
    for (const id of ['auto-burst', 'auto-burst-up', 'auto-burst-down']) {
      expect(by(id).ammo).toBe(3);
      expect(by(id).tags).toEqual(expect.arrayContaining(['warnedLine', 'committed']));
      expect(by(id).recovery).toBeGreaterThanOrEqual(18);
    }
    expect(by('auto-stock').tags).toContain('whenEmpty');
    expect(gun.actions.some((a) => a.category === 'weaponThrow')).toBe(true);
  });

  test('the grenade is carried one at a time; provisions and safe throwables exist', () => {
    expect(WEAPONS[weaponIndex('m24-concussion')]!.carryMax).toBe(1);
    for (const id of ['greenhouse-wrap', 'aquaponic-broth', 'fruit-gel', 'village-meal']) {
      const whole = WEAPONS[weaponIndex(id)]!;
      const half = WEAPONS[weaponIndex(`${id}-half`)]!;
      expect(whole.provision).toBeDefined();
      for (const k of ['health', 'defense', 'meter'] as const)
        expect(half.provision![k]).toBe(Math.trunc(whole.provision![k] / 2));
    }
    expect(WEAPONS[weaponIndex('village-meal')]!.provision!.pantry).toBe(false);
    for (const id of [
      'barrier-post',
      'polymer-panel',
      'restraint-bar',
      'cart-door',
      'tool-case-lid',
    ])
      expect(weaponIndex(id)).toBeGreaterThanOrEqual(0);
  });

  test('worlds without a district carry no M36 state (golden replays keep their hash)', () => {
    for (const id of ['lab-m34-convoy-drive', 'lab-m25-objectives', 'lab-m36-arms']) {
      const w = lab(id);
      idle(w, 30);
      expect(w.m36).toBeUndefined();
    }
  });
});

describe('Open the Crossing: the three corridors', () => {
  test('a corridor holds until its wave arrives, waits for a hostile in its zone, then is safe', () => {
    const w = lab('lab-m36-bridge');
    const s = w.m36!;
    expect(s.corridors.map((c) => c.phase)).toEqual([
      CorridorPhase.Held,
      CorridorPhase.Held,
      CorridorPhase.Held,
    ]);
    until(w, () => w.encounter!.wave >= 0);
    idle(w, 2);
    // The pedestrian corridor's zone has a hostile in it: it waits.
    expect(s.corridors[0]!.phase).not.toBe(CorridorPhase.Moving);
    quiet(w);
    until(w, () => s.corridors[0]!.phase === CorridorPhase.Moving, 10);
    // The later corridors wait for their own waves.
    expect(s.corridors[1]!.phase).toBe(CorridorPhase.Held);
    idle(w, 60);
    // A hostile steps into the zone: the corridor waits, and goes on once it leaves.
    const e = w.bodies.find((b) => b.team === 'enemy' && !b.ko)!;
    e.x = s.corridors[0]!.x + fx(300);
    e.z = fx(955);
    idle(w, 2);
    expect(s.corridors[0]!.phase).toBe(CorridorPhase.Waiting);
    const held = s.corridors[0]!.x;
    for (let i = 0; i < 30; i += 1) {
      e.x = held + fx(300);
      e.z = fx(955);
      idle(w, 1);
    }
    expect(s.corridors[0]!.x).toBe(held);
    quiet(w);
    until(w, () => s.corridors[0]!.phase === CorridorPhase.Safe, 4000);
    expect(corridorsSafe(w)).toBe(false);
  });

  test('nothing hurts a corridor: it is no body and has no health', () => {
    const w = lab('lab-m36-bridge');
    expect(w.bodies.every((b) => b.team === 'hero' || b.team === 'enemy')).toBe(true);
    expect(w.bodies).toHaveLength(1 + w.bodies.filter((b) => b.team === 'enemy').length);
  });
});

describe('Device channels write only through the Stage 6 ledger', () => {
  test('a completed untethered channel writes one completion on its asset (source channel)', () => {
    const w = lab('lab-m36-bridge');
    const bridge = assetOf('asset.bridge');
    until(w, () => channel(w, 0).phase === ChannelPhase.Working, 2000);
    const dev = arena('lab-m36-bridge').district!.devices[0]!;
    expect(deviceAsset(dev.id)).toBe(bridge);
    until(w, () => channel(w, 0).phase === ChannelPhase.Done, 600);
    expect(w.m36!.record.ledger.completed[bridge]).toEqual([
      S6.assets[bridge]!.authority.indexOf(dev.id),
    ]);
    expect(w.m36!.log.kind === M36Event.DeviceDone || w.m36!.log.kind > 0).toBe(true);
    // Nothing else moved: the other assets are untouched.
    w.m36!.record.ledger.completed.forEach((l, a) => {
      if (a !== bridge) expect(l).toEqual([]);
    });
  });

  test('an untethered channel ends on any reaction and writes nothing', () => {
    const w = lab('lab-m36-bridge');
    until(w, () => channel(w, 0).phase === ChannelPhase.Working, 2000);
    idle(w, 20);
    enter(actor(w, 0)!, MoveState.Hitstun, 20);
    step(w, inputs(w, IDLE));
    expect(channel(w, 0).phase).toBe(ChannelPhase.Idle);
    expect(channel(w, 0).stops).toBe(1);
    expect(w.m36!.record.ledger.completed[assetOf('asset.bridge')]).toEqual([]);
  });

  test('tethered: a reaction or leaving the area pauses (progress kept); a down ends it', () => {
    const w = lab('lab-m36-concourse');
    until(w, () => channel(w, 0).phase === ChannelPhase.Working, 2000);
    idle(w, 30);
    const c = channel(w, 0);
    const p = c.progress;
    const f = actor(w, 0)!;
    enter(f, MoveState.Hitstun, 30);
    idle(w, 5);
    expect(c.phase).toBe(ChannelPhase.Working);
    expect(c.paused).toBe(true);
    expect(c.progress).toBe(p);
    expect(c.stops).toBe(0);
    // Pushed out of the tether area: still paused; the actor walks back in and resumes.
    idle(w, 40);
    f.x = fx(1200 + 400);
    idle(w, 2);
    expect(c.paused).toBe(true);
    until(w, () => c.progress > p, 600);
    // Downed: the channel ends (counted as stopped) and nothing is written.
    enter(f, MoveState.Down, 40);
    step(w, inputs(w, IDLE));
    expect(c.phase).toBe(ChannelPhase.Idle);
    expect(c.stops).toBe(1);
    expect(w.m36!.record.ledger.completed[assetOf('asset.logistics')]).toEqual([]);
  });

  test('breaking the override rig ends the channel for good', () => {
    const w = lab('lab-m36-concourse');
    until(w, () => channel(w, 0).phase === ChannelPhase.Working, 2000);
    const rig = w.environment.breakables[arena('lab-m36-concourse').district!.devices[0]!.rig]!;
    addBreakPower(w, rig.id, 1000, heroOf(w, 0)!.id);
    expect(rig.state).toBe(BreakState.Broken);
    idle(w, 2);
    expect(channel(w, 0).phase).toBe(ChannelPhase.Closed);
    // An objective rig is exempt from Collateral Care.
    expect(collateralCare(w)).toBe(100);
    idle(w, 600);
    expect(channel(w, 0).phase).toBe(ChannelPhase.Closed);
    expect(w.m36!.record.ledger.completed[assetOf('asset.logistics')]).toEqual([]);
  });

  test('solo: one district channel at a time, each warning WARN_SPACING after the last', () => {
    const w = lab('lab-m36-terminal-devices');
    let offers: number[] = [];
    let last = -1;
    for (let i = 0; i < 2400; i += 1) {
      step(w, inputs(w, IDLE));
      const live = w.objectives!.channels.filter(
        (c) => c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working,
      ).length;
      expect(live).toBeLessThanOrEqual(1);
      if (w.m36!.lastWarn !== last) {
        last = w.m36!.lastWarn;
        offers = [...offers, last];
      }
    }
    expect(offers.length).toBeGreaterThan(1);
    for (let i = 1; i < offers.length; i += 1)
      expect(offers[i]! - offers[i - 1]!).toBeGreaterThanOrEqual(WARN_SPACING);
  });
});

describe('False Maintenance: the jammer', () => {
  test('placed by default: the markers hide until it breaks', () => {
    const w = lab('lab-m36-solar');
    expect(markersHidden(w)).toBe(true);
    const jam = w.environment.breakables[arena('lab-m36-solar').district!.jammer]!;
    addBreakPower(w, jam.id, 1000, heroOf(w, 0)!.id);
    idle(w, 1);
    expect(markersHidden(w)).toBe(false);
    expect(w.m36!.log.kind).toBe(M36Event.JammerBroken);
    expect(collateralCare(w)).toBe(100);
  });

  test('yard preparation denied: no jammer at all', () => {
    const w = lab('lab-m36-solar', ['mountain'], { yardDenied: true });
    expect(markersHidden(w)).toBe(false);
    expect(w.m36!.record.pressure.yardDenied).toBe(true);
    const jam = w.environment.breakables[arena('lab-m36-solar').district!.jammer]!;
    expect(jam.state).toBe(BreakState.Broken);
    expect(jam.spawned).toBe(true);
  });
});

describe('Keep the Current', () => {
  const holds = () => arena('lab-m36-solar').holds!;
  function holdAt(w: World, k: number, frames: number): void {
    const h = holds()[k]!;
    put(w, 0, h.x - 30, h.z);
    step(w, inputs(w, PRESS));
    for (let i = 1; i < frames; i += 1) {
      quiet(w);
      step(w, inputs(w, HOLD));
    }
  }
  /** The room after the first wave arrived, its hostiles parked outside. */
  function yard(heroes = ['mountain']): World {
    const w = lab('lab-m36-solar', heroes);
    until(w, () => w.encounter!.wave >= 0, 600);
    quiet(w);
    return w;
  }
  const done = (w: World, k: number) => w.m34!.targets[k]!.state === 2;

  test('solo: the steps go in order; step 3 brings the team; the team down is Stabilized', () => {
    const w = yard();
    // Step 2 is not open before step 1.
    put(w, 0, holds()[1]!.x - 30, holds()[1]!.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
    put(w, 0, holds()[0]!.x - 30, holds()[0]!.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Switch);
    holdAt(w, 0, holds()[0]!.need + 5);
    expect(done(w, 0)).toBe(true);
    holdAt(w, 1, holds()[1]!.need + 5);
    expect(done(w, 1)).toBe(true);
    expect(w.m36!.team).toBe(false);
    const wave = w.encounter!.wave;
    holdAt(w, 2, 10);
    expect(w.m36!.team).toBe(true);
    // The team arrives once the first wave is down; park it away while step 3 finishes.
    for (const b of w.bodies) if (b.team === 'enemy') b.ko = true;
    until(w, () => w.encounter!.wave > wave, 600);
    quiet(w);
    holdAt(w, 2, holds()[2]!.need);
    expect(done(w, 2)).toBe(true);
    expect(currentResult(w)).toBe(Optional.Unset);
    for (const b of w.bodies) if (b.team === 'enemy') b.ko = true;
    until(w, () => w.m36!.result !== CurrentResult.Open, 600);
    expect(w.m36!.result).toBe(CurrentResult.Stabilized);
    expect(currentResult(w)).toBe(CurrentResult.Stabilized);
    // The branch Gel appears only now; the isolation hold is closed.
    expect(w.items.some((i) => i.def === weaponIndex('fruit-gel'))).toBe(true);
    put(w, 0, holds()[3]!.x - 30, holds()[3]!.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
    // Neither result touches an asset.
    expect(w.m36!.record.ledger.completed.every((l) => l.length === 0)).toBe(true);
  });

  test('the isolation hold writes Emergency Isolation Used and closes the steps', () => {
    const w = yard();
    holdAt(w, 3, holds()[3]!.need + 5);
    expect(w.m36!.result).toBe(CurrentResult.IsolationUsed);
    expect(currentResult(w)).toBe(CurrentResult.IsolationUsed);
    expect(w.items.some((i) => i.def === weaponIndex('fruit-gel'))).toBe(false);
    put(w, 0, holds()[0]!.x - 30, holds()[0]!.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
    // The team still comes once the first wave is down, so the room can be cleared (Guo).
    const wave = w.encounter!.wave;
    for (const b of w.bodies) if (b.team === 'enemy') b.ko = true;
    until(w, () => w.encounter!.wave > wave, 600);
  });

  test("the isolation is not at the heroes' start", () => {
    const a = arena('lab-m36-solar');
    expect(Math.abs(holds()[3]!.x - a.heroX)).toBeGreaterThan(300);
  });

  test('co-op: steps 1 and 2 may be split between the heroes', () => {
    const w = yard(['mountain', 'river']);
    expect(w.bodies.filter((b) => b.team === 'hero')).toHaveLength(2);
    put(w, 0, holds()[1]!.x - 30, holds()[1]!.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Lever);
  });
});

describe('Secure the Freight Spine: cargo', () => {
  /** Lets the first three (device) channels close so the breach channels are offered. */
  function breachRoom(): World {
    const w = lab('lab-m36-concourse');
    const d = arena('lab-m36-concourse').district!;
    for (const dev of d.devices) addBreakPower(w, w.environment.breakables[dev.rig]!.id, 1000, 0);
    return w;
  }

  test('a completed breach holds the position, then writes Damaged with one round', () => {
    const w = breachRoom();
    until(w, () => channel(w, 3).phase === ChannelPhase.Working, 3000);
    expect(w.m36!.record.cargo[0]!.position).toBe(true);
    until(w, () => channel(w, 3).phase === ChannelPhase.Done, 600);
    expect(w.m36!.record.cargo[0]!.state).toBe(CargoState.Damaged);
    expect(w.m36!.record.cargo[0]!.breached).toBe(true);
    expect(w.m36!.shots).toBe(1);
    expect(w.m36!.record.cargo[1]!.state).toBe(CargoState.Secured);
  });

  test('an interrupted breach is counted and writes nothing', () => {
    const w = breachRoom();
    until(w, () => channel(w, 3).phase === ChannelPhase.Working, 3000);
    idle(w, 10);
    enter(actor(w, 3)!, MoveState.Hitstun, 20);
    step(w, inputs(w, IDLE));
    expect(w.m36!.record.cargo[0]!.interruptions).toBe(1);
    expect(w.m36!.record.cargo[0]!.state).toBe(CargoState.Secured);
  });

  test('ordinary combat never changes the cargo (it is a solid surface)', () => {
    const w = lab('lab-m36-concourse');
    expect(w.environment.surfaces.length).toBeGreaterThanOrEqual(2);
    quiet(w);
    idle(w, 300);
    expect(w.m36!.record.cargo.map((c) => c.state)).toEqual([
      CargoState.Secured,
      CargoState.Secured,
    ]);
  });
});

describe('Carts', () => {
  const cartRoom = () => {
    const w = lab('lab-m36-property');
    until(w, () => w.encounter!.wave >= 0, 600);
    quiet(w);
    return w;
  };
  const push: FrameInput = { ...IDLE, moveX: 1, held: ActionBit.Interact };
  /** Pushes right for n frames; the room's hostiles stay parked (but `pin` stays put). */
  function pushFor(w: World, n: number, pin?: { x: number; z: number; f: World['bodies'][0] }) {
    for (let i = 0; i < n; i += 1) {
      quiet(w);
      if (pin) {
        pin.f.x = pin.x;
        pin.f.z = pin.z;
      }
      step(w, inputs(w, push));
    }
  }
  const cart = (w: World) =>
    w.environment.breakables[arena('lab-m36-property').district!.carts[0]!.breakable]!;

  test('Interact plus a direction pushes the cart along its lane; it brakes at the lane end', () => {
    const w = cartRoom();
    const b = cart(w);
    const x0 = b.x;
    const h = put(w, 0, 0, b.z / 256);
    h.x = b.x - b.hw - fx(30);
    step(w, inputs(w, { ...push, pressed: ActionBit.Interact }));
    expect(h.state).toBe(MoveState.Channel);
    pushFor(w, 60);
    expect(b.x).toBeGreaterThan(x0);
    pushFor(w, 600);
    expect(w.m36!.carts[0]!.braked).toBe(true);
    expect(b.x + b.hw).toBeLessThanOrEqual(fx(4700));
    // Let go: the hero is free again.
    step(w, inputs(w, IDLE));
    expect(h.state).toBe(MoveState.Idle);
  });

  test('it brakes before a body in its way and never deals damage', () => {
    const w = cartRoom();
    const b = cart(w);
    const e = w.bodies.find((x) => x.team === 'enemy')!;
    const pin = { x: b.x + b.hw + fx(60), z: b.z, f: e };
    const hp = e.health;
    const h = put(w, 0, 0, b.z / 256);
    h.x = b.x - b.hw - fx(30);
    step(w, inputs(w, { ...push, pressed: ActionBit.Interact }));
    pushFor(w, 120, pin);
    expect(w.m36!.carts[0]!.braked).toBe(true);
    expect(b.x + b.hw).toBeLessThan(e.x);
    expect(e.health).toBe(hp);
  });

  test('Interact without a direction takes the door off once (a safe throwable)', () => {
    const w = cartRoom();
    const b = cart(w);
    const h = put(w, 0, 0, b.z / 256);
    h.x = b.x - b.hw - fx(30);
    step(w, inputs(w, PRESS));
    idle(w, 2);
    expect(w.m36!.carts[0]!.door).toBe(false);
    expect(w.items.filter((i) => i.def === weaponIndex('cart-door'))).toHaveLength(1);
  });
});

describe('Breakables, fragments and Collateral Care', () => {
  test('expendable props break into their safe throwable; protected ones are immune', () => {
    const w = lab('lab-m36-property');
    quiet(w);
    const h = heroOf(w, 0)!;
    const props = w.environment.breakables;
    const withFrag = props.filter((b) => b.fragment >= 0 && b.property !== 3);
    expect(withFrag.length).toBeGreaterThanOrEqual(5);
    for (const b of withFrag) addBreakPower(w, b.id, 1000, h.id);
    for (const b of withFrag) expect(b.state).toBe(BreakState.Broken);
    for (const b of withFrag) expect(w.items.some((i) => i.def === b.fragment)).toBe(true);
    expect(collateralCare(w)).toBe(100);
  });

  test('a hero hitting protected property is one incident per cluster', () => {
    const w = lab('lab-m36-property');
    quiet(w);
    const h = heroOf(w, 0)!;
    const tagged = (t: string) => w.environment.breakables.find((b) => b.tags?.includes(t))!;
    const p1 = tagged('s6-solar-0');
    addBreakPower(w, p1.id, 10, h.id);
    addBreakPower(w, p1.id, 10, h.id);
    expect(p1.state).not.toBe(BreakState.Broken);
    expect(collateralCare(w)).toBe(75);
    addBreakPower(w, tagged('s6-logistics-0').id, 10, h.id);
    expect(collateralCare(w)).toBe(50);
  });
});

describe('The compact automatic', () => {
  function armed() {
    const w = lab('lab-m36-arms');
    quiet(w);
    const h = put(w, 0, 600, 800);
    const item = spawnItem(w, weaponIndex('compact-auto'), h.x, h.z);
    claim(w, h, item);
    return { w, h, item };
  }
  const fire = (w: World, dir: -1 | 0 | 1 = 0) => {
    const h = heroOf(w, 0)!;
    for (let i = 0; i < 200 && h.state !== MoveState.Idle; i += 1) step(w, inputs(w, IDLE));
    h.defense = 1000;
    step(
      w,
      inputs(w, {
        ...IDLE,
        moveZ: dir,
        pressed: ActionBit.Attack,
        held: ActionBit.Attack,
      }),
    );
  };

  test('a burst spends three rounds; the angled bursts spend from the same magazine', () => {
    const { w, h, item } = armed();
    fire(w);
    expect(kitOf(h)!.actions[h.action]!.id).toBe('auto-burst');
    expect(item.ammo).toBe(21);
    fire(w, -1);
    expect(kitOf(h)!.actions[h.action]!.id).toBe('auto-burst-up');
    expect(item.ammo).toBe(18);
    fire(w, 1);
    expect(kitOf(h)!.actions[h.action]!.id).toBe('auto-burst-down');
    expect(item.ammo).toBe(15);
  });

  test('empty, the same input is the stock strike; nothing refills it', () => {
    const { w, h, item } = armed();
    item.ammo = 0;
    fire(w);
    expect(kitOf(h)!.actions[h.action]!.id).toBe('auto-stock');
    expect(item.ammo).toBe(0);
  });

  test('the exact count survives a snapshot round trip', () => {
    const { w, item } = armed();
    fire(w);
    idle(w, 60);
    const back = restoreWorld(snapshotWorld(w));
    expect(back.items.find((i) => i.id === item.id)!.ammo).toBe(21);
    expect(hashWorld(back)).toBe(hashWorld(w));
  });
});

describe('The grenade carry limit and the provisions', () => {
  test('a hero holding a grenade cannot take a second one', () => {
    const w = lab('lab-m36-arms');
    const h = heroOf(w, 0)!;
    const g = weaponIndex('m24-concussion');
    expect(carryAllowed(w, h, g)).toBe(true);
    const a = spawnItem(w, g, h.x, h.z);
    claim(w, h, a);
    expect(carryAllowed(w, h, g)).toBe(false);
    const b = spawnItem(w, g, h.x, h.z);
    expect(pickupEligible(w, h, b)).toBe(false);
  });

  test('solo one whole provision; co-op two half portions, one owned by each hero', () => {
    const solo = lab('lab-m36-bridge');
    expect(solo.items.filter((i) => i.def === weaponIndex('greenhouse-wrap'))).toHaveLength(1);
    const coop = lab('lab-m36-bridge', ['mountain', 'river']);
    idle(coop, 1); // the second player's first input: the hero joins
    const halves = coop.items.filter((i) => i.def === weaponIndex('greenhouse-wrap-half'));
    expect(halves).toHaveLength(2);
    expect(halves.map((i) => i.reserveFor).sort()).toEqual(
      coop.bodies
        .filter((b) => b.team === 'hero')
        .map((b) => b.id)
        .sort(),
    );
    expect(coop.items.some((i) => i.def === weaponIndex('greenhouse-wrap'))).toBe(false);
  });
});

describe('Determinism and the snapshot', () => {
  test('two runs of each district room hash the same; a snapshot restores exactly', () => {
    for (const id of ['lab-m36-bridge', 'lab-m36-solar', 'lab-m36-concourse']) {
      const a = lab(id, ['mountain', 'river']);
      const b = lab(id, ['mountain', 'river']);
      for (let i = 0; i < 900; i += 1) {
        step(a, inputs(a, IDLE));
        step(b, inputs(b, IDLE));
      }
      expect(hashWorld(a)).toBe(hashWorld(b));
      const back = restoreWorld(snapshotWorld(a));
      expect(back.m36).toEqual(a.m36);
      step(back, inputs(a, IDLE));
      step(a, inputs(a, IDLE));
      expect(hashWorld(back)).toBe(hashWorld(a));
    }
  });
});
