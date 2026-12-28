import { expect, test, type Page } from '@playwright/test';

/**
 * M36b Stage 6 district systems in the browser: every M36b Lab room starts, runs and draws
 * without a page error; the bridge room brings its three corridors across once their lanes are
 * clear; the solar yard starts with the jammer unless the Lab toggle denied it; in the arms room
 * each hero fires the compact automatic (three rounds a burst), walks armed and throws it empty.
 * The headless parts are packages/sim/test/m36b.test.ts and packages/platform/test/m36b.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m36-bridge',
  'lab-m36-solar',
  'lab-m36-concourse',
  'lab-m36-terminal-devices',
  'lab-m36-arms',
  'lab-m36-property',
];
const HEROES = ['mountain', 'river', 'wind', 'fire', 'lin-lan', 'young-sheng-guo', 'liang-zhen'];

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}
async function waitFrames(page: Page, n: number) {
  const f0 = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
    timeout: 45_000,
  });
}

test('every M36b room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    const m36 = await page.evaluate(() => window.__ffp!.m36());
    if (arena === 'lab-m36-arms') expect(m36).toBeNull();
    else expect(m36).not.toBeNull();
    await page.screenshot({ path: `test-results/m36b-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('the bridge corridors cross once their lanes are clear', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-bridge', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m36() !== null);
  await page.waitForFunction(
    () => {
      window.__ffp!.clearEnemies();
      return window.__ffp!.m36()!.corridors.every((c) => c.phase === 3);
    },
    undefined,
    { timeout: 240_000, polling: 250 },
  );
  await page.screenshot({ path: `test-results/m36b-bridge-safe-${testInfo.project.name}.png` });
});

test('the solar yard: the jammer stands unless the Lab denied the preparation', async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-solar', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m36() !== null);
  expect(await page.evaluate(() => window.__ffp!.m36()!.jammer)).toBe(true);
  await page.getByTestId('s6-yard').uncheck();
  await page.evaluate(() => window.__ffp!.startArena('lab-m36-solar', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m36()?.jammer === false);
  // The Lab panel redraws while the room starts; in Firefox a click can land on the old box
  // (red on main 9e3903f too), so the box is ticked again until it stays ticked.
  await expect(async () => {
    await page.getByTestId('s6-yard').check({ timeout: 2_000 });
    await expect(page.getByTestId('s6-yard')).toBeChecked();
  }).toPass({ timeout: 20_000 });
});

test('every hero fires, walks with and throws the compact automatic', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const hero of HEROES) {
    await page.keyboard.press('F2');
    await page.getByTestId('set-hero-p1').selectOption(hero);
    await page.keyboard.press('F2');
    await page.evaluate(() => window.__ffp!.startArena('lab-m36-arms', 'medium'));
    await page.waitForFunction(() => window.__ffp!.encounter()?.arena === 'lab-m36-arms');
    await page.evaluate(() => window.__ffp!.placeAt(0, 600, 860));
    await page.evaluate(() => window.__ffp!.giveItem(0, 'compact-auto'));
    await waitFrames(page, 20);
    const ammo = () =>
      page.evaluate(
        () =>
          window.__ffp!.items().find((i) => i.weapon === 'compact-auto' && i.holder !== 0)?.ammo,
      );
    expect(await ammo()).toBe(24);
    await page.keyboard.down('d');
    await waitFrames(page, 12);
    await page.screenshot({
      path: `test-results/m36b-auto-${hero}-walk-${testInfo.project.name}.png`,
    });
    await page.keyboard.up('d');
    await waitFrames(page, 20);
    await page.keyboard.press('t');
    await waitFrames(page, 18);
    await page.screenshot({ path: `test-results/m36b-auto-${hero}-${testInfo.project.name}.png` });
    await waitFrames(page, 40);
    expect(await ammo()).toBe(21);
  }
  expect(errors).toEqual([]);
});
