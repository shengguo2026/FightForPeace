import { describe, expect, test } from 'vitest';
import {
  OPS_GENERATOR_VERSION,
  OPS_PACKAGES,
  opsChecksum,
  opsCode,
  opsGenerate,
  opsSignature,
  opsUsedPackages,
  type OpsDefeatResult,
  type OpsManifest,
} from '@ffp/sim';
import {
  OPS_REWARDS,
  OPS_SAVED_LIMIT,
  createProfile,
  normalizeProfile,
  opsAccess,
  opsDelete,
  opsLobbyBlock,
  opsOf,
  opsRename,
  opsSave,
  opsSaveCopy,
  opsSavedOf,
  opsScoreboard,
  recordOperationRun,
  replayTarget,
  type OpsRunReport,
  type Profile,
} from '../src';

/**
 * M41d (plan docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md; spec
 * §5.5.6 to §5.5.8, §7, §10, §12; review 35 RO-14 to RO-18): saved operations, the Run Archive
 * facts, the Scoreboard categories, rewards under Completion-Bound Integrity, the four
 * Operations achievements, the spoiler-safe missing-content report, the archive replay and the
 * Wi-Fi readiness check.
 */
const ALL = opsSignature(OPS_PACKAGES);
const STAGES = ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6', 'stage7', 'stage8'];

function profile(stages = STAGES, missions = true): Profile {
  const p = createProfile('Test', 'en', 1000);
  p.campaign.completed = [...stages];
  if (missions)
    for (const id of [
      'curated.storm-over-qinglan',
      'curated.no-escape-at-reedwater',
      'curated.medicine-road',
      'curated.vanishing-survey',
      'chronicle.road-between',
    ])
      p.missions[id] = {
        clears: 1,
        bestGrade: 'A',
        bestTimeFrames: 1,
        highestDifficulty: 'medium',
        lastPlayedAt: 1,
      };
  return p;
}

function gen(seed: number, o: Partial<Parameters<typeof opsGenerate>[0]> = {}): OpsManifest {
  const m = opsGenerate({
    seed,
    objective: 'defeat',
    difficulty: 'medium',
    players: 1,
    pool: ALL,
    ...o,
  });
  if (!m) throw new Error('no manifest');
  return m;
}

function result(
  m: OpsManifest,
  o: {
    outcome?: 'cleared' | 'failed';
    rank?: string;
    points?: number;
    cheat?: boolean;
    band?: number;
  } = {},
): OpsDefeatResult {
  const rank = o.rank ?? 'B';
  return {
    outcome: o.outcome ?? 'cleared',
    acts: m.acts.length,
    clean: m.acts.length,
    scenery: { intact: 2, of: 2 },
    activeSeconds: 600,
    targetSeconds: 720,
    lostPercent: 30,
    defeated: 20,
    surrendered: 2,
    withdrawn: 3,
    caches: [[1, 0, 0]],
    cheat: !!o.cheat,
    ledger: {
      lines: [],
      points: o.points ?? 70,
      overall: o.outcome === 'failed' ? '-' : rank,
      capped: null,
    },
    ...(m.objective === 'safeguard'
      ? {
          guard: {
            target: m.target!,
            person: true,
            band: o.band ?? 0,
            worst: o.band ?? 0,
            started: 4,
            completed: o.band ?? 0,
            interrupted: 4 - (o.band ?? 0),
            stabilized: false,
            lost: false,
          },
        }
      : {}),
  };
}

function report(m: OpsManifest, r: OpsDefeatResult, o: Partial<OpsRunReport> = {}): OpsRunReport {
  return {
    manifest: m,
    result: r,
    heroes: ['mountain'],
    hero: 'mountain',
    loadout: 'standard',
    labels: r.cheat ? ['cheat-assisted'] : [],
    gameVersion: '0.41.4',
    shared: false,
    name: '',
    ...o,
  };
}

