/**
 * M41a · the canonical form of a Random Operations manifest and its checksum (spec §19.4,
 * RO-13 to RO-15). Keys are sorted at every level and no space is written, so the same manifest
 * always gives the same text on every browser; M41d's share code and `.ffp-operation` file
 * (SHA-256) build on this text.
 */
import type { OpsManifest } from './generate';
import { opsHash } from './rng';

function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v as object)
        .sort()
        .map((k) => [k, sorted((v as Record<string, unknown>)[k])]),
    );
  return v;
}

export function opsCanonical(m: OpsManifest): string {
  return JSON.stringify(sorted(m));
}

/** 32-bit checksum of the canonical form (readiness and the archive compare it, M41d). */
export function opsChecksum(m: OpsManifest): number {
  return opsHash(opsCanonical(m));
}

/** The manifest's ids, in the order they appear: what M41d reports when content is missing. */
export function opsIds(m: OpsManifest): string[] {
  const ids = [m.arena, ...(m.target ? [m.target] : []), ...m.weapons];
  for (const a of m.acts) for (const u of a.units) if (!ids.includes(u.kit)) ids.push(u.kit);
  return ids;
}
