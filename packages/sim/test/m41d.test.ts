import { describe, expect, test } from 'vitest';
import {
  OPS_CODE_ALPHABET,
  OPS_DIFFICULTIES,
  OPS_FILE_LIMIT,
  OPS_GENERATOR_VERSION,
  OPS_PACKAGES,
  opsCanonical,
  opsCode,
  opsCodeOf,
  opsDecode,
  opsFileName,
  opsFileText,
  opsGenerate,
  opsManifestOf,
  opsPlayable,
  opsReadFile,
  opsRequestOf,
  opsSanitizeName,
  opsSignature,
  opsUnknownIds,
  opsUpdatedVariant,
  opsUsedPackages,
  opsVariant,
  sha256,
  type OpsManifest,
} from '../src';
import { Cheat } from '../src/cheats/cheats';
import { DirBit } from '../src/input/bits';
import { fx } from '../src/math/fixed';
import { OPS_CACHES, OpsPhase, opsCacheOffered, opsLabEndAct } from '../src/operations/defeat';
import {
  OPS_PERIMETER,
  OPS_PERIMETER_ID,
  OPS_POST_ID,
  opsPerimeterSurface,
} from '../src/operations/safeguard';
import type { FrameInput } from '../src/world/types';
import { createWorld, heroOf, step } from '../src/world/world';

/**
 * M41d (plan docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md; spec
 * §5.5.7, §14, §19.4; review 35 RO-14, RO-15): the share code, the `.ffp-operation` file and
 * its validation, names, unknown ids, the packages a manifest uses, and the two variants.
 */
const ALL = opsSignature(OPS_PACKAGES);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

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

describe('SHA-256', () => {
  test('known vectors, and UTF-8 text', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
    // Checked against Node's crypto: two-, three- and four-byte UTF-8 characters.
    expect(sha256('守护 Schutz é')).toBe(
      '5e31dcd7273ad11123eecb92f228110725906ffbf040515001a0907f35a05696',
    );
    expect(sha256('\u{1F6E1}x')).toBe(
      'af525fde447165425daa3c73da4f0c1cf2f849c4303c64f308ef54886b1110ab',
    );
    expect(sha256('a'.repeat(1000))).toBe(
      '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3',
    );
  });
});

describe('the share code (RO-14)', () => {
  test('20 Crockford characters in four groups of five', () => {
    const c = opsCode(gen(123456789012));
    expect(c).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){3}$/);
    expect(OPS_CODE_ALPHABET).toHaveLength(32);
  });

  test('every category, option and seed round-trips to the same request and manifest', () => {
    for (const objective of ['defeat', 'safeguard'] as const)
      for (const difficulty of OPS_DIFFICULTIES)
        for (const players of [1, 2])
          for (const [seed, opt] of [
            [0, {}],
            [2 ** 40 - 1, { enemies: 'local' as const, cover: true, arms: true, mounted: true }],
            [987654321, { cover: true }],
          ] as const) {
            const m = opsGenerate({ seed, objective, difficulty, players, pool: ALL, ...opt });
            if (!m) continue;
            const d = opsDecode(opsCode(m));
            expect(d.ok).toBe(true);
            if (!d.ok) continue;
            expect(d.generator).toBe(OPS_GENERATOR_VERSION);
            expect(d.request).toEqual(opsRequestOf(m));
            expect(opsCanonical(opsGenerate(d.request)!)).toBe(opsCanonical(m));
          }
  });

  test('case, spaces and dashes do not matter; O reads 0, I and L read 1', () => {
    const c = opsCode(gen(42));
    const d = opsDecode(`  ${c.toLowerCase().replace(/-/g, ' ')} `);
    expect(d.ok && d.code).toBe(c);
    const alt = c.replace(/0/g, 'O').replace(/1/g, 'l');
    expect(opsDecode(alt).ok).toBe(true);
  });

  test('a wrong length, character or checksum is refused', () => {
    const c = opsCode(gen(7));
    expect(opsDecode(c.slice(0, -1))).toEqual({ ok: false, error: 'length' });
    expect(opsDecode(`${c.slice(0, -1)}U`)).toEqual({ ok: false, error: 'characters' });
    // Every single-character change is caught by the checksum (or reads as other values).
    let caught = 0;
    const raw = c.replace(/-/g, '');
    for (let i = 0; i < raw.length; i += 1) {
      const swap = OPS_CODE_ALPHABET[(OPS_CODE_ALPHABET.indexOf(raw[i]!) + 1) % 32]!;
      const d = opsDecode(raw.slice(0, i) + swap + raw.slice(i + 1));
      if (!d.ok) caught += 1;
    }
    expect(caught).toBe(raw.length);
  });

  test('a code naming no difficulty or an empty pool is refused as values', () => {
    const req = opsRequestOf(gen(9));
    const empty = opsCodeOf({ ...req, pool: 0 });
    expect(opsDecode(empty)).toEqual({ ok: false, error: 'values' });
  });

  test('another generator version decodes but is flagged by its version (Create Updated Variant)', () => {
    const req = opsRequestOf(gen(11));
    const old = opsDecode(opsCodeOf(req, OPS_GENERATOR_VERSION - 1));
    expect(old.ok && old.generator).toBe(OPS_GENERATOR_VERSION - 1);
    const up = opsUpdatedVariant(req)!;
    expect(up.generator).toBe(OPS_GENERATOR_VERSION);
    expect(opsCanonical(up)).toBe(opsCanonical(opsGenerate(req)!));
  });
});

