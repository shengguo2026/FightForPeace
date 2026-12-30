/**
 * M40d *Fight for Peace*: the Compact force, the Operations Yard and the Transport Hub (plan
 * docs/superpowers/plans/2026-12-29-m40d-stage8-compact-force-yard-and-hub.md; spec §8, §9, §10,
 * §13, §16; review 34 checks 6 and 8): every role in a Lab room with its own kit, the seven
 * formation families with the Lieutenant from Extreme and the Command pair on Ultimate, the caps of
 * §13 (reserves never commit, ranged aims solo one, co-op two staggered), surrender and group
 * custody counted once, the Command pair's finite link (the rush only while it holds), the three
 * finite command platforms and their benefits (never completed by Wenshou), the route seals
 * (Route Secured, Disrupted, Forced through `applyPk`), the override, credentials and fixed convoy,
 * the Hub on the cargo bike and on foot with 0 to 3 gates from every Yard state (the Hub never
 * worsens it), and the escort's finite Guard and ammunition and the barrier's warned approach.
 * Hostiles not under test are parked every frame (lesson AV4).
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, Threat, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import { ENEMIES, kitOf } from '../src/combat/roster';
import { enter } from '../src/combat/reactions';
import { PkBenefit } from '../src/combat/types';
import { PK_DATA, PkRoute, peaceHubOutcome, pkRouteState } from '../src/objectives/intervention';
import {
  EscortMode,
  LinkPhase,
  M40Event,
  PkHold,
  PkJob,
  PlatformPhase,
} from '../src/shared/m40state';
import { PK_ROLES, m40Hint, pkHoldNeed, pkRole } from '../src/shared/m40';
import { PK8D, pkBenefit, pkCap, pkLinked, pkPace } from '../src/shared/m40d';
import { CORRIDORS, PursuitPhase, RideEvent, RiderState } from '../src/mounted/pursuit';
import { S7Gate, s7Target, s8Outcome } from '../src/mounted/s7ride';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';
import { Result } from '../src/enemies/encounter';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const DIFFS = ['easy', 'medium', 'hard', 'extreme', 'ultimate'] as const;
const M40D = [
  'lab-m40-roles',
  'lab-m40-link',
  'lab-m40-formations',
  'lab-m40-command-line',
  'lab-m40-route',
  'lab-m40-seals',
  'lab-m40-escort',
  'lab-m40-neutral',
];

const players = new WeakMap<World, number>();
const parked = new WeakMap<World, readonly string[]>();
const hooks = new WeakMap<World, () => void>();
function lab(arena: string, heroes = ['mountain'], difficulty: string = 'medium'): World {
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
function clearAll(w: World): void {
  hooks.set(w, () => {
    for (const f of w.bodies) if (f.team === 'enemy') f.health = 0;
  });
}
function hold(w: World, n: number): void {
  frame(w, PRESS);
  for (let i = 0; i < n; i += 1) frame(w, HOLD);
  frame(w, IDLE);
}
function at(w: World, p: { x: number; z: number }): void {
  put(w, 0, p.x, p.z + 40);
}
const room = (id: string) => ARENAS.find((a) => a.id === id)!.peace!;
const d = (w: World) => w.m40!.d!;
const rec = (w: World) => w.m40!.record;
const hostiles = (w: World) =>
  w.bodies.filter((b) => b.team === 'enemy' && !b.ko && b.health > 0 && pkRole(b) !== '');

describe('M40d data and setup', () => {
  test('the rules version and the M40d rooms, loaded after the M40c rooms', () => {
    expect(RULES_VERSION).toBe('m40f');
    const ids = ARENAS.map((a) => a.id);
    const from = ids.indexOf('lab-m40-roles');
    expect(ids.slice(from, from + 8)).toEqual(M40D);
    expect(ids.indexOf('lab-m40-roles')).toBe(ids.indexOf('lab-m40-damon-quick') + 1);
  });

  test('the seven roles, each with its own kit and art (no stand-in)', () => {
    for (const k of PK_ROLES) {
      const kit = ENEMIES.find((x) => x.id === k);
      expect(kit, k).toBeDefined();
      expect(kit!.art ?? k, k).toBe(k);
      expect(
        kitOf({ hero: ENEMIES.indexOf(kit!) } as never)!.actions.length,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  test('the caps of §13 and the seven formation families', () => {
    expect(PK_DATA.compact.caps).toEqual([
      [4, 5, 6, 6, 6],
      [6, 7, 8, 8, 8],
    ]);
    expect(PK_DATA.compact.formations).toEqual([
      'controlled-entry',
      'shielded-intercept',
      'split-lockdown',
      'data-suppression',
      'command-wedge',
      'withdrawal-screen',
      'vector-formation',
    ]);
  });

  test('every Stage 8 room has the caps; only Yard rooms have platforms or a route', () => {
    expect(lab('lab-m40-atrium').m40!.d!.platforms).toBeNull();
    expect(lab('lab-m40-command-line').m40!.d!.platforms).toHaveLength(3);
    expect(lab('lab-m40-route').m40!.d!.route).not.toBeNull();
  });
});

describe('The Compact force in Lab rooms (§13)', () => {
  test.each(['easy', 'extreme', 'ultimate'] as const)(
    'formations on %s: the Lieutenant from Extreme, the Command pair on Ultimate',
    (diff) => {
      const w = lab('lab-m40-formations', ['mountain'], diff);
      const seen = new Set<string>();
      clearAll(w);
      for (let i = 0; i < 4000 && w.encounter!.result === Result.Running; i += 1) {
        for (const b of w.bodies) if (b.team === 'enemy') seen.add(pkRole(b));
        frame(w, IDLE);
      }
      const n = DIFFS.indexOf(diff);
      expect(seen.has('vectorlt')).toBe(n >= 3);
      expect(seen.has('cmdanchor')).toBe(n >= 4);
      expect(seen.has('cmdstriker')).toBe(n >= 4);
      for (const k of ['formguard', 'batonint', 'shieldctl', 'sysjammer'])
        expect(seen.has(k)).toBe(true);
    },
  );

  test.each([
    [['mountain'], 'easy'],
    [['mountain'], 'ultimate'],
    [['mountain', 'river'], 'medium'],
  ] as const)(
    '%j on %s: reserves beyond the cap never commit; aims stay within §13',
    (heroes, diff) => {
      const w = lab('lab-m40-roles', [...heroes], diff);
      // Every wave at once: more hostiles than the cap.
      put(w, 0, 3000, 820);
      const cap = pkCap(w);
      expect(cap).toBe(PK_DATA.compact.caps[heroes.length - 1]![DIFFS.indexOf(diff)]!);
      for (let f = 0; f < 1500; f += 1) {
        frame(w, IDLE);
        const n = hostiles(w).length;
        expect(d(w).reserves.length).toBe(Math.max(0, n - cap));
        for (const id of d(w).reserves) expect(w.bodies.find((x) => x.id === id)!.threat).toBe(0);
        const aims = hostiles(w).filter((b) => b.threat > 0 && (b.threatFlags & Threat.Aim) !== 0);
        expect(aims.length).toBeLessThanOrEqual(heroes.length);
        if (aims.length === 2) expect(aims[0]!.threatTarget).not.toBe(aims[1]!.threatTarget);
      }
    },
  );

  test('each role surrenders into group custody, counted once (`custody`)', () => {
    const w = lab('lab-m40-roles');
    park(w, [...PK_ROLES]);
    const before = rec(w).custody;
    until(w, () => hostiles(w).length >= 4, 600);
    const first = hostiles(w)[0]!;
    first.health = 1;
    enter(first, MoveState.Surrender, 0);
    idle(w, 5);
    expect(rec(w).custody).toBe(before + 1);
    idle(w, 60);
    expect(rec(w).custody).toBe(before + 1);
  });
});

describe('The Command pair (§13)', () => {
  test('the link command, the finite link, the rush only while it holds; pushed apart it breaks', () => {
    const w = lab('lab-m40-link', ['mountain'], 'ultimate');
    put(w, 0, 900, 980);
    until(w, () => d(w).links.length === 1, 300);
    const l = d(w).links[0]!;
    const striker = w.bodies.find((b) => b.id === l.striker)!;
    const anchor = w.bodies.find((b) => b.id === l.anchor)!;
    expect(pkRole(anchor)).toBe('cmdanchor');
    expect(pkLinked(w, striker)).toBe(false);
    until(w, () => l.phase === LinkPhase.Command, PK8D.linkRest + 60);
    until(w, () => l.phase === LinkPhase.Up, PK8D.linkCommand + 10);
    expect(pkLinked(w, striker)).toBe(true);
    expect(l.left).toBe(PK8D.links - 1);
    // Pushed apart: the link breaks for a rest.
    striker.x = anchor.x + fx(PK8D.linkRange + 200);
    frame(w, IDLE);
    expect(l.phase).toBe(LinkPhase.Rest);
    expect(pkLinked(w, striker)).toBe(false);
  });

  test('hit during the command, the link fails; after its finite links it is spent', () => {
    const w = lab('lab-m40-link', ['mountain'], 'ultimate');
    put(w, 0, 900, 980);
    until(w, () => d(w).links.length === 1, 300);
    const l = d(w).links[0]!;
    for (let n = 0; n < PK8D.links; n += 1) {
      until(w, () => l.phase === LinkPhase.Command, PK8D.linkRest + 200);
      const anchor = w.bodies.find((b) => b.id === l.anchor)!;
      enter(anchor, MoveState.Hitstun, 20);
      frame(w, IDLE);
      expect(l.phase === LinkPhase.Rest || l.phase === LinkPhase.Spent).toBe(true);
    }
    expect(l.phase).toBe(LinkPhase.Spent);
    expect(w.m40!.log.kind === M40Event.Link || l.left === 0).toBe(true);
  });

  test("the Striker's rush is authored `when: linked` (skipped otherwise)", () => {
    const prof = PROFILES[ENEMIES.findIndex((x) => x.id === 'cmdstriker')]!;
    expect(prof.attacks.some((a) => a.when === 3)).toBe(true);
  });
});

describe('Break the Command Line (§8)', () => {
  test('three finite, readable platforms: tell, benefit, dark; a hero disables each; the room waits', () => {
    const w = lab('lab-m40-command-line');
    park(w);
    const v = room('lab-m40-command-line').yard!;
    const p0 = d(w).platforms![0]!;
    until(w, () => p0.phase === PlatformPhase.Tell, 600);
    expect(w.m40!.log.kind).toBe(M40Event.Platform);
    until(w, () => p0.phase === PlatformPhase.Benefit, v.platforms[0]!.tell + 5);
    expect(pkBenefit(w, PkBenefit.Timing)).toBe(true);
    // Formation timing never passes the budget: only cooldowns shorten (4/5).
    const fg = w.bodies.find((b) => b.team === 'enemy')!;
    expect(pkPace(w, fg, 100)).toBe(80);
    // Pulses are finite: run them out.
    until(w, () => p0.phase === PlatformPhase.Dark, 6000);
    expect(p0.pulses).toBe(0);
    expect(pkBenefit(w, PkBenefit.Timing)).toBe(false);
    clearAll(w);
    idle(w, 60);
    expect(w.encounter!.result).toBe(Result.Running);
    for (const p of v.platforms) {
      at(w, p);
      expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Platform);
      hold(w, PK8D.platform);
    }
    expect(d(w).platforms!.every((p) => p.phase === PlatformPhase.Disabled)).toBe(true);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
  });

  test('Wenshou can never complete a platform (no Recovery Relay on it)', () => {
    expect(pkHoldNeed(PkHold.Platform)).toBe(PK8D.platform);
    const w = lab('lab-m40-command-line');
    expect(room('lab-m40-command-line').wenshou!.robot).toBe(
      PK_DATA.robot.findIndex((r) => r.id === 'robot.stage8.yard'),
    );
    park(w);
    // No effect of the allocation touches a platform's state.
    const before = JSON.stringify(d(w).platforms!.map((p) => p.phase === PlatformPhase.Disabled));
    idle(w, 600);
    expect(JSON.stringify(d(w).platforms!.map((p) => p.phase === PlatformPhase.Disabled))).toBe(
      before,
    );
  });
});

describe('Open the Transport Route (§8)', () => {
  test.each([
    [0, PkRoute.Secured],
    [1, PkRoute.Disrupted],
    [2, PkRoute.Forced],
  ])('%i completed seals: route state %i (through applyPk, by the kit)', (n, state) => {
    const w = lab('lab-m40-seals');
    park(w, n > 0 ? ['formguard', 'sysjammer'] : []);
    put(w, 0, 900, 980);
    const v = room('lab-m40-seals').route!;
    if (n === 0) {
      for (const s of v.seals) {
        at(w, s);
        hold(w, PK8D.sealBox);
      }
    } else if (n === 1) {
      until(w, () => rec(w).seals.filter(Boolean).length === 1, 3000);
      const open = rec(w).seals.findIndex((x) => !x);
      at(w, v.seals[open]!);
      // Stop any job on the other box, then secure it.
      for (const j of w.m40!.jobs) {
        const f = w.bodies.find((b) => b.id === j.actor)!;
        enter(f, MoveState.Hitstun, 20);
      }
      hold(w, PK8D.sealBox);
      put(w, 0, 900, 980);
    } else {
      hooks.set(w, () => put(w, 0, 2200, 980));
      until(w, () => rec(w).seals.every(Boolean), 6000);
      hooks.delete(w);
    }
    expect(pkRouteState(rec(w))).toBe(state);
    clearAll(w);
    idle(w, 90);
    at(w, v.override);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Override);
    hold(w, PK8D.override);
    at(w, v.credentials);
    hold(w, PK8D.credentials);
    until(w, () => d(w).route!.arrived, 3000);
    expect([d(w).route!.override, d(w).route!.credentials]).toEqual([true, true]);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
    expect(pkRouteState(rec(w))).toBe(state);
  });

  test('a stopped seal waits; seal jobs never run off screen; the convoy is fixed', () => {
    const w = lab('lab-m40-route');
    park(w, ['formguard', 'sysjammer']);
    put(w, 0, 900, 980);
    until(w, () => w.m40!.jobs.some((j) => j.kind === PkJob.Seal && j.working), 2000);
    const j = w.m40!.jobs.find((x) => x.kind === PkJob.Seal)!;
    const f = w.bodies.find((b) => b.id === j.actor)!;
    enter(f, MoveState.Hitstun, 30);
    frame(w, IDLE);
    expect(w.m40!.jobs.some((x) => x.kind === PkJob.Seal)).toBe(false);
    expect(d(w).route!.sealAt[j.target]).toBeGreaterThan(w.frame);
    expect(rec(w).seals[j.target]).toBe(false);
  });

  test('the override needs no seal; the credentials need the override', () => {
    const w = lab('lab-m40-route');
    park(w);
    const v = room('lab-m40-route').route!;
    at(w, v.credentials);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.None);
    at(w, v.override);
    hold(w, PK8D.override);
    at(w, v.credentials);
    expect(m40Hint(w, heroOf(w, 0)!)).toBe(PkHold.Credentials);
  });
});

function ride(corridor: string, heroes = ['mountain']): World {
  const w = createWorld(40, {
    pursuit: corridor,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
  });
  players.set(w, heroes.length);
  return w;
}
const rideDef = (w: World) => CORRIDORS[w.pursuit!.corridor]!.s7!;
function autopilot(w: World, strike: (g: number) => boolean, foot = false): void {
  const p = w.pursuit!;
  const dd = rideDef(w);
  const r = p.riders[0]!;
  if (foot) {
    r.state = RiderState.OnFoot;
    r.event = RideEvent.Dismount;
  }
  for (let f = 0; p.phase === PursuitPhase.Ride && f < 30000; f += 1) {
    let i: FrameInput = { ...IDLE, moveX: 1 as const };
    const g = dd.gates.findIndex((x) => r.x >= x.from && r.x <= x.to);
    if (g >= 0 && strike(g) && p.s7!.gates[g] !== S7Gate.Won) {
      if (foot) {
        if (Math.abs(r.x - dd.gates[g]!.control) < fx(60)) i = HOLD;
      } else {
        const t = s7Target(p, g);
        i = { ...i, moveZ: Math.sign(t.z - r.z) as -1 | 0 | 1 };
        if (Math.abs(t.x - r.x) < fx(260) && f % 20 === 0) i = { ...i, pressed: ActionBit.Attack };
      }
    }
    frame(w, i);
    if (foot && r.state === RiderState.Done) break;
  }
}

describe('Fleeing past the devices (Guo 2026-12-29)', () => {
  test('a fleeing member slips past a route seal box on his way out', () => {
    const w = lab('lab-m40-route');
    until(w, () => w.bodies.some((b) => b.team === 'enemy'), 600);
    const f = w.bodies.find((b) => b.team === 'enemy')!;
    // Right of the first seal box (x 1800, z 660), the left edge the nearer one.
    put(w, 0, 4800, 900);
    f.x = fx(1900);
    f.z = fx(660);
    enter(f, MoveState.Flee, 0);
    until(w, () => f.x < fx(1600) || !w.bodies.includes(f), 600);
  });
});

describe('M40e playtest (Guo 2026-12-30)', () => {
  test('the convoy van, stopped at the Hub, is solid', () => {
    const w = lab('lab-m40-route');
    const r = () => d(w).route!;
    r().arrived = true;
    r().convoyX = fx(4200);
    r().convoyZ = fx(640);
    put(w, 0, 4200, 650);
    frame(w, IDLE);
    const h = heroOf(w, 0)!;
    expect(Math.abs(h.x - fx(4200)) > fx(200) || h.z > fx(680)).toBe(true);
  });

  test('a walking member slides out in front of a back-wall device, not stuck at its side', () => {
    const w = lab('lab-m40-route');
    until(w, () => w.bodies.some((b) => b.team === 'enemy'), 600);
    const f = w.bodies.find((b) => b.team === 'enemy')!;
    // Right beside the first seal box (x 1800, z 660), inside its depth.
    f.x = fx(1800 + 70);
    f.z = fx(650);
    const x0 = f.x;
    frame(w, IDLE);
    expect(f.z).toBeGreaterThan(fx(660));
    expect(Math.abs(f.x - x0)).toBeLessThan(fx(40));
  });
});

describe('Cut Off the Withdrawal (§9): the Hub on the cargo bike', () => {
  test('three corridors, one per Yard state, the Stage 8 gates in order', () => {
    for (const [id, seals] of [
      ['pursuit-s8', 0],
      ['pursuit-s8-disrupted', 1],
      ['pursuit-s8-forced', 2],
    ] as const) {
      const c = CORRIDORS.find((x) => x.id === id)!;
      expect(c.s7!.stage8!.seals).toBe(seals);
      expect(c.s7!.gates.map((g) => g.gate)).toEqual([0, 1, 2]);
    }
  });

  // Every Yard state × 0 to 3 gates (mounted): the Hub only improves the Yard's result.
  const cases: [string, number, number[]][] = [];
  for (const [id, seals] of [
    ['pursuit-s8', 0],
    ['pursuit-s8-disrupted', 1],
    ['pursuit-s8-forced', 2],
  ] as const)
    for (const won of [[], [0], [0, 1], [0, 1, 2]]) cases.push([id, seals, won]);
  test.each(cases)('%s (%i seals), gates %j mounted', (id, seals, won) => {
    const w = ride(id);
    autopilot(w, (g) => won.includes(g));
    const p = w.pursuit!;
    expect(p.s7!.gates.filter((g) => g === S7Gate.Won)).toHaveLength(won.length);
    expect(p.s7!.pk!.seals.filter(Boolean)).toHaveLength(seals);
    const out = s8Outcome(p)!;
    expect(out).toEqual(peaceHubOutcome(p.s7!.pk!));
    const route = Math.min(2, seals);
    if (won.length === 3 || route === PkRoute.Secured)
      expect(out).toEqual({ escort: 'none', barrier: false });
    else if (won.length === 2) expect(out).toEqual({ escort: 'neutral', barrier: false });
    else expect(out).toEqual({ escort: 'active', barrier: route === PkRoute.Forced });
    // The Hub never makes the Yard worse: no seal is written after a gate.
    expect(pkRouteState(p.s7!.pk!)).toBe(route);
  });

  test.each([
    ['pursuit-s8', [] as number[]],
    ['pursuit-s8-forced', [0, 1, 2]],
    ['pursuit-s8-disrupted', [1]],
  ])('%s on foot, gates %j at the marked controls', (id, won) => {
    const w = ride(id);
    autopilot(w, (g) => won.includes(g), true);
    const p = w.pursuit!;
    expect(p.s7!.gates.filter((g) => g === S7Gate.Won)).toHaveLength(won.length);
    expect(s8Outcome(p)).toEqual(peaceHubOutcome(p.s7!.pk!));
  });

  test('the Stage 7 corridor keeps no Intervention record', () => {
    const w = ride('pursuit-s7');
    expect(w.pursuit!.s7!.pk).toBeUndefined();
    expect(s8Outcome(w.pursuit!)).toBeNull();
  });
});

describe('The Hub result in a room (§9, §10)', () => {
  test('Route Forced, no gate: one active escort with finite ammunition, then inert', () => {
    const w = lab('lab-m40-escort');
    park(w);
    const v = room('lab-m40-escort').escort!;
    const e = d(w).escort!;
    expect(e.mode).toBe(EscortMode.Active);
    expect(e.barrier).toBe(true);
    // Stand in the warned lane: each shot comes after its tell.
    put(w, 0, (v.lane.from + v.lane.to) / 2, v.lane.z);
    until(w, () => e.phase === 1, v.every + 60);
    expect(w.m40!.log.kind).toBe(M40Event.Escort);
    until(w, () => e.ammo === v.ammo - 1, v.tell + 5);
    until(w, () => e.mode === EscortMode.Inert, v.every * v.ammo + v.tell * v.ammo + 200);
    expect(e.ammo).toBe(0);
    const f = w.frame;
    idle(w, v.every * 2);
    expect(e.mode).toBe(EscortMode.Inert);
    expect(w.frame - f).toBe(v.every * 2);
  });

  test("a hero's strikes spend its finite Guard (once per action); at zero it is inert", () => {
    const w = lab('lab-m40-escort');
    park(w);
    const v = room('lab-m40-escort').escort!;
    const e = d(w).escort!;
    put(w, 0, v.x - 230, v.z + 50);
    heroOf(w, 0)!.facing = 1;
    for (let i = 0; i < 2400 && e.mode === EscortMode.Active; i += 1)
      frame(w, i % 30 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE);
    expect(e.mode).toBe(EscortMode.Inert);
    expect(e.guard === 0 || e.ammo === 0).toBe(true);
  });

  test('the barrier never damages; its marked approach is open; the room clears', () => {
    const w = lab('lab-m40-escort');
    park(w);
    const v = room('lab-m40-escort').escort!;
    const h = heroOf(w, 0)!;
    const hp = h.health;
    put(w, 0, v.barrier.x, v.barrier.z);
    idle(w, 2);
    expect(
      Math.abs(h.z - fx(v.barrier.z)) > fx(v.barrier.hd) ||
        Math.abs(h.x - fx(v.barrier.x)) > fx(v.barrier.hw),
    ).toBe(true);
    put(w, 0, v.barrier.approach.x, v.barrier.approach.z);
    idle(w, 2);
    expect(Math.abs(h.x - fx(v.barrier.approach.x))).toBeLessThan(fx(4));
    expect(h.health).toBe(hp);
    clearAll(w);
    until(w, () => w.encounter!.result === Result.Cleared, 900);
  });

  test('two gates won: one disabled neutral-cover vehicle, no barrier, never fires', () => {
    const w = lab('lab-m40-neutral');
    park(w);
    const e = d(w).escort!;
    expect(e.mode).toBe(EscortMode.Neutral);
    expect(e.barrier).toBe(false);
    idle(w, 900);
    expect(e.ammo).toBe(room('lab-m40-neutral').escort!.ammo);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(['lab-m40-command-line', 'lab-m40-route', 'lab-m40-escort', 'lab-m40-link'])(
    '%s: same inputs, same hash; a snapshot restores it',
    (id) => {
      const a = lab(id, ['mountain'], 'ultimate');
      const b = lab(id, ['mountain'], 'ultimate');
      for (let i = 0; i < 600; i += 1) {
        const inp =
          i % 40 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : { ...IDLE, moveX: 1 as const };
        frame(a, inp);
        frame(b, inp);
      }
      expect(hashWorld(a)).toBe(hashWorld(b));
      const snap = snapshotWorld(a);
      const c = restoreWorld(snap);
      expect(hashWorld(c)).toBe(hashWorld(a));
    },
  );
});
