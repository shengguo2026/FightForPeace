import { OPS_DATA, OPS_PACKAGES, opsGenerate, opsPackagesOf, opsValidate } from '@ffp/sim';
import {
  OPERATIONS_MUSIC,
  OPS_BOARD_MUSIC,
  completeStage,
  createProfile,
  operationPool,
  opsGeneratedMusic,
  opsPackageCleared,
  type Profile,
} from '../src/index';

/**
 * M41a Random Operations: the frozen package order, pool v2 on fixture profiles (nothing enters
 * before its clear, Curated Missions and Chronicles enter by their clears, the Lab packages never),
 * and the board's music states.
 */
function withStages(...stages: string[]): Profile {
  const p = createProfile('A', 'en', 1000);
  for (const s of stages)
    if (s === 'stage1' || s === 'stage2') completeStage(p, s, null, 1000);
    else p.campaign.completed.push(s);
  return p;
}

test('the package order is frozen (lesson G1: the pool signature bits are saved state)', () => {
  expect(OPS_PACKAGES).toEqual([
    'stage1',
    'stage2',
    'stage3',
    'stage4',
    'stage5',
    'stage6',
    'stage7',
    'stage8',
    'storm',
    'reedwater',
    'medicineroad',
    'vanishingsurvey',
    'roadbetween',
  ]);
});

test('pool v2: nothing before its clear; the signature names the cleared packages', () => {
  const none = operationPool(withStages());
  expect(none.packages).toEqual([]);
  expect(none.arenas).toBe(0);
  expect(none.enemies).toEqual([]);
  const one = operationPool(withStages('stage1'));
  expect(one.packages).toEqual(['stage1']);
  expect(one.signature).toBe(1);
  expect(one.arenas).toBe(2);
  expect(opsPackagesOf(one.signature)).toEqual(['stage1']);
  const two = operationPool(withStages('stage1', 'stage2', 'stage5'));
  expect(two.packages).toEqual(['stage1', 'stage2', 'stage5']);
  expect(two.arenas).toBe(6);
  // Every pool kit's origin is cleared; no Story boss, mount or civilian enters.
  for (const kit of two.enemies) {
    const e = OPS_DATA.enemies.find((x) => x.kit === kit)!;
    expect(two.packages).toContain(e.origin);
    expect(e.exclude).toBeNull();
  }
  expect(two.enemies).not.toContain('marek');
});

test('every playable hero can go on an operation (Guo, 2026-12-30)', () => {
  const heroes = operationPool(withStages('stage1')).heroes;
  expect(heroes).toHaveLength(10);
  expect(heroes).toEqual(
    expect.arrayContaining([
      'mountain',
      'river',
      'wind',
      'fire',
      'lin-lan',
      'kael',
      'soren',
      'chen-yue',
      'young-sheng-guo',
      'liang-zhen',
    ]),
  );
});

test('a Curated Mission or Chronicle enters by its clear; the Lab packages never', () => {
  const p = withStages('stage1');
  for (const pkg of OPS_DATA.packages.filter((x) => x.clear !== 'stage')) {
    expect(opsPackageCleared(p, pkg.id), pkg.id).toBe(false);
    p.missions[pkg.clear] = { clears: 1 } as Profile['missions'][string];
    expect(opsPackageCleared(p, pkg.id), pkg.id).toBe(true);
  }
  expect(opsPackageCleared(p, 'curated.lab-captive-drill')).toBe(false);
  expect(OPS_PACKAGES.some((id) => id.includes('lab'))).toBe(false);
});

test('a Stage 1 profile can generate a valid Defeat operation of its own places', () => {
  const pool = operationPool(withStages('stage1'));
  const m = opsGenerate({
    seed: 12345,
    objective: 'defeat',
    difficulty: 'medium',
    players: 1,
    pool: pool.signature,
  })!;
  expect(m).not.toBeNull();
  expect(m.arena.startsWith('ops-arena.stage1.')).toBe(true);
  expect(opsValidate(m)).toEqual([]);
});

test('the board plays Operations Board, then Operation Assembled or Safeguard Assigned', () => {
  expect(OPS_BOARD_MUSIC).toEqual({ cue: 'mus.ops.board', state: 'loop' });
  expect(opsGeneratedMusic('defeat')).toEqual({ cue: 'mus.ops.board', state: 'assembled' });
  expect(opsGeneratedMusic('safeguard')).toEqual({ cue: 'mus.ops.board', state: 'assigned' });
  const board = OPERATIONS_MUSIC.find((c) => c.id === 'mus.ops.board')!;
  expect(board.states.assembled!.once).toBe(true);
  expect(board.states.assigned!.once).toBe(true);
});
