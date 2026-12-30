/**
 * M41b · the *Defeat* half of the Operations Ledger (`ledger.operations`; expanded game modes
 * spec §5.5.6, §19.4; review 35 RO-16; review 36 check 11; M41b plan decision 7).
 *
 * A 100-point ledger on the shared M25 `grade100`: Objective 45 (6 points for each act ended with
 * no hero incapacitated, 15 for the protected scenery intact), Combat 25 (the Health the team
 * kept), Efficiency 20 (active time, intermissions not counted, against the arena's target
 * time) and Difficulty 10. Ranks C to S on the Curated Mission thresholds (90, 75, 60). A
 * failure has no score and no rank; a Cheat-Assisted run is ranked `-` (§5.5.6, §10).
 */
import { type GradeOutcome, type GradeRules, NO_RANK, grade100 } from '../objectives/grade';
import type { World } from '../world/types';
import { OPS_DATA, opsArena, opsDifficultyIndex } from './generate';
import { OpsPhase, opsScenery } from './defeat';

export const OPS_LEDGER_ID = 'ledger.operations';

/** The facts every Defeat result records (spec §5.5.6), with the ledger beside them. */
export interface OpsDefeatResult {
  outcome: 'cleared' | 'failed';
  /** Acts ended (1 to 5) and those ended with no hero incapacitated. */
  acts: number;
  clean: number;
  scenery: { intact: number; of: number };
  /** Seconds an act was on the floor. */
  activeSeconds: number;
  targetSeconds: number;
  /** Health lost, as a percent of the team's full Health (may pass 100: caches refill). */
  lostPercent: number;
  defeated: number;
  surrendered: number;
  withdrawn: number;
  /** Caches taken: [act, hero slot, cache index] per choice. */
  caches: [number, number, number][];
  cheat: boolean;
  ledger: GradeOutcome;
}

function exact(points: number, weight: number): number {
  return weight <= 0 ? 100 : Math.min(100, Math.ceil((points * 100) / weight));
}

/** The four category inputs in ledger order (RO-16: objective, combat, efficiency, difficulty). */
export function opsDefeatInputs(world: World) {
  const s = world.ops!;
  const L = OPS_DATA.defeat.ledger;
  const w = L.weights;
  const clean = s.clean.reduce((n, c) => n + c, 0);
  const sc = opsScenery(world);
  const sceneryPts = sc.of === 0 ? L.scenery : Math.trunc((L.scenery * sc.intact) / sc.of);
  const objective = clean * L.perAct + sceneryPts;
  const lostPct = s.fullHealth === 0 ? 0 : Math.trunc((s.lost * 100) / s.fullHealth);
  const combat = Math.max(0, 100 - Math.trunc((lostPct * 100) / L.combatLoss));
  const target = opsArena(s.manifest.arena)?.targetTime ?? 720;
  const seconds = Math.trunc(s.active / 60);
  const pace = Math.trunc((seconds * 100) / target);
  const efficiency =
    pace <= L.efficiency[0]!
      ? 100
      : pace <= L.efficiency[1]!
        ? 75
        : pace <= L.efficiency[2]!
          ? 50
          : 25;
  const d = opsDifficultyIndex(s.manifest.difficulty);
  return [
    {
      id: 'objective',
      weight: w.objective,
      share: exact(objective, w.objective),
      value: `${clean}/${s.manifest.acts.length}`,
    },
    { id: 'combat', weight: w.combat, share: combat, value: `${Math.max(0, 100 - lostPct)}` },
    { id: 'efficiency', weight: w.efficiency, share: efficiency, value: `${seconds}` },
    { id: 'difficulty', weight: w.difficulty, share: (d + 1) * 20, value: s.manifest.difficulty },
  ];
}

/** Is the run Cheat-Assisted (any cheat accepted or used)? */
export function opsCheat(world: World): boolean {
  const c = world.cheats;
  return c.marked || c.used !== 0 || c.session !== 0 || c.hero.some((x) => x !== 0);
}

/** The Defeat result and its ledger, once the operation has ended (null while it runs). */
export function opsDefeatResult(world: World): OpsDefeatResult | null {
  const s = world.ops;
  const enc = world.encounter;
  if (!s || !enc || (enc.result !== 1 && enc.result !== 2)) return null;
  const cleared = enc.result === 1 && s.phase === OpsPhase.Done;
  const cheat = opsCheat(world);
  const rules: GradeRules = { ranks: OPS_DATA.defeat.ledger.ranks, caps: [] };
  const inputs = opsDefeatInputs(world);
  const ledger = grade100(rules, inputs, [], !cleared || cheat);
  const caches: [number, number, number][] = [];
  for (let i = 0; i + 2 < s.caches.length; i += 3)
    caches.push([s.caches[i]!, s.caches[i + 1]!, s.caches[i + 2]!]);
  return {
    outcome: cleared ? 'cleared' : 'failed',
    acts: s.clean.length,
    clean: s.clean.reduce((n, c) => n + c, 0),
    scenery: opsScenery(world),
    activeSeconds: Math.trunc(s.active / 60),
    targetSeconds: opsArena(s.manifest.arena)?.targetTime ?? 720,
    lostPercent: s.fullHealth === 0 ? 0 : Math.trunc((s.lost * 100) / s.fullHealth),
    defeated: s.defeated,
    surrendered: s.surrendered,
    withdrawn: s.withdrawn,
    caches,
    cheat,
    // A failure has no score and no rank (§5.5.6).
    ledger: cleared ? ledger : { ...ledger, points: 0, overall: NO_RANK },
  };
}
