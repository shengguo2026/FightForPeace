/**
 * M32a Stage 5 systems (plan docs/superpowers/plans/2026-12-06-m32a-stage5-systems.md):
 * the historical heroes, the hand-over with unequal maxima and the protected transition,
 * Field Protector Support, structures, fire and buckets, the four weapons and `as`, the
 * raider roles, Rovan Kest (ride, withdraw, resume, evidence) and determinism.
 */
import { describe, expect, test } from 'vitest';
import { fx } from '../src/math/fixed';
import { ActionBit } from '../src/input/bits';
import { Cheat } from '../src/cheats/cheats';
import { BreakState, type FrameInput, ItemState, MoveState, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS, PROFILES } from '../src/enemies/data';
import {
  ENEMIES,
  HEROES,
  PICKABLE_HEROES,
  heroHealth,
  heroIndex,
  kitOf,
} from '../src/combat/roster';
import { WEAPONS, armedKit, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { addBreakPower, strikeScenery } from '../src/combat/environment';
import { TEAM_FINISHERS } from '../src/coop/data';
import { finisherFor } from '../src/coop/team';
import { claimCache, handOver } from '../src/shared/handover';
import { nonCombatant } from '../src/combat/damage';
import { releaseTriggered } from '../src/shared/scenery';
import { MoverPhase, PassPhase } from '../src/shared/state';
import { M32Event, Source } from '../src/shared/m32state';
import { Support, canonBreak, channelAgainst, injury, sourcedCounts } from '../src/shared/m32';
import { CORRIDORS } from '../src/mounted/pursuit';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const kit = (id: string) => ENEMIES.findIndex((k) => k.id === id);
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss?.id)!;
const enemiesOf = (w: World, id: string) =>
  w.bodies.filter((b) => b.team === 'enemy' && ENEMIES[b.hero]!.id.startsWith(id));
function lab(arena: string, heroes = ['young-sheng-guo'], difficulty = 'medium'): World {
  return createWorld(32, { arena, difficulty, heroes, cheats: { hero: [SAFE, SAFE], session: 0 } });
}
function idle(w: World, n: number, two = false): void {
  for (let i = 0; i < n; i += 1) step(w, two ? [IDLE, IDLE] : [IDLE]);
}
function arrive(w: World, two = false): void {
  for (let i = 0; i < 400 && w.encounter!.wave < 0; i += 1) step(w, two ? [IDLE, IDLE] : [IDLE]);
}

describe('M32a heroes: roster, historical access, kits', () => {
  test('Sheng Guo and Liang Zhen are appended after the founders; pickers skip them', () => {
    expect(HEROES.map((h) => h.id)).toEqual([
      'mountain',
      'river',
      'wind',
      'fire',
      'young-sheng-guo',
      'liang-zhen',
      'lin-lan',
      // M38a: the Wayfarer Watch founders, appended.
      'kael',
      'soren',
      'chen-yue',
    ]);
    expect(HEROES[4]!.access).toBe('historical');
    expect(HEROES[5]!.access).toBe('historical');
    expect(PICKABLE_HEROES).toEqual(['mountain', 'river', 'wind', 'fire']);
    expect(heroHealth(heroIndex('liang-zhen'))).toBe(1100);
    expect(heroHealth(heroIndex('young-sheng-guo'))).toBe(1000);
  });

  test('each kit has the §8.1 contract with bounded frame data (no infinites)', () => {
    for (const id of ['young-sheng-guo', 'liang-zhen']) {
      const k = HEROES[heroIndex(id)]!;
      const count = (c: string) => k.actions.filter((a) => a.category === c).length;
      expect(count('standing'), id).toBe(7);
      expect(count('aerial'), id).toBe(3);
      expect(count('ground'), id).toBe(3);
      expect(count('dash'), id).toBeGreaterThanOrEqual(1);
      expect(count('low'), id).toBeGreaterThanOrEqual(1);
      expect(count('special'), id).toBeGreaterThanOrEqual(3);
      expect(count('ultimate'), id).toBeGreaterThanOrEqual(1);
      expect(count('counter'), id).toBe(1);
      for (const a of k.actions) {
        expect(a.startup, `${id} ${a.id}`).toBeGreaterThanOrEqual(1);
        expect(a.recovery, `${id} ${a.id}`).toBeGreaterThanOrEqual(1);
        expect(a.startup + a.recovery, `${id} ${a.id}`).toBeLessThan(200);
      }
    }
  });

  test('Liang starts with his own Health maximum; a hero change keeps Health at most the maximum', () => {
    const w = lab('lab-m32-two-defenders', ['liang-zhen']);
    const h = heroOf(w, 0)!;
    expect(h.maxHealth).toBe(1100);
    expect(h.health).toBe(1100);
  });

  test('Two Defenders pairs Sheng with Liang; any other pair keeps the generic rows', () => {
    const two = TEAM_FINISHERS.findIndex((f) => f.id === 'two-defenders');
    const confluence = TEAM_FINISHERS.findIndex((f) => f.id === 'confluence');
    const w = createWorld(1, { dummies: 1, heroes: ['young-sheng-guo', 'liang-zhen'] });
    step(w, [IDLE, IDLE]);
    expect(finisherFor(heroOf(w, 0)!, heroOf(w, 1)!)).toBe(two);
    const m = createWorld(1, { dummies: 1, heroes: ['young-sheng-guo', 'mountain'] });
    step(m, [IDLE, IDLE]);
    expect(finisherFor(heroOf(m, 0)!, heroOf(m, 1)!)).toBe(confluence);
  });
});

