import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { ARENAS } from '../src/enemies/data';
import { CORRIDORS } from '../src/mounted/pursuit';
import { escapeWindowOf } from '../src/combat/grabs';
import { WEAPONS } from '../src/combat/armory';
import { tellOf } from '../src/objectives/channels';
import { CaseState } from '../src/objectives/state';
import { STAGES, exitOpen, restoreCheckpoint, stageResults } from '../src/stage/run';
import { Aid, RunPhase, type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { stage3BotInput } from './stage3Bot';

/**
 * M31b Stage 4 *The Weight of Inheritance* (Stage 4 spec §5–§19, §24; plan
 * docs/superpowers/plans/2026-12-01-m31b-stage4-journey.md): the route as data, the
 * population and provisions, the chain of custody, the rivals who never score, the grade and
 * its caps, the Assisted aids, Truth Under Seal, checkpoint restores and determinism.
 */
const S4 = STAGES.find((s) => s.id === 'stage4')!;
const RIVALS = ['soren', 'chenyue', 'kael'];
const MAX = 60 * 60 * 40;

function world(
  heroes: string[],
  opts: { seed?: number; beat?: number; aids?: number; cheats?: number } = {},
): World {
  return createWorld(opts.seed ?? 7, {
    stage: 'stage4',
    difficulty: 'medium',
    heroes,
    beat: opts.beat ?? 0,
    ...(opts.aids ? { aids: opts.aids } : {}),
    ...(opts.cheats
      ? { cheats: { hero: heroes.map(() => opts.cheats!), session: 0, marked: false } }
      : {}),
  } as never);
}

/** Plays with the heroes kept on their feet (the route, not the bot's fighting). */
function play(
  w: World,
  branches: boolean,
  until: (x: World) => boolean = () => false,
  frames = MAX,
): number {
  const n = w.bodies.filter((b) => b.team === 'hero').length;
  let i = 0;
  for (; i < frames && w.run!.phase !== RunPhase.Complete && !until(w); i += 1) {
    for (const b of w.bodies) if (b.team === 'hero' && !b.ko) b.health = b.maxHealth;
    step(
      w,
      Array.from({ length: n }, (_, s) => stage3BotInput(w, s, { branches })),
    );
  }
  return i;
}

/** The main-route arenas (branches aside). */
const spine = () =>
  S4.beats
    .filter((b) => !b.branch && b.arena !== undefined && b.arena >= 0)
    .map((b) => ARENAS[b.arena!]!);

describe('M31b Stage 4 route', () => {
  test('fourteen beats over five acts, two branches, CP1–CP5 on the spine', () => {
    expect(S4.beats.map((b) => b.id)).toEqual([
      'seals-gate',
      'convoy-release',
      'changling-barrier',
      'travelers-shoulder',
      'shutters-down',
      'annex',
      'evacuation-corridor',
      'broken-road-ride',
      'broken-road-riders',
      'record-survives',
      'road-gives-way',
      'dividers-carts',
      'last-barrier',
      'kael',
    ]);
    expect(new Set(S4.beats.map((b) => b.segment))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(S4.beats.filter((b) => b.branch).map((b) => b.branch!.id)).toEqual([
      'no-one-left',
      'record-survives',
    ]);
    expect(S4.beats.filter((b) => b.checkpoint).map((b) => b.id)).toEqual([
      'changling-barrier',
      'shutters-down',
      'broken-road-ride',
      'dividers-carts',
      'kael',
    ]);
    for (const b of S4.beats) {
      if (b.id === 'broken-road-ride') {
        expect(b.corridor).toBe('s4-broken-road');
        continue;
      }
      expect(ARENAS[b.arena!]!.id).toBe(`s4-${b.id}`);
    }
    expect(S4.beats.filter((b) => b.withdraw).map((b) => [b.id, b.withdraw])).toEqual([
      ['travelers-shoulder', 'soren-withdraws'],
      ['evacuation-corridor', 'chen-withdraws'],
    ]);
  });

  test('registry order is append only: the Stage 4 arenas come after the M31 Lab rooms (G1)', () => {
    const ids = ARENAS.map((a) => a.id);
    const first = ids.findIndex((a) => a.startsWith('s4-'));
    const lastLab = ids.map((a) => a.startsWith('lab-m31')).lastIndexOf(true);
    expect(first).toBeGreaterThan(lastLab);
    // M32a appends the Relay Test Ride after it (corridor indices are encoded).
    const c = CORRIDORS.map((x) => x.id);
    expect(c.indexOf('s4-broken-road')).toBe(c.indexOf('broken-road-track') + 1);
    expect(c.indexOf('relay-test-ride')).toBeGreaterThan(c.indexOf('s4-broken-road'));
  });

  test('population (§10): solo 20 / 28 / 32 / 35 / 38 ordinary enemies, co-op about a third more', () => {
    const count = (d: number, coop: boolean) =>
      spine().reduce(
        (n, a) =>
          n +
          a.waves
            .flatMap((w) => w.enemies)
            .filter((e) => e.minDifficulty <= d && (coop || !e.coop) && !RIVALS.includes(e.kit))
            .length,
        0,
      );
    expect([0, 1, 2, 3, 4].map((d) => count(d, false))).toEqual([20, 28, 32, 35, 38]);
    for (const d of [0, 1, 2, 3, 4]) {
      const extra = count(d, true) - count(d, false);
      expect(extra).toBeGreaterThanOrEqual(Math.floor(count(d, false) / 4));
      expect(extra).toBeLessThanOrEqual(Math.ceil(count(d, false) / 2));
    }
    // Extreme brings the two Convoy Breakers, Ultimate the two Counter Grapplers.
    const kits = (d: number, kit: string) =>
      spine()
        .flatMap((a) => a.waves.flatMap((w) => w.enemies))
        .filter((e) => e.kit === kit && e.minDifficulty <= d && !e.coop).length;
    expect([kits(2, 'cbreaker'), kits(3, 'cbreaker')]).toEqual([0, 2]);
    expect([kits(3, 'grappler'), kits(4, 'grappler')]).toEqual([0, 2]);
  });

  test('provisions (§13.3): Medium 3 / 2 / 2; Easy +1 each; Hard, Extreme, Ultimate each one fewer; co-op +1', () => {
    const food = (d: number, coop: boolean) => {
      const out: Record<string, number> = {};
      for (const a of spine())
        for (const it of a.scenery?.items ?? [])
          if ((it.min ?? 0) <= d && (it.max ?? 9) >= d && (coop || !it.coop))
            out[it.weapon] = (out[it.weapon] ?? 0) + 1;
      return [
        out['noodle-box'] ?? 0,
        out['electrolyte-drink'] ?? 0,
        out['nut-bar'] ?? 0,
        out['convoy-lunchbox'] ?? 0,
      ];
    };
    expect(food(1, false)).toEqual([3, 2, 2, 1]);
    expect(food(0, false)).toEqual([4, 3, 3, 1]);
    expect(food(2, false)).toEqual([2, 2, 2, 1]);
    expect(food(3, false)).toEqual([2, 1, 2, 1]);
    expect(food(4, false)).toEqual([2, 1, 1, 1]);
    // Co-op: one more of each, and one lunchbox per hero before Kael.
    for (const d of [0, 1, 2, 3, 4]) {
      const [a, b, c] = food(d, false);
      expect(food(d, true)).toEqual([a! + 1, b! + 1, c! + 1, 2]);
    }
  });

  test('the second hero’s provisions appear only when two heroes play', () => {
    const solo = world(['mountain'], { beat: 13 });
    const duo = world(['mountain', 'river'], { beat: 13 });
    // The second hero joins with the first input; the lunchbox appears for them.
    step(duo, [stage3BotInput(duo, 0), stage3BotInput(duo, 1)]);
    const lunch = WEAPONS.findIndex((x) => x.id === 'convoy-lunchbox');
    const box = (w: World) => w.items.filter((i) => i.def === lunch).length;
    expect([box(solo), box(duo)]).toEqual([1, 2]);
  });
});

describe('M31b chain of custody', () => {
  test('exactly two breach channels, both the Convoy Breaker’s pry, on commit cases', () => {
    const breaches = spine().flatMap((a) =>
      (a.objectives?.channels ?? [])
        .filter((c) => !c.unit && a.objectives!.cases[c.target]!.outcome === 'originals')
        .map((c) => ({ arena: a.id, kits: c.kits, commit: a.objectives!.cases[c.target]!.commit })),
    );
    expect(breaches.map((b) => b.arena)).toEqual(['s4-travelers-shoulder', 's4-dividers-carts']);
    for (const b of breaches) {
      expect(b.kits).toEqual(['cbreaker']);
      expect(b.commit).toBe(true);
    }
    // The originals start Secure (in the heroes’ care) in every act that shows them.
    for (const a of spine())
      for (const c of a.objectives?.cases ?? [])
        if (c.outcome === 'originals') expect(c.start).toBe('collected');
  });

  test('every protected group has one bounded disruption (grace 3600, two ladder states)', () => {
    const units = S4.beats.flatMap((b) =>
      b.arena !== undefined && b.arena >= 0 ? (ARENAS[b.arena]!.objectives?.units ?? []) : [],
    );
    expect(units.map((u) => u.id)).toEqual(['archivist', 'travelers', 'annex', 'waystation']);
    for (const u of units) {
      expect(u.ladder).toBe('testimony');
      expect(u.grace).toBe(3600);
    }
  });

  test('a Disturbed commit case holds the exit until it is recovered', () => {
    const w = world(['mountain'], { beat: 3 });
    play(w, false, (x) => exitOpen(x));
    expect(exitOpen(w)).toBe(true);
    const o = w.objectives!;
    const i = o.cases.findIndex((_, k) => ARENAS[o.arena]!.objectives!.cases[k]!.commit);
    o.cases[i]!.state = CaseState.Disturbed;
    expect(exitOpen(w)).toBe(false);
    o.cases[i]!.state = CaseState.Recovered;
    expect(exitOpen(w)).toBe(true);
  });

  test('the recorder is Lost when its branch is skipped, Intact or Damaged when recovered', () => {
    const w = world(['mountain']);
    play(w, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.journey!.custody!.recorder).toBe('lost');
    expect(r.journey!.custody!.originals).toBe('documented');
    expect(r.journey!.custody!.breaches).toBe(0);
    // A Lost recorder has no cap.
    expect(r.capped ?? '').not.toMatch(/breach/);
    const b = world(['mountain', 'river'], { seed: 9 });
    play(b, true);
    expect(['intact', 'damaged']).toContain(stageResults(b)!.journey!.custody!.recorder);
  });
});

describe('M31b rivals, grade and Truth Under Seal', () => {
  test('a rival’s withdrawal is recorded and told, never scored (review 15 check 4)', () => {
    const w = world(['mountain'], { beat: 3 });
    play(w, false, (x) => x.run!.beat !== 3);
    const s = w.run!.stats;
    // Medium: an Interceptor and a Blocker in the first wave; Soren is never counted.
    expect(s.defeated + s.surrendered + s.fled).toBe(2);
    expect(w.run!.journey!.withdrawals).toEqual([3]);
  });

  test('the grade is spec §15: 40 / 25 / 25 / 10, S 90, A 75, B 60, and its custody caps', () => {
    const g = S4.grade!;
    expect(g.categories.map((c) => [c.id, c.measure, c.weight])).toEqual([
      ['custody', 'custody', 40],
      ['people', 'people', 25],
      ['control', 'control', 25],
      ['efficiency', 'efficiency', 10],
    ]);
    expect(g.ranks).toEqual([90, 75, 60]);
    expect(g.cheat).toBe('none');
    const w = world(['mountain']);
    play(w, false);
    const j = w.run!.journey!;
    for (const x of j.rescues) x.count = 0;
    const clean = stageResults(w)!;
    expect(clean.capped).toBeNull();
    // A breach (an originals case recovered) and a disruption: at most A.
    const orig = j.cases.find(
      (c) => ARENAS[S4.beats[c.beat]!.arena!]!.objectives!.cases[c.case]!.outcome === 'originals',
    )!;
    orig.disturbed = true;
    orig.state = CaseState.Recovered;
    j.rescues[0]!.count = 1;
    let r = stageResults(w)!;
    expect(r.journey!.custody!.breaches).toBe(1);
    expect(['A', 'B', 'C']).toContain(r.overall);
    if (r.points >= 90) expect(r.capped).toBe('custody.breach-and-disruption');
    // Two groups disrupted: at most B.
    j.rescues[1]!.count = 1;
    r = stageResults(w)!;
    expect(r.capped).not.toBeNull();
    expect(['B', 'C']).toContain(r.overall);
  });

  test('Truth Under Seal: the canon cards in a fixed order, only the inserts vary', () => {
    const w = world(['mountain']);
    play(w, false);
    const r = stageResults(w)!;
    expect(r.capture).toBeTruthy();
    const ids = r.epilogue.map((e) => e.split('.')[0]);
    const branch = r.branches.some((x) => x.outcome === 1) ? ['branch'] : [];
    expect(ids.filter((x, i) => ids.indexOf(x) === i)).toEqual([
      'capture',
      'originals',
      'people',
      ...branch,
      'recorder',
      'escort',
      'seals',
      'distinction',
      'xu-lian',
      'decision',
      'stage5',
    ]);
    // Each spine group appears once, in route order, with its condition.
    expect(r.epilogue.filter((e) => e.startsWith('people.')).map((e) => e.split('.')[1])).toEqual([
      'archivist',
      'travelers',
      'waystation',
    ]);
    expect(r.journey!.withdrawals).toEqual(['soren-withdraws', 'chen-withdraws']);
  });

  test('a Cheat-Assisted run is completed but receives no grade', () => {
    const w = world(['wind'], { seed: 5, cheats: Cheat.SAFEHEART });
    play(w, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    const r = stageResults(w)!;
    expect(r.cheatAssisted).toBe(true);
    expect(r.overall).toBe('-');
  });
});

describe('M31b Assisted aids (§18.2)', () => {
  test('Protection lengthens a tell by half, Grapple doubles the Grab Escape window, Road steers', () => {
    const plain = world(['mountain']);
    const aided = world(['mountain'], { aids: Aid.Protection | Aid.Road | Aid.Grapple });
    expect(tellOf(plain, 90)).toBe(90);
    expect(tellOf(aided, 90)).toBe(135);
    const h = heroOf(aided, 0)!;
    expect(escapeWindowOf(plain, heroOf(plain, 0)!, { escapeWindow: 8 })).toBe(8);
    expect(escapeWindowOf(aided, h, { escapeWindow: 8 })).toBe(16);
    expect(aided.run!.assist).toBe(true);
    expect(plain.run!.assist).toBe(false);
    expect(stageResults(aided)!.aids).toEqual(['protection', 'road', 'grapple']);
    expect(stageResults(plain)!.aids).toEqual([]);
    // The aids ride in spare bits: a run without them hashes as before.
    expect(hashWorld(world(['mountain']))).toBe(hashWorld(plain));
    expect(hashWorld(aided)).not.toBe(hashWorld(plain));
  });
});

describe('M31b checkpoints and determinism', () => {
  test('a restore of a checkpoint keeps withdrawals and recorded cases (O2, review 15 check 7)', () => {
    const w = world(['mountain']);
    play(w, false, (x) => x.run!.beat === 6);
    const j0 = JSON.parse(JSON.stringify(w.run!.journey!)) as NonNullable<typeof w.run>['journey'] &
      object;
    expect(j0.withdrawals).toEqual([3]);
    restoreCheckpoint(w);
    const j = w.run!.journey!;
    expect(j.withdrawals).toEqual(j0.withdrawals);
    expect(j.cases).toEqual(j0.cases);
    expect(j.rescues.map((r) => [r.beat, r.unit, r.count])).toEqual(
      j0.rescues.map((r) => [r.beat, r.unit, r.count]),
    );
    // The run goes on to the same canon.
    play(w, false);
    expect(w.run!.phase).toBe(RunPhase.Complete);
    expect(stageResults(w)!.journey!.withdrawals).toEqual(['soren-withdraws', 'chen-withdraws']);
  });

  test('the journey is deterministic and survives a snapshot mid-stage', () => {
    const a = world(['mountain'], { seed: 5, aids: Aid.Protection });
    const b = world(['mountain'], { seed: 5, aids: Aid.Protection });
    play(a, true, undefined, 60 * 200);
    play(b, true, undefined, 60 * 200);
    expect(a.run!.beat).toBeGreaterThan(2);
    expect(hashWorld(a)).toBe(hashWorld(b));
    const c = restoreWorld(snapshotWorld(a));
    expect(hashWorld(c)).toBe(hashWorld(a));
    for (let i = 0; i < 600; i += 1) {
      step(a, [stage3BotInput(a, 0, { branches: true })]);
      step(c, [stage3BotInput(c, 0, { branches: true })]);
    }
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});
