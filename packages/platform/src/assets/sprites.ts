import {
  ENEMIES,
  type Fighter,
  HEROES,
  ItemState,
  type Item,
  MoveState,
  PassPhase,
  WEAPONS,
  type ActionDef,
  ChannelPhase,
  CustodyState,
  GateState,
  conditionOf,
  fx,
  kitOf,
  phaseOf,
  HoldKind,
  Custody,
  CUSTODY,
  SharedEvent,
  fxToPixels,
  BRANDT,
  BrandtExtract,
  type BrandtRec,
  Special,
} from '@ffp/sim';
import type { AssetRegistry, SheetMeta } from './registry';
import type { M33State, M34State, M36State, ObjectiveState, ArenaObjectivesDef } from '@ffp/sim';

/**
 * Sprite-sheet poses (M6 first real art). Every sheet is a 3x2 grid of square cells, cell
 * 0 top left, drawn facing right; the renderer mirrors for facing left and stands each
 * cell's lowest opaque row (`foot`) on the fighter's ground point. This module only
 * picks a sheet and a cell from simulation state; it never changes the simulation.
 */
export interface SpriteFrame {
  /** Logical asset id of the sheet (a manifest key). */
  sheet: string;
  cell: number;
  /** The cell is drawn facing left (flee runs): mirror the usual flip. */
  drawnLeft?: boolean;
}

/** Boss state the picker needs (from the encounter; rendering only). */
export interface BossView {
  id: number;
  phase: number;
  stagger: number;
  shift: number;
  shiftFrames: number;
  /** M19 kit look (1 armed, 2 unbound, 3 scorched, 4 captured) and the capture kind. */
  look?: number;
  capture?: number;
  /** Frames since the capture began. */
  captureAge?: number;
  /** The phase shift under way ends with the boss withdrawing (Rovan after Convoy Weapon
   * Control), not with his next phase. */
  withdrawing?: boolean;
  /** M36d: Brandt's record and the frame it was read on (his fight only). */
  brandt?: BrandtRec;
  frame?: number;
}

type Phased = readonly [startup: number, active: number, recovery: number];

/** The lance's reach on the shared lance sheet (heroes without the second lance sheet). */
const LANCE_A_REACH = { sheet: 'lance-a', cells: [1, 2, 2] } as const;

/**
 * Weapon core actions on the weapon sheets (M22: the Stage 2 lance, sidearm, support gun
 * and grenade sheets; `fallback` for heroes with only the shared lance sheet).
 */
const WEAPON_POSES: Record<
  string,
  { sheet: string; cells: Phased; fallback?: { sheet: string; cells: Phased } }
> = {
  // Fire Bucket (bucket: 0 lift, 1 ready, 2 wind-up, 3 douse, 4 tipped empty, 5 set down).
  'bucket-douse': { sheet: 'bucket', cells: [2, 3, 4] },
  'bucket-set-down': { sheet: 'bucket', cells: [5, 5, 5] },
  'staff-thrust': { sheet: 'staff-a', cells: [2, 3, 3] },
  'staff-sweep': { sheet: 'staff-a', cells: [2, 4, 4] },
  'staff-overhead': { sheet: 'staff-a', cells: [0, 5, 5] },
  'staff-lunge': { sheet: 'staff-a', cells: [2, 3, 3] },
  'staff-hook': { sheet: 'staff-a', cells: [3, 4, 0] },
  'staff-rise': { sheet: 'staff-b', cells: [2, 0, 0] },
  'staff-low': { sheet: 'staff-a', cells: [2, 4, 4] },
  'staff-air': { sheet: 'staff-b', cells: [1, 1, 1] },
  'staff-ground': { sheet: 'staff-b', cells: [0, 2, 2] },
  'staff-dash': { sheet: 'staff-a', cells: [2, 3, 3] },
  'staff-throw': { sheet: 'staff-b', cells: [4, 4, 4] },
  'weir-brace': { sheet: 'staff-b', cells: [3, 3, 3] },
  'vault-kick': { sheet: 'staff-b', cells: [3, 3, 3] },
  'board-swing': { sheet: 'staff-a', cells: [2, 4, 4] },
  'board-throw': { sheet: 'staff-b', cells: [4, 4, 4] },
  'wheel-throw': { sheet: 'handwheel', cells: [1, 2, 2] },
  // M22 Telescoping Service Lance: lance-a (0 pick-up, 1 ready, 2 jab, 3 twist, 4 hook,
  // 5 throw), lance-b (0 thrust, 1 vault, 2 diving reach, 3 low stance, 4 aerial, 5 ground).
  'lance-jab': { sheet: 'lance-a', cells: [1, 2, 2] },
  'lance-twist': { sheet: 'lance-a', cells: [1, 3, 3] },
  'lance-extend': { sheet: 'lance-b', cells: [1, 0, 0], fallback: LANCE_A_REACH },
  'lance-reach': { sheet: 'lance-b', cells: [1, 0, 0], fallback: LANCE_A_REACH },
  'lance-hook': { sheet: 'lance-a', cells: [2, 4, 4] },
  'lance-vault': { sheet: 'lance-b', cells: [1, 1, 2], fallback: LANCE_A_REACH },
  'lance-low': {
    sheet: 'lance-b',
    cells: [3, 3, 3],
    fallback: { sheet: 'lance-a', cells: [1, 3, 3] },
  },
  'lance-air': { sheet: 'lance-b', cells: [4, 4, 4], fallback: LANCE_A_REACH },
  'lance-ground': { sheet: 'lance-b', cells: [5, 5, 5], fallback: LANCE_A_REACH },
  'lance-dash': { sheet: 'lance-b', cells: [0, 0, 0], fallback: LANCE_A_REACH },
  'lance-throw': { sheet: 'lance-a', cells: [5, 5, 5] },
  // M36b compact automatic (auto: 0 pick-up, 1 braced aim, 2 short burst, 3 angled-up burst,
  // 4 stock strike, 5 throw); the downward burst is the braced aim's burst, held low.
  'auto-burst': { sheet: 'auto', cells: [1, 2, 1] },
  'auto-burst-up': { sheet: 'auto', cells: [1, 3, 1] },
  'auto-burst-down': { sheet: 'auto', cells: [1, 2, 1] },
  'auto-stock': { sheet: 'auto', cells: [1, 4, 4] },
  'auto-throw': { sheet: 'auto', cells: [5, 5, 5] },
  // Six-round sidearm (revolver: 0 pick-up, 1 aim, 2 recoil, 3 ready, 4 whip, 5 throw).
  'sidearm-shot': { sheet: 'revolver', cells: [1, 2, 3] },
  'sidearm-whip': { sheet: 'revolver', cells: [3, 4, 4] },
  'sidearm-throw': { sheet: 'revolver', cells: [5, 5, 5] },
  // Support gun and grenade (heavy: 0 ready, 1 burst, 2 stock, 3 gun throw, 4 grenade
  // pick-up, 5 grenade throw).
  'support-burst': { sheet: 'heavy', cells: [0, 1, 1] },
  // M36c: the restricted heavy gun (§17.4) is drawn with the support gun's HEAVY sheets.
  'heavy-burst': { sheet: 'heavy', cells: [0, 1, 1] },
  'heavy-stock': { sheet: 'heavy', cells: [0, 2, 2] },
  'heavy-throw': { sheet: 'heavy', cells: [3, 3, 3] },
  'support-stock': { sheet: 'heavy', cells: [0, 2, 2] },
  'support-throw': { sheet: 'heavy', cells: [3, 3, 3] },
  'grenade-return': { sheet: 'heavy', cells: [4, 5, 5] },
  // M27 Stage 3 weapons. Hiking staff (hike: 0 pick-up, 1 ready, 2 thrust, 3 low sweep,
  // 4 high block, 5 throw).
  'hike-thrust': { sheet: 'hike', cells: [1, 2, 2] },
  'hike-sweep': { sheet: 'hike', cells: [1, 3, 3] },
  'hike-hook': { sheet: 'hike', cells: [2, 3, 1] },
  'hike-lunge': { sheet: 'hike', cells: [1, 2, 2] },
  'hike-rise': { sheet: 'hike', cells: [3, 4, 4] },
  'hike-low': { sheet: 'hike', cells: [1, 3, 3] },
  'hike-air': { sheet: 'hike', cells: [4, 2, 2] },
  'hike-ground': { sheet: 'hike', cells: [4, 3, 3] },
  'hike-dash': { sheet: 'hike', cells: [1, 2, 2] },
  'hike-throw': { sheet: 'hike', cells: [5, 5, 5] },
  // M40b: the Telescoping Response Staff is drawn with the hiking staff's sheet (spec §20: a copy
  // of the hero staff with two steel collars; its own HIKE-like sheet is not planned).
  'response-staff-thrust': { sheet: 'hike', cells: [1, 2, 2] },
  'response-staff-sweep': { sheet: 'hike', cells: [1, 3, 3] },
  'response-staff-hook': { sheet: 'hike', cells: [2, 3, 1] },
  'response-staff-lunge': { sheet: 'hike', cells: [1, 2, 2] },
  'response-staff-rise': { sheet: 'hike', cells: [3, 4, 4] },
  'response-staff-low': { sheet: 'hike', cells: [1, 3, 3] },
  'response-staff-air': { sheet: 'hike', cells: [4, 2, 2] },
  'response-staff-ground': { sheet: 'hike', cells: [4, 3, 3] },
  'response-staff-dash': { sheet: 'hike', cells: [1, 2, 2] },
  'response-staff-throw': { sheet: 'hike', cells: [5, 5, 5] },
  // Garran's Quarry Hookstaff in a hero's hands (hookstaff, 2026-11-25: 0 ready, 1 low
  // sweep, 2 thrust, 3 hook pull, 4 overhead guard, 5 release). The throw shows only its
  // wind-up (the staff then flies as its own item), so it raises the staff overhead.
  'hookstaff-sweep': { sheet: 'hookstaff', cells: [0, 1, 1] },
  'hookstaff-thrust': { sheet: 'hookstaff', cells: [0, 2, 2] },
  'hookstaff-pull': { sheet: 'hookstaff', cells: [2, 3, 3] },
  'hookstaff-low': { sheet: 'hookstaff', cells: [0, 1, 1] },
  'hookstaff-descent': { sheet: 'hookstaff', cells: [4, 2, 2] },
  'hookstaff-throw': { sheet: 'hookstaff', cells: [4, 4, 4] },
  // Wood axe (axe: 0 pick-up, 1 ready, 2 flat strike, 3 haft upstroke, 4 block, 5 throw).
  'axe-flat': { sheet: 'axe', cells: [1, 2, 2] },
  'axe-haft': { sheet: 'axe', cells: [1, 3, 3] },
  'axe-cleave': { sheet: 'axe', cells: [3, 2, 2] },
  'axe-hook': { sheet: 'axe', cells: [1, 3, 1] },
  'axe-rise': { sheet: 'axe', cells: [1, 3, 3] },
  'axe-low': { sheet: 'axe', cells: [1, 2, 2] },
  'axe-air': { sheet: 'axe', cells: [3, 2, 2] },
  'axe-ground': { sheet: 'axe', cells: [3, 2, 2] },
  'axe-dash': { sheet: 'axe', cells: [1, 2, 2] },
  'axe-throw': { sheet: 'axe', cells: [5, 5, 5] },
  // Quarry hammer (hammer: 0 lift, 1 carry low, 2 overhead, 3 head on the ground, 4 shaft
  // shove, 5 throw).
  'hammer-shove': { sheet: 'hammer', cells: [1, 4, 4] },
  'hammer-drop': { sheet: 'hammer', cells: [2, 3, 3] },
  'hammer-swing': { sheet: 'hammer', cells: [2, 3, 3] },
  'hammer-hook': { sheet: 'hammer', cells: [1, 4, 1] },
  'hammer-rise': { sheet: 'hammer', cells: [3, 2, 2] },
  'hammer-low': { sheet: 'hammer', cells: [1, 3, 3] },
  'hammer-air': { sheet: 'hammer', cells: [2, 3, 3] },
  'hammer-ground': { sheet: 'hammer', cells: [2, 3, 3] },
  'hammer-dash': { sheet: 'hammer', cells: [1, 4, 4] },
  'hammer-throw': { sheet: 'hammer', cells: [5, 5, 5] },
  // Bandit revolver: the Stage 2 revolver sheets (pick-up, aim, recoil, ready, whip, throw).
  'bandit-shot': { sheet: 'revolver', cells: [1, 2, 3] },
  'bandit-whip': { sheet: 'revolver', cells: [3, 4, 4] },
  'bandit-throw': { sheet: 'revolver', cells: [5, 5, 5] },
  // M30 Storm over Qinglan. Rescue Hook Pole (hookpole: 0 pick-up, 1 ready, 2 hook pull,
  // 3 sweep, 4 high block, 5 throw; hook-rescue: 0 hooking a case, 1 fastening a line,
  // 2 redirecting debris, 3 bracing, 4 cranking, 5 pointing the way).
  'hookpole-sweep': { sheet: 'hookpole', cells: [1, 3, 3] },
  'hookpole-poke': { sheet: 'hookpole', cells: [1, 2, 2] },
  'hookpole-pull': { sheet: 'hookpole', cells: [2, 2, 1] },
  'hookpole-reach': { sheet: 'hook-rescue', cells: [1, 1, 1] },
  'hookpole-brace': { sheet: 'hook-rescue', cells: [3, 3, 3] },
  'hookpole-low': { sheet: 'hook-rescue', cells: [2, 2, 2] },
  'hookpole-air': { sheet: 'hookpole', cells: [4, 3, 3] },
  'hookpole-ground': { sheet: 'hookpole', cells: [4, 3, 3] },
  'hookpole-dash': { sheet: 'hookpole', cells: [1, 2, 2] },
  'hookpole-throw': { sheet: 'hookpole', cells: [5, 5, 5] },
  // Wooden Cudgel (cudgel: 0 pick-up, 1 ready, 2 overhead, 3 side swing, 4 jab, 5 throw).
  'cudgel-strike': { sheet: 'cudgel', cells: [1, 2, 2] },
  'cudgel-swing': { sheet: 'cudgel', cells: [1, 3, 3] },
  'cudgel-jab': { sheet: 'cudgel', cells: [1, 4, 4] },
  'cudgel-throw': { sheet: 'cudgel', cells: [5, 5, 5] },
  // Short Utility Hook (utilhook: 0 pick-up, 1 ready, 2 reach, 3 pull, 4 down swing, 5 throw).
  'utilhook-swing': { sheet: 'utilhook', cells: [1, 4, 4] },
  'utilhook-reach': { sheet: 'utilhook', cells: [1, 2, 2] },
  'utilhook-pull': { sheet: 'utilhook', cells: [2, 3, 3] },
  'utilhook-throw': { sheet: 'utilhook', cells: [5, 5, 5] },
  // M31a Stage 4 tools. Folding Road Baton (baton: 0 pick-up and flick open, 1 ready,
  // 2 standing strike, 3 jumping downward strike, 4 low strike, 5 throw).
  'baton-flick': { sheet: 'baton', cells: [1, 2, 2] },
  'baton-check': { sheet: 'baton', cells: [1, 2, 1] },
  'baton-jab': { sheet: 'baton', cells: [1, 2, 2] },
  'baton-low': { sheet: 'baton', cells: [1, 4, 4] },
  'baton-air': { sheet: 'baton', cells: [3, 3, 3] },
  'baton-ground': { sheet: 'baton', cells: [4, 4, 4] },
  'baton-throw': { sheet: 'baton', cells: [5, 5, 5] },
  // M39b: the Control Baton's actions draw the road baton's cells (its actions have their own
  // ids, so without these a held Control Baton struck with no swing, Guo 2026-12-28).
  'control-baton-flick': { sheet: 'baton', cells: [1, 2, 2] },
  'control-baton-check': { sheet: 'baton', cells: [1, 2, 1] },
  'control-baton-jab': { sheet: 'baton', cells: [1, 2, 2] },
  'control-baton-low': { sheet: 'baton', cells: [1, 4, 4] },
  'control-baton-air': { sheet: 'baton', cells: [3, 3, 3] },
  'control-baton-ground': { sheet: 'baton', cells: [4, 4, 4] },
  'control-baton-throw': { sheet: 'baton', cells: [5, 5, 5] },
  // Tire Iron (tireiron: 0 pick-up, 1 ready, 2 overhead, 3 horizontal swing, 4 low sweep,
  // 5 throw).
  'tire-overhead': { sheet: 'tireiron', cells: [1, 2, 2] },
  'tire-swing': { sheet: 'tireiron', cells: [1, 3, 3] },
  'tire-drive': { sheet: 'tireiron', cells: [1, 3, 3] },
  'tire-low': { sheet: 'tireiron', cells: [1, 4, 4] },
  'tire-air': { sheet: 'tireiron', cells: [2, 2, 2] },
  'tire-ground': { sheet: 'tireiron', cells: [2, 4, 4] },
  'tire-throw': { sheet: 'tireiron', cells: [5, 5, 5] },
  // M37b *The Vanishing Survey* tools. Surveyor's Tripod (tripod: 0 pick-up, 1 brace, 2 long
  // reach, 3 retreating brace, 4 low sweep, 5 airborne).
  'tripod-reach': { sheet: 'tripod', cells: [1, 2, 2] },
  'tripod-brace': { sheet: 'tripod', cells: [2, 1, 1] },
  'tripod-push': { sheet: 'tripod', cells: [1, 2, 2] },
  'tripod-retreat': { sheet: 'tripod', cells: [3, 3, 3] },
  'tripod-rise': { sheet: 'tripod', cells: [1, 2, 1] },
  'tripod-low': { sheet: 'tripod', cells: [1, 4, 4] },
  'tripod-air': { sheet: 'tripod', cells: [5, 5, 5] },
  'tripod-ground': { sheet: 'tripod', cells: [5, 4, 4] },
  'tripod-dash': { sheet: 'tripod', cells: [1, 2, 2] },
  'tripod-throw': { sheet: 'tripod', cells: [2, 2, 2] },
  // Salvage Pry Bar (prybar: 0 pick-up, 1 guard, 2 hooking pull, 3 pry from above, 4 low
  // sweep, 5 forward push).
  'prybar-hook': { sheet: 'prybar', cells: [1, 2, 2] },
  'prybar-lever': { sheet: 'prybar', cells: [2, 3, 3] },
  'prybar-push': { sheet: 'prybar', cells: [1, 5, 5] },
  'prybar-pull': { sheet: 'prybar', cells: [2, 2, 1] },
  'prybar-rise': { sheet: 'prybar', cells: [1, 3, 3] },
  'prybar-low': { sheet: 'prybar', cells: [1, 4, 4] },
  'prybar-air': { sheet: 'prybar', cells: [3, 3, 3] },
  'prybar-ground': { sheet: 'prybar', cells: [3, 4, 4] },
  'prybar-throw': { sheet: 'prybar', cells: [5, 5, 5] },
  // M32a Stage 5 weapons (young Sheng Guo and Liang Zhen; the modern heroes draw the
  // Raider Short Saber on their own SABER sheets and the other three on the Hiking Staff,
  // Wood Axe and Hookstaff sheets through the weapon's `as`). Every Stage 5 weapon sheet:
  // 0 pick-up, 1 ready, 2 strike, 3 airborne strike, 4 low strike, 5 throw.
  'vstaff-thrust': { sheet: 'vstaff', cells: [1, 2, 2] },
  'vstaff-sweep': { sheet: 'vstaff', cells: [1, 4, 4] },
  'vstaff-arc': { sheet: 'vstaff', cells: [2, 4, 4] },
  'vstaff-low': { sheet: 'vstaff', cells: [1, 4, 4] },
  'vstaff-air': { sheet: 'vstaff', cells: [3, 3, 3] },
  'vstaff-ground': { sheet: 'vstaff', cells: [3, 4, 4] },
  'vstaff-dash': { sheet: 'vstaff', cells: [1, 2, 2] },
  'vstaff-throw': { sheet: 'vstaff', cells: [5, 5, 5] },
  'measured-staff-check': { sheet: 'vstaff', cells: [1, 2, 2] },
  'braced-staff-drive': { sheet: 'vstaff', cells: [1, 2, 2] },
  'waxe-strike': { sheet: 'waxe', cells: [1, 2, 2] },
  'waxe-haft': { sheet: 'waxe', cells: [1, 2, 1] },
  'waxe-cleave': { sheet: 'waxe', cells: [3, 2, 2] },
  'waxe-low': { sheet: 'waxe', cells: [1, 4, 4] },
  'waxe-air': { sheet: 'waxe', cells: [3, 3, 3] },
  'waxe-ground': { sheet: 'waxe', cells: [3, 4, 4] },
  'waxe-dash': { sheet: 'waxe', cells: [1, 2, 2] },
  'waxe-throw': { sheet: 'waxe', cells: [5, 5, 5] },
  'axe-haft-turn': { sheet: 'waxe', cells: [1, 2, 2] },
  'beam-lever-strike': { sheet: 'waxe', cells: [1, 4, 4] },
  'saber-tap': { sheet: 'saber', cells: [1, 2, 2] },
  'saber-cut': { sheet: 'saber', cells: [1, 2, 2] },
  'saber-advance': { sheet: 'saber', cells: [1, 2, 2] },
  'saber-low': { sheet: 'saber', cells: [1, 4, 4] },
  'saber-air': { sheet: 'saber', cells: [3, 3, 3] },
  'saber-ground': { sheet: 'saber', cells: [3, 4, 4] },
  'saber-dash': { sheet: 'saber', cells: [1, 2, 2] },
  'saber-throw': { sheet: 'saber', cells: [5, 5, 5] },
  'measured-tap': { sheet: 'saber', cells: [1, 2, 2] },
  'guard-press-cut': { sheet: 'saber', cells: [1, 2, 2] },
  'whook-thrust': { sheet: 'whook', cells: [1, 2, 2] },
  'whook-sweep': { sheet: 'whook', cells: [1, 4, 4] },
  'whook-reach': { sheet: 'whook', cells: [1, 4, 4] },
  'whook-low': { sheet: 'whook', cells: [1, 4, 4] },
  'whook-air': { sheet: 'whook', cells: [3, 3, 3] },
  'whook-ground': { sheet: 'whook', cells: [3, 4, 4] },
  'whook-dash': { sheet: 'whook', cells: [1, 2, 2] },
  'whook-throw': { sheet: 'whook', cells: [5, 5, 5] },
  'redirecting-reach': { sheet: 'whook', cells: [1, 4, 4] },
  'levering-sweep': { sheet: 'whook', cells: [1, 4, 4] },
  // M33a Custody Arsenal (presentation only, the weapon's `art`): the founders swing the
  // Mooring Hook on their hookstaff sheets (0 ready, 1 low sweep, 2 thrust, 3 hook pull,
  // 4 overhead guard, 5 release) and the Restraint Baton on their baton sheets (0 pick-up,
  // 1 ready, 2 standing strike, 3 air, 4 low, 5 throw); the actions stay the tool's own.
  'mooring-sweep': { sheet: 'hookstaff', cells: [0, 1, 1] },
  'mooring-check': { sheet: 'hookstaff', cells: [0, 2, 2] },
  'mooring-pull': { sheet: 'hookstaff', cells: [2, 3, 3] },
  'mooring-low': { sheet: 'hookstaff', cells: [0, 1, 1] },
  'mooring-air': { sheet: 'hookstaff', cells: [4, 2, 2] },
  'mooring-ground': { sheet: 'hookstaff', cells: [4, 1, 1] },
  'mooring-throw': { sheet: 'hookstaff', cells: [4, 4, 4] },
  'restraint-flick': { sheet: 'baton', cells: [1, 2, 2] },
  'restraint-check': { sheet: 'baton', cells: [1, 2, 1] },
  'restraint-jab': { sheet: 'baton', cells: [1, 2, 2] },
  'restraint-low': { sheet: 'baton', cells: [1, 4, 4] },
  'restraint-air': { sheet: 'baton', cells: [3, 3, 3] },
  'restraint-ground': { sheet: 'baton', cells: [4, 4, 4] },
  'restraint-throw': { sheet: 'baton', cells: [5, 5, 5] },
};

/**
 * M33a: a hero whose sheet for a weapon has another cell order. Lin Lan's HOOKSTAFF:
 * 0 pick-up, 1 ready, 2 pull, 3 sweep, 4 air down strike, 5 throw.
 */
/** A weapon action has its own hero pose cells (playtest M39b: the Control Baton had none). */
export function hasWeaponPose(action: string): boolean {
  return WEAPON_POSES[action] !== undefined;
}

const LIN_HOOKSTAFF: Record<string, (typeof WEAPON_POSES)[string]> = {
  'mooring-sweep': { sheet: 'hookstaff', cells: [1, 3, 3] },
  'mooring-check': { sheet: 'hookstaff', cells: [1, 3, 1] },
  'mooring-pull': { sheet: 'hookstaff', cells: [1, 2, 2] },
  'mooring-low': { sheet: 'hookstaff', cells: [1, 3, 3] },
  'mooring-air': { sheet: 'hookstaff', cells: [4, 4, 4] },
  'mooring-ground': { sheet: 'hookstaff', cells: [4, 4, 4] },
  'mooring-throw': { sheet: 'hookstaff', cells: [5, 5, 5] },
};
/**
 * Guo 2026-12-27: young Sheng Guo's WHOOK sweep (cell 4) was drawn with a coil of rope hanging
 * from the hook head, which the Wagon Hook Pole does not have (rope only at the two grips). His
 * sweeps use the clean level reach (cell 2) instead.
 */
const SHG_WHOOK: Record<string, (typeof WEAPON_POSES)[string]> = Object.fromEntries(
  Object.entries(WEAPON_POSES)
    .filter(([, v]) => v.sheet === 'whook' && v.cells.includes(4))
    .map(([k, v]) => [
      k,
      { sheet: v.sheet, cells: v.cells.map((c) => (c === 4 ? 2 : c)) as unknown as Phased },
    ]),
) as Record<string, (typeof WEAPON_POSES)[string]>;
const HERO_WEAPON_POSES: Record<string, Record<string, (typeof WEAPON_POSES)[string]>> = {
  'young-sheng-guo': SHG_WHOOK,
  'lin-lan': LIN_HOOKSTAFF,
  // M38b: the founders' HOOKSTAFF sheets are swaps of Lin's, cell for cell (lesson U1).
  kael: LIN_HOOKSTAFF,
  soren: LIN_HOOKSTAFF,
  'chen-yue': LIN_HOOKSTAFF,
};
/** M33a: Lin Lan holds the hookstaff ready in cell 1 (cell 0 is her pick-up). */
const HERO_STANCE: Record<string, Record<string, { sheet: string; cell: number; walk: string }>> = {
  'lin-lan': { 'quarry-hookstaff': { sheet: 'hookstaff', cell: 1, walk: 'hookstaff-walk' } },
  kael: { 'quarry-hookstaff': { sheet: 'hookstaff', cell: 1, walk: 'hookstaff-walk' } },
  soren: { 'quarry-hookstaff': { sheet: 'hookstaff', cell: 1, walk: 'hookstaff-walk' } },
  'chen-yue': { 'quarry-hookstaff': { sheet: 'hookstaff', cell: 1, walk: 'hookstaff-walk' } },
};

/**
 * M28: weapons no hero pose sheet shows: drawn in hand over the plain poses (heldProp).
 * Garran's Quarry Hookstaff was one until its hero sheets arrived (2026-11-25).
 * M36b: the cart door and the polymer panel are flat boards, not poles (Guo 2026-12-23: the
 * held cart door looked like a staff): carried flat in front on the plain poses.
 */
const PROP_ONLY = new Set<string>(['cart-door', 'polymer-panel']);

/** M22: the ready stance a hero holds a Stage 2 weapon in (idle and walking). */
const WEAPON_STANCE: Record<string, { sheet: string; cell: number; walk: string }> = {
  'service-lance': { sheet: 'lance-a', cell: 1, walk: 'lance-walk' },
  'six-round-sidearm': { sheet: 'revolver', cell: 3, walk: 'revolver-walk' },
  // M36b: the compact automatic held braced (cell 1) and its armed walk (lesson A2).
  'compact-auto': { sheet: 'auto', cell: 1, walk: 'auto-walk' },
  'support-gun': { sheet: 'heavy', cell: 0, walk: 'heavy-walk' },
  'm24-heavy-gun': { sheet: 'heavy', cell: 0, walk: 'heavy-walk' },
  // M27 Stage 3 weapons.
  'hiking-staff': { sheet: 'hike', cell: 1, walk: 'hike-walk' },
  // M40b: the Response Staff held like the hiking staff.
  'response-staff': { sheet: 'hike', cell: 1, walk: 'hike-walk' },
  'quarry-hookstaff': { sheet: 'hookstaff', cell: 0, walk: 'hookstaff-walk' },
  'wood-axe': { sheet: 'axe', cell: 1, walk: 'axe-walk' },
  'quarry-hammer': { sheet: 'hammer', cell: 1, walk: 'hammer-walk' },
  'bandit-revolver': { sheet: 'revolver', cell: 3, walk: 'revolver-walk' },
  // M30 Storm weapons (the cudgel and the utility hook have no walk sheet: the stance
  // holds while walking).
  'rescue-hook-pole': { sheet: 'hookpole', cell: 1, walk: 'hookpole-walk' },
  'wooden-cudgel': { sheet: 'cudgel', cell: 1, walk: 'cudgel-walk' },
  'utility-hook': { sheet: 'utilhook', cell: 1, walk: 'utilhook-walk' },
  // M31a Stage 4 tools (spec §24.1: no tool walk sheet; the plain walk with the tool in hand).
  'road-baton': { sheet: 'baton', cell: 1, walk: 'baton-walk' },
  // M39b: the Control Baton is drawn as the folding road baton in every hand (spec §25.2).
  'control-baton': { sheet: 'baton', cell: 1, walk: 'baton-walk' },
  'tire-iron': { sheet: 'tireiron', cell: 1, walk: 'tireiron-walk' },
  // M37b: the Surveyor's Tripod braced (TRIPOD 1) and the Salvage Pry Bar on guard (PRYBAR 1),
  // each with its armed walk in every look (lesson A2).
  'surveyor-tripod': { sheet: 'tripod', cell: 1, walk: 'tripod-walk' },
  'salvage-pry-bar': { sheet: 'prybar', cell: 1, walk: 'prybar-walk' },
  // M32a Stage 5 weapons (a modern hero without the sheet holds the `as` weapon's stance).
  'village-staff': { sheet: 'vstaff', cell: 1, walk: 'vstaff-walk' },
  'work-axe': { sheet: 'waxe', cell: 1, walk: 'waxe-walk' },
  'raider-saber': { sheet: 'saber', cell: 1, walk: 'saber-walk' },
  'wagon-hook': { sheet: 'whook', cell: 1, walk: 'whook-walk' },
  // Fire Bucket (Batch H3, lesson Z1): carried in both hands at the belt.
  'fire-bucket': { sheet: 'bucket', cell: 1, walk: 'bucket-walk' },
};

/**
 * M32a: the stance of the weapon a hero holds: the weapon's own, or (a modern hero with a
 * Stage 5 weapon) the stance of the weapon its `as` maps that hero to.
 */
export function stanceOf(
  weapon: {
    id: string;
    as?: Readonly<Record<string, string>>;
    art?: Readonly<Record<string, string>>;
  },
  hero: string,
  has: (key: string) => boolean,
): { sheet: string; cell: number; walk: string } | undefined {
  const own = WEAPON_STANCE[weapon.id];
  // M33a: `art` draws a tool on another weapon's sheets (presentation only).
  const mapped = weapon.as?.[hero] ?? weapon.art?.[hero];
  if (mapped && !(own && has(own.sheet)))
    return HERO_STANCE[hero]?.[mapped] ?? WEAPON_STANCE[mapped] ?? own;
  return own;
}

/** M22: how a Stage 2 weapon is carried when no pose art shows it (see heldProp). */
/**
 * A prop drawn in hand over a pose that does not show it: offsets in body pixels from the
 * feet (dx forward, dy up). `walk` replaces them while walking, where the hands hang low
 * (Guo 2026-11-25: the food and the revolver floated beside the walking hero).
 */
export type HeldProp = SpriteFrame & {
  scale: number;
  angle: number;
  dx: number;
  dy: number;
  mirror?: boolean;
  walk?: { dx: number; dy: number; angle?: number };
  /** The grip point on the prop picture (0..1 of its cell); default its centre. */
  ox?: number;
  oy?: number;
  /**
   * Per cell of the walk sheet: the hand point and tilt (Guo 2026-12-01: a tool or a meal
   * carried while walking swings with the back hand instead of floating at the hip).
   */
  walkCells?: { dx: number; dy: number; angle: number }[];
};

/** M28: carried food is held close against the body, at the hands of each pose. */
const FOOD_GRIP = { scale: 0.26, angle: 0, dx: 34, dy: 170, walk: { dx: 26, dy: 125 } } as const;

/**
 * Guo 2026-12-01 (M31a playtest): the hand points of the hero sheets, in body pixels from
 * the feet (both outfits share the poses). FRONT_HAND is the lead fist of the idle guard;
 * the walk cycle swings the back hand from behind (cells 0 and 3) to the hip (2 and 5).
 */
