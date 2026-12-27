import { ARENAS, CORRIDORS, mountOf } from '@ffp/sim';
import { describe, expect, test } from 'vitest';
import { AssetRegistry } from '../../packages/platform/src/index';
import { S5_CASE_ART } from '../../apps/game/src/scenes/caseArt';
import { familyOf, stage3Outfit } from '../../apps/game/src/scenes/artPlan';

/**
 * Guo's Stage 5 playtest (2026-12-27): the evidence and reserve items drew as grey boxes,
 * and the relay ride dressed the modern heroes in their base clothes after the dismount.
 */
const assets = new AssetRegistry();

describe('Stage 5 playtest fixes', () => {
  test('every Stage 5 case has a picture, in a real cell of a loaded sheet (AP6)', () => {
    const ids = ARENAS.filter((a) => a.id.startsWith('s5-')).flatMap(
      (a) => a.objectives?.cases.map((c) => c.id) ?? [],
    );
    expect(ids.length).toBeGreaterThanOrEqual(12);
    for (const id of ids) {
      const art = S5_CASE_ART[id];
      expect(art, id).toBeDefined();
      for (const pic of [art!.intact, art!.disturbed, art!.sealed]) {
        if (!pic) continue;
        const meta = assets.sheet(pic.sheet)?.sheet;
        expect(meta, `${id} ${pic.sheet}`).toBeDefined();
        expect(meta!.cells[pic.cell], `${id} cell ${pic.cell}`).toBeTruthy();
        // Core art loads with the game, so the stage never waits for it.
        expect(familyOf(pic.sheet), pic.sheet).toBe('core');
        if (pic.piece) {
          const [x, y, w, h] = pic.piece.rect;
          expect(x >= 0 && y >= 0 && x + w <= meta!.cell && y + h <= meta!.cell, id).toBe(true);
          expect(pic.piece.foot > 0 && pic.piece.foot <= h, id).toBe(true);
        }
      }
    }
  });

  test('the Stage 5 relay ride keeps the Stage 3 outfit the Remix is played in', () => {
    const rides = CORRIDORS.map((c, i) => [c, i] as const).filter(
      ([c]) => mountOf(c).id === 'village-horse',
    );
    expect(rides.length).toBeGreaterThan(0);
    for (const [, i] of rides) expect(stage3Outfit(null, i)).toBe(true);
  });
});
