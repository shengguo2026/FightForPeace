import { describe, expect, test } from 'vitest';
import { ARENAS } from '../src/enemies/data';
import { CORRIDORS } from '../src/mounted/pursuit';
import { STAGES, exitOpen, restoreCheckpoint, stageResults } from '../src/stage/run';
import { type FrameInput, ItemState, RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { Cheat } from '../src/cheats/cheats';
import { RULES_VERSION } from '../src/replay';
import { Custody, packMedLedger, unpackMedLedger } from '../src/objectives/medledger';
import { isObjective } from '../src/shared/m34';
import {
  HIGHLIGHT_FAMILIES,
  enterMedicine,
  MAX_HIGHLIGHTS,
  keepsMedicine,
  medObstructions,
  mergeMedRoad,
  newMedRoad,
  obstructionBase,
} from '../src/stage/medicineroad';
import { medicineBotInput } from './medicineBot';

/**
 * M34d *The Medicine Road* as a mission (plan
 * docs/superpowers/plans/2026-12-14-m34d-medicine-road-mission.md): the route, the run's
 * Ledger as the authority across beats, the exit and branch rules, the checkpoints and their
 * restore (§23.3), the grade from the live record, the results, the Highlights, determinism.
 */
const MR = STAGES.find((s) => s.id === 'medicineroad')!;
const beatOf = (id: string) => MR.beats.findIndex((b) => b.id === id);
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function world(
  heroes: string[],
  opts: { seed?: number; beat?: number; safe?: boolean; difficulty?: string } = {},
) {
  return createWorld(opts.seed ?? 7, {
    stage: 'medicineroad',
    difficulty: opts.difficulty ?? 'medium',
    heroes,
    ...(opts.beat !== undefined ? { beat: opts.beat } : {}),
    ...(opts.safe === false ? {} : { cheats: { hero: heroes.map(() => SAFE), session: 0 } }),
  });
}

function play(w: World, until: (w: World) => boolean, max = 60 * 60 * 30, n = 1): void {
  // One input per chosen hero (a second input would join a second player).
  for (
    let i = 0;
    i < max && !until(w) && w.run!.phase !== RunPhase.Complete && w.run!.phase !== RunPhase.Defeat;
    i += 1
  )
    step(
      w,
      Array.from({ length: n }, (_, s) => medicineBotInput(w, s, { branches: true })),
    );
}

describe('the route as data', () => {
  test('rules m34d; five links, twelve beats, two branches back to the next mandatory beat', () => {
    expect(RULES_VERSION).toBe('m41b');
    expect(MR.beats.map((b) => b.id)).toEqual([
      'dispatch-test',
      'first-bend',
      'cedar-rest',
      'harrier-run',
      'tunnel-breakdown',
      'beacon',
      'tunnel-exit',
      'viaduct-seizure',
      'turnout-siege',
      'one-more-clinic',
      'road-closure',
      'clinic-gate',
    ]);
    expect(MR.beats[beatOf('tunnel-breakdown')]!.next).toEqual([
      beatOf('beacon'),
      beatOf('tunnel-exit'),
    ]);
    expect(MR.beats[beatOf('turnout-siege')]!.next).toEqual([
      beatOf('one-more-clinic'),
      beatOf('road-closure'),
    ]);
    expect(MR.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'beacon',
      'one-more-clinic',
    ]);
    expect(MR.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'tunnel-breakdown',
      'viaduct-seizure',
      'road-closure',
      'clinic-gate',
    ]);
    // The Harrier Run is a corridor on the council bikes.
    const hr = MR.beats[beatOf('harrier-run')]!;
    expect(hr.corridor).toBe('mr-harrier-run');
    expect(CORRIDORS.some((c) => c.id === hr.corridor)).toBe(true);
  });

  test('append-only load order: the arenas after every Lab room, the corridor last', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.indexOf('mr-dispatch-test');
    expect(first).toBeGreaterThan(ids.indexOf('lab-m34-road-gang'));
    for (const b of MR.beats) if (b.arena >= 0) expect(b.arena).toBeGreaterThanOrEqual(first);
    // M36c appends the Stage 6 Courier Pursuit after it.
    expect(
      CORRIDORS.filter(
        (c) => c.id !== 'pursuit-s6' && c.id !== 'pursuit-s7' && !c.id.startsWith('pursuit-s8'),
      ).at(-1)!.id,
    ).toBe('mr-harrier-run');
  });

  test('only the Medicine Road keeps its record; obstructions are indexed in beat order', () => {
    expect(keepsMedicine(MR)).toBe(true);
    for (const s of STAGES) if (s.id !== 'medicineroad') expect(keepsMedicine(s), s.id).toBe(false);
    expect(medObstructions(MR)).toBe(3);
    expect(obstructionBase(MR, beatOf('first-bend'))).toBe(1);
    expect(obstructionBase(MR, beatOf('tunnel-exit'))).toBe(2);
    const w = world(['mountain']);
    expect(w.run!.journey!.mr!.obstructions.length).toBe(3);
    expect(w.run!.journey!.mrd).toEqual(newMedRoad());
    expect(world(['mountain']).run!.journey!.mrd).toEqual(newMedRoad());
    const other = createWorld(7, {
      stage: 'reedwater',
      difficulty: 'medium',
      heroes: ['mountain'],
    });
    expect(other.run!.journey!.mr).toBeUndefined();
    expect(other.run!.journey!.mrd).toBeUndefined();
  });

  test('every hold and the truck line leave the objectives on the floor', () => {
    for (const b of MR.beats) {
      if (b.arena < 0) continue;
      const w = world(['mountain'], { beat: MR.beats.indexOf(b) });
      step(w, [IDLE]);
      const a = ARENAS[b.arena]!;
      for (const h of a.holds ?? [])
        expect(h.z * 256 + 50 * 256, `${a.id} ${h.id}`).toBeGreaterThanOrEqual(w.bounds.minZ);
      // Recovery nodes on the floor; in convoy rooms breakables keep to the back edge (AF1;
      // Luo's road barriers stand in the lanes on purpose).
      if (a.recovery)
        expect(a.recovery.z * 256, `${a.id} recovery`).toBeGreaterThanOrEqual(w.bounds.minZ);
      for (const k of a.convoy ? (a.scenery?.breakables ?? []) : [])
        expect(k.z <= 760 || k.unbreakable === true, `${a.id} breakable at ${k.x}`).toBe(true);
      // The arena's convoy systems run with the run's Ledger.
      expect(w.m34 !== undefined, a.id).toBe(true);
    }
  });
});

