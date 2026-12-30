/**
 * M13 placeholder audio (roadmap placeholder-first policy): until a delivered file with
 * the same logical id is in the manifest, sounds are short synthesized tones and music
 * states are quiet procedural loops in the cue's tempo. Deterministic for an id.
 */
import { SFX_RATE, renderCodedSfx } from '@ffp/platform';

const RATE = 22050;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A tiny deterministic noise source. */
function noise(seed: number): () => number {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) / 4294967296) * 2 - 1;
  };
}

/** Placeholder music loop: a soft chord pad on the bar, plus a pulse whose density rises with the state's intensity. */
export function synthMusic(
  ctx: BaseAudioContext,
  id: string,
  bpm: number,
  beatsPerBar: number,
  bars: number,
): AudioBuffer {
  const beat = 60 / bpm;
  const len = Math.max(1, Math.round(bars * beatsPerBar * beat * RATE));
  const buf = ctx.createBuffer(1, len, RATE);
  const d = buf.getChannelData(0);
  const state = id.split('.').pop() ?? '';
  const intensity = /danger|phase3/.test(state)
    ? 3
    : /combat|phase2/.test(state)
      ? 2
      : /phase1/.test(state)
        ? 2
        : /sting|surrender|victory/.test(state)
          ? 1
          : 0;
  const cueId = id.split('.').slice(0, 3).join('.');
  // A minor-pentatonic root per cue (the five-note village motif lives in the real score).
  const roots = [110, 123.47, 130.81, 146.83, 164.81, 98, 116.54];
  const root = roots[hash(cueId) % roots.length]!;
  const progression = [0, 5, 3, 7]; // semitone shifts per bar
  const motif = [0, 3, 5, 7, 10];
  const semi = (n: number) => Math.pow(2, n / 12);
  const sting = /sting/.test(state);
  for (let i = 0; i < len; i += 1) {
    const t = i / RATE;
    const barT = t / (beat * beatsPerBar);
    const bar = Math.floor(barT);
    const inBar = (barT - bar) * beat * beatsPerBar;
    const shift = progression[bar % progression.length]!;
    const f = root * semi(shift);
    // Pad: root, fifth, minor third above, slow swell per bar.
    const swell = Math.min(1, inBar / 0.6) * Math.min(1, (beat * beatsPerBar - inBar) / 0.4);
    let v =
      0.05 *
      swell *
      (Math.sin(2 * Math.PI * f * t) +
        0.6 * Math.sin(2 * Math.PI * f * 1.5 * t) +
        0.5 * Math.sin(2 * Math.PI * f * semi(15) * t));
    // Motif: one plucked note per beat walking the pentatonic set.
    const b = Math.floor(t / beat);
    const inBeat = t - b * beat;
    const note = root * 2 * semi(motif[(b * 2 + bar) % motif.length]! + (sting ? b * 2 : 0));
    v += 0.06 * Math.exp(-inBeat * 5) * Math.sin(2 * Math.PI * note * t);
    // Pulse: low wooden thump, more often as intensity rises.
    if (intensity > 0) {
      const sub = beat / Math.min(4, intensity * (intensity >= 3 ? 2 : 1));
      const inSub = t % sub;
      v += 0.12 * Math.exp(-inSub * 28) * Math.sin(2 * Math.PI * 70 * inSub);
    }
    d[i] = v;
  }
  // Click-free loop ends.
  const edge = Math.min(len, Math.round(RATE * 0.02));
  for (let i = 0; i < edge; i += 1) {
    d[i]! *= i / edge;
    d[len - 1 - i]! *= i / edge;
  }
  return buf;
}

