/**
 * M34b *The Medicine Road* convoy systems (plan
 * docs/superpowers/plans/2026-12-14-m34b-medicine-road-convoy.md): the clinic truck on its
 * route (drive, wait, regroup), condition written only through the Ledger from the
 * vehicle-impact role and never after the frame repair, objective items (grab-only, walking
 * pace, forbidden uses, ties, hit while carrying, the rack), the snatch interrupted and
 * escaped, holds under interruption (progress kept, Completed never reopens, the Tire Iron,
 * the fixed fallback, the solo repair window, the three input forms), the lights, beacon and
 * parcel, the bike record solo and co-op, the provisions, determinism and the snapshot.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, ItemState, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { heldItem } from '../src/combat/held';
import { pickupEligible } from '../src/combat/items';
import { enter } from '../src/combat/reactions';
import { HoldKind } from '../src/objectives/state';
import {
  Clearance,
  Custody,
  FRAME,
  RepairState,
  Seal,
  VehicleState,
  WHEEL,
} from '../src/objectives/medledger';
import { BaiMode, DriveState, HoldForm, ParcelState } from '../src/shared/m34state';
import {
  bikeRecord,
  carryingObjective,
  holdNeed,
  m34Hint,
  m34TargetLocked,
  refusesUse,
  repairWindow,
} from '../src/shared/m34';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain'], extra: Record<string, unknown> = {}): World {
  const w = createWorld(34, {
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
function arrive(w: World): void {
  for (let i = 0; i < 400 && w.encounter!.wave < 0; i += 1) idle(w, 1);
}
/** Takes every hostile out of the room (holds run undisturbed). */
function quiet(w: World): void {
  for (const b of w.bodies)
    if (b.team === 'enemy') {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
function put(w: World, slot: number, x: number, z: number): void {
  const h = heroOf(w, slot)!;
  h.x = x;
  h.z = z;
  h.vx = 0;
  h.vz = 0;
}
function holdFor(w: World, n: number, form = HOLD): void {
  step(w, inputs(w, PRESS));
  for (let i = 1; i < n; i += 1) step(w, inputs(w, form));
}
function itemOf(w: World, id: string) {
  const d = weaponIndex(id);
  return w.items.find((i) => i.def === d && i.state !== ItemState.Gone)!;
}
/** Picks up the item at its spot (Grab beside it). */
function grabItem(w: World, it: { x: number; z: number }, slot = 0): void {
  put(w, slot, it.x - fx(30), it.z);
  const all = Array.from({ length: players.get(w) ?? 1 }, (_, k) => (k === slot ? PRESS : IDLE));
  step(w, all);
  idle(w, 2);
  for (let i = 0; i < 60 && heroOf(w, slot)!.state === MoveState.Pickup; i += 1) idle(w, 1);
}

describe('M34b data and registry', () => {
  test('rules m34c; eight Lab rooms after Reedwater; objective items and provisions', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ARENAS.map((a) => a.id);
    const first = ids.indexOf('lab-m34-convoy-drive');
    expect(first).toBeGreaterThan(
      ids.findLastIndex((id) => id.startsWith('rw-') || id.startsWith('reedwater.')),
    );
    expect(ids.slice(first, first + 8)).toEqual([
      'lab-m34-convoy-drive',
      'lab-m34-six-cases',
      'lab-m34-wheel-repair',
      'lab-m34-cargo-frame',
      'lab-m34-road-clearance',
      'lab-m34-tunnel-lights',
      'lab-m34-beacon-parcel',
      'lab-m34-pantry',
    ]);
    for (const id of ['medicine-case', 'relief-parcel']) {
      const w = WEAPONS[weaponIndex(id)]!;
      expect(w.class).toBe('objective');
      expect(refusesUse(weaponIndex(id))).toBe(true);
    }
    expect(WEAPONS[weaponIndex('medicine-case')]!.objective?.ledger).toBe('case');
    expect(WEAPONS[weaponIndex('relief-parcel')]!.objective?.ledger).toBe('none');
    for (const id of [
      'ginger-chicken-congee',
      'salted-plum-drink',
      'sesame-peanut-cake',
      'clinic-route-lunchbox',
    ])
      expect(WEAPONS[weaponIndex(id)]!.class).toBe('provision');
    // An ordinary weapon is not an objective item.
    expect(refusesUse(weaponIndex('tire-iron'))).toBe(false);
  });

  test('worlds without M34 systems have no m34 state', () => {
    const w = lab('lab-m32-torch');
    arrive(w);
    expect(w.m34).toBeUndefined();
  });
});

describe('the clinic truck on its route', () => {
  test('drives anchor to anchor, waits for hostiles in its zone, regroups for heroes behind', () => {
    const w = lab('lab-m34-convoy-drive');
    arrive(w);
    const t = w.m34!.truck!;
    expect(t.state).toBe(DriveState.Parked);
    expect(w.m34!.bai?.mode).toBe(BaiMode.Cab);
    quiet(w);
    // Escort it: the hero walks beside the truck.
    const seen = new Set<number>();
    for (let i = 0; i < 2000 && t.anchor < 1; i += 1) {
      put(w, 0, t.x, t.z + fx(60));
      idle(w, 1);
      seen.add(t.state);
    }
    expect(t.anchor).toBe(1);
    expect(seen.has(DriveState.Driving)).toBe(true);
    // A hostile in its zone: it waits (never pushes through a fight).
    idle(w, 2);
    const foe = w.bodies.find((b) => b.team === 'enemy' && !b.ko)!;
    foe.x = t.x + fx(300);
    foe.z = t.z;
    put(w, 0, t.x, t.z + fx(60));
    idle(w, 2);
    expect(t.state).toBe(DriveState.Waiting);
    expect(t.speed).toBe(0);
    quiet(w);
    // Heroes far behind: it regroups (stops) and never leaves them.
    put(w, 0, t.x - fx(1500), t.z);
    for (let i = 0; i < 60; i += 1) {
      heroOf(w, 0)!.x = t.x - fx(1500);
      idle(w, 1);
    }
    expect(t.state).toBe(DriveState.Regrouping);
    expect(t.speed).toBe(0);
    const x = t.x;
    idle(w, 30);
    expect(t.x).toBe(x);
  });

  test('the truck never moves the heroes (no collision) and reaches the last anchor', () => {
    const w = lab('lab-m34-convoy-drive');
    arrive(w);
    quiet(w);
    const t = w.m34!.truck!;
    for (let i = 0; i < 6000 && t.anchor < 4; i += 1) {
      put(w, 0, t.x, t.z + fx(40));
      idle(w, 1);
      quiet(w);
    }
    expect(t.anchor).toBe(4);
    expect(t.state).toBe(DriveState.Parked);
    expect(t.x).toBe(fx(6500));
  });
});

describe('objective items', () => {
  test('racked cases cannot be grabbed; a dropped case is grab-only at walking pace', () => {
    const w = lab('lab-m34-six-cases');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    expect(s.cases.length).toBe(6);
    const h = heroOf(w, 0)!;
    for (const k of s.cases) {
      const it = w.items.find((i) => i.id === k.item)!;
      expect(k.racked).toBe(true);
      expect(it.y).toBeGreaterThan(0);
      expect(pickupEligible(w, h, it)).toBe(false);
    }
    // Unrack one by hand (as a snatch drop would) and pick it up.
    const k = s.cases[0]!;
    k.racked = false;
    const it = w.items.find((i) => i.id === k.item)!;
    it.x = fx(1000);
    it.z = fx(860);
    it.y = 0;
    grabItem(w, it);
    expect(carryingObjective(w, h)).toBe(true);
    // Walking pace only: no dash or jump, attacks do nothing.
    const x0 = h.x;
    for (let i = 0; i < 30; i += 1)
      step(w, [
        { ...IDLE, moveX: 1, held: ActionBit.Attack, pressed: ActionBit.Attack | ActionBit.Jump },
      ]);
    expect(h.state).not.toBe(MoveState.Air);
    expect(carryingObjective(w, h)).toBe(true);
    expect(h.x - x0).toBeGreaterThan(0);
    expect(h.x - x0).toBeLessThan(fx(30 * 6));
    // Interact away from the hatch sets it down (never thrown).
    step(w, [PRESS]);
    idle(w, 2);
    expect(carryingObjective(w, h)).toBe(false);
    expect(it.state).toBe(ItemState.Ground);
    expect(it.vx).toBe(0);
  });

  test('beside the side hatch a case goes back into the rack', () => {
    const w = lab('lab-m34-six-cases');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    const k = s.cases[2]!;
    k.racked = false;
    const it = w.items.find((i) => i.id === k.item)!;
    it.x = fx(1200);
    it.z = fx(800);
    it.y = 0;
    grabItem(w, it);
    put(w, 0, s.truck!.x + fx(-40), s.truck!.z + fx(40));
    holdFor(w, 40);
    idle(w, 2);
    expect(k.racked).toBe(true);
    expect(carryingObjective(w, heroOf(w, 0)!)).toBe(false);
  });

  test('a hero hit while carrying sets the case down at a legal spot', () => {
    const w = lab('lab-m34-six-cases');
    arrive(w);
    quiet(w);
    const k = w.m34!.cases[1]!;
    k.racked = false;
    const it = w.items.find((i) => i.id === k.item)!;
    it.x = fx(1000);
    it.z = fx(860);
    it.y = 0;
    grabItem(w, it);
    const h = heroOf(w, 0)!;
    expect(carryingObjective(w, h)).toBe(true);
    enter(h, MoveState.Hitstun, 20);
    idle(w, 1);
    expect(carryingObjective(w, h)).toBe(false);
    expect(it.state).toBe(ItemState.Ground);
    expect(w.m34!.ledger.cases[1]!.custody).toBe(Custody.Secured);
  });

  test('co-op: two heroes on the same case on the same frame, the lower slot wins', () => {
    const w = lab('lab-m34-six-cases', ['mountain', 'river']);
    arrive(w);
    quiet(w);
    const k = w.m34!.cases[0]!;
    k.racked = false;
    const it = w.items.find((i) => i.id === k.item)!;
    it.x = fx(1000);
    it.z = fx(860);
    it.y = 0;
    put(w, 0, it.x - fx(30), it.z);
    put(w, 1, it.x + fx(30), it.z);
    step(w, [PRESS, PRESS]);
    idle(w, 2);
    expect(heldItem(w, heroOf(w, 0)!)?.id).toBe(it.id);
    expect(heldItem(w, heroOf(w, 1)!)).toBeUndefined();
  });
});

describe('the snatch', () => {
  function snatch(w: World): { carrier: number; ledger: number } {
    arrive(w);
    for (let i = 0; i < 3000; i += 1) {
      const k = w.m34!.cases.find((c) => c.carrier !== 0);
      if (k) return { carrier: k.carrier, ledger: k.ledger };
      put(w, 0, fx(600), fx(900));
      idle(w, 1);
    }
    throw new Error('no snatch');
  }

  test('interrupting the carrier drops the case Intact; a hero Grab recovers it (locked)', () => {
    const w = lab('lab-m34-six-cases');
    const { carrier, ledger } = snatch(w);
    const l = w.m34!.ledger.cases[ledger]!;
    expect(l.custody).toBe(Custody.Displaced);
    const f = w.bodies.find((b) => b.id === carrier)!;
    enter(f, MoveState.Hitstun, 20);
    idle(w, 1);
    const k = w.m34!.cases.find((c) => c.ledger === ledger)!;
    expect(k.carrier).toBe(0);
    const it = w.items.find((i) => i.id === k.item)!;
    expect(it.state).toBe(ItemState.Ground);
    expect(w.m34!.ledger.cases[ledger]!.seal).toBe(Seal.Intact);
    quiet(w);
    grabItem(w, it);
    expect(w.m34!.ledger.cases[ledger]!.custody).toBe(Custody.Recovered);
    expect(w.m34!.ledger.cases[ledger]!.locked).toBe(true);
  });

  test('a carrier reaching the room edge sends the case to the recovery node, Scuffed', () => {
    const w = lab('lab-m34-six-cases');
    const { carrier, ledger } = snatch(w);
    const f = w.bodies.find((b) => b.id === carrier)!;
    for (
      let i = 0;
      i < 2000 && w.m34!.cases.find((c) => c.ledger === ledger)!.carrier !== 0;
      i += 1
    ) {
      put(w, 0, fx(1500), fx(700));
      idle(w, 1);
    }
    void f;
    const k = w.m34!.cases.find((c) => c.ledger === ledger)!;
    expect(k.carrier).toBe(0);
    expect(w.m34!.ledger.cases[ledger]!.seal).toBe(Seal.Scuffed);
    const it = w.items.find((i) => i.id === k.item)!;
    expect(Math.abs(it.x - fx(2950))).toBeLessThan(fx(200));
  });
});

describe('holds on the truck', () => {
  test('the wheel repair: progress kept across a hit, never reset, completes once', () => {
    const w = lab('lab-m34-wheel-repair');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    // The truck is Damaged from an earlier impact (the room starts the repair at Damaged).
    s.ledger = { ...s.ledger, vehicle: VehicleState.Damaged };
    const spot = { x: s.truck!.x + fx(-220), z: s.truck!.z + fx(40) };
    put(w, 0, spot.x, spot.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Repair);
    holdFor(w, 100);
    const t = s.targets[0]!;
    expect(t.progress).toBeGreaterThan(90);
    // A hostile hit pauses it: progress kept, an incident recorded.
    const foe = w.bodies.find((b) => b.team === 'enemy')!;
    foe.x = spot.x + fx(100);
    foe.z = spot.z;
    enter(heroOf(w, 0)!, MoveState.Hitstun, 10);
    idle(w, 1);
    const kept = t.progress;
    expect(kept).toBeGreaterThan(90);
    expect(t.interrupts).toBe(1);
    expect(s.ledger.repairs[WHEEL]!.interruptions).toBe(1);
    quiet(w);
    idle(w, 20);
    put(w, 0, spot.x, spot.z);
    holdFor(w, 240 - kept + 5);
    idle(w, 2);
    expect(t.state).toBe(2);
    expect(s.ledger.repairs[WHEEL]!.state).toBe(RepairState.Completed);
    expect(s.ledger.vehicle).toBe(VehicleState.Stabilized);
    // Completed never reopens.
    put(w, 0, spot.x, spot.z);
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
  });

  test('the Tire Iron halves the repair; Bai Jing comes to the repair beside the hero', () => {
    const w = lab('lab-m34-wheel-repair');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    grabItem(w, itemOf(w, 'tire-iron'));
    const h = heroOf(w, 0)!;
    expect(holdNeed(w, h, 0, false)).toBe(120);
    idle(w, 200);
    expect([BaiMode.Stand, BaiMode.Walk]).toContain(s.bai!.mode);
    const spot = { x: s.truck!.x + fx(-220), z: s.truck!.z + fx(40) };
    put(w, 0, spot.x, spot.z);
    holdFor(w, 125);
    idle(w, 2);
    expect(s.targets[0]!.state).toBe(2);
  });

  test('solo: a running repair holds every hostile channel (the protected window)', () => {
    const w = lab('lab-m34-cargo-frame');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    s.ledger = { ...s.ledger, vehicle: VehicleState.Damaged };
    put(w, 0, s.truck!.x + fx(-340), s.truck!.z + fx(40));
    holdFor(w, 10);
    expect(repairWindow(w)).toBe(true);
  });

  test('condition: only the vehicle role damages it, and never after the frame repair', () => {
    const w = lab('lab-m34-cargo-frame');
    arrive(w);
    const s = w.m34!;
    expect(s.ledger.vehicle).toBe(VehicleState.Roadworthy);
    // Let the dummy work its warned mallet strike.
    for (let i = 0; i < 4000 && s.ledger.vehicle === VehicleState.Roadworthy; i += 1) {
      put(w, 0, fx(400), fx(900));
      idle(w, 1);
    }
    expect(s.ledger.vehicle).toBe(VehicleState.Damaged);
    expect(m34TargetLocked(w, { vehicle: true })).toBe(true);
    quiet(w);
    put(w, 0, s.truck!.x + fx(-340), s.truck!.z + fx(40));
    holdFor(w, 305);
    idle(w, 2);
    expect(s.ledger.repairs[FRAME]!.state).toBe(RepairState.Completed);
    expect(s.ledger.vehicle).toBe(VehicleState.Stabilized);
    expect(m34TargetLocked(w, { vehicle: true })).toBe(true);
  });
});

describe('road clearance, lights, beacon, parcel', () => {
  test('clearing reopens the road and the truck drives on; the fallback is empty-handed', () => {
    const w = lab('lab-m34-road-clearance');
    arrive(w);
    quiet(w);
    const s = w.m34!;
    idle(w, 200);
    put(w, 0, s.truck!.x, s.truck!.z + fx(40));
    idle(w, 2);
    expect(s.truck!.state).toBe(DriveState.Waiting);
    put(w, 0, fx(2000), fx(860));
    expect(m34Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Clear);
    holdFor(w, 20);
    expect(s.ledger.obstructions[0]!.state).toBe(Clearance.BeingCleared);
    holdFor(w, 140);
    idle(w, 2);
    expect(s.ledger.obstructions[0]!.state).toBe(Clearance.Reopened);
    put(w, 0, s.truck!.x + fx(200), s.truck!.z + fx(40));
    idle(w, 10);
    expect(s.truck!.state).toBe(DriveState.Driving);

    const v = lab('lab-m34-road-clearance');
    arrive(v);
    quiet(v);
    put(v, 0, fx(1700), fx(780));
    holdFor(v, 245);
    idle(v, 2);
    expect(v.m34!.targets[0]!.state).toBe(2);
    expect(v.m34!.targets[0]!.fallback).toBe(true);
    expect(v.m34!.ledger.obstructions[0]!.fallback).toBe(true);
  });

  test('tunnel lights; the beacon in segments; the parcel delivered at the locker', () => {
    const w = lab('lab-m34-tunnel-lights');
    arrive(w);
    quiet(w);
    put(w, 0, fx(900), fx(700));
    holdFor(w, 125);
    idle(w, 2);
    expect(w.m34!.lights).toBe(true);

    const b = lab('lab-m34-beacon-parcel');
    arrive(b);
    quiet(b);
    put(b, 0, fx(900), fx(700));
    holdFor(b, 130);
    idle(b, 2);
    const beacon = b.m34!.targets[0]!;
    expect(beacon.progress).toBeGreaterThan(120);
    expect(beacon.state).not.toBe(2);
    holdFor(b, 240);
    idle(b, 2);
    expect(beacon.state).toBe(2);
    grabItem(b, itemOf(b, 'relief-parcel'));
    expect(carryingObjective(b, heroOf(b, 0)!)).toBe(true);
    put(b, 0, fx(3900), fx(700));
    holdFor(b, 65);
    idle(b, 2);
    expect(b.m34!.parcel).toBe(ParcelState.Delivered);
    expect(carryingObjective(b, heroOf(b, 0)!)).toBe(false);
  });

  test('the toggle form: one press starts, one press stops; reduced input runs on its own', () => {
    const w = lab('lab-m34-tunnel-lights', ['mountain'], { holdForm: HoldForm.Toggle });
    arrive(w);
    quiet(w);
    put(w, 0, fx(900), fx(700));
    step(w, [PRESS]);
    idle(w, 50);
    expect(w.m34!.targets[0]!.progress).toBeGreaterThan(40);
    step(w, [PRESS]);
    const p = w.m34!.targets[0]!.progress;
    idle(w, 10);
    expect(w.m34!.targets[0]!.progress).toBe(p);

    const r = lab('lab-m34-tunnel-lights', ['mountain'], { holdForm: HoldForm.Reduced });
    arrive(r);
    quiet(r);
    put(r, 0, fx(900), fx(700));
    step(r, [PRESS]);
    idle(r, 125);
    expect(r.m34!.lights).toBe(true);
  });
});

describe('bikes across the two mounted sections', () => {
  test('exact Stability carries over; a bike at zero is lost for the run (solo and co-op)', () => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const a = createWorld(34, {
        pursuit: 'broken-road-track',
        difficulty: 'medium',
        heroes,
        cheats: { hero: [SAFE, SAFE], session: 0 },
      });
      players.set(a, heroes.length);
      idle(a, 30);
      const riders = a.pursuit!.riders;
      riders[0]!.stability = 37;
      if (riders[1]) riders[1].stability = 0;
      const rec = bikeRecord(a);
      expect(rec[0]).toEqual({ available: true, stability: 37, parkedAt: 0 });
      if (heroes.length === 2) expect(rec[1]!.available).toBe(false);
      const b = createWorld(35, {
        pursuit: 's4-broken-road',
        difficulty: 'medium',
        heroes,
        cheats: { hero: [SAFE, SAFE], session: 0 },
        bikes: rec,
      });
      players.set(b, heroes.length);
      idle(b, 1);
      expect(b.pursuit!.riders[0]!.stability).toBe(37);
      if (heroes.length === 2) expect(b.pursuit!.riders[1]!.state).toBe(6);
      // A lost bike stays lost.
      expect(bikeRecord(b, rec)[1]?.available ?? true).toBe(heroes.length === 1);
    }
  });
});

describe('the Medicine Road pantry', () => {
  test('the four provisions heal or fill like M30 provisions', () => {
    const w = lab('lab-m34-pantry');
    arrive(w);
    quiet(w);
    const h = heroOf(w, 0)!;
    h.health = Math.trunc(h.health / 3);
    const before = h.health;
    const congee = itemOf(w, 'ginger-chicken-congee');
    grabItem(w, congee);
    idle(w, 120);
    expect(h.health).toBeGreaterThan(before);
  });
});

describe('determinism and the snapshot', () => {
  test('same inputs, same hash; the snapshot round-trips the M34 state', () => {
    const run = () => {
      const w = lab('lab-m34-six-cases', ['mountain', 'river']);
      for (let i = 0; i < 900; i += 1)
        step(w, [i % 7 === 0 ? PRESS : { ...IDLE, moveX: i % 200 < 100 ? 1 : -1 }, IDLE]);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(a.m34).toBeDefined();
    const r = restoreWorld(snapshotWorld(a));
    expect(hashWorld(r)).toBe(hashWorld(a));
    step(a, [IDLE, IDLE]);
    step(r, [IDLE, IDLE]);
    expect(hashWorld(r)).toBe(hashWorld(a));
  });
});
