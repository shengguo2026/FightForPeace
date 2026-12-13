import { expect, test } from '@playwright/test';

/**
 * M33b *No Escape at Reedwater* in the browser: the Hub case opens after Stage 3 and launches
 * the stage file with *The Toll at Dawn*; the briefing shows Lin Lan at the map when she is
 * not playing; the first beat draws over its market backdrop; the run ends in *Passage
 * Restored* and the results with the four grades, the three blocks and "Lin Lan unlocked".
 * The headless parts are packages/sim/test/m33b*.test.ts and packages/platform/test/m33b.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

test('the Hub case, The Toll at Dawn, the briefing, the run, Passage Restored and the results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage3');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  const rw = page.getByTestId('hub-entry-curated.no-escape-at-reedwater');
  await expect(rw).toHaveAttribute('data-state', 'open');
  await rw.click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toHaveText('No Escape at Reedwater');
  await page.screenshot({ path: 'test-results/m33b-card.png' });
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('The Toll at Dawn');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('intro-caption')).toContainText('Reedwater');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  // Lin is not playing: she briefs from the map table (§6.3).
  await expect(page.getByTestId('briefing-line')).toContainText('Lin Lan');
  await page.screenshot({ path: 'test-results/m33b-briefing.png' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('Cassian Rook');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'market-toll-line');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m33b-market.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('Passage Restored');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('No Escape at Reedwater');
  await expect(page.getByTestId('results-grade')).toHaveCount(4);
  await expect(page.getByTestId('results')).toContainText('Lin Lan unlocked');
  await page.screenshot({ path: 'test-results/m33b-results.png' });
  expect(errors).toEqual([]);
});