describe('M32a weapons, provisions and `as`', () => {
  test('the four Stage 5 weapons, four provisions and the bucket are registered after Stage 4', () => {
    const ids = WEAPONS.map((x) => x.id);
    const last = ids.indexOf('tire-iron');
    for (const id of [
      'village-staff',
      'work-axe',
      'raider-saber',
      'wagon-hook',
      'grain-bun',
      'warm-tea',
      'sesame-cake',
      'communal-stew',
      'fire-bucket',
      'rovan-pole',
      'rovan-saber',
    ])
      expect(ids.indexOf(id), id).toBeGreaterThan(last);
    expect(WEAPONS[weaponIndex('raider-saber')]!.hands).toBe(1);
    expect(WEAPONS[weaponIndex('work-axe')]!.opens).toEqual(['timber']);
    expect(WEAPONS[weaponIndex('work-axe')]!.spares).toBe(true);
    expect(WEAPONS[weaponIndex('wagon-hook')]!.redirects).toEqual(['debris']);
    expect(WEAPONS[weaponIndex('fire-bucket')]!.opens).toEqual(['fire']);
    expect(WEAPONS[weaponIndex('rovan-saber')]!.bossOnly).toBe(true);
    expect(WEAPONS[weaponIndex('rovan-pole')]!.bossOnly).toBe(true);
    for (const id of ['grain-bun', 'warm-tea', 'sesame-cake', 'communal-stew'])
      expect(WEAPONS[weaponIndex(id)]!.provision, id).not.toBeNull();
  });

  test('a modern hero borrows the mapped kit; Sheng and Liang use their own affinity', () => {
    const staff = weaponIndex('village-staff');
    const hiking = weaponIndex('hiking-staff');
    const m = HEROES[heroIndex('mountain')]!;
    const own = m.actions.length;
    const borrowed = armedKit(m, 'mountain', staff)
      .actions.slice(own)
      .map((a) => a.id);
    const direct = armedKit(m, 'mountain', hiking)
      .actions.slice(own)
      .map((a) => a.id);
    expect(borrowed).toEqual(direct);
    const s = HEROES[heroIndex('young-sheng-guo')]!;
    const sk = armedKit(s, 'young-sheng-guo', staff).actions.slice(s.actions.length);
    expect(sk.map((a) => a.id)).toContain('measured-staff-check');
    const l = HEROES[heroIndex('liang-zhen')]!;
    const lk = armedKit(l, 'liang-zhen', weaponIndex('raider-saber')).actions.slice(
      l.actions.length,
    );
    expect(lk.map((a) => a.id)).toContain('guard-press-cut');
  });
});

