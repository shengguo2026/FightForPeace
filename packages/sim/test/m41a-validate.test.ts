import { describe, expect, test } from 'vitest';
import {
  OPS_DIFFICULTIES,
  OPS_OBJECTIVES,
  OPS_PACKAGES,
  OPS_PLAYERS,
  OPS_SEED_LIMIT,
  opsCanonical,
  opsGenerate,
  opsHash,
  opsInt,
  opsRng,
  opsSignature,
  opsValidate,
} from '../src';

/**
 * M41a (spec §19.4, RO-23, plan decision 9): the static validation matrix in CI. 1,000
 * manifests per category (two objectives × five difficulties × two player profiles) over
 * seeded pools that grow from Stage 1 alone to every package; each is validated and generated
 * twice. The release script's 10,000 per category is M41d.
 */
const PER_CATEGORY = 1000;
const STAGES = OPS_PACKAGES.filter((p) => p.startsWith('stage'));
/** A mission enters only once the Story stage that opens it on the Hub is cleared. */
const MISSION_GATE: Readonly<Record<string, string>> = {
  storm: 'stage3',
  reedwater: 'stage3',
  medicineroad: 'stage5',
  vanishingsurvey: 'stage6',
  roadbetween: 'stage6',
};

function pool(n: number): number {
  const r = opsRng(opsHash('m41a-pool', n));
  const cleared = STAGES.slice(0, 1 + opsInt(r, STAGES.length));
  for (const [m, gate] of Object.entries(MISSION_GATE))
    if (cleared.includes(gate) && opsInt(r, 2) === 1) cleared.push(m);
  return opsSignature(cleared);
}

describe('M41a validation matrix (1,000 manifests per category)', () => {
  for (const objective of OPS_OBJECTIVES)
    for (const difficulty of OPS_DIFFICULTIES)
      for (const players of OPS_PLAYERS)
        test(`${objective} · ${difficulty} · ${players === 1 ? 'solo' : 'co-op'}`, () => {
          const r = opsRng(opsHash('m41a-seeds', objective, difficulty, players));
          const arenas = new Set<string>();
          for (let i = 0; i < PER_CATEGORY; i += 1) {
            const seed = (opsInt(r, 0x100000) * 0x100000 + opsInt(r, 0x100000)) % OPS_SEED_LIMIT;
            const req = { seed, objective, difficulty, players, pool: pool(i) };
            const m = opsGenerate(req);
            // Every reachable pool offers at least one arena in every category (reading d).
            expect(m, JSON.stringify(req)).not.toBeNull();
            const problems = opsValidate(m!);
            expect(problems, `${JSON.stringify(req)} ${opsCanonical(m!)}`).toEqual([]);
            expect(opsCanonical(opsGenerate(req)!)).toBe(opsCanonical(m!));
            arenas.add(m!.arena);
          }
          // The matrix reaches most of the catalogue.
          expect(arenas.size).toBeGreaterThan(objective === 'defeat' ? 12 : 10);
        });
});
