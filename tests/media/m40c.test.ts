import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARENAS } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';
import { S8_ROOM_AREA } from '../../packages/platform/src/media/stage8';
import { familyOf } from '../../apps/game/src/scenes/artPlan';

/**
 * M40c art (plan "Art"; lessons AW5, AT4, AZ3): the four B7 places of the archive, the Data
 * Spine, the vault and Damon's suite with their four layers, the mid and foreground layers
 * defringed, every M40c Lab room on one of them, and the B4 and B5 sheets the rooms draw.
 */
type Entry = { url: string; provenance?: { source: string; edits?: string } };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const ROOMS = ['archive', 'spine', 'recovery', 'accounts', 'damon', 'damon-quick'].map(
  (r) => `lab-m40-${r}`,
);

describe('M40c art', () => {
  test('the four places have their four layers, the mid and foreground defringed', () => {
    for (const place of ['records', 'spine', 'vault', 'suite'])
      for (const layer of ['far', 'mid', 'floor', 'fg']) {
        const id = `bg.stage8.${place}.${layer}`;
        const e = assets[id];
        expect(e, id).toBeDefined();
        expect(existsSync(pub(e!.url)), id).toBe(true);
        if (layer === 'mid' || layer === 'fg') expect(e!.provenance?.edits, id).toMatch(/defringe/);
      }
  });

  test('every M40c Lab room stands on one of the four places', () => {
    expect(ARENAS.filter((a) => ROOMS.includes(a.id))).toHaveLength(6);
    for (const id of ROOMS)
      expect(['records', 'spine', 'vault', 'suite']).toContain(S8_ROOM_AREA[id]);
  });

  test('the sheets the rooms draw exist and load with the Stage 8 rooms', () => {
    for (const k of [
      'prop.s8-archive',
      'prop.s8-data',
      'prop.s8-command',
      'npc.s8-damon.sheet.suite',
      'npc.s8-damon.custody',
      'npc.s8-damon.escort-walk',
    ]) {
      expect(assets[k], k).toBeDefined();
      expect(existsSync(pub(assets[k]!.url)), k).toBe(true);
      expect(familyOf(k), k).toBe('s8');
    }
  });
});
