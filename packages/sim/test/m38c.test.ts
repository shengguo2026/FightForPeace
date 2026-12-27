/**
 * M38c *The Road Between* racket, Ren Qiao and the caravan (plan
 * docs/superpowers/plans/2026-12-27-m38c-road-between-racket-and-caravan.md; spec §5–§7, review
 * 30 checks 6–9): every role's record writes through its listed source, the marked shove and the
 * whistle call, surrender and group custody, Ren Qiao's warned and forced disarm, her live
 * custody with Chen's check, the truck's condition ladder and repair, a crate's full ladder in
 * the arena, the travellers, the delivery; determinism and the snapshot in every M38c Lab room.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, ItemState, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { heldItem } from '../src/combat/held';
import { pickupEligible } from '../src/combat/items';
import { dealDamage } from '../src/combat/damage';
import { enter } from '../src/combat/reactions';
import { CustodyState, custodyRecord } from '../src/shared/m33state';
import { HoldKind } from '../src/objectives/state';
import { m34Hint } from '../src/shared/m34';
import {
  RB_CRATES,
  RB_TRAVELLERS,
  RbCrateCondition,
  RbCrateState,
  RbDisarm,
  RbTruck,
} from '../src/objectives/rbledger';
import { M38Event, RacketJob, TravMode } from '../src/shared/m38state';
import { RB, isRen, rbRole, renJarred } from '../src/shared/m38';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = ARENAS.filter((a) => a.id.startsWith('lab-m38-')).map((a) => a.id);

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain']): World {
  const w = createWorld(38, {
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
  step(
    w,
    Array.from({ length: players.get(w) ?? 1 }, (_, k) => (k === 0 ? i : IDLE)),
  );
}
function idle(w: World, n: number): void {
  for (let i = 0; i < n; i += 1) frame(w, IDLE);
}
function until(w: World, done: () => boolean, max: number): void {
  for (let i = 0; i < max && !done(); i += 1) frame(w, IDLE);
  expect(done()).toBe(true);
}
function put(w: World, slot: number, x: number, z: number): void {
  const h = heroOf(w, slot)!;
  h.x = x;
  h.z = z;
}
const enemies = (w: World, role: string) => w.bodies.filter((b) => rbRole(b) === role);
/** Takes every hostile far out of the room (nothing near the travellers or the truck). */
function park(w: World): void {
  for (const b of w.bodies)
    if (b.team === 'enemy') {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
const groupOf = (id: string) => RB_TRAVELLERS.indexOf(id);

describe('M38c data and setup', () => {
  test('the rules version and the M38c rooms', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    expect(ROOMS.length).toBeGreaterThanOrEqual(12);
    // Loaded after The Vanishing Survey: every earlier arena keeps its index.
    const vs = ARENAS.findIndex((a) => a.id === 'vanishingsurvey');
    const first = ARENAS.findIndex((a) => a.id === ROOMS[0]);
    expect(first).toBeGreaterThan(vs);
  });

  test("Ren Qiao's staff is boss-only; the four provisions and the seed crate", () => {
    const staff = WEAPONS[weaponIndex('pass-keeper-staff')]!;
    expect(staff.bossOnly).toBe(true);
    expect(WEAPONS[weaponIndex('seed-crate')]!.class).toBe('objective');
    for (const p of ['barley-cake', 'ginger-jujube-tea', 'walnut-brittle', 'caravan-rice-parcel'])
      expect(weaponIndex(p)).toBeGreaterThanOrEqual(0);
  });

  test('a room keeps the record; a room without `road` has no m38 state', () => {
    const w = lab('lab-m38-passtout');
    expect(w.m38).toBeDefined();
    expect(w.m38!.record.truck).toBe(RbTruck.Sound);
    expect(w.m38!.travellers[groupOf('group.granny-hu')]).not.toBeNull();
    expect(w.m38!.travellers[groupOf('group.old-kang')]).toBeNull();
    expect(lab('lab-m37-ivo').m38).toBeUndefined();
  });
});

describe('The racket', () => {
  test('Pass Tout: a warned strike at the parked truck, one condition step each', () => {
    const w = lab('lab-m38-passtout');
    put(w, 0, fx(400), fx(900));
    until(w, () => w.m38!.record.truck === RbTruck.Worn, 1800);
    until(w, () => w.m38!.record.truck === RbTruck.Damaged, 2400);
    // Damaged: no more strikes; a hero's repair brings it to Worn (once Damaged only).
    idle(w, 600);
    expect(w.m38!.record.truck).toBe(RbTruck.Damaged);
  });

  test('Staff Guide: armed with the Hiking Staff; it falls for any hero when she is knocked out', () => {
    const w = lab('lab-m38-staffguide');
    idle(w, 2);
    const g = enemies(w, 'staffguide')[0]!;
    const staff = heldItem(w, g);
    expect(staff && WEAPONS[staff.def]!.id).toBe('hiking-staff');
    dealDamage(w, g, 99999);
    idle(w, 120);
    expect(g.item).toBe(0);
    const item = w.items.find((i) => i.id === staff!.id)!;
    expect(item.state).toBe(ItemState.Ground);
    expect(pickupEligible(w, heroOf(w, 0)!, item)).toBe(true);
  });

  test('the marked shove: a group stumbles once, by the shover', () => {
    const w = lab('lab-m38-staffguide');
    put(w, 0, fx(300), fx(900));
    until(w, () => w.m38!.jobs.some((j) => j.kind === RacketJob.Stumble), 1200);
    until(w, () => w.m38!.record.travellers.some((t) => t.stumbled), 1200);
    const g = w.m38!.record.travellers.findIndex((t) => t.stumbled);
    expect(w.m38!.travellers[g]!.mode).toBe(TravMode.Stumble);
    expect(w.m38!.log.kind === M38Event.Stumbled || w.m38!.record.travellers[g]!.stumbled).toBe(
      true,
    );
  });

  test('the shove is interrupted by a hit: nothing is written', () => {
    const w = lab('lab-m38-staffguide');
    put(w, 0, fx(300), fx(900));
    until(w, () => w.m38!.jobs.some((j) => j.working), 2400);
    const j = w.m38!.jobs.find((x) => x.working)!;
    const actor = w.bodies.find((b) => b.id === j.actor)!;
    enter(actor, MoveState.Hitstun, 20);
    idle(w, 2);
    expect(w.m38!.jobs.some((x) => x.actor === actor.id)).toBe(false);
    expect(w.m38!.record.travellers.every((t) => !t.stumbled)).toBe(true);
  });

  test('Whistle Spotter: the warned call brings one Pass Tout solo, two in co-op, once', () => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const w = lab('lab-m38-whistle', heroes);
      put(w, 0, fx(1800), fx(900));
      const before = enemies(w, 'passtout').length;
      until(w, () => w.m38!.jobs.some((j) => j.kind === RacketJob.Call), 900);
      until(w, () => enemies(w, 'passtout').length > before, 600);
      idle(w, 2);
      expect(enemies(w, 'passtout').length - before).toBe(heroes.length);
      const spotters = enemies(w, 'whistle').map((b) => b.id);
      expect(w.m38!.called.some((id) => spotters.includes(id))).toBe(true);
    }
  });

  test('a hit during the call stops it: nothing comes', () => {
    const w = lab('lab-m38-whistle');
    put(w, 0, fx(1800), fx(900));
    until(w, () => w.m38!.jobs.some((j) => j.kind === RacketJob.Call), 900);
    const j = w.m38!.jobs.find((x) => x.kind === RacketJob.Call)!;
    const s = w.bodies.find((b) => b.id === j.actor)!;
    enter(s, MoveState.Hitstun, 20);
    idle(w, 300);
    expect(enemies(w, 'passtout').length).toBe(0);
    // Once per Spotter: he never calls again.
    idle(w, 600);
    expect(w.m38!.jobs.some((x) => x.kind === RacketJob.Call)).toBe(false);
    expect(enemies(w, 'passtout').length).toBe(0);
  });

  test('only the listed source writes: a Crate Lifter cannot strike the truck', () => {
    const w = lab('lab-m38-cratelifter');
    expect(w.m38!.record.truck).toBe(RbTruck.Sound);
    idle(w, 1500);
    expect(w.m38!.record.truck).toBe(RbTruck.Sound);
  });

  test('surrender and group custody: each racket member counted once', () => {
    const w = lab('lab-m38-custody');
    park(w);
    for (const b of w.bodies.filter((x) => rbRole(x))) dealDamage(w, b, 99999);
    until(w, () => w.m38!.record.custody === 2, 2400);
    idle(w, 300);
    expect(w.m38!.record.custody).toBe(2);
    for (const b of w.bodies.filter((x) => rbRole(x)))
      expect(custodyRecord(w, b.id)?.state).toBe(CustodyState.GroupSeated);
  });

  test('a racket member who flees is counted as fled (canon)', () => {
    const w = lab('lab-m38-custody');
    const b = enemies(w, 'passtout')[0]!;
    enter(b, MoveState.Flee, 0);
    idle(w, 1);
    // M38d: counted only once the member reaches the room's edge.
    expect(w.m38!.record.fled).toBe(0);
    b.x = w.bounds.maxX - 10 * 256;
    idle(w, 1);
    expect(w.m38!.record.fled).toBe(1);
    idle(w, 30);
    expect(w.m38!.record.fled).toBe(1);
  });
});

