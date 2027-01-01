/**
 * Shapes of the generated hero data (see packages/data). All distances and speeds are
 * fixed point (1/256 px); all times are 60 Hz frames.
 */

export type ActionCategory =
  | 'standing'
  | 'aerial'
  | 'ground'
  | 'dash'
  | 'low'
  | 'counter'
  | 'special'
  | 'ultimate'
  /** Grab attempt (heroes) or a whole enemy grab with its hold. */
  | 'grab'
  /** Grab-route strike on the held target (extension, release strike, Special finisher). */
  | 'grabStrike'
  | 'throw'
  /** A held weapon's throw: releases the item on its first active frame. */
  | 'weaponThrow'
  /** A team-finisher part (M8): started only by a confirmed Team Attack invitation. */
  | 'team';
export type InputContext =
  | 'neutral'
  | 'chain'
  | 'air'
  | 'groundFocus'
  | 'dash'
  | 'dashLow'
  /** Started by a successful Directional Predictive Counter. */
  | 'counter'
  /** Picked by the training enemy's script, never by an input. */
  | 'script'
  /** Loadout moves: Special or Ultimate plus a direction (the loadout decides). */
  | 'special'
  | 'ultimate'
  /** Interact with empty hands. */
  | 'grab'
  /** While holding: Attack (extension), Attack after the extension, Interact, Special. */
  | 'grabExtension'
  | 'grabRelease'
  | 'grabThrow'
  | 'grabSpecial'
  /** Interact while holding a weapon. */
  | 'weaponThrow'
  /** Team finisher part (M8). */
  | 'team';
export type ReactionKind = 'stagger' | 'knockback' | 'launch' | 'knockdown' | 'trip';
export type CancelCategory =
  'chain' | 'air' | 'jumpChase' | 'dashBridge' | 'special' | 'ultimate' | 'grab';
export type LinkKind = 'action' | 'jump' | 'dash' | 'special' | 'ultimate' | 'grab';

/** Input direction codes. Numbers are part of the encoded state; never renumber. */
export const Dir = {
  Neutral: 0,
  Forward: 1,
  Backward: 2,
  Up: 3,
  Down: 4,
  /** Data only: matches Up or Down. */
  Vertical: 5,
} as const;
export type Dir = (typeof Dir)[keyof typeof Dir];

export interface HitboxDef {
  /** Start of the box in front of the attacker's centre (towards facing). */
  x: number;
  w: number;
  /** Bottom of the box above the attacker's feet. */
  y: number;
  h: number;
  /** Half the depth band (stage depth, ±). */
  depth: number;
}

export interface ReactionDef {
  kind: ReactionKind;
  hitstun: number;
  /** Initial push away from the attacker, per frame. */
  push: number;
  /** Upward speed for launches and knockdowns. */
  lift: number;
  /** Upward speed given to a target that is already airborne. */
  airPop: number;
  /** A counter-hit turns this hit into a trip (knockdown that opens a ground window). */
  counterTrip: boolean;
}

export interface MoveSample {
  /** Action frames, 1-based and inclusive. */
  from: number;
  to: number;
  /** Speed towards facing, or null to keep the current horizontal speed (aerials). */
  forward: number | null;
  /** Depth speed: negative is up-stage. With depthFromInput it is multiplied by the held depth direction. */
  depth: number;
  depthFromInput: boolean;
  /** Vertical speed set on the first frame of the sample, or null. */
  vy: number | null;
}

export interface LinkDef {
  kind: LinkKind;
  /** Destination action index for kind 'action', else -1. */
  to: number;
  /** Required direction (Dir). Vertical matches Up and Down. */
  dir: number;
  category: CancelCategory;
  onHit: boolean;
  onGuard: boolean;
  onWhiff: boolean;
  /** M16: only after a whiff punish (the hit caught the target in an attack's recovery). */
  onPunish: boolean;
  /** Premium cancel cost in attack-meter percent (0 = ordinary transition). */
  premium: number;
}

export interface ActionDef {
  id: string;
  name: string;
  category: ActionCategory;
  context: InputContext;
  dir: number;
  startup: number;
  /** Active segments: [active, gap, active, …]. */
  active: readonly number[];
  recovery: number;
  /** Aerial: recovery applies after landing. */
  landing: boolean;
  /** Guard reaction of a defender who normally guards this action. */
  blockstun: number;
  hitbox: HitboxDef;
  hurtbox: 'standing' | 'low';
  damage: number;
  reaction: ReactionDef;
  stunDecayCost: number;
  damageScaleCost: number;
  starterProration: number;
  juggleCost: number;
  /** Defense-meter percent a normal guard of this action costs. */
  guardCost: number;
  /** Attack meter gain in percent on a confirmed hit (F&D §6.6). */
  meterGain: number;
  /** Meter-gain budget points spent on the target's combo, once per action. */
  meterDecay: number;
  /** Loadout slots (Dir codes) a Special or Ultimate may occupy; empty for other actions. */
  slots: readonly number[];
  /** Owned (in the Lab) but not equipped by default. */
  catalogue: boolean;
  /** Action frames [from, to] that absorb strikes; [0, -1] = none. */
  armor: readonly [number, number];
  /** Action frames [from, to] strikes cannot hit; [0, -1] = none. */
  invulnerable: readonly [number, number];
  /** Action frames with the hurtbox shifted x (fixed point) backwards. */
  hurtShift: { from: number; to: number; x: number } | null;
  /** The first active frame launches a projectile with the hitbox as its box. */
  projectile: { speed: number; life: number } | null;
  /** Enemy grab: hold length, Grab Escape window, restraint length (0 = a throw). */
  grab: { hold: number; escapeFrom: number; escapeWindow: number; restraint: number } | null;
  /** Throws: damage of the thrown body on the enemy it hits. */
  bodyDamage: number;
  /** Clash strength (Clash code); 0 = never clashes. */
  clash: number;
  /** Tagged Impact Disarming: disarms a held weapon whose grip resistance it meets (0 = never). */
  disarmPower: number;
  /** Damage to breakable scenery, once per action. */
  breakPower: number;
  /** Hook: pull speed towards the attacker on hit (fixed point), 0 = an ordinary push. */
  pull: number;
  /** Rounds of the held weapon's ammunition this action spends (0 = none). */
  ammo: number;
  /** Hero Specials and Ultimates while armed: 'default' follows the weapon's hand count. */
  armed: 'default' | 'unchanged' | 'unavailable';
  moves: readonly MoveSample[];
  /**
   * M16 Contact-Confirmed Conversion: action index started after this action's active
   * frames when its first confirmed hit found an eligible target; `large` (or -1) for a
   * `large` enemy outside a vulnerable state; `unarmed` needs empty-handed targets.
   */
  convert: { to: number; large: number; unarmed: boolean } | null;
  /**
   * Open tag set (opensGroundWindow, terminalKnockdown, passThrough, …) including the
   * defense profile: guardPressure, guardPiercing, unblockable, counterable, uncounterable,
   * deflectBreak.
   */
  tags: readonly string[];
  links: readonly LinkDef[];
  /** Logical asset ID of the pose. */
  pose: string;
}

export interface RecipeStep {
  /** A jump-chase hint between two attacks; never matched against hits. */
  jump: boolean;
  /** Action indices accepted for this step. */
  any: readonly number[];
}

/** An Academy representative recipe (spec §8.3): a route the Lab tracks while you play. */
export interface RecipeDef {
  id: string;
  name: string;
  family: 'foundation' | 'aerial' | 'ground' | 'cancel';
  /** M35b: conversion tags (`launch`, `low-ground`, `cancel`) the conversion lessons use. */
  tags?: readonly string[];
  steps: readonly RecipeStep[];
  /** The recipe needs counter-hit dummies (counter-trip openers). */
  counterHit: boolean;
}

export interface HeroDef {
  id: string;
  name: string;
  /** Placeholder silhouette width in pixels (presentation only). */
  bodyWidth: number;
  /** Hero tags (M8): team finishers name their pairs by these. */
  tags: readonly string[];
  /**
   * M32a: 'historical' heroes (young Sheng Guo, Liang Zhen) appear only in a stage
   * `roster:`, the Stage 5 Remix and Academy Free Practice after the Stage 5 clear.
   */
  access?: 'historical' | 'guest' | 'wayfarer';
  /** M33a: a guest hero's package (`access: guest`; Lin Lan: `reedwater`). */
  guest?: string;
  /** M38a: a wayfarer hero's Chronicle package (`access: wayfarer`; `road-between`). */
  package?: string;
  /** M38a: the milestone that imports the hero's sheets; until then no picker offers it. */
  planned?: string;
  /** M38a: Curated Missions offer the hero only after this story stage is cleared (Kael). */
  storyAfter?: string;
  /** M32a: Health maximum of a hero with its own (default HERO_HEALTH). */
  health?: number;
  actions: readonly ActionDef[];
  recipes: readonly RecipeDef[];
  /** M21 Move Preview showcases (heroes only; enemy kits have none). */
  showcases?: readonly ShowcaseDef[];
  /** M19 enemy kits: the art key its sheets use (a variant shares its base kit's art). */
  art?: string;
}

/** One step of a showcase route: which player slot acts and the accepted actions. */
export interface ShowcaseStep {
  /** 0 the hero, 1 the demonstration partner. */
  slot: number;
  /** A jump chase (pressed, never matched against hits). */
  jump: boolean;
  /** Team Attack: an invitation (the partner's team step confirms it). */
  team: boolean;
  /** Action indices (into that slot's kit) accepted for this step. */
  any: readonly number[];
}

/** M21 Move Preview showcase (roadmap decision 4): an authored freestyle route. */
export interface ShowcaseDef {
  id: string;
  name: string;
  /** Attack meter both heroes start with, in percent. */
  meter: number;
  /** The demonstration partner's hero id (null: solo). */
  partner: string | null;
  steps: readonly ShowcaseStep[];
}

/** Clash strength tiers. Numbers are part of the data; never renumber. */
import type { StageLayout } from '../world/stage';

export const Clash = { None: 0, Light: 1, Heavy: 2, Crushing: 3 } as const;

export type WeaponClass =
  | 'temporaryMelee'
  | 'recoverableThrown'
  | 'improvisedDebris'
  | 'firearm'
  | 'guardModifier'
  /** M24: a carried provision (picked up, carried, eaten or thrown, handed over by a drop). */
  | 'provision'
  /** M34b: an objective item (medicine cases, the relief parcel): carried, never a weapon. */
  | 'objective';

/**
 * A weapon (spec §11.1, F&D §7.1): Authored Weapon-Lifecycle Profile plus its Weapon Core.
 * A melee weapon's core replaces the holder's Attack graph; every weapon has one throw.
 */
export interface WeaponDef {
  id: string;
  name: string;
  class: WeaponClass;
  hands: 1 | 2;
  debris: 'none' | 'light' | 'long' | 'heavy';
  /** The core replaces the holder's ordinary Attack graph. */
  melee: boolean;
  integrity: {
    max: number;
    worn: number;
    critical: number;
    hit: number;
    guard: number;
    clash: number;
    throw: number;
    deflect: number;
  };
  gripResistance: number;
  /** Finite rounds a fresh weapon carries (0 = none). */
  ammo: number;
  /** M18 firearms: Defense a hero pays for each shot (0 = none). */
  fire: { defenseCost: number };
  /** Pickup frames. */
  pickup: number;
  hazardDestructible: boolean;
  /** Share (percent) of a normal guard's Defense cost while held (100 = no change). */
  guardCostPercent: number;
  throw: {
    speed: number;
    lift: number;
    consumed: boolean;
    blockable: boolean;
    exactDeflectable: boolean;
    counterReturnable: boolean;
    strikeDeflectable: boolean;
    catchable: boolean;
  };
  /** Weapon Core actions, in the hero action schema. */
  actions: readonly ActionDef[];
  /** Hero-affinity overrides: each replaces the core action at index `replaces`. */
  affinity: readonly {
    hero: string;
    actions: readonly { replaces: number; action: ActionDef }[];
  }[];
  // --- M24 shared systems (Constitution audit) ---------------------------------------------
  /** Scenery tags its strikes open at once (pry bar, tire iron). */
  opens: readonly string[];
  /** Moving-hazard tags its strikes may redirect during the warning (hook pole). */
  redirects: readonly string[];
  /** M30: boss-only equipment: loose, it is evidence and never a pickup. */
  bossOnly: boolean;
  /** M32: hero id → the weapon whose actions and sheets that hero uses with this one. */
  as?: Readonly<Record<string, string>>;
  /** M32: never damages protected, objective or required property. */
  spares?: boolean;
  /** M33a: hero id → the weapon whose sheets draw that hero with this one (presentation only). */
  art?: Readonly<Record<string, string>>;
  /** M33a: targets its hits and pulls never reach (the strike glances off before damage). */
  never?: readonly ('civilian' | 'custody' | 'boss' | 'mount' | 'ferry' | 'protected')[];
  /** M33a: scenery tags its strikes pull (the Mooring Hook). */
  pulls?: readonly string[];
  /** Heavy weapon: what the holder cannot do, and its walk speed in percent (100 = normal). */
  restrict: { jump: boolean; grab: boolean; mount: boolean; carry: boolean; speed: number };
  /** Heat-limited bursts: heat per shot, the lock threshold, cooling per frame. */
  heat: { per: number; max: number; cool: number } | null;
  /** Blast throwable: fuse from the throw, area (px half sizes), Health, Defense, stun. */
  blast: {
    fuse: number;
    hw: number;
    hd: number;
    damage: number;
    defense: number;
    stun: number;
    push: number;
  } | null;
  /** Provision: what eating it restores (Health, Defense %, Attack meter) and its frames. */
  provision: {
    health: number;
    defense: number;
    meter: number;
    eat: number;
    /** M36b (Stage 6 §25.2): false keeps it out of FULLPANTRY's extra item. */
    pantry?: boolean;
  } | null;
  /** M36b (Stage 6 §17.3): at most this many carried by one hero (the grenade: 1). */
  carryMax?: number;
  /** M34b: an objective item's Ledger part (a marked case, or none: the relief parcel). */
  objective?: { ledger: 'case' | 'none' };
}

