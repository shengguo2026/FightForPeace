import { ActionBit } from '../src/input/bits';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { fx } from '../src/math/fixed';
import { CustodyState } from '../src/shared/m33state';
import { stage3BotInput } from './stage3Bot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/**
 * M33b: the stage bot with the Reedwater habits (lessons P1, R1): it restrains a controlled
 * key target before anything else (the restraint completes on its own and keeps it safe solo),
 * takes its recovery card choice in Secure Every Line, and otherwise plays as the Stage 4
 * bot (fights, cases, branches on its upper lane, the exit). Zones and custody hold the exit
 * by themselves; the bot waits at it. It does not learn to beat the Toll Enforcers' crate
 * shields, so its whole-mission runs take the SAFEHEART and SOFTERBLOWS cheats (see
 * m33b-run.test.ts).
 */
export function reedwaterBotInput(
  w: World,
  slot = 0,
  style: { guardEvery?: number; attackEvery?: number; branches?: boolean; card?: number } = {},
): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m33;
  if (!h || h.ko || !s) return stage3BotInput(w, slot, style);
  // Restraining: the Channel completes on its own.
  if (s.custody.some((c) => c.state === CustodyState.RestraintProtected && c.by === h.id))
    return IDLE;
  const busy = s.custody.some((c) => c.state === CustodyState.RestraintProtected);
  const target = busy
    ? undefined
    : s.custody
        .filter((c) => c.key && c.state === CustodyState.ControlledIncapacitation)
        .map((c) => w.bodies.find((b) => b.id === c.id))
        .find((b) => !!b);
  if (target) {
    const dx = target.x - h.x;
    const dz = target.z - h.z;
    if (Math.abs(dx) <= fx(90) && Math.abs(dz) <= fx(30)) {
      const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
      return { ...IDLE, pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0 };
    }
    return {
      ...IDLE,
      moveX: Math.abs(dx) > fx(60) ? (dx > 0 ? 1 : -1) : 0,
      moveZ: Math.abs(dz) > fx(16) ? (dz > 0 ? 1 : -1) : 0,
    };
  }
  // The recovery card: walk onto the chosen provision and take it.
  const rw = w.run?.journey?.rw;
  if (rw && rw.card.length > 0 && !rw.recovery[slot]) {
    const id = rw.card[slot * 3 + (style.card ?? 0)];
    const it = w.items.find((i) => i.id === id && i.holder === 0);
    if (it) {
      const dx = it.x - h.x;
      const dz = it.z - h.z;
      if (Math.abs(dx) <= fx(40) && Math.abs(dz) <= fx(20)) {
        const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
        return { ...IDLE, pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0 };
      }
      return {
        ...IDLE,
        moveX: Math.abs(dx) > fx(20) ? (dx > 0 ? 1 : -1) : 0,
        moveZ: Math.abs(dz) > fx(10) ? (dz > 0 ? 1 : -1) : 0,
      };
    }
  }
  // Holding a grab: the extension strike, then the throw.
  if (h.state === MoveState.Grabbing)
    return {
      ...IDLE,
      pressed:
        h.stateFrame % 12 === 2 ? (h.grabExtUsed ? ActionBit.Interact : ActionBit.Attack) : 0,
    };
  return stage3BotInput(w, slot, style);
}
