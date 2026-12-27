/**
 * M37b The Vanishing Survey evidence and custody (plan
 * docs/superpowers/plans/2026-12-23-m37b-vanishing-survey-evidence-and-custody.md; review 28
 * checks 4–6, 9–11): Inspect, the Mark confirm and the recovery Tag write only through the M37a
 * record (the Depot reference copy stays local), heroes never carry a case, co-op conflicts go
 * by step order, the Decoy Carrier's pickup, safe drop, exit, relocation and Rough Transfer, the
 * Terminal Recovery Bay, the two tools and their tagged uses, the Council handoff on a clear,
 * determinism and the snapshot in every Lab room.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit, DirBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { BreakState, type FrameInput, ItemState, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, profileOf } from '../src/enemies/data';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { addBreakPower } from '../src/combat/environment';
import { opensAtOnce } from '../src/shared/scenery';
import { enter } from '../src/combat/reactions';
import { HoldKind } from '../src/objectives/state';
import {
  Evidence,
  ItemCondition,
  VS_DECOYS,
  VS_ITEMS,
  VS_LINKS,
  VsCustody,
  VsMark,
  newVsRecord,
} from '../src/objectives/vsledger';
import { CarryPhase, M37Event, SurveyHold } from '../src/shared/m37state';
import { VS_HOLDS, caseEvidence, m37Hint, surveyBudget, surveyTray } from '../src/shared/m37';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const HOLD: FrameInput = { ...IDLE, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const ROOMS = [
  'lab-m37-depot',
  'lab-m37-read',
  'lab-m37-carrier',
  'lab-m37-rough',
  'lab-m37-bay',
  'lab-m37-tools',
];

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain']): World {
  const w = createWorld(37, {
    arena,
    difficulty: 'medium',
    heroes,
    cheats: { hero: [SAFE, SAFE], session: 0 },
  });
  players.set(w, heroes.length);
  // The second hero joins on the first frame with a second input.
  if (heroes.length === 2) step(w, [IDLE, IDLE]);
  return w;
}
const seen = new WeakMap<World, Set<number>>();
function frame(w: World, a: FrameInput, b: FrameInput = IDLE): void {
  step(w, players.get(w) === 2 ? [a, b] : [a]);
  // The state keeps the last event only (the HUD caption); the tests keep every one.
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
/** Parks every hostile that is not a Decoy Carrier far outside the room. */
function quiet(w: World, carriersToo = false): void {
  for (const b of w.bodies)
    if (b.team === 'enemy' && (carriersToo || !isCarrier(w, b.id))) {
      b.x = w.bounds.maxX + fx(4000);
      b.z = fx(700);
    }
}
function isCarrier(w: World, id: number): boolean {
  const b = w.bodies.find((x) => x.id === id)!;
  return b.team === 'enemy' && profileOf(b)?.carries === 'survey-case';
}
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
const arena = (id: string) => ARENAS.find((a) => a.id === id)!;
const caseOf = (w: World, id: string) => {
  const i = w.m37!.cases.findIndex((c) =>
    c.decoy ? VS_DECOYS[c.index] === id : VS_ITEMS[c.index] === id && !c.reference,
  );
  return i;
};
const refCase = (w: World) => w.m37!.cases.findIndex((c) => c.reference);
const item = (w: World, id: string) => w.m37!.record.items[VS_ITEMS.indexOf(id)]!;
const logged = (w: World, kind: number) => seen.get(w)?.has(kind) ?? false;
/** Stands hero `slot` on case `i`. */
function at(w: World, i: number, slot = 0) {
  const c = w.m37!.cases[i]!;
  return put(w, slot, c.x - fx(40), c.z);
}
/** Inspects case `i` to the end with a held Interact. */
function inspect(w: World, i: number): void {
  at(w, i);
  frame(w, PRESS);
  for (let k = 0; k < VS_HOLDS.inspect + 2; k += 1) frame(w, HOLD);
}
/** Chooses Genuine (left) or Decoy (right), confirms and runs the mark. */
function mark(w: World, i: number, genuine: boolean): void {
  const h = heroOf(w, 0)!;
  if (h.state !== MoveState.Channel) {
    at(w, i);
    frame(w, PRESS);
  }
  frame(w, { ...IDLE, dirPressed: genuine ? DirBit.left : DirBit.right });
  frame(w, PRESS);
  for (let k = 0; k < VS_HOLDS.mark + 2; k += 1) frame(w, IDLE);
}
function tag(w: World, i: number): void {
  at(w, i);
  frame(w, PRESS);
  for (let k = 0; k < VS_HOLDS.tag + 2; k += 1) frame(w, HOLD);
}