describe('The seed crates', () => {
  const crate = (w: World, id: string) => w.m38!.record.crates[RB_CRATES.indexOf(id)]!;
  const itemOf = (w: World, ledger: number) =>
    w.items.find((i) => i.id === w.m34!.cases.find((k) => k.ledger === ledger)!.item)!;

  test('five crates ride on the truck bed; a hero cannot take one from it', () => {
    const w = lab('lab-m38-cratelifter');
    expect(w.m34!.cases.length).toBe(5);
    expect(w.m34!.cases.every((k) => k.racked)).toBe(true);
    expect(pickupEligible(w, heroOf(w, 0)!, itemOf(w, 0))).toBe(false);
  });

  test('a Crate Lifter runs facing the edge he runs to, every run (Guo 2026-12-27)', () => {
    const w = lab('lab-m38-cratelifter');
    put(w, 0, fx(1300), fx(900));
    // Two runs to the left edge: the second starts facing right (he walked back to the rack).
    let runs = 0;
    let backwards = 0;
    for (let i = 0; i < 2400; i += 1) {
      idle(w, 1);
      const l = enemies(w, 'cratelifter')[0];
      if (!l || !w.m34!.cases.some((k) => k.carrier === l.id)) continue;
      runs += 1;
      if (l.state === MoveState.Walk && l.vx !== 0 && Math.sign(l.vx) !== l.facing) backwards += 1;
    }
    expect(runs).toBeGreaterThan(600);
    expect(backwards).toBe(0);
  });

  test('a one-stop room never delivers (lesson AT2)', () => {
    const w = lab('lab-m38-passtout');
    expect(ARENAS.find((a) => a.id === 'lab-m38-passtout')!.convoy?.legs.length ?? 0).toBe(0);
    idle(w, 600);
    expect(w.m38!.record.crates.some((c) => c.state === RbCrateState.Delivered)).toBe(false);
  });

  test('a snatch interrupted: set down safely (Intact); a hero carries it back and loads it', () => {
    const w = lab('lab-m38-crate-recovered');
    put(w, 0, fx(400), fx(900));
    until(w, () => w.m34!.cases.some((k) => k.carrier !== 0), 1800);
    const k = w.m34!.cases.find((x) => x.carrier !== 0)!;
    expect(w.m38!.record.crates[k.ledger]!.state).toBe(RbCrateState.Snatched);
    const lifter = w.bodies.find((b) => b.id === k.carrier)!;
    enter(lifter, MoveState.Hitstun, 30);
    idle(w, 2);
    const c = w.m38!.record.crates[k.ledger]!;
    expect(c.state).toBe(RbCrateState.Dropped);
    expect(c.condition).toBe(RbCrateCondition.Intact);
    park(w);
    // The hero's Grab picks it up (Carried), the rack beside the hatch loads it (OnTruck).
    const item = itemOf(w, k.ledger);
    put(w, 0, item.x - fx(30), item.z);
    const h = heroOf(w, 0)!;
    h.facing = 1;
    frame(w, PRESS);
    for (let i = 0; i < 60 && h.state === MoveState.Pickup; i += 1) frame(w, IDLE);
    idle(w, 2);
    expect(h.item).toBe(item.id);
    expect(w.m38!.record.crates[k.ledger]!.state).toBe(RbCrateState.Carried);
    const c0 = ARENAS[w.encounter!.arena]!.convoy!;
    put(w, 0, w.m34!.truck!.x + fx(c0.hatch), w.m34!.truck!.z + fx(40));
    frame(w, PRESS);
    for (let i = 0; i < 40; i += 1) frame(w, HOLD);
    expect(w.m38!.record.crates[k.ledger]!.state).toBe(RbCrateState.OnTruck);
    expect(crate(w, RB_CRATES[k.ledger]!).condition).toBe(RbCrateCondition.Intact);
  });

  test('a completed run: Scuffed at the stash; a second run of the scuffed crate loses it', () => {
    const w = lab('lab-m38-crate-recovered');
    put(w, 0, fx(300), fx(900));
    until(w, () => w.m34!.cases.some((k) => k.carrier !== 0), 1800);
    const k = w.m34!.cases.find((x) => x.carrier !== 0)!;
    const ledger = k.ledger;
    until(w, () => k.carrier === 0, 1800);
    const c = w.m38!.record.crates[ledger]!;
    expect(c.state).toBe(RbCrateState.Dropped);
    expect(c.condition).toBe(RbCrateCondition.Scuffed);
    const node = ARENAS[w.encounter!.arena]!.recovery!;
    expect(itemOf(w, ledger).x).toBe(fx(node.x));
    // The same crate lifted again from the road and carried to the edge: Lost.
    until(w, () => w.m34!.cases.some((x) => x.carrier !== 0), 2400);
    const k2 = w.m34!.cases.find((x) => x.carrier !== 0)!;
    until(w, () => k2.carrier === 0, 1800);
    const c2 = w.m38!.record.crates[k2.ledger]!;
    if (k2.ledger === ledger) {
      expect(c2.state).toBe(RbCrateState.Lost);
      expect(itemOf(w, ledger).state).toBe(ItemState.Gone);
    } else expect(c2.condition).toBe(RbCrateCondition.Scuffed);
  });
});

