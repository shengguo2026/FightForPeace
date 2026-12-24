import { ActionBit, DirBit } from '../src/input/bits';
import { surveyHoldFor } from '../src/shared/m37';
import { SurveyHold } from '../src/shared/m37state';
import { surveyBotInput } from './surveyBot';
import { fx } from '../src/math/fixed';
import { actionOf } from '../src/combat/actions';
import { nonCombatant } from '../src/combat/damage';
import { HEROES, PICKABLE_HEROES, PROGRESSION } from '../src/combat/roster';
import { weaponIndex } from '../src/combat/armory';
import { WEAPONS } from '../src/combat/armory';
import type { LessonDef, LessonGoal, LessonPhaseDef } from '../src/combat/types';
import { newPilot, pilotInput, inputFor, type PilotState } from '../src/academy/pilot';
import {
  newTracker,
  rebaseTracker,
  stepGuided,
  stepPhase,
  type LessonTracker,
} from '../src/academy/lesson';
import { partnerInput } from '../src/academy/partner';
import {
  lessonCounterHit,
  lessonHeroList,
  placePartner,
  setupLessonWorld,
  yardDummies,
  yardTrainer,
} from '../src/academy/setup';
import { METER } from '../src/combat/meter';
import {
  ItemState,
  MoveState,
  type Fighter,
  type FrameInput,
  type World,
} from '../src/world/types';
import { createWorld, heroOf, step, type WorldOptions } from '../src/world/world';
import { MoverPhase } from '../src/shared/state';
import { HazardPhase } from '../src/world/types';
import { botInput } from './arenaBot';
import { holdSpots, carryingObjective, caseOf } from '../src/shared/m34';
import { convoyOf, truckMoving } from '../src/objectives/convoy';
import { HoldKind, UnitPhase, CaseState, objectiveDefs } from '../src/objectives/state';
import { objectiveHint } from '../src/objectives/units';
import { CustodyState, GateState } from '../src/shared/m33state';

/**
 * M35b lesson bot (review 24 check 8, the M21 pattern): a stand-in player that takes a lesson
 * from Guided Practice to Certified (and Mastered where there is a Mastery Goal), in the world
 * the Academy builds for it. It only makes inputs; the lesson reads the world as in play.
 * Not an AI for the game.
 */
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

export function allLessons(): LessonDef[] {
  return PROGRESSION.academy.flatMap((r) => [...r.lessons]);
}

/** The heroes a lesson offers on a fresh profile (Free Practice's four when not fixed). */
export function offeredHeroes(def: LessonDef): string[] {
  if (def.hero) return [def.hero];
  if (def.heroes && def.heroes.length > 0) return [...def.heroes];
  return [...PICKABLE_HEROES];
}

/** The world a lesson phase starts in (as the Academy runner builds it). */
export function lessonWorld(def: LessonDef, hero: string, seed = 7): World {
  const heroes = lessonHeroList(def, hero);
  const loadouts = techniqueLoadout(def, hero);
  const d = def.drill;
  if (d?.room || d?.corridor || d?.arena) {
    const opts: WorldOptions = { difficulty: 'easy', heroes, loadouts };
    if (d.arena) opts.arena = d.arena;
    if (d.room) opts.greenhouse = d.room;
    if (d.corridor) opts.pursuit = d.corridor;
    const dw = createWorld(seed, opts);
    setupLessonWorld(dw, def);
    return dw;
  }
  const mill = def.place === 'mill';
  const w = createWorld(seed, {
    dummies: yardDummies(def),
    armory: mill || !!def.armory,
    environment: mill,
    heroes,
    loadouts,
    trainer: yardTrainer(def),
    counterHit: lessonCounterHit(def, hero),
  });
  const h = heroOf(w, 0)!;
  const dummy = w.bodies.find((b) => b.team === 'enemy')!;
  h.x = dummy.x - fx(160);
  h.z = dummy.z;
  h.facing = 1;
  if (def.meter)
    for (const s of [0, 1]) {
      const x = heroOf(w, s);
      if (x) x.meter = Math.trunc((METER.max * def.meter) / 100);
    }
  setupLessonWorld(w, def);
  return w;
}

