/**
 * M39c *The Hidden Ledger* corridor, crew and Forum (plan
 * docs/superpowers/plans/2026-12-27-m39c-stage7-corridor-crew-and-forum.md; spec §7.3 to §7.7,
 * §10, §14, review 32 checks 7 to 9): the cargo bike corridor with zero to three gates, mounted
 * and on foot, the voluntary step-off; the crew in their own kits; the formation caps, reserves
 * and ranged aims; Forum security and Kong Rui (never bodies); the lifts, carts and barriers
 * (never a harm); the Disabler's closed list; the Captain's one command; the Strategy Index
 * handshake and its corruption; determinism and the snapshot in every M39c room.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, Threat, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { CORRIDORS, PursuitPhase, RideEvent, RiderState } from '../src/mounted/pursuit';
import { S7Courier, S7Gate, s7Setup, s7Target } from '../src/mounted/s7ride';
import { GuardMode, HlJob, LiftMode, M39Event } from '../src/shared/m39state';
import { HL_C, m39Cap } from '../src/shared/m39c';
import { hlRole } from '../src/shared/m39';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const M39C = [
  'lab-m39-crew',
  'lab-m39-formation',
  'lab-m39-forum',
  'lab-m39-freight',
  'lab-m39-index',
  'lab-m39-captain',
];

const players = new WeakMap<World, number>();
const parked = new WeakMap<World, readonly string[]>();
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
function hold(w: World, n: number): void {
  frame(w, PRESS);
  for (let i = 0; i < n; i += 1) frame(w, HOLD);
  frame(w, IDLE);
}
const hostiles = (w: World) => w.bodies.filter((b) => b.team === 'enemy' && !b.ko);
const c = (w: World) => w.m39!.c!;

describe('M39c data and setup', () => {
  test('the rules version and the M39c rooms, appended after the M39b rooms', () => {
    expect(RULES_VERSION).toBe('m41d');
    const ids = ARENAS.map((a) => a.id);
    const at = M39C.map((id) => ids.indexOf(id));
    expect(at.every((i) => i > ids.indexOf('lab-m39-handover'))).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  test('the crew kits draw their own sheets (no Pressed Recruit stand-in)', () => {
    for (const k of [
      'suppressor',
      'grabber',
      'escort',
      'disabler',
      'eraser',
      'cntrcpt',
      'credcourier',
    ]) {
      const kit = ENEMIES.find((x) => x.id === k);
      expect(kit, k).toBeDefined();
      expect(kit!.art ?? k, k).toBe(k);
    }
  });

  test('the cargo bike corridor: three gates in order, the dismount mount', () => {
    const d = CORRIDORS.find((x) => x.id === 'pursuit-s7')!;
    expect(d.s7!.gates.map((g) => g.gate)).toEqual([0, 1, 2]);
    for (const g of d.s7!.gates) {
      expect(g.from).toBeLessThan(g.control);
      expect(g.control).toBeLessThan(g.target);
      expect(g.target).toBeLessThan(g.to);
    }
  });
});

function ride(heroes = ['mountain']): World {
  const w = createWorld(39, {
    pursuit: 'pursuit-s7',
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
  });
  players.set(w, heroes.length);
  return w;
}
const def = (w: World) => CORRIDORS[w.pursuit!.corridor]!.s7!;
/** Rides to the end, striking each gate's target when `strike(g)` (lane-matching the target). */
function autopilot(w: World, strike: (g: number) => boolean): void {
  const p = w.pursuit!;
  const d = def(w);
  for (let f = 0; p.phase === PursuitPhase.Ride && f < 20000; f += 1) {
    const r = p.riders[0]!;
    let i: FrameInput = { ...IDLE, moveX: 1 };
    const g = d.gates.findIndex((x) => r.x >= x.from && r.x <= x.to);
    if (g >= 0 && strike(g) && p.s7!.gates[g] !== S7Gate.Won) {
      const t = s7Target(p, g);
      i = { ...i, moveZ: Math.sign(t.z - r.z) as -1 | 0 | 1 };
      if (Math.abs(t.x - r.x) < fx(260) && f % 20 === 0) i = { ...i, pressed: ActionBit.Attack };
    }
    frame(w, i);
  }
}

