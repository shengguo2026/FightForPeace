import { describe, expect, test } from 'vitest';
import {
  ENEMIES,
  OPS_DATA,
  OPS_PACKAGES,
  OPS_SEED_LIMIT,
  PROFILES,
  opsArenas,
  opsCanonical,
  opsChecksum,
  opsGenerate,
  opsHash,
  opsIds,
  opsKitsFor,
  opsNext,
  opsPackagesOf,
  opsRng,
  opsSignature,
  opsSubSeed,
  opsValidate,
  type OpsManifest,
} from '../src';

/**
 * M41a (spec §19, review 36 checks 2 to 6, 8 and 10; plan decisions 1 to 3): the operation
 * data, the generator's own PRNG, the sub-seeds, the act rules, reading d, the canonical form
 * and the static check's refusals.
 */
const ALL = opsSignature(OPS_PACKAGES);
const req = (o: Partial<Parameters<typeof opsGenerate>[0]> = {}) => ({
  seed: 0x12_3456_789a,
  objective: 'defeat' as const,
  difficulty: 'medium',
  players: 1,
  pool: ALL,
  ...o,
});

describe('operation data', () => {
  test('the pool packages keep their frozen bit order (append only, RO-14)', () => {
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
    expect(opsSignature(['stage1'])).toBe(1);
    expect(opsSignature(['roadbetween', 'stage1'])).toBe(1 + 2 ** 12);
    expect(opsPackagesOf(opsSignature(['storm', 'stage3']))).toEqual(['stage3', 'storm']);
  });

  test('21 arena profiles: two per Story stage, one per mission; Stage 5 is historical and Defeat only', () => {
    expect(OPS_DATA.arenas).toHaveLength(21);
    for (const p of OPS_PACKAGES) {
      const n = OPS_DATA.arenas.filter((a) => a.origin === p).length;
      expect(n, p).toBe(p.startsWith('stage') ? 2 : 1);
    }
    for (const a of OPS_DATA.arenas.filter((x) => x.origin === 'stage5')) {
      expect(a.tags).toContain('historical');
      expect(a.objectives).toEqual(['defeat']);
    }
  });

  test('one row per enemy kit; opsRole and objectiveAttacker follow the kit role (RO-3, reading a)', () => {
    const bases = ENEMIES.map((k, i) => ({ id: k.id, role: PROFILES[i]?.role ?? null }));
    for (const e of OPS_DATA.enemies) {
      const k = bases.find((b) => b.id === e.kit);
      expect(k, e.kit).toBeDefined();
      expect(e.role, e.kit).toBe(k!.role);
      if (e.kit === 'torch') expect(e.opsRole).toBe('core');
      else if (e.role === 'pressure') expect(e.opsRole, e.kit).toBe('core');
      else if (e.role === 'flanker') expect(e.opsRole, e.kit).toBe('complement');
      else if (e.role === 'elite' || e.role === 'commander') expect(e.opsRole, e.kit).toBe('elite');
      expect(e.objectiveAttacker, e.kit).toBe(
        e.role === 'pressure' || e.role === 'flanker' || e.role === 'objective',
      );
      // Every boss is story-bound and never enters (review 36 check 4).
      if (e.role === 'boss') expect(['story', 'lab'], e.kit).toContain(e.exclude);
    }
  });
});

