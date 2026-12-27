import { describe, expect, test } from 'vitest';
import {
  Evidence,
  GroupState,
  ItemCondition,
  MAX_ADVANCES,
  PropertyState,
  Sleeve,
  StationIncident,
  TABLET,
  VANISHING_SURVEY,
  VS_DECOYS,
  VS_FIELDS,
  VS_ITEMS,
  VS_LINKS,
  VsCustody,
  VsMark,
  applyVs,
  copyRunSurvey,
  decoyDesign,
  isExerciseDecoy,
  mergeRunSurvey,
  newRunSurvey,
  newVsRecord,
  packVsRecord,
  surveyCaps,
  surveyGrade,
  surveyInserts,
  trayFields,
  unpackVsRecord,
  vsFacts,
  type VsEvent,
  type VsMeasures,
  type VsRecord,
} from '../src/objectives/vsledger';
import { NO_RANK } from '../src/objectives/grade';
import { RULES_VERSION } from '../src/replay';
import { createWorld, hashWorld } from '../src/world/world';
import { newJourney } from '../src/stage/run';

/**
 * M37a (plan docs/superpowers/plans/2026-12-23-m37a-vanishing-survey-frame.md, decisions 1–3 and
 * 7; review 28 checks 3, 4, 7, 8, 11–13): the manifest proof, every record ladder refuses every
 * illegal step and every unlisted source, the advance rule (two at most, the Terminal Recovery
 * Bay, no Station exit), condition only by its two causes, the sleeve, the grade and its caps
 * for every reachable fact set, and the record encoded only when present (every golden replay
 * keeps its hash; only the rules tag moved to m37a).
 */

const A = VS_ITEMS.indexOf('case.sensor-a');
const B = VS_ITEMS.indexOf('case.sensor-b');
const C = VS_ITEMS.indexOf('case.sensor-c');
const H = VS_ITEMS.indexOf('case.hazard-archive');
const CARRIABLE = [A, B, C, H];

type Step = [VsEvent, string];

function run(steps: readonly Step[], from: VsRecord = newVsRecord()): VsRecord {
  let r = from;
  for (const [e, src] of steps) {
    const x = applyVs(r, e, src);
    if (!x.ok) throw new Error(`${e.kind} by ${src}: ${x.reason}`);
    r = x.record;
  }
  return r;
}
const refusal = (r: VsRecord, e: VsEvent, src: string) => {
  const x = applyVs(r, e, src);
  return x.ok ? 'ok' : x.reason;
};

/** Inspect, mark genuine, tag and hand over an item where it lies (a clean recovery). */
const recover = (item: number, owner = 0): Step[] => [
  [{ kind: 'inspect', target: { item } }, 'hero'],
  [{ kind: 'mark', target: { item }, as: 'genuine' }, 'hero'],
  [{ kind: 'tag', item, owner }, 'hero'],
  [{ kind: 'handoff', item }, 'canon'],
];
const carry = (item: number): Step => [{ kind: 'pickup', item }, 'decoycarrier'];
const advance = (item: number): Step[] => [
  carry(item),
  [{ kind: 'advance', item }, 'decoycarrier'],
];
const groupsCleared: Step[] = [0, 1, 2].flatMap((group) => [
  [{ kind: 'evacuate', group }, 'hero'] as Step,
  [{ kind: 'clear', group }, 'canon'] as Step,
]);
/** A valid clear with nothing else happening. */
const cleanRun: Step[] = [
  ...[A, B, C, H, TABLET].flatMap((i) => recover(i)),
  ...groupsCleared,
  [{ kind: 'capture' }, 'hero'],
];

const measures = (m: Partial<VsMeasures> = {}): VsMeasures => ({
  mastery: 100,
  seconds: 1500,
  branchSeconds: 0,
  cheat: false,
  continued: false,
  partyChanged: false,
  ...m,
});

