import { expect, test, type Page } from '@playwright/test';

/**
 * M39a Stage 7 frame in the browser: after a Stage 6 clear the stage select offers Stage 7 with
 * the S7-F01 loop behind it, says it is coming in a later update and cannot launch, and previews
 * the briefing with its drawn labels; the Lab's *Stage 7* panel plays both still sequences to
 * the end with tap to advance and skip. The headless parts are packages/sim/test/m39a.test.ts,
 * tests/media/m39a.test.ts and tests/lint/m39-text.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

async function open(page: Page) {
  await page.goto('/?shell');
  await page.waitForFunction(() => window.__ffp?.shell.screen() !== 'boot');
  await page.getByTestId('setup-language-en').click();
  await page.getByTestId('setup-next').click();
  await page.getByTestId('setup-layout-qwerty').click();
  await page.keyboard.press('Enter');
  await page.getByTestId('setup-name').fill('Guo');
  await page.getByTestId('setup-finish').click();
  await expect(page.getByTestId('village')).toBeVisible();
}

test('the stage select shows Stage 7 once Stage 6 is complete, planned', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    for (const s of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'])
      window.__ffp!.shell.completeStage(s);
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('stage-select')).toBeVisible();
  await expect(page.getByTestId('stage-locked-stage7')).toContainText('The Hidden Ledger');
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage6'));
  await expect(page.getByTestId('stage-locked-stage7')).toHaveCount(0);
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 8 && (await pick.getAttribute('data-value')) !== 'stage7'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage7');
  await expect(page.getByTestId('stage-planned')).toContainText('Coming in a later update');
  await expect(page.getByTestId('s7-f01-loop')).toHaveCount(1);
  await expect(page.getByTestId('stage-next')).toBeDisabled();
  await page.screenshot({ path: 'test-results/m39a-stage-select.png' });
  await page.getByTestId('s7-preview').click();
  await expect(page.getByTestId('s7-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="s7-brief-link-"]')).toHaveCount(6);
  await expect(page.getByTestId('s7-brief-record-ledger.acquisition')).toContainText(
    'Acquisition Ledger',
  );
  await expect(page.getByTestId('s7-brief-priorities')).toContainText('People first');
  await page.screenshot({ path: 'test-results/m39a-briefing.png' });
  await page.getByTestId('s7-briefing').click();
  await expect(page.getByTestId('s7-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});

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
