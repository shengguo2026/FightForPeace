/**
 * M41a (spec §19.4, RO-13, review 36 check 5): the Random Operations generator's own PRNG,
 * never the simulation's (`math/rng`). sfc32 over four words expanded from a 32-bit sub-seed;
 * sub-seeds are a murmur3-style hash of the root seed with the request's parts and a label
 * per choice, so one choice never shifts another. Nothing here reads a clock.
 */

/** A 40-bit root seed fits in a double exactly. */
export const OPS_SEED_BITS = 40;
export const OPS_SEED_LIMIT = 2 ** OPS_SEED_BITS;

function mix(h: number, k: number): number {
  let x = Math.imul(k >>> 0, 0xcc9e2d51);
  x = (x << 15) | (x >>> 17);
  x = Math.imul(x, 0x1b873593);
  let y = (h ^ x) >>> 0;
  y = (y << 13) | (y >>> 19);
  return (Math.imul(y, 5) + 0xe6546b64) >>> 0;
}

function finish(h: number, n: number): number {
  let x = (h ^ n) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

/** 32-bit hash of numbers (each as two 32-bit halves) and strings (UTF-16 code units). */
export function opsHash(...parts: readonly (number | string)[]): number {
  let h = 0x4f505331; // "OPS1"
  let n = 0;
  for (const p of parts) {
    if (typeof p === 'number') {
      h = mix(h, p % 0x100000000);
      h = mix(h, Math.floor(p / 0x100000000));
      n += 2;
    } else {
      h = mix(h, p.length);
      for (let i = 0; i < p.length; i += 1) h = mix(h, p.charCodeAt(i));
      n += p.length + 1;
    }
  }
  return finish(h, n);
}

export type OpsRng = [number, number, number, number];

/** sfc32 state from a 32-bit seed (SplitMix32 expansion, then twelve warm-up steps). */
export function opsRng(seed: number): OpsRng {
  let x = seed >>> 0;
  const next = (): number => {
    x = (x + 0x9e3779b9) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  const s: OpsRng = [next(), next(), next(), 1];
  for (let i = 0; i < 12; i += 1) opsNext(s);
  return s;
}

/** Next uint32 (sfc32). Mutates `s`. */
export function opsNext(s: OpsRng): number {
  const t = (((s[0] + s[1]) >>> 0) + s[3]) >>> 0;
  s[3] = (s[3] + 1) >>> 0;
  s[0] = (s[1] ^ (s[1] >>> 9)) >>> 0;
  s[1] = (s[2] + (s[2] << 3)) >>> 0;
  s[2] = ((s[2] << 21) | (s[2] >>> 11)) >>> 0;
  s[2] = (s[2] + t) >>> 0;
  return t;
}

/** A whole number in [0, n) without modulo bias. */
export function opsInt(s: OpsRng, n: number): number {
  if (n <= 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    const v = opsNext(s);
    if (v < limit) return v % n;
  }
}

export function opsPick<T>(s: OpsRng, list: readonly T[]): T {
  if (list.length === 0) throw new Error('opsPick: empty list');
  return list[opsInt(s, list.length)]!;
}

/** A shuffled copy (Fisher-Yates). */
export function opsShuffle<T>(s: OpsRng, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = opsInt(s, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
