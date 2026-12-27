import { expect, test } from '@playwright/test';

/**
 * M38d *The Road Between* in the browser: the Hub's Chronicle page launches the stage file
 * with *The First Contract*; the tea-stall briefing draws its labels, then the briefing panel
 * offers the Wayfarer Watch card; the Caravan Camp draws with the record panel; at the Pass
 * Gate the run ends in *Nothing Taken, Nothing Owed* and the results show the Caravan Report,
 * then lead back (lesson AC4). The whole route to Ren Qiao's custody is played headless by the
 * road bot in packages/sim/test/m38d.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

test('the Hub Chronicle, The First Contract, the briefing, the run, the ending and the results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage6');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-chronicle').click();
  const rb = page.getByTestId('hub-entry-chronicle.road-between');
  await expect(rb).toHaveAttribute('data-state', 'open');
  await rb.click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toContainText('Road Between');
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('The First Contract');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('rb-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="rb-brief-link-"]')).toHaveCount(3);
  await page.screenshot({ path: 'test-results/m38d-tea-stall.png' });
  await page.getByTestId('rb-briefing').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('five seed crates');
  await expect(page.getByTestId('briefing-guide-wayfarer')).toBeVisible();
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  // Lesson AP4: the Get Ready screen shows the tea-stall table, never Stage 1's elder.
  const readyBg = await page.getByTestId('ready').evaluate((el) => el.style.backgroundImage);
  expect(readyBg).toContain('rb-brief');
  expect(readyBg).not.toContain('s1-intro-06');
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'fee-at-dawn');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m38d-camp.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('Nothing Taken, Nothing Owed');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Caravan Report');
  await expect(page.getByTestId('results')).toContainText('Conduct');
  await page.screenshot({ path: 'test-results/m38d-results.png' });
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
