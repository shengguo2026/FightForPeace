import { describe, expect, test } from 'vitest';
import { HEROES } from '../src/combat/roster';
import { proxyInput } from '../src/net/proxy';
import { injury } from '../src/shared/m32';
import { becomeSupporter } from '../src/shared/handover';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase, type FrameInput } from '../src/world/types';
import { createWorld, hashWorld, heroOf, setHero, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M32c Mission Remix of Stage 5 (plan decision 2, S5-1): the run flag lets any heroes play,
 * nobody is injured (no hand-over, cache or supporter), every hero fights Road-Cutter's Last
 * Stand, and a canonical run's encoding is unchanged (golden replays keep their hashes). The
 * Wi-Fi proxy never uses a Field Protector's support actions.
 */
const STAGE5 = STAGES.find((s) => s.id === 'stage5')!;
const heroId = (w: ReturnType<typeof createWorld>, slot: number) =>
  HEROES[w.playerHero[slot] ?? -1]?.id;

describe('M32c Remix rule flag', () => {
  test('a Remix keeps the picked heroes; Story Mode puts the historical heroes in', () => {
    const remix = createWorld(5, {
      stage: 'stage5',
      difficulty: 'medium',
      heroes: ['mountain', 'fire'],
      remix: true,
    });
    expect(remix.run!.remix).toBe(true);
    expect([heroId(remix, 0), heroId(remix, 1)]).toEqual(['mountain', 'fire']);
    const story = createWorld(5, { stage: 'stage5', difficulty: 'medium', heroes: ['mountain'] });
    expect(story.run!.remix).toBeFalsy();
    expect(heroId(story, 0)).not.toBe('mountain');
    // Any hero may be swapped in during a Remix, but not in the canonical story.
    setHero(remix, 0, 'river');
    expect(heroId(remix, 0)).toBe('river');
    const before = heroId(story, 0);
    setHero(story, 0, 'river');
    expect(heroId(story, 0)).toBe(before);
  });

  test('nobody is injured in a Remix', () => {
    const w = createWorld(5, {
      stage: 'stage5',
      difficulty: 'medium',
      heroes: ['young-sheng-guo', 'liang-zhen'],
      remix: true,
    });
    injury(w);
    expect(w.run!.journey?.s5?.injured ?? 0).toBe(0);
    expect(w.run!.journey?.s5?.supporter ?? -1).toBe(-1);
  });

  test('the flag is written only for a Remix run (canonical hashes are unchanged)', () => {
    const a = createWorld(5, { stage: 'stage5', difficulty: 'medium', heroes: ['liang-zhen'] });
    const b = createWorld(5, { stage: 'stage5', difficulty: 'medium', heroes: ['liang-zhen'] });
    delete (b.run as { remix?: boolean }).remix;
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = createWorld(5, {
      stage: 'stage5',
      difficulty: 'medium',
      heroes: ['liang-zhen'],
      remix: true,
    });
    expect(hashWorld(c)).not.toBe(hashWorld(a));
  });

  test('the Wi-Fi proxy leaves a Field Protector idle', () => {
    const w = createWorld(5, {
      stage: 'stage5',
      difficulty: 'medium',
      heroes: ['young-sheng-guo', 'liang-zhen'],
    });
    const idle: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
    for (let i = 0; i < 5; i += 1) step(w, [idle, idle]);
    expect(becomeSupporter(w, 1)).toBe(true);
    for (const frames of [0, 200, 400, 4000]) {
      const i = proxyInput(w, 1, frames);
      expect(i.pressed | i.held | i.moveX | i.moveZ).toBe(0);
    }
  });
});

describe('a Remix of Stage 5 played through by the bot, without cheats', () => {
  const CAP = 60 * 60 * 180;
  const STYLES = [{ branches: true }, {}, { guardEvery: 3, attackEvery: 9, branches: true }];
  for (const heroes of [['fire'], ['mountain', 'river']])
    test(`medium, ${heroes.join(' + ')}`, () => {
      let cleared = false;
      for (const style of STYLES) {
        const w = createWorld(7, { stage: 'stage5', difficulty: 'medium', heroes, remix: true });
        for (let i = 0; i < CAP && w.run!.phase !== RunPhase.Complete; i += 1)
          step(
            w,
            heroes.map((_, s) => stage3BotInput(w, s, style)),
          );
        if (w.run!.phase !== RunPhase.Complete) continue;
        const r = stageResults(w)!;
        expect(r.capture).toBeTruthy();
        expect(r.journey!.stage5!.injured).toBe(false);
        expect(r.journey!.stage5!.supporter).toBe(-1);
        expect(STAGE5.beats[w.run!.beat]!.id).toBe('road-cutter');
        // Every hero of the run is still a fighter (nobody was moved to the side).
        heroes.forEach((h, s) => {
          expect(heroId(w, s)).toBe(h);
          expect(heroOf(w, s)!.ext?.support ?? null).toBeFalsy();
        });
        cleared = true;
        break;
      }
      expect(cleared).toBe(true);
    }, 1_800_000);
});
