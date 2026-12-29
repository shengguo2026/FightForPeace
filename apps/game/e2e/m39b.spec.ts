import { expect, test, type Page } from '@playwright/test';

/**
 * M39b *The Hidden Ledger* evidence, witnesses and Wenshou in the browser: every M39b Lab room
 * starts, runs and draws without a page error (records, witness groups, Wenshou, Tomas, the
 * record panel); a hero searches the Acquisition Ledger, opens the untimed review and stabilizes
 * it; the Archive Suppressor's warned erasure shows its tell; Wenshou answers a call. The
 * headless parts are packages/sim/test/m39b.test.ts and tests/media/m39b.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m39-ledger',
  'lab-m39-records',
  'lab-m39-core',
  'lab-m39-witnesses',
  'lab-m39-routes',
  'lab-m39-wenshou',
  'lab-m39-property',
  'lab-m39-handover',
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

test('every M39b room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    expect(await page.evaluate(() => window.__ffp!.m39())).not.toBeNull();
    await page.screenshot({ path: `test-results/m39b-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('Stage 7 and Stage 8 rooms draw no foreground (playtest M40b)', async ({ page }) => {
  // Guo 2026-12-29: every foreground occluder out of Stage 7 and Stage 8 (lesson AZ7); before,
  // the layer turned see-through over a hero (M39b).
  await ready(page);
  await page.evaluate(() => window.__ffp!.setQuality('high'));
  for (const arena of ['lab-m39-ledger', 'lab-m39-core', 'lab-m40-atrium', 'lab-m40-corridor']) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await page.evaluate(() => window.__ffp!.moveHeroes(300, 900));
    await waitFrames(page, 40);
    expect(await page.evaluate(() => window.__ffp!.fgLayers()), arena).toBe(0);
    expect(await page.evaluate(() => window.__ffp!.fgAlpha()), arena).toBe(1);
  }
});

test('search, the untimed review and stabilize the Acquisition Ledger', async ({
  page,
}, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-ledger', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1680, 760));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.ledgers[0]!.state === 1, undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 4);
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.hold[0]!.kind === 2, undefined, {
    timeout: 10_000,
  });
  await waitFrames(page, 30);
  await page.screenshot({ path: `test-results/m39b-review-${testInfo.project.name}.png` });
  // Still open: the review has no timer.
  expect(await page.evaluate(() => window.__ffp!.m39()!.hold[0]!.kind)).toBe(2);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.ledgers[0]!.state === 3, undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  await page.screenshot({ path: `test-results/m39b-stabilized-${testInfo.project.name}.png` });
});

test('the warned erasure shows its tell', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-core', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(400, 900));
  await page.waitForFunction(() => window.__ffp!.m39()!.jobs.some((j) => j.working), undefined, {
    timeout: 120_000,
    polling: 100,
  });
  await waitFrames(page, 30);
  await page.screenshot({ path: `test-results/m39b-erasure-${testInfo.project.name}.png` });
});

test('Wenshou answers a call at its marked point', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-wenshou', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1700, 900));
  await waitFrames(page, 10);
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.hold[0]!.kind === 6, undefined, {
    timeout: 10_000,
  });
  await page.screenshot({ path: `test-results/m39b-choose-${testInfo.project.name}.png` });
  await waitFrames(page, 4);
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.robot[0]!.state >= 1, undefined, {
    timeout: 10_000,
  });
  await page.waitForFunction(() => window.__ffp!.m39()!.wenshou?.mode !== 1, undefined, {
    timeout: 30_000,
  });
  await page.screenshot({ path: `test-results/m39b-wenshou-${testInfo.project.name}.png` });
});
