/**
 * M37c The Vanishing Survey salvage ring, machinery and Ivo Serrin (plan
 * docs/superpowers/plans/2026-12-23-m37c-vanishing-survey-ring-machinery-and-ivo.md; review 28
 * checks 6–9 and 11): each role's authority and job, the specialists' rules (one opportunity
 * each, one after the other, never one case), the caps and the pressure budget, the formations'
 * specialist substitutions, the cable car's states, the crane, the shutters (never on a body),
 * the market's evacuation and Disruption, the property ledgers, Ivo's phases, the Tablet case,
 * the disarm and Pry Bar, *The Last Cable* (stopped and reached), *Final Appraisal* and the
 * capture; determinism and the snapshot in every M37c Lab room.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { type FrameInput, ItemState, MoveState, Verdict, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, actionIndex, enemyKitIndex, profileOf } from '../src/enemies/data';
import { ENEMIES } from '../src/combat/roster';
import { weaponIndex } from '../src/combat/armory';
import { claim } from '../src/combat/held';
import { dealDamage } from '../src/combat/damage';
import { enter } from '../src/combat/reactions';
import { addBreakPower } from '../src/combat/environment';
import { judge } from '../src/enemies/director';
import { bossHit, spawnEnemy } from '../src/enemies/boss';
import { exactWearsGear } from '../src/shared/fighters';
import { CustodyState, custodyRecord } from '../src/shared/m33state';
import {
  Downgrade,
  Evidence,
  GroupState,
  ItemCondition,
  MAX_ESCAPE,
  Sleeve,
  VANISHING_SURVEY,
  VS_DECOYS,
  VS_ITEMS,
  VsCustody,
  applyVs,
  newVsRecord,
} from '../src/objectives/vsledger';
import { CartState, CraneState, LiftPhase, M37Event, RingJob } from '../src/shared/m37state';
import { HAUL_ROPE, m37Hint } from '../src/shared/m37';
import { SHUTTER_ID, VS_RING, vsCap, vsEvents } from '../src/shared/m37c';
import { IVO, ivoSkips } from '../src/enemies/ivo';
import { HoldKind } from '../src/objectives/state';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const F = VS_RING.frames;
const ROOMS = [
  'lab-m37-brawler',
  'lab-m37-hookrunner',
  'lab-m37-eqguard',
  'lab-m37-rigger',
  'lab-m37-forger',
  'lab-m37-specialists',
  'lab-m37-false-escort',
  'lab-m37-hooked-route',
  'lab-m37-decoy-split',
  'lab-m37-rigged-transfer',
  'lab-m37-counterfeit-screen',
  'lab-m37-cablecar',
  'lab-m37-crane',
  'lab-m37-market',
  'lab-m37-property',
  'lab-m37-ivo-1',
  'lab-m37-ivo-2',
  'lab-m37-ivo-3',
  'lab-m37-ivo',
];

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain'], difficulty = 'medium', cheats = SAFE): World {
  const w = createWorld(37, {
    arena,
    difficulty,
    heroes,
    cheats: { hero: [cheats, cheats], session: 0 },
  });
  players.set(w, heroes.length);
  if (heroes.length === 2) step(w, [IDLE, IDLE]);
  // The first wave arrives once the room has started.
  for (let i = 0; i < 400 && (w.encounter?.wave ?? 0) < 0; i += 1)
    step(w, heroes.length === 2 ? [IDLE, IDLE] : [IDLE]);
  return w;
}
const seen = new WeakMap<World, Set<number>>();
function frame(w: World, a: FrameInput, b: FrameInput = IDLE): void {
  step(w, players.get(w) === 2 ? [a, b] : [a]);
  const s = w.m37;
  if (s && s.log.frame >= w.frame - 1) {
    const set = seen.get(w) ?? new Set<number>();
    set.add(s.log.kind);
    seen.set(w, set);
  }
}
function idle(w: World, n: number): void {
  for (let i = 0; i < n; i += 1) frame(w, IDLE);
}
function until(w: World, done: () => boolean, max = 3000): void {
  for (let i = 0; i < max && !done(); i += 1) frame(w, IDLE);
  expect(done()).toBe(true);
}
const logged = (w: World, kind: number) => seen.get(w)?.has(kind) ?? false;
const kitId = (b: { hero: number }) => ENEMIES[b.hero]?.art ?? ENEMIES[b.hero]?.id ?? '';
const enemies = (w: World, kit: string) =>
  w.bodies.filter((b) => b.team === 'enemy' && kitId(b) === kit);
function put(w: World, slot: number, x: number, z: number) {
  const h = heroOf(w, slot)!;
  h.x = x;
  h.z = z;
  h.vx = 0;
  h.vz = 0;
  h.state = MoveState.Idle;
  h.stateFrame = 0;
  return h;
}
/** Parks every hostile but those of `keep` far outside the room. */
function park(w: World, keep: readonly string[] = []): void {
  for (const b of w.bodies)
    if (b.team === 'enemy' && !keep.includes(kitId(b))) {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
const caseOf = (w: World, id: string) =>
  w.m37!.cases.findIndex((c) =>
    c.decoy ? VS_DECOYS[c.index] === id : VS_ITEMS[c.index] === id && !c.reference,
  );
const item = (w: World, id: string) => w.m37!.record.items[VS_ITEMS.indexOf(id)]!;
const ring = (w: World, kind: number) => w.m37!.ring.find((j) => j.kind === kind);
/** Holds Interact for `n` frames after a press. */
function hold(w: World, n: number): void {
  frame(w, PRESS);
  for (let i = 0; i < n; i += 1) frame(w, HOLD);
  frame(w, IDLE);
}
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss!.id)!;

describe('M37c data', () => {
  test('rules m37c; the rooms append after M37b in order; six roles and Ivo', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ARENAS.map((a) => a.id);
    const first = ids.indexOf('lab-m37-brawler');
    expect(first).toBeGreaterThan(ids.indexOf('lab-m37-tools'));
    expect(ids.slice(first, first + ROOMS.length)).toEqual(ROOMS);
    const vs = (id: string) => profileOf({ team: 'enemy', hero: enemyKitIndex(id) })!;
    expect(vs('salvbrawler').vs).toEqual(['intimidate']);
    expect(vs('hookrunner').vs).toEqual(['drag', 'shutter', 'intimidate']);
    expect(vs('eqguard').vs).toEqual(['escort', 'intimidate']);
    expect(vs('caserigger').vs).toEqual(['harness']);
    expect(vs('forger').vs).toEqual(['sleeve']);
    for (const id of [
      'decoycarrier',
      'salvbrawler',
      'hookrunner',
      'eqguard',
      'caserigger',
      'forger',
    ])
      expect(vs(id).custody).toBe('group');
    const ivo = vs('ivo');
    expect(ivo.custody).toBe('key');
    expect(ivo.boss!.phases.map((p) => p.name)).toEqual([
      'Reinforced Inventory',
      "Appraiser's Counter",
      'The Last Cable',
      'Final Appraisal',
    ]);
    expect(ivo.boss!.phases.map((p) => p.require)).toEqual(['gear', 'none', 'lift', 'none']);
    expect(ivo.boss!.phases[1]!.armed).toBe('salvage-pry-bar');
    expect(ivo.boss!.phases[3]!.keep).toBe('salvage-pry-bar');
    expect(ivo.gear[0]!.exact).toBeGreaterThan(0);
    expect(vs('eqguard').gear[0]!.exact).toBeGreaterThan(0);
  });

  test('each role writes only what the authority list allows', () => {
    const r = newVsRecord();
    const ok = (e: Parameters<typeof applyVs>[1], src: string) => applyVs(r, e, src).ok;
    const drag = { kind: 'hook-drag', item: 0 } as const;
    expect(ok(drag, 'hookrunner')).toBe(true);
    for (const s of ['salvbrawler', 'eqguard', 'caserigger', 'forger', 'decoycarrier', 'hero'])
      expect(ok(drag, s)).toBe(false);
    expect(ok({ kind: 'pickup', item: 0 }, 'caserigger')).toBe(true);
    expect(ok({ kind: 'pickup', item: 0 }, 'salvbrawler')).toBe(false);
    expect(ok({ kind: 'rough-transfer', item: 0 }, 'caserigger')).toBe(false);
    const sleeve = {
      kind: 'sleeve',
      decoy: VS_DECOYS.indexOf('decoy.yard-1'),
      field: 'band',
    } as const;
    expect(ok(sleeve, 'forger')).toBe(true);
    expect(ok(sleeve, 'hookrunner')).toBe(false);
    for (const s of ['salvbrawler', 'hookrunner', 'eqguard'])
      expect(ok({ kind: 'disrupt', group: 0 }, s)).toBe(true);
    expect(ok({ kind: 'disrupt', group: 0 }, 'forger')).toBe(false);
    expect(ok({ kind: 'escape' }, 'ivo')).toBe(true);
    expect(ok({ kind: 'escape' }, 'hero')).toBe(false);
    expect(ok({ kind: 'capture' }, 'hero')).toBe(true);
    expect(ok({ kind: 'capture' }, 'ivo')).toBe(false);
  });

  test('the caps by difficulty, solo and co-op (§15.3)', () => {
    expect(VS_RING.caps.solo).toEqual([3, 4, 5, 5, 6]);
    expect(VS_RING.caps.coop).toEqual([5, 6, 7, 7, 8]);
    const diffs = ['easy', 'medium', 'hard', 'extreme', 'ultimate'];
    diffs.forEach((d, i) => {
      expect(vsCap(lab('lab-m37-false-escort', ['mountain'], d))).toBe(VS_RING.caps.solo[i]);
      expect(vsCap(lab('lab-m37-false-escort', ['mountain', 'river'], d))).toBe(
        VS_RING.caps.coop[i],
      );
    });
    // A room without `caps` has none.
    expect(vsCap(lab('lab-m37-brawler'))).toBe(0);
  });

  test('formations: the specialists replace ordinary slots by difficulty, never add one', () => {
    const count = (w: World) => w.bodies.filter((b) => b.team === 'enemy').length;
    const med = lab('lab-m37-rigged-transfer');
    const ext = lab('lab-m37-rigged-transfer', ['mountain'], 'extreme');
    expect(count(ext)).toBe(count(med));
    expect(enemies(med, 'caserigger')).toHaveLength(0);
    expect(enemies(ext, 'caserigger')).toHaveLength(1);
    expect(enemies(ext, 'salvbrawler').length).toBe(enemies(med, 'salvbrawler').length - 1);
    const ult = lab('lab-m37-counterfeit-screen', ['mountain'], 'ultimate');
    const ext2 = lab('lab-m37-counterfeit-screen', ['mountain'], 'extreme');
    expect(enemies(ult, 'caserigger')).toHaveLength(1);
    expect(enemies(ult, 'forger')).toHaveLength(1);
    expect(enemies(ext2, 'caserigger')).toHaveLength(1);
    expect(enemies(ext2, 'forger')).toHaveLength(0);
    expect(count(ult)).toBe(count(lab('lab-m37-counterfeit-screen')));
  });
});

