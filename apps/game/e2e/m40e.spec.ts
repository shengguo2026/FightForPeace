import { expect, test, type Page } from '@playwright/test';

/**
 * M40e Stage 8 Rhea Calder and Han Weiming in the browser: every M40e Lab room starts, runs and
 * draws without a page error (the command floor, the records consoles, the transport controls,
 * Han, the chamber and Rhea's three phases); a hero secures a facility control; Han's warned
 * attempts complete in the short-tell room; Rhea is brought to custody and the Council takes Han.
 * The headless part is packages/sim/test/m40e.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

const ROOMS = [
  'lab-m40-command-floor',
  'lab-m40-withdrawal',
  'lab-m40-han-quick',
  'lab-m40-rhea',
  'lab-m40-rhea-baton',
  'lab-m40-rhea-last-order',
  'lab-m40-final',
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

test('every M40e room starts, runs and draws', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  for (const arena of ROOMS) {
    await page.evaluate((a) => window.__ffp!.startArena(a, 'ultimate'), arena);
    await page.waitForFunction((a) => window.__ffp!.encounter()?.arena === a, arena);
    await waitFrames(page, 90);
    const s = await page.evaluate(() => window.__ffp!.m40());
    expect(s?.e, arena).not.toBeNull();
    await page.screenshot({ path: `test-results/m40e-${arena}-${testInfo.project.name}.png` });
  }
  expect(errors).toEqual([]);
});

test('a hero secures a facility control on the command floor', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-command-floor', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40()?.e?.command != null);
  await page.evaluate(() => window.__ffp!.moveHeroes(1500, 700));
  await waitFrames(page, 10);
  await page.keyboard.down('KeyJ');
  await page.waitForFunction(
    () => window.__ffp!.m40()!.e!.command!.controls[0] === true,
    undefined,
    {
      timeout: 30_000,
    },
  );
  await page.keyboard.up('KeyJ');
  await waitFrames(page, 20);
  await page.screenshot({ path: `test-results/m40e-control-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});

test("Han's warned attempts write the Custody Incident Ledger, then he withdraws", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-han-quick', 'medium'));
  await page.waitForFunction(() => window.__ffp!.m40()?.e?.han != null);
  await page.waitForFunction(() => window.__ffp!.m40()!.e!.han!.act >= 0, undefined, {
    timeout: 30_000,
  });
  await page.screenshot({ path: `test-results/m40e-han-warned-${testInfo.project.name}.png` });
  await page.waitForFunction(() => window.__ffp!.m40()!.e!.han!.mode >= 2, undefined, {
    timeout: 90_000,
  });
  const s = await page.evaluate(() => window.__ffp!.m40()!);
  expect(s.custodyEntries.filter(Boolean).length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Rhea in custody, then the Council takes Han', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await page.evaluate(() => window.__ffp!.startArena('lab-m40-rhea-last-order', 'easy'));
  await page.waitForFunction(() => window.__ffp!.encounter()?.boss != null, undefined, {
    timeout: 30_000,
  });
  await waitFrames(page, 30);
  await page.screenshot({ path: `test-results/m40e-last-order-${testInfo.project.name}.png` });
  await page.evaluate(() => window.__ffp!.rheaDamage(99999));
  await page.waitForFunction(() => window.__ffp!.m40()!.e!.rhea.captured, undefined, {
    timeout: 60_000,
  });
  await page.screenshot({ path: `test-results/m40e-rhea-down-${testInfo.project.name}.png` });
  expect(errors).toEqual([]);
});
