import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * M41d Random Operations records, sharing and acceptance (roadmap row: "A shared code and file
 * played on a second profile; records, rewards and achievements"): the first profile generates a
 * Safeguard operation, saves it with a name and exports its file; a second profile (another
 * browser context, another Lab profile) opens the code, sees the same place and seed, plays it
 * to Safe Transfer (the debug hooks end the phases, as the Lab's buttons do) and gets its rewards
 * with *Shared Duty*; the file opens on a third profile; a profile without the content gets the
 * spoiler-safe report; a mistyped code is refused; the Records screen shows the Operations
 * Scoreboard and the Run Archive the operation's code.
 */
test.describe.configure({ timeout: 240_000 });

async function board(page: Page, preset: string): Promise<void> {
  await page.goto(`/?hublab=${preset}`);
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-operation').click();
  await page.getByTestId('hub-entry-operation.safeguard').click();
  await expect(page.getByTestId('ops-board')).toBeVisible();
}

async function pickHero(page: Page): Promise<void> {
  const hero = page.getByTestId('ops-hero-1');
  if ((await hero.getAttribute('data-value')) === '') await hero.click();
}

async function playToTransfer(page: Page): Promise<void> {
  await page.getByTestId('ops-start').click();
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'game');
  await page.waitForFunction(() => (window.__ffp?.guard()?.phase ?? 0) === 1, null, {
    timeout: 60_000,
  });
  await page.evaluate(() => window.__ffp!.opsEndAct());
  await page.waitForFunction(() => window.__ffp?.guard()?.act === 1, null, { timeout: 20_000 });
  await page.evaluate(() => {
    window.__ffp!.opsExtraction();
    window.__ffp!.opsEndAct();
  });
  await page.waitForFunction(() => window.__ffp?.guard()?.act === 2, null, { timeout: 20_000 });
  await page.evaluate(() => window.__ffp!.opsEndAct());
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'opsResults', null, {
    timeout: 90_000,
  });
}

