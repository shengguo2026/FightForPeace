import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { Asset } from '../src/shared/m33state';
import { assetCommitted, assetInterrupted } from '../src/shared/m33';
import { STAGES, stageResults } from '../src/stage/run';
import { RunPhase, type World } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { reedwaterBotInput } from './reedwaterBot';

/**
 * M33b bot runs of the whole of *No Escape at Reedwater* (plan, Tests). The stage bot does
 * not learn to beat the Toll Enforcers' crate shields from the front, so it plays with the
 * SAFEHEART and SOFTERBLOWS cheats: the runs prove the route, every custody, zone, asset,
 * branch, checkpoint and the results end to end, not the balance (Guo's manual runs measure
 * that, as for Stage 4 and Stage 5 at Hard and above). A run passes when the mission is
 * Complete within an hour of game time with all four custody records.
 */
const RW = STAGES.find((s) => s.id === 'reedwater')!;
const CAP = 60 * 60 * 60;
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

type Force = 'used' | 'disabled' | null;

/** Forces the relay and the winch as their beats open (the motorbike is the bot's own). */
function force(w: World, how: Force, done: Set<number>): void {
  if (!how || !w.m33 || !w.run) return;
  const beat = RW.beats[w.run.beat]?.id;
  const asset =
    beat === 'warehouse-approach' ? Asset.Relay : beat === 'crane-yard-entry' ? Asset.Winch : -1;
  if (asset < 0 || done.has(asset)) return;
  done.add(asset);
  if (how === 'used') assetCommitted(w, asset);
  else assetInterrupted(w, asset);
}

function run(difficulty: string, heroes: string[], how: Force = null) {
  const w = createWorld(7, {
    stage: 'reedwater',
    difficulty,
    heroes,
    cheats: { hero: heroes.map(() => SAFE), session: 0 },
  });
  const done = new Set<number>();
  for (let i = 0; i < CAP && w.run!.phase !== RunPhase.Complete; i += 1) {
    force(w, how, done);
    step(
      w,
      heroes.map((_, s) => reedwaterBotInput(w, s, { branches: true, card: s })),
    );
  }
  expect(w.run!.phase).toBe(RunPhase.Complete);
  const r = stageResults(w)!;
  expect(r.cheatAssisted).toBe(true);
  expect(RW.beats[w.run!.beat]!.id).toBe('ferry-deck');
  const l = r.journey!.reedwater!;
  expect([...l.custody].sort()).toEqual(['bikecpt', 'cassian', 'relaylt', 'winchlt']);
  expect(l.zones.every((z) => z.cleared)).toBe(true);
  return { w, r, l };
}

describe('No Escape at Reedwater from the market to the ferry deck (bot, safety cheats)', () => {
  const lineups = [['mountain'], ['river'], ['wind'], ['fire'], ['lin-lan'], ['lin-lan', 'river']];
  for (const difficulty of ['medium', 'ultimate'])
    for (const heroes of lineups)
      test(`${difficulty}, ${heroes.join(' + ')}`, () => {
        const { l } = run(difficulty, heroes);
        expect(l.assets.every((a) => a.state !== 'active')).toBe(true);
      }, 1_800_000);

  test('medium, every forced asset Used: the consequences are consumed once', () => {
    const { l } = run('medium', ['mountain'], 'used');
    expect(l.assets[0]!.state).toBe('consumed');
    expect(l.assets[1]!.state).toBe('consumed');
    expect(l.used).toBeGreaterThanOrEqual(2);
  }, 1_800_000);

  test('medium, every forced asset Disabled', () => {
    const { l } = run('medium', ['fire'], 'disabled');
    expect(l.assets[0]!.state).toBe('disabled');
    expect(l.assets[1]!.state).toBe('disabled');
  }, 1_800_000);
});
