import { expect, test, type Page } from '@playwright/test';

/**
 * M39d *Hold the Three Keys* and Silas Kern in the browser: every M39d Lab room starts, runs and
 * draws without a page error (the key nodes, Silas in each part, the emitters and lanes, the purge
 * console); a hero aligns a key node while Interact is held; the shield break opens Suppression
 * Geometry; Last Redaction runs at the console; custody and Tomas's statement follow Health 0.
 * The headless parts are packages/sim/test/m39d.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m39-keys',
  'lab-m39-silas-1',
  'lab-m39-silas-2',
  'lab-m39-silas-3',
  'lab-m39-silas-4',
  'lab-m39-silas',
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

test('every M39d room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 120);
    expect(await page.evaluate(() => window.__ffp!.m39()?.d)).not.toBeNull();
    await page.screenshot({ path: `test-results/m39d-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('a key node aligns while Interact is held', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-keys', 'medium'));
  await page.waitForFunction(() => !!window.__ffp!.m39()?.d);
  await page.evaluate(() => window.__ffp!.moveHeroes(1200, 750));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.d!.nodes[0]!.progress > 60, undefined, {
    timeout: 20_000,
  });
  await page.screenshot({ path: `test-results/m39d-node-${testInfo.project.name}.png` });
  await page.keyboard.up('KeyJ');
});

test('the shield break opens Suppression Geometry; Last Redaction runs at the console', async ({
  page,
}, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-silas-1', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39()?.d?.phase === 0);
  await page.evaluate(() => window.__ffp!.silasDamage(0, true));
  await page.waitForFunction(() => window.__ffp!.m39()!.d!.phase === 1, undefined, {
    timeout: 30_000,
  });
  await page.waitForFunction(() => window.__ffp!.m39()!.d!.lanes > 0, undefined, {
    timeout: 30_000,
  });
  await page.screenshot({ path: `test-results/m39d-lanes-${testInfo.project.name}.png` });
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-silas-3', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39()?.d?.phase === 2);
  await page.waitForFunction(() => window.__ffp!.m39()!.d!.purge >= 1, undefined, {
    timeout: 30_000,
  });
  await page.screenshot({ path: `test-results/m39d-purge-${testInfo.project.name}.png` });
});

test('Health 0 starts live custody; the capture is written', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-silas-4', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39()?.d?.phase === 3);
  await page.evaluate(() => window.__ffp!.silasDamage(99999));
  await page.waitForFunction(() => window.__ffp!.m39()!.d!.captured, undefined, {
    timeout: 30_000,
  });
  await page.screenshot({ path: `test-results/m39d-custody-${testInfo.project.name}.png` });
});
