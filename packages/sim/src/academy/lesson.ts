import { fx } from '../math/fixed';
import { recipeDone } from '../combat/recipes';
import { HEROES } from '../combat/roster';
import { routeAction } from '../combat/roster';
import type { LessonGoal, LessonPhaseDef } from '../combat/types';
import {
  DefEvent,
  EncEvent,
  GrabEvent,
  GunLost,
  ItemState,
  MoveState,
  type Fighter,
  type World,
} from '../world/types';
import { heroOf } from '../world/world';
import { PassPhase, SharedEvent } from '../shared/state';
import { WeaponEvent, EnvEvent } from '../world/types';
import { CustodyState, GateState, M33Event, ZoneState } from '../shared/m33state';
import { M34Event } from '../shared/m34state';
import { HoldKind, UnitPhase } from '../objectives/state';
import { Evidence, GroupState, ItemCondition, VsCustody } from '../objectives/vsledger';
import { LiftPhase } from '../shared/m37state';
import { caseEvidence } from '../shared/m37';

/**
 * M11 Academy lesson goals, read from the world state every simulation step (the lesson
 * never changes the simulation). One tracker per lesson phase.
 */
export interface LessonTracker {
  /** Goals met at least once in the current attempt (guided practice: in any order). */
  met: LessonGoal[];
  /** Completed attempts of the whole goal list (trial and mastery). */
  done: number;
  /** World frame the current attempt began. */
  since: number;
  /** Hero x when the attempt began (walk goal). */
  startX: number;
  lastDefFrame: number;
  /** Route length of the followed dummy already counted (special/ultimate/recipe goals). */
  seenRoute: number[];
  /** M21 drill counters as last seen (a rise meets the goal), and held firearms' rounds. */
  drill: Record<string, number>;
  rounds: Record<number, number>;
  /** M31c: the hero was in a Combo Breaker last step (a breaker counts once). */
  lastBreaker?: boolean;
  /** M35a: hero depth (z) when the attempt began (depth goal). */
  startZ?: number;
  /** M35a: held weapons' integrity as last seen (weaponHit goal). */
  integrity?: Record<number, number>;
  /**
   * M35b: per enemy (body id), the frame each hero last hit it (hero body id -> frame), for
   * the cooperative redirect.
   */
  struck?: Record<number, Record<number, number>>;
}

/** M35b: a cooperative redirect counts when both heroes hit the enemy within this window. */
export const COOP_REDIRECT_WINDOW = 180;

/** M21 drill counters read from the drill room's records (never changed by a lesson). */
export function drillCounters(world: World): Record<string, number> {
  const gh = world.greenhouse;
  const p = world.pursuit;
  return {
    reciprocal: world.coop.reciprocal,
    teamFinisher: world.coop.finishers,
    pursuitControl: p?.record.dismounted ?? 0,
    pursuitSave: p?.record.saves ?? 0,
    grenadeReturn: gh?.record.returned ?? 0,
    repair: gh?.record.repairs ?? 0,
    containerOpen: gh?.record.opened ?? 0,
    disarm: world.encounter?.boss?.gunLost === GunLost.Disarmed ? 1 : 0,
    // M28: people brought to safety, Garran's winch loads redirected.
    rescue: world.objectives?.units.filter((u) => u.locked).length ?? 0,
    redirect: world.encounter?.boss?.redirects ?? 0,
    // M31c: marked hostile actions a hero interrupted (Convoy Interruption).
    interrupt: (world.objectives?.channels ?? []).reduce((n, c) => n + c.stops, 0),
    // M35a: food eaten on a stage run (the Stage 1 and 2 walk-over meals keep no log).
    eat: world.run?.stats.food ?? 0,
    // M35b package goals (review 24 check 3), each from a record the room already keeps.
    // Tagged handoffs a partner claimed (any pair; `reciprocal` counts only the twins' routes).
    handoff: world.coop.handoffs,
    // Storm: a protected person freed from the hazard (stabilized) and brought to shelter.
    stabilize: world.objectives?.units.filter((u) => u.phase !== UnitPhase.Captive).length ?? 0,
    shelter: world.objectives?.units.filter((u) => u.locked).length ?? 0,
    // Reedwater: civilian zones Cleared, key targets restrained, the emergency gate stopped.
    // A market zone's people reached safety without an intimidation disrupting them.
    evacuate:
      world.m33?.zones.filter((z) => z.state === ZoneState.Cleared && !z.disrupted).length ?? 0,
    restrain:
      world.m33?.custody.filter(
        (c) =>
          c.key && c.state >= CustodyState.RestraintProtected && c.state <= CustodyState.HandedOff,
      ).length ?? 0,
    gateInterrupt: world.m33?.gate === GateState.Interrupted ? 1 : 0,
    // Medicine Road: barriers cleared and repairs completed (the M34 hold targets).
    barrierClear:
      world.m34?.targets.filter((t) => t.kind === HoldKind.Clear && t.state === 2).length ?? 0,
    repairGuard:
      world.m34?.targets.filter((t) => t.kind === HoldKind.Repair && t.state === 2).length ?? 0,
    // A mounted hostile brought down to zero Stability: the safe dismount (riders.ts).
    safeDismount: world.bodies.filter(
      (b) => b.team === 'enemy' && b.ext?.rider?.phase === PassPhase.Dismounted,
    ).length,
    // M37d Survey Recovery Drill: candidates verified (a reference copy's own evidence),
    // cases tagged (and Intact), market groups Cleared undisrupted, Ivo stopped before the cage.
    ...surveyCounters(world),
  };
}

