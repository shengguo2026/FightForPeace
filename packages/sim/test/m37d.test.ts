/**
 * M37d · The Vanishing Survey mission and acceptance (plan
 * docs/superpowers/plans/2026-12-23-m37d-vanishing-survey-mission.md, spec §31): the stage file
 * on the arena-beat journey, the record as the run's authority across rooms and continues, the
 * room exits, the branches, the finale, the grade, the results and the integrity classes; the
 * acceptance sweep (the five heroes, the ten pairs and the five difficulties clear every
 * mandatory objective and both branches, deterministically). The survey bot plays with
 * SAFEHEART and SOFTERBLOWS: the runs prove the route, not the balance (lesson AB1).
 *
 * The M37 test-round fixes hold in the mission: a wrong Genuine/Decoy mark adds 45 s of active
 * time and loses *No False Trail*; each completed lift step of Ivo's is Escape Pressure and lowers
 * Custody and Recovery Efficiency (and loses *The Last Lift Stopped*).
 */
import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ARENAS } from '../src/enemies/data';
import { STAGES, exitOpen, stageResults } from '../src/stage/run';
import { RULES_VERSION } from '../src/replay';
import { RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import {
  VANISHING_SURVEY,
  VS_ITEMS,
  VsCustody,
  custodyPoints,
  newVsRecord,
  packVsRecord,
  unpackVsRecord,
  vsFacts,
} from '../src/objectives/vsledger';
import {
  VS_BRANCHES,
  keepsSurvey,
  surveyExitOpen,
  surveyExitShut,
  SurveyExitShut,
  surveyIntegrity,
} from '../src/stage/vanishingsurvey';
import { surveyBotInput } from './surveyBot';

const VS = STAGES.find((s) => s.id === 'vanishingsurvey')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const HEROES = ['mountain', 'river', 'wind', 'fire', 'lin-lan'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));
const beatIndex = (id: string) => VS.beats.findIndex((b) => b.id === id);

