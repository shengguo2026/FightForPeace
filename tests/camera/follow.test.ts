import { describe, expect, it } from 'vitest';
import {
  CAMERA_MAX_STEP,
  RIDE_MAX_STEP,
  followCamera,
  followRide,
} from '../../apps/game/src/scenes/cameraFollow';

describe('arena camera follow', () => {
  it('pans calmly when the view jumps (a co-op hero goes down)', () => {
    // Two heroes 1600 px apart, then one is knocked out: the view centre jumps 800 px.
    let x = 1000;
    const target = 1800;
    const steps: number[] = [];
    for (let f = 0; f < 240 && x !== target; f++) {
      const next = followCamera(x, target);
      steps.push(next - x);
      x = next;
    }
    expect(x).toBe(target);
    expect(Math.max(...steps)).toBeLessThanOrEqual(CAMERA_MAX_STEP);
    // At least about three quarters of a second, never the old quarter second.
    expect(steps.length).toBeGreaterThanOrEqual(45);
    expect(steps.length).toBeLessThanOrEqual(90);
  });

  it('keeps up with a hero running or dashing', () => {
    for (const speed of [6, 14]) {
      let x = 0;
      let target = 0;
      let lag = 0;
      for (let f = 0; f < 120; f++) {
        target += speed;
        x = followCamera(x, target);
        lag = Math.max(lag, target - x);
      }
      // The lag settles at a few hero widths and does not grow.
      expect(lag).toBeLessThan(speed * 5 + 1);
    }
  });

  it('settles exactly on the target', () => {
    expect(followCamera(100, 101)).toBe(101);
    expect(followCamera(500, 500)).toBe(500);
  });
});

describe('ride camera follow', () => {
  it('follows ordinary riding exactly', () => {
    let x = 0;
    for (let f = 1; f <= 100; f++) {
      x = followRide(x, f * 12, 1920);
      expect(x).toBe(f * 12);
    }
  });

  it('pans when a co-op rider leaves the road, and jumps for a new ride', () => {
    expect(followRide(1000, 1500, 1920)).toBe(1000 + RIDE_MAX_STEP);
    expect(followRide(9000, 200, 1920)).toBe(200);
    expect(followRide(0, 5000, 1920)).toBe(5000);
  });
});
