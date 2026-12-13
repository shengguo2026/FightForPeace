import { expect, test, type Page } from '@playwright/test';

/**
 * M33c Lin Lan everywhere in the browser: the Reedwater case page and set-up play the RW-F01
 * loop (the start still with video off); clearing Reedwater unlocks Lin, who then appears in
 * the Curated Mission set-up of *Storm over Qinglan* (Story Mode never offering her is
 * covered headless). The
 * headless parts are packages/platform/test/m33c.test.ts and packages/sim/test/m33c.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

async function hub(page: Page, caps = ''): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/?hublab=stage3${caps}`);
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  return errors;
}

async function setup(page: Page, family: string, id: string): Promise<void> {
  await page.getByTestId(`hub-family-${family}`).click();
  await page.getByTestId(`hub-entry-${id}`).click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await expect(page.getByTestId('setup-mission')).toBeVisible();
}

test('the case page loops RW-F01; the clear unlocks Lin for Curated Missions', async ({ page }) => {
  const errors = await hub(page);
  await page.getByTestId('hub-family-curated').click();
  await expect(page.getByTestId('hub-entry-curated.storm-over-qinglan')).toBeVisible();
  // Before the clear: Lin is not offered by Storm over Qinglan.
  await setup(page, 'curated', 'curated.storm-over-qinglan');
  await expect(page.getByTestId('setup-heroes')).not.toContainText('Lin Lan');
  await page.goto('/?hublab=stage3');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');

  await page.getByTestId('hub-family-curated').click();
  await page.getByTestId('hub-entry-curated.no-escape-at-reedwater').click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('rw-f01-loop')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/m33c-case.png' });
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await expect(page.getByTestId('rw-f01-loop')).toHaveCount(1);
  // In her own package Lin is a guest from the start.
  await expect(page.getByTestId('setup-heroes')).toContainText('Lin Lan');
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toContainText('Lin Lan unlocked');
  await expect(page.getByTestId('results')).toContainText('Free Practice');
  await page.getByTestId('results-village').click();
  await page.getByTestId('menu-missions').click();
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');

  await setup(page, 'curated', 'curated.storm-over-qinglan');
  await expect(page.getByTestId('setup-heroes')).toContainText('Lin Lan');
  await page.screenshot({ path: 'test-results/m33c-storm-setup.png' });
  expect(errors).toEqual([]);
});

test('with video off the case page shows the RW-F01 start still', async ({ page }) => {
  const errors = await hub(page, '&caps=-video');
  await page.getByTestId('hub-family-curated').click();
  await page.getByTestId('hub-entry-curated.no-escape-at-reedwater').click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('rw-f01-loop')).toHaveCount(0);
  expect(errors).toEqual([]);
});
