import { ActionBit } from '../src/input/bits';
import { ItemState, MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import { CaseState, HoldKind, UnitPhase, objectiveDefs } from '../src/objectives/state';
import { objectiveHint } from '../src/objectives/units';
import { stageBotInput } from './stageBot';
import { STAGES, beatOf } from '../src/stage/run';
import { WEAPONS } from '../src/combat/armory';
import { PassPhase } from '../src/shared/state';
import { riderEdge, riderLane } from './arenaBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function toward(w: World, slot: number, x: number, z: number): FrameInput {
  const h = heroOf(w, slot)!;
  const dx = Math.trunc((x - h.x) / 256);
  const dz = Math.trunc((z - h.z) / 256);
  return {
    ...IDLE,
    moveX: Math.abs(dx) > 30 ? (dx > 0 ? 1 : -1) : 0,
    moveZ: Math.abs(dz) > 15 ? (dz > 0 ? 1 : -1) : 0,
  };
}

/**
 * M28: the stage bot with the Stage 3 objectives: once the fight is over it frees captives,
 * collects and seals (or recovers) the research record case, then plays as the stage bot
 * (clues, evidence, the exit). `seal: false` leaves the case collected but unsealed.
 */
/** Per world and slot: the last x, frames without progress and an active sidestep. */
const STUCK = new WeakMap<
  World,
  { x: number; z: number; still: number; side: number; sideX?: number; until: number }[]
>();

/**
 * The arena bot walks straight at its target; a breakable between them stops it (and the
 * enemy walking at it). After half a second without moving it steps around: towards the
 * other half of the floor for a moment.
 */
function unstick(w: World, slot: number, input: FrameInput): FrameInput {
  const h = heroOf(w, slot);
  if (!h) return input;
  let all = STUCK.get(w);
  if (!all) STUCK.set(w, (all = []));
  const s = (all[slot] ??= { x: h.x, z: h.z, still: 0, side: 0, until: 0 });
  if (w.frame < s.until)
    return s.sideX
      ? { ...input, moveX: s.sideX as FrameInput['moveX'], moveZ: 0 }
      : { ...input, moveX: 0, moveZ: s.side as FrameInput['moveZ'] };
  const trying = input.moveX !== 0 || input.moveZ !== 0;
  // M29: walking only in depth is moving too (it used to count as stuck, and the sidestep
  // turned the bot away from a rider waiting low in the arena, forever).
  const still =
    input.moveX !== 0 ? Math.abs(h.x - s.x) < fx(2) : trying && Math.abs(h.z - s.z) < fx(1);
  s.still = still ? s.still + 1 : 0;
  s.x = h.x;
  s.z = h.z;
  if (s.still >= 30) {
    s.still = 0;
    s.side = h.z < fx(810) ? 1 : -1;
    // M31c (Stage 4 only, the Stage 3 tables keep their bot): blocked while walking only in
    // depth (a barrier between the bot and an enemy beyond it), it steps around sideways.
    // M32b: Stage 5 uses the Stage 4 habits.
    const s4 = w.run
      ? ['stage4', 'stage5', 'reedwater', 'medicineroad'].includes(STAGES[w.run.stage]?.id ?? '')
      : false;
    const mounted = w.bodies.some(
      (e) =>
        e.team === 'enemy' && !e.ko && e.ext?.rider && e.ext.rider.phase !== PassPhase.Dismounted,
    );
    s.sideX =
      s4 && !mounted && input.moveX === 0
        ? h.x < Math.trunc((w.bounds.minX + w.bounds.maxX) / 2)
          ? 1
          : -1
        : 0;
    s.until = w.frame + (s.sideX ? 60 : 45);
  }
  return input;
}

/**
 * M31b: mounted riders in an on-foot arena (the Bike Pursuers). Guo 2026-12-27: a pass runs
 * down a hero who stays in its lane, so the bot leaves a warned lane (or guards a pass on top
 * of it) and, with only riders left, keeps to the nearer edge and strikes a rider resting
 * there (the shared habits in the arena bot).
 */
function riders(w: World, slot: number): FrameInput | null {
  const h = heroOf(w, slot);
  if (!h) return null;
  return riderLane(w, h) ?? riderEdge(w, h);
}

export function stage3BotInput(
  w: World,
  slot = 0,
  style: {
    guardEvery?: number;
    attackEvery?: number;
    branches?: boolean;
    seal?: boolean;
  } = {},
): FrameInput {
  return unstick(w, slot, stage3Inner(w, slot, style));
}

function stage3Inner(
  w: World,
  slot = 0,
  style: {
    guardEvery?: number;
    attackEvery?: number;
    /** Take the optional branches (the upper lane at a two-way exit). */
    branches?: boolean;
    seal?: boolean;
  } = {},
): FrameInput {
  const beat = w.run ? beatOf(w) : null;
  const lane = beat && beat.next.length === 2 && style.branches ? 700 : 880;
  style = { ...style, lane } as typeof style;
  const h = heroOf(w, slot);
  const o = w.objectives;
  const defs = objectiveDefs(w);
  // Stage 4 only: the Stage 3 balance table keeps its bot (lesson O1 sweeps).
  const s4 = w.run
    ? ['stage4', 'stage5', 'reedwater', 'medicineroad'].includes(STAGES[w.run.stage]?.id ?? '')
    : false;
  const ride = s4 && h && !h.ko ? riders(w, slot) : null;
  if (ride) return ride;
  if (!h || h.ko || !o || !defs) return stageBotInput(w, slot, style);
  const fighting = w.bodies.some((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e));
  if (fighting) return stageBotInput(w, slot, style);
  if (h.state === MoveState.Channel) return { ...IDLE, held: ActionBit.Interact };
  const hint = objectiveHint(w, h);
  if (hint !== HoldKind.None && !(hint === HoldKind.Seal && style.seal === false)) {
    const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
    return {
      ...IDLE,
      pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0,
      held: ActionBit.Interact,
    };
  }
  const bound = o.units.findIndex((u) => u.phase === UnitPhase.Captive);
  if (bound >= 0) {
    const u = o.units[bound]!;
    return toward(w, slot, u.x, u.z + fx(20));
  }
  const open = o.cases.findIndex(
    (c) =>
      c.state === CaseState.Present ||
      c.state === CaseState.Disturbed ||
      (style.seal !== false &&
        // M30: an optional case (a group's recovery) is done once collected.
        !defs.cases[o.cases.indexOf(c)]?.optional &&
        (c.state === CaseState.Collected || c.state === CaseState.Recovered)),
  );
  if (open >= 0) {
    const d = defs.cases[open]!;
    return toward(w, slot, fx(d.x), fx(d.z + 20));
  }
  // M29: hurt after a fight, the bot walks over the beat's food as a player would (food
  // is eaten by walking over it in a stage run); it used to pass rice lying off its lane.
  if (h.health * 10 < h.maxHealth * 7) {
    const food = w.items.find(
      (i) => i.state === ItemState.Ground && (WEAPONS[i.def]?.provision?.health ?? 0) > 0,
    );
    if (food) return toward(w, slot, food.x, food.z);
  }
  return stageBotInput(w, slot, style);
}