describe('Intercept the Cleanup Convoy (the cargo bike corridor)', () => {
  test('three gates won mounted: the Exchange is denied', () => {
    const w = ride();
    autopilot(w, () => true);
    const p = w.pursuit!;
    expect(p.s7!.gates).toEqual([S7Gate.Won, S7Gate.Won, S7Gate.Won]);
    expect(s7Setup(p)).toBe('denied');
    expect(p.s7!.state).toBe(S7Courier.Arrived);
  });

  test.each([
    [[0, 1], 'barrier'],
    [[2], 'reinforced'],
    [[], 'reinforced'],
  ] as const)('gates %j won: %s (the courier still arrives)', (won, setup) => {
    const w = ride();
    autopilot(w, (g) => (won as readonly number[]).includes(g));
    const p = w.pursuit!;
    expect(p.s7!.gates.filter((g) => g === S7Gate.Won)).toHaveLength(won.length);
    expect(s7Setup(p)).toBe(setup);
    expect(p.phase).not.toBe(PursuitPhase.Ride);
  });

  test('a voluntary step-off (Interact held at the slowest pace), then a gate on foot', () => {
    const w = ride();
    const p = w.pursuit!;
    const r = p.riders[0]!;
    const brake: FrameInput = { ...IDLE, moveX: -1, held: ActionBit.Interact };
    until(w, () => r.state === RiderState.OnFoot, 600, brake);
    expect(r.event).toBe(RideEvent.Dismount);
    const g = def(w).gates[0]!;
    until(w, () => Math.abs(r.x - g.control) < fx(60), 6000, { ...IDLE, moveX: 1 });
    until(w, () => p.s7!.gates[0] === S7Gate.Won, g.need + 30, HOLD);
    expect(s7Setup(p)).toBe('reinforced');
  });

  test('two heroes at one control are one hold (no co-op duplicate)', () => {
    const w = ride(['mountain', 'river']);
    const p = w.pursuit!;
    const g = def(w).gates[0]!;
    for (const r of p.riders) {
      r.state = RiderState.OnFoot;
      r.x = g.control;
    }
    const both: FrameInput[] = [HOLD, HOLD];
    for (let i = 0; i < g.need - 2; i += 1) step(w, both);
    expect(p.s7!.gates[0]).not.toBe(S7Gate.Won);
    for (let i = 0; i < 4; i += 1) step(w, both);
    expect(p.s7!.gates[0]).toBe(S7Gate.Won);
    expect(p.s7!.record.gates).toEqual([true, false, false]);
  });
});

describe('Formation caps (§10)', () => {
  test.each([
    [['mountain'], 'medium'],
    [['mountain'], 'ultimate'],
    [['mountain', 'river'], 'easy'],
  ] as const)('%j on %s: reserves beyond the cap never commit', (heroes, diff) => {
    const w = lab('lab-m39-formation', [...heroes], diff);
    put(w, 0, 1600, 820);
    const cap = m39Cap(w);
    expect(cap).toBe(
      HL_C.caps[heroes.length - 1]![
        ['easy', 'medium', 'hard', 'extreme', 'ultimate'].indexOf(diff)
      ]!,
    );
    for (let f = 0; f < 900; f += 1) {
      frame(w, IDLE);
      const n = hostiles(w).length;
      expect(c(w).reserves).toHaveLength(Math.max(0, n - cap));
      for (const id of c(w).reserves) {
        const b = w.bodies.find((x) => x.id === id)!;
        expect(b.threat).toBe(0);
      }
      const aims = hostiles(w).filter((b) => b.threat > 0 && (b.threatFlags & Threat.Aim) !== 0);
      expect(aims.length).toBeLessThanOrEqual(heroes.length);
      if (aims.length === 2) expect(aims[0]!.threatTarget).not.toBe(aims[1]!.threatTarget);
    }
  });
});

