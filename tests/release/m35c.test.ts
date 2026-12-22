import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { RULES_VERSION, type ReplayLog, createWorld, hashWorld, step } from '@ffp/sim';
import { describe, expect, test } from 'vitest';
import {
  SIZE_GROWTH_LIMIT,
  assemble,
  largestFolders,
  sizeCheck,
  sizeReport,
} from '../../tools/release.mjs';
import { courseHash, playCoursePhase, type CoursePhase } from '../replays/courses';
import { ACCEPTANCE, RELEASE } from './manifest.test';

/**
 * M35c Release 2 (plan docs/superpowers/plans/2026-12-14-m35c-release-2.md; review 23 AC-19
 * to AC-21; review 24 check 9): the manifest names Release 2 and lists acceptance records
 * that exist; every golden replay the manifest lists replays to its hash; the size report
 * runs on a built zip and warns above 125 % of the previous release.
 */
const REPO = resolve(__dirname, '../..');
const manifest = JSON.parse(readFileSync(join(REPO, 'docs/release-manifest.json'), 'utf8')) as {
  game: string;
  release: string;
  rulesVersion: string;
  goldenReplays: Record<string, number>;
  acceptance: string[];
  zipBytes: Record<string, number>;
};

describe('M35c the Release 2 manifest', () => {
  test('names Release 2 and its content', () => {
    expect(manifest.release).toBe(RELEASE);
    expect(manifest.release).toMatch(/^Release 2: Stages 1-5/);
    for (const m of ['Storm over Qinglan', 'No Escape at Reedwater', 'The Medicine Road'])
      expect(manifest.release).toContain(m);
    // Pinned to 0.35.2 at Release 2; later milestones keep its name and content.
    expect(manifest.game).toMatch(/^0\.\d+\.\d+$/);
    expect(manifest.rulesVersion).toBe(RULES_VERSION);
  });

  test('lists every acceptance record, and each one exists', () => {
    expect(manifest.acceptance).toEqual(ACCEPTANCE);
    for (const f of manifest.acceptance) expect(existsSync(join(REPO, f)), f).toBe(true);
  });

  test('carries the five Release 2 golden replays', () => {
    for (const id of [
      'stage4-journey',
      'stage5-journey',
      'reedwater-mission',
      'medicine-road-mission',
      'academy-courses',
    ])
      expect(manifest.goldenReplays[id], id).toBeTypeOf('number');
  });

  test('every golden replay in the manifest replays to its hash', () => {
    for (const [id, hash] of Object.entries(manifest.goldenReplays)) {
      const log = JSON.parse(readFileSync(join(REPO, 'tests/replays', `${id}.json`), 'utf8')) as
        | ReplayLog
        | { expectedHash: number; phases: CoursePhase[] };
      expect(log.expectedHash, id).toBe(hash);
      if ('phases' in log) {
        expect(courseHash(log.phases.map((p) => playCoursePhase(p))), id).toBe(hash);
        continue;
      }
      const w = createWorld(log.seed, log.options);
      for (const f of log.frames) step(w, f);
      expect(hashWorld(w), id).toBe(hash);
    }
  }, 300_000);

  test('records the Release 1 zip size and this release', () => {
    expect(manifest.zipBytes['0.30.0']).toBeGreaterThan(100e6);
    expect(manifest.zipBytes['0.35.2']).toBeGreaterThan(manifest.zipBytes['0.30.0']!);
  });

  test('the readmes describe Release 2', () => {
    const portable = readFileSync(join(REPO, 'tools/portable/README.txt'), 'utf8');
    expect(portable).toContain('Release 2 (0.35.2)');
    expect(portable).not.toContain('Release 1');
    for (const m of ['Storm over Qinglan', 'No Escape at Reedwater', 'The Medicine Road', 'Lin Lan'])
      expect(portable).toContain(m);
    expect(readFileSync(join(REPO, 'README.md'), 'utf8')).toContain('Release 2 (M35c, 0.35.2)');
  });
});

describe('M35c the zip size report', () => {
  test('compares with the newest earlier release and warns above 125 %', () => {
    const sizes = { '0.30.0': 100, '0.34.9': 200 };
    expect(SIZE_GROWTH_LIMIT).toBe(1.25);
    expect(sizeCheck(sizes, '0.35.2', 250)).toEqual({
      previous: { version: '0.34.9', bytes: 200 },
      ratio: 1.25,
      warn: false,
    });
    expect(sizeCheck(sizes, '0.35.2', 251).warn).toBe(true);
    // Only earlier versions count (0.35.2 itself is not compared with itself).
    expect(sizeCheck({ '0.35.2': 1 }, '0.35.2', 999)).toEqual({
      previous: null,
      ratio: null,
      warn: false,
    });
    expect(sizeCheck(undefined, '0.35.2', 5).previous).toBeNull();
  });

  test('runs on a built zip: size and the five largest folders', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'ffp size '));
    try {
      const game = join(tmp, 'dist');
      for (const [dir, n] of [
        ['assets/heroes', 600_000],
        ['assets/environments', 900_000],
        ['assets/audio', 300_000],
        ['assets/video', 200_000],
        ['assets/ui', 100_000],
        ['assets/fonts', 500],
      ] as const) {
        mkdirSync(join(game, dir), { recursive: true });
        writeFileSync(join(game, dir, 'a.bin'), Buffer.alloc(n, 7));
      }
      writeFileSync(join(game, 'index.html'), '<!doctype html>');
      const manifestFile = join(tmp, 'manifest.json');
      writeFileSync(manifestFile, JSON.stringify({ game: '9.9.9' }));
      const { stage, zipPath } = assemble({
        version: '9.9.9',
        gameDir: game,
        outDir: join(tmp, 'out'),
        noticeText: 'notices',
        manifestFile,
      });
      const top = largestFolders(stage);
      expect(top).toHaveLength(5);
      expect(top[0]).toEqual({ folder: 'game/assets/environments', bytes: 900_000 });
      expect(top.map((t) => t.folder)).not.toContain('game/assets/fonts');
      const r = sizeReport(stage, zipPath, '9.9.9', { '9.0.0': 1 });
      expect(r.check.warn).toBe(true);
      expect(r.lines[0]).toMatch(/^Zip size: [\d.]+ MB \(\d+ bytes\)$/);
      expect(r.lines.slice(2, 7).join('\n')).toContain('game/assets/environments');
      expect(readdirSync(join(tmp, 'out'))).toContain('FightForPeace-9.9.9.zip');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