describe('saved operations (§5.5.7)', () => {
  test('Save Operation, Update Name, Save as Copy and Delete; names are sanitized', () => {
    const p = profile();
    const m = gen(1);
    const s = opsSave(p, m, '  Night <shift> ', 'generated', 5)!;
    expect(s.name).toBe('Night shift');
    expect(opsSavedOf(p, m)?.id).toBe(s.id);
    expect(opsRename(p, s.id, 'Dawn')).toBe(true);
    expect(opsOf(p).saved[0]!.name).toBe('Dawn');
    const c = opsSaveCopy(p, s.id, '', 6)!;
    expect(c.id).not.toBe(s.id);
    expect(c.name).toBe('Dawn');
    expect(opsOf(p).saved).toHaveLength(2);
    expect(opsDelete(p, s.id)).toBe(true);
    expect(opsOf(p).saved.map((x) => x.id)).toEqual([c.id]);
  });

  test('at most 50; saving pays nothing', () => {
    const p = profile();
    for (let i = 0; i < OPS_SAVED_LIMIT; i += 1)
      expect(opsSave(p, gen(i + 10), '', 'generated', i)).not.toBeNull();
    expect(opsSave(p, gen(99), '', 'generated', 99)).toBeNull();
    expect(p.progress.credits).toBe(0);
  });

  test('a save keeps its manifests through a reload; a legacy one stays as it is', () => {
    const p = profile();
    const m = gen(2);
    const old = { ...gen(3), generator: OPS_GENERATOR_VERSION - 1 };
    opsSave(p, m, 'A', 'code', 1);
    opsSave(p, old, 'B', 'file', 2);
    const back = normalizeProfile(JSON.parse(JSON.stringify(p)));
    expect(back.operations!.saved.map((s) => [s.name, s.source])).toEqual([
      ['B', 'file'],
      ['A', 'code'],
    ]);
    expect(back.operations!.saved[0]!.manifest).toEqual(old);
    const bad = JSON.parse(JSON.stringify(p));
    bad.operations.saved[0].manifest.seed = 'x';
    expect(normalizeProfile(bad).operations!.saved).toHaveLength(1);
  });
});

