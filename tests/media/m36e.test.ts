import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { MUSEUM, STAGE6_ROOM_AREA, stage6LayerIds } from '../../packages/platform/src/index';

/**
 * M36e art (plan decision 13): the B10 environments (four layers for each of the nine plates),
 * the key art, the B11 HUD and achievement sheets, the emblem, the four Museum exhibits and the
 * B12 outfit renders (the free default and the two Coming-soon families for each village hero)
 * are delivered files; every Stage 6 room draws one of the nine plates.
 */
const assets = (manifest as { assets: Record<string, { url: string; provenance?: unknown }> })
  .assets;
const PUBLIC = resolve(__dirname, '../../apps/game/public');
const AREAS = [
  'district',
  'bridge',
  'serviceroad',
  'solar',
  'concourse',
  'robotbay',
  'apron',
  'terminal',
  'perimeter',
];
const shell = (name: string) => resolve(PUBLIC, 'art/shell', `${name}.webp`);

test('B10: four layers for each of the nine plates, in the manifest and on disk', () => {
  for (const area of AREAS)
    for (const layer of ['far', 'mid', 'floor', 'fg']) {
      const a = assets[`bg.stage6.${area}.${layer}`];
      expect(a, `${area}.${layer}`).toBeTruthy();
      expect(existsSync(resolve(PUBLIC, a!.url)), a!.url).toBe(true);
      expect(a!.provenance, `${area}.${layer}`).toBeTruthy();
    }
  expect(stage6LayerIds()).toHaveLength(AREAS.length * 4);
  for (const area of Object.values(STAGE6_ROOM_AREA)) expect(AREAS).toContain(area);
});

test('the key art, the B11 sheets, the emblem and the Museum exhibits are delivered', () => {
  expect(existsSync(resolve(PUBLIC, assets['story.stage6.keyart']!.url))).toBe(true);
  for (const name of [
    'keyart-s6',
    'badge-bridge-sun',
    'icons-ach-s6-a',
    'icons-ach-s6-b',
    'icons-s6-assets',
    'icons-s6-states',
    'icons-s6-pursuit',
    'icons-s6-robot',
    'icons-s6-arms',
    'icons-s6-cargo',
  ])
    expect(existsSync(shell(name)), name).toBe(true);
  for (const m of MUSEUM.filter((e) => e.stage === 'stage6')) {
    if (m.section === 'collection')
      expect(existsSync(shell(`artifact-${m.asset}`)), m.id).toBe(true);
    if (m.section === 'picture') expect(existsSync(shell(m.asset)), m.id).toBe(true);
  }
});

test('B12: the free default and both Coming-soon families for each village hero', () => {
  for (const hero of ['mountain', 'river', 'wind', 'fire'])
    for (const fam of ['s6-default', 'infrastructure-response', 'renewal-festival'])
      expect(existsSync(shell(`outfit-${hero}-${fam}`)), `${hero} ${fam}`).toBe(true);
});
