/**
 * M39d *Hold the Three Keys* and Silas Kern (plan
 * docs/superpowers/plans/2026-12-27-m39d-stage7-silas-and-the-reveal.md; spec §7.9, §8, §11, §12,
 * review 32 checks 5 and 10): the three authentication nodes (a crew completion resets one node
 * and writes one node incident, never integrity); the reveal; Silas at once with no ordinary
 * wave; Controlled Access, Suppression Geometry (one lane solo, two staggered co-op), Last
 * Redaction (stopped and completed; Objective Interference pauses a step) and Closed File; his
 * raised hand against Wenshou's effect; the one boss allocation across a restart from the
 * pre-boss anchor; live custody solo and co-op; Tomas's statement; determinism and the snapshot.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit, DirBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { dealDamage } from '../src/combat/damage';
import { bossHit } from '../src/enemies/boss';
import { CUSTODY, CustodyState, custodyRecord } from '../src/shared/m33state';
import { HL_ROBOT, HlLedgerState, HlRobotState, copyHlRecord } from '../src/objectives/hlledger';
import {
  HlHold,
  HlJob,
  LaneMode,
  M39Event,
  PurgeMode,
  StatementStep,
  WenshouMode,
} from '../src/shared/m39state';
import {
  CONSOLE_HALF,
  HL_D,
  HL_STATEMENT_LINES,
  NODE_HALF,
  SHUTTER_HALF,
  SilasPhase,
  nodeInReach,
  pausePurge,
  silasAnchor,
} from '../src/shared/m39d';
import { hlRole } from '../src/shared/m39';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = [
  'lab-m39-keys',
  'lab-m39-silas-1',
  'lab-m39-silas-2',
  'lab-m39-silas-3',
  'lab-m39-silas-4',
  'lab-m39-silas',
];

const players = new WeakMap<World, number>();
const pinned = new WeakMap<World, { x: number; z: number }>();
function lab(
  arena: string,
  heroes = ['mountain'],
  extra: { hlRecord?: ReturnType<typeof copyHlRecord> } = {},
): World {
  const w = createWorld(39, {
    arena,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
    ...extra,
  });
  players.set(w, heroes.length);
  for (let i = 0; i < 400 && (w.encounter?.wave ?? 0) < 0; i += 1) frame(w, IDLE);
  return w;
}
function frame(w: World, i: FrameInput): void {
  const p = pinned.get(w);
  if (p)
    for (let k = 0; k < (players.get(w) ?? 1); k += 1) {
      const h = heroOf(w, k);
      if (!h) continue;
      h.x = fx(p.x + k * 60);
      h.z = fx(p.z);
      h.vx = 0;
      h.vz = 0;
      h.health = h.maxHealth;
    }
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
/** Keeps the heroes standing at (x, z), unhurt, every frame from now on (null: let go). */
function pin(w: World, at: { x: number; z: number } | null): void {
  if (at) pinned.set(w, at);
  else pinned.delete(w);
}
const silas = (w: World) => w.bodies.find((b) => b.id === w.encounter?.boss?.id)!;
const boss = (w: World) => w.encounter!.boss!;
const d = (w: World) => w.m39!.d!;
const room = (id: string) => ARENAS.find((a) => a.id === id)!.hidden!;
const robotOf = (w: World, id: string) => w.m39!.record.robot[room(id).wenshou!.robot]!;
const SILAS_ROBOT = HL_ROBOT.indexOf('robot.stage7.silas');

describe('M39d data', () => {
  test('the rules version, the rooms and Silas kit', () => {
    expect(RULES_VERSION).toBe('m40b');
    for (const id of ROOMS)
      expect(
        ARENAS.some((a) => a.id === id),
        id,
      ).toBe(true);
    const k = ENEMIES.findIndex((e) => e.id === 'silas');
    const prof = PROFILES[k]!;
    expect(prof.custody).toBe('key');
    const phases = prof.boss!.phases;
    expect(phases.map((p) => p.require)).toEqual(['gear', 'none', 'purge', 'none']);
    expect(phases.map((p) => p.from)).toEqual([100, 66, 33, 30]);
    // Wenshou's boss allocation offers Mobile Cover and Objective Interference only.
    expect(room('lab-m39-silas').wenshou!.robot).toBe(SILAS_ROBOT);
  });
});