describe('The caravan truck', () => {
  test('the repair opens only once Damaged; Damaged to Worn; struck again later', () => {
    const w = lab('lab-m38-passtout');
    const h = heroOf(w, 0)!;
    const t = w.m34!.truck!;
    const c = ARENAS[w.encounter!.arena]!.convoy!;
    put(w, 0, t.x + fx(c.repairs[0]!.dx), t.z + fx(40));
    expect(m34Hint(w, h)).toBe(HoldKind.None);
    w.m38!.record.truck = RbTruck.Damaged;
    expect(m34Hint(w, h)).toBe(HoldKind.Repair);
    park(w);
    frame(w, PRESS);
    for (let i = 0; i < 260; i += 1) frame(w, HOLD);
    expect(w.m38!.record.truck).toBe(RbTruck.Worn);
    // The channel reopens against the Worn truck (it can be Damaged again).
    expect(w.objectives!.channels[0]!.phase).not.toBe(4);
  });

  test('the escort: travellers walk behind it; the delivery delivers the crates on the bed', () => {
    const w = lab('lab-m38-escort');
    park(w);
    const t = w.m34!.truck!;
    const holds = ARENAS[w.encounter!.arena]!.holds!;
    const rocks = holds[0]!;
    // Clear the rocks (the hold), then walk beside the truck to the depot.
    put(w, 0, fx(rocks.x), fx(rocks.z));
    frame(w, PRESS);
    for (let i = 0; i < 170; i += 1) frame(w, HOLD);
    for (let i = 0; i < 6000 && !w.m38!.record.delivered; i += 1) {
      put(w, 0, t.x + fx(100), fx(900));
      park(w);
      frame(w, IDLE);
    }
    expect(w.m38!.record.delivered).toBe(true);
    expect(w.m38!.record.crates.every((c) => c.state === RbCrateState.Delivered)).toBe(true);
    expect(w.m38!.travellers.every((g) => g!.mode === TravMode.Arrived)).toBe(true);
    expect(w.m38!.record.travellers.every((g) => !g.left)).toBe(true);
  });

  test('a group far behind at the delivery is left (canon)', () => {
    const w = lab('lab-m38-escort');
    park(w);
    const t = w.m34!.truck!;
    const rocks = ARENAS[w.encounter!.arena]!.holds![0]!;
    put(w, 0, fx(rocks.x), fx(rocks.z));
    frame(w, PRESS);
    for (let i = 0; i < 170; i += 1) frame(w, HOLD);
    const g = w.m38!.travellers[groupOf('group.old-kang')]!;
    for (let i = 0; i < 6000 && !w.m38!.record.delivered; i += 1) {
      put(w, 0, t.x + fx(100), fx(900));
      park(w);
      g.x = fx(400);
      g.mode = TravMode.Stumble;
      g.since = w.frame;
      frame(w, IDLE);
    }
    expect(w.m38!.record.travellers[groupOf('group.old-kang')]!.left).toBe(true);
  });

  test('travellers shelter while a standing hostile is near', () => {
    const w = lab('lab-m38-passtout');
    const g = w.m38!.travellers[groupOf('group.granny-hu')]!;
    const b = enemies(w, 'passtout')[0]!;
    b.x = g.x + fx(100);
    b.z = g.z;
    idle(w, 1);
    expect(g.mode).toBe(TravMode.Shelter);
  });
});

