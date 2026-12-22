import { expect, test, type Page } from '@playwright/test';

/**
 * M35a Academy frame in the browser (plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md):
 * *The Yard Opens* on the first visit, then from its entry; the AC-F01 loop behind the Academy;
 * the seven course sections with the keyboard and a gamepad; a yard lesson with the Sparring
 * Partner, Master Liang's lines and the Academy score. The headless parts are
 * packages/sim/test/m35a.test.ts, packages/platform/test/m35a.test.ts and
 * tests/lint/m35-text.test.ts.
 */
test.describe.configure({ timeout: 180_000 });

const BUTTONS = 17;
const NAMES = ['South', 'East', 'West', 'North', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start'];
const PAD_NAMES = [...NAMES, 'LS', 'RS', 'DpadUp', 'DpadDown', 'DpadLeft', 'DpadRight', 'Home'];
function pad(press: string[] = []) {
  return {
    id: 'Xbox Wireless Controller (Vendor: 045e Product: 0b13)',
    index: 0,
    connected: true,
    mapping: 'standard',
    buttons: Array.from({ length: BUTTONS }, (_, i) => press.includes(PAD_NAMES[i]!)),
    axes: [0, 0, 0, 0],
  };
}

/** Waits for the page to draw `n` frames (the game polls gamepads once a frame). */
async function frames(page: Page, n: number) {
  await page.evaluate(
    (count) =>
      new Promise<void>((done) => {
        let left = count;
        const tick = () => (--left <= 0 ? done() : requestAnimationFrame(tick));
        requestAnimationFrame(tick);
      }),
    n,
  );
}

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

const COURSES = [
  'orientation',
  'foundations',
  'defense',
  'conversion',
  'resources',
  'specialization',
  'mastery',
];

test('The Yard Opens once, the loop, and the Academy by course', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.getByTestId('menu-academy').click();
  // First visit: the still sequence with its subtitles, then the course screen.
  await expect(page.getByTestId('yard-opens')).toBeVisible();
  await expect(page.getByTestId('yard-opens-caption')).toBeVisible();
  await page.screenshot({ path: 'test-results/m35a-yard-opens.png' });
  await page.getByTestId('yard-opens-skip').click();
  await expect(page.getByTestId('academy')).toBeVisible();
  const seen = await page.evaluate(
    () =>
      (window.__ffp!.shell.profile() as { campaign: { whatsNewSeen: string[] } }).campaign
        .whatsNewSeen,
  );
  expect(seen).toContain('academy.the-yard-opens');
  // Seven course sections in order; the loop (or its still) behind them.
  const sections = page.locator('[data-testid^="academy-course-"]:not([data-testid$="-empty"])');
  await expect(sections).toHaveCount(7);
  for (const [i, c] of COURSES.entries())
    await expect(sections.nth(i)).toHaveAttribute('data-testid', `academy-course-${c}`);
  await expect(page.getByTestId('academy-course-orientation')).toContainText('Orientation');
  // M35b: every course has an open lesson from the start (Two Paths' exam in Mastery).
  await expect(page.locator('[data-testid$="-empty"]')).toHaveCount(0);
  await expect(page.getByTestId('ac-f01-loop')).toHaveCount(1);
  // The detail panel: course, package, hero rule and the yard.
  await page.getByTestId('lesson-move').focus();
  await expect(page.getByTestId('lesson-package')).toContainText('First Steps');
  await expect(page.getByTestId('lesson-hero')).toContainText('any hero');
  await expect(page.getByTestId('lesson-place')).toContainText('training yard');
  await page.screenshot({ path: 'test-results/m35a-academy.png' });
  // Second visit: no film; its entry plays it again.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('village')).toBeVisible();
  await page.getByTestId('menu-academy').click();
  await expect(page.getByTestId('academy')).toBeVisible();
  await expect(page.getByTestId('yard-opens')).toHaveCount(0);
  await page.getByTestId('academy-yard-opens').click();
  await expect(page.getByTestId('yard-opens')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('academy')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a yard lesson: Master Liang, the Sparring Partner and the score', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.getByTestId('menu-academy').click();
  await page.getByTestId('yard-opens-skip').click();
  await expect(page.getByTestId('academy')).toBeVisible();
  // A gamepad moves the focus down the course list and starts the lesson under it. Each
  // button is held until the game has acted on it (a slow browser polls the pad late).
  const focusedId = () =>
    page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? null);
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await frames(page, 3);
  const before = await focusedId();
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad(['DpadDown']));
  await page.waitForFunction(
    (b) => (document.activeElement?.getAttribute('data-testid') ?? null) !== b,
    before,
  );
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await frames(page, 3);
  expect(await focusedId()).toMatch(/^lesson-|^academy-hero/);
  await page.getByTestId('lesson-chain').focus();
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad(['South']));
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson');
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  const lesson = await page.evaluate(() => window.__ffp!.shell.lesson()!);
  expect(lesson.lesson).toBe('academy.first-steps.chain');
  expect(lesson.yard).toBe(true);
  // Master Liang's face and line for the Demonstration.
  await expect(page.getByTestId('lesson-liang')).toHaveAttribute('data-mood', 'demo');
  await expect(page.getByTestId('lesson-liang-line')).toContainText('Watch first');
  // The world is the yard: the training kit drawn as the Sparring Partner.
  expect(await page.evaluate(() => window.__ffp!.shell.place())).toBe('yard');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/m35a-yard-lesson.png' });
  // The Demonstration plays The Training Yard's sparse loop.
  await expect
    .poll(async () => (await page.evaluate(() => window.__ffp!.media.state().music))?.state)
    .toBe('demo');
  // Attack takes over: Guided Practice on Practice Rhythm, Master Liang's next line.
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('lesson-phase')).toHaveAttribute('data-phase', 'guided');
  await expect(page.getByTestId('lesson-liang')).toHaveAttribute('data-mood', 'guided');
  await expect
    .poll(async () => (await page.evaluate(() => window.__ffp!.media.state().music))?.cue)
    .toBe('mus.academy.practice-rhythm');
  await page.keyboard.press('Escape');
  await page.getByTestId('pause-lessonLeave').click();
  await expect(page.getByTestId('academy')).toBeVisible();
  expect(errors).toEqual([]);
});
