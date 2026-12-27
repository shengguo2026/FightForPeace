/**
 * M36d Hollis Brandt and the reveal (plan docs/superpowers/plans/2026-12-16-m36d-stage6-brandt-
 * and-the-reveal.md): the phase gates, the two recovery windows with exact rounds, the punish
 * of an interrupted recovery, the safe disarm, the one grenade, the withdrawal order and the
 * discarded firearms, the extraction completed and interrupted (never escaping), every way to
 * arm, expire, set and complete the Reversal Chain, the award refusals, live custody, the CP7
 * restart, the reveal's calm frame, determinism and the snapshot.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat, setCheats } from '../src/cheats/cheats';
import {
  BrandtEvent,
  BrandtExtract,
  ChainState,
  type FrameInput,
  type Fighter,
  ItemState,
  MoveState,
  Special,
  type World,
} from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { PROFILES } from '../src/enemies/data';
import { ENEMIES, kitOf as heroKit } from '../src/combat/roster';
import { WEAPONS, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { dealDamage } from '../src/combat/damage';
import { bossHit } from '../src/enemies/boss';
import {
  BRANDT,
  brandtDefended,
  calm,
  gateOf,
  labArmChain,
  leverageReversed,
  safeDisarm,
} from '../src/enemies/brandt';
import { marshalCheckpoint, recordMarshal, restartMarshal, revealDue } from '../src/stage/marshal';
import { newRunStage6 } from '../src/objectives/s6ledger';
import { CUSTODY, CustodyState, custodyRecord } from '../src/shared/m33state';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const PRESS: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

const players = new WeakMap<World, number>();
function lab(arena: string, heroes = ['mountain'], extra: Record<string, unknown> = {}): World {
  const w = createWorld(343, {
    arena,
    difficulty: 'medium',
    heroes,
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
function put(w: World, slot: number, x: number, z: number): void {
  const h = heroOf(w, slot)!;
  h.x = x;
  h.z = z;
  h.vx = 0;
  h.vz = 0;
}
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss?.id)!;
const rec = (w: World) => w.encounter!.boss!.brandt!;
const kitId = (f: Fighter) => ENEMIES[f.hero]!.id;
const profile = PROFILES[ENEMIES.findIndex((k) => k.id === 'brandt')]!;
/** Steps until `done` (the heroes kept healthy, out of his way); returns the frames it took. */
function until(w: World, done: () => boolean, max = 4000, keep = true): number {
  for (let i = 0; i < max; i += 1) {
    if (done()) return i;
    for (const h of w.bodies) if (h.team === 'hero') h.health = Math.max(h.health, 600);
    if (keep) put(w, 0, fx(400), fx(940));
    idle(w, 1);
  }
  throw new Error('never happened');
}
/** A hero's plain hit on him (the first action of the hero's kit). */
function hit(w: World, dmg = 10): boolean {
  const h = heroOf(w, 0)!;
  const a = heroKit(h)!.actions[0]!;
  const b = boss(w);
  h.x = b.x - fx(80);
  b.lastHitBy = h.id;
  return bossHit(w, a, b, dmg, 1);
}
const firearm = (w: World, id: string) =>
  w.items.find((i) => i.def === weaponIndex(id) && i.state !== ItemState.Gone);

describe('M36d data', () => {
  test('rules m36d; Brandt loads after every M36c kit; three phases, the shield, live custody', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const ids = ENEMIES.map((k) => k.id);
    for (const id of ['breacher', 'courier', 'gunner', 'recspec', 'striker'])
      expect(ids.indexOf('brandt'), id).toBeGreaterThan(ids.indexOf(id));
    const p = profile;
    expect(p.custody).toBe('key');
    expect(p.boss!.phases.map((x) => x.name)).toEqual([
      'Control the Perimeter',
      'Reclaim the Assets',
      'Cut the Line',
    ]);
    expect(p.boss!.phases[0]!.require).toBe('gear');
    // No heavy gun and no generated weapons anywhere in his kit (the M36c boundary).
    const kit = ENEMIES.find((k) => k.id === 'brandt')!;
    expect(kit.actions.some((a) => /heavy|lmg|gen-/.test(a.id))).toBe(false);
    // Higher difficulty adds legal feints only: the Hard-only slots are feints.
    for (const ph of p.boss!.phases)
      for (const at of ph.attacks.filter((x) => x.minDifficulty >= 3))
        expect(at.feint).toBeGreaterThan(0);
  });
});

