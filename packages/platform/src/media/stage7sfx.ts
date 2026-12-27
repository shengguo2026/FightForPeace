/**
 * M39a Stage 7 *The Hidden Ledger* sound effects made in code (lesson J1; spec 1.1 §20, §25.5,
 * review 31 H7-26; plan decision 8). The palette is the rainy city: the erasure channel (start,
 * warning, interrupted, completed), stabilizing and sealing a record, the record secured, the
 * node lock and the authentication chime, the witness route (warning, restored, the Council
 * handoff), Wenshou (servo, cover unfold, latch hold, tape run, suppressed), the Disabler's signal
 * box, the projection shield's block and break, an emitter's warned lane, Silas's purge step
 * warning, the cargo bike's bell and brake, the shutter release, surrender and custody.
 *
 * The warnings each have their own interval and timbre, so none is mistaken for another or for a
 * music transient: the erasure warning a falling minor third on square, repeated; the witness
 * route warning a rising major second on triangle, twice; the emitter's lane a falling fourth on
 * saw over a hum; the purge step a low falling fifth on square with a click; the robot's
 * suppression a descending glide on sine. One Lab group, "Stage 7". The five ambience beds (rain
 * on glass, office hum, freight hall rollers and lifts, the Forum concourse murmur without words,
 * archive quiet) are the coded beds `amb.stage7.*` of the game's ambience synth.
 */
import { R, type Recipe, beepPair, cloth, grit, iron, leather, wood } from './sfxKit.ts';

const G = 'stage7' as const;