/** Category-tuned cancel timing (frames): early buffer before contact, window after it. */
export const CANCEL_TIMING: Record<CancelCategory, { buffer: number; window: number }> = {
  chain: { buffer: 7, window: 14 },
  air: { buffer: 6, window: 12 },
  jumpChase: { buffer: 4, window: 16 },
  dashBridge: { buffer: 6, window: 12 },
  special: { buffer: 7, window: 10 },
  ultimate: { buffer: 7, window: 12 },
  grab: { buffer: 6, window: 12 },
};

/** Why a cancel request was turned down. Numbers are encoded; never renumber. */
export const Reject = {
  None: 0,
  Unlinked: 1,
  TooEarly: 2,
  TooLate: 3,
  NeedsHit: 4,
  AlreadyUsed: 5,
  NoMeter: 6,
  BridgeSpent: 7,
  StunExhausted: 8,
  NotYet: 9,
  QueueFull: 10,
  JuggleExhausted: 11,
  Protected: 12,
  GroundSpent: 13,
  /** The loadout slot for this direction is empty (never falls back). */
  EmptySlot: 14,
  /** No grabbable enemy in reach: grab whiff. */
  NoTarget: 15,
  /** Another hero grabbed the same target on the same frame. */
  Contested: 16,
  /** Both hands are on a two-handed weapon (Specials and Ultimates). */
  HandsFull: 17,
  /** The held weapon has no rounds left. */
  NoAmmo: 18,
  /** M16: the link needs a whiff punish (a hit on an attack's recovery). */
  NeedsPunish: 19,
  /** M18: not enough Defense for a firearm's shot. */
  NoDefense: 20,
  /** M24: the held heavy weapon refuses this (jump, grab). */
  Restricted: 21,
  /** M24: the heavy weapon is locked until it has cooled. */
  Overheated: 22,
} as const;
export type Reject = (typeof Reject)[keyof typeof Reject];

export const REJECT_TEXT: Record<number, string> = {
  [Reject.None]: '',
  [Reject.Unlinked]: 'not linked from this move',
  [Reject.TooEarly]: 'too early',
  [Reject.TooLate]: 'too late',
  [Reject.NeedsHit]: 'needs a hit',
  [Reject.AlreadyUsed]: 'already used in this string',
  [Reject.NoMeter]: 'not enough attack meter',
  [Reject.BridgeSpent]: 'dash bridge already used in this combo',
  [Reject.StunExhausted]: 'hit-stun budget exhausted',
  [Reject.NotYet]: 'not available yet',
  [Reject.QueueFull]: 'a valid follow-up is already queued',
  [Reject.JuggleExhausted]: 'juggle budget exhausted',
  [Reject.Protected]: 'target is in protected recovery',
  [Reject.GroundSpent]: 'ground route already used',
  [Reject.EmptySlot]: 'nothing equipped in that slot',
  [Reject.NoTarget]: 'nobody to grab in reach',
  [Reject.Contested]: 'the other hero grabbed first',
  [Reject.HandsFull]: 'both hands are on the weapon',
  [Reject.NoAmmo]: 'no rounds left: throw it instead',
  [Reject.NeedsPunish]: 'needs a whiff punish',
  [Reject.NoDefense]: 'not enough Defense to fire',
};

// --- M7 enemies, difficulty and arenas ---------------------------------------------------

/** An attack an enemy AI may start, with its authored threat cost (spec Appendix D.1). */
export interface AiAttackDef {
  /** Action id in the enemy's (possibly armed) kit. */
  action: string;
  threat: number;
  /** Frames before the same attack may start again. */
  cooldown: number;
  /** Difficulty index (0 easy … 4 ultimate) from which it is available. */
  minDifficulty: number;
  /** Reach override (fixed point), 0 = the action's own reach. */
  range: number;
  /** M19: never from closer than this (fixed point; point-blank shots), 0 = no limit. */
  minRange: number;
  /** M19: 0 always, 1 only while holding a weapon, 2 only with empty hands; M40d 3 only while
   *  the Command pair's link holds. */
  when: number;
  /**
   * M24 feint: every second use stops at this action frame (after the tell has shown) and
   * the same attack follows `feintDelay` frames later (0 = never feints).
   */
  feint: number;
  feintDelay: number;
  /** M34c: ready at once against a hero who eats or picks something up close by. */
  healBreak?: boolean;
}

/** M19 Jackal Signalman calls. Numbers are encoded; never renumber. */
export const CallKind = { None: 0, Crossfang: 1, Guard: 2, Replace: 3, Order: 4 } as const;

/** M19: a visible, interruptible command (the Signalman's calls). */
export interface CommandDef {
  kind: number;
  /** The call action in the kit (its startup is the raised-arm telegraph). */
  action: string;
  threat: number;
  cooldown: number;
  minDifficulty: number;
  /** Frames the authorised formation lasts once the call is confirmed. */
  frames: number;
}

/** Tiered Capability Profile (F&D §8): the defensive subset an archetype receives. */
export interface AiDefenseDef {
  tier: 'basic' | 'specialist' | 'elite' | 'boss';
  /** Normal Block on `guardOf` out of every `guardEvery` chances (scaled by difficulty). */
  guardEvery: number;
  guardOf: number;
  exact: boolean;
  counter: boolean;
  breaker: boolean;
  /** Keeps a guard stance whenever a hero is near (Bridge Shield). */
  stance: boolean;
  guardHold: number;
  /** Share (percent) of a normal guard's Defense cost. */
  guardCost: number;
  /** Frames between advanced defenses (exact block, counter, breaker). */
  cooldown: number;
  evadeEvery: number;
  evadeOf: number;
  /** Evasive action id ('' = none). */
  evade: string;
}

export interface BossPhaseDef {
  name: string;
  /** Health percent at which this phase begins. */
  from: number;
  resolve: number;
  look: number;
  /** Weapon id the phase claims ('' = empty-handed). */
  weapon: string;
  counter: boolean;
  breaker: boolean;
  /** Enemy kit ids of the phase-authored support pair. */
  supports: readonly string[];
  /** The pair on Hard and above (spec D.2 roster direction: elite variants). */
  eliteSupports: readonly string[];
  /** Co-op only, from difficulty index `minDifficulty`: extra supports with this phase. */
  coopSupports: { minDifficulty: number; kits: readonly string[] } | null;
  /** Device kind the phase works ('' = none). */
  device: string;
  attacks: readonly AiAttackDef[];
  // --- M19 Marek -----------------------------------------------------------------------
  /** A weapon put into the boss's hands as the phase starts ('' = none). */
  armed: string;
  /** The phase also ends once the boss no longer holds a loaded `armed` weapon. */
  untilDisarmed: boolean;
  /** Command action that brings the phase's supports once ('' = they arrive at the start). */
  summon: string;
  /** Low-Health objective behaviour (Scorched Claim), or null. */
  scorch: { below: number; action: string; look: number; cooldown: number } | null;
  /**
   * M24: what else the phase needs before it ends. 'gear': its Health threshold holds until
   * every gear piece is broken; 'dismount': it ends when the boss is dismounted.
   */
  require: 'none' | 'gear' | 'dismount' | 'ride' | 'lift' | 'purge';
  /** M37c: the phase keeps this weapon if the boss still holds it (no new one, no reset). */
  keep?: string;
  /** M32: the phase ends with a withdrawal (carried-boss record) instead of a transition. */
  withdraw?: boolean;
  /** M32: its device is worked only at or below this Health percent. */
  deviceBelow?: number;
  /** M33a: a ride phase reaches the barrier after `passes` passes; `entry` opens the next phase once. */
  barrier?: { passes: number; entry: string };
  /** M34c: attacks completed in the phase before a disarm or its threshold ends it. */
  minCycles?: number;
  /** M34c: Combo Breakers the phase allows in all. */
  breakers?: number;
}

export interface BossDef {
  /** Reactions while Resolve remains: after this many flinches a combo only deals damage. */
  flinchCap: number;
  /** Boss-specific combo budgets (stun and juggle) during Stagger Break. */
  budgets: { stun: number; juggle: number };
  stagger: { telegraph: number; duration: number; reentry: number };
  transition: { grace: number; carryCap: number; shift: number };
  /** Threat budget kept for the boss; supports share the rest. */
  share: number;
  phases: readonly BossPhaseDef[];
  /** M19: a Resolve break at or below this Health percent is a clean surrender (0 = off). */
  surrender: number;
  /** M19: capture presentation (both routes) instead of the Stage 1 kneel. */
  capture: boolean;
}

/** An enemy kit's AI: tactical role, movement, defense profile, morale and boss data. */
export interface EnemyProfile {
  role:
    | 'pressure'
    | 'defender'
    | 'flanker'
    | 'grappler'
    | 'ranged'
    | 'elite'
    | 'boss'
    | 'objective'
    | 'commander';
  health: number;
  walkX: number;
  walkZ: number;
  perception: number;
  /** Waiting distance (fixed point) while it has no attack permission. */
  ring: number;
  defense: AiDefenseDef;
  /** Morale breaks at this health percent (0 = never). */
  breakAt: number;
  /** Weapon-seeking policy: 0 never, 1 opportunistic, 2 preferred. */
  weapons: number;
  group: { action: string; threat: number; partnerThreat: number; telegraph: number } | null;
  attacks: readonly AiAttackDef[];
  boss: BossDef | null;
  // --- M19 Stage 2 roles -------------------------------------------------------------
  /** May pick up firearms and the grenade (M7 kits: yes; Stage 2 roles: no). */
  firearms: boolean;
  /** Morale breaks at this Health percent once isolated, disarmed or shaken (0 = breakAt). */
  shaken: number;
  /** Spawns holding this weapon with this many rounds per difficulty (Revolver Marauder). */
  armed: { weapon: string; ammo: readonly number[] } | null;
  /** Systems Saboteur: Control Breach threat and the frames between attempts. */
  objective: { threat: number; cooldown: number } | null;
  /** Lockstep Escort: threat reserved while escorting and the escort range (fixed point). */
  escort: { threat: number; range: number } | null;
  /** Jackal Signalman calls. */
  commands: readonly CommandDef[];
  /**
   * 'dismount': arrives knocked down with protected recovery (a Road Rider on foot).
   * M24 'disguised': arrives as a non-hostile, untargetable figure and reveals after
   * `reveal` frames or when a hero comes within `revealRange`.
   */
  entry: 'walk' | 'dismount' | 'disguised';
  // --- M24 shared systems (Constitution audit) ---------------------------------------------
  reveal: number;
  revealRange: number;
  /** Finite gear pieces with their own non-regenerating Guard. */
  gear: readonly GearDef[];
  /** Rides a mount in on-foot arenas (warned lane passes, Stability, safe dismount). */
  mount: MountProfileDef | null;
  /** Resolve-limited rival: Health never falls below `floor` percent; then it withdraws. */
  rival: { floor: number; withdraw: number } | null;
  /** Never a target and never fights (custody targets, bystanders). */
  noncombatant: boolean;
  /** M33a: live custody ('key': lieutenants, Cassian) or group custody (band roles). */
  custody?: 'key' | 'group';
  /** M33a: a key lieutenant's Resolve. */
  resolve?: number;
  /** M33a: one warned escape run toward an asset below `below` % Health. */
  escape?: { below: number; asset: 'relay' | 'winch'; warn: number };
  /** M34c: projectiles it has in all (the Ridge Lookout's bag). */
  pellets?: number;
  /** M34c: holds its projectiles during the solo protected repair window. */
  protectRepair?: boolean;
  /** M34c: scenery tags its `loose` channel may drag, and what the hook refuses. */
  pulls?: readonly string[];
  never?: readonly string[];
  /**
   * M36c (Stage 6 §14.1): the carried class it may pick up (the Striker: `load`). M37b (The
   * Vanishing Survey §15.1): the Decoy Carrier's `survey-case`.
   */
  carries?: 'load' | 'survey-case';
  /** M36c (Stage 6 §15.5, §15.6): the Recovery Specialist's or the Systems Breacher's action. */
  specialist?: 'recover' | 'breacher';
  /** M37c (The Vanishing Survey §15): the salvage ring's objective jobs besides carrying. */
  vs?: readonly RingRole[];
}

/** M37c: a salvage-ring objective job a role may be offered (EnemyProfile.ring). */
export type RingRole = 'intimidate' | 'drag' | 'shutter' | 'escort' | 'harness' | 'sleeve';

/** M24 gear benefits. Numbers are data codes; never renumber. */
export const GearBenefit = { Front: 0, Counter: 1, AntiAir: 2, LowResist: 3 } as const;

/** M24 finite gear piece (shield, case guard, wearable piece). */
export interface GearDef {
  id: string;
  name: string;
  /** Non-regenerating Guard; a blocked hit costs its damage. */
  guard: number;
  benefit: number;
  /** Frames of the one stagger when it breaks. */
  stagger: number;
  /** M37c: Guard an Exact Block of the bearer's attack takes from the piece (absent: none). */
  exact?: number;
}

/** M24 mount kinds. Numbers are data codes; never renumber. */
export const MountKind = { Horse: 0, Bike: 1 } as const;

/** M24 a mounted fighter in an on-foot arena. Distances and speeds fixed point. */
export interface MountProfileDef {
  kind: number;
  stability: number;
  /** Percent of a hit's damage taken as Stability (Health is untouched while mounted). */
  share: number;
  speed: number;
  warn: number;
  rest: number;
  damage: number;
  push: number;
  /** Half depth of the pass lane. */
  lane: number;
  /** M34c braking feint: every n-th pass stops `gap` short of its hero for `hold` frames. */
  brake?: { every: number; gap: number; hold: number };
  /** M34c lane change: every n-th pass leans for `lead` frames, then takes its hero's lane. */
  shift?: { every: number; lead: number };
  /** M34c barrier kick: how far ahead a tagged loose barrier in the lane flies. */
  kick?: number;
  /** M34c: Stability lost when a tagged barrier stops the pass. */
  crash?: number;
}