describe('variants (§5.5.7)', () => {
  test('Regenerate Variant keeps the seed, pool and options and changes the category', () => {
    const m = gen(5555, { cover: true, mounted: true });
    const v = opsVariant(m, { objective: 'safeguard', difficulty: 'hard', players: 2 })!;
    expect(v.seed).toBe(m.seed);
    expect(v.pool).toBe(m.pool);
    expect(v.extras.cover).toBe(true);
    expect([v.objective, v.difficulty, v.players]).toEqual(['safeguard', 'hard', 2]);
    expect(opsCode(v)).not.toBe(opsCode(m));
    // Unchanged request: the same operation.
    expect(opsCanonical(opsVariant(m, {})!)).toBe(opsCanonical(m));
  });
});

describe('names (§13, §14)', () => {
  test('control characters and markup brackets go; 32 characters at most', () => {
    expect(opsSanitizeName('  <b>Night\u0000 shift</b>\n ')).toBe('bNight shift/b');
    expect(opsSanitizeName('x'.repeat(50))).toHaveLength(32);
    expect(opsSanitizeName('守'.repeat(40))).toBe('守'.repeat(32));
    expect(opsSanitizeName(42)).toBe('');
    expect(opsSanitizeName('a\u202eb')).toBe('ab');
  });
});

describe('the .ffp-operation file (RO-15)', () => {
  const m = gen(31337, { objective: 'safeguard', cover: true, arms: true });
  const text = opsFileText(m, 'Night shift');

  test('it reads back with its name, the same manifest and no problem', () => {
    const r = opsReadFile(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.name).toBe('Night shift');
    expect(r.legacy).toBe(false);
    expect(r.unknown).toEqual([]);
    expect(opsCanonical(r.manifest)).toBe(opsCanonical(m));
    expect(JSON.parse(text).sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(text.length).toBeLessThan(OPS_FILE_LIMIT / 4);
    expect(opsFileName(m, 'Night shift')).toMatch(
      /^fight-for-peace-operation-night-shift-[0-9a-z]{5}\.ffp-operation$/,
    );
  });

  test('size, JSON, format, schema, checksum and shape are checked', () => {
    expect(opsReadFile(' '.repeat(OPS_FILE_LIMIT + 1))).toEqual({ ok: false, error: 'size' });
    expect(opsReadFile('{nope')).toEqual({ ok: false, error: 'json' });
    expect(opsReadFile('{"format":"something"}')).toEqual({ ok: false, error: 'format' });
    const raw = JSON.parse(text);
    expect(opsReadFile(JSON.stringify({ ...raw, schema: 2 }))).toEqual({
      ok: false,
      error: 'schema',
    });
    expect(opsReadFile(JSON.stringify({ ...raw, name: 'Other' }))).toEqual({
      ok: false,
      error: 'checksum',
    });
    expect(opsReadFile(JSON.stringify({ ...raw, extra: 1 }))).toEqual({
      ok: false,
      error: 'format',
    });
    const bad = { ...raw, manifest: { ...raw.manifest, seed: -1 } };
    expect(opsReadFile(JSON.stringify(bad))).toEqual({ ok: false, error: 'manifest' });
  });

  test('a manifest edited by hand is refused even with a fresh checksum', () => {
    const raw = JSON.parse(text);
    const edited: OpsManifest = clone(raw.manifest);
    edited.acts[0]!.units[0]!.count += 5;
    const forged = opsFileText(edited, 'Forged');
    const r = opsReadFile(forged);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toBe('invalid');
  });

  test('markup in the name never survives', () => {
    const r = opsReadFile(opsFileText(m, '<img src=x onerror=alert(1)>'));
    expect(r.ok && r.name).toBe('img src=x onerror=alert(1)');
  });

  test('unknown ids are listed, not substituted; another version is legacy', () => {
    const odd = clone(m);
    odd.acts[0]!.units[0]!.kit = 'kit-from-the-future';
    odd.arena = 'ops-arena.stage9.moon';
    const r = opsReadFile(opsFileText(odd));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.unknown).toEqual(['ops-arena.stage9.moon', 'kit-from-the-future']);
      expect(r.manifest.arena).toBe('ops-arena.stage9.moon');
    }
    expect(opsUnknownIds(m)).toEqual([]);
    const old = { ...clone(m), generator: OPS_GENERATOR_VERSION - 1 };
    const o = opsReadFile(opsFileText(old));
    expect(o.ok && o.legacy).toBe(true);
    expect(opsPlayable(old)).toBe(false);
    expect(opsPlayable(m)).toBe(true);
  });

  test('the shape check refuses extra or missing fields and wrong types', () => {
    expect(opsManifestOf(m)).toEqual(m);
    expect(opsManifestOf({ ...m, more: 1 })).toBeNull();
    const { acts: _acts, ...noActs } = m;
    void _acts;
    expect(opsManifestOf(noActs)).toBeNull();
    expect(opsManifestOf({ ...m, players: 3 })).toBeNull();
    expect(opsManifestOf({ ...m, arena: 'Bad Id' })).toBeNull();
    expect(opsManifestOf(null)).toBeNull();
  });
});

