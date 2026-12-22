import { expect, test, type Page } from '@playwright/test';

/**
 * M35b Academy courses and drills in the browser (plan docs/superpowers/plans/2026-12-14-m35b-
 * academy-courses-and-drills.md): *Two Paths* before the course's first lesson and again from
 * its entry; one lesson of every package starts in its own place; an Acquisition Challenge
 * played to its end leaves the technique owned without Credits. The headless parts are
 * packages/sim/test/m35b-lessons.test.ts, packages/platform/test/m35b.test.ts and
 * tests/lint/m35b-text.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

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

async function academy(page: Page) {
  await page.getByTestId('menu-academy').click();
  const film = page.getByTestId('yard-opens-skip');
  if (await film.isVisible().catch(() => false)) await film.click();
  await expect(page.getByTestId('academy')).toBeVisible();
}

async function leave(page: Page) {
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-lessonLeave').click();
  await expect(page.getByTestId('academy')).toBeVisible();
}

test('Two Paths plays before the course’s first lesson, then from its entry', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await academy(page);
  await page.getByTestId('lesson-rooting').click();
  await expect(page.getByTestId('two-paths')).toBeVisible();
  await expect(page.getByTestId('two-paths-caption')).toBeVisible();
  await page.screenshot({ path: 'test-results/m35b-two-paths.png' });
  await page.getByTestId('two-paths-skip').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson');
  expect((await page.evaluate(() => window.__ffp!.shell.lesson()))!.lesson).toBe(
    'academy.two-paths.rooting',
  );
  const seen = await page.evaluate(
    () =>
      (window.__ffp!.shell.profile() as { campaign: { whatsNewSeen: string[] } }).campaign
        .whatsNewSeen,
  );
  expect(seen).toContain('academy.two-paths');
  await leave(page);
  // Once seen, the lesson starts at once; the entry plays the film again.
  await page.getByTestId('lesson-redirect').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson');
  await leave(page);
  await page.getByTestId('academy-two-paths').click();
  await expect(page.getByTestId('two-paths')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('academy')).toBeVisible();
  expect(errors).toEqual([]);
});

test('one lesson of every package starts, each in its own place', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  // Every stage cleared and Lin Lan unlocked: every package is open.
  await page.evaluate(() => {
    for (const s of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'])
      window.__ffp!.shell.completeStage(s);
    window.__ffp!.shell.unlockGuest('lin-lan');
  });
  await academy(page);
  const LESSONS: [string, string, string | null][] = [
    ['depth', 'academy.core.depth', 'yard'],
    ['protect-partner', 'academy.two-paths.protect-partner', 'yard'],
    ['mill', 'academy.stage1.mill', 'mill'],
    ['protect-first', 'academy.stage5.protect-first', null],
    ['rescue-drill', 'academy.storm.rescue-drill', null],
    ['assets', 'academy.reedwater.assets', null],
    ['snatch', 'academy.medicine-road.snatch', null],
    ['circle-restrain', 'academy.lin-lan.circle-restrain', null],
    ['skybreak-column', 'academy.acquisition.skybreak-column', 'yard'],
  ];
  for (const [button, id, place] of LESSONS) {
    await page.getByTestId(`lesson-${button}`).focus();
    await expect(page.getByTestId('lesson-package')).toBeVisible();
    await page.getByTestId(`lesson-${button}`).click();
    const film = page.getByTestId('two-paths-skip');
    if (await film.isVisible().catch(() => false)) await film.click();
    await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson');
    expect((await page.evaluate(() => window.__ffp!.shell.lesson()))!.lesson, id).toBe(id);
    expect(await page.evaluate(() => window.__ffp!.shell.place()), id).toBe(place);
    await page.waitForTimeout(300);
    if (id === 'academy.two-paths.protect-partner') {
      // The demonstration partner takes Player 2's seat once the lesson begins.
      await page.keyboard.press('KeyT');
      await expect.poll(() => page.evaluate(() => window.__ffp!.hero(1) !== undefined)).toBe(true);
    }
    await leave(page);
  }
  expect(errors).toEqual([]);
});

test('an Acquisition Challenge passed leaves the technique owned, without Credits', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await academy(page);
  type Prof = { progress: { credits: number; owned: string[]; academy: Record<string, string> } };
  const before = await page.evaluate(
    () => (window.__ffp!.shell.profile() as Prof).progress.credits,
  );
  await page.getByTestId('lesson-skybreak-column').focus();
  await expect(page.getByTestId('lesson-acquisition')).toBeVisible();
  await expect(page.getByTestId('lesson-no-credits')).toBeVisible();
  await page.getByTestId('lesson-skybreak-column').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson');
  await page.evaluate(() => window.__ffp!.shell.autoplayTechnique());
  await page.waitForFunction(() => window.__ffp!.shell.lesson()?.phase === 'done', null, {
    timeout: 180_000,
  });
  const p = (await page.evaluate(() => window.__ffp!.shell.profile())) as Prof;
  const owned = p.progress.owned;
  expect(owned.some((id) => id.includes('skybreak-column'))).toBe(true);
  // Achievements may pay; the challenge itself pays nothing (First Lesson is 100).
  expect(p.progress.credits - before).toBeLessThanOrEqual(100);
  expect(p.progress.academy['academy.acquisition.skybreak-column']).toBe('certified');
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-lessonLeave').click();
  await expect(page.getByTestId('academy')).toBeVisible();
  expect(errors).toEqual([]);
});
