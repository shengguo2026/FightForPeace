import { ActionBit } from '../src/input/bits';
import { OpsPhase } from '../src/operations/defeat';
import { opsGuardHolding, opsStabilizeOffered } from '../src/operations/safeguard';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { opsBotInput } from './opsBot';

/**
 * M41c: the bot for a Safeguard operation. It fights like the operations bot, but first runs
 * at an attacker working the warned objective channel (the channel is what costs the target a
 * band), and holds Interact beside the target while the stabilization is offered.
 */
export function opsGuardBotInput(w: World, slot = 0): FrameInput {
  const s = w.ops;
  const g = s?.guard;
  const h = heroOf(w, slot);
  const idle: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
  if (!s || !g || !h || h.ko) return opsBotInput(w, slot);
  const go = (x: number, z: number, near: number): FrameInput | null => {
    const dx = Math.trunc((x - h.x) / 256);
    const dz = Math.trunc((z - h.z) / 256);
    if (Math.abs(dx) <= near && Math.abs(dz) <= 20) return null;
    return {
      ...idle,
      moveX: Math.abs(dx) > near ? (dx > 0 ? 1 : -1) : 0,
      moveZ: Math.abs(dz) > 20 ? (dz > 0 ? 1 : -1) : 0,
    };
  };
  // An attacker working the channel first, else one on its way to the target: walk to it and
  // strike (the arena bot's own rhythm).
  const working = g.channels.find((c) => c.working) ?? g.channels[0];
  const actor = working ? w.bodies.find((b) => b.id === working.actor) : undefined;
  if (actor && s.phase === OpsPhase.Act) {
    const step = go(actor.x, actor.z, 150);
    if (step) return step;
  }
  if (opsGuardHolding(w, h)) return { ...idle, held: ActionBit.Interact };
  // The stabilization: slot 0 goes to the target and holds Interact when no one is near it.
  const near = w.bodies.some(
    (e) =>
      e.team === 'enemy' &&
      !e.ko &&
      !nonCombatant(e) &&
      Math.abs(e.x - g.x) < 400 * 256 &&
      Math.abs(e.z - g.z) < 120 * 256,
  );
  if (slot === 0 && !near && opsStabilizeOffered(w) && h.state !== MoveState.Channel) {
    const step = go(g.x, g.z, 120);
    if (step) return step;
    return { ...idle, pressed: ActionBit.Interact, held: ActionBit.Interact };
  }
  return opsBotInput(w, slot);
}