/** Difficulty profile (spec Appendix D.2, D.5). Pairs are [solo, co-op]. */
export interface DifficultyDef {
  id: string;
  name: string;
  budget: readonly [number, number];
  cap: number;
  perception: number;
  attackers: readonly [number, number];
  projectiles: readonly [number, number];
  hardCC: number;
  groupCooldown: number;
  warning: number;
  guardScale: number;
  /** Percent of each enemy attack's authored cooldown (lower comes back sooner). */
  pace: number;
  /** Percent of each food pickup's authored Health restored. */
  recovery: number;
  /** An enemy that blocked a hit answers at once instead of holding its guard. */
  riposte: boolean;
  /** M19: firearm aims (warned lines) that may be active together [solo, co-op]. */
  aims: readonly [number, number];
}

export interface ArenaEnemyDef {
  kit: string;
  /** Pixels. */
  x: number;
  z: number;
  minDifficulty: number;
  coop: boolean;
  /** M27: a boss starts in this phase at that phase's Health (absent: phase 0). */
  phase?: number;
  /** M32: a boss resumes from the carried-boss record (fallback: `phase`). */
  resume?: boolean;
  /**
   * M33b: the boss phases after which it withdraws in this arena, replacing its phases'
   * own `withdraw` flags (an empty list: it never withdraws here).
   */
  withdraw?: readonly number[];
  /**
   * M36c (Stage 6 §9): an opening-formation slot of the pursuit escort of this gate (0–2):
   * it comes only if that escort escaped (a stopped escort is absent, never an extra wave).
   */
  escort?: number;
  /** M39e (Stage 7 §7.3): a slot of the Exchange opening that comes only with this setup. */
  setup?: 'barrier' | 'reinforced';
}

/** M32 story actor: a noncombatant kit that walks its route once its trigger fires. */
export interface StoryActorDef {
  kit: string;
  x: number;
  z: number;
  speed: number;
  /** 'start' (with the first wave) or a triggered mover's device kind. */
  trigger: string;
  route: readonly { x: number; z: number }[];
}

/** M32 injury event (Stage 5 §9.2–§9.3). */
export interface InjuryDef {
  trigger: string;
  injured: string;
  successor: string;
  protect: number;
}

export interface ArenaDef {
  id: string;
  name: string;
  area: string;
  backdrop: 'layers' | 'plate';
  /** Pixels. */
  width: number;
  heroX: number;
  minDifficulty: number;
  layout: string;
  weaponSpot: { x: number; z: number } | null;
  devices: readonly { kind: string; x: number; z: number; count: number }[];
  surge: { z0: number; z1: number; warn: number; active: number; damage: number } | null;
  /** Guo 2026-12-01: `stage` gives a Lab arena the stage-run food rules (walk-over food). */
  food?: 'stage';
  waves: readonly {
    next: number;
    enemies: readonly ArenaEnemyDef[];
    /** M33a: the Ledger asset (index) whose reserved consequence this wave consumes. */
    consequence?: number;
  }[];
  substitutions: readonly { from: string; to: string; minDifficulty: number; count: number }[];
  /** M19: the finite reserve the Signalman's Replace the Line draws from (kit ids). */
  reserve: readonly string[];
  /** M9: a stage beat's arena (a camera lock or the quiet time between locks), not a Lab arena. */
  stage: boolean;
  /** M24: the arena's own scenery (items, surfaces, breakables, hazards, movers, …) or null. */
  scenery: StageLayout | null;
  /** M25: protected units, evidence cases and hostile channels, or null. */
  objectives: ArenaObjectivesDef | null;
  /** M25: the arena's own 100-point grade, or null. */
  grade: ArenaGradeDef | null;
  /** M32: the co-op supporter's authored actions (SupportAction codes), each once. */
  support?: readonly number[];
  /** M32: the injury event (hand-over in solo, supporter in co-op). */
  injury?: InjuryDef;
  /** M32: story actors. */
  actors?: readonly StoryActorDef[];
  /** M33a: the Escape-Network Ledger's assets here (id = Asset index). */
  assets?: readonly { id: number; x: number; z: number }[];
  /** M33a: civilian zones. */
  zones?: readonly ZoneDef[];
  /** M33a: the custody anchor and the Council officer and medic kits. */
  /** M38c: the room keeps the M38a record (travellers, the truck's starting condition). */
  road?: {
    travellers: readonly string[];
    x: number;
    z: number;
    truck: number;
    /** M38d: the truck at its last anchor delivers the crates here (false: a room before). */
    depot: boolean;
  };
  custody?: {
    anchor: { x: number; z: number };
    officer: string;
    medic: string;
    /** M38c: the medic is this playable hero; played, the medic actor stays away. */
    medicHero?: string;
  };
  /** M34b: the clinic truck (Medicine Road §10.2). */
  convoy?: ConvoyDef;
  /** M34b: hero hold targets other than the truck's repairs (§8.4, §17). */
  holds?: readonly MedHoldDef[];
  /** M34b: where a case whose carrier left the room is found (§8.2). */
  recovery?: { x: number; z: number };
  /** M34c: story figures without a body (Fang, the clinic staff) and riderless bikes. */
  cast?: {
    fang?: { x: number; z: number };
    staff?: { x: number; z: number };
    bikes?: readonly { x: number; z: number; cell: number }[];
  };
  /** M36b: the Stage 6 district systems of the room (corridors, devices, cargo, carts, people). */
  district?: DistrictDef;
  /** M36d: the Marshal's room: the perimeter service gate of his extraction attempt (px). */
  marshal?: { gate: { x: number; z: number } };
  /** M37b: The Vanishing Survey's cases, exits and Bay in the room (or absent). */
  survey?: SurveyRoomDef;
  /** M39b: Stage 7 *The Hidden Ledger* records, witness groups, Wenshou and property (or absent). */
  hidden?: HiddenRoomDef;
  /** M40b: Stage 8 *Fight for Peace* cohorts, Forum doors, Wenshou, property and care (or absent). */
  peace?: PeaceRoomDef;
}

/**
 * M40b (Stage 8 plan docs/superpowers/plans/2026-12-29-m40b-stage8-civilians-services-and-support.md):
 * a room's part of the Intervention record. Indices name the M40a data (intervention.yaml):
 * `cohort` into `cohorts` (its `actions` sites in the data's action order), `robot` into `robot`,
 * `ledger` of a property cluster into `property`.
 */
export interface PeaceRoomDef {
  /** The record a Lab room starts from: each cohort's completed hostile actions; M40c: the
   *  archive tokens spent and the Custody Incident Ledger entries made before the room. */
  preset: {
    cohorts: readonly { cohort: number; actions: readonly number[] }[];
    tokens: readonly number[];
    custody: readonly number[];
    /** M40d: route seals completed and Hub Pressure Gates won before the room (indices). */
    seals: readonly number[];
    gates: readonly number[];
    /** M40e: leaders already in live custody before the room (indices, in custody order). */
    leaders: readonly number[];
  };
  /** Open the Forum Doors: the authentication stand of the intervention order (or null). */
  order: FloorPointDef | null;
  /** Open the Forum Doors: the exits released once the order is authenticated. */
  exits: readonly FloorPointDef[];
  /** Ordinary Forum security (never bodies): each answers the order (PkAnswer) and walks `to`;
   *  an assisting guard holds exit `exit` open (-1 none). */
  security: readonly (FloorPointDef & { answer: number; to: FloorPointDef; exit: number })[];
  cohorts: readonly PeaceCohortDef[];
  /** Wenshou's allocation in the room (or null): its dock, marked point and cover panel. */
  wenshou: {
    robot: number;
    dock: FloorPointDef;
    station: FloorPointDef;
    cover: { x: number; z: number; hw: number; hd: number; h: number };
  } | null;
  /** Protected property clusters by property ledger; the exempt clusters (Compact equipment). */
  property: readonly { cluster: number; ledger: number }[];
  exempt: readonly number[];
  /** Medical, access and emergency assets (PkAsset): drawn and solid, never objects or items. */
  assets: readonly (FloorPointDef & { kind: number; tag: string })[];
  /** *Care Must Continue* (or null). */
  care: {
    door: FloorPointDef;
    skip: FloorPointDef;
    zones: readonly FloorPointDef[];
    group: FloorPointDef;
    route: readonly FloorPointDef[];
    exit: FloorPointDef;
  } | null;
  /** M40c: Preserve the Physical Record (or null). */
  archive: PeaceArchiveDef | null;
  /** M40c: Hold the Data Spine (or null). */
  spine: PeaceSpineDef | null;
  /** M40c: *Accounts for Every Victim* (or null). */
  accounts: PeaceAccountsDef | null;
  /** M40c: Damon's Last Transaction (or null). */
  damon: PeaceDamonDef | null;
  /** M40c: the review the Lab plays at the room's boundary once it clears ('' none). */
  review: '' | 'archive' | 'leader';
  /** M40d Break the Command Line: the three command platforms (or null). */
  yard: PeaceYardDef | null;
  /** M40d Open the Transport Route: the seals, the override, the credentials, the convoy. */
  route: PeaceRouteDef | null;
  /** M40d: the Hub's bounded escort result as the room meets it (from the preset's record). */
  escort: PeaceEscortDef | null;
  /** M40e Secure the Command Floor (or null). */
  command: PeaceCommandDef | null;
  /** M40e End the Withdrawal: Han's station, the two cabinets, the transport controls (or null). */
  withdrawal: PeaceWithdrawalDef | null;
  /** M40e Rhea Calder's fight: Han's chamber and the Council's way in and out (or null). */
  rhea: PeaceRheaDef | null;
}

/** M40e Secure the Command Floor (spec §10, Encounter 10). */
export interface PeaceCommandDef {
  /** The three command controls on the back wall. */
  controls: readonly FloorPointDef[];
  /** The noncombatant exits a hero opens. */
  exits: readonly FloorPointDef[];
}

/** M40e End the Withdrawal (spec §10, Encounter 11). */
export interface PeaceWithdrawalDef {
  /** Han at the records station. */
  han: FloorPointDef;
  /** The two custody-record cabinets, each with Han's warned destruction attempt (once). */
  records: readonly FloorPointDef[];
  attempts: readonly { tell: number; start: number }[];
  /** The transport controls a hero secures. */
  transport: readonly FloorPointDef[];
  /** The protected chamber's door: the end of Han's fixed transition. */
  chamber: FloorPointDef;
}

/** M40e Rhea's fight (spec §10, §14). */
export interface PeaceRheaDef {
  /** The protected chamber's door, where Han waits and the Council takes him into custody. */
  chamber: FloorPointDef;
  /** Where the Council leads Han out. */
  exit: FloorPointDef;
}

/** M40d: a command platform's benefit (0 timing, 1 positioning, 2 reserve guidance). */
export const PkBenefit = { Timing: 0, Positioning: 1, Reserve: 2 } as const;

/** M40d Break the Command Line (spec §8): three finite, readable command platforms. */
export interface PeaceYardDef {
  /** Each on the back wall with its benefit, finite pulses, readable tell and benefit window. */
  platforms: readonly (FloorPointDef & {
    benefit: number;
    pulses: number;
    tell: number;
    window: number;
    start: number;
  })[];
  /** Where reserve-route guidance sends the reserves (they never act from there). */
  reserve: FloorPointDef;
}

/** M40d Open the Transport Route (spec §8). */
export interface PeaceRouteDef {
  /** The two route seal boxes, each with its warned seal action (once). */
  seals: readonly (FloorPointDef & { tell: number; start: number })[];
  override: FloorPointDef;
  credentials: FloorPointDef;
  /** The fixed convoy's lane on the back of the yard (it always reaches the Hub). */
  convoy: { from: FloorPointDef; to: FloorPointDef; start: number; speed: number };
}

/** M40d: the escort position and the route-pressure barrier as the Hub left them (spec §9, §10). */
export interface PeaceEscortDef {
  /** The vehicle's place; its lane is the warned strip its shots cross (x range, z band). */
  x: number;
  z: number;
  lane: { from: number; to: number; z: number; hd: number };
  /** Finite Guard (hero strikes) and finite ammunition (warned shots). */
  guard: number;
  ammo: number;
  tell: number;
  every: number;
  damage: number;
  /** The barrier across the main approach and the marked alternate approach around it. */
  barrier: { x: number; z: number; hw: number; hd: number; approach: FloorPointDef };
}

/** M40c: Preserve the Physical Record (spec §7, Encounter 4). */
export interface PeaceArchiveDef {
  /** The three physical archive groups (records cages on the back wall). */
  groups: readonly FloorPointDef[];
  /** Where a hero hands the secured records to Council custody. */
  custody: FloorPointDef;
  /** Warned hostile actions on a group: `kind` 0 a relocation (Formation Guard), 1 a Jammer's
   *  inventory corruption; each completes once and spends the Physical Record (or a repeat). */
  actions: readonly { group: number; kind: number; tell: number; start: number }[];
}

/** M40c: Hold the Data Spine (spec §7, Encounter 5). */
export interface PeaceSpineDef {
  /** The three authenticated backup nodes, each with its slower manual key switch. */
  nodes: readonly (FloorPointDef & { fallback: FloorPointDef })[];
  /** The manual transmission path's patch panel. */
  path: FloorPointDef;
  /** The victim and asset index terminal. */
  index: FloorPointDef;
  /** Warned deletions: `kind` 0 a node's backups (`node`), 1 the index (`node` -1). */
  deletions: readonly { kind: number; node: number; tell: number; start: number }[];
  /** A Jammer's cut of the manual path (tactical pressure, never the record), or null. */
  cut: { tell: number; start: number } | null;
}

/** M40c: *Accounts for Every Victim* (spec §15). */
export interface PeaceAccountsDef {
  /** The vault's two authorization keys (dual authorization). */
  keys: readonly FloorPointDef[];
  skip: FloorPointDef;
  index: FloorPointDef;
  /** The three indestructible asset-record folios. */
  folios: readonly FloorPointDef[];
  custody: FloorPointDef;
  exit: FloorPointDef;
}

/** M40c: Damon's Last Transaction (spec §7, Encounter 6). */
export interface PeaceDamonDef {
  /** Where Damon stands at his console inside the suite. */
  x: number;
  z: number;
  /** The suite door a hero opens lawfully. */
  door: FloorPointDef;
  /** The suite's three controls, in action order: the index, the asset keys, the seal. */
  controls: readonly FloorPointDef[];
  /** His three warned actions in the same order (index deletion, asset-key transfer, sealing). */
  actions: readonly { tell: number; start: number }[];
  /** Where the Council leads him out in custody. */
  exit: FloorPointDef;
}

