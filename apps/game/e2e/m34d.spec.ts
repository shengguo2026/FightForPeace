import { expect, test } from '@playwright/test';

/**
 * M34d *The Medicine Road* in the browser: the Hub case launches the stage file with *Before
 * the Long Road*; Su Wanqing briefs over the route map; the dispatch yard draws with the
 * convoy strip; the run ends in *The Road Reaches Them* and the results show the Delivery
 * Report, then lead back to the village (lesson AC4). The headless parts are
 * packages/sim/test/m34d*.test.ts and tests/media/m34d.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

test('the Hub case, Before the Long Road, the briefing, the run, the ending and the results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage6');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  const mr = page.getByTestId('hub-entry-curated.medicine-road');
  await expect(mr).toHaveAttribute('data-state', 'open');
  await mr.click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toHaveText('The Medicine Road');
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Before the Long Road');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.screenshot({ path: 'test-results/m34d-briefing.png' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toBeVisible();
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'dispatch-test');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await expect(page.getByTestId('hud-medicine')).toBeVisible();
  await page.screenshot({ path: 'test-results/m34d-yard.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('The Road Reaches Them');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('The Medicine Road');
  await expect(page.getByTestId('results')).toContainText('Delivery Report');
  await page.screenshot({ path: 'test-results/m34d-results.png' });
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
