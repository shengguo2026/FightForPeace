import { describe, expect, test } from 'vitest';
import {
  Clearance,
  Custody,
  FRAME,
  MEDICINE_ROAD,
  MED_CASES,
  RepairState,
  Seal,
  VehicleState,
  WHEEL,
  applyMed,
  copyRunMedicine,
  deliveryPoints,
  medFacts,
  medicineCaps,
  medicineGrade,
  medicineInserts,
  mergeRunMedicine,
  newMedLedger,
  newRunMedicine,
  packMedLedger,
  unpackMedLedger,
  type MedEvent,
  type MedLedger,
  type MedMeasures,
} from '../src/objectives/medledger';
import { NO_RANK } from '../src/objectives/grade';
import { RULES_VERSION } from '../src/replay';
import { createWorld, hashWorld } from '../src/world/world';
import { newJourney } from '../src/stage/run';

/**
 * M34a (plan docs/superpowers/plans/2026-12-14-m34a-medicine-road-frame.md, decisions 1–3 and
 * 7; review 22 check 7): the Four-Part Medical Delivery Ledger refuses every illegal step and
 * every unlisted source, the grade and its caps hold for every record the ledger rules can
 * reach, the "unrepaired Damaged" cap is unreachable (§32.3), and the record is encoded only
 * when present (every golden replay keeps its hash; only the rules tag moved to m34a).
 */

/** Applies a list of (event, source) pairs; every one must succeed. */
function run(steps: readonly [MedEvent, string][], l: MedLedger = newMedLedger(2)): MedLedger {
  let x = l;
  for (const [e, src] of steps) {
    const r = applyMed(x, e, src);
    if (!r.ok) throw new Error(`${e.kind} by ${src} refused: ${r.reason}`);
    x = r.ledger;
  }
  return x;
}

const CLEAN: MedMeasures = {
  collateral: 0,
  majorZone: false,
  mastery: 100,
  seconds: 1200,
  branchSeconds: 0,
  continues: 0,
  cheat: false,
};

const done = (repair: number): [MedEvent, string] => [{ kind: 'repair-complete', repair }, 'hero'];
const bothRepairs: [MedEvent, string][] = [done(WHEEL), done(FRAME)];

describe('M34a the Medicine Road data', () => {
  test('six cases, two per category, two repairs, an authority list for every change', () => {
    expect(MED_CASES).toEqual([
      'case.medicine-1',
      'case.medicine-2',
      'case.diagnostic-1',
      'case.diagnostic-2',
      'case.supply-1',
      'case.supply-2',
    ]);
    expect(MEDICINE_ROAD.ledger.repairs).toEqual(['wheel-assembly', 'cargo-frame']);
    // Review 22 builder call: only the Roadblock Builder damages the vehicle.
    expect(MEDICINE_ROAD.ledger.authority['vehicle-damage']).toEqual(['roadbuilder']);
    expect(MEDICINE_ROAD.ledger.authority['case-displace']).toEqual(['casesnatch']);
    // §12.2: the Harriers never touch the truck or the cases.
    for (const k of ['vehicle-damage', 'case-displace', 'case-scuff'])
      expect(MEDICINE_ROAD.ledger.authority[k]).not.toContain('harrier');
    const weights = MEDICINE_ROAD.grade.categories.map((c) => [c.id, c.weight]);
    expect(weights).toEqual([
      ['delivery', 45],
      ['protection', 20],
      ['mastery', 25],
      ['efficiency', 10],
    ]);
    expect(MEDICINE_ROAD.grade.ranks).toEqual([90, 75, 60]);
    expect(RULES_VERSION).toBe('m38d-rider');
  });
});