/** An Acquisition Challenge equips its technique for the lesson (Special or Ultimate slot). */
function techniqueLoadout(def: LessonDef, hero: string): WorldOptions['loadouts'] {
  if (!def.grants || !def.technique) return undefined;
  const kit = HEROES.find((h) => h.id === hero)!;
  const a = kit.actions.find((x) => x.id === def.technique)!;
  return [[{ kind: a.category as 'special' | 'ultimate', dir: a.dir, action: a.id }]];
}

export interface BotState {
  pilot: PilotState;
  steps: LessonDef['recipe'];
  route: string | null;
  tick: number;
}

export function newBot(): BotState {
  return { pilot: newPilot(), steps: null, route: null, tick: 0 };
}

function walkTo(h: Fighter, x: number, z: number, rx = fx(24), rz = fx(10)): FrameInput | null {
  const dx = x - h.x;
  const dz = z - h.z;
  if (Math.abs(dx) <= rx && Math.abs(dz) <= rz) return null;
  return {
    ...IDLE,
    moveX: Math.abs(dx) > rx ? (dx > 0 ? 1 : -1) : 0,
    moveZ: Math.abs(dz) > rz ? (dz > 0 ? 1 : -1) : 0,
  };
}

const free = (h: Fighter) =>
  h.action < 0 && (h.state === MoveState.Idle || h.state === MoveState.Walk);

function nearestEnemy(w: World, h: Fighter): Fighter | undefined {
  let best: Fighter | undefined;
  let bd = 0;
  for (const e of w.bodies) {
    if (e.team !== 'enemy' || e.ko || nonCombatant(e)) continue;
    const d = Math.abs(e.x - h.x) + 2 * Math.abs(e.z - h.z);
    if (!best || d < bd) {
      best = e;
      bd = d;
    }
  }
  return best;
}

/** Plays a recipe of the hero's kit (restarting it when it ends or fails). */
function recipeInput(w: World, h: Fighter, bot: BotState, recipe: string): FrameInput {
  const kit = HEROES[h.hero]!;
  const r = kit.recipes.find((x) => x.id === recipe);
  if (!r) return IDLE;
  if (bot.route !== recipe || bot.pilot.done) {
    if (!free(h)) return IDLE;
    const e = nearestEnemy(w, h);
    if (e) {
      // Step in front of the enemy first (a recipe opens at close range).
      const go = walkTo(h, e.x - fx(80), e.z, fx(20), fx(8));
      if (go) return go;
      if (h.facing !== 1) return { ...IDLE, moveX: 1 };
      if (!w.encounter && e.state !== MoveState.Idle && e.state !== MoveState.Walk) return IDLE;
    }
    bot.route = recipe;
    bot.pilot = newPilot();
  }
  return pilotInput(w, 0, r.steps, bot.pilot);
}

/** The frames until the attack an enemy is starting makes contact (null: none coming). */
function incoming(w: World, h: Fighter): { e: Fighter; left: number } | null {
  for (const e of w.bodies) {
    if (e.team !== 'enemy' || e.state !== MoveState.Attack) continue;
    const a = actionOf(e);
    if (!a) continue;
    if (Math.abs(e.x - h.x) > fx(260) || Math.abs(e.z - h.z) > fx(50)) continue;
    const left = a.startup - e.stateFrame;
    if (left >= 0) return { e, left };
  }
  return null;
}

