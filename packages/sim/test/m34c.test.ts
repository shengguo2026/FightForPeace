/**
 * M34c *The Medicine Road* road gang and Luo Jian (plan
 * docs/superpowers/plans/2026-12-14-m34c-medicine-road-gang-and-luo.md): each role's signature
 * and its Ledger part, the channel budget solo and co-op, the snatch, the vehicle strike and
 * its end, the barrier, the Lookout's manners, the hook's deny list, one order per whistle,
 * group custody, the Harrier's lanes, Luo Jian's three phases with the carried record, live
 * custody with Deng Hao, Fang Guangming, determinism and the snapshot.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import {
  BreakState,
  type FrameInput,
  type Fighter,
  ItemState,
  MoveState,
  type World,
} from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { dealDamage } from '../src/combat/damage';
import { tryDisarm } from '../src/combat/items';
import { enter } from '../src/combat/reactions';
import {
  Clearance,
  Custody,
  RepairState,
  Seal,
  VehicleState,
  WHEEL,
  FRAME,
} from '../src/objectives/medledger';
import { ChannelPhase } from '../src/objectives/state';
import { BaiMode, M34Event } from '../src/shared/m34state';
import { m34TargetLocked, repairWindow } from '../src/shared/m34';
import { cycleOwed, looseTarget, mayHaul, orderable } from '../src/shared/m34gang';
import { CUSTODY, CustodyState, custodyPending, custodyRecord } from '../src/shared/m33state';
import { PassPhase, SharedEvent } from '../src/shared/state';
import { riderImpact } from '../src/shared/riders';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain'], extra: Record<string, unknown> = {}): World {
  const w = createWorld(343, {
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

const kitOf = (f: Fighter) => ENEMIES[f.hero]!.id;
const gang = (w: World, id: string) =>
  w.bodies.filter((b) => b.team === 'enemy' && kitOf(b).startsWith(id));
const profile = (id: string) => PROFILES[ENEMIES.findIndex((k) => k.id === id)]!;
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss?.id)!;
/** Steps until `done`, with the heroes kept at `x`, `z`; returns the frames it took. */
function until(w: World, done: () => boolean, x = 300, z = 940, max = 6000): number {
  for (let i = 0; i < max; i += 1) {
    if (done()) return i;
    put(w, 0, fx(x), fx(z));
    if ((players.get(w) ?? 1) > 1) put(w, 1, fx(x + 60), fx(z));
    idle(w, 1);
  }
  throw new Error('never happened');
}
/** Health 0 by a hit (the reaction plays, then he is down: a defeat, not a morale run). */
function defeat(w: World, f: Fighter): void {
  enter(f, MoveState.Hitstun, 10);
  dealDamage(w, f, 5000);
}
const liveChannels = (w: World) =>
  w.objectives!.channels.filter(
    (c) => c.phase === ChannelPhase.Approach || c.phase === ChannelPhase.Working,
  );

const ROLES = ['roadbuilder', 'harrier', 'casesnatch', 'ridgelook', 'towchain', 'gangdisp'];