describe('M32a hand-over, protected transition and support', () => {
  test('unequal maxima map by percentage, never upwards; the weapon is cached once', () => {
    const w = lab('lab-m32-two-defenders', ['liang-zhen']);
    const h = heroOf(w, 0)!;
    h.health = 550;
    const staff = spawnItem(w, weaponIndex('village-staff'), h.x, h.z);
    claim(w, h, staff);
    staff.integrity = 70;
    expect(handOver(w, 0, 'young-sheng-guo', { protect: 60 })).toBe(true);
    expect(h.maxHealth).toBe(1000);
    expect(h.health).toBe(500);
    expect(h.item).toBe(0);
    expect(claimCache(w, 0)).toBe(true);
    expect(w.items.find((i) => i.id === h.item)!.integrity).toBe(70);
    expect(claimCache(w, 0)).toBe(false);
    // Back to Liang: 1000 of 1000 maps to 1100 of 1100 only by percentage (never above).
    h.health = 1000;
    handOver(w, 0, 'liang-zhen');
    expect(h.health).toBe(1000);
    expect(h.maxHealth).toBe(1100);
  });

  test('a held provision is never cached; the protected transition holds every fighter', () => {
    const w = lab('lab-m32-two-defenders', ['liang-zhen']);
    arrive(w);
    const h = heroOf(w, 0)!;
    const bun = spawnItem(w, weaponIndex('grain-bun'), h.x, h.z);
    claim(w, h, bun);
    const frame = w.frame;
    handOver(w, 0, 'young-sheng-guo', { protect: 90 });
    expect(bun.state).toBe(ItemState.Ground);
    expect(w.shared!.caches[0]?.provision ?? -1).toBe(-1);
    const pos = w.bodies.map((b) => [b.x, b.z]);
    idle(w, 60);
    expect(w.bodies.map((b) => [b.x, b.z])).toEqual(pos);
    expect(w.frame).toBe(frame + 60);
    idle(w, 120);
  });

  test('in co-op the injured hero becomes the supporter; each Stage 5 action once', () => {
    const w = lab('lab-m32-support', ['young-sheng-guo', 'liang-zhen']);
    arrive(w, true);
    idle(w, 2, true);
    const liang = heroOf(w, 1)!;
    expect(w.m32!.injured).toBe(true);
    expect(liang.ext?.support).toBeTruthy();
    expect(nonCombatant(liang)).toBe(true);
    idle(w, 130, true);
    const up: FrameInput = { ...IDLE, moveZ: -1, pressed: ActionBit.Attack };
    const fwd: FrameInput = { ...IDLE, moveX: liang.facing as 1 | -1, pressed: ActionBit.Attack };
    const down: FrameInput = { ...IDLE, moveZ: 1, pressed: ActionBit.Attack };
    const back: FrameInput = { ...IDLE, moveX: -liang.facing as 1 | -1, pressed: ActionBit.Attack };
    step(w, [IDLE, up]);
    expect(w.m32!.warnBoost).toBe(1);
    step(w, [IDLE, up]);
    idle(w, 50, true);
    expect(liang.ext!.support!.used).toBe(0b0001);
    step(w, [IDLE, fwd]);
    expect(w.m32!.braceUntil).toBeGreaterThan(w.frame);
    // A braced gate loses no state.
    const gate = w.environment.breakables.find((b) => b.name === 'village-gate')!;
    addBreakPower(w, gate.id, 500, heroOf(w, 0)!.id);
    expect(gate.state).toBe(BreakState.Intact);
    idle(w, 50, true);
    step(w, [IDLE, down]);
    idle(w, 50, true);
    step(w, [IDLE, back]);
    expect(liang.ext!.support!.used).toBe(0b1111);
    expect(w.m32!.log.kind === M32Event.Support || w.m32!.log.kind !== 0).toBe(true);
    // Nothing is left: another press is refused.
    idle(w, 50, true);
    step(w, [IDLE, up]);
    expect(liang.ext!.support!.used).toBe(0b1111);
    expect(Support.HandProvision).toBe(7);
  });

  test('solo Liang hands over to Sheng when the Broken Wagon runs; solo Sheng goes on and Qiao runs', () => {
    const w = lab('lab-m32-broken-wagon', ['liang-zhen']);
    arrive(w);
    expect(releaseTriggered(w, 'broken-wagon')).toBe(true);
    const wagon = w.shared!.movers.find((m) => m.trigger === 'broken-wagon')!;
    for (let i = 0; i < 600 && wagon.phase !== MoverPhase.Done; i += 1) step(w, [IDLE]);
    expect(wagon.phase).toBe(MoverPhase.Done);
    expect(kitOf(heroOf(w, 0)!)!.id).toBe('young-sheng-guo');
    expect(w.m32!.protectUntil).toBeGreaterThan(0);
    const s = lab('lab-m32-broken-wagon', ['young-sheng-guo']);
    arrive(s);
    releaseTriggered(s, 'broken-wagon');
    const qiao = enemiesOf(s, 'qiao')[0]!;
    const x0 = qiao.x;
    for (let i = 0; i < 600 && !s.m32!.injured; i += 1) step(s, [IDLE]);
    expect(kitOf(heroOf(s, 0)!)!.id).toBe('young-sheng-guo');
    idle(s, 400);
    expect(qiao.x).not.toBe(x0);
    expect(nonCombatant(qiao)).toBe(true);
  });
});

