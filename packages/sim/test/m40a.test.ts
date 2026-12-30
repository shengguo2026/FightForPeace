import { describe, expect, test } from 'vitest';
import {
  NO_RANK,
  PK_ANSWERS,
  PK_BRANCHES,
  PK_COHORTS,
  PK_CUSTODY,
  PK_DATA,
  PK_GATES,
  PK_LEADERS,
  PK_LINKS,
  PK_PROPERTY,
  PK_ROBOT,
  PK_SEALS,
  PK_TOKENS,
  PK_WEARABLES,
  PkCohortState,
  PkCondition,
  PkRobotState,
  STAGES,
  applyPk,
  newPkRecord,
  peaceAchievements,
  peaceCaps,
  peaceGrade,
  peaceHubOutcome,
  peaceInserts,
  pkArchiveCondition,
  pkBranchDone,
  pkCohortCondition,
  pkFacts,
  pkRouteState,
  type PkEvent,
  type PkMeasures,
  type PkRecord,
} from '../src/index';
import { PROGRESSION } from '../src/combat/roster';

/**
 * M40a Stage 8 frame (plan docs/superpowers/plans/2026-12-29-m40a-stage8-frame.md, decisions 1
 * to 4; builder review 34 checks 2–11, readings a to c): the planned stage file, every ladder of
 * the Intervention record changed through `applyPk` only, and the 100-point grade over every
 * reachable fact set.
 */

