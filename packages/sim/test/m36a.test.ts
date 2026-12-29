import { describe, expect, test } from 'vitest';
import {
  AssetCondition,
  CargoState,
  LoadState,
  MAX_ASSET_INSERTS,
  Optional,
  PressureAction,
  S6,
  S6_ASSETS,
  S6_RANKS,
  STAGE6,
  applyCargo,
  applyLoad,
  applyPressure,
  applyRobot,
  applyS6Ledger,
  assetCauses,
  assetCondition,
  copyRunStage6,
  infrastructurePoints,
  mergeRunStage6,
  newRunStage6,
  newS6Ledger,
  newS6Record,
  packS6Record,
  stage6Grade,
  stage6Inserts,
  unpackS6Record,
  type S6Ledger,
  type S6Measures,
  type S6Record,
  type S6Source,
} from '../src/objectives/s6ledger';
import { NO_RANK, RANK_LETTERS, grade100, rankFor } from '../src/objectives/grade';
import { RobotState } from '../src/shared/state';
import { RULES_VERSION } from '../src/replay';
import { STAGES } from '../src/stage/run';
import { ARENAS } from '../src/enemies/data';
import { createWorld, hashWorld } from '../src/world/world';
import { newJourney } from '../src/stage/run';
import { PICKABLE_HEROES } from '../src/combat/roster';

/**
 * M36a (plan docs/superpowers/plans/2026-12-16-m36a-stage6-frame.md, decisions 1–4, 7 and 11;
 * review 26 checks 2, 3, 6–9, 14 and 16): the five ledgers refuse every unlisted source and
 * never rise, the cargo, load, pressure and robot records take legal steps only, the grade
 * with its D letter and the branch bonus holds for every record the rules reach, the inserts
 * follow the record, and the record is encoded only when present (golden replays keep their
 * hash; only the rules tag moved to m36a).
 */

const CLEAN: S6Measures = {
  combat: 100,
  response: 100,
  discipline: 100,
  resilience: 100,
  branches: 0,
  continued: false,
  cheat: false,
  partyChanged: false,
};

/** A ledger with `n[a]` channels completed against asset `a` (the first n on its list). */
function ledgerOf(n: readonly number[]): S6Ledger {
  let l = newS6Ledger();
  n.forEach((k, a) => {
    for (let i = 0; i < k; i++) {
      const r = applyS6Ledger(
        l,
        { kind: 'complete', asset: a, channel: S6.assets[a]!.authority[i]! },
        'channel',
      );
      if (!r.ok) throw new Error(r.reason);
      l = r.ledger;
    }
  });
  return l;
}

