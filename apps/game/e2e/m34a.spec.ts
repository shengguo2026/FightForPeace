import { expect, test } from '@playwright/test';

/**
 * M34a *The Medicine Road* frame in the browser: the Hub case page loops MR-F01 (since M34d
 * it launches the mission); the Lab's *Medicine Road* panel plays both still sequences to the end with
 * tap to advance and skip, and opens the briefing with its drawn labels. The headless parts
 * are packages/sim/test/m34a.test.ts and packages/platform/test/m34a.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

test('the case page loops MR-F01 and launches (M34d)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage6');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  await page.getByTestId('hub-entry-curated.medicine-road').click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('mr-f01-loop')).toHaveCount(1);
  // M34d opens the mission: the card launches it now.
  await expect(page.getByTestId('card-play-solo')).toBeEnabled();
  await page.screenshot({ path: 'test-results/m34a-case.png' });
  expect(errors).toEqual([]);
});

test('the Lab plays both Medicine Road sequences and the briefing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-medicine-road')).toBeVisible();

  // Before the Long Road: tap through every picture to the end.
  await page.getByTestId('mr-play-before').click();
  await expect(page.getByTestId('mr-cinema-still')).toBeVisible();
  await expect(page.getByTestId('mr-cinema-portraits')).toHaveCount(0);
  for (let i = 0; i < 12 && (await page.getByTestId('mr-cinema-next').count()); i += 1)
    await page.getByTestId('mr-cinema-next').click();
  await expect(page.getByTestId('mr-cinema-still')).toHaveCount(0);

  // The Road Reaches Them with every insert, then skipped.
  await page.getByTestId('mr-record').selectOption('everything');
  await page.getByTestId('mr-play-reaches').click();
  await expect(page.getByTestId('mr-cinema-still')).toBeVisible();
  await expect(page.getByTestId('mr-cinema-caption')).toBeVisible();
  await page.getByTestId('mr-cinema-skip').click();
  await expect(page.getByTestId('mr-cinema-still')).toHaveCount(0);

  // The briefing draws its place labels, six tags and the manifest.
  await page.getByTestId('mr-briefing-open').click();
  await expect(page.getByTestId('mr-briefing')).toBeVisible();
  await expect(page.getByTestId('mr-brief-place-tunnel')).toHaveText('Old Service Tunnel');
  await expect(page.locator('[data-testid^="mr-brief-tag-"]')).toHaveCount(6);
  await expect(page.getByTestId('mr-brief-manifest')).toContainText('Medicine');
  await page.screenshot({ path: 'test-results/m34a-briefing.png' });
  await page.getByTestId('mr-briefing').click();
  await expect(page.getByTestId('mr-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