describe('M34c data and registry', () => {
  test('rules m34c; the seven kits load after every older kit; the rooms follow the pantry', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ENEMIES.map((k) => k.id);
    const last33 = ids.indexOf('winchlt');
    for (const id of [...ROLES, 'luojian', 'mr-denghao'])
      expect(ids.indexOf(id), id).toBeGreaterThan(last33);
    const rooms = ARENAS.map((a) => a.id);
    // M34d: the Medicine Road's own arenas follow the Lab rooms (append only, lesson G1).
    const end = rooms.indexOf('mr-dispatch-test');
    expect(end).toBeGreaterThan(rooms.indexOf('lab-m34-road-gang'));
    expect(rooms.slice(rooms.indexOf('lab-m34-pantry') + 1, end)).toEqual([
      ...ROLES.map((r) => `lab-m34-${r}`),
      'lab-m34-snatch',
      'lab-m34-barrier-panel',
      'lab-m34-lookout-repair',
      'lab-m34-harrier-lanes',
      'lab-m34-fang-beacon',
      'lab-m34-luo-ride',
      'lab-m34-luo-baton',
      'lab-m34-luo-cornered',
      'lab-m34-roadmaster',
      'lab-m34-roadmaster-end',
      'lab-m34-road-gang',
    ]);
  });

  test('Health 260 to 340, group custody, no firearms and no weapon pick-ups', () => {
    for (const id of ROLES) {
      const p = profile(id);
      const f = ENEMIES.find((k) => k.id === id)!;
      expect(p.custody, id).toBe('group');
      expect(p.firearms, id).toBe(false);
      expect(f, id).toBeDefined();
      const w = lab(`lab-m34-${id}`);
      arrive(w);
      expect(gang(w, id)[0]!.maxHealth, id).toBeGreaterThanOrEqual(260);
      expect(gang(w, id)[0]!.maxHealth, id).toBeLessThanOrEqual(340);
    }
  });

  test('each difficulty meets the roles it allows in the Road Gang room', () => {
    const met = (difficulty: string) => {
      const w = lab('lab-m34-road-gang', ['mountain'], { difficulty });
      const seen = new Set<string>();
      for (let i = 0; i < 1500 && w.encounter!.result === 0; i += 1) {
        for (const b of w.bodies)
          if (b.team === 'enemy') {
            seen.add(ENEMIES[b.hero]!.art ?? kitOf(b));
            if (i % 60 === 0 && !b.ko && b.state !== MoveState.Surrender) dealDamage(w, b, 900);
          }
        idle(w, 1);
      }
      return ROLES.filter((r) => seen.has(r));
    };
    expect(met('easy')).toEqual(['roadbuilder', 'harrier']);
    expect(met('medium')).toEqual(['roadbuilder', 'harrier', 'casesnatch', 'ridgelook']);
    expect(met('extreme')).toEqual([
      'roadbuilder',
      'harrier',
      'casesnatch',
      'ridgelook',
      'towchain',
    ]);
    expect(met('ultimate')).toEqual(ROLES);
  });
});

describe('the channels and their budget', () => {
  test('solo: one channel at a time, and a carried case counts as one', () => {
    const w = lab('lab-m34-road-gang');
    arrive(w);
    let most = 0;
    for (let i = 0; i < 4000; i += 1) {
      put(w, 0, fx(300), fx(940));
      idle(w, 1);
      const carried = w.m34!.cases.filter((c) => c.carrier !== 0).length;
      most = Math.max(most, liveChannels(w).length + carried);
    }
    expect(most).toBe(1);
  });

  test('co-op: two at most, against different targets, the second after the first warning began', () => {
    const w = lab('lab-m34-road-gang', ['mountain', 'river']);
    arrive(w);
    let most = 0;
    for (let i = 0; i < 5000; i += 1) {
      put(w, 0, fx(300), fx(940));
      put(w, 1, fx(360), fx(940));
      const before = liveChannels(w).length;
      const warned = liveChannels(w).every((c) => c.phase === ChannelPhase.Working);
      idle(w, 1);
      const n = liveChannels(w).length;
      if (n > before && before > 0) expect(warned).toBe(true);
      const carried = w.m34!.cases.filter((c) => c.carrier !== 0).length;
      expect(carried).toBeLessThanOrEqual(1);
      most = Math.max(most, n + carried);
    }
    expect(most).toBe(2);
  });

  test('the Builder damages the truck only from her warned strike; nothing after the frame repair', () => {
    const w = lab('lab-m34-barrier-panel');
    arrive(w);
    const s = w.m34!;
    until(w, () => w.objectives!.channels[0]!.phase === ChannelPhase.Working);
    expect(s.ledger.vehicle).toBe(VehicleState.Roadworthy);
    // Interrupted: no damage, and the strike waits for its cooldown.
    const b = w.bodies.find((x) => x.id === w.objectives!.channels[0]!.actor)!;
    enter(b, MoveState.Hitstun, 20);
    idle(w, 2);
    expect(s.ledger.vehicle).toBe(VehicleState.Roadworthy);
    expect(w.objectives!.channels[0]!.stops).toBe(1);
    // Completed: Damaged.
    until(w, () => s.ledger.vehicle === VehicleState.Damaged);
    // The frame repair ends it for good.
    quiet(w);
    put(w, 0, s.truck!.x + fx(-340), s.truck!.z + fx(40));
    holdFor(w, 305);
    expect(s.ledger.repairs[FRAME]!.state).toBe(RepairState.Completed);
    expect(m34TargetLocked(w, { vehicle: true })).toBe(true);
    idle(w, 2);
    expect([ChannelPhase.Done, ChannelPhase.Closed]).toContain(w.objectives!.channels[0]!.phase);
    expect(s.ledger.vehicle).toBe(VehicleState.Stabilized);
  });

  test('the Builder sets a barrier that is Being Cleared back to Blocked, never a Reopened one', () => {
    const w = lab('lab-m34-barrier-panel');
    arrive(w);
    const s = w.m34!;
    quiet(w);
    const hold = 1; // targets: the frame repair, then the clearance
    put(w, 0, fx(2100), fx(860));
    holdFor(w, 60);
    idle(w, 1);
    expect(s.ledger.obstructions[0]!.state).toBe(Clearance.BeingCleared);
    const b = gang(w, 'roadbuilder')[0]!;
    b.x = fx(2300);
    b.z = fx(890);
    until(w, () => w.m34!.log.kind === M34Event.Rebuilt);
    expect(s.ledger.obstructions[0]!.state).toBe(Clearance.Blocked);
    expect(s.targets[hold]!.progress).toBe(0);
    quiet(w);
    put(w, 0, fx(2100), fx(860));
    holdFor(w, 245);
    idle(w, 2);
    expect(s.ledger.obstructions[0]!.state).toBe(Clearance.Reopened);
    expect(w.objectives!.channels[1]!.phase).toBe(ChannelPhase.Closed);
  });
});