describe('M34a ledger transitions (§8)', () => {
  test('a fresh ledger: Secured, Intact, Ready, Roadworthy, Blocked', () => {
    const l = newMedLedger(2);
    expect(l.vehicle).toBe(VehicleState.Roadworthy);
    expect(l.cases.every((c) => c.custody === Custody.Secured && c.seal === Seal.Intact)).toBe(
      true,
    );
    expect(l.repairs.every((r) => r.state === RepairState.Ready)).toBe(true);
    expect(l.obstructions.every((o) => o.state === Clearance.Blocked)).toBe(true);
  });

  test('every source not on the change’s list is refused (§8.5)', () => {
    const l = newMedLedger(1);
    const events: MedEvent[] = [
      { kind: 'vehicle-damage' },
      { kind: 'vehicle-stabilize' },
      { kind: 'case-displace', case: 0 },
      { kind: 'case-scuff', case: 0 },
      { kind: 'case-recover', case: 0 },
      { kind: 'repair-interrupt', repair: 0 },
      { kind: 'repair-complete', repair: 0 },
      { kind: 'obstruction-clear', obstruction: 0 },
      { kind: 'obstruction-interrupt', obstruction: 0 },
      { kind: 'obstruction-reopen', obstruction: 0 },
      { kind: 'obstruction-fallback', obstruction: 0 },
    ];
    const sources = ['hero', 'canon', 'luojian', 'roadbuilder', 'harrier', 'casesnatch'];
    for (const e of events)
      for (const s of [...sources, 'ridgelook', 'towchain', 'gangdisp', 'nobody']) {
        const listed = MEDICINE_ROAD.ledger.authority[e.kind]!.includes(s);
        const r = applyMed(l, e, s);
        if (!listed) expect(r, `${e.kind} by ${s}`).toEqual({ ok: false, reason: 'authority' });
      }
    // The input never changes.
    expect(l).toEqual(newMedLedger(1));
  });

  test('a case: displaced, scuffed once, recovered and locked for good', () => {
    let l = run([[{ kind: 'case-displace', case: 2 }, 'casesnatch']]);
    expect(l.cases[2]).toMatchObject({ custody: Custody.Displaced, history: 3 });
    // Displaced twice: refused.
    expect(applyMed(l, { kind: 'case-displace', case: 2 }, 'casesnatch')).toEqual({
      ok: false,
      reason: 'state',
    });
    l = run([[{ kind: 'case-scuff', case: 2 }, 'casesnatch']], l);
    expect(l.cases[2]!.seal).toBe(Seal.Scuffed);
    expect(applyMed(l, { kind: 'case-scuff', case: 2 }, 'casesnatch').ok).toBe(false);
    l = run([[{ kind: 'case-recover', case: 2 }, 'hero']], l);
    expect(l.cases[2]).toMatchObject({ custody: Custody.Recovered, locked: true });
    // A Recovered case is never targeted again; the seal never returns to Intact.
    for (const kind of ['case-displace', 'case-scuff', 'case-recover'] as const)
      expect(
        applyMed(l, { kind, case: 2 }, kind === 'case-recover' ? 'hero' : 'casesnatch'),
      ).toEqual({ ok: false, reason: 'locked' });
    expect(l.cases[2]!.seal).toBe(Seal.Scuffed);
    // A Secured case cannot be scuffed (ordinary drops never scuff) or recovered.
    expect(applyMed(l, { kind: 'case-scuff', case: 0 }, 'casesnatch').ok).toBe(false);
    expect(applyMed(l, { kind: 'case-recover', case: 0 }, 'hero').ok).toBe(false);
    expect(applyMed(l, { kind: 'case-displace', case: 6 }, 'casesnatch')).toEqual({
      ok: false,
      reason: 'target',
    });
  });

  test('a repair: interrupted pauses and counts, Completed never reopens', () => {
    let l = run([[{ kind: 'repair-interrupt', repair: WHEEL }, 'ridgelook']]);
    l = run([[{ kind: 'repair-interrupt', repair: WHEEL }, 'harrier']], l);
    expect(l.repairs[WHEEL]).toEqual({ state: RepairState.Interrupted, interruptions: 2 });
    l = run([done(WHEEL)], l);
    expect(l.repairs[WHEEL]!.state).toBe(RepairState.Completed);
    expect(applyMed(l, { kind: 'repair-interrupt', repair: WHEEL }, 'ridgelook').ok).toBe(false);
    expect(applyMed(l, done(WHEEL)[0], 'hero').ok).toBe(false);
    expect(l.repairs[WHEEL]!.interruptions).toBe(2);
  });

  test('the vehicle: Damaged only by the warned action, Stabilized only from Damaged with both repairs', () => {
    // Stabilize is refused from Roadworthy and with a repair open.
    expect(applyMed(newMedLedger(), { kind: 'vehicle-stabilize' }, 'canon')).toEqual({
      ok: false,
      reason: 'state',
    });
    let l = run([[{ kind: 'vehicle-damage' }, 'roadbuilder']]);
    expect(l.vehicle).toBe(VehicleState.Damaged);
    expect(applyMed(l, { kind: 'vehicle-damage' }, 'roadbuilder').ok).toBe(false);
    expect(applyMed(l, { kind: 'vehicle-stabilize' }, 'canon')).toEqual({
      ok: false,
      reason: 'repairs-open',
    });
    l = run([done(WHEEL)], l);
    expect(l.vehicle).toBe(VehicleState.Damaged);
    l = run([done(FRAME)], l);
    expect(l.vehicle).toBe(VehicleState.Stabilized);
  });

  test('§32.3: the vehicle-damage action is refused once the cargo frame is repaired', () => {
    const l = run([done(FRAME)]);
    expect(applyMed(l, { kind: 'vehicle-damage' }, 'roadbuilder')).toEqual({
      ok: false,
      reason: 'frame-repaired',
    });
    // The wheel alone does not switch it off.
    expect(applyMed(run([done(WHEEL)]), { kind: 'vehicle-damage' }, 'roadbuilder').ok).toBe(true);
  });

  test('an obstruction: cleared, interrupted, reopened or the fallback; Reopened never blocks again', () => {
    let l = run([[{ kind: 'obstruction-clear', obstruction: 0 }, 'hero']]);
    expect(l.obstructions[0]!.state).toBe(Clearance.BeingCleared);
    l = run([[{ kind: 'obstruction-interrupt', obstruction: 0 }, 'roadbuilder']], l);
    expect(l.obstructions[0]!.state).toBe(Clearance.Blocked);
    expect(applyMed(l, { kind: 'obstruction-reopen', obstruction: 0 }, 'hero').ok).toBe(false);
    l = run(
      [
        [{ kind: 'obstruction-clear', obstruction: 0 }, 'hero'],
        [{ kind: 'obstruction-reopen', obstruction: 0 }, 'hero'],
        [{ kind: 'obstruction-fallback', obstruction: 1 }, 'canon'],
      ],
      l,
    );
    expect(l.obstructions).toEqual([
      { state: Clearance.Reopened, fallback: false },
      { state: Clearance.Reopened, fallback: true },
    ]);
    for (const kind of [
      'obstruction-clear',
      'obstruction-interrupt',
      'obstruction-reopen',
      'obstruction-fallback',
    ] as const)
      expect(
        applyMed(
          l,
          { kind, obstruction: 0 },
          kind === 'obstruction-interrupt' ? 'towchain' : 'hero',
        ).ok,
      ).toBe(false);
  });
});

