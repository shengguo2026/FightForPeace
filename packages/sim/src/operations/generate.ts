/**
 * M41a · the Random Operations generator (expanded game modes spec §5.5.2, §19.4; review 35
 * RO-4, RO-6, RO-7, RO-11 to RO-13; review 36 readings b and d; M41a plan decision 3).
 *
 * `opsGenerate(request)` turns a root seed, an objective, a difficulty, a player profile and a
 * pool signature into a resolved manifest of ids (never indices, lesson G1): the arena, the
 * outfit, the weapons that may drop, the Safeguard target and the kits and counts of each
 * Defeat act or Safeguard phase. It reads data only, never a world, a profile or a clock, and
 * its PRNG is its own (`./rng`). Heroes and loadout are the players' choice, stored beside the
 * generated content (§5.5.7), so they never change what is generated.
 */
import { ARENA_DATA, OPERATIONS_DATA } from '../combat/heroes.gen';
import type {
  OperationsDef,
  OpsArenaDef,
  OpsEnemyDef,
  OpsObjective,
  OpsRole,
} from '../combat/types';
import { opsHash, opsInt, opsPick, opsRng, type OpsRng } from './rng';

export const OPS_DATA: OperationsDef = OPERATIONS_DATA!;
/** Bumped whenever the output for a seed changes (RO-13). */
export const OPS_GENERATOR_VERSION = 2;
/** The manifest's own format (M41d's `.ffp-operation` file wraps it). */
export const OPS_MANIFEST_SCHEMA = 2;
export const OPS_OBJECTIVES: readonly OpsObjective[] = ['defeat', 'safeguard'];
export const OPS_DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme', 'ultimate'] as const;
export const OPS_PLAYERS = [1, 2] as const;
/** The pool packages in their frozen bit order (RO-14). */
export const OPS_PACKAGES: readonly string[] = OPS_DATA.packages.map((p) => p.id);
/** Defeat has five acts, Safeguard three phases. */
export const OPS_ACTS: Readonly<Record<OpsObjective, number>> = { defeat: 5, safeguard: 3 };

/** The pool signature: one bit per package in OPS_PACKAGES order. */
export function opsSignature(packages: readonly string[]): number {
  let s = 0;
  OPS_PACKAGES.forEach((p, i) => {
    if (packages.includes(p)) s += 2 ** i;
  });
  return s;
}

/** The packages a signature names, in bit order. */
export function opsPackagesOf(signature: number): string[] {
  return OPS_PACKAGES.filter((_, i) => Math.floor(signature / 2 ** i) % 2 === 1);
}

export interface OpsRequest {
  /** Root seed, 0 ≤ seed < 2^40. */
  seed: number;
  objective: OpsObjective;
  difficulty: string;
  players: number;
  /** Pool signature (opsSignature). */
  pool: number;
  /**
   * Where the enemies come from (Guo 2026-12-30): `mixed` (the default), every cleared stage and
   * mission whatever the place, both eras; `local`, only the place's own stage or mission.
   */
  enemies?: OpsEnemySource;
}

export type OpsEnemySource = 'mixed' | 'local';
export const OPS_ENEMY_SOURCES: readonly OpsEnemySource[] = ['mixed', 'local'];

export interface OpsUnit {
  kit: string;
  count: number;
}

export interface OpsAct {
  /** The kits and how many of each, in the order they were drawn. */
  units: OpsUnit[];
  /** Act 5 of Defeat: the Operation Captain's kit (counted in `units` once). */
  captain: string | null;
  /** Threat cost of the units and the act's budget. */
  cost: number;
  budget: number;
}

export interface OpsManifest {
  schema: number;
  generator: number;
  seed: number;
  objective: OpsObjective;
  difficulty: string;
  players: number;
  pool: number;
  enemies: OpsEnemySource;
  arena: string;
  outfit: 'base' | 's3';
  weapons: string[];
  target: string | null;
  acts: OpsAct[];
}

/** The act rules (RO-4) and the Safeguard phases (§5.5.4): roles that must appear, fillers. */
interface ActRule {
  must: readonly OpsRole[];
  fill: readonly OpsRole[];
  /** Act 5: one eligible elite (an `elite` or non-story `commander`) as Operation Captain. */
  captain?: boolean;
  /** Safeguard pressure: at least one kit that works the objective channel (RO-9). */
  attacker?: boolean;
}
export const OPS_RULES: Readonly<Record<OpsObjective, readonly ActRule[]>> = {
  defeat: [
    { must: ['core'], fill: ['core'] },
    { must: ['core', 'complement'], fill: ['core', 'complement'] },
    { must: ['specialist'], fill: ['core', 'specialist'] },
    { must: ['core', 'complement', 'specialist', 'elite'], fill: ['core', 'complement'] },
    { must: [], fill: ['core', 'complement'], captain: true },
  ],
  safeguard: [
    { must: ['core'], fill: ['core', 'complement'] },
    { must: [], fill: ['core', 'complement', 'specialist'], attacker: true },
    { must: ['core', 'complement'], fill: ['core', 'complement', 'specialist'] },
  ],
};
/** At most this many specialist units in one act (solo; co-op one more). */
export const OPS_MAX_SPECIALISTS = 2;