describe('M36a the Stage 6 frame data', () => {
  test('the stage file (available since M36e), the four village heroes and the five categories', () => {
    // M36e: the beats are on the route and the stage is no longer planned.
    expect(STAGE6.status).toBeUndefined();
    expect(STAGE6.beats.length).toBe(14);
    expect(STAGE6.roster).toEqual(['mountain', 'river', 'wind', 'fire']);
    expect(STAGE6.guests).toEqual([]);
    expect(STAGE6.grade.categories.map((c) => [c.id, c.weight])).toEqual([
      ['combat', 35],
      ['infrastructure', 30],
      ['response', 15],
      ['discipline', 10],
      ['resilience', 10],
    ]);
    expect(S6_RANKS).toEqual([90, 78, 65, 50]);
    expect(STAGE6.grade.cheat).toBe('none');
    expect(RULES_VERSION).toBe('m40e');
  });

  test('§35.3 ids in encoded order', () => {
    expect(S6_ASSETS).toEqual([
      'asset.bridge',
      'asset.microgrid',
      'asset.logistics',
      'asset.robot-bay',
      'asset.terminal',
    ]);
    expect(S6.cargo).toEqual(['cargo.medical-pallet', 'cargo.civil-cases']);
    expect(S6.loads).toEqual(['load.surveillance-1', 'load.surveillance-2', 'load.surveillance-3']);
    expect(S6.stations).toEqual([
      'station.stage6.cover',
      'station.stage6.lane',
      'station.stage6.gate',
    ]);
    expect(S6.gates.length).toBe(3);
    expect(S6.optional.map((o) => o.id)).toEqual(['microgrid', 'robots']);
    // Three designated channels per asset, none shared between assets.
    for (const a of S6.assets) expect(a.authority.length).toBe(3);
    const all = S6.assets.flatMap((a) => a.authority);
    expect(new Set(all).size).toBe(all.length);
  });

  test('check 2: Lin Lan, Sheng Guo and Liang Zhen are never offered for Stage 6', () => {
    const offered = (roster: readonly string[], unlocked: readonly string[]) =>
      [...PICKABLE_HEROES, ...unlocked].filter((h) => roster.length === 0 || roster.includes(h));
    for (const unlocked of [[], ['lin-lan', 'young-sheng-guo', 'liang-zhen']]) {
      const list = offered(STAGE6.roster, unlocked);
      expect(list.sort()).toEqual(['fire', 'mountain', 'river', 'wind']);
      for (const h of ['lin-lan', 'young-sheng-guo', 'liang-zhen']) expect(list).not.toContain(h);
    }
  });

  test('check 16: Stage 6 loads last and every arena of 0.35.2 keeps its index', () => {
    expect(STAGES.map((s) => s.id)).toEqual([
      'stage1',
      'stage2',
      'stage3',
      'storm',
      'stage4',
      'stage5',
      'reedwater',
      'medicineroad',
      'stage6',
      // M37d: The Vanishing Survey's stage file appends after Stage 6.
      'vanishingsurvey',
      'roadbetween',
      // M39a: the Stage 7 file.
      'stage7',
      // M40a: the planned Stage 8 file (no arenas yet).
      'stage8',
    ]);
    // 0.35.2 had 323 arenas, the last The Medicine Road's Clinic Gate; M36 rooms and the
    // Stage 6 arenas only ever append after it.
    expect(ARENAS[322]!.id).toBe('medicineroad.clinic-gate');
    for (let i = 0; i < 323; i++) expect(ARENAS[i]!.id).not.toMatch(/^(lab-m36-|stage6\.)/);
  });
});

describe('M36a the five ledgers (§7.2, check 3)', () => {
  test('a fresh ledger is all Protected, the optional results unwritten', () => {
    const l = newS6Ledger();
    for (let a = 0; a < 5; a++) expect(assetCondition(l, a)).toBe(AssetCondition.Protected);
    expect(l.optional).toEqual([Optional.Unset, Optional.Unset]);
  });

  test('0, 1, 2 and 3 completions: Protected, Functional, Emergency Bypass, Emergency Bypass', () => {
    for (let a = 0; a < 5; a++) {
      const want = [
        AssetCondition.Protected,
        AssetCondition.Functional,
        AssetCondition.EmergencyBypass,
        AssetCondition.EmergencyBypass,
      ];
      for (let k = 0; k <= 3; k++) {
        const n = [0, 0, 0, 0, 0];
        n[a] = k;
        expect(assetCondition(ledgerOf(n), a)).toBe(want[k]);
      }
    }
  });

  test('every source but a completed listed channel is refused; nothing writes another asset', () => {
    const l = newS6Ledger();
    const incidental: S6Source[] = [
      'physics',
      'firearm',
      'grenade',
      'throw',
      'cart',
      'debris',
      'contact',
      'hero',
      'canon',
    ];
    for (let a = 0; a < 5; a++)
      for (const ch of S6.assets[a]!.authority) {
        for (const src of incidental) {
          const r = applyS6Ledger(l, { kind: 'complete', asset: a, channel: ch }, src);
          expect(r).toEqual({ ok: false, reason: 'source' });
        }
        // A channel of another asset is not on this asset's list.
        for (let b = 0; b < 5; b++)
          if (b !== a)
            expect(
              applyS6Ledger(l, { kind: 'complete', asset: b, channel: ch }, 'channel'),
            ).toEqual({
              ok: false,
              reason: 'authority',
            });
      }
    expect(
      applyS6Ledger(
        l,
        { kind: 'complete', asset: 0, channel: 's6.bridge.stray-bullet' },
        'channel',
      ),
    ).toEqual({ ok: false, reason: 'authority' });
    expect(
      applyS6Ledger(
        l,
        { kind: 'complete', asset: 9, channel: 's6.bridge.lane-cabinet' },
        'channel',
      ),
    ).toEqual({ ok: false, reason: 'target' });
  });

  test('a channel completes once, a ladder never rises, the input never changes', () => {
    const l = ledgerOf([1, 0, 0, 0, 0]);
    const before = JSON.stringify(l);
    const again = applyS6Ledger(
      l,
      { kind: 'complete', asset: 0, channel: S6.assets[0]!.authority[0]! },
      'channel',
    );
    expect(again).toEqual({ ok: false, reason: 'repeat' });
    expect(JSON.stringify(l)).toBe(before);
    // Every listed channel once: the asset stays Emergency Bypass and stops at three.
    const full = ledgerOf([3, 0, 0, 0, 0]);
    expect(full.completed[0]!.length).toBe(3);
    for (const ch of S6.assets[0]!.authority)
      expect(applyS6Ledger(full, { kind: 'complete', asset: 0, channel: ch }, 'channel').ok).toBe(
        false,
      );
    expect(assetCauses(full, 0)).toEqual(S6.assets[0]!.authority);
  });

  test('the optional results are written once, by canon only', () => {
    const l = newS6Ledger();
    expect(applyS6Ledger(l, { kind: 'optional', result: 0, value: 1 }, 'hero')).toEqual({
      ok: false,
      reason: 'source',
    });
    const r = applyS6Ledger(l, { kind: 'optional', result: 0, value: 1 }, 'canon');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.ledger.optional[0]).toBe(Optional.First);
    expect(applyS6Ledger(r.ledger, { kind: 'optional', result: 0, value: 2 }, 'canon')).toEqual({
      ok: false,
      reason: 'written',
    });
    expect(applyS6Ledger(l, { kind: 'optional', result: 2, value: 1 }, 'canon')).toEqual({
      ok: false,
      reason: 'target',
    });
  });
});

