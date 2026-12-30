import { describe, expect, test } from 'vitest';
import { Cheat, newCheatState } from '../src/cheats/cheats';
import { RULES_VERSION } from '../src/replay';
import { STAGES, restoreCheckpoint, stageResults } from '../src/stage/run';
import {
  S8_BRANCHES,
  S8_REVIEWS,
  confirmStage8Solo,
  keepsStage8,
  rejoinStage8Anchor,
  stage8Integrity,
  stage8Result,
} from '../src/stage/stage8';
import { PkCohortState } from '../src/objectives/intervention';
import { BranchOutcome, RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { peaceBotInput } from './peaceBot';

/**
 * M40f (plan docs/superpowers/plans/2026-12-29-m40f-stage8-stage-ending-and-campaign-completed.md,
 * Tests): Stage 8 *Fight for Peace* on the stage engine. The seven links from the staging area
 * to Rhea's live custody solo and co-op, both branches taken and declined, the seven
 * checkpoints and the restore rules (nothing improves; Rhea restarts from the Command Complex
 * Contained anchor), the snapshot, the grade and the integrity classes (Continued ranked;
 * Cheat-Assisted and Party Changed not) and the achievements' facts.
 */
const S8 = STAGES.find((s) => s.id === 'stage8')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const beatAt = (id: string) => S8.beats.findIndex((b) => b.id === id);
const MAX = 60 * 60 * 40;

const PLAYERS = new WeakMap<World, number>();
function world(
  heroes: string[],
  opts: { beat?: number; cheats?: boolean; difficulty?: string } = {},
): World {
  const w = createWorld(11, {
    stage: 'stage8',
    difficulty: opts.difficulty ?? 'medium',
    heroes,
    ...(opts.beat !== undefined ? { beat: opts.beat } : {}),
    ...(opts.cheats === false ? {} : { cheats: { hero: heroes.map(() => SAFE), session: 0 } }),
  });
  PLAYERS.set(w, heroes.length);
  return w;
}
function frame(w: World, branches = true): void {
  const n = PLAYERS.get(w) ?? 1;
  step(
    w,
    Array.from({ length: n }, (_, s) => peaceBotInput(w, s, { branches })),
  );
}
function play(w: World, until: (w: World) => boolean, max = MAX, branches = true) {
  for (let i = 0; i < max && !until(w); i += 1) frame(w, branches);
}
const done = (w: World) => w.run!.phase === RunPhase.Complete;

describe('M40f the stage file', () => {
  test('fifteen beats: eleven encounters, the staging area, the ride, Rhea and two branches', () => {
    expect(RULES_VERSION).toBe('m40f');
    expect(S8.status).toBeUndefined();
    expect(keepsStage8(S8)).toBe(true);
    expect(S8.roster).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
    expect(S8.beats.map((b) => b.id)).toEqual([
      'staging',
      'open-the-forum-doors',
      'hold-the-public-atrium',
      'protect-the-support-corridor',
      'care-must-continue',
      'preserve-the-physical-record',
      'hold-the-data-spine',
      'accounts-for-every-victim',
      'damons-last-transaction',
      'break-the-command-line',
      'open-the-transport-route',
      'cut-off-the-withdrawal',
      'secure-the-command-floor',
      'end-the-withdrawal',
      'rhea-calder',
    ]);
    // §17: Intervention Begins, Employee Services Secured, Data Spine Secured, Damon in
    // Custody, Operations Yard Secured, Transport Hub Secured, Command Complex Contained; none
    // inside Rhea's fight.
    expect(S8.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'staging',
      'preserve-the-physical-record',
      'damons-last-transaction',
      'break-the-command-line',
      'cut-off-the-withdrawal',
      'secure-the-command-floor',
      'rhea-calder',
    ]);
    expect(S8.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual(
      Object.keys(S8_BRANCHES),
    );
    expect(S8.beats.filter((b) => b.corridor).map((b) => b.corridor)).toEqual(['pursuit-s8']);
    expect(S8.notApplicable).toContain('SAFEPASSAGE');
    // The three review transitions play as the next link's checkpoint commits.
    for (const id of Object.keys(S8_REVIEWS)) expect(S8.beats[beatAt(id)]!.checkpoint).toBe(true);
  });
});

describe('M40f the route', () => {
  test('solo: staging to Rhea in custody, both branches, every leader captured alive', () => {
    const w = world(['mountain']);
    play(w, done);
    expect(done(w)).toBe(true);
    expect(S8.beats[w.run!.beat]!.id).toBe('rhea-calder');
    const r = stageResults(w)!;
    expect(r.branches.map((b) => b.outcome)).toEqual([
      BranchOutcome.Completed,
      BranchOutcome.Completed,
    ]);
    const s8 = r.journey!.stage8!;
    expect(s8.leaders.every((l) => l.captured)).toBe(true);
    expect(s8.branches.every((b) => b.done && !b.skipped)).toBe(true);
    expect(s8.cohorts.every((c) => c.state === 'council-safe')).toBe(true);
    expect(s8.valid).toBe(true);
    // Every ordinary hostile is counted once (custody or fled) across the whole run.
    expect(s8.custody).toBeGreaterThan(0);
    // The safety cheats: Cheat-Assisted (canon and records, no rank, no score, no awards).
    expect(s8.integrity).toBe('cheat');
    expect(r.overall).toBe('-');
    expect(s8.score).toBe(0);
    expect(s8.achievements).toEqual([]);

    // The same record without cheats is ranked (Continued too); Party Changed is not.
    w.cheats = newCheatState();
    let g = stageResults(w)!;
    expect(g.overall).not.toBe('-');
    expect(g.journey!.stage8!.integrity).toBe('standard');
    expect(g.journey!.stage8!.eligible).toBe(true);
    expect(g.journey!.stage8!.achievements).toContain('fight-for-peace');
    expect(g.journey!.stage8!.score).toBeGreaterThan(0);
    // Each branch adds its leaderboard points after the rank.
    expect(g.journey!.stage8!.branchPoints).toBe(10);
    w.run!.continuesUsed = 1;
    g = stageResults(w)!;
    expect(g.overall).not.toBe('-');
    expect(g.journey!.stage8!.integrity).toBe('continued');
    expect(g.journey!.stage8!.achievements).toEqual([]);
    w.run!.continuesUsed = 0;
    confirmStage8Solo(w);
    rejoinStage8Anchor(w);
    g = stageResults(w)!;
    expect(g.overall).toBe('-');
    expect(stage8Integrity(w.run!, false)).toBe('party');
    expect(g.journey!.stage8!.eligible).toBe(false);
  }, 1_800_000);

  test('branches declined: Skipped in the record, the route goes on to Rhea', () => {
    const w = world(['wind'], { difficulty: 'ultimate' });
    play(w, done, MAX, false);
    expect(done(w)).toBe(true);
    const r = stageResults(w)!;
    expect(r.branches.map((b) => b.outcome)).toEqual([
      BranchOutcome.Skipped,
      BranchOutcome.Skipped,
    ]);
    const s8 = r.journey!.stage8!;
    expect(s8.branches.every((b) => b.skipped && !b.done)).toBe(true);
    expect(s8.branchPoints).toBe(0);
    expect(s8.leaders.every((l) => l.captured)).toBe(true);
  }, 1_800_000);

  test('co-op: the pair clears the stage, both heroes counted, deterministic', () => {
    const run = () => {
      const w = world(['river', 'fire'], { difficulty: 'easy' });
      play(w, done);
      return w;
    };
    const w = run();
    expect(done(w)).toBe(true);
    const s8 = stageResults(w)!.journey!.stage8!;
    expect(s8.players).toBe(2);
    expect(s8.leaders.every((l) => l.captured)).toBe(true);
    expect(s8.record.coop).toBeGreaterThan(0);
    expect(hashWorld(run())).toBe(hashWorld(w));
  }, 1_800_000);
});

describe('M40f checkpoints, restore and the snapshot (§17)', () => {
  test('every checkpoint round trip keeps the record (nothing improves; Rhea from the anchor)', () => {
    const w = world(['fire']);
    const restored: string[] = [];
    let last = -1;
    play(w, (x) => {
      const b = x.run!.beat;
      if (b !== last && S8.beats[b]!.checkpoint && x.run!.checkpoint?.beat === b) {
        last = b;
        const anchor = JSON.stringify(x.run!.checkpoint!.journey!.pk);
        for (let i = 0; i < 600; i += 1) frame(x);
        if (x.run!.beat !== b) return done(x);
        const before = x.run!.journey!.pk!;
        restoreCheckpoint(x);
        expect(x.run!.beat).toBe(b);
        const after = x.run!.journey!.pk!;
        if (S8.beats[b]!.id === 'rhea-calder') {
          // Her fight restarts from the Command Complex Contained anchor exactly.
          expect(JSON.stringify(after)).toBe(anchor);
          expect(after.captured[1]).toBe(false);
          expect(after.wearables.some(Boolean)).toBe(false);
          expect(after.answers.some(Boolean)).toBe(false);
        } else {
          // Nothing reopens or improves: cohorts never go back, tokens stay spent, custody kept.
          after.cohorts.forEach((c, i) =>
            expect(c.state).toBeGreaterThanOrEqual(before.cohorts[i]!.state),
          );
          after.tokens.forEach((t, i) => expect(t).toBe(before.tokens[i]));
          after.captured.forEach((c, i) => expect(c).toBe(before.captured[i]));
          expect(after.custody).toBe(before.custody);
        }
        // The room starts from the run's record.
        if (x.m40) expect(x.m40.record.tokens).toEqual(x.run!.journey!.pk!.tokens);
        restored.push(S8.beats[b]!.id);
      }
      return done(x);
    });
    expect(done(w)).toBe(true);
    expect(restored).toEqual(S8.beats.filter((b) => b.checkpoint).map((b) => b.id));
  }, 1_800_000);

  test('a snapshot mid-stage restores the same world (the run record included)', () => {
    const w = world(['kael'], { beat: beatAt('hold-the-data-spine') });
    play(w, (x) => x.frame > 1500, 1600);
    const back = restoreWorld(snapshotWorld(w));
    PLAYERS.set(back, 1);
    expect(back.run!.journey!.pk).toEqual(w.run!.journey!.pk);
    expect(back.run!.journey!.pkr).toEqual(w.run!.journey!.pkr);
    for (let i = 0; i < 120; i += 1) {
      frame(w);
      frame(back);
    }
    expect(hashWorld(back)).toBe(hashWorld(w));
  });

  test('a later room starts from the record the earlier rooms wrote, never a preset', () => {
    const w = world(['mountain'], { beat: beatAt('rhea-calder') });
    // Started here directly, no leader is in custody and no cohort was walked out.
    expect(w.m40!.record.captured.some(Boolean)).toBe(false);
    expect(w.m40!.record.cohorts.every((c) => c.state < PkCohortState.Evacuating)).toBe(true);
    expect(stage8Result(w.run!, true)!.valid).toBe(false);
  });

  test('outside Stage 8 nothing of the record is kept (encoded only when present, P2)', () => {
    const w = createWorld(11, { stage: 'stage7', difficulty: 'medium', heroes: ['river'] });
    expect(w.run!.journey?.pk).toBeUndefined();
    expect(w.run!.journey?.pkr).toBeUndefined();
  });
});