export const STAGE7_RECIPES: readonly Recipe[] = [
  // ---- The records ----------------------------------------------------------------------------
  R(
    'sfx.ledger.erasure-start',
    G,
    'critical',
    900,
    'An erasure channel starts on a record',
    (s) => {
      s.tone({ dur: 0.7, f0: 180, f1: 240, wave: 'saw', gain: 0.08, attack: 0.15, release: 0.2 });
      s.noise({
        at: 0.1,
        dur: 0.6,
        c0: 2400,
        c1: 4200,
        q: 3,
        gain: 0.06,
        attack: 0.1,
        release: 0.2,
      });
    },
  ),
  R('sfx.ledger.erasure-warn', G, 'critical', 900, 'Warning: a record is being erased', (s) => {
    for (const at of [0, 0.42]) {
      s.tone({ at, dur: 0.16, f0: 740, wave: 'square', gain: 0.11, release: 0.04 });
      s.tone({ at: at + 0.18, dur: 0.18, f0: 622, wave: 'square', gain: 0.11, release: 0.05 });
    }
  }),
  R('sfx.ledger.erasure-stop', G, 'confirm', 600, 'The erasure is interrupted', (s) => {
    s.tone({ dur: 0.25, f0: 240, f1: 120, wave: 'saw', gain: 0.1, release: 0.08 });
    iron(s, 0.18, 1500, 0.1, 0.2, 30);
  }),
  R(
    'sfx.ledger.erasure-done',
    G,
    'critical',
    900,
    'An erasure completes: the record loses detail',
    (s) => {
      s.noise({ dur: 0.5, c0: 4200, c1: 900, q: 2, gain: 0.12, attack: 0.02, release: 0.2 });
      s.tone({ at: 0.45, dur: 0.35, f0: 311, f1: 277, wave: 'sine', gain: 0.1, release: 0.15 });
    },
  ),
  R('sfx.ledger.stabilize', G, 'contact', 700, 'A record is stabilized and sealed', (s) => {
    leather(s, 0, 0.16, 0.12);
    iron(s, 0.18, 2100, 0.1, 0.18, 30);
    iron(s, 0.32, 2500, 0.08, 0.16, 30);
  }),
  R('sfx.ledger.secured', G, 'confirm', 900, 'Record secured in the transfer case', (s) => {
    wood(s, 0, 300, 0.16, 0.25);
    for (const [i, f] of [554, 659, 831].entries())
      s.tone({ at: 0.15 + i * 0.12, dur: 0.3, f0: f, wave: 'sine', gain: 0.11, release: 0.15 });
  }),
  R('sfx.ledger.node-lock', G, 'confirm', 700, 'An authentication node locks into place', (s) => {
    iron(s, 0, 900, 0.14, 0.25, 18);
    s.thud({ at: 0.03, f0: 140, f1: 80, dur: 0.12, gain: 0.16 });
    s.tone({ at: 0.25, dur: 0.35, f0: 1109, wave: 'sine', gain: 0.07, release: 0.2 });
  }),
  R('sfx.ledger.authenticate', G, 'confirm', 1400, 'The three records are authenticated', (s) => {
    for (const [i, f] of [554, 831, 1109].entries())
      s.tone({
        at: i * 0.18,
        dur: 0.9,
        f0: f,
        wave: 'sine',
        gain: 0.1,
        attack: 0.01,
        release: 0.6,
      });
  }),
  // ---- The witnesses --------------------------------------------------------------------------
  R(
    'sfx.ledger.route-warn',
    G,
    'critical',
    900,
    'Warning: someone is at a witness route control',
    (s) => {
      beepPair(s, 0, 76, 78, 0.13);
      beepPair(s, 0.42, 76, 78, 0.13);
    },
  ),
  R('sfx.ledger.route-restored', G, 'confirm', 700, 'The witness route is open again', (s) => {
    iron(s, 0, 1700, 0.08, 0.15, 30);
    s.tone({ at: 0.12, dur: 0.25, f0: 659, wave: 'tri', gain: 0.11, release: 0.1 });
    s.tone({ at: 0.3, dur: 0.3, f0: 880, wave: 'tri', gain: 0.11, release: 0.15 });
  }),
  R('sfx.ledger.handoff', G, 'confirm', 1000, 'The Council takes the witnesses to safety', (s) => {
    cloth(s, 0, 0.2, 0.1);
    for (const [i, f] of [440, 554, 659, 880].entries())
      s.tone({ at: 0.2 + i * 0.12, dur: 0.35, f0: f, wave: 'sine', gain: 0.1, release: 0.18 });
  }),
  // ---- Wenshou --------------------------------------------------------------------------------
  R('sfx.ledger.wenshou-servo', G, 'ui', 600, 'Wenshou rolls into place', (s) => {
    s.tone({ dur: 0.5, f0: 220, f1: 330, wave: 'saw', gain: 0.05, attack: 0.05, release: 0.1 });
    s.noise({ dur: 0.5, c0: 300, c1: 500, q: 1.5, gain: 0.05, attack: 0.05, release: 0.1 });
  }),
  R('sfx.ledger.wenshou-cover', G, 'confirm', 800, 'Wenshou unfolds its cover panel', (s) => {
    for (const at of [0, 0.12, 0.24]) iron(s, at, 1200 + at * 1000, 0.08, 0.12, 40);
    s.noise({ at: 0.3, dur: 0.3, c0: 800, c1: 1500, q: 0.9, gain: 0.08, release: 0.1 });
  }),
  R('sfx.ledger.wenshou-latch', G, 'confirm', 700, "Wenshou's arm holds a latch still", (s) => {
    s.tone({ dur: 0.3, f0: 260, f1: 200, wave: 'saw', gain: 0.06, release: 0.08 });
    iron(s, 0.3, 700, 0.14, 0.3, 16);
  }),
  R('sfx.ledger.wenshou-tape', G, 'confirm', 900, 'Wenshou runs out its barrier tape', (s) => {
    s.noise({ dur: 0.7, c0: 1800, c1: 2600, q: 2.5, gain: 0.08, attack: 0.03, release: 0.15 });
    iron(s, 0.72, 2000, 0.08, 0.12, 40);
  }),
  R(
    'sfx.ledger.wenshou-suppressed',
    G,
    'critical',
    900,
    'Wenshou is suppressed: its lamps go dark',
    (s) => {
      s.tone({ dur: 0.6, f0: 880, f1: 330, wave: 'sine', gain: 0.12, release: 0.2 });
      s.tone({ at: 0.55, dur: 0.25, f0: 220, f1: 180, wave: 'saw', gain: 0.05, release: 0.1 });
    },
  ),
  R('sfx.ledger.signal-box', G, 'critical', 800, "A Disabler's signal box hums", (s) => {
    s.tone({
      dur: 0.75,
      f0: 120,
      wave: 'square',
      gain: 0.05,
      attack: 0.05,
      release: 0.1,
      vib: 0.03,
      vibRate: 13,
    });
    s.noise({ dur: 0.75, c0: 3000, c1: 3000, q: 6, gain: 0.04, attack: 0.05, release: 0.1 });
  }),
  // ---- Silas Kern -----------------------------------------------------------------------------
  R('sfx.ledger.shield-block', G, 'contact', 500, "Silas's projection shield blocks", (s) => {
    s.tone({ dur: 0.18, f0: 1320, f1: 990, wave: 'sine', gain: 0.1, release: 0.08 });
    s.thud({ at: 0, f0: 160, f1: 90, dur: 0.12, gain: 0.18 });
  }),
  R('sfx.ledger.shield-break', G, 'critical', 900, "Silas's projection shield breaks", (s) => {
    s.noise({ dur: 0.4, c0: 5000, c1: 1200, q: 1.2, gain: 0.14, attack: 0.005, release: 0.2 });
    s.tone({ at: 0.05, dur: 0.6, f0: 990, f1: 220, wave: 'sine', gain: 0.1, release: 0.25 });
  }),
  R(
    'sfx.ledger.emitter-warn',
    G,
    'critical',
    900,
    'Warning: an emitter lane is about to fire',
    (s) => {
      s.tone({ dur: 0.8, f0: 98, wave: 'sine', gain: 0.08, attack: 0.05, release: 0.1 });
      s.tone({ dur: 0.18, f0: 784, wave: 'saw', gain: 0.09, release: 0.05 });
      s.tone({ at: 0.24, dur: 0.24, f0: 587, wave: 'saw', gain: 0.09, release: 0.08 });
    },
  ),
  R('sfx.ledger.purge-warn', G, 'critical', 1000, 'Warning: Silas starts a purge step', (s) => {
    s.noise({ dur: 0.03, c0: 3000, q: 1, gain: 0.2, attack: 0.001, release: 0.02 });
    s.tone({ at: 0.04, dur: 0.22, f0: 247, wave: 'square', gain: 0.11, release: 0.05 });
    s.tone({ at: 0.3, dur: 0.3, f0: 165, wave: 'square', gain: 0.11, release: 0.1 });
  }),
  // ---- The corridor ---------------------------------------------------------------------------
  R('sfx.ledger.bike-bell', G, 'ui', 600, 'The cargo bike rings its bell', (s) => {
    iron(s, 0, 2600, 0.12, 0.4, 10);
    iron(s, 0.14, 2600, 0.1, 0.35, 10);
  }),
  R(
    'sfx.ledger.bike-brake',
    G,
    'contact',
    700,
    'The cargo bike brakes hard on the wet road',
    (s) => {
      s.noise({ dur: 0.5, c0: 2200, c1: 1400, q: 3, gain: 0.1, attack: 0.01, release: 0.15 });
      grit(s, 0.05, 0.45, 0.05, 400);
    },
  ),
  R(
    'sfx.ledger.shutter',
    G,
    'debris',
    900,
    'A shutter release is pulled and the shutter rolls up',
    (s) => {
      iron(s, 0, 800, 0.14, 0.2, 20);
      grit(s, 0.15, 0.7, 0.08, 120);
    },
  ),
  // ---- The crew -------------------------------------------------------------------------------
  R(
    'sfx.ledger.surrender',
    G,
    'confirm',
    600,
    'A crew member gives up and sets the case down',
    (s) => {
      cloth(s, 0, 0.2, 0.12);
      s.tone({ at: 0.2, dur: 0.3, f0: 554, f1: 523, wave: 'sine', gain: 0.1, release: 0.15 });
    },
  ),
  R('sfx.ledger.custody', G, 'confirm', 900, 'Taken into custody, unhurt', (s) => {
    cloth(s, 0, 0.18, 0.1);
    for (const [i, f] of [554, 659, 831].entries())
      s.tone({ at: 0.2 + i * 0.13, dur: 0.3, f0: f, wave: 'sine', gain: 0.11, release: 0.15 });
  }),
];

/** The five ambience beds (spec §25.5), by place (M39e plays them on the route). */
export const STAGE7_AMBIENCE_BEDS = [
  'amb.stage7.rain-glass',
  'amb.stage7.office-hum',
  'amb.stage7.freight-hall',
  'amb.stage7.concourse',
  'amb.stage7.archive',
] as const;
