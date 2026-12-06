/**
 * M32a Stage 5 sound effects made in code (Stage 5 spec §11–§13): the old village forty
 * years ago. The palette is wood, rope, iron and cloth (no engines, no firearms): the four
 * village weapons and the raiders' sabers, the fire bucket, torches and small contained
 * fires, the raiders' whistle and Rovan's commands, the warning bell, the reserve wagon and
 * the Broken Wagon, Field Protector Support and the historical provisions. One Lab group,
 * "Stage 5"; gameplay triggers come through the stage sound tracker.
 */
import {
  A4,
  A5,
  D4,
  D5,
  F5,
  R,
  type Recipe,
  bodyFall,
  cloth,
  grit,
  grunt,
  iron,
  leather,
  shout,
  splinter,
  whistle,
  wood,
} from './sfxKit.ts';

export const STAGE5_RECIPES: readonly Recipe[] = [
  // ---- Village weapons ------------------------------------------------------------------
  R('sfx.village.staff-swing', 'stage5', 'contact', 260, 'Village Gate Staff swing', (s) => {
    s.whoosh({ dur: 0.22, c0: 650, c1: 1600, gain: 0.7, q: 1.4 });
  }),
  R(
    'sfx.village.staff-hit',
    'stage5',
    'contact',
    300,
    'Village Gate Staff hit (iron ferrule)',
    (s) => {
      wood(s, 0, 410, 0.65, 0.25);
      iron(s, 0, 1850, 0.1, 0.25, 18);
      s.thud({ f0: 150, dur: 0.12, gain: 0.5 });
    },
  ),
  R('sfx.village.axe-swing', 'stage5', 'contact', 340, "Carpenter's Work Axe swing", (s) => {
    s.whoosh({ dur: 0.3, c0: 360, c1: 1050, gain: 0.75, q: 1.3, skew: 0.9 });
    s.tone({ dur: 0.3, f0: 90, f1: 125, gain: 0.1, bell: 0.9 });
  }),
  R('sfx.village.axe-hit', 'stage5', 'contact', 380, 'Work Axe hit (the back of the head)', (s) => {
    s.thud({ f0: 165, f1: 58, dur: 0.22, gain: 0.8 });
    iron(s, 0, 1180, 0.16, 0.35, 14);
  }),
  R('sfx.village.axe-timber', 'stage5', 'debris', 450, 'Work Axe opens a timber barrier', (s) => {
    wood(s, 0, 250, 0.7, 0.35);
    s.crackle({ at: 0.01, dur: 0.25, rate: 1200, c: 1400, gain: 0.4, decay: 14 });
  }),
  R('sfx.village.saber-swing', 'stage5', 'contact', 220, 'Raider Short Saber swing', (s) => {
    s.whoosh({ dur: 0.18, c0: 1400, c1: 3200, gain: 0.6, q: 2.2 });
  }),
  R('sfx.village.saber-clash', 'stage5', 'contact', 500, 'Saber clash (blade on blade)', (s) => {
    iron(s, 0, 2300, 0.5, 0.45, 7);
    iron(s, 0.004, 3410, 0.25, 0.3, 11);
    s.noise({ dur: 0.05, c0: 5000, q: 0.8, gain: 0.3, decay: 80 });
  }),
  R('sfx.village.saber-hit', 'stage5', 'contact', 260, 'Saber flat strike connects', (s) => {
    s.thud({ f0: 190, dur: 0.1, gain: 0.55 });
    iron(s, 0, 2600, 0.12, 0.2, 20);
    cloth(s, 0, 0.1, 0.3);
  }),
  R('sfx.village.hook-swing', 'stage5', 'contact', 320, 'Wagon Hook Pole reach or sweep', (s) => {
    s.whoosh({ dur: 0.28, c0: 500, c1: 1300, gain: 0.7, q: 1.3 });
    iron(s, 0.22, 900, 0.08, 0.2, 16);
  }),
  R(
    'sfx.village.hook-redirect',
    'stage5',
    'debris',
    600,
    'Hook Pole redirects debris or cargo',
    (s) => {
      iron(s, 0, 760, 0.3, 0.3, 12);
      s.creak({ at: 0.06, dur: 0.4, r0: 30, r1: 14, f: 520, gain: 0.35 });
      wood(s, 0.42, 300, 0.4, 0.25);
    },
  ),
  R('sfx.village.weapon-break', 'stage5', 'debris', 650, 'A village weapon breaks', (s) => {
    splinter(s, 0, 0.9, 0.3);
    iron(s, 0.3, 1020, 0.2, 0.3, 16);
  }),
  // ---- Fire response ---------------------------------------------------------------------
  R(
    'sfx.village.torch-flint',
    'stage5',
    'critical',
    600,
    'Torch Saboteur strikes flint (warning)',
    (s) => {
      for (const t of [0, 0.14, 0.26])
        s.noise({ at: t, dur: 0.03, c0: 5200, q: 1.5, gain: 0.5, decay: 90 });
      s.noise({ at: 0.3, dur: 0.28, c0: 900, c1: 2200, q: 0.7, gain: 0.35, bell: 0.6 });
    },
  ),
  R('sfx.village.fire-catch', 'stage5', 'critical', 900, 'A small fire catches on timber', (s) => {
    s.noise({ dur: 0.8, c0: 500, c1: 1500, q: 0.7, gain: 0.35, attack: 0.15, decay: 2 });
    s.crackle({ at: 0.1, dur: 0.7, rate: 60, c: 2600, q: 1.5, gain: 0.35 });
  }),
  R(
    'sfx.village.fire-spread',
    'stage5',
    'debris',
    800,
    'Fire takes a structure one state on',
    (s) => {
      s.crackle({ dur: 0.7, rate: 120, c: 2200, q: 1.2, gain: 0.45 });
      wood(s, 0.3, 200, 0.4, 0.3);
    },
  ),
  R('sfx.village.bucket-douse', 'stage5', 'contact', 800, 'Fire bucket puts the fire out', (s) => {
    s.noise({ dur: 0.25, c0: 1800, c1: 700, q: 0.6, gain: 0.7, decay: 9 });
    s.noise({ at: 0.15, dur: 0.6, c0: 4500, c1: 3000, q: 0.9, gain: 0.3, attack: 0.05, decay: 4 });
  }),
  // ---- Raiders and Rovan ------------------------------------------------------------------
  R(
    'sfx.village.raider-whistle',
    'stage5',
    'critical',
    700,
    'Field Captain formation whistle',
    (s) => {
      whistle(s, 0, 0.22, 2200, 2600, 0.5);
      whistle(s, 0.3, 0.3, 2600, 1900, 0.45);
    },
  ),
  R('sfx.village.merchant-reveal', 'stage5', 'critical', 600, 'The False Merchant reveals', (s) => {
    cloth(s, 0, 0.25, 0.6);
    wood(s, 0.28, 520, 0.4, 0.2);
    grunt(s, 0.32, 0.2, 0.4);
  }),
  R('sfx.village.rovan-command', 'stage5', 'critical', 700, "Rovan's command (warned)", (s) => {
    shout(s, 0, 0.7);
    iron(s, 0.05, 2400, 0.12, 0.3, 14);
  }),
  R(
    'sfx.village.rovan-charge',
    'stage5',
    'critical',
    900,
    'A mounted raider lowers the pole',
    (s) => {
      leather(s, 0, 0.3, 0.4);
      shout(s, 0.25, 0.55);
    },
  ),
  R(
    'sfx.village.rovan-withdraw',
    'stage5',
    'crowd',
    900,
    'Rovan withdraws with the records',
    (s) => {
      for (const t of [0, 0.22, 0.44, 0.66]) s.thud({ at: t, f0: 130, dur: 0.08, gain: 0.45 });
      cloth(s, 0.05, 0.6, 0.3);
    },
  ),
  R('sfx.village.capture', 'stage5', 'ui', 1100, 'A raider is taken into live custody', (s) => {
    cloth(s, 0, 0.3, 0.4);
    leather(s, 0.2, 0.3, 0.3);
    s.chime(0.5, D5, 0.18, 4).chime(0.62, A4, 0.14, 4);
  }),
  // ---- The village ------------------------------------------------------------------------
  R('sfx.village.bell', 'stage5', 'critical', 1600, 'The warning bell rings', (s) => {
    s.modal({
      f: 520,
      modes: [
        [1, 1, 2.2],
        [2.01, 0.5, 3],
        [2.76, 0.35, 4],
        [5.4, 0.15, 6],
      ],
      gain: 0.6,
      dur: 1.55,
      click: 0.2,
    });
  }),
  R('sfx.village.wagon-roll', 'stage5', 'crowd', 1200, 'The reserve wagon rolls', (s) => {
    s.creak({ dur: 1.1, r0: 22, r1: 26, f: 380, gain: 0.3 });
    grit(s, 0, 1.1, 0.3, 300);
  }),
  R(
    'sfx.village.wagon-broken',
    'stage5',
    'debris',
    1400,
    'The Broken Wagon breaks loose (warned)',
    (s) => {
      s.creak({ dur: 0.5, r0: 12, r1: 35, f: 300, gain: 0.5 });
      wood(s, 0.5, 180, 0.7, 0.4);
      grit(s, 0.5, 0.8, 0.45, 250);
      s.thud({ at: 0.9, f0: 90, f1: 40, dur: 0.4, gain: 0.8 });
    },
  ),
  R('sfx.village.injury', 'stage5', 'contact', 700, 'Liang turns the wagon and goes down', (s) => {
    s.thud({ f0: 140, f1: 60, dur: 0.2, gain: 0.7 });
    grunt(s, 0.1, 0.3, 0.55, 95);
    bodyFall(s, 0.35, 0.5);
  }),
  R('sfx.village.support', 'stage5', 'ui', 600, 'Field Protector Support action', (s) => {
    s.chime(0, A4, 0.18, 6).chime(0.1, D5, 0.16, 6);
    cloth(s, 0, 0.15, 0.2);
  }),
  // ---- Historical provisions ---------------------------------------------------------------
  R('sfx.village.food-bun', 'stage5', 'ui', 650, 'Steamed Grain Bun (Health)', (s) => {
    cloth(s, 0, 0.15, 0.3);
    s.chime(0.25, D5, 0.14, 5).chime(0.33, A5, 0.12, 5);
  }),
  R('sfx.village.food-tea', 'stage5', 'ui', 800, 'Warm Tea (Defense Bar)', (s) => {
    s.noise({ dur: 0.35, c0: 1200, c1: 800, q: 2, gain: 0.25, bell: 0.7 });
    s.chime(0.4, A4, 0.14, 5).chime(0.5, D5, 0.12, 5);
  }),
  R('sfx.village.food-cake', 'stage5', 'ui', 650, 'Sesame Cake (Attack Bar)', (s) => {
    s.crackle({ dur: 0.12, rate: 3000, c: 2300, q: 1.2, gain: 0.4, decay: 25 });
    s.chime(0.3, A5, 0.14, 5).chime(0.37, F5, 0.12, 5);
  }),
  R('sfx.village.food-stew', 'stage5', 'ui', 1100, 'Communal Stew (all three bars)', (s) => {
    wood(s, 0, 700, 0.3, 0.2);
    s.chime(0.3, D4 + 12, 0.14, 4)
      .chime(0.42, A4, 0.14, 4)
      .chime(0.54, D5, 0.14, 4);
  }),
];
