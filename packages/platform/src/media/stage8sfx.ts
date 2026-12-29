/**
 * M40a Stage 8 *Fight for Peace* sound effects made in code (lesson J1; spec 1.1 §24, §27.5,
 * review 33 H8-27; plan decision 8), family `sfx.peace.*` (lesson AU3). The palette is the bright
 * riverside campus in early spring: the lawful order authenticated, an exit released, the
 * route-control pylon (warning, stopped, completed), a safe partition restored, the Isolation Lock
 * and Emergency Re-seal warnings, the Council handoff, an archive token (warning, stopped,
 * secured), the special recovery, Wenshou's guidance strip and recovery relay, the Jammer's box,
 * the Shield Controller's field (block, break), a command platform disabled, a route seal
 * (warning, interrupted), a Hub gate secured, the convoy, Rhea's wearable break, the warned baton
 * sweep and grab, Damon's and Han's records attempts, surrender, custody and the choice card.
 *
 * The warnings each have their own interval and timbre, so none is mistaken for another, for a
 * Stage 7 warning or for a music transient: the pylon a rising fourth on triangle, three times;
 * the Isolation Lock a falling major second on square, pulsed; the Emergency Re-seal an octave
 * drop on saw; the archive token a falling minor sixth on sine over a tick; the route seal a low
 * rising fifth on square; the baton sweep a short whoosh after a falling tritone on triangle; the
 * grab two high triangle taps; the records attempts keyboard clicks over a low hum. One Lab group,
 * "Stage 8". The seven ambience beds are the coded beds `amb.stage8.*` of the game's ambience
 * synth.
 */
import { R, type Recipe, beepPair, cloth, grit, iron, leather, wood } from './sfxKit.ts';

const G = 'stage8' as const;

const chord = (
  s: Parameters<Recipe['make']>[0],
  at: number,
  fs: readonly number[],
  step: number,
  dur = 0.32,
) => {
  for (const [i, f] of fs.entries())
    s.tone({ at: at + i * step, dur, f0: f, wave: 'sine', gain: 0.1, release: dur / 2 });
};

