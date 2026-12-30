import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ARENAS, ENEMIES, OPS_DATA } from '@ffp/sim';
import { enemyArt } from '../../packages/platform/src/assets/sprites';
import { stage2AreaOf } from '../../apps/game/src/scenes/artPlan';

/**
 * Guo 2026-12-30 (M41b playtest): the briefing's place picture is made from the backdrop the
 * game really draws for the operation's arena (`tools/art/ops_places.json`, read by
 * tools/art/ops_previews.py; RECORD=1 rewrites it), and every kit the generator may draw has its
 * still.
 */
const FILE = 'tools/art/ops_places.json';
const SHELL = 'apps/game/public/art/shell';

function drawn(): Record<string, { area: string; plate: boolean }> {
  const out: Record<string, { area: string; plate: boolean }> = {};
  for (const a of OPS_DATA.arenas) {
    const i = ARENAS.findIndex((x) => x.id === a.id);
    const def = ARENAS[i]!;
    const s2 = stage2AreaOf(undefined, undefined, { arena: i } as never);
    out[a.place] = { area: s2 ?? `stage1.${def.area}`, plate: !s2 && def.backdrop === 'plate' };
  }
  return out;
}

test('the place pictures follow the backdrop each operation arena draws', () => {
  const want = drawn();
  if (process.env.RECORD) writeFileSync(FILE, `${JSON.stringify(want, null, 2)}\n`);
  expect(JSON.parse(readFileSync(FILE, 'utf8'))).toEqual(want);
  for (const place of Object.keys(want))
    expect(existsSync(`${SHELL}/ro-place-${place.replace(/\./g, '-')}.webp`), place).toBe(true);
});

test('every kit an operation may draw has its still', () => {
  for (const e of OPS_DATA.enemies) {
    if ((e.exclude !== null && e.exclude !== 'mounted') || e.origin === null || e.opsRole === null)
      continue;
    const art = enemyArt(e.kit, ENEMIES.find((k) => k.id === e.kit)?.art);
    expect(existsSync(`${SHELL}/ro-unit-${art}.webp`), e.kit).toBe(true);
  }
});