describe('Hold the Three Keys', () => {
  const STANDS = room('lab-m39-keys').nodes!.stands;
  function align(w: World, n: number): void {
    pin(w, { x: STANDS[n]!.x, z: STANDS[n]!.z + 30 });
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Node);
    until(w, () => d(w).nodes[n]!.done, room('lab-m39-keys').nodes!.need + 10, HOLD);
    frame(w, IDLE);
  }
  function parkCrew(w: World): void {
    for (const b of w.bodies)
      if (b.team === 'enemy' && hlRole(b) !== 'silas') {
        b.x = w.bounds.maxX + fx(4000);
        b.z = fx(700);
      }
  }

  test('three nodes align; the reveal names the records; Silas enters with no ordinary wave', () => {
    const w = lab('lab-m39-keys');
    const before = w.m39!.record.ledgers.map((l) => l.integrity);
    for (let n = 0; n < 3; n += 1) {
      parkCrew(w);
      align(w, n);
    }
    expect(w.m39!.log.kind === M39Event.Reveal || d(w).revealAt >= 0).toBe(true);
    for (const l of w.m39!.record.ledgers) expect(l.state).toBe(HlLedgerState.Authenticated);
    expect(w.m39!.record.ledgers.map((l) => l.integrity)).toEqual(before);
    // The crew left standing surrender into group custody; nothing else spawns.
    for (const b of w.bodies)
      if (b.team === 'enemy' && hlRole(b) !== 'silas') expect(b.ko).toBe(true);
    const wave = w.encounter!.wave;
    until(w, () => !!w.encounter?.boss, HL_D.reveal + 120);
    expect(w.encounter!.wave).toBe(wave + 1);
    expect(boss(w).phase).toBe(SilasPhase.Access);
    // The pre-boss anchor is the record as he entered.
    expect(d(w).preBoss).toEqual(w.m39!.record);
  });

  test('a crew completion resets one node and writes one node incident, never integrity', () => {
    const w = lab('lab-m39-keys');
    pin(w, { x: STANDS[0]!.x, z: STANDS[0]!.z + 30 });
    frame(w, PRESS);
    for (let i = 0; i < 120; i += 1) frame(w, HOLD);
    pin(w, { x: 500, z: 900 });
    idle(w, 2);
    const progress = d(w).nodes[0]!.progress;
    expect(progress).toBeGreaterThan(100);
    const integrity = w.m39!.record.ledgers.map((l) => l.integrity);
    // A crew member takes the node job and works its tell through.
    until(w, () => w.m39!.jobs.some((j) => j.kind === HlJob.Node), 1200);
    until(w, () => w.m39!.record.nodeIncidents === 1, room('lab-m39-keys').nodes!.tell + 600);
    expect(d(w).nodes[0]!.progress).toBe(0);
    expect(d(w).nodes[0]!.done).toBe(false);
    expect(w.m39!.record.ledgers.map((l) => l.integrity)).toEqual(integrity);
  });

  test('the Silas wave waits for the authentication', () => {
    const w = lab('lab-m39-keys');
    pin(w, { x: 500, z: 900 });
    for (const b of w.bodies) if (b.team === 'enemy') dealDamage(w, b, 99999);
    idle(w, 900);
    expect(w.encounter!.boss).toBeFalsy();
    expect(w.bodies.some((b) => hlRole(b) === 'silas')).toBe(false);
  });
});