describe('M36a the four records (checks 6–9)', () => {
  test('cargo: Damaged once, only by a Gunner’s breach from a held position', () => {
    let c = newS6Record().cargo;
    expect(c.every((x) => x.state === CargoState.Secured)).toBe(true);
    // No position: a breach is refused; heroes, Strikers, canon never breach.
    expect(applyCargo(c, { kind: 'cargo-breach', cargo: 0, cause: 4 }, 'gunner')).toEqual({
      ok: false,
      reason: 'position',
    });
    for (const role of ['hero', 'striker', 'canon', 'retshield'])
      expect(applyCargo(c, { kind: 'cargo-breach', cargo: 0, cause: 4 }, role).ok).toBe(false);
    expect(applyCargo(c, { kind: 'cargo-interrupt', cargo: 0 }, 'gunner').ok).toBe(false);
    const step = (e: Parameters<typeof applyCargo>[1], role: string) => {
      const r = applyCargo(c, e, role);
      if (!r.ok) throw new Error(r.reason);
      c = r.cargo;
    };
    step({ kind: 'cargo-position', cargo: 0, held: true }, 'gunner');
    step({ kind: 'cargo-interrupt', cargo: 0 }, 'hero');
    step({ kind: 'cargo-interrupt', cargo: 0 }, 'hero');
    step({ kind: 'cargo-breach', cargo: 0, cause: 4 }, 'gunner');
    expect(c[0]).toEqual({
      state: CargoState.Damaged,
      position: true,
      breached: true,
      cause: 5,
      interruptions: 2,
    });
    expect(c[1]!.state).toBe(CargoState.Secured);
    // Damaged is final: no second downgrade, no change at all.
    expect(applyCargo(c, { kind: 'cargo-breach', cargo: 0, cause: 4 }, 'gunner')).toEqual({
      ok: false,
      reason: 'state',
    });
    expect(applyCargo(c, { kind: 'cargo-position', cargo: 0, held: false }, 'gunner').ok).toBe(
      false,
    );
    expect(applyCargo(c, { kind: 'cargo-breach', cargo: 5, cause: 4 }, 'gunner')).toEqual({
      ok: false,
      reason: 'target',
    });
  });

  test('loads: the five states, legal steps only, heroes never carry, recovery at the last hostile', () => {
    let x = newS6Record().loads;
    const step = (e: Parameters<typeof applyLoad>[1], role: string) => {
      const r = applyLoad(x, e, role);
      if (!r.ok) throw new Error(`${e.kind}: ${r.reason}`);
      x = r.loads;
    };
    // Illegal: a hero picking up, a drop or a vehicle secure from the apron.
    expect(applyLoad(x, { kind: 'load-pickup', load: 0 }, 'hero').ok).toBe(false);
    expect(applyLoad(x, { kind: 'load-drop', load: 0 }, 'hero')).toEqual({
      ok: false,
      reason: 'state',
    });
    expect(applyLoad(x, { kind: 'load-vehicle', load: 0 }, 'striker')).toEqual({
      ok: false,
      reason: 'state',
    });
    expect(applyLoad(x, { kind: 'load-resume', load: 0 }, 'striker')).toEqual({
      ok: false,
      reason: 'state',
    });
    step({ kind: 'load-pickup', load: 0 }, 'striker');
    step({ kind: 'load-drop', load: 0 }, 'hero');
    step({ kind: 'load-resume', load: 0 }, 'striker');
    step({ kind: 'load-vehicle', load: 0 }, 'striker');
    step({ kind: 'load-pickup', load: 1 }, 'striker');
    step({ kind: 'load-drop', load: 1 }, 'hero');
    expect(applyLoad(x, { kind: 'load-pickup', load: 0 }, 'striker').ok).toBe(false);
    expect(applyLoad(x, { kind: 'load-recover' }, 'hero').ok).toBe(false);
    step({ kind: 'load-recover' }, 'canon');
    expect(x.map((l) => l.state)).toEqual([
      LoadState.RecoveredAfterCombat,
      LoadState.RecoveredAfterCombat,
      LoadState.SecuredOnApron,
    ]);
    expect(x[0]!.history).toEqual([0, 1, 2, 1, 3, 4]);
    expect(x[1]!.history).toEqual([0, 1, 2, 4]);
    expect(x[2]!.history).toEqual([0]);
    expect(applyLoad(x, { kind: 'load-recover' }, 'canon')).toEqual({
      ok: false,
      reason: 'written',
    });
  });

  test('pressure: one shared event per gate, attribution, sealed at Solar Departure', () => {
    let p = newS6Record().pressure;
    const step = (e: Parameters<typeof applyPressure>[1], role: string) => {
      const r = applyPressure(p, e, role);
      if (!r.ok) throw new Error(r.reason);
      p = r.pressure;
    };
    expect(
      applyPressure(p, { kind: 'gate', gate: 0, by: 0, action: PressureAction.Hit }, 'striker').ok,
    ).toBe(false);
    step({ kind: 'gate', gate: 0, by: 1, action: PressureAction.Hit }, 'hero');
    // Repeats and co-op duplicates add nothing.
    expect(
      applyPressure(p, { kind: 'gate', gate: 0, by: 0, action: PressureAction.Escort }, 'hero'),
    ).toEqual({
      ok: false,
      reason: 'repeat',
    });
    expect(applyPressure(p, { kind: 'gate', gate: 1, by: 0, action: 7 }, 'hero')).toEqual({
      ok: false,
      reason: 'state',
    });
    step({ kind: 'gate', gate: 2, by: 0, action: PressureAction.Fallback }, 'hero');
    expect(p.count).toBe(2);
    expect(p.gates).toEqual([2, 0, 1]);
    expect(p.actions).toEqual([PressureAction.Hit, 0, PressureAction.Fallback]);
    expect(applyPressure(p, { kind: 'yard-seal' }, 'hero').ok).toBe(false);
    step({ kind: 'yard-seal' }, 'canon');
    expect(p.yardDenied).toBe(true);
    expect(applyPressure(p, { kind: 'gate', gate: 1, by: 0, action: 1 }, 'hero')).toEqual({
      ok: false,
      reason: 'sealed',
    });
    // Zero or one event permits the jammer.
    let q = newS6Record().pressure;
    const r1 = applyPressure(q, { kind: 'gate', gate: 1, by: 0, action: 2 }, 'hero');
    if (r1.ok) q = r1.pressure;
    const r2 = applyPressure(q, { kind: 'yard-seal' }, 'canon');
    expect(r2.ok && r2.pressure.yardDenied).toBe(false);
  });

  test('robot: the seven states, one active at once, one retry, no farming (§13)', () => {
    expect(RobotState.RetryAvailable).toBe(6);
    let r = newS6Record().robot;
    const step = (
      kind: Parameters<typeof applyRobot>[1]['kind'],
      station: number,
      role: string,
    ) => {
      const x = applyRobot(r, { kind, station }, role);
      if (!x.ok) throw new Error(`${kind}: ${x.reason}`);
      r = x.robot;
    };
    expect(applyRobot(r, { kind: 'robot-request', station: 0 }, 'striker').ok).toBe(false);
    step('robot-request', 0, 'hero');
    expect(applyRobot(r, { kind: 'robot-request', station: 1 }, 'hero')).toEqual({
      ok: false,
      reason: 'busy',
    });
    step('robot-disrupt', 0, 'hijacktech');
    expect(r[0]!.state).toBe(RobotState.Disrupted);
    expect(applyRobot(r, { kind: 'robot-request', station: 0 }, 'hero')).toEqual({
      ok: false,
      reason: 'state',
    });
    step('robot-ready', 0, 'canon');
    expect(r[0]!.state).toBe(RobotState.Cooldown);
    step('robot-ready', 0, 'canon');
    expect(r[0]!.state).toBe(RobotState.RetryAvailable);
    // While it waits another station may run to the end.
    step('robot-request', 1, 'hero');
    step('robot-activate', 1, 'canon');
    expect(r[1]!.state).toBe(RobotState.Active);
    expect(applyRobot(r, { kind: 'robot-disrupt', station: 1 }, 'striker')).toEqual({
      ok: false,
      reason: 'state',
    });
    step('robot-end', 1, 'canon');
    expect(r[1]).toEqual({ state: RobotState.Consumed, disrupted: false, effect: true });
    // The retry: a second disruption consumes it without effect.
    step('robot-request', 0, 'hero');
    step('robot-disrupt', 0, 'gunner');
    expect(r[0]).toEqual({ state: RobotState.Consumed, disrupted: true, effect: false });
    for (const k of [
      'robot-request',
      'robot-disrupt',
      'robot-ready',
      'robot-activate',
      'robot-end',
    ] as const)
      expect(
        applyRobot(r, { kind: k, station: 0 }, k === 'robot-request' ? 'hero' : 'canon').ok,
      ).toBe(false);
  });
});