describe('Ring jobs', () => {
  test('Hook Runner: a warned drag across the tagged obstacle downgrades a genuine item once', () => {
    const w = lab('lab-m37-hookrunner');
    until(w, () => ring(w, RingJob.Drag)?.phase === 1, 1200);
    expect(logged(w, M37Event.DragWarn)).toBe(true);
    const i = caseOf(w, 'case.sensor-b');
    // Hooked, then pulled: he walks backwards and the case slides after him (2 px a frame).
    until(w, () => ring(w, RingJob.Drag)?.phase === 2, F.drag + 10);
    const x0 = w.m37!.cases[i]!.x;
    idle(w, 10);
    expect(w.m37!.cases[i]!.x).not.toBe(x0);
    until(w, () => logged(w, M37Event.Dragged), 400);
    const it = item(w, 'case.sensor-b');
    expect(it.condition).toBe(ItemCondition.Scuffed);
    expect(it.causes).toEqual([Downgrade.HookDrag]);
    const d = ARENAS.find((a) => a.id === 'lab-m37-hookrunner')!.survey!.drags[0]!;
    expect(w.m37!.cases[i]!.x).toBe(fx(d.to.x));
    // Never twice: across the obstacle the case is no longer next to it.
    idle(w, 600);
    expect(item(w, 'case.sensor-b').causes).toHaveLength(1);
  });

  test('Hook Runner: a hit during the drag stops it and nothing is written', () => {
    const w = lab('lab-m37-hookrunner');
    until(w, () => ring(w, RingJob.Drag)?.phase === 1, 1200);
    const f = w.bodies.find((b) => b.id === ring(w, RingJob.Drag)!.actor)!;
    idle(w, 20);
    enter(f, MoveState.Hitstun, 20);
    idle(w, 1);
    expect(ring(w, RingJob.Drag)).toBeUndefined();
    expect(logged(w, M37Event.RingStopped)).toBe(true);
    expect(item(w, 'case.sensor-b').condition).toBe(ItemCondition.Intact);
  });

  test('Hook Runner: a hit during the pull leaves the case where it is, unrecorded', () => {
    const w = lab('lab-m37-hookrunner');
    until(w, () => ring(w, RingJob.Drag)?.phase === 2, 1400);
    const f = w.bodies.find((b) => b.id === ring(w, RingJob.Drag)!.actor)!;
    idle(w, 20);
    const i = caseOf(w, 'case.sensor-b');
    const x = w.m37!.cases[i]!.x;
    enter(f, MoveState.Hitstun, 20);
    idle(w, 1);
    expect(ring(w, RingJob.Drag)).toBeUndefined();
    expect(w.m37!.cases[i]!.x).toBe(x);
    expect(item(w, 'case.sensor-b').condition).toBe(ItemCondition.Intact);
  });

  test('Hook Runner: the shutter closes only when its opening is clear; a hero reopens it', () => {
    const w = lab('lab-m37-hookrunner');
    const v = ARENAS.find((a) => a.id === 'lab-m37-hookrunner')!.survey!;
    const sh = v.shutters[0]!;
    until(w, () => ring(w, RingJob.Shutter)?.phase === 1, 2400);
    // A hero stands in the opening: the channel completes but the shutter waits.
    put(w, 0, fx(sh.x), fx(sh.z));
    idle(w, F.lever + 30);
    expect(w.m37!.shutters[0]).toBe(false);
    put(w, 0, fx(600), fx(860));
    until(w, () => w.m37!.shutters[0] === true, 300);
    expect(w.environment.surfaces.some((s) => s.id === SHUTTER_ID)).toBe(true);
    // The hero reopens it at its lever.
    park(w);
    put(w, 0, fx(sh.lever.x), fx(sh.lever.z));
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Operate);
    hold(w, F.lever + 2);
    expect(w.m37!.shutters[0]).toBe(false);
    expect(w.environment.surfaces.some((s) => s.id === SHUTTER_ID)).toBe(false);
    expect(logged(w, M37Event.ShutterOpened)).toBe(true);
  });

  test('Case Rigger: one harness opportunity; the haul takes the faster exit', () => {
    const w = lab('lab-m37-rigger');
    until(w, () => ring(w, RingJob.Harness)?.phase === 1, 1200);
    const j = ring(w, RingJob.Harness)!;
    const c = w.m37!.cases[j.target]!;
    until(w, () => logged(w, M37Event.Harnessed), F.harness + 10);
    expect(c.carrier).toBe(j.actor);
    expect(c.exit).toBe(1);
    // The hauled case slides on the floor behind him, at the rope's end (Guo 2026-12-24).
    idle(w, 30);
    const rig = w.bodies.find((b) => b.id === j.actor)!;
    if (c.carrier === rig.id)
      // (Set before his step this frame: within one frame's walk.)
      expect(Math.abs(c.x - (rig.x - rig.facing * HAUL_ROPE))).toBeLessThanOrEqual(fx(8));
    expect(w.m37!.spent).toContain(j.actor);
    // Never a second harness by the same Rigger.
    idle(w, 1500);
    expect(w.m37!.ring.some((x) => x.kind === RingJob.Harness)).toBe(false);
  });

  test('Case Rigger: interrupted, nothing is written and the opportunity is spent', () => {
    const w = lab('lab-m37-rigger');
    until(w, () => ring(w, RingJob.Harness)?.phase === 1, 1200);
    const j = ring(w, RingJob.Harness)!;
    const before = JSON.stringify(w.m37!.record);
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 1);
    expect(JSON.stringify(w.m37!.record)).toBe(before);
    expect(w.m37!.spent).toContain(j.actor);
    idle(w, 1200);
    expect(logged(w, M37Event.Harnessed)).toBe(false);
  });

  test('Manifest Forger: one sleeve on an eligible Unknown decoy; a hero peels it off', () => {
    const w = lab('lab-m37-forger');
    until(w, () => logged(w, M37Event.Sleeved), 1500);
    const di = VS_DECOYS.indexOf('decoy.yard-1');
    const d = w.m37!.record.decoys[di]!;
    expect(d.sleeve).toBe(Sleeve.Sleeved);
    expect(d.field).toBeGreaterThanOrEqual(0);
    // Never the genuine item nor the ineligible decoy.
    expect(w.m37!.record.decoys[VS_DECOYS.indexOf('decoy.yard-4')]!.sleeve).toBe(Sleeve.None);
    park(w);
    const c = w.m37!.cases[caseOf(w, 'decoy.yard-1')]!;
    put(w, 0, c.x - fx(40), c.z);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Unsleeve);
    hold(w, F.unsleeve + 2);
    expect(w.m37!.record.decoys[di]!.sleeve).toBe(Sleeve.Removed);
    // Still Unknown: the peel is no inspection (§15.2).
    expect(w.m37!.record.decoys[di]!.evidence).toBe(Evidence.Unknown);
  });

  test('both specialists: one after the other with the neutral gap, never on one case', () => {
    const w = lab('lab-m37-specialists');
    let harnessEnd = -1;
    let sleeveStart = -1;
    let harnessCase = -1;
    let sleeveCase = -1;
    for (let i = 0; i < 3000 && sleeveStart < 0; i += 1) {
      frame(w, IDLE);
      const s = w.m37!;
      const specials = s.ring.filter(
        (j) => j.kind === RingJob.Harness || j.kind === RingJob.Sleeve,
      );
      expect(specials.length).toBeLessThanOrEqual(1);
      const h = specials.find((j) => j.kind === RingJob.Harness);
      if (h) harnessCase = h.target;
      if (!h && harnessCase >= 0 && harnessEnd < 0) harnessEnd = w.frame;
      const sl = specials.find((j) => j.kind === RingJob.Sleeve);
      if (sl) {
        sleeveStart = sl.since;
        sleeveCase = sl.target;
      }
    }
    expect(harnessEnd).toBeGreaterThan(0);
    expect(sleeveStart - harnessEnd).toBeGreaterThanOrEqual(F.gap - 1);
    expect(sleeveCase).not.toBe(harnessCase);
  });

  test('the pressure budget: one event solo; co-op at most two, the second staggered', () => {
    const solo = lab('lab-m37-false-escort');
    for (let i = 0; i < 2400; i += 1) {
      frame(solo, IDLE);
      expect(vsEvents(solo)).toBeLessThanOrEqual(1);
    }
    const coop = lab('lab-m37-hooked-route', ['mountain', 'river']);
    let first = -1;
    for (let i = 0; i < 2400; i += 1) {
      const n0 = vsEvents(coop);
      frame(coop, IDLE);
      const n = vsEvents(coop);
      expect(n).toBeLessThanOrEqual(2);
      if (n0 === 0 && n >= 1) first = coop.frame;
      if (n0 === 1 && n === 2) expect(coop.frame - first).toBeGreaterThanOrEqual(F.stagger - 1);
    }
  });

  test('the caps: hostiles beyond the cap are reserves and never commit', () => {
    const w = lab('lab-m37-false-escort', ['mountain'], 'easy');
    const extra = spawnEnemy(w, enemyKitIndex('salvbrawler'), heroOf(w, 0)!.x + fx(500), fx(860));
    idle(w, 2);
    expect(w.m37!.reserves).toEqual([extra.id]);
    const a = ENEMIES[extra.hero]!.actions[actionIndex(extra, 'salvbrawler-forearm')]!;
    expect(judge(w, extra, a, 10, heroOf(w, 0)!.id)).toBe(Verdict.Reserve);
  });

  test('Salvage Brawler: no objective job beyond the market route block', () => {
    const w = lab('lab-m37-brawler');
    const before = JSON.stringify(w.m37!.record);
    idle(w, 1500);
    expect(w.m37!.ring).toHaveLength(0);
    expect(JSON.stringify(w.m37!.record)).toBe(before);
  });
});