describe('M37a the Vanishing Survey data (§7, §34.3)', () => {
  test('five links, five items, six fields, an authority list for every change', () => {
    expect(VS_LINKS).toEqual(['depot', 'yard', 'market', 'incline', 'station']);
    expect(VS_ITEMS).toEqual([
      'case.sensor-a',
      'case.sensor-b',
      'case.sensor-c',
      'case.hazard-archive',
      'case.survey-tablet',
    ]);
    expect(VS_FIELDS).toEqual(['silhouette', 'seal', 'handles', 'latches', 'band', 'serial']);
    expect(VANISHING_SURVEY.links.filter((l) => l.exit).map((l) => l.id)).toEqual([
      'yard',
      'market',
      'incline',
    ]);
    expect(VANISHING_SURVEY.items.filter((i) => !i.carriable).map((i) => i.id)).toEqual([
      'case.survey-tablet',
    ]);
    for (const k of Object.values(VANISHING_SURVEY.authority)) expect(k.length).toBeGreaterThan(0);
    expect(RULES_VERSION).toBe('m38d-rider');
  });

  test('every decoy copies its item’s colour and serial and differs on at least two shapes', () => {
    expect(VS_DECOYS).toHaveLength(15);
    expect(VS_DECOYS[0]).toBe('decoy.depot-1');
    expect(VANISHING_SURVEY.designs).toHaveLength(12);
    for (let i = 0; i < VS_DECOYS.length; i++) {
      const d = decoyDesign(i)!;
      const item = VANISHING_SURVEY.items.find((x) => x.id === d.imitates)!;
      const keys = Object.keys(d.changes);
      expect(keys.length, VS_DECOYS[i]).toBeGreaterThanOrEqual(d.sleeve ? 3 : 2);
      expect(keys).not.toContain('serial');
      for (const k of keys) expect(d.changes[k]).not.toBe(item.evidence[k]);
      // The Tray reading of an inspected decoy: the differing fields fail, the rest match.
      const r = run([[{ kind: 'inspect', target: { decoy: i } }, 'hero']]);
      const fields = trayFields(r, { decoy: i });
      expect(fields.filter((f) => !f.matches).map((f) => f.field)).toEqual(
        VS_FIELDS.filter((f) => f in d.changes),
      );
      expect(fields.find((f) => f.field === 'serial')!.value).toBe(item.evidence.serial);
    }
    // At least one sleeve-eligible decoy for the Forger (§15.2).
    expect(VANISHING_SURVEY.designs.some((d) => d.sleeve)).toBe(true);
  });

  test('a genuine item matches all six fields; nothing shows before inspection', () => {
    for (const i of VS_ITEMS.keys()) {
      expect(trayFields(newVsRecord(), { item: i })).toEqual([]);
      const r = run([[{ kind: 'inspect', target: { item: i } }, 'hero']]);
      expect(trayFields(r, { item: i }).every((f) => f.matches)).toBe(true);
    }
  });
});