function surveyCounters(world: World): Record<string, number> {
  const s = world.m37;
  if (!s) return { caseVerify: 0, caseTag: 0, caseIntact: 0, groupClear: 0, liftStop: 0 };
  const r = s.record;
  const tagged = r.items.filter(
    (i) => i.custody === VsCustody.Tagged || i.custody === VsCustody.Council,
  );
  return {
    caseVerify: s.cases.filter((c) => caseEvidence(world, c).evidence === Evidence.Verified).length,
    caseTag: tagged.length,
    caseIntact: tagged.filter((i) => i.condition === ItemCondition.Intact).length,
    groupClear: r.groups.filter((g) => g.state === GroupState.Cleared && !g.disrupted).length,
    // Stopped before the cage: the lift attempt ended in the stagger (not the safety brake).
    liftStop: s.ivo && s.ivo.lift === LiftPhase.Done && s.ivo.step < 3 ? 1 : 0,
  };
}

/** A hero has to walk this far for the walk goal. */
export const WALK_GOAL = fx(300);
/** M35a: a hero has to move this far into (or out of) the depth lanes for the depth goal. */
export const DEPTH_GOAL = fx(120);

/**
 * M35b: the same attempt carried into a rebuilt room (the hero was knocked out): the goals
 * already met and the attempts done stay; every counter starts again from the new world.
 */
export function rebaseTracker(t: LessonTracker, world: World, slot = 0): void {
  const { met, done } = t;
  Object.assign(t, newTracker(world, slot), { met, done });
}

export function newTracker(world: World, slot = 0): LessonTracker {
  const h = heroOf(world, slot);
  return {
    met: [],
    done: 0,
    since: world.frame,
    startX: h?.x ?? 0,
    startZ: h?.z ?? 0,
    lastDefFrame: h?.defFrame ?? -1,
    seenRoute: world.bodies.map(() => 0),
    drill: drillCounters(world),
    rounds: {},
    integrity: heldIntegrity(world),
  };
}

/** M35a: the integrity of every weapon a hero holds, by item id. */
function heldIntegrity(world: World): Record<number, number> {
  const heroes = new Set(world.bodies.filter((b) => b.team === 'hero').map((b) => b.id));
  const out: Record<number, number> = {};
  for (const it of world.items)
    if (it.state === ItemState.Held && heroes.has(it.holder)) out[it.id] = it.integrity;
  return out;
}