describe('Machinery', () => {
  test('the cable car: Loading, Departure Warning, Moving, Destination Lock; the commit advances', () => {
    const w = lab('lab-m37-cablecar');
    const r = () => w.m37!.cart!;
    until(w, () => r().state === CartState.Loading, 1500);
    until(w, () => r().state === CartState.DepartureWarning, F.load + 10);
    const loaded = w.m37!.cases[r().load]!;
    expect(loaded.cart).toBe(true);
    expect(m37Hint(w, put(w, 0, loaded.x - fx(40), loaded.z))).toBe(HoldKind.None);
    until(w, () => r().state === CartState.Moving, F.warn + 10);
    // A hero on the marked boarding area rides along.
    const h = put(w, 0, r().x, r().z);
    const x0 = h.x;
    idle(w, 10);
    expect(h.x).toBeGreaterThan(x0);
    until(w, () => r().state === CartState.DestinationLock, 1500);
    until(w, () => logged(w, M37Event.CartLock), F.lock + 10);
    expect(r().state).toBe(CartState.Parked);
    expect(loaded.gone).toBe(true);
    const it = item(w, 'case.sensor-c');
    if (!loaded.decoy) {
      expect(it.history).toHaveLength(2);
      expect(it.custody).toBe(VsCustody.Hostile);
    }
  });

  test('the cable car: an interrupted loading drops the case safely and the cart stays Parked', () => {
    const w = lab('lab-m37-cablecar');
    until(w, () => w.m37!.cart!.state === CartState.Loading, 1500);
    const j = w.m37!.jobs[0]!;
    const c = w.m37!.cases[j.target]!;
    enter(
      w.bodies.find((b) => b.id === j.actor)!,
      MoveState.Hitstun,
      20,
    );
    idle(w, 1);
    expect(w.m37!.cart!.state).toBe(CartState.Parked);
    expect(c.carrier).toBe(0);
    expect(c.cart).toBe(false);
    if (!c.decoy) expect(w.m37!.record.items[c.index]!.custody).toBe(VsCustody.Dropped);
  });

  test('the crane: previewed swing, a warned landing ring, only standing hostiles are struck', () => {
    const w = lab('lab-m37-crane', ['mountain'], 'medium', 0);
    const v = ARENAS.find((a) => a.id === 'lab-m37-crane')!.survey!.crane!;
    put(w, 0, fx(v.control.x), fx(v.control.z));
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Operate);
    hold(w, F.lever + 2);
    const r = w.m37!.crane!;
    expect(r.state).toBe(CraneState.Swing);
    expect(r.next).toBe(1);
    until(w, () => r.state === CraneState.Warn, F.swing + 5);
    const p = v.positions[1]!;
    const e = enemies(w, 'salvbrawler')[0]!;
    const hero = heroOf(w, 0)!;
    const hp = e.health;
    const heroSafe = hero.hazardSafeUntil;
    for (let i = 0; i < F.drop + 5 && r.state === CraneState.Warn; i += 1) {
      e.x = fx(p.x);
      e.z = fx(p.z);
      e.vx = 0;
      e.vz = 0;
      put(w, 0, fx(p.x) + fx(30), fx(p.z));
      frame(w, IDLE);
    }
    expect(logged(w, M37Event.CraneDrop)).toBe(true);
    expect(e.health).toBeLessThan(hp);
    // The hero standing in the ring is never struck by the cargo.
    expect(hero.hazardSafeUntil).toBe(heroSafe);
    expect(r.cargo).toBe(v.cargo - 1);
  });
});

