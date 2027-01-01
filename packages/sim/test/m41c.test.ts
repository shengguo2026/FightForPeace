import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ActionBit } from '../src/input/bits';
import { Result } from '../src/enemies/encounter';
import { riderHooks } from '../src/shared/riders';
import { fx } from '../src/math/fixed';
import {
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_GENERATOR_VERSION,
  OPS_GUARD_RIDER_FROM,
  OPS_PACKAGES,
  opsGenerate,
  opsOnWayOut,
  opsSignature,
  type OpsManifest,
} from '../src/operations/generate';
import { OpsEvent, OpsPhase, opsLabEndAct } from '../src/operations/defeat';
import {
  GuardBand,
  opsGuardView,
  opsLabBand,
  opsLabExtraction,
  opsStabilizeOffered,
  opsTransfer,
  opsTransferFrames,
} from '../src/operations/safeguard';
import { opsDefeatResult } from '../src/operations/ledger';
import { opsValidate } from '../src/operations/validate';
import { type FrameInput, type Fighter, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { opsGuardBotInput } from './opsGuardBot';

/**
 * M41c *Safeguard* (plan docs/superpowers/plans/2026-12-31-m41c-random-operations-safeguard.md;
 * review 35 RO-1 to RO-28): the target and its ladder, the three phases and the transfer, the
 * warned objective channel, stabilization, SAFEPASSAGE, Lost, the board extras in Safeguard
 * (cover off the way out, riders from phase 2 in wide places), the rider rule around the target,
 * the Safeguard ledger, determinism, and one bot run per difficulty and player count.
 */
const ALL = opsSignature(OPS_PACKAGES);
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function manifest(
  seed: number,
  difficulty = 'medium',
  players = 1,
  o: { cover?: boolean; arms?: boolean; mounted?: boolean } = {},
): OpsManifest {
  const m = opsGenerate({ seed, objective: 'safeguard', difficulty, players, pool: ALL, ...o });
  if (!m) throw new Error('no manifest');
  return m;
}

function world(m: OpsManifest, passage = false, heroes = ['mountain', 'river']): World {
  return createWorld(3, {
    operation: m,
    heroes,
    cheats: { hero: [SAFE, SAFE], session: passage ? Cheat.SAFEPASSAGE : 0 },
  });
}

function run(w: World, frames = 60 * 60 * 12, onFrame?: (w: World) => void): World {
  const n = w.ops!.manifest.players;
  for (let i = 0; i < frames && w.encounter!.result === Result.Running; i += 1) {
    step(
      w,
      Array.from({ length: n }, (_, s) => opsGuardBotInput(w, s)),
    );
    onFrame?.(w);
  }
  return w;
}

function until(w: World, phase: number, act = -2, limit = 60 * 60 * 8): void {
  const n = w.ops!.manifest.players;
  for (let i = 0; i < limit; i += 1) {
    const s = w.ops!;
    if (s.phase === phase && (act === -2 || s.act === act)) return;
    step(
      w,
      Array.from({ length: n }, (_, k) => opsGuardBotInput(w, k)),
    );
  }
  throw new Error(`phase ${phase} act ${act} not reached`);
}

describe('M41c the Safeguard set-up', () => {
  test('the manifest names a target that fits the place; the generator is version 4', () => {
    for (let seed = 0; seed < 80; seed += 1) {
      const m = manifest(seed);
      expect(m.generator).toBe(OPS_GENERATOR_VERSION);
      expect(m.acts.length).toBe(3);
      const t = OPS_DATA.targets.find((x) => x.id === m.target)!;
      const a = OPS_DATA.arenas.find((x) => x.id === m.arena)!;
      expect(t.tags.some((g) => a.tags.includes(g))).toBe(true);
      expect(opsValidate(m), `${seed}`).toEqual([]);
    }
  });

  test('the four people and four objects are data, each with its sheet', () => {
    const kinds = OPS_DATA.targets.map((t) => t.kind);
    expect(kinds.filter((k) => k === 'person').length).toBe(4);
    expect(kinds.filter((k) => k === 'object').length).toBe(4);
  });

  test('the heroes start beside the target, the target at the top of its ladder', () => {
    const w = world(manifest(7, 'medium', 2));
    const g = w.ops!.guard!;
    step(w, [IDLE, IDLE]);
    expect(g.band).toBe(GuardBand.Top);
    for (const s of [0, 1]) {
      const h = heroOf(w, s)!;
      expect(Math.abs(h.x - g.x)).toBeGreaterThanOrEqual(fx(150));
    }
  });
});

describe('M41c phases, channels and the ladder', () => {
  test('perimeter, extraction, transfer, then Safe Transfer (Cleared)', () => {
    const w = world(manifest(2024), true);
    const acts: number[] = [];
    let inbound = false;
    let transferSeen = false;
    run(w, undefined, (x) => {
      const s = x.ops!;
      if (s.phase === OpsPhase.Act && acts.at(-1) !== s.act) acts.push(s.act);
      if (s.act === 2 && s.guard!.progress >= s.guard!.need) inbound = true;
      if (s.phase === OpsPhase.Transfer) transferSeen = true;
    });
    expect(w.encounter!.result).toBe(Result.Cleared);
    expect(acts).toEqual([0, 1, 2]);
    expect(inbound).toBe(true);
    expect(transferSeen).toBe(true);
    expect(w.ops!.phase).toBe(OpsPhase.Done);
  });

  test('a completed channel costs one band; SAFEPASSAGE stops the ladder at Critical', () => {
    const w = world(manifest(31), true);
    until(w, OpsPhase.Act, 0);
    for (let i = 0; i < 5; i += 1) opsLabBand(w);
    expect(w.ops!.guard!.band).toBe(GuardBand.Critical);
    expect(w.encounter!.result).toBe(Result.Running);
  });

  test('without SAFEPASSAGE the third band is Lost and the operation fails', () => {
    const w = world(manifest(31));
    until(w, OpsPhase.Act, 0);
    opsLabBand(w);
    opsLabBand(w);
    expect(w.encounter!.result).toBe(Result.Running);
    opsLabBand(w);
    expect(w.ops!.guard!.failed).toBe(true);
    expect(w.encounter!.result).toBe(Result.Defeated);
    expect(w.ops!.event.kind).toBe(OpsEvent.TargetLost);
    const r = opsDefeatResult(w);
    expect(r?.outcome).toBe('failed');
    expect(r?.guard?.lost).toBe(true);
    expect(r?.ledger.overall).toBe('-');
  });

  test('warned channels start, and the bot interrupts some of them', () => {
    let started = 0;
    let interrupted = 0;
    for (const seed of [11, 12, 13]) {
      const w = run(world(manifest(seed, 'hard'), true));
      started += w.ops!.guard!.started;
      interrupted += w.ops!.guard!.interrupted;
    }
    expect(started).toBeGreaterThan(0);
    expect(interrupted).toBeGreaterThan(0);
  }, 30_000);

  test('solo never has two channels at once; co-op at most two, staggered', () => {
    for (const players of [1, 2]) {
      const w = world(manifest(77, 'hard', players), true);
      let most = 0;
      let lastStart = -1e9;
      let closest = 1e9;
      run(w, undefined, (x) => {
        const working = x.ops!.guard!.channels.filter((c) => c.working);
        most = Math.max(most, working.length);
        if (x.ops!.event.kind === OpsEvent.ChannelStart && x.ops!.event.frame === x.frame) {
          closest = Math.min(closest, x.frame - lastStart);
          lastStart = x.frame;
        }
      });
      expect(most).toBeLessThanOrEqual(players);
      if (players === 2 && closest < 1e9)
        expect(closest).toBeGreaterThanOrEqual(OPS_DATA.safeguard.stagger);
    }
  }, 30_000);
});

describe('M41c stabilization', () => {
  test('offered once in phase 2 past half the extraction; one hold steadies one band', () => {
    const w = world(manifest(404), true);
    until(w, OpsPhase.Act, 1);
    const g = w.ops!.guard!;
    opsLabEndAct(w);
    g.progress = Math.ceil(g.need / 2);
    opsLabBand(w);
    expect(g.band).toBe(GuardBand.Second);
    // The grace after a band passes before the offer matters; the offer itself is open.
    expect(opsStabilizeOffered(w)).toBe(true);
    const h = heroOf(w, 0)!;
    h.x = g.x + fx(100);
    h.z = g.z;
    step(w, [{ ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact }]);
    for (let i = 0; i < OPS_DATA.safeguard.stabilize + 5 && !g.stabilized; i += 1)
      step(w, [{ ...IDLE, held: ActionBit.Interact }]);
    expect(g.stabilized).toBe(true);
    expect(g.band).toBe(GuardBand.Top);
    expect(opsStabilizeOffered(w)).toBe(false);
  });
});

describe('M41c board extras in Safeguard (Guo 2026-12-30)', () => {
  test('cover never stands on the way between the target and the extraction', () => {
    let props = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const m = manifest(seed, 'hard', 1, { cover: true, arms: true, mounted: true });
      const a = OPS_DATA.arenas.find((x) => x.id === m.arena)!;
      for (const p of m.extras.props) {
        props += 1;
        expect(opsOnWayOut(a, p.x), `${seed}`).toBe(false);
      }
      expect(opsValidate(m), `${seed}`).toEqual([]);
    }
    expect(props).toBeGreaterThan(0);
  });

  test('riders join from phase 2 on, only in wide places', () => {
    const rider = (k: string) => OPS_DATA.enemies.find((e) => e.kit === k)!.exclude === 'mounted';
    let seen = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const m = manifest(seed, 'hard', 1, { mounted: true });
      const a = OPS_DATA.arenas.find((x) => x.id === m.arena)!;
      m.acts.forEach((act, i) => {
        const n = act.units.filter((u) => rider(u.kit)).length;
        if (n > 0) {
          seen += 1;
          expect(i).toBeGreaterThanOrEqual(OPS_GUARD_RIDER_FROM);
          expect(a.width).toBeGreaterThanOrEqual(2880);
        }
      });
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('M41c the rider rule around the target (Guo 2026-12-30)', () => {
  const setup = () => {
    const m = manifest(9, 'medium');
    const w = world(m);
    const g = w.ops!.guard!;
    const hero = heroOf(w, 0)!;
    const rider = {
      ...hero,
      id: 999,
      team: 'enemy',
      ext: { rider: { dir: 1 } },
    } as unknown as Fighter;
    return { w, g, hero, rider };
  };

  test('a lane off the target line stays as it is (the rider aims at the hero)', () => {
    const { w, g, hero, rider } = setup();
    rider.x = g.x - fx(1200);
    const lane = g.z + fx(400);
    expect(riderHooks.lane!(w, rider, lane, hero)).toBe(lane);
  });

  test('on the target line with the hero between rider and target and room to brake: kept', () => {
    const { w, g, hero, rider } = setup();
    rider.x = g.x - fx(1400);
    hero.x = g.x - fx(700);
    hero.z = g.z;
    expect(riderHooks.lane!(w, rider, g.z, hero)).toBe(g.z);
    // It brakes before reaching the target.
    rider.z = g.z;
    rider.x = g.x - fx(OPS_DATA.safeguard.brakeGap) + fx(10);
    expect(riderHooks.stop!(w, rider)).toBe(true);
    rider.x = g.x - fx(OPS_DATA.safeguard.brakeGap) - fx(200);
    expect(riderHooks.stop!(w, rider)).toBe(false);
  });

  test('the hero right next to the target: the rider takes the nearest free line', () => {
    const { w, g, hero, rider } = setup();
    rider.x = g.x - fx(1400);
    hero.x = g.x - fx(80);
    hero.z = g.z;
    const lane = riderHooks.lane!(w, rider, g.z, hero);
    expect(lane).not.toBe(g.z);
    expect(Math.abs(lane - g.z)).toBeGreaterThanOrEqual(fx(OPS_DATA.safeguard.targetHalf.z));
    expect(lane).toBeGreaterThanOrEqual(w.bounds.minZ);
    expect(lane).toBeLessThanOrEqual(w.bounds.maxZ);
  });
});

describe('M41c transfer, ledger and determinism', () => {
  test('the responders walk in, care and walk off within the transfer', () => {
    const w = world(manifest(55), true);
    until(w, OpsPhase.Act, 1);
    opsLabEndAct(w);
    opsLabExtraction(w);
    until(w, OpsPhase.Transfer);
    const total = opsTransferFrames(w);
    const steps = new Set<number>();
    for (let i = 0; i < total + 5 && w.ops!.phase === OpsPhase.Transfer; i += 1) {
      const tr = opsTransfer(w);
      if (tr) steps.add(tr.step);
      step(w, [IDLE]);
    }
    expect([...steps].sort()).toEqual([0, 1, 2]);
    expect(w.ops!.phase).toBe(OpsPhase.Done);
    expect(w.encounter!.result).toBe(Result.Cleared);
  });

  test('a Safe Transfer is ranked by the Safeguard ledger with its facts', () => {
    const w = run(world(manifest(2024), false));
    const r = opsDefeatResult(w)!;
    if (r.outcome === 'cleared') {
      expect(r.guard).toBeDefined();
      expect(r.ledger.lines.map((l) => l.weight)).toEqual([45, 25, 20, 10]);
      expect(r.guard!.band).toBeLessThan(GuardBand.Lost);
    } else expect(r.guard?.lost || r.ledger.overall === '-').toBe(true);
  });

  test('the same seed and inputs give the same world', () => {
    const a = world(manifest(808, 'hard', 2, { cover: true, mounted: true }));
    const b = world(manifest(808, 'hard', 2, { cover: true, mounted: true }));
    for (let i = 0; i < 60 * 60 * 2; i += 1) {
      step(a, [opsGuardBotInput(a, 0), opsGuardBotInput(a, 1)]);
      step(b, [opsGuardBotInput(b, 0), opsGuardBotInput(b, 1)]);
    }
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(opsGuardView(a)).toEqual(opsGuardView(b));
  });
});

describe('M41c bot runs (one per difficulty and player count, SAFEPASSAGE)', () => {
  for (const d of OPS_DIFFICULTIES)
    for (const players of [1, 2])
      test(`${d} · ${players}P clears without stalling`, () => {
        const w = world(
          manifest(1000 + players, d, players, { cover: true, arms: true, mounted: true }),
          true,
        );
        let last = -1;
        let still = 0;
        run(w, undefined, (x) => {
          const key =
            x.ops!.phase * 1000 + x.ops!.act * 100 + Math.trunc(x.ops!.guard!.progress / 60);
          still = key === last ? still + 1 : 0;
          last = key;
          expect(still, 'stalled').toBeLessThan(60 * 60 * 3);
        });
        expect(w.encounter!.result).toBe(Result.Cleared);
      }, 120_000);
});