describe('Phase 1 · Control the Perimeter', () => {
  test('the phase ends only with both the Health threshold and the shield break', () => {
    const w = lab('lab-m36-brandt-1');
    arrive(w);
    const b = boss(w);
    const s = w.encounter!.boss!;
    dealDamage(w, b, 1200);
    idle(w, 30);
    expect(s.phase).toBe(0);
    expect(b.ext!.gear[0]).toBeGreaterThan(0);
    // Held at the floor, every hit wears the shield too, so the phase never stalls.
    let n = 0;
    while (b.ext!.gear[0]! > 0 && n < 200) {
      if (s.stagger === 0 && s.shift === 0) hit(w, 30);
      idle(w, 3);
      n += 1;
    }
    expect(b.ext!.gear[0]).toBe(0);
    until(w, () => s.phase === 1);
    expect(rec(w).shieldAt).toBeGreaterThanOrEqual(0);
  });
});

describe('Phase 2 · Reclaim the Assets', () => {
  test('two warned windows: he recovers floor firearms with their exact rounds and fires them', () => {
    const w = lab('lab-m36-brandt-2');
    arrive(w);
    const r = rec(w);
    const auto = firearm(w, 'compact-auto')!;
    auto.ammo = 13;
    until(w, () => r.recovered === 1);
    expect(boss(w).item).toBe(auto.id);
    expect(auto.ammo).toBe(13);
    until(w, () => r.recovered === 2, 6000);
    expect(r.windows).toBe(2);
    const gun = w.items.find((i) => i.id === boss(w).item)!;
    expect(WEAPONS[gun.def]!.id).toBe('six-round-sidearm');
    // No third window, whatever lies on the floor.
    until(w, () => boss(w).item === 0, 3000);
    idle(w, 2000);
    expect(r.windows).toBe(2);
    expect(r.recovered).toBe(2);
  });

  test('an interrupted recovery is punishable and the firearm stays on the floor', () => {
    const w = lab('lab-m36-brandt-2');
    arrive(w);
    const b = boss(w);
    until(w, () => b.special === Special.Recover);
    const target = rec(w).target;
    expect(hit(w)).toBe(true);
    expect(b.state).toBe(MoveState.Hitstun);
    expect(b.stun).toBeGreaterThanOrEqual(BRANDT.recoverPunish);
    expect(rec(w).stopped).toBe(1);
    expect(rec(w).log.kind).toBe(BrandtEvent.RecoverStopped);
    idle(w, 2);
    const it = w.items.find((i) => i.id === target)!;
    expect(it.state).toBe(ItemState.Ground);
    expect(b.item).toBe(0);
  });

  test('the disarm counter sets a weapon down within reach: never broken, never removed', () => {
    const w = lab('lab-m36-brandt-2');
    arrive(w);
    const h = heroOf(w, 0)!;
    const b = boss(w);
    const iron = w.items.find((i) => i.def === weaponIndex('tire-iron'))!;
    iron.integrity = 0;
    claim(w, h, iron);
    h.x = w.bounds.minX + fx(10);
    const n = w.items.length;
    safeDisarm(w, b, h);
    expect(h.item).toBe(0);
    expect(w.items.length).toBe(n);
    expect(iron.state).toBe(ItemState.Ground);
    expect(iron.x).toBeGreaterThanOrEqual(w.bounds.minX + fx(BRANDT.margin));
    expect(Math.abs(iron.x - h.x)).toBeLessThan(fx(200));
    expect(iron.reserveFor).toBe(h.id);
    expect(rec(w).disarms).toBe(1);
  });

  test('at most one concussion grenade in the whole fight', () => {
    const w = lab('lab-m36-brandt-2');
    arrive(w);
    const nade = weaponIndex('m24-concussion');
    let thrown = 0;
    const seen = new Set<number>();
    for (let i = 0; i < 5000; i += 1) {
      for (const h of w.bodies) if (h.team === 'hero') h.health = Math.max(h.health, 600);
      put(w, 0, fx(1300 + ((i >> 6) % 3) * 120), fx(820));
      idle(w, 1);
      for (const it of w.items)
        if (it.def === nade && !seen.has(it.id)) {
          seen.add(it.id);
          thrown += 1;
        }
    }
    expect(rec(w).grenade).toBe(1);
    expect(thrown).toBe(1);
  });
});

