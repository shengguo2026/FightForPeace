/**
 * M36d sweep (plan Tests): the four village heroes and the six pairs defeat and capture Hollis
 * Brandt in the whole-fight room on Medium with the arena bot (the custody steps from the
 * Reedwater bot), through all three phases, the reveal and the extraction attempt; the same
 * run twice is the same world.
 */
import { describe, expect, test } from 'vitest';
import type { FrameInput, World } from '../src/world/types';
import { createWorld, hashWorld, step } from '../src/world/world';
import { CustodyState, custodyRecord } from '../src/shared/m33state';
import { botInput } from './arenaBot';
import { reedwaterBotInput } from './reedwaterBot';

const HEROES = ['mountain', 'river', 'wind', 'fire'];
const PAIRS = HEROES.flatMap((a, i) => HEROES.slice(i + 1).map((b) => [a, b]));

/** Custody first (restrain a Controlled Incapacitation), otherwise the plain arena bot. */
function brandtBot(w: World, slot: number): FrameInput {
  const r = reedwaterBotInput(w, slot);
  return r.moveX || r.moveZ || r.pressed || r.held ? r : botInput(w, slot);
}

function fight(heroes: string[]): { w: World; frames: number } {
  const w = createWorld(343, { arena: 'lab-m36-brandt', difficulty: 'medium', heroes });
  for (let i = 0; i < 60 * 60 * 8 && w.encounter!.result === 0; i += 1)
    step(
      w,
      heroes.map((_, s) => brandtBot(w, s)),
    );
  return { w, frames: w.frame };
}

describe('M36d sweep: Brandt on Medium', () => {
  test.each([...HEROES.map((h) => [h]), ...PAIRS])('%s %s: defeated and captured', (...heroes) => {
    const team = heroes.filter((h): h is string => typeof h === 'string');
    const { w } = fight(team);
    const b = w.encounter!.boss!;
    expect(w.encounter!.result).toBe(1);
    expect(b.phase).toBe(2);
    expect(b.brandt!.reveal).toBeGreaterThanOrEqual(0);
    expect(custodyRecord(w, b.id)?.state).toBe(CustodyState.HandedOff);
  });

  test('deterministic: the same fight twice is the same world', () => {
    const a = fight(['wind']);
    const b = fight(['wind']);
    expect(a.frames).toBe(b.frames);
    expect(hashWorld(a.w)).toBe(hashWorld(b.w));
  });
});