describe('Silas Kern', () => {
  test('Controlled Access ends the moment the projection shield breaks', () => {
    const w = lab('lab-m39-silas-1');
    pin(w, { x: 600, z: 900 });
    idle(w, 60);
    expect(boss(w).phase).toBe(SilasPhase.Access);
    silas(w).health = Math.trunc(silas(w).maxHealth * 0.5);
    idle(w, 300);
    // Health alone never ends it: the shield is required.
    expect(boss(w).phase).toBe(SilasPhase.Access);
    silas(w).ext!.gear[0] = 0;
    until(w, () => boss(w).phase === SilasPhase.Geometry, 600);
    expect(d(w).silas.planted).toBe(false);
    until(w, () => d(w).silas.planted, 300);
  });

  test('Suppression Geometry: one warned lane solo, two staggered on separate emitters co-op', () => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const w = lab('lab-m39-silas-2', heroes);
      pin(w, { x: 2000, z: 820 });
      let most = 0;
      let warned = false;
      let struck = 0;
      for (let i = 0; i < 1500; i += 1) {
        frame(w, IDLE);
        const lanes = d(w).silas.lanes;
        most = Math.max(most, lanes.length);
        if (lanes.some((l) => l.mode === LaneMode.Warn)) warned = true;
        expect(new Set(lanes.map((l) => l.emitter)).size).toBe(lanes.length);
        if (w.m39!.log.kind === M39Event.LaneHit && w.m39!.log.frame === w.frame - 1) struck += 1;
        if (lanes.length === 2) {
          const [a, b] = lanes;
          expect(Math.abs(a!.since - b!.since) >= HL_D.laneStagger || a!.mode !== b!.mode).toBe(
            true,
          );
        }
      }
      expect(warned).toBe(true);
      expect(most).toBe(heroes.length);
      expect(struck).toBeGreaterThan(0);
    }
  });

  test('his raised hand suppresses Wenshou effect, visibly, once; a hit stops it', () => {
    const w = lab('lab-m39-silas-2');
    pin(w, { x: 1300, z: 920 });
    frame(w, PRESS);
    expect(w.m39!.hold[0]!.kind).toBe(HlHold.Choose);
    frame(w, PRESS);
    pin(w, { x: 1900, z: 820 });
    until(w, () => w.m39!.wenshou!.mode === WenshouMode.Active, 600);
    until(w, () => d(w).silas.suppress === 1, 600);
    expect(silas(w).state).toBe(MoveState.Idle);
    until(w, () => robotOf(w, 'lab-m39-silas-2').suppressed, HL_D.suppressTell + 10);
    expect(robotOf(w, 'lab-m39-silas-2').state).not.toBe(HlRobotState.Available);
    expect(d(w).silas.suppress).toBe(2);

    const v = lab('lab-m39-silas-2');
    pin(v, { x: 1300, z: 920 });
    frame(v, PRESS);
    frame(v, PRESS);
    pin(v, { x: 1900, z: 820 });
    until(v, () => d(v).silas.suppress === 1, 1200);
    const jab = ENEMIES.find((e) => e.id === 'mountain')?.actions[0] ?? ENEMIES[0]!.actions[0]!;
    bossHit(v, jab, silas(v), 10, 1);
    expect(d(v).silas.suppress).toBe(2);
    idle(v, HL_D.suppressTell + 10);
    expect(robotOf(v, 'lab-m39-silas-2').suppressed).toBe(false);
  });

  test('Last Redaction completed: three incidents, the emergency isolation, then Closed File', () => {
    const w = lab('lab-m39-silas-3');
    pin(w, { x: 600, z: 900 });
    until(w, () => d(w).silas.purge === PurgeMode.Step, 1500);
    until(w, () => d(w).silas.isolated, HL_D.purge.reduce((a, b) => a + b, 0) + 30);
    expect(w.m39!.record.purge).toBe(3);
    until(w, () => boss(w).phase === SilasPhase.ClosedFile, 600);
    expect(w.m39!.record.purge).toBe(3);
  });

  test('Last Redaction stopped: a hit staggers him, no more incidents, Closed File follows', () => {
    const w = lab('lab-m39-silas-3');
    pin(w, { x: 600, z: 900 });
    until(w, () => d(w).silas.purge === PurgeMode.Step, 1500);
    until(w, () => w.m39!.record.purge === 1, HL_D.purge[0]! + 10);
    const jab = ENEMIES[0]!.actions[0]!;
    expect(bossHit(w, jab, silas(w), 10, 1)).toBe(true);
    expect(d(w).silas.purge).toBe(PurgeMode.Done);
    expect(silas(w).state).toBe(MoveState.Hitstun);
    expect(d(w).silas.isolated).toBe(false);
    until(w, () => boss(w).phase === SilasPhase.ClosedFile, 600);
    idle(w, 900);
    expect(w.m39!.record.purge).toBe(1);
  });

  test('Objective Interference pauses a working step without cancelling or completing it', () => {
    const w = lab('lab-m39-silas-3');
    pin(w, { x: 600, z: 900 });
    until(w, () => d(w).silas.purge === PurgeMode.Step, 1500);
    idle(w, 30);
    expect(pausePurge(w)).toBe(true);
    const p = d(w).silas.progress;
    idle(w, 600);
    expect(d(w).silas.progress).toBe(p);
    expect(w.m39!.record.purge).toBe(0);
    expect(d(w).silas.purge).toBe(PurgeMode.Step);
  });

  test('Closed File: no lanes, no adds, no shield and no reset', () => {
    const w = lab('lab-m39-silas-4');
    pin(w, { x: 2000, z: 820 });
    idle(w, 1200);
    expect(boss(w).phase).toBe(SilasPhase.ClosedFile);
    expect(d(w).silas.lanes).toEqual([]);
    expect(w.bodies.filter((b) => b.team === 'enemy' && !b.ko).length).toBe(1);
    expect(silas(w).ext?.gear?.[0] ?? 0).toBe(0);
  });
});