/** M40b: a cohort in a room (spec §5, §6). */
export interface PeaceCohortDef {
  cohort: number;
  /** Where the people shelter until their routes open. */
  x: number;
  z: number;
  /** Where a hero opens the routes (`routes-open`). */
  control: FloorPointDef;
  /** Secure (primary), Delayed (alternate) and Emergency Assisted (slower extraction) routes. */
  routes: readonly (readonly FloorPointDef[])[];
  /** The warned hostile action sites, one per listed action; `partition` >= 0: an Emergency
   *  Re-seal of that restored partition. */
  actions: readonly { x: number; z: number; tell: number; start: number; partition: number }[];
  /** Exit indicators a Systems Jammer may disable (tactical pressure only, never the record). */
  indicators: readonly FloorPointDef[];
  /** Safe partitions restored by hand before the routes open. */
  partitions: readonly FloorPointDef[];
}

/**
 * M39b (Stage 7 plan docs/superpowers/plans/2026-12-27-m39b-stage7-evidence-witnesses-and-wenshou.md):
 * a room's part of the Hidden Ledger record. Indices name the M39a data (hiddenledger.yaml):
 * `ledger` into `ledgers`, `group` into `groups`, `robot` into `robot`, `ledger` of a property
 * cluster into `property`.
 */
export interface HiddenRoomDef {
  /** The record a Lab room starts from (what earlier links wrote). */
  preset: {
    ledgers: readonly { ledger: number; state: number; integrity: number }[];
    groups: readonly { group: number; actions: number }[];
    /** M39d: the three records were authenticated already (a Silas room's pre-boss start). */
    authenticated: boolean;
  };
  /** The ledger records lying in the room (their device on the floor). */
  records: readonly { ledger: number; x: number; z: number }[];
  /** Warned erasure channels against a record (index into `records`), worked from (x, z). */
  erasures: readonly {
    record: number;
    x: number;
    z: number;
    tell: number;
    start: number;
    cooldown: number;
  }[];
  /** Witness groups: their shelter, route control, the three authored routes and handoffs. */
  groups: readonly HiddenGroupDef[];
  /** Wenshou's allocation in the room (or null): its dock, marked point and cover panel. */
  wenshou: {
    robot: number;
    dock: FloorPointDef;
    station: FloorPointDef;
    cover: { x: number; z: number; hw: number; hd: number; h: number };
  } | null;
  /** Protected property clusters by property ledger; the cleanup clusters (no ledger). */
  property: readonly { cluster: number; ledger: number }[];
  cleanup: readonly number[];
  /** Tomas's handover at the Forward Office table, and where his escorted walk ends (or null). */
  tomas: { x: number; z: number; exit: FloorPointDef } | null;
  /**
   * M39c (spec §7.6, review 32 check 9): ordinary Forum security and Kong Rui (or null). Never
   * bodies: no attack reaches them and none is counted. On the Council's authenticated order
   * (a hero at Kong Rui) each guard gives its authored answer and walks to its spot.
   */
  forum: {
    kong: FloorPointDef & { to: FloorPointDef };
    guards: readonly (FloorPointDef & { answer: number; to: FloorPointDef })[];
  } | null;
  /** M39c (spec §7.5): deterministic pallet lifts, automatic freight carts and the temporary
   *  barriers of the room (each list may be empty). */
  lifts: readonly HiddenLiftDef[];
  carts: readonly HiddenCartDef[];
  barriers: readonly HiddenBarrierDef[];
  /** M39c (spec §7.7): the Strategy Index's archive-lift handshake (or null). */
  index: {
    panel: FloorPointDef;
    /** Hold frames of the normal handshake and of the longer manual route. */
    need: number;
    manual: number;
    /** The active-time debit (frames) a completed corruption adds (never a loss). */
    debit: number;
    /** Where an Archive Suppressor works the warned corruption, its tell and its retry. */
    corrupt: FloorPointDef;
    tell: number;
    start: number;
  } | null;
  /**
   * M39d (spec §7.9): the three authentication nodes, `node.stage7.key-1` to `-3` in order (or
   * null). A hero aligns a node at its stand (`need` frames, kept between holds) once the three
   * records are Secured; a crew member's warned reset (`tell`) puts one node's progress back to 0
   * and writes one node incident. The three aligned authenticate the records: the reveal.
   */
  nodes: {
    stands: readonly FloorPointDef[];
    need: number;
    tell: number;
    start: number;
    retry: number;
  } | null;
  /**
   * M39d (spec §11, §12): Silas Kern's fixed points (or null): the three emitters of Suppression
   * Geometry (each projects its lane along the room at its depth), the purge console of Last
   * Redaction, the supplemental archive's shutter (the emergency isolation) and where Tomas makes
   * his statement once Silas is handed off (he walks in from `from`; null: no statement here).
   */
  silas: {
    emitters: readonly FloorPointDef[];
    console: FloorPointDef;
    shutter: FloorPointDef;
    statement: (FloorPointDef & { from: FloorPointDef }) | null;
  } | null;
}

/** M39c: a pallet lift on a fixed cycle (frames down, then up); safe cover while it is up. */
export interface HiddenLiftDef {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  /** Its maintenance control: a hero's manual reset after a Disabler paused it. */
  control: FloorPointDef;
  down: number;
  up: number;
}

/** M39c: an automatic freight cart on its authored track and its tagged redirect track. */
export interface HiddenCartDef {
  track: readonly FloorPointDef[];
  redirect: readonly FloorPointDef[];
  /** Its dispatch control: a hero redirects it there (or resets it after a pause). */
  control: FloorPointDef;
  speed: number;
}

/** M39c: a temporary barrier (cleanup or Council) a Disabler may change once (spec §10). */
export interface HiddenBarrierDef {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  council: boolean;
  /** Standing at the start. */
  up: boolean;
  /** M39e (§7.3): the Exchange openings it stands in (absent: always). */
  setup?: readonly ('barrier' | 'reinforced')[];
}

/** M39b: a witness group in a room (spec §6). */
export interface HiddenGroupDef {
  group: number;
  /** Where the group shelters until its route is authorized. */
  x: number;
  z: number;
  /** The route control a hero authorizes and a Witness Grabber tampers with. */
  control: FloorPointDef;
  /** Protected (primary), Disrupted (alternate) and Emergency Extracted (emergency) routes. */
  routes: readonly (readonly FloorPointDef[])[];
}

/** M37b: a floor point (pixels). */
export interface FloorPointDef {
  x: number;
  z: number;
}

/**
 * M37b (Vanishing Survey plan decisions 1, 4 and 5; review 28 readings b and c): one room's
 * survey cases, unrelated containers, carrier exits and the Terminal Recovery Bay. Pixels and
 * frames. A case is a candidate of the mission record (`id`: `case.<item>` or
 * `decoy.<link>-<n>`); `reference` makes it the Depot exercise's untimed reference copy of
 * the item (local evidence, never the record).
 */
export interface SurveyRoomDef {
  /** The room's link (index into the mission's links). */
  link: number;
  cases: readonly SurveyCaseDef[];
  /** Authored slots an advanced item from an earlier link takes (§10.2: never a wave). */
  slots: readonly SurveyCaseDef[];
  /** Unrelated containers (§7): scenery, never a candidate. */
  containers: readonly { kind: 'crate' | 'tin'; x: number; z: number }[];
  exits: readonly SurveyExitDef[];
  /** Frames of the Decoy Carrier's visible pickup channel. */
  pickup: number;
  /** The Terminal Recovery Bay (the Incline only), or null. */
  bay: FloorPointDef | null;
  /** Lab: what earlier links wrote before this room (the item's counted advances). */
  preset: readonly { item: number; advances: number }[];
  // --- M37c (plan decisions 3–7) -------------------------------------------------------------
  /** §15.3, §20: the active caps apply here (the lowest ids act, the rest are reserves). */
  caps: boolean;
  /**
   * Tagged obstacles (review 28 check 6): a Hook Runner drags an untagged case lying within
   * `reach` px of one across it to `to` (a warned channel, one downgrade of a genuine item).
   */
  drags: readonly { x: number; z: number; reach: number; to: FloorPointDef }[];
  /** §13: the cable car (an exit of kind `cart` ends at its platform), or null. */
  cart: SurveyCartDef | null;
  /** §13: the jib crane, or null. */
  crane: SurveyCraneDef | null;
  /** §10.2: service shutters (solid while closed; they redirect and never trap). */
  shutters: readonly SurveyShutterDef[];
  /** §11: the market groups and Pan Yue, or null. */
  market: SurveyMarketDef | null;
  /** §17: the room's protected-property clusters by ledger (index into the mission's ledgers). */
  property: readonly { cluster: number; ledger: number }[];
  /** §18.1: Ivo's room: the protected cradle the Tablet case goes to after Phase 1. */
  cradle: FloorPointDef | null;
  /** §14.2, §18.3: the emergency lift (gate, platform and cage of *The Last Cable*), or null. */
  lift: SurveyLiftDef | null;
}

/** M37c: the cable car (§13): Parked, Loading, Departure Warning, Moving, Destination Lock. */
export interface SurveyCartDef {
  /** The loading platform (where a `cart` exit's path ends) and the destination. */
  platform: FloorPointDef;
  to: FloorPointDef;
  /** Half width and depth of the marked boarding area (px). */
  hw: number;
  hd: number;
  /** Speed while moving (px per frame). */
  speed: number;
}

/** M37c: the jib crane (§13): previewed positions, tagged ring cargo, a control. */
export interface SurveyCraneDef {
  control: FloorPointDef;
  /** Where the suspended ring cargo can be lowered, in order (the first is at rest). */
  positions: readonly FloorPointDef[];
  /** Landing ring radius (px), the cargo drops left and the hit's damage. */
  radius: number;
  cargo: number;
  damage: number;
}

/** M37c: a service shutter (§10.2). */
export interface SurveyShutterDef {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  /** The lever a Hook Runner (or a hero) works. */
  lever: FloorPointDef;
  closed: boolean;
}

/** M37c: one market person (§34.5). Numbers index MARKET_PEOPLE in m37market.ts. */
export interface SurveyPersonDef {
  who: number;
  x: number;
  z: number;
}

/** M37c: the market (§11): three groups on the M25 protected-unit rule and Pan Yue. */
export interface SurveyMarketDef {
  groups: readonly {
    /** Index into the mission's civilian groups (0 lower, 1 central, 2 upper). */
    group: number;
    zone: AreaDef;
    people: readonly SurveyPersonDef[];
    /** Their walk out (the last point is off the terraces). */
    route: readonly FloorPointDef[];
  }[];
  /** Where Pan Yue waits and guides from. */
  pan: FloorPointDef;
}

/** M37c: the emergency lift (§14.2, §18.3): the three warned steps and the return point. */
export interface SurveyLiftDef {
  gate: FloorPointDef;
  platform: FloorPointDef;
  cage: FloorPointDef;
  /** Where the safety brake returns Ivo to the arena. */
  back: FloorPointDef;
}

export interface SurveyCaseDef {
  /** `item` (a genuine item) or `decoy`, and its index in the record (-1 for a slot). */
  kind: 'item' | 'decoy' | 'slot';
  index: number;
  reference: boolean;
  x: number;
  z: number;
  /** The fixed safe-drop marker of an interrupted carry. */
  drop: FloorPointDef;
  /** The exit a carrier takes it to (-1: never carried). */
  exit: number;
  /** M37c: the Case Rigger's faster quick-haul exit (§15.2; -1: none). */
  haul: number;
}

export interface SurveyExitDef {
  /**
   * `advance` leaves the link (a counted advance); `relocate` moves within it (§9); M37c
   * `cart` ends at the cable car's platform, where the carrier channels the loading (§13).
   * M37d: `onward` carries the case on to the link's next room (a relocation, no advance);
   * at the Station, `platform` writes one Station Transfer Incident and `cage` one Secured in
   * Lift Cage, and the case waits where the path ends (§14).
   */
  kind: 'advance' | 'relocate' | 'cart' | 'onward' | 'platform' | 'cage';
  /** The carrier's path; its last point is the exit. */
  path: readonly FloorPointDef[];
  /** Frames of the warned Rough Transfer at the path's end (0: none). */
  rough: number;
  /** A relocation's authored slot. */
  to: FloorPointDef | null;
  /** A relocation: the exit a carrier takes the case to from its new slot (-1: none). */
  then: number;
}