test('a shared code and file play on other profiles with records, rewards and achievements', async ({
  browser,
}, testInfo) => {
  const errors: string[] = [];
  // Profile 1: generate, name, save, export.
  const a = await browser.newPage();
  a.on('pageerror', (e) => errors.push(e.message));
  await board(a, 'stage7');
  await a.getByTestId('ops-objective-safeguard').click();
  await pickHero(a);
  await a.getByTestId('ops-generate').click();
  await expect(a.getByTestId('ops-briefing')).toBeVisible();
  const seed = await a.getByTestId('ops-briefing').getAttribute('data-seed');
  const arena = await a.getByTestId('ops-briefing').getAttribute('data-arena');
  const code = (await a.getByTestId('opsd-code').textContent())!.trim();
  expect(code).toMatch(/^[0-9A-Z]{5}(-[0-9A-Z]{5}){3}$/);
  await a.getByTestId('opsd-name').fill('Night shift');
  await a.getByTestId('opsd-save-button').click();
  await expect(a.getByTestId('opsd-saved-as')).toContainText('Night shift');
  const [download] = await Promise.all([
    a.waitForEvent('download'),
    a.getByTestId('opsd-export').click(),
  ]);
  const file = testInfo.outputPath('shared.ffp-operation');
  await download.saveAs(file);
  expect(JSON.parse(readFileSync(file, 'utf8')).code).toBe(code);
  await a.screenshot({ path: `test-results/m41d-briefing-${testInfo.project.name}.png` });
  await a.getByTestId('ops-back-board').click();
  await expect(a.getByTestId('opsd-saved-row')).toHaveCount(1);
  await expect(a.getByTestId('opsd-saved-row')).toContainText('Night shift');
  await a.close();

  // Profile 2: the code opens the same operation; played to Safe Transfer with Shared Duty.
  const b = await browser.newPage();
  b.on('pageerror', (e) => errors.push(e.message));
  await board(b, 'stage7');
  await pickHero(b);
  await b.getByTestId('opsd-code-input').fill(code.toLowerCase().replace(/-/g, ' '));
  await b.getByTestId('opsd-code-open').click();
  await expect(b.getByTestId('ops-briefing')).toBeVisible();
  await expect(b.getByTestId('ops-briefing')).toHaveAttribute('data-seed', seed!);
  await expect(b.getByTestId('ops-briefing')).toHaveAttribute('data-arena', arena!);
  await expect(b.getByTestId('ops-briefing')).toHaveAttribute('data-source', 'code');
  await playToTransfer(b);
  await expect(b.getByTestId('ops-result-title')).toContainText('Safe Transfer');
  await expect(b.getByTestId('opsd-rewards')).toHaveAttribute('data-withheld', 'none');
  await expect(b.locator('[data-testid="opsd-reward-line"][data-line="completion"]')).toBeVisible();
  await expect(b.locator('[data-testid="opsd-reward-line"][data-line="firstClear"]')).toBeVisible();
  await expect(b.getByTestId('opsd-rewards')).toContainText('Shared Duty');
  await b.screenshot({ path: `test-results/m41d-result-${testInfo.project.name}.png` });
  // Save from the result, then the records.
  await b.getByTestId('opsd-name').fill('From a friend');
  await b.getByTestId('opsd-save-button').click();
  await expect(b.getByTestId('opsd-saved-as')).toContainText('From a friend');
  const ach = await b.evaluate(() =>
    Object.keys(
      (window.__ffp!.shell.profile() as { progress: { achievements: object } }).progress
        .achievements,
    ),
  );
  expect(ach).toContain('ach.ops.shared-duty');
  await b.close();

  // Profile 3: the file opens the same operation with its name.
  const c = await browser.newPage();
  c.on('pageerror', (e) => errors.push(e.message));
  await board(c, 'stage7');
  await c.getByTestId('opsd-file-input').setInputFiles(file);
  await expect(c.getByTestId('ops-briefing')).toBeVisible();
  await expect(c.getByTestId('ops-briefing')).toHaveAttribute('data-seed', seed!);
  await expect(c.getByTestId('ops-briefing')).toHaveAttribute('data-source', 'file');
  await expect(c.getByTestId('ops-brief-name')).toContainText('Night shift');
  await c.close();

  // Profile 4 (Stages 1 and 2 only): the spoiler-safe report, and a mistyped code.
  const d = await browser.newPage();
  d.on('pageerror', (e) => errors.push(e.message));
  await board(d, 'stage2');
  const wrong = `${code.slice(0, -1)}${code.endsWith('0') ? '1' : '0'}`;
  await d.getByTestId('opsd-code-input').fill(wrong);
  await d.getByTestId('opsd-code-open').click();
  await expect(d.getByTestId('opsd-import-error')).toBeVisible();
  await d.getByTestId('opsd-code-input').fill(code);
  await d.getByTestId('opsd-code-open').click();
  const blocked = d.getByTestId('opsd-import-blocked');
  if (await blocked.isVisible()) {
    await expect(d.getByTestId('opsd-import-access-missing').first()).toContainText(
      /Complete Stage \d|Clear .* in the Mission Hub/,
    );
    await d.screenshot({ path: `test-results/m41d-missing-${testInfo.project.name}.png` });
  }
  await d.close();
  expect(errors).toEqual([]);
});

test('records show the Operations Scoreboard and the archive the code', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await board(page, 'stage7');
  await page.getByTestId('ops-objective-safeguard').click();
  await pickHero(page);
  await page.getByTestId('ops-generate').click();
  const code = (await page.getByTestId('opsd-code').textContent())!.trim();
  await playToTransfer(page);
  await page.getByTestId('ops-result-board').click();
  await page.evaluate(() => window.__ffp!.shell.go('records'));
  await expect(page.getByTestId('record-ops').first()).toContainText('Safeguard');
  await page.getByTestId('records-archive').click();
  await expect(page.getByTestId('archive-ops').first()).toContainText(code);
  // Replay from the archive reopens the same operation on the briefing.
  await page.locator('[data-mode="operation"] [data-testid="archive-replay"]').first().click();
  await expect(page.getByTestId('ops-briefing')).toBeVisible();
  await expect(page.getByTestId('opsd-code')).toHaveText(code);
  expect(errors).toEqual([]);
});
