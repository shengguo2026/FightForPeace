import { expect, test, type Page } from '@playwright/test';

/**
 * M41c Random Operations, *Safeguard*: the board draws a Safeguard operation with the start's
 * extras, the briefing shows the place, the troublemakers and whom or what the players protect,
 * Start opens it with the Safeguard panel (phase, target and condition, extraction), each phase
 * ends (the debug hooks end it and finish the extraction, as the Lab's buttons do), the
 * responders take over and the result shows *Safe Transfer* with the Safeguard ledger. A second
 * run loses the target three bands down: *Emergency evacuation* or *Lost*.
 */
test.describe.configure({ timeout: 180_000 });

async function brief(page: Page): Promise<void> {
  await page.goto('/?hublab=stage2');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-operation').click();
  await page.getByTestId('hub-entry-operation.safeguard').click();
  await page.getByTestId('ops-objective-safeguard').click();
  const hero = page.getByTestId('ops-hero-1');
  if ((await hero.getAttribute('data-value')) === '') await hero.click();
  for (const id of ['ops-cover', 'ops-arms', 'ops-mounted']) await page.getByTestId(id).click();
  await page.getByTestId('ops-generate').click();
  await expect(page.getByTestId('ops-briefing')).toBeVisible();
}

async function start(page: Page): Promise<void> {
  await page.getByTestId('ops-start').click();
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'game');
  await page.waitForFunction(() => (window.__ffp?.guard()?.phase ?? 0) === 1, null, {
    timeout: 60_000,
  });
}

test('a Safeguard operation plays its three phases to Safe Transfer', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await brief(page);
  await expect(page.getByTestId('ops-brief-objective')).toContainText('Safeguard');
  await expect(page.getByTestId('ops-brief-protect')).toBeVisible();
  await expect(page.getByTestId('ops-protect')).toBeVisible();
  await expect(page.getByTestId('ops-place')).toBeVisible();
  await expect(page.getByTestId('ops-brief-extras')).toBeVisible();
  const loaded = await page.evaluate(async () => {
    const urls = [
      ...document.querySelectorAll<HTMLElement>('[data-testid="ops-preview"] [role="img"]'),
    ].map((e) => /url\("?([^")]+)"?\)/.exec(getComputedStyle(e).backgroundImage)?.[1] ?? '');
    const ok = await Promise.all(
      urls.map((u) =>
        fetch(u).then((r) => r.ok && r.headers.get('content-type')?.includes('image')),
      ),
    );
    return ok.every(Boolean) && urls.some((u) => u.includes('ro-target-'));
  });
  expect(loaded).toBe(true);
  await expect(page.getByTestId('ops-start')).toBeEnabled();
  await page.screenshot({ path: `test-results/m41c-briefing-${testInfo.project.name}.png` });
  await start(page);
  await expect(page.getByTestId('ops-guard')).toBeVisible();
  await expect(page.getByTestId('ops-guard-phase')).toContainText('Phase 1 of 3');
  await page.waitForFunction(() => window.__ffp?.guide()?.text.startsWith('Next:') ?? false);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/m41c-perimeter-${testInfo.project.name}.png` });
  await page.evaluate(() => window.__ffp!.opsEndAct());
  await page.waitForFunction(() => window.__ffp?.guard()?.act === 1, null, { timeout: 20_000 });
  await expect(page.getByTestId('ops-guard-extraction')).toBeVisible();
  await page.evaluate(() => {
    window.__ffp!.opsExtraction();
    window.__ffp!.opsEndAct();
  });
  await page.waitForFunction(() => window.__ffp?.guard()?.act === 2, null, { timeout: 20_000 });
  await page.evaluate(() => window.__ffp!.opsEndAct());
  await page.waitForFunction(() => window.__ffp?.guard()?.transfer ?? false, null, {
    timeout: 20_000,
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `test-results/m41c-responders-${testInfo.project.name}.png` });
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'opsResults', null, {
    timeout: 60_000,
  });
  await expect(page.getByTestId('ops-result-title')).toContainText('Safe Transfer');
  await expect(page.getByTestId('ops-results')).toContainText('Operations Ledger');
  await expect(page.getByTestId('ops-result-guard')).toBeVisible();
  await page.screenshot({ path: `test-results/m41c-result-${testInfo.project.name}.png` });
  await page.getByTestId('ops-result-board').click();
  await expect(page.getByTestId('operations')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a target three bands down ends the operation without a score', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await brief(page);
  await start(page);
  for (let i = 0; i < 3; i += 1) {
    await page.evaluate(() => window.__ffp!.opsBand());
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'opsResults', null, {
    timeout: 30_000,
  });
  await expect(page.getByTestId('ops-result-title')).toContainText(/Emergency evacuation|Lost/);
  await expect(page.getByTestId('ops-result-rank')).toHaveAttribute('data-rank', '-');
  expect(errors).toEqual([]);
});