describe('Phase 3 · Cut the Line', () => {
  test('the withdrawal order drops his firearm loose, then the reveal waits for a calm frame', () => {
    const w = lab('lab-m36-brandt-2');
    arrive(w);
    const r = rec(w);
    until(w, () => r.recovered === 1);
    const gun = boss(w).item;
    dealDamage(w, boss(w), 2000);
    until(w, () => r.line >= 0, 3000);
    expect(boss(w).item).toBe(0);
    const it = w.items.find((i) => i.id === gun)!;
    expect(it.state).toBe(ItemState.Ground);
    expect(it.ammo).toBeGreaterThan(0);
    let due = 0;
    for (let i = 0; i < 3000 && r.reveal < 0; i += 1) {
      idle(w, 1);
      if (revealDue(w)) due += 1;
    }
    expect(r.reveal - r.line).toBeGreaterThanOrEqual(BRANDT.order);
    // The game holds its clock on exactly one frame: the one after the step that recorded it.
    expect(due).toBe(1);
    idle(w, 1);
    expect(revealDue(w)).toBe(false);
  });

  test('the reveal never starts while a hostile action is under way', () => {
    const w = lab('lab-m36-brandt-3');
    arrive(w);
    const r = rec(w);
    const b = boss(w);
    // A live grenade on the floor holds the reveal until it is gone.
    until(w, () => r.line >= 0);
    const nade = spawnItem(w, weaponIndex('m24-concussion'), fx(3000), fx(900));
    nade.fuseAt = w.frame + 100000;
    idle(w, BRANDT.order + 60);
    expect(r.reveal).toBe(-1);
    expect(calm(w)).toBe(false);
    void b;
    nade.state = ItemState.Gone;
    until(w, () => r.reveal >= 0, 300);
  });

  test('one extraction: completed, he defends where he stands; never leaves, no Resolve back', () => {
    const w = lab('lab-m36-brandt-3');
    arrive(w);
    const r = rec(w);
    const s = w.encounter!.boss!;
    until(w, () => r.reveal >= 0 && w.frame > r.reveal + BRANDT.revealGrace);
    s.resolve = Math.trunc(s.resolveMax / 5);
    const before = s.resolve;
    until(w, () => r.extract === BrandtExtract.Channel, 3000);
    const g = gateOf(w);
    expect(Math.abs(boss(w).x - g.x)).toBeLessThanOrEqual(fx(BRANDT.gateReach));
    until(w, () => r.extract === BrandtExtract.Completed, 400);
    expect(s.resolve).toBeLessThanOrEqual(before);
    expect(w.bodies.includes(boss(w))).toBe(true);
    expect(boss(w).ko).toBe(false);
    until(w, () => boss(w).state === MoveState.Guard, 30);
    // Only one attempt.
    idle(w, 1500);
    expect(r.extract).toBe(BrandtExtract.Completed);
  });

  test('an interrupted extraction is a Stagger Break (the major punish)', () => {
    const w = lab('lab-m36-brandt-3');
    arrive(w);
    const r = rec(w);
    const s = w.encounter!.boss!;
    until(w, () => r.reveal >= 0 && w.frame > r.reveal + BRANDT.revealGrace);
    s.resolve = Math.trunc(s.resolveMax / 5);
    until(w, () => boss(w).special === Special.Extract, 3000);
    hit(w);
    expect(s.stagger).toBeGreaterThan(0);
    expect(r.extract).toBe(BrandtExtract.Interrupted);
    idle(w, 1500);
    expect(r.extract).toBe(BrandtExtract.Interrupted);
  });
});

