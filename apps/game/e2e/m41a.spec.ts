import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * M41a Random Operations, the frame: a Lab profile after Stage 2 opens the duty-room board,
 * the guide line names the next step, Generate draws a Defeat operation from the cleared pool
 * (an arena of Stage 1 or 2, a captain on wave 5), the briefing shows its label lines, Regenerate
 * draws a new seed, Back to the board keeps the seed, and Start stays disabled until M41b.
 */
test.describe.configure({ timeout: 120_000 });

/** Serious or critical axe-core problems (WCAG 2.1 A/AA) on the screen. */
async function axeProblems(page: Page, name: string): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('canvas')
    .analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${name}: ${v.id} ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    );
}

test('the board generates a Defeat operation and shows its briefing', async ({
  page,
  browserName,
}, testInfo) => {
  const problems: string[] = [];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?hublab=stage2');
  await page.waitForFunction(() => window.__ffp?.shell.screen() === 'missions');
  await page.getByTestId('hub-family-operation').click();
  await page.getByTestId('hub-entry-operation.defeat').click();
  await expect(page.getByTestId('operations')).toBeVisible();
  await expect(page.getByTestId('ops-window')).toBeVisible();
  await expect(page.getByTestId('ops-guide')).toContainText('choose an objective');
  await expect(page.getByTestId('ops-generate')).toBeDisabled();
  await page.getByTestId('ops-objective-defeat').click();
  await expect(page.getByTestId('ops-objective-defeat')).toHaveAttribute('data-picked', 'true');
  const hero = page.getByTestId('ops-hero-1');
  if ((await hero.getAttribute('data-value')) === '') {
    await expect(page.getByTestId('ops-guide')).toContainText('Player 1');
    await hero.click();
  }
  // Co-op asks for Player 2's hero; solo again needs only Player 1's.
  await page.getByTestId('ops-players').click();
  await expect(page.getByTestId('ops-partner')).toBeVisible();
  await expect(page.getByTestId('ops-guide')).toContainText('Player 2');
  await page.getByTestId('ops-players').click();
  await expect(page.getByTestId('ops-partner')).toHaveCount(0);
  await expect(page.getByTestId('ops-guide')).toContainText('generate the operation');
  await page.screenshot({ path: `test-results/m41a-board-${testInfo.project.name}.png` });
  if (browserName === 'chromium') problems.push(...(await axeProblems(page, 'board')));
  await page.getByTestId('ops-generate').click();
  const brief = page.getByTestId('ops-briefing');
  await expect(brief).toBeVisible();
  await expect(page.getByTestId('ops-brief-objective')).toContainText('Defeat');
  await expect(page.getByTestId('ops-brief-arena')).toContainText(
    /Canal Path|Village Courtyard|Loading Yard|Crop Channels/,
  );
  await expect(page.getByTestId('ops-brief-waves')).toContainText('5 waves');
  await expect(page.getByTestId('ops-brief-waves')).toContainText('Operation Captain');
  await expect(page.getByTestId('ops-start')).toBeDisabled();
  await expect(page.getByTestId('ops-start')).toContainText('M41b');
  await expect(page.getByTestId('ops-guide')).toContainText('Regenerate');
  await page.screenshot({ path: `test-results/m41a-briefing-${testInfo.project.name}.png` });
  if (browserName === 'chromium') problems.push(...(await axeProblems(page, 'briefing')));
  const seed = await brief.getAttribute('data-seed');
  await page.getByTestId('ops-regenerate').click();
  await expect(brief).not.toHaveAttribute('data-seed', seed!);
  const kept = await brief.getAttribute('data-seed');
  // Back to the board keeps the seed: Generate again draws the same operation.
  const arena = await brief.getAttribute('data-arena');
  await page.getByTestId('ops-back-board').click();
  await expect(page.getByTestId('ops-seed')).toHaveAttribute('data-value', 'true');
  await page.getByTestId('ops-generate').click();
  await expect(brief).toHaveAttribute('data-seed', kept!);
  await expect(brief).toHaveAttribute('data-arena', arena!);
  // Escape goes back to the board, then to the Hub.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('ops-board')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('missions')).toBeVisible();
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
});
