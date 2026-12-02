import { expect, test, type Page } from '@playwright/test';

/**
 * M31c Stage 4 media and polish in the browser: the opening chapter *Three Who Stand Between*
 * before the briefing, the briefing's Protect the Chain button into the Guide, the Museum's
 * Stage 4 pictures, chapters and pieces, and *Truth Under Seal* and *A Road Chosen Freely*
 * after the clear. The headless parts are packages/platform/test/m31c.test.ts,
 * packages/sim/test/m31c-lesson.test.ts and tests/lint/m31c-text.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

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
  await page.evaluate(() => {
    window.__ffp!.shell.completeStage('stage1');
    window.__ffp!.shell.completeStage('stage2');
    window.__ffp!.shell.completeStage('stage3');
  });
}

test('Stage 4: the opening chapter, Protect the Chain and the two ending chapters', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 4 && (await pick.getAttribute('data-value')) !== 'stage4'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage4');
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('whats-new')).toBeVisible();
  for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Three Who Stand Between');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('intro-caption')).toContainText('Changling road');
  await page.screenshot({ path: 'test-results/m31c-opening.png' });
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-guide-chain').click();
  await expect(page.getByTestId('guide-title')).toHaveText('Protect the Chain');
  await expect(page.getByTestId('guide-page')).toContainText('Recovered');
  await page.screenshot({ path: 'test-results/m31c-guide.png' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'seals-gate');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m31c-transfer-yard.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('Truth Under Seal');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('ending-caption')).toContainText('restrained');
  await page.screenshot({ path: 'test-results/m31c-truth.png' });
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('A Road Chosen Freely');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});

test('the Museum holds the Stage 4 pictures, chapters and the Four Seals', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage4'));
  await page.getByTestId('menu-museum').click();
  await page.getByTestId('museum-section-picture').click();
  await expect(page.getByTestId('museum-entry-picture.keyart-s4')).toBeVisible();
  await expect(page.getByTestId('museum-entry-picture.s4-e06')).toBeVisible();
  await page.getByTestId('museum-sections').click();
  await page.getByTestId('museum-section-cinema').click();
  await expect(page.getByTestId('museum-entry-cinema.stage4.truth')).toBeVisible();
  await page.getByTestId('museum-sections').click();
  await page.getByTestId('museum-section-collection').click();
  await page.getByTestId('museum-entry-collection.four-seals').click();
  await expect(page.getByTestId('museum-collection-desc')).toContainText('ochre', {
    ignoreCase: true,
  });
  await expect(page.getByTestId('museum-locked-collection.road-guardian-token')).toBeVisible();
  await page.screenshot({ path: 'test-results/m31c-museum.png' });
});