describe('the run Ledger is the authority (§23.3)', () => {
  test('a Displaced case holds the exit and waits at the recovery node of the next room', () => {
    const w = world(['mountain'], { beat: beatOf('cedar-rest') });
    step(w, [IDLE]);
    // A case lost to a carrier earlier in the run.
    const mr = w.run!.journey!.mr!;
    const l = unpackMedLedger(mr);
    l.cases[2] = { ...l.cases[2]!, custody: Custody.Displaced, history: 1 };
    w.run!.journey!.mr = { ...packMedLedger(l), obstructions: mr.obstructions };
    const v = world(['mountain'], { beat: beatOf('cedar-rest') });
    v.run!.journey!.mr = w.run!.journey!.mr;
    // Re-enter the beat with that record.
    enterMedicine(v, MR);
    const s = v.m34!;
    expect(s.ledger.cases[2]!.custody).toBe(Custody.Displaced);
    const k = s.cases.find((c) => c.ledger === 2)!;
    expect(k.racked).toBe(false);
    const item = v.items.find((i) => i.id === k.item)!;
    expect(item.state).toBe(ItemState.Ground);
    const node = ARENAS[MR.beats[beatOf('cedar-rest')]!.arena]!.recovery!;
    expect(item.x).toBe(node.x * 256);
    // The exit waits for it even with the room clear.
    for (const f of v.bodies) if (f.team === 'enemy') f.ko = true;
    expect(exitOpen(v)).toBe(false);
  });

  test('restore never improves: incidents, bikes, Luo and the Highlights stay as they are now', () => {
    const back = newMedRoad();
    const now = newMedRoad();
    now.incidents = 3;
    now.bikes = [{ available: false, stability: 0, parkedAt: 0 }];
    now.luo = 3;
    now.highlights = [{ family: 2, beat: 4, frame: 900 }];
    back.carried = { kit: 1, health: 400, defense: 50, resolve: 60, phase: 1, breaks: 0 };
    const m = mergeMedRoad(back, now);
    expect(m.incidents).toBe(3);
    expect(m.bikes[0]!.available).toBe(false);
    expect(m.luo).toBe(3);
    expect(m.highlights).toHaveLength(1);
    expect(m.carried!.health).toBe(400);
  });

  test('CP1: a continue keeps the Ledger as it is now (nothing reseals or reopens)', () => {
    const w = world(['mountain']);
    play(w, (x) => x.run!.beat === beatOf('tunnel-breakdown') && !!x.run!.checkpoint);
    expect(w.run!.checkpoint!.journey!.mrd).toBeDefined();
    // Worse after the checkpoint: a scuffed seal and an incident.
    const mr = w.run!.journey!.mr!;
    mr.cases[0] = 0x0f;
    w.run!.journey!.mrd!.incidents = 2;
    restoreCheckpoint(w);
    expect(w.run!.journey!.mrd!.incidents).toBe(2);
    expect(w.run!.journey!.mr!.cases[0]).toBe(0x0f);
  });
});