describe('M37a record ladders', () => {
  test('a fresh record: every item Hostile and Intact at its own link, everything Unknown', () => {
    const r = newVsRecord();
    expect(r.items.map((i) => VS_LINKS[i.link])).toEqual([
      'yard',
      'yard',
      'market',
      'market',
      'station',
    ]);
    for (const i of r.items) {
      expect(i.custody).toBe(VsCustody.Hostile);
      expect(i.condition).toBe(ItemCondition.Intact);
      expect(i.evidence).toBe(Evidence.Unknown);
    }
    expect(r.groups.every((g) => g.state === GroupState.Occupied && !g.disrupted)).toBe(true);
    expect(r.property).toEqual([0, 0, 0]);
  });

  test('every source not on the change’s list is refused', () => {
    const r = newVsRecord();
    const cases: Step[] = [
      [{ kind: 'inspect', target: { item: A } }, 'decoycarrier'],
      [{ kind: 'mark', target: { item: A }, as: 'genuine' }, 'canon'],
      [{ kind: 'pickup', item: A }, 'hero'],
      [{ kind: 'pickup', item: A }, 'salvbrawler'],
      [{ kind: 'rough-transfer', item: A }, 'hookrunner'],
      [{ kind: 'hook-drag', item: A }, 'decoycarrier'],
      [{ kind: 'tag', item: A, owner: 0 }, 'canon'],
      [{ kind: 'handoff', item: A }, 'hero'],
      [{ kind: 'sleeve', decoy: 1, field: 'seal' }, 'decoycarrier'],
      [{ kind: 'disrupt', group: 0 }, 'hero'],
      [{ kind: 'escape' }, 'hero'],
      [{ kind: 'property', ledger: 0 }, 'salvbrawler'],
      [{ kind: 'capture' }, 'canon'],
    ];
    for (const [e, src] of cases) expect(refusal(r, e, src), `${e.kind} ${src}`).toBe('authority');
  });

  test('evidence: one inspection, one mark after it; a wrong mark verifies the true class', () => {
    let r = newVsRecord();
    expect(refusal(r, { kind: 'mark', target: { item: A }, as: 'genuine' }, 'hero')).toBe(
      'uninspected',
    );
    r = run([[{ kind: 'inspect', target: { item: A } }, 'hero']], r);
    expect(refusal(r, { kind: 'inspect', target: { item: A } }, 'hero')).toBe('repeat');
    r = run([[{ kind: 'mark', target: { item: A }, as: 'decoy' }, 'hero']], r);
    expect(r.items[A]!.evidence).toBe(Evidence.Verified);
    expect(r.items[A]!.mark).toBe(VsMark.Decoy);
    expect(refusal(r, { kind: 'mark', target: { item: A }, as: 'genuine' }, 'hero')).toBe('repeat');
    // Still tagged and recovered: a wrong mark changes time only (§8).
    r = run([[{ kind: 'tag', item: A, owner: 1 }, 'hero']], r);
    expect(r.items[A]!.tagOwner).toBe(1);
    expect(vsFacts(r).wrongMarks).toBe(1);
  });

  test('a carried case cannot be inspected; unknown candidates cannot be tagged', () => {
    let r = run([carry(A)]);
    expect(refusal(r, { kind: 'inspect', target: { item: A } }, 'hero')).toBe('carried');
    r = run([[{ kind: 'drop', item: A }, 'hero']], r);
    expect(r.items[A]!.custody).toBe(VsCustody.Dropped);
    expect(refusal(r, { kind: 'tag', item: A, owner: 0 }, 'hero')).toBe('uninspected');
  });

  test('custody: tag only off the carrier, handoff only after the tag, nothing after', () => {
    let r = run([
      [{ kind: 'inspect', target: { item: B } }, 'hero'],
      [{ kind: 'mark', target: { item: B }, as: 'genuine' }, 'hero'],
      carry(B),
    ]);
    expect(refusal(r, { kind: 'tag', item: B, owner: 0 }, 'hero')).toBe('carried');
    expect(refusal(r, { kind: 'handoff', item: B }, 'canon')).toBe('state');
    r = run(
      [
        [{ kind: 'drop', item: B }, 'canon'],
        [{ kind: 'tag', item: B, owner: 0 }, 'hero'],
      ],
      r,
    );
    for (const e of [
      { kind: 'pickup', item: B },
      { kind: 'rough-transfer', item: B },
    ] as VsEvent[])
      expect(refusal(r, e, 'decoycarrier')).toBe('tagged');
    expect(refusal(r, { kind: 'hook-drag', item: B }, 'hookrunner')).toBe('tagged');
    r = run([[{ kind: 'handoff', item: B }, 'canon']], r);
    expect(r.items[B]!.custody).toBe(VsCustody.Council);
    expect(refusal(r, { kind: 'handoff', item: B }, 'canon')).toBe('repeat');
  });

  test('advances: two at most, the Bay at the Incline, no Station exit, relocation counts nothing', () => {
    // Sensor A: relocated inside the Yard (no count), then Yard → Market → Incline: the Bay.
    let r = run([carry(A), [{ kind: 'relocate', item: A }, 'decoycarrier']]);
    expect(r.items[A]!.history).toEqual([]);
    r = run([...advance(A), ...advance(A)], r);
    expect(VS_LINKS[r.items[A]!.link]).toBe('incline');
    expect(r.items[A]!.history.map((l) => VS_LINKS[l])).toEqual(['yard', 'market']);
    expect(r.items[A]!.bay).toBe(true);
    r = run([carry(A)], r);
    expect(refusal(r, { kind: 'advance', item: A }, 'decoycarrier')).toBe('bay');
    // Sensor C: Market → Incline → Station (count two, stays at the Station).
    let c = run([...advance(C), ...advance(C)]);
    expect(VS_LINKS[c.items[C]!.link]).toBe('station');
    expect(c.items[C]!.bay).toBe(false);
    c = run([carry(C)], c);
    expect(refusal(c, { kind: 'advance', item: C }, 'decoycarrier')).toBe('no-exit');
    // The Archive: Market → Incline at count one, may leave once more.
    const h = run([...advance(H), ...advance(H)]);
    expect(VS_LINKS[h.items[H]!.link]).toBe('station');
    expect(h.items[H]!.history.length).toBe(MAX_ADVANCES);
    // An advance needs a carrier holding the case.
    expect(refusal(newVsRecord(), { kind: 'advance', item: B }, 'decoycarrier')).toBe('state');
  });

  test('the Tablet: never carried, never downgraded, fixed at 5 integrity points (§34.4)', () => {
    const r = newVsRecord();
    expect(refusal(r, { kind: 'pickup', item: TABLET }, 'decoycarrier')).toBe('fixed');
    expect(refusal(r, { kind: 'hook-drag', item: TABLET }, 'hookrunner')).toBe('fixed');
    expect(refusal(r, { kind: 'rough-transfer', item: TABLET }, 'decoycarrier')).toBe('fixed');
    expect(
      refusal(r, { kind: 'station-incident', item: TABLET, incident: 'transfer' }, 'decoycarrier'),
    ).toBe('fixed');
  });

  test('condition: only Rough Transfer and the Hook drag, at most twice, never back', () => {
    let r = run([carry(A), [{ kind: 'rough-transfer', item: A }, 'decoycarrier']]);
    expect(r.items[A]!.condition).toBe(ItemCondition.Scuffed);
    r = run([[{ kind: 'hook-drag', item: A }, 'hookrunner']], r);
    expect(r.items[A]!.condition).toBe(ItemCondition.Damaged);
    expect(refusal(r, { kind: 'hook-drag', item: A }, 'hookrunner')).toBe('cap');
    // Rough Transfer needs the carrier holding it.
    expect(refusal(newVsRecord(), { kind: 'rough-transfer', item: B }, 'decoycarrier')).toBe(
      'state',
    );
    // Nothing raises condition: no change in the data does.
    expect(Object.keys(VANISHING_SURVEY.authority).some((k) => /repair|restore/.test(k))).toBe(
      false,
    );
  });

  test('Station incidents: one per item, only at the Station while carried', () => {
    let r = run([...advance(C), ...advance(C), carry(C)]);
    r = run([[{ kind: 'station-incident', item: C, incident: 'lift-cage' }, 'decoycarrier']], r);
    expect(r.items[C]!.station).toBe(StationIncident.LiftCage);
    expect(r.items[C]!.custody).toBe(VsCustody.Dropped);
    // Secured in the Lift Cage transfers automatically after the clear (§14.2).
    const handed = run([[{ kind: 'handoff', item: C }, 'canon']], r);
    expect(handed.items[C]!.custody).toBe(VsCustody.Council);
    r = run([carry(C)], r);
    expect(
      refusal(r, { kind: 'station-incident', item: C, incident: 'transfer' }, 'decoycarrier'),
    ).toBe('repeat');
    const yard = run([carry(A)]);
    expect(
      refusal(yard, { kind: 'station-incident', item: A, incident: 'transfer' }, 'decoycarrier'),
    ).toBe('state');
  });

  test('decoys: leave only unverified, the sleeve only on an eligible Unknown decoy', () => {
    const eligible = VS_DECOYS.findIndex((_, i) => decoyDesign(i)!.sleeve && !isExerciseDecoy(i));
    const plain = VS_DECOYS.findIndex((_, i) => !decoyDesign(i)!.sleeve);
    const field = Object.keys(decoyDesign(eligible)!.changes)[0]!;
    expect(refusal(newVsRecord(), { kind: 'sleeve', decoy: plain, field: 'seal' }, 'forger')).toBe(
      'ineligible',
    );
    expect(
      refusal(newVsRecord(), { kind: 'sleeve', decoy: eligible, field: 'serial' }, 'forger'),
    ).toBe('field');
    let r = run([[{ kind: 'sleeve', decoy: eligible, field }, 'forger']]);
    expect(r.decoys[eligible]!.sleeve).toBe(Sleeve.Sleeved);
    // Inspected under the sleeve: the covered field shows the false match as presented.
    r = run([[{ kind: 'inspect', target: { decoy: eligible } }, 'hero']], r);
    const under = trayFields(r, { decoy: eligible }).find((f) => f.field === field)!;
    expect(under).toMatchObject({ matches: true, sleeved: true });
    expect(
      trayFields(r, { decoy: eligible }).filter((f) => !f.matches).length,
    ).toBeGreaterThanOrEqual(2);
    // Removed: the clue shows, without a repeat inspection.
    r = run([[{ kind: 'unsleeve', decoy: eligible }, 'hero']], r);
    expect(trayFields(r, { decoy: eligible }).find((f) => f.field === field)!.matches).toBe(false);
    expect(r.decoys[eligible]!.evidence).toBe(Evidence.Inspected);
    expect(refusal(r, { kind: 'sleeve', decoy: eligible, field }, 'forger')).toBe('state');
    // Verified decoys never leave; unverified ones may, and are then gone.
    const v = run([
      [{ kind: 'inspect', target: { decoy: plain } }, 'hero'],
      [{ kind: 'mark', target: { decoy: plain }, as: 'decoy' }, 'hero'],
    ]);
    expect(refusal(v, { kind: 'decoy-leave', decoy: plain }, 'decoycarrier')).toBe('state');
    const gone = run([[{ kind: 'decoy-leave', decoy: plain }, 'decoycarrier']]);
    expect(refusal(gone, { kind: 'inspect', target: { decoy: plain } }, 'hero')).toBe('gone');
    // A sleeve never sits on a genuine item: the change names decoys only.
    expect(refusal(newVsRecord(), { kind: 'sleeve', decoy: 99, field }, 'forger')).toBe('target');
  });

  test('civilians and property: one Disruption per group, never after Cleared; ledgers by clusters', () => {
    let r = run([[{ kind: 'disrupt', group: 1 }, 'eqguard']]);
    expect(refusal(r, { kind: 'disrupt', group: 1 }, 'salvbrawler')).toBe('repeat');
    r = run(groupsCleared, r);
    expect(refusal(r, { kind: 'disrupt', group: 0 }, 'salvbrawler')).toBe('state');
    expect(refusal(r, { kind: 'evacuate', group: 0 }, 'hero')).toBe('state');
    r = run([[{ kind: 'property', ledger: 1 }, 'hero']], r);
    expect(vsFacts(r).property).toEqual([
      PropertyState.Protected,
      PropertyState.Disturbed,
      PropertyState.Protected,
    ]);
    r = run(
      Array.from({ length: 2 }, () => [{ kind: 'property', ledger: 1 }, 'hero'] as Step),
      r,
    );
    expect(vsFacts(r).propertyDamaged).toBe(1);
  });

  test('Ivo: three Escape Pressure steps at most, none after the capture', () => {
    let r = run(Array.from({ length: 3 }, () => [{ kind: 'escape' }, 'ivo'] as Step));
    expect(refusal(r, { kind: 'escape' }, 'ivo')).toBe('cap');
    r = run([[{ kind: 'capture' }, 'hero']], run([[{ kind: 'escape' }, 'ivo']]));
    expect(refusal(r, { kind: 'escape' }, 'ivo')).toBe('captured');
  });
});

