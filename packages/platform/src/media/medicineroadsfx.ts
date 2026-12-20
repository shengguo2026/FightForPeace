/**
 * M34a *The Medicine Road* sound effects made in code (lesson J1; spec §21.1, §32.5 MR-20).
 * The palette is the working mountain convoy: the clinic truck (engine idle, drive and brake,
 * never a crash), the hero and Harrier bikes, the medical cases (latch, seal check,
 * displacement and recovery chimes, secure lock), the two repairs, road barriers, the sling,
 * the tow chain, the gang whistle, the tunnel lights and the beacon, and Luo Jian (mounted
 * pass, baton, disarm, Combo Breaker, restraint strap). The warnings for a case, a repair, a
 * barrier, the sling and the boss each have their own interval and timbre, so none is mistaken
 * for another or for a music transient (§21.1). One Lab group, "Medicine Road". The four
 * ambience beds (forest wind, tunnel hum, viaduct wind, clinic yard) are the coded beds
 * `amb.medicine-road.*` of the game's ambience synth.
 */
import {
  A4,
  D5,
  F4,
  G4,
  R,
  type Recipe,
  beepPair,
  bodyFall,
  cloth,
  grit,
  iron,
  leather,
  ropeZip,
  whistle,
  wood,
} from './sfxKit.ts';

const G = 'medicineroad' as const;

