/**
 * M36a Stage 6 *The Price of Leverage* sound effects made in code (lesson J1; spec §30,
 * §35.4 S6-24; plan decision 9). The palette is the modern district: the fictional compact
 * automatic (short burst, empty click), the six-round revolver, the concussion grenade (a
 * landing tick and a soft pop, never an explosion), the restricted heavy gun (burst and heat
 * tick), the retrieval shields (block, break), the warned channels (start, override progress,
 * lock), the jammer hum, the electric carts (motor, brake), the robots (servo, cover deploy,
 * gate power, Tieniu's retract), the bikes, the Pressure Gate, the load latch, the disposal
 * clamp and the extraction truck's immobilizer.
 *
 * The warnings for a channel, an aim line, a Cargo Breach, an extraction and the robot's
 * confirmation each have their own interval and timbre, so none is mistaken for another or for
 * a music transient (§30): channel a rising fourth on square, aim a level double tick on sine,
 * breach a falling minor third on saw, extraction a three-note falling sine, robot confirmation
 * a soft rising major third on triangle. One Lab group, "Stage 6". The six ambience beds
 * (district, bridge wind and traffic, solar hum, logistics machinery, maintenance servos,
 * terminal equipment) are the coded beds `amb.stage6.*` of the game's ambience synth.
 */
import { A4, D5, R, type Recipe, beepPair, cloth, grit, iron, leather } from './sfxKit.ts';

const G = 'stage6' as const;

