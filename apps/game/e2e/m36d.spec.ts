import { expect, test, type Page } from '@playwright/test';

/**
 * M36d Hollis Brandt in the browser: his four Lab rooms start, run and draw without a page error;
 * the whole fight reaches *The Line Is Cut* at the Phase 3 entry (the clock holds while the
 * stills play), a skip shows the recap and the fight goes on; the Lab's chain button arms the
 * chain (never an award) and Restore returns to CP7; zero Health puts him into custody, not a
 * finished capture. The headless parts are packages/sim/test/m36d*.test.ts and
 * packages/platform/test/m36d.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = ['lab-m36-brandt-1', 'lab-m36-brandt-2', 'lab-m36-brandt-3', 'lab-m36-brandt'];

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

test('every Brandt room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await page.waitForFunction(() => window.__ffp!.brandt() !== null);
    // Phase 3's room reaches *The Line Is Cut* at once, and the clock holds while its stills
    // play (WebKit CI: longer than the wait), so the stills are skipped as a player would.
    await page.waitForFunction(
      ([f]) => window.__ffp!.frame() > f + 120 || window.__ffp!.brandt()?.revealHold === true,
      [await page.evaluate(() => window.__ffp!.frame())] as const,
      { timeout: 45_000 },
    );
    if (await page.evaluate(() => window.__ffp!.brandt()?.revealHold === true)) {
      await page.getByTestId('s6-reveal-skip').click();
      await page.getByTestId('s6-recap-continue').click();
      await waitFrames(page, 60);
    }
    await page.screenshot({ path: `test-results/m36d-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the chain button, CP7, and the reveal that holds the clock (skip: the recap)', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-brandt', 'medium'));
  await page.waitForFunction(() => window.__ffp!.brandt() !== null);
  await expect(page.getByTestId('s6-brandt-status')).toBeVisible();
  // The Lab button arms the chain for testing (recorded as Lab-armed, never awarded).
  await page.getByTestId('s6-brandt-arm').click();
  await page.waitForFunction(() => window.__ffp!.brandt()!.labArmed);
  // Restore returns to CP7: Phase 1, the chain cleared.
  await page.getByTestId('s6-brandt-restore').click();
  // (CP7 is the room as the Marshal Confrontation began: he walks in again.)
  await page.waitForFunction(() => {
    const b = window.__ffp!.brandt();
    return !!b && !b.labArmed && b.phase === 0;
  });
  // Cut the Line alone: the withdrawal order, then the stills on a calm frame.
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-brandt-3', 'medium'));
  await page.waitForFunction(() => window.__ffp!.brandt()?.revealHold === true, null, {
    timeout: 60_000,
  });
  await expect(page.getByTestId('s6-reveal-still')).toBeVisible();
  const held = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__ffp!.frame())).toBe(held);
  await page.getByTestId('s6-reveal-skip').click();
  await expect(page.getByTestId('s6-recap')).toBeVisible();
  await page.screenshot({ path: 'test-results/m36d-recap.png' });
  await page.getByTestId('s6-recap-continue').click();
  await expect(page.getByTestId('s6-recap')).toHaveCount(0);
  await waitFrames(page, 60);
  expect(await page.evaluate(() => window.__ffp!.brandt()!.revealHold)).toBe(false);
  // Zero Health: custody begins, and never completes by itself (AA1).
  await page.evaluate(() => window.__ffp!.brandtDamage(99999));
  await page.waitForFunction(() => (window.__ffp!.brandt()?.custody ?? -1) >= 1, null, {
    timeout: 60_000,
  });
  expect(errors).toEqual([]);
});
