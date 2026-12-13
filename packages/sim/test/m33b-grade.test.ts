import { describe, expect, test } from 'vitest';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase } from '../src/world/types';
import { createWorld } from '../src/world/world';
import { GateState, LedgerState, ZoneState } from '../src/shared/m33state';
import { collateralShare, ledgerCaps } from '../src/stage/reedwater';

/**
 * M33b plan decision 8: the 64 sets (each of the three assets Disabled or Used, each of the
 * three mandatory zones disrupted or not) against the Apprehension Grade's caps and causes,
 * then the boundary cases of collateral, the gate, combat, time, co-op and branches.
 */
const RW = STAGES.find((s) => s.id === 'reedwater')!;
const DECK = RW.beats.findIndex((b) => b.id === 'ferry-deck');
const ZONE_BEATS = ['market-evacuation', 'crane-yard-entry', 'loading-approach'].map((id) =>
  RW.beats.findIndex((b) => b.id === id),
);
const RANKS = ['C', 'B', 'A', 'S'];

/** A category's share (0–100) from its points and weight. */
function share(r: { grades: { id: string; points: number; weight: number }[] }, id: string) {
  const g = r.grades.find((x) => x.id === id)!;
  return Math.round((g.points * 100) / g.weight);
}

interface Setup {
  used: boolean[];
  disrupted: boolean[];
  incidents?: number;
  gate?: number;
  continues?: number;
  downs?: number;
  seconds?: number;
  heroes?: string[];
  difficulty?: string;
}

function results(s: Setup) {
  const heroes = s.heroes ?? ['mountain'];
  const w = createWorld(7, {
    stage: 'reedwater',
    difficulty: s.difficulty ?? 'medium',
    heroes,
    beat: DECK,
  });
  const run = w.run!;
  const rw = run.journey!.rw!;
  rw.ledger = s.used.map((u) => (u ? LedgerState.Consumed : LedgerState.Disabled));
  rw.zones = ZONE_BEATS.map((beat, i) => ({
    beat,
    zone: 0,
    state: ZoneState.Cleared,
    disrupted: s.disrupted[i] ? 1 : 0,
  }));
  rw.custody = 15;
  rw.gate = s.gate ?? GateState.Interrupted;
  rw.incidents = s.incidents ?? 0;
  rw.live = 0;
  run.continuesUsed = s.continues ?? 0;
  run.stats.downs = s.downs ?? 0;
  run.stats.frames = (s.seconds ?? 900) * 60;
  run.phase = RunPhase.Complete;
  return stageResults(w)!;
}

/** The cap rank the facts call for (null: none). */
function expectedCap(used: number, disrupted: number, incidents: number): string | null {
  let cap = 3;
  if (used >= 2 || disrupted >= 2 || incidents >= 1) cap = 2;
  if (used >= 3 || disrupted >= 3 || incidents >= 3) cap = 1;
  return cap === 3 ? null : RANKS[cap]!;
}

describe('the 64 asset and zone sets', () => {
  for (let set = 0; set < 64; set += 1) {
    const used = [0, 1, 2].map((i) => (set & (1 << i)) !== 0);
    const disrupted = [0, 1, 2].map((i) => (set & (8 << i)) !== 0);
    const nu = used.filter(Boolean).length;
    const nd = disrupted.filter(Boolean).length;
    test(`used ${nu} [${used.map(Number)}], disrupted ${nd} [${disrupted.map(Number)}]`, () => {
      const r = results({ used, disrupted });
      const l = r.journey!.reedwater!;
      expect(l.used).toBe(nu);
      expect(l.disabled).toBe(3 - nu);
      expect(l.disrupted).toBe(nd);
      // Every cause the facts call for, and no other.
      const want = [
        ...(nu >= 2 ? ['reedwater.two-used', 'reedwater.few-disabled'] : []),
        ...(nu >= 3 ? ['reedwater.three-used'] : []),
        ...(nd >= 2 ? ['reedwater.two-disrupted', 'reedwater.few-undisrupted'] : []),
        ...(nd >= 3 ? ['reedwater.three-disrupted'] : []),
      ].sort();
      expect([...l.causes].sort()).toEqual(want);
      // The rank never passes the lowest cap; the lowest cap is named first.
      const cap = expectedCap(nu, nd, 0);
      if (cap) {
        expect(RANKS.indexOf(r.overall)).toBeLessThanOrEqual(RANKS.indexOf(cap));
        expect(ledgerCaps(l, RW)[0]!.rank).toBe(cap);
      } else {
        expect(r.overall).toBe('S');
      }
      // Order independence: the same facts in any order give the same causes.
      const flipped = results({ used: [...used].reverse(), disrupted: [...disrupted].reverse() });
      expect(flipped.journey!.reedwater!.causes).toEqual(l.causes);
      expect(flipped.overall).toBe(r.overall);
    });
  }
});