describe('The Reversal Chain (Leverage Reversed)', () => {
  /** To the setup attack after the extraction signal. */
  function toSetup(w: World): Fighter {
    arrive(w);
    const r = rec(w);
    const s = w.encounter!.boss!;
    until(w, () => r.reveal >= 0 && w.frame > r.reveal + BRANDT.revealGrace);
    s.resolve = Math.trunc(s.resolveMax / 5);
    const b = boss(w);
    put(w, 0, b.x - fx(260), b.z);
    if ((players.get(w) ?? 1) > 1) put(w, 1, b.x - fx(320), b.z + fx(40));
    for (let i = 0; i < 3000 && b.special !== Special.Setup; i += 1) {
      heroOf(w, 0)!.health = 900;
      idle(w, 1);
    }
    expect(b.special).toBe(Special.Setup);
    return b;
  }
  const capture = (w: World) => {
    const b = boss(w);
    dealDamage(w, b, 99999);
    until(w, () => custodyRecord(w, b.id)?.state === CustodyState.ControlledIncapacitation, 900);
  };

  test('armed by the setup defence, set by the interruption, complete with the live capture', () => {
    const w = lab('lab-m36-brandt-3');
    const b = toSetup(w);
    const r = rec(w);
    brandtDefended(w, b, heroOf(w, 0)!);
    expect(r.chain).toBe(ChainState.Armed);
    until(w, () => b.special === Special.Extract, 600);
    hit(w);
    expect(r.chain).toBe(ChainState.Set);
    capture(w);
    expect(r.chain).toBe(ChainState.Complete);
    const award = leverageReversed(w);
    expect(award).toEqual({ complete: true, awarded: true, credited: [heroOf(w, 0)!.id] });
    // The integrity paths record the fact but never award it.
    expect(leverageReversed(w, { continued: true, partyChanged: false }).awarded).toBe(false);
    expect(leverageReversed(w, { continued: false, partyChanged: true }).awarded).toBe(false);
  });

  test('a plain interruption without the setup defence does not count', () => {
    const w = lab('lab-m36-brandt-3');
    const b = toSetup(w);
    until(w, () => b.special === Special.Extract, 600);
    hit(w);
    expect(rec(w).chain).toBe(ChainState.None);
  });

  test('the deadline expires an armed chain (4 s or a completed channel)', () => {
    const w = lab('lab-m36-brandt-3');
    const b = toSetup(w);
    const r = rec(w);
    brandtDefended(w, b, heroOf(w, 0)!);
    until(w, () => r.chain !== ChainState.Armed, 600);
    expect(r.chain).toBe(ChainState.Expired);
    // Expired, an interruption no longer sets it.
    until(w, () => b.special === Special.Extract || r.extract === BrandtExtract.Completed, 600);
    if (b.special === Special.Extract) hit(w);
    expect(r.chain).toBe(ChainState.Expired);
  });

  test('co-op: one hero arms it, the other sets it; both are credited', () => {
    const w = lab('lab-m36-brandt-3', ['mountain', 'river']);
    const b = toSetup(w);
    const r = rec(w);
    brandtDefended(w, b, heroOf(w, 0)!);
    until(w, () => b.special === Special.Extract, 600);
    b.lastHitBy = heroOf(w, 1)!.id;
    bossHit(w, heroKit(heroOf(w, 1)!)!.actions[0]!, b, 10, 1);
    expect(r.chain).toBe(ChainState.Set);
    capture(w);
    const award = leverageReversed(w);
    expect(award.awarded).toBe(true);
    expect(award.credited.sort()).toEqual([heroOf(w, 0)!.id, heroOf(w, 1)!.id].sort());
  });

  test('cheats and the Lab button record the chain but never award it; restore clears it', () => {
    const w = lab('lab-m36-brandt-3');
    arrive(w);
    const cp = marshalCheckpoint(w);
    expect(labArmChain(w)).toBe(true);
    expect(rec(w).chain).toBe(ChainState.Armed);
    expect(rec(w).labArmed).toBe(true);
    const back = restartMarshal(cp);
    expect(back.encounter!.boss!.brandt!.chain).toBe(ChainState.None);
    const cheated = lab('lab-m36-brandt-3');
    // Arena worlds take no cheats at creation; the Lab's Elder's Secrets panel sets them.
    setCheats(cheated, [SAFE, 0], 0);
    const b = toSetup(cheated);
    brandtDefended(cheated, b, heroOf(cheated, 0)!);
    until(cheated, () => b.special === Special.Extract, 600);
    hit(cheated);
    capture(cheated);
    expect(leverageReversed(cheated).complete).toBe(true);
    expect(leverageReversed(cheated).awarded).toBe(false);
  });
});

