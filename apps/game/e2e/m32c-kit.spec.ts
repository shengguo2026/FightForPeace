import { expect, test } from '@playwright/test';

/**
 * M32c follow-up (lessons_learned Z1): young Sheng Guo and Liang Zhen hold the older weapons
 * with their own sheets (Free Practice opens every Lab room) and ride the motorbike.
 */
const WEAPONS = [
  'workstaff',
  'hiking-staff',
  'service-lance',
  'six-round-sidearm',
  'wood-axe',
  'quarry-hammer',
  'wooden-cudgel',
  'road-baton',
  'handwheel',
  'tire-iron',
  'utility-hook',
  'quarry-hookstaff',
  'rescue-hook-pole',
  'support-gun',
];

test('young Sheng Guo with the older weapons and on the motorbike', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await page.keyboard.press('F2');
  await page.getByTestId('set-hero-p1').selectOption('young-sheng-guo');
  await page.keyboard.press('F2');
  await page.evaluate(() => window.__ffp!.startArena(null, 'medium'));
  await page.keyboard.press('F1');
  const waitFrames = async (n: number) => {
    const f0 = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
      timeout: 45_000,
    });
  };
  for (const w of WEAPONS) {
    await page.evaluate(() => window.__ffp!.placeAt(0, 300, 860));
    await page.evaluate((id) => window.__ffp!.giveItem(0, id), w);
    await waitFrames(20);
    await page.keyboard.down('d');
    await waitFrames(12);
    await page.screenshot({ path: `test-results/m32c-kit-${w}-walk-${testInfo.project.name}.png` });
    await page.keyboard.up('d');
    await waitFrames(20);
    await page.keyboard.press('t');
    await waitFrames(8);
    await page.screenshot({ path: `test-results/m32c-kit-${w}-${testInfo.project.name}.png` });
  }
  await page.evaluate(() =>
    window.__ffp!.startPursuit('broken-road-track', { difficulty: 'medium' }),
  );
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 45_000 });
  await page.screenshot({ path: `test-results/m32c-kit-bike-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test('Liang Zhen with the older weapons and on the motorbike', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await page.keyboard.press('F2');
  await page.getByTestId('set-hero-p1').selectOption('liang-zhen');
  await page.keyboard.press('F2');
  await page.evaluate(() => window.__ffp!.startArena(null, 'medium'));
  await page.keyboard.press('F1');
  const waitFrames = async (n: number) => {
    const f0 = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
      timeout: 45_000,
    });
  };
  for (const w of WEAPONS) {
    await page.evaluate(() => window.__ffp!.placeAt(0, 300, 860));
    await page.evaluate((id) => window.__ffp!.giveItem(0, id), w);
    await waitFrames(20);
    await page.keyboard.down('d');
    await waitFrames(12);
    await page.screenshot({
      path: `test-results/m32c-kit-lz-${w}-walk-${testInfo.project.name}.png`,
    });
    await page.keyboard.up('d');
    await waitFrames(20);
    await page.keyboard.press('t');
    await waitFrames(8);
    await page.screenshot({ path: `test-results/m32c-kit-lz-${w}-${testInfo.project.name}.png` });
  }
  await page.evaluate(() =>
    window.__ffp!.startPursuit('broken-road-track', { difficulty: 'medium' }),
  );
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 45_000 });
  await page.screenshot({ path: `test-results/m32c-kit-lz-bike-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test('every hero carries and empties the Fire Bucket with their own sheets', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  const waitFrames = async (n: number) => {
    const f0 = await page.evaluate(() => window.__ffp!.frame());
    await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
      timeout: 45_000,
    });
  };
  for (const hero of ['mountain', 'river', 'wind', 'fire', 'young-sheng-guo', 'liang-zhen']) {
    await page.keyboard.press('F2');
    await page.getByTestId('set-hero-p1').selectOption(hero);
    await page.keyboard.press('F2');
    await page.evaluate(() => window.__ffp!.startArena(null, 'medium'));
    await page.keyboard.press('F1');
    await page.evaluate(() => window.__ffp!.placeAt(0, 300, 860));
    await page.evaluate(() => window.__ffp!.giveItem(0, 'fire-bucket'));
    await waitFrames(20);
    await page.screenshot({
      path: `test-results/m32c-bucket-${hero}-${testInfo.project.name}.png`,
    });
    await page.keyboard.down('d');
    await waitFrames(12);
    await page.screenshot({
      path: `test-results/m32c-bucket-${hero}-walk-${testInfo.project.name}.png`,
    });
    await page.keyboard.up('d');
    await waitFrames(20);
    await page.keyboard.press('t');
    await waitFrames(18);
    await page.screenshot({
      path: `test-results/m32c-bucket-${hero}-douse-${testInfo.project.name}.png`,
    });
    await page.keyboard.press('F1');
  }
  expect(errors).toEqual([]);
});