describe('boundary cases', () => {
  const clean = { used: [false, false, false], disrupted: [false, false, false] };

  test('collateral: one cluster caps A, three (major damage) cap B', () => {
    expect([0, 1, 2, 3, 4].map(collateralShare)).toEqual([100, 75, 50, 0, 0]);
    expect(results({ ...clean, incidents: 0 }).overall).toBe('S');
    const one = results({ ...clean, incidents: 1 });
    expect(one.journey!.reedwater!.causes).toEqual(['reedwater.collateral']);
    expect(RANKS.indexOf(one.overall)).toBeLessThanOrEqual(2);
    const major = results({ ...clean, incidents: 3 });
    expect(major.journey!.reedwater!.causes[0]).toBe('reedwater.major-damage');
    expect(RANKS.indexOf(major.overall)).toBeLessThanOrEqual(1);
  });

  test('the gate: a success costs Apprehension points, never a cap', () => {
    const ok = results({ ...clean, gate: GateState.Interrupted });
    const done = results({ ...clean, gate: GateState.Success });
    // Ten points of the category (points are whole numbers of its weight of 45).
    const lost = share(ok, 'apprehension') - share(done, 'apprehension');
    expect(Math.abs(lost - 10)).toBeLessThanOrEqual(1);
    expect(done.journey!.reedwater!.causes).toEqual([]);
    expect(done.journey!.reedwater!.gate).toBe('success');
  });

  test('combat: continues and downs lower Mastery', () => {
    const m = (r: ReturnType<typeof results>) => share(r, 'mastery');
    expect(m(results(clean))).toBe(100);
    expect(m(results({ ...clean, downs: 2 }))).toBe(90);
    expect(m(results({ ...clean, continues: 1 }))).toBe(80);
  });

  test('time: the par bands of active time', () => {
    const t = (secs: number) => share(results({ ...clean, seconds: secs }), 'resources');
    // Bands 100 / 75 / 50 / 25 of a weight of 10 (whole points).
    const bands = [RW.timePar[0]!, RW.timePar[0]! + 1, RW.timePar[2]!, RW.timePar[2]! + 1].map(t);
    expect(bands[0]).toBe(100);
    expect(bands[1]!).toBeLessThan(bands[0]!);
    expect(bands[2]!).toBeLessThan(bands[1]!);
    expect(bands[3]!).toBeLessThan(bands[2]!);
  });

  test('solo and co-op, every difficulty: the same facts give the same caps', () => {
    for (const difficulty of ['easy', 'medium', 'hard', 'extreme', 'ultimate'])
      for (const heroes of [['river'], ['lin-lan', 'river']]) {
        const r = results({
          used: [true, true, false],
          disrupted: [false, false, false],
          heroes,
          difficulty,
        });
        expect(r.journey!.reedwater!.causes).toEqual([
          'reedwater.few-disabled',
          'reedwater.two-used',
        ]);
      }
  });

  test('branches add the leaderboard bonus, never rank', () => {
    const r = results(clean);
    expect(r.journey!.reedwater!.bonus).toBe(0);
    expect(r.overall).toBe('S');
  });
});
