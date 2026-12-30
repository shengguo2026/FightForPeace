import { expect, test } from '@playwright/test';

/**
 * M41b Random Operations, *Defeat*: Start on the briefing opens the operation, the act banner
 * and the guide line show wave 1, each wave ends (the debug hook ends it, as the Lab's "End this
 * wave" does), the intermission panel asks for readiness and, after waves 2 and 4, a cache;
 * after wave 5 the result shows the Defeat half of the Operations Ledger.
 */
test.describe.configure({ timeout: 180_000 });

test('a Defeat operation plays its five waves to the result', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage2');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-operation').click();
  await page.getByTestId('hub-entry-operation.defeat').click();
  await page.getByTestId('ops-objective-defeat').click();
  const hero = page.getByTestId('ops-hero-1');
  if ((await hero.getAttribute('data-value')) === '') await hero.click();
  // Guo 2026-12-30: the start's extras (cover props, floor weapons, mounted troublemakers).
  for (const id of ['ops-cover', 'ops-arms', 'ops-mounted']) await page.getByTestId(id).click();
  await page.screenshot({ path: `test-results/m41b-board-${testInfo.project.name}.png` });
  await page.getByTestId('ops-generate').click();
  await expect(page.getByTestId('ops-briefing')).toBeVisible();
  await expect(page.getByTestId('ops-brief-extras')).toContainText(/extra props/);
  await expect(page.getByTestId('ops-brief-extras')).toContainText('on the floor');
  // Guo 2026-12-30: the briefing shows the generated place and its troublemakers, the captain
  // first; enemies come from every cleared stage unless the board says this place's own.
  await expect(page.getByTestId('ops-place')).toBeVisible();
  await expect(page.getByTestId('ops-brief-enemies')).toContainText('every cleared stage');
  const units = page.getByTestId('ops-units').locator('[data-captain]');
  expect(await units.count()).toBeGreaterThan(2);
  await expect(units.first()).toHaveAttribute('data-captain', 'true');
  const loaded = await page.evaluate(async () => {
    const urls = [
      ...document.querySelectorAll<HTMLElement>('[data-testid="ops-preview"] [role="img"]'),
    ].map((e) => /url\("?([^")]+)"?\)/.exec(getComputedStyle(e).backgroundImage)?.[1] ?? '');
    const ok = await Promise.all(
      urls.map((u) =>
        fetch(u).then((r) => r.ok && r.headers.get('content-type')?.includes('image')),
      ),
    );
    return ok.every(Boolean) && urls.length > 3;
  });
  expect(loaded).toBe(true);
  await page.screenshot({ path: `test-results/m41b-briefing-${testInfo.project.name}.png` });
  await page.getByTestId('ops-start').click();
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'game');
  await page.waitForFunction(() => (window.__ffp?.ops()?.phase ?? 0) === 1, null, {
    timeout: 60_000,
  });
  await expect(page.getByTestId('ops-act')).toContainText('Wave 1 of 5');
  await page.waitForFunction(() => window.__ffp?.guide()?.text.startsWith('Next:') ?? false);
  await page.screenshot({ path: `test-results/m41b-wave1-${testInfo.project.name}.png` });
  for (let act = 0; act < 5; act += 1) {
    await page.waitForFunction((a) => window.__ffp?.ops()?.act === a, act);
    if (act === 4)
      await page.waitForFunction(() => (window.__ffp?.ops()?.captain ?? 0) !== 0, null, {
        timeout: 30_000,
      });
    if (act === 4) {
      await expect(page.getByTestId('ops-captain')).toBeVisible();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `test-results/m41b-captain-${testInfo.project.name}.png` });
    }
    await page.evaluate(() => window.__ffp!.opsEndAct());
    if (act === 4) break;
    await expect(page.getByTestId('ops-intermission')).toBeVisible({ timeout: 20_000 });
    const cache = act === 1 || act === 3;
    await expect(page.getByTestId('ops-intermission')).toHaveAttribute(
      'data-cache',
      cache ? 'true' : 'false',
    );
    if (act === 1)
      await page.screenshot({ path: `test-results/m41b-cache-${testInfo.project.name}.png` });
    // Attack takes the highlighted cache (a blocked one: ▶ moves on) and says ready; with every
    // hero ready the countdown to the next wave begins.
    for (let i = 0; i < 4; i += 1) {
      if ((await page.evaluate(() => window.__ffp?.ops()?.phase)) !== 2) break;
      if (cache && i > 0) await page.keyboard.press('KeyD');
      await page.keyboard.press('KeyT');
      await page.waitForTimeout(200);
    }
    await page.waitForFunction(() => window.__ffp?.ops()?.phase !== 2, null, { timeout: 5_000 });
    if (act < 4) await expect(page.getByTestId('ops-countdown')).toBeVisible();
  }
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'opsResults', null, {
    timeout: 30_000,
  });
  await expect(page.getByTestId('ops-results')).toContainText('Field Secured');
  await expect(page.getByTestId('ops-results')).toContainText('Operations Ledger');
  await page.screenshot({ path: `test-results/m41b-result-${testInfo.project.name}.png` });
  await page.getByTestId('ops-result-board').click();
  await expect(page.getByTestId('operations')).toBeVisible();
  expect(errors).toEqual([]);
});