/** Every record the rules can reach for the grade: completions, optional results, cargo, loads, pressure. */
function* records(): Generator<{ r: S6Record; n: number[] }> {
  for (let code = 0; code < 4 ** 5; code++) {
    const n = [0, 1, 2, 3, 4].map((a) => Math.trunc(code / 4 ** a) % 4);
    const ledger = ledgerOf(n);
    for (const opt of [
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 2],
    ])
      for (let cargo = 0; cargo < 4; cargo++)
        for (let loads = 0; loads < 8; loads++)
          for (let pressure = 0; pressure <= 3; pressure++) {
            const r = newS6Record();
            r.ledger = { completed: ledger.completed, optional: opt };
            r.cargo.forEach((c, i) => {
              if (cargo & (1 << i)) {
                c.state = CargoState.Damaged;
                c.position = true;
                c.breached = true;
                c.cause = 5;
              }
            });
            r.loads.forEach((x, i) => {
              if (loads & (1 << i)) {
                x.state = LoadState.RecoveredAfterCombat;
                x.history = [0, 1, 3, 4];
              }
            });
            r.pressure.count = pressure;
            yield { r, n };
          }
  }
}

describe('M36a the score and rank (§23, check 14)', () => {
  test('rankFor: the fourth threshold gives D; three thresholds rank as before', () => {
    expect(RANK_LETTERS).toEqual(['D', 'C', 'B', 'A', 'S']);
    expect([95, 90, 89, 78, 77, 65, 64, 50, 49, 0].map((p) => rankFor(p, S6_RANKS))).toEqual([
      'S',
      'S',
      'A',
      'A',
      'B',
      'B',
      'C',
      'C',
      'D',
      'D',
    ]);
    // Every other stage passes three thresholds: nothing below C.
    for (const s of STAGES.filter((x) => x.id !== 'stage6')) {
      expect(s.grade.ranks.length, s.id).toBe(3);
      for (const p of [0, 10, 49]) expect(rankFor(p, s.grade.ranks)).toBe('C');
    }
    expect(rankFor(0, [90, 75, 60])).toBe('C');
    // A cap to C still lowers a D-capable rank only downward.
    expect(
      grade100(
        { ranks: S6_RANKS, caps: [] },
        [{ id: 'x', weight: 100, share: 40, value: '' }],
        [{ reason: 'r', rank: 'C' }],
      ).overall,
    ).toBe('D');
  });

  test('a clean record: 100 points, S, 100,000 shown; each branch 2,500 beside it', () => {
    const r = newS6Record();
    const g = stage6Grade(r, CLEAN);
    expect(g.points).toBe(100);
    expect(g.overall).toBe('S');
    expect(g.score).toBe(100000);
    expect(g.bonus).toBe(0);
    expect(stage6Grade(r, { ...CLEAN, branches: 2 }).bonus).toBe(5000);
    expect(stage6Grade(r, { ...CLEAN, branches: 1 }).overall).toBe('S');
    expect(stage6Grade(r, { ...CLEAN, branches: 2 }).points).toBe(100);
  });

  test('infrastructure: 6 / 4 / 2 per asset, exactly', () => {
    expect(infrastructurePoints(ledgerOf([0, 0, 0, 0, 0]))).toBe(30);
    expect(infrastructurePoints(ledgerOf([1, 0, 0, 0, 0]))).toBe(28);
    expect(infrastructurePoints(ledgerOf([2, 2, 2, 2, 2]))).toBe(10);
    expect(infrastructurePoints(ledgerOf([3, 1, 0, 2, 1]))).toBe(2 + 4 + 6 + 2 + 4);
    const g = stage6Grade({ ...newS6Record(), ledger: ledgerOf([1, 1, 1, 1, 1]) }, CLEAN);
    expect(g.lines.find((x) => x.id === 'infrastructure')!.points).toBe(20);
  });

  test('Cheat-Assisted and Party Changed runs have no grade and no bonus; Continued is ranked', () => {
    const r = newS6Record();
    for (const k of ['cheat', 'partyChanged'] as const) {
      const g = stage6Grade(r, { ...CLEAN, branches: 2, [k]: true });
      expect(g.overall, k).toBe(NO_RANK);
      expect(g.bonus, k).toBe(0);
    }
    // Guo 2026-12-23 (M36e): a continued run is ranked, as on every other stage.
    const c = stage6Grade(r, { ...CLEAN, branches: 2, continued: true });
    expect(c.overall).not.toBe(NO_RANK);
    expect(c.bonus).toBe(5000);
  });

  test('the outcome enumeration: every reachable record grades in bounds, ranks S to D, inserts by record', () => {
    let count = 0;
    const seen = new Set<string>();
    const low: S6Measures = { ...CLEAN, combat: 40, response: 40, discipline: 40, resilience: 40 };
    for (const { r, n } of records()) {
      count += 1;
      for (const m of [CLEAN, low]) {
        const g = stage6Grade(r, m);
        const points = g.lines.reduce((s, x) => s + x.points, 0);
        expect(g.points).toBe(points);
        expect(g.points).toBeGreaterThanOrEqual(0);
        expect(g.points).toBeLessThanOrEqual(100);
        expect(g.overall).toBe(rankFor(g.points, S6_RANKS));
        expect(g.score).toBe(g.points * 1000);
        seen.add(g.overall);
        const infra = g.lines.find((x) => x.id === 'infrastructure')!.points;
        expect(infra).toBe(n.reduce((s, k) => s + [6, 4, 2, 2][k]!, 0));
      }
      // The pressure count never enters the grade.
      if (r.pressure.count === 0) {
        const other = { ...r, pressure: { ...r.pressure, count: 3 } };
        expect(stage6Grade(other, CLEAN).points).toBe(stage6Grade(r, CLEAN).points);
      }
      const ins = stage6Inserts(r.ledger);
      const assets = ins.filter((i) => ['i01', 'i02', 'i03', 'i04', 'i05'].includes(i));
      expect(assets.length).toBe(Math.min(MAX_ASSET_INSERTS, n.filter((k) => k < 2).length));
      expect(ins.includes('i06')).toBe(r.ledger.optional[0] === 1);
      expect(ins.includes('i07')).toBe(r.ledger.optional[1] === 1);
      expect(ins.includes('i08')).toBe(n.some((k) => k > 0));
      expect(ins.filter((i) => i === 'i08').length).toBeLessThanOrEqual(1);
    }
    expect(count).toBe(1024 * 4 * 4 * 8 * 4);
    expect([...seen].sort()).toEqual(['A', 'B', 'C', 'D', 'S']);
  }, 120_000);

  test('a damaged cargo group and a load recovered after combat lower only their categories', () => {
    const r = newS6Record();
    r.cargo[0]!.state = CargoState.Damaged;
    r.loads[2]!.state = LoadState.RecoveredAfterCombat;
    const g = stage6Grade(r, CLEAN);
    const by = (id: string) => g.lines.find((x) => x.id === id)!.points;
    expect(by('combat')).toBe(35);
    expect(by('infrastructure')).toBe(30);
    expect(by('resilience')).toBe(10);
    expect(by('discipline')).toBe(8);
    expect(by('response')).toBeLessThan(15);
  });

  test('inserts: in asset order, at most four, then I06, I07, I08 once', () => {
    expect(stage6Inserts(newS6Ledger())).toEqual(['i01', 'i02', 'i03', 'i04']);
    const all = { ...ledgerOf([1, 0, 2, 0, 0]), optional: [1, 1] };
    expect(stage6Inserts(all)).toEqual(['i01', 'i02', 'i04', 'i05', 'i06', 'i07', 'i08']);
    expect(stage6Inserts({ ...ledgerOf([2, 2, 2, 2, 2]), optional: [2, 2] })).toEqual(['i08']);
  });
});