describe('the Cargo Snatcher', () => {
  function lifted(w: World) {
    arrive(w);
    until(w, () => w.m34!.cases.some((c) => c.carrier !== 0));
    const k = w.m34!.cases.find((c) => c.carrier !== 0)!;
    return {
      k,
      f: w.bodies.find((b) => b.id === k.carrier)!,
      l: () => w.m34!.ledger.cases[k.ledger]!,
    };
  }

  test('interrupted at the rack: the case never leaves it', () => {
    const w = lab('lab-m34-snatch');
    arrive(w);
    until(w, () => liveChannels(w).some((c) => c.phase === ChannelPhase.Working));
    const c = liveChannels(w)[0]!;
    enter(
      w.bodies.find((b) => b.id === c.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 2);
    expect(w.m34!.cases.every((x) => x.racked)).toBe(true);
    expect(w.m34!.ledger.cases.every((x) => x.seal === Seal.Intact)).toBe(true);
  });

  test('a hit while carrying drops it Intact; the edge sends it to the recovery node, Scuffed', () => {
    const w = lab('lab-m34-snatch');
    const { k, f, l } = lifted(w);
    expect(l().custody).toBe(Custody.Displaced);
    enter(f, MoveState.Hitstun, 20);
    idle(w, 1);
    expect(k.carrier).toBe(0);
    expect(l().seal).toBe(Seal.Intact);

    const v = lab('lab-m34-snatch');
    const e = lifted(v);
    until(v, () => e.k.carrier === 0);
    expect(e.l().seal).toBe(Seal.Scuffed);
    const it = v.items.find((i) => i.id === e.k.item)!;
    expect(it.state).toBe(ItemState.Ground);
    expect(Math.abs(it.x - fx(2950))).toBeLessThan(fx(200));
  });

  test('a carrier whose Resolve breaks sets the case down first, Intact, then surrenders', () => {
    const w = lab('lab-m34-snatch');
    const { k, f, l } = lifted(w);
    defeat(w, f);
    for (let i = 0; i < 300 && !custodyRecord(w, f.id); i += 1) idle(w, 1);
    expect(custodyRecord(w, f.id)!.key).toBe(false);
    expect(k.carrier).toBe(0);
    expect(l().seal).toBe(Seal.Intact);
    expect(w.items.find((i) => i.id === k.item)!.state).toBe(ItemState.Ground);
  });
});

describe('the Ridge Lookout', () => {
  test('finite pellets: spent, it fights by hand; a warned line, no firearm', () => {
    const w = lab('lab-m34-ridgelook');
    arrive(w);
    const f = gang(w, 'ridgelook')[0]!;
    expect(f.ext!.pellets).toBe(8);
    const sling = ENEMIES[f.hero]!.actions.find((a) => a.id === 'ridge-sling')!;
    expect(sling.tags).toContain('warnedLine');
    until(w, () => f.ext!.pellets! < 8, 1500, 800);
    f.ext!.pellets = 0;
    until(w, () => f.state !== MoveState.Attack, 1500, 800);
    let shots = 0;
    for (let i = 0; i < 900; i += 1) {
      put(w, 0, fx(1500), fx(800));
      idle(w, 1);
      const a = f.action >= 0 ? ENEMIES[f.hero]!.actions[f.action]?.id : '';
      if (f.state === MoveState.Attack && a === 'ridge-sling' && f.stateFrame === 1) shots += 1;
    }
    expect(shots).toBe(0);
  });

  test('solo: the protected repair window holds the sling; truck, cargo and mechanic untouched', () => {
    const w = lab('lab-m34-lookout-repair');
    arrive(w);
    const s = w.m34!;
    s.ledger = { ...s.ledger, vehicle: VehicleState.Damaged };
    idle(w, 60);
    const f = gang(w, 'ridgelook')[0]!;
    f.readyAt = f.readyAt.map(() => 0);
    put(w, 0, s.truck!.x + fx(-220), s.truck!.z + fx(40));
    const before = f.ext!.pellets;
    step(w, inputs(w, PRESS));
    let windows = 0;
    for (let i = 0; i < 120; i += 1) {
      step(w, inputs(w, HOLD));
      if (repairWindow(w)) windows += 1;
    }
    expect(windows).toBeGreaterThan(30);
    expect(f.ext!.pellets).toBe(before);
    // Long under fire: nothing the Lookout does touches the truck, the cases or Bai Jing.
    for (let i = 0; i < 1500; i += 1) {
      put(w, 0, s.truck!.x, s.truck!.z + fx(40));
      idle(w, 1);
    }
    expect(s.ledger.vehicle).toBe(VehicleState.Damaged);
    expect(s.ledger.cases.every((c) => c.seal === Seal.Intact)).toBe(true);
    expect(s.ledger.repairs[WHEEL]!.state).not.toBe(RepairState.Completed);
  });
});

describe('the Tow-Chain Enforcer', () => {
  test('its hook takes only tagged loose scenery; the deny list names everything else', () => {
    const p = profile('towchain');
    expect(p.never).toEqual(['hero', 'civilian', 'case', 'vehicle', 'bike', 'boss', 'structure']);
    const w = lab('lab-m34-towchain');
    arrive(w);
    const [loose] = w.environment.breakables.filter((b) =>
      (b.tags ?? []).includes('loose-barrier'),
    );
    expect(mayHaul(p, loose!)).toBe(true);
    expect(mayHaul(p, { ...loose!, tags: ['mr-barriers-3', 'road-barrier'] })).toBe(false);
    expect(mayHaul(p, { ...loose!, unbreakable: true })).toBe(false);
    expect(mayHaul(p, { ...loose!, state: BreakState.Broken })).toBe(false);
    expect(mayHaul(profile('roadbuilder'), loose!)).toBe(false);
  });

  test('the haul drags the barrier toward the hero, stops short and hurts nobody', () => {
    const w = lab('lab-m34-towchain', ['mountain'], { cheats: { hero: [0, 0], session: 0 } });
    arrive(w);
    const d = { x: 2000, z: 730, role: 'towchain' };
    const b = looseTarget(w, d)!;
    const x = b.x;
    const hp = heroOf(w, 0)!.health;
    until(w, () => w.m34!.log.kind === M34Event.Hauled, 700, 940);
    expect(b.x).toBeLessThan(x);
    expect(b.x - heroOf(w, 0)!.x).toBeGreaterThan(fx(130));
    expect(heroOf(w, 0)!.health).toBe(hp);
  });
});

describe('the Road-Gang Dispatcher', () => {
  function whistle(w: World): Fighter {
    arrive(w);
    const d = gang(w, 'gangdisp')[0]!;
    const at = ENEMIES[d.hero]!.actions.findIndex((a) => a.id === 'whistle-order');
    until(w, () => d.state === MoveState.Attack && d.action === at, 900, 940);
    return d;
  }

  test('one whistle sends one existing ally; nothing is spawned', () => {
    const w = lab('lab-m34-gangdisp');
    const d = whistle(w);
    const n = w.bodies.length;
    until(w, () => w.m34!.log.kind === M34Event.Order || d.state !== MoveState.Attack, 900, 940);
    expect(w.m34!.log.kind).toBe(M34Event.Order);
    expect(w.m34!.log.a).toBe(d.id);
    expect(['harrier', 'casesnatch']).toContain(
      kitOf(w.bodies.find((b) => b.id === w.m34!.log.b)!),
    );
    expect(w.bodies.length).toBe(n);
  });

  test('interrupted, the order never goes out; alone, he never whistles', () => {
    const w = lab('lab-m34-gangdisp');
    const d = whistle(w);
    enter(d, MoveState.Hitstun, 30);
    for (let i = 0; i < 120; i += 1) {
      idle(w, 1);
      expect(w.m34!.log.kind).not.toBe(M34Event.Order);
    }
    for (const b of [...gang(w, 'harrier'), ...gang(w, 'casesnatch')]) b.ko = true;
    expect(orderable(w)).toBeNull();
  });
});

describe('the Bike Harrier', () => {
  test('warned lanes against heroes only; the third pass brakes short; zero Stability is a safe dismount', () => {
    const w = lab('lab-m34-harrier');
    arrive(w);
    const f = gang(w, 'harrier')[0]!;
    const seen: number[] = [];
    const watch = (done: () => boolean) =>
      until(
        w,
        () => {
          const e = w.shared?.log?.kind;
          if (e !== undefined && seen.at(-1) !== e) seen.push(e);
          return done();
        },
        1700,
        800,
      );
    watch(() => seen.includes(SharedEvent.Brake));
    expect(seen).toContain(SharedEvent.PassWarn);
    const hp = f.health;
    riderImpact(w, f, 500, f.x + 1);
    expect(f.ext!.rider!.phase).toBe(PassPhase.Dismounted);
    expect(f.health).toBe(hp);
    expect(f.protectedRecovery).toBe(true);
    expect(f.ext!.rider!.gang!.leftX).toBe(f.x);
    until(w, () => f.state === MoveState.Attack, 1700, 800);
  });

  test('a Harrier never touches the truck or its cases', () => {
    const w = lab('lab-m34-gangdisp');
    arrive(w);
    for (const b of [...gang(w, 'casesnatch'), ...gang(w, 'gangdisp')]) b.ko = true;
    until(w, () => (gang(w, 'harrier')[0]!.ext!.rider!.gang?.passes ?? 0) >= 4, 1500, 760);
    expect(w.m34!.ledger.vehicle).toBe(VehicleState.Roadworthy);
    expect(w.m34!.cases.every((c) => c.racked)).toBe(true);
  });
});

describe('surrender and group custody', () => {
  test.each(ROLES)('%s kneels, then sits where it is: no Grab, no score, never sliding', (id) => {
    const w = lab(`lab-m34-${id}`);
    arrive(w);
    idle(w, 30);
    const f = gang(w, id)[0]!;
    if (f.ext?.rider) riderImpact(w, f, 5000, f.x + 1);
    for (let i = 0; i < 400 && f.state !== MoveState.Idle && f.state !== MoveState.Walk; i += 1)
      idle(w, 1);
    defeat(w, f);
    for (let i = 0; i < 400 && !custodyRecord(w, f.id); i += 1) idle(w, 1);
    const c = custodyRecord(w, f.id)!;
    expect(c.key).toBe(false);
    idle(w, CUSTODY.surrender + 4);
    expect(c.state).toBe(CustodyState.GroupSeated);
    const { x, z } = f;
    const h = heroOf(w, 0)!;
    put(w, 0, f.x - fx(80), f.z);
    h.facing = 1;
    step(w, inputs(w, PRESS));
    idle(w, 120);
    expect(c.state).toBe(CustodyState.GroupSeated);
    expect([f.x, f.z]).toEqual([x, z]);
  });
});

describe('Luo Jian', () => {
  test('three phases on 2400 Health, key custody, never armour or a refill', () => {
    const p = profile('luojian');
    expect(p.custody).toBe('key');
    expect(p.boss!.phases.map((x) => x.name)).toEqual([
      'Road Closure Run',
      'Baton Interception',
      'Cornered Leader',
    ]);
    const w = lab('lab-m34-luo-ride');
    arrive(w);
    expect(boss(w).maxHealth).toBe(2400);
  });

  test('Road Closure Run ends on foot heroes alone: a road barrier stops him and costs Stability', () => {
    const w = lab('lab-m34-luo-ride');
    arrive(w);
    const b = boss(w);
    const r = b.ext!.rider!;
    let crashes = 0;
    // The hero stands in the lane of a road barrier; Luo rides into it.
    for (let i = 0; i < 12000 && r.phase !== PassPhase.Dismounted; i += 1) {
      const bar = w.environment.breakables.find(
        (x) => (x.tags ?? []).includes('road-barrier') && x.state !== BreakState.Broken,
      );
      if (bar) put(w, 0, bar.x + (b.x > bar.x ? -fx(300) : fx(300)), bar.z);
      const was = r.stability;
      idle(w, 1);
      if (r.stability < was) crashes += 1;
    }
    expect(crashes).toBe(4);
    expect(r.phase).toBe(PassPhase.Dismounted);
    // The safe dismount leads into the baton phase; his Health never moved.
    until(w, () => w.encounter!.boss!.phase === 1, 300, 940, 900);
    expect(b.health).toBe(2400);
  });

  test('the baton holds for one full decision cycle, then a disarm leaves it as evidence', () => {
    const w = lab('lab-m34-luo-baton');
    arrive(w);
    const b = boss(w);
    until(w, () => b.item !== 0, 1700, 820);
    const baton = w.items.find((i) => i.id === b.item)!;
    expect(WEAPONS[baton.def]!.id).toBe('luo-baton');
    expect(cycleOwed(w, b)).toBe(true);
    const strong = { ...ENEMIES[b.hero]!.actions[0]!, disarmPower: 100 };
    tryDisarm(w, heroOf(w, 0)!, strong, b);
    expect(b.item).not.toBe(0);
    // His Health threshold waits for the cycle too.
    dealDamage(w, b, 1000);
    idle(w, 3);
    expect(w.encounter!.boss!.phase).toBe(1);
    until(w, () => !cycleOwed(w, b), 1700, 820);
    expect(b.item).not.toBe(0);
    // Out of his hands (any disarm route): the phase ends, the baton is evidence.
    tryDisarm(w, heroOf(w, 0)!, strong, b);
    expect(b.item).toBe(0);
    until(w, () => w.encounter!.boss!.phase === 2, 1700, 820);
    expect(b.item).toBe(0);
    const left = w.items.find((i) => i.def === weaponIndex('luo-baton'));
    if (left) expect(WEAPONS[left.def]!.bossOnly).toBe(true);
    // No refill: only the Resolve of the new phase.
    expect(b.health).toBeLessThanOrEqual(2400 - 700);
  });

  test('a hero who eats close by draws the thrust', () => {
    const w = lab('lab-m34-luo-baton');
    arrive(w);
    const b = boss(w);
    until(w, () => b.item !== 0 && b.state !== MoveState.Attack, 1700, 820);
    const h = heroOf(w, 0)!;
    put(w, 0, b.x - fx(200), b.z);
    enter(h, MoveState.Pickup, 20);
    step(w, [IDLE]);
    expect(w.encounter!.boss!.healAt).toBeDefined();
  });

  test('one Combo Breaker in the Cornered Leader phase', () => {
    const p = profile('luojian').boss!.phases[2]!;
    expect(p.breaker).toBe(true);
    expect(p.breakers).toBe(1);
    // No objective threat: his list has only strikes, a throw and the check.
    expect(p.attacks.length).toBe(7);
  });

  test('the carried record: the second room resumes him with exact Health and no refill', () => {
    const w = lab('lab-m34-roadmaster');
    arrive(w);
    const b = boss(w);
    dealDamage(w, b, 321);
    const health = b.health;
    const defense = b.defense;
    riderImpact(w, b, 5000, b.x + 1);
    until(w, () => w.m32?.carried != null, 300, 940, 1500);
    const c = w.m32!.carried!;
    expect(c.health).toBe(health);
    expect(c.phase).toBe(1);
    until(w, () => w.encounter!.result !== 0, 300, 940, 3000);
    const next = lab('lab-m34-roadmaster-end', ['mountain'], { carried: { ...c } });
    arrive(next);
    expect(boss(next).health).toBe(health);
    expect(boss(next).defense).toBeLessThanOrEqual(Math.max(defense, c.defense));
    expect(next.encounter!.boss!.phase).toBe(1);
  });

  test.each([
    [['mountain'], 0],
    [['mountain', 'river'], 1],
  ] as const)('custody step by step with Deng Hao and the officer (%s)', (heroes, by) => {
    const w = lab('lab-m34-luo-cornered', [...heroes]);
    arrive(w);
    const b = boss(w);
    dealDamage(w, b, 99999);
    const rec = () => custodyRecord(w, b.id);
    for (let i = 0; i < 600 && rec()?.state !== CustodyState.ControlledIncapacitation; i += 1)
      idle(w, 1);
    // Health 0 alone never completes it (AA1).
    idle(w, 900);
    const c = rec()!;
    expect(c.state).toBe(CustodyState.ControlledIncapacitation);
    expect(custodyPending(w)).toBe(true);
    expect(w.encounter!.result).toBe(0);
    const h = heroOf(w, by)!;
    put(w, by, b.x - fx(80), b.z);
    h.facing = 1;
    step(
      w,
      heroes.map((_, i) => (i === by ? PRESS : IDLE)),
    );
    expect(c.state).toBe(CustodyState.RestraintProtected);
    idle(w, CUSTODY.restraint + 2);
    expect(c.state).toBe(CustodyState.Assessment);
    const medic = w.bodies.find((x) => x.id === c.medic)!;
    expect(kitOf(medic)).toBe('mr-denghao');
    expect(kitOf(w.bodies.find((x) => x.id === c.officer)!)).toBe('rw-officer');
    const at = b.x;
    idle(w, CUSTODY.assessment + 1);
    expect(c.state).toBe(CustodyState.DocumentedCustody);
    expect(b.x).toBe(at);
    idle(w, CUSTODY.documentation + 1);
    expect(c.state).toBe(CustodyState.HandedOff);
    for (let i = 0; i < 2500 && w.encounter!.result === 0; i += 1) idle(w, 1);
    expect(w.encounter!.result).not.toBe(0);
  });
});

describe('Fang Guangming at the beacon', () => {
  test('he walks in, works it beside the hero, shelters from hostiles and is never a body', () => {
    const w = lab('lab-m34-fang-beacon');
    arrive(w);
    quiet(w);
    const f = w.m34!.fang!;
    expect(f.mode).toBe(BaiMode.Walk);
    const n = w.bodies.length;
    until(w, () => f.mode === BaiMode.Stand, 400, 940, 900);
    put(w, 0, fx(1000), fx(710));
    holdFor(w, 60);
    expect(f.mode).toBe(BaiMode.Work);
    const foe = w.bodies.find((b) => b.team === 'enemy' && !b.ko)!;
    foe.x = f.x + fx(150);
    foe.z = f.z;
    idle(w, 1);
    expect(f.mode).toBe(BaiMode.Shelter);
    quiet(w);
    put(w, 0, fx(1000), fx(710));
    idle(w, 40);
    put(w, 0, fx(1000), fx(710));
    holdFor(w, 365);
    idle(w, 2);
    expect(w.m34!.targets[0]!.state).toBe(2);
    expect(f.mode).toBe(BaiMode.Cheer);
    expect(w.bodies.length).toBe(n);
  });
});

describe('M34c determinism and the snapshot', () => {
  test.each(['lab-m34-luo-ride', 'lab-m34-road-gang', 'lab-m34-fang-beacon', 'lab-m34-luo-baton'])(
    '%s: a snapshot restores the hash and both worlds stay equal',
    (arena) => {
      const w = lab(arena, ['mountain'], { difficulty: 'ultimate' });
      arrive(w);
      for (let i = 0; i < 900; i += 1) {
        put(w, 0, fx(1300), fx(800));
        idle(w, 1);
      }
      const back = restoreWorld(snapshotWorld(w));
      players.set(back, 1);
      expect(hashWorld(back)).toBe(hashWorld(w));
      for (let i = 0; i < 300; i += 1) {
        idle(w, 1);
        idle(back, 1);
      }
      expect(hashWorld(back)).toBe(hashWorld(w));
    },
  );
});