/** M21 drill goals that happened this step (counters that rose, events of this frame). */
function drillGoals(world: World, t: LessonTracker, out: LessonGoal[]): void {
  const now = drillCounters(world);
  for (const [k, v] of Object.entries(now)) {
    if (v > (t.drill[k] ?? 0)) out.push(k as LessonGoal);
    t.drill[k] = v;
  }
  const ev = world.encounter?.event;
  if (ev && ev.frame === world.frame) {
    if (ev.kind === EncEvent.CallBroken) out.push('callBreak');
    if (ev.kind === EncEvent.BreachStopped) out.push('breachStop');
  }
  const heroes = new Set(world.bodies.filter((b) => b.team === 'hero').map((b) => b.id));
  const held: Record<number, number> = {};
  for (const it of world.items) {
    if (it.state !== ItemState.Held || !heroes.has(it.holder)) continue;
    held[it.id] = it.ammo;
    const before = t.rounds[it.id];
    if (before !== undefined && it.ammo < before) out.push('firearmShot');
  }
  t.rounds = held;
  // M35a: a held weapon wore on contact (its integrity fell while still in hand).
  const worn = heldIntegrity(world);
  for (const [id, v] of Object.entries(worn)) {
    const before = t.integrity?.[Number(id)];
    if (before !== undefined && v < before) out.push('weaponHit');
  }
  t.integrity = worn;
}

/** Goals that happened this step for the hero in `slot`. */
export function goalsNow(
  world: World,
  slot: number,
  t: LessonTracker,
  recipe: string | null,
  technique: string | null = null,
): LessonGoal[] {
  const h = heroOf(world, slot);
  if (!h) return [];
  // M35a: an event of the step that just ran carries that step's frame (the world's frame
  // counter rises at the end of a step, before the lesson reads it); the current frame is
  // kept for goals checked before any step.
  const just = (frame: number) => frame === world.frame - 1 || frame === world.frame;
  const out: LessonGoal[] = [];
  drillGoals(world, t, out);
  if (Math.abs(h.x - t.startX) >= WALK_GOAL) out.push('walk');
  if (h.state === MoveState.Air && h.y > 0) out.push('jump');
  if (h.state === MoveState.Dash) out.push('dash');
  // M35a core goals: into the depth lanes, a weapon taken with Grab, food eaten, a throw.
  if (Math.abs(h.z - (t.startZ ?? h.z)) >= DEPTH_GOAL) out.push('depth');
  if (
    just(h.weaponFrame) &&
    (h.weaponEvent === WeaponEvent.Pickup || h.weaponEvent === WeaponEvent.Reclaim)
  )
    out.push('pickup');
  const log = world.shared?.log;
  if (log && log.kind === SharedEvent.Eat && just(log.frame) && log.a === h.id) out.push('eat');
  if (just(h.grabFrame) && h.grabEvent === GrabEvent.Throw) out.push('throw');
  // M35b: the environment's log (Stage 1's mill): an enemy driven into a surface, a fragment
  // this hero broke loose, the cog guarded; a redirect when both heroes struck that enemy.
  packageEvents(world, h, t, just, out);
  // M31c: a Grab Escape out of an enemy hold (Break the Hold, Kael's Chain Control) and a
  // Combo Breaker.
  if (just(h.grabFrame) && h.grabEvent === GrabEvent.Escape) out.push('escape');
  if (h.state === MoveState.Breaker && t.lastBreaker !== true) out.push('breaker');
  t.lastBreaker = h.state === MoveState.Breaker;
  if (h.defFrame !== t.lastDefFrame && h.defFrame >= 0) {
    t.lastDefFrame = h.defFrame;
    if (h.defEvent === DefEvent.Guard) out.push('guard');
    if (h.defEvent === DefEvent.Exact || h.defEvent === DefEvent.ExactBreak)
      out.push('exact', 'guard');
    if (h.defEvent === DefEvent.Counter) out.push('counter');
  }
  const kit = HEROES[h.hero];
  const r = recipe ? kit?.recipes.find((x) => x.id === recipe) : undefined;
  world.bodies.forEach((d, i) => {
    if (d.team === h.team) return;
    const route = d.ctx.route;
    if (!d.ctx.open) {
      t.seenRoute[i] = 0;
      return;
    }
    const from = t.seenRoute[i] ?? 0;
    for (let k = from; k < route.length; k += 1) {
      const code = route[k]!;
      if (Math.trunc(code / 64) !== h.hero) continue;
      const a = routeAction(code);
      if (a?.category === 'special') out.push('special');
      if (a?.category === 'ultimate') out.push('ultimate');
      // M35a: the four heights (an aerial, a low and a ground attack that connect).
      if (a?.category === 'aerial') out.push('aerial');
      if (a?.category === 'low') out.push('low');
      if (a?.category === 'ground') out.push('ground');
      if (technique && a?.id === technique) out.push('technique');
    }
    if (r && route.length > from && recipeDone(r, route, h.hero)) out.push('recipe');
    t.seenRoute[i] = route.length;
  });
  return out;
}

