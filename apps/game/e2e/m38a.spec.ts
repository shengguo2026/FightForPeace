import { expect, test } from '@playwright/test';

/**
 * M38a *The Road Between* frame in the browser: the Hub's Chronicle page loops RB-F01 over the
 * key art and cannot launch yet (M38d installs the Chronicle); the Lab's *Road Between* panel
 * plays both still sequences to the end with tap to advance and skip, and opens the briefing
 * with its drawn labels. The headless parts are packages/sim/test/m38a.test.ts and
 * tests/media/m38a.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

test('the Chronicle page loops RB-F01 and cannot launch yet', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=all');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-chronicle').click();
  await page.getByTestId('hub-entry-chronicle.road-between').click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('rb-f01-loop')).toHaveCount(1);
  await expect(page.getByTestId('card-play-solo')).toBeDisabled();
  await page.screenshot({ path: 'test-results/m38a-chronicle.png' });
  expect(errors).toEqual([]);
});

test('the Lab plays both Road Between sequences and the briefing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-road-between')).toBeVisible();

  // The First Contract: tap through every picture to the end; FC02 shows Kael's portrait (the
  // Lab hero is not a founder, so Kael answers).
  await page.getByTestId('rb-play-opening').click();
  await expect(page.getByTestId('rb-cinema-still')).toBeVisible();
  for (let i = 0; i < 6 && (await page.getByTestId('rb-cinema-portraits').count()) === 0; i += 1)
    await page.getByTestId('rb-cinema-next').click();
  await expect(page.getByTestId('rb-cinema-portrait-kael')).toHaveCount(1);
  await expect(page.getByTestId('rb-cinema-portrait-kael')).toHaveAttribute(
    'src',
    'art/shell/portrait-wayfarer-kael.webp',
  );
  for (let i = 0; i < 6 && (await page.getByTestId('rb-cinema-next').count()); i += 1)
    await page.getByTestId('rb-cinema-next').click();
  await expect(page.getByTestId('rb-cinema-still')).toHaveCount(0);

  // Nothing Taken, Nothing Owed with every insert, then skipped.
  await page.getByTestId('rb-record').selectOption('everything');
  await page.getByTestId('rb-play-ending').click();
  await expect(page.getByTestId('rb-cinema-still')).toBeVisible();
  await expect(page.getByTestId('rb-cinema-caption')).toBeVisible();
  await page.screenshot({ path: 'test-results/m38a-ending.png' });
  await page.getByTestId('rb-cinema-skip').click();
  await expect(page.getByTestId('rb-cinema-still')).toHaveCount(0);

  // The briefing draws the three links, the five crates and the Watch's three rules.
  await page.getByTestId('rb-briefing-open').click();
  await expect(page.getByTestId('rb-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="rb-brief-link-"]')).toHaveCount(3);
  await expect(page.getByTestId('rb-brief-link-gorge')).toContainText('Meltwater Gorge');
  await expect(page.locator('[data-testid^="rb-brief-crate-"]')).toHaveCount(5);
  await expect(page.getByTestId('rb-brief-rules')).toContainText('Posted fee only');
  await page.screenshot({ path: 'test-results/m38a-briefing.png' });
  await page.getByTestId('rb-briefing').click();
  await expect(page.getByTestId('rb-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
