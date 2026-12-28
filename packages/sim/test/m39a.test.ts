import { describe, expect, test } from 'vitest';
import {
  HIDDEN_LEDGER,
  HL_BRANCHES,
  HL_GATES,
  HL_GROUPS,
  HL_LEDGERS,
  HL_MANDATORY,
  HL_NODES,
  HL_PROPERTY,
  HL_ROBOT,
  HlCondition,
  HlGroupState,
  HlIntegrity,
  HlLedgerState,
  HlRobotState,
  NO_RANK,
  STAGES,
  applyHl,
  exchangeSetup,
  hiddenLedgerGrade,
  hlBranchDone,
  hlFacts,
  hiddenLedgerCaps,
  hiddenLedgerInserts,
  newHlRecord,
  type HlEvent,
  type HlMeasures,
  type HlRecord,
} from '../src/index';
import { PROGRESSION } from '../src/combat/roster';

/**
 * M39a Stage 7 frame (plan docs/superpowers/plans/2026-12-27-m39a-stage7-frame.md, decisions 1
 * to 4; builder review 32 checks 2–7, 10, 11, readings a to c): the planned stage file, every
 * ladder of the Hidden Ledger record changed through `applyHl` only, and the 100-point grade over
 * every reachable fact set.
 */

type Step = [HlEvent, string];
function play(steps: readonly Step[], from: HlRecord = newHlRecord()): HlRecord {
  let r = from;
  for (const [e, src] of steps) {
    const x = applyHl(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const refusal = (r: HlRecord, e: HlEvent, src: string) => {
  const x = applyHl(r, e, src);
  return x.ok ? 'ok' : x.reason;
};

/** A ledger taken from Unlocated to Secured, with `erasures` completed erasures on the way. */
const secureLedger = (ledger: number, erasures = 0): Step[] => [
  [{ kind: 'identify', ledger }, 'hero'],
  ...Array.from({ length: erasures }, (_, i): Step[] => [
    [{ kind: 'erasure-start', ledger }, i % 2 ? 'eraser' : 'suppressor'],
    [{ kind: 'erasure-complete', ledger }, i % 2 ? 'eraser' : 'suppressor'],
  ]).flat(),
  [{ kind: 'stabilize', ledger }, 'hero'],
  [{ kind: 'secure', ledger }, 'hero'],
];
/** A group taken to Council Safe with `actions` completed hostile route actions. */
const safeGroup = (group: number, actions = 0): Step[] => [
  [{ kind: 'route-authorize', group }, 'hero'],
  ...Array.from({ length: actions }, (): Step => [{ kind: 'route-action', group }, 'grabber']),
  [{ kind: 'transfer', group }, 'canon'],
  [{ kind: 'council-safe', group }, 'canon'],
];
const authenticate: Step = [{ kind: 'authenticate' }, 'canon'];
const capture: Step = [{ kind: 'capture' }, 'hero'];
const finishBranch = (branch: number): Step[] =>
  Array.from({ length: 1 + HIDDEN_LEDGER.branches[branch]!.steps.length }, (): Step => [
    { kind: 'branch-step', branch },
    'hero',
  ]);

/** A valid clear: every ledger and every mandatory group with the given ends, Silas captured. */
function clear(o: {
  erasures?: number[];
  actions?: number[];
  property?: number[];
  nodes?: number;
  purge?: number;
  branches?: number[];
  custody?: number;
  fled?: number;
}): HlRecord {
  const steps: Step[] = [
    ...HL_LEDGERS.flatMap((_, i) => secureLedger(i, o.erasures?.[i] ?? 0)),
    ...Array.from({ length: HL_MANDATORY }, (_, g) => safeGroup(g, o.actions?.[g] ?? 0)).flat(),
    ...(o.property ?? []).flatMap((n, ledger) =>
      Array.from({ length: n }, (): Step => [{ kind: 'property', ledger }, 'hero']),
    ),
    ...Array.from({ length: o.nodes ?? 0 }, (_, i): Step => [
      { kind: 'node-incident', node: i % 3 },
      'disabler',
    ]),
    authenticate,
    ...Array.from({ length: o.purge ?? 0 }, (): Step => [{ kind: 'purge-step' }, 'silas']),
    capture,
    ...(o.branches ?? []).flatMap(finishBranch),
    ...Array.from({ length: o.custody ?? 0 }, (): Step => [{ kind: 'custody' }, 'hero']),
    ...Array.from({ length: o.fled ?? 0 }, (): Step => [{ kind: 'fled' }, 'canon']),
  ];
  return play(steps);
}
const M = (seconds = 2000, extra: Partial<HlMeasures> = {}): HlMeasures => ({
  seconds,
  combat: 100,
  cheat: false,
  continued: false,
  partyChanged: false,
  ...extra,
});

describe('M39a the planned stage (decision 1)', () => {
  // M39e: the stage is built (its beats and the campaign entry are no longer planned).
  test('stage7 has the four heroes and Kael; it opens after Stage 6', () => {
    const s = STAGES.find((x) => x.id === 'stage7')!;
    expect(s.status).toBeUndefined();
    expect(s.beats.length).toBeGreaterThan(0);
    expect(s.roster).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
    const c = PROGRESSION!.campaign.find((x) => x.id === 'stage7')!;
    expect(c.status).toBeUndefined();
    expect(c.opens).toBe('stage6');
    expect(c.content).toBe('story.stage7.hidden-ledger');
    expect(c.titleScreen.clip).toBe('cine.stage7.title-loop');
  });
});

describe('M39a the Hidden Ledger record (decision 2)', () => {
  test('data: neutral ledger ids, three mandatory groups and the supplemental one, five allocations', () => {
    expect([...HL_LEDGERS]).toEqual(['ledger.acquisition', 'ledger.operations', 'ledger.strategy']);
    expect([...HL_GROUPS]).toEqual([
      'group.consultancy',
      'group.freight',
      'group.forum',
      'group.supplemental',
    ]);
    expect(HL_MANDATORY).toBe(3);
    expect([...HL_PROPERTY]).toEqual([
      'property.consultancy',
      'property.freight',
      'property.forum',
    ]);
    expect(HL_ROBOT).toEqual([
      'robot.stage7.acquisition',
      'robot.stage7.dispatch',
      'robot.stage7.index',
      'robot.stage7.hidden-ledger',
      'robot.stage7.silas',
    ]);
    expect(HL_GATES).toHaveLength(3);
    expect(HL_NODES).toEqual(['node.stage7.key-1', 'node.stage7.key-2', 'node.stage7.key-3']);
    expect(HL_BRANCHES).toEqual([
      'branch.stage7.voices-behind-the-door',
      'branch.stage7.routes-of-the-forgotten',
    ]);
  });

  test('authority: an unlisted source is refused for every change', () => {
    const r = newHlRecord();
    for (const kind of Object.keys(HIDDEN_LEDGER.authority)) {
      const e = { kind, ledger: 0, group: 0, node: 0, robot: 0, gate: 0, branch: 0 } as HlEvent;
      expect(refusal(r, e, 'nobody'), kind).toBe('source');
    }
    expect(refusal(r, { kind: 'identify', ledger: 0 }, 'suppressor')).toBe('source');
    expect(refusal(r, { kind: 'route-action', group: 0 }, 'hero')).toBe('source');
    expect(refusal(r, { kind: 'authenticate' }, 'hero')).toBe('source');
  });

  test('ledgers: the lifecycle, erasure back to its state, integrity down one step, never below Essential Core', () => {
    let r = play([[{ kind: 'identify', ledger: 0 }, 'hero']]);
    expect(refusal(r, { kind: 'secure', ledger: 0 }, 'hero')).toBe('ledger-state');
    expect(refusal(r, { kind: 'erasure-complete', ledger: 0 }, 'suppressor')).toBe('ledger-state');
    // Interrupted: back to Identified, nothing lost.
    r = play(
      [
        [{ kind: 'erasure-start', ledger: 0 }, 'suppressor'],
        [{ kind: 'erasure-interrupt', ledger: 0 }, 'hero'],
      ],
      r,
    );
    expect(r.ledgers[0]).toMatchObject({ state: HlLedgerState.Identified, integrity: 0 });
    // Completed while Stabilized: back to Stabilized, Reconstructed.
    r = play(
      [
        [{ kind: 'stabilize', ledger: 0 }, 'hero'],
        [{ kind: 'erasure-start', ledger: 0 }, 'eraser'],
      ],
      r,
    );
    expect(r.ledgers[0]!.state).toBe(HlLedgerState.UnderErasure);
    expect(refusal(r, { kind: 'secure', ledger: 0 }, 'hero')).toBe('ledger-state');
    r = play([[{ kind: 'erasure-complete', ledger: 0 }, 'eraser']], r);
    expect(r.ledgers[0]).toMatchObject({
      state: HlLedgerState.Stabilized,
      integrity: HlIntegrity.Reconstructed,
    });
    r = play(
      [
        [{ kind: 'erasure-start', ledger: 0 }, 'suppressor'],
        [{ kind: 'erasure-complete', ledger: 0 }, 'suppressor'],
        [{ kind: 'erasure-start', ledger: 0 }, 'suppressor'],
      ],
      r,
    );
    expect(r.ledgers[0]!.integrity).toBe(HlIntegrity.EssentialCore);
    // Reading b: the arena restores the checkpoint; the record refuses and keeps the core.
    expect(refusal(r, { kind: 'erasure-complete', ledger: 0 }, 'suppressor')).toBe('core');
    r = play(
      [
        [{ kind: 'erasure-interrupt', ledger: 0 }, 'hero'],
        [{ kind: 'secure', ledger: 0 }, 'hero'],
      ],
      r,
    );
    expect(r.ledgers[0]!.state).toBe(HlLedgerState.Secured);
    expect(refusal(r, { kind: 'erasure-start', ledger: 0 }, 'suppressor')).toBe('ledger-state');
  });

  test('authentication needs all three Secured; after it no node incident; Silas only after it', () => {
    let r = play([...secureLedger(0), ...secureLedger(1)]);
    expect(refusal(r, { kind: 'authenticate' }, 'canon')).toBe('not-secured');
    expect(refusal(r, { kind: 'capture' }, 'hero')).toBe('not-authenticated');
    expect(refusal(r, { kind: 'purge-step' }, 'silas')).toBe('not-authenticated');
    r = play(
      [[{ kind: 'node-incident', node: 2 }, 'cntrcpt'], ...secureLedger(2), authenticate],
      r,
    );
    expect(r.nodeIncidents).toBe(1);
    expect(r.ledgers.every((l) => l.state === HlLedgerState.Authenticated)).toBe(true);
    // A node incident never lowers integrity.
    expect(r.ledgers.every((l) => l.integrity === HlIntegrity.Preserved)).toBe(true);
    expect(refusal(r, { kind: 'authenticate' }, 'canon')).toBe('authenticated');
    expect(refusal(r, { kind: 'node-incident', node: 0 }, 'disabler')).toBe('authenticated');
    expect(refusal(r, { kind: 'node-incident', node: 3 }, 'disabler')).toBe('unknown');
  });

  test('witness groups: first and second actions, a third refused, Council Safe locks the condition', () => {
    let r = play([[{ kind: 'route-authorize', group: 1 }, 'hero']]);
    expect(refusal(r, { kind: 'council-safe', group: 1 }, 'canon')).toBe('group-state');
    r = play([[{ kind: 'route-action', group: 1 }, 'grabber']], r);
    expect(r.groups[1]!.actions).toBe(HlCondition.Disrupted);
    r = play([[{ kind: 'route-action', group: 1 }, 'grabber']], r);
    expect(r.groups[1]!.actions).toBe(HlCondition.EmergencyExtracted);
    expect(refusal(r, { kind: 'route-action', group: 1 }, 'grabber')).toBe('extracted');
    r = play(
      [
        [{ kind: 'transfer', group: 1 }, 'canon'],
        [{ kind: 'council-safe', group: 1 }, 'canon'],
      ],
      r,
    );
    expect(r.groups[1]!.state).toBe(HlGroupState.CouncilSafe);
    const safe = play(safeGroup(0));
    expect(refusal(safe, { kind: 'route-action', group: 0 }, 'grabber')).toBe('safe');
    expect(refusal(safe, { kind: 'transfer', group: 0 }, 'canon')).toBe('safe');
  });

  test('Wenshou: one retry after the first disruption, consumed by the second, by use or by suppression', () => {
    const req = (robot: number, effect: 'cover' | 'interference' | 'delay' = 'cover'): Step => [
      { kind: 'robot-request', robot, effect },
      'hero',
    ];
    let r = play([req(0), [{ kind: 'robot-disrupt', robot: 0 }, 'grabber']]);
    expect(r.robot[0]!.state).toBe(HlRobotState.Retracted);
    r = play([req(0, 'delay'), [{ kind: 'robot-disrupt', robot: 0 }, 'escort']], r);
    expect(r.robot[0]).toMatchObject({ state: HlRobotState.Consumed, disruptions: 2 });
    expect(refusal(r, { kind: 'robot-request', robot: 0, effect: 'cover' }, 'hero')).toBe(
      'robot-state',
    );
    r = play([req(1, 'interference'), [{ kind: 'robot-activate', robot: 1 }, 'canon']], r);
    expect(r.robot[1]!.state).toBe(HlRobotState.Active);
    // Disruption only during the approach; suppression only of an active effect.
    expect(refusal(r, { kind: 'robot-disrupt', robot: 1 }, 'grabber')).toBe('robot-state');
    expect(refusal(r, { kind: 'robot-suppress', robot: 2 }, 'disabler')).toBe('robot-state');
    r = play([[{ kind: 'robot-suppress', robot: 1 }, 'disabler']], r);
    expect(r.robot[1]).toMatchObject({ state: HlRobotState.Consumed, suppressed: true });
    expect(refusal(r, { kind: 'robot-suppress', robot: 2 }, 'grabber')).toBe('source');
    r = play(
      [
        req(2),
        [{ kind: 'robot-activate', robot: 2 }, 'canon'],
        [{ kind: 'robot-end', robot: 2 }, 'canon'],
      ],
      r,
    );
    expect(r.robot[2]).toMatchObject({ state: HlRobotState.Consumed, suppressed: false });
    // Spec §8: Reserve Delay is Not Applicable during Silas.
    const silas = HL_ROBOT.indexOf('robot.stage7.silas');
    expect(refusal(r, { kind: 'robot-request', robot: silas, effect: 'delay' }, 'hero')).toBe(
      'not-applicable',
    );
    r = play(
      [
        req(silas, 'interference'),
        [{ kind: 'robot-activate', robot: silas }, 'canon'],
        [{ kind: 'robot-suppress', robot: silas }, 'silas'],
      ],
      r,
    );
    expect(r.robot[silas]!.state).toBe(HlRobotState.Consumed);
  });

  test('Pressure Gates: each once; three deny the setup, two permit a barrier, else reinforced', () => {
    const gates = (n: number) =>
      play(Array.from({ length: n }, (_, gate): Step => [{ kind: 'gate', gate }, 'hero']));
    expect([0, 1, 2, 3].map((n) => exchangeSetup(gates(n)))).toEqual([
      'reinforced',
      'reinforced',
      'barrier',
      'denied',
    ]);
    expect(refusal(gates(1), { kind: 'gate', gate: 0 }, 'hero')).toBe('gate');
  });

  test('branches: accepted then each step to Rejoined; skipped only before the first step; final', () => {
    let r = play(finishBranch(0));
    expect(hlBranchDone(r, 0)).toBe(true);
    expect(refusal(r, { kind: 'branch-step', branch: 0 }, 'hero')).toBe('branch-done');
    expect(refusal(r, { kind: 'branch-skip', branch: 0 }, 'hero')).toBe('branch-done');
    r = play(
      [
        [{ kind: 'branch-step', branch: 1 }, 'hero'],
        [{ kind: 'branch-skip', branch: 1 }, 'hero'],
      ],
      r,
    );
    expect(hlBranchDone(r, 1)).toBe(false);
    expect(refusal(r, { kind: 'branch-step', branch: 1 }, 'hero')).toBe('branch-done');
    const two = play([
      [{ kind: 'branch-step', branch: 1 }, 'hero'],
      [{ kind: 'branch-step', branch: 1 }, 'canon'],
    ]);
    expect(refusal(two, { kind: 'branch-skip', branch: 1 }, 'hero')).toBe('branch-skip');
  });

  test('Silas: the purge steps in order and once each, none after his capture', () => {
    let r = play([...HL_LEDGERS.flatMap((_, i) => secureLedger(i)), authenticate]);
    r = play(
      Array.from({ length: 3 }, (): Step => [{ kind: 'purge-step' }, 'silas']),
      r,
    );
    expect(r.purge).toBe(3);
    expect(refusal(r, { kind: 'purge-step' }, 'silas')).toBe('purge-done');
    r = play([capture], r);
    expect(refusal(r, { kind: 'capture' }, 'hero')).toBe('captured');
    const early = play([...HL_LEDGERS.flatMap((_, i) => secureLedger(i)), authenticate, capture]);
    expect(refusal(early, { kind: 'purge-step' }, 'silas')).toBe('captured');
  });
});

describe('M39a the Stage 7 grade (decision 3)', () => {
  test('a perfect run: 100 points, S; both branches add 10 leaderboard points', () => {
    const r = clear({ custody: 6, branches: [0, 1] });
    const g = hiddenLedgerGrade(r, M(2000));
    expect(g.points).toBe(100);
    expect(g.overall).toBe('S');
    expect(g.capped).toBeNull();
    expect(g.branchPoints).toBe(10);
    expect(g.leaderboard).toBe(110);
    expect(g.lines.map((l) => [l.id, l.points])).toEqual([
      ['evidence', 35],
      ['witnesses', 25],
      ['combat', 20],
      ['property', 10],
      ['efficiency', 10],
    ]);
  });

  test('no grade: cheats, a party change, an invalid clear; a continued run is ranked', () => {
    const r = clear({});
    expect(hiddenLedgerGrade(r, M(2000, { cheat: true })).overall).toBe(NO_RANK);
    expect(hiddenLedgerGrade(r, M(2000, { partyChanged: true })).overall).toBe(NO_RANK);
    expect(hiddenLedgerGrade(r, M(2000, { continued: true })).overall).toBe('S');
    // Silas not in custody, a ledger not authenticated, a group not yet safe: invalid.
    const noSilas = play([
      ...HL_LEDGERS.flatMap((_, i) => secureLedger(i)),
      ...[0, 1, 2].flatMap((g) => safeGroup(g)),
      authenticate,
    ]);
    expect(hlFacts(noSilas).valid).toBe(false);
    expect(hiddenLedgerGrade(noSilas, M()).overall).toBe(NO_RANK);
    const noGroup = play([
      ...HL_LEDGERS.flatMap((_, i) => secureLedger(i)),
      ...safeGroup(0),
      ...safeGroup(1),
      authenticate,
      capture,
    ]);
    expect(hlFacts(noGroup).valid).toBe(false);
    expect(hiddenLedgerGrade(noGroup, M()).leaderboard).toBe(0);
    // The supplemental group is never required.
    expect(hlFacts(clear({})).valid).toBe(true);
  });

  test('every reachable fact set: points add up, ranks follow the thresholds, caps and the S rule apply', () => {
    const g = HIDDEN_LEDGER.grade;
    const rankOf = (p: number) => (p >= 90 ? 'S' : p >= 75 ? 'A' : p >= 60 ? 'B' : 'C');
    const order = ['C', 'B', 'A', 'S'];
    const low = (a: string, b: string) => (order.indexOf(a) < order.indexOf(b) ? a : b);
    let n = 0;
    const seen = new Set<string>();
    // Each ledger 0–2 erasures, each group 0–2 actions, property ledgers at 0, 1 or 3 incidents
    // (Protected, Disturbed, Damaged), node incidents 0–3, purge 0–3, times on each par band.
    for (let e = 0; e < 27; e += 1)
      for (let a = 0; a < 27; a += 1)
        for (let p = 0; p < 27; p += 1) {
          const erasures = [e % 3, Math.trunc(e / 3) % 3, Math.trunc(e / 9)];
          const actions = [a % 3, Math.trunc(a / 3) % 3, Math.trunc(a / 9)];
          const bands = [p % 3, Math.trunc(p / 3) % 3, Math.trunc(p / 9)];
          const nodes = (e + a + p) % 4;
          const purge = (e * 7 + a) % 4;
          const fled = p % 5;
          const seconds = [2000, 2800, 3200, 4000][(a + p) % 4]!;
          const r = clear({
            erasures,
            actions,
            property: bands.map((b) => [0, 1, 3][b]!),
            nodes,
            purge,
            custody: 8,
            fled,
            branches: (e + a) % 3 === 0 ? [0] : [],
          });
          const out = hiddenLedgerGrade(r, M(seconds, { combat: (p * 4) % 101 }));
          n += 1;
          // Points by hand.
          const ev =
            erasures.reduce((s, x) => s + g.ledger[x]!, 0) + Math.max(0, 3 - nodes) + g.custody;
          const wi =
            actions.reduce((s, x) => s + g.group[x]!, 0) + (actions.every((x) => x === 0) ? 1 : 0);
          const co = Math.max(0, 10 - 2 * fled) + Math.trunc((10 * ((p * 4) % 101)) / 100);
          const pr = Math.trunc((10 * bands.reduce((s, b) => s + [100, 50, 0][b]!, 0)) / 3 / 100);
          const tp = seconds <= 2460 ? 10 : seconds <= 3000 ? 7 : seconds <= 3360 ? 5 : 2;
          const ef = Math.max(0, tp - nodes);
          const lines = Object.fromEntries(out.lines.map((l) => [l.id, l.points]));
          expect(lines).toEqual({
            evidence: ev,
            witnesses: wi,
            combat: co,
            property: pr,
            efficiency: ef,
          });
          expect(out.points).toBe(ev + wi + co + pr + ef);
          // The caps and the S rule.
          const core = erasures.filter((x) => x === 2).length;
          const notPreserved = erasures.filter((x) => x > 0).length;
          const disrupted = actions.filter((x) => x > 0).length;
          const extracted = actions.filter((x) => x === 2).length;
          const damaged = bands.filter((b) => b === 2).length;
          let want = rankOf(out.points);
          if (core >= 1 || notPreserved >= 2 || disrupted >= 1 || damaged >= 1 || purge >= 2)
            want = low(want, 'A');
          if (core >= 2 || extracted >= 1 || damaged >= 2) want = low(want, 'B');
          expect(out.overall, JSON.stringify({ erasures, actions, bands, purge })).toBe(want);
          expect(out.branchPoints).toBe((e + a) % 3 === 0 ? 5 : 0);
          // Inserts follow the record.
          const ins = hiddenLedgerInserts(r);
          expect(ins.includes('i08')).toBe(purge > 0);
          expect(ins.includes('i01')).toBe(true);
          expect(ins.includes('i02')).toBe(notPreserved === 0);
          expect(ins.includes('i03')).toBe(notPreserved > 0);
          expect(ins.includes('i04')).toBe(disrupted === 0);
          expect(ins.includes('i05')).toBe(extracted > 0);
          expect(ins.includes('i06')).toBe((e + a) % 3 === 0);
          seen.add(out.overall);
        }
    expect(n).toBe(27 * 27 * 27);
    expect([...seen].sort()).toEqual(['A', 'B', 'C', 'S']);
  });

  test('caps name their cause, lowest first; the supplemental group never caps', () => {
    const r = clear({ erasures: [2, 2, 0], actions: [2, 0, 0], purge: 2 });
    expect(hiddenLedgerCaps(hlFacts(r)).map((c) => c.reason)).toEqual([
      'stage7.core-two',
      'stage7.extracted',
      'stage7.core',
      'stage7.disrupted',
      'stage7.not-preserved',
      'stage7.purge',
    ]);
    expect(hiddenLedgerGrade(r, M()).capped).toBe('stage7.core-two');
    const sup = play(
      [
        [{ kind: 'route-action', group: 3 }, 'grabber'],
        [{ kind: 'route-action', group: 3 }, 'grabber'],
      ],
      clear({ custody: 4 }),
    );
    expect(hiddenLedgerGrade(sup, M()).overall).toBe('S');
  });
});
