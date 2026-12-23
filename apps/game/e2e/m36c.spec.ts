import { expect, test, type Page } from '@playwright/test';

/**
 * M36c Stage 6 crew, retrieval team and robots in the browser: every M36c Lab room starts, runs
 * and draws without a page error (the crew state is there in the crew rooms); the courier
 * pursuit rides with its courier and gates. The headless parts are
 * packages/sim/test/m36c.test.ts and packages/platform/test/m36c.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m36-striker',
  'lab-m36-retshield',
  'lab-m36-hijacktech',
  'lab-m36-gunner',
  'lab-m36-recspec',
  'lab-m36-breacher',
  'lab-m36-formation',
  'lab-m36-pursuit',
  'lab-m36-apron',
  'lab-m36-bay',
];

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}
async function waitFrames(page: Page, n: number) {
  const f0 = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
    timeout: 45_000,
  });
}

test('every M36c room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 120);
    const m36 = await page.evaluate(() => window.__ffp!.m36());
    // The Striker and Shield rooms are plain fights (no district systems).
    if (arena === 'lab-m36-striker' || arena === 'lab-m36-retshield') expect(m36).toBeNull();
    else expect(m36).not.toBeNull();
    if (['lab-m36-formation', 'lab-m36-apron', 'lab-m36-bay', 'lab-m36-pursuit'].includes(arena))
      expect(m36!.crew).not.toBeNull();
    await page.screenshot({ path: `test-results/m36c-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the bay draws its robots and stations, the apron its loads and truck', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-bay', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m36()?.crew !== null);
  const bay = await page.evaluate(() => window.__ffp!.m36()!.crew!);
  expect(bay.bots).toEqual([0, 0, 0]);
  expect(bay.stations.length).toBe(3);
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-apron', 'medium'));
  await page.waitForFunction(() => window.__ffp!.encounter()?.arena === 'lab-m36-apron');
  const apron = await page.evaluate(() => window.__ffp!.m36()!.crew!);
  expect(apron.loads.length).toBe(3);
  expect(apron.truck).toBe(0);
});

test('the courier pursuit rides with the courier ahead', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startPursuit('pursuit-s6', { steady: true }));
  await page.waitForFunction(() => window.__ffp!.s6ride() !== null);
  await waitFrames(page, 240);
  const r = await page.evaluate(() => window.__ffp!.s6ride()!);
  expect(r.gates.length).toBe(3);
  await page.screenshot({ path: `test-results/m36c-pursuit-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
