import { ActionBit } from '../src/input/bits';
import { type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import type { FloorPointDef, PeaceRoomDef } from '../src/combat/types';
import { PkHold } from '../src/shared/m40state';
import { PK8C } from '../src/shared/m40c';
import { m40Hint, peaceOf } from '../src/shared/m40';
import { beatOf, exitOpen } from '../src/stage/run';
import { stage8BranchMet } from '../src/stage/stage8';
import { medicineBotInput, press, walk } from './medicineBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
/** A hero stands this far in front of a floor point to work it (back-wall pieces are solid). */
const FRONT = 40;

/** Every point of an Intervention room a hero can work (where a hold may start). */
function points(v: PeaceRoomDef): FloorPointDef[] {
  const out: FloorPointDef[] = [];
  if (v.order) out.push(v.order);
  out.push(...v.exits);
  for (const c of v.cohorts) out.push(...c.partitions, ...c.indicators, c.control);
  if (v.care) out.push(v.care.door, ...v.care.zones);
  if (v.archive) out.push(...v.archive.groups, v.archive.custody);
  if (v.spine) {
    out.push(v.spine.path, ...v.spine.nodes, v.spine.index);
    out.push(...v.spine.nodes.map((n) => n.fallback));
  }
  if (v.accounts) out.push(...v.accounts.keys, v.accounts.index, ...v.accounts.folios);
  if (v.accounts) out.push(v.accounts.custody);
  if (v.damon) out.push(...v.damon.controls, v.damon.door);
  if (v.yard) out.push(...v.yard.platforms);
  if (v.route) out.push(...v.route.seals, v.route.override, v.route.credentials);
  if (v.command) out.push(...v.command.controls, ...v.command.exits);
  if (v.withdrawal) out.push(...v.withdrawal.records, ...v.withdrawal.transport);
  return out;
}

/** Holds the bot never starts: Wenshou's choice and the two declines. */
const SKIP: readonly number[] = [PkHold.None, PkHold.Choose, PkHold.Decline, PkHold.VaultDecline];

/**
 * M40f: the stage bot with the Intervention habits. It keeps a Stage 8 hold going, and once no
 * Compact member fights near it works the room's open holds nearest first: the order and the
 * exits, partitions, routes and dark signs, the care wing, the archive groups and their transfer,
 * the spine's path, nodes and index, the vault, Damon's controls, suite and custody, the
 * platforms, seals, override and credentials, the command controls and exits, the record
 * cabinets and transport controls. Each candidate is asked with `m40Hint` at its stand point (the
 * room's own rule for whether a hold starts there), so the bot follows the room's order. Otherwise
 * it plays as the Medicine Road bot (custody, the corridor, the branches, the exit). Like the
 * earlier stage bots it proves the route, not the balance (lesson AB1): its whole-stage runs take
 * SAFEHEART and SOFTERBLOWS.
 */
export function peaceBotInput(w: World, slot = 0, style: { branches?: boolean } = {}): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m40;
  const v = peaceOf(w);
  if (!h || h.ko || !s || !v) return medicineBotInput(w, slot, style);
  const hold = s.hold[slot]!;
  if (hold.kind !== PkHold.None) {
    if (hold.kind === PkHold.Choose)
      return w.frame % 2 === 0 ? { ...IDLE, pressed: ActionBit.Interact } : IDLE;
    return { ...IDLE, held: ActionBit.Interact };
  }
  const fighting = w.bodies.some(
    (e) => e.team === 'enemy' && !e.ko && !nonCombatant(e) && Math.abs(e.x - h.x) < fx(900),
  );
  if (fighting) return medicineBotInput(w, slot, style);
  const spots = points(v);
  const d = s.c?.damon;
  if (d) spots.push({ x: Math.round(d.x / 256), z: Math.round(d.z / 256) + PK8C.front });
  let best: { x: number; z: number } | null = null;
  for (const p of spots) {
    const x = fx(p.x);
    const z = fx(p.z + FRONT);
    if (SKIP.includes(m40Hint(w, { ...h, x, z }))) continue;
    // The two heroes split the work: slot 1 takes the farthest open spot, slot 0 the nearest.
    const better = best && (slot === 1 ? x > best.x : Math.abs(x - h.x) < Math.abs(best.x - h.x));
    if (!best || better) best = { x, z };
  }
  if (best) {
    if (m40Hint(w, h) !== PkHold.None && !SKIP.includes(m40Hint(w, h))) return press(w, slot);
    return walk(w, slot, best.x, best.z, 20) ?? press(w, slot);
  }
  const here = beatOf(w);
  // A fork room: wait for the exit on the lane of the chosen way.
  if (here && here.next.length === 2) {
    const z = style.branches ? w.bounds.minZ + fx(30) : w.bounds.maxZ - fx(30);
    const moveZ = h.z < z - fx(10) ? 1 : h.z > z + fx(10) ? -1 : 0;
    if (!exitOpen(w)) {
      if (h.x > w.bounds.maxX - fx(500)) return { ...IDLE, moveX: -1, moveZ };
      if (moveZ !== 0) return { ...IDLE, moveZ };
    }
  }
  if (style.branches && here?.branch && !stage8BranchMet(w, here) && h.x > w.bounds.maxX - fx(400))
    return { ...IDLE, moveX: -1 };
  return medicineBotInput(w, slot, style);
}
