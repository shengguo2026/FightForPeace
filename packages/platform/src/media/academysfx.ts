/**
 * M35a Academy sound effects made in code (lesson J1; plan decision 11, review 23 §6): the
 * training yard's small palette. A soft practice-bell tap marks a lesson phase change, the
 * padded stick meets a guard or a body with a dull thump (never a crack), the Sparring
 * Partner falls onto a straw mat, and the try-again tone is two rising notes on the bell,
 * encouraging, never a buzzer. One Lab group, "Academy". The score (*Stone and Current*) is
 * delivered music; these are the yard's own sounds.
 */
import { F4, R, type Recipe, bodyFall, cloth, hz, wood } from './sfxKit.ts';

const G = 'academy' as const;

/** The practice bell's partials (a small bronze bell, struck softly). */
function bell(
  s: Parameters<Recipe['make']>[0],
  at: number,
  f: number,
  gain: number,
  dur = 1.4,
): void {
  s.modal({
    at,
    f,
    modes: [
      [1, 1, 2.2],
      [2.76, 0.42, 3.4],
      [5.4, 0.18, 5.5],
      [8.9, 0.06, 8],
    ],
    gain,
    dur,
    click: gain * 0.15,
  });
}

export const ACADEMY_RECIPES: readonly Recipe[] = [
  R('sfx.ac.bell', G, 'ui', 1500, 'The practice bell: a lesson phase begins', (s) => {
    bell(s, 0, hz(F4 + 12), 0.5);
  }),
  R('sfx.ac.stick', G, 'contact', 380, 'The padded practice stick meets a guard or a body', (s) => {
    s.thud({ at: 0, f0: 190, f1: 110, dur: 0.12, gain: 0.55 });
    s.noise({ at: 0, dur: 0.09, c0: 900, q: 0.8, gain: 0.35, decay: 40 });
    cloth(s, 0.005, 0.1, 0.25);
  }),
  R('sfx.ac.mat', G, 'contact', 650, 'The Sparring Partner falls onto a straw mat', (s) => {
    bodyFall(s, 0.02, 0.5);
    s.noise({ at: 0.03, dur: 0.35, c0: 1500, c1: 700, q: 0.7, gain: 0.25, decay: 9 });
  }),
  R('sfx.ac.retry', G, 'ui', 1300, 'Try again: two rising bell notes, encouraging', (s) => {
    bell(s, 0, hz(F4 + 7), 0.3, 0.9);
    bell(s, 0.22, hz(F4 + 12), 0.34, 1.0);
  }),
  R('sfx.ac.staff', G, 'ui', 420, 'Master Liang sets his staff down on the stone', (s) => {
    wood(s, 0, 260, 0.45, 0.3);
    s.noise({ at: 0, dur: 0.04, c0: 3000, q: 1.2, gain: 0.2, decay: 80 });
  }),
];
