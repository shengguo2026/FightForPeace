import { expect, test, type Page } from '@playwright/test';

/**
 * M32c Stage 5 Chronicle, Remix and media in the browser: Records under Lamplight before the
 * two-layer briefing, Answer the Bell from the briefing, Two Defenders after it, Suspend Stage
 * and Resume, What Judgment Left Behind and Both Truths after the clear with Record
 * Authenticated, the Remix from the Hub with its banner and card, the Museum's Stage 5 pieces
 * and the Campaign Chronicle, and the Chinese and German Stage 5 text. The headless parts are
 * packages/platform/test/m32c.test.ts, m32c-net.test.ts, packages/sim/test/m32c-remix.test.ts
 * and tests/lint/m32c-text.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

async function open(page: Page, stages = 4) {
  await page.goto('/?shell');
  await page.waitForFunction(() => window.__ffp?.shell.screen() !== 'boot');
  await page.getByTestId('setup-language-en').click();
  await page.getByTestId('setup-next').click();
  await page.getByTestId('setup-layout-qwerty').click();
  await page.keyboard.press('Enter');
  await page.getByTestId('setup-name').fill('Guo');
  await page.getByTestId('setup-finish').click();
  await expect(page.getByTestId('village')).toBeVisible();
  await page.evaluate((n) => {
    for (const s of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].slice(0, n))
      window.__ffp!.shell.completeStage(s);
  }, stages);
}

async function toStage5(page: Page) {
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 6 && (await pick.getAttribute('data-value')) !== 'stage5'; i += 1)
    await pick.click();
  await expect(pick).toHaveAttribute('data-value', 'stage5');
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('whats-new')).toBeVisible();
  for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
}

test('Stage 5: the chapters, Answer the Bell, Suspend Stage and Record Authenticated', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await toStage5(page);
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Records under Lamplight');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('intro-caption')).toContainText('forty years');
  await page.screenshot({ path: 'test-results/m32c-lamplight.png' });
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('briefing-layer')).toContainText('The present');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-responsibilities')).toBeVisible();
  await page.getByTestId('briefing-guide-bell').click();
  await expect(page.getByTestId('guide-title')).toHaveText('Answer the Bell');
  // Before the first clear the Guide never tells the injury.
  await expect(page.getByTestId('guide-page')).not.toContainText('Field Protector');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('reconstruction')).toBeVisible();
  await expect(page.getByTestId('reconstruction-chapter')).toHaveText('Two Defenders');
  await page.getByTestId('reconstruction-skip-all').click();
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'ledger-annex');
  await expect(page.getByTestId('hud-ledgers')).toBeVisible();
  // Suspend Stage, then Resume Stage from the village: the same run, used up once.
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await page.getByTestId('pause-suspend').click();
  await expect(page.getByTestId('village')).toBeVisible();
  expect(await page.evaluate(() => (window.__ffp!.shell.profile() as { suspended?: { stage: string } } | null)?.suspended?.stage)).toBe('stage5');
  await page.getByTestId('menu-resume').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  expect(await page.evaluate(() => window.__ffp!.run()?.beatId)).toBe('ledger-annex');
  expect(await page.evaluate(() => window.__ffp!.frame())).toBeGreaterThan(start + 60);
  expect(await page.evaluate(() => (window.__ffp!.shell.profile() as { suspended?: unknown } | null)?.suspended)).toBeUndefined();
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('What Judgment Left Behind');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('ending-caption')).toContainText('Qiao Lan');
  await page.screenshot({ path: 'test-results/m32c-reckoning.png' });
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('ending-chapter')).toHaveText('Both Truths');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Record Authenticated');
  await page.screenshot({ path: 'test-results/m32c-results.png' });
  expect(errors).toEqual([]);
});

test('the Remix from the Hub: its banner, its card and any hero', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, 5);
  await page.evaluate(() => window.__ffp!.shell.authenticate('stage5'));
  await page.getByTestId('menu-missions').click();
  await page.getByTestId('hub-family-remix').click();
  const entry = page.getByTestId('hub-entry-remix.bell-before-dawn');
  await expect(entry).toHaveAttribute('data-state', 'open');
  await entry.click();
  await expect(page.getByTestId('card-remix')).toHaveText('Non-canonical Remix');
  await page.screenshot({ path: 'test-results/m32c-remix-card.png' });
  await page.getByTestId('card-play-solo').click();
  await expect(page.getByTestId('lobby-ready-p1')).toBeVisible();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  if (await page.getByTestId('whats-new').isVisible())
    for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Non-canonical Remix');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('briefing')).toContainText('Non-canonical Remix');
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  // A Remix has no reconstruction chapter.
  await expect(page.getByTestId('reconstruction')).toHaveCount(0);
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await expect(page.getByTestId('hud-remix')).toHaveText('Non-canonical Remix');
  await page.screenshot({ path: 'test-results/m32c-remix-hud.png' });
  expect(errors).toEqual([]);
});

test('the Museum and the Campaign Chronicle after a Stage 5 clear, in Chinese and German', async ({
  page,
}) => {
  await open(page, 5);
  await page.getByTestId('menu-museum').click();
  await page.getByTestId('museum-section-collection').click();
  await page.getByTestId('museum-entry-collection.warning-bell').click();
  await expect(page.getByTestId('museum-collection-desc')).toContainText('bronze bell');
  await expect(page.getByTestId('museum-locked-collection.qiao-mallet')).toBeVisible();
  await page.getByTestId('museum-sections').click();
  await page.getByTestId('museum-section-chronicle').click();
  await expect(page.getByTestId('chronicle-oren')).toHaveAttribute('data-label', 'confirmed');
  await expect(page.getByTestId('chronicle-exile')).toContainText('inherited');
  await page.screenshot({ path: 'test-results/m32c-chronicle.png' });
  for (const [locale, word] of [
    ['zh-CN', '继承'],
    ['de', 'geerbt'],
  ] as const) {
    await page.evaluate(
      async ([path, l]) => {
        const i18n = (await import(/* @vite-ignore */ path!)) as {
          setLocale: (l: string) => void;
        };
        i18n.setLocale(l!);
      },
      ['/src/text/i18n.ts', locale],
    );
    await expect(page.getByTestId('chronicle-exile')).toContainText(word);
    await expect(page.getByTestId('chronicle')).not.toContainText('m32c.');
  }
});