/** M35b: the package goals read from this step's event logs (environment, shared, M33, M34). */
function packageEvents(
  world: World,
  h: Fighter,
  t: LessonTracker,
  just: (frame: number) => boolean,
  out: LessonGoal[],
): void {
  // Who last struck each enemy, by hero (cooperative redirect).
  const struck = (t.struck ??= {});
  for (const e of world.bodies) {
    if (e.team !== 'enemy' || e.lastHitBy === 0 || !just(e.lastHitFrame)) continue;
    (struck[e.id] ??= {})[e.lastHitBy] = e.lastHitFrame;
  }
  const env = world.environment.log;
  if (just(env.frame)) {
    const target = world.bodies.find((b) => b.id === env.target);
    if (env.kind === EnvEvent.Impact && target?.team === 'enemy') {
      out.push('impact');
      const by = struck[target.id] ?? {};
      const heroes = world.bodies.filter((b) => b.team === 'hero');
      if (
        heroes.length >= 2 &&
        heroes.every((x) => world.frame - (by[x.id] ?? -100000) <= COOP_REDIRECT_WINDOW)
      )
        out.push('coopRedirect');
    }
    if (env.kind === EnvEvent.Fragment && env.target === h.id) out.push('fragment');
    if (env.kind === EnvEvent.HazardGuard && env.target === h.id) out.push('hazardGuard');
  }
  const shared = world.shared?.log;
  if (shared && shared.kind === SharedEvent.Redirect && just(shared.frame) && shared.b === h.id)
    out.push('debrisRedirect');
  const m33 = world.m33?.log;
  if (m33 && m33.kind === M33Event.Pull && just(m33.frame) && m33.a === h.id)
    out.push('hookControl');
  const m34 = world.m34?.log;
  if (m34 && m34.kind === M34Event.Recovered && just(m34.frame) && m34.b === h.id)
    out.push('caseRecover');
}

/** Guided practice: every goal met once, in any order. Returns true when complete. */
export function stepGuided(
  world: World,
  slot: number,
  t: LessonTracker,
  goals: readonly LessonGoal[],
  recipe: string | null,
  technique: string | null = null,
): boolean {
  for (const g of goalsNow(world, slot, t, recipe, technique))
    if (!t.met.includes(g)) t.met.push(g);
  return goals.every((g) => t.met.includes(g));
}

export type PhaseResult = 'running' | 'complete' | 'timeout';

/**
 * Trial or mastery: the goal list `count` times; with a time limit, every attempt must be
 * finished within `frames` of its start (a timed-out attempt starts again, no penalty).
 */
export function stepPhase(
  world: World,
  slot: number,
  t: LessonTracker,
  phase: LessonPhaseDef,
  recipe: string | null,
  technique: string | null = null,
): PhaseResult {
  for (const g of goalsNow(world, slot, t, recipe, technique))
    if (!t.met.includes(g)) t.met.push(g);
  if (phase.goals.every((g) => t.met.includes(g))) {
    t.done += 1;
    restart(world, slot, t);
    if (t.done >= phase.count) return 'complete';
  } else if (phase.frames > 0 && world.frame - t.since > phase.frames) {
    t.done = 0;
    restart(world, slot, t);
    return 'timeout';
  }
  return 'running';
}

function restart(world: World, slot: number, t: LessonTracker): void {
  const h = heroOf(world, slot);
  t.met = [];
  t.since = world.frame;
  t.startX = h?.x ?? t.startX;
  t.startZ = h?.z ?? t.startZ;
}
