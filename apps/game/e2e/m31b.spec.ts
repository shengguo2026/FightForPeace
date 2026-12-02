import { expect, test, type Page } from '@playwright/test';

/**
 * M31b Stage 4 · *The Weight of Inheritance* in the browser: the stage opens after Stage 3
 * with its Assisted aids on the stage screen, the What's New cards and the briefing; the
 * run starts at Seals at the Gate with the transfer caption; the clear tells *Truth Under
 * Seal* in the epilogue cards and the results show the four grades and the five sections
 * of the Chain-of-Custody Result Ledger, marked Assisted. The headless parts are
 * packages/sim/test/m31b*.test.ts and packages/platform/test/m31b.test.ts.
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

test('Stage 4: aids, What’s New, the briefing, the gate, Truth Under Seal and the ledger', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    window.__ffp!.shell.completeStage('stage1');
    window.__ffp!.shell.completeStage('stage2');
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('stage-select')).toBeVisible();
  // Locked until Stage 3 is complete.
  await expect(page.getByTestId('stage-locked-stage4')).toContainText('The Weight of Inheritance');
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage3'));
  await expect(page.getByTestId('stage-locked-stage4')).toHaveCount(0);
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 4 && (await pick.getAttribute('data-value')) !== 'stage4'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage4');
  const difficulty = page.getByTestId('stage-difficulty');
  for (let i = 0; i < 4 && (await difficulty.getAttribute('data-value')) !== 'easy'; i += 1)
    await difficulty.click();
  await expect(page.getByTestId('stage-aids-note')).toContainText('Assisted');
  await page.getByTestId('stage-aid-protection').click();
  await expect(page.getByTestId('stage-aid-protection')).toHaveAttribute('data-value', 'true');
  await page.screenshot({ path: 'test-results/m31b-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('whats-new')).toBeVisible();
  await expect(page.getByTestId('whats-new')).toContainText('The chain of custody');
  for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
  // M31c: the opening chapter plays before the briefing.
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('briefing')).toContainText('Regional Council');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('Kael Rell');
  await page.getByTestId('briefing-continue').click();
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'seals-gate');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m31b-seals-gate.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('epilogue-card')).toBeVisible();
  await page.getByTestId('epilogue-skip').click();
  // M31c: Truth Under Seal and A Road Chosen Freely follow the epilogue cards.
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('ending-skip').click();
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Truth Under Seal');
  await expect(page.getByTestId('results-grade')).toHaveCount(4);
  await expect(page.getByTestId('results-section')).toHaveCount(5);
  await expect(page.getByTestId('results')).toContainText('Evidence Integrity');
  await expect(page.getByTestId('results')).toContainText('Extended Protection Window');
  await page.screenshot({ path: 'test-results/m31b-results.png' });
  expect(errors).toEqual([]);
});
