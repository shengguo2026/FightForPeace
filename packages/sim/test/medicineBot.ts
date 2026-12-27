import { ActionBit } from '../src/input/bits';
import { ItemState, MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import { HoldKind } from '../src/objectives/state';
import { convoyOf, truckMoving } from '../src/objectives/convoy';
import { carryingObjective, caseOf, holdSpots } from '../src/shared/m34';
import { reedwaterBotInput } from './reedwaterBot';
import { riderEdge, riderLane } from './arenaBot';
import { beatOf, exitOpen } from '../src/stage/run';
import { medicineBranchMet } from '../src/stage/medicineroad';
import { stage6BranchMet } from '../src/stage/stage6';
import { m36HoldOpen } from '../src/shared/m36';
import { ARENAS } from '../src/enemies/data';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/** Per world and slot: last position, frames without progress, a sidestep until a frame. */
const STUCK = new WeakMap<
  World,
  { x: number; z: number; still: number; until: number; side: number }[]
>();

export function unstuck(w: World, slot: number, input: FrameInput): FrameInput {
  const h = heroOf(w, slot)!;
  let all = STUCK.get(w);
  if (!all) STUCK.set(w, (all = []));
  const s = (all[slot] ??= { x: h.x, z: h.z, still: 0, until: 0, side: 1 });
  if (w.frame < s.until) return { ...input, moveX: 0, moveZ: s.side as FrameInput['moveZ'] };
  const still = Math.abs(h.x - s.x) < fx(1) && Math.abs(h.z - s.z) < fx(1);
  s.still = still ? s.still + 1 : 0;
  s.x = h.x;
  s.z = h.z;
  if (s.still >= 30) {
    s.still = 0;
    s.side = h.z < fx(840) ? 1 : -1;
    s.until = w.frame + 40;
  }
  return input;
}

export function walk(w: World, slot: number, x: number, z: number, near = 40): FrameInput | null {
  const r = walkInner(w, slot, x, z, near);
  return r ? unstuck(w, slot, r) : null;
}

function walkInner(w: World, slot: number, x: number, z: number, near: number): FrameInput | null {
  const h = heroOf(w, slot)!;
  // A spot beyond the floor's edge (behind the truck's line) is worked from the edge.
  let zz = Math.min(Math.max(z, w.bounds.minZ + fx(4)), w.bounds.maxZ - fx(4));
  // Far off, it walks the open middle of the floor (scenery stands at the edges).
  if (Math.abs(x - h.x) > fx(150)) zz = fx(840);
  const dx = x - h.x;
  const dz = zz - h.z;
  if (Math.abs(dx) <= fx(near) && Math.abs(dz) <= fx(20)) return null;
  return {
    ...IDLE,
    moveX: Math.abs(dx) > fx(near) ? (dx > 0 ? 1 : -1) : 0,
    moveZ: Math.abs(dz) > fx(14) ? (dz > 0 ? 1 : -1) : 0,
  };
}

export function press(w: World, slot: number): FrameInput {
  const h = heroOf(w, slot)!;
  const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
  return {
    ...IDLE,
    pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0,
    held: ActionBit.Interact,
  };
}

/**
 * M34d: the stage bot with the Medicine Road habits. It keeps an M34 hold going, racks a
 * carried case at the side hatch, takes the relief parcel to the locker, and once the fight
 * is over it picks up any loose case, works every open repair, clearance, light and beacon,
 * and otherwise plays as the Reedwater bot (custody, the corridor, branches, the exit).
 */
export function medicineBotInput(
  w: World,
  slot = 0,
  style: { branches?: boolean } = {},
): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m34;
  if (!h || h.ko || !s) return reedwaterBotInput(w, slot, style);
  if ((s.hold[slot]?.target ?? -1) !== -1) return { ...IDLE, held: ActionBit.Interact };
  // On a branch whose goal is still open, never stray into its exit (that declines it).
  const here = beatOf(w);
  // M36e: on a Stage 6 branch, until its result is written (step 3 and the team, the robots).
  const s6open =
    !!w.run?.journey?.s6r &&
    !!here?.branch &&
    !stage6BranchMet(w, here) &&
    (here.branch.id === 'keep-the-current'
      ? w.m36?.result === 0
      : (w.m36?.crew?.robots ?? 0) === 0);
  const keepOut =
    style.branches && here?.branch && (!medicineBranchMet(w) || s6open) && !carryingObjective(w, h);
  if (keepOut && h.x > w.bounds.maxX - fx(260)) return { ...IDLE, moveX: -1 };
  const spots = holdSpots(w);
  if (carryingObjective(w, h)) {
    const item = w.items.find((i) => i.id === h.item);
    const k = item ? caseOf(w, item.id) : undefined;
    if (k && k.ledger < 0) {
      const sp = spots.find((p) => s.targets[p.target]?.kind === HoldKind.Deliver);
      if (sp) return walk(w, slot, sp.x, sp.z) ?? press(w, slot);
    } else if (s.truck && !truckMoving(s.truck)) {
      const c = convoyOf(w)!;
      return walk(w, slot, s.truck.x + fx(c.hatch), s.truck.z + fx(40)) ?? press(w, slot);
    }
    return reedwaterBotInput(w, slot, style);
  }
  // Guo 2026-12-27: a warned lane is left first; with only riders left, the hero keeps to
  // the nearer edge and strikes them as they rest there (a pass cannot be ridden along).
  const ride = riderLane(w, h) ?? riderEdge(w, h, keepOut ? w.bounds.maxX - fx(270) : Infinity);
  if (ride) return ride;
  // Fighting: a combatant within reach of the floor around the hero (a rider resting at the
  // far edge behind a standing obstruction waits; the obstruction comes first).
  const fighting = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && Math.abs(e.x - h.x) < fx(900),
  );
  if (fighting) return reedwaterBotInput(w, slot, style);
  // A loose case (dropped, escaped to the node) or the parcel on a branch.
  const loose = s.cases
    .filter((k) => !k.racked && k.carrier === 0)
    .map((k) => w.items.find((i) => i.id === k.item))
    .find((i) => !!i && i.state === ItemState.Ground && i.holder === 0);
  if (loose) return walk(w, slot, loose.x, loose.z, 20) ?? press(w, slot);
  // The nearest open hold (the main spot; repairs only while the truck stands).
  let best: (typeof spots)[number] | null = null;
  for (const sp of spots) {
    const t = s.targets[sp.target]!;
    if (sp.fallback || t.state === 2 || t.kind === HoldKind.Deliver) continue;
    // M36e: Stage 6's holds open by their own rules (steps in order, the clamp with the gun);
    // the emergency isolation is the branch's fallback, never the bot's first choice.
    if (m36HoldOpen(w, sp.target, h) === false) continue;
    const a = w.encounter ? ARENAS[w.encounter.arena] : undefined;
    const hd = a?.holds?.[sp.target - (a.convoy?.repairs.length ?? 0)];
    if (hd?.kind === 'isolate') continue;
    // A robot goes once no hostile stands in the room (a Blocker would stop it on its route).
    if (
      hd?.kind === 'release' &&
      w.bodies.some(
        (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && e.state !== MoveState.Surrender,
      )
    )
      continue;
    if (t.kind === HoldKind.Repair && truckMoving(s.truck)) continue;
    if (t.kind === HoldKind.Lights && s.lights) continue;
    if (!best || Math.abs(sp.x - h.x) < Math.abs(best.x - h.x)) best = sp;
  }
  if (best) return walk(w, slot, best.x, best.z) ?? press(w, slot);
  // A partner still carrying a case back or working a hold: stay close (the co-op camera
  // keeps both heroes on one screen).
  const partner = heroOf(w, 1 - slot);
  if (
    partner &&
    !partner.ko &&
    (carryingObjective(w, partner) || (s.hold[1 - slot]?.target ?? -1) !== -1) &&
    Math.abs(partner.x - h.x) > fx(300)
  )
    return walk(w, slot, partner.x, partner.z, 200) ?? { ...IDLE };
  // A two-way exit: the lane is the half of the floor (the truck's line raises its top).
  const beat = beatOf(w);
  if (beat && beat.next.length === 2 && exitOpen(w)) {
    const z = style.branches ? w.bounds.minZ + fx(30) : w.bounds.maxZ - fx(30);
    return unstuck(w, slot, {
      ...IDLE,
      moveX: 1,
      moveZ: h.z < z - fx(10) ? 1 : h.z > z + fx(10) ? -1 : 0,
    });
  }
  return reedwaterBotInput(w, slot, style);
}
