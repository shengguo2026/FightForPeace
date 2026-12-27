import { expect, test, type Page } from '@playwright/test';

/**
 * M38c *The Road Between* racket, Ren Qiao and the caravan in the browser: every M38c Lab room
 * starts, runs and draws without a page error (the travellers, the caravan truck, the crates,
 * the record panel); in the Crate Lifter's room he lifts a crate from the truck bed and runs
 * with it; in the Staff Guide's room the marked shove makes a traveller group stumble. The
 * headless parts are packages/sim/test/m38c.test.ts and tests/media/m38c.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m38-passtout',
  'lab-m38-staffguide',
  'lab-m38-cratelifter',
  'lab-m38-whistle',
  'lab-m38-racket',
  'lab-m38-ren-1',
  'lab-m38-ren-2',
  'lab-m38-ren',
  'lab-m38-crate-recovered',
  'lab-m38-escort',
  'lab-m38-custody',
  'lab-m38-custody-coop',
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

test('every M38c room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    expect(await page.evaluate(() => window.__ffp!.m38())).not.toBeNull();
    await page.screenshot({ path: `test-results/m38c-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the Crate Lifter lifts a crate from the truck bed and runs with it', async ({
  page,
}, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m38-crate-recovered', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m38() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(300, 900));
  await page.waitForFunction(() => window.__ffp!.m38()!.carried > 0, undefined, {
    timeout: 120_000,
    polling: 250,
  });
  expect(await page.evaluate(() => window.__ffp!.m38()!.crates.some((c) => c.state === 1))).toBe(
    true,
  );
  await waitFrames(page, 30);
  await page.screenshot({ path: `test-results/m38c-carry-${testInfo.project.name}.png` });
});

test('the marked shove makes a traveller group stumble', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m38-staffguide', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m38() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(300, 900));
  await page.waitForFunction(() => window.__ffp!.m38()!.jobs.some((j) => j.working), undefined, {
    timeout: 120_000,
    polling: 100,
  });
  await page.screenshot({ path: `test-results/m38c-shove-warning-${testInfo.project.name}.png` });
  await page.waitForFunction(() => window.__ffp!.m38()!.stumbled > 0, undefined, {
    timeout: 60_000,
    polling: 100,
  });
  await page.screenshot({ path: `test-results/m38c-stumbled-${testInfo.project.name}.png` });
});
