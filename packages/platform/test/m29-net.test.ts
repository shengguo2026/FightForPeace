import { STAGES, hashWorld, type World } from '@ffp/sim';
import { describe, expect, it } from 'vitest';
import {
  ABSENT_MS,
  COUNTDOWN_MS,
  COURTESY_MS,
  MIGRATE_MS,
  ROLLBACK_WINDOW,
  type StartInfo,
} from '../src/index';
import { stage3BotInput } from '../../sim/test/stage3Bot';
import { type Game, START, pair, replay, run, settle } from './netHarness';

/**
 * M29 Wi-Fi coverage for Stage 3 (spec §19: "All six unique hero pairs complete Medium in
 * … local-Wi-Fi co-op"; "Local-Wi-Fi readiness, rollback, authoritative correction,
 * reconnect, content-version mismatch, and host recovery pass in mounted, rescue, boss, and
 * evidence states"). As M23: two games run the real rollback session over a simulated link
 * with latency, jitter and an uneven guest clock; the players are the Stage 3 bot. Each
 * pair rides the switchback into the first arenas; recovery runs in the horse corridor,
 * the basin rescue, the research record and Garran's terrace. Version mismatches are the
 * M15 tests (net.test.ts), unchanged for Stage 3.
 */
const S3 = STAGES.find((s) => s.id === 'stage3')!;
const BEAT = (id: string) => S3.beats.findIndex((b) => b.id === id);
const PAIRS = [
  ['mountain', 'river'],
  ['mountain', 'wind'],
  ['mountain', 'fire'],
  ['river', 'wind'],
  ['river', 'fire'],
  ['wind', 'fire'],
];

function stage3(heroes: string[], seed = 29, beat?: number): StartInfo {
  return {
    ...START,
    seed,
    stage: 'stage3',
    heroes,
    session: `m29-${heroes.join('-')}`,
    ...(beat !== undefined ? { beat } : {}),
  } as StartInfo;
}

function botPair(heroes: string[], seed?: number, beat?: number) {
  const games: Game[] = [];
  const p = pair(0, stage3(heroes, seed, beat), (slot) => stage3BotInput(games[slot]!.world, slot));
  games.push(p.host, p.guest);
  return p;
}

/** Nothing exists twice: bodies, items, rescues and case records. */
function noDuplicates(w: World): void {
  const ids = w.bodies.map((b) => b.id);
  expect(new Set(ids).size).toBe(ids.length);
  const items = w.items.map((i) => i.id);
  expect(new Set(items).size).toBe(items.length);
  const j = w.run!.journey!;
  const rescues = j.rescues.map((r) => `${r.beat}/${r.unit}`);
  expect(new Set(rescues).size).toBe(rescues.length);
  const cases = j.cases.map((c) => `${c.beat}/${c.case}`);
  expect(new Set(cases).size).toBe(cases.length);
  expect(w.bodies.filter((b) => b.team === 'hero')).toHaveLength(2);
}

describe('Stage 3 over Wi-Fi: every pair', () => {
  for (const heroes of PAIRS)
    it(`${heroes.join(' + ')}: both games end on the offline world`, () => {
      const { net, host, guest } = botPair(heroes);
      run(net, [host, guest], 60_000, { uneven: true });
      settle(net, host, guest);
      expect(host.world.frame).toBeGreaterThan(3000);
      expect(host.world.run!.beat).toBeGreaterThan(0); // past the switchback, into the arenas
      expect(hashWorld(guest.world)).toBe(hashWorld(host.world));
      expect(replay(host, host.world.frame)).toBe(hashWorld(host.world));
      expect(host.s.stats.maxRollback).toBeLessThanOrEqual(ROLLBACK_WINDOW + 2);
      expect(host.s.stats.resyncs).toBe(0);
      expect(guest.s.stats.resyncs).toBe(0);
    }, 120_000);
});

const STATES: [string, string][] = [
  ['mounted', 'ridge-ride'],
  ['rescue', 'two-voices'],
  ['evidence', 'mist-beds'],
  ['boss', 'terrace'],
];

describe('Stage 3 over Wi-Fi: recovery in mounted, rescue, evidence and boss states', () => {
  for (const [state, id] of STATES) {
    it(`${state} (${id}): the guest drops out and rejoins; nothing is duplicated`, () => {
      const { net, host, guest } = botPair(['mountain', 'fire'], 31, BEAT(id));
      run(net, [host, guest], 15_000);
      guest.s.requestHold('focus', net.now);
      run(net, [host, guest], COURTESY_MS + COUNTDOWN_MS + 4000, { skip: new Set([guest]) });
      expect(host.s.partnerAbsent).toBe(true);
      guest.s.confirmReady(net.now);
      run(net, [host, guest], 5000);
      expect(guest.s.phase).toBe('run');
      expect(host.s.partnerAbsent).toBe(false);
      run(net, [host, guest], 3000);
      settle(net, host, guest);
      expect(hashWorld(guest.world)).toBe(hashWorld(host.world));
      noDuplicates(host.world);
    }, 120_000);

    it(`${state} (${id}): a pulled cable, the guest takes over, the host gets authority back`, () => {
      const { net, host, guest } = botPair(['river', 'wind'], 37, BEAT(id));
      run(net, [host, guest], 12_000);
      net.silent = true;
      net.drop();
      run(net, [host, guest], ABSENT_MS + MIGRATE_MS + 2000);
      expect(guest.s.authority).toBe(true);
      net.silent = false;
      host.s.linkRestored(net.now);
      guest.s.linkRestored(net.now);
      host.s.partnerReturning(net.now);
      run(net, [host, guest], 6000);
      expect(host.s.authority).toBe(true);
      expect(guest.s.authority).toBe(false);
      run(net, [host, guest], 3000);
      settle(net, host, guest);
      expect(hashWorld(guest.world)).toBe(hashWorld(host.world));
      noDuplicates(host.world);
    }, 120_000);
  }

  it('a long session on a jittery link stays in step through the corridor and arenas', () => {
    const { net, host, guest } = botPair(['wind', 'fire'], 7);
    net.latency = 60;
    net.jitter = 70;
    run(net, [host, guest], 150_000, { uneven: true });
    settle(net, host, guest);
    expect(host.world.frame).toBeGreaterThan(7000);
    expect(hashWorld(guest.world)).toBe(hashWorld(host.world));
    expect(replay(host, host.world.frame)).toBe(hashWorld(host.world));
    expect(host.s.stats.resyncs + guest.s.stats.resyncs).toBe(0);
  }, 300_000);
});