export function opsDifficultyIndex(d: string): number {
  return (OPS_DIFFICULTIES as readonly string[]).indexOf(d);
}

export function opsArena(id: string): OpsArenaDef | undefined {
  return OPS_DATA.arenas.find((a) => a.id === id);
}

export function opsEnemy(kit: string): OpsEnemyDef | undefined {
  return OPS_DATA.enemies.find((e) => e.kit === kit);
}

/**
 * RO-3: may this kit appear in this arena at this difficulty with this pool? Guo 2026-12-30:
 * with `mixed` enemies every cleared package's kits may enter any place (Stage 5's past era
 * mixes with the others both ways); with `local` only the place's own package's kits.
 */
export function opsKitEligible(
  e: OpsEnemyDef,
  packages: readonly string[],
  difficulty: number,
  arena: OpsArenaDef,
  source: OpsEnemySource = 'mixed',
): boolean {
  return (
    e.exclude === null &&
    e.opsRole !== null &&
    e.origin !== null &&
    packages.includes(e.origin) &&
    e.floor <= difficulty &&
    e.bodyWidth <= arena.sizeLimit &&
    (source === 'mixed' || e.origin === arena.origin)
  );
}

export function opsKitsFor(
  arena: OpsArenaDef,
  packages: readonly string[],
  difficulty: number,
  source: OpsEnemySource = 'mixed',
): OpsEnemyDef[] {
  return OPS_DATA.enemies.filter((e) => opsKitEligible(e, packages, difficulty, arena, source));
}

/** The budget of each act for a request (co-op multiplies, §5.5.5). */
export function opsBudgets(objective: OpsObjective, difficulty: string, players: number): number[] {
  const b = OPS_DATA.budgets[objective][difficulty] ?? [];
  return b.map((x) => (players > 1 ? Math.floor(x * OPS_DATA.budgets.coop) : x));
}

/** The most units one act may hold in an arena (the M41b runner keeps the cap on the floor). */
export function opsMaxUnits(arena: OpsArenaDef): number {
  return OPS_DATA.budgets.maxPerAct * arena.pressureCap;
}

function costOf(e: OpsEnemyDef): number {
  return OPS_DATA.budgets.cost[e.opsRole!];
}

/** Can every act of the objective be filled from these kits (review 36 reading d)? */
export function opsFillable(
  objective: OpsObjective,
  kits: readonly OpsEnemyDef[],
  budgets: readonly number[],
): boolean {
  const has = (r: OpsRole) => kits.some((k) => k.opsRole === r);
  const cost = OPS_DATA.budgets.cost;
  return OPS_RULES[objective].every((rule, i) => {
    if (!rule.must.every(has)) return false;
    if (rule.captain && !has('elite')) return false;
    if (rule.attacker && !kits.some((k) => k.objectiveAttacker && rule.fill.includes(k.opsRole!)))
      return false;
    const least = rule.must.reduce((s, r) => s + cost[r], 0) + (rule.captain ? cost.elite : 0);
    return least <= (budgets[i] ?? 0) && rule.fill.some(has);
  });
}

/** The arenas a request may draw from: in the pool, compatible and fillable. */
export function opsArenas(req: Omit<OpsRequest, 'seed'>): OpsArenaDef[] {
  const packages = opsPackagesOf(req.pool);
  const d = opsDifficultyIndex(req.difficulty);
  const budgets = opsBudgets(req.objective, req.difficulty, req.players);
  return OPS_DATA.arenas.filter(
    (a) =>
      packages.includes(a.origin) &&
      a.objectives.includes(req.objective) &&
      a.players.includes(req.players) &&
      opsFillable(req.objective, opsKitsFor(a, packages, d, req.enemies ?? 'mixed'), budgets),
  );
}

/** The sub-seed of one choice (RO-13). */
export function opsSubSeed(req: OpsRequest, label: string): number {
  return opsHash(
    req.seed,
    req.objective,
    req.difficulty,
    req.players,
    OPS_GENERATOR_VERSION,
    req.pool,
    req.enemies ?? 'mixed',
    label,
  );
}

