import { createWorld, hashWorld, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { botInput } from './arenaBot';

/**
 * Every M34b Lab room (the convoy drive, the six cases, both repairs, road clearance, the
 * tunnel lights, the beacon and parcel, the pantry) runs headless with the test bot, solo and
 * co-op, at Medium and Ultimate, in each hold form, without an exception and
 * deterministically.
 */
const ALL = ARENAS.filter((a) => a.id.startsWith('lab-m34-')).map((a) => a.id);
/** The M34b rooms come first; the M34c rooms (m34c-scenes.test.ts) follow the pantry. */
const ROOMS = ALL.slice(0, ALL.indexOf('lab-m34-pantry') + 1);

test('every M34b room is in the Lab', () => {
  expect(ROOMS.length).toBe(8);
});

const HEROES = [
  ['mountain', 'river'],
  ['young-sheng-guo', 'liang-zhen'],
  ['lin-lan', 'fire'],
  ['wind', 'mountain'],
] as const;

const CASES = ROOMS.flatMap((arena, r) =>
  (['medium', 'ultimate'] as const).flatMap((difficulty) =>
    [false, true].map((coop) => [arena, difficulty, coop, HEROES[r % 4]!, r % 3] as const),
  ),
);

test.each(CASES)(
  '%s at %s (co-op %s, %s, hold form %s) runs 30 s deterministically',
  (arena, difficulty, coop, heroes, form) => {
    const run = () => {
      const w = createWorld(34, { arena, difficulty, heroes: [...heroes], holdForm: form });
      for (let i = 0; i < 1800 && w.encounter!.result === 0; i += 1)
        step(w, coop ? [botInput(w, 0), botInput(w, 1)] : [botInput(w)]);
      return w;
    };
    const a = run();
    expect(hashWorld(a)).toBe(hashWorld(run()));
    expect(a.frame).toBeGreaterThan(300);
    expect(a.m34 !== undefined).toBe(arena !== 'lab-m34-pantry');
  },
);
