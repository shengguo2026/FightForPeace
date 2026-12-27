import { expect, test, type Page } from '@playwright/test';

/**
 * M38b the three Wayfarer kits in the Combat Lab: each founder is offered by the Lab settings,
 * the move list names the kit (with both team attacks), a weapon is held and walked with its
 * own sheet, the Ultimate plays on a full bar, and both mounts ride (horse test track,
 * motorbike corridor) without a page error. Team attacks with every partner, every action and
 * every weapon are covered headless (packages/sim/test/m38b.test.ts, tests/media/m38b.test.ts).
 */
test.describe.configure({ timeout: 240_000 });

const FOUNDERS: [string, string, string][] = [
  ['kael', 'Kael Rell', 'The Chosen Road'],
  ['soren', 'Soren Beck', 'Clear Road Ahead'],
  ['chen-yue', 'Chen Yue', 'Steady Hands'],
];

async function frames(page: Page, n: number): Promise<void> {
  const f0 = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction(([f, k]) => window.__ffp!.frame() > f + k, [f0, n] as const, {
    timeout: 45_000,
  });
}

for (const [id, name, ultimate] of FOUNDERS)
  test(`${name} in the Lab: move list, a weapon, the Ultimate, horse and motorbike`, async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
    await page.keyboard.press('F2');
    const options = await page
      .getByTestId('set-hero-p1')
      .locator('option')
      .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
    expect(options).toEqual(expect.arrayContaining(['kael', 'soren', 'chen-yue']));
    await page.getByTestId('set-hero-p1').selectOption(id);
    // As in m2.spec: the switch shows in the Lab panel before the settings close.
    await expect(page.getByTestId('lab-p1-hero')).toContainText(name);
    await page.keyboard.press('F2');
    await page.evaluate(() => window.__ffp!.startArena(null, 'medium'));
    await frames(page, 20);
    await expect(page.getByTestId('lab-p1-hero')).toContainText(name);

    await page.keyboard.press('F5');
    const list = page.getByTestId('movelist-p1');
    await expect(list).toContainText(name);
    await expect(list).toContainText(ultimate);
    await expect(list).toContainText('Wayfarer Strike');
    await expect(list).toContainText('Confluence Strike');
    await page.keyboard.press('F5');

    // A weapon: the Hiking Staff the Chronicle hands them, walked and swung.
    await page.evaluate(() => window.__ffp!.placeAt(0, 300, 860));
    await page.evaluate(() => window.__ffp!.giveItem(0, 'hiking-staff'));
    await frames(page, 20);
    await page.keyboard.down('d');
    await frames(page, 12);
    await page.screenshot({
      path: `test-results/m38b-${id}-staff-walk-${testInfo.project.name}.png`,
    });
    await page.keyboard.up('d');
    await frames(page, 20);
    await page.keyboard.press('t');
    await frames(page, 8);

    // The Ultimate on a full bar, empty-handed.
    await page.evaluate(() => window.__ffp!.startArena(null, 'medium'));
    await frames(page, 20);
    await page.evaluate(() => window.__ffp!.setMeter(0, 100));
    await frames(page, 2);
    await page.keyboard.press('h');
    await page.waitForFunction(
      (u) => document.querySelector('[data-testid="lab-p1-action"]')?.textContent?.includes(u),
      ultimate,
      { timeout: 10_000 },
    );
    await page.screenshot({
      path: `test-results/m38b-${id}-ultimate-${testInfo.project.name}.png`,
    });

    for (const track of ['horse-test-track', 'broken-road-track']) {
      await page.evaluate((t) => window.__ffp!.startPursuit(t, { difficulty: 'medium' }), track);
      await frames(page, 60);
      await page.screenshot({
        path: `test-results/m38b-${id}-${track}-${testInfo.project.name}.png`,
      });
    }
    expect(errors).toEqual([]);
  });