describe('The market and Property Care', () => {
  test('groups evacuate once their zone is safe; one Disruption each at most; all clear', () => {
    const w = lab('lab-m37-market');
    const g = () => w.m37!.record.groups;
    let maxDisrupted = 0;
    for (let i = 0; i < 4000 && !g().every((x) => x.state === GroupState.Cleared); i += 1) {
      // After a while the heroes have dealt with the ring: the zones are safe.
      if (i >= 900) park(w);
      frame(w, IDLE);
      maxDisrupted = Math.max(maxDisrupted, g().filter((x) => x.disrupted).length);
    }
    expect(g().every((x) => x.state === GroupState.Cleared)).toBe(true);
    expect(maxDisrupted).toBeLessThanOrEqual(3);
    expect(w.m37!.people).toHaveLength(0);
    expect(logged(w, M37Event.Evacuating)).toBe(true);
  });

  test('a group never evacuates while a standing hostile is in its zone', () => {
    const w = lab('lab-m37-market');
    const zone = ARENAS.find((a) => a.id === 'lab-m37-market')!.survey!.market!.groups[1]!.zone;
    const e = enemies(w, 'salvbrawler')[0]!;
    for (let i = 0; i < 300; i += 1) {
      e.x = fx(zone.x);
      e.z = fx(zone.z);
      e.vx = 0;
      e.vz = 0;
      frame(w, IDLE);
      expect(w.m37!.record.groups[1]!.state).toBe(GroupState.Occupied);
    }
  });

  test('a hero-attributed incident writes its ledger once per cluster; the ring crate never', () => {
    const w = lab('lab-m37-property');
    park(w);
    const h = heroOf(w, 0)!;
    const bs = w.environment.breakables;
    for (const b of bs) addBreakPower(w, b.id, 1000, h.id);
    idle(w, 5);
    const ledgers = VANISHING_SURVEY.property;
    expect(w.m37!.record.property[ledgers.indexOf('market')]).toBe(1);
    expect(w.m37!.record.property[ledgers.indexOf('civil-works')]).toBe(1);
    expect(w.m37!.record.property[ledgers.indexOf('cableway')]).toBe(0);
    expect(logged(w, M37Event.Property)).toBe(true);
  });
});

