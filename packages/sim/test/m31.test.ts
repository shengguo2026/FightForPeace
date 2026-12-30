import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import {
  type FrameInput,
  ItemState,
  MoveState,
  Special,
  type Fighter,
  type World,
} from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import { ENEMIES, kitOf, routeAction, routeCode } from '../src/combat/roster';
import { WEAPONS } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { enterBeat } from '../src/stage/run';
import { dealDamage } from '../src/combat/damage';
import { startStagger } from '../src/enemies/boss';
import { snapshotWorld, restoreWorld } from '../src/net/snapshot';
import { MOUNTED, CORRIDORS, RiderState, mountOf, setupPursuit } from '../src/mounted/pursuit';
import { PassPhase } from '../src/shared/state';
import {
  CaseState,
  ChannelPhase,
  OBJECTIVES,
  UnitPhase,
  objectiveCheckpoint,
  restoreObjectives,
} from '../src/objectives/state';
import { caseOutcome, objectiveGrade, unitCondition } from '../src/objectives/results';
import { botInput } from './arenaBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const kit = (id: string) => ENEMIES.findIndex((k) => k.id === id);
const base = (f: Fighter) => ENEMIES[f.hero]!.art ?? ENEMIES[f.hero]!.id;
const enemiesOf = (w: World, id: string) =>
  w.bodies.filter(
    (b) => b.team === 'enemy' && (ENEMIES[b.hero]!.id.startsWith(id) || base(b) === id),
  );
const itemOf = (w: World, id: string) => w.items.find((i) => WEAPONS[i.def]!.id === id)!;
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss?.id)!;
function idle(w: World, frames: number): void {
  for (let i = 0; i < frames; i += 1) step(w, [IDLE]);
}
function arrive(w: World): void {
  for (let i = 0; i < 400 && w.encounter!.wave < 0; i += 1) step(w, [IDLE]);
}
const press = (bits: number, extra: Partial<FrameInput> = {}): FrameInput => ({
  ...IDLE,
  ...extra,
  pressed: bits,
});
/** The id of the attack a fighter is running ('' when none). */
const actionOf = (f: Fighter) =>
  f.state === MoveState.Attack || f.special !== Special.None
    ? (kitOf(f)?.actions[f.action]?.id ?? '')
    : '';
function lab(arena: string, difficulty = 'medium', heroes = ['mountain'], safe = true): World {
  return createWorld(31, {
    arena,
    difficulty,
    heroes,
    cheats: safe ? { hero: [SAFE, SAFE], session: 0 } : undefined,
  });
}
function until(w: World, done: () => boolean, max = 4000, input: FrameInput = IDLE): void {
  for (let i = 0; i < max && !done(); i += 1) step(w, [input]);
  expect(done()).toBe(true);
}
/** Puts the hero next to a spot (pixels) and holds Interact until `done`. */
function holdAt(w: World, x: number, z: number, done: () => boolean, max = 400): void {
  const h = heroOf(w, 0)!;
  h.x = fx(x - 40);
  h.z = fx(z);
  h.state = MoveState.Idle;
  step(w, [PRESS]);
  until(w, done, max, HOLD);
}
/** Removes every enemy (the Lab's "clear the room"). */
const clear = (w: World) => {
  arrive(w);
  w.bodies = w.bodies.filter((b) => b.team === 'hero');
  // No later wave arrives (the M31 room's waves spawn near the recorder).
  w.encounter!.result = 1;
};

const TOOLS = ['road-baton', 'tire-iron'];
const FOOD = ['noodle-box', 'electrolyte-drink', 'nut-bar', 'convoy-lunchbox'];
const CREW = ['blocker', 'interceptor', 'pursuer', 'restrainer', 'cbreaker', 'grappler'];
const ROOMS = [
  'lab-m31-blocker',
  'lab-m31-interceptor',
  'lab-m31-pursuer',
  'lab-m31-restrainer',
  'lab-m31-cbreaker',
  'lab-m31-grappler',
  'lab-m31-soren',
  'lab-m31-chen',
  'lab-m31-roadside',
  'lab-m31-chain',
  'lab-m31-crew',
  'lab-m31-kael-pursuit',
  'lab-m31-kael-chain',
  'lab-m31-kael-resolve',
  'lab-m31-kael',
];