export const MEDICINE_ROAD_RECIPES: readonly Recipe[] = [
  // ---- The clinic truck (no crash sounds) -------------------------------------------------
  R('sfx.mr.truck-idle', G, 'ambience', 1600, 'The clinic truck idles', (s) => {
    s.tone({
      dur: 1.55,
      f0: 38,
      wave: 'saw',
      gain: 0.22,
      attack: 0.15,
      release: 0.3,
      vib: 0.03,
      vibRate: 11,
    });
    s.tone({
      dur: 1.55,
      f0: 76,
      wave: 'tri',
      gain: 0.12,
      attack: 0.15,
      release: 0.3,
      vib: 0.03,
      vibRate: 11,
    });
    s.noise({ dur: 1.55, c0: 220, q: 1.2, gain: 0.15, attack: 0.15, release: 0.3 });
  }),
  R('sfx.mr.truck-drive', G, 'debris', 1500, 'The clinic truck pulls away and drives', (s) => {
    s.tone({ dur: 1.45, f0: 42, f1: 78, wave: 'saw', gain: 0.25, attack: 0.1, release: 0.35 });
    s.tone({ dur: 1.45, f0: 84, f1: 150, wave: 'tri', gain: 0.12, attack: 0.1, release: 0.35 });
    s.noise({ dur: 1.45, c0: 250, c1: 600, q: 1.1, gain: 0.18, attack: 0.1, release: 0.35 });
    grit(s, 0.1, 1.2, 0.1, 300);
  }),
  R('sfx.mr.truck-brake', G, 'debris', 1100, 'The clinic truck brakes to a stop', (s) => {
    s.noise({ dur: 0.7, c0: 3200, c1: 2400, q: 6, gain: 0.22, attack: 0.03, release: 0.2 });
    s.tone({ dur: 0.9, f0: 70, f1: 38, wave: 'saw', gain: 0.2, release: 0.3 });
    s.noise({ at: 0.75, dur: 0.3, c0: 1800, q: 0.8, gain: 0.25, decay: 12 });
  }),
  // ---- Bikes ------------------------------------------------------------------------------
  R('sfx.mr.bike-hero', G, 'weapon', 900, 'A hero bike rides alongside the truck', (s) => {
    s.tone({ dur: 0.85, f0: 95, f1: 130, wave: 'saw', gain: 0.22, bell: 0.6 });
    s.noise({ dur: 0.85, c0: 500, c1: 1100, q: 1.3, gain: 0.25, bell: 0.6 });
  }),
  R(
    'sfx.mr.bike-harrier',
    G,
    'weapon',
    900,
    'A Bike Harrier swerves past (rougher engine)',
    (s) => {
      s.tone({
        dur: 0.85,
        f0: 120,
        f1: 180,
        wave: 'square',
        gain: 0.16,
        bell: 0.5,
        vib: 0.06,
        vibRate: 23,
      });
      s.noise({ dur: 0.85, c0: 900, c1: 1800, q: 1.5, gain: 0.28, bell: 0.5 });
    },
  ),
  // ---- The medical cases ------------------------------------------------------------------
  R('sfx.mr.case-latch', G, 'confirm', 260, 'A case latch clicks shut', (s) => {
    iron(s, 0, 2600, 0.25, 0.12, 40);
    iron(s, 0.07, 3100, 0.2, 0.1, 45);
    s.thud({ at: 0.05, f0: 260, dur: 0.06, gain: 0.25 });
  }),
  R('sfx.mr.seal-check', G, 'confirm', 520, 'A seal is checked and signed for', (s) => {
    s.noise({ dur: 0.18, c0: 4200, q: 1.5, gain: 0.15, bell: 0.6 });
    s.chime(0.2, A4 + 12, 0.2, 5);
  }),
  R(
    'sfx.mr.case-displaced',
    G,
    'critical',
    700,
    'Case warning: a case is taken (falling pair)',
    (s) => {
      beepPair(s, 0, D5 + 7, D5, 0.3, 0.12);
      s.tone({ at: 0.4, dur: 0.22, f0: 880, f1: 660, wave: 'tri', gain: 0.18, release: 0.06 });
    },
  ),
  R('sfx.mr.case-recovered', G, 'confirm', 900, 'A case is recovered (rising chimes)', (s) => {
    s.chime(0, D5, 0.22, 4);
    s.chime(0.14, F4 + 12 + 4, 0.22, 4);
    s.chime(0.28, A4 + 12, 0.24, 3.5);
  }),
  R('sfx.mr.case-secure', G, 'confirm', 420, 'A case is locked back into the cargo frame', (s) => {
    iron(s, 0, 900, 0.3, 0.2, 18);
    s.thud({ at: 0.02, f0: 150, dur: 0.12, gain: 0.45 });
    leather(s, 0.12, 0.2, 0.25);
  }),
  // ---- Repairs ----------------------------------------------------------------------------
  R('sfx.mr.wheel-wrench', G, 'debris', 700, 'The wheel assembly: a wrench turns the nuts', (s) => {
    for (let i = 0; i < 4; i += 1) {
      iron(s, i * 0.14, 1500 + i * 40, 0.22, 0.12, 30);
      s.creak({ at: i * 0.14 + 0.03, dur: 0.08, r0: 90, f: 2200, q: 5, gain: 0.15 });
    }
  }),
  R(
    'sfx.mr.frame-lever',
    G,
    'debris',
    800,
    'The cargo frame: a lever bends it back into place',
    (s) => {
      s.creak({ dur: 0.5, r0: 25, r1: 45, f: 600, q: 5, gain: 0.32 });
      iron(s, 0.5, 420, 0.4, 0.3, 8);
    },
  ),
  R(
    'sfx.mr.repair-warn',
    G,
    'critical',
    600,
    'Repair warning: the work is under attack (ratchet)',
    (s) => {
      for (let i = 0; i < 3; i += 1)
        s.tone({
          at: i * 0.12,
          dur: 0.07,
          f0: 1250,
          wave: 'square',
          gain: 0.18,
          attack: 0.002,
          release: 0.02,
        });
      s.tone({ at: 0.38, dur: 0.18, f0: 940, wave: 'square', gain: 0.16, release: 0.05 });
    },
  ),
  // ---- Barriers, sling, tow chain, whistle -----------------------------------------------
  R('sfx.mr.barrier-build', G, 'debris', 750, 'A Roadblock Builder drags a barrier across', (s) => {
    wood(s, 0, 240, 0.45, 0.3);
    grit(s, 0.05, 0.5, 0.22, 400);
    wood(s, 0.5, 200, 0.5, 0.25);
  }),
  R(
    'sfx.mr.barrier-warn',
    G,
    'critical',
    650,
    'Barrier warning: the road is being closed (two low knocks)',
    (s) => {
      s.thud({ f0: 110, f1: 70, dur: 0.18, gain: 0.7 });
      s.thud({ at: 0.24, f0: 110, f1: 70, dur: 0.18, gain: 0.7 });
      s.tone({ at: 0.24, dur: 0.3, f0: 330, wave: 'tri', gain: 0.16, release: 0.1 });
    },
  ),
  R('sfx.mr.barrier-clear', G, 'confirm', 700, 'A barrier is cleared and the road reopens', (s) => {
    wood(s, 0, 260, 0.4, 0.3);
    s.whoosh({ at: 0.05, dur: 0.25, c0: 400, c1: 1200, gain: 0.35, q: 1.2 });
    s.chime(0.32, G4 + 12, 0.18, 4);
  }),
  R(
    'sfx.mr.sling-warn',
    G,
    'critical',
    500,
    'Sling warning: a Ridge Lookout whirls a sling',
    (s) => {
      for (let i = 0; i < 3; i += 1)
        s.whoosh({ at: i * 0.14, dur: 0.12, c0: 900, c1: 2400, gain: 0.35, q: 3 });
      whistle(s, 0.3, 0.14, 3400, 3800, 0.2);
    },
  ),
  R('sfx.mr.sling-release', G, 'weapon', 300, 'The sling lets go', (s) => {
    s.whoosh({ dur: 0.22, c0: 2400, c1: 700, gain: 0.5, q: 1.6 });
  }),
  R('sfx.mr.sling-pellet', G, 'contact', 260, 'A sling pellet strikes stone or a guard', (s) => {
    s.noise({ dur: 0.05, c0: 3200, q: 0.8, gain: 0.4, decay: 70 });
    grit(s, 0.01, 0.2, 0.25, 900);
  }),
  R('sfx.mr.tow-chain', G, 'weapon', 650, 'A Tow-Chain Enforcer swings the chain', (s) => {
    s.whoosh({ dur: 0.3, c0: 400, c1: 1200, gain: 0.45, q: 1.2 });
    for (let i = 0; i < 6; i += 1) iron(s, 0.25 + i * 0.05, 2200 + i * 90, 0.12, 0.08, 40);
  }),
  R(
    'sfx.mr.gang-whistle',
    G,
    'critical',
    600,
    'The Road-Gang Dispatcher whistles an order',
    (s) => {
      whistle(s, 0, 0.22, 1800, 2600, 0.32);
      whistle(s, 0.3, 0.2, 2600, 1800, 0.28);
    },
  ),
  // ---- Tunnel, beacon ---------------------------------------------------------------------
  R(
    'sfx.mr.tunnel-lights',
    G,
    'confirm',
    1100,
    'The tunnel lights come on one after another',
    (s) => {
      for (let i = 0; i < 5; i += 1) {
        s.noise({ at: i * 0.18, dur: 0.04, c0: 5200, q: 1, gain: 0.2, decay: 60 });
        s.tone({ at: i * 0.18, dur: 0.18, f0: 100, wave: 'sine', gain: 0.08, release: 0.06 });
      }
      s.tone({ at: 0.9, dur: 0.18, f0: 120, wave: 'tri', gain: 0.08, release: 0.1 });
    },
  ),
  R('sfx.mr.beacon-hum', G, 'ambience', 1500, 'The old beacon hums back to life', (s) => {
    s.tone({ dur: 1.45, f0: 110, f1: 220, wave: 'tri', gain: 0.18, attack: 0.4, release: 0.3 });
    s.tone({
      dur: 1.45,
      f0: 330,
      f1: 440,
      wave: 'sine',
      gain: 0.1,
      attack: 0.6,
      release: 0.3,
      vib: 0.01,
    });
  }),
  // ---- Luo Jian ---------------------------------------------------------------------------
  R(
    'sfx.mr.luo-pass',
    G,
    'critical',
    1100,
    'Luo Jian rides through (horn, then the engine)',
    (s) => {
      s.tone({ dur: 0.35, f0: 300, wave: 'saw', gain: 0.18, attack: 0.01, release: 0.05 });
      s.tone({ dur: 0.35, f0: 357, wave: 'saw', gain: 0.14, attack: 0.01, release: 0.05 });
      s.tone({ at: 0.3, dur: 0.75, f0: 60, f1: 95, wave: 'saw', gain: 0.26, bell: 0.6 });
      s.noise({ at: 0.3, dur: 0.75, c0: 400, c1: 1000, q: 1.2, gain: 0.3, bell: 0.6 });
    },
  ),
  R('sfx.mr.luo-baton', G, 'weapon', 280, "Luo Jian's road baton swings", (s) => {
    s.whoosh({ dur: 0.2, c0: 700, c1: 1800, gain: 0.6, q: 1.4 });
    s.thud({ at: 0.17, f0: 190, dur: 0.08, gain: 0.35 });
  }),
  R('sfx.mr.luo-disarm', G, 'confirm', 650, 'The baton is knocked away and clatters down', (s) => {
    s.thud({ f0: 240, f1: 140, dur: 0.08, gain: 0.5 });
    wood(s, 0.18, 420, 0.4, 0.2);
    wood(s, 0.34, 460, 0.25, 0.15);
  }),
  R('sfx.mr.luo-breaker', G, 'critical', 600, "Luo Jian's Combo Breaker bursts out", (s) => {
    s.thud({ f0: 90, f1: 45, dur: 0.3, gain: 0.8 });
    s.whoosh({ dur: 0.4, c0: 300, c1: 2200, gain: 0.5, q: 0.9 });
    cloth(s, 0.05, 0.15, 0.3);
  }),
  R('sfx.mr.restraint', G, 'confirm', 650, 'The restraint strap is pulled snug', (s) => {
    leather(s, 0, 0.25, 0.45);
    ropeZip(s, 0.1, 0.25, 0.25, 900, 2000);
    iron(s, 0.42, 1800, 0.18, 0.15, 30);
  }),
  R(
    'sfx.mr.luo-fall',
    G,
    'contact',
    500,
    'Luo Jian is brought down off the bike (no crash)',
    (s) => {
      bodyFall(s, 0.02, 0.6);
    },
  ),
];