type Step = [PkEvent, string];
function play(steps: readonly Step[], from: PkRecord = newPkRecord()): PkRecord {
  let r = from;
  for (const [e, src] of steps) {
    const x = applyPk(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const refusal = (r: PkRecord, e: PkEvent, src: string) => {
  const x = applyPk(r, e, src);
  return x.ok ? 'ok' : x.reason;
};

/** A cohort taken to Council Safe after `actions` completed hostile actions. */
const safeCohort = (cohort: number, actions = 0): Step[] => [
  [{ kind: 'routes-open', cohort }, 'hero'],
  ...Array.from({ length: actions }, (_, action): Step => [
    { kind: 'cohort-action', cohort, action },
    cohort === 0 ? 'sysjammer' : 'batonint',
  ]),
  [{ kind: 'evacuate', cohort }, 'canon'],
  [{ kind: 'council-safe', cohort }, 'canon'],
];
const spend = (token: number): Step => [
  { kind: 'token-spend', token },
  token === 2 ? 'damon' : 'sysjammer',
];
const branch = (b: number): Step[] =>
  Array.from({ length: 1 + PK_DATA.branches[b]!.steps.length }, (): Step => [
    { kind: 'branch-step', branch: b },
    'hero',
  ]);
const captureAll: Step[] = [0, 1, 2].map((leader) => [{ kind: 'capture', leader }, 'hero']);

interface Clear {
  actions?: number[];
  tokens?: number[];
  repeats?: number;
  entries?: number[];
  sealed?: boolean;
  property?: number[];
  custody?: number;
  fled?: number;
  branches?: number[];
  answers?: number;
}
/** A valid clear with the given facts. */
function clear(o: Clear = {}): PkRecord {
  const steps: Step[] = [
    ...[0, 1].flatMap((c) => safeCohort(c, o.actions?.[c] ?? 0)),
    ...(o.tokens ?? []).map(spend),
    ...Array.from({ length: o.repeats ?? 0 }, () => spend(o.tokens![0]!)),
    ...(o.entries ?? []).map((entry): Step => [
      { kind: 'custody-entry', entry },
      PK_DATA.custody[entry]!.source,
    ]),
    ...(o.sealed ? [[{ kind: 'suite-seal' }, 'damon'] as Step] : []),
    ...(o.property ?? []).flatMap((count, ledger) =>
      Array.from({ length: count }, (): Step => [{ kind: 'property', ledger }, 'hero']),
    ),
    ...Array.from({ length: o.custody ?? 0 }, (): Step => [{ kind: 'custody' }, 'hero']),
    ...Array.from({ length: o.fled ?? 0 }, (): Step => [{ kind: 'fled' }, 'canon']),
    ...(o.branches ?? []).flatMap(branch),
    ...Array.from({ length: o.answers ?? 0 }, (_, answer): Step => [
      { kind: 'answer', answer },
      'hero',
    ]),
    ...captureAll,
  ];
  return play(steps);
}
const M = (seconds: number, o: Partial<PkMeasures> = {}): PkMeasures => ({
  seconds,
  combat: 100,
  cheat: false,
  continued: false,
  partyChanged: false,
  ...o,
});

describe('M40a the planned stage (decision 1)', () => {
  test('stage8 has the four heroes and Kael and opens after Stage 7 (available since M40f)', () => {
    const s = STAGES.find((x) => x.id === 'stage8')!;
    expect(s.status).toBeUndefined();
    expect(s.beats).toHaveLength(15);
    expect(s.roster).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
    expect(s.grade!.categories.map((c) => [c.id, c.weight])).toEqual([
      ['civilian', 25],
      ['archive', 25],
      ['apprehension', 20],
      ['combat', 15],
      ['property', 10],
      ['efficiency', 5],
    ]);
    const c = PROGRESSION!.campaign.find((x) => x.id === 'stage8')!;
    expect(c.status).toBeUndefined();
    expect(c.opens).toBe('stage7');
    expect(c.content).toBe('story.stage8.fight-for-peace');
    expect(c.titleScreen.clip).toBe('cine.stage8.title-loop');
  });
});

describe('M40a the Intervention record (decision 2)', () => {
  test('data: seven links, two cohorts, three tokens, three custody entries, six allocations', () => {
    expect(PK_LINKS).toEqual(['staging', 'atrium', 'services', 'spine', 'yard', 'hub', 'command']);
    expect(PK_COHORTS).toEqual(['cohort.public', 'cohort.employee']);
    expect(PK_DATA.cohorts.map((c) => c.actions.length)).toEqual([3, 2]);
    expect(PK_TOKENS).toEqual([
      'archive.physical-record',
      'archive.backup-set',
      'archive.transmission-index',
    ]);
    expect(PK_CUSTODY).toEqual(['damon-key-transfer', 'han-record-1', 'han-record-2']);
    expect(PK_SEALS).toHaveLength(2);
    expect(PK_GATES).toEqual([
      'gate.close-the-departure-lane',
      'gate.disable-the-escort-relay',
      'gate.secure-the-transfer-bridge',
    ]);
    expect(PK_PROPERTY).toHaveLength(4);
    expect(PK_ROBOT).toEqual([
      'robot.stage8.atrium',
      'robot.stage8.corridor',
      'robot.stage8.spine',
      'robot.stage8.yard',
      'robot.stage8.command',
      'robot.stage8.rhea',
    ]);
    expect(PK_DATA.robot.at(-1)!.effects).toEqual(['cover', 'relay']);
    expect(PK_BRANCHES).toEqual([
      'branch.stage8.care-must-continue',
      'branch.stage8.accounts-for-every-victim',
    ]);
    expect(PK_LEADERS).toEqual(['damon', 'rhea', 'han']);
    expect(PK_WEARABLES).toEqual(['command-bracer', 'shoulder-deflector', 'leg-stabilizer']);
    expect(PK_ANSWERS).toEqual(['cross-axis-palm', 'directive-arc', 'final-vector-strike']);
  });

  test('authority: an unlisted source is refused for every change', () => {
    const r = newPkRecord();
    for (const [kind, list] of Object.entries(PK_DATA.authority)) {
      expect(list.length, kind).toBeGreaterThan(0);
      expect(refusal(r, { kind, cohort: 0, action: 0 } as unknown as PkEvent, 'silas')).toBe(
        'source',
      );
    }
    // Ordinary hostiles never move a cohort to safety; heroes never complete a hostile action.
    expect(refusal(r, { kind: 'council-safe', cohort: 0 }, 'hero')).toBe('source');
    expect(refusal(r, { kind: 'cohort-action', cohort: 0, action: 0 }, 'hero')).toBe('source');
  });

  test('cohorts: lifecycle in order, each action once, a third refused, Council Safe locks', () => {
    let r = newPkRecord();
    expect(refusal(r, { kind: 'evacuate', cohort: 0 }, 'hero')).toBe('cohort-state');
    r = play([[{ kind: 'routes-open', cohort: 0 }, 'hero']], r);
    expect(r.cohorts[0]!.state).toBe(PkCohortState.RoutesOpen);
    // The public cohort: three pylons, each once; the first Delayed, the second Emergency Assisted.
    const pylon = (action: number): PkEvent => ({ kind: 'cohort-action', cohort: 0, action });
    r = play([[pylon(1), 'sysjammer']], r);
    expect(pkCohortCondition(r.cohorts[0]!)).toBe(PkCondition.Delayed);
    expect(refusal(r, pylon(1), 'formguard')).toBe('action-done');
    r = play([[pylon(2), 'formguard']], r);
    expect(pkCohortCondition(r.cohorts[0]!)).toBe(PkCondition.EmergencyAssisted);
    expect(refusal(r, pylon(0), 'sysjammer')).toBe('assisted');
    expect(refusal(r, pylon(3), 'sysjammer')).toBe('unknown');
    r = play(
      [
        [{ kind: 'evacuate', cohort: 0 }, 'hero'],
        [{ kind: 'council-safe', cohort: 0 }, 'canon'],
      ],
      r,
    );
    expect(r.cohorts[0]!.state).toBe(PkCohortState.CouncilSafe);
    expect(refusal(r, pylon(0), 'sysjammer')).toBe('safe');
    expect(refusal(r, { kind: 'routes-open', cohort: 0 }, 'hero')).toBe('safe');
    // The employee cohort: Isolation Lock and Emergency Re-seal, either Delayed, both Assisted.
    const act = (action: number): PkEvent => ({ kind: 'cohort-action', cohort: 1, action });
    for (const first of [0, 1]) {
      let e = play([[act(first), 'batonint']]);
      expect(pkCohortCondition(e.cohorts[1]!)).toBe(PkCondition.Delayed);
      e = play([[act(1 - first), 'formguard']], e);
      expect(pkCohortCondition(e.cohorts[1]!)).toBe(PkCondition.EmergencyAssisted);
      expect(refusal(e, act(2), 'batonint')).toBe('unknown');
    }
  });

  test('archive: each token once, a repeat is an efficiency incident, a third token is refused', () => {
    let r = play([spend(0)]);
    expect(pkArchiveCondition(r)).toBe(1);
    r = play([spend(0)], r);
    expect(r.repeats).toBe(1);
    expect(pkArchiveCondition(r)).toBe(1);
    r = play([spend(2)], r);
    expect(pkArchiveCondition(r)).toBe(2);
    // Reading b: the special recovery. Nothing changes; the arena restores the boundary.
    const third = applyPk(r, { kind: 'token-spend', token: 1 }, 'sysjammer');
    expect(third).toEqual({ ok: false, reason: 'special-recovery' });
    // Repeats against spent tokens still count (efficiency only), the condition stays.
    r = play([spend(2)], r);
    expect(r.repeats).toBe(2);
    expect(pkArchiveCondition(r)).toBe(2);
    // Damon can affect only the Transmission Index; the Physical Record has its own roles.
    const fresh = newPkRecord();
    expect(refusal(fresh, { kind: 'token-spend', token: 0 }, 'damon')).toBe('source');
    expect(refusal(fresh, { kind: 'token-spend', token: 1 }, 'damon')).toBe('source');
    expect(refusal(fresh, { kind: 'token-spend', token: 1 }, 'formguard')).toBe('source');
    expect(refusal(fresh, { kind: 'token-spend', token: 2 }, 'damon')).toBe('ok');
  });

  test('custody: each entry once by its own leader; the suite sealing once; leaders in order', () => {
    let r = newPkRecord();
    const entry = (e: number): PkEvent => ({ kind: 'custody-entry', entry: e });
    expect(refusal(r, entry(0), 'han')).toBe('source');
    expect(refusal(r, entry(1), 'damon')).toBe('source');
    r = play(
      [
        [entry(0), 'damon'],
        [entry(1), 'han'],
      ],
      r,
    );
    expect(refusal(r, entry(1), 'han')).toBe('entry-done');
    r = play([[{ kind: 'suite-seal' }, 'damon']], r);
    expect(refusal(r, { kind: 'suite-seal' }, 'damon')).toBe('sealed');
    // Damon, then Rhea, then Han; each once.
    const cap = (leader: number): PkEvent => ({ kind: 'capture', leader });
    expect(refusal(r, cap(1), 'hero')).toBe('order');
    expect(refusal(r, cap(2), 'hero')).toBe('order');
    r = play([[cap(0), 'hero']], r);
    expect(refusal(r, cap(0), 'hero')).toBe('captured');
    expect(refusal(r, cap(2), 'canon')).toBe('order');
    r = play(
      [
        [cap(1), 'hero'],
        [cap(2), 'canon'],
      ],
      r,
    );
    expect(r.captured).toEqual([true, true, true]);
  });

  test('Yard and Hub: each seal once, locked after the first gate; the §9 table', () => {
    const seal = (s: number): Step => [{ kind: 'seal', seal: s }, 'cmdanchor'];
    const gate = (g: number): Step => [{ kind: 'gate', gate: g }, 'hero'];
    let r = play([seal(0)]);
    expect(refusal(r, seal(0)[0], 'formguard')).toBe('seal-done');
    r = play([gate(0)], r);
    expect(refusal(r, seal(1)[0], 'formguard')).toBe('route-locked');
    expect(refusal(r, gate(0)[0], 'hero')).toBe('gate');
    // Every inherited Yard state with 0 to 3 gate successes.
    const want: Record<string, string> = {
      '0:0': 'none-',
      '0:1': 'none-',
      '0:2': 'none-',
      '0:3': 'none-',
      '1:0': 'active-',
      '1:1': 'active-',
      '1:2': 'neutral-',
      '1:3': 'none-',
      '2:0': 'active-barrier',
      '2:1': 'active-barrier',
      '2:2': 'neutral-',
      '2:3': 'none-',
    };
    for (let route = 0; route <= 2; route += 1)
      for (let won = 0; won <= 3; won += 1) {
        const x = play([
          ...Array.from({ length: route }, (_, i) => seal(i)),
          ...Array.from({ length: won }, (_, i) => gate(i)),
        ]);
        expect(pkRouteState(x)).toBe(route);
        const o = peaceHubOutcome(x);
        expect(`${o.escort}-${o.barrier ? 'barrier' : ''}`, `${route}:${won}`).toBe(
          want[`${route}:${won}`],
        );
        // The Hub never leaves more than the Yard did (§9: it can only improve).
        const yard = peaceHubOutcome(play(Array.from({ length: route }, (_, i) => seal(i))));
        const rank = (e: string) => ['none', 'neutral', 'active'].indexOf(e);
        expect(rank(o.escort)).toBeLessThanOrEqual(rank(yard.escort));
        expect(o.barrier && !yard.barrier).toBe(false);
      }
  });

  test('Wenshou: one retry, consumed by the second disruption, by use or by suppression', () => {
    const req = (robot: number, effect: 'cover' | 'interference' | 'guidance' | 'relay'): Step => [
      { kind: 'robot-request', robot, effect },
      'hero',
    ];
    let r = play([req(0, 'guidance'), [{ kind: 'robot-disrupt', robot: 0 }, 'sysjammer']]);
    expect(r.robot[0]!.state).toBe(PkRobotState.Retracted);
    r = play([req(0, 'relay'), [{ kind: 'robot-disrupt', robot: 0 }, 'formguard']], r);
    expect(r.robot[0]!.state).toBe(PkRobotState.Consumed);
    expect(refusal(r, req(0, 'cover')[0], 'hero')).toBe('robot-state');
    r = play([req(1, 'interference'), [{ kind: 'robot-activate', robot: 1 }, 'canon']], r);
    r = play([[{ kind: 'robot-suppress', robot: 1 }, 'sysjammer']], r);
    expect(r.robot[1]).toMatchObject({ state: PkRobotState.Consumed, suppressed: true });
    // Rhea permits Cover and Relay only; she has her own warned suppression.
    const rhea = PK_ROBOT.length - 1;
    expect(refusal(r, req(rhea, 'interference')[0], 'hero')).toBe('not-applicable');
    expect(refusal(r, req(rhea, 'guidance')[0], 'hero')).toBe('not-applicable');
    r = play([req(rhea, 'relay'), [{ kind: 'robot-activate', robot: rhea }, 'canon']], r);
    expect(refusal(r, { kind: 'robot-suppress', robot: rhea }, 'sysjammer')).toBe('ok');
    r = play([[{ kind: 'robot-suppress', robot: rhea }, 'rhea']], r);
    expect(r.robot[rhea]!.suppressed).toBe(true);
    // Every other allocation is untouched (unused allocation does not carry, §11).
    expect(r.robot.slice(2, rhea).every((a) => a.state === PkRobotState.Available)).toBe(true);
  });

  test('branches: accepted then each step to Rejoined; skipped only before the first step; final', () => {
    for (let b = 0; b < PK_BRANCHES.length; b += 1) {
      const done = play(branch(b));
      expect(pkBranchDone(done, b)).toBe(true);
      expect(refusal(done, { kind: 'branch-step', branch: b }, 'hero')).toBe('branch-done');
      expect(refusal(done, { kind: 'branch-skip', branch: b }, 'hero')).toBe('branch-done');
      const accepted = play([[{ kind: 'branch-step', branch: b }, 'hero']]);
      expect(refusal(accepted, { kind: 'branch-skip', branch: b }, 'hero')).toBe('ok');
      const started = play(branch(b).slice(0, 2));
      expect(refusal(started, { kind: 'branch-skip', branch: b }, 'hero')).toBe('branch-skip');
    }
  });

  test('Rhea: wearables, baton, answers and disarm once each, none after her capture', () => {
    let r = play([
      [{ kind: 'wearable-break', wearable: 1 }, 'hero'],
      [{ kind: 'answer', answer: 0 }, 'hero'],
      [{ kind: 'disarm' }, 'rhea'],
      [{ kind: 'baton-removed' }, 'canon'],
    ]);
    expect(refusal(r, { kind: 'wearable-break', wearable: 1 }, 'hero')).toBe('done');
    expect(refusal(r, { kind: 'answer', answer: 0 }, 'hero')).toBe('done');
    expect(refusal(r, { kind: 'disarm' }, 'rhea')).toBe('done');
    expect(refusal(r, { kind: 'baton-removed' }, 'canon')).toBe('done');
    expect(refusal(r, { kind: 'answer', answer: 3 }, 'hero')).toBe('unknown');
    r = play(captureAll.slice(0, 2), r);
    expect(refusal(r, { kind: 'answer', answer: 1 }, 'hero')).toBe('captured');
    expect(refusal(r, { kind: 'wearable-break', wearable: 0 }, 'hero')).toBe('captured');
  });
});

describe('M40a the Stage 8 grade (decision 3)', () => {
  test('a perfect run: 100 points, S; both branches add 10 leaderboard points', () => {
    const r = clear({ custody: 10, branches: [0, 1] });
    const out = peaceGrade(r, M(2900));
    expect(out.points).toBe(100);
    expect(out.overall).toBe('S');
    expect(out.branchPoints).toBe(10);
    expect(out.leaderboard).toBe(110);
  });

  test('no grade: cheats, a party change, an invalid clear; a continued run is ranked', () => {
    const r = clear();
    expect(peaceGrade(r, M(2900, { cheat: true })).overall).toBe(NO_RANK);
    expect(peaceGrade(r, M(2900, { partyChanged: true })).overall).toBe(NO_RANK);
    expect(peaceGrade(r, M(2900, { continued: true })).overall).toBe('S');
    // Han not in custody; a cohort not Council Safe.
    const noHan = play([...[0, 1].flatMap((c) => safeCohort(c)), ...captureAll.slice(0, 2)]);
    expect(pkFacts(noHan).valid).toBe(false);
    expect(peaceGrade(noHan, M(2900)).overall).toBe(NO_RANK);
    expect(peaceGrade(noHan, M(2900)).leaderboard).toBe(0);
    const unsafe = play([...safeCohort(0), ...captureAll]);
    expect(peaceGrade(unsafe, M(2900)).overall).toBe(NO_RANK);
  });

  test('every reachable fact set: points add up, ranks follow the thresholds, caps and the S rule apply', () => {
    const rankOf = (p: number) => (p >= 90 ? 'S' : p >= 75 ? 'A' : p >= 60 ? 'B' : 'C');
    const order = ['C', 'B', 'A', 'S'];
    const low = (a: string, b: string) => (order.indexOf(a) < order.indexOf(b) ? a : b);
    const seen = new Set<string>();
    let n = 0;
    // Each cohort 0–2 actions, 0–2 tokens, 0–3 custody entries, each property ledger Protected,
    // Disturbed or Damaged (0, 1 or 3 incidents), fled 0–4, repeats and sealing, four time bands.
    for (let a = 0; a < 9; a += 1)
      for (let t = 0; t < 3; t += 1)
        for (let c = 0; c < 4; c += 1)
          for (let p = 0; p < 81; p += 1) {
            const actions = [a % 3, Math.trunc(a / 3)];
            const bands = [p % 3, Math.trunc(p / 3) % 3, Math.trunc(p / 9) % 3, Math.trunc(p / 27)];
            const fled = (a + p) % 5;
            const repeats = t > 0 ? (p + c) % 3 : 0;
            const sealed = (a + t + c) % 2 === 1;
            const seconds = [2900, 3300, 3900, 4500][(a + c + p) % 4]!;
            const combat = (p * 7 + a) % 101;
            const branches = (a + p) % 4 === 0 ? [0, 1] : (a + p) % 4 === 1 ? [1] : [];
            const r = clear({
              actions,
              tokens: [0, 2].slice(0, t),
              repeats,
              entries: [0, 1, 2].slice(0, c),
              sealed,
              property: bands.map((b) => [0, 1, 3][b]!),
              custody: 9,
              fled,
              branches,
            });
            const out = peaceGrade(r, M(seconds, { combat }));
            n += 1;
            // Points by hand (§27.7).
            const ci =
              actions.reduce((s, x) => s + [12, 8, 4][x]!, 0) +
              (actions.every((x) => x === 0) ? 1 : 0);
            const ar = [25, 17, 9][t]!;
            const ap = Math.max(14, 20 - 2 * c);
            const co = Math.max(0, 8 - 2 * fled) + Math.trunc((7 * combat) / 100);
            const pr = Math.trunc((10 * bands.reduce((s, b) => s + [100, 50, 0][b]!, 0)) / 4 / 100);
            const tp = seconds <= 3000 ? 5 : seconds <= 3480 ? 3 : seconds <= 4080 ? 2 : 1;
            const ef = Math.max(0, tp - repeats - (sealed ? 1 : 0));
            const lines = Object.fromEntries(out.lines.map((l) => [l.id, l.points]));
            expect(lines).toEqual({
              civilian: ci,
              archive: ar,
              apprehension: ap,
              combat: co,
              property: pr,
              efficiency: ef,
            });
            expect(out.points).toBe(ci + ar + ap + co + pr + ef);
            // The caps and the S rule.
            const delayed = actions.filter((x) => x > 0).length;
            const assisted = actions.filter((x) => x === 2).length;
            const damaged = bands.filter((b) => b === 2).length;
            let want = rankOf(out.points);
            if (delayed >= 1 || t >= 1 || damaged >= 1 || c >= 1) want = low(want, 'A');
            if (assisted >= 1 || t >= 2 || damaged >= 2) want = low(want, 'B');
            expect(out.overall, JSON.stringify({ actions, t, c, bands })).toBe(want);
            expect(out.branchPoints).toBe(branches.length * 5);
            expect(out.leaderboard).toBe(out.points + branches.length * 5);
            // Inserts follow the record.
            const ins = peaceInserts(r);
            expect(ins.includes('i01')).toBe(delayed === 0);
            expect(ins.includes('i02')).toBe(delayed > 0);
            expect(ins.includes('i03')).toBe(t === 0);
            expect(ins.includes('i04')).toBe(t > 0);
            expect(ins.includes('i05')).toBe(branches.includes(0));
            expect(ins.includes('i06')).toBe(branches.includes(1));
            expect(ins.includes('i07')).toBe(bands.every((b) => b === 0));
            // The record's achievements.
            const ach = peaceAchievements(r);
            expect(ach.includes('everyone-returns-safely')).toBe(delayed === 0);
            expect(ach.includes('the-full-account')).toBe(t === 0);
            expect(ach.includes('peace-without-ruin')).toBe(bands.every((b) => b === 0));
            expect(ach.includes('no-one-left-unrecorded')).toBe(branches.length === 2);
            expect(ach.includes('every-vector-answered')).toBe(false);
            seen.add(out.overall);
          }
    expect(n).toBe(9 * 3 * 4 * 81);
    expect([...seen].sort()).toEqual(['A', 'B', 'C', 'S']);
  });

  test('caps name their cause, lowest first; clean custody is the S rule only', () => {
    const r = clear({ actions: [2, 1], tokens: [0], entries: [0], property: [3, 0, 0, 0] });
    expect(peaceCaps(pkFacts(r)).map((c) => `${c.rank}:${c.reason}`)).toEqual([
      'B:stage8.assisted',
      'A:stage8.custody',
      'A:stage8.damaged',
      'A:stage8.delayed',
      'A:stage8.reconstructed',
    ]);
    // A custody entry costs 2 points and caps A, never B (§18: no separate rank cap).
    const one = peaceGrade(clear({ custody: 10, entries: [0, 1, 2] }), M(2900));
    expect(one.points).toBe(94);
    expect(one.overall).toBe('A');
  });

  test('Every Vector Answered needs all three answers and Rhea in custody in one attempt', () => {
    expect(peaceAchievements(clear({ answers: 3 }))).toContain('every-vector-answered');
    expect(peaceAchievements(clear({ answers: 2 }))).not.toContain('every-vector-answered');
    // A Phase 1 restart copies the pre-attempt record back: the answers of the failed attempt go.
    const before = play([...[0, 1].flatMap((c) => safeCohort(c)), captureAll[0]!]);
    const failed = play(
      [
        [{ kind: 'answer', answer: 0 }, 'hero'],
        [{ kind: 'answer', answer: 1 }, 'hero'],
      ],
      before,
    );
    expect(failed.answers.filter(Boolean)).toHaveLength(2);
    const retry = play([[{ kind: 'answer', answer: 2 }, 'hero'], ...captureAll.slice(1)], before);
    expect(peaceAchievements(retry)).not.toContain('every-vector-answered');
    // An invalid record earns none.
    expect(peaceAchievements(before)).toEqual([]);
  });
});