describe('Live capture and CP7', () => {
  test('Health 0 never completes custody; Deng Hao and the officer take him', () => {
    const w = lab('lab-m36-brandt-3');
    arrive(w);
    const b = boss(w);
    dealDamage(w, b, 99999);
    const c = () => custodyRecord(w, b.id);
    until(w, () => c()?.state === CustodyState.ControlledIncapacitation, 900);
    idle(w, 900);
    expect(c()!.state).toBe(CustodyState.ControlledIncapacitation);
    expect(w.encounter!.result).toBe(0);
    put(w, 0, b.x - fx(80), b.z);
    heroOf(w, 0)!.facing = 1;
    step(w, [PRESS]);
    expect(c()!.state).toBe(CustodyState.RestraintProtected);
    idle(w, CUSTODY.restraint + CUSTODY.assessment + CUSTODY.documentation + 4);
    expect(c()!.state).toBe(CustodyState.HandedOff);
    const medic = w.bodies.find((x) => x.id === c()!.medic)!;
    expect(kitId(medic)).toBe('mr-denghao');
    expect(kitId(w.bodies.find((x) => x.id === c()!.officer)!)).toBe('rw-officer');
    // Guo 2026-12-23 (M36e): the team walks him out; his own step (the run to the gate) never
    // takes over, so he faces the way he walks and keeps the team's pace.
    for (let i = 0; i < 90 && w.bodies.includes(b); i += 1) {
      const x0 = b.x;
      idle(w, 1);
      if (!w.bodies.includes(b) || b.x === x0) continue;
      expect(Math.sign(b.x - x0)).toBe(b.facing);
      expect(Math.abs(b.x - x0)).toBeLessThanOrEqual(fx(4));
    }
    for (let i = 0; i < 2500 && w.encounter!.result === 0; i += 1) idle(w, 1);
    expect(w.encounter!.result).toBe(1);
    // The run record: Tomas's escape is canon with no cause field.
    const run = recordMarshal(newRunStage6(), w);
    expect(run.tomas).toBe('canon');
    expect(Object.keys(run)).not.toContain('cause');
  });

  test('a defeat restarts Phase 1 from CP7 with nothing improved', () => {
    const w = lab('lab-m36-brandt');
    arrive(w);
    const h = heroOf(w, 0)!;
    const pre = { health: h.health, defense: h.defense, items: w.items.map((i) => ({ ...i })) };
    const cp = marshalCheckpoint(w);
    dealDamage(w, boss(w), 1000);
    idle(w, 600);
    const back = restartMarshal(cp);
    const h2 = heroOf(back, 0)!;
    expect(back.encounter!.boss!.phase).toBe(0);
    expect(h2.health).toBe(pre.health);
    expect(h2.defense).toBe(pre.defense);
    expect(back.items.map((i) => [i.id, i.ammo, i.integrity])).toEqual(
      pre.items.map((i) => [i.id, i.ammo, i.integrity]),
    );
    expect(boss(back).health).toBe(profile.health);
  });
});

describe('M36d determinism and the snapshot', () => {
  test.each(['lab-m36-brandt-1', 'lab-m36-brandt-2', 'lab-m36-brandt-3', 'lab-m36-brandt'])(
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
      for (let i = 0; i < 600; i += 1) {
        idle(w, 1);
        idle(back, 1);
      }
      expect(hashWorld(back)).toBe(hashWorld(w));
    },
  );

  test('a world without Brandt encodes no Brandt record', () => {
    const w = lab('lab-m36-bay');
    arrive(w);
    expect(w.encounter?.boss?.brandt).toBeUndefined();
  });
});