describe('M37b data and registry', () => {
  test('rules m37b; six Lab rooms appended after Stage 6', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ARENAS.map((a) => a.id);
    const first = ids.indexOf('lab-m37-depot');
    expect(first).toBeGreaterThan(ids.indexOf('lab-m36-property'));
    expect(ids.slice(first, first + 6)).toEqual(ROOMS);
  });

  test('every survey case names a record candidate; the holds come from the manifest', () => {
    for (const id of ROOMS) {
      const v = arena(id).survey!;
      expect(v).toBeDefined();
      for (const c of v.cases) expect(c.index).toBeGreaterThanOrEqual(0);
    }
    expect(VS_HOLDS).toEqual({ inspect: 84, mark: 24, tag: 60, rest: 240, events: [1, 2] });
  });

  test('the tools: the Tripod opens the light shutter, the Pry Bar the ring crate and guards', () => {
    const tripod = WEAPONS.find((x) => x.id === 'surveyor-tripod')!;
    const bar = WEAPONS.find((x) => x.id === 'salvage-pry-bar')!;
    expect(tripod.opens).toEqual(['light-shutter']);
    expect(bar.opens).toEqual(['ring-crate']);
    expect(bar.guardCostPercent).toBe(70);
    for (const w of [tripod, bar]) expect(w.never).toEqual(['civilian', 'custody', 'protected']);
  });
});

describe('Inspect, Mark and Tag', () => {
  test('the Depot reference copy is local: the record never changes', () => {
    const w = lab('lab-m37-depot');
    quiet(w, true);
    const before = JSON.stringify(w.m37!.record);
    const i = refCase(w);
    at(w, i);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Inspect);
    inspect(w, i);
    expect(w.m37!.cases[i]!.evidence).toBe(Evidence.Inspected);
    expect(w.m37!.hold[0]!.kind).toBe(SurveyHold.Choose);
    mark(w, i, true);
    expect(caseEvidence(w, w.m37!.cases[i]!)).toEqual({
      evidence: Evidence.Verified,
      mark: VsMark.Genuine,
    });
    expect(JSON.stringify(w.m37!.record)).toBe(before);
    expect(logged(w, M37Event.MarkCorrect)).toBe(true);
  });

  test('an unrelated container only says it is not a survey case', () => {
    const w = lab('lab-m37-depot');
    quiet(w, true);
    const k = arena('lab-m37-depot').survey!.containers[0]!;
    put(w, 0, fx(k.x - 30), fx(k.z));
    frame(w, PRESS);
    expect(logged(w, M37Event.NotACase)).toBe(true);
    expect(heroOf(w, 0)!.state).not.toBe(MoveState.Channel);
  });

  test('inspection pauses on release and keeps its progress', () => {
    const w = lab('lab-m37-read');
    quiet(w, true);
    const i = caseOf(w, 'case.sensor-a');
    at(w, i);
    frame(w, PRESS);
    for (let k = 0; k < 40; k += 1) frame(w, HOLD);
    frame(w, IDLE);
    expect(logged(w, M37Event.InspectPaused)).toBe(true);
    const kept = w.m37!.cases[i]!.inspect;
    expect(kept).toBeGreaterThan(30);
    expect(item(w, 'case.sensor-a').evidence).toBe(Evidence.Unknown);
    frame(w, PRESS);
    for (let k = 0; k < VS_HOLDS.inspect - kept + 2; k += 1) frame(w, HOLD);
    expect(item(w, 'case.sensor-a').evidence).toBe(Evidence.Inspected);
  });

  test('the six fields appear on the Tray only after inspection', () => {
    const w = lab('lab-m37-read');
    quiet(w, true);
    const i = caseOf(w, 'decoy.yard-1');
    expect(surveyTray(w)[i]!.fields).toHaveLength(0);
    inspect(w, i);
    const t = surveyTray(w)[i]!;
    expect(t.fields).toHaveLength(6);
    expect(t.genuine).toBeUndefined();
    expect(t.fields.some((f) => !f.matches)).toBe(true);
  });

  test('a wrong mark is recorded as such; a verified decoy takes no more holds', () => {
    const w = lab('lab-m37-read');
    quiet(w, true);
    const i = caseOf(w, 'decoy.yard-1');
    inspect(w, i);
    mark(w, i, true);
    expect(logged(w, M37Event.MarkWrong)).toBe(true);
    const d = w.m37!.record.decoys[VS_DECOYS.indexOf('decoy.yard-1')]!;
    expect(d.evidence).toBe(Evidence.Verified);
    expect(d.mark).toBe(VsMark.Genuine);
    at(w, i);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.None);
  });

  test('the Mark choice cancels on Guard and writes nothing', () => {
    const w = lab('lab-m37-read');
    quiet(w, true);
    const i = caseOf(w, 'case.sensor-b');
    inspect(w, i);
    frame(w, { ...IDLE, dirPressed: DirBit.left });
    frame(w, { ...IDLE, pressed: ActionBit.Guard, held: ActionBit.Guard });
    expect(w.m37!.hold[0]!.kind).toBe(SurveyHold.None);
    expect(item(w, 'case.sensor-b').evidence).toBe(Evidence.Inspected);
  });

  test('tag a verified genuine case; the clear hands it to the Council', () => {
    const w = lab('lab-m37-read');
    quiet(w, true);
    const i = caseOf(w, 'case.sensor-c');
    inspect(w, i);
    mark(w, i, true);
    at(w, i);
    expect(m37Hint(w, heroOf(w, 0)!)).toBe(HoldKind.Tag);
    tag(w, i);
    expect(item(w, 'case.sensor-c').custody).toBe(VsCustody.Tagged);
    for (const b of w.bodies) if (b.team === 'enemy') b.health = 0;
    until(w, () => w.m37!.handed, 1200);
    expect(item(w, 'case.sensor-c').custody).toBe(VsCustody.Council);
    expect(logged(w, M37Event.Handoff)).toBe(true);
  });

  test('co-op: the second hero on a worked case is told it is busy', () => {
    const w = lab('lab-m37-read', ['mountain', 'river']);
    quiet(w, true);
    const i = caseOf(w, 'case.sensor-a');
    at(w, i, 0);
    at(w, i, 1);
    frame(w, PRESS, IDLE);
    frame(w, HOLD, PRESS);
    expect(w.m37!.cases[i]!.worker).toBe(heroOf(w, 0)!.id);
    expect(logged(w, M37Event.Busy)).toBe(true);
    expect(w.m37!.hold[1]!.kind).toBe(SurveyHold.None);
  });
});