/** Placeholder sound: a short tone or noise burst shaped by the id's family. */
export function synthSfx(ctx: BaseAudioContext, id: string): AudioBuffer {
  // Sound effects are made in code from their recipes (platform media/codedSfx.ts); the
  // one-tone family placeholder below only plays for an id without a recipe.
  const coded = renderCodedSfx(id);
  if (coded) {
    const b = ctx.createBuffer(1, coded.length, SFX_RATE);
    b.getChannelData(0).set(coded);
    return b;
  }
  const fam = id.split('.')[1] ?? '';
  const variant = id.split('.')[2] ?? '';
  const spec: Record<string, { ms: number; f0: number; f1: number; noise: number; decay: number }> =
    {
      hit: {
        ms: variant === 'heavy' ? 260 : variant === 'medium' ? 180 : 120,
        f0: variant === 'heavy' ? 110 : 180,
        f1: 60,
        noise: 0.6,
        decay: variant === 'heavy' ? 14 : 22,
      },
      guard: { ms: 110, f0: 1400, f1: 900, noise: 0.25, decay: 30 },
      exact: { ms: 380, f0: 1760, f1: 1760, noise: 0, decay: 9 },
      counter: { ms: 320, f0: 660, f1: 1320, noise: 0.1, decay: 10 },
      breaker: { ms: 420, f0: 300, f1: 1200, noise: 0.5, decay: 7 },
      crush: { ms: 300, f0: 220, f1: 90, noise: 0.5, decay: 10 },
      armor: { ms: 160, f0: 520, f1: 480, noise: 0.3, decay: 18 },
      ultimate: { ms: 900, f0: 180, f1: 880, noise: 0.15, decay: 3 },
      team: { ms: 800, f0: 330, f1: 990, noise: 0.15, decay: 3.5 },
      dash: { ms: 120, f0: 400, f1: 200, noise: 0.9, decay: 25 },
      land: { ms: 110, f0: 90, f1: 60, noise: 0.5, decay: 30 },
      knockdown: { ms: 260, f0: 80, f1: 45, noise: 0.6, decay: 14 },
      grab: { ms: 160, f0: 300, f1: 240, noise: 0.4, decay: 18 },
      throw: { ms: 260, f0: 260, f1: 120, noise: 0.5, decay: 12 },
      rescue: { ms: 360, f0: 520, f1: 780, noise: 0, decay: 8 },
      phase: { ms: 1100, f0: 98, f1: 92, noise: 0.1, decay: 2.5 },
      run: { ms: 420, f0: 660, f1: 990, noise: 0, decay: 7 },
      ui: { ms: 60, f0: 900, f1: 900, noise: 0, decay: 50 },
      // M22 Stage 2 placeholders: weapons, warnings, the mounted pursuit.
      weapon: {
        ms: variant === 'burst' ? 420 : variant === 'lance' ? 140 : 220,
        f0: variant === 'lance' ? 900 : 160,
        f1: variant === 'lance' ? 500 : 70,
        noise: variant === 'lance' ? 0.4 : 0.85,
        decay: variant === 'burst' ? 6 : 18,
      },
      warn: { ms: 320, f0: 880, f1: 660, noise: 0, decay: 6 },
      ride: { ms: 300, f0: 140, f1: 70, noise: 0.7, decay: 9 },
    };
  const s = spec[fam] ?? { ms: 150, f0: 500, f1: 500, noise: 0.2, decay: 20 };
  const len = Math.round((s.ms / 1000) * RATE);
  const buf = ctx.createBuffer(1, len, RATE);
  const d = buf.getChannelData(0);
  const rnd = noise(hash(id));
  let phase = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / RATE;
    const k = i / len;
    const f = s.f0 + (s.f1 - s.f0) * k;
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.exp(-t * s.decay) * Math.min(1, i / 40);
    d[i] = 0.5 * env * ((1 - s.noise) * Math.sin(phase) + s.noise * rnd());
  }
  return buf;
}

/**
 * M22 placeholder ambience bed (6 s, seamless): filtered noise shaped by the id's kind
 * (aeration bubbles, pump hum, irrigation drip, ventilation, night road with a distant
 * engine, night yard with insects). Quiet on purpose: it sits under music and speech.
 */