describe('Live custody and Tomas statement', () => {
  test.each([[['mountain']], [['mountain', 'river']]])(
    '%s: disarm, assessment, restraint, handoff, statement',
    (heroes) => {
      const w = lab('lab-m39-silas-4', heroes);
      idle(w, 30);
      const b = silas(w);
      dealDamage(w, b, 99999);
      const c = () => custodyRecord(w, b.id);
      until(w, () => c()?.state === CustodyState.ControlledIncapacitation, 900);
      idle(w, 2);
      expect(w.m39!.record.captured).toBe(true);
      expect(d(w).silas.captured).toBe(true);
      expect(w.encounter!.result).toBe(0);
      put(w, 0, b.x / 256 - 80, b.z / 256);
      heroOf(w, 0)!.facing = 1;
      frame(w, PRESS);
      expect(c()!.state).toBe(CustodyState.RestraintProtected);
      idle(w, CUSTODY.restraint + CUSTODY.assessment + CUSTODY.documentation + 4);
      expect(c()!.state).toBe(CustodyState.HandedOff);
      // The result waits for Tomas's statement, spoken line by line.
      until(w, () => d(w).statement?.step === StatementStep.Speaking, 3000);
      expect(w.encounter!.result).toBe(0);
      until(
        w,
        () => d(w).statement!.step === StatementStep.Done,
        HL_STATEMENT_LINES * HL_D.line + 60,
      );
      until(w, () => w.encounter!.result === 1, 600);
      // The capture is written once.
      expect(w.m39!.record.captured).toBe(true);
    },
  );
});

describe('The boss allocation', () => {
  test('one allocation across every phase; a restart from the pre-boss anchor restores it exactly', () => {
    const w = lab('lab-m39-silas');
    idle(w, 2);
    const anchor = silasAnchor(w)!;
    expect(anchor).not.toBeNull();
    expect(anchor.robot[SILAS_ROBOT]!.state).toBe(HlRobotState.Available);
    pin(w, { x: 1300, z: 920 });
    frame(w, PRESS);
    frame(w, PRESS);
    pin(w, { x: 600, z: 900 });
    until(w, () => robotOf(w, 'lab-m39-silas').state === HlRobotState.Consumed, 3000);
    // It never refreshes, whatever the phase.
    silas(w).ext!.gear[0] = 0;
    until(w, () => boss(w).phase === SilasPhase.Geometry, 600);
    expect(robotOf(w, 'lab-m39-silas').state).toBe(HlRobotState.Consumed);
    // The restart: a new world from the anchor gets the allocation back, exactly.
    const back = lab('lab-m39-silas', ['mountain'], { hlRecord: silasAnchor(w)! });
    expect(back.m39!.record).toEqual(anchor);
    expect(robotOf(back, 'lab-m39-silas').state).toBe(HlRobotState.Available);
  });
});