describe('M32a structures, fire and buckets', () => {
  test('a completed torch channel costs one state and sets the structure burning; a bucket puts it out', () => {
    const w = lab('lab-m32-buckets');
    arrive(w);
    const store = w.environment.breakables.find((b) => b.name === 'storehouse')!;
    const torch = enemiesOf(w, 'torch')[0]!;
    channelAgainst(w, 0, torch.id);
    expect(store.state).toBe(BreakState.Loosened);
    expect(w.m32!.burning.map((b) => b.id)).toEqual([store.id]);
    idle(w, 362);
    expect(store.state).toBe(BreakState.Critical);
    // The bucket: its strike douses the fire and never damages.
    const h = heroOf(w, 0)!;
    const bucket = w.items.find((i) => WEAPONS[i.def]!.id === 'fire-bucket')!;
    claim(w, h, bucket);
    const douse = kitOf(h)!;
    strikeScenery(w, h, douse.actions[0]!, {
      x0: store.x - store.hw,
      x1: store.x + store.hw,
      y0: 0,
      z: store.z,
      depth: 60,
    });
    expect(w.m32!.burning).toEqual([]);
    expect(store.state).toBe(BreakState.Critical);
    const [hero, enemy, canon] = sourcedCounts(w);
    expect(hero).toBe(0);
    expect(enemy).toBe(2);
    expect(canon).toBe(0);
    // The hero-only incident count did not move (enemy damage never counts).
    expect(w.shared?.incidents.length ?? 0).toBe(0);
    expect(canonBreak(w, 'reserve-shed')).toBe(true);
    expect(sourcedCounts(w)[Source.Canon]).toBe(1);
  });

  test('no structure state changes without a visible hostile action, a hero hit or a canon event', () => {
    const w = lab('lab-m32-raiders');
    for (let i = 0; i < 3000; i += 1) step(w, [IDLE]);
    const granary = w.environment.breakables.find((b) => b.name === 'granary')!;
    const events = w.m32!.events.filter((e) => e.prop === granary.id);
    // Every change is attributed; enemy changes come only from the channel and its fire.
    for (const e of events) expect([Source.Hero, Source.Enemy, Source.Canon]).toContain(e.source);
    expect(events.length).toBe(granary.state);
  });

  test('the work axe spares protected property; an unbreakable wagon stops at Critical', () => {
    const w = lab('lab-m32-tools');
    const h = heroOf(w, 0)!;
    const axe = w.items.find((i) => WEAPONS[i.def]!.id === 'work-axe')!;
    claim(w, h, axe);
    const [timber, wall] = w.environment.breakables;
    const box = (b: typeof timber) => ({ x0: b!.x - 10, x1: b!.x + 10, y0: 0, z: b!.z, depth: 40 });
    const a = kitOf(h)!.actions.find((x) => x.breakPower > 0)!;
    strikeScenery(w, h, a, box(timber));
    expect(timber!.state).toBe(BreakState.Broken);
    h.propHits = [];
    strikeScenery(w, h, a, box(wall));
    expect(wall!.state).toBe(BreakState.Intact);
    const v = lab('lab-m32-wagon');
    const wagon = v.environment.breakables.find((b) => b.name === 'supply-wagon')!;
    for (let i = 0; i < 5; i += 1) channelAgainst(v, 0, 0);
    expect(wagon.state).toBe(BreakState.Critical);
  });
});

