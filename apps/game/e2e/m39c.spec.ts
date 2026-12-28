import { expect, test, type Page } from '@playwright/test';

/**
 * M39c *The Hidden Ledger* corridor, crew and Forum in the browser: every M39c Lab room starts,
 * runs and draws without a page error (the crew in their own sheets, the formation reserves,
 * Forum security, the lifts, carts and barriers, the Strategy Index); a hero presents the
 * Council order to Kong Rui and the guards answer; the handshake hold fills; the cargo bike
 * corridor rides with its three gates and the courier. The headless parts are
 * packages/sim/test/m39c.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m39-crew',
  'lab-m39-formation',
  'lab-m39-forum',
  'lab-m39-freight',
  'lab-m39-index',
];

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

test('every M39c room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 120);
    expect(await page.evaluate(() => window.__ffp!.m39()?.c)).not.toBeNull();
    await page.screenshot({ path: `test-results/m39c-${arena}-${testInfo.project.name}.png` });
  }
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-captain', 'ultimate'));
  await page.waitForFunction(() => window.__ffp!.encounter()?.arena === 'lab-m39-captain');
  await waitFrames(page, 120);
  await page.screenshot({ path: `test-results/m39c-lab-m39-captain-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test('the Council order at Kong Rui: Forum security answers', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-forum', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39()?.c !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1740, 720));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.c!.ordered, undefined, {
    timeout: 20_000,
  });
  await page.keyboard.up('KeyJ');
  await page.waitForFunction(
    () => window.__ffp!.m39()!.c!.guards.every((g) => g !== 1),
    undefined,
    { timeout: 60_000 },
  );
  expect(await page.evaluate(() => window.__ffp!.m39()!.c!.guards)).toEqual([2, 3, 4, 2, 2]);
  await page.screenshot({ path: `test-results/m39c-forum-${testInfo.project.name}.png` });
});

test('the Strategy Index handshake fills while Interact is held', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m39-index', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m39()?.c !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1200, 720));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m39()!.c!.index!.progress > 60, undefined, {
    timeout: 20_000,
  });
  await page.screenshot({ path: `test-results/m39c-index-${testInfo.project.name}.png` });
  await page.keyboard.up('KeyJ');
});

test('the cargo bike corridor rides with its gates and the courier', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startPursuit('pursuit-s7', { difficulty: 'medium' }));
  await page.waitForFunction(() => window.__ffp!.s7ride() !== null);
  await waitFrames(page, 60);
  await page.screenshot({ path: `test-results/m39c-ride-${testInfo.project.name}.png` });
  for (const x of [5400, 13800, 22000]) {
    await page.evaluate((v) => window.__ffp!.rideTo(v), x);
    await waitFrames(page, 40);
    await page.screenshot({ path: `test-results/m39c-ride-${x}-${testInfo.project.name}.png` });
  }
  const r = await page.evaluate(() => window.__ffp!.s7ride()!);
  expect(r.gates.every((g) => g !== 0)).toBe(true);
  expect(errors).toEqual([]);
});