/** Defensive goals against the training partner: guard, exact, counter, breaker. */
function defenseInput(w: World, h: Fighter, goal: LessonGoal): FrameInput | null {
  if (goal === 'breaker') {
    if (h.state === MoveState.Hitstun && h.defense >= 75)
      return { ...IDLE, pressed: ActionBit.Guard | ActionBit.Ultimate, held: ActionBit.Guard };
    return IDLE;
  }
  const hit = incoming(w, h);
  if (!hit) return null;
  const toward = hit.e.x >= h.x ? 1 : -1;
  if (goal === 'counter') {
    if (hit.left === 3)
      return { ...IDLE, moveX: toward, dirPressed: toward > 0 ? DirBit.right : DirBit.left };
    if (hit.left === 2)
      return { ...IDLE, moveX: toward, pressed: ActionBit.Guard, held: ActionBit.Guard };
    if (hit.left < 2) return { ...IDLE, moveX: toward, held: ActionBit.Guard };
    return IDLE;
  }
  // guard and exact: press 2 frames before contact (inside the exact window), then hold.
  if (hit.left === 2) return { ...IDLE, pressed: ActionBit.Guard, held: ActionBit.Guard };
  if (hit.left < 2) return { ...IDLE, held: ActionBit.Guard };
  return IDLE;
}

function pickUp(w: World, h: Fighter, pred: (def: number) => boolean): FrameInput | null {
  const it = w.items
    .filter((i) => i.state === ItemState.Ground && i.holder === 0 && pred(i.def))
    .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  if (!it) return null;
  const go = walkTo(h, it.x, it.z, fx(20), fx(10));
  if (go) return go;
  return free(h) && w.frame % 2 === 0 ? { ...IDLE, pressed: ActionBit.Interact } : IDLE;
}

const heldDef = (w: World, h: Fighter) =>
  h.item !== 0 ? WEAPONS[w.items.find((i) => i.id === h.item)?.def ?? -1] : undefined;

/** Strikes the dummy (or nearest enemy) from close range. */
function strike(w: World, h: Fighter, e: Fighter | undefined, bits = ActionBit.Attack): FrameInput {
  if (!e) return IDLE;
  const side = h.x <= e.x ? -1 : 1;
  const go = walkTo(h, e.x + side * fx(80), e.z, fx(30), fx(10));
  if (go && free(h)) return go;
  const want = e.x >= h.x ? 1 : -1;
  if (want !== h.facing && free(h)) return { ...IDLE, moveX: want };
  return w.frame % 10 === 0 ? { ...IDLE, pressed: bits, held: bits } : IDLE;
}

const press = (h: Fighter): FrameInput => ({
  ...IDLE,
  pressed: free(h) ? ActionBit.Interact : 0,
  held: ActionBit.Interact,
});

/**
 * A drill room's habits (the M34d/M33b bots' rules without a stage run): keep a hold going,
 * restrain a key target, rack or recover a case, free a person, work an open hold once the
 * fight nearby is over, and otherwise fight.
 */
function drillInput(w: World): FrameInput {
  const h = heroOf(w, 0);
  if (!h || h.ko) return IDLE;
  const m34 = w.m34;
  if (m34 && (m34.hold[0]?.target ?? -1) !== -1) return { ...IDLE, held: ActionBit.Interact };
  if (h.state === MoveState.Channel) return { ...IDLE, held: ActionBit.Interact };
  const m33 = w.m33;
  if (m33) {
    if (m33.custody.some((c) => c.state === CustodyState.RestraintProtected && c.by === h.id))
      return IDLE;
    const key = m33.custody
      .filter((c) => c.key && c.state === CustodyState.ControlledIncapacitation)
      .map((c) => w.bodies.find((b) => b.id === c.id))
      .find((b) => !!b);
    if (key) return walkTo(h, key.x, key.z, fx(70), fx(24)) ?? press(h);
  }
  if (m34 && carryingObjective(w, h)) {
    const item = w.items.find((i) => i.id === h.item);
    const k = item ? caseOf(w, item.id) : undefined;
    if (k && k.ledger >= 0 && m34.truck && !truckMoving(m34.truck)) {
      const c = convoyOf(w)!;
      return walkTo(h, m34.truck.x + fx(c.hatch), m34.truck.z + fx(40), fx(30), fx(14)) ?? press(h);
    }
  }
  const near = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && Math.abs(e.x - h.x) < fx(700),
  );
  if (near) return botInput(w, 0);
  if (objectiveHint(w, h) !== HoldKind.None) return press(h);
  const o = w.objectives;
  const captive = o?.units.find((u) => u.phase === UnitPhase.Captive);
  if (captive) return walkTo(h, captive.x, captive.z + fx(20), fx(30), fx(14)) ?? press(h);
  if (m34) {
    const loose = m34.cases
      .filter((k) => !k.racked && k.carrier === 0)
      .map((k) => w.items.find((i) => i.id === k.item))
      .find((i) => !!i && i.state === ItemState.Ground && i.holder === 0);
    if (loose) return walkTo(h, loose.x, loose.z, fx(20), fx(10)) ?? press(h);
    for (const sp of holdSpots(w)) {
      const t = m34.targets[sp.target]!;
      if (sp.fallback || t.state === 2 || t.kind === HoldKind.Deliver) continue;
      if (t.kind === HoldKind.Repair && truckMoving(m34.truck)) continue;
      return walkTo(h, sp.x, sp.z, fx(30), fx(16)) ?? press(h);
    }
  }
  const far = w.bodies.some((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e));
  if (far) return botInput(w, 0);
  void CaseState;
  return IDLE;
}

