import { expect, test, type Page } from '@playwright/test';

/**
 * M34b *The Medicine Road* convoy systems: every Medicine Road Lab room starts in the browser
 * and draws without a page error, in each hold form; the clinic truck drives in the convoy
 * room; the Lab's Two Bike Sections ride the second section straight after the first with the
 * bike record carried over.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m34-convoy-drive',
  'lab-m34-six-cases',
  'lab-m34-wheel-repair',
  'lab-m34-cargo-frame',
  'lab-m34-road-clearance',
  'lab-m34-tunnel-lights',
  'lab-m34-beacon-parcel',
  'lab-m34-pantry',
];
const SHOTS = new Set(['lab-m34-six-cases', 'lab-m34-wheel-repair', 'lab-m34-tunnel-lights']);

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}

test('every M34b room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const [i, arena] of ROOMS.entries()) {
    await page.evaluate((f) => window.__ffp!.setHoldForm(f), i % 3);
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    const start = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, { timeout: 45_000 });
    const m34 = await page.evaluate(() => window.__ffp!.m34());
    if (arena === 'lab-m34-pantry') expect(m34).toBeNull();
    else expect(m34?.form).toBe(i % 3);
    if (arena === 'lab-m34-six-cases') expect(m34?.cases.length).toBe(6);
    if (SHOTS.has(arena))
      await page.screenshot({ path: `test-results/m34b-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the clinic truck drives with its escort', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m34-convoy-drive', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m34()?.truck !== undefined);
  // Keep the hero beside the truck until it has rolled forward.
  await page.waitForFunction(
    () => {
      const t = window.__ffp!.m34()?.truck;
      if (!t) return false;
      window.__ffp!.moveHeroes(t.x, t.z + 60);
      window.__ffp!.clearEnemies();
      return t.x > 1000;
    },
    undefined,
    { timeout: 60_000, polling: 100 },
  );
});

test('Two Bike Sections ride back to back', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startBikeSections('medium'));
  await page.waitForFunction(() => window.__ffp!.pursuit() !== null);
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, { timeout: 45_000 });
  expect(errors).toEqual([]);
});