describe('Forum security and Kong Rui (§7.6)', () => {
  test('never bodies: nothing lands on them and none counts', () => {
    const w = lab('lab-m39-forum');
    park(w);
    const n = w.bodies.filter((b) => b.team === 'enemy').length;
    expect(n).toBe(2 - 1 + 0); // the one solo wave hostile (the co-op one stays out)
    expect(c(w).guards).toHaveLength(5);
    const g = c(w).guards[0]!;
    const h = heroOf(w, 0)!;
    h.x = g.x - fx(80);
    h.z = g.z;
    h.facing = 1;
    const before = JSON.stringify(c(w).guards);
    for (let i = 0; i < 120; i += 1)
      frame(w, i % 15 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE);
    expect(JSON.stringify(c(w).guards)).toBe(before);
  });

  test("the Council's order at Kong Rui: withdraw, surrender, assist; Kong steps back", () => {
    const w = lab('lab-m39-forum');
    park(w);
    const k = c(w).guards.at(-1)!;
    const h = heroOf(w, 0)!;
    h.x = k.x - fx(60);
    h.z = k.z;
    hold(w, HL_C.order + 2);
    expect(c(w).ordered).toBe(true);
    until(w, () => c(w).guards.every((g) => g.mode !== GuardMode.Going), 2400);
    expect(c(w).guards.map((g) => g.mode)).toEqual([
      GuardMode.Withdrawn,
      GuardMode.Surrendered,
      GuardMode.Assisting,
      GuardMode.Withdrawn,
      GuardMode.Withdrawn,
    ]);
  });
});

describe('Lifts, carts and barriers (§7.5, §10)', () => {
  test('the lift cycles, is solid in every state and cover while up', () => {
    const w = lab('lab-m39-freight');
    park(w);
    const lift = () => w.environment.surfaces.find((x) => x.id === c(w).lifts[0]!.cover)!;
    expect(c(w).lifts[0]!.mode).toBe(LiftMode.Down);
    expect(lift().h).toBeGreaterThan(0);
    const low = lift().h;
    // Guo 2026-12-28: walking into the lowered lift stops at its frame.
    put(w, 0, 1500, 820);
    idle(w, 2);
    const h = heroOf(w, 0)!;
    expect(Math.abs(h.x - fx(1500)) >= fx(90) || Math.abs(h.z - fx(820)) >= fx(40)).toBe(true);
    put(w, 0, 500, 700);
    until(w, () => c(w).lifts[0]!.mode === LiftMode.Up, 900);
    expect(lift().h).toBeGreaterThan(low);
    until(w, () => c(w).lifts[0]!.mode === LiftMode.Down, 900);
    expect(lift().h).toBe(low);
  });

  test('the archive lift door is solid; the handshake is held against it', () => {
    const w = lab('lab-m39-index');
    park(w);
    const door = w.environment.surfaces.find((x) => x.id === 0x3930);
    expect(door).toBeDefined();
    put(w, 0, 1200, 720);
    idle(w, 2);
    const h = heroOf(w, 0)!;
    expect(Math.abs(h.x - fx(1200)) >= fx(50) || Math.abs(h.z - fx(720)) >= fx(16)).toBe(true);
  });

  test('a cart stops for a hero in its way (no harm) and takes its redirect at the start', () => {
    const w = lab('lab-m39-freight');
    park(w);
    const h = heroOf(w, 0)!;
    const hp = h.health;
    put(w, 0, 2300, 940);
    idle(w, 600);
    expect(c(w).carts[0]!.held).toBe(true);
    expect(h.health).toBe(hp);
    put(w, 0, 1750, 720);
    hold(w, HL_C.redirect + 2);
    expect(c(w).carts[0]!.want).toBe(1);
    put(w, 0, 500, 700);
    until(w, () => c(w).carts[0]!.route === 1, 3000);
    expect(w.m39!.log.kind).toBe(M39Event.Redirected);
  });

  test("the Disabler's closed list: freight in view first, then the barrier; a manual reset", () => {
    const w = lab('lab-m39-freight');
    park(w, ['disabler']);
    put(w, 0, 1200, 960);
    const jobs: number[] = [];
    for (let f = 0; f < 3000 && !c(w).barriers[0]!.changed; f += 1) {
      frame(w, IDLE);
      for (const j of w.m39!.jobs) if (!jobs.includes(j.kind)) jobs.push(j.kind);
      for (const j of w.m39!.jobs) expect([HlJob.Freight, HlJob.Barrier]).toContain(j.kind);
    }
    expect(jobs[0]).toBe(HlJob.Freight);
    expect(c(w).lifts[0]!.paused || c(w).carts[0]!.paused).toBe(true);
    const lift = c(w).lifts[0]!.paused;
    put(w, 0, lift ? 1300 : 1750, lift ? 700 : 720);
    park(w);
    hold(w, HL_C.reset + 2);
    expect(lift ? c(w).lifts[0]!.paused : c(w).carts[0]!.paused).toBe(false);
  });
});