describe('M31 registry order and data', () => {
  test('earlier weapons, kits and arenas keep their indices; the Stage 4 files come after them', () => {
    const ids = WEAPONS.map((w) => w.id);
    const last30 = ids.indexOf('wooden-cudgel');
    expect(last30).toBeGreaterThan(ids.indexOf('mara-hook'));
    for (const id of [...TOOLS, ...FOOD]) expect(ids.indexOf(id), id).toBeGreaterThan(last30);
    const kits = ENEMIES.map((k) => k.id);
    const last = kits.indexOf('snatcher');
    for (const id of [...CREW, 'soren', 'chenyue', 'kael'])
      expect(kits.indexOf(id), id).toBeGreaterThan(last);
    // The M31 rooms come after Storm over Qinglan's arenas, which stay where they were.
    const arenas = ARENAS.map((a) => a.id);
    expect(arenas.filter((a) => a.startsWith('lab-m31-'))).toEqual(ROOMS);
    const first = arenas.indexOf(ROOMS[0]!);
    // M31b appends the Stage 4 journey's arenas (s4- and stage4.) after them.
    expect(arenas.slice(first, first + ROOMS.length)).toEqual(ROOMS);
    // M32a appends its Lab rooms after them.
    expect(
      arenas
        .slice(first + ROOMS.length)
        .every((a) =>
          /^(s4-|stage4\.|lab-m32-|s5-|stage5\.|lab-m33-|rw-|reedwater\.|lab-m34-|mr-|medicineroad\.|lab-m36-|s6-|stage6\.|lab-m37-|vs-|vanishingsurvey\.|lab-m38-|rb-|roadbetween\.|lab-m39-|s7-|stage7\.|lab-m40-|s8-|stage8\.|ops-arena\.)/.test(
            a,
          ),
        ),
    ).toBe(true);
    expect(arenas.slice(0, first).at(-1)).toMatch(/^(sq-|storm\.)/);
    // The Broken-Road Test Track comes right before the Stage 4 journey's corridor.
    const c = CORRIDORS.map((x) => x.id);
    expect(c.indexOf('s4-broken-road')).toBe(c.indexOf('broken-road-track') + 1);
  });

  test('roles, rivals, Kael and the Council bike', () => {
    const prof = (id: string) => PROFILES[kit(id)]!;
    expect(prof('blocker').role).toBe('pressure');
    expect(prof('interceptor').role).toBe('flanker');
    expect(prof('restrainer').role).toBe('grappler');
    expect(prof('cbreaker').role).toBe('elite');
    expect(prof('grappler').role).toBe('elite');
    expect(prof('pursuer').mount?.kind).toBe(1);
    // Soren and Chen: Resolve-limited rivals, never a boss, a capture or a weapon user.
    for (const id of ['soren', 'chenyue']) {
      const p = prof(id);
      expect(p.rival, id).toEqual({ floor: 35, withdraw: 90 });
      expect(p.boss, id).toBeNull();
      expect(p.weapons, id).toBe(prof('blocker').weapons);
    }
    // Kael: three empty-hand phases and live custody.
    const k = prof('kael').boss!;
    expect(k.phases.map((p) => p.name)).toEqual([
      'Measured Pursuit',
      'Chain Control',
      'Burdened Resolve',
    ]);
    expect(k.phases.map((p) => p.from)).toEqual([100, 65, 30]);
    expect(k.phases.map((p) => p.breaker)).toEqual([false, false, true]);
    expect(k.phases.every((p) => !p.armed && !p.device && p.supports.length === 0)).toBe(true);
    expect(k.capture).toBe(true);
    expect(prof('kael').weapons).toBe(prof('blocker').weapons);
    const bike = MOUNTED.mounts.find((m) => m.id === 'council-bike')!;
    expect(bike.atZero).toBe('dismount');
    expect(mountOf(CORRIDORS.find((c) => c.id === 'broken-road-track')!).id).toBe('council-bike');
  });

  test('the testimony ladder and the originals and recorder outcomes (Stage 4 §7)', () => {
    expect(
      OBJECTIVES.ladders.find((l) => l.id === 'testimony')!.states.map((s) => [s.id, s.at]),
    ).toEqual([
      ['protected', 0],
      ['disrupted', 1],
    ]);
    const o = (id: string) => OBJECTIVES.outcomes.find((x) => x.id === id)!;
    expect(o('originals').documented).toBe(100);
    expect(o('originals').recovered).toBeGreaterThan(o('originals').disturbed);
    expect(o('recorder').recovered).toBe(o('recorder').disturbed);
    expect(o('recorder').missing).toBe(0);
  });
});

