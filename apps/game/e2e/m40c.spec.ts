import { expect, test, type Page } from '@playwright/test';

/**
 * M40c Stage 8 archive, Damon and the custody ledger in the browser: every M40c Lab room starts,
 * runs and draws without a page error (the records cages, the Data Spine, the vault, Damon's
 * suite, the record panel and the "Next:" line); a hero secures a records group, and a hero
 * secures one of Damon's suite controls. The headless parts are packages/sim/test/m40c.test.ts
 * and tests/media/m40c.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m40-archive',
  'lab-m40-spine',
  'lab-m40-recovery',
  'lab-m40-accounts',
  'lab-m40-damon',
  'lab-m40-damon-quick',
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

test('every M40c room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    const s = await page.evaluate(() => window.__ffp!.m40());
    expect(s?.c, arena).not.toBeNull();
    await page.screenshot({ path: `test-results/m40c-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('a hero secures a records group', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-archive', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40()?.c?.archive != null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1500, 700));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m40()!.c!.archive!.secured[0], undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 20);
  await page.screenshot({ path: `test-results/m40c-secured-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test("a hero secures one of Damon's suite controls", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-damon', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40()?.c?.damon != null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1300, 700));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m40()!.c!.damon!.secured[0], undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 20);
  await page.screenshot({ path: `test-results/m40c-control-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
