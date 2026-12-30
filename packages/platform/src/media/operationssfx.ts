/**
 * M41a Random Operations sound effects made in code (lesson J1; review 35 RO-27; plan
 * docs/superpowers/plans/2026-12-30-m41a-random-operations-frame-and-generator.md, decision 7).
 * The palette is the village civil-protection duty room: a call card pinned to the cork board,
 * paper and a pencil, a desk radio's squelch, the transport case's latches, and the field's
 * extraction post. Family `sfx.ops.*` (letters only, lesson AU3).
 *
 * The objective warning (a warned objective channel, spec §19.3) has its own interval and timbre,
 * so it is never mistaken for another warning or a music transient: a falling major sixth on a
 * soft square with a radio crackle, unlike the M30 rescue alarm and every stage's warnings. The
 * board sounds sit in the `ui` category. One Lab group, "Operations". The ambience bed (rain on the
 * window, a faint radio hiss, the lamp hum) is the coded bed `amb.ops.duty-room` of the game's
 * ambience synth; an operation itself uses its arena's existing bed (spec §19.5).
 */
import { R, type Recipe, cloth, iron, leather, wood } from './sfxKit.ts';

const G = 'operations' as const;

export const OPERATIONS_RECIPES: readonly Recipe[] = [
  // ---- The board --------------------------------------------------------------------------------
  R('sfx.ops.card-pin', G, 'ui', 400, 'A call card is pinned to the cork board', (s) => {
    s.noise({ dur: 0.06, c0: 3200, q: 1.5, gain: 0.12, decay: 40 });
    wood(s, 0.05, 900, 0.16, 0.18);
    iron(s, 0.06, 4200, 0.05, 0.12, 40);
  }),
  R('sfx.ops.generate', G, 'ui', 800, 'Generate: the operation is drawn up', (s) => {
    // Pencil strokes on paper, then a card pinned and a soft rising pair.
    for (let i = 0; i < 4; i += 1)
      s.noise({ at: i * 0.07, dur: 0.06, c0: 2600 + i * 200, q: 3, gain: 0.07, bell: 0.5 });
    wood(s, 0.3, 880, 0.14, 0.16);
    s.chime(0.36, 72, 0.14, 6);
    s.chime(0.5, 79, 0.14, 6);
  }),
  R(
    'sfx.ops.regenerate',
    G,
    'ui',
    700,
    'Regenerate: the card is turned over for a new draw',
    (s) => {
      cloth(s, 0, 0.16, 0.1);
      s.noise({ at: 0.05, dur: 0.18, c0: 1800, c1: 4200, q: 2, gain: 0.08, bell: 0.5 });
      wood(s, 0.28, 820, 0.12, 0.16);
      s.chime(0.34, 76, 0.12, 6);
    },
  ),
  R('sfx.ops.briefing', G, 'confirm', 800, 'Briefing confirmed', (s) => {
    leather(s, 0, 0.1, 0.1);
    s.chime(0.08, 67, 0.16, 5);
    s.chime(0.22, 72, 0.16, 5);
    s.chime(0.36, 76, 0.14, 4);
  }),
  R('sfx.ops.saved', G, 'ui', 600, 'Operation saved', (s) => {
    s.noise({ dur: 0.12, c0: 2000, q: 2, gain: 0.06, bell: 0.5 });
    s.chime(0.1, 74, 0.14, 6);
    s.chime(0.22, 81, 0.12, 6);
  }),
  R('sfx.ops.code-copied', G, 'ui', 400, 'Operation code copied', (s) => {
    s.tone({ dur: 0.05, f0: 1760, wave: 'tri', gain: 0.08, release: 0.02 });
    s.tone({ at: 0.08, dur: 0.07, f0: 2349, wave: 'tri', gain: 0.07, release: 0.03 });
  }),
  // ---- Defeat -----------------------------------------------------------------------------------
  R('sfx.ops.wave-start', G, 'confirm', 900, 'A wave begins', (s) => {
    s.thud({ f0: 90, f1: 55, dur: 0.3, gain: 0.22 });
    s.thud({ at: 0.32, f0: 95, f1: 55, dur: 0.3, gain: 0.24 });
    s.tone({ at: 0.32, dur: 0.4, f0: 220, wave: 'tri', gain: 0.07, release: 0.2 });
  }),
  R('sfx.ops.wave-cleared', G, 'confirm', 900, 'The wave is cleared', (s) => {
    s.chime(0, 69, 0.16, 4);
    s.chime(0.14, 74, 0.16, 4);
    s.chime(0.28, 78, 0.14, 3);
  }),
  R('sfx.ops.cache-chosen', G, 'confirm', 700, 'A supply cache is chosen', (s) => {
    iron(s, 0, 1600, 0.12, 0.2, 30);
    iron(s, 0.12, 1900, 0.1, 0.18, 30);
    wood(s, 0.2, 340, 0.18, 0.3);
    s.chime(0.32, 76, 0.12, 5);
  }),
  // ---- Safeguard --------------------------------------------------------------------------------
  R(
    'sfx.ops.objective-warning',
    G,
    'critical',
    800,
    'Warning: someone is going for the protected target',
    (s) => {
      s.noise({ dur: 0.08, c0: 2400, q: 1.2, gain: 0.06, decay: 25 });
      s.tone({
        at: 0.06,
        dur: 0.18,
        f0: 880,
        wave: 'square',
        gain: 0.07,
        attack: 0.01,
        release: 0.05,
      });
      s.tone({
        at: 0.28,
        dur: 0.26,
        f0: 523,
        wave: 'square',
        gain: 0.07,
        attack: 0.01,
        release: 0.08,
      });
      s.tone({ at: 0.06, dur: 0.48, f0: 110, wave: 'sine', gain: 0.08, release: 0.1 });
    },
  ),
  R('sfx.ops.stabilized', G, 'confirm', 900, 'The target is stabilized', (s) => {
    s.noise({ dur: 0.4, c0: 600, c1: 1400, q: 1, gain: 0.05, bell: 0.5 });
    s.chime(0.12, 64, 0.15, 3);
    s.chime(0.3, 71, 0.15, 3);
  }),
  R('sfx.ops.extraction-tick', G, 'confirm', 500, 'Extraction progresses a quarter', (s) => {
    iron(s, 0, 2600, 0.08, 0.2, 20);
    s.tone({ at: 0.02, dur: 0.18, f0: 1319, wave: 'sine', gain: 0.07, release: 0.1 });
  }),
  R('sfx.ops.responders', G, 'confirm', 1400, 'The responders arrive', (s) => {
    // Footsteps on gravel and a transport case lifted, then a warm settled pair.
    for (let i = 0; i < 4; i += 1)
      s.noise({ at: i * 0.22, dur: 0.08, c0: 900, q: 1.5, gain: 0.08, decay: 30 });
    iron(s, 0.8, 1500, 0.08, 0.2, 30);
    s.chime(0.9, 67, 0.14, 3);
    s.chime(1.05, 74, 0.14, 3);
  }),
];

/** The duty-room bed under the board (rain on the window, radio hiss, the lamp hum). */
export const OPERATIONS_AMBIENCE_BEDS = ['amb.ops.duty-room'] as const;