describe('The Strategy Index (§7.7)', () => {
  test('a hero who walks up to the door can hold the handshake (Guo, second round)', () => {
    const w = lab('lab-m39-index');
    park(w);
    put(w, 0, 900, 720);
    for (let i = 0; i < 120; i += 1) frame(w, { ...IDLE, moveX: 1 });
    // Stopped by the solid door at its drawn frame's left edge (M39e playtest: the frame runs
    // 196 px left of the panel point), not by other scenery in front of it.
    expect(heroOf(w, 0)!.x).toBeLessThan(fx(1000));
    expect(heroOf(w, 0)!.x).toBeGreaterThan(fx(940));
    hold(w, 60);
    expect(c(w).index!.progress).toBeGreaterThan(40);
  });

  test('a diagonal step at the left edge of the door is stopped, not slipped past (M39e playtest)', () => {
    const w = lab('lab-m39-index');
    park(w);
    for (const [z, dz] of [
      [700, 1],
      [740, -1],
    ] as const) {
      put(w, 0, 900, z);
      for (let i = 0; i < 160; i += 1) frame(w, { ...IDLE, moveX: 1, moveZ: dz });
      // Either still left of the frame, or walked round it in depth; never inside it.
      const h = heroOf(w, 0)!;
      const inside =
        h.x > fx(1200 - 52 - 144 - 36) &&
        h.x < fx(1200 - 52 + 144 + 36) &&
        Math.abs(h.z - fx(720)) < fx(30 + 14);
      expect(inside).toBe(false);
    }
  });

  test('the handshake keeps its progress between holds', () => {
    const w = lab('lab-m39-index');
    park(w);
    put(w, 0, 1200, 720);
    hold(w, 100);
    const kept = c(w).index!.progress;
    expect(kept).toBeGreaterThan(90);
    idle(w, 30);
    expect(c(w).index!.progress).toBe(kept);
    hold(w, 160);
    expect(c(w).index!.done).toBe(true);
  });

  test('a completed corruption forces the manual route and a time debit, never a loss', () => {
    const w = lab('lab-m39-index');
    park(w, ['suppressor']);
    put(w, 0, 600, 960);
    until(w, () => c(w).index!.manual, 3000);
    expect(c(w).index!.debit).toBe(1800);
    park(w);
    put(w, 0, 1200, 720);
    hold(w, 610);
    expect(c(w).index!.done).toBe(true);
  });
});

describe('The Counter-Intelligence Captain (Ultimate)', () => {
  test('one command per Captain', () => {
    const w = lab('lab-m39-captain', ['mountain'], 'ultimate');
    park(w, ['cntrcpt']);
    put(w, 0, 600, 960);
    until(w, () => c(w).commanded.length === 1, 2400);
    idle(w, 1200);
    expect(c(w).commanded).toHaveLength(1);
    expect(w.m39!.jobs.some((j) => j.kind === HlJob.Command)).toBe(false);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(M39C)('%s: two runs match and the snapshot round-trips', (id) => {
    const run = () => {
      const w = lab(id, ['mountain', 'river'], id === 'lab-m39-captain' ? 'ultimate' : 'medium');
      put(w, 0, 900, 800);
      idle(w, 900);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    const snap = snapshotWorld(a);
    const r = restoreWorld(snap);
    expect(hashWorld(r)).toBe(hashWorld(a));
    idle(a, 120);
    players.set(r, 2);
    idle(r, 120);
    expect(hashWorld(r)).toBe(hashWorld(a));
  });

  test('the corridor: two runs match and the snapshot round-trips', () => {
    const run = () => {
      const w = ride(['mountain', 'river']);
      for (let i = 0; i < 900; i += 1)
        step(w, [
          { ...IDLE, moveX: 1 },
          { ...IDLE, moveX: 1 },
        ]);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    const r = restoreWorld(snapshotWorld(a));
    expect(hashWorld(r)).toBe(hashWorld(a));
  });
});