describe('Stage 4 tools and provisions', () => {
  test('the Tire Iron opens a roadside barrier at once; the baton is the faster tool', () => {
    const w = lab('lab-m31-roadside');
    const h = heroOf(w, 0)!;
    claim(w, h, itemOf(w, 'tire-iron'));
    const barrier = w.environment.breakables.find((b) => b.tags?.includes('barrier'))!;
    h.x = barrier.x - fx(120);
    h.z = barrier.z;
    h.facing = 1;
    step(w, [press(ActionBit.Attack)]);
    idle(w, 40);
    expect(barrier.state).toBe(3);
    expect(WEAPONS.find((x) => x.id === 'tire-iron')!.opens).toEqual(['barrier']);
    expect(WEAPONS.find((x) => x.id === 'road-baton')!.opens).toEqual([]);
  });

  test('each provision family raises its own bar when eaten (Interact + Up)', () => {
    const eat = (food: string) => {
      const w = lab('lab-m31-crew');
      const h = heroOf(w, 0)!;
      h.health = 100;
      h.defense = 10;
      h.meter = 0;
      const items = w.items.filter((i) => WEAPONS[i.def]!.id === food);
      const item = items[0] ?? null;
      if (!item) {
        // The lunchbox stands in Kael's room.
        const k = lab('lab-m31-kael');
        const kh = heroOf(k, 0)!;
        kh.health = 100;
        kh.defense = 10;
        kh.meter = 0;
        claim(k, kh, itemOf(k, food));
        step(k, [press(ActionBit.Interact, { moveZ: -1 })]);
        expect(kh.item, food).toBe(0);
        return [kh.health - 100, kh.defense - 10, kh.meter];
      }
      claim(w, h, item);
      step(w, [press(ActionBit.Interact, { moveZ: -1 })]);
      expect(h.item, food).toBe(0);
      return [h.health - 100, h.defense - 10, h.meter];
    };
    const [noodles, drink, bar, lunch] = FOOD.map(eat);
    expect(noodles![0]).toBeGreaterThan(0);
    expect(noodles!.slice(1)).toEqual([0, 0]);
    expect(drink![1]).toBeGreaterThan(0);
    expect([drink![0], drink![2]]).toEqual([0, 0]);
    expect(bar![2]).toBeGreaterThan(0);
    expect(bar!.slice(0, 2)).toEqual([0, 0]);
    expect(lunch!.every((v) => v > 0)).toBe(true);
  });
});

describe('Council utility bike', () => {
  test('zero Stability sets the rider down safely; Health untouched, the hero finishes on foot', () => {
    const c = CORRIDORS.findIndex((x) => x.id === 'broken-road-track');
    const w = createWorld(1, { difficulty: 'medium' });
    setupPursuit(w, c, 1);
    const h = heroOf(w, 0)!;
    const r = w.pursuit!.riders[0]!;
    const health = h.health;
    r.state = RiderState.Crash;
    r.since = w.frame;
    idle(w, 200);
    expect(r.state).toBe(RiderState.OnFoot);
    expect(h.health).toBe(health);
    for (let i = 0; i < 6000 && w.pursuit!.phase === 0; i += 1) step(w, [IDLE]);
    expect(w.pursuit!.phase).not.toBe(0);
  });

  test('in co-op one rider on foot and one mounted share the same pursuit to its end', () => {
    const c = CORRIDORS.findIndex((x) => x.id === 'broken-road-track');
    const w = createWorld(2, { difficulty: 'medium', heroes: ['mountain', 'river'] });
    setupPursuit(w, c, 1);
    const ride = { ...IDLE, moveX: 1 as const };
    for (let i = 0; i < 30; i += 1) step(w, [ride, ride]);
    expect(w.pursuit!.riders.length).toBe(2);
    const [a, b] = w.pursuit!.riders;
    a!.state = RiderState.Crash;
    a!.since = w.frame;
    for (let i = 0; i < 200; i += 1) step(w, [IDLE, ride]);
    expect(a!.state).toBe(RiderState.OnFoot);
    expect(b!.state).not.toBe(RiderState.OnFoot);
    for (let i = 0; i < 8000 && w.pursuit!.phase === 0; i += 1) step(w, [ride, ride]);
    expect(w.pursuit!.phase).not.toBe(0);
  });
});