/** M36b: an axis-aligned area on the floor (pixels: centre and half sizes). */
export interface AreaDef {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

/**
 * M36b (Stage 6 plan decisions 1–11): one room's district systems, in pixels and frames. Every
 * named breakable (rig, jammer, cart) is an index into the room's scenery breakables.
 */
export interface DistrictDef {
  /** Bridge corridors (§8.1): a protected group that moves on while its zone is clear. */
  corridors: readonly {
    id: string;
    look: 'walkers' | 'minibus' | 'van';
    zone: AreaDef;
    speed: number;
    route: readonly { x: number; z: number }[];
    /** The wave whose hostiles hold this corridor (solo: a reserve until the last is clear). */
    wave: number;
  }[];
  /** Warned device channels (§8.2, §10.1, §11.1, §14.2): an asset channel id each. */
  devices: readonly {
    /** The channel id; the asset whose authority list names it is the one it writes. */
    id: string;
    x: number;
    z: number;
    /** Picture: a `<sheet>-<cell>` tag of the B8 prop sheets. */
    look: string;
    /** The marked control area the channeller must stay in (local connection, §11.1). */
    tether: AreaDef | null;
    /** The override rig placed at it (breakable index), or -1. */
    rig: number;
  }[];
  /** The courier's jammer (breakable index), or -1 (§10.1). */
  jammer: number;
  /** *Keep the Current* (§10.2): the wave of the interruption team held until step 3 starts. */
  current: { team: number } | null;
  /** Cargo groups (§11.2) with their linked firing position and lane. */
  cargo: readonly {
    /** Index into the stage's cargo list (S6.cargo). */
    group: number;
    x: number;
    z: number;
    look: string;
    zone: AreaDef;
    lane: number;
  }[];
  /** Electric utility carts (§11.1, §18) on marked lanes: a breakable each. */
  carts: readonly { breakable: number; x0: number; x1: number; door: boolean }[];
  /** District people (plan decision 11): story actors without a body. */
  people: readonly {
    who: 'tang' | 'yao' | 'techa' | 'techb';
    x: number;
    z: number;
    speed: number;
    route: readonly { x: number; z: number }[];
    /** A technician who moves only while this area is clear (a protected unit), or null. */
    zone: AreaDef | null;
  }[];
  /** Provisions (§25.2): one item solo, two owned co-op portions (`<id>-half`). */
  food: readonly { weapon: string; x: number; z: number }[];
  /** M36c: the crew, the retrieval team and the robot bay, or null. */
  crew: CrewDef | null;
}

/** A floor point (pixels). */
export interface FloorPoint {
  x: number;
  z: number;
}

/**
 * M36c (Stage 6 plan decisions 1–9): a room's crew systems. Pixels and frames; the robot racks
 * and the clamp are `holds` of the room.
 */
export interface CrewDef {
  /** §16: the active-hostile caps and the reserve rule apply. */
  caps: boolean;
  /** §14.1: the surveillance loads (index into S6.loads), their drop markers and paths. */
  loads: readonly {
    load: number;
    x: number;
    z: number;
    drop: FloorPoint;
    path: readonly FloorPoint[];
    pickup: number;
  }[];
  truck: FloorPoint | null;
  /** §17.4: the restricted heavy gun's spot, and the interior boundary (x, -1: none). */
  gun: FloorPoint | null;
  boundary: number;
  /** §13: Tieniu's home in the bay. */
  tieniu: FloorPoint | null;
  /** §12.1: the evacuation areas (index 0 calibration, 1 charging, 2 gate). */
  areas: readonly { area: number; zone: AreaDef; wave: number; warn: number }[];
  /** §12.2: the civilian robots; `rack` is the index of its release hold in `holds`. */
  robots: readonly {
    look: 'crawler' | 'lifter' | 'carrier';
    x: number;
    z: number;
    speed: number;
    route: readonly FloorPoint[];
    stop: number;
    rack: number;
  }[];
  alcove: FloorPoint | null;
  /** §10.1: where the courier places the jammer, and the frames it takes. */
  courier: { x: number; z: number; place: number } | null;
  /** §15.6: the Breacher's targets (a barrier's breakable index or a station index). */
  breach: readonly {
    kind: 'barrier' | 'station';
    target: number;
    x: number;
    z: number;
    tell: number;
  }[];
  /** §15.5: the Recovery Specialist's two long interactions (frames). */
  recover: number;
  restart: number;
}

/** M34b: the clinic truck's route, repairs, rack and driver (pixels and frames). */
export interface ConvoyDef {
  anchors: readonly { x: number; z: number; secure: boolean }[];
  legs: readonly { speed: number; regroup: number; zone: number; obstruction: string }[];
  start: number;
  repairs: readonly { id: 'wheel' | 'frame'; dx: number; need: number }[];
  hatch: number;
  cases: readonly string[];
  driver: boolean;
  /** M38c: the caravan truck (record and crates in the M38a record, `applyRb`). */
  road?: boolean;
}

/** M34b: a hero hold target (clearance with its fixed fallback, lights, beacon, delivery). */
export interface MedHoldDef {
  /** M36b: `switch`, `lever` (the *Keep the Current* steps) and `isolate` (its skip). */
  kind:
    | 'clear'
    | 'lights'
    | 'beacon'
    | 'deliver'
    | 'switch'
    | 'lever'
    | 'isolate'
    /** M36c: the heavy gun's disposal clamp; a civilian robot's release at its rack. */
    | 'clamp'
    | 'release';
  id: string;
  x: number;
  z: number;
  need: number;
  segments: number;
  fallback: { x: number; z: number; need: number } | null;
  /** M36b: the *Keep the Current* step (1–3; 0: not a step). */
  step?: number;
}

/** M33a civilian zone (Reedwater §10): two story actors evacuate along a route. */
export interface ZoneDef {
  id: string;
  kits: readonly [string, string];
  x: number;
  z: number;
  start: number;
  speed: number;
  route: readonly { x: number; z: number }[];
  timeout: number;
}

// --- M25 objective and grade framework ---------------------------------------------------

/** A condition ladder: states from best to worst, each reached at a hostile-action count. */
export interface LadderDef {
  id: string;
  states: readonly { id: string; at: number; share: number }[];
}

/** Grade shares (0–100) of an evidence case's final outcome. */
export interface OutcomeDef {
  id: string;
  documented: number;
  recovered: number;
  disturbed: number;
  missing: number;
}

export interface ObjectivesDef {
  ladders: readonly LadderDef[];
  outcomes: readonly OutcomeDef[];
}

/** A protected unit (pixels): its ladder id, zone half sizes, hold to free, route to shelter. */
export interface UnitDef {
  id: string;
  ladder: string;
  x: number;
  z: number;
  hw: number;
  hd: number;
  free: number;
  cheer: number;
  speed: number;
  route: readonly { x: number; z: number; wait: boolean }[];
  /**
   * M30 grace (Storm spec §8.2): frames every other hostile action against the unit is
   * pushed back after one completes (0: none), so one event removes at most one band.
   */
  grace: number;
}

export interface CaseDef {
  id: string;
  outcome: string;
  x: number;
  z: number;
  collect: number;
  seal: number;
  recover: number;
  /**
   * M30 contextual recovery (Storm spec §8.3): the unit id whose condition this case lifts by
   * one band once collected before the unit reaches shelter.
   */
  recovers?: string;
  /** M30: optional (one hold, never sealed; the exit does not wait for it). */
  optional?: boolean;
  /** M31: 'collected' starts it in the heroes' care (Stage 4 sealed originals, Secure). */
  start?: 'present' | 'collected';
  /** M31b: the stage exit waits while it is Disturbed (Stage 4 §7.4). */
  commit?: boolean;
  /** M32b: a mandatory evidence anchor; the exit waits until it is sealed (Stage 5 §7.4). */
  required?: boolean;
}

/** A hostile channel against a unit (`unit`) or a case, by index in the arena's list. */
export interface ChannelDef {
  unit: boolean;
  target: number;
  /** M32: index of the arena breakable it works against (`target` is then -1). */
  breakable?: number;
  /** M33a: the Ledger asset (Asset index) it commits; `kits` is then its authority. */
  asset?: number;
  /** M33a: the civilian zone (index) it intimidates. */
  zone?: number;
  /** M34b: against the clinic truck (the warned vehicle-impact action). */
  vehicle?: boolean;
  /** M34b: against a marked case in the truck's rack (the snatch). */
  medcase?: boolean;
  /** M34c: against a clearance hold that is Being Cleared (it goes back to Blocked). */
  obstruction?: boolean;
  /** M34c: drags the nearest tagged loose scenery (the actor's profile `pulls`). */
  loose?: boolean;
  /** M34b: the road-gang role it acts for (the Ledger's authority source). */
  role?: string;
  /** M36b: a Stage 6 device (index into the arena's `district.devices`): its asset channel. */
  device?: number;
  /** M36b: a Stage 6 cargo group (index into `district.cargo`): the Cargo Breach. */
  cargo?: number;
  kind: string;
  x: number;
  z: number;
  tell: number;
  start: number;
  cooldown: number;
  kits: readonly string[];
}

export interface ArenaObjectivesDef {
  units: readonly UnitDef[];
  cases: readonly CaseDef[];
  channels: readonly ChannelDef[];
}

export interface ArenaGradeDef {
  categories: readonly { id: string; measure: 'units' | 'cases'; weight: number }[];
  ranks: readonly number[];
  caps: readonly { category: string; below: number; rank: string }[];
  conditionCaps: readonly { ladder: string; state: string; rank: string }[];
  cheat: 'grade' | 'none';
}

// --- M9 stage journey --------------------------------------------------------------------

/** A food pickup: Health it restores and the PROP-FOOD cell it is drawn with. */
export interface PickupDef {
  x: number;
  z: number;
  heal: number;
  look: number;
}

/** A camera lock: starts when the heroes' centre reaches `at`; holds the view at `view`. */
export interface LockDef {
  at: number;
  view: number;
  /** Arena (ARENAS index) that holds this lock's waves, devices and surge. */
  arena: number;
}

export interface BeatDef {
  id: string;
  name: string;
  area: string;
  backdrop: 'layers' | 'plate';
  width: number;
  heroX: number;
  layout: string;
  /** A checkpoint is taken when this beat begins. */
  checkpoint: boolean;
  objective: string;
  /** Arena (ARENAS index) of the beat between camera locks (no waves). */
  base: number;
  locks: readonly LockDef[];
  pickups: readonly PickupDef[];
  /** Coerced workers to free; look 0 = worker A, 1 = worker B. */
  workers: readonly { x: number; z: number; look: number }[];
  pen: { x: number; z: number } | null;
  /** The recovery cache: opens when every worker of the beat is safe. */
  cache: { x: number; z: number; pickups: readonly PickupDef[] } | null;
  clue: { x: number; z: number; text: string } | null;
  evidence: { x: number; z: number; text: string } | null;
  /** Beats that may follow (indices); two are a branch chosen by the exit lane; none ends. */
  next: readonly number[];
  /** M20: a mounted pursuit beat (CORRIDORS id), or ''. */
  corridor: string;
  /** M20: a greenhouse room beat (ROOMS id), or ''. */
  room: string;
  /** M28: an arena beat (ARENAS index; -1 = none): its waves, scenery and objectives. */
  arena: number;
  /** M28: story moment shown when the beat starts (its id is the run's story flag), or ''. */
  story: string;
  /** M28: story moment shown when the beat's encounter is cleared, or ''. */
  storyClear: string;
  /** M31b: story moment shown when a Resolve-limited rival of the beat withdraws, or ''. */
  withdraw: string;
  /** M20: the route segment (1–4; 0 = none). */
  segment: number;
  /** M20: an optional branch beat: its goal and Museum artifact (null = on the spine). */
  branch: BranchDef | null;
}

/** M20: an optional branch: what completes it and the artifact it is remembered by. */
export interface BranchDef {
  id: string;
  name: string;
  artifact: string;
  artifactName: string;
  /** Every worker of the beat must be freed. */
  workers: boolean;
  /** The beat's clue (a record) must be found. */
  clue: boolean;
  /** M28: every protected unit of the beat's arena must be safe. */
  units: boolean;
  /** These room assets (authored names) must end at `keep` or better. */
  assets: readonly string[];
  /** Worst allowed asset state (AssetState): 1 damaged, 2 critical. */
  keep: number;
  /** M32b: every case of the beat's arena must be sealed. */
  cases?: boolean;
  /** M32b: these named arena structures must not be Broken. */
  holds?: readonly string[];
}

export interface StageRules {
  reviveFrames: number;
  revivePercent: number;
  rejoinPercent: number;
  continuePercent: number;
  reachX: number;
  reachZ: number;
  workerFrames: number;
  clueFrames: number;
  evidenceFrames: number;
  pickupReachX: number;
  pickupReachZ: number;
  defeatHold: number;
  transition: number;
  exitMargin: number;
}

/** A stage definition file (packages/data/stages): Stage 2 is a second file. */
export interface StageDef {
  id: string;
  name: string;
  /** Continues per difficulty index (easy … ultimate). */
  continues: readonly number[];
  rules: StageRules;
  /** Locked hero roster (hero ids); empty: every hero. */
  roster: readonly string[];
  /** Guest heroes who may also play this stage (hero ids). */
  guests: readonly string[];
  /** Medium clear-time thresholds in seconds for the Time grade (S, A, B). */
  timePar: readonly number[];
  /** M11: the data-defined 100-point grade. */
  grade: StageGradeDef;
  /** M11: the run score table. */
  score: StageScoreDef;
  beats: readonly BeatDef[];
  /**
   * M20 layered epilogue: cards shown before the results, in order. `by` picks a card's
   * variants from the run: '' always the same card, capture (resolve or forced),
   * categories (one insert per Ledger category recorded, by its condition), branches (one
   * per completed branch), preservation (by the stage's Preservation grade).
   */
  epilogue: readonly EpilogueCardDef[];
  /** M32b (Stage 5 §14.3): leaderboard bonus points per completed branch (never the rank). */
  branchBonus?: number;
  /** M32b (Stage 5 §18.4): cheat codes that do not apply in this stage. */
  notApplicable?: readonly string[];
  /** M36a: `planned` — in the build, shown, never launched (absent: available). */
  status?: 'available' | 'planned';
  /** M36a (Stage 6 §7, §23): the infrastructure ledger's data (Stage 6 only). */
  ledger?: Stage6LedgerDef;
}

/**
 * M36a (Stage 6 plan decisions 1–3): the five graded assets and their authority lists, the
 * optional results, the record ids in encoded order, the record writers and the score parts.
 */
export interface Stage6LedgerDef {
  ladder: string;
  assets: readonly { id: string; authority: readonly string[] }[];
  /** Infrastructure points per asset: Protected, Functional, Emergency Bypass. */
  points: readonly number[];
  optional: readonly { id: string; values: readonly string[] }[];
  cargo: readonly string[];
  loads: readonly string[];
  gates: readonly string[];
  stations: readonly string[];
  writers: Readonly<Record<string, readonly string[]>>;
  loadPart: number;
  loadIncident: number;
  cargoPart: number;
  pointScale: number;
  branchPoints: number;
}

export interface EpilogueCardDef {
  id: string;
  by:
    | ''
    | 'capture'
    | 'categories'
    | 'branches'
    | 'preservation'
    | 'rescues'
    | 'record'
    // M31b: the originals' outcome, each protected group by condition, the recorder.
    | 'custody'
    | 'people'
    | 'recorder'
    // M32b (Stage 5): the reserve's band and the perimeter's state.
    | 'reserve'
    | 'perimeter';
}

export interface GradeCategoryDef {
  id: string;
  measure:
    | 'workers'
    | 'clues'
    | 'continues'
    | 'time'
    | 'preservation'
    | 'response'
    | 'rescues'
    | 'record'
    | 'capture'
    | 'combat'
    | 'branches'
    | 'route'
    | 'efficiency'
    // M31b (Stage 4 §15).
    | 'custody'
    | 'people'
    | 'control'
    // M32b (Stage 5 §15.1).
    | 'reserve'
    | 'collateral'
    | 'transport'
    | 'boss'
    // M33b (Reedwater §20).
    | 'apprehension'
    | 'civilian'
    | 'mastery'
    | 'resources'
    // M34d (Medicine Road §18).
    | 'delivery'
    | 'protection'
    | 'nonlethal'
    | 'escort'
    // M36a (Stage 6 §23): Infrastructure Protection, Emergency Response, Tactical Discipline,
    // Hero and Team Resilience.
    | 'infrastructure'
    | 'emergency'
    | 'discipline'
    | 'resilience'
    // M37d (The Vanishing Survey §22): Integrity, Custody and Recovery, Civilian and Property Care.
    | 'integrity'
    | 'recovery'
    | 'care'
    // M38d (The Road Between §10)
    | 'caravan'
    | 'travellers'
    | 'conduct'
    // M39a (Stage 7 §16): Evidence, Witnesses, Property (M39e measures them on the record).
    | 'evidence'
    | 'witnesses'
    | 'property'
    // M40a (Stage 8 §18): Archive (M40f measures it on the Intervention record).
    | 'archive';
  weight: number;
  /** continues: points reach zero at this many continues used. */
  allowance: number;
}

export interface StageGradeDef {
  categories: readonly GradeCategoryDef[];
  /** Rank thresholds on the 100-point total: S, A, B (below B is C). */
  ranks: readonly number[];
  /** A category below `below` percent of its weight caps the rank at `rank`. */
  caps: readonly { category: string; below: number; rank: string }[];
  /** M25: 'none' gives a Cheat-Assisted run no grade (Stage 3 §22.2). */
  cheat: 'grade' | 'none';
  /** M28: a rescued person ending in this ladder state caps the rank (Stage 3 §22.2). */
  conditionCaps: readonly { ladder: string; state: string; rank: string }[];
  /** M31b (Stage 4 §15): chain-of-custody caps (absent before Stage 4). */
  custodyCaps?: readonly {
    id: 'breach-and-disruption' | 'second-breach' | 'protected-damage';
    rank: string;
  }[];
  /**
   * M33b (Reedwater §20.2): caps on the run's Ledger, zone and collateral facts, each with
   * its own cause id: the fact at least `min`, or at most `max`, caps the rank at `rank`.
   */
  ledgerCaps?: readonly {
    id: string;
    fact: 'used' | 'disabled' | 'disrupted' | 'undisrupted' | 'collateral';
    min?: number;
    max?: number;
    rank: string;
  }[];
}

export interface StageScoreDef {
  surrendered: number;
  defeated: number;
  fled: number;
  worker: number;
  clue: number;
  evidence: number;
  comboHit: number;
  timeBonus: number;
  continuePenalty: number;
  /** M20 (0 when absent): a completed branch, the capture routes, per Preservation percent. */
  branch: number;
  resolve: number;
  forced: number;
  preservation: number;
  /** Percent per difficulty index. */
  difficulty: readonly number[];
}

// --- M8 same-device co-op ----------------------------------------------------------------

/** Target states a handoff or team finisher asks for. Numbers are encoded; never renumber. */
export const TargetState = { None: 0, Airborne: 1, Stagger: 2, Down: 3 } as const;

/** One handoff state: sender tag, the target state it needs, its window and receiver tags. */
export interface HandoffDef {
  tag: string;
  state: number;
  window: number;
  receivers: readonly string[];
  /** M16 authored pair route (Reciprocal Handoffs): sender and partner hero tags. */
  route: { id: string; name: string; pair: readonly string[] } | null;
}

/** An authored team finisher (Invite and Confirm with Equal Meter Contribution). */
export interface TeamFinisherDef {
  id: string;
  name: string;
  /** Hero tags of the supported pair (either order). */
  pair: readonly string[];
  /** TargetState codes the target may be in. */
  targets: readonly number[];
  /** Team-move action id each participant's kit provides. */
  move: string;
  rangeX: number;
  rangeZ: number;
  /** Authored reposition: distance of each hero from the target (fixed point). */
  place: number;
  /** Attack-meter percent each hero spends. */
  cost: number;
  /** Confirmation window (frames). */
  confirm: number;
  /** Damage-scale floor of the finisher (percent). */
  minScale: number;
  /** M16: a resisting boss may be the target (coordinated strikes as Resolve pressure). */
  bossStrike: boolean;
  /** M32a: matched before every other row (Two Defenders); absent on earlier rows. */
  first?: boolean;
}

/** A tagged co-op action: restraint release, partner interrupt or grab assist. */
export interface CoopActionDef {
  id: string;
  kind: 'release' | 'interrupt' | 'assist';
  /** Interrupt: the enemy grab tag a partner's strike breaks. Assist: the action tag. */
  tag: string;
  reachX: number;
  reachZ: number;
  recovery: number;
}

export interface CoopDef {
  preBuffer: number;
  handoffs: readonly HandoffDef[];
  finishers: readonly TeamFinisherDef[];
  actions: readonly CoopActionDef[];
}

// --- M11 progression (generated from packages/data/progression/progression.yaml) ---------

export type StoreGroup = 'wardrobe' | 'training' | 'technique' | 'collection';
export type StoreKind = 'special' | 'ultimate' | 'outfit' | 'badge';

export interface StoreItemDef {
  /** Stable content ID, e.g. `store.technique.mountain.skybreak-column`. */
  id: string;
  group: StoreGroup;
  hero: string | null;
  kind: StoreKind;
  /** Technique: the catalogue action id. */
  action: string | null;
  /** Outfit or badge: its English name (localized by key). */
  name: string | null;
  /** Outfit placeholder treatment: the colour the sprite is tinted with. */
  tint: string | null;
  price: number;
  band: 'low' | 'medium' | 'high';
  /** Content ID whose first clear reveals the entry (null: visible from first launch). */
  reveal: string | null;
  /** M21: campaign stage id whose opening reveals the entry (null: none). */
  revealStage?: string | null;
  /** Achievement needed before the entry can be bought (null: none). */
  requires: string | null;
  /** Hero Mastery level that grants a technique without Credits (0: no such path). */
  mastery: number;
  /** M28: a Coming-soon preview (Stage 3 DLC outfits): never buyable, no price shown. */
  soon?: boolean;
}

export type AchievementGroup =
  | 'story'
  | 'stageMastery'
  | 'heroMastery'
  | 'combatTechnique'
  | 'discovery'
  | 'coop'
  | 'academy'
  | 'difficulty'
  // M41d (RO-18).
  | 'operations';

export interface AchievementDef {
  id: string;
  group: AchievementGroup;
  name: string;
  credits: number;
  /** Tests story occurrence only: allowed in Cheat-Assisted runs (without Credits). */
  narrative: boolean;
  /** M31b: Assisted aids that disable it (Stage 4 §15, §18.2). */
  aids: readonly ('protection' | 'road' | 'grapple')[];
  /** M32b: never earned by a run that used a continue (Stage 5 §15.3). */
  unbroken?: boolean;
  rule: {
    kind:
      | 'clear'
      | 'heroes'
      | 'stat'
      | 'academy'
      | 'preservation'
      | 'response'
      | 'stats'
      | 'capture'
      | 'branch'
      | 'branches'
      | 'rescues'
      | 'steady'
      | 'dossier'
      | 'recoveries'
      | 'brake'
      // M31b Stage 4: no breach, no disruption.
      | 'chain'
      | 'testimony'
      // M32b Stage 5.
      | 'people'
      | 'reserve'
      | 'alarm'
      | 'bound'
      // M33b No Escape at Reedwater.
      | 'routes'
      | 'passage'
      | 'gate'
      | 'guardians'
      // M34d The Medicine Road.
      | 'seals'
      // M36e Stage 6.
      | 'lanes'
      | 'renewal'
      | 'pursuit'
      | 'reversed'
      | 'intact'
      | 'trail'
      | 'market'
      | 'lift'
      // M38d The Road Between (spec §13): Clean Hands.
      | 'cleanHands'
      // M39e Stage 7 (spec §17).
      | 'nothingErased'
      | 'everyVoiceSafe'
      | 'publicTrust'
      | 'lastRedaction'
      // M40f Stage 8 (spec §19).
      | 'everyoneReturns'
      | 'fullAccount'
      | 'peaceWithoutRuin'
      | 'everyVector'
      // M41d Random Operations (RO-18).
      | 'opsLineHeld'
      | 'opsHelpArrived'
      | 'opsSeasoned'
      | 'opsSharedDuty';
    content: string | null;
    rank: string | null;
    difficulty: string | null;
    count: number;
    stat: RunStatName | null;
    min: number;
    coop: boolean;
    state: 'certified' | 'mastered' | null;
    /** M35b: what an `academy` rule counts (null: lessons at `state`, `count` of them). */
    scope: 'courses' | 'route' | 'drills' | 'open' | null;
    /** M35b: the package a `route` scope names. */
    academyRoute: string | null;
    /** M21: run counters that must all be within their bounds (kind stats). */
    all?: readonly { stat: RunStatName; min: number | null; max: number | null }[];
    /** M21: Preservation grade id (kind preservation). */
    grade?: string | null;
    /** M21: most mounted rewinds allowed (kind response). */
    rewinds?: number | null;
    /** M21 capture: route, how the gun was lost, least rounds then, Scorched Claim allowed. */
    route?: 'surrender' | 'forced' | null;
    gun?: 'disarmed' | 'broken' | 'emptied' | null;
    rounds?: number;
    scorch?: boolean;
    /** M21: branch id (kind branch). */
    branch?: string | null;
    /** M28: Sponsor Dossier page id (kind dossier). */
    entry?: string | null;
  };
}

/** Run counters an achievement may name (M11 and M21; `callsUnbroken` is derived). */
export type RunStatName =
  | 'bestHits'
  | 'revives'
  | 'allClues'
  | 'reciprocal'
  | 'accord'
  | 'calls'
  | 'callsBroken'
  | 'callsUnbroken'
  | 'breachesStopped'
  | 'breachesDone'
  | 'grenadeDamage';

export type LessonGoal =
  | 'walk'
  | 'jump'
  | 'dash'
  | 'recipe'
  | 'guard'
  | 'exact'
  | 'counter'
  | 'special'
  | 'ultimate'
  // M21 drill goals, read from the drill room's own records.
  | 'reciprocal'
  | 'teamFinisher'
  | 'pursuitControl'
  | 'pursuitSave'
  | 'firearmShot'
  | 'grenadeReturn'
  | 'disarm'
  | 'repair'
  | 'containerOpen'
  | 'callBreak'
  | 'breachStop'
  // M28 Stage 3 drill goals.
  | 'rescue'
  | 'redirect'
  // M31c Stage 4 drill goals.
  | 'interrupt'
  | 'escape'
  | 'breaker'
  // M35a core goals (review 24 check 3), read from records the yard already keeps.
  | 'depth'
  | 'pickup'
  | 'eat'
  | 'aerial'
  | 'low'
  | 'ground'
  | 'throw'
  | 'weaponHit'
  | 'technique'
  // M35b package goals (review 24 check 3).
  | 'impact'
  | 'fragment'
  | 'hazardGuard'
  | 'coopRedirect'
  | 'handoff'
  | 'stabilize'
  | 'shelter'
  | 'debrisRedirect'
  | 'evacuate'
  | 'restrain'
  | 'hookControl'
  | 'gateInterrupt'
  | 'barrierClear'
  | 'caseRecover'
  | 'repairGuard'
  | 'safeDismount'
  // M37d Survey Recovery Drill.
  | 'caseVerify'
  | 'caseTag'
  | 'caseIntact'
  | 'groupClear'
  | 'liftStop';

export interface LessonPhaseDef {
  goals: readonly LessonGoal[];
  count: number;
  /** Time limit in frames (0: none). */
  frames: number;
}

export interface LessonDef {
  id: string;
  course: string;
  name: string;
  /** Recipe the Demonstration plays through the hero (null: a described demonstration). */
  demo: string | null;
  recipe: string | null;
  /** The training enemy attacks (defense lessons). */
  trainer: boolean;
  /** Attack meter the lesson starts with, in percent. */
  meter: number;
  /** M21: the lesson's fixed hero (null: the hero chosen in the Academy). */
  hero?: string | null;
  /** M35a (AC-5): a fixed short list of heroes (empty: the Academy's lesson heroes). */
  heroes?: readonly string[];
  /** M35a: the technique (action id) the `technique` goal reads. */
  technique?: string | null;
  /** M35a (AC-11): where a lesson without a drill runs (the yard; `mill`: the Lab corner). */
  place?: 'yard' | 'mill' | null;
  /** M21 drill: a test room, corridor, or pair showcase with its partner (null: the yard). */
  drill?: {
    room: string | null;
    corridor: string | null;
    showcase: string | null;
    /** M28: an arena drill (a Stage 3 encounter or a Combat Lab room). */
    arena?: string | null;
  } | null;
  /**
   * M35b: a second hero joins (Player 2 in same-device co-op, else the demonstration
   * partner in slot 2).
   */
  partner?: boolean;
  /** M35b: training partners who attack in a yard lesson (0: none; `trainer` lessons 1). */
  attackers?: number;
  /** M35b: the yard's floor weapons are out. */
  armory?: boolean;
  /** M35b: provisions lie on the yard floor beside the hero. */
  provisions?: boolean;
  /** M35b: a tool (weapon id) laid beside the hero for the lesson. */
  loan?: string | null;
  /** M35b Acquisition Challenge: the Store technique Certified grants (no Credits). */
  grants?: string | null;
  guided: readonly LessonGoal[];
  trial: LessonPhaseDef;
  /** The optional Mastery Goal (M35b: null for an Acquisition Challenge, which has none). */
  mastery: LessonPhaseDef | null;
}

/** M35b (plan decision 1): when an Academy package opens on a profile. */
export type PackageOpens =
  | 'start'
  | { stage: string }
  | { complete: string }
  | { mission: string }
  | { hero: string }
  // M37d: a Curated Mission cleared on the profile (the after-clear lessons).
  | { cleared: string };

export interface AcademyRouteDef {
  id: string;
  name: string;
  /** M35a (AC-6): false records the learning states but pays no Credits. */
  credits?: boolean;
  /** M35a (AC-5): a guest hero is offered in this package before the unlock (no Mastery). */
  guestOnly?: boolean;
  /** M38a: heroes this package never offers (no playable Kael in the Kael Matchup Lab). */
  excludeHeroes?: readonly string[];
  /** M35b: when the package opens (default `start`). */
  opens?: PackageOpens;
  lessons: readonly LessonDef[];
}

export interface ProgressionDef {
  bands: { low: number; medium: number; high: number };
  payout: {
    completion: number;
    difficulty: readonly number[];
    rank: Record<'C' | 'B' | 'A' | 'S', number>;
    once: { firstClear: number; firstRank: Record<'B' | 'A' | 'S', number>; allClues: number };
    academy: { certified: number; mastered: number };
    masteryLevel: number;
  };
  mastery: { clear: number; perRank: number; perLevel: number; maxLevel: number };
  store: readonly StoreItemDef[];
  achievements: readonly AchievementDef[];
  academy: readonly AcademyRouteDef[];
  /** M21 campaign layer: stages in Story Mode order. */
  campaign: readonly CampaignStageDef[];
  /** M21 Village Museum and Archive. */
  museum: readonly MuseumEntryDef[];
  dossier: readonly DossierEntryDef[];
  research: {
    milestones: readonly { id: string; stage: string | null }[];
    inputs: readonly { id: string; milestone: string; stage: string; unlock: UnlockDef }[];
  };
}

/** M21 unlock rule: always, start, complete, open, or branch (with its id). */
export interface UnlockDef {
  kind: 'always' | 'start' | 'complete' | 'open' | 'branch' | 'mission' | string;
  branch: string | null;
  /** M30: the Curated Mission package whose clear unlocks it (kind `mission`). */
  mission?: string;
  /** M33b: any one of these completed branches of the mission unlocks it (kind `mission`). */
  anyBranch?: readonly string[];
  /** M36e: every one of these branches completed in the same finished run (kind `branch`). */
  allBranches?: readonly string[];
}

export interface CampaignStageDef {
  /** Stage file id (`stage2`). */
  id: string;
  /** Story content ID (`story.stage2.prosperity-under-siege`). */
  content: string;
  /** The stage that must be completed once first (null: open from the start). */
  opens: string | null;
  /** What's New briefing cards shown before the first run (text keys). */
  whatsNew: readonly string[];
  /** M36a: `planned` — shown on the stage select, never launched (absent: available). */
  status?: 'available' | 'planned';
  /**
   * The title screen this stage brings once it has been completed at least once (any
   * difficulty, Cheat-Assisted included): the village loop clip, its still, the menu
   * picture and the village music. The village shows the one of the latest completed stage, else the first stage's.
   */
  titleScreen: {
    clip: string;
    still: string;
    menuBg: string;
    /** The village music (cue and state of the stage's score). */
    music: { cue: string; state: string };
  };
}

export interface MuseumEntryDef {
  id: string;
  section: 'picture' | 'cinema' | 'music' | 'sound' | 'collection' | string;
  stage: string;
  /** Shell art key, cinematic id, `cue:state`, sound id or artifact id. */
  asset: string;
  unlock: UnlockDef;
}

export interface DossierEntryDef {
  id: string;
  kind: 'fact' | 'theory' | 'page' | string;
  stage: string;
  /** M28: the picture of a `page` entry (null: none). */
  asset: string | null;
  unlock: UnlockDef;
}

// --- M17 mounted system ------------------------------------------------------------------

/** Mounted action slots (shared by every hero). Numbers are data codes; never renumber. */
export const MountedSlot = {
  Neutral: 0,
  Directional: 1,
  Hop: 2,
  Lean: 3,
  Special: 4,
  Ultimate: 5,
} as const;

/** Where a mounted Special moves before its strike. */
export const Seek = { None: 0, Threat: 1, Partner: 2, Ahead: 3 } as const;

/** One hero's mounted action (fixed point for distances and speeds, frames at 60 Hz). */
export interface MountedActionDef {
  id: string;
  name: string;
  slot: number;
  startup: number;
  active: number;
  recovery: number;
  /** Alongside box (neutral, Special): |dx| ≤ reachX, |dz| ≤ reachZ. */
  reachX: number;
  reachZ: number;
  /** Directional kick: the neighbouring lane from `near` to `far` across the road. */
  near: number;
  far: number;
  damage: number;
  stability: number;
  /** Attack Bar gain on a hit (meter units). */
  meter: number;
  /** Steering penalty after a whiff (frames). */
  miss: number;
  /** Evasion window (action frames, inclusive; to < from = none). */
  evadeFrom: number;
  evadeTo: number;
  /** Lean: Stability restored when the window evades an attack. */
  restore: number;
  seek: number;
  /** Frames of partner protection (Escort, Ultimates). */
  guard: number;
  /** Forward speed added during the action. */
  boost: number;
  /** Ultimate: reach along the road. */
  radius: number;
}

export interface BikeDef {
  id: string;
  name: string;
  plates: string[];
  /** M24 mount catalogue: kind (MountKind), what zero Stability does, on-foot speed. */
  kind: number;
  atZero: 'recover' | 'dismount';
  fallback: number;
  base: number;
  min: number;
  max: number;
  accel: number;
  brake: number;
  steer: number;
  laneDrift: number;
  assistDrift: number;
  stability: number;
  recover: { delay: number; every: number; amount: number };
  wobble: number;
  impact: { barrier: number; gate: number; push: number };
  crash: number;
  protect: number;
  rescue: { window: number; x: number; z: number; restore: number };
  tether: { soft: number; hard: number; slow: number; assist: number };
  hop: {
    frames: number;
    height: number;
    rampFrames: number;
    rampHeight: number;
    shift: number;
    shiftFrames: number;
  };
}

/** Road Rider action kinds. Numbers are data codes; never renumber. */
export const RiderKind = { Check: 0, Boot: 1, Cutoff: 2, Fade: 3, Brace: 4, Breakaway: 5 } as const;

export interface RiderActionDef {
  id: string;
  name: string;
  kind: number;
  windup: number;
  active: number;
  recovery: number;
  reachX: number;
  reachZ: number;
  damage: number;
  stability: number;
}

export interface RoadRiderDef {
  id: string;
  name: string;
  health: number;
  stability: number;
  recover: { delay: number; every: number; amount: number };
  warn: number;
  catchUp: number;
  steer: number;
  settle: number;
  crash: number;
  braceShare: number;
  breakaway: number;
  actions: RiderActionDef[];
}

export interface MountedDifficultyDef {
  /** Road Rider Stability in percent of the base value. */
  riderStability: number;
  /** Road Rider damage (Health and Stability) in percent. */
  damage: number;
  /** Extra telegraph frames (Easy). */
  windup: number;
  /** Committed mounted attacks at a time (never two on one hero). */
  committed: number;
  /** Every n-th hit on an approaching rider is braced (0 = never). */
  brace: number;
}

/** Obstacle kinds. Numbers are data codes; never renumber. */
export const ObstacleKind = { Barrier: 0, Gate: 1, Ramp: 2 } as const;

export interface CorridorDef {
  id: string;
  name: string;
  goal: string;
  /** M24: index into `MountedDef.mounts`. */
  mount: number;
  start: number;
  finish: number;
  length: number;
  road: { at: number; top: number; bottom: number }[];
  obstacles: { at: number; z: number; kind: number; hw: number; hd: number }[];
  equipment: { id: string; name: string; at: number; side: number }[];
  checkpoints: number[];
  /** M19 Marek's mounted intercept: where he rides in, his Stability percent, his lane. */
  boss: { at: number; stability: number; lane: number } | null;
  /** M36c (Stage 6 §9): the courier pursuit and its three Pressure Gates (fixed point). */
  s6?: S6RideDef;
  /** M39c (Stage 7 §7.3): the cleanup convoy corridor's Pressure Gates (only that corridor). */
  s7?: S7RideDef;
  waves: {
    at: number;
    /** Lowest difficulty index that has this wave. */
    min: number;
    /** Equipment index the wave's rider goes for (-1 = the heroes). */
    target: number;
    riders: { from: number; lane: number }[];
  }[];
}

/** M36c: the courier pursuit's data (positions fixed point, times frames). */
export interface S6RideDef {
  courier: { lead: number; lane: number; guarded: number; hw: number; hd: number };
  /** In gate order; `gate` indexes S6.gates. */
  gates: {
    gate: number;
    from: number;
    to: number;
    lane: number;
    screen: number;
    control: number;
    need: number;
  }[];
}

/** M39c: the Freight Service Corridor's data (positions fixed point, times frames). */
export interface S7RideDef {
  courier: { lead: number; lane: number };
  /**
   * M40d (Stage 8 §9 *Cut Off the Withdrawal*): the same ride on the Transport Hub, its gates the
   * Intervention record's (PK_GATES) and the convoy ahead in the courier's place; `seals` is the
   * Yard's inherited route state (completed route seals, 0 to 2). Absent on Stage 7.
   */
  stage8?: { seals: number };
  /** Frames of Interact held at the slowest pace for the voluntary safe step-off. */
  dismount: number;
  /** In gate order; `gate` indexes the M39a record's gates (HL_GATES). */
  gates: {
    gate: number;
    from: number;
    to: number;
    lane: number;
    /** The screen line, the barrier or the transfer reader (x; its lane's depth). */
    target: number;
    /** The on-foot path's marked control (x) and its hold. */
    control: number;
    need: number;
  }[];
}

export interface MountedDef {
  bike: BikeDef;
  /** M24: every mount a corridor can name; mounts[0] is the bike. */
  mounts: BikeDef[];
  rider: RoadRiderDef;
  /** Easy … Ultimate. */
  difficulty: MountedDifficultyDef[];
  /** Six actions per roster hero, in slot order (HERO_DATA order). */
  heroes: MountedActionDef[][];
  corridors: CorridorDef[];
}

// --- M18 greenhouse: Layered Pantry, containers, Preservation Ledger, grenade -------------

/** A Layered Pantry recovery item (Stage 2 spec §10). Defense out of 100, meter of 1000. */
export interface PantryDef {
  id: string;
  name: string;
  health: number;
  defense: number;
  meter: number;
  rare: boolean;
}

/** An ownership-aware container kind. Sizes are fixed point half widths and height. */
export interface ContainerKindDef {
  id: string;
  name: string;
  /** Hostile or damaged property: opened by strikes. Otherwise protected: Interact only. */
  hostile: boolean;
  /** Protected: frames of the opening. */
  open: number;
  /** Hostile: integrity strikes must empty. */
  integrity: number;
  hw: number;
  hd: number;
  h: number;
}

/** Ledger categories. Numbers are encoded; never renumber. */
export const LedgerCategory = {
  Workers: 0,
  Aquatic: 1,
  Crops: 2,
  Systems: 3,
  Supplies: 4,
} as const;

/** A Preservation Ledger asset kind (spec §6). Conditions are plain integers. */
export interface LedgerKindDef {
  id: string;
  name: string;
  category: number;
  condition: number;
  damaged: number;
  critical: number;
  weight: number;
  /** Essential systems stop at Safe fallback (repairable) instead of being Lost. */
  essential: boolean;
  /** Loses condition while no pump runs. */
  aquatic: boolean;
  /** A pump: aquatic assets drain while every pump is Critical or worse. */
  circulation: boolean;
  repairEvery: number;
  repairAmount: number;
  hw: number;
  hd: number;
  h: number;
  /** M19: a room control a Systems Saboteur may breach. */
  control: boolean;
}

export interface GreenhouseRoomDef {
  id: string;
  name: string;
  width: number;
  /** ARENAS index of the room's waves (hidden arena), or -1. */
  arena: number;
  assets: readonly { id: string; kind: number; x: number; z: number }[];
  containers: readonly {
    kind: number;
    x: number;
    z: number;
    /** Pantry index, or a weapon id (item -1). */
    contents: readonly { item: number; weapon: string }[];
  }[];
  pantry: readonly { item: number; x: number; z: number }[];
  shutter: { x: number; z: number; asset: number } | null;
  rack: {
    x: number;
    z: number;
    asset: number;
    loose: number;
    topple: number;
    fragment: string;
    fallW: number;
    fallD: number;
    fallDamage: number;
    seedlings: number;
    right: number;
  } | null;
  jet: {
    x: number;
    z: number;
    lanes: readonly { x0: number; x1: number; z0: number; z1: number }[];
    warn: number;
    active: number;
    cooldown: number;
    damage: number;
    push: number;
    restore: number;
  } | null;
  redirect: {
    x: number;
    z: number;
    solo: number;
    coop: number;
    restore: number;
    cooldown: number;
  } | null;
  restraint: {
    x: number;
    z: number;
    zx: number;
    zz: number;
    hw: number;
    hd: number;
    frames: number;
    large: number;
    cooldown: number;
  } | null;
  grenadier: { x: number; z: number } | null;
  /** M19: the room's one grenade belongs to its first Systems Saboteur. */
  saboteurGrenade: boolean;
  /** M19: the optional asset Marek's Scorched Claim goes for (asset index, -1 = none). */
  scorch: number;
  /** M19: story NPCs standing in the room (Tomas Rell). */
  npcs: readonly { id: string; x: number; z: number }[];
}

export interface GreenhouseDef {
  pantry: readonly PantryDef[];
  pantryReach: { x: number; z: number };
  containers: readonly ContainerKindDef[];
  ledger: readonly LedgerKindDef[];
  rules: {
    strike: number;
    impact: number;
    maxHit: number;
    guard: number;
    drain: { every: number; floor: number };
    stable: number;
    reach: { x: number; z: number };
  };
  /** Grade bands, highest first; the last band starts at 0. */
  grades: readonly { id: string; name: string; min: number }[];
  grenade: {
    weapon: string;
    remove: number;
    arm: number;
    aim: number;
    fuse: number;
    radius: number;
    damage: number;
    push: number;
    lift: number;
    integrity: number;
    ledger: number;
    every: number;
  };
  rooms: readonly GreenhouseRoomDef[];
}

// --- M26 Mission Hub catalogue -----------------------------------------------------------

export type MissionFamily = 'chronicle' | 'remix' | 'curated' | 'operation';
export type CanonLabel = 'canonical' | 'side-story' | 'remix' | 'generated';

/** M26: one Mission Hub content package (missions.yaml). */
export interface MissionPackageDef {
  /** Stable content ID (`curated.storm-over-qinglan`); never changes once released. */
  id: string;
  /** Package version: records of an older version are Legacy records. */
  version: number;
  family: MissionFamily | string;
  canon: CanonLabel | string;
  /** The story stage it follows on the timeline, and its order after that stage. */
  after: string;
  place: number;
  /** Opens when this story stage is completed, or this Chronicle is authenticated. */
  gate: { stage: string | null; chronicle: string | null };
  objective: string;
  players: readonly number[];
  /**
   * any (unique pickable heroes, plus `list`), pool (these heroes), fixed (solo the first,
   * co-op the first two; M32c `soloPick`: solo picks any one of them).
   */
  heroes: {
    rule: 'any' | 'pool' | 'fixed' | string;
    list: readonly string[];
    soloPick?: boolean;
    /** M38a: co-op picks two different heroes of the list (The Road Between's founders). */
    coopPick?: boolean;
  };
  difficulties: readonly string[];
  status: 'available' | 'planned' | string;
  milestone: string | null;
  /** The arena an available package launches. */
  arena: string | null;
  /** M30: the stage file a journey mission launches (Storm over Qinglan), or null. */
  stage: string | null;
  /** M32c: the run's rule flag ('remix': a Mission Remix of the stage), or null. */
  rules: string | null;
  /** A test package shown only in the M26 Lab profiles. */
  lab: boolean;
}

export interface StoryChoiceDef {
  id: string;
  stage: string;
  options: readonly string[];
}

export interface MissionsDef {
  /** Story stages in campaign order (gates name these). */
  timeline: readonly string[];
  packages: readonly MissionPackageDef[];
  storyChoices: readonly StoryChoiceDef[];
}

// --- M34a The Medicine Road ledger and grade (medicineroad.yaml) --------------------------

/** M34a: one of the six marked cases (§8.2) and its category. */
export interface MedCaseDef {
  id: string;
  category: 'medicine' | 'diagnostic' | 'supply' | string;
}

/** M34a: a grade cap of §18.3 (a fact reaching `min` caps the rank). */
export interface MedCapDef {
  id: string;
  fact: 'incidents' | 'scuffed' | 'damaged' | 'zone' | string;
  min: number;
  rank: string;
}

/** M34a: packages/data/missions/medicineroad.yaml (review 22 check 7). */
export interface MedicineRoadDef {
  ledger: {
    cases: readonly MedCaseDef[];
    repairs: readonly string[];
    /** Ledger change → the sources that may make it (role ids, `hero`, `canon`). */
    authority: Readonly<Record<string, readonly string[]>>;
  };
  grade: {
    ranks: readonly number[];
    categories: readonly { id: string; weight: number }[];
    delivery: { cargo: number; vehicle: number; repairs: number; route: number };
    caps: readonly MedCapDef[];
    timePar: readonly number[];
  };
}

// --- M37a The Vanishing Survey records and grade (vanishingsurvey.yaml) -------------------

/** M37a: a genuine item of the manifest (§7, §34.3). */
export interface VsItemDef {
  id: string;
  link: string;
  shell: 'compact' | 'long' | 'slim' | string;
  carriable: boolean;
  colour: string;
  /** The six evidence fields (`VanishingSurveyDef.fields`) and their values. */
  evidence: Readonly<Record<string, string>>;
}

/** M37a: a decoy design (§8, §15.2, §34.3): the fields it changes from the item it imitates. */
export interface VsDesignDef {
  id: string;
  imitates: string;
  sleeve: boolean;
  changes: Readonly<Record<string, string>>;
}

/** M37a: a grade cap of §22 (a fact reaching `min` caps the rank). */
export interface VsCapDef {
  id: string;
  fact: 'incidents' | 'scuffed' | 'both' | 'damaged' | 'property' | string;
  min: number;
  rank: string;
}

/** M37a: packages/data/missions/vanishingsurvey.yaml (review 28 checks 3, 4, 7, 8, 11, 12). */
/**
 * M38a · The Road Between (spec 1.0 §5, §10; review 30 reading c): the escort's crates,
 * traveller groups, property ledgers, who may write each record change, and the Wayfarer
 * Escort Grade's numbers (packages/data/missions/roadbetween.yaml).
 */
export interface RoadBetweenDef {
  links: readonly string[];
  crates: readonly string[];
  travellers: readonly string[];
  property: readonly string[];
  authority: Readonly<Record<string, readonly string[]>>;
  grade: {
    ranks: readonly number[];
    categories: readonly { id: string; weight: number }[];
    /** Points by the truck's end condition (Sound, Worn, Damaged). */
    truck: readonly number[];
    /** Points per crate delivered (Intact, Scuffed). */
    crate: readonly number[];
    /** A traveller group's share (With, Stumbled, Left behind). */
    travellers: readonly number[];
    conduct: { custody: number; fled: number; disarm: number; property: number };
    propertyBands: { disturbed: number; damaged: number };
    timePar: readonly number[];
    caps: readonly { id: string; fact: string; min: number; rank: string }[];
    branchPoints: number;
  };
}

/**
 * M39a (Stage 7 spec §5–§16, §25; review 32 reading a): the Hidden Ledger record's ids in encoded
 * order, who may write each change, and the grade's numbers (packages/data/missions/
 * hiddenledger.yaml).
 */
export interface HiddenLedgerDef {
  links: readonly string[];
  ledgers: readonly string[];
  /** The mandatory groups first, then the supplemental group. */
  groups: readonly string[];
  mandatoryGroups: number;
  property: readonly string[];
  robot: readonly {
    id: string;
    encounter: string;
    effects: readonly ('cover' | 'interference' | 'delay')[];
  }[];
  gates: readonly string[];
  nodes: readonly string[];
  /** Each branch's authored steps after Accepted; the last is `rejoined`. */
  branches: readonly { id: string; steps: readonly string[] }[];
  purge: readonly string[];
  authority: Readonly<Record<string, readonly string[]>>;
  grade: {
    ranks: readonly number[];
    categories: readonly { id: string; weight: number }[];
    /** Points per ledger by integrity (Preserved, Reconstructed, Essential Core). */
    ledger: readonly number[];
    nodes: number;
    custody: number;
    /** Points per mandatory group by condition (Protected, Disrupted, Emergency Extracted). */
    group: readonly number[];
    firstRoutes: number;
    combat: { custody: number; fled: number; mastery: number };
    /** A property ledger's share (Protected, Disturbed, Damaged). */
    property: readonly number[];
    propertyBands: { disturbed: number; damaged: number };
    timePar: readonly number[];
    nodeIncident: number;
    caps: readonly { id: string; fact: string; min: number; rank: string }[];
    branchPoints: number;
  };
}

/** M40a (Stage 8 spec §3–§19, §27): the Intervention record's ids, authority and grade numbers. */
export interface InterventionDef {
  links: readonly string[];
  /** The two mandatory cohorts with their once-only hostile actions. */
  cohorts: readonly { id: string; actions: readonly string[] }[];
  /** The three archive tokens with the kits that may spend each (the Transmission Index last). */
  tokens: readonly { id: string; sources: readonly string[] }[];
  /** The Custody Incident Ledger's three entries, each with its leader. */
  custody: readonly { id: string; source: string }[];
  seals: readonly string[];
  gates: readonly string[];
  property: readonly string[];
  robot: readonly {
    id: string;
    encounter: string;
    effects: readonly ('cover' | 'interference' | 'guidance' | 'relay')[];
  }[];
  /** Each branch's authored steps after Accepted; the last is `rejoined`. */
  branches: readonly { id: string; steps: readonly string[] }[];
  /** The leaders in custody order (Damon, Rhea, Han). */
  leaders: readonly string[];
  wearables: readonly string[];
  answers: readonly string[];
  authority: Readonly<Record<string, readonly string[]>>;
  /** M40d (§13): the formation caps by difficulty (solo, co-op) and the formation family ids. */
  compact: { caps: readonly (readonly number[])[]; formations: readonly string[] };
  grade: {
    ranks: readonly number[];
    categories: readonly { id: string; weight: number }[];
    /** Points per cohort by condition (Secure, Delayed, Emergency Assisted). */
    cohort: readonly number[];
    allSecure: number;
    /** Points by Archive condition (Complete, Reconstructed, Essential Set). */
    archive: readonly number[];
    custody: { base: number; entry: number; floor: number };
    combat: { custody: number; fled: number; mastery: number };
    /** A property ledger's share (Protected, Disturbed, Damaged). */
    property: readonly number[];
    propertyBands: { disturbed: number; damaged: number };
    timePar: readonly number[];
    incident: number;
    caps: readonly { id: string; fact: string; min: number; rank: string }[];
    branchPoints: number;
  };
}

export interface VanishingSurveyDef {
  links: readonly { id: string; exit: boolean; bay?: string }[];
  fields: readonly string[];
  items: readonly VsItemDef[];
  designs: readonly VsDesignDef[];
  decoys: readonly { id: string; design: string }[];
  civilians: readonly string[];
  property: readonly string[];
  /** Record change → the sources that may make it (role ids, `hero`, `canon`, `ivo`). */
  authority: Readonly<Record<string, readonly string[]>>;
  grade: {
    ranks: readonly number[];
    categories: readonly { id: string; weight: number }[];
    integrity: readonly number[];
    custody: { advance: number; station: number; escape: number };
    care: { civilians: number; property: number; group: number; disrupted: number };
    propertyBands: { disturbed: number; damaged: number };
    debits: { wrong: number; decoy: number };
    timePar: readonly number[];
    caps: readonly VsCapDef[];
    branchPoints: number;
  };
  /**
   * M37b: frames of the heroes' Inspect, Mark and Tag holds, the frames a case rests after a
   * stopped carrier job, and the pressure events at once (solo, co-op; §15.3, §20).
   */
  holds?: { inspect: number; mark: number; tag: number; rest: number; events: readonly number[] };
  /** M37c: the salvage ring's caps (easy … ultimate), channel frames and formations. */
  ring?: VsRingDef;
}

/** M37c: vanishingsurvey.yaml `ring` (plan decisions 1–5). Frames at 60 Hz. */
export interface VsRingDef {
  caps: { solo: readonly number[]; coop: readonly number[] };
  frames: {
    drag: number;
    lever: number;
    harness: number;
    sleeve: number;
    unsleeve: number;
    intimidate: number;
    load: number;
    warn: number;
    lock: number;
    swing: number;
    drop: number;
    gap: number;
    stagger: number;
  };
  formations: readonly {
    id: string;
    members: readonly { kit: string; dx: number; z: number; coop: boolean }[];
    specialists: readonly { from: string; to: string; minDifficulty: string }[];
  }[];
}

// --- M41a Random Operations data (packages/data/operations/operations.yaml) ----------------

export type OpsObjective = 'defeat' | 'safeguard';
export type OpsRole = 'core' | 'complement' | 'specialist' | 'elite';
export type OpsTag =
  | 'village'
  | 'river'
  | 'mountain'
  | 'road'
  | 'market'
  | 'industrial'
  | 'civic'
  | 'historical'
  | 'indoor';
export interface OpsNode {
  x: number;
  z: number;
}
export interface OpsPackageDef {
  id: string;
  /** `stage`: the Story stage's own completion; otherwise the Hub package whose clear admits it. */
  clear: string;
  outfit: 'base' | 's3';
  era: 'modern' | 'historical';
}
export interface OpsArenaDef {
  id: string;
  origin: string;
  source: string;
  place: string;
  width: number;
  objectives: OpsObjective[];
  players: number[];
  spawn: { left: OpsNode[]; right: OpsNode[] };
  extraction: { edge: 'left' | 'right'; x: number; z: number };
  target: OpsNode;
  camera: { min: number; max: number };
  sizeLimit: number;
  pressureCap: number;
  tags: OpsTag[];
  targetTime: number;
}
export interface OpsEnemyDef {
  kit: string;
  origin: string | null;
  era: 'modern' | 'historical';
  exclude: 'story' | 'mounted' | 'civilian' | 'lab' | 'special' | null;
  /** Difficulty index of the lowest difficulty it may appear at. */
  floor: number;
  role: string | null;
  opsRole: OpsRole | null;
  objectiveAttacker: boolean;
  bodyWidth: number;
}
export interface OpsTargetDef {
  id: string;
  kind: 'person' | 'object';
  tags: OpsTag[];
  art: string;
  cell: number;
}
export interface OpsCacheDef {
  id: string;
  restores: 'health' | 'guard' | 'meter';
  percent: number;
}
export interface OperationsDef {
  packages: OpsPackageDef[];
  arenas: OpsArenaDef[];
  enemies: OpsEnemyDef[];
  targets: OpsTargetDef[];
  weapons: string[];
  caches: OpsCacheDef[];
  budgets: {
    cost: Record<OpsRole, number>;
    coop: number;
    maxPerAct: number;
    defeat: Record<string, number[]>;
    safeguard: Record<string, number[]>;
  };
  /** M41b: how a Defeat operation runs on the floor and its ledger (frames, percent). */
  defeat: OpsDefeatDef;
  /** M41c: how a Safeguard operation runs on the floor and its ledger (frames, px, percent). */
  safeguard: OpsSafeguardDef;
}
export interface OpsSafeguardDef {
  firstAct: number;
  extraction: number;
  spread: number;
  tell: number;
  firstOffer: number;
  cooldown: number;
  grace: number;
  stagger: number;
  reach: number;
  approach: number;
  stabilizeAt: number;
  stabilize: number;
  holdReach: { x: number; z: number };
  responders: { speed: number; care: number };
  brakeGap: number;
  targetHalf: { x: number; z: number };
  ledger: {
    weights: { objective: number; combat: number; efficiency: number; difficulty: number };
    bands: number[];
    ranks: number[];
    combatLoss: number;
  };
}
export interface OpsDefeatDef {
  firstAct: number;
  intermission: number;
  countdown: number;
  cacheAfter: number[];
  reviveAt: number;
  entryGap: number;
  coopFloor: number;
  ledger: {
    weights: { objective: number; combat: number; efficiency: number; difficulty: number };
    perAct: number;
    scenery: number;
    ranks: number[];
    efficiency: number[];
    combatLoss: number;
  };
}
