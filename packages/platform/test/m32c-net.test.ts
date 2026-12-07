import { describe, expect, it } from 'vitest';
import { hashWorld } from '@ffp/sim';
import { COUNTDOWN_MS, COURTESY_MS } from '../src/index';

const IDLE = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
import { pair, play, run, settle } from './netHarness';

/**
 * M32c Historical Role Reassignment (Stage 5 §19.2, protocol 4) in the rollback session: the
 * present player takes the absent partner's hero at its next safe moment; their own hero
 * rests (support inactive); it is logged; the hand-back ends it and both worlds agree again.
 */
describe('M32c Historical Role Reassignment', () => {
  it('the host drives the absent guest hero, then hands it back', () => {
    const { net, host, guest } = pair(0);
    run(net, [host, guest], 2000);
    guest.s.requestHold('focus', net.now);
    run(net, [host, guest], COURTESY_MS + 500, { skip: new Set([guest]) });
    run(net, [host, guest], COUNTDOWN_MS + 1000, { skip: new Set([guest]) });
    expect(host.s.partnerAbsent).toBe(true);
    // Only the game with authority can take the place, only with the partner away.
    expect(guest.s.requestReassign()).toBe(false);
    expect(host.s.requestReassign()).toBe(true);
    run(net, [host, guest], 2000, { skip: new Set([guest]) });
    expect(host.s.reassigning).toBe(true);
    expect(host.s.reassignFrames()).toBeGreaterThan(0);
    const from = host.s.log.find((e) => e.ev === 'reassign')!.frame;
    for (const [f, inputs] of host.used) {
      if (f < from) continue;
      expect(inputs[1]).toEqual(play(0, f)); // the host's own input drives the guest's hero
      expect(inputs[0]).toEqual(IDLE); // and the host's hero rests
    }
    guest.s.confirmReady(net.now);
    run(net, [host, guest], 3000);
    expect(host.s.reassigning).toBe(false);
    expect(host.s.log.some((e) => e.ev === 'reassign-end')).toBe(true);
    expect(guest.s.phase).toBe('run');
    run(net, [host, guest], 3000);
    settle(net, host, guest);
    expect(hashWorld(host.world)).toBe(hashWorld(guest.world));
    const f = host.world.frame - 5;
    expect(host.used.get(f)![1]).toEqual(play(1, f));
    expect(host.used.get(f)![0]).toEqual(play(0, f));
  });
});
