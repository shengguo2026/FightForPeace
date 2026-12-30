import { expect, test } from '@playwright/test';

/** Sound effects made in code: the Lab panel plays them through the game mix. */
test('the Lab plays the coded sound effects of every stage', async ({ page }) => {
  // The Lab draws its world on software WebGL in CI while the panel lists 268 sounds (M36a: 29 for Stage 6); a slow
  // runner took 27 s of the default 30 s (and over it twice), so this test gets 90 s.
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window.__ffp?.frame() ?? 0) > 10);
  await expect(page.getByTestId('lab-sfx')).toContainText('Sound effects (393)');
  await page.getByTestId('sfx-sfx.hit.heavy').click();
  await page.getByTestId('sfx-group').selectOption('stage1');
  await page.getByTestId('sfx-sfx.run.river-restored').click();
  await page.getByTestId('sfx-group').selectOption('greenhouse');
  await page.getByTestId('sfx-sfx.crush.blast').click();
  await page.getByTestId('sfx-group').selectOption('garran');
  await page.getByTestId('sfx-sfx.hookstaff.disarm').click();
  await page.getByTestId('sfx-group').selectOption('reedwater');
  await page.getByTestId('sfx-sfx.rw.lin-palm').click();
  await page.getByTestId('sfx-group').selectOption('medicineroad');
  await page.getByTestId('sfx-sfx.mr.case-recovered').click();
  await page.getByTestId('sfx-group').selectOption('stage6');
  await page.getByTestId('sfx-sfx.leverage.robot-confirm').click();
  await page.getByTestId('sfx-group').selectOption('vanishingsurvey');
  await page.getByTestId('sfx-sfx.vs.recovery-tag').click();
  await page.getByTestId('sfx-group').selectOption('roadbetween');
  await page.getByTestId('sfx-sfx.rb.whistle-call').click();
  await page.getByTestId('sfx-group').selectOption('stage7');
  await page.getByTestId('sfx-sfx.ledger.erasure-warn').click();
  await page.getByTestId('sfx-group').selectOption('stage8');
  await page.getByTestId('sfx-sfx.peace.token-warn').click();
  // M41a: the Random Operations sounds.
  await page.getByTestId('sfx-group').selectOption('operations');
  await page.getByTestId('sfx-sfx.ops.objective-warning').click();
  // Headless Firefox and WebKit may keep Web Audio suspended (autoplay policy): the
  // sounds are then checked only where audio runs, as in the M13 audio test.
  const running = await page.evaluate(() => window.__ffp!.media.state().audioRunning);
  if (running)
    await expect
      .poll(() => page.evaluate(() => window.__ffp!.media.state().played))
      .toEqual(
        expect.arrayContaining([
          'sfx:sfx.hit.heavy',
          'sfx:sfx.run.river-restored',
          'sfx:sfx.crush.blast',
          'sfx:sfx.hookstaff.disarm',
          'sfx:sfx.mr.case-recovered',
          'sfx:sfx.rw.lin-palm',
          'sfx:sfx.leverage.robot-confirm',
          'sfx:sfx.vs.recovery-tag',
          'sfx:sfx.ledger.erasure-warn',
          'sfx:sfx.peace.token-warn',
          'sfx:sfx.ops.objective-warning',
        ]),
      );
  expect(errors).toEqual([]);
});
