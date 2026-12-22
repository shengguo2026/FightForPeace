import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * M35c Release 2 sweeps in the browser (plan decision 4, pre-flight item 19): the Release 2
 * menus in German and Chinese (the Mission Hub cards of the three Curated Missions and the
 * Remix, the seven-course Academy, the Store, the Museum and the Campaign Chronicle) with no
 * English fallback, no text cut off and (Chromium) no serious axe finding; and a gamepad-only
 * path through the new menus (Mission Hub to the Medicine Road lobby, the Academy to a
 * Release 2 lesson). The portable zip itself is played by tools/smoke-portable.mjs (Linux and
 * Windows jobs). The headless parts are tests/release/m35c*.test.ts,
 * packages/sim/test/m35c-sweeps.test.ts and tests/release/m35c-*.test.ts.
 */
test.describe.configure({ timeout: 300_000 });

type Lang = 'de' | 'zh-CN';

async function firstLaunch(page: Page, lang: Lang | 'en') {
  await page.goto('/?shell');
  await page.waitForFunction(() => window.__ffp?.shell.screen() !== 'boot');
  await page.getByTestId(`setup-language-${lang}`).click();
  await page.getByTestId('setup-next').click();
  await page.getByTestId(lang === 'de' ? 'setup-layout-qwertz' : 'setup-layout-qwerty').click();
  await page.keyboard.press('Enter');
  await page.getByTestId('setup-name').fill('Guo');
  await page.getByTestId('setup-finish').click();
  await expect(page.getByTestId('village')).toBeVisible();
  // Everything Release 2 opens: Stages 1-5 cleared, the Chronicle authenticated, Lin Lan.
  await page.evaluate(() => {
    const s = window.__ffp!.shell;
    for (const st of ['stage1', 'stage2', 'stage3', 'stage4', 'stage5']) s.completeStage(st);
    s.authenticate('stage5');
    s.unlockGuest('lin-lan');
  });
}

/** Text boxes cut off or running out of the window, inside `scope` (CSS selector). */
async function overflowing(page: Page, scope: string): Promise<string[]> {
  return page.evaluate((scope) => {
    const out: string[] = [];
    const vw = window.innerWidth;
    const sel = ['.ffp-btn', '.ffp-title', 'h1', 'h2', '.ffp-hint', 'th', 'td']
      .map((s) => `${scope} ${s}`)
      .join(', ');
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      if (el.offsetParent === null) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const style = getComputedStyle(el);
      const cut =
        style.display !== 'inline' &&
        el.scrollWidth > el.clientWidth + 2 &&
        style.overflowX !== 'auto';
      const outside = r.right > vw + 2 || r.left < -2;
      if (cut || outside)
        out.push(`${el.dataset.testid ?? el.className}: "${el.innerText.slice(0, 60)}"`);
    }
    return out;
  }, scope);
}

async function axeProblems(page: Page, name: string): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('canvas')
    .exclude('video')
    .analyze();
  const aria = r.incomplete.filter((v) => v.id.startsWith('aria-'));
  return [...r.violations, ...aria]
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${name}: ${v.id} (${v.impact}) ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    );
}

async function fallbacks(page: Page, lang: Lang): Promise<string[]> {
  const d = await page.evaluate(() => window.__ffp!.shell.diagnostics());
  return d.filter((x) => x.startsWith(`${lang}:`) || x.startsWith('missing:'));
}

async function toVillage(page: Page) {
  for (let i = 0; i < 4 && !(await page.getByTestId('village').isVisible()); i += 1) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  }
  await expect(page.getByTestId('village')).toBeVisible();
}

const CURATED = [
  'curated.storm-over-qinglan',
  'curated.no-escape-at-reedwater',
  'curated.medicine-road',
];

test.describe('Release 2 menus in German and Chinese', () => {
  for (const lang of ['de', 'zh-CN'] as const)
    test(`${lang}: Mission Hub, Academy, Store, Museum and Chronicle fit; no English fallback`, async ({
      page,
      browserName,
    }, info) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await firstLaunch(page, lang);
      const problems: string[] = [];
      const check = async (name: string) => {
        for (const o of await overflowing(page, '.ffp-shell')) problems.push(`${name}: ${o}`);
        if (browserName === 'chromium') problems.push(...(await axeProblems(page, name)));
      };
      // The Mission Hub: each Curated Mission's card, and the Stage 5 Remix.
      await page.getByTestId('menu-missions').click();
      await page.waitForFunction(() => window.__ffp!.shell.screen() === 'missions');
      for (const id of CURATED) {
        await page.getByTestId('hub-family-curated').click();
        const entry = page.getByTestId(`hub-entry-${id}`);
        await expect(entry).toHaveAttribute('data-state', 'open');
        await check(`hub curated (${id})`);
        await entry.click();
        await expect(page.getByTestId('mission-card')).toBeVisible();
        await check(`card ${id}`);
        await page.screenshot({ path: `test-results/m35c-${lang}-${id}-${info.project.name}.png` });
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.__ffp!.shell.screen() === 'missions');
      }
      await page.getByTestId('hub-family-remix').click();
      await page.getByTestId('hub-entry-remix.bell-before-dawn').click();
      await expect(page.getByTestId('mission-card')).toBeVisible();
      await check('card remix.bell-before-dawn');
      await toVillage(page);
      // The Academy: seven courses, every package open.
      await page.getByTestId('menu-academy').click();
      const film = page.getByTestId('yard-opens-skip');
      if (await film.isVisible({ timeout: 5000 }).catch(() => false)) await film.click();
      await expect(page.getByTestId('academy')).toBeVisible();
      await check('academy');
      await page.screenshot({ path: `test-results/m35c-${lang}-academy-${info.project.name}.png` });
      await toVillage(page);
      // The Store (Coming soon outfits) and the Museum with the Chronicle.
      await page.getByTestId('menu-store').click();
      await page.getByTestId('store-group-wardrobe').click();
      await check('store wardrobe');
      await toVillage(page);
      await page.getByTestId('menu-museum').click();
      await expect(page.getByTestId('museum')).toBeVisible();
      for (const s of ['picture', 'music', 'collection', 'chronicle']) {
        await page.getByTestId(`museum-section-${s}`).click();
        await check(`museum ${s}`);
        await page.getByTestId('museum-sections').click();
      }
      await toVillage(page);
      expect(problems).toEqual([]);
      expect(await fallbacks(page, lang)).toEqual([]);
      expect(errors).toEqual([]);
    });
});