export const STAGE8_RECIPES: readonly Recipe[] = [
  // ---- The order and the exits ----------------------------------------------------------------
  R('sfx.peace.order-authenticated', G, 'confirm', 1200, 'The lawful order is verified', (s) => {
    wood(s, 0, 260, 0.14, 0.2);
    chord(s, 0.12, [523, 659, 784, 1047], 0.14, 0.6);
  }),
  R('sfx.peace.exit-released', G, 'confirm', 800, 'An exit door is released', (s) => {
    iron(s, 0, 1100, 0.12, 0.2, 24);
    s.noise({ at: 0.12, dur: 0.4, c0: 600, c1: 1400, q: 0.8, gain: 0.07, release: 0.15 });
    s.tone({ at: 0.3, dur: 0.3, f0: 880, wave: 'tri', gain: 0.08, release: 0.15 });
  }),
  // ---- The cohorts ----------------------------------------------------------------------------
  R(
    'sfx.peace.pylon-warn',
    G,
    'critical',
    1000,
    'Warning: someone is at a route-control pylon',
    (s) => {
      for (const at of [0, 0.3, 0.6]) beepPair(s, at, 72, 77, 0.12, 0.08);
    },
  ),
  R('sfx.peace.pylon-stop', G, 'confirm', 600, 'The pylon is stopped', (s) => {
    s.tone({ dur: 0.22, f0: 520, f1: 260, wave: 'tri', gain: 0.1, release: 0.08 });
    iron(s, 0.16, 1600, 0.09, 0.18, 30);
  }),
  R('sfx.peace.pylon-done', G, 'critical', 900, 'A pylon completes: the route slows down', (s) => {
    s.tone({ dur: 0.5, f0: 392, f1: 294, wave: 'saw', gain: 0.07, attack: 0.02, release: 0.2 });
    s.thud({ at: 0.45, f0: 120, f1: 70, dur: 0.18, gain: 0.14 });
  }),
  R('sfx.peace.partition', G, 'confirm', 900, 'A safe partition is restored', (s) => {
    grit(s, 0, 0.35, 0.05, 160);
    iron(s, 0.36, 900, 0.1, 0.25, 20);
    s.tone({ at: 0.45, dur: 0.35, f0: 659, wave: 'sine', gain: 0.09, release: 0.18 });
  }),
  R(
    'sfx.peace.isolation-warn',
    G,
    'critical',
    1000,
    'Warning: the Isolation Lock is closing',
    (s) => {
      for (const at of [0, 0.25, 0.5]) {
        s.tone({ at, dur: 0.1, f0: 698, wave: 'square', gain: 0.1, release: 0.03 });
        s.tone({ at: at + 0.11, dur: 0.11, f0: 622, wave: 'square', gain: 0.1, release: 0.04 });
      }
    },
  ),
  R(
    'sfx.peace.reseal-warn',
    G,
    'critical',
    900,
    'Warning: an Emergency Re-seal is starting',
    (s) => {
      for (const at of [0, 0.4]) {
        s.tone({ at, dur: 0.14, f0: 932, wave: 'saw', gain: 0.08, release: 0.04 });
        s.tone({ at: at + 0.16, dur: 0.18, f0: 466, wave: 'saw', gain: 0.08, release: 0.06 });
      }
    },
  ),
  R('sfx.peace.handoff', G, 'confirm', 1000, 'The Council takes the group to safety', (s) => {
    cloth(s, 0, 0.2, 0.1);
    chord(s, 0.2, [392, 494, 587, 784], 0.12);
  }),
  // ---- The archive ----------------------------------------------------------------------------
  R(
    'sfx.peace.token-warn',
    G,
    'critical',
    1000,
    'Warning: an archive token is being spent',
    (s) => {
      for (const at of [0, 0.45]) {
        s.noise({ at, dur: 0.02, c0: 4000, q: 1, gain: 0.12, attack: 0.001, release: 0.015 });
        s.tone({ at: at + 0.02, dur: 0.16, f0: 1047, wave: 'sine', gain: 0.11, release: 0.05 });
        s.tone({ at: at + 0.2, dur: 0.2, f0: 659, wave: 'sine', gain: 0.11, release: 0.08 });
      }
    },
  ),
  R('sfx.peace.token-stop', G, 'confirm', 600, 'The token attempt is stopped', (s) => {
    s.tone({ dur: 0.2, f0: 330, f1: 165, wave: 'saw', gain: 0.08, release: 0.08 });
    leather(s, 0.15, 0.12, 0.1);
  }),
  R('sfx.peace.token-secured', G, 'confirm', 900, 'An archive token is secured', (s) => {
    wood(s, 0, 340, 0.15, 0.22);
    chord(s, 0.14, [587, 740, 880], 0.12);
  }),
  R(
    'sfx.peace.special-recovery',
    G,
    'confirm',
    1300,
    'The special recovery restores the record',
    (s) => {
      s.noise({ dur: 0.5, c0: 900, c1: 3600, q: 2, gain: 0.07, attack: 0.1, release: 0.15 });
      chord(s, 0.4, [494, 622, 740, 988], 0.1, 0.7);
    },
  ),
  // ---- Wenshou and the force's equipment -------------------------------------------------------
  R('sfx.peace.wenshou-guidance', G, 'confirm', 900, 'Wenshou lights its guidance strip', (s) => {
    for (const [i, f] of [1319, 1568, 1760].entries())
      s.tone({ at: i * 0.09, dur: 0.16, f0: f, wave: 'tri', gain: 0.06, release: 0.08 });
    s.tone({
      at: 0.3,
      dur: 0.5,
      f0: 220,
      f1: 260,
      wave: 'saw',
      gain: 0.04,
      attack: 0.05,
      release: 0.1,
    });
  }),
  R('sfx.peace.wenshou-relay', G, 'confirm', 1000, 'Wenshou opens its recovery relay', (s) => {
    s.tone({ dur: 0.6, f0: 440, f1: 880, wave: 'sine', gain: 0.08, attack: 0.1, release: 0.2 });
    iron(s, 0.55, 2200, 0.07, 0.2, 40);
  }),
  R('sfx.peace.jammer-box', G, 'critical', 800, "A Systems Jammer's box crackles", (s) => {
    s.tone({
      dur: 0.75,
      f0: 150,
      wave: 'saw',
      gain: 0.05,
      attack: 0.05,
      release: 0.1,
      vib: 0.05,
      vibRate: 9,
    });
    grit(s, 0, 0.75, 0.05, 900);
  }),
  R('sfx.peace.field-block', G, 'contact', 500, "The Shield Controller's field blocks", (s) => {
    s.tone({ dur: 0.16, f0: 1175, f1: 880, wave: 'tri', gain: 0.1, release: 0.06 });
    s.thud({ at: 0, f0: 150, f1: 85, dur: 0.12, gain: 0.18 });
  }),
  R('sfx.peace.field-break', G, 'critical', 900, "The Shield Controller's field breaks", (s) => {
    s.noise({ dur: 0.45, c0: 4400, c1: 900, q: 1.4, gain: 0.13, attack: 0.005, release: 0.2 });
    s.tone({ at: 0.05, dur: 0.5, f0: 880, f1: 196, wave: 'tri', gain: 0.1, release: 0.2 });
  }),
  R('sfx.peace.platform-off', G, 'confirm', 900, 'A command platform is switched off', (s) => {
    s.tone({ dur: 0.6, f0: 660, f1: 110, wave: 'saw', gain: 0.07, release: 0.2 });
    iron(s, 0.5, 700, 0.1, 0.25, 18);
  }),
  // ---- The Yard and the Hub -------------------------------------------------------------------
  R('sfx.peace.seal-warn', G, 'critical', 1000, 'Warning: a route seal is being set', (s) => {
    for (const at of [0, 0.42]) {
      s.tone({ at, dur: 0.16, f0: 147, wave: 'square', gain: 0.1, release: 0.04 });
      s.tone({ at: at + 0.18, dur: 0.2, f0: 220, wave: 'square', gain: 0.1, release: 0.06 });
    }
  }),
  R('sfx.peace.seal-stop', G, 'confirm', 600, 'The route seal is interrupted', (s) => {
    s.tone({ dur: 0.2, f0: 220, f1: 330, wave: 'tri', gain: 0.1, release: 0.08 });
    iron(s, 0.18, 1300, 0.09, 0.2, 30);
  }),
  R('sfx.peace.gate-secured', G, 'confirm', 900, 'A Hub gate is secured', (s) => {
    iron(s, 0, 600, 0.13, 0.3, 16);
    s.thud({ at: 0.02, f0: 130, f1: 75, dur: 0.14, gain: 0.15 });
    chord(s, 0.25, [440, 554, 659], 0.11);
  }),
  R('sfx.peace.convoy', G, 'ambience', 1500, 'The convoy rolls past', (s) => {
    s.noise({ dur: 1.4, c0: 220, c1: 420, q: 0.9, gain: 0.1, attack: 0.5, release: 0.6 });
    s.tone({
      dur: 1.4,
      f0: 70,
      f1: 85,
      wave: 'saw',
      gain: 0.05,
      attack: 0.5,
      release: 0.6,
    });
  }),
  // ---- Rhea Calder ----------------------------------------------------------------------------
  R('sfx.peace.wearable-break', G, 'critical', 900, "One of Rhea's wearables breaks", (s) => {
    s.noise({ dur: 0.25, c0: 3800, c1: 1500, q: 1.6, gain: 0.12, attack: 0.003, release: 0.12 });
    iron(s, 0.05, 1900, 0.1, 0.3, 22);
    s.tone({ at: 0.25, dur: 0.5, f0: 740, f1: 370, wave: 'sine', gain: 0.08, release: 0.2 });
  }),
  R('sfx.peace.baton-warn', G, 'critical', 900, "Warning: Rhea's baton is about to sweep", (s) => {
    s.tone({ dur: 0.14, f0: 831, wave: 'tri', gain: 0.1, release: 0.04 });
    s.tone({ at: 0.16, dur: 0.18, f0: 587, wave: 'tri', gain: 0.1, release: 0.06 });
    s.noise({ at: 0.42, dur: 0.3, c0: 1200, c1: 3000, q: 1.2, gain: 0.08, release: 0.1 });
  }),
  R('sfx.peace.grab-warn', G, 'critical', 600, 'Warning: Rhea is about to grab', (s) => {
    s.tone({ dur: 0.07, f0: 1661, wave: 'tri', gain: 0.1, release: 0.03 });
    s.tone({ at: 0.12, dur: 0.07, f0: 1661, wave: 'tri', gain: 0.1, release: 0.03 });
    cloth(s, 0.24, 0.2, 0.08);
  }),
  // ---- Damon and Han --------------------------------------------------------------------------
  R('sfx.peace.records-attempt', G, 'critical', 900, 'Someone tries to move the records', (s) => {
    s.tone({ dur: 0.8, f0: 110, wave: 'sine', gain: 0.06, attack: 0.05, release: 0.1 });
    for (const at of [0.05, 0.17, 0.26, 0.4, 0.52, 0.61])
      s.noise({ at, dur: 0.02, c0: 3200, q: 2, gain: 0.08, attack: 0.001, release: 0.015 });
  }),
  R('sfx.peace.surrender', G, 'confirm', 600, 'A member of the force gives up', (s) => {
    cloth(s, 0, 0.2, 0.12);
    s.tone({ at: 0.2, dur: 0.3, f0: 587, f1: 554, wave: 'sine', gain: 0.1, release: 0.15 });
  }),
  R('sfx.peace.custody', G, 'confirm', 900, 'Taken into custody, unhurt', (s) => {
    cloth(s, 0, 0.18, 0.1);
    chord(s, 0.2, [587, 740, 880], 0.13);
  }),
  R('sfx.peace.choice', G, 'ui', 500, 'A choice card is picked', (s) => {
    wood(s, 0, 420, 0.1, 0.15);
    s.tone({ at: 0.06, dur: 0.3, f0: 784, wave: 'sine', gain: 0.08, release: 0.15 });
  }),
];

/** The seven ambience beds (spec §27.5), by place (M40b to M40e play them on the route). */
export const STAGE8_AMBIENCE_BEDS = [
  'amb.stage8.riverside',
  'amb.stage8.atrium-light',
  'amb.stage8.care-hush',
  'amb.stage8.data-spine',
  'amb.stage8.ops-yard',
  'amb.stage8.hub-hall',
  'amb.stage8.command-floor',
] as const;
