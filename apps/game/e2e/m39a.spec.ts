import { expect, test } from '@playwright/test';

/**
 * M39a Stage 7 frame in the browser: the Lab's *Stage 7* panel plays both still sequences to the
 * end with tap to advance and skip (M39e moved the stage select, which now launches Stage 7,
 * to apps/game/e2e/m39e.spec.ts). The headless parts are packages/sim/test/m39a.test.ts,
 * tests/media/m39a.test.ts and tests/lint/m39-text.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

test('the Lab plays both Stage 7 sequences', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-stage7')).toBeVisible();

  // Converging Testimony: tap through every picture to the end; CT04 lays the Lab hero over it.
  await page.getByTestId('s7-play-opening').click();
  await expect(page.getByTestId('s7-cinema-still')).toBeVisible();
  for (let i = 0; i < 6 && (await page.getByTestId('s7-cinema-portraits').count()) === 0; i += 1)
    await page.getByTestId('s7-cinema-next').click();
  await expect(page.getByTestId('s7-cinema-portraits')).toHaveCount(1);
  for (let i = 0; i < 6 && (await page.getByTestId('s7-cinema-next').count()); i += 1)
    await page.getByTestId('s7-cinema-next').click();
  await expect(page.getByTestId('s7-cinema-still')).toHaveCount(0);

  // The Name behind the Ledger with every insert, then skipped.
  await page.getByTestId('s7-record').selectOption('everything');
  await page.getByTestId('s7-play-ending').click();
  await expect(page.getByTestId('s7-cinema-still')).toBeVisible();
  await expect(page.getByTestId('s7-cinema-caption')).toBeVisible();
  await page.screenshot({ path: 'test-results/m39a-ending.png' });
  await page.getByTestId('s7-cinema-skip').click();
  await expect(page.getByTestId('s7-cinema-still')).toHaveCount(0);

  await page.getByTestId('s7-briefing-open').click();
  await expect(page.getByTestId('s7-briefing')).toBeVisible();
  await page.getByTestId('s7-briefing').click();
  await expect(page.getByTestId('s7-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
