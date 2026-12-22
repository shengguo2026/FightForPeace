import { ActionBit } from '../input/bits';
import { fx } from '../math/fixed';
import { nonCombatant } from '../combat/damage';
import { kitOf } from '../combat/roster';
import { receiversOf } from '../coop/handoff';
import { MoveState, type Fighter, type FrameInput, type World } from '../world/types';
import { heroOf } from '../world/world';
import { inputFor } from './pilot';

/**
 * M35b demonstration partner (plan decisions 3 to 5 and 8): the second hero of a `partner`
 * lesson when no second player has joined. It fights beside the player against the enemy
 * nearest to the player, raises Guard against a close attack now and then, and takes every
 * handoff the player opens (the receiving move of its own kit that the window accepts). It
 * only produces FrameInputs for its slot, so a lesson with the partner is as deterministic as
 * any other input; it never runs in a stage, a mission or an online game.
 */
const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

function free(h: Fighter): boolean {
  return h.action < 0 && (h.state === MoveState.Idle || h.state === MoveState.Walk);
}

/** Walks toward (x, z); null once within reach. */
function toward(
  h: Fighter,
  x: number,
  z: number,
  reachX: number,
  reachZ: number,
): FrameInput | null {
  const dx = x - h.x;
  const dz = z - h.z;
  if (Math.abs(dx) <= reachX && Math.abs(dz) <= reachZ) return null;
  return {
    ...IDLE,
    moveX: Math.abs(dx) > reachX ? (dx > 0 ? 1 : -1) : 0,
    moveZ: Math.abs(dz) > reachZ ? (dz > 0 ? 1 : -1) : 0,
  };
}

/** The input that turns `h` toward `x` (a tap of the direction). */
function face(h: Fighter, x: number): FrameInput | null {
  const want = x >= h.x ? 1 : -1;
  return want === h.facing ? null : { ...IDLE, moveX: want };
}

/** This frame's input for the demonstration partner in `slot` (default Player 2's seat). */
export function partnerInput(world: World, slot = 1): FrameInput {
  const me = heroOf(world, slot);
  const lead = heroOf(world, 1 - slot);
  if (!me || me.ko || me.health <= 0) return IDLE;
  const enemies = world.bodies.filter((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e));
  // A handoff the player opened: take it with a receiving move of this kit.
  const open = enemies.find(
    (e) => e.handoff !== 0 && e.handoffFrom !== me.id && world.frame <= e.handoffUntil,
  );
  if (open) {
    const receivers = receiversOf(open);
    const kit = kitOf(me);
    // A move that starts from neutral (no chain or air state needed), as a player would.
    const a = kit?.actions.find(
      (x) => x.tags.some((t) => receivers.includes(t)) && x.context === 'neutral',
    );
    const walk = toward(me, open.x - me.facing * fx(70), open.z, fx(40), fx(14));
    if (a && free(me)) {
      const turn = face(me, open.x);
      if (turn) return turn;
      if (!walk || Math.abs(open.x - me.x) < fx(110)) return inputFor(a, me.facing);
    }
    if (walk && free(me)) return walk;
    return IDLE;
  }
  // Otherwise fight the enemy nearest to the player.
  const anchor = lead ?? me;
  let best: Fighter | null = null;
  let bestD = 0;
  for (const e of enemies) {
    const d = Math.abs(e.x - anchor.x) + 2 * Math.abs(e.z - anchor.z);
    if (!best || d < bestD) {
      best = e;
      bestD = d;
    }
  }
  if (!best) {
    // Nothing to fight: stay a step behind the player.
    if (!lead) return IDLE;
    return toward(me, lead.x - lead.facing * fx(160), lead.z, fx(60), fx(20)) ?? IDLE;
  }
  const dx = best.x - me.x;
  const threatening =
    best.state === MoveState.Attack && Math.abs(dx) < fx(220) && Math.abs(best.z - me.z) < fx(40);
  if (threatening && (world.frame >> 4) % 3 === 0)
    return {
      ...IDLE,
      held: ActionBit.Guard,
      pressed: me.state === MoveState.Guard ? 0 : ActionBit.Guard,
    };
  // Stand on the far side of the enemy from the player, so the two of you surround it; where
  // the floor has a wall or pillar to drive it into (the mill), stand beside the player instead
  // and help drive it there.
  const leadSide = lead && lead !== me ? (lead.x <= best.x ? -1 : 1) : -1;
  const wall = world.environment.surfaces.length > 0;
  const side = wall ? leadSide : -leadSide;
  const walk = toward(me, best.x + side * fx(100), best.z + (wall ? fx(24) : 0), fx(30), fx(14));
  if (walk && free(me)) return walk;
  const turn = face(me, best.x);
  if (turn && free(me)) return turn;
  // Never cut into the player's own combo: strike only an enemy whose combo is closed.
  const pressed = world.frame % 14 === 0 && !best.ctx.open ? ActionBit.Attack : 0;
  return { ...IDLE, pressed, held: pressed };
}