describe('the whole mission (bot, safety cheats)', () => {
  test('solo: both branches, Luo in custody, the delivery, the results', () => {
    const w = world(['mountain']);
    play(w, () => false, 60 * 60 * 40);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    expect(MR.beats[w.run!.beat]!.id).toBe('clinic-gate');
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(true);
    expect(r.overall).toBe('-');
    expect(r.branches.filter((b) => b.outcome === 1).map((b) => b.id)).toEqual([
      'beacon',
      'one-more-clinic',
    ]);
    const m = r.journey!.medicine!;
    expect(m.cases).toHaveLength(6);
    expect(m.cases.every((c) => c.custody !== 'displaced')).toBe(true);
    expect(m.repairs.every((x) => x.state === 'completed')).toBe(true);
    expect(m.vehicle).not.toBe('damaged');
    expect(m.beacon && m.parcel).toBe(true);
    expect(m.inserts).toContain('i04');
    expect(m.inserts).toContain('i05');
    expect(m.luoPhases).toEqual([0, 1, 2]);
    expect(m.luoCustody).toBe(true);
    expect(m.branchSeconds).toBeGreaterThan(0);
    expect(m.bonus).toBe(2 * (MR.branchBonus ?? 0));
    expect(m.highlights.length).toBeLessThanOrEqual(MAX_HIGHLIGHTS);
    const fam = m.highlights.map((h) => h.family);
    expect(new Set(fam).size).toBe(fam.length);
    for (const f of fam) expect(HIGHLIGHT_FAMILIES).toContain(f);
    // The grade reads the live record: four lines in the stage file's order.
    expect(r.grades.map((g) => g.id)).toEqual(['delivery', 'protection', 'mastery', 'efficiency']);
    expect(r.grades[0]!.points).toBe(
      m.parts.cargo + m.parts.vehicle + m.parts.repairs + m.parts.route,
    );
    // A case is never carried out of a room as a weapon.
    expect(w.run!.carry.every((c) => c === null || !isObjective(c.def))).toBe(true);
  }, 1_800_000);

  test('the journey is deterministic and survives a snapshot mid-mission', () => {
    const a = world(['river'], { seed: 5 });
    const b = world(['river'], { seed: 5 });
    play(a, () => false, 60 * 150);
    play(b, () => false, 60 * 150);
    expect(a.run!.beat).toBeGreaterThan(0);
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    for (let i = 0; i < 600; i += 1) {
      const input = [medicineBotInput(a, 0, { branches: true })];
      step(a, input);
      step(c, input);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
  }, 600_000);

  test('declined branches: Council delivery, no beacon, no parcel, nothing in the rank', () => {
    const w = world(['fire']);
    const n = 1;
    for (let i = 0; i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete; i += 1)
      step(
        w,
        Array.from({ length: n }, (_, s) => medicineBotInput(w, s, { branches: false })),
      );
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.branches.filter((b) => b.outcome === 1)).toEqual([]);
    const m = r.journey!.medicine!;
    expect(m.beacon || m.parcel).toBe(false);
    expect(m.inserts).not.toContain('i04');
    expect(m.inserts).not.toContain('i05');
    expect(m.branchSeconds).toBe(0);
    expect(m.bonus).toBe(0);
  }, 1_800_000);
});