describe('M36a the run record', () => {
  test('pack and unpack round trip, every field at its edge', () => {
    let n = 0;
    for (const { r } of records()) {
      if ((n += 1) % 211 !== 0) continue;
      expect(unpackS6Record(packS6Record(r))).toEqual(r);
    }
    const edge = newS6Record();
    edge.ledger = { ...ledgerOf([3, 3, 3, 3, 3]), optional: [2, 2] };
    edge.cargo = edge.cargo.map(() => ({
      state: 1,
      position: true,
      breached: true,
      cause: 255,
      interruptions: 255,
    }));
    edge.loads = edge.loads.map(() => ({ state: 4, history: [0, 1, 2, 1, 2, 1, 2, 1, 4] }));
    edge.pressure = {
      count: 3,
      gates: [2, 1, 2],
      actions: [1, 2, 3],
      sealed: true,
      yardDenied: true,
    };
    edge.robot = edge.robot.map(() => ({
      state: RobotState.RetryAvailable,
      disrupted: true,
      effect: true,
    }));
    expect(unpackS6Record(packS6Record(edge))).toEqual(edge);
    expect(unpackS6Record(newRunStage6())).toEqual(newS6Record());
  });

  test('the record is hashed only when present; a continue never improves it', () => {
    const w = createWorld(7, { stage: 'reedwater', heroes: ['mountain'] });
    expect(w.run!.journey!.s6).toBeUndefined();
    expect(newJourney().s6).toBeUndefined();
    const plain = hashWorld(w);
    w.run!.journey!.s6 = newRunStage6();
    const fresh = hashWorld(w);
    expect(fresh).not.toBe(plain);
    w.run!.journey!.s6.pressure = 1;
    expect(hashWorld(w)).not.toBe(fresh);
    delete w.run!.journey!.s6;
    expect(hashWorld(w)).toBe(plain);
    const back = newRunStage6();
    const now = packS6Record({ ...newS6Record(), ledger: ledgerOf([1, 0, 0, 0, 2]) });
    expect(mergeRunStage6(back, now)).toEqual(now);
    const copy = copyRunStage6(now);
    copy.assets[0] = 0;
    expect(now.assets[0]).not.toBe(0);
  });
});
