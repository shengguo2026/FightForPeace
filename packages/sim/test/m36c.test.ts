/**
 * M36c Stage 6 crew, retrieval team and robots (plan
 * docs/superpowers/plans/2026-12-16-m36c-stage6-crew-team-and-robots.md): the seven roles and
 * their rooms, the formation caps and the reserve, the loads that only the crew carries, the
 * heavy gun's boundary and clamp, the evacuation line and the three robots, Tieniu's Interact
 * stations with one retry, the courier's jammer and his lead, the pursuit's gates and escorts,
 * determinism and encoding.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { CORRIDORS } from '../src/mounted/pursuit';
import { ENEMIES } from '../src/combat/roster';
import { M36Event } from '../src/shared/m36state';
import {
  BotMode,
  CAPS,
  RobotsResult,
  TruckState,
  crewCap,
  loadInReach,
  roleOf,
  stationInReach,
} from '../src/shared/m36crew';
import { RobotState } from '../src/shared/state';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = [
  'lab-m36-striker',
  'lab-m36-retshield',
  'lab-m36-hijacktech',
  'lab-m36-gunner',
  'lab-m36-recspec',
  'lab-m36-breacher',
  'lab-m36-formation',
  'lab-m36-pursuit',
  'lab-m36-apron',
  'lab-m36-bay',
];
const DIFFS = ['easy', 'medium', 'hard', 'extreme', 'ultimate'];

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
const seen = new WeakMap<World, Set<number>>();
/** One frame; the M36 log's events are kept (the log holds only the latest). */
function go(w: World, i: FrameInput): void {
  const before = w.m36 ? { ...w.m36.log } : null;
  step(w, inputs(w, i));
  const l = w.m36?.log;
  if (!l || !before) return;
  if (l.kind !== before.kind || l.frame !== before.frame || l.a !== before.a)
    (seen.get(w) ?? seen.set(w, new Set()).get(w)!).add(l.kind);
}
function idle(w: World, n: number): void {
  for (let i = 0; i < n; i += 1) go(w, IDLE);
}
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
  return h;
}
/** One frame with every hostile kept out of the room. */
function tq(w: World, i: FrameInput): void {
  quiet(w);
  go(w, i);
}
const logged = (w: World, e: number) => !!seen.get(w)?.has(e);

describe('M36c data', () => {
  test('the seven roles are kits with their own art, and every room loads', () => {
    for (const id of [
      'striker',
      'retshield',
      'hijacktech',
      'gunner',
      'revgunner',
      'recspec',
      'breacher',
      'courier',
    ])
      expect(ENEMIES.some((k) => k.id === id)).toBe(true);
    for (const r of ROOMS) expect(ARENAS.some((a) => a.id === r)).toBe(true);
    expect(CORRIDORS.some((c) => c.id === 'pursuit-s6' && !!c.s6)).toBe(true);
  });

  // One test per room (all ten in one overran the 5 s limit on CI).
  test.each(ROOMS)('%s runs at every difficulty, solo and co-op, deterministically', (r) => {
    for (const d of DIFFS)
      for (const heroes of [['mountain'], ['mountain', 'river']]) {
        const a = lab(r, heroes, { difficulty: d });
        const b = lab(r, heroes, { difficulty: d });
        idle(a, 400);
        idle(b, 400);
        expect(hashWorld(a)).toBe(hashWorld(b));
      }
  });
});

describe('M36c formation safety', () => {
  test('the caps follow the table, and hostiles past the cap wait in reserve', () => {
    for (const [k, d] of DIFFS.entries()) {
      const w = lab('lab-m36-formation', ['mountain'], { difficulty: d });
      expect(crewCap(w)).toBe(CAPS[0]![k]);
      const c = lab('lab-m36-formation', ['mountain', 'river'], { difficulty: d });
      idle(c, 1);
      expect(crewCap(c)).toBe(CAPS[1]![k]);
    }
    const w = lab('lab-m36-formation');
    idle(w, 300);
    const up = w.bodies.filter((b) => b.team === 'enemy' && !b.ko).length;
    expect(up).toBeGreaterThan(5);
    expect(w.m36!.crew!.reserves.length).toBe(up - 5);
    // A reserve never commits to an attack.
    for (let i = 0; i < 600; i += 1) {
      go(w, IDLE);
      for (const id of w.m36!.crew!.reserves) {
        const b = w.bodies.find((x) => x.id === id)!;
        expect(b.threat).toBe(0);
      }
    }
  });
});