/** Per world: the last position, frames without progress and an active sidestep. */
const STUCK = new WeakMap<
  World,
  { x: number; z: number; still: number; side: number; until: number }
>();

/** A walk that makes no progress for a third of a second steps aside in depth for a moment. */
function unstick(w: World, h: Fighter, input: FrameInput): FrameInput {
  let s = STUCK.get(w);
  if (!s) STUCK.set(w, (s = { x: h.x, z: h.z, still: 0, side: 1, until: 0 }));
  if (w.frame < s.until) return { ...input, moveX: input.moveX, moveZ: s.side as 1 | -1 };
  const trying = input.moveX !== 0 || input.moveZ !== 0;
  const still = trying && Math.abs(h.x - s.x) < fx(1) && Math.abs(h.z - s.z) < fx(1);
  s.still = still && free(h) ? s.still + 1 : 0;
  s.x = h.x;
  s.z = h.z;
  if (s.still >= 20) {
    s.still = 0;
    s.side = h.z < (w.bounds.minZ + w.bounds.maxZ) / 2 ? 1 : -1;
    s.until = w.frame + 40;
  }
  return input;
}

/** One frame of the stand-in player for the goals still open. */
export function lessonBotInput(
  w: World,
  def: LessonDef,
  open: readonly LessonGoal[],
  bot: BotState,
): FrameInput {
  const h = heroOf(w, 0);
  if (!h) return IDLE;
  return unstick(w, h, lessonBotInner(w, def, open, bot));
}