describe('Stage 4 road crew', () => {
  /** Runs a trial room with the bot and collects every move each role used. */
  function trial(arena: string, frames = 2400, difficulty = 'medium') {
    const w = lab(arena, difficulty);
    const seen = new Map<string, Set<string>>();
    const states = new Set<number>();
    for (let i = 0; i < frames && w.encounter!.result === 0; i += 1) {
      step(w, [botInput(w)]);
      for (const e of w.bodies) {
        if (e.team !== 'enemy') continue;
        const a = actionOf(e);
        if (!a) continue;
        const k = base(e);
        if (!seen.has(k)) seen.set(k, new Set());
        seen.get(k)!.add(a);
      }
      states.add(heroOf(w, 0)!.state);
    }
    return { w, seen, states };
  }

  test.each(['blocker', 'interceptor', 'cbreaker', 'grappler'])(
    '%s uses its kit in its trial room',
    (role) => {
      const { seen } = trial(`lab-m31-${role}`, 3000, role === 'grappler' ? 'ultimate' : 'extreme');
      expect(seen.get(role)?.size ?? 0).toBeGreaterThanOrEqual(1);
    },
  );

  test('Restraint Controller: the strap loop holds a hero, who always gets free', () => {
    const { seen, states, w } = trial('lab-m31-restrainer', 3600);
    expect(seen.get('restrainer')?.has('strap-throw')).toBe(true);
    expect(states.has(MoveState.Grabbed) || states.has(MoveState.Restrained)).toBe(true);
    const h = heroOf(w, 0)!;
    idle(w, 400);
    expect([MoveState.Grabbed, MoveState.Restrained]).not.toContain(h.state);
  });

  test('Bike Pursuer: warned passes, then a safe dismount and the fight on foot', () => {
    const w = lab('lab-m31-pursuer', 'medium');
    arrive(w);
    const r = enemiesOf(w, 'pursuer')[0]!;
    const seen = new Set<number>();
    for (let i = 0; i < 6000 && r.ext!.rider!.phase !== PassPhase.Dismounted; i += 1) {
      step(w, [botInput(w)]);
      seen.add(r.ext!.rider!.phase);
    }
    expect(seen.has(PassPhase.Warn)).toBe(true);
    expect(r.ext!.rider!.phase).toBe(PassPhase.Dismounted);
    expect(r.health).toBeGreaterThan(0);
  });
});

describe('Soren Beck and Chen Yue (Resolve-limited rivals)', () => {
  test.each([
    ['lab-m31-soren', 'soren'],
    ['lab-m31-chen', 'chenyue'],
  ])('%s: never below the floor, never captured; the rival withdraws', (arena, id) => {
    const w = lab(arena, 'medium');
    arrive(w);
    const r = enemiesOf(w, id)[0]!;
    const floor = Math.trunc((r.maxHealth * 35) / 100);
    // Far more damage than the rival has: the floor holds.
    dealDamage(w, r, r.maxHealth * 3);
    expect(r.health).toBe(floor);
    let withdrew = false;
    for (let i = 0; i < 2400 && !withdrew; i += 1) {
      step(w, [botInput(w)]);
      expect(r.health).toBeGreaterThanOrEqual(floor);
      expect([MoveState.Surrender, MoveState.Restrained]).not.toContain(r.state);
      if (r.state === MoveState.Flee) withdrew = true;
    }
    expect(withdrew).toBe(true);
    expect(w.encounter!.boss).toBeNull();
  });
});

