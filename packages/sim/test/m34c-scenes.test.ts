import { fx } from '../src/math/fixed';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { ARENAS } from '../src/enemies/data';
import { botInput } from './arenaBot';

/**
 * Every M34c Lab room (the six role trials, the gang against the convoy systems, Luo Jian's
 * phases and his two-room fight, the whole road gang) runs headless with the test bot, solo and
 * co-op, at Medium and Ultimate, in each hold form, without an exception and
 * deterministically.
 */
const ALL = ARENAS.filter((a) => a.id.startsWith('lab-m34-')).map((a) => a.id);
/** The M34b rooms come first; the M34c rooms follow the pantry. */
const ROOMS = ALL.slice(ALL.indexOf('lab-m34-pantry') + 1);

test('every M34c room is in the Lab', () => {
  expect(ROOMS.length).toBe(17);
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
  },
);

test('nobody can stand behind the clinic truck in any convoy room', () => {
  // Guo 2026-12-21: the fight went on out of sight behind the truck.
  const rooms = ARENAS.filter((a) => a.convoy);
  expect(rooms.length).toBeGreaterThanOrEqual(12);
  for (const a of rooms) {
    const w = createWorld(5, { arena: a.id, heroes: ['mountain'], difficulty: 'ultimate' });
    for (let i = 0; i < 400; i += 1) {
      const h = heroOf(w, 0)!;
      h.health = Math.max(h.health, 500);
      step(w, [{ moveX: 0, moveZ: -1, pressed: 0, held: 0, dirPressed: 0 }]);
      for (const f of w.bodies)
        expect(f.z, `${a.id} body ${f.id} frame ${i}`).toBeGreaterThan(w.m34!.truck!.z);
    }
    // Every hold and every channel of the room can still be reached from the floor.
    for (const h of a.holds ?? [])
      for (const z of [h.z, h.fallback?.z ?? h.z])
        expect(fx(z), `${a.id} ${h.id}`).toBeGreaterThanOrEqual(w.bounds.minZ - fx(50));
  }
});
