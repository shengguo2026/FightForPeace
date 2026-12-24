import { ActionBit, DirBit } from '../src/input/bits';
import { MoveState, type FrameInput, type World } from '../src/world/types';
import { heroOf } from '../src/world/world';
import { nonCombatant } from '../src/combat/damage';
import { fx } from '../src/math/fixed';
import { SurveyHold, MarkChoice } from '../src/shared/m37state';
import { surveyHoldFor, surveyOf } from '../src/shared/m37';
import { shutterInReach } from '../src/shared/m37c';
import { beatOf } from '../src/stage/run';
import { surveyBranchMet } from '../src/stage/vanishingsurvey';
import { medicineBotInput } from './medicineBot';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };

const LURE = new WeakMap<
  World,
  {
    x: number;
    z: number;
    still: number;
    until: number;
    side: number;
    px: number;
    pinned: number;
  }[]
>();
const STUCK = new WeakMap<World, { x: number; z: number; still: number; until: number }[]>();

function walk(w: World, slot: number, x: number, z: number): FrameInput | null {
  const h = heroOf(w, slot)!;
  const zz = Math.min(Math.max(z, w.bounds.minZ + fx(4)), w.bounds.maxZ - fx(4));
  const dx = x - h.x;
  const dz = zz - h.z;
  // In reach of the case (its hold reaches 50 px deep; a cage may stand behind it).
  if (Math.abs(dx) <= fx(20) && Math.abs(dz) <= fx(36)) return null;
  let all = STUCK.get(w);
  if (!all) STUCK.set(w, (all = []));
  const s = (all[slot] ??= { x: h.x, z: h.z, still: 0, until: 0 });
  if (w.frame < s.until) return { ...IDLE, moveZ: h.z < fx(840) ? 1 : -1 };
  s.still = Math.abs(h.x - s.x) < fx(1) && Math.abs(h.z - s.z) < fx(1) ? s.still + 1 : 0;
  s.x = h.x;
  s.z = h.z;
  if (s.still >= 30) {
    s.still = 0;
    s.until = w.frame + 30;
  }
  return {
    ...IDLE,
    moveX: Math.abs(dx) > fx(20) ? (dx > 0 ? 1 : -1) : 0,
    moveZ: Math.abs(dz) > fx(14) ? (dz > 0 ? 1 : -1) : 0,
  };
}

/**
 * M37d: the stage bot with The Vanishing Survey's habits. It finishes a survey hold it started
 * (holding Interact; at the two-choice confirm it picks the true class unless `style.wrong`
 * asks for wrong marks), fights first, then inspects, marks and tags every case it can work,
 * stays on a branch until its goal is met, and otherwise plays as the Medicine Road bot
 * (custody, the evidence point, the exit lanes).
 */