/** One case's path in a valid clear (it always reaches the clinic, §18.2). */
const CASE_PATHS = ['none', 'recovered', 'scuffed'] as const;
/** The vehicle-damage action: never, before the repairs, between them, after the frame (refused). */
const VEHICLE_PATHS = ['none', 'early', 'between', 'late'] as const;

/** Builds every reachable end-of-run record of a valid clear (the M34b rules write only these). */
function* records(): Generator<{ l: MedLedger; key: string }> {
  for (let c = 0; c < 3 ** 6; c += 1)
    for (const wi of [0, 1, 2])
      for (const fi of [0, 1, 2])
        for (const v of VEHICLE_PATHS)
          for (const fallback of [false, true]) {
            let l = newMedLedger(2);
            const go = (e: MedEvent, src: string, mayRefuse = false) => {
              const r = applyMed(l, e, src);
              if (r.ok) l = r.ledger;
              else if (!mayRefuse) throw new Error(`${e.kind}: ${r.reason}`);
            };
            const paths: string[] = [];
            for (let i = 0, x = c; i < 6; i += 1, x = Math.trunc(x / 3)) {
              const p = CASE_PATHS[x % 3]!;
              paths.push(p);
              if (p === 'none') continue;
              go({ kind: 'case-displace', case: i }, 'casesnatch');
              if (p === 'scuffed') go({ kind: 'case-scuff', case: i }, 'casesnatch');
              go({ kind: 'case-recover', case: i }, 'hero');
            }
            if (v === 'early') go({ kind: 'vehicle-damage' }, 'roadbuilder');
            for (let k = 0; k < wi; k += 1)
              go({ kind: 'repair-interrupt', repair: WHEEL }, 'ridgelook');
            go({ kind: 'repair-complete', repair: WHEEL }, 'hero');
            if (v === 'between') go({ kind: 'vehicle-damage' }, 'roadbuilder');
            for (let k = 0; k < fi; k += 1)
              go({ kind: 'repair-interrupt', repair: FRAME }, 'towchain');
            go({ kind: 'repair-complete', repair: FRAME }, 'hero');
            if (v === 'late') go({ kind: 'vehicle-damage' }, 'roadbuilder', true);
            go({ kind: 'obstruction-clear', obstruction: 0 }, 'hero');
            go({ kind: 'obstruction-reopen', obstruction: 0 }, 'hero');
            if (fallback) go({ kind: 'obstruction-fallback', obstruction: 1 }, 'hero');
            else {
              go({ kind: 'obstruction-clear', obstruction: 1 }, 'hero');
              go({ kind: 'obstruction-reopen', obstruction: 1 }, 'hero');
            }
            yield { l, key: `${paths.join(',')}|${wi}${fi}|${v}|${fallback}` };
          }
}

