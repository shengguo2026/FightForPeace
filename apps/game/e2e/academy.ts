import { expect, type Page } from '@playwright/test';

/**
 * M35a: *The Yard Opens* plays on the first Academy visit of a profile (a guest's first of the
 * session). Skips it when it shows, then waits for the course screen.
 */
export async function skipYardOpens(page: Page): Promise<void> {
  const film = page.getByTestId('yard-opens');
  const academy = page.getByTestId('academy');
  await expect(film.or(academy).first()).toBeVisible();
  if (await film.isVisible()) await page.getByTestId('yard-opens-skip').click();
  await expect(academy).toBeVisible();
}

/** Village → Academy (skipping the first-visit still sequence). */
export async function openAcademy(page: Page): Promise<void> {
  await page.getByTestId('menu-academy').click();
  await skipYardOpens(page);
}
