import { expect, test, type Page } from '@playwright/test';

/**
 * M40d Stage 8 the Compact force, the Operations Yard and the Transport Hub in the browser: every
 * M40d Lab room starts, runs and draws without a page error (the seven roles, the command
 * platforms, the route seals, the convoy, the escort and the barrier); a hero disables a command
 * platform; the Hub ride runs with its three gates. The headless part is
 * packages/sim/test/m40d.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m40-roles',
  'lab-m40-link',
  'lab-m40-formations',
  'lab-m40-command-line',
  'lab-m40-route',
  'lab-m40-seals',
  'lab-m40-escort',
  'lab-m40-neutral',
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

test('every M40d room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'ultimate'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    const s = await page.evaluate(() => window.__ffp!.m40());
    expect(s?.d, arena).not.toBeNull();
    await page.screenshot({ path: `test-results/m40d-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('a hero disables a command platform', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-command-line', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40()?.d?.platforms != null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1600, 700));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m40()!.d!.platforms![0] === 4, undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 20);
  await page.screenshot({ path: `test-results/m40d-platform-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test('the Hub ride runs with its three gates', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() =>
    window.__ffp!.startPursuit('pursuit-s8-forced', { difficulty: 'medium' }),
  );
  await page.waitForFunction(() => window.__ffp!.s7ride() !== null);
  await waitFrames(page, 60);
  const start = await page.evaluate(() => window.__ffp!.s7ride()!);
  expect(start.hub).not.toBeNull();
  await page.screenshot({ path: `test-results/m40d-ride-${testInfo.project.name}.png` });
  for (const x of [5400, 13400, 21000]) {
    await page.evaluate((v) => window.__ffp!.rideTo(v), x);
    await waitFrames(page, 40);
    await page.screenshot({ path: `test-results/m40d-ride-${x}-${testInfo.project.name}.png` });
  }
  const r = await page.evaluate(() => window.__ffp!.s7ride()!);
  expect(r.gates.every((g) => g !== 0)).toBe(true);
  expect(errors).toEqual([]);
});
