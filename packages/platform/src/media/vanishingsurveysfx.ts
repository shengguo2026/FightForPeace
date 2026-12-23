/**
 * M37a *The Vanishing Survey* sound effects made in code (lesson J1; spec §29, §34.6 VS-25;
 * plan decision 9). The palette is the civil-works survey: case latches and the inspection
 * card, the mark and its correction, the recovery tag and Council custody, the carriers'
 * pickup, drop and advance, the Hook Runner's drag, the Case Rigger's harness, the Forger's
 * sleeve, the Surveyor's Tripod and the Salvage Pry Bar, the Case Guard, the cable cars, the
 * yard crane, the market shutters, the counterweight, the station lift and its safety brake,
 * and the evacuation whistle.
 *
 * Every evidence sound (inspect, mark, correction) is the same for a genuine case and a decoy
 * (§29): no sound tells a case's identity. The warnings each have their own interval and
 * timbre, so none is mistaken for another or for a music transient: Rough Transfer a falling
 * second on saw, Hook drag a level triple tick on sine, crane swing a slow rising fifth on
 * square, safety brake a falling fourth on triangle. One Lab group,
 * "Vanishing Survey". The five ambience beds (depot hum, yard and tram depot, market murmur
 * without words, incline wind and cable hum, the empty station) are the coded beds
 * `amb.vanishing-survey.*` of the game's ambience synth.
 */
import { R, type Recipe, cloth, grit, iron, leather, whistle, wood } from './sfxKit.ts';

const G = 'vanishingsurvey' as const;

