import { expect, test, type Page } from '@playwright/test';

/**
 * Stage loading screen (2026-12-20): a run's start shows the loading screen with its bar
 * while the stage's pictures load, holds the run meanwhile, and shows the game once they
 * are in (here the start of *Storm over Qinglan* from the Mission Hub).
 */
test.describe.configure({ timeout: 300_000 });

async function open(page: Page) {
  await page.goto('/?hublab=stage3');
  await page.waitForFunction(() => window.__ffp?.shell.screen() !== 'boot');
}

/** Samples the screen every animation frame until the game shows a few frames of play. */
async function watchStart(page: Page) {
  return page.evaluate(async () => {
    // Pressed here, so the first sample is the first frame after Start.
    document.querySelector<HTMLElement>('[data-testid="ready-start"]')!.click();
    const seen: { loading: boolean; covered: boolean; percent: number; frame: number }[] = [];
    const start = performance.now();
    while (performance.now() - start < 120_000) {
      await new Promise((r) => requestAnimationFrame(r));
      const bar = document.querySelector('[data-testid="loading-bar"]');
      seen.push({
        loading: bar !== null,
        covered: bar !== null || document.querySelector('[data-testid="loading-cover"]') !== null,
        percent: Number(bar?.getAttribute('aria-valuenow') ?? -1),
        frame: window.__ffp!.frame(),
      });
      const last = seen[seen.length - 1]!;
      if (!last.loading && seen.some((s) => s.loading) && last.frame > seen[0]!.frame + 30) break;
    }
    return seen;
  });
}

test('a stage start shows the loading screen, holds the run, then shows the game', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  // Curated Missions, Storm over Qinglan: Hub card, set-up, chapter, briefing, Ready, Start.
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  await page.getByTestId('hub-entry-curated.storm-over-qinglan').click();
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await page.getByTestId('intro-skip-all').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready-start')).toBeVisible();
  const seen = await watchStart(page);
  const loading = seen.filter((s) => s.loading);
  expect(loading.length).toBeGreaterThan(0);
  // Guo 2026-12-23: from Start to the bar, the plain cover hides the unloaded scene (the
  // placeholder floor and figures never flash).
  const first = seen.findIndex((s) => s.loading);
  expect(seen.slice(0, first).every((s) => s.covered)).toBe(true);
  await expect(page.getByTestId('loading-screen')).toBeHidden();
  // The run does not move while the loading screen shows.
  expect(new Set(loading.map((s) => s.frame)).size).toBe(1);
  // The bar only moves forward.
  for (let i = 1; i < loading.length; i += 1)
    expect(loading[i]!.percent).toBeGreaterThanOrEqual(loading[i - 1]!.percent);
  // Once it is gone, it does not come back while the first beat plays.
  const after = seen.slice(seen.findLastIndex((s) => s.loading) + 1);
  expect(after.length).toBeGreaterThan(0);
  expect(after.every((s) => !s.loading)).toBe(true);
  expect(await page.evaluate(() => window.__ffp!.shell.screen())).toBe('game');
  await page.screenshot({ path: 'test-results/loading-after.png' });
  expect(errors).toEqual([]);
});