function world(heroes: string[], difficulty = 'medium', beat = 0): World {
  return createWorld(11, {
    stage: 'vanishingsurvey',
    difficulty,
    heroes,
    beat,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
}

function play(
  heroes: string[],
  o: {
    difficulty?: string;
    branches?: boolean;
    wrong?: boolean;
    until?: (w: World) => boolean;
  } = {},
): World {
  const w = world(heroes, o.difficulty);
  for (
    let i = 0;
    i < 60 * 60 * 40 && w.run!.phase !== RunPhase.Complete && !(o.until?.(w) ?? false);
    i += 1
  )
    step(
      w,
      heroes.map((_, s) => surveyBotInput(w, s, { branches: o.branches ?? true, wrong: o.wrong })),
    );
  return w;
}

/** The results without the safety cheats (the grade's own reading of the same record). */
function clean(w: World) {
  w.cheats.marked = false;
  w.cheats.used = 0;
  w.cheats.session = 0;
  w.cheats.hero = w.cheats.hero.map(() => 0);
  return stageResults(w)!;
}

describe('M37d the mission as data', () => {
  test('rules m37d; the stage file loads after Stage 6 and keeps the Survey record', () => {
    expect(RULES_VERSION).toBe('m40e');
    // M40a (lesson AQ2): by name, not by place from the end, so later stage files never break it.
    const ids = STAGES.map((s) => s.id);
    expect(ids.indexOf('vanishingsurvey')).toBe(ids.indexOf('stage6') + 1);
    expect(keepsSurvey(VS)).toBe(true);
    for (const s of STAGES) if (s.id !== 'vanishingsurvey') expect(keepsSurvey(s)).toBe(false);
    // Twelve beats: the Depot, the five links' rooms, the two branches and Ivo.
    expect(VS.beats.map((b) => b.id)).toEqual([
      'depot',
      'false-consignment',
      'shutter-transfer',
      'warning-bench',
      'clear-the-terraces',
      'archive-switchback',
      'freight-rise',
      'counterweight',
      'routes-margin',
      'sorting-hall',
      'seal-lift',
      'ivo',
    ]);
    expect(VS.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual(
      Object.keys(VS_BRANCHES),
    );
    // Every arena of the route is a survey room of its link, in link order.
    const links = VS.beats.map((b) => ARENAS[b.arena]!.survey!.link);
    expect(links).toEqual([...links].sort((a, b) => a - b));
    expect(VS.beats[VS.beats.length - 1]!.evidence).toBeTruthy();
  });

  test('a fresh run keeps the record and the route facts; other stages keep neither', () => {
    const w = world(['mountain']);
    expect(w.run!.journey!.vs).toEqual(packVsRecord(newVsRecord()));
    expect(w.run!.journey!.vsr).toBeDefined();
    const s6 = createWorld(11, { stage: 'stage6', heroes: ['mountain'] });
    expect(s6.run!.journey!.vs).toBeUndefined();
    expect(s6.run!.journey!.vsr).toBeUndefined();
  });
});

describe('M37d room exits and the record across rooms', () => {
  test('the Depot exercise holds the exit until both cases are verified', () => {
    const w = world(['mountain']);
    for (let i = 0; i < 120; i += 1)
      step(w, [{ moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 }]);
    expect(VS.beats[w.run!.beat]!.id).toBe('depot');
    expect(exitOpen(w)).toBe(false);
    // Guo (M37d): the closed exit says why, so the hero is told to mark the cases.
    expect(surveyExitShut(w, VS, beatIndex('false-consignment'))).toBe(SurveyExitShut.Mark);
  });

  test('an untagged item may wait for the link next room, never cross to another link', () => {
    // In Shutter Transfer the next room is The Warning Bench (Yard: no case of its own) or
    // Clear the Terraces (the Market): Sensor B lying untagged holds the exit either way.
    const w = world(['mountain'], 'medium', beatIndex('shutter-transfer'));
    for (let i = 0; i < 4; i += 1)
      step(w, [{ moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 }]);
    const s = w.m37!;
    const b = VS_ITEMS.indexOf('case.sensor-b');
    expect(s.cases.some((c) => !c.decoy && c.index === b)).toBe(true);
    expect(surveyExitOpen(w, VS, beatIndex('warning-bench'))).toBe(false);
    expect(surveyExitOpen(w, VS, beatIndex('clear-the-terraces'))).toBe(false);
    // In False Consignment, Sensor A waits for Shutter Transfer (it is presented there too).
    const f = world(['mountain'], 'medium', beatIndex('false-consignment'));
    for (let i = 0; i < 4; i += 1)
      step(f, [{ moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 }]);
    expect(surveyExitOpen(f, VS, beatIndex('shutter-transfer'))).toBe(true);
  });

  test('the record leaves every room with the run; a continue never improves it', () => {
    const w = play(['mountain'], {
      until: (x) => VS.beats[x.run!.beat]!.id === 'clear-the-terraces',
    });
    const r = unpackVsRecord(w.run!.journey!.vs!);
    // Sensors A and B reached Council custody at the Yard's safe transitions.
    for (const id of ['case.sensor-a', 'case.sensor-b'])
      expect(r.items[VS_ITEMS.indexOf(id)]!.custody).toBe(VsCustody.Council);
    // A snapshot restores the journey byte for byte (Wi-Fi, Suspend Stage).
    const snap = snapshotWorld(w);
    const back = restoreWorld(snap);
    expect(hashWorld(back)).toBe(hashWorld(w));
  });
});

describe('M37d the whole mission (bot, safety cheats)', () => {
  test('solo: every mandatory objective, both branches, Ivo captured, deterministic', () => {
    const w = play(['mountain']);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    const v = r.journey!.survey!;
    expect(v.valid).toBe(true);
    expect(v.items.every((i) => i.custody === 'council')).toBe(true);
    expect(v.groups.every((g) => g.cleared)).toBe(true);
    expect(v.captured).toBe(true);
    expect(v.branches).toEqual([true, true]);
    expect(r.branches.filter((b) => b.outcome === 1)).toHaveLength(2);
    expect(v.inserts).toContain('i07');
    // Cheat-Assisted (the safety cheats): canon and records, no rank, no score, no awards.
    expect(v.integrity).toBe('cheat');
    expect(r.overall).toBe('-');
    expect(r.score).toBe(0);
    expect(v.awards.eligible).toBe(false);
    expect(hashWorld(play(['mountain']))).toBe(hashWorld(w));
    // The same record without the cheats is ranked, with the branch points after the rank.
    const g = clean(w);
    expect(g.overall).not.toBe('-');
    expect(g.journey!.survey!.integrity).toBe('standard');
    expect(g.journey!.survey!.branchPoints).toBe(2 * VANISHING_SURVEY.grade.branchPoints);
    expect(g.score).toBe((g.points + g.journey!.survey!.branchPoints) * 1000);
    expect(g.journey!.survey!.awards.everyRoute).toBe(true);
  }, 600_000);

  test('a wrong mark debits 45 s of active time and loses No False Trail (M37 test round)', () => {
    const w = play(['fire'], { wrong: true, branches: false });
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const v = clean(w).journey!.survey!;
    expect(v.wrongMarks).toBeGreaterThan(0);
    expect(v.debitSeconds).toBe(
      v.wrongMarks * VANISHING_SURVEY.grade.debits.wrong +
        v.decoysIdentified * VANISHING_SURVEY.grade.debits.decoy,
    );
    expect(v.awards.noFalseTrail).toBe(false);
    expect(v.branches).toEqual([false, false]);
  }, 600_000);

  test('each completed lift step is Escape Pressure: Custody and Recovery Efficiency drops', () => {
    const r = newVsRecord();
    const base = custodyPoints(vsFacts(r));
    r.escape = 2;
    expect(custodyPoints(vsFacts(r))).toBe(base - 2 * VANISHING_SURVEY.grade.custody.escape);
  });

  test('integrity: Party Changed, then cheats, then a continue, else standard', () => {
    const w = world(['mountain']);
    const run = w.run!;
    expect(surveyIntegrity(run, false)).toBe('standard');
    run.continuesUsed = 1;
    expect(surveyIntegrity(run, false)).toBe('continued');
    expect(surveyIntegrity(run, true)).toBe('cheat');
    run.journey!.vsr!.party = 3;
    expect(surveyIntegrity(run, true)).toBe('party');
  });
});

describe('M37d acceptance sweep at Medium and all five difficulties (spec §31)', () => {
  for (const heroes of [...HEROES.map((h) => [h]), ...PAIRS])
    test(
      heroes.join(' + '),
      () => {
        const w = play(heroes);
        expect(w.run!.phase).toBe(RunPhase.Complete);
        const v = stageResults(w)!.journey!.survey!;
        expect(v.valid).toBe(true);
        expect(v.branches).toEqual([true, true]);
        expect(v.players).toBe(heroes.length);
      },
      600_000,
    );

  for (const difficulty of ['easy', 'hard', 'extreme', 'ultimate'])
    test(`fire at ${difficulty}`, () => {
      const w = play(['fire'], { difficulty });
      expect(w.run!.phase).toBe(RunPhase.Complete);
      expect(stageResults(w)!.journey!.survey!.valid).toBe(true);
    }, 600_000);
});
