import { HEROES, PICKABLE_HEROES } from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';

// Guo 2026-11-29: a boot of the next pose showed beside Wind holding the Hookstaff. The
// Hookstaff poses are wider than a square cell, so these sheets have wide cells
// (tools/art/import_art.py widen), and every pose stays inside its own cell.
test('the hookstaff sheets have cells wide enough for their poses', () => {
  const reg = new AssetRegistry();
  // The historical heroes (M32a) never hold the Hookstaff (their Wagon Hook Pole has its own
  // sheets).
  for (const h of HEROES.filter((x) => PICKABLE_HEROES.includes(x.id))) {
    const s = reg.sheet(`hero.${h.id}.sheet.hookstaff`)?.sheet;
    expect(s, h.id).toBeDefined();
    const w = s!.w ?? s!.cell;
    expect(w, h.id).toBeGreaterThan(s!.cell);
    for (const c of s!.cells) {
      if (!c) continue;
      expect(c.x0, h.id).toBeGreaterThan(0);
      expect(c.x1, h.id).toBeLessThan(w);
    }
  }
});