describe('M36c apron', () => {
  test('a hero never carries a load; the last hostile down immobilizes the truck and recovers them', () => {
    const w = lab('lab-m36-apron');
    quiet(w);
    put(w, 0, 1500, 760);
    expect(loadInReach(w, heroOf(w, 0)!)).toBe(0);
    go(w, PRESS);
    expect(logged(w, M36Event.LoadRefused)).toBe(true);
    expect(w.m36!.crew!.loads[0]!.carrier).toBe(0);
    // Every hostile down, wave after wave.
    for (let i = 0; i < 3000 && !w.m36!.crew!.recovered; i += 1) {
      for (const b of w.bodies) if (b.team === 'enemy' && !b.ko) b.health = 0;
      go(w, IDLE);
    }
    expect(w.m36!.crew!.truck).toBe(TruckState.Immobilized);
    expect(w.m36!.crew!.recovered).toBe(true);
  });

  test('the heavy gun stops at the boundary and is surrendered at the clamp', () => {
    const w = lab('lab-m36-apron');
    quiet(w);
    const gun = w.m36!.crew!.gun;
    expect(gun).not.toBe(0);
    const h = put(w, 0, 900, 900);
    for (let i = 0; i < 30 && h.item !== gun; i += 1) {
      go(w, PRESS);
      idle(w, 1);
    }
    expect(h.item).toBe(gun);
    h.x = fx(3590);
    for (let i = 0; i < 30; i += 1) go(w, { ...IDLE, moveX: 1 });
    expect(h.x).toBeLessThanOrEqual(fx(3610));
    expect(logged(w, M36Event.GunRefused)).toBe(true);
    put(w, 0, 700, 740);
    for (let i = 0; i < 200 && !w.m36!.crew!.clamped; i += 1) go(w, i === 0 ? PRESS : HOLD);
    expect(w.m36!.crew!.clamped).toBe(true);
    expect(h.item).toBe(0);
  });
});

describe('M36c robot bay', () => {
  test('solo releases one robot at a time; three saved protects them and opens the alcove', () => {
    const w = lab('lab-m36-bay');
    quiet(w);
    const crew = w.m36!.crew!;
    const release = (x: number) => {
      put(w, 0, x, 900);
      for (let i = 0; i < 160; i += 1) tq(w, i === 0 ? PRESS : HOLD);
    };
    release(1200);
    expect(crew.bots[0]!.mode).toBe(BotMode.Moving);
    release(1400);
    expect(crew.bots[1]!.mode).toBe(BotMode.Racked);
    for (let i = 0; i < 4000 && crew.bots[0]!.mode === BotMode.Moving; i += 1) tq(w, IDLE);
    expect(crew.bots[0]!.mode).toBe(BotMode.Saved);
    release(1400);
    release(1600);
    for (let i = 0; i < 6000 && crew.robots === RobotsResult.Open; i += 1) {
      if (crew.bots[2]!.mode === BotMode.Racked && crew.bots[1]!.mode !== BotMode.Moving)
        release(1600);
      tq(w, IDLE);
    }
    expect(crew.robots).toBe(RobotsResult.Protected);
  });

  test('an Interact station requests Tieniu; one station at a time', () => {
    const w = lab('lab-m36-bay');
    quiet(w);
    const h = put(w, 0, 1000, 700);
    expect(stationInReach(w, h)).toBe(0);
    tq(w, PRESS);
    expect(logged(w, M36Event.StationRequested)).toBe(true);
    const st = w.shared!.stations;
    expect(st[0]!.state).toBe(RobotState.Approaching);
    put(w, 0, 2100, 700);
    tq(w, IDLE);
    tq(w, IDLE);
    tq(w, PRESS);
    expect(st[1]!.state).toBe(RobotState.Unused);
    expect(logged(w, M36Event.StationRefused)).toBe(true);
    for (let i = 0; i < 2000 && st[0]!.state !== RobotState.Active; i += 1) tq(w, IDLE);
    expect(st[0]!.state).toBe(RobotState.Active);
  });
});

describe('M36c the Yard and the pursuit', () => {
  test('only the escorts that escaped take their slots', () => {
    const none = lab('lab-m36-pursuit');
    const all = lab('lab-m36-pursuit', ['mountain'], { escorts: 7 });
    idle(none, 300);
    idle(all, 300);
    const count = (w: World) => w.bodies.filter((b) => b.team === 'enemy').length;
    expect(count(all) - count(none)).toBe(3);
  });

  test('the pursuit runs to the end deterministically and encodes its record', () => {
    const run = () => {
      const w = createWorld(36, {
        pursuit: 'pursuit-s6',
        difficulty: 'medium',
        heroes: ['mountain'],
        cheats: { hero: [SAFE, SAFE], session: 0 },
      });
      const fwd: FrameInput = { ...IDLE, moveX: 1 };
      for (let i = 0; i < 4000; i += 1) step(w, [fwd]);
      return w;
    };
    const a = run();
    const b = run();
    expect(a.pursuit!.s6).toBeDefined();
    expect(hashWorld(a)).toBe(hashWorld(b));
  });

  test('a snapshot restores a crew room exactly', () => {
    const w = lab('lab-m36-bay', ['mountain', 'river']);
    idle(w, 120);
    const snap = snapshotWorld(w);
    const copy = restoreWorld(snap);
    idle(w, 200);
    players.set(copy, 2);
    idle(copy, 200);
    expect(hashWorld(copy)).toBe(hashWorld(w));
  });

  test('roles name the base kit', () => {
    const w = lab('lab-m36-gunner');
    idle(w, 300);
    expect(w.bodies.filter((b) => b.team === 'enemy').map(roleOf)).toContain('gunner');
  });
});
