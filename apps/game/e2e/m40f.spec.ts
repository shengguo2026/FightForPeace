import { expect, test, type Page } from '@playwright/test';

/**
 * M40f Stage 8 *Fight for Peace* in the browser: after a Stage 7 clear the stage select launches
 * Stage 8 with the S8-F01 loop behind it; *Mandate to Protect* opens the run, the staging
 * briefing map draws, then the briefing panel; the staging area draws; the run ends in *The Last
 * Order Ends*, Kael's choice (written once), *Peace Is Built*, the Campaign Completed page and the
 * chaptered credits, then the Intervention Report (lesson AC4). The whole route to Rhea's custody
 * is played headless by the Peace bot in packages/sim/test/m40f.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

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

test('Stage 8 launches and ends the campaign: briefing, run, ending, choice, Campaign Completed, credits', async ({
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
  await expect(page.getByTestId('stage-planned')).toHaveCount(0);
  await expect(page.getByTestId('s8-f01-loop')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/m40f-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Mandate to Protect');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('s8-briefing-map')).toBeVisible();
  await page.screenshot({ path: 'test-results/m40f-briefing-map.png' });
  await page.getByTestId('s8-briefing-map').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('three leaders');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  const readyBg = await page.getByTestId('ready').evaluate((el) => el.style.backgroundImage);
  expect(readyBg).toContain('s8-brief');
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'staging');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m40f-staging.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  const ending = page.getByTestId('ending');
  await expect(ending).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('The Last Order Ends');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('Peace Is Built: Accountability');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('Peace Is Built: The Invitation');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('s8-choice')).toBeVisible();
  await page.screenshot({ path: 'test-results/m40f-kael-choice.png' });
  await page.getByTestId('s8-choice-meet_later').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('Peace Is Built: Kael’s Answer');
  expect(
    await page.evaluate(
      () =>
        (window.__ffp!.shell.profile() as { storyChoices: Record<string, string> } | null)
          ?.storyChoices['story.stage8.kael-reunion'],
    ),
  ).toBe('meet_later');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('Peace Is Built: Homecoming');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('s8-campaign-completed')).toBeVisible();
  await expect(page.getByTestId('s8-campaign-completed')).toContainText('Campaign Completed');
  await page.screenshot({ path: 'test-results/m40f-campaign-completed.png' });
  await page.getByTestId('s8-campaign-continue').click();
  await expect(page.getByTestId('s8-credits')).toBeVisible();
  await expect(page.getByTestId('s8-credits-chapter')).toHaveText('The heroes');
  await page.getByTestId('s8-credits-next').click();
  await page.getByTestId('s8-credits-next').click();
  await page.getByTestId('s8-credits-next').click();
  await expect(page.getByTestId('s8-credits-media')).toBeVisible();
  await page.screenshot({ path: 'test-results/m40f-credits-media.png' });
  await page.getByTestId('s8-credits-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Intervention Report');
  await page.screenshot({ path: 'test-results/m40f-results.png' });
  // Campaign Completed was committed with the clear.
  expect(
    await page.evaluate(
      () =>
        (
          window.__ffp!.shell.profile() as {
            progress: { progress: Record<string, string[]> };
          } | null
        )?.progress.progress['campaign:completed'],
    ),
  ).toHaveLength(1);
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
