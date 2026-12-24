import { expect, test } from '@playwright/test';

/**
 * M37d *The Vanishing Survey* in the browser: the Hub case launches the stage file with *Lines
 * That Protect*; the depot-office briefing draws its labels, then the briefing panel offers
 * Survey Recovery Operations; the depot draws with the survey strip; the run ends in *Every
 * Line Restored* and the results show the Survey Report, then lead back (lesson AC4). The
 * headless parts are packages/sim/test/m37d.test.ts, packages/platform/test/m37d.test.ts and
 * tests/media/m37d.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

test('the Hub case, Lines That Protect, the briefing, the run, the ending and the results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage6');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  const vs = page.getByTestId('hub-entry-curated.vanishing-survey');
  await expect(vs).toHaveAttribute('data-state', 'open');
  await vs.click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toContainText('Vanishing Survey');
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Lines That Protect');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('vs-briefing')).toBeVisible();
  await page.screenshot({ path: 'test-results/m37d-depot-office.png' });
  await page.getByTestId('vs-briefing').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('five genuine survey cases');
  await expect(page.getByTestId('briefing-guide-survey')).toBeVisible();
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  // Guo (M37d): the Get Ready screen shows the depot office, never Stage 1's elder (lesson AP4).
  const readyBg = await page.getByTestId('ready').evaluate((el) => el.style.backgroundImage);
  expect(readyBg).toContain('vs-brief');
  expect(readyBg).not.toContain('s1-intro-06');
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'depot');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await expect(page.getByTestId('hud-survey')).toBeVisible();
  await page.screenshot({ path: 'test-results/m37d-depot.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('Every Line Restored');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Survey Report');
  await expect(page.getByTestId('results')).toContainText('Protective Duty');
  await page.screenshot({ path: 'test-results/m37d-results.png' });
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
