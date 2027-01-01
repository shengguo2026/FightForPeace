import { describe, expect, test } from 'vitest';
import { Cheat } from '../src/cheats/cheats';
import { Result } from '../src/enemies/encounter';
import {
  OPS_DIFFICULTIES,
  OPS_OBJECTIVES,
  OPS_PACKAGES,
  OPS_PLAYERS,
  OPS_SEED_LIMIT,
  opsCanonical,
  opsCode,
  opsDecode,
  opsFileText,
  opsGenerate,
  opsHash,
  opsInt,
  opsReadFile,
  opsRng,
  opsSignature,
  opsValidate,
  type OpsManifest,
} from '../src';
import { createWorld } from '../src/world/world';
import { step } from '../src/world/world';
import { opsBotInput } from './opsBot';
import { opsGuardBotInput } from './opsGuardBot';

/**
 * M41d · the Seed-to-Result Validation Matrix of the release (spec §5.5.8, §19.4; review 35
 * RO-23): the release script's static layer (10,000 manifests per category, 20 categories, each
 * validated, generated twice, and carried through its share code and its `.ffp-operation` file)
 * and the acceptance sweep's played layer (20 bot runs per category with a stall detector; aids
 * prove the route, not the balance, lesson AB1). In CI this file runs 1,000 manifests per
 * category and no bot runs (M41b and M41c play one per category); `pnpm release:ops`
 * (tools/ops-release.mjs) runs them at full size with OPS_RELEASE_MANIFESTS=10000 and
 * OPS_RELEASE_BOTS=20.
 */
const env = (k: string, d: number) => {
  const v = Number(
    (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env[k],
  );
  return Number.isFinite(v) && v > 0 ? Math.trunc(v) : d;
};
const MANIFESTS = env('OPS_RELEASE_MANIFESTS', 1000);
const BOTS = env('OPS_RELEASE_BOTS', 0);
const STAGES = OPS_PACKAGES.filter((p) => p.startsWith('stage'));
const MISSION_GATE: Readonly<Record<string, string>> = {
  storm: 'stage3',
  reedwater: 'stage3',
  medicineroad: 'stage5',
  vanishingsurvey: 'stage6',
  roadbetween: 'stage6',
};

function pool(r: ReturnType<typeof opsRng>): number {
  const cleared = STAGES.slice(0, 1 + opsInt(r, STAGES.length));
  for (const [m, gate] of Object.entries(MISSION_GATE))
    if (cleared.includes(gate) && opsInt(r, 2) === 1) cleared.push(m);
  return opsSignature(cleared);
}

function request(
  r: ReturnType<typeof opsRng>,
  objective: (typeof OPS_OBJECTIVES)[number],
  difficulty: string,
  players: number,
) {
  const seed = (opsInt(r, 0x100000) * 0x100000 + opsInt(r, 0x100000)) % OPS_SEED_LIMIT;
  return {
    seed,
    objective,
    difficulty,
    players,
    pool: pool(r),
    enemies: opsInt(r, 4) === 0 ? ('local' as const) : ('mixed' as const),
    cover: opsInt(r, 2) === 1,
    arms: opsInt(r, 2) === 1,
    mounted: opsInt(r, 2) === 1,
  };
}

describe(`M41d release matrix: ${MANIFESTS} manifests per category`, () => {
  for (const objective of OPS_OBJECTIVES)
    for (const difficulty of OPS_DIFFICULTIES)
      for (const players of OPS_PLAYERS)
        test(`${objective} · ${difficulty} · ${players === 1 ? 'solo' : 'co-op'}`, () => {
          const r = opsRng(opsHash('m41d-release', objective, difficulty, players));
          for (let i = 0; i < MANIFESTS; i += 1) {
            const req = request(r, objective, difficulty, players);
            const m = opsGenerate(req);
            // `local` enemies may leave a small pool without a place (reading d): then the
            // same request with mixed enemies must have one.
            if (!m) {
              expect(req.enemies, JSON.stringify(req)).toBe('local');
              expect(opsGenerate({ ...req, enemies: 'mixed' }), JSON.stringify(req)).not.toBeNull();
              continue;
            }
            const text = opsCanonical(m);
            expect(opsValidate(m), `${JSON.stringify(req)} ${text}`).toEqual([]);
            expect(opsCanonical(opsGenerate(req)!)).toBe(text);
            // Sharing: the code regenerates the same manifest; the file reads back the same.
            const d = opsDecode(opsCode(m));
            expect(d.ok && opsCanonical(opsGenerate(d.request)!)).toBe(text);
            if (i % 10 === 0) {
              const f = opsReadFile(opsFileText(m, `Op ${i}`));
              expect(f.ok && opsCanonical(f.manifest)).toBe(text);
            }
          }
        }, 600_000);
});

const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;

function play(m: OpsManifest): { result: number; stalled: boolean } {
  const w = createWorld(3, {
    operation: m,
    heroes: ['mountain', 'river'],
    cheats: {
      hero: [SAFE, SAFE],
      session: m.objective === 'safeguard' ? Cheat.SAFEPASSAGE : 0,
    },
  });
  const bot = m.objective === 'safeguard' ? opsGuardBotInput : opsBotInput;
  let last = '';
  let still = 0;
  for (let f = 0; f < 60 * 60 * 30 && w.encounter!.result === Result.Running; f += 1) {
    step(
      w,
      Array.from({ length: m.players }, (_, s) => bot(w, s)),
    );
    const s = w.ops!;
    const key = `${s.phase}/${s.act}/${w.bodies.length}/${Math.trunc((s.guard?.progress ?? 0) / 60)}`;
    still = key === last ? still + 1 : 0;
    last = key;
    if (still > 60 * 180) return { result: w.encounter!.result, stalled: true };
  }
  return { result: w.encounter!.result, stalled: false };
}

describe.skipIf(BOTS === 0)(`M41d acceptance sweep: ${BOTS} bot runs per category`, () => {
  for (const objective of OPS_OBJECTIVES)
    for (const difficulty of OPS_DIFFICULTIES)
      for (const players of OPS_PLAYERS)
        test(`${objective} · ${difficulty} · ${players === 1 ? 'solo' : 'co-op'}`, () => {
          const r = opsRng(opsHash('m41d-sweep', objective, difficulty, players));
          let cleared = 0;
          for (let i = 0; i < BOTS; i += 1) {
            const req = {
              ...request(r, objective, difficulty, players),
              enemies: 'mixed' as const,
            };
            const m = opsGenerate(req)!;
            const out = play(m);
            expect(out.stalled, `stalled: ${opsCode(m)}`).toBe(false);
            if (out.result === Result.Cleared) cleared += 1;
          }
          // With the aids the bot clears every operation; a failure names a broken route.
          expect(cleared).toBe(BOTS);
        }, 3_600_000);
});
