import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/**
 * M40b playtest (Guo 2026-12-29): the Stage 8 provisions had no size entry and lay at the 0.6
 * default, bigger than the hero's head and the weapons beside them (lesson AZ8). Every provision
 * gets its own hand-size scale in `PROP_SCALE`.
 */
const root = join(__dirname, '../..');
const scene = readFileSync(join(root, 'apps/game/src/scenes/StageScene.ts'), 'utf8');
const table = scene.slice(
  scene.indexOf('const PROP_SCALE'),
  scene.indexOf('};', scene.indexOf('const PROP_SCALE')),
);

/** The Stage 1 and 2 provisions, drawn small in their own sheet and playtested at the default. */
const EARLY = new Set(['citrus-water', 'm24-ration', 'rescue-meal', 'rice-porridge', 'sesame-bar']);

describe('provision size', () => {
  test('every provision has a hand-size entry in PROP_SCALE', () => {
    const dir = join(root, 'packages/data/weapons');
    const ids = readdirSync(dir)
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      .filter((y) => /^class: provision$/m.test(y))
      .map((y) => /^id: (.+)$/m.exec(y)![1]!.trim())
      .filter((id) => !EARLY.has(id));
    expect(ids.length).toBeGreaterThanOrEqual(20);
    for (const id of ids) {
      const m = new RegExp(`'${id}': ([0-9.]+)`).exec(table);
      expect(m, id).not.toBeNull();
      expect(Number(m![1]), id).toBeLessThanOrEqual(0.34);
    }
  });
});