describe('PRNG and sub-seeds', () => {
  test('sfc32 gives the recorded sequence', () => {
    const r = opsRng(1);
    const seq = [opsNext(r), opsNext(r), opsNext(r), opsNext(r)];
    expect(seq).toEqual(seq.map((x) => x >>> 0));
    const again = opsRng(1);
    expect([opsNext(again), opsNext(again), opsNext(again), opsNext(again)]).toEqual(seq);
    expect(opsNext(opsRng(2))).not.toBe(seq[0]);
  });

  test('a sub-seed changes with every part of the request and with the label', () => {
    const base = opsSubSeed(req(), 'arena');
    expect(opsSubSeed(req(), 'act1')).not.toBe(base);
    expect(opsSubSeed(req({ seed: 0x12_3456_789b }), 'arena')).not.toBe(base);
    // The high byte of the 40-bit seed counts too.
    expect(opsSubSeed(req({ seed: 0x13_3456_789a }), 'arena')).not.toBe(base);
    expect(opsSubSeed(req({ difficulty: 'hard' }), 'arena')).not.toBe(base);
    expect(opsSubSeed(req({ players: 2 }), 'arena')).not.toBe(base);
    expect(opsSubSeed(req({ objective: 'safeguard' }), 'arena')).not.toBe(base);
    expect(opsSubSeed(req({ pool: ALL - 1 }), 'arena')).not.toBe(base);
    expect(opsHash('a', 'b')).not.toBe(opsHash('ab'));
  });
});

describe('the generator', () => {
  test('the same request twice gives the same manifest; another difficulty another one (§5.5.2)', () => {
    const a = opsGenerate(req())!;
    expect(opsCanonical(opsGenerate(req())!)).toBe(opsCanonical(a));
    const b = opsGenerate(req({ difficulty: 'hard' }))!;
    expect(b.seed).toBe(a.seed);
    expect(opsCanonical(b)).not.toBe(opsCanonical(a));
    const c = opsGenerate(req({ players: 2 }))!;
    expect(opsCanonical(c)).not.toBe(opsCanonical(a));
  });

  test('the manifest holds ids only, never indices (lesson G1)', () => {
    for (const objective of ['defeat', 'safeguard'] as const) {
      const m = opsGenerate(req({ objective }))!;
      for (const id of opsIds(m)) expect(typeof id).toBe('string');
      expect(m.arena).toMatch(/^ops-arena\./);
      if (objective === 'safeguard') expect(m.target).toMatch(/^ops-target\./);
      else expect(m.target).toBeNull();
      expect(m.acts).toHaveLength(objective === 'defeat' ? 5 : 3);
      expect(opsChecksum(m)).toBe(opsHash(opsCanonical(m)));
    }
  });

  test('Stage 1 alone: its two arenas, its own roles, the base outfit', () => {
    const pool = opsSignature(['stage1']);
    for (const objective of ['defeat', 'safeguard'] as const)
      for (let seed = 0; seed < 40; seed += 1) {
        const m = opsGenerate(req({ objective, seed, pool }))!;
        expect(m.arena.startsWith('ops-arena.stage1.')).toBe(true);
        expect(m.outfit).toBe('base');
        for (const a of m.acts)
          for (const u of a.units)
            expect(OPS_DATA.enemies.find((e) => e.kit === u.kit)!.origin).toBe('stage1');
      }
  });

  test('the act rules hold (RO-4): core first, a complement, a specialist pivot, one elite, a captain', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const m = opsGenerate(req({ seed, difficulty: 'extreme' }))!;
      const role = (k: string) => OPS_DATA.enemies.find((e) => e.kit === k)!.opsRole;
      const roles = m.acts.map((a) => a.units.map((u) => role(u.kit)));
      expect(new Set(roles[0])).toEqual(new Set(['core']));
      expect(roles[1]).toContain('complement');
      expect(roles[2]).toContain('specialist');
      expect(roles[3]!.filter((r) => r === 'elite')).toHaveLength(1);
      expect(m.acts[4]!.captain).not.toBeNull();
      expect(role(m.acts[4]!.captain!)).toBe('elite');
    }
  });

  test('local enemies: a Stage 5 place draws only Stage 5 roles, only where every act can be filled (reading d)', () => {
    const pool = opsSignature(['stage1', 'stage2', 'stage3', 'stage4', 'stage5']);
    const hist = (d: string) =>
      opsArenas({ objective: 'defeat', difficulty: d, players: 1, pool, enemies: 'local' }).filter(
        (a) => a.tags.includes('historical'),
      );
    // No Stage 5 elite stands below Extreme, so act 4 cannot be filled there.
    expect(hist('hard')).toEqual([]);
    expect(hist('extreme').length).toBe(2);
    for (const a of hist('ultimate'))
      for (const e of opsKitsFor(a, opsPackagesOf(pool), 4, 'local'))
        expect(e.origin).toBe('stage5');
    expect(
      opsArenas({ objective: 'safeguard', difficulty: 'ultimate', players: 1, pool }).some((a) =>
        a.tags.includes('historical'),
      ),
    ).toBe(false);
  });

  test('mixed enemies (Guo 2026-12-30): both eras mix both ways; local keeps each place to its own', () => {
    const packages = [...OPS_PACKAGES];
    const s5 = OPS_DATA.arenas.find((a) => a.origin === 'stage5')!;
    const s2 = OPS_DATA.arenas.find((a) => a.origin === 'stage2')!;
    const mixed5 = opsKitsFor(s5, packages, 4, 'mixed');
    expect(mixed5.some((e) => e.origin !== 'stage5')).toBe(true);
    expect(opsKitsFor(s2, packages, 4, 'mixed').some((e) => e.origin === 'stage5')).toBe(true);
    for (const a of OPS_DATA.arenas)
      for (const e of opsKitsFor(a, packages, 4, 'local')) expect(e.origin).toBe(a.origin);
    const m = opsGenerate(req({ enemies: 'local' }))!;
    expect(m.enemies).toBe('local');
    expect(opsGenerate(req())!.enemies).toBe('mixed');
    expect(opsSubSeed(req({ enemies: 'local' }), 'arena')).not.toBe(opsSubSeed(req(), 'arena'));
    const a = OPS_DATA.arenas.find((x) => x.id === m.arena)!;
    for (const act of m.acts)
      for (const u of act.units)
        expect(OPS_DATA.enemies.find((e) => e.kit === u.kit)!.origin).toBe(a.origin);
  });

  test('nothing enters before its package is cleared (RO-1)', () => {
    const pool = opsSignature(['stage1', 'stage2', 'stage3']);
    for (let seed = 0; seed < 60; seed += 1) {
      const m = opsGenerate(req({ seed, pool, objective: seed % 2 ? 'defeat' : 'safeguard' }))!;
      const ok = ['stage1', 'stage2', 'stage3'];
      expect(ok).toContain(OPS_DATA.arenas.find((a) => a.id === m.arena)!.origin);
      for (const a of m.acts)
        for (const u of a.units)
          expect(ok).toContain(OPS_DATA.enemies.find((e) => e.kit === u.kit)!.origin);
    }
  });

  test('seeds span 40 bits', () => {
    const m = opsGenerate(req({ seed: OPS_SEED_LIMIT - 1 }))!;
    expect(opsValidate(m)).toEqual([]);
  });
});

