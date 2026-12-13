import { expect, test, type Page } from '@playwright/test';

/**
 * M33a Reedwater systems: every Reedwater Lab room (Lin Lan's kit, the Custody Arsenal,
 * restraint, the six band trials, the relay and winch with their second rooms, the market
 * zone, the three lieutenants, the crane yard and every Cassian Rook room) starts in the
 * browser with Lin Lan and draws without a page error.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m33-reed-warden',
  'lab-m33-arsenal',
  'lab-m33-restraint',
  'lab-m33-tollenforcer',
  'lab-m33-signalrunner',
  'lab-m33-cargoctl',
  'lab-m33-bikeint',
  'lab-m33-ferryfeint',
  'lab-m33-lockcpt',
  'lab-m33-relay',
  'lab-m33-relay-end',
  'lab-m33-winch',
  'lab-m33-winch-end',
  'lab-m33-market',
  'lab-m33-ivo',
  'lab-m33-hu',
  'lab-m33-nadia',
  'lab-m33-crane-yard',
  'lab-m33-cassian-ride',
  'lab-m33-cassian-deck',
  'lab-m33-cassian-gate',
  'lab-m33-tollmaster',
  'lab-m33-tollmaster-end',
  'lab-m33-toll-band',
];
const SHOTS = new Set(['lab-m33-restraint', 'lab-m33-market', 'lab-m33-cassian-ride']);

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}

test('every M33a room starts, runs and draws with Lin Lan', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.keyboard.press('F2');
  await page.getByTestId('set-hero-p1').selectOption('lin-lan');
  await page.keyboard.press('F2');
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'ultimate'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    const start = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, { timeout: 45_000 });
    if (SHOTS.has(arena))
      await page.screenshot({ path: `test-results/m33-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});
