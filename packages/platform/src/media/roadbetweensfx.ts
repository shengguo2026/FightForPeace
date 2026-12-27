/**
 * M38a *The Road Between* sound effects made in code (lesson J1; spec 1.0 §12, review 29 RB-20;
 * plan decision 11). The palette is the mountain caravan: the seed crates (lift, set down,
 * strap, load), the cooperative truck (horn, idle, a warned hit, the repair), the rockfall and
 * its clearing, the Hiking Staff, Ren Qiao's iron-shod staff and her warned disarm, the racket's
 * whistle call, surrender and custody, the Cache Hut chest and the fee pouches, and the Watch's
 * pennant.
 *
 * The racket's whistle call is a sound effect, never part of the music (RB-16). The warnings
 * each have their own interval and timbre, so none is mistaken for another or for a music
 * transient: the whistle call a rising two-note call, the truck hit a falling second on square,
 * Ren Qiao's warned disarm a rising fourth on triangle, the rockfall a low rumble with a falling
 * fifth on saw. One Lab group, "Road Between". The three ambience beds (the camp murmur without
 * words, meltwater in the gorge, wind on the pass) are the coded beds `amb.road-between.*` of the
 * game's ambience synth.
 */
import { R, type Recipe, cloth, grit, iron, leather, whistle, wood } from './sfxKit.ts';

const G = 'roadbetween' as const;