export const VANISHING_SURVEY_RECIPES: readonly Recipe[] = [
  // ---- Evidence (the same for a genuine case and a decoy, §29) -----------------------------
  R('sfx.vs.inspect-latch', G, 'confirm', 450, 'A case latch is opened for inspection', (s) => {
    iron(s, 0, 1500, 0.14, 0.25, 24);
    iron(s, 0.12, 1180, 0.1, 0.2, 26);
    s.noise({ at: 0.02, dur: 0.05, c0: 3800, q: 2, gain: 0.08, decay: 60 });
  }),
  R('sfx.vs.inspect-card', G, 'ui', 500, 'The evidence card slides open', (s) => {
    s.noise({ dur: 0.28, c0: 2400, c1: 4200, q: 1.2, gain: 0.12, attack: 0.03, release: 0.1 });
    s.tone({ at: 0.22, dur: 0.18, f0: 880, wave: 'sine', gain: 0.08, release: 0.1 });
  }),
  R('sfx.vs.mark', G, 'ui', 400, 'A mark is placed on the evidence card', (s) => {
    wood(s, 0, 900, 0.18, 0.18);
    s.tone({ at: 0.06, dur: 0.15, f0: 660, wave: 'tri', gain: 0.1, release: 0.08 });
  }),
  R('sfx.vs.mark-correct', G, 'ui', 600, 'A wrong mark is struck out and corrected', (s) => {
    s.noise({ dur: 0.18, c0: 1800, c1: 900, q: 1.5, gain: 0.12, release: 0.05 });
    wood(s, 0.24, 900, 0.16, 0.18);
    s.tone({ at: 0.3, dur: 0.16, f0: 587, wave: 'tri', gain: 0.09, release: 0.08 });
  }),
  // ---- Custody -------------------------------------------------------------------------------
  R('sfx.vs.recovery-tag', G, 'confirm', 600, 'A recovery tag clips onto the case', (s) => {
    iron(s, 0, 2100, 0.12, 0.2, 30);
    s.tone({ at: 0.1, dur: 0.12, f0: 784, wave: 'tri', gain: 0.12, release: 0.04 });
    s.tone({ at: 0.22, dur: 0.25, f0: 1175, wave: 'tri', gain: 0.12, release: 0.1 });
  }),
  R('sfx.vs.council-custody', G, 'confirm', 900, 'The case is taken into Council custody', (s) => {
    s.thud({ f0: 140, f1: 70, dur: 0.15, gain: 0.25 });
    for (const [i, f] of [587, 740, 880].entries())
      s.tone({ at: 0.15 + i * 0.14, dur: 0.3, f0: f, wave: 'sine', gain: 0.12, release: 0.15 });
  }),
  R('sfx.vs.advance', G, 'critical', 700, 'A case is carried on to the next link', (s) => {
    s.tone({ dur: 0.16, f0: 523, wave: 'square', gain: 0.1, release: 0.04 });
    s.tone({ at: 0.2, dur: 0.16, f0: 523, wave: 'square', gain: 0.1, release: 0.04 });
    s.noise({ at: 0.2, dur: 0.4, c0: 700, q: 0.8, gain: 0.08, attack: 0.05, release: 0.2 });
  }),
  R('sfx.vs.carrier-pickup', G, 'contact', 500, 'A carrier lifts a case', (s) => {
    leather(s, 0, 0.15, 0.18);
    s.thud({ at: 0.1, f0: 110, f1: 70, dur: 0.12, gain: 0.2 });
    iron(s, 0.14, 900, 0.06, 0.2, 20);
  }),
  R('sfx.vs.safe-drop', G, 'contact', 500, 'A case is set down safely', (s) => {
    s.thud({ f0: 120, f1: 60, dur: 0.14, gain: 0.22 });
    grit(s, 0.03, 0.12, 0.05, 500);
    iron(s, 0.05, 820, 0.05, 0.2, 22);
  }),
  R(
    'sfx.vs.rough-warn',
    G,
    'critical',
    700,
    'Rough Transfer warning: a case is about to be thrown',
    (s) => {
      s.tone({ dur: 0.2, f0: 659, wave: 'saw', gain: 0.17, attack: 0.005, release: 0.05 });
      s.tone({
        at: 0.24,
        dur: 0.28,
        f0: 587,
        wave: 'saw',
        gain: 0.17,
        attack: 0.005,
        release: 0.08,
      });
    },
  ),
  R('sfx.vs.hook-warn', G, 'critical', 600, 'Hook drag warning: a case is being hooked', (s) => {
    for (let i = 0; i < 3; i++)
      s.tone({
        at: i * 0.12,
        dur: 0.06,
        f0: 1480,
        wave: 'sine',
        gain: 0.22,
        attack: 0.003,
        release: 0.02,
      });
  }),
  R(
    'sfx.vs.rigger-harness',
    G,
    'contact',
    700,
    'The Case Rigger buckles a case into the harness',
    (s) => {
      leather(s, 0, 0.2, 0.18);
      iron(s, 0.22, 1300, 0.1, 0.25, 20);
      iron(s, 0.4, 1000, 0.1, 0.25, 20);
    },
  ),
  R('sfx.vs.sleeve-on', G, 'contact', 600, 'The Forger slides a false sleeve over a decoy', (s) => {
    s.noise({ dur: 0.35, c0: 1200, c1: 2200, q: 1, gain: 0.12, attack: 0.04, release: 0.1 });
    cloth(s, 0.3, 0.15, 0.12);
  }),
  R('sfx.vs.sleeve-off', G, 'confirm', 600, 'A false sleeve is pulled off', (s) => {
    s.noise({ dur: 0.3, c0: 2400, c1: 1000, q: 1, gain: 0.13, attack: 0.02, release: 0.1 });
    s.tone({ at: 0.28, dur: 0.2, f0: 740, wave: 'tri', gain: 0.1, release: 0.08 });
  }),
  // ---- The temporary tools (§16) --------------------------------------------------------------
  R('sfx.vs.tripod-pickup', G, 'contact', 500, "A hero picks up the Surveyor's Tripod", (s) => {
    wood(s, 0, 420, 0.16, 0.3);
    iron(s, 0.08, 1700, 0.06, 0.2, 26);
  }),
  R('sfx.vs.tripod-swing', G, 'weapon', 450, 'The Tripod sweeps wide', (s) => {
    s.noise({ dur: 0.3, c0: 600, c1: 1500, q: 1.1, gain: 0.2, bell: 0.5 });
  }),
  R('sfx.vs.tripod-brace', G, 'confirm', 600, 'The Tripod is braced as a barrier', (s) => {
    wood(s, 0, 380, 0.2, 0.3);
    wood(s, 0.08, 460, 0.16, 0.3);
    wood(s, 0.16, 340, 0.16, 0.3);
  }),
  R('sfx.vs.prybar-pickup', G, 'contact', 450, 'A hero picks up the Salvage Pry Bar', (s) => {
    iron(s, 0, 620, 0.12, 0.4, 12);
  }),
  R('sfx.vs.prybar-swing', G, 'weapon', 400, 'The Pry Bar swings', (s) => {
    s.noise({ dur: 0.22, c0: 900, c1: 2200, q: 1.3, gain: 0.2, bell: 0.5 });
  }),
  R('sfx.vs.prybar-pry', G, 'confirm', 800, 'The Pry Bar levers a lock open', (s) => {
    s.creak({ dur: 0.45, r0: 90, r1: 180, f: 900, q: 3, gain: 0.12, bell: 0.5 });
    iron(s, 0.45, 540, 0.16, 0.4, 12);
  }),
  R(
    'sfx.vs.caseguard-block',
    G,
    'contact',
    450,
    'A Case Guard blocks with the case shield',
    (s) => {
      s.thud({ f0: 150, f1: 75, dur: 0.18, gain: 0.33 });
      iron(s, 0, 460, 0.1, 0.35, 12);
    },
  ),
  R('sfx.vs.caseguard-break', G, 'confirm', 800, "The Case Guard's guard is broken", (s) => {
    s.noise({ dur: 0.1, c0: 1600, q: 0.6, gain: 0.28, decay: 25 });
    iron(s, 0.02, 400, 0.14, 0.5, 9);
    s.thud({ at: 0.4, f0: 120, f1: 60, dur: 0.2, gain: 0.25 });
  }),
  // ---- The cableway and the market's machines (never a crash or a fall, §13, §17) -------------
  R('sfx.vs.cart-bell', G, 'critical', 900, 'A cable car rings its bell', (s) => {
    iron(s, 0, 1320, 0.2, 0.8, 5);
    iron(s, 0.3, 1320, 0.16, 0.6, 5);
  }),
  R('sfx.vs.cart-motor', G, 'debris', 1300, 'A cable car runs along the cable', (s) => {
    s.tone({
      dur: 1.25,
      f0: 95,
      wave: 'saw',
      gain: 0.12,
      attack: 0.15,
      release: 0.3,
      vib: 0.03,
      vibRate: 6,
    });
    s.noise({ dur: 1.25, c0: 1800, q: 3, gain: 0.06, attack: 0.15, release: 0.3 });
  }),
  R('sfx.vs.cart-lock', G, 'confirm', 700, 'A cable car locks at its destination', (s) => {
    s.tone({ dur: 0.35, f0: 300, f1: 150, wave: 'tri', gain: 0.12, release: 0.1 });
    iron(s, 0.35, 700, 0.14, 0.3, 14);
  }),
  R('sfx.vs.crane-swing', G, 'debris', 1100, 'The yard crane swings its load', (s) => {
    s.creak({ dur: 1.0, r0: 50, r1: 90, f: 600, q: 3, gain: 0.1, attack: 0.1, release: 0.2 });
    s.tone({ dur: 1.0, f0: 70, wave: 'saw', gain: 0.1, attack: 0.1, release: 0.2 });
  }),
  R('sfx.vs.crane-warn', G, 'critical', 900, 'Crane warning: the load is about to swing', (s) => {
    s.tone({ dur: 0.3, f0: 440, wave: 'square', gain: 0.1, attack: 0.01, release: 0.05 });
    s.tone({ at: 0.36, dur: 0.4, f0: 659, wave: 'square', gain: 0.1, attack: 0.01, release: 0.1 });
  }),
  R('sfx.vs.shutter', G, 'debris', 900, 'A stall shutter rolls down', (s) => {
    for (let i = 0; i < 8; i++) iron(s, i * 0.08, 380 + (i % 2) * 60, 0.06, 0.12, 30);
    s.thud({ at: 0.68, f0: 110, f1: 60, dur: 0.15, gain: 0.2 });
  }),
  R('sfx.vs.counterweight', G, 'debris', 1200, 'The counterweight moves on its rail', (s) => {
    s.tone({ dur: 1.0, f0: 45, f1: 55, wave: 'saw', gain: 0.18, attack: 0.1, release: 0.3 });
    grit(s, 0.05, 0.9, 0.06, 300);
    s.thud({ at: 1.0, f0: 90, f1: 45, dur: 0.18, gain: 0.25 });
  }),
  R('sfx.vs.lift-motor', G, 'debris', 1400, 'The station lift hums as it climbs', (s) => {
    s.tone({ dur: 1.35, f0: 60, f1: 75, wave: 'saw', gain: 0.14, attack: 0.15, release: 0.3 });
    s.tone({ dur: 1.35, f0: 120, f1: 150, wave: 'tri', gain: 0.07, attack: 0.15, release: 0.3 });
  }),
  R('sfx.vs.safety-brake', G, 'critical', 900, 'The lift safety brake catches and holds', (s) => {
    s.tone({ dur: 0.2, f0: 784, wave: 'tri', gain: 0.16, release: 0.05 });
    s.tone({ at: 0.24, dur: 0.3, f0: 587, wave: 'tri', gain: 0.16, release: 0.1 });
    iron(s, 0.5, 520, 0.16, 0.35, 12);
  }),
  R('sfx.vs.evac-whistle', G, 'crowd', 800, 'Pan Yue whistles: the market group moves out', (s) => {
    whistle(s, 0, 0.25, 1800, 2100, 0.16);
    whistle(s, 0.35, 0.35, 1800, 2100, 0.16);
  }),
];

/** The five ambience beds (§29), by area (M37d plays them on the route). */
export const VANISHING_SURVEY_AMBIENCE_BEDS = [
  'amb.vanishing-survey.depot-hum',
  'amb.vanishing-survey.tram-yard',
  'amb.vanishing-survey.market-murmur',
  'amb.vanishing-survey.cable-wind',
  'amb.vanishing-survey.empty-station',
] as const;