const FRONT_HAND: Record<string, { dx: number; dy: number }> = {
  mountain: { dx: 84, dy: 176 },
  river: { dx: 64, dy: 222 },
  wind: { dx: 80, dy: 256 },
  fire: { dx: 66, dy: 228 },
  // M32a: measured on the Stage 5 IDLE sheets (Sheng's hands hang at his sides, Liang's
  // fists are up at the chest).
  'young-sheng-guo': { dx: 46, dy: 160 },
  'liang-zhen': { dx: 58, dy: 222 },
  // M33a: Lin Lan's open-palm guard (HERO-LIN-IDLE 0).
  'lin-lan': { dx: 62, dy: 200 },
  // M38b: the founders' guards (HERO-KAEL-IDLE, HERO-SOREN-IDLE, HERO-CHEN-IDLE cell 0).
  kael: { dx: 50, dy: 175 },
  soren: { dx: 80, dy: 178 },
  'chen-yue': { dx: 68, dy: 196 },
};
const BACK_HAND_Y: Record<string, number> = {
  mountain: 150,
  river: 165,
  wind: 167,
  fire: 172,
  'young-sheng-guo': 160,
  'liang-zhen': 170,
  'lin-lan': 158,
  kael: 160,
  soren: 162,
  'chen-yue': 152,
};
const WALK_BACK_HAND_X = [-85, -68, -40, -88, -70, -42];
const WALK_SWING = [0.3, 0.15, -0.1, 0.3, 0.15, -0.1];

/** The back-hand carry of a walk cycle for one hero, the prop tilted by `angle` at rest. */
function backHandWalk(hero: string, angle: number, facing = 1): HeldProp['walkCells'] {
  const y = BACK_HAND_Y[hero];
  if (y === undefined) return undefined;
  return WALK_BACK_HAND_X.map((dx, i) => ({ dx, dy: y, angle: angle + facing * WALK_SWING[i]! }));
}

/** M28: Stage 3 food carried in hand (prop.s3-food cells), drawn over the plain poses. */
const S3_FOOD_HELD: Record<string, HeldProp> = {
  'trail-rice': { sheet: 'prop.s3-food', cell: 0, ...FOOD_GRIP },
  'vegetable-broth': { sheet: 'prop.s3-food', cell: 1, ...FOOD_GRIP },
  'seed-cake': { sheet: 'prop.s3-food', cell: 2, ...FOOD_GRIP },
  'camp-meal': { sheet: 'prop.s3-food', cell: 3, ...FOOD_GRIP },
};

/** M32a: Stage 5 provisions carried in hand (prop.s5-food cells). */
const S5_FOOD_HELD: Record<string, HeldProp> = {
  'grain-bun': { sheet: 'prop.s5-food', cell: 0, ...FOOD_GRIP },
  'warm-tea': { sheet: 'prop.s5-food', cell: 1, ...FOOD_GRIP },
  'sesame-cake': { sheet: 'prop.s5-food', cell: 2, ...FOOD_GRIP },
  'communal-stew': { sheet: 'prop.s5-food', cell: 3, ...FOOD_GRIP },
};

/** M33a: Reedwater provisions carried in hand (prop.rw-food: 0 bowl, 1 tea, 2 crisp, 5 box). */
const RW_FOOD_HELD: Record<string, HeldProp> = {
  'fish-rice-bowl': { sheet: 'prop.rw-food', cell: 0, ...FOOD_GRIP },
  'citrus-barley-tea': { sheet: 'prop.rw-food', cell: 1, ...FOOD_GRIP },
  'peanut-sesame-crisp': { sheet: 'prop.rw-food', cell: 2, ...FOOD_GRIP },
  'reedwater-lunchbox': { sheet: 'prop.rw-food', cell: 5, ...FOOD_GRIP },
};

/** M34b: Medicine Road provisions carried in hand (prop.mr-food: 0 congee, 1 drink, 2 cakes, 5 box). */
const MR_FOOD_HELD: Record<string, HeldProp> = {
  'ginger-chicken-congee': { sheet: 'prop.mr-food', cell: 0, ...FOOD_GRIP },
  'salted-plum-drink': { sheet: 'prop.mr-food', cell: 1, ...FOOD_GRIP },
  'sesame-peanut-cake': { sheet: 'prop.mr-food', cell: 2, ...FOOD_GRIP },
  'clinic-route-lunchbox': { sheet: 'prop.mr-food', cell: 5, ...FOOD_GRIP },
};

/** M31a: Stage 4 provisions carried in hand (prop.s4-food cells). */
const S4_FOOD_HELD: Record<string, HeldProp> = {
  'noodle-box': { sheet: 'prop.s4-food', cell: 0, ...FOOD_GRIP },
  'electrolyte-drink': { sheet: 'prop.s4-food', cell: 1, ...FOOD_GRIP },
  'nut-bar': { sheet: 'prop.s4-food', cell: 2, ...FOOD_GRIP },
  'convoy-lunchbox': { sheet: 'prop.s4-food', cell: 3, ...FOOD_GRIP },
};

/**
 * M39e playtest (Guo 2026-12-28: "after the hero picked it up, it became a wheel, but throw it
 * away it became back to granade"): the hand grenades are small one-hand throwables, not the
 * two-hand handwheel carry. A hero holds the picture in the lead fist on the plain poses, like
 * food (the Stage 2 breaching grenade, prop.s2-firearms 4; the Stage 6 and 7 concussion device,
 * prop.s7-weapons 4), at the size it has on the floor.
 */
const THROWN_HELD: Record<string, HeldProp> = {
  'breaching-grenade': {
    sheet: 'prop.s2-firearms',
    cell: 4,
    scale: 0.22,
    angle: 0,
    dx: 40,
    dy: 200,
  },
  'm24-concussion': { sheet: 'prop.s7-weapons', cell: 4, scale: 0.5, angle: 0, dx: 40, dy: 200 },
};

const S2_HELD: Record<string, HeldProp> = {
  // M36b: the flat Stage 6 throwables (prop.s6-throwables: 1 polymer panel, 4 cart door).
  'cart-door': {
    sheet: 'prop.s6-throwables',
    cell: 4,
    scale: 1.3,
    angle: -0.2,
    dx: 40,
    dy: 150,
    ox: 0.5,
    oy: 0.854,
  },
  'polymer-panel': {
    sheet: 'prop.s6-throwables',
    cell: 1,
    scale: 1.2,
    angle: 0,
    dx: 40,
    dy: 160,
    ox: 0.5,
    oy: 0.87,
  },
  // M33a: the Custody Arsenal pictures (prop.rw-tools: 0 hook, 3 baton) for a hero without
  // the hookstaff or baton sheets.
  'mooring-hook': {
    sheet: 'prop.rw-tools',
    cell: 0,
    scale: 0.75,
    angle: -0.35,
    dx: 40,
    dy: 215,
    walk: { dx: 30, dy: 160, angle: -0.2 },
  },
  'restraint-baton': {
    sheet: 'prop.rw-tools',
    cell: 3,
    scale: 0.4,
    angle: 1.3,
    dx: -80,
    dy: 150,
    ox: 0.26,
    oy: 0.4,
  },
  // M31a: the Stage 4 tools while walking (prop.s4-weapons: 0 baton, 2 tire iron).
  // Gripped at the handle (ox, oy) and hanging from the back hand (backHandWalk).
  'road-baton': {
    sheet: 'prop.s4-weapons',
    cell: 0,
    scale: 0.4,
    angle: 1.3,
    dx: -80,
    dy: 150,
    ox: 0.26,
    oy: 0.4,
  },
  // M39b: the Control Baton while walking, as the road baton.
  'control-baton': {
    sheet: 'prop.s4-weapons',
    cell: 0,
    scale: 0.4,
    angle: 1.3,
    dx: -80,
    dy: 150,
    ox: 0.26,
    oy: 0.4,
  },
  'tire-iron': {
    sheet: 'prop.s4-weapons',
    cell: 2,
    scale: 0.45,
    angle: -1.8,
    dx: -80,
    dy: 150,
    ox: 0.73,
    oy: 0.4,
  },
  'service-lance': { sheet: 'prop.s2-lance', cell: 2, scale: 0.8, angle: 0.1, dx: 30, dy: 200 },
  'six-round-sidearm': {
    sheet: 'prop.s2-firearms',
    cell: 0,
    scale: 0.3,
    angle: 0,
    dx: 60,
    dy: 190,
    mirror: true,
    walk: { dx: 42, dy: 135 },
  },
  'support-gun': {
    sheet: 'prop.s2-firearms',
    cell: 2,
    scale: 0.55,
    angle: 0,
    dx: 40,
    dy: 185,
    mirror: true,
  },
  'm24-heavy-gun': {
    sheet: 'prop.s2-firearms',
    cell: 2,
    scale: 0.55,
    angle: 0,
    dx: 40,
    dy: 185,
    mirror: true,
  },
  // M27: the Stage 3 weapon pictures (prop.s3-weapons: 0 staff, 1 axe, 2 hammer, 3 revolver,
  // 4 hookstaff), for a hero without the weapon's sheet.
  'hiking-staff': { sheet: 'prop.s3-weapons', cell: 0, scale: 0.8, angle: 0.4, dx: 30, dy: 180 },
  // M28: gripped at the fists of the guard pose (hook forward and up), lower in the walk.
  'quarry-hookstaff': {
    sheet: 'prop.s3-weapons',
    cell: 4,
    scale: 0.75,
    angle: -0.35,
    dx: 40,
    dy: 215,
    walk: { dx: 30, dy: 160, angle: -0.2 },
  },
  'wood-axe': { sheet: 'prop.s3-weapons', cell: 1, scale: 0.6, angle: 0.3, dx: 40, dy: 180 },
  'quarry-hammer': { sheet: 'prop.s3-weapons', cell: 2, scale: 0.7, angle: 0.3, dx: 40, dy: 175 },
  // M32a: the Stage 5 pickups (prop.s5-weapons: 0 staff, 1 axe, 2 saber, 3 hook pole), for a
  // hero without the weapon's walk sheet.
  'village-staff': { sheet: 'prop.s5-weapons', cell: 0, scale: 0.8, angle: 0.4, dx: 30, dy: 180 },
  'work-axe': { sheet: 'prop.s5-weapons', cell: 1, scale: 0.6, angle: 0.3, dx: 40, dy: 180 },
  'raider-saber': { sheet: 'prop.s5-weapons', cell: 2, scale: 0.45, angle: -0.3, dx: 40, dy: 160 },
  'wagon-hook': { sheet: 'prop.s5-weapons', cell: 3, scale: 0.8, angle: -0.35, dx: 40, dy: 210 },
  'bandit-revolver': {
    sheet: 'prop.s3-weapons',
    cell: 3,
    scale: 0.3,
    angle: 0,
    dx: 60,
    dy: 190,
    mirror: true,
    walk: { dx: 42, dy: 135 },
  },
};

/** Shared-sheet poses for actions without a sheet of their own. */
const CATEGORY_POSES: Partial<Record<string, { sheet: string; cells: Phased }>> = {
  counter: { sheet: 'exact-counter', cells: [2, 3, 4] },
  grab: { sheet: 'grab-throw', cells: [0, 0, 1] },
  grabStrike: { sheet: 'grab-throw', cells: [1, 1, 1] },
  throw: { sheet: 'grab-throw', cells: [2, 2, 5] },
};

/**
 * M16 poses drawn from another sheet or with authored cells: `sheet` is a key under
 * `hero.<id>.` (an action's own pose or a shared sheet), `cells` the startup, active and
 * recovery cells (a list is spread evenly over that phase's frames). `fallback` is used
 * while `sheet` is not delivered.
 */
type Cells = number | readonly number[];
type Posed = {
  sheet: string;
  cells: readonly [Cells, Cells, Cells];
  fallback?: { sheet: string; cells: readonly [Cells, Cells, Cells] };
};
const FOUNDER_BACK_THROW: Posed = {
  sheet: 'sheet.back-throw',
  cells: [[1, 2], [3], [4, 5]],
  fallback: { sheet: 'sheet.grab-throw', cells: [3, [3], 3] },
};
const FOUNDER_TEAM: Posed = { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] };
/**
 * M38b follow-up (Guo 2026-12-27): the handwheel keeps the holder's own Attack graph (spec
 * §11.1), so a founder's normals drew the empty-handed punch and the wheel vanished. The
 * founders' HANDWHEEL sheet (0 held at the chest, 1 drawn back, 2 the throw, 3 a hop with
 * the wheel up, 4 held) shows the strike as a shove: drawn back, pushed out, held; the air
 * normals hop with it. Specials, Ultimates, grabs and team attacks keep their own poses.
 */
