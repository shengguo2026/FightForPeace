import { expect, test, type Page } from '@playwright/test';

/**
 * M37b *The Vanishing Survey* evidence and custody in the browser: every M37b Lab room starts,
 * runs and draws without a page error (the cases, the Bay, the Evidence Tray); in Read the
 * Cases a held Interact inspects Sensor A, its six fields reach the Tray and the Mark choice
 * opens; in Stop the Carrier the Decoy Carrier lifts a case. The headless parts are
 * packages/sim/test/m37b.test.ts and tests/media/m37b.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m37-depot',
  'lab-m37-read',
  'lab-m37-carrier',
  'lab-m37-rough',
  'lab-m37-bay',
  'lab-m37-tools',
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

test('every M37b room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'medium'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    expect(await page.evaluate(() => window.__ffp!.m37())).not.toBeNull();
    await page.screenshot({ path: `test-results/m37b-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('inspect Sensor A: its six fields reach the Tray and the Mark choice opens', async ({
  page,
}, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m37-read', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m37() !== null);
  const c = await page.evaluate(() => window.__ffp!.m37()!.cases[0]!);
  await page.evaluate(([x, z]) => window.__ffp!.moveHeroes(x - 40, z), [c.x, c.z] as const);
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(() => window.__ffp!.m37()!.cases[0]!.evidence === 1, undefined, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyJ');
  expect(await page.evaluate(() => window.__ffp!.m37()!.cases[0]!.fields)).toBe(6);
  expect(await page.evaluate(() => window.__ffp!.m37()!.hold[0])).toBe(2);
  await page.screenshot({ path: `test-results/m37b-mark-choice-${testInfo.project.name}.png` });
});

test('the Decoy Carrier lifts a case and carries it', async ({ page }, testInfo) => {
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m37-carrier', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m37() !== null);
  await page.evaluate(() => window.__ffp!.moveHeroes(300, 800));
  await page.waitForFunction(() => window.__ffp!.m37()!.cases.some((c) => c.carried), undefined, {
    timeout: 120_000,
    polling: 250,
  });
  // The case in her hands is the one from the floor (Guo 2026-12-23).
  await page.screenshot({ path: `test-results/m37b-carry-${testInfo.project.name}.png` });
  await waitFrames(page, 40);
  await page.screenshot({ path: `test-results/m37b-carry-walk-${testInfo.project.name}.png` });
});