describe('the packages an operation uses (the spoiler-safe report)', () => {
  test('a Stage 1-only pool uses Stage 1 only; local enemies stay with their place', () => {
    const s1 = gen(1, { pool: opsSignature(['stage1']) });
    expect(opsUsedPackages(s1)).toEqual(['stage1']);
    const local = gen(77, { enemies: 'local' });
    const arena = local.arena.split('.')[1]!;
    expect(opsUsedPackages(local)).toEqual([arena]);
  });
});

// --- Guo's M41d playtest (2027-01-01) -----------------------------------------------------------

describe('M41d playtest: solid perimeter barriers and the cache column', () => {
  const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
  const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
  const guardWorld = () => {
    const m = opsGenerate({
      seed: 4242,
      objective: 'safeguard',
      difficulty: 'easy',
      players: 1,
      pool: opsSignature(OPS_PACKAGES),
    })!;
    return createWorld(3, {
      operation: m,
      heroes: ['river'],
      cheats: { hero: [SAFE], session: 0 },
    });
  };

  test('the perimeter barriers go up with phase 2 and a hero cannot walk through one', () => {
    const w = guardWorld();
    const bar = (id: number) => id === OPS_PERIMETER_ID || id === OPS_PERIMETER_ID + 1;
    expect(w.environment.surfaces.some((x) => bar(x.id))).toBe(false);
    // The extraction post stands from the start (solid too).
    const post = w.environment.surfaces.find((x) => x.id === OPS_POST_ID)!;
    expect(opsPerimeterSurface(post.id)).toBe(true);
    expect(post.x).toBe(w.ops!.guard!.ex);
    for (let i = 0; i < 60 * 60 && w.ops!.act < 1; i += 1) {
      if (w.ops!.phase === OpsPhase.Act && w.frame % 30 === 0) opsLabEndAct(w);
      step(w, [IDLE]);
    }
    expect(w.ops!.act).toBe(1);
    const bars = w.environment.surfaces.filter((x) => bar(x.id));
    expect(bars).toHaveLength(2);
    const g = w.ops!.guard!;
    const right = bars.find((x) => x.x > g.x)!;
    expect(right.x - g.x).toBe(fx(OPS_PERIMETER.dx));
    // Walk the hero straight down through the right barrier from behind it, then across it.
    const h = heroOf(w, 0)!;
    h.x = right.x;
    h.z = right.z - right.hd - fx(40);
    for (let i = 0; i < 120; i += 1) {
      step(w, [{ ...IDLE, moveZ: 1 }]);
      opsLabEndAct(w);
    }
    expect(h.z).toBeLessThanOrEqual(right.z - right.hd);
    h.x = right.x - right.hw - fx(80);
    h.z = right.z;
    for (let i = 0; i < 120; i += 1) {
      step(w, [{ ...IDLE, moveX: 1 }]);
      opsLabEndAct(w);
    }
    expect(h.x).toBeLessThanOrEqual(right.x - right.hw);
  });

  test('▲ ▼ move the cache cursor; ◀ ▶ no longer do', () => {
    const m = opsGenerate({
      seed: 77,
      objective: 'defeat',
      difficulty: 'easy',
      players: 1,
      pool: opsSignature(OPS_PACKAGES),
    })!;
    const w = createWorld(3, {
      operation: m,
      heroes: ['river'],
      cheats: { hero: [SAFE], session: 0 },
    });
    for (let i = 0; i < 60 * 120 && !opsCacheOffered(w); i += 1) {
      if (w.ops!.phase === OpsPhase.Act) opsLabEndAct(w);
      step(w, [IDLE]);
    }
    expect(opsCacheOffered(w)).toBe(true);
    const seat = w.ops!.seats[0]!;
    seat.cursor = 0;
    step(w, [{ ...IDLE, dirPressed: DirBit.right }]);
    expect(seat.cursor).toBe(0);
    step(w, [{ ...IDLE, dirPressed: DirBit.down }]);
    expect(seat.cursor).toBe(1);
    step(w, [{ ...IDLE, dirPressed: DirBit.up }]);
    step(w, [{ ...IDLE, dirPressed: DirBit.up }]);
    expect(seat.cursor).toBe(OPS_CACHES.length - 1);
  });
});