function lessonBotInner(
  w: World,
  def: LessonDef,
  open: readonly LessonGoal[],
  bot: BotState,
): FrameInput {
  const h = heroOf(w, 0);
  if (!h) return IDLE;
  bot.tick += 1;
  const goal = open[0];
  const dummy = nearestEnemy(w, h);
  switch (goal) {
    case 'walk':
      // Toward the side with more room, and back.
      return {
        ...IDLE,
        moveX: (h.x > (w.bounds.minX + w.bounds.maxX) / 2 === (Math.trunc(bot.tick / 300) % 2 === 0)
          ? -1
          : 1) as 1 | -1,
      };
    case 'depth': {
      const mid = (w.bounds.minZ + w.bounds.maxZ) / 2;
      const up = Math.trunc(bot.tick / 90) % 2 === 0;
      return { ...IDLE, moveZ: (up ? (h.z > mid ? -1 : -1) : 1) as 1 | -1 };
    }
    case 'jump':
      return free(h) ? { ...IDLE, pressed: ActionBit.Jump } : IDLE;
    case 'dash':
      return free(h) && bot.tick % 20 === 0
        ? { ...IDLE, pressed: ActionBit.Dash, moveX: 1, dirPressed: DirBit.right }
        : IDLE;
    case 'recipe':
      return recipeInput(w, h, bot, def.recipe!);
    case 'aerial':
      return recipeInput(w, h, bot, 'aerial-conversion');
    case 'low':
    case 'ground':
      return recipeInput(w, h, bot, 'low-to-ground');
    case 'guard':
    case 'exact':
    case 'counter':
    case 'breaker':
      return (
        defenseInput(w, h, goal) ??
        (dummy && Math.abs(dummy.x - h.x) > fx(200)
          ? (walkTo(h, dummy.x - fx(120), dummy.z) ?? IDLE)
          : IDLE)
      );
    case 'pickup':
      if (h.item !== 0 && free(h)) return { ...IDLE, pressed: ActionBit.Interact, moveZ: 1 };
      return pickUp(w, h, (d) => !WEAPONS[d]?.provision) ?? IDLE;
    case 'eat': {
      const food = heldDef(w, h)?.provision;
      if (food) return free(h) ? { ...IDLE, pressed: ActionBit.Interact, moveZ: -1 } : IDLE;
      if (h.item !== 0 && free(h)) return { ...IDLE, pressed: ActionBit.Interact, moveZ: 1 };
      return pickUp(w, h, (d) => !!WEAPONS[d]?.provision) ?? IDLE;
    }
    case 'weaponHit': {
      if (h.item !== 0 && heldDef(w, h)?.class !== 'temporaryMelee' && free(h))
        return { ...IDLE, pressed: ActionBit.Interact, moveZ: 1 };
      if (h.item === 0) return pickUp(w, h, (d) => WEAPONS[d]?.class === 'temporaryMelee') ?? IDLE;
      return strike(w, h, dummy);
    }
    case 'throw': {
      if (h.state === MoveState.Grabbing)
        return h.stateFrame % 6 === 2 ? { ...IDLE, pressed: ActionBit.Interact } : IDLE;
      if (!dummy) return IDLE;
      const go = walkTo(h, dummy.x - fx(60), dummy.z, fx(14), fx(8));
      if (go && free(h)) return go;
      return free(h) && bot.tick % 8 === 0 ? { ...IDLE, pressed: ActionBit.Interact } : IDLE;
    }
    case 'technique': {
      const kit = HEROES[h.hero]!;
      const a = kit.actions.find((x) => x.id === def.technique);
      if (!a || !dummy) return IDLE;
      const go = walkTo(h, dummy.x - fx(90), dummy.z, fx(20), fx(8));
      if (go && free(h)) return go;
      if (h.facing !== 1 && free(h)) return { ...IDLE, moveX: 1 };
      return free(h) && bot.tick % 30 === 0 ? inputFor(a, h.facing) : IDLE;
    }
    case 'special':
    case 'ultimate':
      return free(h) && bot.tick % 40 === 0
        ? { ...IDLE, pressed: goal === 'special' ? ActionBit.Special : ActionBit.Ultimate }
        : IDLE;
    case 'fragment': {
      const b = w.environment.breakables.find((x) => x.fragment >= 0 && x.state < 3);
      if (!b) return IDLE;
      // The boards are solid: strike them from the side the hero stands on.
      const side = h.x >= b.x ? 1 : -1;
      const go = walkTo(h, b.x + side * (b.hw + fx(50)), b.z, fx(14), fx(10));
      if (go && free(h)) return go;
      if (h.facing !== -side && free(h)) return { ...IDLE, moveX: -side as 1 | -1 };
      return bot.tick % 12 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE;
    }
    case 'hazardGuard': {
      const z = w.environment.hazards[0];
      if (!z) return IDLE;
      const go = walkTo(h, z.x, z.z, fx(20), fx(8));
      if (go && z.phase === HazardPhase.Rest) return go;
      if (z.phase !== HazardPhase.Rest)
        return {
          ...IDLE,
          held: ActionBit.Guard,
          pressed: h.state === MoveState.Guard ? 0 : ActionBit.Guard,
        };
      return go ?? IDLE;
    }
    case 'impact':
    case 'coopRedirect': {
      // Drive the dummy into the mill's pillar: stand on its far side and chain into it.
      const s = w.environment.surfaces[0];
      if (!s || !dummy) return strike(w, h, dummy);
      const away = dummy.x <= s.x ? -1 : 1;
      if (Math.abs(dummy.z - s.z) > fx(20) && free(h))
        return walkTo(h, dummy.x + away * fx(70), s.z, fx(30), fx(8)) ?? IDLE;
      const go = walkTo(h, dummy.x + away * fx(75), dummy.z, fx(25), fx(8));
      if (go && free(h)) return go;
      const want = -away;
      if (want !== h.facing && free(h)) return { ...IDLE, moveX: want as 1 | -1 };
      return recipeInput(w, h, bot, 'foundation');
    }
    case 'interrupt': {
      // Strike the hostile working (or walking up to) a marked action.
      const chans = w.objectives?.channels ?? [];
      const c = chans.find((x) => x.actor !== 0 && x.phase === 2);
      const actor = c ? w.bodies.find((b) => b.id === c.actor) : undefined;
      if (actor) return strike(w, h, actor);
      // A hostile walking up to its marked spot: wait for it there (it runs faster than you).
      const defs = objectiveDefs(w)?.channels ?? [];
      const next =
        chans.findIndex((x) => x.phase === 1) >= 0
          ? chans.findIndex((x) => x.phase === 1)
          : chans.findIndex((x) => x.phase === 0);
      const spot = defs[next];
      if (spot && free(h)) {
        const go = walkTo(h, fx(spot.x) - fx(110), fx(spot.z), fx(30), fx(14));
        if (go) return go;
      }
      // No marked action yet: hold back and guard (beating everyone first leaves nothing to
      // interrupt), unless the room has no channel left to start.
      const waiting = w.objectives?.channels.some((x) => x.phase === 0);
      return waiting ? (defenseInput(w, h, 'guard') ?? IDLE) : drillInput(w);
    }
    case 'gateInterrupt': {
      // Cassian runs for the emergency gate's winch when pressed: let him reach it, then
      // strike him while he cranks (a beaten Cassian in custody never cranks).
      const m33 = w.m33;
      const boss = w.bodies
        .filter((b) => b.team === 'enemy' && !b.ko)
        .sort((a, b) => b.maxHealth - a.maxHealth)[0];
      if (!m33 || !boss) return drillInput(w);
      if (m33.gate === GateState.Commit) return strike(w, h, boss);
      // Below his gate line he cranks only once nobody presses him: step back and wait.
      const dev = w.encounter?.devices.find((d) => d.kind === 'emergency-gate');
      if (m33.gate === GateState.Ready && dev && boss.health * 4 <= boss.maxHealth)
        return walkTo(h, dev.x - fx(260), dev.z + fx(20), fx(30), fx(20)) ?? IDLE;
      return drillInput(w);
    }
    case 'caseRecover': {
      const m34 = w.m34;
      if (!m34) return drillInput(w);
      if (carryingObjective(w, h)) return drillInput(w);
      // A case on the floor: take it back.
      const loose = m34.cases
        .filter((k) => !k.racked && k.carrier === 0)
        .map((k) => w.items.find((i) => i.id === k.item))
        .find((i) => !!i && i.state === ItemState.Ground && i.holder === 0);
      if (loose) return walkTo(h, loose.x, loose.z, fx(20), fx(10)) ?? press(h);
      // A snatcher carrying one off: knock it out of his hands.
      const carrier = m34.cases.find((k) => k.carrier !== 0);
      const thief = carrier ? w.bodies.find((b) => b.id === carrier.carrier) : undefined;
      if (thief) return strike(w, h, thief);
      // Otherwise let the snatcher reach the rack, waiting on his way out (between the rack
      // and the left edge he runs for), guarding if struck at.
      const rack = m34.cases
        .filter((k) => k.racked)
        .map((k) => w.items.find((i) => i.id === k.item))
        .find((i) => !!i);
      if (rack) {
        const go = walkTo(h, rack.x - fx(220), rack.z, fx(30), fx(20));
        if (go && free(h)) return go;
        if (h.facing !== 1 && free(h)) return { ...IDLE, moveX: 1 };
      }
      return defenseInput(w, h, 'guard') ?? IDLE;
    }
    case 'handoff':
      // Open stagger handoffs for the partner with the foundation chain's last hit.
      return recipeInput(w, h, bot, 'foundation');
    case 'debrisRedirect': {
      const m = w.shared?.movers.find((x) => x.redirect);
      const tool = m && m.redirect !== 'any' ? m.redirect : null;
      const has = !tool || (heldDef(w, h)?.redirects ?? []).includes(tool);
      if (!has) {
        if (h.item !== 0 && free(h)) return { ...IDLE, pressed: ActionBit.Interact, moveZ: 1 };
        return pickUp(w, h, (d) => (WEAPONS[d]?.redirects ?? []).includes(tool!)) ?? drillInput(w);
      }
      if (!m) return drillInput(w);
      // Wait beside the debris's start before its warning, then strike it in the warning.
      const go = walkTo(h, m.x - fx(70), m.z, fx(30), fx(10));
      if (go && free(h)) return go;
      const want = m.x >= h.x ? 1 : -1;
      if (want !== h.facing && free(h)) return { ...IDLE, moveX: want };
      if (m.phase === MoverPhase.Warn)
        return bot.tick % 6 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE;
      return defenseInput(w, h, 'guard') ?? IDLE;
    }
    case 'hookControl': {
      const hook = weaponIndex('mooring-hook');
      const held = w.items.find((i) => i.id === h.item);
      if (held?.def !== hook) {
        if (h.item !== 0 && free(h)) return { ...IDLE, pressed: ActionBit.Interact, moveZ: 1 };
        return pickUp(w, h, (d) => d === hook) ?? drillInput(w);
      }
      const pulls = WEAPONS[hook]?.pulls ?? [];
      const b = w.environment.breakables.find((x) => (x.tags ?? []).some((t) => pulls.includes(t)));
      if (!b) return drillInput(w);
      const side = h.x <= b.x ? -1 : 1;
      const go = walkTo(h, b.x + side * (b.hw + fx(60)), b.z, fx(20), fx(10));
      if (go && free(h)) return go;
      const want = b.x >= h.x ? 1 : -1;
      if (want !== h.facing && free(h)) return { ...IDLE, moveX: want };
      return bot.tick % 12 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE;
    }
    // M37d Survey Recovery Drill: the survey bot works the room's cases, terraces and Ivo.
    case 'caseVerify':
    case 'caseTag':
    case 'caseIntact':
    case 'groupClear':
    case 'liftStop': {
      // The room's fight first (the stage bot's fight needs a stage run), then the cases.
      const busy = (w.m37?.hold[0]?.kind ?? 0) !== 0;
      // A carrier holding a genuine case: catch him before he loads it or leaves.
      const held = w.m37?.cases.find((c) => !c.decoy && c.carrier !== 0 && !c.gone);
      // Ivo going for the lift: catch him before the cage.
      const lift = w.m37?.ivo?.lift ?? 0;
      const ivo =
        goal === 'liftStop' && (lift === 1 || lift === 2)
          ? w.bodies.find((b) => b.id === w.encounter?.boss?.id && !b.ko)
          : undefined;
      const carrier =
        ivo ?? (held ? w.bodies.find((b) => b.id === held.carrier && !b.ko) : undefined);
      if (!busy && carrier) {
        const side = carrier.x >= h.x ? -1 : 1;
        const go = walkTo(h, carrier.x + side * fx(60), carrier.z, fx(24), fx(10));
        if (go && free(h)) return go;
        const want = carrier.x >= h.x ? 1 : -1;
        if (want !== h.facing && free(h)) return { ...IDLE, moveX: want };
        return bot.tick % 8 === 0 ? { ...IDLE, pressed: ActionBit.Attack } : IDLE;
      }
      // A case left to work comes first unless an enemy is close (one stuck at the far
      // station never holds the drill up).
      const work =
        goal === 'caseTag' &&
        !!w.m37?.cart &&
        (w.m37?.cases ?? []).some(
          (c, i) => c.carrier === 0 && !c.gone && surveyHoldFor(w, h, i) !== SurveyHold.None,
        );
      const near = w.bodies.some(
        (e) =>
          e.team === 'enemy' &&
          !e.ko &&
          !nonCombatant(e) &&
          Math.abs(e.x - h.x) < fx(work ? 300 : 900),
      );
      if (!busy && near) return botInput(w, 0);
      // The case to tag, worked directly (the survey bot would turn to a distant fight).
      const ci = work
        ? (w.m37?.cases ?? []).findIndex(
            (c, i) => c.carrier === 0 && !c.gone && surveyHoldFor(w, h, i) !== SurveyHold.None,
          )
        : -1;
      if (!busy && ci >= 0) {
        const c = w.m37!.cases[ci]!;
        const go = walkTo(h, c.x - fx(40), c.z, fx(20), fx(30));
        if (go && free(h)) return go;
        return {
          ...IDLE,
          pressed: bot.tick % 2 === 0 ? ActionBit.Interact : 0,
          held: ActionBit.Interact,
        };
      }
      return surveyBotInput(w, 0);
    }
    default:
      return drillInput(w);
  }
}

