import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { STAGES } from '@ffp/sim';
import { expect, test } from 'vitest';
import { STAGE_BRIEF_MUSIC, readyStill } from '../../apps/game/src/shell/stageScreens';

/**
 * Lessons AM9 and AP4 (Guo, M36e and M37d tests): every stage file names its own Get Ready
 * picture and its own briefing music. A stage that is missing here fails this test instead of
 * falling back to Stage 1's village path and title music.
 */
const shell = (name: string) =>
  resolve(__dirname, '../../apps/game/public/art/shell', `${name}.webp`);

test('every playable stage has its own Get Ready picture and briefing music', () => {
  const playable = STAGES.filter((s) => s.status !== 'planned');
  expect(playable.map((s) => s.id)).toContain('vanishingsurvey');
  for (const s of playable) {
    for (const lin of [false, true]) {
      const still = readyStill(s.id, lin);
      expect(still, s.id).not.toBe('menu-bg');
      if (s.id !== 'stage1') expect(still, s.id).not.toBe('s1-intro-06');
      expect(existsSync(shell(still)), `${s.id}: ${still}`).toBe(true);
    }
    expect(STAGE_BRIEF_MUSIC[s.id], s.id).toBeTruthy();
    if (s.id !== 'stage1')
      expect(STAGE_BRIEF_MUSIC[s.id]!.cue, s.id).not.toBe(STAGE_BRIEF_MUSIC.stage1!.cue);
  }
});