describe('Kael Rell', () => {
  test('each Lab room starts him in its phase at that phase’s Health', () => {
    const rooms = ['lab-m31-kael-pursuit', 'lab-m31-kael-chain', 'lab-m31-kael-resolve'];
    rooms.forEach((room, phase) => {
      const w = lab(room);
      arrive(w);
      const k = boss(w);
      expect(w.encounter!.boss!.phase, room).toBe(phase);
      expect(k.health).toBe(Math.trunc((k.maxHealth * [100, 65, 30][phase]!) / 100));
      expect(k.item).toBe(0);
    });
  });

  test('Chain Control: his holds always let the hero go', () => {
    const w = lab('lab-m31-kael-chain');
    arrive(w);
    const k = boss(w);
    const h = heroOf(w, 0)!;
    const seen = new Set<string>();
    let held = 0;
    let longest = 0;
    for (let i = 0; i < 3600 && w.encounter!.result === 0; i += 1) {
      step(w, [botInput(w)]);
      const a = actionOf(k);
      if (a) seen.add(a);
      held = h.state === MoveState.Grabbed || h.state === MoveState.Restrained ? held + 1 : 0;
      longest = Math.max(longest, held);
    }
    expect(
      ['clinch-knees', 'double-leg', 'joint-control', 'body-lock-trip', 'kael-hip-throw'].some(
        (m) => seen.has(m),
      ),
    ).toBe(true);
    expect(longest).toBeLessThan(400);
  });

  test('custody only through the legal defeat: surrender on a Resolve break, forced at Health 0', () => {
    const w = lab('lab-m31-kael-resolve');
    arrive(w);
    const k = boss(w);
    expect(w.encounter!.boss!.capture).toBe(0);
    startStagger(w, k);
    expect(w.encounter!.boss!.capture).toBe(1);
    expect(k.state).toBe(MoveState.Surrender);
    const w2 = lab('lab-m31-kael-resolve');
    arrive(w2);
    const k2 = boss(w2);
    dealDamage(w2, k2, k2.health);
    expect(w2.encounter!.boss!.capture).toBe(2);
    // Above the surrender Health, a Resolve break is a Stagger window, not custody.
    const w3 = lab('lab-m31-kael-pursuit');
    arrive(w3);
    startStagger(w3, boss(w3));
    expect(w3.encounter!.boss!.capture).toBe(0);
  });

  test.each(['medium', 'ultimate'])(
    'The Weight He Carries at %s: two heroes reach a capture, deterministically',
    (difficulty) => {
      const run = () => {
        const w = lab('lab-m31-kael', difficulty, ['mountain', 'river']);
        for (let i = 0; i < 60 * 300 && w.encounter!.result === 0; i += 1)
          step(w, [botInput(w, 0), botInput(w, 1)]);
        return w;
      };
      const a = run();
      expect(a.encounter!.result).toBe(1);
      expect(a.encounter!.boss!.capture).toBeGreaterThan(0);
      expect(hashWorld(run())).toBe(hashWorld(a));
    },
    300_000,
  );

  test('a snapshot restored mid-fight continues to the same hash', () => {
    const w = lab('lab-m31-kael-chain');
    for (let i = 0; i < 900; i += 1) step(w, [botInput(w)]);
    const copy = restoreWorld(snapshotWorld(w));
    for (let i = 0; i < 600; i += 1) {
      step(w, [botInput(w)]);
      step(copy, [botInput(copy)]);
    }
    expect(hashWorld(copy)).toBe(hashWorld(w));
  });
});

