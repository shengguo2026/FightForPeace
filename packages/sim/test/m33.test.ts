/**
 * M33a *No Escape at Reedwater* systems (plan
 * docs/superpowers/plans/2026-12-11-m33a-reedwater-systems.md): Lin Lan and guest access,
 * the two Custody Arsenal tools (`art`, `never`, `pulls`), live custody step by step (solo and
 * co-op, the tool set aside, the protected interval, the anchor, nothing from Health alone),
 * group custody, the Escape-Network Ledger, civilian zones, escape runs, Cassian Rook's
 * barrier, deck entry and emergency gate, determinism and the snapshot.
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
  GuestState,
  HEROES,
  PICKABLE_HEROES,
  guestState,
  heroIndex,
} from '../src/combat/roster';
import { WEAPONS, armedKit, weaponIndex } from '../src/combat/armory';
import { claim, spawnItem } from '../src/combat/held';
import { dealDamage } from '../src/combat/damage';
import { pickupEligible } from '../src/combat/items';
import { strikeScenery } from '../src/combat/environment';
import { heroOffered } from '../src/combat/roster';
import {
  Asset,
  CUSTODY,
  CustodyState,
  EscapePhase,
  GateState,
  LEDGER_MOVES,
  LedgerState,
  ZoneState,
  custodyPending,
  custodyRecord,
} from '../src/shared/m33state';
import { deniedHit, ledgerMove, waveConsequence } from '../src/shared/m33';
import { custodyDone, restraintShield } from '../src/combat/custody';
import { PassPhase } from '../src/shared/state';
import { ChannelPhase } from '../src/objectives/state';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { RULES_VERSION } from '../src/replay';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
const GRAB: FrameInput = { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const boss = (w: World) => w.bodies.find((b) => b.id === w.encounter!.boss?.id)!;
const enemiesOf = (w: World, id: string) =>
  w.bodies.filter((b) => b.team === 'enemy' && ENEMIES[b.hero]!.id.startsWith(id));
function lab(arena: string, heroes = ['lin-lan'], difficulty = 'medium'): World {
  return createWorld(33, { arena, difficulty, heroes, cheats: { hero: [SAFE, SAFE], session: 0 } });
}
function idle(w: World, n: number, two = false): void {
  for (let i = 0; i < n; i += 1) step(w, two ? [IDLE, IDLE] : [IDLE]);
}
function arrive(w: World, two = false): void {
  for (let i = 0; i < 400 && w.encounter!.wave < 0; i += 1) step(w, two ? [IDLE, IDLE] : [IDLE]);
}
/** Breaks a key target's Resolve and waits until it is controlled. */
function control(w: World, id: string): number {
  const t = enemiesOf(w, id)[0]!;
  dealDamage(w, t, 2000);
  for (let i = 0; i < 400; i += 1) {
    const c = custodyRecord(w, t.id);
    if (c?.state === CustodyState.ControlledIncapacitation) break;
    step(w, [IDLE]);
  }
  return t.id;
}
/** Puts hero `slot` beside body `id` and presses Grab. */
function restrain(w: World, id: number, slot = 0, inputs?: FrameInput[]): void {
  const t = w.bodies.find((b) => b.id === id)!;
  const h = heroOf(w, slot)!;
  h.x = t.x - fx(80);
  h.z = t.z;
  h.state = MoveState.Idle;
  h.facing = 1;
  step(w, inputs ?? (slot === 0 ? [GRAB] : [IDLE, GRAB]));
}