// --- the outcome enumeration ------------------------------------------------------------------

interface ItemEnd {
  condition: number;
  advances: number;
  station: boolean;
}

/**
 * Every end state one carriable item can reach through legal changes (a breadth-first walk over
 * applyVs, the item then recovered): its condition, its advances and its Station incident.
 */
function reachableEnds(item: number): ItemEnd[] {
  const key = (r: VsRecord) => JSON.stringify(r.items[item]);
  const moves: Step[] = [
    carry(item),
    [{ kind: 'drop', item }, 'hero'],
    [{ kind: 'relocate', item }, 'decoycarrier'],
    [{ kind: 'advance', item }, 'decoycarrier'],
    [{ kind: 'rough-transfer', item }, 'decoycarrier'],
    [{ kind: 'hook-drag', item }, 'hookrunner'],
    [{ kind: 'station-incident', item, incident: 'transfer' }, 'decoycarrier'],
    [{ kind: 'station-incident', item, incident: 'lift-cage' }, 'decoycarrier'],
  ];
  const seen = new Map<string, VsRecord>([[key(newVsRecord()), newVsRecord()]]);
  const queue = [newVsRecord()];
  while (queue.length) {
    const r = queue.shift()!;
    for (const [e, src] of moves) {
      const x = applyVs(r, e, src);
      if (!x.ok) continue;
      const k = key(x.record);
      if (!seen.has(k)) {
        seen.set(k, x.record);
        queue.push(x.record);
      }
    }
  }
  const ends = new Map<string, ItemEnd>();
  for (const r of seen.values()) {
    const it = r.items[item]!;
    // Never more than two advances, two downgrades, a Bay item outside the Incline.
    expect(it.history.length).toBeLessThanOrEqual(2);
    expect(it.causes.length).toBe(it.condition);
    if (it.bay) expect(VS_LINKS[it.link]).toBe('incline');
    if (it.custody === VsCustody.Carried) continue;
    const e = { condition: it.condition, advances: it.history.length, station: it.station > 0 };
    ends.set(JSON.stringify(e), e);
  }
  return [...ends.values()];
}