export function surveyBotInput(
  w: World,
  slot = 0,
  style: { branches?: boolean; wrong?: boolean } = {},
): FrameInput {
  const h = heroOf(w, slot);
  const s = w.m37;
  if (!h || h.ko || !s) return medicineBotInput(w, slot, style);
  const hold = s.hold[slot];
  if (hold && hold.kind !== SurveyHold.None) {
    if (hold.kind === SurveyHold.Choose) {
      const c = s.cases[hold.target];
      const genuine = !!c && !c.decoy;
      const pick = style.wrong ? !genuine : genuine;
      if (hold.choice === MarkChoice.None)
        return { ...IDLE, dirPressed: pick ? DirBit.left : DirBit.right };
      return { ...IDLE, pressed: ActionBit.Interact, held: ActionBit.Interact };
    }
    if (hold.kind === SurveyHold.Mark) return IDLE;
    return { ...IDLE, held: ActionBit.Interact };
  }
  const fighting = w.bodies.some(
    (e) =>
      e.team === 'enemy' &&
      !e.ko &&
      !nonCombatant(e) &&
      e.state !== MoveState.Surrender &&
      Math.abs(e.x - h.x) < fx(900),
  );
  if (fighting) {
    // A stalemate at a wall (an enemy guarding in a corner the hero cannot line up with):
    // step back into the open floor for a moment so it follows.
    const m = (LURE.get(w) ?? (LURE.set(w, []), LURE.get(w)!))!;
    const l = (m[slot] ??= { x: h.x, z: h.z, still: 0, until: 0, side: -1, px: h.x, pinned: 0 });
    // Pinned against a closed shutter: work its lever (the fight spreads out again).
    l.pinned = Math.abs(h.x - l.px) < fx(4) ? l.pinned + 1 : 0;
    l.px = h.x;
    if (l.pinned >= 120 && shutterInReach(w, h) >= 0) {
      const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
      return {
        ...IDLE,
        pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0,
        held: ActionBit.Interact,
      };
    }
    const near = w.bodies
      .filter((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e))
      .sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0];
    // An enemy against a wall (the floor's end, a closed shutter: a carrier walking for an
    // exit it cannot reach): stand on its open side in its lane and strike (the stage bot
    // would try to flank it from the wall's side).
    const walls = [
      { x: w.bounds.maxX, side: -1 },
      { x: w.bounds.minX, side: 1 },
      ...(surveyOf(w)?.shutters ?? []).flatMap((d, i) =>
        s.shutters[i] && near && Math.abs(near.z - fx(d.z)) <= fx(d.hd + 30)
          ? [
              { x: fx(d.x + d.hw), side: 1 },
              { x: fx(d.x - d.hw), side: -1 },
            ]
          : [],
      ),
    ];
    const wall = near
      ? walls.find((k) => Math.abs(near.x - k.x) < fx(110) && (near.x - k.x) * k.side >= 0)
      : undefined;
    if (near && wall && Math.abs(near.x - h.x) < fx(400)) {
      const side = wall.side;
      const tx = near.x + side * fx(70);
      const dx = tx - h.x;
      const dz = near.z - h.z;
      if (Math.abs(dx) > fx(14) || Math.abs(dz) > fx(8))
        return {
          ...IDLE,
          moveX: Math.abs(dx) > fx(14) ? (dx > 0 ? 1 : -1) : 0,
          moveZ: Math.abs(dz) > fx(8) ? (dz > 0 ? 1 : -1) : 0,
        };
      if (h.facing === side) return { ...IDLE, moveX: -side as FrameInput['moveX'] };
      const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
      return { ...IDLE, pressed: ready && w.frame % 6 === 0 ? ActionBit.Attack : 0 };
    }
    if (w.frame < l.until)
      return {
        ...IDLE,
        moveX: l.side as FrameInput['moveX'],
        moveZ: near && Math.abs(near.z - h.z) > fx(8) ? (near.z > h.z ? 1 : -1) : 0,
      };
    // No progress for four seconds next to an enemy it cannot line up with (a wall, a
    // corner, the floor's edge): step away along x and into its lane, so they meet again.
    const close = !!near && Math.abs(near.x - h.x) < fx(160);
    l.still =
      close && Math.abs(h.x - l.x) < fx(6) && Math.abs(h.z - l.z) < fx(40) ? l.still + 1 : 0;
    if (l.still === 0) {
      l.x = h.x;
      l.z = h.z;
    }
    if (l.still >= 240) {
      l.still = 0;
      l.until = w.frame + 50;
      l.side = near && near.x > h.x ? -1 : 1;
    }
    return medicineBotInput(w, slot, style);
  }
  let best = -1;
  s.cases.forEach((c, i) => {
    if (c.worker !== 0 && c.worker !== h.id) return;
    if (surveyHoldFor(w, h, i) === SurveyHold.None) return;
    if (best < 0 || Math.abs(c.x - h.x) < Math.abs(s.cases[best]!.x - h.x)) best = i;
  });
  // A closed shutter beside the hero: work its lever (it redirects, it never traps).
  if (shutterInReach(w, h) >= 0) {
    const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
    return {
      ...IDLE,
      pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0,
      held: ActionBit.Interact,
    };
  }
  if (best >= 0) {
    const c = s.cases[best]!;
    const go = walk(w, slot, c.x - fx(40), c.z);
    if (go) return go;
    const ready = h.state === MoveState.Idle || h.state === MoveState.Walk;
    return {
      ...IDLE,
      pressed: ready && w.frame % 2 === 0 ? ActionBit.Interact : 0,
      held: ActionBit.Interact,
    };
  }
  const here = beatOf(w);
  if (style.branches && here?.branch && !surveyBranchMet(w, here) && h.x > w.bounds.maxX - fx(260))
    return { ...IDLE, moveX: -1 };
  return medicineBotInput(w, slot, style);
}