export function synthAmbience(ctx: BaseAudioContext, id: string): AudioBuffer {
  const len = RATE * 6;
  const edge = Math.round(RATE * 0.05);
  const buf = ctx.createBuffer(1, len, RATE);
  const d = new Float32Array(len + edge);
  const rnd = noise(hash(id));
  const kind = id.split('.').pop() ?? '';
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < len + edge; i += 1) {
    const t = i / RATE;
    const n = rnd();
    lp += (n - lp) * 0.04;
    lp2 += (lp - lp2) * 0.04;
    let v = 0.25 * lp2;
    // Loop-periodic modulators (whole cycles in 6 s) keep the wrap seamless.
    const cyc = (k: number) => Math.sin((2 * Math.PI * k * t) / 6);
    if (kind === 'aeration') {
      const bub = (t * 7) % 1;
      v += 0.05 * Math.exp(-bub * 40) * Math.sin(2 * Math.PI * (600 + 300 * cyc(3)) * t);
    } else if (kind === 'pumps') {
      v += 0.04 * (1 + 0.3 * cyc(12)) * Math.sin(2 * Math.PI * 50 * t);
      v += 0.02 * Math.sin(2 * Math.PI * 100 * t);
    } else if (kind === 'irrigation') {
      const drip = (t * 2.5) % 1;
      v += 0.04 * Math.exp(-drip * 60) * Math.sin(2 * Math.PI * 1400 * t);
    } else if (kind === 'ventilation') {
      v = 0.35 * lp * (1 + 0.2 * cyc(2));
    } else if (kind === 'night-road') {
      v += 0.03 * (1 + 0.5 * cyc(1)) * Math.sin(2 * Math.PI * 38 * t);
    } else if (kind === 'forest-wind') {
      // M34a: wind through the pines of the switchbacks, swelling in slow gusts.
      v = 0.3 * lp * (0.7 + 0.3 * cyc(1)) + 0.12 * lp2 * cyc(2);
      const bird = (t * 0.5) % 1;
      v += 0.012 * (bird > 0.6 && bird < 0.64 ? 1 : 0) * Math.sin(2 * Math.PI * 3100 * t);
    } else if (kind === 'tunnel-hum') {
      // M34a: the old service tunnel: a mains hum and a slow drip in the dark.
      v =
        0.15 * lp2 +
        0.035 * Math.sin(2 * Math.PI * 50 * t) +
        0.015 * Math.sin(2 * Math.PI * 150 * t);
      const drip = (t * 0.75) % 1;
      v += 0.04 * Math.exp(-drip * 80) * Math.sin(2 * Math.PI * 1700 * t);
    } else if (kind === 'viaduct-wind') {
      // M34a: open wind over the stone viaduct, higher and gustier than the forest.
      v = 0.38 * (n - lp) * 0.25 * (0.6 + 0.4 * cyc(3)) + 0.2 * lp * (0.8 + 0.2 * cyc(1));
    } else if (kind === 'clinic-yard') {
      // M34a: the clinic yard: a quiet murmur, a door, distant hens.
      v = 0.18 * lp2;
      const k = (t * 0.5) % 1;
      v += 0.02 * (k > 0.3 && k < 0.36 ? 1 : 0) * Math.sin(2 * Math.PI * (700 + 200 * cyc(6)) * t);
    } else if (kind === 'district') {
      // M36a: the renewed district: a low traffic wash and an occasional far bell.
      v = 0.2 * lp2 * (0.85 + 0.15 * cyc(1)) + 0.025 * Math.sin(2 * Math.PI * 70 * t);
      const bell = (t * 0.5) % 1;
      v += 0.01 * (bell < 0.05 ? 1 : 0) * Math.sin(2 * Math.PI * 1250 * t);
    } else if (kind === 'bridge-wind') {
      // M36a: wind over the new bridge with tyres passing on the deck.
      v = 0.32 * lp * (0.7 + 0.3 * cyc(2)) + 0.03 * (1 + cyc(3)) * Math.sin(2 * Math.PI * 55 * t);
    } else if (kind === 'solar-hum') {
      // M36a: the inverter bank: a steady electrical hum with a high whine.
      v =
        0.1 * lp2 +
        0.03 * Math.sin(2 * Math.PI * 100 * t) +
        0.008 * (1 + 0.3 * cyc(4)) * Math.sin(2 * Math.PI * 2400 * t);
    } else if (kind === 'logistics') {
      // M36a: the logistics concourse: conveyors and a regular clack.
      const clack = (t * 2) % 1;
      v = 0.2 * lp2 + 0.03 * Math.sin(2 * Math.PI * 85 * t);
      v += 0.05 * Math.exp(-clack * 50) * Math.sin(2 * Math.PI * 900 * t);
    } else if (kind === 'maintenance') {
      // M36a: the robot bay: servos sweeping up and down.
      v =
        0.15 * lp2 + 0.02 * (0.5 + 0.5 * cyc(2)) * Math.sin(2 * Math.PI * (320 + 80 * cyc(3)) * t);
    } else if (kind === 'terminal') {
      // M36a: the terminal room: fans and soft data ticks.
      const tick = (t * 4) % 1;
      v = 0.3 * lp * (1 + 0.1 * cyc(1));
      v += 0.012 * (tick < 0.02 ? 1 : 0) * Math.sin(2 * Math.PI * 3000 * t);
    } else if (kind === 'depot-hum') {
      // M37a: the civil-works depot before dawn: fluorescent hum and a slow wall clock.
      const tick = t % 1;
      v =
        0.12 * lp2 +
        0.025 * Math.sin(2 * Math.PI * 100 * t) +
        0.006 * Math.sin(2 * Math.PI * 1200 * t);
      v += 0.03 * Math.exp(-tick * 120) * Math.sin(2 * Math.PI * 2100 * t);
    } else if (kind === 'tram-yard') {
      // M37a: the tram yard: a distant idling tram, rails ticking as they warm.
      const tick = (t * 0.5) % 1;
      v =
        0.2 * lp2 * (0.85 + 0.15 * cyc(1)) +
        0.03 * (1 + 0.3 * cyc(3)) * Math.sin(2 * Math.PI * 45 * t);
      v += 0.03 * Math.exp(-tick * 70) * Math.sin(2 * Math.PI * 1600 * t);
    } else if (kind === 'market-murmur') {
      // M37a: the terraced market: a murmur of many voices with no words, a far hand bell.
      v = 0.22 * lp * (0.8 + 0.2 * cyc(2)) + 0.1 * lp2 * (0.7 + 0.3 * cyc(5));
      v += 0.015 * (1 + cyc(7)) * Math.sin(2 * Math.PI * (220 + 40 * cyc(4)) * t) * lp * 4;
      const bell = (t / 3) % 1;
      v += 0.008 * (bell < 0.03 ? 1 : 0) * Math.sin(2 * Math.PI * 1500 * t);
    } else if (kind === 'cable-wind') {
      // M37a: the incline at midday: open wind and the old cable humming on its pulleys.
      v =
        0.3 * lp * (0.65 + 0.35 * cyc(2)) +
        0.02 * (1 + 0.4 * cyc(1)) * Math.sin(2 * Math.PI * 87 * t) +
        0.008 * Math.sin(2 * Math.PI * 174 * t);
    } else if (kind === 'empty-station') {
      // M37a: the abandoned station: a hollow room tone and a slow drip.
      const drip = (t / 1.5) % 1;
      v = 0.16 * lp2 * (0.9 + 0.1 * cyc(1)) + 0.012 * Math.sin(2 * Math.PI * 62 * t);
      v += 0.035 * Math.exp(-drip * 90) * Math.sin(2 * Math.PI * 1900 * t);
    } else if (kind === 'camp-murmur') {
      // M38a: the caravan camp before dawn: voices with no words, a kettle, a far mule bell.
      v = 0.18 * lp * (0.8 + 0.2 * cyc(3)) + 0.08 * lp2 * (0.7 + 0.3 * cyc(6));
      v += 0.01 * (1 + cyc(5)) * Math.sin(2 * Math.PI * (190 + 30 * cyc(4)) * t) * lp * 4;
      const bell = (t / 4) % 1;
      v += 0.007 * (bell < 0.04 ? 1 : 0) * Math.sin(2 * Math.PI * 1320 * t);
    } else if (kind === 'meltwater') {
      // M38a: the gorge: meltwater rushing over stones, bright and close.
      v = 0.34 * (n - lp) * 0.3 * (0.8 + 0.2 * cyc(7)) + 0.16 * lp * (0.85 + 0.15 * cyc(2));
      const plink = (t * 1.3) % 1;
      v += 0.02 * Math.exp(-plink * 60) * Math.sin(2 * Math.PI * (900 + 300 * cyc(5)) * t);
    } else if (kind === 'pass-wind') {
      // M38a: the high pass: thin cold wind in long gusts, a low moan across the rocks.
      v =
        0.3 * (n - lp) * 0.22 * (0.5 + 0.5 * cyc(1)) +
        0.18 * lp * (0.6 + 0.4 * cyc(1)) +
        0.012 * (0.5 + 0.5 * cyc(2)) * Math.sin(2 * Math.PI * 140 * t);
    } else if (kind === 'duty-room') {
      // M41a: the operations duty room on a rainy evening: rain on the window, a faint radio
      // hiss and the desk lamp's hum.
      v = 0.26 * (n - lp) * 0.14 * (0.85 + 0.15 * cyc(2)) + 0.12 * lp * (0.9 + 0.1 * cyc(1));
      v += 0.015 * Math.sin(2 * Math.PI * 100 * t) + 0.004 * Math.sin(2 * Math.PI * 200 * t);
      v += 0.02 * (n - lp) * (0.5 + 0.5 * cyc(3));
      const drop = (t * 1.9) % 1;
      v += 0.014 * Math.exp(-drop * 90) * Math.sin(2 * Math.PI * (2300 + 400 * cyc(5)) * t);
    } else if (kind === 'rain-glass') {
      // M39a: rain on tall windows: a soft wash and scattered drops on the glass.
      v = 0.3 * (n - lp) * 0.18 * (0.85 + 0.15 * cyc(3)) + 0.14 * lp * (0.9 + 0.1 * cyc(1));
      const drop = (t * 2.7) % 1;
      v += 0.018 * Math.exp(-drop * 80) * Math.sin(2 * Math.PI * (2600 + 500 * cyc(7)) * t);
    } else if (kind === 'office-hum') {
      // M39a: the consultancy floor: ventilation, a mains hum and far rain.
      v =
        0.14 * lp2 * (0.9 + 0.1 * cyc(1)) +
        0.02 * Math.sin(2 * Math.PI * 100 * t) +
        0.006 * Math.sin(2 * Math.PI * 200 * t) +
        0.05 * (n - lp) * 0.2;
    } else if (kind === 'freight-hall') {
      // M39a: the Exchange: rollers turning, a regular clack and a lift's slow whine.
      const clack = (t * 1.5) % 1;
      v = 0.2 * lp2 * (0.85 + 0.15 * cyc(2)) + 0.025 * Math.sin(2 * Math.PI * 70 * t);
      v += 0.04 * Math.exp(-clack * 45) * Math.sin(2 * Math.PI * 600 * t);
      v += 0.006 * (0.5 + 0.5 * cyc(1)) * Math.sin(2 * Math.PI * (380 + 60 * cyc(1)) * t);
    } else if (kind === 'concourse') {
      // M39a: the Forum concourse: a murmur of many voices with no words, footsteps on stone.
      v = 0.2 * lp * (0.8 + 0.2 * cyc(2)) + 0.08 * lp2 * (0.7 + 0.3 * cyc(5));
      v += 0.012 * (1 + cyc(3)) * Math.sin(2 * Math.PI * (240 + 30 * cyc(4)) * t) * lp * 4;
      const step = (t * 1.8) % 1;
      v += 0.015 * Math.exp(-step * 70) * Math.sin(2 * Math.PI * 1100 * t);
    } else if (kind === 'archive') {
      // M39a: the branch archive at night: a hushed room tone and a far ventilation sigh.
      v = 0.1 * lp2 * (0.85 + 0.15 * cyc(1)) + 0.008 * Math.sin(2 * Math.PI * 55 * t);
    } else if (kind === 'riverside') {
      // M40a: the staging promenade on a bright spring morning: the river's wash, a light wind
      // and a far bird now and then.
      v = 0.16 * lp * (0.85 + 0.15 * cyc(2)) + 0.05 * (n - lp) * (0.6 + 0.4 * cyc(5));
      const bird = (t * 0.6) % 1;
      v += 0.01 * (bird < 0.06 ? 1 : 0) * Math.sin(2 * Math.PI * (3200 + 600 * cyc(9)) * t);
    } else if (kind === 'atrium-light') {
      // M40a: the Public Atrium: a tall bright room tone, soft air and a quiet wordless murmur.
      v = 0.12 * lp2 * (0.9 + 0.1 * cyc(1)) + 0.1 * lp * (0.75 + 0.25 * cyc(4));
      v += 0.006 * Math.sin(2 * Math.PI * 320 * t) * (0.5 + 0.5 * cyc(3));
    } else if (kind === 'care-hush') {
      // M40a: the care wing: a hushed room, a slow monitor tone and soft steps on vinyl.
      v = 0.08 * lp2 * (0.85 + 0.15 * cyc(1));
      const beep = (t * 0.5) % 1;
      v += 0.008 * (beep < 0.05 ? 1 : 0) * Math.sin(2 * Math.PI * 1320 * t);
      const step = (t * 1.2) % 1;
      v += 0.01 * Math.exp(-step * 60) * Math.sin(2 * Math.PI * 500 * t);
    } else if (kind === 'data-spine') {
      // M40a: the Logistics and Data-Control Spine: server fans, a steady hum and relay ticks.
      v =
        0.12 * (n - lp) * 0.3 * (0.9 + 0.1 * cyc(2)) +
        0.018 * Math.sin(2 * Math.PI * 120 * t) +
        0.008 * Math.sin(2 * Math.PI * 240 * t);
      const tick = (t * 3.3) % 1;
      v += 0.012 * Math.exp(-tick * 120) * Math.sin(2 * Math.PI * 2800 * t);
    } else if (kind === 'ops-yard') {
      // M40a: the Operations Yard in the afternoon: idling engines, wind and a far reversing tone.
      v = 0.2 * lp2 * (0.8 + 0.2 * cyc(3)) + 0.03 * Math.sin(2 * Math.PI * 55 * t);
      v += 0.06 * (n - lp) * (0.5 + 0.5 * cyc(6));
      const rev = (t * 0.9) % 1;
      v += 0.006 * (rev < 0.3 ? 1 : 0) * Math.sin(2 * Math.PI * 980 * t);
    } else if (kind === 'hub-hall') {
      // M40a: the Transport Hub at dusk: a wide hall, distant rolling wheels and a soft chime.
      v = 0.16 * lp * (0.8 + 0.2 * cyc(2)) + 0.1 * lp2 * (0.85 + 0.15 * cyc(4));
      const chime = (t * 0.25) % 1;
      v += 0.01 * Math.exp(-chime * 8) * Math.sin(2 * Math.PI * 784 * t);
    } else if (kind === 'command-floor') {
      // M40a: the Steering Command Complex in the evening: a low ventilation drone and screens' hum.
      v =
        0.12 * lp2 * (0.9 + 0.1 * cyc(1)) +
        0.016 * Math.sin(2 * Math.PI * 82 * t) +
        0.006 * Math.sin(2 * Math.PI * 7400 * t) * (0.5 + 0.5 * cyc(2));
    } else if (kind === 'night-yard') {
      const chirp = (t * 3) % 1;
      v += 0.015 * (chirp < 0.08 ? 1 : 0) * Math.sin(2 * Math.PI * 4200 * t);
    }
    d[i] = v;
  }
  // The 50 ms after the loop end fade into its start, so the wrap continues the noise.
  const out = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    const k = i < edge ? i / edge : 1;
    out[i] = d[i]! * k + (i < edge ? d[len + i]! * (1 - k) : 0);
  }
  return buf;
}