export const STAGE6_RECIPES: readonly Recipe[] = [
  // ---- The compact automatic (fictional; no muzzle flash, §17.2) ---------------------------
  R('sfx.leverage.auto-burst', G, 'weapon', 650, 'Compact automatic: a short burst', (s) => {
    for (let i = 0; i < 4; i++) {
      const at = i * 0.075;
      s.noise({ at, dur: 0.06, c0: 2600, q: 0.7, gain: 0.32, decay: 55 });
      s.thud({ at, f0: 180, f1: 70, dur: 0.07, gain: 0.25 });
    }
    s.noise({ at: 0.3, dur: 0.3, c0: 900, q: 0.6, gain: 0.08, decay: 8 });
  }),
  R('sfx.leverage.auto-empty', G, 'weapon', 300, 'Compact automatic: empty click', (s) => {
    s.noise({ dur: 0.02, c0: 4200, q: 3, gain: 0.25, decay: 120 });
    iron(s, 0.005, 1900, 0.08, 0.15, 30);
  }),
  // ---- The revolver (the Stage 2 six-round sidearm, §35.2) ---------------------------------
  R('sfx.leverage.revolver', G, 'weapon', 700, 'Revolver: one round', (s) => {
    s.noise({ dur: 0.09, c0: 1800, q: 0.6, gain: 0.38, decay: 35 });
    s.thud({ f0: 140, f1: 55, dur: 0.12, gain: 0.32 });
    s.noise({ at: 0.08, dur: 0.5, c0: 700, q: 0.5, gain: 0.08, decay: 6 });
    iron(s, 0.25, 2400, 0.05, 0.2, 25);
  }),
  // ---- The concussion grenade (a pop, never an explosion, §17.3) ---------------------------
  R('sfx.leverage.grenade-land', G, 'weapon', 450, 'Concussion grenade lands (tick, roll)', (s) => {
    iron(s, 0, 1600, 0.14, 0.2, 22);
    iron(s, 0.12, 1500, 0.09, 0.15, 25);
    grit(s, 0.15, 0.25, 0.08, 400);
  }),
  R(
    'sfx.leverage.grenade-pop',
    G,
    'weapon',
    900,
    'Concussion grenade: a soft concussion pop',
    (s) => {
      s.thud({ f0: 90, f1: 38, dur: 0.35, gain: 0.4 });
      s.noise({ dur: 0.5, c0: 500, c1: 180, q: 0.5, gain: 0.25, decay: 7 });
      s.tone({ at: 0.05, dur: 0.6, f0: 3200, wave: 'sine', gain: 0.05, release: 0.4 });
    },
  ),
  // ---- The restricted heavy gun (§17.4) ----------------------------------------------------
  R('sfx.leverage.heavy-burst', G, 'weapon', 900, 'Heavy gun: a heavy burst', (s) => {
    for (let i = 0; i < 5; i++) {
      const at = i * 0.11;
      s.noise({ at, dur: 0.09, c0: 1400, q: 0.6, gain: 0.34, decay: 40 });
      s.thud({ at, f0: 110, f1: 45, dur: 0.1, gain: 0.34 });
    }
  }),
  R('sfx.leverage.heavy-heat', G, 'weapon', 600, 'Heavy gun: the shroud ticks as it heats', (s) => {
    for (let i = 0; i < 4; i++) iron(s, i * 0.13, 2900 - i * 120, 0.06, 0.12, 40);
  }),
  // ---- Shields (finite, §15.2) -------------------------------------------------------------
  R('sfx.leverage.shield-block', G, 'contact', 450, 'A retrieval shield blocks', (s) => {
    s.thud({ f0: 160, f1: 80, dur: 0.18, gain: 0.35 });
    iron(s, 0, 420, 0.12, 0.4, 10);
  }),
  R('sfx.leverage.shield-break', G, 'confirm', 800, 'A retrieval shield breaks and falls', (s) => {
    s.noise({ dur: 0.12, c0: 1800, q: 0.6, gain: 0.3, decay: 25 });
    iron(s, 0.02, 360, 0.16, 0.5, 8);
    s.thud({ at: 0.45, f0: 130, f1: 60, dur: 0.2, gain: 0.3 });
    grit(s, 0.46, 0.2, 0.08, 500);
  }),
  // ---- Warned channels (§7.2: visible, warned, interruptible) ------------------------------
  R(
    'sfx.leverage.channel-start',
    G,
    'critical',
    600,
    'Channel warning: a hostile operation starts',
    (s) => {
      beepPair(s, 0, A4, D5, 0.28, 0.1);
      s.tone({ at: 0.3, dur: 0.18, f0: 880, wave: 'square', gain: 0.1, release: 0.05 });
    },
  ),
  R(
    'sfx.leverage.override-progress',
    G,
    'critical',
    500,
    'An override runs (rising pulses)',
    (s) => {
      for (let i = 0; i < 4; i++)
        s.tone({
          at: i * 0.11,
          dur: 0.06,
          f0: 520 + i * 60,
          wave: 'square',
          gain: 0.12,
          release: 0.02,
        });
    },
  ),
  R(
    'sfx.leverage.override-lock',
    G,
    'confirm',
    600,
    'The override is broken: the device locks safe',
    (s) => {
      iron(s, 0, 700, 0.12, 0.3, 14);
      s.tone({ at: 0.12, dur: 0.35, f0: 660, f1: 990, wave: 'tri', gain: 0.16, release: 0.12 });
    },
  ),
  R(
    'sfx.leverage.aim-warn',
    G,
    'critical',
    500,
    'Aim warning: a Gunner lines up (double tick)',
    (s) => {
      s.tone({ dur: 0.07, f0: 1760, wave: 'sine', gain: 0.24, attack: 0.003, release: 0.02 });
      s.tone({
        at: 0.14,
        dur: 0.07,
        f0: 1760,
        wave: 'sine',
        gain: 0.24,
        attack: 0.003,
        release: 0.02,
      });
    },
  ),
  R(
    'sfx.leverage.breach-warn',
    G,
    'critical',
    700,
    'Cargo Breach warning: the cargo is targeted',
    (s) => {
      s.tone({ dur: 0.18, f0: 740, wave: 'saw', gain: 0.18, attack: 0.005, release: 0.05 });
      s.tone({
        at: 0.22,
        dur: 0.28,
        f0: 622,
        wave: 'saw',
        gain: 0.18,
        attack: 0.005,
        release: 0.08,
      });
    },
  ),
  R(
    'sfx.leverage.extract-warn',
    G,
    'critical',
    900,
    'Extraction warning: a load is being taken',
    (s) => {
      for (const [i, f] of [988, 880, 740].entries())
        s.tone({
          at: i * 0.2,
          dur: 0.17,
          f0: f,
          wave: 'sine',
          gain: 0.22,
          attack: 0.004,
          release: 0.05,
        });
    },
  ),
  R(
    'sfx.leverage.robot-confirm',
    G,
    'critical',
    600,
    'Robot confirmation: the technician clears the route',
    (s) => {
      s.tone({ dur: 0.16, f0: 523, wave: 'tri', gain: 0.18, attack: 0.01, release: 0.05 });
      s.tone({ at: 0.18, dur: 0.3, f0: 659, wave: 'tri', gain: 0.18, attack: 0.01, release: 0.1 });
    },
  ),
  // ---- The district's machines (never a crash, fire or explosion, §18) --------------------
  R('sfx.leverage.jammer-hum', G, 'ambience', 1400, 'The jammer hums (markers suppressed)', (s) => {
    s.tone({
      dur: 1.35,
      f0: 117,
      wave: 'square',
      gain: 0.08,
      attack: 0.15,
      release: 0.3,
      vib: 0.02,
      vibRate: 7,
    });
    s.noise({ dur: 1.35, c0: 2400, q: 6, gain: 0.06, attack: 0.15, release: 0.3 });
  }),
  R('sfx.leverage.cart-motor', G, 'debris', 1200, 'An electric cart rolls (motor whine)', (s) => {
    s.tone({ dur: 1.15, f0: 340, f1: 520, wave: 'tri', gain: 0.12, attack: 0.1, release: 0.3 });
    s.noise({ dur: 1.15, c0: 300, q: 1, gain: 0.08, attack: 0.1, release: 0.3 });
  }),
  R('sfx.leverage.cart-brake', G, 'debris', 700, 'An electric cart brakes safely', (s) => {
    s.tone({ dur: 0.4, f0: 480, f1: 260, wave: 'tri', gain: 0.12, release: 0.15 });
    s.noise({ at: 0.35, dur: 0.15, c0: 1500, q: 0.8, gain: 0.12, decay: 20 });
  }),
  R('sfx.leverage.robot-servo', G, 'debris', 700, 'A robot moves (servos)', (s) => {
    s.tone({ dur: 0.3, f0: 900, f1: 1300, wave: 'saw', gain: 0.06, release: 0.08 });
    s.tone({ at: 0.32, dur: 0.3, f0: 1300, f1: 950, wave: 'saw', gain: 0.06, release: 0.08 });
    s.noise({ dur: 0.65, c0: 3000, q: 4, gain: 0.04, attack: 0.05, release: 0.1 });
  }),
  R(
    'sfx.leverage.cover-deploy',
    G,
    'confirm',
    900,
    'Tieniu deploys cover (the panel unfolds)',
    (s) => {
      s.tone({ dur: 0.5, f0: 700, f1: 1100, wave: 'saw', gain: 0.06, release: 0.1 });
      s.thud({ at: 0.55, f0: 150, f1: 70, dur: 0.2, gain: 0.3 });
      iron(s, 0.56, 520, 0.08, 0.3, 12);
    },
  ),
  R('sfx.leverage.gate-power', G, 'confirm', 900, 'Emergency power reaches the gate lock', (s) => {
    s.tone({ dur: 0.8, f0: 50, f1: 100, wave: 'saw', gain: 0.14, attack: 0.05, release: 0.2 });
    s.tone({ dur: 0.8, f0: 100, f1: 200, wave: 'tri', gain: 0.08, attack: 0.05, release: 0.2 });
    iron(s, 0.7, 900, 0.08, 0.2, 18);
  }),
  R('sfx.leverage.tieniu-retract', G, 'confirm', 800, 'Tieniu retracts safely (disrupted)', (s) => {
    s.tone({ dur: 0.6, f0: 1100, f1: 650, wave: 'saw', gain: 0.06, release: 0.1 });
    s.tone({ at: 0.1, dur: 0.4, f0: 440, f1: 330, wave: 'tri', gain: 0.1, release: 0.1 });
  }),
  R('sfx.leverage.bike-engine', G, 'weapon', 900, 'A civil-protection bike accelerates', (s) => {
    s.tone({ dur: 0.85, f0: 100, f1: 150, wave: 'saw', gain: 0.22, bell: 0.6 });
    s.noise({ dur: 0.85, c0: 600, c1: 1300, q: 1.3, gain: 0.22, bell: 0.6 });
  }),
  R(
    'sfx.leverage.pressure-gate',
    G,
    'confirm',
    700,
    'A Pressure Gate is won (pressure on the courier)',
    (s) => {
      s.tone({ dur: 0.12, f0: 784, wave: 'square', gain: 0.1, release: 0.03 });
      s.tone({ at: 0.13, dur: 0.12, f0: 988, wave: 'square', gain: 0.1, release: 0.03 });
      s.tone({ at: 0.26, dur: 0.3, f0: 1175, wave: 'tri', gain: 0.14, release: 0.1 });
    },
  ),
  R('sfx.leverage.load-latch', G, 'confirm', 500, 'A surveillance load latches (secured)', (s) => {
    iron(s, 0, 1100, 0.14, 0.3, 16);
    s.noise({ at: 0.1, dur: 0.05, c0: 3500, q: 2, gain: 0.15, decay: 60 });
  }),
  R(
    'sfx.leverage.clamp-lock',
    G,
    'confirm',
    800,
    'The heavy gun locks into the disposal clamp',
    (s) => {
      s.thud({ f0: 120, f1: 60, dur: 0.15, gain: 0.3 });
      iron(s, 0.08, 600, 0.14, 0.4, 10);
      iron(s, 0.35, 900, 0.1, 0.3, 14);
    },
  ),
  R(
    'sfx.leverage.truck-immobilize',
    G,
    'confirm',
    1000,
    'The extraction truck is immobilized',
    (s) => {
      s.tone({ dur: 0.7, f0: 70, f1: 30, wave: 'saw', gain: 0.18, release: 0.3 });
      s.noise({ at: 0.05, dur: 0.5, c0: 2400, c1: 900, q: 4, gain: 0.12, decay: 6 });
      iron(s, 0.75, 750, 0.1, 0.25, 14);
    },
  ),
  // ---- People (cloth, steps) ---------------------------------------------------------------
  R('sfx.leverage.custody-strap', G, 'confirm', 500, 'A cloth strap is fastened (custody)', (s) => {
    cloth(s, 0, 0.18, 0.2);
    leather(s, 0.2, 0.2, 0.15);
  }),
];

/** The six ambience beds (§30), by zone (M36e plays them on the route). */
export const STAGE6_AMBIENCE_BEDS = [
  'amb.stage6.district',
  'amb.stage6.bridge-wind',
  'amb.stage6.solar-hum',
  'amb.stage6.logistics',
  'amb.stage6.maintenance',
  'amb.stage6.terminal',
] as const;