const FOUNDERS = new Set(['kael', 'soren', 'chen-yue']);
const WHEEL_NORMALS: Record<string, readonly [Cells, Cells, Cells]> = {
  standing: [1, 0, 4],
  dash: [1, 0, 4],
  low: [1, 0, 4],
  ground: [1, 0, 4],
  aerial: [3, 3, 3],
};
const HERO_POSES: Record<string, Record<string, Posed>> = {
  wind: {
    'open-gate-return': { sheet: 'sheet.exact-counter', cells: [1, [2, 3], 5] },
    'patrol-grip': { sheet: 'sheet.grab-throw', cells: [0, [0], 0] },
    'breeze-turn': { sheet: 'sheet.grab-throw', cells: [1, [1], 1] },
    'clear-path-cast': { sheet: 'sheet.grab-throw', cells: [2, [2], 2] },
    // Back throw on its own sheet (BT01): pivot, load, release, follow-through, recovery.
    'clear-path-turn': {
      sheet: 'sheet.back-throw',
      cells: [[1, 2], [3], [4, 5]],
      fallback: { sheet: 'sheet.grab-throw', cells: [3, [3], 3] },
    },
    'sentinel-heel': { sheet: 'sheet.grab-throw', cells: [4, [4], 4] },
    'four-wind-vigil': { sheet: 'pose.ultimate.four-wind-vigil', cells: [0, [1, 2, 3, 4], 5] },
    'twin-accord': { sheet: 'pose.team.twin-accord', cells: [0, [1, 2, 3], 5] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  fire: {
    'ember-catch': { sheet: 'sheet.exact-counter', cells: [1, [3], 5] },
    'ember-catch-trip': { sheet: 'sheet.exact-counter', cells: [1, [2], 5] },
    'collar-tie': { sheet: 'sheet.grab-throw', cells: [0, [0], 0] },
    'iron-clinch': { sheet: 'sheet.grab-throw', cells: [1, [1], 1] },
    'foundry-reap': { sheet: 'sheet.grab-throw', cells: [2, [2], 2] },
    'foundry-turn': { sheet: 'sheet.grab-throw', cells: [0, [3], 3] },
    'kiln-door-release': { sheet: 'sheet.grab-throw', cells: [4, [4], 4] },
    'flashpoint-clinch': { sheet: 'pose.special.flashpoint-clinch', cells: [0, [1], 5] },
    'flashpoint-takedown': { sheet: 'pose.special.flashpoint-clinch', cells: [2, [2, 3], 4] },
    'wardens-crucible': { sheet: 'pose.ultimate.wardens-crucible', cells: [0, [1], 5] },
    'crucible-takedown': { sheet: 'pose.ultimate.wardens-crucible', cells: [2, [2, 3, 4], 5] },
    'crucible-braced': { sheet: 'pose.ultimate.wardens-crucible', cells: [1, [1, 2], 5] },
    'twin-accord': { sheet: 'pose.team.twin-accord', cells: [0, [1, 2, 3, 4], 5] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  mountain: {
    // Back throw: pose 4 of the grab sheet (pivot, arms over the shoulder), not the
    // forward heave the shared throw pose shows. Held from mid-startup to late recovery:
    // the active phase alone (3 frames) is too short to see.
    'turning-weir': { sheet: 'sheet.grab-throw', cells: [[1, 3], [3], [3, 3, 5]] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  river: {
    // Back throw: pose 4 of the grab sheet (rolling backward, feet over the head).
    'eddy-swing': { sheet: 'sheet.grab-throw', cells: [[1, 3], [3], [3, 3, 5]] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  // M32a: the follow-ups of a Special or Ultimate play the rest of its sheet; the team
  // attacks use TEAM-ATTACK (calling, stepping in, strike, holding, stepping back, ready).
  'young-sheng-guo': {
    'reversal-turn': { sheet: 'pose.special.measured-reversal', cells: [2, [3, 4], 5] },
    'two-defenders': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  // M33a Lin Lan: the Warden's Lock follow-up plays the rest of its sheet; her back throw is
  // BACK-THROW; the team attack TEAM-ATTACK.
  'lin-lan': {
    'wardens-takedown': { sheet: 'pose.special.wardens-lock', cells: [2, [3, 4], 5] },
    'backwater-turn': {
      sheet: 'sheet.back-throw',
      cells: [[1, 2], [3], [4, 5]],
      fallback: { sheet: 'sheet.grab-throw', cells: [3, [3], 3] },
    },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
  // M38b the founders: each Special follow-up plays the rest of its catch sheet; the back
  // throws are BACK-THROW; both team attacks TEAM-ATTACK (signal, run in, plant, joint strike,
  // follow-through, guard).
  kael: {
    'counter-takedown': { sheet: 'pose.special.body-counter', cells: [2, [3, 4], 5] },
    'turning-clinch': FOUNDER_BACK_THROW,
    'confluence-strike': FOUNDER_TEAM,
    'wayfarer-strike': FOUNDER_TEAM,
  },
  soren: {
    'guarding-sweep': { sheet: 'pose.special.withdrawal-step', cells: [2, [3, 4], 5] },
    'pivot-throw': FOUNDER_BACK_THROW,
    'confluence-strike': FOUNDER_TEAM,
    'wayfarer-strike': FOUNDER_TEAM,
  },
  'chen-yue': {
    'pinning-takedown': { sheet: 'pose.special.pinning-hold', cells: [2, [3, 4], 5] },
    'rear-turn': FOUNDER_BACK_THROW,
    'confluence-strike': FOUNDER_TEAM,
    'wayfarer-strike': FOUNDER_TEAM,
  },
  'liang-zhen': {
    'confluence-rise': { sheet: 'pose.special.confluence-guard', cells: [3, [4], 5] },
    'anchor-throw': { sheet: 'pose.special.returning-anchor', cells: [3, [3, 4], 5] },
    'anchor-brace': { sheet: 'pose.special.returning-anchor', cells: [2, [2], 5] },
    'current-takedown': {
      sheet: 'pose.ultimate.stone-guides-the-current',
      cells: [2, [2, 3, 4], 5],
    },
    'current-braced': { sheet: 'pose.ultimate.stone-guides-the-current', cells: [1, [1, 4], 5] },
    'two-defenders': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
    'confluence-strike': { sheet: 'sheet.team-attack', cells: [0, [1, 2, 3], 4] },
  },
};

/** The training dummy (Pressed Recruit) attack sheet: raise, contact, recover; rush. */
const RUSH = new Set(['two-step', 'barrage', 'wild-rush']);

/**
 * M7 enemy action poses: sheet suffix and the cells for startup, active and recovery, as
 * delivered in the Stage 1 sheets (codex_prompts_stage1.md).
 */
const ENEMY_POSES: Record<
  string,
  Record<string, { sheet: string; cells: readonly [Cells, Cells, Cells] }>
> = {
  shield: {
    'shield-bash': { sheet: 'attack', cells: [0, 1, 2] },
    'shield-charge': { sheet: 'attack', cells: [3, 4, 5] },
  },
  runner: {
    'palm-lunge': { sheet: 'attack', cells: [0, 1, 4] },
    'slide-kick': { sheet: 'attack', cells: [0, 2, 4] },
    'flying-kick': { sheet: 'air', cells: [0, 1, 4] },
    backflip: { sheet: 'air', cells: [5, 5, 4] },
  },
  overseer: {
    'hook-swing': { sheet: 'attack', cells: [0, 1, 2] },
    'pole-slam': { sheet: 'attack', cells: [3, 4, 5] },
    'rope-snare': { sheet: 'grab', cells: [0, 1, 2] },
    'drag-fling': { sheet: 'grab', cells: [3, 4, 4] },
  },
  lookout: {
    'sling-shot': { sheet: 'attack', cells: [1, 3, 4] },
    'elbow-shove': { sheet: 'attack', cells: [5, 5, 4] },
    backstep: { sheet: 'reposition', cells: [0, 0, 1] },
  },
  enforcer: {
    'gauntlet-punch': { sheet: 'attack-a', cells: [0, 1, 2] },
    'backhand-sweep': { sheet: 'attack-a', cells: [3, 4, 5] },
    'anvil-slam': { sheet: 'attack-b', cells: [0, 1, 2] },
    'iron-hug': { sheet: 'attack-b', cells: [3, 4, 5] },
    'anvil-shove': { sheet: 'attack-b', cells: [0, 1, 2] },
  },
  // --- M19 Stage 2 roles (variants use their base kit's art) ---
  claimhand: {
    'claim-jab': { sheet: 'attack-a', cells: [0, 1, 1] },
    'seizing-cross': { sheet: 'attack-a', cells: [0, 2, 2] },
    'bootline-kick': { sheet: 'attack-a', cells: [3, 4, 5] },
    'cut-in-hook': { sheet: 'attack-b', cells: [0, 1, 5] },
    'taxing-low-kick': { sheet: 'attack-b', cells: [0, 2, 5] },
    'overreach-elbow': { sheet: 'attack-b', cells: [3, 4, 5] },
  },
  glassrunner: {
    'aisle-tap': { sheet: 'attack', cells: [0, 0, 5] },
    'cross-aisle-kick': { sheet: 'attack', cells: [1, 2, 5] },
    'underbench-slide': { sheet: 'attack', cells: [3, 4, 5] },
    'rail-vault': { sheet: 'air', cells: [0, 1, 2] },
    'glassfall-heel': { sheet: 'air', cells: [3, 3, 4] },
    'rebound-exit': { sheet: 'air', cells: [5, 5, 5] },
  },
  reaver: {
    'load-check': { sheet: 'attack', cells: [0, 0, 5] },
    'load-elbow': { sheet: 'attack', cells: [1, 1, 5] },
    'brace-shove': { sheet: 'attack', cells: [2, 2, 5] },
    'load-bearing-sweep': { sheet: 'attack', cells: [3, 4, 5] },
    'dock-clamp': { sheet: 'grab', cells: [0, 2, 1] },
    'aisle-turn': { sheet: 'grab', cells: [4, 4, 4] },
    'pallet-drop': { sheet: 'grab', cells: [5, 5, 5] },
  },
  marauder: {
    'claim-shot': { sheet: 'aim', cells: [1, 2, 5] },
    'retreating-shot': { sheet: 'attack', cells: [0, 1, 2] },
    'close-check': { sheet: 'attack', cells: [5, 3, 5] },
    'claim-jab': { sheet: 'attack', cells: [5, 3, 5] },
    'bootline-kick': { sheet: 'attack', cells: [5, 3, 5] },
    'sidearm-throw': { sheet: 'attack', cells: [4, 4, 5] },
  },
  saboteur: {
    'tool-jab': { sheet: 'attack', cells: [0, 1, 1] },
    'panel-kick': { sheet: 'attack', cells: [2, 2, 3] },
    'covering-shove': { sheet: 'attack', cells: [4, 4, 5] },
    'breach-access': { sheet: 'breach', cells: [0, 0, 0] },
    'breach-tamper': { sheet: 'breach', cells: [1, 1, 1] },
    'breach-commit': { sheet: 'breach', cells: [2, 2, 5] },
    'exit-route': { sheet: 'breach', cells: [4, 4, 4] },
  },
  rider: {
    'claim-jab': { sheet: 'on-foot', cells: [0, 2, 0] },
    'bootline-kick': { sheet: 'on-foot', cells: [0, 3, 0] },
    'taxing-low-kick': { sheet: 'on-foot', cells: [0, 3, 0] },
  },
  enforcer2: {
    'iron-knuckle': { sheet: 'attack-a', cells: [0, 1, 5] },
    'rivet-elbow': { sheet: 'attack-a', cells: [2, 2, 5] },
    'anvil-heel': { sheet: 'attack-a', cells: [3, 4, 5] },
    'blackline-advance': { sheet: 'attack-b', cells: [0, 2, 1] },
    'anvil-sweep': { sheet: 'attack-b', cells: [3, 4, 5] },
    'iron-measure': { sheet: 'stance', cells: [0, 2, 1] },
  },
  signalman: {
    'baton-check': { sheet: 'attack', cells: [0, 1, 3] },
    'command-kick': { sheet: 'attack', cells: [2, 2, 3] },
    'low-marker': { sheet: 'attack', cells: [4, 4, 5] },
    'rearward-order': { sheet: 'exit', cells: [0, 0, 0] },
    'crossfang-call': { sheet: 'calls', cells: [3, 0, 0] },
    'guard-the-claim': { sheet: 'calls', cells: [3, 1, 1] },
    'replace-the-line': { sheet: 'calls', cells: [3, 2, 2] },
    'signal-break': { sheet: 'calls', cells: [4, 5, 5] },
  },
  marek: {
    'jackal-burst': { sheet: 'armed-a', cells: [0, 1, 2] },
    'sweeping-claim': { sheet: 'armed-a', cells: [3, 4, 5] },
    'stock-check': { sheet: 'armed-b', cells: [0, 1, 1] },
    'cover-shift': { sheet: 'armed-b', cells: [2, 3, 3] },
    'command-pressure': { sheet: 'armed-b', cells: [4, 5, 5] },
    'predator-elbow': { sheet: 'unbound-a', cells: [0, 1, 5] },
    'riding-boot': { sheet: 'unbound-a', cells: [3, 3, 5] },
    'claimants-advance': { sheet: 'unbound-b', cells: [2, 3, 5] },
    'road-cutter-sweep': { sheet: 'unbound-b', cells: [4, 4, 5] },
    'spoilsmans-grip': { sheet: 'unbound-c', cells: [0, 1, 2] },
    'carrion-descent': { sheet: 'unbound-c', cells: [3, 3, 5] },
    'carrion-boot': { sheet: 'unbound-c', cells: [4, 4, 5] },
    'jackals-measure': { sheet: 'unbound-b', cells: [0, 1, 5] },
    'scorched-claim': { sheet: 'scorched', cells: [1, 2, 3] },
  },
  // --- M27 Stage 3 roles (variants use their base kit's art) ---
  ambusher: {
    'club-swing': { sheet: 'attack', cells: [0, 1, 1] },
    'low-lunge': { sheet: 'attack', cells: [0, 2, 2] },
    'flank-dash': { sheet: 'attack', cells: [3, 3, 1] },
    'ledge-drop': { sheet: 'attack', cells: [4, 4, 1] },
    'dodge-back': { sheet: 'attack', cells: [5, 5, 5] },
  },
  bruiser: {
    'hammer-fist': { sheet: 'attack', cells: [0, 1, 1] },
    'quarry-charge': { sheet: 'attack', cells: [2, 2, 5] },
    'bruiser-shove': { sheet: 'attack', cells: [3, 3, 3] },
    'boulder-heave': { sheet: 'attack', cells: [4, 4, 5] },
  },
  trapper: {
    'rope-throw': { sheet: 'rope', cells: [0, 1, 3] },
    'rope-pull': { sheet: 'rope', cells: [3, 2, 2] },
    'rope-lash': { sheet: 'rope', cells: [0, 1, 5] },
    backstep: { sheet: 'idle-walk', cells: [3, 3, 3] },
  },
  stalker: {
    'dip-strike': { sheet: 'feint', cells: [0, 1, 3] },
    'twin-staves': { sheet: 'feint', cells: [2, 3, 3] },
    'spin-stave': { sheet: 'feint', cells: [4, 4, 3] },
    'roll-evade': { sheet: 'feint', cells: [5, 5, 5] },
  },
  captain: {
    'cane-thrust': { sheet: 'attack', cells: [5, 0, 0] },
    'cane-swing': { sheet: 'attack', cells: [1, 2, 2] },
    'flank-order': { sheet: 'idle-walk', cells: [1, 4, 5] },
    'signal-break': { sheet: 'attack', cells: [4, 4, 4] },
  },
  rider3: {
    'baton-strike': { sheet: 'foot', cells: [0, 1, 1] },
    'baton-sweep': { sheet: 'foot', cells: [0, 1, 1] },
  },
  garran: {
    'hookstaff-sweep': { sheet: 'hook-a', cells: [0, 1, 1] },
    'hookstaff-thrust': { sheet: 'hook-a', cells: [2, 2, 3] },
    'hookstaff-pull': { sheet: 'hook-b', cells: [0, 1, 1] },
    'hookstaff-low': { sheet: 'hook-b', cells: [4, 2, 2] },
    'hookstaff-descent': { sheet: 'hook-a', cells: [4, 5, 5] },
    'hookstaff-throw': { sheet: 'hook-b', cells: [5, 5, 5] },
    'collar-tie': { sheet: 'clinch', cells: [0, 1, 1] },
    'shoulder-cast': { sheet: 'clinch', cells: [2, 3, 3] },
    'ridge-trip': { sheet: 'clinch', cells: [0, 4, 4] },
    'body-hook': { sheet: 'ground', cells: [0, 1, 1] },
    'palm-shove': { sheet: 'ground', cells: [2, 2, 2] },
    'shoulder-rush': { sheet: 'ground', cells: [5, 5, 5] },
    'knee-drop': { sheet: 'ground', cells: [3, 3, 4] },
    'ridge-parry': { sheet: 'defense', cells: [1, 2, 2] },
    'winch-crank': { sheet: 'winch', cells: [0, 0, 0] },
  },
  // --- M30 Storm over Qinglan roles (variants use their base kit's art) ---
  brawler: {
    'cudgel-overhead': { sheet: 'attack', cells: [0, 1, 1] },
    'cudgel-side': { sheet: 'attack', cells: [0, 2, 2] },
    'rain-shove': { sheet: 'attack', cells: [3, 5, 5] },
    'shin-kick': { sheet: 'attack', cells: [3, 4, 4] },
  },
  snatcher: {
    'palm-shove': { sheet: 'carry', cells: [0, 5, 5] },
    'slide-in': { sheet: 'idle-run', cells: [2, 4, 4] },
    'side-dodge': { sheet: 'idle-run', cells: [5, 5, 5] },
  },
  hooklooter: {
    'hook-reach': { sheet: 'attack', cells: [0, 1, 2] },
    'hook-swing': { sheet: 'attack', cells: [0, 3, 3] },
    'hook-backstep': { sheet: 'attack', cells: [5, 5, 5] },
  },
  breaker: {
    'maul-swing': { sheet: 'attack', cells: [3, 4, 4] },
    'maul-drop': { sheet: 'attack', cells: [0, 1, 2] },
    'maul-charge': { sheet: 'attack', cells: [5, 5, 5] },
  },
  rainfeinter: {
    'late-batons': { sheet: 'feint', cells: [1, 2, 2] },
    'rain-sweep': { sheet: 'feint', cells: [0, 4, 4] },
    'spin-away': { sheet: 'feint', cells: [3, 3, 5] },
  },
  caller: {
    'stick-jab': { sheet: 'whistle', cells: [3, 3, 5] },
    'stick-swing': { sheet: 'whistle', cells: [4, 4, 5] },
    'whistle-call': { sheet: 'whistle', cells: [0, 1, 1] },
    'signal-break': { sheet: 'whistle', cells: [2, 2, 2] },
  },
  mara: {
    'marahook-sweep': { sheet: 'hook-a', cells: [0, 1, 1] },
    'marahook-thrust': { sheet: 'hook-a', cells: [4, 2, 2] },
    'marahook-pull': { sheet: 'hook-b', cells: [0, 1, 1] },
    'marahook-low': { sheet: 'hook-a', cells: [0, 3, 3] },
    'marahook-descent': { sheet: 'hook-a', cells: [5, 5, 5] },
    'marahook-throw': { sheet: 'hook-b', cells: [3, 4, 5] },
    'clinch-entry': { sheet: 'clinch', cells: [0, 1, 1] },
    'hip-throw': { sheet: 'clinch', cells: [1, 2, 3] },
    'collar-tie-in': { sheet: 'clinch', cells: [0, 4, 5] },
    'handle-jab': { sheet: 'strikes', cells: [0, 0, 0] },
    'rising-handle': { sheet: 'strikes', cells: [1, 1, 1] },
    'cover-vault': { sheet: 'strikes', cells: [4, 5, 5] },
    'elbow-drop': { sheet: 'strikes', cells: [2, 2, 2] },
    'handle-counter': { sheet: 'strikes', cells: [3, 3, 3] },
    'crew-signal': { sheet: 'idle-walk', cells: [5, 5, 5] },
    'winch-crank': { sheet: 'brake', cells: [0, 1, 2] },
  },
  commander: {
    'palm-strike': { sheet: 'attack-a', cells: [0, 1, 5] },
    roundhouse: { sheet: 'attack-a', cells: [0, 2, 5] },
    'spin-back-kick': { sheet: 'attack-a', cells: [3, 4, 5] },
    // 2026-11-18: the leap plays through the sheet (the tell, the crouch, the take-off, the
    // knee in the air, the landing, back up). Before, the crouch cell held the whole
    // startup and the landing crouch the whole recovery, so he looked smaller whenever he
    // jumped, and the airborne knee showed for only six frames.
    'flying-knee': { sheet: 'attack-b', cells: [[0, 1, 2], 3, [4, 5]] },
    'double-palm': { sheet: 'attack-c', cells: [0, 0, 5] },
    'rising-knee': { sheet: 'attack-c', cells: [1, 1, 5] },
    'axe-kick': { sheet: 'attack-c', cells: [4, 4, 5] },
    'wheel-throw': { sheet: 'attack-c', cells: [2, 3, 5] },
    'winch-crank': { sheet: 'attack-c', cells: [2, 2, 2] },
    'sluice-parry': { sheet: 'attack-a', cells: [0, 0, 5] },
  },
  // --- M31a Stage 4 road crew, rivals and Kael (variants use their base kit's art) ---
  blocker: {
    'forearm-sweep': { sheet: 'attack', cells: [0, 1, 1] },
    'lane-shove': { sheet: 'attack', cells: [3, 2, 2] },
    'shoulder-charge': { sheet: 'attack', cells: [3, 3, 5] },
    'hammer-fist': { sheet: 'attack', cells: [5, 4, 5] },
  },
  interceptor: {
    'baton-check': { sheet: 'attack', cells: [0, 0, 5] },
    'backhand-return': { sheet: 'attack', cells: [0, 1, 5] },
    'baton-low': { sheet: 'attack', cells: [2, 2, 5] },
    'hop-thrust': { sheet: 'idle', cells: [3, 3, 5] },
    'baton-counter': { sheet: 'attack', cells: [4, 4, 5] },
  },
  pursuer: {
    'foot-jab': { sheet: 'foot', cells: [0, 2, 5] },
    'foot-cross': { sheet: 'foot', cells: [0, 3, 5] },
    'front-kick': { sheet: 'foot', cells: [1, 4, 5] },
  },
  restrainer: {
    'strap-throw': { sheet: 'strap', cells: [0, 1, 5] },
    'wrist-wrap': { sheet: 'strap', cells: [2, 3, 3] },
    'strap-lash': { sheet: 'strap', cells: [0, 1, 5] },
    'coil-back': { sheet: 'strap', cells: [5, 5, 5] },
  },
  cbreaker: {
    'iron-overhead': { sheet: 'attack', cells: [0, 0, 5] },
    'iron-swing': { sheet: 'attack', cells: [0, 1, 5] },
    'iron-low': { sheet: 'attack', cells: [1, 1, 5] },
  },
  grappler: {
    'kick-catch': { sheet: 'counter', cells: [0, 1, 5] },
    'arm-drag': { sheet: 'counter', cells: [2, 2, 5] },
    'waist-lift': { sheet: 'counter', cells: [3, 3, 5] },
    'palm-check': { sheet: 'idle', cells: [1, 5, 5] },
    'arm-control': { sheet: 'counter', cells: [4, 4, 5] },
  },
  soren: {
    'chasse-kick': { sheet: 'kicks', cells: [5, 0, 5] },
    'fouette-kick': { sheet: 'kicks', cells: [5, 1, 5] },
    'revers-low': { sheet: 'kicks', cells: [5, 2, 5] },
    'spin-back-kick': { sheet: 'kicks', cells: [3, 4, 5] },
    'long-backstep': { sheet: 'evade', cells: [0, 0, 1] },
  },
  chenyue: {
    'hip-throw': { sheet: 'throws', cells: [0, 1, 2] },
    'arm-wrap': { sheet: 'restrain', cells: [0, 1, 4] },
    'foot-sweep': { sheet: 'throws', cells: [5, 3, 5] },
    redirect: { sheet: 'throws', cells: [4, 4, 5] },
    'grip-pull': { sheet: 'throws', cells: [5, 0, 5] },
  },
  kael: {
    'kael-jab': { sheet: 'pursuit-a', cells: [0, 0, 0] },
    'kael-cross': { sheet: 'pursuit-a', cells: [0, 1, 1] },
    'body-hook': { sheet: 'pursuit-a', cells: [0, 2, 2] },
    'kael-uppercut': { sheet: 'pursuit-a', cells: [2, 3, 3] },
    'low-kick': { sheet: 'pursuit-b', cells: [1, 1, 1] },
    teep: { sheet: 'pursuit-b', cells: [2, 2, 2] },
    'jumping-knee': { sheet: 'pursuit-b', cells: [[2, 3], 3, 5] },
    'lane-cut': { sheet: 'pursuit-a', cells: [5, 5, 4] },
    'catch-and-hook': { sheet: 'pursuit-b', cells: [0, 0, 0] },
    'double-leg': { sheet: 'chain-a', cells: [0, 0, 5] },
    'clinch-knees': { sheet: 'chain-a', cells: [1, 1, 1] },
    'body-lock-trip': { sheet: 'chain-a', cells: [2, 4, 4] },
    'kael-hip-throw': { sheet: 'chain-b', cells: [0, 1, 4] },
    'joint-control': { sheet: 'chain-b', cells: [5, 5, 4] },
    'ground-control': { sheet: 'chain-b', cells: [2, 3, 4] },
  },
  // --- M32a Stage 5 raiders and Rovan Kest (codex_prompts_stage5.md #015-#022, #169-#207) ---
  // ATTACK: 0 cudgel raised, 1 overhead, 2 side swing, 3 sidestep, 4 low poke, 5 ready.
  merchant: {
    'cudgel-overhead': { sheet: 'attack', cells: [0, 1, 5] },
    'cudgel-side': { sheet: 'attack', cells: [0, 2, 5] },
    'merchant-low-poke': { sheet: 'attack', cells: [3, 4, 5] },
  },
  // ATTACK: 0 jab, 1 low kick, 2 shove, 3 dodge back, 4 lunging grab, 5 ready.
  torch: {
    'torch-jab': { sheet: 'attack', cells: [5, 0, 5] },
    'torch-low-kick': { sheet: 'attack', cells: [5, 1, 5] },
    'torch-shove': { sheet: 'attack', cells: [4, 2, 5] },
  },
  // ATTACK: 0 pole raised, 1 wide sweep, 2 thrust, 3 shield bash, 4 slow turn, 5 ready.
  guard: {
    'guard-sweep': { sheet: 'attack', cells: [0, 1, 5] },
    'guard-thrust': { sheet: 'attack', cells: [0, 2, 5] },
    'shield-bash': { sheet: 'attack', cells: [5, 3, 5] },
  },
  // FEINT: 0 shoulder fake, 1 step-in fake, 2 angled cut, 3 low pole sweep, 4 switching
  // weapons, 5 guard.
  veteran: {
    'angled-cut': { sheet: 'feint', cells: [0, 2, 5] },
    'step-in-strike': { sheet: 'feint', cells: [1, 2, 5] },
    'veteran-low-sweep': { sheet: 'feint', cells: [4, 3, 5] },
  },
  // ATTACK: 0 staff raised, 1 downward strike, 2 thrust, 3 low sweep, 4 pointing the staff
  // (formation), 5 ready; IDLE 2 and 3: the whistle and the raised fist (the warned signal).
  fieldcaptain: {
    'staff-strike': { sheet: 'attack', cells: [0, 1, 5] },
    'staff-thrust': { sheet: 'attack', cells: [0, 2, 5] },
    'staff-low-sweep': { sheet: 'attack', cells: [0, 3, 5] },
    'formation-signal': { sheet: 'idle', cells: [2, 3, 4] },
  },
  // On foot (FOOT: 0 idle, 1 jab, 2 sweep, 3 overhead, 4 dodge, 5 ready).
  raidrider: {
    'rider-pole-jab': { sheet: 'foot', cells: [0, 1, 5] },
    'rider-pole-sweep': { sheet: 'foot', cells: [0, 2, 5] },
    'rider-overhead': { sheet: 'foot', cells: [0, 3, 5] },
  },
  // POLE: 0 low sweep, 1 butt jab, 2 lifting a crate, 3 throwing it, 4 command, 5 stepping
  // back; SABER: 0 raised, 1 lane cut, 2 backhand, 3 clash, 4 thrust feint, 5 recovering;
  // LASTSTAND-A: 0 jab, 1 hook, 2 elbow, 3 leg trip, 4 shoulder shove, 5 rough guard;
  // LASTSTAND-B: 0 clinch, 1 escape, 2 turning to run, 3 exact block, 4 counter, 5 breaker.
  rovan: {
    'rovanpole-sweep': { sheet: 'pole', cells: [5, 0, 5] },
    'rovanpole-jab': { sheet: 'pole', cells: [5, 1, 5] },
    'rovanpole-throw': { sheet: 'pole', cells: [2, 3, 3] },
    'rovansaber-lane-cut': { sheet: 'saber', cells: [0, 1, 5] },
    'rovansaber-backhand': { sheet: 'saber', cells: [1, 2, 5] },
    'rovansaber-thrust': { sheet: 'saber', cells: [4, 4, 5] },
    'rovansaber-throw': { sheet: 'saber', cells: [0, 0, 5] },
    'rough-jab': { sheet: 'laststand-a', cells: [5, 0, 5] },
    'short-hook': { sheet: 'laststand-a', cells: [5, 1, 5] },
    'road-elbow': { sheet: 'laststand-a', cells: [5, 2, 5] },
    'leg-trip': { sheet: 'laststand-a', cells: [5, 3, 5] },
    'shoulder-shove': { sheet: 'laststand-a', cells: [5, 4, 5] },
    'rough-clinch': { sheet: 'laststand-b', cells: [0, 0, 1] },
    'road-counter': { sheet: 'laststand-b', cells: [3, 4, 4] },
    'winch-crank': { sheet: 'pole', cells: [2, 2, 2] },
  },
  // M33a Reedwater band (codex_prompts_no_escape_at_reedwater.md #139-#167). ATTACK: 0 shield
  // up, 1 baton crack, 2 shield shove, 3 shield bash, 4 low swing, 5 shield up.
  tollenforcer: {
    'toll-crack': { sheet: 'attack', cells: [0, 1, 5] },
    'shield-shove': { sheet: 'attack', cells: [0, 2, 5] },
    'shield-bash': { sheet: 'attack', cells: [0, 3, 5] },
    'toll-low': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // ATTACK: 0 bouncing, 1 slap, 2 front kick, 3 duck, 4 side-step, 5 bouncing; SIGNAL:
  // 0 radio raised (warning), 1 reaching, 2 pulling down (commit), 3 whistle, 4 knocked back.
  signalrunner: {
    'runner-slap': { sheet: 'attack', cells: [0, 1, 5] },
    'runner-kick': { sheet: 'attack', cells: [0, 2, 5] },
    'relay-signal': { sheet: 'signal', cells: [0, 2, 5] },
  },
  // ATTACK: 0 planted, 1 hook pull, 2 rope lash, 3 shoulder ram, 4 overhead hook, 5 planted;
  // WINCH: 0 gripping (warning), 1 heaving, 2 commit, 3 hauling a rope, 4 knocked loose.
  cargoctl: {
    'cargo-hook-pull': { sheet: 'attack', cells: [0, 1, 5] },
    'rope-lash': { sheet: 'attack', cells: [0, 2, 5] },
    'cargo-ram': { sheet: 'attack', cells: [0, 3, 5] },
    'overhead-hook': { sheet: 'attack', cells: [0, 4, 5] },
    'winch-heave': { sheet: 'winch', cells: [0, [1, 2], 5] },
  },
  // ATTACK: 0 guard, 1 baton swing, 2 backhand, 3 shoulder barge, 4 low kick, 5 guard.
  bikeint: {
    'int-swing': { sheet: 'attack', cells: [0, 1, 5] },
    'int-backhand': { sheet: 'attack', cells: [0, 2, 5] },
    'int-barge': { sheet: 'attack', cells: [0, 3, 5] },
    'int-low-kick': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // ATTACK: 0 loose, 1 false start (the feint, held), 2 delayed swing, 3 depth step,
  // 4 counter jab, 5 loose.
  ferryfeint: {
    'delayed-swing': { sheet: 'attack', cells: [1, 2, 5] },
    'feint-jab': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // ATTACK: 0 planted, 1 palm shove, 2 hook punch, 3 trip, 4 push kick, 5 planted; BARRIER:
  // 0 panel off the back (warning), 1 unfolding, 2 set down, 3 the formation order.
  lockcpt: {
    'palm-shove': { sheet: 'attack', cells: [0, 1, 5] },
    'hook-punch': { sheet: 'attack', cells: [0, 2, 5] },
    'captain-trip': { sheet: 'attack', cells: [0, 3, 5] },
    'push-kick': { sheet: 'attack', cells: [0, 4, 5] },
    'lockdown-order': { sheet: 'barrier', cells: [0, [2, 3], 5] },
  },
  // Lieutenants. Ivo Strand: ATTACK 0 guard, 1 jab, 2 slap, 3 low kick, 4 side-step,
  // 5 guard; RELAY 0 running up, 1 lever and radio (warning), 2 commit, 3 interrupted.
  relaylt: {
    'ivo-jab': { sheet: 'attack', cells: [0, 1, 5] },
    'ivo-slap': { sheet: 'attack', cells: [0, 2, 5] },
    'ivo-low-kick': { sheet: 'attack', cells: [0, 3, 5] },
    'relay-commit': { sheet: 'relay', cells: [1, 2, 5] },
  },
  // Hu Dagang: ATTACK 0 planted, 1 wide crank swing, 2 shoulder barge, 3 bear hug,
  // 4 overhead, 5 planted; WINCH 0 fitting the crank, 1 heaving (warning), 2 commit.
  winchlt: {
    'crank-swing': { sheet: 'attack', cells: [0, 1, 5] },
    'hu-barge': { sheet: 'attack', cells: [0, 2, 5] },
    'crank-overhead': { sheet: 'attack', cells: [0, 4, 5] },
    'winch-commit': { sheet: 'winch', cells: [1, 2, 5] },
  },
  // Nadia Sorel on foot: ATTACK 0 guard, 1 swing, 2 backhand, 3 low kick, 4 shoulder check.
  bikecpt: {
    'nadia-swing': { sheet: 'attack', cells: [0, 1, 5] },
    'nadia-backhand': { sheet: 'attack', cells: [0, 2, 5] },
    'nadia-low-kick': { sheet: 'attack', cells: [0, 3, 5] },
    'nadia-check': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // Cassian Rook. ATTACK-A: 0 guard, 1 check, 2 crack, 3 guard drive, 4 backhand, 5 guard;
  // ATTACK-B: 0 counter stance, 1 shoulder check, 2 elbow, 3 drop low, 4 low sweep, 5 failed
  // counter; CLINCH: 0 grab, 1 clinch, 2 trip; RUN (the deck entry); LASTGATE: 0 braced,
  // 1 dragging, 2 anticipation, 3 commit (the emergency gate).
  cassian: {
    'cassian-check': { sheet: 'attack-a', cells: [0, 1, 5] },
    'cassian-crack': { sheet: 'attack-a', cells: [0, 2, 5] },
    'guard-drive': { sheet: 'attack-a', cells: [0, 3, 5] },
    'cassian-backhand': { sheet: 'attack-a', cells: [0, 4, 5] },
    'body-counter': { sheet: 'attack-b', cells: [0, [1, 2], 5] },
    'toll-sweep': { sheet: 'attack-b', cells: [3, 4, 4] },
    'toll-clinch': { sheet: 'clinch', cells: [0, 1, 2] },
    'cassian-counter': { sheet: 'attack-b', cells: [0, 2, 5] },
    'deck-entry': { sheet: 'run', cells: [0, [1, 2, 3], 4] },
    'winch-crank': { sheet: 'lastgate', cells: [[0, 1], 2, 3] },
    'tollbaton-flick': { sheet: 'attack-a', cells: [0, 2, 5] },
    'tollbaton-check': { sheet: 'attack-a', cells: [0, 1, 5] },
    'tollbaton-jab': { sheet: 'attack-a', cells: [0, 3, 5] },
    'tollbaton-low': { sheet: 'attack-b', cells: [3, 4, 4] },
    'tollbaton-air': { sheet: 'attack-a', cells: [0, 2, 5] },
    'tollbaton-ground': { sheet: 'attack-a', cells: [0, 2, 5] },
    'tollbaton-throw': { sheet: 'attack-a', cells: [0, 4, 5] },
  },
  // M34c *The Medicine Road* road gang. Roadblock Builder ATTACK: 0 tell, 1 overhead, 2 hip
  // swing, 3 two-handed push, 4 low sweep, 5 recover (BUILD: the barrier channel).
  roadbuilder: {
    'mallet-overhead': { sheet: 'attack', cells: [0, 1, 5] },
    'mallet-swing': { sheet: 'attack', cells: [0, 2, 5] },
    'slat-shove': { sheet: 'attack', cells: [0, 3, 5] },
    'mallet-low': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // Bike Harrier on foot: 0 tell, 1 jab, 2 swing, 3 front kick, 4 hop back, 5 guard.
  harrier: {
    'harrier-jab': { sheet: 'attack', cells: [0, 1, 5] },
    'harrier-swing': { sheet: 'attack', cells: [0, 2, 5] },
    'harrier-kick': { sheet: 'attack', cells: [0, 3, 5] },
    'harrier-hop': { sheet: 'attack', cells: [4, 4, 5] },
  },
  // Cargo Snatcher: 0 tell, 1 palm shove, 2 kick, 3 shoulder, 4 slide, 5 guard (SNATCH: the
  // lift channel).
  casesnatch: {
    'snatch-palm': { sheet: 'attack', cells: [0, 1, 5] },
    'snatch-kick': { sheet: 'attack', cells: [0, 2, 5] },
    'snatch-shoulder': { sheet: 'attack', cells: [0, 3, 5] },
  },
  // Ridge Lookout: 0 tell, 1 swat, 2 shove, 3 front kick, 4 back off, 5 ready; SLING 0 load,
  // 1 whirl (the aim), 2 release, 3 lower.
  ridgelook: {
    'ridge-sling': { sheet: 'sling', cells: [[0, 1, 1], 2, 3] },
    'ridge-swat': { sheet: 'attack', cells: [0, 1, 5] },
    'ridge-shove': { sheet: 'attack', cells: [0, 2, 5] },
    'ridge-kick': { sheet: 'attack', cells: [0, 3, 5] },
    'ridge-backoff': { sheet: 'attack', cells: [4, 4, 5] },
  },
  // Tow-Chain Enforcer: 0 tell, 1 hip loop, 2 shoulder charge, 3 shove, 4 low sweep, 5 stand
  // (CHAIN: the haul channel).
  towchain: {
    'chain-loop': { sheet: 'attack', cells: [0, 1, 5] },
    'chain-charge': { sheet: 'attack', cells: [0, 2, 5] },
    'chain-shove': { sheet: 'attack', cells: [0, 3, 5] },
    'chain-low': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // Road-Gang Dispatcher: 0 tell, 1 jab, 2 cross, 3 push, 4 low kick, 5 ready; SIGNAL 0 whistle
  // and raised arm (the warning), 1 blow and point, 3 sweeping arm, 4 off balance, 5 recover.
  gangdisp: {
    'disp-jab': { sheet: 'attack', cells: [0, 1, 5] },
    'disp-cross': { sheet: 'attack', cells: [0, 2, 5] },
    'disp-push': { sheet: 'attack', cells: [0, 3, 5] },
    'disp-low-kick': { sheet: 'attack', cells: [0, 4, 5] },
    'whistle-order': { sheet: 'signal', cells: [0, 1, 3] },
    'signal-break': { sheet: 'signal', cells: [4, 4, 5] },
  },
  // M36c Stage 6 roles (codex_prompts_stage6.md #098–#136; one pose per action, no tell cell).
  // Striker ATTACK: 0 jab, 1 cross, 2 low kick, 3 lunging hook, 4 hip throw, 5 Combo Breaker.
  striker: {
    'striker-jab': { sheet: 'attack', cells: [0, 0, 0] },
    'striker-cross': { sheet: 'attack', cells: [0, 1, 1] },
    'striker-low-kick': { sheet: 'attack', cells: [2, 2, 2] },
    'striker-lunge': { sheet: 'attack', cells: [3, 3, 3] },
    'striker-throw': { sheet: 'attack', cells: [4, 4, 4] },
  },
  // Retrieval Shield ATTACK: 0 shield push, 1 edge check, 2 rod over, 3 whole-shield shove,
  // 4 low rod, 5 recover.
  retshield: {
    'shield-push': { sheet: 'attack', cells: [0, 0, 5] },
    'shield-check': { sheet: 'attack', cells: [0, 1, 5] },
    'rod-over': { sheet: 'attack', cells: [0, 2, 5] },
    'shield-shove': { sheet: 'attack', cells: [3, 3, 5] },
    'rod-low': { sheet: 'attack', cells: [0, 4, 5] },
  },
  // Hijack Technician ATTACK: 0 tool jab, 1 shove, 2 side-step, 3 low kick, 4 duck, 5 recover.
  hijacktech: {
    'tool-jab': { sheet: 'attack', cells: [5, 0, 5] },
    'evasive-shove': { sheet: 'attack', cells: [5, 1, 5] },
    'tech-low-kick': { sheet: 'attack', cells: [5, 3, 5] },
    'tech-sidestep': { sheet: 'attack', cells: [2, 2, 5] },
  },
  // Gunner AUTO: 0 grip (the warned aim), 1 recoil, 2 reposition, 3 Cargo Breach kneel, 4
  // interrupted, 5 empty; ATTACK (revolver): 0 draw, 1 aim, 2 shot, 3 recover, 4 empty, 5 toss;
  // MELEE: 0 push, 1 sweep, 2 shove, 3 throw, 4 guard, 5 punch.
  gunner: {
    'gunner-burst': { sheet: 'auto', cells: [0, 1, 2] },
    'gunner-stock': { sheet: 'melee', cells: [4, 0, 4] },
    'gunner-sweep': { sheet: 'melee', cells: [4, 1, 4] },
    'gunner-punch': { sheet: 'melee', cells: [4, 5, 4] },
    'gunner-shove': { sheet: 'melee', cells: [4, 2, 4] },
    'auto-throw': { sheet: 'melee', cells: [3, 3, 3] },
    'revgunner-shot': { sheet: 'attack', cells: [[0, 1], 2, 3] },
    'revgunner-punch': { sheet: 'melee', cells: [4, 5, 4] },
    'revgunner-shove': { sheet: 'melee', cells: [4, 2, 4] },
    'sidearm-throw': { sheet: 'attack', cells: [5, 5, 5] },
  },
  // Recovery Specialist ATTACK: 0 poke, 1 low sweep, 2 overhead tap, 3 hook pull, 4 block, 5
  // recover.
  recspec: {
    'pole-poke': { sheet: 'attack', cells: [5, 0, 5] },
    'pole-sweep': { sheet: 'attack', cells: [5, 1, 5] },
    'pole-tap': { sheet: 'attack', cells: [5, 2, 5] },
  },
  // Systems Breacher ATTACK: 0 palm, 1 step palm, 2 low kick, 3 step back, 4 knee, 5 recover.
  breacher: {
    'breacher-palm': { sheet: 'attack', cells: [5, 0, 5] },
    'breacher-step-palm': { sheet: 'attack', cells: [5, 1, 5] },
    'breacher-low-kick': { sheet: 'attack', cells: [5, 2, 5] },
    'breacher-knee': { sheet: 'attack', cells: [5, 4, 5] },
  },
  // The courier on foot ATTACK: 0 shove, 1 low kick, 2 duck, 3 hook, 4 backing off, 5 recover.
  courier: {
    'courier-shove': { sheet: 'attack', cells: [5, 0, 5] },
    'courier-low-kick': { sheet: 'attack', cells: [5, 1, 5] },
    'courier-hook': { sheet: 'attack', cells: [5, 3, 5] },
    'courier-duck': { sheet: 'attack', cells: [2, 2, 5] },
  },
  // Luo Jian. BATON-A: 0 tell, 1 downward check, 2 horizontal swing, 3 low sweep, 4 thrust,
  // 5 guard; BATON-B: 0 hop, 1 airborne overhead, 2 landing crouch, 3 downward jab, 4 hook
  // pull, 5 guard; FISTS-A: 0 guard, 1 jab, 2 right hook, 3 shoulder check, 4 uppercut,
  // 5 guard; FISTS-B: 0 low kick, 1 push kick, 2 clinch, 3 hip throw, 4 foot trip, 5 guard.
  luojian: {
    'luo-check': { sheet: 'fists-a', cells: [0, 3, 5] },
    'luo-jab': { sheet: 'fists-a', cells: [0, 1, 5] },
    'luo-hook': { sheet: 'fists-a', cells: [0, 2, 5] },
    'luo-uppercut': { sheet: 'fists-a', cells: [0, 4, 5] },
    'luo-low-kick': { sheet: 'fists-b', cells: [5, 0, 5] },
    'luo-push-kick': { sheet: 'fists-b', cells: [5, 1, 5] },
    'luo-throw': { sheet: 'fists-b', cells: [2, 3, 5] },
    'luo-counter': { sheet: 'fists-a', cells: [0, 2, 5] },
    'baton-drop': { sheet: 'baton-b', cells: [0, 1, 2] },
    'baton-pin': { sheet: 'baton-b', cells: [5, 3, 5] },
    'baton-hook-turn': { sheet: 'baton-b', cells: [5, 4, 5] },
    'luobaton-check': { sheet: 'baton-a', cells: [0, 1, 5] },
    'luobaton-swing': { sheet: 'baton-a', cells: [0, 2, 5] },
    'luobaton-thrust': { sheet: 'baton-a', cells: [0, 4, 5] },
    'luobaton-low': { sheet: 'baton-a', cells: [0, 3, 5] },
    'luobaton-air': { sheet: 'baton-b', cells: [0, 1, 2] },
    'luobaton-ground': { sheet: 'baton-b', cells: [5, 3, 5] },
    'luobaton-throw': { sheet: 'baton-a', cells: [0, 4, 5] },
  },
  // M36d Hollis Brandt. SHIELD-A: 0 push, 1 edge check, 2 rod jab, 3 two-strike string, 4 push
  // wind-up, 5 recover; SHIELD-B: 0 joint throw, 1 warned low sweep, 2 jump, 3 landing,
  // 4 ground restraint, 5 rise; BATON-A: 0 fast jab, 1 backhand, 2 hip throw, 3 aerial
  // interception, 4 disarm counter, 5 recovery; RECOVER: 0 crouch for the firearm, 1 revolver
  // aim, 2 automatic aim, 3 the empty firearm tossed, 4 arming the grenade, 5 the throw;
  // LINE: 0 earpiece out, 1 wrist control, 2 low rod swipe, 3 low kick, 4 counter throw,
  // 5 grounded roll; EXTRACT 1 the channel at the gate.
  brandt: {
    'brandt-shield-push': { sheet: 'shield-a', cells: [4, 0, 5] },
    'brandt-edge-check': { sheet: 'shield-a', cells: [5, 1, 5] },
    'brandt-rod-jab': { sheet: 'shield-a', cells: [5, 2, 5] },
    'brandt-rod-string': { sheet: 'shield-a', cells: [2, 3, 5] },
    'brandt-joint-throw': { sheet: 'shield-b', cells: [0, 0, 5] },
    'brandt-low-sweep': { sheet: 'shield-b', cells: [1, 1, 5] },
    'brandt-jump-strike': { sheet: 'shield-b', cells: [2, 2, 3] },
    'brandt-ground-restraint': { sheet: 'shield-b', cells: [4, 4, 5] },
    'brandt-fast-jab': { sheet: 'baton-a', cells: [5, 0, 5] },
    'brandt-backhand': { sheet: 'baton-a', cells: [5, 1, 5] },
    'brandt-hip-throw': { sheet: 'baton-a', cells: [2, 2, 5] },
    'brandt-air-intercept': { sheet: 'baton-a', cells: [3, 3, 5] },
    'brandt-disarm': { sheet: 'baton-a', cells: [4, 4, 5] },
    'brandt-revolver-shot': { sheet: 'recover', cells: [1, 1, 1] },
    'brandt-auto-burst': { sheet: 'recover', cells: [2, 2, 2] },
    'brandt-grenade': { sheet: 'recover', cells: [4, 5, 5] },
    'brandt-recover': { sheet: 'recover', cells: [0, 0, 0] },
    'brandt-wrist-control': { sheet: 'line', cells: [1, 1, 1] },
    'brandt-low-swipe': { sheet: 'line', cells: [2, 2, 2] },
    'brandt-low-kick': { sheet: 'line', cells: [3, 3, 3] },
    'brandt-air-approach': { sheet: 'baton-a', cells: [3, 3, 5] },
    'brandt-counter-throw': { sheet: 'line', cells: [4, 4, 4] },
    'brandt-extract': { sheet: 'extract', cells: [1, 1, 1] },
  },
  // M37c (Guo 2026-12-24): each strike shows from the middle of its startup to the middle of
  // its recovery; a four-frame active cell alone flashed by as if nothing happened.
  // M37c salvage ring (ATTACK sheets, one per role; cell 5 the ready stance or the beckon).
  // Brawler: 0 forearm, 1 shoulder charge, 2 grab, 3 lifting throw, 4 stamp, 5 beckon.
  salvbrawler: {
    'salvbrawler-forearm': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'salvbrawler-charge': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'salvbrawler-throw': { sheet: 'attack', cells: [[2, 3], 3, [3, 5]] },
    'salvbrawler-stamp': { sheet: 'attack', cells: [[5, 4], 4, [4, 5]] },
  },
  // Hook Runner: 0 reach, 1 pull, 2 low reach, 3 blunt push, 4 hop back, 5 ready.
  hookrunner: {
    'hookrunner-pull': { sheet: 'attack', cells: [[0, 1], 1, [1, 5]] },
    'hookrunner-low': { sheet: 'attack', cells: [[5, 2], 2, [2, 5]] },
    'hookrunner-push': { sheet: 'attack', cells: [[5, 3], 3, [3, 5]] },
    'hookrunner-hop': { sheet: 'attack', cells: [4, 4, 4] },
  },
  // Equipment Guard: 0 panel push, 1 mallet, 2 low sweep, 3 overhead mallet, 4 shoulder, 5 guard.
  eqguard: {
    'eqguard-panel-push': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'eqguard-mallet': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'eqguard-low-sweep': { sheet: 'attack', cells: [[5, 2], 2, [2, 5]] },
    'eqguard-overhead': { sheet: 'attack', cells: [[5, 3], 3, [3, 5]] },
    'eqguard-shoulder': { sheet: 'attack', cells: [[5, 4], 4, [4, 5]] },
  },
  // Case Rigger: 0 rope swing, 1 push, 2 low kick, 3 grab, 4 shoulder, 5 ready.
  caserigger: {
    'caserigger-rope': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'caserigger-push': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'caserigger-kick': { sheet: 'attack', cells: [[5, 2], 2, [2, 5]] },
    'caserigger-grab': { sheet: 'attack', cells: [[5, 3], 3, [3, 5]] },
  },
  // Manifest Forger: 0 shove, 1 sidestep, 2 shin kick, 3 grab and turn, 4 backing, 5 ready.
  forger: {
    'forger-shove': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'forger-kick': { sheet: 'attack', cells: [[5, 2], 2, [2, 5]] },
    'forger-grab': { sheet: 'attack', cells: [[5, 3], 3, [3, 5]] },
    'forger-backstep': { sheet: 'attack', cells: [4, 4, 4] },
  },
  // M37c Ivo Serrin. CASE-A: 0 push, 1 low push, 2 overhead, 3 edge turn, 4 shoulder, 5 guard;
  // CASE-B: 0 jump, 1 grab, 2 throw, 3 low push, 4 ground press, 5 recover; BAR-A: 0 guard,
  // 1 counter, 2 hook pull, 3 low sweep, 4 air, 5 ground press; BAR-B: 0 warned disarm,
  // 1 flick; FINAL: 0 stance, 1 palm, 2 grab, 3 low kick, 4 shoulder, 5 breathing.
  ivo: {
    'ivo-case-push': { sheet: 'case-a', cells: [[5, 0], 0, [0, 5]] },
    'ivo-case-low': { sheet: 'case-a', cells: [[5, 1], 1, [1, 5]] },
    'ivo-case-overhead': { sheet: 'case-a', cells: [[5, 2], 2, [2, 5]] },
    'ivo-case-edge': { sheet: 'case-a', cells: [[5, 3], 3, [3, 5]] },
    'ivo-case-throw': { sheet: 'case-b', cells: [[1, 2], 2, [2, 5]] },
    'ivo-case-jump': { sheet: 'case-b', cells: [[0, 4], 4, [4, 5]] },
    'ivo-disarm': { sheet: 'bar-b', cells: [[0, 1], 1, [1, 0]] },
    'prybar-hook': { sheet: 'bar-a', cells: [[0, 2], 2, [2, 0]] },
    'prybar-pull': { sheet: 'bar-a', cells: [[0, 2], 2, [2, 0]] },
    'prybar-low': { sheet: 'bar-a', cells: [[0, 3], 3, [3, 0]] },
    'prybar-push': { sheet: 'bar-a', cells: [[0, 1], 1, [1, 0]] },
    'prybar-air': { sheet: 'bar-a', cells: [[0, 4], 4, [4, 0]] },
    'ivo-palm': { sheet: 'final', cells: [[0, 1], 1, [1, 0]] },
    'ivo-grab': { sheet: 'final', cells: [[0, 2], 2, [2, 0]] },
    'ivo-low-kick': { sheet: 'final', cells: [[0, 3], 3, [3, 0]] },
    'ivo-shoulder': { sheet: 'final', cells: [[0, 4], 4, [4, 0]] },
  },
  // M39d Silas Kern. SHIELD-A: 0 shield push, 1 low baton flick, 2 baton level, 3 shield edge,
  // 4 step back behind the shield, 5 long lean; SHIELD-B: 0 open-hand grab, 1 hip-turn throw,
  // 2 low sweep, 3 pivot behind the shield, 4 jump with the baton raised, 5 landing; EMITTERS 4
  // the baton flick at the waist (no panel); CLOSEDFILE: 0 baton strike, 1 kick, 2 boxer guard,
  // 3 straight punch, 4 two-hand grab, 5 tired step. Without the panel (Suppression Geometry on)
  // the grab and sweep are drawn by `silas()` from CLOSEDFILE.
  silas: {
    'silas-shield-push': { sheet: 'shield-a', cells: [[4, 0], 0, [0, 4]] },
    'silas-baton-flick': { sheet: 'shield-a', cells: [[4, 1], 1, [1, 4]] },
    'silas-baton-level': { sheet: 'shield-a', cells: [[4, 2], 2, [2, 4]] },
    'silas-shield-edge': { sheet: 'shield-a', cells: [[4, 3], 3, [3, 4]] },
    'silas-long-lean': { sheet: 'shield-a', cells: [[4, 5], 5, [5, 4]] },
    'silas-grab-throw': { sheet: 'shield-b', cells: [[3, 0], 1, [1, 5]] },
    'silas-low-sweep': { sheet: 'shield-b', cells: [[3, 2], 2, [2, 3]] },
    'silas-jump-strike': { sheet: 'shield-b', cells: [4, 4, [4, 5]] },
    'silas-flick': { sheet: 'emitters', cells: [[5, 4], 4, [4, 5]] },
    'silas-cf-baton': { sheet: 'closedfile', cells: [[2, 0], 0, [0, 2]] },
    'silas-cf-kick': { sheet: 'closedfile', cells: [[2, 1], 1, [1, 2]] },
    'silas-cf-punch': { sheet: 'closedfile', cells: [[2, 3], 3, [3, 2]] },
    'silas-cf-grab': { sheet: 'closedfile', cells: [[2, 4], 4, [4, 2]] },
  },
  // M40e Rhea Calder (Batch B2). VECTOR-A: 0 jab, 1 straight, 2 Cross-Axis Palm, 3 elbow, 4 calf
  // kick, 5 knee; VECTOR-B: 0 clinch, 1 hip-turn throw, 2 foot sweep; VECTOR-AIR: 0 crouch,
  // 1 vaulting knee, 3 landing; COUNTER: 1 Exact Block, 2 the counter palm, 5 recovering;
  // BATON-A: 0 tap, 1 level, 2 and 3 Directive Arc, 4 the lean, 5 guard; BATON-B: 0 and 1 the
  // sweep, 2 guard pressure, 3 and 4 the warned disarm; LASTORDER: 0 wide guard, 1 two-hand
  // string, 2 calf kick, 3 and 4 Final Vector, 5 breathing; GRAB: 0 the warning crouch, 1 the
  // lunge, 2 the hold, 3 turning with it. Custody, the breaks and the walks are `rhea()`.
  rhea: {
    'rhea-jab': { sheet: 'vector-a', cells: [0, 0, 0] },
    'rhea-straight': { sheet: 'vector-a', cells: [1, 1, 1] },
    'rhea-cross-axis-palm': { sheet: 'vector-a', cells: [2, 2, 2] },
    'rhea-elbow': { sheet: 'vector-a', cells: [3, 3, 3] },
    'rhea-low-kick': { sheet: 'vector-a', cells: [4, 4, 4] },
    'rhea-knee': { sheet: 'vector-a', cells: [5, 5, 5] },
    'rhea-clinch-throw': { sheet: 'vector-b', cells: [0, 1, 1] },
    'rhea-low-sweep': { sheet: 'vector-b', cells: [2, 2, 2] },
    'rhea-vault-knee': { sheet: 'vector-air', cells: [0, 1, 3] },
    'rhea-counter': { sheet: 'counter', cells: [1, 2, 5] },
    'rhea-baton-tap': { sheet: 'baton-a', cells: [5, 0, 0] },
    'rhea-baton-level': { sheet: 'baton-a', cells: [5, 1, 1] },
    'rhea-directive-arc': { sheet: 'baton-a', cells: [2, 3, 3] },
    'rhea-baton-lunge': { sheet: 'baton-a', cells: [5, 4, 4] },
    'rhea-baton-sweep': { sheet: 'baton-b', cells: [0, 0, 1] },
    'rhea-guard-pressure': { sheet: 'baton-b', cells: [2, 2, 2] },
    'rhea-disarm': { sheet: 'baton-b', cells: [3, 4, 4] },
    'rhea-lo-combo': { sheet: 'lastorder', cells: [0, 1, 5] },
    'rhea-lo-kick': { sheet: 'lastorder', cells: [0, 2, 2] },
    'rhea-final-vector': { sheet: 'lastorder', cells: [3, 4, 5] },
    'rhea-desperation-grab': { sheet: 'grab', cells: [[0, 0, 1], 2, [3]] },
  },
  // M38c the pass racket (ATTACK sheets; cell 5 the open palm or the empty hands).
  // Pass Tout: 0 shove, 1 forearm, 2 grab, 3 pulling throw, 4 stamp, 5 open palm demand.
  passtout: {
    'passtout-shove': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'passtout-forearm': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'passtout-throw': { sheet: 'attack', cells: [[2, 3], 3, [3, 5]] },
    'passtout-stamp': { sheet: 'attack', cells: [[5, 4], 4, [4, 5]] },
  },
  // Staff Guide with the Hiking Staff: 0 thrust, 1 low sweep, 2 rising push, 3 high block,
  // 4 flat two-hand push, 5 staff knocked away (hands empty: her open-hand push).
  staffguide: {
    'hike-thrust': { sheet: 'attack', cells: [[3, 0], 0, [0, 3]] },
    'hike-sweep': { sheet: 'attack', cells: [[3, 1], 1, [1, 3]] },
    'hike-rise': { sheet: 'attack', cells: [[3, 2], 2, [2, 3]] },
    'hike-lunge': { sheet: 'attack', cells: [[3, 4], 4, [4, 3]] },
    'staffgd-shove': { sheet: 'attack', cells: [5, 5, 5] },
  },
  // Crate Lifter: his one quick shove from the standing IDLE cell.
  cratelifter: {
    'cratelifter-shove': { sheet: 'idle', cells: [0, 3, 3] },
  },
  // Whistle Spotter: the flag flick (SIGNAL 2).
  whistle: {
    'whistle-flick': { sheet: 'signal', cells: [5, 2, 2] },
  },
  // M38c Ren Qiao. STAFF-A: 0 thrust, 1 low sweep, 2 rising push, 3 hook pull, 4 planted kick,
  // 5 guard; STAFF-B: 0 wind-up, 1 long sweep, 2 off balance, 3 two-finger whistle, 4 pointing,
  // 5 guard; EMPTY: 0 shove, 1 collar grab, 2 hip throw, 3 low trip, 4 whistle, 5 guard.
  renqiao: {
    'tollstaff-thrust': { sheet: 'staff-a', cells: [[5, 0], 0, [0, 5]] },
    'tollstaff-sweep': { sheet: 'staff-a', cells: [[5, 1], 1, [1, 5]] },
    'tollstaff-rise': { sheet: 'staff-a', cells: [[5, 2], 2, [2, 5]] },
    'tollstaff-hook': { sheet: 'staff-a', cells: [[5, 3], 3, [3, 5]] },
    'tollstaff-plant-kick': { sheet: 'staff-a', cells: [[5, 4], 4, [4, 5]] },
    'tollstaff-long-sweep': { sheet: 'staff-b', cells: [0, 1, 2] },
    'renq-whistle': { sheet: 'staff-b', cells: [3, 3, 4] },
    'renq-shove': { sheet: 'empty', cells: [[5, 0], 0, [0, 5]] },
    'renq-collar': { sheet: 'empty', cells: [[5, 1], 2, [2, 5]] },
    'renq-trip': { sheet: 'empty', cells: [[5, 3], 3, [3, 5]] },
  },
  // M39c Stage 7 cleanup crew (codex_prompts_stage7.md #132-#166). Guo 2026-12-28: the strike
  // picture shows from the second half of the tell to the first half of the recovery (it showed for
  // the three or four active frames only, so the attacks did not read); the guard cell (5) opens
  // and closes the move. Archive Suppressor ATTACK: 0 two-handed shove, 1 block into a push,
  // 2 two-hand grab, 3 pulling turn, 4 kick, 5 guard; AIM: 0 low ready, 1 level aim (the warned
  // line), 2 recoil, 3 lowering, 4 empty magazine out, 5 back on the strap.
  suppressor: {
    'suppressor-shove': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'suppressor-push': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'suppressor-turn': { sheet: 'attack', cells: [2, 3, [3, 5]] },
    'suppressor-kick': { sheet: 'attack', cells: [[5, 4], 4, [4, 5]] },
    'suppressor-aim': { sheet: 'aim', cells: [[0, 1], 2, 3] },
  },
  // Witness Grabber ATTACK: 0 palm push, 1 duck under, 2 grab, 3 pulling throw, 4 low sweep,
  // 5 hop back to guard.
  grabber: {
    'grabber-palm': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'grabber-throw': { sheet: 'attack', cells: [2, 3, [3, 5]] },
    'grabber-sweep': { sheet: 'attack', cells: [1, 4, [4, 5]] },
  },
  // Shield Escort ATTACK: 0 panel push, 1 low rod flick, 2 panel edge raised, 3 heavy step,
  // 4 turned behind the panel, 5 guard with the rod up.
  escort: {
    'escort-panel': { sheet: 'attack', cells: [4, 0, [0, 5]] },
    'escort-flick': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'escort-edge': { sheet: 'attack', cells: [4, 2, [2, 5]] },
    'escort-step': { sheet: 'attack', cells: [4, 3, [3, 5]] },
  },
  // Technology Disabler ATTACK: 0 palm shove, 1 shoulder bump, 2 grab, 3 hop back, 4 low kick,
  // 5 guard with the box.
  disabler: {
    'disabler-shove': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'disabler-bump': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'disabler-kick': { sheet: 'attack', cells: [3, 4, [4, 5]] },
  },
  // Erasure Specialist ATTACK: 0 palm push, 1 two-hand hold, 2 step aside, 3 low kick,
  // 4 shoulder push, 5 guard.
  eraser: {
    'eraser-palm': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'eraser-hold': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'eraser-kick': { sheet: 'attack', cells: [2, 3, [3, 5]] },
    'eraser-shoulder': { sheet: 'attack', cells: [[5, 4], 4, [4, 5]] },
  },
  // Counter-Intelligence Captain ATTACK: 0 palm push, 1 forearm block, 2 grab, 3 hip throw,
  // 4 low step, 5 guard.
  cntrcpt: {
    'cntrcpt-palm': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'cntrcpt-throw': { sheet: 'attack', cells: [2, 3, [3, 5]] },
    'cntrcpt-step': { sheet: 'attack', cells: [1, 4, [4, 5]] },
  },
  // The credential courier on foot (no attack sheet): HIT 0, stepping off startled.
  credcourier: {
    'credcourier-shove': { sheet: 'hit', cells: [0, 0, 0] },
  },
  // M40d the Compact force (codex_prompts_stage8.md B3, #105 to #141): each role's own sheets;
  // the strike picture from the second half of the tell to the first half of the recovery, the
  // sheet's guard opening and closing the move (as the Stage 7 crew). Formation Guard ATTACK:
  // 0 palm push, 1 forearm check, 2 knee lift, 3 hip-turn shove, 4 guard, 5 forward lean; AIM:
  // 0 draw, 1 low ready, 2 level (the warned line), 3 lowering, 4 empty, 5 set down.
  formguard: {
    'formguard-shove': { sheet: 'attack', cells: [[4, 0], 0, [0, 4]] },
    'formguard-push': { sheet: 'attack', cells: [[4, 1], 1, [1, 4]] },
    'formguard-turn': { sheet: 'attack', cells: [[4, 3], 3, [3, 4]] },
    'formguard-kick': { sheet: 'attack', cells: [[4, 2], 2, [2, 4]] },
    'formguard-lean': { sheet: 'attack', cells: [[4, 5], 5, [5, 4]] },
    'formguard-aim': { sheet: 'aim', cells: [[0, 1], 2, 3] },
  },
  // Baton Interceptor ATTACK: 0 rod tap, 1 low flick, 2 step in, 3 palm push, 4 guard, 5 lunge;
  // COUNTER: 0 ready, 1 airborne, 2 landing (the aerial counter), 3 step low, 4 rod pressed down,
  // 5 recovery (the ground-route answer).
  batonint: {
    'batonint-palm': { sheet: 'attack', cells: [[4, 0], 0, [0, 4]] },
    'batonint-sweep': { sheet: 'attack', cells: [[4, 1], 1, [1, 4]] },
    'batonint-throw': { sheet: 'attack', cells: [2, 3, [3, 4]] },
    'batonint-lunge': { sheet: 'attack', cells: [[4, 5], 5, [5, 4]] },
    'batonint-rise': { sheet: 'counter', cells: [0, 1, 2] },
    'batonint-press': { sheet: 'counter', cells: [3, 4, 5] },
  },
  // Shield Controller ATTACK: 0 panel push, 1 edge press, 2 low palm push, 3 shoulder lean,
  // 4 behind the panel, 5 heavy step (FIELD for the guard, see stage8()).
  shieldctl: {
    'shieldctl-push': { sheet: 'attack', cells: [[4, 0], 0, [0, 4]] },
    'shieldctl-edge': { sheet: 'attack', cells: [[4, 1], 1, [1, 4]] },
    'shieldctl-palm': { sheet: 'attack', cells: [[4, 2], 2, [2, 4]] },
    'shieldctl-step': { sheet: 'attack', cells: [[4, 5], 5, [5, 4]] },
  },
  // Systems Jammer ATTACK: 0 shove, 1 step back, 2 low kick, 3 block, 4 duck, 5 hop back.
  sysjammer: {
    'sysjammer-shove': { sheet: 'attack', cells: [[3, 0], 0, [0, 3]] },
    'sysjammer-bump': { sheet: 'attack', cells: [[3, 1], 1, [1, 3]] },
    'sysjammer-kick': { sheet: 'attack', cells: [[5, 2], 2, [2, 3]] },
  },
  // Vector Lieutenant ATTACK: 0 jab, 1 straight, 2 low kick, 3 clinch, 4 hip turn, 5 guard;
  // COUNTER: 0 high guard, 1 counter push, 2 signal palm, 3 down, 4 rising, 5 recovery.
  vectorlt: {
    'vectorlt-jab': { sheet: 'attack', cells: [[5, 0], 0, [0, 5]] },
    'vectorlt-straight': { sheet: 'attack', cells: [[5, 1], 1, [1, 5]] },
    'vectorlt-kick': { sheet: 'attack', cells: [[5, 2], 2, [2, 5]] },
    'vectorlt-turn': { sheet: 'attack', cells: [3, 4, [4, 5]] },
    'vectorlt-counter': { sheet: 'counter', cells: [0, 1, 5] },
  },
  // Command Anchor ATTACK: 0 rod tap, 1 two-hand push, 2 low crouch, 3 palm push, 4 guard,
  // 5 heavy step (LINK for the link command, see stage8()).
  cmdanchor: {
    'cmdanchor-tap': { sheet: 'attack', cells: [[4, 0], 0, [0, 4]] },
    'cmdanchor-push': { sheet: 'attack', cells: [[4, 1], 1, [1, 4]] },
    'cmdanchor-palm': { sheet: 'attack', cells: [[4, 3], 3, [3, 4]] },
    'cmdanchor-step': { sheet: 'attack', cells: [[4, 5], 5, [5, 4]] },
  },
  // Command Striker ATTACK: 0 jab, 1 spin step, 2 push kick, 3 the linked rush, 4 the skid,
  // 5 the link-broken pause.
  cmdstriker: {
    'cmdstriker-jab': { sheet: 'attack', cells: [0, 0, 0] },
    'cmdstriker-spin': { sheet: 'attack', cells: [[0, 1], 1, 1] },
    'cmdstriker-kick': { sheet: 'attack', cells: [[1, 2], 2, 2] },
    'cmdstriker-rush': { sheet: 'attack', cells: [3, 3, 4] },
  },
};

/**
 * M32a: the Stage 5 roles' guard poses (sheet, cell); Rovan in his Last Stand uses the
 * exact block of LASTSTAND-B.
 */
const S5_GUARD: Record<string, [string, number]> = {
  // M39c Stage 7 cleanup crew: each ATTACK sheet's guard (the Shield Escort behind his panel).
  suppressor: ['attack', 5],
  grabber: ['attack', 5],
  escort: ['guard', 0],
  disabler: ['attack', 5],
  eraser: ['attack', 5],
  cntrcpt: ['attack', 5],
  credcourier: ['hit', 0],
  // M40d the Compact force: each ATTACK sheet's guard (the Shield Controller braced in FIELD).
  formguard: ['attack', 4],
  batonint: ['attack', 4],
  shieldctl: ['field', 1],
  sysjammer: ['attack', 3],
  vectorlt: ['attack', 5],
  cmdanchor: ['attack', 4],
  cmdstriker: ['attack', 5],
  merchant: ['attack', 5],
  torch: ['idle', 1],
  guard: ['protect', 1],
  veteran: ['feint', 5],
  fieldcaptain: ['idle', 5],
  raidrider: ['foot', 5],
  rovan: ['idle', 4],
  // M33a Reedwater: the guard of each ATTACK sheet (the Signal Runner ducks), Cassian's GUARD.
  tollenforcer: ['attack', 0],
  signalrunner: ['attack', 3],
  cargoctl: ['attack', 0],
  bikeint: ['attack', 0],
  ferryfeint: ['attack', 0],
  lockcpt: ['attack', 0],
  relaylt: ['attack', 0],
  winchlt: ['attack', 0],
  bikecpt: ['attack', 0],
  cassian: ['guard', 0],
  // M34c: the road gang (Luo Jian's guards are in medicineRoad()).
  roadbuilder: ['build', 4],
  harrier: ['attack', 5],
  casesnatch: ['attack', 5],
  ridgelook: ['attack', 5],
  towchain: ['chain', 5],
  gangdisp: ['attack', 5],
};

/**
 * M35a (AC-12, review 24 check 6): the art key an enemy kit draws. The Pressed Recruit draws
 * `enemy.recruit.*` (the importer writes his sheets there and under the old `trainer` key);
 * the training kit (`trainer`: the Sparring Partner of the Academy and the Lab dummies) draws
 * `enemy.sparring.*`, falling back to the recruit's sheets while the partner's are missing;
 * every other kit its own art (M19 variants their base kit's).
 */
export function enemyArt(
  kit: string,
  art: string | null | undefined,
  has: (sheet: string) => boolean = () => true,
): string {
  if (kit === 'recruit') return 'recruit';
  if (kit === 'trainer') return has('enemy.sparring.sheet.idle-walk') ? 'sparring' : 'recruit';
  return art ?? kit;
}

/** Exit sheet cells: surrender (standing), kneeling, and the two flee-run cells (left). */
const EXIT_CELLS: Record<string, { surrender: number; kneel: number; flee: [number, number] }> = {
  trainer: { surrender: 0, kneel: 2, flee: [3, 4] },
  recruit: { surrender: 0, kneel: 2, flee: [3, 4] },
  // M35a: the Sparring Partner hesitates (0), sets the stick down (1), kneels laughing (2) and
  // jogs away (3, 4), in the recruit's cell order.
  sparring: { surrender: 0, kneel: 2, flee: [3, 4] },
  commander: { surrender: 0, kneel: 1, flee: [2, 3] },
  // M19: hesitate, back away, surrender (kneel), surrendered (sit), flee (two cells).
  claimhand: { surrender: 2, kneel: 3, flee: [4, 5] },
  glassrunner: { surrender: 2, kneel: 3, flee: [4, 5] },
  reaver: { surrender: 2, kneel: 3, flee: [4, 5] },
  marauder: { surrender: 2, kneel: 3, flee: [4, 5] },
  saboteur: { surrender: 2, kneel: 3, flee: [4, 5] },
  rider: { surrender: 2, kneel: 3, flee: [4, 5] },
  enforcer2: { surrender: 2, kneel: 3, flee: [4, 5] },
  signalman: { surrender: 4, kneel: 5, flee: [2, 3] },
};
/** M19: kits whose idle and walk come from another sheet (cells: idle pair, walk cycle). */
const IDLE_SHEETS: Record<string, { sheet: string; idle: number[]; walk: number[] }> = {
  glassrunner: { sheet: 'idle-run', idle: [0, 1], walk: [2, 3, 4, 5] },
  rider: { sheet: 'on-foot', idle: [0], walk: [0, 1] },
  // M27 (the Stage 3 sheets have own walk or run cycles; these are the fallbacks).
  ambusher: { sheet: 'idle-run', idle: [0, 1], walk: [2, 3] },
  bruiser: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  trapper: { sheet: 'idle-walk', idle: [0], walk: [1, 2] },
  stalker: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  captain: { sheet: 'idle-walk', idle: [0], walk: [2, 3] },
  garran: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  rider3: { sheet: 'foot', idle: [0], walk: [0] },
  // M30 Storm roles (own walk or run sheets where delivered).
  brawler: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  snatcher: { sheet: 'idle-run', idle: [0, 1], walk: [2, 3] },
  hooklooter: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  breaker: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  rainfeinter: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  caller: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  mara: { sheet: 'idle-walk', idle: [0, 1], walk: [2, 3] },
  // M31a Stage 4 (idle and walk on separate sheets; the walk sheet is the cycle).
  kael: { sheet: 'idle', idle: [0, 1], walk: [0] },
  soren: { sheet: 'idle', idle: [0, 1], walk: [0] },
  chenyue: { sheet: 'idle', idle: [0, 1], walk: [0] },
  blocker: { sheet: 'idle', idle: [0, 1], walk: [0] },
  interceptor: { sheet: 'idle', idle: [0, 2], walk: [3] },
  restrainer: { sheet: 'idle', idle: [0, 1], walk: [3] },
  cbreaker: { sheet: 'idle', idle: [0, 1], walk: [0] },
  grappler: { sheet: 'idle', idle: [0, 1], walk: [3] },
  pursuer: { sheet: 'foot', idle: [0, 1], walk: [0] },
  // M32a Stage 5 (separate WALK and FLEE cycles; the False Merchant's revealed idle is IDLE
  // 4 and 5, disguised 0 and 1; Rovan's Last Stand idle is IDLE 5).
  merchant: { sheet: 'idle', idle: [4, 5], walk: [0] },
  torch: { sheet: 'idle', idle: [0, 1], walk: [0] },
  guard: { sheet: 'idle', idle: [0, 1], walk: [0] },
  veteran: { sheet: 'idle', idle: [0, 1], walk: [0] },
  fieldcaptain: { sheet: 'idle', idle: [0, 1], walk: [0] },
  raidrider: { sheet: 'foot', idle: [0, 5], walk: [0] },
  rovan: { sheet: 'idle', idle: [0, 1], walk: [0] },
  // M33a Reedwater (separate WALK, FLEE or RUN cycles).
  tollenforcer: { sheet: 'idle', idle: [0, 1], walk: [0] },
  signalrunner: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cargoctl: { sheet: 'idle', idle: [0, 1], walk: [0] },
  bikeint: { sheet: 'idle', idle: [0, 1], walk: [0] },
  ferryfeint: { sheet: 'idle', idle: [0, 1], walk: [0] },
  lockcpt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  relaylt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  winchlt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  bikecpt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cassian: { sheet: 'idle', idle: [0, 1], walk: [0] },
  // M34c The Medicine Road (separate WALK and FLEE cycles; the Cargo Snatcher waits crouched).
  roadbuilder: { sheet: 'idle', idle: [0, 1], walk: [0] },
  harrier: { sheet: 'idle', idle: [0, 1], walk: [0] },
  casesnatch: { sheet: 'idle', idle: [1, 2], walk: [0] },
  ridgelook: { sheet: 'idle', idle: [0, 1], walk: [0] },
  towchain: { sheet: 'idle', idle: [0, 1], walk: [0] },
  gangdisp: { sheet: 'idle', idle: [0, 1], walk: [0] },
  luojian: { sheet: 'idle', idle: [0, 1], walk: [0] },
  // M36c Stage 6 roles (separate WALK and FLEE cycles; the courier has no FLEE).
  striker: { sheet: 'idle', idle: [0, 1], walk: [0] },
  retshield: { sheet: 'idle', idle: [0, 1], walk: [0] },
  hijacktech: { sheet: 'idle', idle: [0, 1], walk: [0] },
  gunner: { sheet: 'idle', idle: [0, 1], walk: [0] },
  recspec: { sheet: 'idle', idle: [0, 1], walk: [0] },
  breacher: { sheet: 'idle', idle: [0, 1], walk: [0] },
  courier: { sheet: 'idle', idle: [0, 1], walk: [0] },
  // M36d: Brandt's IDLE (0 shield up, 1 breathing, 3 a hand to the radio, 4 the baton tapping).
  brandt: { sheet: 'idle', idle: [0, 1, 0, 4], walk: [0] },
  // M37c: the salvage ring's roles and Ivo (separate WALK and FLEE cycles).
  salvbrawler: { sheet: 'idle', idle: [0, 1], walk: [0] },
  hookrunner: { sheet: 'idle', idle: [0, 4], walk: [0] },
  eqguard: { sheet: 'idle', idle: [0, 1], walk: [0] },
  caserigger: { sheet: 'idle', idle: [0, 1], walk: [0] },
  forger: { sheet: 'idle', idle: [0, 1], walk: [0] },
  ivo: { sheet: 'idle', idle: [0, 1, 0, 3], walk: [0] },
  // M39d: Silas Kern with the panel up (IDLE); the rest is `silas()`.
  silas: { sheet: 'idle', idle: [0, 1, 0, 3], walk: [0] },
  // M40e: Rhea Calder in Vector Authority (IDLE); her walks and the rest are `rhea()`.
  rhea: { sheet: 'idle', idle: [0, 1, 0, 3], walk: [0] },
  // M38c: the pass racket and Ren Qiao (separate WALK and FLEE cycles; the Crate Lifter waits
  // crouched, IDLE 0).
  passtout: { sheet: 'idle', idle: [0, 1], walk: [0] },
  staffguide: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cratelifter: { sheet: 'idle', idle: [0, 1, 0, 2], walk: [0] },
  whistle: { sheet: 'idle', idle: [0, 1], walk: [0] },
  renqiao: { sheet: 'idle', idle: [0, 1], walk: [0] },
  // M39c: the Stage 7 cleanup crew (separate WALK and FLEE cycles; the courier stands on WALK 0).
  suppressor: { sheet: 'idle', idle: [0, 1], walk: [0] },
  grabber: { sheet: 'idle', idle: [0, 1], walk: [0] },
  escort: { sheet: 'idle', idle: [0, 1], walk: [0] },
  disabler: { sheet: 'idle', idle: [0, 1], walk: [0] },
  eraser: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cntrcpt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  credcourier: { sheet: 'walk', idle: [0], walk: [0, 1, 2, 3, 4, 5] },
  // M40d: the Compact force (separate WALK and FLEE cycles).
  formguard: { sheet: 'idle', idle: [0, 1], walk: [0] },
  batonint: { sheet: 'idle', idle: [0, 1], walk: [0] },
  shieldctl: { sheet: 'idle', idle: [0, 1], walk: [0] },
  sysjammer: { sheet: 'idle', idle: [0, 1], walk: [0] },
  vectorlt: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cmdanchor: { sheet: 'idle', idle: [0, 1], walk: [0] },
  cmdstriker: { sheet: 'idle', idle: [0, 1], walk: [0] },
};

/**
 * M33a: the custody, channel and zone facts the picker reads each frame (from world.m33 and
 * the objectives; rendering only).
 */
export interface M33View {
  /** Heroes restraining a custody target (fighter ids). */
  restraining: ReadonlySet<number>;
  /** Custody records by fighter id: state and the frames in it. */
  custody: ReadonlyMap<number, { state: number; age: number }>;
  /** M34c: the medic of each custody record (fighter id) and that record's state. */
  medics: ReadonlyMap<number, { state: number; age: number }>;
  /** Enemies working a hostile channel: true while still in its warning. */
  working: ReadonlyMap<number, boolean>;
  /** Civilians of a disrupted zone. */
  disrupted: ReadonlySet<number>;
  /** The emergency gate (GateState). */
  gate: number;
}

/** Builds the M33 view of a frame (null when the room has no M33 state). */
export function m33View(
  m33: M33State | null | undefined,
  frame: number,
  objectives?: ObjectiveState | null,
  defs?: ArenaObjectivesDef | null,
): M33View | null {
  if (!m33) return null;
  const custody = new Map<number, { state: number; age: number }>();
  const medics = new Map<number, { state: number; age: number }>();
  const restraining = new Set<number>();
  for (const c of m33.custody) {
    custody.set(c.id, { state: c.state, age: frame - c.since });
    if (c.medic) medics.set(c.medic, { state: c.state, age: frame - c.since });
    if (c.state === CustodyState.RestraintProtected && c.by) restraining.add(c.by);
  }
  const working = new Map<number, boolean>();
  objectives?.channels.forEach((c, i) => {
    if (c.actor && c.phase === ChannelPhase.Working)
      working.set(c.actor, c.progress < (defs?.channels[i]?.tell ?? 0));
  });
  const disrupted = new Set<number>();
  for (const z of m33.zones) if (z.disrupted) for (const id of [z.a, z.b]) disrupted.add(id);
  return { restraining, custody, medics, working, disrupted, gate: m33.gate };
}

/**
 * M34b: the Medicine Road view of a frame. `work` maps a hero working a hold to its pose:
 * a WORK cell (0–1 the cross wrench, 2 the frame lever, 3 the barrier heave, 4 the panel
 * switch, 5 the all-clear signal) or a CARGO cell plus 10 (12 setting a case in the rack,
 * 13 handing the parcel over). `cases` maps a case or parcel item id to its PROP-MR-CASES
 * cell (0 secured, 1 displaced, 2 recovered, 5 the parcel).
 */
export interface M34View {
  work: ReadonlyMap<number, number>;
  cases: ReadonlyMap<number, number>;
  /**
   * M34c: a road-gang role working its channel: what it works on (the vehicle strike, the
   * rack, the barrier, the loose scenery) and the share of its warning done (0 to 1).
   */
  gang: ReadonlyMap<number, { target: GangTarget; share: number }>;
  /** M34c: Snatchers with a case in their arms. */
  carrying: ReadonlySet<number>;
}

export type GangTarget = 'vehicle' | 'case' | 'obstruction' | 'loose';

/**
 * M36c: the Stage 6 crew facts the picker reads each frame (rendering only): each hostile's
 * crew job or district channel and its share done, the Strikers carrying a load, the Breacher
 * holding a target.
 */
export interface M36CrewView {
  /** Fighter id -> what it works on (the JobKind, or 'device' / 'cargo') and the share done. */
  work: ReadonlyMap<number, { kind: number | 'device' | 'cargo'; share: number; at: boolean }>;
  carrying: ReadonlySet<number>;
  holding: number;
}

/** Builds the crew view of a frame (null when the room has no crew). */
export function m36CrewView(
  m36: M36State | null | undefined,
  need: (kind: number, target: number) => number,
  objectives?: ObjectiveState | null,
  defs?: ArenaObjectivesDef | null,
): M36CrewView | null {
  const crew = m36?.crew;
  if (!crew) return null;
  const work = new Map<number, { kind: number | 'device' | 'cargo'; share: number; at: boolean }>();
  for (const j of crew.jobs)
    work.set(j.actor, {
      kind: j.kind,
      share: j.progress / Math.max(1, need(j.kind, j.target)),
      at: j.at,
    });
  objectives?.channels.forEach((c, i) => {
    const d = defs?.channels[i];
    if (!d || !c.actor || c.phase !== ChannelPhase.Working) return;
    if (d.device !== undefined || d.cargo !== undefined)
      work.set(c.actor, {
        kind: d.device !== undefined ? 'device' : 'cargo',
        share: c.progress / Math.max(1, d.tell),
        at: true,
      });
  });
  const carrying = new Set<number>();
  for (const l of crew.loads) if (l.carrier) carrying.add(l.carrier);
  return { work, carrying, holding: crew.breach >= 0 ? crew.breacher : 0 };
}

/**
 * M37b: what the picker reads of a survey room each frame (rendering only; sim m37Poses): each
 * hero's hold (SurveyHold 1 Inspect, 2 Choose, 3 Mark, 4 Tag) and its share done, each Decoy
 * Carrier's job (CarryPhase 0 approach, 1 pickup, 2 carry, 3 Rough Transfer), its share and the
 * shell it carries (compact or long).
 */
export interface M37PoseView {
  holds: ReadonlyMap<number, { kind: number; share: number }>;
  carriers: ReadonlyMap<number, { phase: number; share: number; shell: string }>;
  /** M37c: ring actor -> its job (RingJob 1 drag, 2 shutter, 3 harness, 4 sleeve, 5 block). */
  ring?: ReadonlyMap<number, { kind: number; phase: number; share: number }>;
  /** M37c: Ivo's lift attempt (LiftPhase) and the step he is on (0 gate, 1 platform, 2 cage). */
  lift?: { lift: number; step: number };
}

/**
 * M38c: the racket's marked jobs and Ren Qiao's warned disarm window this frame (rendering
 * only): racket actor -> its job (RacketJob 1 the shove, 2 the whistle call), whether it is
 * being worked and the share of its tell done; `jarred` frames since her staff guard broke
 * (-1: no window).
 */
export interface M38PoseView {
  jobs: ReadonlyMap<number, { kind: number; working: boolean; share: number }>;
  jarred: number;
}

/**
 * M39c: what the picker reads of a Stage 7 room each frame (rendering only): each crew member's
 * job (HlJob 1 erasure, 2 acceleration, 3 route tamper, 4 robot suppression, 5 freight control,
 * 6 barrier, 7 coordination command, 8 handshake corruption), whether it is being worked and the
 * share of its tell done; the Suppressors whose magazine is empty.
 */
export interface M39PoseView {
  jobs: ReadonlyMap<number, { kind: number; working: boolean; share: number }>;
  empty: ReadonlySet<number>;
  /**
   * M39d: Silas Kern's fight (null outside it): his Last Redaction (PurgeMode 0 none, 1 walking
   * to the console, 2 working a step, 3 resolved) and its step (0 seal, 1 divert, 2 purge), his
   * raised hand against Wenshou (1 working), whether a lane is warned, and whether he stopped the
   * sequence in a stagger (the frame it was stopped, -1 never).
   */
  silas?: { purge: number; step: number; suppress: number; warned: boolean; stoppedAt: number };
  /** M40d: each Command Anchor's link (0 rest, 1 the command, 2 up, 3 spent) by body id. */
  links?: ReadonlyMap<number, number>;
}

/** M39c: the Stage 7 cleanup crew (HIT 0 hit, 1 body hit, 2 down, 3 surrender, 4 seated, 5 bound). */
const S7_ROLES = new Set([
  'suppressor',
  'grabber',
  'escort',
  'disabler',
  'eraser',
  'cntrcpt',
  'credcourier',
  // M40d: the Compact force shares the crew's custody, hit and flee pictures (HIT 0 to 5).
  'formguard',
  'batonint',
  'shieldctl',
  'sysjammer',
  'vectorlt',
  'cmdanchor',
  'cmdstriker',
]);
/** M40d: the M39 pose view's job kind for a Compact member's warned channel (CHANNEL sheet). */
export const PK_CHANNEL_JOB = 101;
/** M39c HlJob numbers the picker reads (shared/m39state.ts). */
const HLJOB = {
  Erasure: 1,
  Accelerate: 2,
  Route: 3,
  Suppress: 4,
  Freight: 5,
  Barrier: 6,
  Command: 7,
  Corrupt: 8,
} as const;

/** M38c: the racket roles (HIT 0 hit, 1 body hit, 2 down, 3 surrender, 4 seated, 5 restrained). */
const RB_ROLES = new Set(['passtout', 'staffguide', 'cratelifter', 'whistle']);

/** M37c: the ring roles with the shared HIT sheet (0 hit, 1 body hit, 2 down, 3 surrender,
 * 4 group custody seated, 5 restrained). */
/**
 * Guo 2026-12-24: kits whose shield, once broken, is drawn away (the NOSHIELD sheets), with
 * their NOSHIELD hit cells (light, heavy): the Toll Enforcer's cell 4 (doubled over) lost the
 * baton, so he flinches on cell 3 only.
 */
const NOSHIELD: Record<string, { hits: [number, number]; recover?: number }> = {
  guard: { hits: [3, 4] },
  // His NOSHIELD-ATTACK 5 is the route block (palm out): he recovers to the ready pose (0).
  tollenforcer: { hits: [3, 3], recover: 0 },
};
const VS_ROLES = new Set(['salvbrawler', 'hookrunner', 'eqguard', 'caserigger', 'forger']);

/** M36c: the Stage 6 roles (HIT 0 hit, 1 body hit, 2 down, 3 surrender kneel, 4 seated). */
const S6_ROLES = new Set([
  'striker',
  'retshield',
  'hijacktech',
  'gunner',
  'recspec',
  'breacher',
  'courier',
]);
/** M36c JobKind numbers the picker reads (shared/m36crew.ts). */
const JOB = { Pickup: 1, Carry: 2, Place: 5, Recover: 6, Restart: 7, Breach: 8 } as const;

/**
 * M34c: what a gang bike does this frame besides riding: about to strike a hero in its lane,
 * or kicking a barrier (rooms with a mounted Harrier or Luo Jian; rendering only).
 */
export type RiderPose = 'strike' | 'kick';

/** A pass shows its strike from this far before the hero to just past him (px). */
const STRIKE_AHEAD = 300;
const STRIKE_PAST = 120;
/** Frames the barrier kick stays on screen. */
const KICK_FRAMES = 18;

export function gangRiders(
  bodies: readonly Fighter[],
  frame: number,
  log?: { kind: number; frame: number; a: number } | null,
): ReadonlyMap<number, RiderPose> {
  const out = new Map<number, RiderPose>();
  for (const f of bodies) {
    const r = f.ext?.rider;
    if (!r?.gang || r.phase !== PassPhase.Pass || r.gang.hold > 0) continue;
    if (
      log &&
      log.kind === SharedEvent.BarrierKick &&
      log.a === f.id &&
      frame - log.frame < KICK_FRAMES
    ) {
      out.set(f.id, 'kick');
      continue;
    }
    const near = bodies.some((h) => {
      const ahead = fxToPixels(h.x - f.x) * r.dir;
      return (
        h.team === 'hero' &&
        !h.ko &&
        ahead < STRIKE_AHEAD &&
        ahead > -STRIKE_PAST &&
        Math.abs(fxToPixels(h.z - r.lane)) < 80
      );
    });
    if (near) out.set(f.id, 'strike');
  }
  return out;
}

/**
 * M34c: the safe dismount of a gang rider: the pictures with the bike (foot down, laying it
 * down, standing up) while he is still where he left it. Afterwards the riderless bike is
 * scenery (m34View.ts).
 */
export function gangDismounting(f: Fighter): boolean {
  const r = f.ext?.rider;
  return (
    !!r?.gang &&
    r.phase === PassPhase.Dismounted &&
    (f.state === MoveState.Down || f.state === MoveState.GetUp) &&
    f.x === r.gang.leftX &&
    f.z === r.gang.leftZ
  );
}

/** WORK cells by hold kind (the wheel repair turns the wrench between cells 0 and 1). */
const WORK_OF: Partial<Record<number, number>> = {
  [HoldKind.Clear]: 3,
  [HoldKind.Lights]: 4,
  [HoldKind.Beacon]: 4,
};

/** Builds the M34 view of a frame (null when the room has no M34 state). */
export function m34View(
  m34: M34State | null | undefined,
  bodies: readonly Fighter[],
  frame: number,
  frameRepair: (target: number) => boolean = () => false,
  objectives?: ObjectiveState | null,
  defs?: ArenaObjectivesDef | null,
  /** M38c: the caravan's crate conditions (indices of the M38a record), else the Ledger's. */
  crates?: readonly { condition: number }[] | null,
): M34View | null {
  if (!m34) return null;
  const gang = new Map<number, { target: GangTarget; share: number }>();
  objectives?.channels.forEach((c, i) => {
    const d = defs?.channels[i];
    if (!d || !c.actor || c.phase !== ChannelPhase.Working) return;
    const target: GangTarget | null = d.vehicle
      ? 'vehicle'
      : d.medcase
        ? 'case'
        : d.obstruction
          ? 'obstruction'
          : d.loose
            ? 'loose'
            : null;
    if (target) gang.set(c.actor, { target, share: c.progress / Math.max(1, d.tell) });
  });
  const carrying = new Set<number>();
  for (const k of m34.cases) if (k.carrier) carrying.add(k.carrier);
  const work = new Map<number, number>();
  for (const f of bodies) {
    if (f.team !== 'hero' || f.state !== MoveState.Channel) continue;
    const h = m34.hold[f.slot];
    if (!h || h.target === -1) continue;
    if (h.target === -2) {
      work.set(f.id, 12);
      continue;
    }
    const kind = m34.targets[h.target]?.kind ?? HoldKind.None;
    if (kind === HoldKind.Repair)
      work.set(f.id, frameRepair(h.target) ? 2 : Math.floor(frame / 12) % 2);
    else if (kind === HoldKind.Deliver) work.set(f.id, 13);
    else work.set(f.id, WORK_OF[kind] ?? 5);
  }
  const cases = new Map<number, number>();
  for (const k of m34.cases) {
    if (k.ledger < 0) {
      cases.set(k.item, 5);
      continue;
    }
    // M38c: PROP-RB-CRATES 0 the crate, 1 Scuffed.
    if (crates) {
      cases.set(k.item, (crates[k.ledger]?.condition ?? 0) > 0 ? 1 : 0);
      continue;
    }
    const c = m34.ledger.cases[k.ledger];
    cases.set(
      k.item,
      c?.custody === Custody.Displaced ? 1 : c?.custody === Custody.Recovered ? 2 : 0,
    );
  }
  return { work, cases, gang, carrying };
}

/** M34c: the road gang (group custody, HIT 3 kneeling, 4 seated) and its riders. */
const MR_BAND = new Set([
  'roadbuilder',
  'harrier',
  'casesnatch',
  'ridgelook',
  'towchain',
  'gangdisp',
]);

/** M33a: frames per RESTRAIN cell (the 90-frame restraint shows cells 0 to 3). */
const RESTRAIN_CELL_FRAMES = 23;
/** M33a: the Reedwater kits and their custody kind. */
const RW_BAND = new Set([
  'tollenforcer',
  'signalrunner',
  'cargoctl',
  'bikeint',
  'ferryfeint',
  'lockcpt',
]);
const RW_LIEUTENANTS = new Set(['relaylt', 'winchlt', 'bikecpt']);
const RW_RIDERS = new Set(['bikeint', 'bikecpt', 'cassian']);
/** The sheet and the warning and commit cells of a kit working a channel. */
const RW_CHANNEL: Record<string, [string, number, number]> = {
  relaylt: ['relay', 1, 2],
  signalrunner: ['signal', 0, 2],
  cargoctl: ['winch', 0, 2],
  winchlt: ['winch', 1, 2],
  tollenforcer: ['intimidate', 0, 3],
  lockcpt: ['barrier', 0, 3],
};
/** The civilians' cells on NPC-RW-ZONE-STATES and -DISRUPTED. */
const RW_ZONE_CELL: Record<string, number> = {
  gufen: 0,
  taoyu: 1,
  makun: 2,
  luqing: 3,
  heping: 4,
  yubo: 5,
};
/**
 * M30: the Storm roles' HIT sheets (0 light, 1 heavy, 2 knocked down, 3 get-up,
 * 4 surrender, 5 restrained); Mara's has 2 launched, 3 down, 4 get-up and 5 dizzy.
 */
const STORM_HIT = new Set([
  'brawler',
  'snatcher',
  'hooklooter',
  'breaker',
  'rainfeinter',
  'caller',
  // M31a: the Stage 4 road crew's HIT sheets have the same cells.
  'blocker',
  'interceptor',
  'restrainer',
  'cbreaker',
  'grappler',
  'pursuer',
  // M32a: the Stage 5 raiders (5 is seated with the wrists bound).
  'merchant',
  'torch',
  'guard',
  'veteran',
  'fieldcaptain',
  'raidrider',
]);
/**
 * M31a: Soren and Chen Yue (M24 E7 rivals). HIT: 0 light, 1 body, 2 stagger (Soren) or
 * breakfall (Chen), 3 one knee or rolling up, 4 getting up, 5 the Resolve floor (standing,
 * guard dropped, never knocked out). Their WITHDRAW sheet plays once as they leave.
 */
const RIVALS = new Set(['soren', 'chenyue']);
/** Frames of the rival's turn (WITHDRAW 0) before it walks off, and its walk rate. */
const RIVAL_TURN_FRAMES = 18;
const RIVAL_WALK_FPS = 12;
/**
 * M27: the Stage 3 roles have a HIT sheet instead of REACT and EXIT (0 light, 1 heavy,
 * 2 launched, 3 down, 4 get-up, 5 surrender or flee) and a six-pose flee run. The Mounted
 * Raider on foot has one sheet (0 idle, 1 strike, 2 hit, 3 down, 4 get-up, 5 surrender).
 */
const HIT_SURRENDER = new Set(['bruiser', 'trapper', 'captain']);
const RIDER3_FOOT = { hit: 2, down: 3, getUp: 4, surrender: 5 };
const EXIT_DEFAULT = { surrender: 0, kneel: 1, flee: [2, 3] as [number, number] };
/**
 * The Stage 1 exit sheets draw their flee run facing left; the M19 (Stage 2) exit sheets
 * draw it facing right like every other cell, so they flip as usual.
 */
const FLEE_DRAWN_RIGHT = new Set([
  'claimhand',
  'glassrunner',
  'reaver',
  'marauder',
  'saboteur',
  'rider',
  'enforcer2',
  'signalman',
]);

/**
 * The rescued workers' sheets (npc.worker-a/-b): 0 carrying, 1 burdened walk, 2 cowering,
 * 3 freed, 4 cheering, 5 running home. Cells 0–4 face right; the running-home cell is drawn
 * running left (looking back over the shoulder).
 */
export const WORKER_RUN_CELL = 5;

/** Should a worker's cell be mirrored so it faces the way it moves (vx < 0: left)? */
export function workerFlip(cell: number, vx: number): boolean {
  if (vx === 0) return false;
  const drawnLeft = cell === WORKER_RUN_CELL;
  return vx < 0 ? !drawnLeft : drawnLeft;
}

const PHASE_INDEX = { startup: 0, active: 1, recovery: 2 } as const;

/**
 * Guo 2026-12-23 (M36e): Brandt's shield moves once the shield is gone (BATON-A 0 fast jab,
 * 1 backhand, 2 hip throw, 3 aerial interception, 5 recovery; LINE 2 low rod swipe,
 * 1 wrist control).
 */
const BRANDT_UNSHIELDED: Readonly<Record<string, { sheet: string; cells: Phased }>> = {
  'brandt-shield-push': { sheet: 'baton-a', cells: [5, 0, 5] },
  'brandt-edge-check': { sheet: 'baton-a', cells: [5, 1, 5] },
  'brandt-rod-jab': { sheet: 'baton-a', cells: [5, 0, 5] },
  'brandt-rod-string': { sheet: 'baton-a', cells: [0, 1, 5] },
  'brandt-joint-throw': { sheet: 'baton-a', cells: [2, 2, 5] },
  'brandt-low-sweep': { sheet: 'line', cells: [2, 2, 5] },
  'brandt-jump-strike': { sheet: 'baton-a', cells: [3, 3, 5] },
  'brandt-ground-restraint': { sheet: 'line', cells: [1, 1, 5] },
};

function phase(f: Fighter, a: ActionDef): 0 | 1 | 2 {
  return PHASE_INDEX[phaseOf(a, f.stateFrame + 1).phase];
}
const actionPhase = phase;

/** A phase's cell; a list of cells is spread evenly over that phase. */
function cellAt(list: Cells, f: Fighter, a: ActionDef): number {
  if (typeof list === 'number') return list;
  if (list.length <= 1) return list[0] ?? 0;
  const at = phaseOf(a, f.stateFrame + 1);
  return list[Math.min(list.length - 1, Math.floor(((at.at - 1) * list.length) / at.of))]!;
}

/** Filled cells of a sheet, in order. */
function filled(meta: SheetMeta): number[] {
  return meta.cells.flatMap((c, i) => (c ? [i] : []));
}

/** A cell of a looping animation (`fps` cells per second at 60 Hz). */
/** A hero running after a double tap and hold (the run keeps its direction in dirX/dirZ). */
export function isRunning(f: Fighter): boolean {
  return f.state === MoveState.Walk && (f.dirX !== 0 || f.dirZ !== 0);
}

function loop(meta: SheetMeta | undefined, frame: number, fps: number, cells?: number[]): number {
  const list = cells ?? (meta ? filled(meta) : [0]);
  if (list.length === 0) return 0;
  return list[Math.floor((frame * fps) / 60) % list.length]!;
}

/** The heroes' outfit: their Stage 1 and 2 clothes (base), or the Stage 3 outfit. */
export type HeroOutfit = 'base' | 's3';

/** Stage 3 armed walks, drawn in the Stage 3 outfit (no S3 twin needed). */
const S3_NATIVE_WALKS = new Set([
  // M32a: the saber walks (the modern heroes' plain SABER-WALK is the Stage 3 outfit).
  'saber-walk',
  'hike-walk',
  'axe-walk',
  'hammer-walk',
  'hookstaff-walk',
  // Guo 2026-12-01: the Stage 4 tool walks (Google Flow, flow_prompts_stage4_tool_walks.md).
  'baton-walk',
  'tireiron-walk',
]);

/**
 * M32a: the historical heroes (Stage 5) have one outfit: their sheets are drawn as they are
 * in every outfit setting (no base or S3 twins, every walk and run their own).
 */
const ONE_OUTFIT = new Set([
  'young-sheng-guo',
  'liang-zhen',
  'lin-lan',
  // M38b: the founders of the Wayfarer Watch (one outfit, spec §9).
  'kael',
  'soren',
  'chen-yue',
]);
/** M32a: the six-pose move sheets of the historical heroes, by phase (startup, active, recovery). */
const SIX_POSES: readonly [Cells, Cells, Cells] = [
  [0, 1],
  [2, 3],
  [4, 5],
];

export class SpritePicker {
  constructor(private readonly assets: AssetRegistry) {}

  private outfit: HeroOutfit = 'base';
  private m33: M33View | null = null;

  /** M33a: the custody, channel and zone view of this frame (null outside Reedwater rooms). */
  setM33(view: M33View | null): void {
    this.m33 = view;
  }

  private m34: M34View | null = null;

  /** M34b: the hold and case view of this frame (null outside Medicine Road rooms). */
  setM34(view: M34View | null): void {
    this.m34 = view;
  }

  private m36: M36CrewView | null = null;

  /** M36c: the Stage 6 crew view of this frame (null outside crew rooms). */
  setM36(view: M36CrewView | null): void {
    this.m36 = view;
  }

  private m37: M37PoseView | null = null;

  /** M37b: the survey holds and carrier jobs of this frame (null outside survey rooms). */
  setM37(view: M37PoseView | null): void {
    this.m37 = view;
  }

  private m38: M38PoseView | null = null;
  private m39: M39PoseView | null = null;

  /** M38c: the racket's jobs and Ren Qiao's disarm window (null outside Road Between rooms). */
  setM39(view: M39PoseView | null): void {
    this.m39 = view;
  }

  setM38(view: M38PoseView | null): void {
    this.m38 = view;
  }

  private riders: ReadonlyMap<number, RiderPose> = new Map();

  /** M34c: the gang bikes' strikes and kicks of this frame. */
  setRiders(view: ReadonlyMap<number, RiderPose>): void {
    this.riders = view;
  }

  /**
   * The heroes' outfit (M27): 's3' dresses them in the Stage 3 outfit, which the Stage 3
   * weapon and horse sheets are drawn in. A hero sheet with an S3 redraw
   * (`hero.<id>.s3.<key>`) is swapped for it; a Stage 1 or 2 armed walk without one counts
   * as missing, so the hero walks in the S3 walk with the weapon drawn in hand.
   */
  setOutfit(outfit: HeroOutfit): void {
    this.outfit = outfit;
  }

  /** Sheet and cell for a fighter on simulation frame `frame`, or null (no art: greybox). */
  fighter(f: Fighter, frame: number, boss?: BossView): SpriteFrame | null {
    if (f.team !== 'hero') return this.enemy(f, frame, boss);
    const pick = this.hero(f, frame);
    return pick ? { ...pick, sheet: this.dress(pick.sheet) ?? pick.sheet } : pick;
  }

  /**
   * The id drawn for `id` in the current outfit, or undefined when it has no art in it. M30
   * (the outfit matrix): in the base outfit a Stage 3 sheet with a base redraw
   * (`hero.<id>.base.<key>`) is swapped for it.
   */
  private dress(id: string): string | undefined {
    if (!id.startsWith('hero.')) return id;
    const dot = id.indexOf('.', 5);
    const rest = id.slice(dot + 1);
    if (rest.startsWith('s3.') || rest.startsWith('base.')) return id;
    if (ONE_OUTFIT.has(id.slice(5, dot))) return id;
    if (this.outfit === 'base') {
      const twin = `${id.slice(0, dot)}.base.${rest}`;
      return this.assets.sheet(twin) ? twin : id;
    }
    const twin = `${id.slice(0, dot)}.s3.${rest}`;
    if (this.assets.sheet(twin)) return twin;
    if (/^sheet\.[a-z-]+-walk$/.test(rest) && !S3_NATIVE_WALKS.has(rest.slice(6))) return undefined;
    // A run cycle in another outfit's clothes is never drawn: the faster walk stands in.
    if (rest === 'sheet.run') return undefined;
    return id;
  }

  private has(id: string): SheetMeta | undefined {
    const dressed = this.dress(id);
    return dressed === undefined ? undefined : this.assets.sheet(dressed)?.sheet;
  }

  private hero(f: Fighter, frame: number): SpriteFrame | null {
    const hero = HEROES[f.hero];
    if (!hero) return null;
    const base = `hero.${hero.id}`;
    const s = (key: string, cell: number): SpriteFrame | null =>
      this.has(`${base}.sheet.${key}`) ? { sheet: `${base}.sheet.${key}`, cell } : null;
    const meta = (key: string) => this.has(`${base}.sheet.${key}`);
    const weapon = f.wkit >= 0 ? WEAPONS[f.wkit] : undefined;
    // M28: a weapon no pose sheet shows keeps the plain poses; heldProp draws it in hand.
    const propOnly = weapon !== undefined && PROP_ONLY.has(weapon.id);
    const stance = weapon && !propOnly ? stanceOf(weapon, hero.id, (k) => !!meta(k)) : undefined;
    const staff = weapon?.melee === true && weapon.id !== 'service-lance' && !propOnly;
    // M28: carried food keeps the plain stance and walk (the parcel is drawn in hand by
    // heldProp); only the Stage 1 handwheel and other two-handed loads use the wheel carry.
    const wheel =
      weapon !== undefined &&
      !staff &&
      !stance &&
      !propOnly &&
      weapon.class !== 'provision' &&
      !THROWN_HELD[weapon.id];
    // M32a Field Protector Support: the supporter sits out the fight (SUPPORT 0, seated on a
    // crate, watching); a hero without the sheet stands in its idle.
    if (f.ext?.support) return s('support', 0) ?? s('idle', 0);
    // M33a live custody: the restraining hero kneels through RESTRAIN (0 the wrist, 1 the
    // strap, 2 wrapping, 3 checking) over the restraint.
    if (f.state === MoveState.Channel && this.m33?.restraining.has(f.id))
      return (
        s('restrain', Math.min(3, Math.floor(f.stateFrame / RESTRAIN_CELL_FRAMES))) ??
        s('breaker-pickup', 4)
      );
    // M37b: a survey hold (INSPECT: 0 crouching to point, 1 the latch, 2 the card compared,
    // 3 pressing the tag closed, 4 the open-palm mark).
    const survey = f.state === MoveState.Channel ? this.m37?.holds.get(f.id) : undefined;
    if (survey !== undefined) {
      const t = survey.share;
      const cell =
        survey.kind === 1
          ? t < 0.3
            ? 0
            : t < 0.65
              ? 1
              : 2
          : survey.kind === 4
            ? 3
            : survey.kind === 3
              ? 4
              : 2;
      return s('inspect', cell) ?? s('breaker-pickup', 4) ?? s('idle', 0);
    }
    // M34b: a Medicine Road hold (WORK by kind; the rack and the locker on CARGO).
    const work = f.state === MoveState.Channel ? this.m34?.work.get(f.id) : undefined;
    if (work !== undefined)
      return (
        (work >= 10 ? s('cargo', work - 10) : s('work', work)) ??
        s('breaker-pickup', 4) ??
        s('idle', 0)
      );
    // M34b: a case or the relief parcel in both hands (CARGO: 0 lift, 1 carry stance;
    // CARGO-WALK: the six-cell carry walk at walking pace).
    if (weapon?.class === 'objective') {
      if (f.state === MoveState.Pickup) return s('cargo', 0) ?? s('idle', 0);
      if (f.state === MoveState.Walk)
        return (
          s('cargo-walk', loop(meta('cargo-walk'), frame, 10)) ??
          s('walk', loop(meta('walk'), frame, 10))
        );
      if (f.state === MoveState.Idle) return s('cargo', 1) ?? s('idle', 0);
    }
    switch (f.state) {
      case MoveState.Attack: {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        if (!a) return s('idle', 0);
        const p = phase(f, a);
        const wp = propOnly
          ? undefined
          : (HERO_WEAPON_POSES[hero.id]?.[a.id] ?? WEAPON_POSES[a.id]);
        if (propOnly && a.pose.startsWith('weapon.')) return this.starter(hero.actions[0]!, p);
        // A hero without Stage 1 weapon sheets (the twins) swings with its neutral starter.
        // A weapon throw lets go on its first active frame (sim items.ts release): from then
        // on the weapon flies as its own item, so the hero's pose must not still draw it in
        // hand (two weapons on screen, Guo 2026-11-22). The throw pose shows the wind-up;
        // the release and recovery show the hero with empty hands.
        if (wp && a.pose.startsWith('weapon.') && p > 0 && a.category === 'weaponThrow')
          return s('idle', 0);
        if (wp && a.pose.startsWith('weapon.'))
          return (
            s(wp.sheet, wp.cells[p]) ??
            (wp.fallback ? s(wp.fallback.sheet, wp.fallback.cells[p]) : null) ??
            this.starter(hero.actions[0]!, p)
          );
        const wheelCells = wheel && FOUNDERS.has(hero.id) ? WHEEL_NORMALS[a.category] : undefined;
        if (wheelCells && meta('handwheel')) return s('handwheel', cellAt(wheelCells[p], f, a));
        const authored = HERO_POSES[hero.id]?.[a.id];
        const posed =
          authored && !this.has(`${base}.${authored.sheet}`) ? authored.fallback : authored;
        if (posed && this.has(`${base}.${posed.sheet}`)) {
          return { sheet: `${base}.${posed.sheet}`, cell: cellAt(posed.cells[p], f, a) };
        }
        const own = this.has(a.pose);
        // M32a: Sheng Guo's and Liang Zhen's move sheets are six-pose sequences (1 ready,
        // 2 wind-up, 3 strike, 4 held, 5 return, 6 ready; codex_prompts_stage5.md). Cells 0,
        // 1 and 5 alone never showed the strike, so the attacks read as a wave of the hand
        // (Guo 2026-12-06): the whole sequence plays over the action instead.
        if (own && ONE_OUTFIT.has(hero.id) && filled(own).length === 6)
          return { sheet: a.pose, cell: cellAt(SIX_POSES[p], f, a) };
        if (own) {
          const cells = filled(own);
          const cell =
            p === 0
              ? cells[0]!
              : p === 2
                ? cells[cells.length - 1]!
                : cells[Math.min(1, cells.length - 1)]!;
          return { sheet: a.pose, cell };
        }
        const shared = CATEGORY_POSES[a.category];
        if (shared) return s(shared.sheet, shared.cells[p]);
        return s('idle', 0);
      }
      case MoveState.Idle:
        if (stance && meta(stance.sheet)) return s(stance.sheet, stance.cell);
        if (staff && meta('staff-a')) return s('staff-a', 0);
        if (wheel && meta('handwheel')) return s('handwheel', 0);
        return s('idle', loop(meta('idle'), frame, 6));
      case MoveState.Walk: {
        // Double tap and hold (2026-11-18): a running hero (the run's direction is kept in
        // dirX/dirZ) uses the unarmed RUN sheet where delivered, otherwise every walk cycle
        // below plays faster.
        const running = isRunning(f);
        if (running && !weapon && meta('run')) return s('run', loop(meta('run'), frame, 14));
        const fps = running ? 17 : 10;
        // Armed walk cycles where delivered; otherwise step between the staff ready stance
        // and its mid-stride cell, and shift the handwheel carry between its two stances.
        // Stage 2 armed walk sheets where delivered; until then the plain walk cycle with
        // the weapon drawn in hand (heldProp), so the legs keep stepping.
        if (stance && meta(stance.walk)) return s(stance.walk, loop(meta(stance.walk), frame, fps));
        if (stance && meta(stance.sheet)) return s('walk', loop(meta('walk'), frame, fps));
        if (staff && meta('staff-walk'))
          return s('staff-walk', loop(meta('staff-walk'), frame, fps));
        if (wheel && meta('handwheel-walk'))
          return s('handwheel-walk', loop(meta('handwheel-walk'), frame, fps));
        if (staff && meta('staff-a')) return s('staff-a', loop(undefined, frame, fps / 2, [0, 1]));
        if (wheel && meta('handwheel'))
          return s('handwheel', loop(undefined, frame, fps / 2, [0, 3]));
        return s('walk', loop(meta('walk'), frame, fps));
      }
      case MoveState.Dash:
        return s('dash', f.stateFrame < 3 ? 0 : 1 + (Math.floor(f.stateFrame / 5) % 2));
      case MoveState.Air:
        return s('jump', f.vy > fx(3) ? 1 : f.vy < -fx(3) ? 3 : 2);
      case MoveState.Landing:
        return s('jump', 4);
      case MoveState.Guard:
        if (frame - f.defFrame < 10 && f.defEvent === 2 /* Exact */) return s('exact-counter', 0);
        // Guard into depth (G + W or G + S) shows the high guard: the crouched cell 2 read as
        // a low block, which the directional guard does not have (Guo, 2026-11-18).
        return s('guard', f.guardX === -f.facing ? 3 : 0);
      case MoveState.Blockstun:
        return s('guard', 1);
      case MoveState.GuardCrush:
        return s('guard', f.stateFrame < f.stun / 2 ? 4 : 5);
      case MoveState.Counter:
        return s('exact-counter', 2);
      case MoveState.CounterMiss:
        return s('guard', 5);
      case MoveState.Breaker:
        return s('breaker-pickup', f.stateFrame < 10 ? 0 : 1);
      case MoveState.Pickup:
        return s('breaker-pickup', f.stateFrame < f.stun / 2 ? 3 : 4);
      // M9 hold to interact (untying a worker, helping a partner up): the low reach pose.
      case MoveState.Channel:
        return s('breaker-pickup', 4);
      case MoveState.Grabbing:
        return s('grab-throw', 1);
      default:
        return this.reaction(f, s);
    }
  }

  /** The hero's neutral starter pose in a phase (fallback for missing weapon sheets). */
  private starter(a: ActionDef, p: 0 | 1 | 2): SpriteFrame | null {
    const own = this.has(a.pose);
    if (!own) return null;
    const cells = filled(own);
    const cell =
      p === 0
        ? cells[0]!
        : p === 2
          ? cells[cells.length - 1]!
          : cells[Math.min(1, cells.length - 1)]!;
    return { sheet: a.pose, cell };
  }

  private reaction(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
  ): SpriteFrame | null {
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        return s('hurt', f.stun > 20 ? 1 : 0);
      case MoveState.Launched:
        return s('hurt', f.vy > fx(1) ? 3 : f.vy < -fx(4) ? 5 : 4);
      case MoveState.Down:
        return s('knockdown', f.stateFrame < 6 ? 0 : 2);
      case MoveState.GetUp:
        return s('knockdown', f.stateFrame < f.stun / 2 ? 4 : 5);
      case MoveState.Recover:
        return s('jump', 4);
      case MoveState.Defeated:
        return s('knockdown', 2);
      default:
        return s('idle', 0);
    }
  }

  /**
   * M33a: the Reedwater cast where custody, a channel, a bike or the gate decides the pose;
   * undefined lets the shared enemy poses decide. The civilians, witnesses and the Council
   * team (noncombatant kits `rw-*`) walk on their WALK sheets and stand in their zone or
   * Council poses.
   */
  private reedwater(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    if (art.startsWith('rw-')) {
      const key = art.slice(3);
      const walk = this.has(`npc.rw-${key}.walk`);
      const at = (sheet: string, cell: number): SpriteFrame | null =>
        this.has(sheet) ? { sheet, cell } : null;
      const moving = f.state === MoveState.Walk || f.state === MoveState.Flee;
      if (moving && walk) return { sheet: `npc.rw-${key}.walk`, cell: loop(walk, frame, 9) };
      const zone = RW_ZONE_CELL[key];
      if (zone !== undefined)
        return (
          at(
            this.m33?.disrupted.has(f.id) ? 'npc.rw-zone-disrupted' : 'npc.rw-zone-states',
            zone,
          ) ?? (walk ? { sheet: `npc.rw-${key}.walk`, cell: 0 } : null)
        );
      // Council: 0 steward waving, 2 medic kneeling, 3 medic closing, 4 officer at the
      // wrist, 5 officer with the tablet.
      // The steward (no walk sheet) waves people through and sets a barrier while moving.
      if (key === 'steward')
        return at('npc.rw-council', moving ? loop(undefined, frame, 4, [0, 1]) : 0);
      if (key === 'medic') return at('npc.rw-council', 2);
      if (key === 'officer') return at('npc.rw-council', 5);
      return walk ? { sheet: `npc.rw-${key}.walk`, cell: 0 } : null;
    }
    const band = RW_BAND.has(art);
    const lieutenant = RW_LIEUTENANTS.has(art);
    const cassian = art === 'cassian';
    if (!band && !lieutenant && !cassian) return undefined;
    // Live custody. Lieutenants' HIT (HIT-CUSTODY): 2 Resolve broken, 3 seated restrained,
    // 4 medic check, 5 standing restrained, then CUSTODY-WALK. Cassian: HIT 4 Resolve broken
    // kneeling, 5 seated; CUSTODY 0 seated restrained, 1 medic check, 4 standing, then
    // CUSTODY-WALK. The band's group custody (HIT 3 kneeling, 4 seated restrained).
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const moving = f.state === MoveState.Walk || f.state === MoveState.Flee;
      const walk = this.has(`enemy.${art}.sheet.custody-walk`);
      switch (c.state) {
        case CustodyState.ResolveBroken:
        case CustodyState.ControlledIncapacitation:
          return cassian ? s('hit', c.state === CustodyState.ResolveBroken ? 4 : 5) : s('hit', 2);
        case CustodyState.RestraintProtected:
          return cassian ? s('custody', 0) : s('hit', 3);
        case CustodyState.Assessment:
          return cassian ? s('custody', 1) : s('hit', 4);
        case CustodyState.DocumentedCustody:
          return cassian ? s('custody', 4) : s('hit', 5);
        case CustodyState.HandedOff:
          if (moving && walk) return s('custody-walk', loop(walk, frame, 9));
          return cassian ? s('custody', 4) : s('hit', 5);
        case CustodyState.GroupSurrender:
          return s('hit', 3);
        case CustodyState.GroupSeated:
          return s('hit', 4);
        case CustodyState.GroupLeaving:
          return s('hit', 5);
        default:
          break;
      }
    }
    // Working a hostile channel (relay, winch, intimidation, barrier): the warning, then the
    // commit.
    const ch = RW_CHANNEL[art];
    const warn = this.m33?.working.get(f.id);
    if (ch && warn !== undefined && (f.state === MoveState.Idle || f.state === MoveState.Walk))
      return s(ch[0], warn ? ch[1] : ch[2]);
    // On the bike (2 x 2: RIDE loop; MOUNT-ATTACK 0 warning, 1 strike or braking sweep,
    // 2 pass, 3 upright or turn; DISMOUNT 0 the Disabled stall or wobble).
    const rider = f.ext?.rider;
    if (RW_RIDERS.has(art) && rider && rider.phase !== PassPhase.Dismounted) {
      if (f.state === MoveState.Attack) {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        const p = a ? phase(f, a) : 1;
        return s('mount-attack', p === 0 ? 0 : p === 2 ? 3 : 1);
      }
      if (rider.phase === PassPhase.Warn) return s('mount-attack', 0);
      if (f.state === MoveState.Hitstun || f.state === MoveState.Recoil)
        return s('mount-dismount', 0);
      if (rider.phase === PassPhase.Pass)
        return s('mount-ride', loop(undefined, frame, 8, [0, 1, 2, 3]));
      return s(
        'mount-ride',
        f.state === MoveState.Walk ? loop(undefined, frame, 6, [0, 1, 2, 3]) : 0,
      );
    }
    if (cassian && boss) {
      // The emergency gate interrupted (LASTGATE 4), the stagger (GUARD 4), the phase shift
      // (IDLE 3, the taunt).
      if (this.m33?.gate === GateState.Interrupted && f.state === MoveState.Hitstun)
        return s('lastgate', 4);
      if (boss.shift > 0) return s('idle', 3);
      if (boss.stagger > 0 && f.state !== MoveState.Launched && f.state !== MoveState.Down)
        return s('guard', 4);
      if (f.state === MoveState.Counter) return s('attack-b', 0);
      if (f.state === MoveState.Blockstun) return s('guard', 2);
    }
    switch (f.state) {
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', cassian ? 3 : 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('hit', cassian ? 2 : 1);
      case MoveState.Surrender:
        return s('hit', cassian ? 4 : band ? 3 : 2);
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.flee`) ?? this.has(`enemy.${art}.sheet.run`);
        if (run)
          return s(this.has(`enemy.${art}.sheet.flee`) ? 'flee' : 'run', loop(run, frame, 12));
        return undefined;
      }
      default:
        return undefined;
    }
  }

  /**
   * M36c: the Stage 6 roles where custody, a crew job, a district channel, a carried load or
   * the shield decides the pose; undefined lets the shared enemy poses decide.
   */
  private stage6(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
  ): SpriteFrame | null | undefined {
    if (!S6_ROLES.has(art)) return undefined;
    const moving = f.state === MoveState.Walk;
    // Group custody: kneeling with hands open (the courier's fob before him), then seated.
    const c = this.m33?.custody.get(f.id);
    if (c?.state === CustodyState.GroupSurrender) return s('hit', 3);
    if (c?.state === CustodyState.GroupSeated || c?.state === CustodyState.GroupLeaving)
      return s('hit', 4);
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        // The Retrieval Shield's HIT 0 and 1 draw the panel: once broken, GUARD 4 (no panel).
        if (art === 'retshield' && (f.ext?.gear?.[0] ?? 1) <= 0) return s('guard', 4);
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.GetUp:
      case MoveState.Recover:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 3);
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.flee`) ?? this.has(`enemy.${art}.sheet.walk`);
        return s(this.has(`enemy.${art}.sheet.flee`) ? 'flee' : 'walk', loop(run, frame, 12));
      }
      case MoveState.Breaker:
        if (art === 'striker') return s('attack', 5);
        break;
      default:
        break;
    }
    // The Retrieval Shield: braced (GUARD 0), the flank opened (1), the guard break (2); once
    // the panel is broken she fights without it (GUARD 4, the rod strike 5).
    if (art === 'retshield') {
      const broken = (f.ext?.gear?.[0] ?? 1) <= 0;
      if (f.state === MoveState.GuardCrush) return s('guard', f.stateFrame < f.stun / 2 ? 2 : 3);
      if (!broken && f.state === MoveState.Guard) return s('guard', 0);
      if (!broken && f.state === MoveState.Blockstun) return s('guard', 1);
      if (broken) {
        // Guo 2026-12-24: once broken the panel never comes back, in any state. HIT 0 and 1
        // and every WALK and IDLE cell draw it; GUARD 4 (fists), GUARD 5 (the rod strike) and
        // her FLEE run do not.
        switch (f.state) {
          case MoveState.Attack:
            return s('guard', 5);
          case MoveState.Walk: {
            const run = this.has('enemy.retshield.sheet.flee');
            if (run) return s('flee', loop(run, frame, 10));
            break;
          }
          default:
            return s('guard', 4);
        }
      }
    }
    if (art === 'gunner' && f.state === MoveState.Guard) return s('melee', 4);
    // A Striker with a load: CARRY 2 standing with it, CARRY-WALK while it moves.
    if (this.m36?.carrying.has(f.id)) {
      const walk = this.has(`enemy.${art}.sheet.carry-walk`);
      if (moving && walk) return s('carry-walk', loop(walk, frame, 9));
      if (f.state === MoveState.Idle) return s('carry', 2);
    }
    const w = this.m36?.work.get(f.id);
    if (w && w.at && (f.state === MoveState.Idle || f.state === MoveState.Walk)) {
      const t = w.share;
      if (w.kind === JOB.Pickup) return s('carry', t < 0.45 ? 0 : t < 0.9 ? 1 : 2);
      if (w.kind === 'device' && art === 'hijacktech')
        return s('channel', t < 0.12 ? 0 : t < 0.3 ? 1 : t > 0.85 ? 3 : 2);
      if (w.kind === 'cargo' && art === 'gunner') return s('auto', 3);
      if (w.kind === JOB.Recover && art === 'recspec') return s('recover', t < 0.5 ? 0 : 1);
      if (w.kind === JOB.Restart && art === 'recspec') return s('recover', 3);
      if (w.kind === JOB.Breach && art === 'breacher')
        return s('channel', t < 0.15 ? 0 : t < 0.6 ? 1 : 2);
      if (w.kind === JOB.Place && art === 'courier') return s('attack', 4);
    }
    if (this.m36?.holding === f.id && art === 'breacher' && f.state === MoveState.Idle)
      return s('channel', 3);
    return undefined;
  }

  /**
   * M39c: the Stage 7 cleanup crew where custody, a marked job, the Shield Escort's panel or
   * the Suppressor's empty magazine decides the pose; undefined lets the shared enemy poses
   * decide (attacks, idle, walk).
   */
  private stage7(
    f: Fighter,
    art: string,
    sheet: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
  ): SpriteFrame | null | undefined {
    // M39d playtest (Guo 2026-12-28): the Suppressor drops his automatic when his morale
    // breaks; without it his hit, surrender, custody and flee pictures show no gun or strap.
    const unarmed = art === 'suppressor' && f.item === 0;
    const s = (key: string, cell: number) =>
      unarmed &&
      (key === 'hit' || key === 'flee') &&
      this.has(`enemy.suppressor.sheet.${key}-unarmed`)
        ? sheet(`${key}-unarmed`, cell)
        : sheet(key, cell);
    const c = this.m33?.custody.get(f.id);
    if (c?.state === CustodyState.GroupSurrender) return s('hit', 3);
    if (c?.state === CustodyState.GroupSeated) return s('hit', 4);
    if (c) return s('hit', 5);
    const broken = art === 'escort' && (f.ext?.gear?.[0] ?? 1) <= 0;
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        if (broken) return s('guard', 5);
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.GetUp:
      case MoveState.Recover:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 3);
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.flee`) ?? this.has(`enemy.${art}.sheet.walk`);
        return s(this.has(`enemy.${art}.sheet.flee`) ? 'flee' : 'walk', loop(run, frame, 12));
      }
      default:
        break;
    }
    // The Shield Escort: braced behind the panel, jolted, the guard break; without the panel
    // he fights with the rod (GUARD 3, 4) and walks on his flee cycle (the panel never returns).
    if (art === 'escort') {
      if (f.state === MoveState.GuardCrush) return s('guard', 2);
      if (!broken && f.state === MoveState.Guard) return s('guard', 0);
      if (!broken && f.state === MoveState.Blockstun) return s('guard', 1);
      if (broken) {
        if (f.state === MoveState.Attack) return s('guard', 4);
        if (f.state === MoveState.Walk) {
          const run = this.has('enemy.escort.sheet.flee');
          if (run) return s('flee', loop(run, frame, 14));
        }
        if (f.state === MoveState.Guard || f.state === MoveState.Blockstun) return s('guard', 3);
        return s('guard', 5);
      }
    }
    // M40d: the Shield Controller braced behind the folding panel (FIELD 1), jolted (2), the
    // guard break (3); with the panel's Guard spent he guards bare-handed (FIELD 5) and walks
    // on his flee cycle (the panel never returns).
    if (art === 'shieldctl') {
      const spent = (f.ext?.gear?.[0] ?? 1) <= 0;
      if (f.state === MoveState.GuardCrush) return s('field', 3);
      if (f.state === MoveState.Guard) return s('field', spent ? 5 : 1);
      if (f.state === MoveState.Blockstun) return s('field', spent ? 5 : 2);
      if (spent && f.state === MoveState.Walk) {
        const run = this.has('enemy.shieldctl.sheet.flee');
        if (run) return s('flee', loop(run, frame, 14));
      }
    }
    // M40d: the Command Anchor's link: the command (LINK 1), holding it lit (2, now and then
    // her hand at the beacon, 0), the beacon dark after a break (3) or spent (4).
    const link = art === 'cmdanchor' ? this.m39?.links?.get(f.id) : undefined;
    // Guo 2026-12-29: she walks with her legs (WALK), the link shown only when she stands.
    if (link !== undefined && f.state === MoveState.Idle) {
      if (link === 1) return s('link', 1);
      if (link === 2) return s('link', Math.floor(frame / 90) % 3 === 0 ? 0 : 2);
      if (link === 3) return s('link', 4);
    }
    // M40d: a Compact member's warned channel at a site (CHANNEL: step up, the work loop, back).
    const pj = this.m39?.jobs.get(f.id);
    if (pj && pj.kind === PK_CHANNEL_JOB && pj.working && this.has(`enemy.${art}.sheet.channel`)) {
      const t = pj.share;
      return s('channel', t < 0.08 ? 0 : t > 0.94 ? 3 : Math.floor(frame / 20) % 2 === 0 ? 1 : 2);
    }
    // The Suppressor's magazine is empty: the empty automatic held level, magazine out (AIM 4),
    // then back on the strap (AIM 5) whenever he stands.
    if (art === 'suppressor' && this.m39?.empty.has(f.id) && f.state === MoveState.Idle)
      return s('aim', f.stateFrame < 60 ? 4 : 5);
    const j = this.m39?.jobs.get(f.id);
    if (j && j.working && (f.state === MoveState.Idle || f.state === MoveState.Walk)) {
      const t = j.share;
      // Work cells: step up, the steady loop of the two middle cells, standing back at the end.
      const work = (a: number, b: number) =>
        t < 0.08 ? 0 : t > 0.94 ? 5 : Math.floor(frame / 20) % 2 === 0 ? a : b;
      switch (j.kind) {
        case HLJOB.Erasure:
        case HLJOB.Corrupt:
          if (art === 'suppressor') return s('channel', work(1, 2));
          break;
        case HLJOB.Accelerate:
          if (art === 'eraser') return s('channel', work(1, 2));
          break;
        case HLJOB.Route:
          if (art === 'grabber') return s('channel', work(1, 2));
          break;
        case HLJOB.Suppress:
        case HLJOB.Freight:
        case HLJOB.Barrier:
          if (art === 'disabler') return s('channel', work(1, 2));
          break;
        case HLJOB.Command:
          if (art === 'cntrcpt') return s('command', t < 0.3 ? 0 : t < 0.7 ? 1 : 2);
          break;
        default:
          break;
      }
    }
    if (art === 'credcourier' && f.state === MoveState.Idle) return s('walk', 0);
    return undefined;
  }

  /**
   * Guo 2026-12-24: once the shield breaks (gear 0 at zero) it disappears in every state.
   * NOSHIELD: 0 idle, 1 low stance (rising), 2 pole or baton block, 3 and 4 hit, 5 down;
   * NOSHIELD-ATTACK keeps the cells of ATTACK (the shield bash becomes the shaft shove);
   * NOSHIELD-WALK and NOSHIELD-FLEE are the walk and the run. Custody keeps its own poses,
   * and the surrender keeps HIT 4 (kneeling, hands raised).
   */
  private noShield(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
  ): SpriteFrame | null | undefined {
    if ((f.ext?.gear?.[0] ?? 1) > 0) return undefined;
    if (!this.has(`enemy.${art}.sheet.noshield`)) return undefined;
    if (this.m33?.custody.get(f.id)) return undefined;
    const hits = NOSHIELD[art]!.hits;
    // The Toll Enforcer's route block (a Reedwater channel) without the shield: NOSHIELD-ATTACK
    // 5, the baton held across, until that sheet arrives the pole or baton block (NOSHIELD 2).
    const working = this.m33?.working.get(f.id);
    if (RW_CHANNEL[art] && working !== undefined)
      if (f.state === MoveState.Idle || f.state === MoveState.Walk)
        return s('noshield-attack', 5) ?? s('noshield', 2);
    switch (f.state) {
      case MoveState.Idle:
      case MoveState.Pickup:
        return s('noshield', 0);
      case MoveState.Walk: {
        const walk = this.has(`enemy.${art}.sheet.noshield-walk`);
        return walk ? s('noshield-walk', loop(walk, frame, 9)) : s('noshield', 0);
      }
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.noshield-flee`);
        return run ? s('noshield-flee', loop(run, frame, 12)) : s('noshield', 0);
      }
      case MoveState.Guard:
      case MoveState.Blockstun:
      case MoveState.GuardCrush:
      case MoveState.Breaker:
      case MoveState.CounterMiss:
        return s('noshield', 2);
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        return s('noshield', f.stun > 20 || f.stateFrame >= 6 ? hits[1] : hits[0]);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('noshield', 5);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('noshield', 1);
      case MoveState.Surrender:
        return s('hit', 4);
      case MoveState.Attack:
      case MoveState.Grabbing:
      case MoveState.Counter: {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        const own = a ? ENEMY_POSES[art]?.[a.id] : undefined;
        if (!a || !own || !this.has(`enemy.${art}.sheet.noshield-attack`)) return s('noshield', 2);
        const cell = cellAt(own.cells[phase(f, a)], f, a);
        const recover = NOSHIELD[art]!.recover;
        return s('noshield-attack', cell === 5 && recover !== undefined ? recover : cell);
      }
      default:
        return s('noshield', 0);
    }
  }

  /**
   * M37b: the Decoy Carrier (CARRY: 0 crouching to the case, 1 lifting, 2 standing with the
   * compact case, 3 the safe drop, 4 the Rough Transfer heave, 5 the long case; CARRY-WALK and
   * LONG-WALK while carrying; HIT: 0, 1 hits, 2 down, 3 surrender, 4 group custody seated, 5
   * restrained; FLEE). Undefined lets the shared enemy poses decide.
   */
  private decoyCarrier(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
  ): SpriteFrame | null | undefined {
    const c = this.m33?.custody.get(f.id);
    if (c?.state === CustodyState.GroupSurrender) return s('hit', 3);
    if (c?.state === CustodyState.GroupSeated || c?.state === CustodyState.GroupLeaving)
      return s('hit', 4);
    if (c) return s('hit', 5);
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.GetUp:
      case MoveState.Recover:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 3);
      case MoveState.Flee: {
        const run = this.has('enemy.decoycarrier.sheet.flee');
        return run ? s('flee', loop(run, frame, 12)) : undefined;
      }
      default:
        break;
    }
    // Standing: the IDLE sheet's two standing cells (the shared enemy poses name sheets she
    // has not got, so she vanished while standing; Guo 2026-12-23).
    const idle = s('idle', Math.floor(frame / 40) % 2);
    const j = this.m37?.carriers.get(f.id);
    if (!j) {
      const walk = this.has('enemy.decoycarrier.sheet.walk');
      if (f.state === MoveState.Walk && walk) return s('walk', loop(walk, frame, 10));
      return idle;
    }
    const long = j.shell === 'long';
    // A long case is lifted and shoved standing (CARRY cell 5): the crouch and shove cells hold
    // a compact case, and the case drawn over the hands must be the one on the floor (Guo
    // 2026-12-23).
    if (long && (j.phase === 1 || j.phase === 3)) return s('carry', 5);
    if (j.phase === 1) return s('carry', j.share < 0.5 ? 0 : 1);
    if (j.phase === 3) return s('carry', 4);
    if (j.phase === 2) {
      const key = long ? 'long-walk' : 'carry-walk';
      const walk = this.has(`enemy.decoycarrier.sheet.${key}`);
      if (f.state === MoveState.Walk && walk) return s(key, loop(walk, frame, 9));
      return s('carry', long ? 5 : 2);
    }
    const walk = this.has('enemy.decoycarrier.sheet.walk');
    if (f.state === MoveState.Walk && walk) return s('walk', loop(walk, frame, 10));
    return idle;
  }

  /**
   * M37c: a salvage-ring role where custody, a hit or its job decides the pose (the Hook
   * Runner's MACHINE: 0 shutter chain, 1 lever, 2 hooking the case, 3 the drag; the Equipment
   * Guard's GUARD: 0 high, 1 low, 2 braced, 3 break, 4 panel dropped, 5 forearms; the Case
   * Rigger's HARNESS: 0 clip, 1 winch, 2 taut, 3 interrupted, and HAUL-WALK; the Forger's
   * SLEEVE: 0 unroll, 1 slide, 2 press). Undefined lets the shared enemy poses decide.
   */
  /**
   * M38c: the racket (custody, the channels at the truck and the tailgate, the carry, the marked
   * shove, the whistle call), Ren Qiao (STAFF, DISARM, EMPTY, GUARD, HIT, CUSTODY) and Chen Yue
   * at her check (her own WORK, WALK and IDLE). Undefined lets ENEMY_POSES and IDLE_SHEETS decide.
   */
  private roadBetween(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk || f.state === MoveState.Flee;
    if (art === 'rb-chen') {
      const walk = this.has('hero.chen-yue.sheet.walk');
      if (moving && walk) return { sheet: 'hero.chen-yue.sheet.walk', cell: loop(walk, frame, 9) };
      const c = this.m33?.medics.get(f.id);
      if (c?.state === CustodyState.Assessment && this.has('hero.chen-yue.sheet.work'))
        return { sheet: 'hero.chen-yue.sheet.work', cell: 0 };
      return this.has('hero.chen-yue.sheet.idle')
        ? { sheet: 'hero.chen-yue.sheet.idle', cell: 0 }
        : null;
    }
    if (art === 'renqiao') return this.renQiao(f, s, frame, boss);
    const c = this.m33?.custody.get(f.id);
    if (c?.state === CustodyState.GroupSurrender) return s('hit', 3);
    if (c?.state === CustodyState.GroupSeated || c?.state === CustodyState.GroupLeaving)
      return s('hit', 4);
    if (c) return s('hit', 5);
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.GetUp:
      case MoveState.Recover:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 3);
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.flee`);
        return run ? s('flee', loop(run, frame, 12)) : undefined;
      }
      default:
        break;
    }
    if (f.state === MoveState.Attack) return undefined;
    // The Crate Lifter with a crate in both arms (CARRY-RUN; CARRY 2 standing).
    if (art === 'cratelifter' && this.m34?.carrying.has(f.id)) {
      const run = this.has('enemy.cratelifter.sheet.carry-run');
      if (moving && run) return s('carry-run', loop(run, frame, 12));
      return s('carry', 2);
    }
    const ch = this.m34?.gang.get(f.id);
    if (ch && (f.state === MoveState.Idle || f.state === MoveState.Walk)) {
      const t = ch.share;
      // At the truck: the open palm (the demand), then the stamp; the Staff Guide's pry push.
      if (ch.target === 'vehicle' && art === 'passtout') return s('attack', t < 0.6 ? 5 : 4);
      if (ch.target === 'vehicle' && art === 'staffguide') return s('attack', t < 0.6 ? 3 : 4);
      if (ch.target === 'case' && art === 'cratelifter') return s('carry', t < 0.5 ? 0 : 1);
    }
    const j = this.m38?.jobs.get(f.id);
    if (j && j.working && (f.state === MoveState.Idle || f.state === MoveState.Walk)) {
      const t = j.share;
      if (j.kind === 2) return s('signal', t < 0.15 ? 0 : loop(undefined, frame, 8, [1, 2]));
      if (art === 'passtout') return s('attack', t < 0.7 ? 5 : 0);
      if (art === 'staffguide') return f.item !== 0 ? s('attack', 4) : s('attack', 5);
      if (art === 'whistle') return s('signal', t < 0.7 ? 5 : 2);
    }
    // The Staff Guide empty-handed: hands open (ATTACK 5), the FLEE run as her walk.
    if (art === 'staffguide' && f.item === 0) {
      const run = this.has('enemy.staffguide.sheet.flee');
      if (moving && run) return s('flee', loop(run, frame, 10));
      if (f.state === MoveState.Idle) return s('attack', 5);
    }
    const walk = this.has(`enemy.${art}.sheet.walk`);
    if (moving && walk) return s('walk', loop(walk, frame, 10));
    return undefined;
  }

  /** M38c: Ren Qiao where her phase, the disarm window or custody decides the pose. */
  private renQiao(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk || f.state === MoveState.Flee;
    // Live custody: HIT 4 the Resolve kneel, 5 hands up; CUSTODY 0 kneeling, 1 strapped wrists,
    // 2 seated on the stone, 3 the blanket, 4 the cup (Chen's tea), 5 standing ready.
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has('enemy.renqiao.sheet.custody-walk');
      switch (c.state) {
        case CustodyState.ResolveBroken:
          return s('hit', 4);
        case CustodyState.ControlledIncapacitation:
          return s('hit', 5);
        case CustodyState.RestraintProtected:
          return s('custody', c.age < 30 ? 0 : 1);
        case CustodyState.Assessment: {
          const t = c.age / CUSTODY.assessment;
          return s('custody', t < 0.3 ? 2 : t < 0.65 ? 3 : 4);
        }
        case CustodyState.DocumentedCustody:
          return s('custody', 4);
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        default:
          return s('custody', 2);
      }
    }
    const phase = boss?.phase ?? 0;
    const armed = f.item !== 0;
    // The warned disarm: jarred, knocked from her grip, reaching after it, turning back empty.
    const jar = this.m38?.jarred ?? -1;
    if (jar >= 0) return s('disarm', Math.min(3, Math.floor(jar / 10)));
    if (boss && boss.shift > 0 && phase === 0) {
      const n = Math.floor(((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames));
      return s('disarm', Math.max(0, Math.min(5, n)));
    }
    const down = f.state === MoveState.Launched || f.state === MoveState.Down;
    if (boss && boss.stagger > 0 && !down) return armed ? s('hit', 1) : s('guard', 5);
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
        // HIT 0 and 1 hold the staff; without it she reels back empty-handed (GUARD 5).
        return armed ? s('hit', f.stateFrame < 6 ? 0 : 1) : s('guard', 5);
      case MoveState.GuardCrush:
        return s('guard', armed ? 3 : 5);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('hit', 3);
      case MoveState.Surrender:
        return s('hit', 4);
      case MoveState.Guard:
        return s('guard', armed ? (f.guardZ > 0 ? 2 : f.guardZ < 0 ? 1 : 0) : 4);
      case MoveState.Blockstun:
        return s('guard', armed ? 0 : 4);
      case MoveState.Breaker:
      case MoveState.Counter:
      case MoveState.CounterMiss:
        return armed ? s('staff-a', 5) : s('empty', 5);
      case MoveState.Walk:
      case MoveState.Flee: {
        const key = armed ? 'walk' : 'walk-empty';
        const walk = this.has(`enemy.renqiao.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      case MoveState.Idle:
      case MoveState.Pickup:
      case MoveState.PhaseShift:
        return armed ? undefined : s('empty', 5);
      default:
        return undefined;
    }
  }

  private ringRole(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
  ): SpriteFrame | null | undefined {
    const c = this.m33?.custody.get(f.id);
    if (c?.state === CustodyState.GroupSurrender) return s('hit', 3);
    if (c?.state === CustodyState.GroupSeated || c?.state === CustodyState.GroupLeaving)
      return s('hit', 4);
    if (c) return s('hit', 5);
    const broken = (f.ext?.gear?.[0] ?? 1) <= 0;
    // The Equipment Guard without her panel: HIT 0 and 1 draw it (Guo 2026-12-24: it came
    // back while she was grabbed), so she takes hits and grabs in her forearm guard.
    const bare = art === 'eqguard' && broken;
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        if (bare) return s('guard', 5);
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.GetUp:
      case MoveState.Recover:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 3);
      case MoveState.Flee: {
        const run = this.has(`enemy.${art}.sheet.flee`);
        return run ? s('flee', loop(run, frame, 12)) : undefined;
      }
      case MoveState.Guard:
        if (art === 'eqguard') return s('guard', broken ? 5 : f.guardZ !== 0 ? 1 : 0);
        break;
      case MoveState.Blockstun:
        if (art === 'eqguard') return s('guard', broken ? 5 : 2);
        break;
      case MoveState.GuardCrush:
        if (art === 'eqguard') return s('guard', 3);
        break;
      default:
        break;
    }
    // Without her panel: forearms, and the mallet run and swing of her FLEE sheet (every ATTACK
    // and WALK cell draws the panel).
    if (f.state === MoveState.Attack)
      return bare ? (f.stateFrame < 6 ? s('guard', 5) : s('flee', 0)) : undefined;
    const walk = this.has(`enemy.${art}.sheet.${bare ? 'flee' : 'walk'}`);
    const moving = f.state === MoveState.Walk;
    // The Rigger hauling a clipped case on the rope.
    const carry = this.m37?.carriers.get(f.id);
    if (art === 'caserigger' && carry) {
      const haul = this.has('enemy.caserigger.sheet.haul-walk');
      if (haul) return s('haul-walk', moving ? loop(haul, frame, 9) : 0);
    }
    const j = this.m37?.ring?.get(f.id);
    // The pull: he walks backwards dragging the hooked case.
    if (j && j.phase === 2 && j.kind === 1 && art === 'hookrunner') return s('machine', 3);
    if (j && j.phase === 1) {
      const t = j.share;
      if (j.kind === 1 && art === 'hookrunner') return s('machine', 2);
      // At the shutter's lever (Guo 2026-12-24: the chain cell read as hooking overhead).
      if (j.kind === 2 && art === 'hookrunner') return s('machine', 1);
      if (j.kind === 3 && art === 'caserigger') return s('harness', t < 0.25 ? 0 : t < 0.8 ? 1 : 2);
      if (j.kind === 4 && art === 'forger') return s('sleeve', t < 0.3 ? 0 : t < 0.75 ? 1 : 2);
      // A marked route block: the ready stance (the Brawler beckons).
      if (j.kind === 5) return art === 'eqguard' ? s('guard', broken ? 5 : 0) : s('attack', 5);
    }
    if (moving && walk) return s(bare ? 'flee' : 'walk', loop(walk, frame, 10));
    if (bare) return s('guard', 5);
    return undefined;
  }

  /**
   * M37c: Ivo Serrin where his phase, the lift or custody decides the pose (CASE-BREAK through
   * the shift out of Reinforced Inventory; LIFT: 0 the gate lever, 1 pulling it, 2 the step onto
   * the platform, 3 a foot in the cage, 4 the interrupted stagger, 5 the brake; WALK with the
   * case, WALK-BAR, WALK-EMPTY; GUARD: 0 case, 1 case exact, 2 bar, 3 bar exact, 4 empty,
   * 5 breaker; HIT 4 the Resolve kneel, 5 palms raised; CUSTODY 0 bound, 1 assessed, 2 standing,
   * 3 looking at the case, 4 quiet, 5 ready to go). Undefined lets ENEMY_POSES decide.
   */
  private ivo(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk;
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has('enemy.ivo.sheet.custody-walk');
      switch (c.state) {
        case CustodyState.ResolveBroken:
          return s('hit', 4);
        case CustodyState.ControlledIncapacitation:
          // HIT 5 (palms raised) is drawn smaller than his other cells (Guo 2026-12-24).
          return s('hit', 4);
        case CustodyState.RestraintProtected:
          return s('custody', 0);
        case CustodyState.Assessment:
          return s('custody', c.age / CUSTODY.assessment < 0.5 ? 1 : 2);
        case CustodyState.DocumentedCustody:
          return s('custody', 3);
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        default:
          return s('custody', 4);
      }
    }
    const phase = boss?.phase ?? 0;
    const caseUp = phase === 0 && (f.ext?.gear?.[0] ?? 1) > 0;
    const armed = f.item !== 0;
    if (boss && boss.shift > 0 && phase === 0) {
      const n = Math.floor(((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames));
      return s('case-break', Math.max(0, Math.min(5, n)));
    }
    const down = f.state === MoveState.Launched || f.state === MoveState.Down;
    if (boss && boss.stagger > 0 && !down) return armed ? s('hit', 1) : s('guard', 5);
    const lift = this.m37?.lift;
    if (phase === 2 && lift) {
      if (lift.lift === 4 && f.state === MoveState.Hitstun) return s('lift', 4);
      if (lift.lift === 2) return s('lift', lift.step === 0 ? 1 : lift.step === 1 ? 2 : 3);
      if (lift.lift === 3) {
        const walk = this.has('enemy.ivo.sheet.walk-empty');
        return moving && walk ? s('walk-empty', loop(walk, frame, 9)) : s('lift', 5);
      }
      if (lift.lift === 1 && !moving) return s('lift', 0);
    }
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.GuardCrush:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('hit', 3);
      case MoveState.Surrender:
        return s('hit', 4);
      case MoveState.Guard:
        return s('guard', caseUp ? 0 : armed ? 2 : 4);
      case MoveState.Blockstun:
        return s('guard', caseUp ? 1 : armed ? 3 : 4);
      case MoveState.Breaker:
      case MoveState.Counter:
      case MoveState.CounterMiss:
        return s('guard', 5);
      case MoveState.Walk:
      case MoveState.Flee: {
        const key = caseUp ? 'walk' : armed ? 'walk-bar' : 'walk-empty';
        const walk = this.has(`enemy.ivo.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      case MoveState.Idle:
      case MoveState.Pickup:
      case MoveState.PhaseShift:
        if (caseUp) return undefined;
        return armed ? s('bar-a', 0) : s('final', phase >= 3 ? 5 : 0);
      default:
        return undefined;
    }
  }

  /**
   * M39d: Silas Kern where custody, his phase, the panel, Last Redaction or his raised hand decides
   * the pose. SHIELD-BREAK through the shift out of Controlled Access (0 lit, 1 dark, 2 folded,
   * 3 arm shaken, 4 baton guard, 5 ready without the panel); EMITTERS 2 the forearm button as a
   * lane is warned, 3 the flat raised hand; REDACTION 0 the key, 1 the lever, 2 the button, 3 the
   * stopped stagger, 4 recovering; GUARD 0 behind the panel, 1 panel snapped forward, 2 counter
   * push, 3 forearm guard, 4 the arms-wide burst, 5 recovery; HIT 0 head, 1 body, 2 down, 3 one
   * knee, 4 the disarm (kneeling, the baton slid ahead), 5 hands raised; CUSTODY 0 seated,
   * 1 wrists held out, 2 strapped, 3 standing bound, 4 answering, 5 ready to be led; WALK with the
   * panel, WALK-CLOSED without, CUSTODY-WALK. Undefined lets ENEMY_POSES decide.
   */
  private silas(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk;
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has('enemy.silas.sheet.custody-walk');
      switch (c.state) {
        case CustodyState.ResolveBroken:
        case CustodyState.ControlledIncapacitation:
          return s('hit', 4);
        case CustodyState.RestraintProtected:
          return s('custody', c.age < CUSTODY.restraint / 2 ? 1 : 2);
        case CustodyState.Assessment:
          return s('custody', c.age / CUSTODY.assessment < 0.5 ? 2 : 0);
        case CustodyState.DocumentedCustody:
          return s('custody', c.age < 60 ? 3 : 4);
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        default:
          return s('custody', 0);
      }
    }
    const part = boss?.phase ?? 0;
    const panel = part === 0 && (f.ext?.gear?.[0] ?? 1) > 0;
    const v = this.m39?.silas;
    if (boss && boss.shift > 0 && part === 0) {
      const n = Math.floor(((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames));
      return s('shield-break', Math.max(0, Math.min(5, n)));
    }
    const down = f.state === MoveState.Launched || f.state === MoveState.Down;
    if (v && part === 2 && v.stoppedAt >= 0 && f.state === MoveState.Hitstun)
      return s('redaction', f.stateFrame < 50 ? 3 : 4);
    if (boss && boss.stagger > 0 && !down) return s('shield-break', 3);
    if (v && part === 2 && v.purge === 2 && !down) return s('redaction', Math.min(2, v.step));
    if (v && v.suppress === 1 && !down && f.state !== MoveState.Hitstun) return s('emitters', 3);
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.GuardCrush:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('hit', 3);
      case MoveState.Surrender:
        return s('hit', 5);
      case MoveState.Guard:
        return s('guard', panel ? 0 : 3);
      case MoveState.Blockstun:
        return s('guard', panel ? 1 : 3);
      case MoveState.Breaker:
        return s('guard', 4);
      case MoveState.Counter:
      case MoveState.CounterMiss:
        return s('guard', panel ? 2 : 5);
      case MoveState.Attack: {
        if (panel) return undefined;
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        if (a?.id !== 'silas-grab-throw' && a?.id !== 'silas-low-sweep') return undefined;
        const p = phase(f, a);
        const hit = a.id === 'silas-grab-throw' ? 4 : 1;
        return s('closedfile', p === 1 ? hit : 2);
      }
      case MoveState.Walk:
      case MoveState.Flee: {
        const key = panel ? 'walk' : 'walk-closed';
        const walk = this.has(`enemy.silas.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      case MoveState.Idle:
      case MoveState.Pickup:
      case MoveState.PhaseShift:
        if (panel) return undefined;
        if (v?.warned && part === 1) return s('emitters', 2);
        return part >= 3 ? s('closedfile', 2) : s('shield-break', 5);
      default:
        return undefined;
    }
  }

  /**
   * M40e: Rhea Calder where custody, a break or the phase decides the pose (Batch B2). CUSTODY:
   * 0 seated being checked, 1 wrists out, 2 strapped, 3 standing bound, 4 the stand-down order,
   * 5 ready to be led; HIT: 0 head, 1 body, 2 down on one elbow, 3 Resolve broken on both knees,
   * 5 sitting back; GEAR-BREAK: 0 the bracer, 2 the deflector, 4 the stabilizer (the stagger),
   * 5 standing with the dark pieces; BATON-DRAW through the shift into Baton Directive; COUNTER:
   * 0 high guard, 1 Exact Block, 2 the counter palm, 3 low guard (Last Order), 4 the Combo Breaker;
   * the walks: WALK,
   * BATON-WALK in Baton Directive, CUSTODY-WALK. Undefined lets ENEMY_POSES decide.
   */
  private rhea(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk;
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has('enemy.rhea.sheet.custody-walk');
      switch (c.state) {
        case CustodyState.ResolveBroken:
        case CustodyState.ControlledIncapacitation:
          return s('hit', 3);
        case CustodyState.RestraintProtected:
          return s('custody', c.age < CUSTODY.restraint / 2 ? 1 : 2);
        case CustodyState.Assessment:
          return s('custody', c.age / CUSTODY.assessment < 0.5 ? 0 : 2);
        case CustodyState.DocumentedCustody:
          return s('custody', c.age < 60 ? 3 : 4);
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        default:
          return s('custody', 0);
      }
    }
    const part = boss?.phase ?? 0;
    const down = f.state === MoveState.Launched || f.state === MoveState.Down;
    // Drawing the baton through the shift into Baton Directive.
    if (boss && boss.shift > 0 && part === 0) {
      const n = Math.floor(((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames));
      return s('baton-draw', Math.max(0, Math.min(5, n)));
    }
    if (boss && boss.stagger > 0 && !down) {
      const gear = f.ext?.gear ?? [];
      const broken = gear.filter((g) => g <= 0).length;
      return s('gear-break', broken >= 3 ? 4 : broken === 2 ? 2 : 0);
    }
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.GuardCrush:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return part === 0 ? s('vector-b', 4) : s('hit', 2);
      case MoveState.Surrender:
        return s('hit', 5);
      case MoveState.Guard:
        return s('counter', part === 2 ? 3 : 0);
      case MoveState.Blockstun:
        return s('counter', 1);
      case MoveState.Breaker:
        return s('counter', 4);
      case MoveState.Counter:
      case MoveState.CounterMiss:
        return s('counter', f.state === MoveState.Counter ? 2 : 5);
      case MoveState.Walk:
      case MoveState.Flee: {
        const key = part === 1 ? 'baton-walk' : 'walk';
        const walk = this.has(`enemy.rhea.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      case MoveState.Idle:
      case MoveState.Pickup:
      case MoveState.PhaseShift:
        if (part === 1) return s('baton-draw', 5);
        if (part === 2) return s('lastorder', 0);
        return undefined;
      default:
        return undefined;
    }
  }

  /**
   * M36d: Hollis Brandt where his record, custody or the phase decides the pose (the shield
   * sheets in Control the Perimeter, the baton after it); undefined lets ENEMY_POSES decide.
   */
  private brandt(
    f: Fighter,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk;
    // Live custody: HIT 4 kneeling with the rod dropping, 5 hands raised; CUSTODY 0 bound,
    // 1 helped up, 2 on the crate, 3 wrists out for the pulse, 4 confirming quietly, 5 ready.
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has('enemy.brandt.sheet.custody-walk');
      switch (c.state) {
        case CustodyState.ResolveBroken:
          return s('hit', 4);
        case CustodyState.ControlledIncapacitation:
          return s('hit', 5);
        case CustodyState.RestraintProtected:
          return s('custody', 0);
        case CustodyState.Assessment: {
          const t = c.age / CUSTODY.assessment;
          return s('custody', t < 0.25 ? 1 : t < 0.5 ? 2 : 3);
        }
        case CustodyState.DocumentedCustody:
          return s('custody', 4);
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        default:
          break;
      }
    }
    const phase = boss?.phase ?? 0;
    const shield = phase === 0 && (f.ext?.gear?.[0] ?? 1) > 0;
    const r = boss?.brandt;
    const now = boss?.frame ?? frame;
    // The shield breaks (SHIELD-BREAK: cracked, shaking it off, falling, stepping over,
    // settling, the phase-2 stance) through the transition into Reclaim the Assets.
    if (boss && boss.shift > 0 && phase === 0) {
      const n = Math.floor(((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames));
      return s('shield-break', Math.max(0, Math.min(5, n)));
    }
    // Guo 2026-12-23: a Stagger Break draws his body stagger (HIT 1) whatever he was doing; the
    // shared boss rule asks for a STAGGER sheet he does not have, so he vanished in it.
    const down = f.state === MoveState.Launched || f.state === MoveState.Down;
    if (boss && boss.stagger > 0 && !down) return s('hit', f.state === MoveState.GetUp ? 3 : 1);
    // Into Cut the Line he pulls the earpiece (LINE 0) instead of the shield idle.
    if (boss && boss.shift > 0 && phase === 1) return s('line', 0);
    if (r) {
      if (r.tossAt >= 0 && now - r.tossAt < BRANDT.toss) return s('recover', 3);
      if (phase === 2 && r.line >= 0 && now - r.line < BRANDT.order) return s('line', 0);
      // Guo 2026-12-23 (M36e): the run to the gate held one running picture while he slid
      // along; he has no run sheet, so he takes the baton walk at a running pace.
      if (r.extract === BrandtExtract.Run && moving) {
        const run = this.has('enemy.brandt.sheet.walk-baton');
        return run ? s('walk-baton', loop(run, frame, 15)) : s('extract', 0);
      }
      if (r.extract === BrandtExtract.Completed && now < r.defendUntil) return s('extract', 4);
      if (r.extract === BrandtExtract.Interrupted && f.state === MoveState.Hitstun)
        return s('extract', f.stateFrame < 20 ? 2 : 3);
      if (f.special === Special.Recover && f.state === MoveState.Attack) return s('recover', 0);
    }
    // Guo 2026-12-23 (M36e): the shield can break before his Health reaches the phase line;
    // his shield moves then draw the baton moves nearest them (never a second shield).
    if (f.state === MoveState.Attack && !shield && f.action >= 0) {
      const a = kitOf(f)?.actions[f.action];
      const swap = a ? BRANDT_UNSHIELDED[a.id] : undefined;
      if (a && swap) return s(swap.sheet, cellAt(swap.cells[actionPhase(f, a)]!, f, a));
    }
    switch (f.state) {
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
        return s('hit', f.stateFrame < 6 ? 0 : 1);
      case MoveState.Launched:
        return s('hit', 2);
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 3);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s(phase === 2 ? 'line' : 'guard', phase === 2 ? 5 : 5);
      case MoveState.Surrender:
        return s('hit', 5);
      case MoveState.Guard:
        return s('guard', shield ? 0 : 1);
      case MoveState.Blockstun:
        return s('guard', shield ? 0 : 2);
      case MoveState.Breaker:
        return s('guard', 3);
      case MoveState.Counter:
      case MoveState.CounterMiss:
        return s('guard', 4);
      case MoveState.GuardCrush:
        return s('hit', 1);
      case MoveState.Walk: {
        const key = shield ? 'walk' : 'walk-baton';
        const walk = this.has(`enemy.brandt.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      case MoveState.Idle:
      case MoveState.Pickup:
        if (!shield) return s(phase === 2 ? 'extract' : 'baton-a', 5);
        return undefined;
      case MoveState.PhaseShift:
        return s(phase === 1 ? 'baton-a' : 'guard', 5);
      case MoveState.Flee: {
        // Guo 2026-12-23 (M36e): never the shield walk once the shield is gone.
        const key = shield ? 'walk' : 'walk-baton';
        const walk = this.has(`enemy.brandt.sheet.${key}`);
        return walk ? s(key, loop(walk, frame, 9)) : undefined;
      }
      default:
        // Guo 2026-12-23 (M36e): a state with no pose of its own fell back to the shield idle
        // after the shield broke (he held a second shield); without it, the baton stance.
        if (!shield && f.state !== MoveState.Attack)
          return s(phase === 2 ? 'extract' : 'baton-a', 5);
        return undefined;
    }
  }

  /**
   * M34c: *The Medicine Road* road gang, Luo Jian and Deng Hao where custody, a channel, a
   * bike or the baton decides the pose; undefined lets the shared enemy poses decide.
   */
  private medicineRoad(
    f: Fighter,
    art: string,
    s: (key: string, cell: number) => SpriteFrame | null,
    frame: number,
    boss?: BossView,
  ): SpriteFrame | null | undefined {
    const moving = f.state === MoveState.Walk || f.state === MoveState.Flee;
    // Deng Hao (NPC-MR-DENGHAO: 0 kneeling at the pulse, 1 penlight, 2 bag open, 3 notepad,
    // 4 gesture, 5 ready): he checks the seated leader, then writes the admission down.
    if (art === 'mr-denghao') {
      const walk = this.has('npc.mr-denghao.walk');
      if (moving && walk) return { sheet: 'npc.mr-denghao.walk', cell: loop(walk, frame, 9) };
      const c = this.m33?.medics.get(f.id);
      const cell =
        c?.state === CustodyState.Assessment
          ? c.age < CUSTODY.assessment * 0.7
            ? 0
            : 1
          : c?.state === CustodyState.DocumentedCustody
            ? 3
            : 5;
      return this.has('npc.mr-denghao') ? { sheet: 'npc.mr-denghao', cell } : null;
    }
    const luo = art === 'luojian';
    const band = MR_BAND.has(art);
    if (!luo && !band) return undefined;
    // Live custody. Luo: HIT 4 Resolve broken, 5 sitting, hands open; CUSTODY 0 seated and
    // strapped, 1 assessed, 2 the admission, 3 getting up, 4 standing, 5 ready, then
    // CUSTODY-WALK. The gang's group custody: HIT 3 kneeling, 4 seated; they never slide.
    const c = this.m33?.custody.get(f.id);
    if (c) {
      const walk = this.has(`enemy.${art}.sheet.custody-walk`);
      switch (c.state) {
        case CustodyState.ResolveBroken:
          return s('hit', 4);
        case CustodyState.ControlledIncapacitation:
          return s('hit', 5);
        case CustodyState.RestraintProtected:
          return s('custody', 0);
        case CustodyState.Assessment:
          return s('custody', c.age < CUSTODY.assessment / 2 ? 0 : 1);
        case CustodyState.DocumentedCustody: {
          const t = c.age / CUSTODY.documentation;
          return s('custody', t < 0.6 ? 2 : t < 0.8 ? 3 : 4);
        }
        case CustodyState.HandedOff:
          return moving && walk ? s('custody-walk', loop(walk, frame, 9)) : s('custody', 5);
        case CustodyState.GroupSurrender:
          return s('hit', 3);
        case CustodyState.GroupSeated:
          return s('hit', 4);
        case CustodyState.GroupLeaving:
          return s('hit', 5);
        default:
          break;
      }
    }
    // A Snatcher with a case runs on her carry cycle; a role at its channel shows the warning,
    // the work and the commit.
    if (moving && this.m34?.carrying.has(f.id)) {
      const run = this.has(`enemy.${art}.sheet.carry-run`);
      if (run) return s('carry-run', loop(run, frame, 12));
    }
    const ch = this.m34?.gang.get(f.id);
    if (ch && (f.state === MoveState.Idle || f.state === MoveState.Walk)) {
      const t = ch.share;
      if (ch.target === 'vehicle' && art === 'roadbuilder')
        return s('attack', t < 0.35 ? 0 : t < 0.94 ? 1 : 2);
      if (ch.target === 'obstruction' && art === 'roadbuilder')
        return s('build', t < 0.3 ? 0 : t < 0.55 ? 1 : loop(undefined, frame, 4, [1, 2]));
      if (ch.target === 'case' && art === 'casesnatch') return s('snatch', t < 0.7 ? 0 : 1);
      if (ch.target === 'loose' && art === 'towchain')
        return s('chain', t < 0.5 ? 0 : t < 0.7 ? 1 : loop(undefined, frame, 4, [2, 3]));
    }
    // The bikes (2 x 2: RIDE loop; MOUNT-ATTACK 0 the raised warning, 1 the passing strike,
    // 2 the braking lean, 3 the barrier kick; DISMOUNT 0 foot down, 1 to 3 beside the bike).
    const r = f.ext?.rider;
    if (r?.gang && r.phase !== PassPhase.Dismounted) {
      if (r.phase === PassPhase.Warn) return s('mount-attack', 0);
      if (r.phase === PassPhase.Pass) {
        if (r.gang.hold > 0 || r.gang.lean > 0) return s('mount-attack', 2);
        const pose = this.riders.get(f.id);
        if (pose) return s('mount-attack', pose === 'kick' ? 3 : 1);
        return s('mount-ride', loop(undefined, frame, 8, [0, 1, 2, 3]));
      }
      return s('mount-ride', 0);
    }
    if (gangDismounting(f)) {
      if (f.state === MoveState.GetUp) return s('mount-dismount', 3);
      return s('mount-dismount', f.stateFrame < 12 ? 0 : f.stateFrame < 32 ? 1 : 2);
    }
    if (luo && boss) {
      // The baton is in his hands in Baton Interception only; before it hangs on his belt.
      const armed = f.item !== 0;
      const bare = boss.phase >= 2 || (boss.phase === 1 && !armed);
      const moved = f.state === MoveState.Launched || f.state === MoveState.Down;
      if (boss.shift > 0) {
        // Losing the baton (DISARM, six beats) leads into Cornered Leader; the first shift is
        // the taunt of his IDLE sheet.
        if (boss.phase >= 1) {
          const n = Math.floor(
            ((boss.shiftFrames - boss.shift) * 6) / Math.max(1, boss.shiftFrames),
          );
          return s('disarm', Math.max(0, Math.min(5, n)));
        }
        return s('idle', 3);
      }
      if (boss.stagger > 0 && !moved) return s('guard', 4);
      switch (f.state) {
        case MoveState.Idle:
        case MoveState.Pickup:
          if (bare) return s('fists-a', loop(undefined, frame, 3, [0, 5]));
          break;
        case MoveState.Walk: {
          const walk = this.has(`enemy.${art}.sheet.walk-unarmed`);
          if (bare && walk) return s('walk-unarmed', loop(walk, frame, 9));
          break;
        }
        case MoveState.Guard:
          return s('guard', bare ? 1 : 0);
        case MoveState.Blockstun:
          return s('guard', bare ? 2 : 0);
        case MoveState.Counter:
          if (f.action < 0) return s('fists-a', 0);
          break;
        case MoveState.Breaker:
          return s('guard', 3);
        case MoveState.GuardCrush:
          return s('guard', f.stateFrame < f.stun / 2 ? 4 : 5);
        case MoveState.CounterMiss:
          return s('guard', 5);
        default:
          break;
      }
    }
    switch (f.state) {
      case MoveState.Launched:
      case MoveState.Down:
      case MoveState.Defeated:
        return s('hit', 2);
      case MoveState.GetUp:
      case MoveState.Recover:
        return s('hit', luo ? 3 : 1);
      case MoveState.Surrender:
        return s('hit', luo ? 4 : 3);
      default:
        return undefined;
    }
  }

  private enemy(f: Fighter, frame: number, boss?: BossView): SpriteFrame | null {
    const kit = ENEMIES[f.hero];
    if (!kit) return null;
    // M35a (AC-12): the Pressed Recruit draws his own sheets, the training kit the Sparring
    // Partner's (the recruit's until the partner's are approved); M19 variants their base kit's.
    const art = enemyArt(kit.id, kit.art, (id) => !!this.has(id));
    const base = `enemy.${art}.sheet`;
    const s = (key: string, cell: number, drawnLeft = false): SpriteFrame | null =>
      this.has(`${base}.${key}`) ? { sheet: `${base}.${key}`, cell, drawnLeft } : null;
    // M32a: Qiao Lan, a story actor (never fought): her run (npc.s5-qiao.walk) while she
    // moves, else standing alert (QIAO-WARNING 1).
    if (art === 'qiao') {
      const run = this.has('npc.s5-qiao.walk');
      if ((f.state === MoveState.Walk || f.state === MoveState.Flee) && run)
        return { sheet: 'npc.s5-qiao.walk', cell: loop(run, frame, 12) };
      return this.has('npc.s5-qiao.sheet') ? { sheet: 'npc.s5-qiao.sheet', cell: 1 } : null;
    }
    const isBoss = boss !== undefined && boss.id === f.id;
    const p2 = isBoss && boss.phase >= 1;
    // M27: the Stage 3 HIT sheet stands in for REACT (same cells 0-4).
    const hitSheet = !this.has(`${base}.react`) && this.has(`${base}.hit`);
    const react = p2 && this.has(`${base}.react-p2`) ? 'react-p2' : hitSheet ? 'hit' : 'react';
    // Guo 2026-11-29: Mara holds the Recovery Hook only in Recovery Hook Control; after the
    // jam she fights with the short handle (DEFENSE 4) and her hand (5). The HIT cells 0-2
    // and DEFENSE 0-3 show the whole hook, so a disarmed Mara flinches with her arms thrown out
    // (BRAKE 3) or, hit hard, holds her head (HIT 5).
    const maraHook = art === 'mara' && f.item !== 0 && !(isBoss && boss.phase >= 1);
    const exitSheet = p2 && this.has(`${base}.exit-p2`) ? 'exit-p2' : 'exit';
    const exit = EXIT_CELLS[art] ?? EXIT_DEFAULT;
    const look = isBoss ? (boss.look ?? 1) : 1;
    // Guo 2026-12-27: Rovan with his saber out of his hands in Convoy Weapon Control (the
    // pole already lies on the road): no picture may show either weapon.
    const rovanBare = art === 'rovan' && look === 2 && f.item === 0;
    const idle =
      // M32a: the False Merchant in disguise (IDLE 0 and 1, his own disguised walk) and Rovan
      // in his Last Stand: empty hands, his rough guard (LASTSTAND-A 5). Guo 2026-12-27: IDLE 5
      // (coat off) and IDLE 0 (pole and saber) were shown here, so he changed outfits between
      // standing and fighting (every Last Stand, hit and capture picture keeps the coat) and
      // walked with the hook pole he had lost long before.
      art === 'merchant' && f.ext?.disguised
        ? { sheet: 'idle', idle: [0, 1], walk: [0] }
        : art === 'rovan' && look === 3
          ? { sheet: 'laststand-a', idle: [5], walk: [5] }
          : // Guo 2026-12-27: knocked out of his hands, the saber lies on the road too: his
            // rough guard with empty hands (LASTSTAND-A 5).
            rovanBare
            ? { sheet: 'laststand-a', idle: [5], walk: [5] }
            : // In Convoy Weapon Control his pole lies on the road as evidence: the saber-only
              // idle and walk (#293, #294; SABER-IDLE 0 idle, 1 and 5 idle beats, 2 taunt,
              // 3 command, 4 guard), not the IDLE and WALK that carry the pole (Guo
              // 2026-12-06). Guo 2026-12-27: so once the pole is knocked out of his hands.
              art === 'rovan' && (look === 2 || f.item === 0) && this.has(`${base}.saber-idle`)
              ? { sheet: 'saber-idle', idle: [0, 1, 0, 5], walk: [0] }
              : // M31a: Kael in Burdened Resolve (jacket tied round the waist) rests between
                // exchanges.
                art === 'kael' && look === 3 && this.has(`${base}.resolve`)
                ? { sheet: 'resolve', idle: [4], walk: [4] }
                : look === 3 && this.has(`${base}.scorched`)
                  ? { sheet: 'scorched', idle: [0], walk: [1] }
                  : look >= 2 && this.has(`${base}.unbound-idle-walk`)
                    ? { sheet: 'unbound-idle-walk', idle: [0, 1], walk: [2, 3, 4, 5] }
                    : art === 'marauder' && f.item === 0 && this.has(`${base}.disarm`)
                      ? { sheet: 'disarm', idle: [3], walk: [3] }
                      : // M27: Garran without the Hookstaff stands in his forearm guard.
                        art === 'garran' && f.item === 0 && this.has(`${base}.defense`)
                        ? { sheet: 'defense', idle: [4], walk: [4, 5] }
                        : // M30: Mara with the short handle (Pry-Bar Clinch), then her desperation
                          // stance (Brake Release); with the hook she uses her idle and walk.
                          art === 'mara' && isBoss && boss.phase >= 2 && this.has(`${base}.brake`)
                          ? { sheet: 'brake', idle: [4], walk: [4] }
                          : art === 'mara' && (f.item === 0 || (isBoss && boss.phase >= 1))
                            ? { sheet: 'hook-jam', idle: [5], walk: [5] }
                            : (IDLE_SHEETS[art] ?? {
                                sheet: 'idle-walk',
                                idle: [0, 1],
                                walk: [2, 3, 4, 5],
                              });
    // Guo 2026-12-24: a broken shield never comes back, in any state (the NOSHIELD sheets).
    const ns = NOSHIELD[art] ? this.noShield(f, art, s, frame) : undefined;
    if (ns !== undefined) return ns;
    // M33a Reedwater: custody, channels, bikes and Cassian's gate (else the shared poses).
    const rw = this.reedwater(f, art, s, frame, isBoss ? boss : undefined);
    if (rw !== undefined) return rw;
    // M34c The Medicine Road: the road gang, Luo Jian and Deng Hao.
    const mr = this.medicineRoad(f, art, s, frame, isBoss ? boss : undefined);
    if (mr !== undefined) return mr;
    // M36d: Hollis Brandt (custody, the shield, his recovery, the order, the extraction).
    const br = art === 'brandt' ? this.brandt(f, s, frame, isBoss ? boss : undefined) : undefined;
    if (br !== undefined) return br;
    // M37b: the Decoy Carrier (pickup, carry, Rough Transfer, custody, flight).
    // M38c: the pass racket, Ren Qiao and Chen Yue's check.
    const rb =
      RB_ROLES.has(art) || art === 'renqiao' || art === 'rb-chen'
        ? this.roadBetween(f, art, s, frame, isBoss ? boss : undefined)
        : undefined;
    if (rb !== undefined) return rb;
    const vs = art === 'decoycarrier' ? this.decoyCarrier(f, s, frame) : undefined;
    if (vs !== undefined) return vs;
    // M37c: the salvage ring's roles (jobs, guard, custody) and Ivo Serrin.
    const rr = VS_ROLES.has(art) ? this.ringRole(f, art, s, frame) : undefined;
    if (rr !== undefined) return rr;
    const iv = art === 'ivo' ? this.ivo(f, s, frame, isBoss ? boss : undefined) : undefined;
    if (iv !== undefined) return iv;
    // M39d: Silas Kern (custody, the panel, the emitters, Last Redaction, Closed File).
    const sk = art === 'silas' ? this.silas(f, s, frame, isBoss ? boss : undefined) : undefined;
    if (sk !== undefined) return sk;
    // M40e: Rhea Calder (custody, the breaks, the baton drawn, Last Order, her walks).
    const rh = art === 'rhea' ? this.rhea(f, s, frame, isBoss ? boss : undefined) : undefined;
    if (rh !== undefined) return rh;
    // M36c Stage 6: the crew and the retrieval team (custody, jobs, channels, the shield).
    const s6 = this.stage6(f, art, s, frame);
    if (s6 !== undefined) return s6;
    // M39c Stage 7: the cleanup crew (custody, the marked jobs, the panel, the empty magazine).
    const s7 = S7_ROLES.has(art) ? this.stage7(f, art, s, frame) : undefined;
    if (s7 !== undefined) return s7;
    // M27: the Mounted Raider on its bandit horse (2 x 2 mounted sheets: ride = gallop,
    // steer into depth, hard halt, circling; attack = wind-up, strike, riding past low,
    // pointing) until its Stability runs out and it dismounts.
    const rider = f.ext?.rider;
    if (art === 'pursuer' && rider && rider.phase !== PassPhase.Dismounted) {
      // M31a Bike Pursuer (RIDE: 0 fast, 1 steering, 2 braking, 3 cruising; ATTACK: 0 lane
      // swerve warning, 1 shove, 2 side kick, 3 blocking the lane; DISMOUNT: 0 wobbling,
      // 1 stepping off, 2 bike laid down, 3 fists up beside it).
      if (f.state === MoveState.Attack) {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        return s('mount-attack', a && phase(f, a) === 0 ? 0 : a?.id === 'front-kick' ? 2 : 1);
      }
      if (rider.phase === PassPhase.Warn) return s('mount-attack', 0);
      if (rider.phase === PassPhase.Pass) return s('mount-ride', loop(undefined, frame, 4, [0, 1]));
      if (f.state === MoveState.Hitstun || f.state === MoveState.Recoil)
        return s('mount-dismount', 0);
      return s('mount-ride', f.state === MoveState.Walk ? loop(undefined, frame, 6, [0, 1]) : 3);
    }
    // M32a: the Mounted Raider (MOUNT-ATTACK: 0 charging, 1 strike, 2 angled pass, 3 pulling
    // away) and Rovan's Mounted Road-Cutter (MOUNT-CHARGE: 0 lowering the pole, 1 charging,
    // 2 angled pass, 3 withdrawal feint); both ride on MOUNT-RIDE (walk, trot, turn, halt)
    // and MOUNT-GALLOP (four-frame canter), and flinch on MOUNT-DISMOUNT 0.
    if ((art === 'raidrider' || art === 'rovan') && rider && rider.phase !== PassPhase.Dismounted) {
      const atk = art === 'rovan' ? 'mount-charge' : 'mount-attack';
      if (f.state === MoveState.Attack) {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        const p = a ? phase(f, a) : 1;
        const sweep = a?.id === 'rovanpole-sweep' || a?.id === 'rider-pole-sweep';
        return s(atk, p === 0 ? 0 : p === 2 ? 3 : sweep ? 2 : 1);
      }
      if (rider.phase === PassPhase.Warn) return s(atk, 0);
      if (f.state === MoveState.Hitstun || f.state === MoveState.Recoil)
        return s('mount-dismount', 0);
      const moving = rider.phase === PassPhase.Pass || f.state === MoveState.Walk;
      if (moving && this.has(`${base}.mount-gallop`))
        return s('mount-gallop', loop(undefined, frame, 10, [0, 1, 2, 3]));
      if (rider.phase === PassPhase.Pass) return s(atk, 1) ?? s('mount-ride', 1);
      return s('mount-ride', moving ? loop(undefined, frame, 6, [0, 1]) : 3);
    }
    // M32a Rovan Kest: the safe dismount into Convoy Weapon Control (MOUNT-DISMOUNT 0-3)
    // and the coat coming off into the Last Stand (IDLE 5); his capture (CAPTURE: 0 one knee,
    // 1 letting the saber fall, 2 hands raised, 3 kneeling to be bound, 4 seated bound,
    // 5 seated, head lowered; the forced capture starts down) and the Stagger (HIT 2).
    if (art === 'rovan' && isBoss) {
      // The shift out of the mounted phase starts after he is already off the horse (the
      // dismount knocks him down first), so MOUNT-DISMOUNT drew the horse back under him
      // (Guo 2026-12-06): he stands and points the raiders on (IDLE 3) instead.
      // Guo 2026-12-27: he keeps his coat (IDLE 5, coat off, is never shown: he lost it, then
      // fought and ran off in it). Into the Last Stand, or withdrawing disarmed: the rough guard;
      // withdrawing armed, he points the raiders on (SABER-IDLE 3).
      if (boss.shift > 0) {
        if (boss.phase === 0) return s('idle', 3);
        return f.item === 0 || !boss.withdrawing
          ? (s('laststand-a', 5) ?? s('idle', 3))
          : (s('saber-idle', 3) ?? s('idle', 3));
      }
      if ((boss.capture ?? 0) > 0 && f.state === MoveState.Surrender) {
        const age = boss.captureAge ?? f.stateFrame;
        if (boss.capture === 1)
          return s('capture', age < 30 ? 0 : age < 80 ? 1 : age < 150 ? 2 : age < 230 ? 3 : 4);
        return age < 40 ? s('hit', 3) : s('capture', age < 120 ? 3 : age < 240 ? 4 : 5);
      }
      if (boss.stagger > 0 && f.state !== MoveState.Launched && f.state !== MoveState.Down)
        return s('hit', 2);
    }
    if (art === 'rider3' && rider && rider.phase !== PassPhase.Dismounted) {
      if (f.state === MoveState.Attack) {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        return s('mount-attack', a && phase(f, a) === 0 ? 0 : 1);
      }
      if (rider.phase === PassPhase.Warn) return s('mount-attack', 3);
      // Riding (the pass across the arena is the only time it moves): the four-frame GALLOP
      // loop where delivered (2026-11-18: before, the pass held the single riding-past pose,
      // so the legs never moved); otherwise the riding-past pose.
      const moving = rider.phase === PassPhase.Pass || f.state === MoveState.Walk;
      if (moving && this.has(`${base}.mount-gallop`))
        return s('mount-gallop', loop(undefined, frame, 10, [0, 1, 2, 3]));
      if (rider.phase === PassPhase.Pass) return s('mount-attack', 2) ?? s('mount-ride', 0);
      return s('mount-ride', f.state === MoveState.Walk ? loop(undefined, frame, 6, [0, 2]) : 3);
    }
    if (isBoss && boss.shift > 0 && art === 'garran') {
      // M27: Garran casts the Hookstaff aside, then points up to the winch and braces.
      const half = boss.shift > boss.shiftFrames / 2;
      // Guo 2026-11-25: when a hero took the Hookstaff, he must not cast aside a second one.
      if (boss.phase === 0 && f.item === 0) return s('defense', half ? 5 : 4);
      return boss.phase === 0
        ? s('hook-b', half ? 4 : 5)
        : (s('winch', half ? 3 : 4) ?? s(idle.sheet, 0));
    }
    if (isBoss && (boss.capture ?? 0) > 0 && f.state === MoveState.Surrender && art === 'garran') {
      // M27 capture (CAPTURE: 0 disarmed, 1 Resolve break on one knee, 2 hands raised,
      // 3 restrained standing, 4 seated, 5 medical check); the forced capture starts down.
      const age = boss.captureAge ?? f.stateFrame;
      if (boss.capture === 1) return s('capture', age < 30 ? 1 : age < 90 ? 2 : age < 180 ? 3 : 4);
      return age < 40 ? s('hit', 3) : s('capture', age < 120 ? 3 : age < 240 ? 4 : 5);
    }
    if (isBoss && boss.stagger > 0 && art === 'garran' && f.state !== MoveState.Launched)
      if (f.state !== MoveState.Down) return s('hit', 5);
    // M30 Mara Venn: the hook jams and the collar gives way (Recovery Hook Control to
    // Pry-Bar Clinch), then she turns to the brake lever (Brake Release); her capture
    // (CAPTURE: 0 Resolve break, 1 hands raised, 2 restrained standing, 3 medical check,
    // 4 blanket, 5 led away; the forced capture starts down) and the dizzy stagger.
    if (art === 'mara' && isBoss) {
      if (boss.shift > 0) {
        const n = Math.min(5, Math.floor(((boss.shiftFrames - boss.shift) * 6) / boss.shiftFrames));
        return boss.phase === 0
          ? s('hook-jam', n)
          : (s('brake', n < 3 ? 0 : 4) ?? s(idle.sheet, 0));
      }
      if ((boss.capture ?? 0) > 0 && f.state === MoveState.Surrender) {
        const age = boss.captureAge ?? f.stateFrame;
        if (boss.capture === 1)
          return s('capture', age < 30 ? 0 : age < 90 ? 1 : age < 180 ? 2 : 3);
        return age < 40 ? s('hit', 3) : s('capture', age < 120 ? 2 : age < 240 ? 3 : 4);
      }
      if (boss.stagger > 0 && f.state !== MoveState.Launched && f.state !== MoveState.Down)
        return s('hit', 5);
    }
    // M31a Kael Rell: into Chain Control he waves his crew back (IDLE 4), into Burdened
    // Resolve the long stare (RESOLVE 5); his capture (CAPTURE: 0 Resolve broken on both
    // knees, 1 open hands raised, 2 standing, 3 restraints, 4 blanket, 5 seated in custody;
    // the forced capture starts down) and the Stagger (HIT 2).
    if (art === 'kael' && isBoss) {
      if (boss.shift > 0) return boss.phase === 0 ? s('idle', 4) : s('resolve', 5);
      if ((boss.capture ?? 0) > 0 && f.state === MoveState.Surrender) {
        const age = boss.captureAge ?? f.stateFrame;
        if (boss.capture === 1)
          return s('capture', age < 40 ? 0 : age < 100 ? 1 : age < 160 ? 2 : age < 240 ? 3 : 4);
        return age < 40 ? s('hit', 3) : s('capture', age < 120 ? 3 : age < 240 ? 4 : 5);
      }
      if (boss.stagger > 0 && f.state !== MoveState.Launched && f.state !== MoveState.Down)
        return s('hit', 2);
    }
    // M31a rivals: standing at the Resolve floor (HIT 5) until they withdraw.
    if (RIVALS.has(art) && (f.ext?.floorAt ?? 0) > 0 && f.state === MoveState.Idle)
      return s('hit', 5);
    if (isBoss && boss.shift > 0) {
      // Phase transition: the PHASE sheet plays through once over the shift.
      const meta = this.has(`${base}.phase`);
      const last = meta ? Math.max(0, filled(meta).length - 1) : 5;
      const n = Math.min(
        last,
        Math.floor(((boss.shiftFrames - boss.shift) * (last + 1)) / boss.shiftFrames),
      );
      return s('phase', Math.max(0, n)) ?? s(idle.sheet, 0);
    }
    if (isBoss && (boss.capture ?? 0) > 0 && f.state === MoveState.Surrender) {
      // M19 capture: the Resolve surrender (kneel, open hands, raise, restrained) or the
      // forced capture (collapse, the short last attempt, spent, restrained).
      const age = boss.captureAge ?? f.stateFrame;
      if (boss.capture === 1) {
        const cell = age < 30 ? 0 : age < 60 ? 1 : age < 120 ? 2 : 3;
        return s('exit-surrender', cell) ?? s(exitSheet, exit.surrender);
      }
      const cell = age < 20 ? 0 : age < 60 ? 1 : age < 80 ? 2 : age < 150 ? 3 : 4;
      return s('exit-capture', cell) ?? s(exitSheet, exit.kneel);
    }
    if (isBoss && boss.stagger > 0 && f.state !== MoveState.Launched && f.state !== MoveState.Down)
      return s('stagger', f.stateFrame < 20 ? 0 : loop(undefined, frame, 3, [1, 2]));
    switch (f.state) {
      case MoveState.Idle:
      case MoveState.Pickup:
        return s(idle.sheet, loop(undefined, frame, 3, idle.idle));
      case MoveState.Walk:
        // Guo 2026-12-27: Rovan with empty hands (his saber knocked away) walks on his
        // empty-handed run, or its stand-in (see Flee).
        if (rovanBare || (art === 'rovan' && look === 3)) {
          const bare = this.has(`${base}.withdraw-empty`);
          if (bare) return s('withdraw-empty', loop(bare, frame, 9));
          return s('laststand-b', loop(undefined, frame, 8, [2, 1]));
        }
        // M19 Lockstep Escort: the screening steps of the Stage 2 Enforcer.
        if (f.order === 2 && this.has(`${base}.stance`))
          return s('stance', loop(undefined, frame, 4, [3, 4]));
        {
          // M22 walk cycles drawn on their own sheet: the Road Rider on foot, the disarmed
          // Marauder, Marek's Scorched Claim and Predator Unbound, and the Stage 2 approach
          // walks (EW01-EW08) whose IDLE-WALK walk poses never swap the legs. Kits without
          // one (Stage 1) keep the walk poses of their idle sheet.
          // M30: Mara after the jam (short handle) walks on WALK-HANDLE (Guo 2026-11-29).
          const own =
            art === 'merchant' && f.ext?.disguised
              ? 'disguise-walk'
              : idle.sheet === 'saber-idle' && this.has(`${base}.saber-walk`)
                ? 'saber-walk'
                : art === 'mara' && (idle.sheet === 'hook-jam' || idle.sheet === 'brake')
                  ? 'walk-handle'
                  : idle.sheet === 'disarm'
                    ? 'disarmed-walk'
                    : idle.sheet === 'scorched'
                      ? 'scorched-walk'
                      : idle.sheet === 'unbound-idle-walk'
                        ? 'unbound-walk'
                        : // Guo 2026-12-06: Kael in Burdened Resolve (jacket tied round the
                          // waist) and Garran without the Hookstaff, once their walks arrive
                          // (codex_prompts_missing_walking.md); until then the WALK sheet and
                          // the DEFENSE guard poses.
                          idle.sheet === 'resolve' && this.has(`${base}.resolve-walk`)
                          ? 'resolve-walk'
                          : idle.sheet === 'defense' && this.has(`${base}.disarmed-walk`)
                            ? 'disarmed-walk'
                            : idle.sheet === 'on-foot' ||
                                idle.sheet === 'idle-walk' ||
                                // M31a: the Stage 4 cast's separate WALK sheets.
                                idle.sheet === 'idle' ||
                                idle.sheet === 'resolve'
                              ? 'walk'
                              : idle.sheet === 'foot'
                                ? this.has(`${base}.foot-walk`)
                                  ? 'foot-walk'
                                  : 'walk'
                                : idle.sheet === 'idle-run' && this.has(`${base}.run`)
                                  ? 'run'
                                  : null;
          const ownMeta = own ? this.has(`${base}.${own}`) : undefined;
          if (own && ownMeta) return s(own, loop(ownMeta, frame, 9));
        }
        return s(idle.sheet, loop(undefined, frame, 8, idle.walk));
      case MoveState.Guard:
        if (art === 'garran') return s('defense', f.item !== 0 ? 0 : 4);
        if (art === 'kael') return s('defense', 0);
        if (art === 'soren') return s('idle', 2);
        if (art === 'chenyue') return s('idle', 2);
        if (art === 'mara') return s('defense', maraHook ? 0 : f.item !== 0 ? 4 : 5);
        if (art === 'rovan' && look === 3) return s('laststand-b', 3);
        // Guo 2026-12-27: his guard (IDLE 4) holds the pole and the saber; without the pole
        // he guards with the saber (SABER-IDLE 4), without both with his hands (LASTSTAND-A 5).
        if (rovanBare) return s('laststand-a', 5);
        if (art === 'rovan' && (look === 2 || f.item === 0))
          return s('saber-idle', 4) ?? s('saber', 3);
        if (S5_GUARD[art]) return s(S5_GUARD[art][0], S5_GUARD[art][1]);
        return (
          s('guard', 0) ??
          s('armor', 0) ??
          (f.order === 2 ? s('stance', 3) : null) ??
          s('stance', 0) ??
          s(idle.sheet, idle.idle[0]!)
        );
      case MoveState.Attack:
      case MoveState.Grabbing:
      case MoveState.Counter: {
        const a = f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
        const p = a ? phase(f, a) : 1;
        const own = a ? ENEMY_POSES[art]?.[a.id] : undefined;
        // Guo 2026-11-25: Garran without the Hookstaff parries with his forearms (the
        // DEFENSE cells 0 to 3 show him holding it); a hero may be holding the only one.
        if (own && art === 'garran' && f.item === 0 && a?.id === 'ridge-parry')
          return s('defense', [4, 5, 5][p]!);
        if (own) {
          // The lookout loads the sling before it aims (the warning pose).
          if (a?.id === 'sling-shot' && p === 0 && f.stateFrame < 12) return s('attack', 0);
          return s(own.sheet, cellAt(own.cells[p], f, a!)) ?? s(idle.sheet, 0);
        }
        // M19 visible counter stances (Iron Measure, Jackal's Measure) before an action runs.
        if (f.state === MoveState.Counter && art === 'kael') return s('resolve', 0);
        if (f.state === MoveState.Counter && art === 'rovan')
          return look === 3 || rovanBare ? s('laststand-b', 3) : s('saber', 3);
        if (f.state === MoveState.Counter)
          return (
            s('stance', 0) ??
            s('unbound-b', 0) ??
            s('attack', 0) ??
            // M31a kits without a stance sheet: the guard of their idle or defense sheet.
            s('defense', 0) ??
            s(idle.sheet, idle.idle[0]!)
          );
        if (a && WEAPON_POSES[a.id]) return s('attack-c', [2, 3, 5][p]!) ?? s('attack', p);
        return s('attack', (a && RUSH.has(a.id) ? 3 : 0) + p) ?? s(idle.sheet, idle.idle[0]!);
      }
      // Guo 2026-12-01 (M31a playtest): the Counter Grappler vanished for a moment when a
      // combo set off its Combo Breaker (no pose for that state). The shove of its IDLE
      // sheet, Kael's step-out from DEFENSE; any other kit falls back to its idle.
      case MoveState.Breaker:
        if (art === 'grappler') return s('idle', 4);
        if (art === 'kael') return s('defense', 3);
        if (art === 'rovan') return s('laststand-b', 5);
        return s('idle-walk', 0) ?? s(idle.sheet, idle.idle[0]!);
      case MoveState.CounterMiss:
        if (art === 'grappler') return s('idle', 2);
        if (art === 'kael') return s('defense', 2);
        if (art === 'rovan') return s('laststand-a', 5);
        return s('idle-walk', 0) ?? s(idle.sheet, idle.idle[0]!);
      case MoveState.Blockstun:
        if (art === 'garran') return s('defense', f.item !== 0 ? 1 : 5);
        if (art === 'kael') return s('defense', 1);
        if (art === 'mara') return s('defense', maraHook ? 1 : 5);
        if (art === 'rider3') return s('foot', RIDER3_FOOT.hit);
        if (art === 'rovan') return look === 3 || rovanBare ? s('laststand-b', 3) : s('saber', 3);
        if (S5_GUARD[art]) return s(S5_GUARD[art][0], S5_GUARD[art][1]);
        return s('guard', 1) ?? s('armor', 1) ?? s(react, 0);
      case MoveState.GuardCrush:
        if (art === 'rider3') return s('foot', RIDER3_FOOT.hit);
        return s('guard', f.stateFrame < f.stun / 2 ? 4 : 5) ?? s(react, 1);
      case MoveState.Hitstun:
      case MoveState.Recoil:
      case MoveState.Grabbed:
      case MoveState.Restrained:
        if (art === 'mara' && !maraHook) return f.stun > 20 ? s('hit', 5) : s('brake', 3);
        if (art === 'rider') return s('on-foot', 4);
        if (art === 'rider3') return s('foot', RIDER3_FOOT.hit);
        return s(react, f.stun > 20 ? 1 : 0);
      case MoveState.Launched:
        if (art === 'rider3') return s('foot', RIDER3_FOOT.down);
        if (art === 'mara' && !maraHook) return s('brake', 3);
        return s(react, 2) ?? s('on-foot', 5);
      case MoveState.Down:
      case MoveState.Defeated:
        if (art === 'rider') return s('on-foot', 5);
        if (art === 'rider3') return s('foot', RIDER3_FOOT.down);
        if (STORM_HIT.has(art)) return s('hit', 2);
        if (art === 'chenyue') return s('hit', 2);
        return s(react, 3);
      case MoveState.GetUp:
      case MoveState.Recover:
        if (art === 'rider') return s('on-foot', 0);
        if (art === 'rider3') return s('foot', RIDER3_FOOT.getUp);
        if (STORM_HIT.has(art)) return s('hit', 3);
        // The HIT sheet's last cell is the surrender or flee pose: the get-up is cell 4.
        if (react === 'hit') return s(react, 4);
        return s(react, f.stateFrame < f.stun / 2 ? 4 : 5);
      case MoveState.Flee: {
        // M31a: a rival withdraws. Guo 2026-12-06: the whole WITHDRAW sheet (turning, then
        // kneeling to treat or shield someone) played while she slid off and its last pose
        // was held, so the legs never moved. The sim moves the rival from the first frame,
        // so only its turn (WITHDRAW 0) plays; then it walks off on its WALK cycle.
        if (RIVALS.has(art)) {
          const walk = this.has(`${base}.walk`);
          if (walk && f.stateFrame >= RIVAL_TURN_FRAMES)
            return s('walk', loop(walk, frame, RIVAL_WALK_FPS));
          if (this.has(`${base}.withdraw`)) return s('withdraw', 0);
        }
        // M32a: Rovan withdraws on his WITHDRAW run cycle (records and goods under his arm).
        // Guo 2026-12-27: that cycle holds the saber, which he leaves on the road as evidence
        // when he withdraws (or lost before). With empty hands he runs on WITHDRAW-EMPTY
        // (ENM-ROVAN-WITHDRAW-EMPTY, prompted); until it is drawn, between turning to run and
        // the escape step (LASTSTAND-B 2 and 1), so his legs still change.
        if (art === 'rovan' && f.item === 0) {
          const bare = this.has(`${base}.withdraw-empty`);
          if (bare) return s('withdraw-empty', loop(bare, frame, 12));
          if (this.has(`${base}.laststand-b`))
            return s('laststand-b', loop(undefined, frame, 10, [2, 1]));
        }
        const away = art === 'rovan' ? this.has(`${base}.withdraw`) : undefined;
        if (away) return s('withdraw', loop(away, frame, 12));
        // M22: a six-pose flee run where delivered (drawn facing right like every cell).
        const run = this.has(`${base}.flee`) ?? this.has(`${base}.foot-flee`);
        if (run) return s(this.has(`${base}.flee`) ? 'flee' : 'foot-flee', loop(run, frame, 12));
        const cell = loop(undefined, frame, 8, exit.flee);
        // M31a: the Stage 4 crew have no flee sheet: they hurry off on their walk cycle.
        // Guo 2026-12-06: so do the Storm roles (before, they held IDLE-WALK 2 and slid);
        // the Relief Snatcher runs on its RUN cycle, and a kit with neither steps through
        // the walk poses of its idle sheet.
        const walk = this.has(`${base}.walk`);
        const runCycle = this.has(`${base}.run`);
        return (
          s(exitSheet, cell, !FLEE_DRAWN_RIGHT.has(art)) ??
          (walk ? s('walk', loop(walk, frame, 12)) : null) ??
          (runCycle ? s('run', loop(runCycle, frame, 12)) : null) ??
          s(idle.sheet, loop(undefined, frame, 8, idle.walk))
        );
      }
      case MoveState.Surrender:
        if (art === 'rider3') return s('foot', RIDER3_FOOT.surrender);
        if (STORM_HIT.has(art)) return s('hit', f.stateFrame < 90 ? 4 : 5);
        if (react === 'hit') return s('hit', HIT_SURRENDER.has(art) ? 5 : 3);
        return s(exitSheet, f.stateFrame < 40 ? exit.surrender : exit.kneel) ?? s(react, 3);
      case MoveState.PhaseShift:
        return s('phase', 0) ?? s('idle-walk', 0) ?? s(idle.sheet, idle.idle[0]!);
      default:
        return s('idle-walk', 0) ?? s(idle.sheet, idle.idle[0]!);
    }
  }

  /**
   * The prop a hero holds when its own sheets have no pose with that weapon (the twins and
   * the Stage 1 workstaff or handwheel): sheet, cell, scale, tilt (radians, toward the
   * facing side) and the hand point (px forward of and above the ground point). Null when
   * the hero's pose art already shows the weapon, or for any other weapon.
   */
  heldProp(f: Fighter): HeldProp | null {
    const hero = HEROES[f.hero];
    const weapon = f.wkit >= 0 ? WEAPONS[f.wkit] : undefined;
    if (f.team !== 'hero' || !hero || !weapon) return null;
    const base = `hero.${hero.id}.sheet`;
    // M34b: the CARGO sheets draw the case in both hands; a hero without them holds the
    // picture of the case (or the parcel) in front of the chest.
    if (weapon.class === 'objective') {
      // M38c: a seed crate is drawn over the case the CARGO sheets hold (PROP-RB-CRATES, the
      // crate a little wider than the case so the case never shows round it).
      if (weapon.id === 'seed-crate' && this.has('prop.rb-crate')) {
        const cell = this.m34?.cases.get(f.item) ?? 0;
        const carry = f.state === MoveState.Walk ? { dx: 46, dy: 178 } : { dx: 44, dy: 186 };
        return { sheet: 'prop.rb-crate', cell, scale: 1, angle: 0, ...carry, oy: 0.82 };
      }
      if (this.has(`${base}.cargo`) || !this.has('prop.mr-cases')) return null;
      const cell = weapon.objective?.ledger === 'none' ? 5 : 0;
      return { sheet: 'prop.mr-cases', cell, scale: 0.3, angle: 0, dx: 50, dy: 190 };
    }
    if (weapon.id === 'workstaff' && !this.has(`${base}.staff-a`) && this.has('prop.workstaff'))
      return { sheet: 'prop.workstaff', cell: 1, scale: 0.9, angle: 0.5, dx: 30, dy: 170 };
    if (weapon.id === 'handwheel' && !this.has(`${base}.handwheel`) && this.has('prop.handwheel'))
      return { sheet: 'prop.handwheel', cell: 1, scale: 0.3, angle: 0, dx: 55, dy: 185 };
    // M28: Stage 3 food is held in front of the chest on the plain poses.
    const food =
      S3_FOOD_HELD[weapon.id] ??
      S4_FOOD_HELD[weapon.id] ??
      S5_FOOD_HELD[weapon.id] ??
      RW_FOOD_HELD[weapon.id] ??
      MR_FOOD_HELD[weapon.id] ??
      THROWN_HELD[weapon.id];
    if (food && this.has(food.sheet)) {
      // Guo 2026-12-01: held in the lead fist (not floating at the chest), and swung in the
      // back hand while walking.
      const hand = FRONT_HAND[hero.id];
      if (!hand) return food;
      return { ...food, ...hand, oy: 0.7, walkCells: backHandWalk(hero.id, 0, -1) };
    }
    if (PROP_ONLY.has(weapon.id)) {
      const held = S2_HELD[weapon.id];
      if (held && this.has(held.sheet)) return held;
    }
    // M22: a Stage 2 weapon while walking (no armed walk sheets yet), or always for a hero
    // without that weapon's stance sheet. The firearm pictures point left (mirror).
    const stance = stanceOf(weapon, hero.id, (k) => !!this.has(`${base}.${k}`));
    const walking = f.state === MoveState.Walk && !this.has(`${base}.${stance?.walk}`);
    if (stance && (walking || !this.has(`${base}.${stance.sheet}`))) {
      const held =
        S2_HELD[weapon.id] ??
        S2_HELD[weapon.as?.[hero.id] ?? ''] ??
        S2_HELD[weapon.art?.[hero.id] ?? ''];
      if (held && this.has(held.sheet))
        return held.ox === undefined
          ? held
          : { ...held, walkCells: backHandWalk(hero.id, held.angle, Math.sign(held.angle)) };
    }
    return null;
  }

  /** Sheet and cell for a loose or flying weapon (held weapons are part of the pose art). */
  item(item: Item, frame: number): SpriteFrame | null {
    const def = WEAPONS[item.def];
    if (!def || item.state === ItemState.Held || item.state === ItemState.Gone) return null;
    const flying = item.state === ItemState.Flying;
    const cond = conditionOf(def, item.integrity);
    if (def.id === 'workstaff' && this.has('prop.workstaff'))
      return { sheet: 'prop.workstaff', cell: flying ? 0 : [0, 2, 3][cond]! };
    if (def.id === 'handwheel' && this.has('prop.handwheel'))
      return {
        sheet: 'prop.handwheel',
        cell: flying ? loop(undefined, frame, 20, [1, 2, 3]) : [0, 4, 5][cond]!,
      };
    if (def.id === 'timber-board' && this.has('prop.sluiceboards'))
      return { sheet: 'prop.sluiceboards', cell: 4 };
    // M22 Stage 2 weapons: the lance by condition (extended, loose collars, bent), the
    // sidearm (cylinder open when empty), the support gun, the grenade, the support rail.
    const S2_ITEM: Partial<Record<string, SpriteFrame>> = {
      'service-lance': { sheet: 'prop.s2-lance', cell: flying ? 1 : [2, 4, 5][cond]! },
      'six-round-sidearm': { sheet: 'prop.s2-firearms', cell: item.ammo === 0 ? 1 : 0 },
      'support-gun': { sheet: 'prop.s2-firearms', cell: 2 },
      'm24-heavy-gun': { sheet: 'prop.s2-firearms', cell: 2 },
      'breaching-grenade': { sheet: 'prop.s2-firearms', cell: 4 },
      'support-rail': { sheet: 'prop.s2-env-b', cell: 1 },
    };
    const s2 = S2_ITEM[def.id];
    if (s2 && this.has(s2.sheet)) return s2;
    // M27 Stage 3 weapons and recovery food. Cell 5 pictures a broken staff together with a
    // cracked axe, so a worn hiking staff on the ground looked like two weapons (Guo
    // 2026-11-25): the staff keeps its own picture in every condition.
    const S3_ITEM: Partial<Record<string, SpriteFrame>> = {
      'hiking-staff': { sheet: 'prop.s3-weapons', cell: 0 },
      'wood-axe': { sheet: 'prop.s3-weapons', cell: 1 },
      'quarry-hammer': { sheet: 'prop.s3-weapons', cell: 2 },
      'bandit-revolver': { sheet: 'prop.s3-weapons', cell: 3 },
      'quarry-hookstaff': { sheet: 'prop.s3-weapons', cell: 4 },
      'trail-rice': { sheet: 'prop.s3-food', cell: 0 },
      'vegetable-broth': { sheet: 'prop.s3-food', cell: 1 },
      'seed-cake': { sheet: 'prop.s3-food', cell: 2 },
      'camp-meal': { sheet: 'prop.s3-food', cell: 3 },
    };
    const s3 = S3_ITEM[def.id];
    if (s3 && this.has(s3.sheet)) return s3;
    // M31a Stage 4 tools (worn out from the second condition) and provisions.
    const S4_ITEM: Partial<Record<string, SpriteFrame>> = {
      'road-baton': { sheet: 'prop.s4-weapons', cell: cond >= 2 ? 1 : 0 },
      'tire-iron': { sheet: 'prop.s4-weapons', cell: cond >= 2 ? 3 : 2 },
      'noodle-box': { sheet: 'prop.s4-food', cell: 0 },
      'electrolyte-drink': { sheet: 'prop.s4-food', cell: 1 },
      'nut-bar': { sheet: 'prop.s4-food', cell: 2 },
      'convoy-lunchbox': { sheet: 'prop.s4-food', cell: 3 },
    };
    const s4 = S4_ITEM[def.id];
    if (s4 && this.has(s4.sheet)) return s4;
    // M32a Stage 5 pickups, Rovan's weapons as evidence and the historical provisions. Cell 5
    // pictures his saber and pole together on a cloth, so both dropped weapons showed it and
    // the bundle lay on the road twice (Guo 2026-12-06): each now draws its own picture (the
    // pole as the hooked pole, the saber as the raider saber) under an Evidence label.
    const S5_ITEM: Partial<Record<string, SpriteFrame>> = {
      'village-staff': { sheet: 'prop.s5-weapons', cell: 0 },
      'work-axe': { sheet: 'prop.s5-weapons', cell: 1 },
      'raider-saber': { sheet: 'prop.s5-weapons', cell: 2 },
      'wagon-hook': { sheet: 'prop.s5-weapons', cell: 3 },
      'rovan-pole': { sheet: 'prop.s5-weapons', cell: 3 },
      'rovan-saber': { sheet: 'prop.s5-weapons', cell: 2 },
      'grain-bun': { sheet: 'prop.s5-food', cell: 0 },
      'warm-tea': { sheet: 'prop.s5-food', cell: 1 },
      'sesame-cake': { sheet: 'prop.s5-food', cell: 2 },
      'communal-stew': { sheet: 'prop.s5-food', cell: 3 },
    };
    const s5 = S5_ITEM[def.id];
    if (s5 && this.has(s5.sheet)) return s5;
    // M36b Stage 6: the district provisions (prop.s6-food: 0 wrap, 1 broth, 2 gel, 3 meal,
    // 4 the halved portions) and the safe throwables lifted out of their broken props
    // (prop.s6-throwables: 0 barrier post, 1 polymer panel, 2 restraint bar, 3 tool-case lid,
    // 4 cart door).
    const S6_ITEM: Partial<Record<string, SpriteFrame>> = {
      'greenhouse-wrap': { sheet: 'prop.s6-food', cell: 0 },
      'aquaponic-broth': { sheet: 'prop.s6-food', cell: 1 },
      'fruit-gel': { sheet: 'prop.s6-food', cell: 2 },
      'village-meal': { sheet: 'prop.s6-food', cell: 3 },
      'greenhouse-wrap-half': { sheet: 'prop.s6-food', cell: 4 },
      'aquaponic-broth-half': { sheet: 'prop.s6-food', cell: 1 },
      'fruit-gel-half': { sheet: 'prop.s6-food', cell: 2 },
      'village-meal-half': { sheet: 'prop.s6-food', cell: 3 },
      'barrier-post': { sheet: 'prop.s6-throwables', cell: 0 },
      'polymer-panel': { sheet: 'prop.s6-throwables', cell: 1 },
      'restraint-bar': { sheet: 'prop.s6-throwables', cell: 2 },
      'tool-case-lid': { sheet: 'prop.s6-throwables', cell: 3 },
      'cart-door': { sheet: 'prop.s6-throwables', cell: 4 },
    };
    const s6 = S6_ITEM[def.id];
    if (s6 && this.has(s6.sheet)) return s6;
    // M37b *The Vanishing Survey*: the tools (prop.vs-tools: 0 the tripod lying, 1 the pry bar,
    // 2 the worn pry bar) and the provisions (prop.vs-food: 0 bun, 1 tea, 2 seed bar, 3
    // lunchbox).
    const VS_ITEM: Partial<Record<string, SpriteFrame>> = {
      'surveyor-tripod': { sheet: 'prop.vs-tools', cell: 0 },
      'salvage-pry-bar': { sheet: 'prop.vs-tools', cell: cond >= 2 ? 2 : 1 },
      'terrace-vegetable-bun': { sheet: 'prop.vs-food', cell: 0 },
      'mineral-barley-tea': { sheet: 'prop.vs-food', cell: 1 },
      'dried-fruit-seed-bar': { sheet: 'prop.vs-food', cell: 2 },
      'survey-crew-lunchbox': { sheet: 'prop.vs-food', cell: 3 },
    };
    const vs = VS_ITEM[def.id];
    if (vs && this.has(vs.sheet)) return vs;
    // M33a Reedwater: the Custody Arsenal by condition (prop.rw-tools: 0 hook, 1 worn,
    // 2 broken, 3 baton, 4 worn, 5 broken; Cassian's baton as evidence), the provisions
    // (prop.rw-food: 0 bowl, 1 tea, 2 crisp, 5 closed box) and the protected evidence
    // (prop.rw-protected: 4 mooring line, 5 permits and bags).
    const RW_ITEM: Partial<Record<string, SpriteFrame>> = {
      'mooring-hook': { sheet: 'prop.rw-tools', cell: [0, 1, 2][cond]! },
      'restraint-baton': { sheet: 'prop.rw-tools', cell: [3, 4, 5][cond]! },
      'toll-baton': { sheet: 'prop.rw-tools', cell: 3 },
      'fish-rice-bowl': { sheet: 'prop.rw-food', cell: 0 },
      'citrus-barley-tea': { sheet: 'prop.rw-food', cell: 1 },
      'peanut-sesame-crisp': { sheet: 'prop.rw-food', cell: 2 },
      'reedwater-lunchbox': { sheet: 'prop.rw-food', cell: 5 },
      'rw-permits': { sheet: 'prop.rw-protected', cell: 5 },
      'rw-bag': { sheet: 'prop.rw-protected', cell: 5 },
      'rw-mooring-line': { sheet: 'prop.rw-protected', cell: 4 },
    };
    const rw = RW_ITEM[def.id];
    if (rw && this.has(rw.sheet)) return rw;
    // M34b Medicine Road: the cases by custody and the parcel (PROP-MR-CASES: 0 secured, 1
    // displaced, 2 recovered, 5 the parcel) and the provisions (PROP-MR-FOOD: 0 congee,
    // 1 plum drink, 2 cakes, 5 the closed lunchbox).
    const MR_ITEM: Partial<Record<string, SpriteFrame>> = {
      'medicine-case': { sheet: 'prop.mr-cases', cell: this.m34?.cases.get(item.id) ?? 0 },
      'relief-parcel': { sheet: 'prop.mr-cases', cell: 5 },
      // M34c: Luo's folding baton on the ground (evidence: nobody may take it).
      'luo-baton': { sheet: 'prop.s4-weapons', cell: 0 },
      'ginger-chicken-congee': { sheet: 'prop.mr-food', cell: 0 },
      'salted-plum-drink': { sheet: 'prop.mr-food', cell: 1 },
      'sesame-peanut-cake': { sheet: 'prop.mr-food', cell: 2 },
      'clinic-route-lunchbox': { sheet: 'prop.mr-food', cell: 5 },
    };
    const mr = MR_ITEM[def.id];
    if (mr && this.has(mr.sheet)) return mr;
    // M38c *The Road Between*: the seed crates (PROP-RB-CRATES 0, 1 Scuffed), Ren Qiao's staff
    // on the ground (PROP-RB-BRANCH 4, never a pickup) and the provisions (PROP-RB-FOOD:
    // 0 barley cake, 1 ginger-jujube tea, 2 walnut brittle, 3 rice parcel).
    const RB_ITEM: Partial<Record<string, SpriteFrame>> = {
      'seed-crate': { sheet: 'prop.rb-crate', cell: this.m34?.cases.get(item.id) ?? 0 },
      'pass-keeper-staff': { sheet: 'prop.rb-branch', cell: 4 },
      'barley-cake': { sheet: 'prop.rb-food', cell: 0 },
      'ginger-jujube-tea': { sheet: 'prop.rb-food', cell: 1 },
      'walnut-brittle': { sheet: 'prop.rb-food', cell: 2 },
      'caravan-rice-parcel': { sheet: 'prop.rb-food', cell: 3 },
    };
    const rb = RB_ITEM[def.id];
    if (rb && this.has(rb.sheet)) return rb;
    // M39b *The Hidden Ledger*: the Control Baton on the floor with its slate grip band
    // (prop.s7-weapons 0, keyed from PROP-S7-WEAPONS) and the provisions (PROP-S7-FOOD: 0 rice
    // bowl, 1 hydration drink, 2 cocoa-nut bar, 3 meal box).
    const S7_ITEM: Partial<Record<string, SpriteFrame>> = {
      'control-baton': { sheet: 'prop.s7-weapons', cell: 0 },
      // M39d playtest (Guo 2026-12-28: a dropped Short Automatic was invisible): the compact
      // automatic (2 loaded, 3 empty with its magazine out) and the concussion device (4).
      'compact-auto': { sheet: 'prop.s7-weapons', cell: item.ammo > 0 ? 2 : 3 },
      'm24-concussion': { sheet: 'prop.s7-weapons', cell: 4 },
      'yunzhou-rice-bowl': { sheet: 'prop.s7-food', cell: 0 },
      'mineral-hydration': { sheet: 'prop.s7-food', cell: 1 },
      'cocoa-nut-bar': { sheet: 'prop.s7-food', cell: 2 },
      'coop-meal-box': { sheet: 'prop.s7-food', cell: 3 },
    };
    const s7 = S7_ITEM[def.id];
    if (s7 && this.has(s7.sheet)) return s7;
    // M40b *Fight for Peace*: the Response Staff on the floor (prop.s8-equipment 0, keyed from
    // PROP-S8-EQUIPMENT) and the provisions (PROP-S8-FOOD: 0 meal pack, 1 hydration pouch,
    // 2 energy chew, 3 coordination meal).
    const S8_ITEM: Partial<Record<string, SpriteFrame>> = {
      'response-staff': { sheet: 'prop.s8-equipment', cell: 0 },
      'employee-meal-pack': { sheet: 'prop.s8-food', cell: 0 },
      'hydration-pouch': { sheet: 'prop.s8-food', cell: 1 },
      'energy-chew': { sheet: 'prop.s8-food', cell: 2 },
      'coordination-meal': { sheet: 'prop.s8-food', cell: 3 },
    };
    const s8 = S8_ITEM[def.id];
    if (s8 && this.has(s8.sheet)) return s8;
    if (def.id === 'control-baton' && this.has('prop.s4-weapons'))
      return { sheet: 'prop.s4-weapons', cell: cond >= 2 ? 1 : 0 };
    return null;
  }
}