export interface LessonRun {
  certified: boolean;
  mastered: boolean;
  /** Where it stopped: phase and the goals still open. */
  stuck: string;
}

/**
 * Takes a lesson through Guided Practice, the Independent Trial and the Mastery Goal with
 * `hero`, each phase of a drill in a fresh room (as the runner does). `budget` frames per
 * phase.
 */
export function runLesson(def: LessonDef, hero: string, budget = 7200, seed = 7): LessonRun {
  const out: LessonRun = { certified: false, mastered: false, stuck: '' };
  const drill = !!(def.drill?.room || def.drill?.corridor || def.drill?.arena);
  let w = lessonWorld(def, hero, seed);
  const phases: { kind: 'guided' | 'trial' | 'mastery'; phase: LessonPhaseDef | null }[] = [
    { kind: 'guided', phase: null },
    { kind: 'trial', phase: def.trial },
    { kind: 'mastery', phase: def.mastery },
  ];
  for (const p of phases) {
    if (p.kind === 'mastery' && !p.phase) break;
    // Every phase after the first starts in a fresh world (as the runner does).
    if (p.kind !== 'guided') w = lessonWorld(def, hero, seed + 1);
    const t: LessonTracker = newTracker(w, 0);
    const bot = newBot();
    let done = false;
    let joined = false;
    let down = 0;
    for (let f = 0; f < budget && !done; f += 1) {
      const goals = p.phase ? p.phase.goals : def.guided;
      const open = goals.filter((g) => !t.met.includes(g));
      const inputs = [lessonBotInput(w, def, open, bot)];
      if (def.partner) inputs.push(partnerInput(w, 1));
      step(w, inputs);
      joined = placePartner(w, def, joined);
      if (def.meter > 0)
        for (const s of [0, 1]) {
          const x = heroOf(w, s);
          if (x && x.action < 0 && x.meter < METER.max) x.meter = METER.max;
        }
      // A knocked-out hero (or partner) restarts the room (as the runner does), keeping what
      // was met.
      if ((heroOf(w, 0)?.ko || (def.partner && heroOf(w, 1)?.ko)) && (down += 1) > 120) {
        down = 0;
        w = lessonWorld(def, hero, seed + 3 + f);
        joined = false;
        rebaseTracker(t, w, 0);
        continue;
      }
      if (p.kind === 'guided')
        done = stepGuided(w, 0, t, def.guided, def.recipe, def.technique ?? null);
      else {
        const r = stepPhase(w, 0, t, p.phase!, def.recipe, def.technique ?? null);
        if (r === 'complete') done = true;
        if (r === 'timeout' && drill) {
          w = lessonWorld(def, hero, seed + 2 + f);
          joined = false;
          Object.assign(t, newTracker(w, 0));
        }
      }
    }
    if (!done) {
      const goals = p.phase ? p.phase.goals : def.guided;
      out.stuck = `${p.kind}: ${goals.filter((g) => !t.met.includes(g)).join(', ')} (met ${t.done})`;
      return out;
    }
    if (p.kind === 'trial') out.certified = true;
    if (p.kind === 'mastery') out.mastered = true;
  }
  return out;
}
