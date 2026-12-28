import { expect, test, type Page } from '@playwright/test';

/**
 * M39e Stage 7 *The Hidden Ledger* in the browser: after a Stage 6 clear the stage select
 * launches Stage 7 with the S7-F01 loop behind it; *Converging Testimony* opens the run, the
 * Forward Office briefing draws its labels, then the briefing panel offers the Evidence
 * Protection card; the Forward Office draws; the run ends in *The Name behind the Ledger* and
 * the results show the Ledger Report, then lead back (lesson AC4). The whole route to Silas
 * Kern's custody is played headless by the Hidden Ledger bot in packages/sim/test/m39e.test.ts.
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
}

test('Stage 7 launches: the opening, the briefing, the run, the ending and the Ledger Report', async ({
  page,
}) => {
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
  await expect(page.getByTestId('stage-planned')).toHaveCount(0);
  await expect(page.getByTestId('s7-f01-loop')).toHaveCount(1);
  await expect(page.getByTestId('stage-next')).toBeEnabled();
  await page.screenshot({ path: 'test-results/m39e-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Converging Testimony');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('s7-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="s7-brief-link-"]')).toHaveCount(6);
  await expect(page.getByTestId('s7-brief-priorities')).toContainText('People first');
  await page.screenshot({ path: 'test-results/m39e-forward-office-briefing.png' });
  await page.getByTestId('s7-briefing').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('three original records');
  await expect(page.getByTestId('briefing-guide-evidence')).toBeVisible();
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  // Lesson AP4: the Get Ready screen shows the Forward Office, never Stage 1's elder.
  const readyBg = await page.getByTestId('ready').evaluate((el) => el.style.backgroundImage);
  expect(readyBg).toContain('s7-brief');
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'forward-office');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m39e-forward-office.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('The Name behind the Ledger');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Ledger Report');
  await expect(page.getByTestId('results')).toContainText('The records');
  await page.screenshot({ path: 'test-results/m39e-results.png' });
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
