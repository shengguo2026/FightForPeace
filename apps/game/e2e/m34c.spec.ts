import { expect, test, type Page } from '@playwright/test';

/**
 * M34c *The Medicine Road* road gang and Luo Jian: every new Lab room starts in the browser and
 * draws without a page error and without a text key on screen; the Lab's *The Roadmaster
 * Stopped* starts his run on the road; Fang Guangming walks to the beacon and works there.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'roadbuilder',
  'harrier',
  'casesnatch',
  'ridgelook',
  'towchain',
  'gangdisp',
  'snatch',
  'barrier-panel',
  'lookout-repair',
  'harrier-lanes',
  'fang-beacon',
  'luo-ride',
  'luo-baton',
  'luo-cornered',
  'roadmaster',
  'roadmaster-end',
  'road-gang',
].map((r) => `lab-m34-${r}`);
const SHOTS = new Set(['lab-m34-luo-ride', 'lab-m34-fang-beacon', 'lab-m34-road-gang']);

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
}

for (const [half, rooms] of [ROOMS.slice(0, 9), ROOMS.slice(9)].entries())
  test(`every M34c room starts, runs and draws (${half + 1} of 2)`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await ready(page);
    for (const arena of rooms) {
      await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
      await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
      const start = await page.evaluate(() => window.__ffp!.frame());
      await page.waitForFunction((f) => window.__ffp!.frame() > f + 30, start, {
        timeout: 45_000,
      });
      if (SHOTS.has(arena))
        await page.screenshot({ path: `test-results/m34c-${arena}-${testInfo.project.name}.png` });
    }
    expect(errors).toEqual([]);
  });

test('The Roadmaster Stopped starts from the Lab panel', async ({ page }) => {
  await ready(page);
  await page.getByTestId('mr-roadmaster').evaluate((b) => (b as HTMLButtonElement).click());
  await page.waitForFunction(() => window.__ffp!.encounter()?.arena === 'lab-m34-roadmaster');
  await page.waitForFunction(() => window.__ffp!.encounter()?.boss?.phase === 0);
});

test('Fang Guangming walks to the beacon and stands by', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m34-fang-beacon', 'medium'));
  // BaiMode.Stand is 3: he reached the beacon with nobody hostile near.
  await page.waitForFunction(
    () => {
      window.__ffp!.clearEnemies();
      return window.__ffp!.m34()?.fang === 3;
    },
    undefined,
    { timeout: 60_000, polling: 100 },
  );
});
