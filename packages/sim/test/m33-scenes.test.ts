import { createWorld, hashWorld, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { botInput } from './arenaBot';

/**
 * Every M33a Lab room (Lin Lan's warden kit, the Custody Arsenal, live custody, the six band
 * roles, the relay and winch rooms with their second rooms, the market zone, the three
 * lieutenants, the crane yard and every Cassian Rook room) runs headless with the test bot,
 * solo and co-op, at Medium and Ultimate, with Lin Lan and a founder, without an exception
 * and deterministically.
 */
const ROOMS = ARENAS.filter((a) => a.id.startsWith('lab-m33-')).map((a) => a.id);

test('every M33a room is in the Lab', () => {
  expect(ROOMS.length).toBe(24);
});

const HEROES = [
  ['lin-lan', 'mountain'],
  ['fire', 'lin-lan'],
] as const;

const CASES = ROOMS.flatMap((arena, r) =>
  (['medium', 'ultimate'] as const).flatMap((difficulty) =>
    [false, true].map((coop) => [arena, difficulty, coop, HEROES[r % 2]!] as const),
  ),
);

test.each(CASES)(
  '%s at %s (co-op %s, %s) runs 30 s deterministically',
  (arena, difficulty, coop, heroes) => {
    const run = () => {
      const w = createWorld(33, { arena, difficulty, heroes: [...heroes] });
      for (let i = 0; i < 1800 && w.encounter!.result === 0; i += 1)
        step(w, coop ? [botInput(w, 0), botInput(w, 1)] : [botInput(w)]);
      return w;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    expect(a.frame).toBeGreaterThan(300);
  },
);