describe('the static check refuses a changed manifest', () => {
  const good = opsGenerate(req())!;
  const bad = (f: (m: OpsManifest) => void) => {
    const m = JSON.parse(JSON.stringify(good)) as OpsManifest;
    f(m);
    return opsValidate(m);
  };
  test('valid as generated', () => expect(opsValidate(good)).toEqual([]));
  test('an unknown arena, a kit outside the pool, an over-budget act, a missing captain', () => {
    expect(bad((m) => (m.arena = 'ops-arena.stage9.moon')).join()).toMatch(/unknown arena/);
    expect(bad((m) => (m.acts[0]!.units[0]!.kit = 'rhea')).join()).toMatch(/not eligible/);
    expect(bad((m) => (m.acts[1]!.units[0]!.count += 20)).join()).toMatch(/over budget|cost/);
    expect(bad((m) => (m.acts[4]!.captain = null)).join()).toMatch(/Captain/);
    expect(bad((m) => (m.target = 'ops-target.engineer')).join()).toMatch(/no target/);
    expect(bad((m) => (m.outfit = m.outfit === 'base' ? 's3' : 'base')).join()).toMatch(/outfit/);
    expect(bad((m) => m.weapons.push('wooden-cudgel')).join()).toMatch(/may not drop/);
    expect(bad((m) => (m.seed += 1)).join()).toMatch(/generated again/);
  });
});
