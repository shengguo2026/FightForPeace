/**
 * M41a · the static check of a Random Operations manifest (spec §19.4, review 35 RO-23,
 * review 36 checks 3 to 6, 8 and 10; M41a plan decision 9). It needs no simulation: every id
 * known, the arena in the pool and compatible, every kit eligible, every act within its rule,
 * its budget and the arena's cap, the target fitting the arena, the weapons allowed, the
 * checksum, and the same manifest when the request is generated again. It returns the list of
 * problems, empty when the manifest is valid.
 */
import type { OpsEnemyDef, OpsRole } from '../combat/types';
import {
  OPS_ACTS,
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_GENERATOR_VERSION,
  OPS_MANIFEST_SCHEMA,
  OPS_MAX_SPECIALISTS,
  OPS_PACKAGES,
  OPS_RULES,
  opsArena,
  opsBudgets,
  opsDifficultyIndex,
  opsEnemy,
  opsGenerate,
  opsKitEligible,
  opsMaxUnits,
  opsOnWayOut,
  opsPackagesOf,
  opsWeapons,
  type OpsManifest,
} from './generate';
import { opsCanonical } from './manifest';
import { OPS_SEED_LIMIT } from './rng';

export function opsValidate(m: OpsManifest): string[] {
  const p: string[] = [];
  if (m.schema !== OPS_MANIFEST_SCHEMA) p.push(`schema ${m.schema}`);
  if (m.generator !== OPS_GENERATOR_VERSION) p.push(`generator version ${m.generator}`);
  if (!Number.isInteger(m.seed) || m.seed < 0 || m.seed >= OPS_SEED_LIMIT) p.push('seed range');
  if (!OPS_ACTS[m.objective]) return [...p, `objective ${m.objective}`];
  const d = opsDifficultyIndex(m.difficulty);
  if (d < 0) p.push(`difficulty ${m.difficulty}`);
  if (m.players !== 1 && m.players !== 2) p.push(`players ${m.players}`);
  if (!Number.isInteger(m.pool) || m.pool <= 0 || m.pool >= 2 ** OPS_PACKAGES.length)
    p.push('pool signature');
  const packages = opsPackagesOf(m.pool);
  const arena = opsArena(m.arena);
  if (!arena) return [...p, `unknown arena ${m.arena}`];
  if (!packages.includes(arena.origin)) p.push(`${arena.id}: not in the pool`);
  if (!arena.objectives.includes(m.objective)) p.push(`${arena.id}: no ${m.objective}`);
  if (!arena.players.includes(m.players)) p.push(`${arena.id}: not for ${m.players} players`);
  const pkg = OPS_DATA.packages.find((x) => x.id === arena.origin);
  if (pkg && m.outfit !== pkg.outfit) p.push(`outfit ${m.outfit} (RO-11: ${pkg.outfit})`);
  const allowed = opsWeapons(arena);
  for (const w of m.weapons)
    if (!allowed.includes(w)) p.push(`weapon ${w} may not drop here (RO-12)`);
  if (m.objective === 'safeguard') {
    const t = OPS_DATA.targets.find((x) => x.id === m.target);
    if (!t) p.push(`unknown target ${m.target ?? 'none'}`);
    else if (!t.tags.some((g) => arena.tags.includes(g)))
      p.push(`${t.id} does not fit ${arena.id}'s tags`);
  } else if (m.target !== null) p.push('a Defeat operation has no target');
  const rules = OPS_RULES[m.objective];
  if (m.acts.length !== rules.length) p.push(`${m.acts.length} acts (${rules.length})`);
  const budgets = opsBudgets(m.objective, m.difficulty, m.players);
  const maxUnits = opsMaxUnits(arena);
  const cost = OPS_DATA.budgets.cost;
  const cheapest = Math.min(...Object.values(cost));
  m.acts.forEach((act, i) => {
    const at = `act ${i + 1}`;
    const rule = rules[i];
    if (!rule) return;
    const defs: [OpsEnemyDef, number][] = [];
    for (const u of act.units) {
      const e = opsEnemy(u.kit);
      if (!e) {
        p.push(`${at}: unknown kit ${u.kit}`);
        continue;
      }
      if (!Number.isInteger(u.count) || u.count < 1) p.push(`${at}: ${u.kit} count ${u.count}`);
      if (!opsKitEligible(e, packages, d, arena, m.enemies, m.extras.mounted))
        p.push(`${at}: ${u.kit} is not eligible here`);
      defs.push([e, u.count]);
    }
    const n = (r: OpsRole) => defs.reduce((s, [e, c]) => s + (e.opsRole === r ? c : 0), 0);
    const total = defs.reduce((s, [, c]) => s + c, 0);
    const spent = defs.reduce((s, [e, c]) => s + cost[e.opsRole!] * c, 0);
    if (spent !== act.cost) p.push(`${at}: cost ${act.cost} (counted ${spent})`);
    if (act.budget !== budgets[i]) p.push(`${at}: budget ${act.budget} (${budgets[i]})`);
    if (spent > act.budget) p.push(`${at}: over budget (${spent} > ${act.budget})`);
    if (total > maxUnits) p.push(`${at}: ${total} units over the cap ${maxUnits}`);
    for (const r of rule.must) if (n(r) < 1) p.push(`${at}: no ${r} unit (RO-4)`);
    const roles = new Set<OpsRole>([...rule.must, ...rule.fill]);
    if (rule.captain) roles.add('elite');
    for (const [e] of defs)
      if (!roles.has(e.opsRole!))
        p.push(`${at}: ${e.kit} (${e.opsRole}) is not in this act's rule`);
    const elites = n('elite');
    if (rule.captain) {
      const c = act.captain ? opsEnemy(act.captain) : undefined;
      if (!c || c.opsRole !== 'elite') p.push(`${at}: no eligible Operation Captain`);
      if (elites !== 1) p.push(`${at}: ${elites} elites (the captain only)`);
    } else if (act.captain !== null) p.push(`${at}: a captain outside act 5`);
    if (m.objective === 'defeat' && i === 3 && elites !== 1)
      p.push(`${at}: ${elites} elites (one)`);
    if (n('specialist') > OPS_MAX_SPECIALISTS + (m.players > 1 ? 1 : 0))
      p.push(`${at}: too many specialists`);
    if (rule.attacker && !defs.some(([e]) => e.objectiveAttacker))
      p.push(`${at}: no objective attacker (RO-9)`);
    if (total < maxUnits && act.budget - spent >= cheapest * 2)
      p.push(`${at}: under-filled (${spent} of ${act.budget})`);
  });
  // M41c (Guo 2026-12-30): in Safeguard, cover never stands on the way out.
  if (m.objective === 'safeguard')
    for (const prop of m.extras.props)
      if (opsOnWayOut(arena, prop.x)) p.push(`cover at ${prop.x} stands on the way out`);
  if (!OPS_DIFFICULTIES.includes(m.difficulty as never)) return p;
  const again = opsGenerate({
    seed: m.seed,
    objective: m.objective,
    difficulty: m.difficulty,
    players: m.players,
    pool: m.pool,
    enemies: m.enemies,
    cover: m.extras.cover,
    arms: m.extras.arms,
    mounted: m.extras.mounted,
  });
  if (!again || opsCanonical(again) !== opsCanonical(m))
    p.push('not the same when generated again');
  return p;
}