export const ROAD_BETWEEN_RECIPES: readonly Recipe[] = [
  // ---- The seed crates ------------------------------------------------------------------------
  R('sfx.rb.crate-lift', G, 'contact', 500, 'A seed crate is lifted by its rope handles', (s) => {
    leather(s, 0, 0.14, 0.16);
    wood(s, 0.08, 420, 0.18, 0.3);
  }),
  R('sfx.rb.crate-down', G, 'contact', 500, 'A seed crate is set down gently', (s) => {
    wood(s, 0, 360, 0.2, 0.3);
    s.thud({ at: 0.02, f0: 120, f1: 70, dur: 0.12, gain: 0.16 });
  }),
  R('sfx.rb.crate-strap', G, 'confirm', 600, 'The crate straps are buckled tight', (s) => {
    leather(s, 0, 0.18, 0.14);
    iron(s, 0.2, 1800, 0.1, 0.18, 30);
    iron(s, 0.34, 2200, 0.08, 0.16, 30);
  }),
  R('sfx.rb.crate-load', G, 'confirm', 700, 'A crate goes back onto the truck bed', (s) => {
    wood(s, 0, 300, 0.22, 0.35);
    s.thud({ at: 0.03, f0: 100, f1: 55, dur: 0.15, gain: 0.2 });
    s.tone({ at: 0.3, dur: 0.25, f0: 659, wave: 'tri', gain: 0.1, release: 0.12 });
  }),
  R('sfx.rb.crate-snatch', G, 'critical', 600, 'A Crate Lifter grabs a crate', (s) => {
    s.tone({ dur: 0.14, f0: 698, wave: 'tri', gain: 0.12, release: 0.04 });
    s.tone({ at: 0.16, dur: 0.14, f0: 880, wave: 'tri', gain: 0.12, release: 0.04 });
    leather(s, 0.2, 0.12, 0.14);
  }),
  // ---- The cooperative truck ------------------------------------------------------------------
  R('sfx.rb.truck-horn', G, 'confirm', 700, 'The cooperative truck sounds its horn', (s) => {
    s.tone({ dur: 0.5, f0: 330, wave: 'square', gain: 0.1, attack: 0.02, release: 0.1 });
    s.tone({ dur: 0.5, f0: 415, wave: 'square', gain: 0.08, attack: 0.02, release: 0.1 });
  }),
  R('sfx.rb.truck-idle', G, 'debris', 1200, 'The old truck engine idles', (s) => {
    s.tone({ dur: 1.15, f0: 38, f1: 40, wave: 'saw', gain: 0.16, attack: 0.1, release: 0.2 });
    grit(s, 0, 1.1, 0.04, 90);
  }),
  R('sfx.rb.truck-hit', G, 'critical', 800, 'Warning: the truck is struck', (s) => {
    s.tone({ dur: 0.16, f0: 587, wave: 'square', gain: 0.12, release: 0.04 });
    s.tone({ at: 0.2, dur: 0.22, f0: 523, wave: 'square', gain: 0.12, release: 0.06 });
    iron(s, 0.42, 300, 0.16, 0.3, 14);
  }),
  R(
    'sfx.rb.truck-repair',
    G,
    'confirm',
    900,
    'Yao Shun tightens the last bolt: the truck can roll',
    (s) => {
      for (const at of [0, 0.18, 0.36]) iron(s, at, 1400, 0.1, 0.12, 40);
      s.tone({ at: 0.55, dur: 0.3, f0: 784, wave: 'tri', gain: 0.12, release: 0.15 });
    },
  ),
  // ---- The pass -------------------------------------------------------------------------------
  R('sfx.rb.rockfall', G, 'critical', 1200, 'Warning: rocks slide onto the road ahead', (s) => {
    s.tone({ dur: 0.2, f0: 440, wave: 'saw', gain: 0.1, release: 0.05 });
    s.tone({ at: 0.24, dur: 0.24, f0: 294, wave: 'saw', gain: 0.1, release: 0.08 });
    grit(s, 0.4, 0.75, 0.1, 160);
    s.thud({ at: 0.55, f0: 80, f1: 40, dur: 0.3, gain: 0.25 });
  }),
  R('sfx.rb.rock-shift', G, 'debris', 600, 'A stone is rolled aside', (s) => {
    grit(s, 0, 0.4, 0.08, 200);
    s.thud({ at: 0.35, f0: 95, f1: 50, dur: 0.15, gain: 0.18 });
  }),
  R('sfx.rb.road-clear', G, 'confirm', 800, 'The road is clear again', (s) => {
    for (const [i, f] of [523, 659, 784].entries())
      s.tone({ at: i * 0.12, dur: 0.3, f0: f, wave: 'sine', gain: 0.11, release: 0.15 });
  }),
  // ---- Staffs and Ren Qiao --------------------------------------------------------------------
  R('sfx.rb.hikestaff-pickup', G, 'weapon', 400, 'A Hiking Staff is picked up', (s) => {
    wood(s, 0, 520, 0.18, 0.25);
    cloth(s, 0.05, 0.12, 0.08);
  }),
  R('sfx.rb.staff-sweep', G, 'weapon', 600, "Ren Qiao's iron-shod staff sweeps wide", (s) => {
    s.noise({ dur: 0.35, c0: 600, c1: 1800, q: 1.1, gain: 0.16, attack: 0.05, release: 0.1 });
    iron(s, 0.3, 900, 0.08, 0.2, 20);
  }),
  R(
    'sfx.rb.disarm-warn',
    G,
    'critical',
    700,
    "Warning: Ren Qiao's guard is about to break",
    (s) => {
      s.tone({ dur: 0.16, f0: 440, wave: 'tri', gain: 0.15, release: 0.04 });
      s.tone({ at: 0.22, dur: 0.3, f0: 587, wave: 'tri', gain: 0.15, release: 0.1 });
    },
  ),
  R('sfx.rb.staff-lands', G, 'debris', 700, 'The iron-shod staff lands out of reach', (s) => {
    wood(s, 0, 380, 0.2, 0.3);
    iron(s, 0.04, 760, 0.14, 0.35, 12);
    wood(s, 0.22, 340, 0.12, 0.25);
  }),
  // ---- The racket -----------------------------------------------------------------------------
  R('sfx.rb.whistle-call', G, 'critical', 900, 'A Whistle Spotter calls for help', (s) => {
    whistle(s, 0, 0.3, 1600, 1600, 0.16);
    whistle(s, 0.38, 0.4, 1600, 2200, 0.16);
  }),
  R('sfx.rb.surrender', G, 'confirm', 600, 'A racketeer gives up and kneels', (s) => {
    cloth(s, 0, 0.2, 0.12);
    s.tone({ at: 0.2, dur: 0.3, f0: 523, f1: 494, wave: 'sine', gain: 0.1, release: 0.15 });
  }),
  R('sfx.rb.custody', G, 'confirm', 900, 'Taken into custody, unhurt', (s) => {
    cloth(s, 0, 0.18, 0.1);
    for (const [i, f] of [587, 698, 880].entries())
      s.tone({ at: 0.2 + i * 0.13, dur: 0.3, f0: f, wave: 'sine', gain: 0.11, release: 0.15 });
  }),
  // ---- The Cache Hut and the Watch ------------------------------------------------------------
  R('sfx.rb.chest-latch', G, 'confirm', 600, 'The Cache Hut chest is unlatched', (s) => {
    iron(s, 0, 1300, 0.12, 0.22, 24);
    wood(s, 0.16, 260, 0.18, 0.35);
  }),
  R('sfx.rb.fee-pouch', G, 'ui', 500, 'A fee pouch is set aside to be returned', (s) => {
    cloth(s, 0, 0.16, 0.1);
    for (const at of [0.12, 0.2, 0.26]) iron(s, at, 3200, 0.05, 0.08, 50);
  }),
  R('sfx.rb.pennant', G, 'ui', 700, 'The Wayfarer Watch pennant snaps in the wind', (s) => {
    s.noise({ dur: 0.5, c0: 900, c1: 1400, q: 0.8, gain: 0.12, attack: 0.02, release: 0.2 });
    cloth(s, 0.1, 0.35, 0.1);
  }),
];

/** The three ambience beds (spec §12), by link (M38d plays them on the route). */
export const ROAD_BETWEEN_AMBIENCE_BEDS = [
  'amb.road-between.camp-murmur',
  'amb.road-between.meltwater',
  'amb.road-between.pass-wind',
] as const;