describe('Determinism and the snapshot', () => {
  test.each(ROOMS)('%s: two runs agree; a snapshot resumes the same world', (id) => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const a = lab(id, heroes);
      const b = lab(id, heroes);
      for (let i = 0; i < 700; i += 1) {
        frame(a, IDLE);
        frame(b, IDLE);
      }
      expect(hashWorld(a)).toBe(hashWorld(b));
      const back = restoreWorld(snapshotWorld(a));
      expect(back.m39).toEqual(a.m39);
      players.set(back, heroes.length);
      frame(back, IDLE);
      frame(a, IDLE);
      expect(hashWorld(back)).toBe(hashWorld(a));
    }
  });
});

void DirBit;

describe('Playtest 2026-12-28: solid props and the running lane', () => {
  const RIGHT: FrameInput = { ...IDLE, moveX: 1 };
  test('a hero walking into a key node stand stops at it, and can still align it', () => {
    const w = lab('lab-m39-keys');
    const p = room('lab-m39-keys').nodes!.stands[0]!;
    put(w, 0, p.x - 200, p.z);
    for (let i = 0; i < 120; i += 1) frame(w, RIGHT);
    const h = heroOf(w, 0)!;
    expect(h.x).toBeLessThan(fx(p.x - NODE_HALF.w));
    expect(nodeInReach(w, h, 100, 60)).toBe(0);
  });

  test('the purge console and the archive shutter are solid', () => {
    const w = lab('lab-m39-silas-3');
    const v = room('lab-m39-silas-3').silas!;
    for (const [c, half] of [
      [v.console, CONSOLE_HALF],
      [v.shutter, SHUTTER_HALF],
    ] as const) {
      put(w, 0, c.x - 300, c.z);
      for (let i = 0; i < 160; i += 1) frame(w, RIGHT);
      expect(heroOf(w, 0)!.x).toBeLessThan(fx(c.x - half.w));
    }
  });

  test('Silas works the console from outside its footprint', () => {
    const w = lab('lab-m39-silas-3');
    pin(w, { x: 600, z: 900 });
    until(w, () => d(w).silas.purge === PurgeMode.Step, 1500);
    const c = room('lab-m39-silas-3').silas!.console;
    expect(Math.abs(silas(w).x - fx(c.x))).toBeGreaterThanOrEqual(fx(CONSOLE_HALF.w));
  });

  test('a firing lane runs from its emitter: a far hero is struck later than a near one', () => {
    const at: number[] = [];
    const em = room('lab-m39-silas-2').silas!.emitters;
    for (const x of [em[1]!.x - 300, 400]) {
      const w = lab('lab-m39-silas-2');
      pin(w, { x, z: em[1]!.z });
      let fired = -1;
      let hit = -1;
      for (let i = 0; i < 1500 && hit < 0; i += 1) {
        frame(w, IDLE);
        const l = d(w).silas.lanes.find((k) => k.mode === LaneMode.Active);
        if (l && fired < 0) fired = l.since;
        if (w.m39!.log.kind === M39Event.LaneHit) hit = w.m39!.log.frame;
      }
      expect(fired).toBeGreaterThan(0);
      expect(hit).toBeGreaterThanOrEqual(fired);
      at.push(hit - fired);
    }
    expect(at[1]!).toBeGreaterThan(at[0]! + 10);
    expect(at[1]!).toBeLessThanOrEqual(HL_D.laneSweep);
  });
});
