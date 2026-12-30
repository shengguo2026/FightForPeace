import { expect, test, type Page } from '@playwright/test';

/**
 * M40a Stage 8 frame in the browser: after a Stage 7 clear the stage select offers Stage 8 with
 * the S8-F01 loop behind it (it launches since M40f) and the briefing draws its labels after
 * *Mandate to Protect*; the Lab's *Stage 8* panel plays *Mandate to Protect*, the
 * reviews and *Peace Is Built* with Kael's choice to the end. The headless parts are
 * packages/sim/test/m40a.test.ts, tests/media/m40a.test.ts and tests/lint/m40-text.test.ts.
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

test('the stage select shows Stage 8 once Stage 7 is complete, and its briefing', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.evaluate(() => {
    for (const s of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6'])
      window.__ffp!.shell.completeStage(s);
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('stage-select')).toBeVisible();
  await expect(page.getByTestId('stage-locked-stage8')).toContainText('Fight for Peace');
  await page.evaluate(() => window.__ffp!.shell.completeStage('stage7'));
  await expect(page.getByTestId('stage-locked-stage8')).toHaveCount(0);
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 10 && (await pick.getAttribute('data-value')) !== 'stage8'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage8');
  // M40f: the stage launches; the briefing follows *Mandate to Protect*.
  await expect(page.getByTestId('stage-planned')).toHaveCount(0);
  await expect(page.getByTestId('s8-f01-loop')).toHaveCount(1);
  await expect(page.getByTestId('stage-next')).toBeEnabled();
  await page.screenshot({ path: 'test-results/m40a-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('s8-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="s8-brief-link-"]')).toHaveCount(7);
  await expect(page.getByTestId('s8-brief-marker-forum')).toContainText('Meridian Forum');
  await expect(page.getByTestId('s8-brief-priorities')).toContainText('Uninvolved people first');
  await expect(page.getByTestId('s8-brief-voluntary')).toContainText('own choice');
  await page.screenshot({ path: 'test-results/m40a-briefing.png' });
  await page.getByTestId('s8-briefing').click();
  await expect(page.getByTestId('s8-briefing')).toHaveCount(0);
  await expect(page.getByTestId('briefing')).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Lab plays the Stage 8 sequences and Kael's choice", async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-stage8')).toBeVisible();

  // Mandate to Protect: tap through every picture to the end; MP05 lays the Lab hero over it.
  await page.getByTestId('s8-play-opening').click();
  await expect(page.getByTestId('s8-cinema-still')).toBeVisible();
  for (let i = 0; i < 6 && (await page.getByTestId('s8-cinema-portraits').count()) === 0; i += 1)
    await page.getByTestId('s8-cinema-next').click();
  await expect(page.getByTestId('s8-cinema-portraits')).toHaveCount(1);
  for (let i = 0; i < 6 && (await page.getByTestId('s8-cinema-next').count()); i += 1)
    await page.getByTestId('s8-cinema-next').click();
  await expect(page.getByTestId('s8-cinema-still')).toHaveCount(0);

  // The three reviews with the everything record, each skipped in turn.
  await page.getByTestId('s8-record').selectOption('everything');
  await page.getByTestId('s8-play-reviews').click();
  for (let i = 0; i < 3; i += 1) {
    await expect(page.getByTestId('s8-cinema-caption')).toBeVisible();
    await page.getByTestId('s8-cinema-skip').click();
  }
  await expect(page.getByTestId('s8-cinema-still')).toHaveCount(0);

  // Peace Is Built: chapter 1 and the invitation skipped, then Kael's choice by keyboard.
  await page.getByTestId('s8-play-peace').click();
  await page.getByTestId('s8-cinema-skip').click();
  await expect(page.getByTestId('s8-cinema-still')).toBeVisible();
  await page.getByTestId('s8-cinema-skip').click();
  await expect(page.getByTestId('s8-choice')).toBeVisible();
  await page.screenshot({ path: 'test-results/m40a-choice.png' });
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('s8-choice-meet_later')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('s8-choice')).toHaveCount(0);
  await expect(page.getByTestId('s8-cinema-still')).toHaveAttribute('src', /s8-pb05b/);
  await page.getByTestId('s8-cinema-skip').click();
  await expect(page.getByTestId('s8-cinema-still')).toBeVisible();
  await page.getByTestId('s8-cinema-skip').click();
  await expect(page.getByTestId('s8-cinema-still')).toHaveCount(0);

  await page.getByTestId('s8-briefing-open').click();
  await expect(page.getByTestId('s8-briefing')).toBeVisible();
  await page.getByTestId('s8-briefing').click();
  await expect(page.getByTestId('s8-briefing')).toHaveCount(0);
  expect(errors).toEqual([]);
});
