import { expect, test, type Page } from '@playwright/test';

/**
 * M36e Stage 6 · *The Price of Leverage* in the browser: the stage select launches it over its
 * key art; *Morning of Renewal* plays, then the civil-protection briefing map and the briefing
 * panel with the Infrastructure Defense Operations Guide card; the run starts in the Renewal
 * District with the five-asset strip; the clear plays *Leverage Retained* and the results show
 * the five assets and the protective duty, then lead back to the village (lesson AC4). The
 * route itself (every room, both branches, the seven checkpoints, the reveal and custody) is
 * proved headless in packages/sim/test/m36e*.test.ts.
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

test('Stage 6: the launch, Morning of Renewal, the briefing, the district, the ending and the results', async ({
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
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 7 && (await pick.getAttribute('data-value')) !== 'stage6'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage6');
  await expect(page.getByTestId('stage-next')).toBeEnabled();
  await page.screenshot({ path: 'test-results/m36e-stage-select.png' });
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');

  // Morning of Renewal, then the briefing map with its zones, assets and branches.
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Morning of Renewal');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('s6-briefing')).toBeVisible();
  await expect(page.locator('[data-testid^="s6-brief-zone-"]')).toHaveCount(6);
  await expect(page.locator('[data-testid^="s6-brief-asset-"]')).toHaveCount(5);
  await page.screenshot({ path: 'test-results/m36e-briefing-map.png' });
  await page.getByTestId('s6-briefing').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-guide-infrastructure').click();
  await expect(page.getByTestId('guide-title')).toHaveText('Infrastructure Defense Operations');
  await expect(page.getByTestId('guide-page')).toContainText('Emergency Bypass');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('s6-briefing')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  // Guo 2026-12-23: the readiness screen shows Stage 6's own briefing room and plays its music,
  // not Stage 1's village path and the village title music.
  await expect(page.getByTestId('ready')).toHaveAttribute('style', /s6-brief/);
  await page.waitForFunction(() => {
    const m = window.__ffp!.media.state().music;
    return m?.cue === 'mus.stage6.renewal-in-motion' && m.state === 'brief';
  });
  await page.getByTestId('ready-start').click();

  // The run starts in the Renewal District with the five-asset strip.
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'district-walk');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await expect(page.getByTestId('hud-stage6')).toBeVisible();
  await expect(
    page.locator('[data-testid^="hud-stage6-"]:not([data-testid$="-live"])'),
  ).toHaveCount(5);
  await expect(page.getByTestId('hud-stage6-bridge')).toHaveAttribute('data-state', '0');
  await page.screenshot({ path: 'test-results/m36e-district.png' });

  // Guo 2026-12-23: in a story run *The Line Is Cut* answers its keys and buttons (next, the
  // pause, Escape to skip, then the recap's Continue) while it holds the fight.
  await page.evaluate(() => window.__ffp!.revealNow());
  await expect(page.getByTestId('s6-reveal-still')).toBeVisible();
  const held = await page.evaluate(() => window.__ffp!.frame());
  await page.keyboard.press('KeyT');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__ffp!.frame())).toBe(held);
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('s6-recap')).toBeVisible();
  await page.getByTestId('s6-recap-continue').click();
  await expect(page.getByTestId('s6-recap')).toHaveCount(0);
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, held, { timeout: 30_000 });

  // The clear: Leverage Retained, then the results with the five assets.
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  const epilogue = page.getByTestId('epilogue');
  if (await epilogue.isVisible({ timeout: 10_000 }).catch(() => false))
    await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('Leverage Retained');
  await page.getByTestId('ending-skip-all').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('The Price of Leverage');
  await expect(page.getByTestId('results')).toContainText('The five assets');
  await expect(page.getByTestId('results')).toContainText('Transport Bridge: Protected');
  await expect(page.getByTestId('results')).toContainText('Tomas Rell left by a service route');
  await expect(page.getByTestId('results-grade')).toHaveCount(5);
  await page.screenshot({ path: 'test-results/m36e-results.png' });
  await page.getByTestId('results-village').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() !== 'results');
  expect(errors).toEqual([]);
});