function pad(press: string[] = []) {
  const names = [
    'South',
    'East',
    'West',
    'North',
    'LB',
    'RB',
    'LT',
    'RT',
    'Back',
    'Start',
    'LS',
    'RS',
    'DpadUp',
    'DpadDown',
    'DpadLeft',
    'DpadRight',
    'Home',
  ];
  return {
    id: 'Xbox Wireless Controller (Vendor: 045e Product: 0b13)',
    index: 0,
    connected: true,
    mapping: 'standard',
    buttons: names.map((n) => press.includes(n)),
    axes: [0, 0, 0, 0],
  };
}

async function frames(page: Page, n: number) {
  await page.evaluate(
    (n) =>
      new Promise<void>((done) => {
        let k = n;
        const f = () => (--k <= 0 ? done() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );
}

async function tap(page: Page, button: string) {
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad([button]));
  await frames(page, 3);
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await frames(page, 3);
}

/** Moves the focus with the D-pad until `testId` has it, then presses South (A). */
async function padChoose(page: Page, testId: string) {
  const focused = () =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? '');
  const trail: string[] = [];
  for (const dir of ['DpadDown', 'DpadRight', 'DpadDown', 'DpadLeft', 'DpadUp']) {
    for (let i = 0; i < 30; i += 1) {
      trail.push(await focused());
      if ((await focused()) === testId) {
        await tap(page, 'South');
        return;
      }
      await tap(page, dir);
    }
  }
  throw new Error(`the D-pad never reached ${testId} (trail: ${trail.join(' ')})`);
}

/**
 * Opens the curated family and walks its entries to `testId`, then presses South (A).
 * DpadRight lands on whichever entry sits level with the family button, which depends on
 * the browser's text metrics (Firefox lands lower than Chromium), so this searches up from
 * there first and, if the focus leaves the list, comes back and searches down.
 */
async function padToEntry(page: Page, testId: string) {
  const focused = () =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? '');
  const trail: string[] = [];
  for (const dir of ['DpadUp', 'DpadDown']) {
    await padChoose(page, 'hub-family-curated');
    await tap(page, 'DpadRight');
    for (let i = 0; i < 12; i += 1) {
      const f = await focused();
      trail.push(f);
      if (f === testId) {
        await tap(page, 'South');
        return;
      }
      if (!f.startsWith('hub-entry-curated.')) break;
      await tap(page, dir);
    }
  }
  throw new Error(`the D-pad never reached ${testId} (trail: ${trail.join(' ')})`);
}

test('gamepad only: the Mission Hub to the Medicine Road set-up', async ({ page }) => {
  await firstLaunch(page, 'en');
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await frames(page, 5);
  await padChoose(page, 'menu-missions');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'missions');
  // The family list picks its family on focus; the entries stand to its right.
  await padToEntry(page, 'hub-entry-curated.medicine-road');
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await padChoose(page, 'card-play-solo');
  await expect(page.getByTestId('lobby-ready-p1')).toBeVisible();
  // The lobby reads each player's device: South (A) on the pad readies Player 1.
  await tap(page, 'South');
  await expect(page.getByTestId('setup-mission')).toBeVisible();
  await expect(page.getByTestId('setup-heroes')).toContainText('Lin Lan');
});

test('gamepad only: the Academy to a Release 2 lesson', async ({ page }) => {
  await firstLaunch(page, 'en');
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await frames(page, 5);
  await padChoose(page, 'menu-academy');
  const film = page.getByTestId('yard-opens-skip');
  // The Yard Opens plays on the first visit: South (A) skips it.
  if (await film.isVisible({ timeout: 5000 }).catch(() => false)) await tap(page, 'South');
  await expect(page.getByTestId('academy')).toBeVisible();
  await padChoose(page, 'lesson-snatch');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'lesson', null, {
    timeout: 60_000,
  });
  expect((await page.evaluate(() => window.__ffp!.shell.lesson()))!.lesson).toBe(
    'academy.medicine-road.snatch',
  );
});
