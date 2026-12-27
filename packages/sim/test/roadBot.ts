import { ActionBit } from '../src/input/bits';
import { ItemState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import { HoldKind } from '../src/objectives/state';
import { convoyOf, truckMoving } from '../src/objectives/convoy';
import { carryingObjective, caseOf, holdSpots } from '../src/shared/m34';
import { RbTruck } from '../src/objectives/rbledger';
import { beatOf, exitOpen } from '../src/stage/run';
import { roadBranchMet } from '../src/stage/roadbetween';
import { reedwaterBotInput } from './reedwaterBot';
import { press, unstuck, walk } from './medicineBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/**
 * M38d: the stage bot with The Road Between's habits. It keeps an M34 hold going, loads a
 * carried crate at the truck's hatch once the truck stands, fights first, then picks up any
 * crate on the road, clears the rocks, repairs a Damaged truck (only then: a road repair opens
 * on a Damaged truck), opens the Cache Hut chest on the branch and stays on the branch until
 * its goal is met; otherwise it plays as the Reedwater bot (custody, the evidence point, the
 * exit lanes).
 */
export function roadBotInput(w: World, slot = 0, style: { branches?: boolean } = {}): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m34;
  const m = w.m38;
  if (!h || h.ko || !s || !m) return reedwaterBotInput(w, slot, style);
  if ((s.hold[slot]?.target ?? -1) !== -1) return { ...IDLE, held: ActionBit.Interact };
  const here = beatOf(w);
  if (
    style.branches &&
    here?.branch &&
    !roadBranchMet(w) &&
    h.x > w.bounds.maxX - fx(260) &&
    !carryingObjective(w, h)
  )
    return { ...IDLE, moveX: -1 };
  if (carryingObjective(w, h)) {
    const item = w.items.find((i) => i.id === h.item);
    const k = item ? caseOf(w, item.id) : undefined;
    if (k && s.truck && !truckMoving(s.truck)) {
      const c = convoyOf(w)!;
      return walk(w, slot, s.truck.x + fx(c.hatch), s.truck.z + fx(40)) ?? press(w, slot);
    }
    return reedwaterBotInput(w, slot, style);
  }
  const fighting = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && Math.abs(e.x - h.x) < fx(900),
  );
  if (fighting) return reedwaterBotInput(w, slot, style);
  const loose = s.cases
    .filter((k) => !k.racked && k.carrier === 0)
    .map((k) => w.items.find((i) => i.id === k.item))
    .find((i) => !!i && i.state === ItemState.Ground && i.holder === 0);
  if (loose) return walk(w, slot, loose.x, loose.z, 20) ?? press(w, slot);
  const spots = holdSpots(w);
  let best: (typeof spots)[number] | null = null;
  for (const sp of spots) {
    const t = s.targets[sp.target]!;
    if (sp.fallback || t.state === 2) continue;
    if (t.kind === HoldKind.Repair && (m.record.truck !== RbTruck.Damaged || truckMoving(s.truck)))
      continue;
    if (t.kind === HoldKind.Deliver) continue;
    if (!best || Math.abs(sp.x - h.x) < Math.abs(best.x - h.x)) best = sp;
  }
  if (best) return walk(w, slot, best.x, best.z) ?? press(w, slot);
  const partner = heroOf(w, 1 - slot);
  if (
    partner &&
    !partner.ko &&
    (carryingObjective(w, partner) || (s.hold[1 - slot]?.target ?? -1) !== -1) &&
    Math.abs(partner.x - h.x) > fx(300)
  )
    return walk(w, slot, partner.x, partner.z, 200) ?? { ...IDLE };
  const beat = beatOf(w);
  if (beat && beat.next.length === 2 && exitOpen(w)) {
    const z = style.branches ? w.bounds.minZ + fx(30) : w.bounds.maxZ - fx(30);
    return unstuck(w, slot, {
      ...IDLE,
      moveX: 1,
      moveZ: h.z < z - fx(10) ? 1 : h.z > z + fx(10) ? -1 : 0,
    });
  }
  // Behind the truck while it drives (the co-op leash and the travellers' place).
  if (s.truck && truckMoving(s.truck) && h.x > s.truck.x + fx(400))
    return walk(w, slot, s.truck.x, h.z, 200) ?? { ...IDLE };
  return reedwaterBotInput(w, slot, style);
}
