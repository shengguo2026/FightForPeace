import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  type FrameInput,
  type World,
  STAGES,
  cheatRegistryHash,
  hashWorld,
  rulesHash,
} from '@ffp/sim';
import { describe, expect, it } from 'vitest';
import {
  NET_PROTOCOL,
  ROLLBACK_WINDOW,
  checkCompat,
  contentHash,
  type Compat,
  type StartInfo,
} from '../../packages/platform/src/index';
import { medicineBotInput } from '../../packages/sim/test/medicineBot';
import { reedwaterBotInput } from '../../packages/sim/test/reedwaterBot';
import { stage3BotInput } from '../../packages/sim/test/stage3Bot';
import { type Game, START, pair, replay, run, settle } from '../../packages/platform/test/netHarness';

/**
 * M35c Wi-Fi readiness between two 0.35.2 builds (plan decision 4) for Stage 5 and each
 * Curated Mission on the Hub: two copies built from the same commit agree on every
 * compatibility value (the host lets the guest in), and over the real rollback session on a
 * jittery link with an uneven guest clock both games play the opening of each content with
 * its bot and end on the same world, which is also the offline world.
 */
const VERSION = (
  JSON.parse(readFileSync(resolve(__dirname, '../../package.json'), 'utf8')) as {
    version: string;
  }
).version;

/** What a 0.35.2 build announces in its hello (as apps/game/src/net/netplay.ts builds it). */
function build(): Compat {
  return {
    game: VERSION,
    protocol: NET_PROTOCOL,
    rules: rulesHash(),
    content: contentHash(),
    cheats: cheatRegistryHash(),
  };
}

type Bot = (w: World, slot: number) => FrameInput;
const CONTENT: [label: string, start: Partial<StartInfo>, bot: Bot][] = [
  [
    'Stage 5 (young Sheng Guo and Liang Zhen)',
    { stage: 'stage5', heroes: ['young-sheng-guo', 'liang-zhen'] },
    (w, s) => stage3BotInput(w, s),
  ],
  [
    'Storm over Qinglan',
    { stage: 'storm', mission: 'curated.storm-over-qinglan', heroes: ['mountain', 'river'] },
    (w, s) => stage3BotInput(w, s),
  ],
  [
    'No Escape at Reedwater (with Lin Lan)',
    { stage: 'reedwater', mission: 'curated.no-escape-at-reedwater', heroes: ['river', 'lin-lan'] },
    (w, s) => reedwaterBotInput(w, s, { card: s }),
  ],
  [
    'The Medicine Road (with Lin Lan)',
    { stage: 'medicineroad', mission: 'curated.medicine-road', heroes: ['fire', 'lin-lan'] },
    (w, s) => medicineBotInput(w, s),
  ],
];

describe('M35c Wi-Fi readiness between two 0.35.2 builds', () => {
  it('two copies of this build are compatible; another game version is refused', () => {
    // Pinned to 0.35.2 at Release 2; later builds keep the same rule.
    expect(VERSION).toMatch(/^0\.\d+\.\d+$/);
    expect(checkCompat(build(), build())).toBeNull();
    expect(checkCompat(build(), { ...build(), game: '0.35.1' })).toBe('game');
    expect(checkCompat(build(), { ...build(), content: build().content + 1 })).toBe('content');
  });

  for (const [label, start, bot] of CONTENT)
    it(`${label}: both games end on the offline world`, () => {
      const info = {
        ...START,
        seed: 35,
        difficulty: 'medium',
        loadouts: [[], []],
        facing: ['manual', 'manual'],
        session: `m35c-${start.stage}`,
        ...start,
      } as StartInfo;
      const games: Game[] = [];
      const { net, host, guest } = pair(0, info, (slot) => bot(games[slot]!.world, slot));
      games.push(host, guest);
      run(net, [host, guest], 40_000, { uneven: true });
      settle(net, host, guest);
      expect(host.s.phase).toBe('run');
      expect(host.world.frame).toBeGreaterThan(2000);
      expect(STAGES[host.world.run!.stage]!.id).toBe(start.stage);
      expect(hashWorld(guest.world)).toBe(hashWorld(host.world));
      expect(replay(host, host.world.frame)).toBe(hashWorld(host.world));
      expect(host.s.stats.maxRollback).toBeLessThanOrEqual(ROLLBACK_WINDOW + 2);
      expect(host.s.stats.resyncs).toBe(0);
      expect(guest.s.stats.resyncs).toBe(0);
    }, 180_000);
});
