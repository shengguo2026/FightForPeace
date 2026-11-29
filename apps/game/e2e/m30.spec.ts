import { expect, test, type Page } from '@playwright/test';

/**
 * M30 *Storm over Qinglan* in the browser: the Hub card launches the stage file with its
 * chapter and briefing; the run ends in the epilogue, *After the Storm* and the results with
 * the four grades; and the clinic and the results in German and Chinese (no text cut off,
 * no English fallback). The headless parts are packages/sim/test/m30*.test.ts and
 * packages/platform/test/m30.test.ts.
 */
test.describe.configure({ timeout: 240_000 });

test('the Hub card, Storm Warning, the briefing, the run, After the Storm and the results', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage3');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-curated').click();
  const storm = page.getByTestId('hub-entry-curated.storm-over-qinglan');
  await expect(storm).toHaveAttribute('data-state', 'open');
  await storm.click();
  await expect(page.getByTestId('mission-card')).toBeVisible();
  await expect(page.getByTestId('card-title')).toHaveText('Storm over Qinglan');
  await page.screenshot({ path: 'test-results/m30-card.png' });
  await page.getByTestId('card-play-solo').click();
  await page.getByTestId('lobby-ready-p1').click();
  await page.getByTestId('stage-next').click();
  await page.keyboard.press('KeyT');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro-chapter')).toHaveText('Storm Warning');
  await page.evaluate(() => window.__ffp!.media.advanceCine(600));
  await expect(page.getByTestId('intro-caption')).toContainText('storm crosses');
  await page.getByTestId('intro-skip-all').click();
  await expect(page.getByTestId('briefing')).toBeVisible();
  await expect(page.getByTestId('briefing')).toContainText('Dr. Lu Ya');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing-objective')).toContainText('Mara Venn');
  await page.getByTestId('briefing-continue').click();
  await expect(page.getByTestId('ready')).toBeVisible();
  // Back from readiness returns to the briefing (a stage mission has one).
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('briefing')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('briefing-continue').click();
  await page.getByTestId('ready-start').click();
  await page.waitForFunction(() => window.__ffp!.shell.screen() === 'game');
  await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'yard');
  const start = await page.evaluate(() => window.__ffp!.frame());
  await page.waitForFunction((f) => window.__ffp!.frame() > f + 60, start, { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/m30-yard.png' });
  await page.evaluate(() => window.__ffp!.shell.finishStage());
  await expect(page.getByTestId('epilogue')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('epilogue-skip').click();
  await expect(page.getByTestId('ending')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('ending-chapter')).toHaveText('After the Storm');
  await page.getByTestId('ending-skip').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('results')).toContainText('Storm over Qinglan');
  await expect(page.getByTestId('results-grade')).toHaveCount(4);
  await expect(page.getByTestId('results')).toContainText('Bridge anchor');
  await page.screenshot({ path: 'test-results/m30-results.png' });
  expect(errors).toEqual([]);
});

type Lang = 'de' | 'zh-CN';

async function storm(page: Page, beat: number, lang: Lang) {
  await page.goto(`/?stage=storm&difficulty=easy&beat=${beat}`);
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

/** Text boxes cut off or running out of the window. */
async function overflowing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const vw = window.innerWidth;
    const sel = [
      '.ffp-btn',
      '.ffp-title',
      'h1',
      'h2',
      '.ffp-hint',
      '[data-testid^="results-"]',
      '[data-testid^="hint-"]',
      '[data-testid^="stage-prompt"]',
      '[data-testid^="epilogue"]',
    ].join(', ');
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      if (el.offsetParent === null) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const style = getComputedStyle(el);
      const cut =
        style.display !== 'inline' &&
        el.scrollWidth > el.clientWidth + 2 &&
        style.overflowX !== 'auto';
      if (cut || r.right > vw + 2 || r.left < -2)
        out.push(`${el.dataset.testid ?? el.className}: "${el.innerText.slice(0, 60)}"`);
    }
    return out;
  });
}

test.describe('Storm over Qinglan in German and Chinese', () => {
  for (const lang of ['de', 'zh-CN'] as const)
    test(`${lang}: the clinic and Mara's results fit; no English fallback`, async ({ page }) => {
      const problems: string[] = [];
      await storm(page, 3, lang);
      await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'clinic');
      await page.waitForTimeout(1500);
      for (const o of await overflowing(page)) problems.push(`clinic: ${o}`);
      await page.screenshot({ path: `test-results/m30-${lang}-clinic.png` });

      await storm(page, 11, lang);
      await page.waitForFunction(() => window.__ffp!.run()?.beatId === 'mara');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `test-results/m30-${lang}-mara.png` });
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
      for (const o of await overflowing(page)) problems.push(`epilogue: ${o}`);
      await page.getByTestId('epilogue-skip').click();
      const ending = page.getByTestId('ending');
      if (await ending.isVisible({ timeout: 10_000 }).catch(() => false))
        await page.getByTestId('ending-skip').click();
      await expect(page.getByTestId('results')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('results-grade')).toHaveCount(4);
      for (const o of await overflowing(page)) problems.push(`results: ${o}`);
      await page.screenshot({ path: `test-results/m30-${lang}-results.png` });
      const text = await page.getByTestId('results').innerText();
      expect(text).not.toMatch(/Rescue condition|Bridge anchor|Mara at the Turnout/);
      expect(problems).toEqual([]);
      const d = await page.evaluate(() => window.__ffp!.shell.diagnostics());
      expect(d.filter((x) => x.startsWith(`${lang}:`) || x.startsWith('missing:'))).toEqual([]);
    });
});