/** The record of a valid clear whose items ended as `ends` (in CARRIABLE order). */
function recordOf(ends: readonly ItemEnd[]): VsRecord {
  const r = run(cleanRun);
  ends.forEach((e, n) => {
    const it = r.items[CARRIABLE[n]!]!;
    it.condition = e.condition;
    it.causes = Array.from({ length: e.condition }, () => 1);
    it.history = Array.from({ length: e.advances }, (_, i) => 1 + i);
    it.station = e.station ? StationIncident.Transfer : StationIncident.None;
  });
  return r;
}

describe('M37a the outcome enumeration (decision 3)', () => {
  test('every reachable item end state; the grade holds over every combination', () => {
    const perItem = CARRIABLE.map(reachableEnds);
    // Yard items reach the Incline at count two and stay in the Bay: never a Station incident.
    for (const ends of perItem) {
      expect(ends.some((e) => e.condition === ItemCondition.Damaged)).toBe(true);
      expect(ends.some((e) => e.advances === 2)).toBe(true);
    }
    const yardEnds = perItem[0]!;
    expect(yardEnds.some((e) => e.station)).toBe(false);
    expect(perItem[2]!.some((e) => e.station && e.advances === 2)).toBe(true);
    let graded = 0;
    const ranks = new Set<string>();
    const ends = perItem[0]!;
    // Every combination of the four carriable items' ends (each item's own reachable set), with
    // Escape Pressure 0–3 and both branches.
    const combos: ItemEnd[][] = [];
    for (const a of perItem[0]!)
      for (const b of perItem[1]!)
        for (const c of perItem[2]!) for (const h of perItem[3]!) combos.push([a, b, c, h]);
    expect(ends.length).toBeGreaterThan(5);
    for (const combo of combos) {
      for (const escape of [0, 3]) {
        const r = recordOf(combo);
        r.escape = escape;
        const f = vsFacts(r);
        const g = surveyGrade(r, measures());
        graded += 1;
        ranks.add(g.overall);
        // Points: integrity exact, custody never below 0, a perfect run otherwise.
        expect(g.lines[0]!.points).toBe(f.integrity);
        expect(g.lines[1]!.points).toBe(
          Math.max(0, 20 - 3 * f.advances - 3 * f.stationIncidents - 2 * escape),
        );
        expect(g.points).toBe(g.lines.reduce((n, l) => n + l.points, 0));
        // The caps.
        if (f.damaged >= 2) expect(['B', 'C']).toContain(g.overall);
        else if (f.damaged === 1) expect(g.overall).not.toBe('S');
        if (f.incidents >= 2 || f.scuffed >= 2 || (f.incidents >= 1 && f.scuffed >= 1))
          expect(g.overall).not.toBe('S');
        // Escape Pressure never caps (§34.4): only points move.
        if (escape === 3) {
          const calm = recordOf(combo);
          expect(surveyCaps(vsFacts(calm))).toEqual(surveyCaps(f));
        }
      }
    }
    expect(graded).toBe(combos.length * 2);
    // With full mastery and time the items alone never fall below B (64 points at worst).
    expect([...ranks].sort()).toEqual(['A', 'B', 'S']);
  }, 60_000);

  test('the S rule: one incident or one Scuffed item keeps S; both lose it', () => {
    const clean = run(cleanRun);
    expect(surveyGrade(clean, measures()).overall).toBe('S');
    expect(surveyGrade(clean, measures()).points).toBe(100);
    const oneAdvance = recordOf([{ condition: 0, advances: 1, station: false }]);
    expect(surveyGrade(oneAdvance, measures()).overall).toBe('S');
    const oneScuff = recordOf([{ condition: 1, advances: 0, station: false }]);
    expect(surveyGrade(oneScuff, measures()).overall).toBe('S');
    const both = recordOf([{ condition: 1, advances: 1, station: false }]);
    expect(surveyCaps(vsFacts(both)).map((c) => c.reason)).toContain('survey.both');
    expect(surveyGrade(both, measures()).overall).toBe('A');
    const twoScuffed = recordOf([
      { condition: 1, advances: 0, station: false },
      { condition: 1, advances: 0, station: false },
    ]);
    expect(surveyGrade(twoScuffed, measures()).overall).toBe('A');
  });

  test('Damaged caps: one item A, two items B, any Damaged property ledger B', () => {
    const one = recordOf([{ condition: 2, advances: 0, station: false }]);
    expect(surveyGrade(one, measures()).overall).toBe('A');
    const two = recordOf([
      { condition: 2, advances: 0, station: false },
      { condition: 2, advances: 0, station: false },
    ]);
    expect(surveyGrade(two, measures()).overall).toBe('B');
    const prop = run(cleanRun);
    prop.property[2] = 3;
    expect(surveyGrade(prop, measures()).overall).toBe('B');
    expect(surveyGrade(prop, measures()).capped).toBe('survey.property');
  });

  test('every civilian, property and Escape Pressure combination; ranks fall to C', () => {
    for (let mask = 0; mask < 8; mask++)
      for (const p0 of [0, 1, 3])
        for (const p1 of [0, 2, 3])
          for (const p2 of [0, 1, 4])
            for (let escape = 0; escape <= 3; escape++) {
              const r = run(cleanRun);
              r.groups.forEach((g, i) => (g.disrupted = (mask & (1 << i)) !== 0));
              r.property = [p0, p1, p2];
              r.escape = escape;
              const f = vsFacts(r);
              const g = surveyGrade(r, measures());
              const civ = r.groups.reduce((n, x) => n + (x.disrupted ? 2 : 4), 0);
              const shares = r.property.map((v): number => (v >= 3 ? 0 : v >= 1 ? 50 : 100));
              const prop = Math.trunc((8 * shares.reduce((n, x) => n + x, 0)) / 3 / 100);
              expect(g.lines[2]!.points).toBe(civ + prop);
              if (f.propertyDamaged > 0) expect(['B', 'C']).toContain(g.overall);
            }
    const worst = { condition: 2, advances: 2, station: true };
    const yardWorst = { ...worst, station: false };
    const low = recordOf([yardWorst, yardWorst, worst, worst]);
    const g = surveyGrade(low, measures({ mastery: 20, seconds: 4000 }));
    expect(g.points).toBe(9 + 0 + 20 + 5 + 2);
    expect(g.overall).toBe('C');
  });

  test('wrong marks and decoys identified debit time only; the Depot exercise counts nothing', () => {
    const route = VS_DECOYS.findIndex((_, i) => !isExerciseDecoy(i));
    const depot = VS_DECOYS.findIndex((_, i) => isExerciseDecoy(i));
    let x = run([
      [{ kind: 'inspect', target: { item: A } }, 'hero'],
      [{ kind: 'mark', target: { item: A }, as: 'decoy' }, 'hero'],
      [{ kind: 'tag', item: A, owner: 0 }, 'hero'],
      [{ kind: 'handoff', item: A }, 'canon'],
      ...[B, C, H, TABLET].flatMap((i) => recover(i)),
      ...groupsCleared,
      [{ kind: 'capture' }, 'hero'],
      [{ kind: 'inspect', target: { decoy: route } }, 'hero'],
      [{ kind: 'mark', target: { decoy: route }, as: 'decoy' }, 'hero'],
      [{ kind: 'inspect', target: { decoy: depot } }, 'hero'],
      [{ kind: 'mark', target: { decoy: depot }, as: 'genuine' }, 'hero'],
    ]);
    const f = vsFacts(x);
    expect(f.wrongMarks).toBe(1);
    expect(f.decoysIdentified).toBe(1);
    expect(f.debitSeconds).toBe(45 + 8);
    expect(surveyCaps(f)).toEqual([]);
    // Debits move the efficiency band, never a cap or the condition.
    const g = surveyGrade(x, measures({ seconds: 1860 - 20 }));
    expect(g.lines[4]!.points).toBe(7);
    x = run([], x);
    expect(surveyGrade(x, measures({ seconds: 1800 })).overall).toBe('S');
  });

  test('no grade for Cheat-Assisted, Party Changed or an invalid clear; branch points after the rank', () => {
    const clean = run(cleanRun);
    // Guo (M37d), as on Stage 6: a Continued run is ranked like a standard one.
    expect(surveyGrade(clean, measures({ continued: true })).overall).toBe(
      surveyGrade(clean, measures()).overall,
    );
    for (const m of [{ cheat: true }, { partyChanged: true }]) {
      const g = surveyGrade(clean, measures(m));
      expect(g.overall).toBe(NO_RANK);
      expect(g.leaderboard).toBe(0);
    }
    const open = run(cleanRun.slice(0, -1));
    expect(vsFacts(open).valid).toBe(false);
    expect(surveyGrade(open, measures()).overall).toBe(NO_RANK);
    const notCleared = run(cleanRun.filter(([e]) => e.kind !== 'clear'));
    expect(surveyGrade(notCleared, measures()).overall).toBe(NO_RANK);
    const both = run(
      [
        [{ kind: 'branch', branch: 0 }, 'hero'],
        [{ kind: 'branch', branch: 1 }, 'hero'],
      ],
      clean,
    );
    const g = surveyGrade(both, measures({ mastery: 60 }));
    expect(g.branchPoints).toBe(10);
    expect(g.leaderboard).toBe(g.points + 10);
    expect(g.overall).toBe(surveyGrade(clean, measures({ mastery: 60 })).overall);
    expect(refusal(both, { kind: 'branch', branch: 0 }, 'hero')).toBe('repeat');
  });

  test('the inserts each record earns (decision 7)', () => {
    const clean = run(cleanRun);
    expect(surveyInserts(clean)).toEqual(['i01', 'i04']);
    const worn = recordOf([{ condition: 1, advances: 0, station: false }]);
    expect(surveyInserts(worn)).toEqual(['i01', 'i02', 'i04']);
    const market = run([[{ kind: 'property', ledger: 1 }, 'hero']], clean);
    expect(surveyInserts(market)).toEqual(['i01', 'i03', 'i04']);
    const bench = run([[{ kind: 'branch', branch: 0 }, 'hero']], clean);
    expect(surveyInserts(bench)).toEqual(['i01', 'i04', 'i05']);
    const all = run([[{ kind: 'branch', branch: 1 }, 'hero']], bench);
    expect(surveyInserts(run([[{ kind: 'property', ledger: 0 }, 'hero']], worn))).toEqual([
      'i01',
      'i02',
      'i03',
      'i04',
    ]);
    expect(surveyInserts(all)).toEqual(['i01', 'i04', 'i05', 'i06', 'i07']);
  });
});

