import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M36b art (plan docs/superpowers/plans/2026-12-16-m36b-stage6-district-systems.md): the
 * compact automatic for all eleven playable looks (Batch B2), the district people, vehicles,
 * props and effects (B5, B7, B8, B9) are in the manifest with their pictures on disk.
 */
const assets = (manifest as { assets: Record<string, { url: string; provenance?: unknown }> })
  .assets;
const LOOKS = [
  'mountain',
  'mountain.s3',
  'river',
  'river.s3',
  'wind',
  'wind.s3',
  'fire',
  'fire.s3',
  'lin-lan',
  'young-sheng-guo',
  'liang-zhen',
];
const DISTRICT = [
  'npc.s6-tang',
  'npc.s6-tang.walk',
  'npc.s6-yao',
  'npc.s6-yao.walk',
  'npc.s6-techa.walk',
  'npc.s6-techb.walk',
  'npc.s6-civa.walk',
  'npc.s6-civb.walk',
  'npc.s6-portraits',
  'vehicle.s6-cart.states',
  'vehicle.s6-extract.states',
  'vehicle.s6-civic.drive',
  'vehicle.s6-response.drive',
  'prop.s6-bikes',
  'prop.s6-bridge',
  'prop.s6-solar',
  'prop.s6-logistics',
  'prop.s6-cargo',
  'prop.s6-robotbay',
  'prop.s6-terminal',
  'prop.s6-breaka',
  'prop.s6-breakb',
  'prop.s6-breakb-pairs',
  'prop.s6-throwables',
  'prop.s6-food',
  'prop.s6-district',
  'prop.s6-vfx',
  'prop.s6-robot-vfx',
];
const onDisk = (url: string) => existsSync(resolve(__dirname, '../../apps/game/public', url));

test('every playable look holds and walks with the compact automatic', () => {
  for (const look of LOOKS)
    for (const sheet of ['auto', 'auto-walk']) {
      const a = assets[`hero.${look}.sheet.${sheet}`];
      expect(a, `${look} ${sheet}`).toBeDefined();
      expect(onDisk(a!.url), a!.url).toBe(true);
    }
});

test('every district picture is listed with its file and its source', () => {
  for (const key of DISTRICT) {
    const a = assets[key];
    expect(a, key).toBeDefined();
    expect(onDisk(a!.url), a!.url).toBe(true);
    expect(a!.provenance, key).toBeDefined();
  }
});