describe('M33a Lin Lan: roster, guest access, kit', () => {
  test('Lin Lan is appended after the historical heroes; a guest is never in an ordinary picker', () => {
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
    const lin = HEROES[heroIndex('lin-lan')]!;
    expect(lin.access).toBe('guest');
    expect(lin.guest).toBe('reedwater');
    expect(PICKABLE_HEROES).toEqual(['mountain', 'river', 'wind', 'fire']);
  });

  test('heroOffered answers every picker from the guest states (review 19 check 2)', () => {
    const lin = HEROES[heroIndex('lin-lan')]!;
    const mountain = HEROES[0]!;
    // The Combat Lab is the systems bench: every hero.
    expect(heroOffered(lin, 'lab')).toBe(true);
    // Story Mode and Chapter Challenge never take a guest.
    for (const mode of ['story', 'challenge'] as const) {
      expect(heroOffered(lin, mode, { installed: ['reedwater'], unlocked: ['lin-lan'] })).toBe(
        false,
      );
      expect(heroOffered(mountain, mode)).toBe(true);
    }
    // The four states.
    expect(guestState(lin, {})).toBe(GuestState.Unavailable);
    expect(guestState(lin, { installed: ['reedwater'] })).toBe(GuestState.GuestAvailable);
    expect(guestState(lin, { installed: ['reedwater'], unlocked: ['lin-lan'] })).toBe(
      GuestState.UnlockedAssetsInstalled,
    );
    expect(guestState(lin, { unlocked: ['lin-lan'] })).toBe(GuestState.UnlockedAssetsNotInstalled);
    // In its own package once installed; elsewhere only once unlocked with its assets.
    expect(heroOffered(lin, 'package', { package: 'reedwater', installed: ['reedwater'] })).toBe(
      true,
    );
    expect(heroOffered(lin, 'package', { package: 'reedwater' })).toBe(false);
    expect(heroOffered(lin, 'ordinary', { installed: ['reedwater'] })).toBe(false);
    expect(heroOffered(lin, 'ordinary', { installed: ['reedwater'], unlocked: ['lin-lan'] })).toBe(
      true,
    );
  });

  test('every move of the Stage 5 hero contract exists with finite frame data', () => {
    const lin = HEROES[heroIndex('lin-lan')]!;
    const by = (c: string) => lin.actions.filter((a) => a.category === c).length;
    expect(by('standing')).toBe(7);
    expect(by('aerial')).toBe(3);
    expect(by('ground')).toBe(3);
    expect(by('dash')).toBe(1);
    expect(by('low')).toBe(1);
    expect(by('special')).toBe(4);
    expect(by('ultimate')).toBe(1);
    for (const id of [
      'whirlpool-guard',
      'crossing-wake',
      'wardens-lock',
      'still-water',
      'warden-counter',
      'reed-clasp',
      'mooring-turn',
      'backwater-turn',
      'confluence-strike',
    ])
      expect(
        lin.actions.some((a) => a.id === id),
        id,
      ).toBe(true);
    for (const a of lin.actions) {
      const total = a.startup + a.active.reduce((x, y) => x + y, 0) + a.recovery;
      expect(Number.isFinite(total), a.id).toBe(true);
      expect(total, a.id).toBeLessThan(200);
    }
  });
});

describe('M33a Custody Arsenal: two tools, art and the deny list', () => {
  test('the founders draw the tools with their hookstaff and baton sheets; the actions stay the tool’s own', () => {
    const hook = WEAPONS[weaponIndex('mooring-hook')]!;
    const baton = WEAPONS[weaponIndex('restraint-baton')]!;
    for (const h of ['mountain', 'river', 'wind', 'fire']) {
      expect(hook.art![h]).toBe('quarry-hookstaff');
      expect(baton.art![h]).toBe('road-baton');
      const kit = armedKit(HEROES[heroIndex(h)]!, h, weaponIndex('mooring-hook'));
      expect(kit.actions.some((a) => a.id === 'mooring-sweep')).toBe(true);
      expect(kit.actions.some((a) => a.id.startsWith('hookstaff-'))).toBe(false);
    }
    for (const w of [hook, baton]) {
      expect(w.never).toEqual(['civilian', 'custody', 'boss', 'mount', 'ferry', 'protected']);
      for (const c of ['standing', 'aerial', 'ground'])
        expect(
          w.actions.some((a) => a.category === c),
          `${w.id} ${c}`,
        ).toBe(true);
    }
    expect(hook.pulls).toEqual(['light-barrier', 'line', 'cargo']);
  });

  test('a tool never hits a boss: it glances off before damage', () => {
    const w = lab('lab-m33-cassian-deck');
    arrive(w);
    const h = heroOf(w, 0)!;
    const item = spawnItem(w, weaponIndex('restraint-baton'), h.x, h.z);
    claim(w, h, item);
    const c = boss(w);
    const hp = c.health;
    expect(deniedHit(w, h, c)).toBe(true);
    expect(c.health).toBe(hp);
    expect(h.state).toBe(MoveState.Recoil);
  });

  test('the hook spares protected property and pulls a tagged light barrier', () => {
    const w = lab('lab-m33-arsenal');
    arrive(w);
    const h = heroOf(w, 0)!;
    const item = spawnItem(w, weaponIndex('mooring-hook'), h.x, h.z);
    claim(w, h, item);
    const buoy = w.environment.breakables.find((b) => b.name === 'ring-buoy')!;
    const barrier = w.environment.breakables.find((b) => b.name === 'light-barrier')!;
    const a = WEAPONS[weaponIndex('mooring-hook')]!.actions[0]!;
    h.propHits = [];
    const box = (b: typeof buoy) => ({
      x0: b.x - fx(10),
      x1: b.x + fx(10),
      y0: 0,
      z: b.z,
      depth: fx(40),
    });
    strikeScenery(w, h, a, box(buoy));
    expect(buoy.state).toBe(BreakState.Intact);
    expect(buoy.power).toBe(0);
    h.x = barrier.x - fx(400);
    const x = barrier.x;
    strikeScenery(w, h, a, box(barrier));
    expect(barrier.state).toBe(BreakState.Intact);
    expect(barrier.x).toBeLessThan(x);
  });
});

