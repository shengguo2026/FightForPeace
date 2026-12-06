import { expect, test, type Page } from '@playwright/test';

/**
 * M32a Stage 5 systems: every Stage 5 Lab room (the raider trials, the two defenders, the
 * historical tools, buckets against torches, the reserve wagon, the Broken Wagon, Field
 * Protector Support and Rovan's three phases) starts in the browser with young Sheng Guo and
 * Liang Zhen and draws without a page error, and the Relay Test Ride starts on the village
 * horses.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m32-merchant',
  'lab-m32-torch',
  'lab-m32-guard',
  'lab-m32-raidrider',
  'lab-m32-veteran',
  'lab-m32-fieldcaptain',
  'lab-m32-two-defenders',
  'lab-m32-tools',
  'lab-m32-buckets',
  'lab-m32-wagon',
  'lab-m32-broken-wagon',
  'lab-m32-support',
  'lab-m32-rovan-mounted',
  'lab-m32-rovan-weapons',
  'lab-m32-rovan-last-stand',
  'lab-m32-road-cutter',
  'lab-m32-road-cutter-end',
  'lab-m32-raiders',
];
const SHOTS = new Set(['lab-m32-broken-wagon', 'lab-m32-rovan-mounted', 'lab-m32-raiders']);

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}

test('every M32 room starts, runs and draws; the Relay Test Ride starts', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.keyboard.press('F2');
  await page.getByTestId('set-hero-p1').selectOption('young-sheng-guo');
  await page.keyboard.press('F2');
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'ultimate'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    const start = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, { timeout: 45_000 });
    if (SHOTS.has(arena))
      await page.screenshot({ path: `test-results/m32-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
  await page.evaluate(() =>
    window.__ffp!.startPursuit('relay-test-ride', { difficulty: 'medium' }),
  );
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 45_000 });
  await page.screenshot({ path: `test-results/m32-relay-ride-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
