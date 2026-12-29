import { expect, test, type Page } from '@playwright/test';

/**
 * M40b Stage 8 civilians, Employee Services and the support network in the browser: every M40b
 * Lab room starts, runs and draws without a page error (doors, people, pylons, indicators,
 * partitions, Wenshou, the care wing, the record panel); a hero authenticates the intervention
 * order at the Forum doors and Forum security answers. The headless parts are
 * packages/sim/test/m40b.test.ts and tests/media/m40b.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m40-doors',
  'lab-m40-atrium',
  'lab-m40-pylons',
  'lab-m40-corridor',
  'lab-m40-wenshou',
  'lab-m40-property',
  'lab-m40-care',
  'lab-m40-conditions',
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

test('every M40b room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    expect(await page.evaluate(() => window.__ffp!.m40())).not.toBeNull();
    await page.screenshot({ path: `test-results/m40b-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the intervention order is authenticated at the Forum doors', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-doors', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1100, 760));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m40()!.ordered, undefined, { timeout: 30_000 });
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 30);
  await page.screenshot({ path: `test-results/m40b-order-${testInfo.project.name}.png` });
  const s = await page.evaluate(() => window.__ffp!.m40()!);
  expect(s.security.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