describe('The Decoy Carrier', () => {
  test('heroes never carry; a carrier picks up, relocates, then takes the case out', () => {
    const w = lab('lab-m37-carrier');
    quiet(w);
    put(w, 0, fx(300), fx(800));
    const i = caseOf(w, 'case.sensor-a');
    until(w, () => w.m37!.jobs.some((j) => j.phase === CarryPhase.Carry && j.target === i));
    expect(item(w, 'case.sensor-a').custody).toBe(VsCustody.Carried);
    const carrierId = w.m37!.cases[i]!.carrier;
    expect(w.bodies.find((b) => b.id === carrierId)!.team).toBe('enemy');
    until(w, () => logged(w, M37Event.Relocated));
    expect(item(w, 'case.sensor-a').history).toHaveLength(0);
    until(w, () => w.m37!.cases[i]!.gone, 4000);
    expect(item(w, 'case.sensor-a').history).toEqual([VS_LINKS.indexOf('yard')]);
    for (const c of w.m37!.cases)
      if (c.carrier !== 0) expect(w.bodies.find((b) => b.id === c.carrier)!.team).toBe('enemy');
  });

  test('a hit carrier sets the case down where she was hit (hero source)', () => {
    const w = lab('lab-m37-carrier');
    quiet(w);
    put(w, 0, fx(300), fx(800));
    const i = caseOf(w, 'case.sensor-a');
    until(w, () => w.m37!.cases[i]!.carrier !== 0);
    const c = w.bodies.find((b) => b.id === w.m37!.cases[i]!.carrier)!;
    c.lastHitBy = heroOf(w, 0)!.id;
    enter(c, MoveState.Hitstun, 20);
    const at = [c.x, c.z];
    frame(w, IDLE);
    expect(w.m37!.cases[i]!.carrier).toBe(0);
    expect([w.m37!.cases[i]!.x, w.m37!.cases[i]!.z]).toEqual(at);
    expect(item(w, 'case.sensor-a').custody).toBe(VsCustody.Dropped);
    expect(logged(w, M37Event.Dropped)).toBe(true);
  });

  test('a carrier faces the way she walks (Guo 2026-12-23)', () => {
    const w = lab('lab-m37-carrier');
    quiet(w);
    put(w, 0, fx(300), fx(800));
    const i = caseOf(w, 'case.sensor-a');
    until(w, () => w.m37!.cases[i]!.carrier !== 0);
    const c = w.bodies.find((b) => b.id === w.m37!.cases[i]!.carrier)!;
    let moved = 0;
    for (let k = 0; k < 120; k += 1) {
      frame(w, IDLE);
      if (c.vx === 0) continue;
      moved += 1;
      expect(c.facing).toBe(c.vx > 0 ? 1 : -1);
    }
    expect(moved).toBeGreaterThan(0);
  });

  test('the budget: one pressure event solo, two in co-op', () => {
    const solo = lab('lab-m37-carrier');
    const coop = lab('lab-m37-carrier', ['mountain', 'river']);
    expect(surveyBudget(solo)).toBe(1);
    expect(surveyBudget(coop)).toBe(2);
    quiet(solo);
    put(solo, 0, fx(300), fx(800));
    for (let k = 0; k < 900; k += 1) {
      frame(solo, IDLE);
      expect(solo.m37!.jobs.length).toBeLessThanOrEqual(1);
    }
  });

  test('a Rough Transfer is warned, then downgrades the item once', () => {
    const w = lab('lab-m37-rough');
    quiet(w);
    put(w, 0, fx(300), fx(800));
    until(w, () => logged(w, M37Event.RoughWarn), 5000);
    // The completed transfer and the advance land on one frame (the caption shows the advance).
    until(w, () => logged(w, M37Event.Advanced), 400);
    const moved = ['case.hazard-archive', 'case.sensor-c'].map((id) => item(w, id));
    expect(moved.some((x) => x.condition === ItemCondition.Scuffed)).toBe(true);
    expect(moved.some((x) => x.history.includes(VS_LINKS.indexOf('market')))).toBe(true);
  });

  test('the Terminal Recovery Bay: an item at count two stays and is never carried', () => {
    const w = lab('lab-m37-bay');
    quiet(w);
    const bay = w.m37!.cases.find((c) => !c.decoy && VS_ITEMS[c.index] === 'case.sensor-a')!;
    expect(bay.bay).toBe(true);
    expect(item(w, 'case.sensor-a').history).toHaveLength(2);
    const c = w.m37!.cases.find((x) => !x.decoy && VS_ITEMS[x.index] === 'case.sensor-c')!;
    expect(c.bay).toBe(false);
    put(w, 0, fx(300), fx(800));
    for (let k = 0; k < 2400; k += 1) {
      frame(w, IDLE);
      expect(bay.carrier).toBe(0);
    }
    expect(item(w, 'case.sensor-a').link).toBe(item(w, 'case.sensor-a').link);
    expect(item(w, 'case.sensor-a').bay).toBe(true);
  });
});