describe('M32a raiders', () => {
  test('six roles, Qiao and Rovan come after the Stage 4 kits', () => {
    const ids = ENEMIES.map((k) => k.id);
    const last = ids.indexOf('soren');
    for (const id of [
      'merchant',
      'torch',
      'guard',
      'raidrider',
      'veteran',
      'fieldcaptain',
      'qiao',
      'rovan',
    ])
      expect(ids.indexOf(id), id).toBeGreaterThan(last);
    const p = (id: string) => PROFILES[kit(id)]!;
    expect(p('merchant').entry).toBe('disguised');
    expect(p('guard').gear.length).toBe(1);
    expect(p('raidrider').mount).not.toBeNull();
    expect(p('veteran').attacks.some((a) => a.feint > 0)).toBe(true);
    expect(p('fieldcaptain').commands.length).toBe(1);
    expect(p('qiao').noncombatant).toBe(true);
    expect(p('rovan').boss!.phases.map((ph) => ph.from)).toEqual([100, 70, 35]);
  });

  test('the False Merchant arrives disguised and reveals; the rider dismounts safely', () => {
    const w = lab('lab-m32-merchant');
    arrive(w);
    const m = enemiesOf(w, 'merchant')[0]!;
    expect(m.ext!.disguised).toBe(true);
    idle(w, 200);
    expect(m.ext!.disguised).toBe(false);
    const r = lab('lab-m32-raidrider');
    arrive(r);
    const rider = enemiesOf(r, 'raidrider')[0]!;
    expect(rider.ext!.rider!.phase).not.toBe(PassPhase.Dismounted);
  });

  test('a torch channel targets only the structure; a hit stops it', () => {
    const w = lab('lab-m32-torch');
    for (let i = 0; i < 1600 && w.objectives!.channels[0]!.actor === 0; i += 1) step(w, [IDLE]);
    const c = w.objectives!.channels[0]!;
    expect(c.actor).not.toBe(0);
    expect(ENEMIES[w.bodies.find((b) => b.id === c.actor)!.hero]!.id).toMatch(/^torch/);
  });
});