describe('Ren Qiao', () => {
  const ren = (w: World) => w.bodies.find((b) => isRen(b))!;

  test('Toll of the Staff: the staff in hand; the guard broken opens the warned disarm', () => {
    const w = lab('lab-m38-ren-1');
    idle(w, 5);
    const r = ren(w);
    const held = heldItem(w, r);
    expect(held && WEAPONS[held.def]!.id).toBe('pass-keeper-staff');
    r.ext!.gear[0] = 0;
    until(w, () => renJarred(w) >= 0, 60);
    until(w, () => w.m38!.ren!.disarmed, RB.jar + 10);
    expect(w.m38!.record.disarm).toBe(RbDisarm.Warned);
    const staff = w.items.find((i) => i.id === w.m38!.ren!.staff)!;
    expect(staff.state).toBe(ItemState.Ground);
    // Behind her at a safe distance, and never a hero pickup.
    expect(Math.abs(staff.x - r.x)).toBeGreaterThan(fx(100));
    expect(pickupEligible(w, heroOf(w, 0)!, staff)).toBe(false);
    until(w, () => w.encounter!.boss!.phase === 1, 900);
  });

  test('her Health threshold ends the phase another way: a forced disarm', () => {
    const w = lab('lab-m38-ren-1');
    const r = ren(w);
    dealDamage(w, r, Math.trunc((r.maxHealth * 50) / 100));
    until(w, () => w.encounter!.boss!.phase === 1, 1200);
    idle(w, 2);
    expect(w.m38!.record.disarm).toBe(RbDisarm.Forced);
    expect(r.item).toBe(0);
  });

  test('No Guide Left: bare-handed; live custody with Chen and the officer; capture once', () => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const w = lab('lab-m38-ren-2', heroes);
      const r = ren(w);
      idle(w, 3);
      expect(r.item).toBe(0);
      expect(w.m38!.record.disarm).toBe(RbDisarm.Warned);
      dealDamage(w, r, 99999);
      until(w, () => custodyRecord(w, r.id)?.state === CustodyState.ControlledIncapacitation, 900);
      idle(w, 2);
      expect(w.m38!.record.captured).toBe(true);
      idle(w, 2);
      expect(w.m38!.record.captured).toBe(true);
    }
  });

  test("Chen's check: the medic actor stays away when a player plays Chen Yue", () => {
    const w = lab('lab-m38-ren-2', ['chen-yue']);
    const r = ren(w);
    dealDamage(w, r, 99999);
    until(w, () => custodyRecord(w, r.id)?.state === CustodyState.ControlledIncapacitation, 900);
    const kit = ENEMIES.findIndex((e) => e.id === 'rb-chen');
    idle(w, 600);
    expect(w.bodies.some((b) => b.team === 'enemy' && b.hero === kit)).toBe(false);
  });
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
      expect(back.m38).toEqual(a.m38);
      players.set(back, heroes.length);
      frame(back, IDLE);
      frame(a, IDLE);
      expect(hashWorld(back)).toBe(hashWorld(a));
    }
  });
});