function fillAct(
  rng: OpsRng,
  rule: ActRule,
  kits: readonly OpsEnemyDef[],
  budget: number,
  maxUnits: number,
  players: number,
): OpsAct {
  const byRole = (r: OpsRole) => kits.filter((k) => k.opsRole === r);
  const units: OpsUnit[] = [];
  let cost = 0;
  let count = 0;
  const add = (e: OpsEnemyDef) => {
    const u = units.find((x) => x.kit === e.kit);
    if (u) u.count += 1;
    else units.push({ kit: e.kit, count: 1 });
    cost += costOf(e);
    count += 1;
  };
  let captain: string | null = null;
  if (rule.captain) {
    const c = opsPick(rng, byRole('elite'));
    captain = c.kit;
    add(c);
  }
  // The pressure phase leads with a kit that works the objective channel (RO-9).
  const chosen = new Map<OpsRole, OpsEnemyDef>();
  let attacker: OpsEnemyDef | null = null;
  if (rule.attacker) {
    attacker = opsPick(
      rng,
      kits.filter((k) => k.objectiveAttacker && rule.fill.includes(k.opsRole!)),
    );
    chosen.set(attacker.opsRole!, attacker);
  }
  // One kit per role the act names (its must roles, then its fillers), drawn once.
  for (const r of [...rule.must, ...rule.fill]) {
    if (chosen.has(r)) continue;
    const list = byRole(r);
    if (list.length > 0) chosen.set(r, opsPick(rng, list));
  }
  for (const r of rule.must) add(chosen.get(r)!);
  if (attacker && !units.some((u) => u.kit === attacker.kit)) add(attacker);
  // A filler role may bring a second kit of the same role, so a wave is not one kit repeated.
  const fillers = rule.fill.flatMap((r) => {
    const first = chosen.get(r);
    if (!first) return [];
    const others = byRole(r).filter((k) => k.kit !== first.kit);
    return others.length > 0 ? [first, opsPick(rng, others)] : [first];
  });
  const maxSpecial = OPS_MAX_SPECIALISTS + (players > 1 ? 1 : 0);
  const specials = () =>
    units.reduce((s, u) => s + (opsEnemy(u.kit)!.opsRole === 'specialist' ? u.count : 0), 0);
  for (let guard = 0; guard < 64 && count < maxUnits; guard += 1) {
    const room = fillers.filter(
      (k) => cost + costOf(k) <= budget && (k.opsRole !== 'specialist' || specials() < maxSpecial),
    );
    if (room.length === 0) break;
    add(room[opsInt(rng, room.length)]!);
  }
  return { units, captain, cost, budget };
}

/**
 * The resolved manifest of a request, or null when the pool offers no arena for it (the board
 * shows why before Generate is pressed).
 */
export function opsGenerate(req: OpsRequest): OpsManifest | null {
  const arenas = opsArenas(req);
  if (arenas.length === 0) return null;
  const packages = opsPackagesOf(req.pool);
  const d = opsDifficultyIndex(req.difficulty);
  const arena = opsPick(opsRng(opsSubSeed(req, 'arena')), arenas);
  const pkg = OPS_DATA.packages.find((p) => p.id === arena.origin)!;
  const source = req.enemies ?? 'mixed';
  const kits = opsKitsFor(arena, packages, d, source);
  const budgets = opsBudgets(req.objective, req.difficulty, req.players);
  const acts = OPS_RULES[req.objective].map((rule, i) =>
    fillAct(
      opsRng(opsSubSeed(req, `act${i + 1}`)),
      rule,
      kits,
      budgets[i]!,
      opsMaxUnits(arena),
      req.players,
    ),
  );
  let target: string | null = null;
  if (req.objective === 'safeguard') {
    const fits = OPS_DATA.targets.filter((t) => t.tags.some((g) => arena.tags.includes(g)));
    target = opsPick(opsRng(opsSubSeed(req, 'target')), fits).id;
  }
  return {
    schema: OPS_MANIFEST_SCHEMA,
    generator: OPS_GENERATOR_VERSION,
    seed: req.seed,
    objective: req.objective,
    difficulty: req.difficulty,
    players: req.players,
    pool: req.pool,
    enemies: source,
    arena: arena.id,
    outfit: pkg.outfit,
    weapons: opsWeapons(arena),
    target,
    acts,
  };
}

/** RO-12: the source arena's weapons an operation may drop, in the source's order. */
export function opsWeapons(arena: OpsArenaDef): string[] {
  const src = ARENA_DATA.find((a) => a.id === arena.source);
  const out: string[] = [];
  for (const it of src?.scenery?.items ?? [])
    if (OPS_DATA.weapons.includes(it.weapon) && !out.includes(it.weapon)) out.push(it.weapon);
  return out;
}