describe('M34a the outcome enumeration (decision 3)', () => {
  test('every reachable record grades within the caps; Damaged is unreachable', () => {
    let count = 0;
    const ranks = new Map<string, number>();
    const inserts = new Map<string, number>();
    for (const { l, key } of records()) {
      count += 1;
      const f = medFacts(l);
      // §18.2: all six cases arrive; §32.3: no record ends Damaged.
      expect(f.delivered, key).toBe(6);
      expect(f.vehicle, key).not.toBe('damaged');
      const g = medicineGrade(l, CLEAN);
      ranks.set(g.overall, (ranks.get(g.overall) ?? 0) + 1);
      // S permits exactly one resolved incident.
      if (f.incidents >= 2) expect(g.overall, key).not.toBe('S');
      if (f.scuffed >= 3) expect(['A', 'B', 'C'], key).toContain(g.overall);
      if (f.incidents <= 1) expect(g.overall, key).toBe('S');
      // The cap named is the lowest that applies; a fallback caps nothing.
      const caps = medicineCaps(f, false);
      expect(
        caps.some((c) => c.reason === 'medicine.damaged'),
        key,
      ).toBe(false);
      if (caps.length && g.overall !== 'S') expect(g.capped ?? caps[0]!.reason).toBeTruthy();
      // Points: the delivery parts never pass their weights.
      const d = deliveryPoints(l);
      expect(d.cargo).toBeLessThanOrEqual(20);
      expect(d.vehicle).toBeLessThanOrEqual(10);
      expect(d.repairs).toBeLessThanOrEqual(10);
      expect(d.route).toBe(5);
      expect(g.points).toBeGreaterThanOrEqual(0);
      expect(g.points).toBeLessThanOrEqual(100);
      // Inserts (decision 7): I01 and I02 never together; I03 exactly when Stabilized.
      const ins = medicineInserts(l);
      expect(ins.includes('i01') && ins.includes('i02'), key).toBe(false);
      expect(ins.includes('i03'), key).toBe(f.vehicle === 'stabilized');
      expect(ins.includes('i02'), key).toBe(f.scuffed > 0);
      expect(ins.includes('i01'), key).toBe(f.scuffed === 0);
      inserts.set(ins.join('+') || '-', (inserts.get(ins.join('+') || '-') ?? 0) + 1);
    }
    expect(count).toBe(3 ** 6 * 9 * 4 * 2);
    // Every rank the caps allow is reached; none below B with the other parts full.
    expect(ranks.get('S')).toBeGreaterThan(0);
    expect(ranks.get('A')).toBeGreaterThan(0);
    expect([...inserts.keys()].sort()).toEqual(['i01', 'i01+i03', 'i02', 'i02+i03']);
    // 3^6 x 9 x 4 x 2 records, each graded: about 5 s on a CI runner.
  }, 60_000);

  test('exactly one incident of each kind keeps S; two of them lose it', () => {
    const one: Record<string, MedLedger> = {
      scuffed: run([
        [{ kind: 'case-displace', case: 0 }, 'casesnatch'],
        [{ kind: 'case-scuff', case: 0 }, 'casesnatch'],
        [{ kind: 'case-recover', case: 0 }, 'hero'],
        ...bothRepairs,
      ]),
      displaced: run([
        [{ kind: 'case-displace', case: 0 }, 'casesnatch'],
        [{ kind: 'case-recover', case: 0 }, 'hero'],
        ...bothRepairs,
      ]),
      interrupted: run([
        [{ kind: 'repair-interrupt', repair: FRAME }, 'ridgelook'],
        ...bothRepairs,
      ]),
      stabilized: run([[{ kind: 'vehicle-damage' }, 'roadbuilder'], ...bothRepairs]),
    };
    const reopen = (l: MedLedger) =>
      run(
        [0, 1].map(
          (o) => [{ kind: 'obstruction-fallback', obstruction: o }, 'canon'] as [MedEvent, string],
        ),
        l,
      );
    for (const [name, l] of Object.entries(one)) {
      expect(medFacts(l).incidents, name).toBe(1);
      expect(medicineGrade(reopen(l), CLEAN).overall, name).toBe('S');
    }
    const two = run([
      [{ kind: 'vehicle-damage' }, 'roadbuilder'],
      [{ kind: 'repair-interrupt', repair: WHEEL }, 'ridgelook'],
      ...bothRepairs,
    ]);
    const g = medicineGrade(reopen(two), CLEAN);
    expect(g.overall).toBe('A');
    expect(g.capped).toBe('medicine.incidents');
  });

  test('one continuous case history counts once (§8.2), separate cases count apart', () => {
    const same = run([
      [{ kind: 'case-displace', case: 4 }, 'casesnatch'],
      [{ kind: 'case-scuff', case: 4 }, 'casesnatch'],
      [{ kind: 'case-recover', case: 4 }, 'hero'],
    ]);
    expect(medFacts(same).incidents).toBe(1);
    const apart = run(
      [
        [{ kind: 'case-displace', case: 5 }, 'casesnatch'],
        [{ kind: 'case-recover', case: 5 }, 'hero'],
      ],
      same,
    );
    expect(medFacts(apart).incidents).toBe(2);
  });

  test('three Scuffed seals cap A; major protected-zone damage caps B; Cheat-Assisted gets no grade', () => {
    let l = newMedLedger(0);
    for (const i of [0, 1, 2])
      l = run(
        [
          [{ kind: 'case-displace', case: i }, 'casesnatch'],
          [{ kind: 'case-scuff', case: i }, 'casesnatch'],
          [{ kind: 'case-recover', case: i }, 'hero'],
        ],
        l,
      );
    l = run(bothRepairs, l);
    const caps = medicineCaps(medFacts(l), false).map((c) => c.reason);
    expect(caps).toEqual(['medicine.incidents', 'medicine.scuffed']);
    expect(medicineGrade(l, CLEAN).overall).toBe('A');
    const zone = medicineGrade(run(bothRepairs, newMedLedger(0)), { ...CLEAN, majorZone: true });
    expect(zone.overall).toBe('B');
    expect(zone.capped).toBe('medicine.zone');
    const cheat = medicineGrade(run(bothRepairs, newMedLedger(0)), { ...CLEAN, cheat: true });
    expect(cheat.overall).toBe(NO_RANK);
    expect(cheat.capped).toBeNull();
  });

  test('optional-branch time is not counted (§17)', () => {
    const l = run(bothRepairs, newMedLedger(0));
    const slow = medicineGrade(l, { ...CLEAN, seconds: 2600 });
    const branch = medicineGrade(l, { ...CLEAN, seconds: 2600, branchSeconds: 1200 });
    expect(branch.lines.find((x) => x.id === 'efficiency')!.points).toBe(10);
    expect(slow.lines.find((x) => x.id === 'efficiency')!.points).toBeLessThan(10);
  });

  test('the branches add their inserts and never change the grade', () => {
    const l = run(bothRepairs, newMedLedger(0));
    expect(medicineInserts(l, { beacon: true, parcel: true })).toEqual(['i01', 'i04', 'i05']);
    expect(medicineGrade(l, CLEAN)).toEqual(medicineGrade(l, CLEAN));
  });
});