describe('M33a live custody (review 19 check 4)', () => {
  test('Health 0 alone never completes custody: the target waits, controlled, and the room holds', () => {
    const w = lab('lab-m33-restraint');
    arrive(w);
    const id = control(w, 'relaylt');
    const t = w.bodies.find((b) => b.id === id)!;
    expect(t.state).toBe(MoveState.Surrender);
    idle(w, 1200);
    expect(custodyRecord(w, id)!.state).toBe(CustodyState.ControlledIncapacitation);
    expect(w.bodies.some((b) => b.id === id)).toBe(true);
    expect(custodyPending(w)).toBe(true);
    expect(w.encounter!.result).toBe(0);
  });

  test('the full pipeline: restraint (tool set aside), assessment, documentation, hand-off', () => {
    const w = lab('lab-m33-restraint');
    arrive(w);
    const h = heroOf(w, 0)!;
    const tool = w.items.find((i) => WEAPONS[i.def]!.id === 'mooring-hook')!;
    claim(w, h, tool);
    const id = control(w, 'relaylt');
    restrain(w, id);
    const c = custodyRecord(w, id)!;
    expect(c.state).toBe(CustodyState.RestraintProtected);
    expect(h.state).toBe(MoveState.Channel);
    // The tool rests beside the hero and nobody may take it until the hand-off.
    expect(h.item).toBe(0);
    expect(tool.state).toBe(ItemState.Ground);
    expect(pickupEligible(w, h, tool)).toBe(false);
    // Solo, the restraining hero is protected.
    expect(restraintShield(w, h)).toBe(true);
    idle(w, CUSTODY.restraint + 2);
    expect(c.state).toBe(CustodyState.Assessment);
    expect(c.officer).not.toBe(0);
    expect(c.medic).not.toBe(0);
    idle(w, CUSTODY.assessment + 1);
    expect(c.state).toBe(CustodyState.DocumentedCustody);
    idle(w, CUSTODY.documentation + 1);
    expect(c.state).toBe(CustodyState.HandedOff);
    expect(pickupEligible(w, h, tool)).toBe(true);
    for (let i = 0; i < 2000 && w.bodies.some((b) => b.id === id); i += 1) step(w, [IDLE]);
    expect(w.bodies.some((b) => b.id === id || b.id === c.officer || b.id === c.medic)).toBe(false);
    expect(custodyDone(w)).toBe(true);
    expect(custodyPending(w)).toBe(false);
  });

  test('co-op: a hit on the restrainer breaks the restraint; the partner then completes it', () => {
    const w = lab('lab-m33-restraint', ['lin-lan', 'mountain']);
    for (let i = 0; i < 400 && w.encounter!.wave < 0; i += 1) step(w, [IDLE, IDLE]);
    const id = control(w, 'relaylt');
    step(w, [IDLE, IDLE]);
    restrain(w, id, 0, [GRAB, IDLE]);
    const c = custodyRecord(w, id)!;
    expect(c.state).toBe(CustodyState.RestraintProtected);
    expect(restraintShield(w, heroOf(w, 0)!)).toBe(false);
    heroOf(w, 0)!.state = MoveState.Hitstun;
    heroOf(w, 0)!.stun = 20;
    step(w, [IDLE, IDLE]);
    expect(c.state).toBe(CustodyState.ControlledIncapacitation);
    restrain(w, id, 1, [IDLE, GRAB]);
    expect(c.state).toBe(CustodyState.RestraintProtected);
    expect(c.by).toBe(heroOf(w, 1)!.id);
  });

  test('a controlled target in an invalid place moves to the custody anchor', () => {
    const w = lab('lab-m33-restraint');
    arrive(w);
    const id = control(w, 'relaylt');
    const t = w.bodies.find((b) => b.id === id)!;
    t.x = w.bounds.maxX + fx(500);
    step(w, [IDLE]);
    const a = ARENAS.find((x) => x.id === 'lab-m33-restraint')!.custody!.anchor;
    expect(t.x).toBe(fx(a.x));
    expect(t.z).toBe(fx(a.z));
  });

  test('the restraint holds every hostile channel (the protected interval)', () => {
    const w = lab('lab-m33-ivo');
    arrive(w);
    const id = control(w, 'relaylt');
    const o = w.objectives!;
    o.channels[0]!.phase = ChannelPhase.Working;
    o.channels[0]!.actor = 0;
    restrain(w, id);
    const before = o.channels[0]!.progress;
    idle(w, 30);
    expect(o.channels[0]!.progress).toBe(before);
  });

  test('ordinary hostiles surrender into group custody: no interaction, no score, and they stay seated', () => {
    const w = lab('lab-m33-tollenforcer');
    arrive(w);
    const t = enemiesOf(w, 'tollenforcer')[0]!;
    dealDamage(w, t, 5000);
    for (let i = 0; i < 300 && !custodyRecord(w, t.id); i += 1) step(w, [IDLE]);
    const c = custodyRecord(w, t.id)!;
    expect(c.key).toBe(false);
    expect(c.state).toBe(CustodyState.GroupSurrender);
    restrain(w, t.id);
    expect(c.state).not.toBe(CustodyState.RestraintProtected);
    idle(w, CUSTODY.surrender + 4);
    expect(c.state).toBe(CustodyState.GroupSeated);
    expect(w.m33!.groups).toBe(1);
    expect(custodyPending(w)).toBe(false);
    // Guo 2026-12-13: they stay where they sat (no legless slide off the screen).
    const x = t.x;
    idle(w, 600);
    expect(c.state).toBe(CustodyState.GroupSeated);
    expect(w.bodies.some((b) => b.id === t.id)).toBe(true);
    expect(t.x).toBe(x);
    expect(t.state).toBe(MoveState.Surrender);
  });
});