describe('rewards and records (§5.5.6, §5.5.8, RO-16, RO-17)', () => {
  test('a clear pays completion, the category first clear and the rank; the archive keeps the facts', () => {
    const p = profile();
    const m = gen(100);
    const s = recordOperationRun(p, report(m, result(m, { rank: 'A', points: 80 })), 50);
    expect(s.withheld).toBeNull();
    expect(s.lines.map((l) => l.id)).toEqual(['completion', 'firstClear', 'rank', 'achievement']);
    expect(s.firstClear).toBe(true);
    expect(s.achievements).toEqual(['ach.ops.line-held']);
    const e = p.runArchive[0]!;
    expect([e.mode, e.canon, e.contentId, e.grade, e.points]).toEqual([
      'operation',
      'generated',
      'operation.defeat',
      'A',
      80,
    ]);
    expect(e.ops!.code).toBe(opsCode(m));
    expect(e.ops!.checksum).toBe(opsChecksum(m));
    expect(e.ops!.seed).toBe(m.seed);
    expect(p.progress.credits).toBe(s.total);
    expect(opsScoreboard(p).map((x) => x.category)).toEqual(['defeat.solo.medium.standard']);
    expect(normalizeProfile(JSON.parse(JSON.stringify(p))).runArchive[0]!.ops).toEqual(e.ops);
  });

  test('the same operation again pays completion only; a better rank pays the difference', () => {
    const p = profile();
    const m = gen(101);
    recordOperationRun(p, report(m, result(m, { rank: 'B' })), 1);
    const again = recordOperationRun(p, report(m, result(m, { rank: 'B' })), 2);
    expect(again.lines.map((l) => l.id)).toEqual(['completion']);
    const better = recordOperationRun(p, report(m, result(m, { rank: 'S', points: 95 })), 3);
    const rank = better.lines.find((l) => l.id === 'rank')!;
    expect(rank.amount).toBe(OPS_REWARDS.rank.S! - OPS_REWARDS.rank.B!);
    expect(better.newBest).toBe(true);
    expect(better.previousRank).toBe('B');
  });

  test('the first-clear bonus is per objective, difficulty and player count, never per seed', () => {
    const p = profile();
    const a = gen(200);
    const b = gen(201);
    expect(recordOperationRun(p, report(a, result(a)), 1).firstClear).toBe(true);
    expect(recordOperationRun(p, report(b, result(b)), 2).firstClear).toBe(false);
    const hard = gen(202, { difficulty: 'hard' });
    expect(recordOperationRun(p, report(hard, result(hard)), 3).firstClear).toBe(true);
  });

  test('a failure or a Cheat-Assisted run pays nothing and keeps no record', () => {
    const p = profile();
    const m = gen(300);
    const f = recordOperationRun(p, report(m, result(m, { outcome: 'failed' })), 1);
    expect(f.withheld).toBe('failed');
    expect(f.total).toBe(0);
    expect(p.runArchive[0]!.outcome).toBe('failed');
    expect(p.runArchive[0]!.grade).toBeNull();
    const c = recordOperationRun(p, report(m, result(m, { cheat: true, rank: 'S' })), 2);
    expect(c.withheld).toBe('cheat');
    expect(p.runArchive[0]!.labels).toEqual(['cheat-assisted']);
    expect(p.runArchive[0]!.grade).toBeNull();
    expect(p.progress.credits).toBe(0);
    expect(opsScoreboard(p)).toEqual([]);
    expect(p.progress.achievements).toEqual({});
    expect(p.progress.claimed).toEqual([]);
  });

  test('records of each loadout category and player profile are separate', () => {
    const p = profile();
    const m = gen(400);
    recordOperationRun(p, report(m, result(m)), 1);
    recordOperationRun(p, report(m, result(m), { loadout: 'open' }), 2);
    const co = gen(400, { players: 2 });
    recordOperationRun(p, report(co, result(co), { heroes: ['mountain', 'river'] }), 3);
    expect(opsScoreboard(p).map((x) => x.category)).toEqual([
      'defeat.solo.medium.standard',
      'defeat.solo.medium.open',
      'defeat.coop.medium.standard',
    ]);
    expect(Object.keys(opsOf(p).best)).toHaveLength(3);
  });

  test('Hero Mastery is bounded: less than a stage clear', () => {
    const p = profile();
    const m = gen(500);
    const s = recordOperationRun(p, report(m, result(m, { rank: 'S' })), 1);
    expect(s.mastery.gained).toBe(OPS_REWARDS.mastery.clear + 3 * OPS_REWARDS.mastery.perRank);
    expect(s.mastery.gained).toBeLessThan(100);
  });
});

describe('the four Operations achievements (RO-18)', () => {
  test('The Line Held, Help Arrived only in the top band, Seasoned on Hard for both, Shared Duty', () => {
    const p = profile();
    const d = gen(600);
    recordOperationRun(p, report(d, result(d)), 1);
    expect(Object.keys(p.progress.achievements)).toEqual(['ach.ops.line-held']);
    const g = gen(601, { objective: 'safeguard' });
    recordOperationRun(p, report(g, result(g, { band: 1 })), 2);
    expect(p.progress.achievements['ach.ops.help-arrived']).toBeUndefined();
    recordOperationRun(p, report(g, result(g, { band: 0 })), 3);
    expect(p.progress.achievements['ach.ops.help-arrived']).toBe(3);
    const hd = gen(602, { difficulty: 'hard' });
    recordOperationRun(p, report(hd, result(hd)), 4);
    expect(p.progress.achievements['ach.ops.seasoned']).toBeUndefined();
    const hs = gen(603, { difficulty: 'extreme', objective: 'safeguard' });
    recordOperationRun(p, report(hs, result(hs, { band: 2 })), 5);
    expect(p.progress.achievements['ach.ops.seasoned']).toBe(5);
    expect(p.progress.achievements['ach.ops.shared-duty']).toBeUndefined();
    recordOperationRun(p, report(d, result(d), { shared: true }), 6);
    expect(p.progress.achievements['ach.ops.shared-duty']).toBe(6);
  });

  test('a Cheat-Assisted or failed shared operation earns none', () => {
    const p = profile();
    const d = gen(610);
    recordOperationRun(p, report(d, result(d, { cheat: true }), { shared: true }), 1);
    recordOperationRun(p, report(d, result(d, { outcome: 'failed' }), { shared: true }), 2);
    expect(p.progress.achievements).toEqual({});
  });
});