describe('M37a the run record', () => {
  test('pack and unpack round trip for reachable records', () => {
    const records = [
      newVsRecord(),
      run(cleanRun),
      run([
        ...advance(A),
        ...advance(A),
        carry(A),
        [{ kind: 'rough-transfer', item: A }, 'decoycarrier'],
      ]),
      run([
        ...advance(C),
        ...advance(C),
        carry(C),
        [{ kind: 'station-incident', item: C, incident: 'lift-cage' }, 'decoycarrier'],
        [{ kind: 'hook-drag', item: C }, 'hookrunner'],
        [{ kind: 'sleeve', decoy: 1, field: 'seal' }, 'forger'],
        [{ kind: 'disrupt', group: 2 }, 'hookrunner'],
        [{ kind: 'escape' }, 'ivo'],
        [{ kind: 'branch', branch: 1 }, 'hero'],
        [{ kind: 'property', ledger: 2 }, 'hero'],
        [{ kind: 'decoy-leave', decoy: 4 }, 'decoycarrier'],
      ]),
    ];
    for (const r of records) expect(unpackVsRecord(packVsRecord(r))).toEqual(r);
    for (const v of packVsRecord(records[3]!).items) expect(v).toBeLessThan(2 ** 31);
  });

  test('the record is hashed only when present; a restore never improves it', () => {
    const w = createWorld(7, { stage: 'reedwater', heroes: ['mountain'] });
    expect(w.run?.journey).toBeDefined();
    expect(w.run!.journey!.vs).toBeUndefined();
    expect(newJourney().vs).toBeUndefined();
    const plain = hashWorld(w);
    w.run!.journey!.vs = newRunSurvey();
    const fresh = hashWorld(w);
    expect(fresh).not.toBe(plain);
    w.run!.journey!.vs.ivo = 1;
    expect(hashWorld(w)).not.toBe(fresh);
    delete w.run!.journey!.vs;
    expect(hashWorld(w)).toBe(plain);
    const back = newRunSurvey();
    const now = packVsRecord(run([...advance(A), [{ kind: 'escape' }, 'ivo']]));
    expect(mergeRunSurvey(back, now)).toEqual(now);
    const copy = copyRunSurvey(now);
    copy.items[0] = 99;
    expect(now.items[0]).not.toBe(99);
  });
});