describe('M33a Escape-Network Ledger (review 19 check 7)', () => {
  test('only the legal moves: Active to Disabled, or Used, Pending, Consumed', () => {
    const w = lab('lab-m33-relay');
    arrive(w);
    expect(ledgerMove(w, Asset.Relay, LedgerState.Pending)).toBe(false);
    expect(ledgerMove(w, Asset.Relay, LedgerState.Consumed)).toBe(false);
    expect(ledgerMove(w, Asset.Relay, LedgerState.Used)).toBe(true);
    expect(ledgerMove(w, Asset.Relay, LedgerState.Disabled)).toBe(false);
    for (const [from, to] of Object.entries(LEDGER_MOVES))
      for (const t of to) expect(Number(t)).toBeGreaterThan(Number(from) === 2 ? 2 : 0);
  });

  test('a completed relay commit is Used, reserved once and consumed by the next eligible wave', () => {
    const w = lab('lab-m33-relay');
    arrive(w);
    // Only the authority works the relay: its channel kits are the authority list.
    const def = ARENAS.find((a) => a.id === 'lab-m33-relay')!.objectives!.channels[0]!;
    expect(def.asset).toBe(Asset.Relay);
    expect([...def.kits].sort()).toEqual(['relaylt', 'signalrunner']);
    for (let i = 0; i < 3000 && w.m33!.ledger[Asset.Relay] === LedgerState.Active; i += 1)
      step(w, [IDLE]);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Used);
    step(w, [IDLE]);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Pending);
    // The reserved consequence: Toll Enforcers at the next wave marked for it (two on Medium).
    for (const e of w.bodies.filter((b) => b.team === 'enemy')) dealDamage(w, e, 9000);
    const before = enemiesOf(w, 'tollenforcer').length;
    for (let i = 0; i < 600 && w.encounter!.wave < 1; i += 1) step(w, [IDLE]);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Consumed);
    expect(enemiesOf(w, 'tollenforcer').length - before).toBe(1 + 2);
    // Consumed only once.
    waveConsequence(w, Asset.Relay);
    expect(enemiesOf(w, 'tollenforcer').length - before).toBe(3);
  });

  test('the relay consequence is three Enforcers from Hard; the second room consumes a carried Pending relay', () => {
    const w = createWorld(33, {
      arena: 'lab-m33-relay-end',
      difficulty: 'hard',
      heroes: ['lin-lan'],
      ledger: [LedgerState.Pending, LedgerState.Active, LedgerState.Active],
    });
    arrive(w);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Consumed);
    expect(enemiesOf(w, 'tollenforcer').length).toBe(1 + 3);
    // Without a reservation nothing extra arrives.
    const plain = createWorld(33, { arena: 'lab-m33-relay-end', heroes: ['lin-lan'] });
    arrive(plain);
    expect(enemiesOf(plain, 'tollenforcer').length).toBe(1);
  });

  test('interrupting the commit disables the asset for good', () => {
    const w = lab('lab-m33-relay');
    arrive(w);
    const o = w.objectives!;
    for (let i = 0; i < 2000 && o.channels[0]!.phase !== ChannelPhase.Working; i += 1)
      step(w, [IDLE]);
    const actor = w.bodies.find((b) => b.id === o.channels[0]!.actor)!;
    actor.state = MoveState.Hitstun;
    actor.stun = 30;
    step(w, [IDLE]);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Disabled);
    idle(w, 1200);
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Disabled);
  });

  test('a lieutenant taken into custody first disables his asset', () => {
    const w = lab('lab-m33-ivo');
    arrive(w);
    control(w, 'relaylt');
    expect(w.m33!.ledger[Asset.Relay]).toBe(LedgerState.Disabled);
  });

  test('the winch consequence reveals one cover in the second room', () => {
    const w = createWorld(33, {
      arena: 'lab-m33-winch-end',
      heroes: ['lin-lan'],
      ledger: [LedgerState.Active, LedgerState.Pending, LedgerState.Active],
    });
    const cover = () => w.environment.breakables.find((b) => b.name === 'winch-cover')!;
    expect(cover().state).toBe(BreakState.Broken);
    arrive(w);
    expect(cover().state).toBe(BreakState.Intact);
    expect(w.m33!.ledger[Asset.Winch]).toBe(LedgerState.Consumed);
  });

  test('an escape run is warned, runs for the asset and, uninterrupted, uses it', () => {
    const w = lab('lab-m33-ivo');
    arrive(w);
    w.objectives!.channels[0]!.readyAt = 1e9;
    const ivo = enemiesOf(w, 'relaylt')[0]!;
    ivo.health = Math.trunc(ivo.maxHealth * 0.3);
    step(w, [IDLE]);
    const e = w.m33!.escapes[0]!;
    expect(e.phase).toBe(EscapePhase.Warn);
    for (let i = 0; i < 900 && e.phase < EscapePhase.Interrupted; i += 1) {
      step(w, [IDLE]);
      heroOf(w, 0)!.x = w.bounds.minX + fx(100);
    }
    expect(e.phase).toBe(EscapePhase.Reached);
    expect(w.m33!.ledger[Asset.Relay]).not.toBe(LedgerState.Active);
    // Never off the screen.
    expect(ivo.x).toBeLessThan(w.bounds.maxX);
  });
});