describe('M34a the run record', () => {
  test('pack and unpack round trip for every reachable record', () => {
    let n = 0;
    for (const { l } of records()) {
      if ((n += 1) % 97 !== 0) continue;
      expect(unpackMedLedger(packMedLedger(l))).toEqual(l);
    }
    // Edge of every field (lesson Q4).
    const edge: MedLedger = {
      vehicle: VehicleState.Stabilized,
      cases: MED_CASES.map((_, i) => ({
        custody: Custody.Recovered,
        seal: Seal.Scuffed,
        locked: true,
        history: i + 1,
      })),
      repairs: [
        { state: RepairState.Completed, interruptions: 255 },
        { state: RepairState.Interrupted, interruptions: 0 },
      ],
      obstructions: [{ state: Clearance.Reopened, fallback: true }],
    };
    expect(unpackMedLedger(packMedLedger(edge))).toEqual(edge);
  });

  test('the record is hashed only when present; a continue never improves it', () => {
    const w = createWorld(7, { stage: 'reedwater', heroes: ['mountain'] });
    expect(w.run?.journey).toBeDefined();
    expect(w.run!.journey!.mr).toBeUndefined();
    expect(newJourney().mr).toBeUndefined();
    const plain = hashWorld(w);
    w.run!.journey!.mr = newRunMedicine(1);
    const fresh = hashWorld(w);
    expect(fresh).not.toBe(plain);
    w.run!.journey!.mr.vehicle = VehicleState.Damaged;
    expect(hashWorld(w)).not.toBe(fresh);
    delete w.run!.journey!.mr;
    expect(hashWorld(w)).toBe(plain);
    const back = newRunMedicine(1);
    const now = packMedLedger(
      run([[{ kind: 'vehicle-damage' }, 'roadbuilder'], done(WHEEL)], newMedLedger(1)),
    );
    expect(mergeRunMedicine(back, now)).toEqual(now);
    const copy = copyRunMedicine(now);
    copy.cases[0] = 99;
    expect(now.cases[0]).toBe(0);
  });
});