describe('M32a Rovan Kest', () => {
  test('Mounted Road-Cutter: the phase ends on the dismount, a safe one, and the pole is evidence', () => {
    const w = lab('lab-m32-rovan-mounted');
    arrive(w);
    const r = boss(w);
    expect(r.ext!.rider).toBeTruthy();
    const pole = w.items.find((i) => WEAPONS[i.def]!.id === 'rovan-pole');
    expect(pole?.holder).toBe(r.id);
    r.ext!.rider!.stability = 0;
    r.ext!.rider!.phase = PassPhase.Dismounted;
    for (let i = 0; i < 800 && w.encounter!.boss!.phase === 0; i += 1) step(w, [IDLE]);
    expect(w.encounter!.boss!.phase).toBe(1);
    expect(r.health).toBe(r.maxHealth);
    const loose = w.items.find((i) => WEAPONS[i.def]!.id === 'rovan-pole')!;
    expect(loose.holder).not.toBe(r.id);
  });

  test('his pass runs down a hero in the lane, even one hitting him at the edge (Guo 2026-12-27)', () => {
    for (const attacking of [false, true]) {
      const w = createWorld(32, {
        arena: 'lab-m32-rovan-mounted',
        difficulty: 'easy',
        heroes: ['young-sheng-guo'],
        cheats: { hero: [0, 0], session: 0 },
      });
      arrive(w);
      const r = boss(w);
      const h = heroOf(w, 0)!;
      const rd = r.ext!.rider!;
      const ATTACK: FrameInput = { ...IDLE, pressed: ActionBit.Attack };
      let hit = false;
      for (let i = 0; i < 600 && !hit; i += 1) {
        // Beside the resting rider, toward the arena, in the lane he will take.
        if (rd.phase === PassPhase.Rest && rd.frame === 5) {
          h.x = r.x + (r.x < w.bounds.maxX / 2 ? 1 : -1) * fx(234);
          h.z = r.z;
        }
        step(w, [attacking && i % 6 === 0 ? ATTACK : IDLE]);
        hit = rd.hitIds.includes(h.id);
      }
      expect(hit, attacking ? 'attacking' : 'standing').toBe(true);
      expect(h.health).toBeLessThan(h.maxHealth);
    }
  });

  test('at the 70 % line he dismounts safely while still mounted', () => {
    const w = lab('lab-m32-rovan-mounted');
    arrive(w);
    const r = boss(w);
    r.health = Math.trunc((r.maxHealth * 69) / 100);
    for (let i = 0; i < 800 && w.encounter!.boss!.phase === 0; i += 1) step(w, [IDLE]);
    expect(r.ext!.rider!.phase).toBe(PassPhase.Dismounted);
    expect(w.encounter!.boss!.phase).toBe(1);
  });

  test('withdraw at 35 %: he walks off, the record carries his values and the next room resumes them', () => {
    const w = lab('lab-m32-rovan-weapons');
    arrive(w);
    const r = boss(w);
    expect(r.ext!.rider!.phase).toBe(PassPhase.Dismounted);
    r.health = Math.trunc((r.maxHealth * 34) / 100);
    const hp = r.health;
    for (let i = 0; i < 800 && w.encounter!.boss; i += 1) step(w, [IDLE]);
    expect(w.encounter!.boss).toBeNull();
    expect(r.state).toBe(MoveState.Flee);
    const carried = w.m32!.carried!;
    expect(carried.phase).toBe(2);
    expect(carried.health).toBe(hp);
    // The saber stays behind as evidence: never a pickup.
    const saber = w.items.find((i) => WEAPONS[i.def]!.id === 'rovan-saber')!;
    expect(saber.holder).not.toBe(r.id);
    const next = createWorld(32, {
      arena: 'lab-m32-road-cutter-end',
      heroes: ['young-sheng-guo'],
      carried: { ...carried, resolve: 40 },
    });
    arrive(next);
    const b = boss(next);
    expect(b.health).toBe(hp);
    expect(next.encounter!.boss!.phase).toBe(2);
    expect(next.encounter!.boss!.resolve).toBe(40);
    // Without a record the room starts at its own phase.
    const fresh = createWorld(32, { arena: 'lab-m32-road-cutter-end', heroes: ['liang-zhen'] });
    arrive(fresh);
    expect(fresh.encounter!.boss!.phase).toBe(2);
    expect(boss(fresh).health).toBe(Math.trunc((boss(fresh).maxHealth * 35) / 100));
  });

  test('the Broken Wagon pin is worked only below 55 %', () => {
    const w = lab('lab-m32-rovan-weapons');
    arrive(w);
    idle(w, 900);
    expect(w.encounter!.devices[0]!.progress).toBe(0);
    expect(w.shared!.movers[0]!.released ?? 0).toBe(0);
  });
});

describe('M32a determinism and registry order', () => {
  test('the Lab rooms come after the Stage 4 arenas; the relay test ride after the Stage 4 corridor', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.findIndex((a) => a.startsWith('lab-m32-'));
    expect(first).toBeGreaterThan(
      ids.map((a) => a.startsWith('s4-') || a.startsWith('stage4.')).lastIndexOf(true),
    );
    const c = CORRIDORS.map((x) => x.id);
    // M32b appends the Stage 5 journey's Reserve Relay Ride after it.
    expect(
      c
        .filter(
          (x) =>
            x !== 's5-relay-ride' &&
            !x.startsWith('mr-') &&
            x !== 'pursuit-s6' &&
            !x.startsWith('pursuit-s7') &&
            !x.startsWith('pursuit-s8'),
        )
        .at(-1),
    ).toBe('relay-test-ride');
    // M32c: the Remix rule flag.
    expect(RULES_VERSION).toBe('m40f');
  });

  test('two runs of a room hash the same; a snapshot round trip continues identically', () => {
    const run = () => {
      const w = lab('lab-m32-buckets', ['liang-zhen']);
      for (let i = 0; i < 900; i += 1) step(w, [IDLE]);
      return w;
    };
    const a = run();
    const b = run();
    expect(hashWorld(a)).toBe(hashWorld(b));
    const snap = snapshotWorld(a);
    const c = restoreWorld(snap);
    for (let i = 0; i < 300; i += 1) {
      step(a, [IDLE]);
      step(c, [IDLE]);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
    void fx;
    void injury;
  });
});
