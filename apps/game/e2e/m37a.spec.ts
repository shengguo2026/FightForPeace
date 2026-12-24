import { expect, test } from '@playwright/test';

/**
 * M37a *The Vanishing Survey* frame in the browser: the Hub case page loops VS-F01 over the
 * key art (M37d installed it: the button launches now); the Lab's *Vanishing Survey* panel plays both still
 * sequences to the end with tap to advance and skip, and opens the briefing with its drawn
 * labels. The headless parts are packages/sim/test/m37a.test.ts and tests/media/m37a.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

test('the case page loops VS-F01 and launches (M37d)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=all');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  await page.getByTestId('hub-entry-curated.vanishing-survey').click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toContainText('Vanishing Survey');
  await expect(page.getByTestId('vs-f01-loop')).toHaveCount(1);
  // M37d installed the mission: the button is enabled.
  await expect(page.getByTestId('card-play-solo')).toBeEnabled();
  await page.screenshot({ path: 'test-results/m37a-case.png' });
  expect(errors).toEqual([]);
});

test('the Lab plays both Vanishing Survey sequences and the briefing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-vanishing-survey')).toBeVisible();

  // Lines That Protect: tap through every picture to the end; the Lab hero speaks over LP03.
  await page.getByTestId('vs-play-opening').click();
  await expect(page.getByTestId('vs-cinema-still')).toBeVisible();
  for (let i = 0; i < 6 && (await page.getByTestId('vs-cinema-portraits').count()) === 0; i += 1)
    await page.getByTestId('vs-cinema-next').click();
  await expect(page.getByTestId('vs-cinema-portraits')).toHaveCount(1);
  for (let i = 0; i < 6 && (await page.getByTestId('vs-cinema-next').count()); i += 1)
    await page.getByTestId('vs-cinema-next').click();
  await expect(page.getByTestId('vs-cinema-still')).toHaveCount(0);

  // Every Line Restored with every insert, then skipped.
  await page.getByTestId('vs-record').selectOption('everything');
  await page.getByTestId('vs-play-ending').click();
  await expect(page.getByTestId('vs-cinema-still')).toBeVisible();
  await expect(page.getByTestId('vs-cinema-caption')).toBeVisible();
  await page.screenshot({ path: 'test-results/m37a-ending.png' });
  await page.getByTestId('vs-cinema-skip').click();
  await expect(page.getByTestId('vs-cinema-still')).toHaveCount(0);

  // The briefing draws the five items, the five links and Wen Shuyi's priorities.
  await page.getByTestId('vs-briefing-open').click();
  await expect(page.getByTestId('vs-briefing')).toBeVisible();
  await expect(page.getByTestId('vs-brief-item-hazard-archive')).toHaveText(
    'Historical Hazard-Map Archive',
  );
  await expect(page.locator('[data-testid^="vs-brief-item-"]')).toHaveCount(5);
  await expect(page.locator('[data-testid^="vs-brief-link-"]')).toHaveCount(5);
  await expect(page.getByTestId('vs-brief-priorities')).toContainText('Check each case');
  await page.screenshot({ path: 'test-results/m37a-briefing.png' });
  await page.getByTestId('vs-briefing').click();
  await expect(page.getByTestId('vs-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
