import { expect, test, type Page } from '@playwright/test';

/**
 * M32b Stage 5 · *The Bell Before Dawn* in the browser: the stage opens after Stage 4 with
 * its aids, the What's New cards and the briefing; the run starts at the Ledger Annex with
 * the opening caption; the clear shows the epilogue cards and the results in three parts
 * with the six grades. SAFEPASSAGE reads Not Applicable in This Stage. The headless parts are
 * packages/sim/test/m32b*.test.ts and packages/platform/test/m32b.test.ts.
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

test('Stage 5: What’s New, the briefing, the Ledger Annex and the results in three parts', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    for (const s of ['stage1', 'stage2', 'stage3']) window.__ffp!.shell.completeStage(s);
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('stage-select')).toBeVisible();
  await expect(page.getByTestId('stage-locked-stage5')).toContainText('The Bell Before Dawn');
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage4'));
  await expect(page.getByTestId('stage-locked-stage5')).toHaveCount(0);
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 5 && (await pick.getAttribute('data-value')) !== 'stage5'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage5');
  const difficulty = page.getByTestId('stage-difficulty');
  for (let i = 0; i < 4 && (await difficulty.getAttribute('data-value')) !== 'easy'; i += 1)
    await difficulty.click();
  await expect(page.getByTestId('stage-aid-protection')).toBeVisible();
  await page.screenshot({ path: 'test-results/m32b-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('whats-new')).toBeVisible();
  await expect(page.getByTestId('whats-new')).toContainText('Two defenders');
  for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
  // M32c: Records under Lamplight plays before the briefing.
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('briefing')).toContainText('emergency purchase order');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('Rovan Kest');
  await page.getByTestId('briefing-continue').click();
  // M32c: Two Defenders plays after the briefing.
  await expect(page.getByTestId('reconstruction')).toBeVisible();
  await page.getByTestId('reconstruction-skip-all').click();
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'ledger-annex');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m32b-ledger-annex.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('epilogue-card')).toBeVisible();
  await page.getByTestId('epilogue-skip').click();
  // M32c: What Judgment Left Behind and Both Truths follow the epilogue cards.
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('ending-skip-all').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('The Bell Before Dawn');
  await expect(page.getByTestId('results-grade')).toHaveCount(6);
  await expect(page.getByTestId('results-section')).toHaveCount(3);
  await expect(page.getByTestId('results')).toContainText('Fixed historical outcome');
  await page.screenshot({ path: 'test-results/m32b-results.png' });
  expect(errors).toEqual([]);
});

test('the Ledger Annex: the receipts are collected, then sealed, before the exit opens', async ({
  page,
}) => {
  await page.goto('/?stage=5&difficulty=easy&beat=1');
  await page.waitForFunction(() => window.__ffp && window.__ffp.frame() > 30);
  const state = () =>
    page.evaluate(
      () => (window.__ffp!.objectives() as { cases: { state: number }[] }).cases[0]!.state,
    );
  await page.evaluate(() => window.__ffp!.placeAt(0, 1400, 770));
  await page.keyboard.down('KeyJ');
  await expect.poll(state).toBe(1);
  await page.keyboard.up('KeyJ');
  // Collected is not enough: the anchor holds the exit until it is sealed (Guo 2026-12-07).
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(3000);
  await page.keyboard.up('KeyD');
  expect(await page.evaluate(() => window.__ffp!.run()?.beat)).toBe(0);
  await page.evaluate(() => window.__ffp!.placeAt(0, 1400, 770));
  await page.keyboard.down('KeyJ');
  await expect.poll(state, { timeout: 20_000 }).toBe(2);
  await page.keyboard.up('KeyJ');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__ffp!.run()?.beat === 1, null, { timeout: 60_000 });
  await page.keyboard.up('KeyD');
});