describe('Chain of custody (Stage 4 §7)', () => {
  const ROOM = 'lab-m31-chain';
  const def = () => ARENAS.find((a) => a.id === ROOM)!.objectives!;
  const originals = (w: World) => w.objectives!.cases[0]!;
  const recorder = (w: World) => w.objectives!.cases[1]!;

  test('the originals start Secure in the convoy; never Missing', () => {
    const w = lab(ROOM);
    expect(originals(w).state).toBe(CaseState.Collected);
    expect(caseOutcome(originals(w))).toBe('documented');
    // The recorder lies on the road: Lost until a hero secures it.
    expect(caseOutcome(recorder(w))).toBe('missing');
    expect(w.objectives!.units.every((u) => u.phase === UnitPhase.Captive)).toBe(true);
  });

  test('only the Convoy Breaker works a breach; exactly two exist, each at most once', () => {
    const d = def();
    const breaches = d.channels.filter((c) => !c.unit && c.target === 0);
    expect(breaches.length).toBe(2);
    expect(breaches.every((c) => c.kits.length === 1 && c.kits[0] === 'cbreaker')).toBe(true);
    const w = lab(ROOM, 'medium', ['mountain'], false);
    const h = heroOf(w, 0)!;
    h.x = fx(300);
    until(w, () => originals(w).state === CaseState.Disturbed, 6000);
    const breaker = w.bodies.find(
      (b) => b.id === w.objectives!.channels.find((c) => c.phase === ChannelPhase.Done)?.actor,
    );
    expect(breaker === undefined || base(breaker) === 'cbreaker').toBe(true);
    expect(caseOutcome(originals(w))).toBe('disturbed');
    // Recovered by a hero's hold, then committed at the anchor.
    clear(w);
    holdAt(w, 1500, 760, () => originals(w).state === CaseState.Recovered);
    holdAt(w, 1500, 760, () => originals(w).state === CaseState.Sealed);
    expect(caseOutcome(originals(w))).toBe('recovered');
    // Sealed, nothing reopens it: every channel against it closes.
    idle(w, 120);
    const done = w.objectives!.channels.filter(
      (c, i) => !d.channels[i]!.unit && d.channels[i]!.target === 0,
    );
    expect(
      done.every((c) => c.phase === ChannelPhase.Done || c.phase === ChannelPhase.Closed),
    ).toBe(true);
  });

  test('a protected group: Protected, Evacuating, Cleared; one disruption at most', () => {
    const w = lab(ROOM);
    const u = () => w.objectives!.units[0]!;
    // One marked disruption opportunity per group (the data), closed for good once used.
    const d = def();
    expect(d.units.every((x) => x.grace > 0)).toBe(true);
    for (let i = 0; i < d.units.length; i += 1)
      expect(d.channels.filter((c) => c.unit && c.target === i).length).toBe(1);
    heroOf(w, 0)!.x = fx(2600);
    until(w, () => u().count === 1, 6000);
    expect(unitCondition(w, 0)).toBe(1);
    const ch = d.channels.findIndex((c) => c.unit && c.target === 0);
    expect(w.objectives!.channels[ch]!.phase).toBe(ChannelPhase.Done);
    // The hero signals the archivist to move (Evacuating), she reaches the anchor (Cleared).
    clear(w);
    const hh = heroOf(w, 0)!;
    hh.ko = false;
    hh.health = hh.maxHealth;
    const unit = d.units[0]!;
    holdAt(w, unit.x, unit.z, () => u().phase !== UnitPhase.Captive);
    until(w, () => u().phase === UnitPhase.Safe, 2000);
    expect(u().locked).toBe(true);
    expect(u().count).toBe(1);
  });

  test('the recorder: Intact when secured untouched, Damaged once kicked, Lost if left', () => {
    const w = lab(ROOM);
    clear(w);
    holdAt(w, 2300, 940, () => recorder(w).state === CaseState.Collected);
    holdAt(w, 2300, 940, () => recorder(w).state === CaseState.Sealed);
    expect(caseOutcome(recorder(w))).toBe('documented');
    const w2 = lab(ROOM, 'medium', ['mountain'], false);
    heroOf(w2, 0)!.x = fx(300);
    until(w2, () => recorder(w2).state === CaseState.Disturbed, 8000);
    expect(caseOutcome(recorder(w2))).toBe('disturbed');
  });

  test('a restore never reopens sealed originals; the grade counts evidence and people', () => {
    const w = lab(ROOM);
    const cp = objectiveCheckpoint(w)!;
    clear(w);
    holdAt(w, 1500, 760, () => originals(w).state === CaseState.Sealed);
    restoreObjectives(w, cp);
    expect(originals(w).state).toBe(CaseState.Sealed);
    const g = objectiveGrade(w)!;
    expect(g.lines.map((l) => l.id)).toEqual(['evidence', 'people']);
    // Originals Documented, recorder Lost (0): evidence 50 % of 62; people untouched: 38.
    expect(g.points).toBe(31 + 38);
  });

  test('same inputs, same hash; a snapshot mid-channel continues to the same hash', () => {
    const run = () => {
      const w = lab(ROOM, 'extreme');
      for (let i = 0; i < 1500; i += 1) step(w, [botInput(w)]);
      return w;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    const copy = restoreWorld(snapshotWorld(a));
    for (let i = 0; i < 600; i += 1) {
      step(a, [botInput(a)]);
      step(copy, [botInput(copy)]);
    }
    expect(hashWorld(copy)).toBe(hashWorld(a));
  });
});

describe('M31a playtest fixes (Guo 2026-12-01)', () => {
  test('every weapon action route code names its own action (weapons 16 and later)', () => {
    for (const team of ['hero', 'enemy'] as const)
      for (const kit of [0, 3, ENEMIES.length - 1])
        WEAPONS.forEach((wdef, wkit) => {
          const owner = { team, hero: kit, wkit };
          kitOf(owner)?.actions.forEach((a, i) => {
            expect(routeAction(routeCode(team, kit, i, wkit)), `${team} ${kit} ${wdef.id}`).toBe(a);
          });
        });
    // Codes of the first sixteen weapons never changed (replay hashes).
    expect(routeCode('hero', 1, 2, 15)).toBe((1024 + 16 + 15) * 64 + 2);
  });

  test('a thrown Folding Road Baton and Tire Iron hit the crew', () => {
    for (const id of ['road-baton', 'tire-iron']) {
      const w = lab('lab-m31-blocker');
      arrive(w);
      idle(w, 30);
      const h = heroOf(w, 0)!;
      const e = w.bodies.find((b) => b.team === 'enemy')!;
      claim(
        w,
        h,
        spawnItem(
          w,
          WEAPONS.findIndex((x) => x.id === id),
          0,
          0,
        ),
      );
      h.x = e.x - fx(300);
      h.z = e.z;
      h.facing = 1;
      const hp = e.health;
      step(w, [PRESS]);
      for (let i = 0; i < 60 && e.health === hp; i += 1) {
        e.x = h.x + fx(300);
        e.z = h.z;
        step(w, [IDLE]);
      }
      expect(e.health, id).toBeLessThan(hp);
    }
  });

  test('the M31 rooms use the stage food rules: walk over food, or pick it up and eat', () => {
    const w = lab('lab-m31-crew');
    arrive(w);
    const h = heroOf(w, 0)!;
    const box = itemOf(w, 'noodle-box');
    // Full Health: walking over leaves it lying.
    h.x = box.x;
    h.z = box.z;
    step(w, [IDLE]);
    expect(box.state).toBe(ItemState.Ground);
    // Hurt: walking over eats it.
    h.health = 100;
    step(w, [IDLE]);
    expect(box.state).toBe(ItemState.Gone);
    expect(h.health).toBeGreaterThan(100);
    expect(h.item).toBe(0);
    // Picked up with Interact, food is eaten at once (no W + J).
    const drink = itemOf(w, 'electrolyte-drink');
    h.defense = 100;
    h.x = drink.x - fx(30);
    h.z = drink.z;
    h.facing = 1;
    step(w, [PRESS]);
    idle(w, 30);
    expect(drink.state).toBe(ItemState.Gone);
    expect(h.item).toBe(0);
  });

  test('a hero still in protected air recovery starts the next beat actionable', () => {
    const w = createWorld(7, { stage: 'storm', difficulty: 'medium', heroes: ['mountain'] });
    const h = heroOf(w, 0)!;
    h.state = MoveState.Launched;
    h.protectedRecovery = true;
    h.airRecover = true;
    enterBeat(w, 1);
    expect(h.state).toBe(MoveState.Idle);
    expect(h.protectedRecovery).toBe(false);
    expect(h.airRecover).toBe(false);
  });
});
