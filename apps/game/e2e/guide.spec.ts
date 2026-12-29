import { expect, test, type Page } from '@playwright/test';

/**
 * Playtest M40d (Guo 2026-12-29: "add the guide to the previous stages"): the Stage 7 and 8
 * next-step guide in Stages 1 to 6. The line under the room title names the step, with an arrow
 * when its place is off screen and a ▼ over it when it is on screen (lesson AZ5), in all three
 * languages. The guide's order on every frame of all six stages is checked headless by the stage
 * bots in packages/sim/test/guide.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => window.__ffp?.run() !== null && window.__ffp!.frame() > 60);
}
async function waitFrames(page: Page, n: number) {
  const f0 = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
    timeout: 45_000,
  });
}
const guide = (page: Page) => page.evaluate(() => window.__ffp!.guide());

test('Stage 1 Worker Rescue: the guide points to the workers, then on', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/?stage=1&beat=3');
  await waitFrames(page, 10);
  const g = await guide(page);
  expect(g?.step).toBe(1);
  expect(g?.text).toContain('Next: hold Grab beside the bound worker');
  expect(g?.text).toContain('(2 left) ▶');
  await page.screenshot({ path: 'test-results/guide-stage1-workers.png' });
  // The language follows the interface (the controls bar's names for Grab).
  for (const [lang, word] of [
    ['zh-CN', '擒拿'],
    ['de', 'Packen'],
  ] as const) {
    await page.evaluate(async (l) => {
      const path = '/src/text/i18n.ts';
      const i18n = (await import(/* @vite-ignore */ path)) as { setLocale: (l: string) => void };
      i18n.setLocale(l);
    }, lang);
    await waitFrames(page, 5);
    expect((await guide(page))?.text, lang).toContain(word);
    await page.screenshot({ path: `test-results/guide-stage1-${lang}.png` });
  }
  expect(errors).toEqual([]);
});

test('Stages 1, 3, 5 and 6: the guide names the next step in each kind of room', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Dry Fields: walk on to the first fight.
  await open(page, '/?stage=1&beat=1');
  await waitFrames(page, 10);
  expect((await guide(page))?.text).toContain('Next: move on');
  // Rope across the Trail: stop the attackers, with the ▼ over the nearest one.
  await open(page, '/?stage=3&beat=3');
  await waitFrames(page, 10);
  expect((await guide(page))?.text).toContain('Next: stop the attackers');
  await page.screenshot({ path: 'test-results/guide-stage3-fight.png' });
  // The Ledger Annex: collect the evidence case.
  await open(page, '/?stage=5&beat=1');
  await waitFrames(page, 10);
  expect((await guide(page))?.step).toBe(3);
  // Open the Crossing: stop the attackers, then keep the corridors clear while people cross.
  await open(page, '/?stage=6&beat=2');
  await waitFrames(page, 10);
  expect([8, 9]).toContain((await guide(page))?.step);
  await page.screenshot({ path: 'test-results/guide-stage6-crossing.png' });
  expect(errors).toEqual([]);
});
