/**
 * M33a *No Escape at Reedwater* sound effects made in code (lesson J1; M33a plan decision
 * 18). The palette is the working river crossing: the reinforcement relay, the cargo winch,
 * the crane and cargo, the motorbikes (no crash sounds), safety barriers, the restraint strap
 * and check, the ferry bell and horn, ropes and water, live custody, intimidation and Lin
 * Lan's open palm and lock. The relay, winch, bike, civilian, custody and gate warnings stay
 * distinct from each other and from music transients (spec §23): each has its own interval
 * and timbre. One Lab group, "Reedwater".
 */
import {
  A4,
  D5,
  F4,
  F5,
  G4,
  R,
  type Recipe,
  beepPair,
  bodyFall,
  cloth,
  grit,
  grunt,
  iron,
  leather,
  ropeZip,
  shout,
  whistle,
  wood,
} from './sfxKit.ts';

export const REEDWATER_RECIPES: readonly Recipe[] = [
  // ---- Lin Lan ---------------------------------------------------------------------------
  R('sfx.rw.lin-palm', 'reedwater', 'contact', 220, "Lin Lan's open palm connects", (s) => {
    s.thud({ f0: 210, f1: 120, dur: 0.1, gain: 0.6 });
    cloth(s, 0, 0.08, 0.4);
    s.noise({ dur: 0.04, c0: 2600, q: 0.9, gain: 0.25, decay: 60 });
  }),
  R(
    'sfx.rw.lin-lock',
    'reedwater',
    'contact',
    380,
    "Warden's Lock: the joint lock settles",
    (s) => {
      leather(s, 0, 0.18, 0.4);
      cloth(s, 0.05, 0.2, 0.35);
      s.thud({ at: 0.12, f0: 140, dur: 0.12, gain: 0.45 });
    },
  ),
  R('sfx.rw.lin-water', 'reedwater', 'contact', 420, 'Still Water: the current turns', (s) => {
    s.whoosh({ dur: 0.38, c0: 300, c1: 1400, gain: 0.55, q: 1.1, skew: 0.7 });
    s.noise({ at: 0.05, dur: 0.3, c0: 900, c1: 500, q: 1.6, gain: 0.25, bell: 0.7 });
  }),
  // ---- Custody Arsenal -------------------------------------------------------------------
  R('sfx.rw.hook-swing', 'reedwater', 'weapon', 300, 'Mooring Hook sweep or check', (s) => {
    s.whoosh({ dur: 0.26, c0: 520, c1: 1350, gain: 0.7, q: 1.3 });
    iron(s, 0.2, 960, 0.07, 0.2, 16);
  }),
  R(
    'sfx.rw.hook-pull',
    'reedwater',
    'debris',
    520,
    'Mooring Hook pulls a line, barrier or cargo',
    (s) => {
      iron(s, 0, 820, 0.18, 0.3, 12);
      ropeZip(s, 0.05, 0.35, 0.35, 700, 1800);
      wood(s, 0.36, 300, 0.35, 0.15);
    },
  ),
  R(
    'sfx.rw.baton-flick',
    'reedwater',
    'weapon',
    200,
    'Restraint Baton flicks open and strikes',
    (s) => {
      iron(s, 0, 2100, 0.2, 0.12, 30);
      s.whoosh({ dur: 0.15, c0: 1500, c1: 3000, gain: 0.5, q: 2 });
    },
  ),
  R('sfx.rw.glance', 'reedwater', 'confirm', 260, 'A tool glances off (the deny list)', (s) => {
    s.thud({ f0: 320, f1: 260, dur: 0.06, gain: 0.35 });
    s.tone({ at: 0.02, dur: 0.18, f0: 560, f1: 430, wave: 'tri', gain: 0.18, release: 0.08 });
  }),
  // ---- Live custody ----------------------------------------------------------------------
  R('sfx.rw.resolve-break', 'reedwater', 'critical', 600, 'A key target’s Resolve breaks', (s) => {
    s.tone({ dur: 0.5, f0: 330, f1: 220, wave: 'tri', gain: 0.3, attack: 0.01, release: 0.2 });
    bodyFall(s, 0.18, 0.5);
  }),
  R(
    'sfx.rw.restrain-strap',
    'reedwater',
    'confirm',
    520,
    'The restraint strap is wrapped and fastened',
    (s) => {
      cloth(s, 0, 0.22, 0.45);
      leather(s, 0.2, 0.15, 0.4);
      s.noise({ at: 0.38, dur: 0.06, c0: 3200, q: 3, gain: 0.3, decay: 40 });
    },
  ),
  R(
    'sfx.rw.restrain-check',
    'reedwater',
    'confirm',
    300,
    'The restraint is checked (secure)',
    (s) => {
      s.tone({ dur: 0.08, f0: 880, wave: 'sine', gain: 0.22 });
      s.tone({ at: 0.1, dur: 0.14, f0: 1320, wave: 'sine', gain: 0.2, release: 0.06 });
    },
  ),
  R(
    'sfx.rw.custody-handoff',
    'reedwater',
    'confirm',
    700,
    'Custody documented and handed off',
    (s) => {
      s.chime(0, D5, 0.18, 5);
      s.chime(0.16, A4 + 12, 0.16, 5);
      grit(s, 0.3, 0.3, 0.12, 400);
    },
  ),
  R(
    'sfx.rw.group-surrender',
    'reedwater',
    'crowd',
    500,
    'Band members surrender into group custody',
    (s) => {
      cloth(s, 0, 0.3, 0.35);
      grunt(s, 0.05, 0.3, 0.3, 120);
    },
  ),
  // ---- Ledger assets ---------------------------------------------------------------------
  R(
    'sfx.rw.relay-warn',
    'reedwater',
    'critical',
    520,
    'Relay commit warning (radio crackle and two-tone)',
    (s) => {
      s.crackle({ dur: 0.25, rate: 900, c: 2400, gain: 0.25, decay: 6 });
      beepPair(s, 0.2, F5, D5, 0.3, 0.08);
    },
  ),
  R(
    'sfx.rw.relay-used',
    'reedwater',
    'critical',
    700,
    'Relay used: reinforcements are called',
    (s) => {
      for (let i = 0; i < 3; i += 1)
        s.tone({ at: i * 0.18, dur: 0.12, f0: 990, wave: 'square', gain: 0.12, release: 0.03 });
      s.crackle({ at: 0.5, dur: 0.18, rate: 700, c: 2000, gain: 0.2, decay: 8 });
    },
  ),
  R(
    'sfx.rw.winch-warn',
    'reedwater',
    'critical',
    700,
    'Winch commit warning (ratchet and clank)',
    (s) => {
      s.creak({ dur: 0.55, r0: 18, r1: 26, f: 1400, q: 6, gain: 0.45, bell: 0.4 });
      iron(s, 0.5, 520, 0.35, 0.3, 10);
    },
  ),
  R('sfx.rw.winch-used', 'reedwater', 'critical', 800, 'Winch used: a cover rises', (s) => {
    s.creak({ dur: 0.6, r0: 26, r1: 12, f: 1100, q: 6, gain: 0.4 });
    s.thud({ at: 0.6, f0: 90, f1: 50, dur: 0.18, gain: 0.7 });
  }),
  R(
    'sfx.rw.asset-disabled',
    'reedwater',
    'confirm',
    450,
    'An asset is interrupted (Disabled)',
    (s) => {
      iron(s, 0, 1300, 0.25, 0.25, 14);
      s.tone({ at: 0.06, dur: 0.3, f0: 440, f1: 260, wave: 'tri', gain: 0.22, release: 0.1 });
    },
  ),
  // ---- Bikes and barriers ----------------------------------------------------------------
  R('sfx.rw.bike-pass', 'reedwater', 'weapon', 900, 'A motorbike passes along the lane', (s) => {
    s.tone({ dur: 0.85, f0: 70, f1: 110, wave: 'saw', gain: 0.25, bell: 0.6 });
    s.noise({ dur: 0.85, c0: 300, c1: 900, q: 1.2, gain: 0.3, bell: 0.6 });
  }),
  R('sfx.rw.bike-warn', 'reedwater', 'critical', 400, 'Bike charge warning (horn)', (s) => {
    s.tone({ dur: 0.3, f0: 420, wave: 'square', gain: 0.18, attack: 0.01, release: 0.05 });
    s.tone({ dur: 0.3, f0: 530, wave: 'square', gain: 0.14, attack: 0.01, release: 0.05 });
  }),
  R('sfx.rw.bike-stop', 'reedwater', 'debris', 600, 'A bike brakes and stops (no crash)', (s) => {
    s.noise({ dur: 0.4, c0: 2500, c1: 1200, q: 4, gain: 0.3, decay: 3 });
    s.tone({ dur: 0.5, f0: 110, f1: 45, wave: 'saw', gain: 0.18, release: 0.2 });
  }),
  R('sfx.rw.barrier', 'reedwater', 'debris', 420, 'A safety barrier extends or folds', (s) => {
    iron(s, 0, 700, 0.25, 0.35, 10);
    s.creak({ dur: 0.3, r0: 40, f: 900, q: 4, gain: 0.25 });
  }),
  R(
    'sfx.rw.gate-warn',
    'reedwater',
    'critical',
    800,
    'Emergency gate warning (bell and drag)',
    (s) => {
      s.chime(0, G4 + 12, 0.25, 3);
      s.chime(0.28, G4 + 12, 0.25, 3);
      grit(s, 0.1, 0.6, 0.2, 300);
    },
  ),
  R('sfx.rw.gate-slam', 'reedwater', 'debris', 700, 'The emergency gate closes', (s) => {
    s.thud({ f0: 80, f1: 40, dur: 0.3, gain: 0.9 });
    iron(s, 0, 300, 0.4, 0.6, 6);
  }),
  // ---- District -------------------------------------------------------------------------
  R('sfx.rw.ferry-bell', 'reedwater', 'ambience', 1400, 'Ferry bell', (s) => {
    s.chime(0, F4 + 12, 0.3, 2.2);
    s.chime(0.6, F4 + 12, 0.25, 2.2);
  }),
  R('sfx.rw.ferry-horn', 'reedwater', 'ambience', 1500, 'Ferry horn (distant)', (s) => {
    s.tone({ dur: 1.4, f0: 155, wave: 'saw', gain: 0.2, attack: 0.15, release: 0.4 });
    s.tone({ dur: 1.4, f0: 233, wave: 'saw', gain: 0.12, attack: 0.15, release: 0.4 });
    s.echo(0.18, 0.3, 0.3);
  }),
  R('sfx.rw.water-lap', 'reedwater', 'ambience', 1200, 'Water lapping at the quay', (s) => {
    for (let i = 0; i < 3; i += 1)
      s.noise({ at: i * 0.35, dur: 0.4, c0: 500, c1: 260, q: 1.5, gain: 0.25, bell: 0.8 });
  }),
  R('sfx.rw.rope', 'reedwater', 'debris', 500, 'A mooring line runs and snaps taut', (s) => {
    ropeZip(s, 0, 0.35, 0.4);
    s.thud({ at: 0.38, f0: 180, dur: 0.08, gain: 0.4 });
  }),
  R('sfx.rw.crane', 'reedwater', 'debris', 900, 'Crane cargo swings and lands', (s) => {
    s.creak({ dur: 0.5, r0: 30, r1: 20, f: 700, q: 5, gain: 0.3 });
    wood(s, 0.6, 180, 0.7, 0.3);
  }),
  R(
    'sfx.rw.civilian-warn',
    'reedwater',
    'critical',
    500,
    'Civilians in the way (steward whistle)',
    (s) => {
      whistle(s, 0, 0.18, 2600, 2900, 0.3);
      whistle(s, 0.24, 0.2, 2600, 2900, 0.3);
    },
  ),
  R(
    'sfx.rw.intimidate',
    'reedwater',
    'crowd',
    600,
    'A shout and a shield bang to scare the stalls',
    (s) => {
      shout(s, 0, 0.4);
      wood(s, 0.25, 220, 0.6, 0.25);
    },
  ),
];
