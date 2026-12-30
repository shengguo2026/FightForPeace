import { describe, expect, test } from 'vitest';
import { Cheat, newCheatState } from '../src/cheats/cheats';
import { HEROES, heroOffered } from '../src/combat/roster';
import { RULES_VERSION } from '../src/replay';
import { STAGES, restoreCheckpoint, stageResults } from '../src/stage/run';
import {
  S7_BRANCHES,
  Stage7ExitShut,
  confirmStage7Solo,
  keepsStage7,
  rejoinStage7Anchor,
  stage7ExitShut,
  stage7Integrity,
} from '../src/stage/stage7';
import { HlLedgerState } from '../src/objectives/hlledger';
import { BranchOutcome, RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { hiddenLedgerBotInput } from './hiddenLedgerBot';

/**
 * M39e (plan docs/superpowers/plans/2026-12-27-m39e-stage7-stage-and-acceptance.md, Tests):
 * Stage 7 *The Hidden Ledger* on the stage engine. The route from the Forward Office to
 * Silas's custody solo and co-op, both branches taken and declined, the checkpoints and the
 * restore invariants (nothing improves; Silas restarts from the Three Keys anchor), the
 * snapshot, the grade and the integrity classes (Continued ranked; Cheat-Assisted and Party
 * Changed not), the achievements' facts, and Kael's offer rule.
 */
const S7 = STAGES.find((s) => s.id === 'stage7')!;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
const beatAt = (id: string) => S7.beats.findIndex((b) => b.id === id);

const PLAYERS = new WeakMap<World, number>();
function world(
  heroes: string[],
  opts: { beat?: number; cheats?: boolean; difficulty?: string } = {},
): World {
  const w = createWorld(11, {
    stage: 'stage7',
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
    Array.from({ length: n }, (_, s) => hiddenLedgerBotInput(w, s, { branches })),
  );
}
function play(w: World, until: (w: World) => boolean, max = 60 * 60 * 40, branches = true) {
  for (let i = 0; i < max && !until(w); i += 1) frame(w, branches);
}
const done = (w: World) => w.run!.phase === RunPhase.Complete;

describe('M39e the stage file', () => {
  test('thirteen beats: nine encounters, the ride, Silas and two branches; five checkpoints', () => {
    expect(RULES_VERSION).toBe('m40f');
    expect(S7.status).toBeUndefined();
    expect(keepsStage7(S7)).toBe(true);
    expect(S7.roster).toEqual(['mountain', 'river', 'wind', 'fire', 'kael']);
    expect(S7.beats.map((b) => b.id)).toEqual([
      'forward-office',
      'safe-route',
      'voices-behind-the-door',
      'acquisition-ledger',
      'cleanup-convoy',
      'dispatch-floor',
      'orders-in-transit',
      'routes-of-the-forgotten',
      'public-wing',
      'strategy-index',
      'hidden-ledger',
      'three-keys',
      'silas-kern',
    ]);
    // CP1 Forward Office Departure, CP2 Consultancy Secured, CP3 Freight Exchange Secured,
    // CP4 Public Wing Cleared, CP5 Three Keys Authenticated: each taken as the next beat starts.
    expect(S7.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'safe-route',
      'cleanup-convoy',
      'public-wing',
      'hidden-ledger',
      'silas-kern',
    ]);
    expect(S7.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual(
      Object.keys(S7_BRANCHES),
    );
    expect(S7.beats.filter((b) => b.corridor).map((b) => b.corridor)).toEqual(['pursuit-s7']);
    expect(S7.notApplicable).toContain('SAFEPASSAGE');
  });

  test('Kael: offered in Story and the Chapter Challenge of a stage that lists him', () => {
    const kael = HEROES.find((h) => h.id === 'kael')!;
    expect(heroOffered(kael, 'story', { roster: S7.roster })).toBe(true);
    expect(heroOffered(kael, 'challenge', { roster: S7.roster })).toBe(true);
    // Not in a stage that does not list him, and Curated Missions still wait for Stage 7.
    const s6 = STAGES.find((s) => s.id === 'stage6')!;
    expect(heroOffered(kael, 'story', { roster: s6.roster })).toBe(false);
    expect(heroOffered(kael, 'curated', { unlocked: ['kael'] })).toBe(false);
    expect(heroOffered(kael, 'curated', { unlocked: ['kael'], cleared: ['stage7'] })).toBe(true);
  });
});

describe('M39e the route', () => {
  test('solo: the Forward Office to Silas in custody, both branches, the records authenticated', () => {
    const w = world(['mountain']);
    play(w, done);
    expect(done(w)).toBe(true);
    expect(S7.beats[w.run!.beat]!.id).toBe('silas-kern');
    const r = stageResults(w)!;
    expect(r.branches.map((b) => b.outcome)).toEqual([
      BranchOutcome.Completed,
      BranchOutcome.Completed,
    ]);
    const s7 = r.journey!.stage7!;
    expect(s7.ledgers.every((l) => l.state === 'authenticated')).toBe(true);
    expect(s7.groups.every((g) => g.state === 'council-safe')).toBe(true);
    expect(s7.branches.every((b) => b.done && !b.skipped)).toBe(true);
    expect(s7.captured).toBe(true);
    // The crew is counted once each (custody or fled), across the whole run.
    expect(s7.custody).toBeGreaterThan(0);
    // The safety cheats: Cheat-Assisted (canon and records, no rank, no score, no awards).
    expect(s7.integrity).toBe('cheat');
    expect(r.overall).toBe('-');
    expect(s7.awards.eligible).toBe(false);

    // The same record without cheats is ranked (Continued too); Party Changed is not.
    w.cheats = newCheatState();
    let g = stageResults(w)!;
    expect(g.overall).not.toBe('-');
    expect(g.journey!.stage7!.integrity).toBe('standard');
    expect(g.journey!.stage7!.awards.eligible).toBe(true);
    expect(g.journey!.stage7!.awards.voices).toBe(true);
    expect(g.journey!.stage7!.awards.routes).toBe(true);
    expect(g.journey!.stage7!.awards.manyWitnesses).toBe(true);
    w.run!.continuesUsed = 1;
    g = stageResults(w)!;
    expect(g.overall).not.toBe('-');
    expect(g.journey!.stage7!.integrity).toBe('continued');
    w.run!.continuesUsed = 0;
    confirmStage7Solo(w);
    rejoinStage7Anchor(w);
    g = stageResults(w)!;
    expect(g.overall).toBe('-');
    expect(stage7Integrity(w.run!, false)).toBe('party');
    expect(g.journey!.stage7!.awards.eligible).toBe(false);
  }, 1_800_000);

  test('branches declined: Skipped in the record, the route goes on to Silas', () => {
    const w = world(['wind']);
    play(w, done, 60 * 60 * 40, false);
    expect(done(w)).toBe(true);
    const r = stageResults(w)!;
    expect(r.branches.map((b) => b.outcome)).toEqual([
      BranchOutcome.Skipped,
      BranchOutcome.Skipped,
    ]);
    expect(r.journey!.stage7!.branches.every((b) => b.skipped)).toBe(true);
    expect(r.journey!.stage7!.groups.find((g) => g.id === 'group.supplemental')!.state).not.toBe(
      'council-safe',
    );
    expect(r.journey!.stage7!.captured).toBe(true);
  }, 1_800_000);

  test('co-op without cheats: the pair clears the stage, ranked, deterministic', () => {
    const run = () => {
      const w = world(['river', 'fire'], { cheats: false, difficulty: 'easy' });
      play(w, done);
      return w;
    };
    const w = run();
    expect(done(w)).toBe(true);
    const r = stageResults(w)!;
    expect(r.overall).not.toBe('-');
    expect(r.journey!.stage7!.players).toBe(2);
    expect(['standard', 'continued']).toContain(r.journey!.stage7!.integrity);
    expect(hashWorld(run())).toBe(hashWorld(w));
  }, 1_800_000);
});

describe('M39e checkpoints, restore and the snapshot (§15)', () => {
  test('every checkpoint round trip keeps the record (nothing improves; Silas from the anchor)', () => {
    const w = world(['fire']);
    const restored: string[] = [];
    let last = -1;
    play(w, (x) => {
      const b = x.run!.beat;
      if (b !== last && S7.beats[b]!.checkpoint && x.run!.checkpoint?.beat === b) {
        last = b;
        const anchor = JSON.stringify(x.run!.checkpoint!.journey!.hl);
        for (let i = 0; i < 600; i += 1) frame(x);
        if (x.run!.beat !== b) return done(x);
        const before = x.run!.journey!.hl!;
        restoreCheckpoint(x);
        expect(x.run!.beat).toBe(b);
        const after = x.run!.journey!.hl!;
        if (S7.beats[b]!.id === 'silas-kern') {
          // His fight restarts from the Three Keys anchor exactly.
          expect(JSON.stringify(after)).toBe(anchor);
          expect(after.captured).toBe(false);
          expect(after.purge).toBe(0);
        } else {
          // Nothing reopens or improves: every ledger and group is where the attempt left it.
          after.ledgers.forEach((l, i) => expect(l.state).toBe(before.ledgers[i]!.state));
          after.groups.forEach((g, i) =>
            expect(g.state).toBeGreaterThanOrEqual(before.groups[i]!.state),
          );
          expect(after.custody).toBe(before.custody);
        }
        // The room starts from the run's record.
        if (x.m39) expect(x.m39.record.ledgers).toEqual(x.run!.journey!.hl!.ledgers);
        restored.push(S7.beats[b]!.id);
      }
      return done(x);
    });
    expect(done(w)).toBe(true);
    expect(restored).toEqual([
      'safe-route',
      'cleanup-convoy',
      'public-wing',
      'hidden-ledger',
      'silas-kern',
    ]);
  }, 1_800_000);

  test('a snapshot mid-stage restores the same world (the run record included)', () => {
    const w = world(['kael'], { beat: beatAt('dispatch-floor') });
    play(w, (x) => x.frame > 1500, 1600);
    const back = restoreWorld(snapshotWorld(w));
    PLAYERS.set(back, 1);
    expect(back.run!.journey!.hl).toEqual(w.run!.journey!.hl);
    expect(back.run!.journey!.hlr).toEqual(w.run!.journey!.hlr);
    for (let i = 0; i < 120; i += 1) {
      frame(w);
      frame(back);
    }
    expect(hashWorld(back)).toBe(hashWorld(w));
  });

  test('a later room starts from the record the earlier rooms wrote, never a preset', () => {
    const w = world(['mountain'], { beat: beatAt('three-keys') });
    // Started here directly, the records are not secured: the keys cannot be aligned and the
    // exit says why.
    expect(w.m39!.record.ledgers.every((l) => l.state < HlLedgerState.Secured)).toBe(true);
    expect(stage7ExitShut(w)).toBe(Stage7ExitShut.Keys);
  });
});