describe('Ivo Serrin', () => {
  test('Reinforced Inventory: the Tablet case is gear; Health holds until it breaks; then the cradle', () => {
    const w = lab('lab-m37-ivo-1');
    const b = boss(w);
    const tab = w.m37!.cases[caseOf(w, 'case.survey-tablet')]!;
    expect(tab.held).toBe(true);
    put(w, 0, tab.x - fx(40), tab.z);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
    // An Exact Block of his attack takes its bite out of the case.
    const g0 = b.ext!.gear[0]!;
    exactWearsGear(w, b);
    expect(b.ext!.gear[0]).toBe(g0 - profileOf(b)!.gear[0]!.exact!);
    dealDamage(w, b, 99999);
    idle(w, 300);
    expect(w.encounter!.boss!.phase).toBe(0);
    b.ext!.gear[0] = 0;
    until(w, () => w.encounter!.boss!.phase === 1, 900);
    idle(w, 2);
    expect(tab.held).toBe(false);
    const cradle = ARENAS.find((a) => a.id === 'lab-m37-ivo-1')!.survey!.cradle!;
    expect(tab.x).toBe(fx(cradle.x));
    expect(logged(w, M37Event.TabletCradle)).toBe(true);
    // The Tablet's condition is immune; heroes inspect it in its cradle.
    expect(item(w, 'case.survey-tablet').condition).toBe(ItemCondition.Intact);
    park(w);
    put(w, 0, tab.x - fx(40), tab.z);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Inspect);
  });

  test('Reinforced Inventory ends when the case breaks, at full Health too (Guo 2026-12-24)', () => {
    const w = lab('lab-m37-ivo-1');
    const b = boss(w);
    const hp = b.health;
    b.ext!.gear[0] = 0;
    until(w, () => w.encounter!.boss!.phase === 1, 900);
    expect(b.health).toBeGreaterThan((hp * 66) / 100);
  });

  test("Appraiser's Counter: the Pry Bar in hand; the disarm only against a held weapon", () => {
    const w = lab('lab-m37-ivo-2');
    const b = boss(w);
    idle(w, 5);
    const held = w.items.find((i) => i.id === b.item);
    expect(held && weaponIndex('salvage-pry-bar') === held.def).toBe(true);
    const disarm = ENEMIES[b.hero]!.actions[actionIndex(b, 'ivo-disarm')]!;
    const h = heroOf(w, 0)!;
    b.targetId = h.id;
    expect(ivoSkips(w, b, disarm)).toBe(true);
    const tripod = w.items.find((i) => i.def === weaponIndex('surveyor-tripod'))!;
    claim(w, h, tripod);
    expect(ivoSkips(w, b, disarm)).toBe(false);
  });

  test('unarmed, he walks to a Pry Bar only once no reservation holds it', () => {
    const w = lab('lab-m37-ivo-3');
    const r = w.m37!.ivo!;
    until(w, () => w.encounter!.boss!.phase === 3, 2400);
    expect(r.lift).toBe(LiftPhase.Done);
    const b = boss(w);
    const bar = w.items.find((i) => i.def === weaponIndex('salvage-pry-bar'))!;
    bar.reserveFor = heroOf(w, 0)!.id;
    bar.reserveUntil = w.frame + 400;
    idle(w, 200);
    expect(b.item).toBe(0);
    until(w, () => b.item === bar.id, 2400);
    expect(bar.state).toBe(ItemState.Held);
  });

  test('The Last Cable reached: three Escape Pressure steps, the brake, Final Appraisal', () => {
    const w = lab('lab-m37-ivo-3');
    park(w);
    const r = w.m37!.ivo!;
    until(w, () => r.lift === LiftPhase.Brake, 2400);
    expect(w.m37!.record.escape).toBe(MAX_ESCAPE);
    expect(logged(w, M37Event.LiftBrake)).toBe(true);
    until(w, () => w.encounter!.boss!.phase === 3, 2400);
    const lift = ARENAS.find((a) => a.id === 'lab-m37-ivo-3')!.survey!.lift!;
    // He never leaves: back in the arena, never past the cage.
    expect(boss(w).x).toBeLessThanOrEqual(fx(lift.cage.x) + fx(20));
    idle(w, 1200);
    expect(w.m37!.record.escape).toBe(MAX_ESCAPE);
    expect(r.lift).toBe(LiftPhase.Done);
  });

  test('The Last Cable stopped before the cage: a short stagger, one step only, Final Appraisal', () => {
    const w = lab('lab-m37-ivo-3');
    const r = w.m37!.ivo!;
    until(w, () => r.step === 1 && r.lift === LiftPhase.Walk, 2400);
    const b = boss(w);
    const h = put(w, 0, b.x - fx(70), b.z);
    h.facing = 1;
    // Any landed hero hit stops it: use the boss hit path directly.
    const jab = ENEMIES[b.hero]!.actions[0]!;
    expect(bossHit(w, jab, b, 10, 1)).toBe(true);
    expect(r.lift).toBe(LiftPhase.Done);
    expect(b.state).toBe(MoveState.Hitstun);
    expect(logged(w, M37Event.LiftStagger) || w.m37!.log.kind === M37Event.LiftStagger).toBe(true);
    until(w, () => w.encounter!.boss!.phase === 3, 1500);
    expect(w.m37!.record.escape).toBe(1);
    idle(w, 1200);
    expect(w.m37!.record.escape).toBe(1);
  });

  test('custody: Health 0 starts live custody; the capture is written once', () => {
    for (const heroes of [['mountain'], ['mountain', 'river']]) {
      const w = lab('lab-m37-ivo-3', heroes);
      until(w, () => w.encounter!.boss!.phase === 3, 2400);
      const b = boss(w);
      dealDamage(w, b, 99999);
      until(w, () => custodyRecord(w, b.id)?.state === CustodyState.ControlledIncapacitation, 900);
      idle(w, 2);
      expect(w.m37!.record.captured).toBe(true);
      expect(w.m37!.ivo!.captured).toBe(true);
    }
  });

  test('the lift waits for his attempt (Final Appraisal keeps no other weapon)', () => {
    expect(IVO.liftPhase).toBe(2);
    const w = lab('lab-m37-ivo');
    idle(w, 600);
    expect(w.m37!.ivo!.lift).toBe(LiftPhase.None);
    expect(w.m37!.record.escape).toBe(0);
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
      expect(back.m37).toEqual(a.m37);
      players.set(back, heroes.length);
      frame(back, IDLE);
      frame(a, IDLE);
      expect(hashWorld(back)).toBe(hashWorld(a));
    }
  });
});