describe('M33a civilian zones', () => {
  test('a zone evacuates and clears; an intimidation disrupts it once', () => {
    const w = lab('lab-m33-market');
    arrive(w);
    const z = w.m33!.zones[0]!;
    for (let i = 0; i < 600 && z.state === ZoneState.Occupied; i += 1) step(w, [IDLE]);
    expect(z.state).toBe(ZoneState.Evacuating);
    for (let i = 0; i < 3000 && z.state !== ZoneState.Cleared; i += 1) step(w, [IDLE]);
    expect(z.state).toBe(ZoneState.Cleared);
    // The intimidation channel is offered only while the zone is unsettled.
    const c = w.objectives!.channels[0]!;
    idle(w, 10);
    expect(c.phase === ChannelPhase.Closed || z.disrupted).toBe(true);
  });

  test('the timeout snaps the civilians to the boundary without a disruption', () => {
    const w = lab('lab-m33-market');
    w.objectives!.channels[0]!.readyAt = 1e9;
    arrive(w);
    const z = w.m33!.zones[0]!;
    for (let i = 0; i < 400 && z.state === ZoneState.Occupied; i += 1) step(w, [IDLE]);
    // Hold one civilian still (as if blocked): the timeout ends the walk.
    const a = w.bodies.find((b) => b.id === z.a)!;
    const def = ARENAS.find((x) => x.id === 'lab-m33-market')!.zones![0]!;
    for (let i = 0; i < def.timeout + 10 && z.state !== ZoneState.Cleared; i += 1) {
      a.x = fx(def.x);
      step(w, [IDLE]);
    }
    expect(z.state).toBe(ZoneState.Cleared);
    expect(z.disrupted).toBe(false);
    const last = def.route[def.route.length - 1]!;
    // At the boundary (the push-apart may nudge a body by a pixel).
    expect(Math.abs(a.x - fx(last.x))).toBeLessThanOrEqual(fx(4));
  });
});

