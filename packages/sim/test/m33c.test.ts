import { describe, expect, test } from 'vitest';
import {
  GuestState,
  HEROES,
  guestState,
  heroOffered,
  type GuestFacts,
  type OfferMode,
} from '../src/combat/roster';
import { MOUNTED, mountedKit, RiderState } from '../src/mounted/pursuit';
import { STAGES } from '../src/stage/run';
import { restoreWorld, snapshotWorld } from '../src/net/snapshot';
import { type World } from '../src/world/types';
import { createWorld, hashWorld, heroOf, step } from '../src/world/world';
import { stage3BotInput } from './stage3Bot';

/**
 * M33c (plan docs/superpowers/plans/2026-12-11-m33c-lin-lan-everywhere-media.md): Lin Lan's
 * mounted kit, `heroOffered` for the four §6.2 states in every mode, and a deterministic
 * *Storm over Qinglan* (Stage 3) ride and Stage 5 Remix with Lin. No rule changes: the
 * golden replays keep their hashes.
 */
const LIN = HEROES.findIndex((h) => h.id === 'lin-lan');
const LIN_DEF = HEROES[LIN]!;
const MODES: OfferMode[] = [
  'lab',
  'package',
  'story',
  'challenge',
  'academy',
  'curated',
  'remix',
  'random',
  'wifi',
  'ordinary',
];

describe('Lin’s mounted kit', () => {
  test('six actions of her own, one per slot', () => {
    expect(LIN).toBeGreaterThan(0);
    expect(MOUNTED.heroes[LIN]).toBeDefined();
    const kit = mountedKit(LIN);
    expect(kit.map((a) => a.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(new Set(kit.map((a) => a.id)).size).toBe(6);
    expect(kit[0]!.id).not.toBe(mountedKit(0)[0]!.id);
  });
});

describe('heroOffered for every §6.2 state and mode', () => {
  const states: [string, GuestFacts, number][] = [
    ['unavailable', {}, GuestState.Unavailable],
    ['guest available', { installed: ['reedwater'] }, GuestState.GuestAvailable],
    [
      'unlocked, installed',
      { installed: ['reedwater'], unlocked: ['lin-lan'] },
      GuestState.UnlockedAssetsInstalled,
    ],
    ['unlocked, not installed', { unlocked: ['lin-lan'] }, GuestState.UnlockedAssetsNotInstalled],
  ];
  for (const [name, facts, state] of states)
    test(name, () => {
      expect(guestState(LIN_DEF, facts)).toBe(state);
      for (const mode of MODES) {
        const got = heroOffered(LIN_DEF, mode, { ...facts, package: 'reedwater' });
        const want =
          mode === 'lab'
            ? true
            : mode === 'story' || mode === 'challenge'
              ? false
              : mode === 'package'
                ? state !== GuestState.Unavailable
                : state === GuestState.UnlockedAssetsInstalled;
        expect(got, `${name}, ${mode}`).toBe(want);
      }
      // Another package never offers her.
      expect(heroOffered(LIN_DEF, 'package', { ...facts, package: 'stage3' })).toBe(false);
    });
});

/** Plays until the first Guided Pursuit Corridor is riding with every hero mounted. */
function rideOn(w: World, n: number, frames: number): void {
  for (let i = 0; i < frames; i += 1)
    step(
      w,
      Array.from({ length: n }, (_, s) => stage3BotInput(w, s, { branches: true })),
    );
}

describe('Storm over Qinglan with Lin (Curated Mission rules: Stage 3 as a Remix)', () => {
  const S3 = STAGES.find((s) => s.id === 'stage3')!;
  const RIDE = S3.beats.findIndex((b) => b.id === 'switchback-ride');
  const make = () =>
    createWorld(11, {
      stage: 'stage3',
      difficulty: 'medium',
      heroes: ['lin-lan', 'liang-zhen'],
      remix: true,
      beat: RIDE,
    });

  test('Lin rides her own bike with her own kit, deterministically, across a snapshot', () => {
    expect(RIDE).toBeGreaterThanOrEqual(0);
    const a = make();
    expect(HEROES[a.playerHero[0]!]!.id).toBe('lin-lan');
    rideOn(a, 2, 600);
    expect(a.pursuit).not.toBeNull();
    const r = a.pursuit!.riders.find((q) => q.slot === 0);
    expect(r).toBeDefined();
    expect(r!.state).not.toBe(RiderState.Out);
    expect(heroOf(a, 0)).toBeDefined();
    const snap = snapshotWorld(a);
    rideOn(a, 2, 900);
    const b = make();
    rideOn(b, 2, 1500);
    expect(hashWorld(b)).toBe(hashWorld(a));
    const c = restoreWorld(snap);
    rideOn(c, 2, 900);
    expect(hashWorld(c)).toBe(hashWorld(a));
  });
});

describe('a Stage 5 Remix with Lin', () => {
  test('keeps Lin and is deterministic', () => {
    const make = () =>
      createWorld(5, { stage: 'stage5', difficulty: 'medium', heroes: ['lin-lan'], remix: true });
    const a = make();
    const b = make();
    expect(HEROES[a.playerHero[0]!]!.id).toBe('lin-lan');
    rideOn(a, 1, 1200);
    rideOn(b, 1, 1200);
    expect(hashWorld(a)).toBe(hashWorld(b));
    expect(HEROES[a.playerHero[0]!]!.id).toBe('lin-lan');
  });
});