describe('access, the missing-content report and the archive replay (§5.5.7, §19.4)', () => {
  test('a profile that has not cleared the content gets spoiler-safe hints only', () => {
    const m = gen(700, { pool: opsSignature(['stage1', 'stage6']) });
    expect(opsUsedPackages(m)).toContain('stage6');
    const p = profile(['stage1', 'stage2'], false);
    const a = opsAccess(p, m);
    expect(a.playable).toBe(false);
    expect(a.missing).toEqual([{ kind: 'stage', n: 6 }]);
    const all = profile();
    expect(opsAccess(all, m).playable).toBe(true);
  });

  test('a mission not yet on the Hub is named by the stage that opens it', () => {
    const m = gen(701, {
      pool: opsSignature(['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'medicineroad']),
    });
    if (!opsUsedPackages(m).includes('medicineroad'))
      throw new Error('seed 701 draws no Medicine Road content');
    expect(
      opsAccess(profile(['stage1', 'stage2', 'stage3', 'stage4'], false), m).missing,
    ).toContainEqual({
      kind: 'stage',
      n: 5,
    });
    expect(opsAccess(profile(STAGES, false), m).missing).toEqual([
      { kind: 'mission', id: 'curated.medicine-road' },
    ]);
  });

  test('an archived operation replays from its code with the same manifest', () => {
    const p = profile();
    const m = gen(800, { objective: 'safeguard', players: 2 });
    recordOperationRun(p, report(m, result(m), { heroes: ['mountain', 'river'], name: 'Hold' }), 1);
    const t = replayTarget(p, p.runArchive[0]!);
    expect(t.kind).toBe('operation');
    if (t.kind === 'operation') {
      expect(opsChecksum(t.manifest)).toBe(opsChecksum(m));
      expect([t.heroes, t.players, t.name]).toEqual([['mountain', 'river'], 2, 'Hold']);
    }
    const bare = profile(['stage1'], false);
    bare.runArchive = p.runArchive;
    expect(replayTarget(bare, p.runArchive[0]!)).toEqual({ kind: 'blocked', reason: 'locked' });
    p.runArchive[0]!.ops!.checksum += 1;
    expect(replayTarget(p, p.runArchive[0]!)).toEqual({ kind: 'blocked', reason: 'unknown' });
  });
});

describe('Wi-Fi readiness (RO-24)', () => {
  const m = gen(900, { players: 2 });
  const op = { manifest: m, generator: m.generator, pool: m.pool, checksum: opsChecksum(m) };

  test('the same manifest is ready; another version, checksum or pool is not', () => {
    expect(opsLobbyBlock(profile(), op)).toBeNull();
    expect(opsLobbyBlock(profile(), { ...op, generator: op.generator + 1 })).toEqual({
      reason: 'version',
    });
    expect(opsLobbyBlock(profile(), { ...op, checksum: op.checksum ^ 1 })).toEqual({
      reason: 'manifest',
    });
    expect(opsLobbyBlock(profile(), { ...op, pool: 1 })).toEqual({ reason: 'manifest' });
  });

  test('an edited manifest with a matching checksum still fails the static check', () => {
    const edited = structuredClone(m);
    edited.acts[1]!.units[0]!.count += 3;
    expect(
      opsLobbyBlock(profile(), { ...op, manifest: edited, checksum: opsChecksum(edited) }),
    ).toEqual({ reason: 'manifest' });
  });

  test('unknown content and uncleared content block readiness, spoiler-safely', () => {
    const odd = structuredClone(m);
    odd.acts[0]!.units[0]!.kit = 'kit-from-the-future';
    expect(
      opsLobbyBlock(profile(), { ...op, manifest: odd, checksum: opsChecksum(odd) })?.reason,
    ).toBe('content');
    const b = opsLobbyBlock(profile(['stage1'], false), op);
    expect(b?.reason).toBe('missing');
    if (b?.reason === 'missing')
      for (const h of b.missing) expect(Object.keys(h).sort()).not.toContain('kit');
  });
});
