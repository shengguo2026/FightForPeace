import { expect, test, type Page } from '@playwright/test';

/**
 * M36a Stage 6 frame in the browser: after a Stage 5 clear the stage select offers Stage 6
 * with the S6-F01 loop behind it, says it is coming in a later update and cannot launch, and
 * previews the briefing with its drawn labels; the Lab's *Stage 6* panel plays all three still
 * sequences to the end with tap to advance and skip, with the evidence labels. The headless
 * parts are packages/sim/test/m36a.test.ts and tests/media/m36a.test.ts.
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

test('the stage select shows Stage 6 with its loop and cannot launch it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    for (const s of ['stage1', 'stage2', 'stage3', 'stage4']) window.__ffp!.shell.completeStage(s);
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('stage-select')).toBeVisible();
  await expect(page.getByTestId('stage-locked-stage6')).toContainText('The Price of Leverage');
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage5'));
  await expect(page.getByTestId('stage-locked-stage6')).toHaveCount(0);
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 7 && (await pick.getAttribute('data-value')) !== 'stage6'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage6');
  await expect(page.getByTestId('s6-f01-loop')).toHaveCount(1);
  await expect(page.getByTestId('stage-planned')).toHaveText('Coming in a later update');
  await expect(page.getByTestId('stage-next')).toBeDisabled();
  await page.screenshot({ path: 'test-results/m36a-stage-select.png' });

  // The briefing preview draws the zones, asset markers, branches and priorities.
  await page.getByTestId('s6-preview').click();
  await expect(page.getByTestId('s6-briefing')).toBeVisible();
  await expect(page.getByTestId('s6-brief-zone-bridge')).toContainText('Modern Transport Bridge');
  await expect(page.locator('[data-testid^="s6-brief-zone-"]')).toHaveCount(6);
  await expect(page.locator('[data-testid^="s6-brief-asset-"]')).toHaveCount(5);
  await expect(page.locator('[data-testid^="s6-brief-branch-"]')).toHaveCount(2);
  await expect(page.getByTestId('s6-brief-priorities')).toContainText('Protect civilians');
  await page.screenshot({ path: 'test-results/m36a-briefing.png' });
  await page.getByTestId('s6-briefing').click();
  await expect(page.getByTestId('s6-briefing')).toHaveCount(0);
  expect(await page.evaluate(() => window.__ffp!.shell.screen())).toBe('stage');
  expect(errors).toEqual([]);
});

test('the Lab plays all three Stage 6 sequences', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-stage6')).toBeVisible();

  // Morning of Renewal: tap through every picture to the end; Sheng Guo's portrait shows.
  await page.getByTestId('s6-play-morning').click();
  await expect(page.getByTestId('s6-cinema-still')).toBeVisible();
  let portrait = false;
  for (let i = 0; i < 8 && (await page.getByTestId('s6-cinema-next').count()); i += 1) {
    portrait ||= (await page.getByTestId('s6-cinema-portrait-elder').count()) > 0;
    await page.getByTestId('s6-cinema-next').click();
  }
  expect(portrait).toBe(true);
  await expect(page.getByTestId('s6-cinema-still')).toHaveCount(0);

  // The Line Is Cut: to the evidence insert with its five labels.
  await page.getByTestId('s6-play-line').click();
  for (let i = 0; i < 3; i += 1) await page.getByTestId('s6-cinema-next').click();
  await expect(page.getByTestId('s6-evidence')).toBeVisible();
  await expect(page.locator('[data-testid^="s6-evidence-"]')).toHaveCount(5);
  await expect(page.getByTestId('s6-evidence-header')).toContainText('recovery-order header');
  await page.screenshot({ path: 'test-results/m36a-evidence.png' });
  await page.getByTestId('s6-cinema-next').click();
  await expect(page.getByTestId('s6-cinema-still')).toHaveCount(0);

  // Leverage Retained with every insert, then skipped.
  await page.getByTestId('s6-record').selectOption('everything');
  await page.getByTestId('s6-play-leverage').click();
  await expect(page.getByTestId('s6-cinema-still')).toBeVisible();
  await expect(page.getByTestId('s6-cinema-caption')).toBeVisible();
  await page.getByTestId('s6-cinema-skip').click();
  await expect(page.getByTestId('s6-cinema-still')).toHaveCount(0);
  expect(errors).toEqual([]);
});