describe('M33a Cassian Rook', () => {
  test('a key boss: custody, three phases, Health 2600, the bike with its barrier', () => {
    const p = PROFILES[ENEMIES.findIndex((k) => k.id === 'cassian')]!;
    expect(p.custody).toBe('key');
    expect(p.health).toBe(2600);
    expect(p.boss!.phases.map((x) => x.name)).toEqual([
      'Mounted Toll Run',
      'Deck Counter-Control',
      'The Last Tollgate',
    ]);
    expect(p.boss!.phases[0]!.barrier).toEqual({ passes: 6, entry: 'deck-entry' });
    expect(p.mount!.kind).toBe(1);
  });

  test('reaching the barrier uses the motorbike; the deck entry consumes it once', () => {
    const w = lab('lab-m33-cassian-ride');
    arrive(w);
    for (let i = 0; i < 6000 && w.m33!.ledger[Asset.Motorbike] === LedgerState.Active; i += 1) {
      step(w, [IDLE]);
      const h = heroOf(w, 0)!;
      h.z = fx(1000);
      h.health = h.maxHealth;
    }
    expect(w.m33!.ledger[Asset.Motorbike]).not.toBe(LedgerState.Active);
    expect(w.m33!.ledger[Asset.Motorbike]).not.toBe(LedgerState.Disabled);
    expect(boss(w).ext!.rider!.phase).toBe(PassPhase.Dismounted);
    for (let i = 0; i < 1200 && w.m33!.ledger[Asset.Motorbike] !== LedgerState.Consumed; i += 1)
      step(w, [IDLE]);
    expect(w.encounter!.boss!.phase).toBe(1);
    expect(w.m33!.ledger[Asset.Motorbike]).toBe(LedgerState.Consumed);
  });

  test('Stability 0 first: the motorbike is Disabled and he dismounts safely', () => {
    const w = lab('lab-m33-cassian-ride');
    arrive(w);
    const c = boss(w);
    c.ext!.rider!.stability = 1;
    // A strike on the rider costs Stability; at zero the safe dismount.
    expect(c.ext!.rider!.phase).not.toBe(PassPhase.Dismounted);
    c.ext!.rider!.stability = 0;
    c.ext!.rider!.phase = PassPhase.Dismounted;
    step(w, [IDLE]);
    expect(w.m33!.ledger[Asset.Motorbike]).toBe(LedgerState.Disabled);
  });

  test('the emergency gate: one attempt; an interruption staggers him, success reveals the lane and cover', () => {
    const run = (interrupt: boolean) => {
      const w = lab('lab-m33-cassian-gate');
      arrive(w);
      const c = boss(w);
      c.health = Math.trunc(c.maxHealth * 0.2);
      for (let i = 0; i < 4000 && w.m33!.gate === GateState.Ready; i += 1) {
        step(w, [IDLE]);
        heroOf(w, 0)!.x = w.bounds.minX + fx(100);
      }
      expect(w.m33!.gate).toBe(GateState.Commit);
      if (interrupt) {
        c.state = MoveState.Hitstun;
        c.stun = 10;
        c.action = -1;
      }
      for (let i = 0; i < 300 && w.m33!.gate === GateState.Commit; i += 1) {
        step(w, [IDLE]);
        heroOf(w, 0)!.x = w.bounds.minX + fx(100);
      }
      return w;
    };
    const hit = run(true);
    expect(hit.m33!.gate).toBe(GateState.Interrupted);
    expect(hit.environment.breakables.filter((b) => b.state !== BreakState.Broken).length).toBe(0);
    const ok = run(false);
    expect(ok.m33!.gate).toBe(GateState.Success);
    expect(
      ok.environment.breakables.filter((b) => (b.tags ?? []).includes('gate') && b.state === 0)
        .length,
    ).toBe(2);
    expect(ok.encounter!.devices[0]!.active).toBe(false);
  });

  test('a Resolve break ends in live custody, never a defeat', () => {
    const w = lab('lab-m33-cassian-gate');
    arrive(w);
    const c = boss(w);
    dealDamage(w, c, 99999);
    for (let i = 0; i < 400 && !custodyRecord(w, c.id); i += 1) step(w, [IDLE]);
    expect(custodyRecord(w, c.id)!.key).toBe(true);
    idle(w, 600);
    expect(w.bodies.some((b) => b.id === c.id)).toBe(true);
    expect(c.state).toBe(MoveState.Surrender);
    expect(w.encounter!.result).toBe(0);
  });

  test('the deck phase withdraws; the second room resumes him from the carried record', () => {
    const w = lab('lab-m33-tollmaster');
    arrive(w);
    const p = PROFILES[ENEMIES.findIndex((k) => k.id === 'cassian')]!;
    expect(p.boss!.phases[1]!.withdraw).toBe(true);
    const next = createWorld(33, {
      arena: 'lab-m33-tollmaster-end',
      heroes: ['lin-lan'],
      carried: { kit: boss(w).hero, health: 700, defense: 50, resolve: 100, phase: 2, breaks: 1 },
    });
    arrive(next);
    expect(boss(next).health).toBe(700);
    expect(next.encounter!.boss!.phase).toBe(2);
  });
});

describe('M33a determinism and the snapshot', () => {
  test('rules m33a; worlds without M33 systems have no m33 state', () => {
    expect(RULES_VERSION).toBe('m38d-rider');
    const plain = createWorld(1, { arena: 'lab-m32-torch', heroes: ['mountain'] });
    arrive(plain);
    expect(plain.m33).toBeUndefined();
  });

  test('the Lab rooms come after the Stage 5 files and run the same twice; a snapshot restores the hash', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.findIndex((a) => a.startsWith('lab-m33-'));
    expect(first).toBeGreaterThan(ids.map((a) => a.startsWith('stage5.')).lastIndexOf(true));
    const run = () => {
      const w = lab('lab-m33-restraint');
      arrive(w);
      control(w, 'relaylt');
      idle(w, 120);
      return w;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    const back = restoreWorld(snapshotWorld(a));
    expect(hashWorld(back)).toBe(hashWorld(a));
    step(a, [IDLE]);
    step(back, [IDLE]);
    expect(hashWorld(back)).toBe(hashWorld(a));
  });
});
