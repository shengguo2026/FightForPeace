import { createWorld, hashWorld, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { CORRIDORS, setupPursuit } from '../src/mounted/pursuit';
import { botInput } from './arenaBot';

/**
 * Every M32a Lab room (the six raider roles, the two defenders, the tool set, torches and
 * buckets, the wagon passage, the Broken Wagon, Field Protector Support and every Rovan
 * room) runs headless with the test bot, solo and co-op, at Medium and Ultimate, with Sheng,
 * Liang and a modern hero, without an exception and deterministically. The Relay Test Ride
 * runs solo and co-op.
 */
const ROOMS = ARENAS.filter((a) => a.id.startsWith('lab-m32-')).map((a) => a.id);

test('every M32a room is in the Lab', () => {
  expect(ROOMS.length).toBe(18);
});

const HEROES = [
  ['young-sheng-guo', 'liang-zhen'],
  ['liang-zhen', 'young-sheng-guo'],
  ['river', 'young-sheng-guo'],
] as const;

const CASES = ROOMS.flatMap((arena, r) =>
  (['medium', 'ultimate'] as const).flatMap((difficulty) =>
    [false, true].map((coop) => [arena, difficulty, coop, HEROES[r % 3]!] as const),
  ),
);

test.each(CASES)(
  '%s at %s (co-op %s, %s) runs 30 s deterministically',
  (arena, difficulty, coop, heroes) => {
    const run = () => {
      const w = createWorld(32, { arena, difficulty, heroes: [...heroes] });
      for (let i = 0; i < 1800 && w.encounter!.result === 0; i += 1)
        step(w, coop ? [botInput(w, 0), botInput(w, 1)] : [botInput(w)]);
      return w;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    expect(a.frame).toBeGreaterThan(300);
  },
);

test.each([false, true])('the Relay Test Ride runs (co-op %s)', (coop) => {
  const w = createWorld(4, { difficulty: 'medium', heroes: ['young-sheng-guo', 'liang-zhen'] });
  setupPursuit(
    w,
    CORRIDORS.findIndex((c) => c.id === 'relay-test-ride'),
    1,
  );
  const ride = { moveX: 1 as const, moveZ: 0 as const, pressed: 0, held: 0, dirPressed: 0 };
  for (let i = 0; i < 6000 && w.pursuit!.phase === 0; i += 1) step(w, coop ? [ride, ride] : [ride]);
  expect(w.pursuit!.phase).not.toBe(0);
  if (coop) expect(w.pursuit!.riders.length).toBe(2);
});
