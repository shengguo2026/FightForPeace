import { expect, test, type Page } from '@playwright/test';

/**
 * M31a Stage 4 systems: every Stage 4 Lab room (the road-crew trials, Soren, Chen Yue, the
 * roadside network, the chain of custody, the crew and Kael's phases) starts in the browser
 * and draws without a page error, and the Broken-Road Test Track starts on the Council bike.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m31-blocker',
  'lab-m31-interceptor',
  'lab-m31-pursuer',
  'lab-m31-restrainer',
  'lab-m31-cbreaker',
  'lab-m31-grappler',
  'lab-m31-soren',
  'lab-m31-chen',
  'lab-m31-roadside',
  'lab-m31-chain',
  'lab-m31-crew',
  'lab-m31-kael-pursuit',
  'lab-m31-kael-chain',
  'lab-m31-kael-resolve',
  'lab-m31-kael',
];
const SHOTS = new Set(['lab-m31-chain', 'lab-m31-crew', 'lab-m31-kael']);

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}

test('every M31 room starts, runs and draws; the Broken-Road track starts', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'ultimate'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    const start = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, { timeout: 45_000 });
    if (SHOTS.has(arena))
      await page.screenshot({ path: `test-results/m31-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
  await page.evaluate(() =>
    window.__ffp!.startPursuit('broken-road-track', { difficulty: 'medium' }),
  );
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 45_000 });
  await page.screenshot({ path: `test-results/m31-broken-road-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
