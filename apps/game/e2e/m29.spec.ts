import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

/**
 * M29 Stage 3 acceptance in the browser (spec §19): the Stage 3 screens in German and
 * Chinese (layout, overflow, fallback text, axe), Stage 3 in play (the horse corridor, a
 * rescue arena, the invoice, the epilogue and the results with the §22.2 grade) in both
 * languages, STEADYRIDE chosen with the gamepad only in Stage 3, and (Chromium) the most
 * crowded Stage 3 arena on a throttled CPU. The headless parts are
 * packages/sim/test/m29-*.test.ts and packages/platform/test/m29*.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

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
}

/** Text boxes cut off or running out of the window, inside `scope` (CSS selector). */
async function overflowing(page: Page, scope: string): Promise<string[]> {
  return page.evaluate((scope) => {
    const out: string[] = [];
    const vw = window.innerWidth;
    const sel = [
      '.ffp-btn',
      '.ffp-title',
      'h1',
      'h2',
      '.ffp-hint',
      'th',
      'td',
      '[data-testid^="results-"]',
      '[data-testid^="hint-"]',
      '[data-testid^="stage-prompt"]',
      '[data-testid^="epilogue"]',
    ]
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

test.describe('Stage 3 screens in German and Chinese', () => {
  for (const lang of ['de', 'zh-CN'] as const)
    test(`${lang}: stage select, What's New, Museum and Store fit; no English fallback`, async ({
      page,
      browserName,
    }, info) => {
      await firstLaunch(page, lang);
      await page.evaluate(() => {
        window.__ffp!.shell.completeStage('stage1');
        window.__ffp!.shell.completeStage('stage2');
      });
      const problems: string[] = [];
      const check = async (name: string) => {
        for (const o of await overflowing(page, '.ffp-shell')) problems.push(`${name}: ${o}`);
        if (browserName === 'chromium') problems.push(...(await axeProblems(page, name)));
      };
      await page.getByTestId('menu-museum').click();
      await expect(page.getByTestId('museum')).toBeVisible();
      for (const s of ['picture', 'music', 'collection', 'investigation']) {
        await page.getByTestId(`museum-section-${s}`).click();
        await check(`museum ${s}`);
        await page.getByTestId('museum-sections').click();
      }
      await page.getByTestId('museum-back').click();
      await page.getByTestId('menu-store').click();
      await page.getByTestId('store-group-wardrobe').click();
      await expect(page.getByTestId('store-evolution')).toBeVisible();
      await check('store wardrobe');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('village')).toBeVisible();
      await page.getByTestId('menu-play').click();
      await page.getByTestId('mode-solo').click();
      await page.keyboard.press('KeyT');
      await expect(page.getByTestId('stage-select')).toBeVisible();
      const pick = page.getByTestId('stage-pick');
      for (let i = 0; i < 3 && (await pick.getAttribute('data-value')) !== 'stage3'; i += 1)
        await pick.click();
      await expect(pick).toHaveAttribute('data-value', 'stage3');
      await check('stage select (Stage 3)');
      await page.screenshot({ path: `test-results/m29-${lang}-stage3-${info.project.name}.png` });
      await page.getByTestId('stage-next').click();
      await page.keyboard.press('KeyT');
      await expect(page.getByTestId('whats-new')).toBeVisible();
      await check("what's new");
      expect(problems).toEqual([]);
      expect(await fallbacks(page, lang)).toEqual([]);
    });
});

/** Opens a Stage 3 beat directly (1-based, as the address takes it) in a language. */
async function stage3(page: Page, beat: number, lang: Lang) {
  await page.goto(`/?stage=3&difficulty=easy&beat=${beat}`);
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 30, null, { timeout: 120_000 });
  await page.evaluate(
    async ([path, l]) => {
      const i18n = (await import(/* @vite-ignore */ path!)) as {
        setLocale: (l: string) => void;
      };
      i18n.setLocale(l!);
    },
    ['/src/text/i18n.ts', lang],
  );
}

test.describe('Stage 3 in play, in German and Chinese', () => {
  for (const lang of ['de', 'zh-CN'] as const)
    test(`${lang}: the switchback ride, a rescue, the invoice, the epilogue and the results fit`, async ({
      page,
      browserName,
    }, info) => {
      const problems: string[] = [];
      await stage3(page, 1, lang);
      await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'switchback-ride');
      await expect(page.getByTestId('hint-p1')).toBeVisible();
      for (const o of await overflowing(page, 'body')) problems.push(`switchback: ${o}`);

      // Two Voices in the Mist: the captives' hold prompt in the language.
      await stage3(page, 8, lang);
      await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'two-voices');
      await page.evaluate(() => window.__ffp!.clearEnemies());
      await page.waitForFunction(() => window.__ffp!.run()?.phase === 0, null, { timeout: 30_000 });
      // Gao Wen is bound at (2450, 740) (encounters/stage3.yaml).
      await expect(async () => {
        await page.evaluate(() => window.__ffp!.placeAt(0, 2450, 760));
        await expect(page.getByTestId('stage-prompt-p1')).toBeVisible({ timeout: 2_000 });
      }).toPass({ timeout: 30_000 });
      for (const o of await overflowing(page, 'body')) problems.push(`rescue: ${o}`);
      await page.screenshot({ path: `test-results/m29-${lang}-rescue-${info.project.name}.png` });

      // The terrace: Garran cleared, the private case examined, the epilogue, the results.
      await stage3(page, 17, lang);
      await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'terrace');
      for (let i = 0; i < 60; i += 1) {
        await page.evaluate(() => window.__ffp!.clearEnemies());
        if (await page.evaluate(() => window.__ffp!.run()!.evidence === 1)) break;
        await page.waitForTimeout(400);
      }
      const ev = await page.evaluate(() => window.__ffp!.run()!.evidenceAt!);
      await page.evaluate(([x, z]) => window.__ffp!.moveHeroes(x! - 60, z), [ev.x, ev.z] as const);
      await page.keyboard.down('KeyJ');
      await page.waitForFunction(() => window.__ffp!.run()!.evidence === 2, null, {
        timeout: 20_000,
      });
      await page.keyboard.up('KeyJ');
      await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
      for (const o of await overflowing(page, 'body')) problems.push(`epilogue: ${o}`);
      await page.getByTestId('epilogue-skip').click();
      const ending = page.getByTestId('ending');
      if (await ending.isVisible({ timeout: 10_000 }).catch(() => false))
        await page.getByTestId('ending-skip').click();
      await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('results-grade')).toHaveCount(5);
      for (const o of await overflowing(page, 'body')) problems.push(`results: ${o}`);
      if (browserName === 'chromium') problems.push(...(await axeProblems(page, 'results')));
      await page.screenshot({ path: `test-results/m29-${lang}-results-${info.project.name}.png` });
      const text = await page.getByTestId('results').innerText();
      expect(text).not.toMatch(/Research record|Rescue condition|High Winch Terrace/);
      expect(problems).toEqual([]);
      expect(await fallbacks(page, lang)).toEqual([]);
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

async function padChoose(page: Page, testId: string) {
  const focused = () =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? '');
  const trail: string[] = [];
  for (const dir of ['DpadDown', 'DpadRight', 'DpadDown', 'DpadLeft', 'DpadUp']) {
    for (let i = 0; i < 24; i += 1) {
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

test('STEADYRIDE is chosen with the gamepad only on the Stage 3 switchbacks', async ({ page }) => {
  await firstLaunch(page, 'en');
  await page.evaluate(() => {
    window.__ffp!.shell.completeStage('stage1');
    window.__ffp!.shell.completeStage('stage2');
  });
  await page.getByTestId('menu-play').click();
  await page.getByTestId('mode-solo').click();
  await page.keyboard.press('KeyT');
  const difficulty = page.getByTestId('stage-difficulty');
  for (let i = 0; i < 4 && (await difficulty.getAttribute('data-value')) !== 'easy'; i += 1)
    await difficulty.click();
  const pick = page.getByTestId('stage-pick');
  for (let i = 0; i < 3 && (await pick.getAttribute('data-value')) !== 'stage3'; i += 1)
    await pick.click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('whats-new')).toBeVisible();
  for (let i = 0; i < 6; i += 1) await page.getByTestId('whats-new-next').click();
  await page.getByTestId('intro-skip-all').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await page.keyboard.press('KeyT');
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'switchback-ride');
  await page.evaluate((p) => window.__ffp!.fakePads([p]), pad());
  await page.waitForTimeout(100);
  await tap(page, 'South');
  await page.waitForFunction(() => window.__ffp!.slots()[0]!.device === 'pad:0');
  await page.waitForTimeout(400);
  await tap(page, 'Start');
  await expect(page.getByTestId('pause-secrets')).toBeVisible();
  await padChoose(page, 'pause-secrets');
  await expect(page.getByTestId('secrets-p1-STEADYRIDE')).toBeVisible();
  await padChoose(page, 'secrets-p1-STEADYRIDE');
  await expect(page.getByTestId('secrets-p1-STEADYRIDE')).toContainText('✓');
  await padChoose(page, 'secrets-accept-p1');
  await padChoose(page, 'secrets-done');
  await expect(page.getByTestId('pause-cheat')).toBeVisible();
  const c = await page.evaluate(() => window.__ffp!.shell.cheats());
  expect(c.hero[0]).toEqual(['STEADYRIDE']);
  expect(c.marked).toBe(true);
});

test.describe('performance', () => {
  test('the Outer Fence on Ultimate, throttled, keeps the simulation in real time', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'CPU throttling needs the Chromium DevTools protocol');
    // Outer Fence: the fence breakables, a Pack Captain, a Ridge Stalker, a mounted raider.
    await page.goto('/?stage=3&beat=14&difficulty=ultimate&caps=-webgl');
    await page.waitForFunction(() => window.__ffp?.run()?.beatId === 'outer-fence', null, {
      timeout: 120_000,
    });
    await page.waitForFunction(() => (window.__ffp!.encounter()?.enemies.length ?? 0) >= 3, null, {
      timeout: 90_000,
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 });
    const keepAlive = setInterval(
      () => void page.evaluate(() => window.__ffp?.setHealth(0, 1000)).catch(() => undefined),
      500,
    );
    try {
      await page.waitForTimeout(8000);
      await page.evaluate(() => window.__ffp!.system.resetPerf());
      const f0 = await page.evaluate(() => window.__ffp!.frame());
      const t0 = Date.now();
      await page.waitForTimeout(6000);
      const seconds = (Date.now() - t0) / 1000;
      const steps = (await page.evaluate(() => window.__ffp!.frame())) - f0;
      const perf = await page.evaluate(() => window.__ffp!.system.perf());
      const quality = await page.evaluate(() => window.__ffp!.quality());
      mkdirSync('test-results', { recursive: true });
      writeFileSync(
        'test-results/m29-performance.json',
        JSON.stringify({ throttle: 2, renderer: 'canvas', seconds, steps, perf, quality }, null, 2),
      );
      expect(perf.stepMs).toBeLessThan(4);
      expect(steps / seconds).toBeGreaterThan(50);
    } finally {
      clearInterval(keepAlive);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    }
  });
});