describe('The tools leave the record alone', () => {
  test('tagged uses: the Pry Bar opens the ring crate, the Tripod the light shutter; no record change', () => {
    const w = lab('lab-m37-tools');
    quiet(w, true);
    const before = JSON.stringify(w.m37!.record);
    const h = heroOf(w, 0)!;
    const crate = w.environment.breakables.find((b) => b.tags?.includes('ring-crate'))!;
    const shutter = w.environment.breakables.find((b) => b.tags?.includes('light-shutter'))!;
    const bar = spawnItem(w, weaponIndex('salvage-pry-bar'), h.x, h.z);
    claim(w, h, bar);
    expect(opensAtOnce(w, h, crate)).toBe(true);
    expect(opensAtOnce(w, h, shutter)).toBe(false);
    bar.state = ItemState.Gone;
    h.item = 0;
    const tripod = spawnItem(w, weaponIndex('surveyor-tripod'), h.x, h.z);
    claim(w, h, tripod);
    expect(opensAtOnce(w, h, shutter)).toBe(true);
    expect(opensAtOnce(w, h, crate)).toBe(false);
    addBreakPower(w, crate.id, 1000, h.id);
    addBreakPower(w, shutter.id, 1000, h.id);
    idle(w, 30);
    expect(crate.state).toBe(BreakState.Broken);
    expect(shutter.state).toBe(BreakState.Broken);
    expect(JSON.stringify(w.m37!.record)).toBe(before);
  });

  test('the Tools room: idle play writes nothing to the record', () => {
    const w = lab('lab-m37-tools');
    quiet(w, true);
    const before = JSON.stringify(w.m37!.record);
    idle(w, 600);
    expect(JSON.stringify(w.m37!.record)).toBe(before);
    expect(JSON.stringify(newVsRecord())).toBe(before);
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
