import { ActionBit } from '../src/input/bits';
import { type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import { HlGroupState } from '../src/objectives/hlledger';
import { HlHold } from '../src/shared/m39state';
import { hiddenOf, recordHold } from '../src/shared/m39';
import { freightControl, freightPaused } from '../src/shared/m39c';
import { beatOf, exitOpen } from '../src/stage/run';
import { stage7BranchMet } from '../src/stage/stage7';
import { medicineBotInput, press, walk } from './medicineBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

/**
 * M39e: the stage bot with the Hidden Ledger habits. It keeps a Stage 7 hold going (the safe
 * review and Wenshou's choice take a confirming press), and once the room is quiet it works the
 * room's records in order (Search, Review, Stabilize, Secure), opens each sheltered group's
 * route, presents the order to Kong Rui, runs the Index handshake, resets a paused freight
 * control and aligns the three keys. Otherwise it plays as the Medicine Road bot (custody,
 * the folios' beacons, the corridor, the branches, the exit). On a branch it stays out of the
 * exit until the branch's steps are met. Like the earlier stage bots it proves the route, not
 * the balance (lesson AB1): its whole-stage runs take SAFEHEART and SOFTERBLOWS.
 */
export function hiddenLedgerBotInput(
  w: World,
  slot = 0,
  style: { branches?: boolean } = {},
): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m39;
  const v = hiddenOf(w);
  if (!h || h.ko || !s || !v) return medicineBotInput(w, slot, style);
  const hold = s.hold[slot]!;
  if (hold.kind !== HlHold.None) {
    if (hold.kind === HlHold.Review || hold.kind === HlHold.Choose)
      return w.frame % 2 === 0 ? { ...IDLE, pressed: ActionBit.Interact } : IDLE;
    return { ...IDLE, held: ActionBit.Interact };
  }
  const fighting = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && Math.abs(e.x - h.x) < fx(900),
  );
  if (fighting) return medicineBotInput(w, slot, style);
  // The two heroes split the work: slot 1 takes the last open target, slot 0 the first.
  const targets: { x: number; z: number }[] = [];
  v.records.forEach((r) => {
    if (recordHold(s.record.ledgers[r.ledger]!.state) !== HlHold.None) targets.push(r);
  });
  v.groups.forEach((g) => {
    if (s.record.groups[g.group]!.state === HlGroupState.Sheltered) targets.push(g.control);
  });
  const c = s.c;
  if (c && v.forum && !c.ordered) {
    const k = c.guards.at(-1)!;
    targets.push({ x: k.x / 256, z: k.z / 256 });
  }
  if (c && v.index && c.index && !c.index.done) targets.push(v.index.panel);
  if (c)
    for (let t = 0; t < v.lifts.length + v.carts.length; t += 1)
      if (freightPaused(s, t)) targets.push(freightControl(v, t));
  if (v.nodes && s.d && s.record.ledgers.every((l) => l.state >= 4))
    v.nodes.stands.forEach((p, i) => {
      if (!s.d!.nodes[i]!.done) targets.push(p);
    });
  const t = slot === 1 ? targets.at(-1) : targets[0];
  if (t) return walk(w, slot, fx(t.x), fx(t.z + 45), 24) ?? press(w, slot);
  const here = beatOf(w);
  // A fork room: wait for the exit on the lane of the chosen way (walking right along the
  // other lane while the exit is shut would take the other way the moment it opens).
  if (here && here.next.length === 2) {
    const z = style.branches ? w.bounds.minZ + fx(30) : w.bounds.maxZ - fx(30);
    const moveZ = h.z < z - fx(10) ? 1 : h.z > z + fx(10) ? -1 : 0;
    if (!exitOpen(w)) {
      if (h.x > w.bounds.maxX - fx(500)) return { ...IDLE, moveX: -1, moveZ };
      if (moveZ !== 0) return { ...IDLE, moveZ };
    }
  }
  // On a branch whose steps are still open (its groups walking out), stay out of its exit.
  if (style.branches && here?.branch && !stage7BranchMet(w, here) && h.x > w.bounds.maxX - fx(400))
    return { ...IDLE, moveX: -1 };
  return medicineBotInput(w, slot, style);
}
