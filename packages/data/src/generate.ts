/**
 * Action data: hero files in packages/data/heroes and enemy kits in packages/data/enemies
 * are validated against a TypeBox schema, checked for consistency (link targets, unique
 * input slots), converted to the simulation's integer units and written to
 * packages/sim/src/combat/heroes.gen.ts.
 *
 *   pnpm gen:heroes
 *
 * The generated module is committed; a test fails when it is out of date. This file has
 * no relative imports so Node can run it directly with type stripping.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { type Static, Type as T } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import { parse } from 'yaml';
import { loadOperations, opsRegistryArenas } from './operations.ts';

const Dir = T.Union([
  T.Literal('neutral'),
  T.Literal('forward'),
  T.Literal('backward'),
  T.Literal('up'),
  T.Literal('down'),
  T.Literal('vertical'),
]);
const Frames = T.Integer({ minimum: 0, maximum: 600 });
const Frame1 = T.Integer({ minimum: 1, maximum: 600 });
const FrameRange = T.Object({ from: Frame1, to: Frame1 }, { additionalProperties: false });
const SlotDir = T.Union([
  T.Literal('neutral'),
  T.Literal('forward'),
  T.Literal('backward'),
  T.Literal('up'),
  T.Literal('down'),
]);
const Px = T.Number({ minimum: -2000, maximum: 2000 });

const Hitbox = T.Object(
  {
    x: Px,
    w: T.Number({ exclusiveMinimum: 0, maximum: 2000 }),
    y: Px,
    h: T.Number({ exclusiveMinimum: 0, maximum: 2000 }),
    depth: T.Number({ exclusiveMinimum: 0, maximum: 1000 }),
  },
  { additionalProperties: false },
);

const Reaction = T.Object(
  {
    kind: T.Union([
      T.Literal('stagger'),
      T.Literal('knockback'),
      T.Literal('launch'),
      T.Literal('knockdown'),
      T.Literal('trip'),
    ]),
    hitstun: Frames,
    push: T.Optional(Px),
    lift: T.Optional(Px),
    airPop: T.Optional(Px),
    counterTrip: T.Optional(T.Boolean()),
  },
  { additionalProperties: false },
);

const Move = T.Object(
  {
    from: T.Integer({ minimum: 1, maximum: 600 }),
    to: T.Integer({ minimum: 1, maximum: 600 }),
    forward: T.Optional(Px),
    depth: T.Optional(Px),
    /** 'fixed': depth sign as written (negative = up-stage); 'input': multiplied by the held depth direction. */
    depthFrom: T.Optional(T.Union([T.Literal('fixed'), T.Literal('input')])),
    vy: T.Optional(Px),
  },
  { additionalProperties: false },
);

const Link = T.Object(
  {
    to: T.String({ minLength: 1 }),
    input: T.Optional(Dir),
    category: T.Union([
      T.Literal('chain'),
      T.Literal('air'),
      T.Literal('jumpChase'),
      T.Literal('dashBridge'),
      T.Literal('special'),
      T.Literal('ultimate'),
      T.Literal('grab'),
    ]),
    /** `punish`: only after a hit that caught the target in an attack's recovery (whiff punish). */
    on: T.Array(
      T.Union([T.Literal('hit'), T.Literal('guard'), T.Literal('whiff'), T.Literal('punish')]),
      { minItems: 1 },
    ),
    premium: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
  },
  { additionalProperties: false },
);

const Action = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    category: T.Union([
      T.Literal('standing'),
      T.Literal('aerial'),
      T.Literal('ground'),
      T.Literal('dash'),
      T.Literal('low'),
      T.Literal('counter'),
      T.Literal('special'),
      T.Literal('ultimate'),
      T.Literal('grab'),
      T.Literal('grabStrike'),
      T.Literal('throw'),
      /** A held weapon's throw (weapon files only): releases the item on its first active frame. */
      T.Literal('weaponThrow'),
      /** A team-finisher part (M8): started only by a confirmed Team Attack invitation. */
      T.Literal('team'),
    ]),
    input: T.Object(
      {
        context: T.Union([
          T.Literal('neutral'),
          T.Literal('chain'),
          T.Literal('air'),
          T.Literal('groundFocus'),
          T.Literal('dash'),
          T.Literal('dashLow'),
          T.Literal('counter'),
          T.Literal('script'),
          T.Literal('special'),
          T.Literal('ultimate'),
          T.Literal('grab'),
          T.Literal('grabExtension'),
          T.Literal('grabRelease'),
          T.Literal('grabThrow'),
          T.Literal('grabSpecial'),
          /** Interact while holding a weapon (weapon files only). */
          T.Literal('weaponThrow'),
          /** Team finisher part (M8): never an input of its own; see coop/coop.yaml. */
          T.Literal('team'),
        ]),
        dir: Dir,
      },
      { additionalProperties: false },
    ),
    frames: T.Object(
      {
        startup: T.Integer({ minimum: 1, maximum: 600 }),
        active: T.Union([
          T.Integer({ minimum: 1, maximum: 600 }),
          T.Array(T.Integer({ minimum: 1, maximum: 600 }), { minItems: 1 }),
        ]),
        recovery: Frames,
        landing: T.Optional(T.Boolean()),
        /** Guard reaction of a defender who normally guards this action (default hit-stun − 4, at least 6). */
        blockstun: T.Optional(Frames),
      },
      { additionalProperties: false },
    ),
    hitbox: Hitbox,
    hurtbox: T.Optional(T.Union([T.Literal('standing'), T.Literal('low')])),
    damage: T.Integer({ minimum: 0, maximum: 10000 }),
    reaction: Reaction,
    costs: T.Object(
      {
        stun: T.Integer({ minimum: 0, maximum: 100 }),
        scale: T.Integer({ minimum: 0, maximum: 100 }),
        starter: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
        juggle: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
        /** Defense-meter percent a normal guard of this action costs (default 10). */
        guard: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
        /** Meter-gain budget points this action spends on a target's combo (default 10). */
        meterDecay: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
      },
      { additionalProperties: false },
    ),
    meter: T.Integer({ minimum: 0, maximum: 100 }),
    /** Loadout slots a Special or Ultimate may be equipped in (default: its input direction). */
    slots: T.Optional(T.Array(SlotDir, { minItems: 1 })),
    /** Owned in the Lab but not equipped by default (spec Appendix A). */
    catalogue: T.Optional(T.Boolean()),
    /** Action frames that absorb strikes (damage, no reaction); grabs and guardPiercing win. */
    armor: T.Optional(FrameRange),
    /** Action frames that strikes cannot hit (grabs still connect). */
    invulnerable: T.Optional(FrameRange),
    /** Action frames with the hurtbox shifted `x` px backwards. */
    hurtShift: T.Optional(
      T.Object({ from: Frame1, to: Frame1, x: Px }, { additionalProperties: false }),
    ),
    /** The first active frame launches a projectile (the hitbox is its box) instead of striking. */
    projectile: T.Optional(
      T.Object(
        { speed: T.Number({ exclusiveMinimum: 0, maximum: 100 }), life: Frame1 },
        { additionalProperties: false },
      ),
    ),
    /** Enemy grabs: hold length, Grab Escape window and restraint length (frames). */
    grab: T.Optional(
      T.Object(
        {
          hold: Frame1,
          escapeFrom: T.Integer({ minimum: 0, maximum: 600 }),
          escapeWindow: Frame1,
          restraint: T.Optional(Frame1),
        },
        { additionalProperties: false },
      ),
    ),
    /** Throws tagged bodyProjectile: damage the thrown body deals to the enemy it hits. */
    bodyDamage: T.Optional(T.Integer({ minimum: 0, maximum: 10000 })),
    /** Tagged Clashes with Authored Strength: only actions with a strength can clash. */
    clash: T.Optional(T.Union([T.Literal('light'), T.Literal('heavy'), T.Literal('crushing')])),
    /** Tagged Impact Disarming: disarms when it meets the held weapon's grip resistance. */
    disarmPower: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
    /** Damage to breakable scenery, once per action (default: half the damage). */
    breakPower: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
    /** Hooks: draws the target towards the attacker at this speed instead of pushing it. */
    pull: T.Optional(T.Number({ exclusiveMinimum: 0, maximum: 100 })),
    /** Weapon files: rounds of the held weapon's finite ammunition this action spends. */
    ammo: T.Optional(T.Integer({ minimum: 1, maximum: 100 })),
    /** Hero Specials and Ultimates while armed (default: unavailable with a two-handed weapon). */
    armed: T.Optional(T.Union([T.Literal('unchanged'), T.Literal('unavailable')])),
    /** Weapon affinity overrides: the core action this one replaces. */
    replaces: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /**
     * M16 Contact-Confirmed Conversion (Fire Warden's catches and clinches): the first
     * confirmed hit on an eligible target starts `to` once this action's active frames end.
     * A target whose kit is tagged `large` is eligible only in a vulnerable state (a boss's
     * Stagger Break, a Guard Crush); otherwise `large` starts instead, if given. `unarmed`
     * also needs a target with empty hands (a limb attack to catch). Never through guard.
     */
    convert: T.Optional(
      T.Object(
        {
          to: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
          large: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
          unarmed: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
    moves: T.Optional(T.Array(Move)),
    tags: T.Optional(T.Array(T.String({ pattern: '^[a-z][A-Za-z0-9]*$' }))),
    links: T.Optional(T.Array(Link)),
    note: T.Optional(T.String()),
  },
  { additionalProperties: false },
);

const Recipe = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    family: T.Union([
      T.Literal('foundation'),
      T.Literal('aerial'),
      T.Literal('ground'),
      T.Literal('cancel'),
    ]),
    /**
     * M35b: conversion tags the Academy's conversion lessons look for (`launch`, `low-ground`,
     * `cancel`; plan decision 2).
     */
    tags: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z-]*$' }), { maxItems: 4 })),
    /** Action ids in order; "a|b" accepts either; "jump" is a hint and is not matched. */
    steps: T.Array(T.String({ pattern: '^[a-z][a-z0-9|-]*$' }), { minItems: 1, maxItems: 12 }),
    setup: T.Optional(
      T.Object({ counterHit: T.Optional(T.Boolean()) }, { additionalProperties: false }),
    ),
  },
  { additionalProperties: false },
);

/**
 * M21 Move Preview showcase: an authored route (roadmap decision 4). Steps name the hero's
 * actions ("a|b" accepts either, "jump" is the jump chase); "p2:<id>" is a move of the
 * demonstration partner named by `partner`; "team" presses Team Attack (invite, then the
 * partner's "p2:team" confirms). `meter` is both heroes' starting meter (%).
 */
const Showcase = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    meter: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
    partner: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    steps: T.Array(T.String({ pattern: '^(p2:)?[a-z][a-z0-9|-]*$' }), {
      minItems: 1,
      maxItems: 12,
    }),
  },
  { additionalProperties: false },
);

const DifficultyId = T.Union([
  T.Literal('easy'),
  T.Literal('medium'),
  T.Literal('hard'),
  T.Literal('extreme'),
  T.Literal('ultimate'),
]);
const Rate = T.Object(
  { every: T.Integer({ minimum: 1, maximum: 100 }), of: T.Integer({ minimum: 0, maximum: 100 }) },
  { additionalProperties: false },
);
const AiAttack = T.Object(
  {
    action: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    /** Threat cost reserved on commitment (spec Appendix D.1). */
    threat: T.Integer({ minimum: 1, maximum: 200 }),
    /** Frames before this attack may start again. */
    cooldown: T.Integer({ minimum: 0, maximum: 1200 }),
    minDifficulty: T.Optional(DifficultyId),
    /** Reach override in px (ranged attacks); default: the action's hitbox. */
    range: T.Optional(T.Integer({ minimum: 1, maximum: 4000 })),
    /** M19: never from closer than this (px): point-blank shots are refused. */
    minRange: T.Optional(T.Integer({ minimum: 1, maximum: 4000 })),
    /** M19: only while holding a weapon (armed) or only with empty hands (unarmed). M40d: only
     *  while the Command pair's link holds (linked). */
    when: T.Optional(T.Union([T.Literal('armed'), T.Literal('unarmed'), T.Literal('linked')])),
    /**
     * M24 feint: every second use stops at this action frame (after its tell has shown);
     * the same attack follows `feintDelay` frames later. Must stop before the first active frame.
     */
    feint: T.Optional(
      T.Object(
        {
          at: T.Integer({ minimum: 4, maximum: 120 }),
          delay: T.Integer({ minimum: 1, maximum: 600 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M34c: ready at once against a hero who eats or picks something up close by. */
    healBreak: T.Optional(T.Boolean()),
  },
  { additionalProperties: false },
);
const AiDefense = T.Object(
  {
    tier: T.Union([
      T.Literal('basic'),
      T.Literal('specialist'),
      T.Literal('elite'),
      T.Literal('boss'),
    ]),
    /** Normal Block: guard on `of` out of every `every` chances (scaled by difficulty). */
    guard: T.Optional(Rate),
    exact: T.Optional(T.Boolean()),
    counter: T.Optional(T.Boolean()),
    breaker: T.Optional(T.Boolean()),
    /** Keeps the guard raised while a hero is near, even without a chance roll (Bridge Shield). */
    stance: T.Optional(T.Boolean()),
    guardHold: T.Optional(T.Integer({ minimum: 1, maximum: 600 })),
    /** Share (percent) of a normal guard's Defense cost. */
    guardCost: T.Optional(T.Integer({ minimum: 0, maximum: 200 })),
    /** Frames between advanced defenses (exact block, counter, breaker). */
    cooldown: T.Optional(T.Integer({ minimum: 0, maximum: 1200 })),
    evade: T.Optional(
      T.Object(
        {
          every: T.Integer({ minimum: 1, maximum: 100 }),
          of: T.Integer({ minimum: 0, maximum: 100 }),
          action: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);
const BossPhase = T.Object(
  {
    name: T.String({ minLength: 1 }),
    /** Health percent at which this phase begins (the first phase: 100). */
    from: T.Integer({ minimum: 1, maximum: 100 }),
    resolve: T.Integer({ minimum: 1, maximum: 10000 }),
    /** Presentation: 1 = first look, 2 = second look (sheets with -P2); Marek uses 1–4. */
    look: T.Optional(T.Integer({ minimum: 1, maximum: 4 })),
    weapon: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    counter: T.Optional(T.Boolean()),
    breaker: T.Optional(T.Boolean()),
    supports: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 2 })),
    /** Co-op only, from `minDifficulty`: extra supports that arrive with this phase. */
    coopSupports: T.Optional(
      T.Object(
        {
          minDifficulty: DifficultyId,
          kits: T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { minItems: 1, maxItems: 2 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** Hard and above: the support pair's elite variant (replaces `supports`). */
    eliteSupports: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 2 })),
    device: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    attacks: T.Array(AiAttack, { minItems: 1 }),
    /** M19: a weapon put into the boss's hands as the phase starts. */
    armed: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /** M19: the phase also ends when the boss no longer holds a loaded `armed` weapon. */
    untilDisarmed: T.Optional(T.Boolean()),
    /** M19: a command action that brings the supports once (instead of at the start). */
    summon: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /**
     * M24: the phase also needs this before it ends: 'gear' (its Health threshold holds until
     * every gear piece is broken) or 'dismount' (it ends when the boss is dismounted).
     */
    require: T.Optional(
      T.Union([
        T.Literal('gear'),
        T.Literal('dismount'),
        T.Literal('ride'),
        T.Literal('lift'),
        T.Literal('purge'),
      ]),
    ),
    /**
     * M37c (Vanishing Survey §18.3): the phase keeps this weapon if the boss still holds it
     * (Ivo's Pry Bar through The Last Cable and Final Appraisal: no new one, no reset).
     */
    keep: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /**
     * M32: the phase ends with a withdrawal instead of a transition: at its threshold the
     * boss walks off; his values go into the carried-boss record a later arena resumes.
     */
    withdraw: T.Optional(T.Boolean()),
    /** M32: the phase's device is worked only at or below this Health percent. */
    deviceBelow: T.Optional(T.Integer({ minimum: 1, maximum: 99 })),
    /**
     * M33a (Reedwater §18.2): a mounted phase that reaches the barrier after `passes` lane
     * passes with Stability left (the motorbike asset Used); `entry` is the counterable deck
     * entry the next phase opens with once.
     */
    barrier: T.Optional(
      T.Object(
        {
          passes: T.Integer({ minimum: 1, maximum: 20 }),
          entry: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M34c: attacks completed in this phase before a disarm or its Health threshold ends it. */
    minCycles: T.Optional(T.Integer({ minimum: 1, maximum: 5 })),
    /** M34c: Combo Breakers the phase allows in all (with `breaker`; default no limit). */
    breakers: T.Optional(T.Integer({ minimum: 1, maximum: 5 })),
    /** M19: Scorched Claim, a bounded low-Health objective behaviour (no phase, no refill). */
    scorch: T.Optional(
      T.Object(
        {
          below: T.Integer({ minimum: 1, maximum: 99 }),
          action: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
          look: T.Integer({ minimum: 1, maximum: 4 }),
          cooldown: T.Integer({ minimum: 0, maximum: 3600 }),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);
const Command = T.Object(
  {
    kind: T.Union([
      T.Literal('crossfang'),
      T.Literal('guard'),
      T.Literal('replace'),
      T.Literal('order'),
    ]),
    action: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    threat: T.Integer({ minimum: 1, maximum: 200 }),
    cooldown: T.Integer({ minimum: 0, maximum: 3600 }),
    minDifficulty: T.Optional(DifficultyId),
    frames: T.Integer({ minimum: 1, maximum: 3600 }),
  },
  { additionalProperties: false },
);
/** M34c (Medicine Road §12.5): everything the Tow-Chain Enforcer's hook must refuse. */
const HOOK_REFUSES = ['hero', 'civilian', 'case', 'vehicle', 'bike', 'boss', 'structure'] as const;
const Profile = T.Object(
  {
    role: T.Union([
      T.Literal('pressure'),
      T.Literal('defender'),
      T.Literal('flanker'),
      T.Literal('grappler'),
      T.Literal('ranged'),
      T.Literal('elite'),
      T.Literal('boss'),
      /** M19: Systems Saboteur (Control Breach). */
      T.Literal('objective'),
      /** M19: Jackal Signalman (calls). */
      T.Literal('commander'),
    ]),
    health: T.Integer({ minimum: 1, maximum: 100000 }),
    walk: T.Object({ x: Px, z: Px }, { additionalProperties: false }),
    /** Frames added to the difficulty's perception floor. */
    perception: T.Integer({ minimum: 0, maximum: 120 }),
    /** Distance (px) at which it waits for attack permission. */
    ring: T.Integer({ minimum: 0, maximum: 2000 }),
    defense: AiDefense,
    morale: T.Optional(
      T.Object(
        {
          breakAt: T.Integer({ minimum: 1, maximum: 99 }),
          /** M19: the threshold once isolated, disarmed or shaken by interruptions. */
          shaken: T.Optional(T.Integer({ minimum: 1, maximum: 99 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** M19: may pick up firearms and the grenade (default true; Stage 2 roles: false). */
    firearms: T.Optional(T.Boolean()),
    /** M19: spawns holding this weapon with these rounds [easy … ultimate]. */
    armed: T.Optional(
      T.Object(
        {
          weapon: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
          ammo: T.Array(T.Integer({ minimum: 0, maximum: 100 }), { minItems: 5, maxItems: 5 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M19: Control Breach (Systems Saboteur). */
    objective: T.Optional(
      T.Object(
        {
          threat: T.Integer({ minimum: 1, maximum: 200 }),
          cooldown: T.Integer({ minimum: 0, maximum: 3600 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M19: Lockstep Escort for a Marauder or Saboteur. */
    escort: T.Optional(
      T.Object(
        {
          threat: T.Integer({ minimum: 1, maximum: 200 }),
          range: T.Integer({ minimum: 1, maximum: 2000 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M19: Signalman calls. */
    commands: T.Optional(T.Array(Command, { maxItems: 3 })),
    /** M19: 'dismount' arrives knocked down with protected recovery (Road Rider on foot). */
    entry: T.Optional(T.Union([T.Literal('walk'), T.Literal('dismount'), T.Literal('disguised')])),
    /** M24 disguised entry: reveals after these frames or when a hero comes this close (px). */
    reveal: T.Optional(
      T.Object(
        {
          after: T.Integer({ minimum: 1, maximum: 3600 }),
          range: T.Integer({ minimum: 1, maximum: 2000 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M24 finite gear: pieces with their own non-regenerating Guard and one benefit each. */
    gear: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            name: T.String({ minLength: 1 }),
            guard: T.Integer({ minimum: 1, maximum: 10000 }),
            benefit: T.Union([
              T.Literal('front'),
              T.Literal('counter'),
              T.Literal('antiAir'),
              T.Literal('lowResist'),
            ]),
            stagger: T.Integer({ minimum: 1, maximum: 240 }),
            /** M37c: Guard an Exact Block of the bearer's attack takes from the piece. */
            exact: T.Optional(T.Integer({ minimum: 1, maximum: 10000 })),
          },
          { additionalProperties: false },
        ),
        { minItems: 1, maxItems: 4 },
      ),
    ),
    /** M24: rides a mount in on-foot arenas (warned lane passes, Stability, safe dismount). */
    mount: T.Optional(
      T.Object(
        {
          kind: T.Union([T.Literal('horse'), T.Literal('bike')]),
          stability: T.Integer({ minimum: 1, maximum: 1000 }),
          share: T.Integer({ minimum: 1, maximum: 200 }),
          speed: T.Number({ exclusiveMinimum: 0, maximum: 60 }),
          warn: T.Integer({ minimum: 20, maximum: 600 }),
          rest: T.Integer({ minimum: 0, maximum: 1200 }),
          damage: T.Integer({ minimum: 0, maximum: 1000 }),
          push: T.Number({ minimum: 0, maximum: 60 }),
          lane: T.Integer({ minimum: 10, maximum: 200 }),
          /**
           * M34c braking feint: every `every`-th pass stops `gap` px short of its hero for
           * `hold` frames, then rides on.
           */
          brake: T.Optional(
            T.Object(
              {
                every: T.Integer({ minimum: 1, maximum: 10 }),
                gap: T.Integer({ minimum: 120, maximum: 800 }),
                hold: T.Integer({ minimum: 10, maximum: 240 }),
              },
              { additionalProperties: false },
            ),
          ),
          /** M34c lane change: every `every`-th pass leans for `lead` frames, then takes its hero's lane. */
          shift: T.Optional(
            T.Object(
              {
                every: T.Integer({ minimum: 1, maximum: 10 }),
                lead: T.Integer({ minimum: 10, maximum: 120 }),
              },
              { additionalProperties: false },
            ),
          ),
          /** M34c barrier kick: a tagged loose barrier in the lane is kicked this far ahead (px). */
          kick: T.Optional(T.Integer({ minimum: 20, maximum: 600 })),
          /** M34c: Stability a pass costs when a tagged barrier stops it (the heroes' redirect). */
          crash: T.Optional(T.Integer({ minimum: 1, maximum: 1000 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** M24 Resolve-limited rival: Health never falls below `floor` %; it withdraws `withdraw` frames later. */
    rival: T.Optional(
      T.Object(
        {
          floor: T.Integer({ minimum: 1, maximum: 99 }),
          withdraw: T.Integer({ minimum: 0, maximum: 3600 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M24: never a target and never fights (custody targets, bystanders). */
    noncombatant: T.Optional(T.Boolean()),
    /**
     * M33a (Reedwater §11): 'key' targets (lieutenants, Cassian) go through the live-custody
     * pipeline (Resolve break, restraint, assessment, documentation, handoff); 'group' band
     * roles surrender and leave in group custody (RW-19). Health 0 never removes either.
     */
    custody: T.Optional(T.Union([T.Literal('key'), T.Literal('group')])),
    /** M33a: a key target's Resolve (lieutenants; a boss uses its phases' Resolve). */
    resolve: T.Optional(T.Integer({ minimum: 1, maximum: 10000 })),
    /**
     * M33a (Reedwater §30.3): one warned escape run toward an asset below `below` % Health
     * (interruptible, never leaving the arena).
     */
    escape: T.Optional(
      T.Object(
        {
          below: T.Integer({ minimum: 1, maximum: 99 }),
          asset: T.Union([T.Literal('relay'), T.Literal('winch')]),
          warn: T.Integer({ minimum: 10, maximum: 600 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M34c (Medicine Road §12.4): projectiles this enemy has in all; spent, it fights by hand. */
    pellets: T.Optional(T.Integer({ minimum: 1, maximum: 60 })),
    /** M34c (§8.3): holds its projectiles during the solo protected repair window. */
    protectRepair: T.Optional(T.Boolean()),
    /** M36c (Stage 6 §14.1): the carried class it may pick up (the Striker: the loads). */
    carries: T.Optional(T.Union([T.Literal('load'), T.Literal('survey-case')])),
    /**
     * M37c (Vanishing Survey §15, plan decisions 1 and 2): the salvage ring's objective jobs
     * besides carrying: `intimidate` (a marked intimidation or route block at a market group,
     * its one Disruption), `drag` (the Hook Runner's warned drag of an untagged case across a
     * tagged obstacle), `shutter` (a service shutter's lever), `escort` (the Equipment Guard
     * covers a working carrier), `harness` (the Case Rigger's quick-haul) and `sleeve` (the
     * Manifest Forger's counterfeit sleeve).
     */
    vs: T.Optional(
      T.Array(
        T.Union(
          ['intimidate', 'drag', 'shutter', 'escort', 'harness', 'sleeve'].map((x) => T.Literal(x)),
        ),
        { minItems: 1, uniqueItems: true },
      ),
    ),
    /**
     * M36c (Stage 6 §15.5, §15.6): its specialist action: `recover` (one dropped firearm and
     * one broken rig, once each per encounter) or `breacher` (one shutter, barrier or unused
     * station until defeated).
     */
    specialist: T.Optional(T.Union([T.Literal('recover'), T.Literal('breacher')])),
    /** M34c (§12.5): tags of the loose scenery its `target: loose` channel may drag. */
    pulls: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { minItems: 1 })),
    /** M34c (§12.5): what its hook always refuses. */
    never: T.Optional(
      T.Array(T.Union(HOOK_REFUSES.map((x) => T.Literal(x))), { minItems: 1, uniqueItems: true }),
    ),
    weapons: T.Union([T.Literal('never'), T.Literal('opportunistic'), T.Literal('preferred')]),
    group: T.Optional(
      T.Object(
        {
          action: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
          threat: T.Integer({ minimum: 1, maximum: 200 }),
          partnerThreat: T.Integer({ minimum: 1, maximum: 200 }),
          telegraph: T.Integer({ minimum: 1, maximum: 300 }),
        },
        { additionalProperties: false },
      ),
    ),
    attacks: T.Array(AiAttack),
    boss: T.Optional(
      T.Object(
        {
          flinchCap: T.Integer({ minimum: 1, maximum: 20 }),
          budgets: T.Object(
            {
              stun: T.Integer({ minimum: 1, maximum: 100 }),
              juggle: T.Integer({ minimum: 1, maximum: 100 }),
            },
            { additionalProperties: false },
          ),
          stagger: T.Object(
            { telegraph: Frame1, duration: Frame1, reentry: Frame1 },
            { additionalProperties: false },
          ),
          transition: T.Object(
            { grace: Frame1, carryCap: T.Integer({ minimum: 0, maximum: 10000 }), shift: Frame1 },
            { additionalProperties: false },
          ),
          /** Threat budget points kept for the boss; supports share the rest. */
          share: T.Integer({ minimum: 0, maximum: 200 }),
          phases: T.Array(BossPhase, { minItems: 1, maxItems: 6 }),
          /** M19: a Resolve break at or below this Health percent is a clean surrender. */
          surrender: T.Optional(T.Integer({ minimum: 1, maximum: 99 })),
          /** M19: the capture presentation (Resolve surrender or forced capture). */
          capture: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

export const HeroSchema = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    bodyWidth: T.Integer({ minimum: 20, maximum: 400 }),
    /** Hero tags (M8): team finishers name the pairs they support by these, never by hero id. */
    tags: T.Optional(T.Array(T.String({ pattern: '^[a-z][A-Za-z0-9]*$' }))),
    /**
     * M32a (Stage 5 §24.1 S5-2): 'historical' keeps a hero out of every hero picker except a
     * stage `roster:`, the Stage 5 Remix and (after the first Stage 5 clear) Academy Free
     * Practice. Absent: an ordinary hero.
     */
    access: T.Optional(
      T.Union([T.Literal('historical'), T.Literal('guest'), T.Literal('wayfarer')]),
    ),
    /**
     * M38a (Road Between spec 1.0 §3, review 30 reading a): the Chronicle package a `wayfarer`
     * hero (the Wayfarer Watch founders) belongs to; offered there and in the Lab, elsewhere
     * only once unlocked, never in Story or Chapter Challenge.
     */
    package: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /**
     * M38a (review 30 reading b): the milestone that imports the hero's sheets. Until then the
     * hero holds its roster index but no picker offers it, not even the Combat Lab's.
     */
    planned: T.Optional(T.String({ pattern: '^M[0-9]+[a-z]?$' })),
    /**
     * M38a (spec §3, RB-4): a story stage that must be cleared before Curated Missions offer the
     * hero (spoiler rule Y2: Kael returns as an ally in Stage 7).
     */
    storyAfter: T.Optional(T.String({ pattern: '^stage[0-9]+$' })),
    /**
     * M33a (Reedwater plan decision 2, review 19 check 2): the package a guest hero belongs
     * to (`access: guest`); offered there in every state and elsewhere only once unlocked.
     */
    guest: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /** M32a: the hero's Health maximum (default 1000, the founders' value). */
    health: T.Optional(T.Integer({ minimum: 100, maximum: 5000 })),
    actions: T.Array(Action, { minItems: 1, maxItems: 48 }),
    recipes: T.Optional(T.Array(Recipe, { maxItems: 16 })),
    /** M21 Move Preview showcases (heroes only): authored routes CI replays step by step. */
    showcases: T.Optional(T.Array(Showcase, { maxItems: 8 })),
    /** Enemy kits (M7): role, AI, defense capability profile, morale and boss phases. */
    profile: T.Optional(Profile),
    /** M24: draw with another enemy kit's sheets (placeholder art for Lab test kits). */
    art: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
    /**
     * M19 enemy variants: generated kits with the same actions and art and a changed
     * profile (Hard elite, Ultimate master). A wave picks the strongest one its
     * difficulty allows.
     */
    variants: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            name: T.String({ minLength: 1 }),
            minDifficulty: DifficultyId,
            health: T.Optional(T.Integer({ minimum: 1, maximum: 100000 })),
            defense: T.Optional(AiDefense),
            attacks: T.Optional(T.Array(AiAttack)),
            ammo: T.Optional(
              T.Array(T.Integer({ minimum: 0, maximum: 100 }), { minItems: 5, maxItems: 5 }),
            ),
            commands: T.Optional(T.Array(Command, { maxItems: 3 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
  },
  { additionalProperties: false },
);

export type ProfileYaml = Static<typeof Profile>;
export type HeroYaml = Static<typeof HeroSchema>;
type ActionYaml = Static<typeof Action>;

const Responses = T.Array(
  T.Union([
    T.Literal('blockable'),
    T.Literal('exactDeflectable'),
    T.Literal('counterReturnable'),
    T.Literal('strikeDeflectable'),
    T.Literal('catchable'),
  ]),
);

/**
 * A weapon (spec §11, F&D §7.1): its lifecycle profile and its Weapon Core in the hero
 * action schema, plus limited per-hero affinity overrides that replace core actions.
 */
export const WeaponSchema = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    class: T.Union([
      T.Literal('temporaryMelee'),
      T.Literal('recoverableThrown'),
      T.Literal('improvisedDebris'),
      T.Literal('firearm'),
      T.Literal('guardModifier'),
      /** M24: a carried provision (eaten with Interact, thrown with a direction). */
      T.Literal('provision'),
      /**
       * M34b (Medicine Road §8.2, §32.2, plan decision 3): an objective item (the medicine
       * cases, the relief parcel). Grab-only, carried with both hands, set down by the throw
       * input; never eaten, thrown as a weapon, swung, used as a shield or a fragment.
       */
      T.Literal('objective'),
    ]),
    hands: T.Union([T.Literal(1), T.Literal(2)]),
    /** improvisedDebris: light (throw only, consumed), long (a shared strike and a throw), heavy. */
    debris: T.Optional(T.Union([T.Literal('light'), T.Literal('long'), T.Literal('heavy')])),
    integrity: T.Object(
      {
        max: T.Integer({ minimum: 1, maximum: 1000 }),
        worn: T.Integer({ minimum: 0, maximum: 1000 }),
        critical: T.Integer({ minimum: 0, maximum: 1000 }),
        hit: T.Integer({ minimum: 0, maximum: 1000 }),
        guard: T.Integer({ minimum: 0, maximum: 1000 }),
        clash: T.Integer({ minimum: 0, maximum: 1000 }),
        throw: T.Integer({ minimum: 0, maximum: 1000 }),
        deflect: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
      },
      { additionalProperties: false },
    ),
    gripResistance: T.Integer({ minimum: 0, maximum: 1000 }),
    /** Finite rounds carried by the physical weapon (0 = none). */
    ammo: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
    /** M18 firearms: Defense a hero pays for every shot (refused without enough Defense). */
    fire: T.Optional(
      T.Object(
        { defenseCost: T.Integer({ minimum: 0, maximum: 100 }) },
        { additionalProperties: false },
      ),
    ),
    /** Frames of the pickup. */
    pickup: T.Integer({ minimum: 1, maximum: 60 }),
    /** A destructive hazard may destroy it instead of the landing correction saving it. */
    hazardDestructible: T.Optional(T.Boolean()),
    /** Guard-modifier items: share (percent) of the Defense cost a normal guard pays. */
    guard: T.Optional(
      T.Object(
        { costPercent: T.Integer({ minimum: 0, maximum: 100 }) },
        { additionalProperties: false },
      ),
    ),
    throw: T.Object(
      {
        speed: T.Number({ exclusiveMinimum: 0, maximum: 60 }),
        lift: T.Number({ minimum: 0, maximum: 30 }),
        responses: Responses,
        /** Light debris: disabled after its impact instead of landing as a pickup. */
        consumed: T.Optional(T.Boolean()),
      },
      { additionalProperties: false },
    ),
    actions: T.Array(Action, { minItems: 1, maxItems: 24 }),
    affinity: T.Optional(T.Record(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), T.Array(Action))),
    // --- M24 shared systems -------------------------------------------------------------
    /** Scenery tags its strikes open at once (pry bar, tire iron). */
    opens: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 8 })),
    /** M30: boss-only equipment (Mara's recovery hook): loose, it is evidence, never a pickup. */
    bossOnly: T.Optional(T.Boolean()),
    /** Moving-hazard tags its strikes may redirect during their warning (hook pole). */
    redirects: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 8 })),
    /**
     * M32: heroes (by id) who use another weapon's actions and sheets with this weapon (the
     * modern heroes in Stage 5 Remix); integrity, tags and tool rules stay this weapon's.
     */
    as: T.Optional(
      T.Record(
        T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
        T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
      ),
    ),
    /** M32: its strikes never damage protected, objective or required property (work axe). */
    spares: T.Optional(T.Boolean()),
    /**
     * M33a (review 19 reading a): hero id -> the weapon whose *sheets* draw that hero with this
     * one (presentation only: the actions stay this weapon's own, never encoded).
     */
    art: T.Optional(
      T.Record(
        T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
        T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
      ),
    ),
    /**
     * M33a (Reedwater §15.2): targets its hits and pulls never reach; the strike stops before
     * damage with the fallback reaction (the tool glances off).
     */
    never: T.Optional(
      T.Array(
        T.Union([
          T.Literal('civilian'),
          T.Literal('custody'),
          T.Literal('boss'),
          T.Literal('mount'),
          T.Literal('ferry'),
          T.Literal('protected'),
        ]),
        { maxItems: 6 },
      ),
    ),
    /** M33a: scenery tags its strikes pull (the Mooring Hook: light barriers, lines, cargo). */
    pulls: T.Optional(T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 8 })),
    /** Heavy weapon: what the holder cannot do and its walk speed (percent). */
    restrict: T.Optional(
      T.Object(
        {
          jump: T.Optional(T.Boolean()),
          grab: T.Optional(T.Boolean()),
          mount: T.Optional(T.Boolean()),
          carry: T.Optional(T.Boolean()),
          speed: T.Optional(T.Integer({ minimum: 10, maximum: 100 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** Heat-limited bursts: heat per shot, lock threshold, cooling per frame. */
    heat: T.Optional(
      T.Object(
        {
          per: T.Integer({ minimum: 1, maximum: 1000 }),
          max: T.Integer({ minimum: 1, maximum: 10000 }),
          cool: T.Integer({ minimum: 1, maximum: 100 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** Blast throwable (fictional concussion device): fuse, area, Health, Defense, stun, push. */
    blast: T.Optional(
      T.Object(
        {
          fuse: T.Integer({ minimum: 10, maximum: 600 }),
          hw: T.Integer({ minimum: 10, maximum: 800 }),
          hd: T.Integer({ minimum: 10, maximum: 400 }),
          damage: T.Integer({ minimum: 0, maximum: 1000 }),
          defense: T.Integer({ minimum: 0, maximum: 100 }),
          stun: T.Integer({ minimum: 1, maximum: 120 }),
          push: T.Number({ minimum: 0, maximum: 60 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M36b (Stage 6 §17.3): at most this many carried by one hero (the grenade: 1). */
    carryMax: T.Optional(T.Integer({ minimum: 1, maximum: 9 })),
    /**
     * M34b: an objective item's Ledger part: `case` (one of the six marked cases, its
     * instance id chosen by the room) or `none` (the relief parcel, §17.2).
     */
    objective: T.Optional(
      T.Object(
        { ledger: T.Union([T.Literal('case'), T.Literal('none')]) },
        { additionalProperties: false },
      ),
    ),
    /** Provision: what eating it restores and how many frames eating takes. */
    provision: T.Optional(
      T.Object(
        {
          health: T.Integer({ minimum: 0, maximum: 1000 }),
          defense: T.Integer({ minimum: 0, maximum: 100 }),
          meter: T.Integer({ minimum: 0, maximum: 100 }),
          eat: T.Integer({ minimum: 1, maximum: 120 }),
          /** M36b (Stage 6 §25.2): false keeps it out of FULLPANTRY's extra item. */
          pantry: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

export type WeaponYaml = Static<typeof WeaponSchema>;

const CLASH_CODE = { light: 1, heavy: 2, crushing: 3 } as const;
const MELEE_CLASSES = ['temporaryMelee', 'improvisedDebris'];

/** Defense-profile tags only an enemy kit may use (heroes' attacks stay guardable). */
const ENEMY_ONLY_TAGS = ['unblockable', 'guardPiercing', 'restraint', 'rescueInterruptible'];
/** Contexts every hero kit fills exactly once with a neutral entry (M5 full kits). */
const REQUIRED_NEUTRAL = [
  'special',
  'ultimate',
  'grab',
  'grabExtension',
  'grabRelease',
  'grabThrow',
];
const LOADOUT_CONTEXTS = ['special', 'ultimate'];
const DEFAULT_GUARD_COST = 10;
const DEFAULT_METER_DECAY = 10;
/** Link targets that are not action ids: a jump, a dash, a loadout slot or the grab. */
const LINK_KINDS = ['jump', 'dash', 'special', 'ultimate', 'grab'];

/** Frame range as [from, to]; [0, -1] when absent (never matches). */
const range = (r: { from: number; to: number } | undefined): [number, number] =>
  r ? [r.from, r.to] : [0, -1];

const DIR_CODE = { neutral: 0, forward: 1, backward: 2, up: 3, down: 4, vertical: 5 } as const;
const FX = 256;
const fx = (px: number | undefined) => Math.round((px ?? 0) * FX);

export class HeroDataError extends Error {}

/**
 * Parses and validates one hero file (or, with kind 'enemy', one enemy kit). Throws
 * HeroDataError with every problem listed.
 */
export function loadHero(
  source: string,
  file = 'hero.yaml',
  kind: 'hero' | 'enemy' = 'hero',
): HeroYaml {
  const raw: unknown = parse(source);
  const errors = [...Value.Errors(HeroSchema, raw)].map(
    (e) => `${file}: ${e.path || '/'} ${e.message}`,
  );
  if (errors.length > 0) throw new HeroDataError(errors.slice(0, 10).join('\n'));
  const hero = raw as HeroYaml;
  const problems: string[] = [];
  const ids = new Set<string>();
  const slots = new Map<string, string>();
  for (const a of hero.actions) {
    if (ids.has(a.id)) problems.push(`duplicate action id "${a.id}"`);
    ids.add(a.id);
    const converted = hero.actions.some((x) => x.convert?.to === a.id || x.convert?.large === a.id);
    if (kind === 'hero') {
      for (const t of a.tags ?? []) {
        if (ENEMY_ONLY_TAGS.includes(t)) problems.push(`"${a.id}": tag ${t} is for enemies only`);
      }
      // Heroes use context script only for conversion destinations (never an input).
      if (a.input.context === 'script' && !converted)
        problems.push(`"${a.id}": context script is for enemies and conversions`);
    }
    // A counter's conversion (Ember Catch's trip) keeps the counter category.
    const counterOk = a.input.context === 'counter' || (converted && a.category === 'counter');
    if ((a.category === 'counter') !== counterOk)
      problems.push(`"${a.id}": counter actions use category and context counter together`);
    const loadout = LOADOUT_CONTEXTS.includes(a.input.context);
    if (loadout && a.category !== a.input.context)
      problems.push(`"${a.id}": ${a.input.context} moves use category ${a.input.context}`);
    if ((a.slots || a.catalogue) && !loadout)
      problems.push(`"${a.id}": only Specials and Ultimates have loadout slots`);
    const slotList = a.slots ?? (a.input.dir === 'vertical' ? [] : [a.input.dir]);
    if (loadout && !slotList.includes(a.input.dir as never))
      problems.push(`"${a.id}": its input direction must be one of its slots`);
    if (loadout && slotList.includes('neutral') && (slotList.length > 1 || a.catalogue))
      problems.push(`"${a.id}": the neutral slot holds a fixed signature move only`);
    if (a.grab && (kind === 'hero' || a.category !== 'grab'))
      problems.push(`"${a.id}": grab hold data is for enemy grabs`);
    if (a.projectile && a.category !== 'special' && kind === 'hero')
      problems.push(`"${a.id}": only Specials launch projectiles`);
    if (a.category === 'throw' && a.input.context !== 'grabThrow')
      problems.push(`"${a.id}": throws use context grabThrow`);
    if (
      a.category === 'weaponThrow' ||
      a.input.context === 'weaponThrow' ||
      (a.ammo !== undefined && kind === 'hero') ||
      a.replaces !== undefined
    )
      problems.push(`"${a.id}": weapon throws, ammunition and replaces belong in weapon files`);
    if (a.armed && !loadout) problems.push(`"${a.id}": only Specials and Ultimates declare armed`);
    if ((a.category === 'team') !== (a.input.context === 'team'))
      problems.push(`"${a.id}": team finisher parts use category and context team together`);
    if (a.category === 'team' && kind !== 'hero')
      problems.push(`"${a.id}": team finisher parts are for heroes`);
    if (a.category === 'team' && (a.links ?? []).length > 0)
      problems.push(`"${a.id}": team finisher parts have no links`);
    if (
      a.input.context === 'chain' ||
      a.input.context === 'script' ||
      a.input.context === 'team' ||
      a.catalogue
    )
      continue;
    const dirs = a.input.dir === 'vertical' ? ['up', 'down'] : [a.input.dir];
    for (const d of dirs) {
      const key = `${a.input.context}/${d}`;
      const other = slots.get(key);
      if (other) problems.push(`"${a.id}" and "${other}" both use input ${key}`);
      slots.set(key, a.id);
    }
    if (a.frames.landing && a.category !== 'aerial')
      problems.push(`"${a.id}": only aerial actions use landing recovery`);
  }
  if (kind === 'hero' && hero.profile) problems.push('only enemy kits have an AI profile');
  if ((hero.access === 'guest') !== Boolean(hero.guest))
    problems.push('a guest hero (and only one) names its package with `guest`');
  if ((hero.access === 'wayfarer') !== Boolean(hero.package))
    problems.push('a wayfarer hero (and only one) names its Chronicle with `package`');
  if (hero.storyAfter && hero.access !== 'wayfarer')
    problems.push('only a wayfarer hero waits for a story stage (`storyAfter`)');
  if (kind === 'enemy' && (hero.access || hero.health !== undefined))
    problems.push('access and health are hero fields (enemy kits use profile.health)');
  if (hero.variants && !hero.profile) problems.push('variants need a base profile');
  if (hero.profile) problems.push(...profileProblems(hero.profile, ids));
  // M24: a feint stops during the startup, before anything can hit.
  for (const at of [
    ...(hero.profile?.attacks ?? []),
    ...(hero.profile?.boss?.phases ?? []).flatMap((ph) => ph.attacks),
  ]) {
    const act = hero.actions.find((a) => a.id === at.action);
    if (at.feint && act && at.feint.at > act.frames.startup)
      problems.push(`"${at.action}": a feint must stop by frame ${act.frames.startup}`);
  }
  if (kind === 'hero' && !slots.has('neutral/neutral'))
    problems.push('no neutral starter (context neutral, dir neutral)');
  if (kind === 'hero') {
    for (const c of REQUIRED_NEUTRAL)
      if (!slots.has(`${c}/neutral`)) problems.push(`no ${c} move (context ${c}, dir neutral)`);
  }
  for (const a of hero.actions) {
    for (const l of a.links ?? []) {
      const special = LINK_KINDS.includes(l.to);
      if (!special && !ids.has(l.to)) problems.push(`"${a.id}" links to unknown action "${l.to}"`);
    }
    for (const m of a.moves ?? []) {
      if (m.to < m.from) problems.push(`"${a.id}": move sample ends before it starts`);
    }
    for (const c of [a.convert?.to, a.convert?.large]) {
      if (c === undefined) continue;
      if (!ids.has(c)) problems.push(`"${a.id}" converts into unknown action "${c}"`);
      const dest = hero.actions.find((x) => x.id === c);
      if (dest && dest.input.context !== 'script')
        problems.push(`"${a.id}": conversion "${c}" must use context script (never an input)`);
      // M19: enemy routes (jab, cross, kick) may chain hit-confirmed conversions.
      if (dest?.convert && kind === 'hero')
        problems.push(`"${a.id}": conversion "${c}" may not convert again`);
    }
  }
  const recipeIds = new Set<string>();
  for (const r of hero.recipes ?? []) {
    if (recipeIds.has(r.id)) problems.push(`duplicate recipe id "${r.id}"`);
    recipeIds.add(r.id);
    for (const step of r.steps) {
      if (step === 'jump') continue;
      for (const id of step.split('|')) {
        if (!ids.has(id)) problems.push(`recipe "${r.id}" names unknown action "${id}"`);
      }
    }
  }
  const showIds = new Set<string>();
  for (const sc of hero.showcases ?? []) {
    if (showIds.has(sc.id)) problems.push(`duplicate showcase id "${sc.id}"`);
    showIds.add(sc.id);
    if (sc.steps.some((x) => x.startsWith('p2:')) && !sc.partner)
      problems.push(`showcase "${sc.id}" has partner steps but no partner`);
    if (sc.partner === hero.id) problems.push(`showcase "${sc.id}": the partner is another hero`);
    for (const step of sc.steps) {
      if (step === 'jump' || step === 'team' || step.startsWith('p2:')) continue;
      for (const id of step.split('|'))
        if (!ids.has(id)) problems.push(`showcase "${sc.id}" names unknown action "${id}"`);
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return hero;
}

/**
 * M21: compiles every hero's showcases once the roster is known (partner steps name the
 * partner's actions). Steps become { slot, jump, any } with indices into that slot's kit.
 */
export function compileShowcases(heroes: readonly HeroYaml[]): unknown[][] {
  const problems: string[] = [];
  const out = heroes.map((h) =>
    (h.showcases ?? []).map((sc) => {
      const partner = sc.partner ? heroes.find((x) => x.id === sc.partner) : undefined;
      if (sc.partner && !partner)
        problems.push(`${h.id}: showcase "${sc.id}" names unknown partner "${sc.partner}"`);
      const steps = sc.steps.map((raw) => {
        const p2 = raw.startsWith('p2:');
        const name = p2 ? raw.slice(3) : raw;
        if (name === 'jump' || name === 'team')
          return {
            slot: p2 ? 1 : 0,
            jump: name === 'jump',
            team: name === 'team',
            any: [] as number[],
          };
        const kit = p2 ? partner : h;
        const any = name.split('|').map((id) => kit?.actions.findIndex((a) => a.id === id) ?? -1);
        if (any.some((i) => i < 0))
          problems.push(`${h.id}: showcase "${sc.id}" step "${raw}" is not in the kit`);
        return { slot: p2 ? 1 : 0, jump: false, team: false, any };
      });
      return {
        id: sc.id,
        name: sc.name,
        meter: sc.meter ?? 0,
        partner: sc.partner ?? null,
        steps,
      };
    }),
  );
  if (problems.length > 0) throw new HeroDataError(problems.join('\n'));
  return out;
}

const DIFFICULTY_ORDER = ['easy', 'medium', 'hard', 'extreme', 'ultimate'] as const;
const WEAPON_POLICY = { never: 0, opportunistic: 1, preferred: 2 } as const;

/** Profile checks that only need the kit's own action ids (boss phases: see generate). */
function profileProblems(p: ProfileYaml, ids: ReadonlySet<string>): string[] {
  const out: string[] = [];
  // An armed profile may also name its weapon's actions (checked in generate()).
  for (const a of p.attacks)
    if (!ids.has(a.action) && !p.armed) out.push(`profile attack "${a.action}" is not in the kit`);
  for (const c of p.commands ?? [])
    if (!ids.has(c.action)) out.push(`profile command "${c.action}" is not in the kit`);
  for (const ph of p.boss?.phases ?? []) {
    if (ph.summon && !ids.has(ph.summon))
      out.push(`phase "${ph.name}" summon "${ph.summon}" is not in the kit`);
    if (ph.scorch && !ids.has(ph.scorch.action))
      out.push(`phase "${ph.name}" scorch "${ph.scorch.action}" is not in the kit`);
    if (ph.untilDisarmed && !ph.armed) out.push(`phase "${ph.name}": untilDisarmed needs armed`);
  }
  if (p.group && !ids.has(p.group.action))
    out.push(`profile group action "${p.group.action}" is not in the kit`);
  if (p.defense.evade && !ids.has(p.defense.evade.action))
    out.push(`profile evade action "${p.defense.evade.action}" is not in the kit`);
  if (p.role === 'boss' && !p.boss) out.push('a boss profile needs boss phases');
  if (p.boss) {
    if (p.boss.phases[0]!.from !== 100) out.push('the first boss phase starts at 100');
    for (let i = 1; i < p.boss.phases.length; i += 1)
      if (p.boss.phases[i]!.from >= p.boss.phases[i - 1]!.from)
        out.push('boss phase thresholds must fall');
  }
  // M37b: the Decoy Carrier never fights (The Vanishing Survey §34.5): it only carries cases.
  if (p.attacks.length === 0 && !p.boss && !p.noncombatant && p.carries !== 'survey-case')
    out.push('an enemy profile needs at least one attack');
  if (p.noncombatant && p.attacks.length > 0) out.push('a noncombatant has no attacks');
  // M24 shared systems.
  if ((p.entry === 'disguised') !== Boolean(p.reveal))
    out.push('a disguised entry (and only one) needs `reveal`');
  if (p.noncombatant && (p.gear || p.mount || p.rival || p.boss))
    out.push('a noncombatant has no gear, mount, rival floor or boss phases');
  if (p.mount && p.entry === 'dismount') out.push('a mounted enemy cannot also arrive dismounted');
  for (const ph of p.boss?.phases ?? []) {
    if (ph.require === 'gear' && !p.gear) out.push(`phase "${ph.name}" requires gear it has not`);
    if (ph.keep && ph.armed) out.push(`phase "${ph.name}": keep and armed exclude each other`);
    if ((ph.require === 'dismount' || ph.require === 'ride') && !p.mount)
      out.push(`phase "${ph.name}" requires a dismount but has no mount`);
  }
  if (p.rival && p.boss) out.push('a boss uses phases, not a rival floor');
  if (p.custody === 'key' && !p.boss && !p.resolve) out.push('a key custody target needs resolve');
  // M34c: a hook that drags scenery names every category it refuses (§12.5).
  if (p.pulls && HOOK_REFUSES.some((x) => !(p.never ?? []).includes(x)))
    out.push(`a kit with pulls refuses all of: ${HOOK_REFUSES.join(', ')}`);
  for (const ph of p.boss?.phases ?? [])
    if (ph.breakers && !ph.breaker) out.push(`phase "${ph.name}": breakers needs breaker`);
  if (p.escape && p.custody !== 'key') out.push('only a key custody target makes an escape run');
  for (const ph of p.boss?.phases ?? [])
    if (ph.barrier && !ids.has(ph.barrier.entry))
      out.push(`phase "${ph.name}" barrier entry "${ph.barrier.entry}" is not in the kit`);
  return out;
}

function compileAttack(a: Static<typeof AiAttack>): unknown {
  return {
    action: a.action,
    threat: a.threat,
    cooldown: a.cooldown,
    minDifficulty: DIFFICULTY_ORDER.indexOf(a.minDifficulty ?? 'easy'),
    range: fx(a.range ?? 0),
    minRange: fx(a.minRange ?? 0),
    when: a.when === 'armed' ? 1 : a.when === 'unarmed' ? 2 : a.when === 'linked' ? 3 : 0,
    feint: a.feint?.at ?? 0,
    feintDelay: a.feint?.delay ?? 0,
    ...(a.healBreak ? { healBreak: true } : {}),
  };
}

const CALL_CODE = { crossfang: 1, guard: 2, replace: 3, order: 4 } as const;
function compileCommand(c: Static<typeof Command>): unknown {
  return {
    kind: CALL_CODE[c.kind],
    action: c.action,
    threat: c.threat,
    cooldown: c.cooldown,
    minDifficulty: DIFFICULTY_ORDER.indexOf(c.minDifficulty ?? 'easy'),
    frames: c.frames,
  };
}

/** A profile with a variant's changes applied (M19 elite and master kits). */
function variantProfile(p: ProfileYaml, v: NonNullable<HeroYaml['variants']>[number]): ProfileYaml {
  return {
    ...p,
    health: v.health ?? p.health,
    defense: v.defense ?? p.defense,
    attacks: v.attacks ?? p.attacks,
    armed: p.armed && v.ammo ? { ...p.armed, ammo: v.ammo } : p.armed,
    commands: v.commands ?? p.commands,
  };
}

const GEAR_BENEFIT = { front: 0, counter: 1, antiAir: 2, lowResist: 3 } as const;

/** Converts an enemy profile into the simulation's EnemyProfile shape. */
export function compileProfile(p: ProfileYaml): unknown {
  const d = p.defense;
  return {
    role: p.role,
    health: p.health,
    walkX: fx(p.walk.x),
    walkZ: fx(p.walk.z),
    perception: p.perception,
    ring: fx(p.ring),
    defense: {
      tier: d.tier,
      guardEvery: d.guard?.every ?? 1,
      guardOf: d.guard?.of ?? 0,
      exact: d.exact ?? false,
      counter: d.counter ?? false,
      breaker: d.breaker ?? false,
      stance: d.stance ?? false,
      guardHold: d.guardHold ?? 20,
      guardCost: d.guardCost ?? 100,
      cooldown: d.cooldown ?? 150,
      evadeEvery: d.evade?.every ?? 1,
      evadeOf: d.evade?.of ?? 0,
      evade: d.evade?.action ?? '',
    },
    breakAt: p.morale?.breakAt ?? 0,
    weapons: WEAPON_POLICY[p.weapons],
    group: p.group ?? null,
    attacks: p.attacks.map(compileAttack),
    firearms: p.firearms ?? true,
    shaken: p.morale?.shaken ?? 0,
    armed: p.armed ? { weapon: p.armed.weapon, ammo: p.armed.ammo } : null,
    objective: p.objective ?? null,
    escort: p.escort ? { threat: p.escort.threat, range: fx(p.escort.range) } : null,
    commands: (p.commands ?? []).map(compileCommand),
    entry: p.entry ?? 'walk',
    reveal: p.reveal?.after ?? 0,
    revealRange: fx(p.reveal?.range ?? 0),
    gear: (p.gear ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      guard: g.guard,
      benefit: GEAR_BENEFIT[g.benefit],
      stagger: g.stagger,
      ...(g.exact ? { exact: g.exact } : {}),
    })),
    mount: p.mount
      ? {
          kind: p.mount.kind === 'horse' ? 0 : 1,
          stability: p.mount.stability,
          share: p.mount.share,
          speed: fx(p.mount.speed),
          warn: p.mount.warn,
          rest: p.mount.rest,
          damage: p.mount.damage,
          push: fx(p.mount.push),
          lane: fx(p.mount.lane),
          ...(p.mount.brake
            ? {
                brake: {
                  every: p.mount.brake.every,
                  gap: fx(p.mount.brake.gap),
                  hold: p.mount.brake.hold,
                },
              }
            : {}),
          ...(p.mount.shift ? { shift: { ...p.mount.shift } } : {}),
          ...(p.mount.kick ? { kick: fx(p.mount.kick) } : {}),
          ...(p.mount.crash ? { crash: p.mount.crash } : {}),
        }
      : null,
    rival: p.rival ?? null,
    noncombatant: p.noncombatant ?? false,
    ...(p.custody ? { custody: p.custody } : {}),
    ...(p.resolve ? { resolve: p.resolve } : {}),
    ...(p.escape ? { escape: { ...p.escape } } : {}),
    ...(p.pellets ? { pellets: p.pellets } : {}),
    ...(p.protectRepair ? { protectRepair: true } : {}),
    ...(p.carries ? { carries: p.carries } : {}),
    ...(p.vs ? { vs: [...p.vs] } : {}),
    ...(p.specialist ? { specialist: p.specialist } : {}),
    ...(p.pulls ? { pulls: [...p.pulls] } : {}),
    ...(p.never ? { never: [...p.never] } : {}),
    boss: p.boss
      ? {
          flinchCap: p.boss.flinchCap,
          budgets: p.boss.budgets,
          stagger: p.boss.stagger,
          transition: p.boss.transition,
          share: p.boss.share,
          surrender: p.boss.surrender ?? 0,
          capture: p.boss.capture ?? false,
          phases: p.boss.phases.map((ph) => ({
            name: ph.name,
            from: ph.from,
            resolve: ph.resolve,
            look: ph.look ?? 1,
            weapon: ph.weapon ?? '',
            counter: ph.counter ?? false,
            breaker: ph.breaker ?? false,
            supports: ph.supports ?? [],
            eliteSupports: ph.eliteSupports ?? ph.supports ?? [],
            coopSupports: ph.coopSupports
              ? {
                  minDifficulty: DIFFICULTY_ORDER.indexOf(ph.coopSupports.minDifficulty),
                  kits: ph.coopSupports.kits,
                }
              : null,
            device: ph.device ?? '',
            attacks: ph.attacks.map(compileAttack),
            armed: ph.armed ?? '',
            untilDisarmed: ph.untilDisarmed ?? false,
            summon: ph.summon ?? '',
            scorch: ph.scorch ?? null,
            require: ph.require ?? 'none',
            ...(ph.withdraw ? { withdraw: true } : {}),
            ...(ph.deviceBelow ? { deviceBelow: ph.deviceBelow } : {}),
            ...(ph.barrier ? { barrier: { ...ph.barrier } } : {}),
            ...(ph.minCycles ? { minCycles: ph.minCycles } : {}),
            ...(ph.breakers ? { breakers: ph.breakers } : {}),
            ...(ph.keep ? { keep: ph.keep } : {}),
          })),
        }
      : null,
  };
}

const Pair = T.Tuple([
  T.Integer({ minimum: 0, maximum: 1000 }),
  T.Integer({ minimum: 0, maximum: 1000 }),
]);
export const DifficultySchema = T.Object(
  {
    difficulties: T.Array(
      T.Object(
        {
          id: DifficultyId,
          name: T.String({ minLength: 1 }),
          budget: Pair,
          cap: T.Integer({ minimum: 1, maximum: 1000 }),
          perception: T.Integer({ minimum: 0, maximum: 120 }),
          attackers: Pair,
          projectiles: Pair,
          hardCC: T.Integer({ minimum: 1, maximum: 10 }),
          groupCooldown: T.Integer({ minimum: 0, maximum: 3600 }),
          warning: T.Integer({ minimum: 1, maximum: 600 }),
          guardScale: T.Integer({ minimum: 0, maximum: 400 }),
          pace: T.Integer({ minimum: 25, maximum: 400 }),
          recovery: T.Integer({ minimum: 0, maximum: 200 }),
          riposte: T.Boolean(),
          /** M19: firearm aims (warned lines) active together [solo, co-op]. */
          aims: Pair,
        },
        { additionalProperties: false },
      ),
      { minItems: 5, maxItems: 5 },
    ),
  },
  { additionalProperties: false },
);

const KitId = T.String({ pattern: '^[a-z][a-z0-9-]*$' });
/** Stage 1 area of environments/stage1 (fields, bridge, mill, canal, courtyard, sluice). */
const AreaId = T.Union([
  T.Literal('fields'),
  T.Literal('bridge'),
  T.Literal('mill'),
  T.Literal('canal'),
  T.Literal('courtyard'),
  T.Literal('sluice'),
  // M28: Stage 3 areas (environments/stage3), drawn as bg.stage3.<area>.<layer>.
  T.Literal('switchback'),
  T.Literal('qinglan'),
  T.Literal('basin'),
  T.Literal('quarry'),
  T.Literal('camp'),
  T.Literal('terrace'),
  T.Literal('signalhut'),
  T.Literal('shelter'),
  // M30: Storm over Qinglan areas (environments/storm), drawn as bg.storm.<area>.<layer>.
  T.Literal('staging'),
  T.Literal('runoff'),
  T.Literal('stormbridge'),
  T.Literal('tunnel'),
  T.Literal('turnout'),
  T.Literal('storehouse'),
]);
const Backdrop = T.Union([T.Literal('layers'), T.Literal('plate')]);
const Spot = T.Object({ x: T.Integer(), z: T.Integer() }, { additionalProperties: false });
const Devices = T.Array(
  T.Object(
    {
      kind: T.Union([
        T.Literal('winch'),
        T.Literal('broken-wagon'),
        /** M33a: Cassian's one emergency-gate attempt (The Last Tollgate). */
        T.Literal('emergency-gate'),
      ]),
      x: T.Integer(),
      z: T.Integer(),
      count: T.Integer({ minimum: 1, maximum: 20 }),
    },
    { additionalProperties: false },
  ),
);
const Surge = T.Object(
  {
    z0: T.Integer(),
    z1: T.Integer(),
    warn: Frame1,
    active: Frame1,
    damage: T.Integer({ minimum: 0, maximum: 1000 }),
  },
  { additionalProperties: false },
);
const Waves = T.Array(
  T.Object(
    {
      enemies: T.Array(
        T.Object(
          {
            kit: KitId,
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            minDifficulty: T.Optional(DifficultyId),
            coop: T.Optional(T.Boolean()),
            /** M27: a boss starts in this phase (0-based) at that phase's Health (Lab rooms). */
            phase: T.Optional(T.Integer({ minimum: 1, maximum: 5 })),
            /** M32: a boss resumes from the carried-boss record (fallback: `phase`). */
            resume: T.Optional(T.Boolean()),
            /**
             * M33b: the boss phases after which it withdraws in this arena (replacing the
             * phases' own `withdraw` flags; empty: never here).
             */
            withdraw: T.Optional(T.Array(T.Integer({ minimum: 0, maximum: 5 }), { maxItems: 6 })),
            /**
             * M36c (Stage 6 §9): an opening-formation slot taken by the pursuit escort of this
             * gate (0–2) only if that escort escaped; a stopped escort is absent, never an
             * extra wave.
             */
            escort: T.Optional(T.Integer({ minimum: 0, maximum: 2 })),
            /**
             * M39e (Stage 7 §7.3): an opening slot of the Exchange that comes only with this
             * corridor result (`reinforced`: zero or one Pressure Gate won).
             */
            setup: T.Optional(T.Union([T.Literal('barrier'), T.Literal('reinforced')])),
          },
          { additionalProperties: false },
        ),
        { minItems: 0, maxItems: 8 },
      ),
      /**
       * M36c (Stage 6 §16): a composition preset of `encounters/stage6.yaml` (`patterns:`)
       * placed at (x, z); its members are added to the wave's enemies.
       */
      pattern: T.Optional(
        T.Object(
          {
            id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
          },
          { additionalProperties: false },
        ),
      ),
      /**
       * M37c (The Vanishing Survey §15.3): a salvage-ring formation of vanishingsurvey.yaml
       * (`ring.formations`) anchored at x; its members join the wave and its specialists
       * replace ordinary slots by difficulty (the arena's substitutions).
       */
      formation: T.Optional(
        T.Object(
          {
            id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
          },
          { additionalProperties: false },
        ),
      ),
      next: T.Optional(T.Integer({ minimum: 0, maximum: 8 })),
      /**
       * M33a (Reedwater §9.3): the eligible point where a Used asset's reserved consequence
       * is consumed (once) as this wave starts.
       */
      consequence: T.Optional(T.Union([T.Literal('relay'), T.Literal('winch')])),
    },
    { additionalProperties: false },
  ),
  { minItems: 1 },
);
const Substitutions = T.Array(
  T.Object(
    {
      from: KitId,
      to: KitId,
      minDifficulty: DifficultyId,
      count: T.Integer({ minimum: 1, maximum: 8 }),
    },
    { additionalProperties: false },
  ),
);
const PxI = T.Integer({ minimum: 0, maximum: 7680 });
const SceneSize = T.Integer({ minimum: 1, maximum: 2000 });
const SceneTags = T.Array(T.String({ pattern: '^[a-z][a-z0-9-]*$' }), { maxItems: 8 });
/** M24: an arena's own scenery (pixels), the shape of a stage layout plus the M24 kinds. */
const Scenery = T.Object(
  {
    items: T.Optional(
      T.Array(
        T.Object(
          {
            weapon: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            x: PxI,
            z: PxI,
            // M28 (Stage 3 §10): an item only from / up to a difficulty (stage arena beats).
            minDifficulty: T.Optional(DifficultyId),
            maxDifficulty: T.Optional(DifficultyId),
            // M31b (Stage 4 §13.3): an item only in co-op (the second hero's lunchbox).
            coop: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 16 },
      ),
    ),
    surfaces: T.Optional(
      T.Array(
        T.Object(
          { x: PxI, z: PxI, hw: SceneSize, hd: SceneSize, h: SceneSize },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    breakables: T.Optional(
      T.Array(
        T.Object(
          {
            x: PxI,
            z: PxI,
            hw: SceneSize,
            hd: SceneSize,
            h: SceneSize,
            thresholds: T.Tuple([SceneSize, SceneSize, SceneSize]),
            fragment: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
            tags: T.Optional(SceneTags),
            property: T.Optional(
              T.Union([
                T.Literal('expendable'),
                T.Literal('protected'),
                T.Literal('objective'),
                T.Literal('required'),
              ]),
            ),
            cluster: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
            /** M32: a name hostile channels may target (`target: <id>`). */
            id: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
            /** M32: never reaches Broken (the supply wagon stops at Critical). */
            unbreakable: T.Optional(T.Boolean()),
            /** M32: a completed torch channel sets it burning: one state lost per `step` frames. */
            burn: T.Optional(
              T.Object(
                { step: T.Integer({ minimum: 60, maximum: 3600 }) },
                { additionalProperties: false },
              ),
            ),
          },
          { additionalProperties: false },
        ),
        { maxItems: 12 },
      ),
    ),
    hazards: T.Optional(
      T.Array(
        T.Object(
          {
            x: PxI,
            z: PxI,
            hw: SceneSize,
            hd: SceneSize,
            h: SceneSize,
            rest: Frame1,
            warn: Frame1,
            active: Frame1,
            damage: T.Integer({ minimum: 0, maximum: 1000 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    movers: T.Optional(
      T.Array(
        T.Object(
          {
            from: T.Tuple([PxI, PxI]),
            to: T.Tuple([PxI, PxI]),
            size: T.Tuple([SceneSize, SceneSize, SceneSize]),
            start: T.Optional(T.Integer({ minimum: 0, maximum: 3600 })),
            rest: T.Integer({ minimum: 0, maximum: 3600 }),
            warn: T.Integer({ minimum: 20, maximum: 600 }),
            active: Frame1,
            damage: T.Integer({ minimum: 0, maximum: 1000 }),
            /** 'any' = any strike redirects it in its warning; a tag = only tools that list it. */
            redirect: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
            cycles: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
            tags: T.Optional(SceneTags),
            /**
             * M27: a triggered mover waits at rest until a boss completes this device (the
             * arena's `devices` kind, e.g. `winch`), then runs one warned cycle.
             */
            trigger: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
            /** M32: never strikes a person (the Broken Wagon's run). */
            harmless: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    platforms: T.Optional(
      T.Array(
        T.Object(
          {
            x0: PxI,
            x1: PxI,
            z: PxI,
            hw: SceneSize,
            hd: SceneSize,
            speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
            wait: T.Integer({ minimum: 0, maximum: 3600 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    stations: T.Optional(
      T.Array(
        T.Object(
          {
            x: PxI,
            z: PxI,
            kind: T.Union([T.Literal('cover'), T.Literal('delay'), T.Literal('interfere')]),
            approach: T.Integer({ minimum: 1, maximum: 600 }),
            frames: T.Integer({ minimum: 1, maximum: 3600 }),
            cooldown: T.Integer({ minimum: 1, maximum: 3600 }),
            cover: T.Optional(
              T.Object(
                { x: PxI, z: PxI, hw: SceneSize, hd: SceneSize, h: SceneSize },
                { additionalProperties: false },
              ),
            ),
            /**
             * M36c (Stage 6 §13, review 26 check 9): requested by Interact at the station (the
             * contextual interaction) instead of by standing on it; then the technician
             * confirms and the route preview draws before Tieniu moves.
             */
            request: T.Optional(T.Literal('interact')),
            /** M36c: the Stage 6 robot record slot it writes (`station.stage6.<record>`). */
            record: T.Optional(T.Union([T.Literal('cover'), T.Literal('lane'), T.Literal('gate')])),
            /** M36c (Support the Gate Lock): interference slows the override (× ½), not pauses. */
            slow: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 6 },
      ),
    ),
  },
  { additionalProperties: false },
);
const PROPERTY_CODE = { expendable: 0, protected: 1, objective: 2, required: 3 } as const;
const INTERVENTION_CODE = { cover: 0, delay: 1, interfere: 2 } as const;

/** Converts validated scenery into the simulation's StageLayout shape (pixels). */
function convertScenery(sc: Static<typeof Scenery>): unknown {
  return {
    items: (sc.items ?? []).map((i) => ({
      weapon: i.weapon,
      x: i.x,
      z: i.z,
      ...(i.minDifficulty ? { min: DIFFICULTY_ORDER.indexOf(i.minDifficulty as never) } : {}),
      ...(i.maxDifficulty ? { max: DIFFICULTY_ORDER.indexOf(i.maxDifficulty as never) } : {}),
      ...(i.coop ? { coop: true } : {}),
    })),
    surfaces: sc.surfaces ?? [],
    breakables: (sc.breakables ?? []).map((b) => ({
      x: b.x,
      z: b.z,
      hw: b.hw,
      hd: b.hd,
      h: b.h,
      thresholds: [...b.thresholds],
      fragment: b.fragment ?? '',
      tags: b.tags ?? [],
      property: PROPERTY_CODE[b.property ?? 'expendable'],
      cluster: b.cluster ?? 0,
      ...(b.id ? { name: b.id } : {}),
      ...(b.unbreakable ? { unbreakable: true } : {}),
      ...(b.burn ? { burn: b.burn.step } : {}),
    })),
    hazards: sc.hazards ?? [],
    movers: (sc.movers ?? []).map((m) => ({
      x0: m.from[0],
      z0: m.from[1],
      x1: m.to[0],
      z1: m.to[1],
      hw: m.size[0],
      hd: m.size[1],
      h: m.size[2],
      start: m.start ?? 0,
      rest: m.rest,
      warn: m.warn,
      active: m.active,
      damage: m.damage,
      redirect: m.redirect ?? '',
      cycles: m.cycles ?? 0,
      tags: m.tags ?? [],
      ...(m.trigger ? { trigger: m.trigger } : {}),
      ...(m.harmless ? { harmless: true } : {}),
    })),
    platforms: sc.platforms ?? [],
    stations: (sc.stations ?? []).map((st) => ({
      x: st.x,
      z: st.z,
      kind: INTERVENTION_CODE[st.kind],
      approach: st.approach,
      frames: st.frames,
      cooldown: st.cooldown,
      cover: st.cover ?? null,
      ...(st.request ? { interact: true } : {}),
      ...(st.record ? { record: ['cover', 'lane', 'gate'].indexOf(st.record) } : {}),
      ...(st.slow ? { slow: true } : {}),
    })),
  };
}

// --- M25 objective and grade framework -------------------------------------------------

const ObjId = T.String({ pattern: '^[a-z][a-z0-9-]*$' });
const Share = T.Integer({ minimum: 0, maximum: 100 });
const HoldFrames = T.Integer({ minimum: 1, maximum: 600 });

/** M25: objectives.yaml: condition ladders and evidence outcome tables, shared by stages. */
export const ObjectivesSchema = T.Object(
  {
    ladders: T.Array(
      T.Object(
        {
          id: ObjId,
          /** States from best to worst; `at` = completed hostile actions that reach it. */
          states: T.Array(
            T.Object(
              { id: ObjId, at: T.Integer({ minimum: 0, maximum: 20 }), share: Share },
              {
                additionalProperties: false,
              },
            ),
            { minItems: 2, maxItems: 6 },
          ),
        },
        { additionalProperties: false },
      ),
      { maxItems: 32 },
    ),
    outcomes: T.Array(
      T.Object(
        { id: ObjId, documented: Share, recovered: Share, disturbed: Share, missing: Share },
        { additionalProperties: false },
      ),
      { maxItems: 32 },
    ),
  },
  { additionalProperties: false },
);

/** Validates objectives.yaml: ladders start at 0 and rise; outcomes fall from documented. */
export function loadObjectives(source: string, file = 'objectives.yaml'): unknown {
  const d = validate(ObjectivesSchema, source, file) as Static<typeof ObjectivesSchema>;
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const l of d.ladders) {
    if (ids.has(l.id)) problems.push(`duplicate ladder "${l.id}"`);
    ids.add(l.id);
    if (l.states[0]!.at !== 0) problems.push(`${l.id}: the first state is reached at 0`);
    for (let i = 1; i < l.states.length; i += 1) {
      if (l.states[i]!.at <= l.states[i - 1]!.at)
        problems.push(`${l.id}: states are reached at rising counts`);
      if (l.states[i]!.share > l.states[i - 1]!.share)
        problems.push(`${l.id}: a worse state never has a larger share`);
    }
    if (new Set(l.states.map((x) => x.id)).size !== l.states.length)
      problems.push(`${l.id}: state ids repeat`);
  }
  const outs = new Set<string>();
  for (const o of d.outcomes) {
    if (outs.has(o.id)) problems.push(`duplicate outcome "${o.id}"`);
    outs.add(o.id);
    if (!(o.documented >= o.recovered && o.recovered >= o.disturbed && o.disturbed >= o.missing))
      problems.push(`${o.id}: shares fall from documented to recovered, disturbed, missing`);
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    ladders: d.ladders.map((l) => ({ id: l.id, states: l.states.map((x) => ({ ...x })) })),
    outcomes: d.outcomes.map((o) => ({ ...o })),
  };
}

// --- M34a The Medicine Road: the Four-Part Ledger and the Medical Escort Grade ----------

/** The ledger changes the code knows (packages/sim/src/objectives/medledger.ts, §8). */
export const MED_TRANSITIONS = [
  'vehicle-damage',
  'vehicle-stabilize',
  'case-displace',
  'case-scuff',
  'case-recover',
  'repair-interrupt',
  'repair-complete',
  'obstruction-clear',
  'obstruction-interrupt',
  'obstruction-reopen',
  'obstruction-fallback',
] as const;
/** Who may make a ledger change: the §32.4 road-gang kits, a hero or a canon event. */
const MED_SOURCES = [
  'hero',
  'canon',
  'luojian',
  'roadbuilder',
  'harrier',
  'casesnatch',
  'ridgelook',
  'towchain',
  'gangdisp',
] as const;
const MedRank = T.Union(['S', 'A', 'B', 'C'].map((x) => T.Literal(x)));

/** M34a: packages/data/missions/medicineroad.yaml (review 22 check 7). */
export const MedicineRoadSchema = T.Object(
  {
    ledger: T.Object(
      {
        cases: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^case\\.[a-z]+-[0-9]$' }),
              category: T.Union(['medicine', 'diagnostic', 'supply'].map((x) => T.Literal(x))),
            },
            { additionalProperties: false },
          ),
          { minItems: 6, maxItems: 6 },
        ),
        repairs: T.Array(T.String({ pattern: '^[a-z-]+$' }), { minItems: 2, maxItems: 2 }),
        authority: T.Record(
          T.String(),
          T.Array(T.Union(MED_SOURCES.map((x) => T.Literal(x))), { minItems: 1 }),
        ),
      },
      { additionalProperties: false },
    ),
    grade: T.Object(
      {
        ranks: T.Array(T.Integer({ minimum: 1, maximum: 100 }), { minItems: 3, maxItems: 3 }),
        categories: T.Array(
          T.Object(
            { id: T.String({ pattern: '^[a-z]+$' }), weight: T.Integer({ minimum: 1 }) },
            { additionalProperties: false },
          ),
          { minItems: 1 },
        ),
        delivery: T.Object(
          {
            cargo: T.Integer({ minimum: 0 }),
            vehicle: T.Integer({ minimum: 0 }),
            repairs: T.Integer({ minimum: 0 }),
            route: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        caps: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^[a-z]+$' }),
              fact: T.Union(['incidents', 'scuffed', 'damaged', 'zone'].map((x) => T.Literal(x))),
              min: T.Integer({ minimum: 1 }),
              rank: MedRank,
            },
            { additionalProperties: false },
          ),
        ),
        timePar: T.Array(T.Integer({ minimum: 1 }), { minItems: 3, maxItems: 3 }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/**
 * M34a: validates medicineroad.yaml: six unique cases (two per category), every ledger change
 * has an authority list and only known changes are listed, the weights make 100 and the
 * delivery parts make the delivery weight, the thresholds fall S > A > B.
 */
export function loadMedicineRoad(source: string, file = 'medicineroad.yaml'): unknown {
  const d = validate(MedicineRoadSchema, source, file) as Static<typeof MedicineRoadSchema>;
  const problems: string[] = [];
  const ids = d.ledger.cases.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push('case ids repeat');
  for (const cat of ['medicine', 'diagnostic', 'supply'])
    if (d.ledger.cases.filter((c) => c.category === cat).length !== 2)
      problems.push(`two cases of category "${cat}"`);
  if (new Set(d.ledger.repairs).size !== 2) problems.push('the two repairs are different');
  for (const k of Object.keys(d.ledger.authority))
    if (!(MED_TRANSITIONS as readonly string[]).includes(k))
      problems.push(`authority: unknown ledger change "${k}"`);
  for (const k of MED_TRANSITIONS)
    if (!d.ledger.authority[k]) problems.push(`authority: "${k}" has no list`);
  const total = d.grade.categories.reduce((n, c) => n + c.weight, 0);
  if (total !== 100) problems.push(`grade weights make ${total}, not 100`);
  const delivery = d.grade.categories.find((c) => c.id === 'delivery');
  const parts = d.grade.delivery;
  if (!delivery) problems.push('grade: no delivery category');
  else if (parts.cargo + parts.vehicle + parts.repairs + parts.route !== delivery.weight)
    problems.push('grade: the delivery parts make the delivery weight');
  const [s, a, b] = d.grade.ranks;
  if (!(s! > a! && a! > b!)) problems.push('grade: thresholds fall S > A > B');
  const p = d.grade.timePar;
  if (!(p[0]! < p[1]! && p[1]! < p[2]!)) problems.push('grade: time par rises');
  if (problems.length > 0) throw new HeroDataError(problems.map((x) => `${file}: ${x}`).join('\n'));
  return {
    ledger: {
      cases: d.ledger.cases.map((c) => ({ ...c })),
      repairs: [...d.ledger.repairs],
      authority: Object.fromEntries(MED_TRANSITIONS.map((k) => [k, [...d.ledger.authority[k]!]])),
    },
    grade: {
      ranks: [...d.grade.ranks],
      categories: d.grade.categories.map((c) => ({ ...c })),
      delivery: { ...d.grade.delivery },
      caps: d.grade.caps.map((c) => ({ ...c })),
      timePar: [...d.grade.timePar],
    },
  };
}

// --- M37a The Vanishing Survey: the manifest, the records and the Survey Recovery Grade ----

/** The record changes the code knows (packages/sim/src/objectives/vsledger.ts, §8–§19). */
export const VS_TRANSITIONS = [
  'inspect',
  'mark',
  'pickup',
  'drop',
  'relocate',
  'advance',
  'station-incident',
  'rough-transfer',
  'hook-drag',
  'tag',
  'handoff',
  'decoy-leave',
  'sleeve',
  'unsleeve',
  'evacuate',
  'clear',
  'disrupt',
  'property',
  'escape',
  'capture',
  'branch',
] as const;
/** Who may make a record change: the §34.7 kits, a hero, a canon event, Ivo. */
const VS_SOURCES = [
  'hero',
  'canon',
  'ivo',
  'decoycarrier',
  'salvbrawler',
  'hookrunner',
  'eqguard',
  'caserigger',
  'forger',
] as const;
/** The six evidence fields (§34.3), in order. */
export const VS_FIELDS = ['silhouette', 'seal', 'handles', 'latches', 'band', 'serial'] as const;
/** The fields that are shapes (the serial is copied onto every decoy, §34.3). */
const VS_SHAPE_FIELDS = ['silhouette', 'seal', 'handles', 'latches', 'band'] as const;
const VsWord = T.String({ pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' });
const VsEvidence = T.Object(
  {
    silhouette: VsWord,
    seal: VsWord,
    handles: VsWord,
    latches: VsWord,
    band: VsWord,
    serial: T.String({ pattern: '^[A-Z][0-9][A-Z]$' }),
  },
  { additionalProperties: false },
);

const VsCaps = T.Array(T.Integer({ minimum: 1, maximum: 12 }), { minItems: 5, maxItems: 5 });
const VsFrames = (min: number, max: number) => T.Integer({ minimum: min, maximum: max });
/** M37c: the salvage ring's caps, channel frames and formations (vanishingsurvey.yaml `ring`). */
const VsRingSchema = T.Object(
  {
    caps: T.Object({ solo: VsCaps, coop: VsCaps }, { additionalProperties: false }),
    frames: T.Object(
      {
        drag: VsFrames(30, 600),
        lever: VsFrames(10, 300),
        harness: VsFrames(30, 600),
        sleeve: VsFrames(30, 600),
        unsleeve: VsFrames(10, 300),
        intimidate: VsFrames(30, 600),
        load: VsFrames(30, 600),
        warn: VsFrames(30, 600),
        lock: VsFrames(10, 300),
        swing: VsFrames(10, 300),
        drop: VsFrames(60, 600),
        gap: VsFrames(60, 1200),
        stagger: VsFrames(30, 600),
      },
      { additionalProperties: false },
    ),
    formations: T.Array(
      T.Object(
        {
          id: T.Union(
            [
              'false-escort',
              'hooked-route',
              'decoy-split',
              'rigged-transfer',
              'counterfeit-screen',
            ].map((x) => T.Literal(x)),
          ),
          members: T.Array(
            T.Object(
              {
                kit: T.Union(VS_SOURCES.slice(3).map((x) => T.Literal(x))),
                dx: T.Integer({ minimum: -1200, maximum: 1200 }),
                z: T.Integer({ minimum: 0, maximum: 2000 }),
                coop: T.Optional(T.Boolean()),
              },
              { additionalProperties: false },
            ),
            { minItems: 2, maxItems: 8 },
          ),
          specialists: T.Optional(
            T.Array(
              T.Object(
                {
                  from: T.Union(['salvbrawler', 'hookrunner', 'eqguard'].map((x) => T.Literal(x))),
                  to: T.Union([T.Literal('caserigger'), T.Literal('forger')]),
                  minDifficulty: T.Union([T.Literal('extreme'), T.Literal('ultimate')]),
                },
                { additionalProperties: false },
              ),
              { maxItems: 2 },
            ),
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 5, maxItems: 5 },
    ),
  },
  { additionalProperties: false },
);

/** M37a: packages/data/missions/vanishingsurvey.yaml (review 28 checks 3, 4, 7, 8, 11, 12). */
export const VanishingSurveySchema = T.Object(
  {
    links: T.Array(
      T.Object(
        {
          id: VsWord,
          exit: T.Boolean(),
          bay: T.Optional(T.String({ pattern: '^bay\\.vanishing-survey\\.[a-z]+$' })),
        },
        { additionalProperties: false },
      ),
      { minItems: 5, maxItems: 5 },
    ),
    fields: T.Array(T.String(), { minItems: 6, maxItems: 6 }),
    items: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^case\\.[a-z]+(-[a-z]+)*$' }),
          link: VsWord,
          shell: T.Union(['compact', 'long', 'slim'].map((x) => T.Literal(x))),
          carriable: T.Boolean(),
          colour: VsWord,
          evidence: VsEvidence,
        },
        { additionalProperties: false },
      ),
      { minItems: 5, maxItems: 5 },
    ),
    designs: T.Array(
      T.Object(
        {
          id: VsWord,
          imitates: T.String(),
          sleeve: T.Boolean(),
          changes: T.Record(T.String(), VsWord),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    decoys: T.Array(
      T.Object(
        { id: T.String({ pattern: '^decoy\\.[a-z]+-[0-9]+$' }), design: VsWord },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    civilians: T.Array(VsWord, { minItems: 3, maxItems: 3 }),
    property: T.Array(VsWord, { minItems: 3, maxItems: 3 }),
    authority: T.Record(
      T.String(),
      T.Array(T.Union(VS_SOURCES.map((x) => T.Literal(x))), { minItems: 1 }),
    ),
    grade: T.Object(
      {
        ranks: T.Array(T.Integer({ minimum: 1, maximum: 100 }), { minItems: 3, maxItems: 3 }),
        categories: T.Array(
          T.Object(
            { id: T.String({ pattern: '^[a-z]+$' }), weight: T.Integer({ minimum: 1 }) },
            { additionalProperties: false },
          ),
          { minItems: 5, maxItems: 5 },
        ),
        integrity: T.Array(T.Integer({ minimum: 0 }), { minItems: 3, maxItems: 3 }),
        custody: T.Object(
          {
            advance: T.Integer({ minimum: 0 }),
            station: T.Integer({ minimum: 0 }),
            escape: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        care: T.Object(
          {
            civilians: T.Integer({ minimum: 0 }),
            property: T.Integer({ minimum: 0 }),
            group: T.Integer({ minimum: 0 }),
            disrupted: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        propertyBands: T.Object(
          { disturbed: T.Integer({ minimum: 1 }), damaged: T.Integer({ minimum: 1 }) },
          { additionalProperties: false },
        ),
        debits: T.Object(
          { wrong: T.Integer({ minimum: 0 }), decoy: T.Integer({ minimum: 0 }) },
          { additionalProperties: false },
        ),
        timePar: T.Array(T.Integer({ minimum: 1 }), { minItems: 3, maxItems: 3 }),
        caps: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^[a-z]+(-[a-z]+)*$' }),
              fact: T.Union(
                ['incidents', 'scuffed', 'both', 'damaged', 'property'].map((x) => T.Literal(x)),
              ),
              min: T.Integer({ minimum: 1 }),
              rank: MedRank,
            },
            { additionalProperties: false },
          ),
        ),
        branchPoints: T.Integer({ minimum: 0 }),
      },
      { additionalProperties: false },
    ),
    /**
     * M37b (plan decision 2): frames of the heroes' holds on a case (inspect, mark, tag) and
     * the Decoy Carrier's job budget, solo and co-op (§15.3, §20).
     */
    holds: T.Optional(
      T.Object(
        {
          inspect: T.Integer({ minimum: 10, maximum: 600 }),
          mark: T.Integer({ minimum: 1, maximum: 120 }),
          tag: T.Integer({ minimum: 10, maximum: 600 }),
          rest: T.Integer({ minimum: 0, maximum: 1200 }),
          events: T.Tuple([
            T.Integer({ minimum: 1, maximum: 4 }),
            T.Integer({ minimum: 1, maximum: 4 }),
          ]),
        },
        { additionalProperties: false },
      ),
    ),
    /** M37c (plan decisions 1–5): the caps, channel frames and the five formations. */
    ring: T.Optional(VsRingSchema),
  },
  { additionalProperties: false },
);

/** M38a (Road Between spec 1.0 §5, §10; review 30 reading c): the escort's record changes. */
export const RB_CHANGES = [
  'truck-hit',
  'truck-repair',
  'snatch',
  'rough',
  'set-down',
  'escape',
  'pickup',
  'load',
  'deliver',
  'stumble',
  'left',
  'custody',
  'fled',
  'disarm',
  'capture',
  'property',
  'branch',
] as const;
const RbId = T.String({ pattern: '^[a-z]+(\\.[a-z0-9]+(-[a-z0-9]+)*)?$' });
export const RoadBetweenSchema = T.Object(
  {
    links: T.Array(T.String({ pattern: '^[a-z]+$' }), { minItems: 3, maxItems: 3 }),
    crates: T.Array(RbId, { minItems: 1, maxItems: 8 }),
    travellers: T.Array(RbId, { minItems: 1, maxItems: 8 }),
    property: T.Array(T.String({ pattern: '^[a-z]+(-[a-z]+)*$' }), { minItems: 1, maxItems: 4 }),
    authority: T.Record(
      T.String(),
      T.Array(T.String({ pattern: '^[a-z]+$' }), { minItems: 1, maxItems: 8 }),
    ),
    grade: T.Object(
      {
        ranks: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        categories: T.Array(
          T.Object(
            {
              id: T.Union(
                ['caravan', 'travellers', 'conduct', 'efficiency'].map((x) => T.Literal(x)),
              ),
              weight: T.Integer({ minimum: 1, maximum: 100 }),
            },
            { additionalProperties: false },
          ),
          { minItems: 4, maxItems: 4 },
        ),
        truck: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        crate: T.Tuple([T.Integer(), T.Integer()]),
        travellers: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        conduct: T.Object(
          {
            custody: T.Integer({ minimum: 0 }),
            fled: T.Integer({ minimum: 0 }),
            disarm: T.Integer({ minimum: 0 }),
            property: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        propertyBands: T.Object(
          { disturbed: T.Integer({ minimum: 1 }), damaged: T.Integer({ minimum: 2 }) },
          { additionalProperties: false },
        ),
        timePar: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        caps: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^[a-z]+(-[a-z]+)*$' }),
              fact: T.Union(['lost', 'left', 'property'].map((x) => T.Literal(x))),
              min: T.Integer({ minimum: 1 }),
              rank: MedRank,
            },
            { additionalProperties: false },
          ),
        ),
        branchPoints: T.Integer({ minimum: 0 }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/**
 * M38a: validates roadbetween.yaml: the three links in route order; unique crates (the story's
 * `crate.cracked` among them), traveller groups and property ledgers; every record change has
 * an authority list and only known changes are listed; the weights make 100; the truck and
 * crate points fall with condition and make the caravan weight with every crate Intact; the
 * traveller shares fall from 100; the conduct parts make the conduct weight; the thresholds
 * fall S > A > B and the time par rises.
 */
export function loadRoadBetween(source: string, file = 'roadbetween.yaml'): unknown {
  const d = validate(RoadBetweenSchema, source, file) as Static<typeof RoadBetweenSchema>;
  const problems: string[] = [];
  if (d.links.join(',') !== 'camp,gorge,pass')
    problems.push('links: camp, gorge, pass in route order');
  for (const [name, list] of [
    ['crates', d.crates],
    ['travellers', d.travellers],
    ['property', d.property],
  ] as const)
    if (new Set(list).size !== list.length) problems.push(`${name}: ids repeat`);
  if (!d.crates.includes('crate.cracked'))
    problems.push("crates: the story's crate.cracked is listed");
  for (const k of Object.keys(d.authority))
    if (!(RB_CHANGES as readonly string[]).includes(k))
      problems.push(`authority: unknown record change "${k}"`);
  for (const k of RB_CHANGES) if (!d.authority[k]) problems.push(`authority: "${k}" has no list`);
  const g = d.grade;
  const w = (id: string) => g.categories.find((c) => c.id === id)?.weight ?? 0;
  if (g.categories.reduce((n, c) => n + c.weight, 0) !== 100)
    problems.push('grade: weights make 100');
  if (!(g.truck[0] > g.truck[1] && g.truck[1] > g.truck[2] && g.truck[2] >= 0))
    problems.push('grade.truck: Sound > Worn > Damaged >= 0');
  if (!(g.crate[0] > g.crate[1] && g.crate[1] >= 0))
    problems.push('grade.crate: Intact > Scuffed >= 0');
  if (g.truck[0] + g.crate[0] * d.crates.length !== w('caravan'))
    problems.push('grade: a Sound truck and every crate Intact make the caravan weight');
  if (!(g.travellers[0] === 100 && g.travellers[1] < 100 && g.travellers[2] < g.travellers[1]))
    problems.push('grade.travellers: 100 > Stumbled > Left behind');
  if (g.conduct.custody + g.conduct.disarm + g.conduct.property !== w('conduct'))
    problems.push('grade.conduct: custody, disarm and property make the conduct weight');
  if (!(g.ranks[0] > g.ranks[1] && g.ranks[1] > g.ranks[2]))
    problems.push('grade.ranks: S > A > B');
  if (!(g.timePar[0] < g.timePar[1] && g.timePar[1] < g.timePar[2]))
    problems.push('grade.timePar rises');
  if (g.propertyBands.damaged <= g.propertyBands.disturbed)
    problems.push('grade.propertyBands: damaged after disturbed');
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    links: [...d.links],
    crates: [...d.crates],
    travellers: [...d.travellers],
    property: [...d.property],
    authority: Object.fromEntries(RB_CHANGES.map((k) => [k, [...d.authority[k]!]])),
    grade: {
      ranks: [...g.ranks],
      categories: g.categories.map((c) => ({ id: c.id, weight: c.weight })),
      truck: [...g.truck],
      crate: [...g.crate],
      travellers: [...g.travellers],
      conduct: { ...g.conduct },
      propertyBands: { ...g.propertyBands },
      timePar: [...g.timePar],
      caps: g.caps.map((c) => ({ ...c })),
      branchPoints: g.branchPoints,
    },
  };
}

/** M39a (Stage 7 spec §5–§16, §25; review 32 reading a): the Hidden Ledger record changes. */
export const HL_CHANGES = [
  'identify',
  'erasure-start',
  'erasure-interrupt',
  'erasure-complete',
  'stabilize',
  'secure',
  'authenticate',
  'node-incident',
  'route-authorize',
  'route-action',
  'transfer',
  'council-safe',
  'property',
  'robot-request',
  'robot-disrupt',
  'robot-activate',
  'robot-end',
  'robot-suppress',
  'gate',
  'branch-step',
  'branch-skip',
  'purge-step',
  'capture',
  'custody',
  'fled',
] as const;
const HlId = T.String({ pattern: '^[a-z]+(\\.[a-z0-9]+(-[a-z0-9]+)*)+$' });
const HlSlug = T.String({ pattern: '^[a-z]+(-[a-z0-9]+)*$' });
export const HiddenLedgerSchema = T.Object(
  {
    links: T.Array(HlSlug, { minItems: 6, maxItems: 6 }),
    ledgers: T.Array(HlId, { minItems: 3, maxItems: 3 }),
    groups: T.Array(HlId, { minItems: 1, maxItems: 6 }),
    mandatoryGroups: T.Integer({ minimum: 1, maximum: 6 }),
    property: T.Array(HlId, { minItems: 1, maxItems: 4 }),
    robot: T.Array(
      T.Object(
        {
          id: HlId,
          encounter: HlSlug,
          effects: T.Array(T.Union(['cover', 'interference', 'delay'].map((x) => T.Literal(x))), {
            minItems: 1,
            maxItems: 3,
          }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
    gates: T.Array(HlId, { minItems: 3, maxItems: 3 }),
    nodes: T.Array(HlId, { minItems: 3, maxItems: 3 }),
    branches: T.Array(
      T.Object(
        { id: HlId, steps: T.Array(HlSlug, { minItems: 2, maxItems: 8 }) },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 4 },
    ),
    purge: T.Array(HlSlug, { minItems: 3, maxItems: 3 }),
    authority: T.Record(
      T.String(),
      T.Array(T.String({ pattern: '^[a-z]+$' }), { minItems: 1, maxItems: 8 }),
    ),
    grade: T.Object(
      {
        ranks: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        categories: T.Array(
          T.Object(
            {
              id: T.Union(
                ['evidence', 'witnesses', 'combat', 'property', 'efficiency'].map((x) =>
                  T.Literal(x),
                ),
              ),
              weight: T.Integer({ minimum: 1, maximum: 100 }),
            },
            { additionalProperties: false },
          ),
          { minItems: 5, maxItems: 5 },
        ),
        ledger: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        nodes: T.Integer({ minimum: 0 }),
        custody: T.Integer({ minimum: 0 }),
        group: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        firstRoutes: T.Integer({ minimum: 0 }),
        combat: T.Object(
          {
            custody: T.Integer({ minimum: 0 }),
            fled: T.Integer({ minimum: 0 }),
            mastery: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        property: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        propertyBands: T.Object(
          { disturbed: T.Integer({ minimum: 1 }), damaged: T.Integer({ minimum: 2 }) },
          { additionalProperties: false },
        ),
        timePar: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        nodeIncident: T.Integer({ minimum: 0 }),
        caps: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^[a-z]+(-[a-z]+)*$' }),
              fact: T.Union(
                ['core', 'notPreserved', 'disrupted', 'extracted', 'damaged', 'purge'].map((x) =>
                  T.Literal(x),
                ),
              ),
              min: T.Integer({ minimum: 1 }),
              rank: MedRank,
            },
            { additionalProperties: false },
          ),
        ),
        branchPoints: T.Integer({ minimum: 0 }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/**
 * M39a: validates hiddenledger.yaml: the six links in route order; unique ledgers, groups,
 * property ledgers, robot allocations, gates, nodes and branches; the mandatory groups come first
 * and leave the supplemental group; the Silas allocation (the last) may not run Reserve Delay;
 * every branch ends on `rejoined`; every record change has an authority list and only known
 * changes are listed; the weights make 100; every point ladder falls with condition and the full
 * points make each category's weight; the thresholds fall S > A > B and the time par rises.
 */
export function loadHiddenLedger(source: string, file = 'hiddenledger.yaml'): unknown {
  const d = validate(HiddenLedgerSchema, source, file) as Static<typeof HiddenLedgerSchema>;
  const problems: string[] = [];
  const route = 'forward-office,consultancy,corridor,exchange,forum,archive';
  if (d.links.join(',') !== route) problems.push(`links: ${route.replaceAll(',', ', ')}`);
  if (d.ledgers.join(',') !== 'ledger.acquisition,ledger.operations,ledger.strategy')
    problems.push('ledgers: acquisition, operations, strategy (neutral ids, spec §25.4)');
  for (const [name, list] of [
    ['groups', d.groups],
    ['property', d.property],
    ['robot', d.robot.map((r) => r.id)],
    ['gates', d.gates],
    ['nodes', d.nodes],
    ['branches', d.branches.map((b) => b.id)],
    ['purge', d.purge],
  ] as const)
    if (new Set(list).size !== list.length) problems.push(`${name}: ids repeat`);
  if (d.mandatoryGroups >= d.groups.length)
    problems.push('groups: the supplemental group follows the mandatory ones');
  const silas = d.robot.at(-1)!;
  if (silas.encounter !== 'silas-kern' || silas.effects.includes('delay'))
    problems.push('robot: the last allocation is Silas Kern without Reserve Delay (spec §8)');
  for (const b of d.branches)
    if (b.steps.at(-1) !== 'rejoined') problems.push(`${b.id}: the last step is rejoined`);
  for (const k of Object.keys(d.authority))
    if (!(HL_CHANGES as readonly string[]).includes(k))
      problems.push(`authority: unknown record change "${k}"`);
  for (const k of HL_CHANGES) if (!d.authority[k]) problems.push(`authority: "${k}" has no list`);
  const g = d.grade;
  const w = (id: string) => g.categories.find((c) => c.id === id)?.weight ?? 0;
  const falls = (x: readonly number[]) => x[0]! > x[1]! && x[1]! > x[2]! && x[2]! >= 0;
  if (g.categories.reduce((n, c) => n + c.weight, 0) !== 100)
    problems.push('grade: weights make 100');
  if (!falls(g.ledger)) problems.push('grade.ledger: Preserved > Reconstructed > Essential Core');
  if (!falls(g.group)) problems.push('grade.group: Protected > Disrupted > Emergency Extracted');
  if (!falls(g.property) || g.property[0] !== 100)
    problems.push('grade.property: 100 > Disturbed > Damaged');
  if (g.ledger[0] * d.ledgers.length + g.nodes + g.custody !== w('evidence'))
    problems.push(
      'grade: every ledger Preserved, clean nodes and custody make the evidence weight',
    );
  if (g.group[0] * d.mandatoryGroups + g.firstRoutes !== w('witnesses'))
    problems.push(
      'grade: every mandatory group Protected and first routes make the witness weight',
    );
  if (g.combat.custody + g.combat.mastery !== w('combat'))
    problems.push('grade.combat: custody and mastery make the combat weight');
  if (!(g.ranks[0] > g.ranks[1] && g.ranks[1] > g.ranks[2]))
    problems.push('grade.ranks: S > A > B');
  if (!(g.timePar[0] < g.timePar[1] && g.timePar[1] < g.timePar[2]))
    problems.push('grade.timePar rises');
  if (g.propertyBands.damaged <= g.propertyBands.disturbed)
    problems.push('grade.propertyBands: damaged after disturbed');
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    links: [...d.links],
    ledgers: [...d.ledgers],
    groups: [...d.groups],
    mandatoryGroups: d.mandatoryGroups,
    property: [...d.property],
    robot: d.robot.map((r) => ({ id: r.id, encounter: r.encounter, effects: [...r.effects] })),
    gates: [...d.gates],
    nodes: [...d.nodes],
    branches: d.branches.map((b) => ({ id: b.id, steps: [...b.steps] })),
    purge: [...d.purge],
    authority: Object.fromEntries(HL_CHANGES.map((k) => [k, [...d.authority[k]!]])),
    grade: structuredClone(g),
  };
}

/** M40a (Stage 8 spec §3–§19, §27; review 34 reading a): the Intervention record changes. */
export const PK_CHANGES = [
  'routes-open',
  'evacuate',
  'council-safe',
  'cohort-action',
  'token-spend',
  'custody-entry',
  'suite-seal',
  'seal',
  'gate',
  'property',
  'robot-request',
  'robot-disrupt',
  'robot-activate',
  'robot-end',
  'robot-suppress',
  'branch-step',
  'branch-skip',
  'capture',
  'wearable-break',
  'baton-removed',
  'answer',
  'disarm',
  'custody',
  'fled',
] as const;
const PkKit = T.String({ pattern: '^[a-z]+$' });
export const InterventionSchema = T.Object(
  {
    links: T.Array(HlSlug, { minItems: 7, maxItems: 7 }),
    cohorts: T.Array(
      T.Object(
        { id: HlId, actions: T.Array(HlSlug, { minItems: 2, maxItems: 4 }) },
        { additionalProperties: false },
      ),
      { minItems: 2, maxItems: 2 },
    ),
    tokens: T.Array(
      T.Object(
        { id: HlId, sources: T.Array(PkKit, { minItems: 1, maxItems: 4 }) },
        { additionalProperties: false },
      ),
      { minItems: 3, maxItems: 3 },
    ),
    custody: T.Array(T.Object({ id: HlSlug, source: PkKit }, { additionalProperties: false }), {
      minItems: 3,
      maxItems: 3,
    }),
    seals: T.Array(HlId, { minItems: 2, maxItems: 2 }),
    gates: T.Array(HlId, { minItems: 3, maxItems: 3 }),
    property: T.Array(HlId, { minItems: 4, maxItems: 4 }),
    robot: T.Array(
      T.Object(
        {
          id: HlId,
          encounter: HlSlug,
          effects: T.Array(
            T.Union(['cover', 'interference', 'guidance', 'relay'].map((x) => T.Literal(x))),
            { minItems: 1, maxItems: 4 },
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 6, maxItems: 6 },
    ),
    branches: T.Array(
      T.Object(
        { id: HlId, steps: T.Array(HlSlug, { minItems: 2, maxItems: 8 }) },
        { additionalProperties: false },
      ),
      { minItems: 2, maxItems: 2 },
    ),
    leaders: T.Array(PkKit, { minItems: 3, maxItems: 3 }),
    wearables: T.Array(HlSlug, { minItems: 3, maxItems: 3 }),
    answers: T.Array(HlSlug, { minItems: 3, maxItems: 3 }),
    authority: T.Record(T.String(), T.Array(PkKit, { minItems: 1, maxItems: 10 })),
    compact: T.Object(
      {
        caps: T.Object(
          {
            solo: T.Array(T.Integer({ minimum: 1, maximum: 8 }), { minItems: 5, maxItems: 5 }),
            coop: T.Array(T.Integer({ minimum: 1, maximum: 8 }), { minItems: 5, maxItems: 5 }),
          },
          { additionalProperties: false },
        ),
        formations: T.Array(
          T.Object(
            {
              id: HlSlug,
              members: T.Array(
                T.Object(
                  {
                    kit: PkKit,
                    dx: T.Integer(),
                    z: T.Integer({ minimum: 0 }),
                    coop: T.Optional(T.Boolean()),
                    min: T.Optional(DifficultyId),
                  },
                  { additionalProperties: false },
                ),
                { minItems: 3, maxItems: 8 },
              ),
            },
            { additionalProperties: false },
          ),
          { minItems: 7, maxItems: 7 },
        ),
      },
      { additionalProperties: false },
    ),
    grade: T.Object(
      {
        ranks: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        categories: T.Array(
          T.Object(
            {
              id: T.Union(
                ['civilian', 'archive', 'apprehension', 'combat', 'property', 'efficiency'].map(
                  (x) => T.Literal(x),
                ),
              ),
              weight: T.Integer({ minimum: 1, maximum: 100 }),
            },
            { additionalProperties: false },
          ),
          { minItems: 6, maxItems: 6 },
        ),
        cohort: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        allSecure: T.Integer({ minimum: 0 }),
        archive: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        custody: T.Object(
          {
            base: T.Integer({ minimum: 1 }),
            entry: T.Integer({ minimum: 0 }),
            floor: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        combat: T.Object(
          {
            custody: T.Integer({ minimum: 0 }),
            fled: T.Integer({ minimum: 0 }),
            mastery: T.Integer({ minimum: 0 }),
          },
          { additionalProperties: false },
        ),
        property: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        propertyBands: T.Object(
          { disturbed: T.Integer({ minimum: 1 }), damaged: T.Integer({ minimum: 2 }) },
          { additionalProperties: false },
        ),
        timePar: T.Tuple([T.Integer(), T.Integer(), T.Integer()]),
        incident: T.Integer({ minimum: 0 }),
        caps: T.Array(
          T.Object(
            {
              id: T.String({ pattern: '^[a-z]+(-[a-z]+)*$' }),
              fact: T.Union(
                ['delayed', 'assisted', 'tokens', 'damaged', 'custody'].map((x) => T.Literal(x)),
              ),
              min: T.Integer({ minimum: 1 }),
              rank: MedRank,
            },
            { additionalProperties: false },
          ),
        ),
        branchPoints: T.Integer({ minimum: 0 }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/**
 * M40a: validates intervention.yaml: the seven links in route order; unique cohorts, actions,
 * tokens, custody entries, seals, gates, property ledgers, robot allocations, branches, leaders,
 * wearables and answers; Damon may spend only the Transmission Index (the last token) and each
 * custody entry names Damon or Han; the leaders come in custody order (Damon, Rhea, Han); the Rhea
 * allocation (the last) runs Cover and Relay only; every branch ends on `rejoined`; every record
 * change has an authority list, only known changes are listed and each token or entry source is on
 * its change's list; the weights make 100; every point ladder falls with condition and the full
 * points make each category's weight; the custody floor lies below its base; the thresholds fall
 * S > A > B and the time par rises.
 */
export function loadIntervention(source: string, file = 'intervention.yaml'): unknown {
  const d = validate(InterventionSchema, source, file) as Static<typeof InterventionSchema>;
  const problems: string[] = [];
  const route = 'staging,atrium,services,spine,yard,hub,command';
  if (d.links.join(',') !== route) problems.push(`links: ${route.replaceAll(',', ', ')}`);
  if (d.cohorts.map((c) => c.id).join(',') !== 'cohort.public,cohort.employee')
    problems.push('cohorts: cohort.public, cohort.employee (spec §27.4)');
  for (const [name, list] of [
    ['cohorts', d.cohorts.map((c) => c.id)],
    ['actions', d.cohorts.flatMap((c) => c.actions)],
    ['tokens', d.tokens.map((t) => t.id)],
    ['custody', d.custody.map((c) => c.id)],
    ['seals', d.seals],
    ['gates', d.gates],
    ['property', d.property],
    ['robot', d.robot.map((r) => r.id)],
    ['branches', d.branches.map((b) => b.id)],
    ['leaders', d.leaders],
    ['wearables', d.wearables],
    ['answers', d.answers],
  ] as const)
    if (new Set(list).size !== list.length) problems.push(`${name}: ids repeat`);
  if (d.leaders.join(',') !== 'damon,rhea,han')
    problems.push('leaders: damon, rhea, han (custody order, spec §7, §10)');
  d.tokens.forEach((t, i) => {
    if (i < d.tokens.length - 1 && t.sources.includes('damon'))
      problems.push(`${t.id}: Damon can affect only the Transmission Index (spec §7)`);
  });
  if (d.tokens.at(-1)!.id !== 'archive.transmission-index')
    problems.push('tokens: the Transmission Index is the last token');
  for (const c of d.custody)
    if (c.source !== 'damon' && c.source !== 'han')
      problems.push(`${c.id}: a custody entry is Damon's or Han's (spec §18)`);
  const rhea = d.robot.at(-1)!;
  if (rhea.encounter !== 'rhea-calder' || rhea.effects.join(',') !== 'cover,relay')
    problems.push('robot: the last allocation is Rhea Calder with Cover and Relay only (spec §11)');
  for (const b of d.branches)
    if (b.steps.at(-1) !== 'rejoined') problems.push(`${b.id}: the last step is rejoined`);
  for (const k of Object.keys(d.authority))
    if (!(PK_CHANGES as readonly string[]).includes(k))
      problems.push(`authority: unknown record change "${k}"`);
  for (const k of PK_CHANGES) if (!d.authority[k]) problems.push(`authority: "${k}" has no list`);
  for (const t of d.tokens)
    for (const s of t.sources)
      if (!(d.authority['token-spend'] ?? []).includes(s))
        problems.push(`${t.id}: "${s}" is not on the token-spend list`);
  for (const c of d.custody)
    if (!(d.authority['custody-entry'] ?? []).includes(c.source))
      problems.push(`${c.id}: "${c.source}" is not on the custody-entry list`);
  const g = d.grade;
  const w = (id: string) => g.categories.find((c) => c.id === id)?.weight ?? 0;
  const falls = (x: readonly number[]) => x[0]! > x[1]! && x[1]! > x[2]! && x[2]! >= 0;
  if (g.categories.reduce((n, c) => n + c.weight, 0) !== 100)
    problems.push('grade: weights make 100');
  if (new Set(g.categories.map((c) => c.id)).size !== 6) problems.push('grade: categories repeat');
  if (!falls(g.cohort)) problems.push('grade.cohort: Secure > Delayed > Emergency Assisted');
  if (!falls(g.archive)) problems.push('grade.archive: Complete > Reconstructed > Essential Set');
  if (!falls(g.property) || g.property[0] !== 100)
    problems.push('grade.property: 100 > Disturbed > Damaged');
  if (g.cohort[0] * d.cohorts.length + g.allSecure !== w('civilian'))
    problems.push('grade: both cohorts Secure make the civilian weight');
  if (g.archive[0] !== w('archive'))
    problems.push('grade: a Complete archive makes the archive weight');
  if (g.custody.base !== w('apprehension'))
    problems.push('grade.custody: clean custody makes the apprehension weight');
  if (g.custody.floor >= g.custody.base) problems.push('grade.custody: floor below base');
  if (g.combat.custody + g.combat.mastery !== w('combat'))
    problems.push('grade.combat: custody and mastery make the combat weight');
  if (!(g.ranks[0] > g.ranks[1] && g.ranks[1] > g.ranks[2]))
    problems.push('grade.ranks: S > A > B');
  if (!(g.timePar[0] < g.timePar[1] && g.timePar[1] < g.timePar[2]))
    problems.push('grade.timePar rises');
  if (g.propertyBands.damaged <= g.propertyBands.disturbed)
    problems.push('grade.propertyBands: damaged after disturbed');
  // M40d (§13): the caps rise with difficulty, co-op above solo; the seven families in order; only
  // Compact roles; the Lieutenant from Extreme, the Command pair together on Ultimate only.
  const cp = d.compact;
  const rises = (x: readonly number[]) => x.every((v, i) => i === 0 || v >= x[i - 1]!);
  if (!rises(cp.caps.solo) || !rises(cp.caps.coop))
    problems.push('compact.caps: never fall with difficulty');
  if (cp.caps.solo.some((v, i) => cp.caps.coop[i]! <= v))
    problems.push('compact.caps: co-op above solo');
  const families =
    'controlled-entry,shielded-intercept,split-lockdown,data-suppression,command-wedge,withdrawal-screen,vector-formation';
  if (cp.formations.map((f) => f.id).join(',') !== families)
    problems.push(`compact.formations: ${families.replaceAll(',', ', ')} (spec §13)`);
  const roles = d.authority['seal'] ?? [];
  for (const f of cp.formations) {
    for (const m of f.members) {
      if (!roles.includes(m.kit)) problems.push(`${f.id}: "${m.kit}" is not a Compact role`);
      if (m.kit === 'vectorlt' && m.min !== 'extreme' && m.min !== 'ultimate')
        problems.push(`${f.id}: the Vector Lieutenant joins from Extreme only`);
      if ((m.kit === 'cmdanchor' || m.kit === 'cmdstriker') && m.min !== 'ultimate')
        problems.push(`${f.id}: the Command pair joins on Ultimate only`);
    }
    const n = (k: string) => f.members.filter((m) => m.kit === k).length;
    if (n('cmdanchor') !== n('cmdstriker'))
      problems.push(`${f.id}: the Command pair comes in pairs`);
    if (f.members.filter((m) => !m.coop && !m.min).length > cp.caps.solo[0]!)
      problems.push(`${f.id}: more solo members than the Easy cap`);
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    links: [...d.links],
    cohorts: d.cohorts.map((c) => ({ id: c.id, actions: [...c.actions] })),
    tokens: d.tokens.map((t) => ({ id: t.id, sources: [...t.sources] })),
    custody: d.custody.map((c) => ({ id: c.id, source: c.source })),
    seals: [...d.seals],
    gates: [...d.gates],
    property: [...d.property],
    robot: d.robot.map((r) => ({ id: r.id, encounter: r.encounter, effects: [...r.effects] })),
    branches: d.branches.map((b) => ({ id: b.id, steps: [...b.steps] })),
    leaders: [...d.leaders],
    wearables: [...d.wearables],
    answers: [...d.answers],
    authority: Object.fromEntries(PK_CHANGES.map((k) => [k, [...d.authority[k]!]])),
    compact: {
      caps: [[...cp.caps.solo], [...cp.caps.coop]],
      formations: cp.formations.map((f) => f.id),
    },
    grade: structuredClone(g),
  };
}

/**
 * M37a: validates vanishingsurvey.yaml (review 28 check 3, the manifest proof): five links in
 * route order with exits only between links (never from the Depot or the Station) and the Bay
 * on the Incline; the six fields in order; five unique items on real links, the Tablet the only
 * one carriers cannot move and the only one in the Station; unique serials; every design
 * imitates a real item, changes only shape fields (never the serial or the colour), differs on
 * at least two of them and, when the Forger may sleeve it, on at least three, and no design
 * equals its item in any changed field; every decoy names a design and its link is a real one;
 * every record change has an authority list and only known changes are listed; the grade's
 * weights make 100, the integrity points fall Intact > Scuffed > Damaged and five Intact
 * items make the integrity weight, the care parts make the care weight, the thresholds fall
 * S > A > B and the time par rises.
 */
export function loadVanishingSurvey(source: string, file = 'vanishingsurvey.yaml'): unknown {
  const d = validate(VanishingSurveySchema, source, file) as Static<typeof VanishingSurveySchema>;
  const problems: string[] = [];
  const links = d.links.map((l) => l.id);
  if (links.join(',') !== 'depot,yard,market,incline,station')
    problems.push('links: depot, yard, market, incline, station in route order');
  if (d.links[0]!.exit || d.links[4]!.exit)
    problems.push('links: no item exit from the Depot or the Station');
  if (
    d.links
      .filter((l) => l.bay)
      .map((l) => l.id)
      .join(',') !== 'incline'
  )
    problems.push('links: the Terminal Recovery Bay is on the Incline');
  if (d.fields.join(',') !== VS_FIELDS.join(',')) problems.push(`fields: ${VS_FIELDS.join(', ')}`);
  const ids = d.items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) problems.push('item ids repeat');
  if (new Set(d.items.map((i) => i.evidence.serial)).size !== ids.length)
    problems.push('item serials repeat');
  for (const i of d.items)
    if (!links.includes(i.link) || i.link === 'depot')
      problems.push(`${i.id}: link "${i.link}" is not a route link`);
  const fixed = d.items.filter((i) => !i.carriable);
  if (fixed.length !== 1 || fixed[0]!.link !== 'station')
    problems.push('items: exactly one item carriers cannot move (the Tablet, in the Station)');
  if (d.items.some((i) => i.carriable && i.link === 'station'))
    problems.push('items: no carriable item starts in the Station');
  const designs = new Map(d.designs.map((x) => [x.id, x]));
  if (designs.size !== d.designs.length) problems.push('design ids repeat');
  for (const x of d.designs) {
    const item = d.items.find((i) => i.id === x.imitates);
    if (!item) {
      problems.push(`design ${x.id}: imitates unknown item "${x.imitates}"`);
      continue;
    }
    const keys = Object.keys(x.changes);
    for (const k of keys)
      if (!(VS_SHAPE_FIELDS as readonly string[]).includes(k))
        problems.push(
          `design ${x.id}: "${k}" is not a shape field (the serial and colour are copied)`,
        );
      else if (item.evidence[k as keyof typeof item.evidence] === x.changes[k])
        problems.push(`design ${x.id}: "${k}" equals the genuine item's`);
    const need = x.sleeve ? 3 : 2;
    if (keys.length < need)
      problems.push(`design ${x.id}: ${keys.length} shape differences, at least ${need}`);
  }
  const decoyIds = d.decoys.map((x) => x.id);
  if (new Set(decoyIds).size !== decoyIds.length) problems.push('decoy ids repeat');
  for (const x of d.decoys) {
    if (!designs.has(x.design)) problems.push(`${x.id}: unknown design "${x.design}"`);
    const link = x.id.slice('decoy.'.length).replace(/-[0-9]+$/, '');
    if (!links.includes(link)) problems.push(`${x.id}: unknown link "${link}"`);
  }
  for (const k of Object.keys(d.authority))
    if (!(VS_TRANSITIONS as readonly string[]).includes(k))
      problems.push(`authority: unknown record change "${k}"`);
  for (const k of VS_TRANSITIONS)
    if (!d.authority[k]) problems.push(`authority: "${k}" has no list`);
  const g = d.grade;
  const total = g.categories.reduce((n, c) => n + c.weight, 0);
  if (total !== 100) problems.push(`grade weights make ${total}, not 100`);
  const weight = (id: string) => g.categories.find((c) => c.id === id)?.weight;
  for (const id of ['integrity', 'custody', 'care', 'mastery', 'efficiency'])
    if (weight(id) === undefined) problems.push(`grade: no "${id}" category`);
  const [ok, sc, dm] = g.integrity;
  if (!(ok! > sc! && sc! > dm!))
    problems.push('grade: integrity points fall Intact > Scuffed > Damaged');
  if (ok! * d.items.length !== weight('integrity'))
    problems.push('grade: five Intact items make the integrity weight');
  if (g.care.civilians + g.care.property !== weight('care'))
    problems.push('grade: the care parts make the care weight');
  if (g.care.group * d.civilians.length !== g.care.civilians)
    problems.push('grade: the groups make the civilian part');
  if (g.propertyBands.disturbed >= g.propertyBands.damaged)
    problems.push('grade: property bands rise Disturbed < Damaged');
  const [s, a, b] = g.ranks;
  if (!(s! > a! && a! > b!)) problems.push('grade: thresholds fall S > A > B');
  const p = g.timePar;
  if (!(p[0]! < p[1]! && p[1]! < p[2]!)) problems.push('grade: time par rises');
  // M37c: the caps rise with difficulty and co-op allows more; the Rigger comes from Extreme
  // and the Forger only on Ultimate (§15.2), each replacing an ordinary slot that exists.
  if (d.ring) {
    const { solo, coop } = d.ring.caps;
    for (let i = 1; i < 5; i += 1)
      if (solo[i]! < solo[i - 1]! || coop[i]! < coop[i - 1]!)
        problems.push('ring: caps never fall with difficulty');
    if (solo.some((v, i) => v >= coop[i]!)) problems.push('ring: co-op caps exceed solo caps');
    const ids = d.ring.formations.map((f) => f.id);
    if (new Set(ids).size !== ids.length) problems.push('ring: formation ids repeat');
    for (const f of d.ring.formations) {
      for (const sp of f.specialists ?? []) {
        if ((sp.to === 'caserigger') !== (sp.minDifficulty === 'extreme'))
          problems.push(`ring: ${f.id}: the Rigger comes from Extreme, the Forger on Ultimate`);
        const slots = f.members.filter((m) => m.kit === sp.from && !m.coop).length;
        const want = (f.specialists ?? []).filter((x) => x.from === sp.from).length;
        if (slots < want) problems.push(`ring: ${f.id}: no ordinary ${sp.from} slot to replace`);
      }
      if (!f.members.some((m) => m.kit === 'decoycarrier'))
        problems.push(`ring: ${f.id}: a formation escorts at least one Decoy Carrier`);
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((x) => `${file}: ${x}`).join('\n'));
  return {
    links: d.links.map((l) => ({ ...l })),
    fields: [...d.fields],
    items: d.items.map((i) => ({ ...i, evidence: { ...i.evidence } })),
    designs: d.designs.map((x) => ({ ...x, changes: { ...x.changes } })),
    decoys: d.decoys.map((x) => ({ ...x })),
    civilians: [...d.civilians],
    property: [...d.property],
    authority: Object.fromEntries(VS_TRANSITIONS.map((k) => [k, [...d.authority[k]!]])),
    grade: {
      ranks: [...g.ranks],
      categories: g.categories.map((c) => ({ ...c })),
      integrity: [...g.integrity],
      custody: { ...g.custody },
      care: { ...g.care },
      propertyBands: { ...g.propertyBands },
      debits: { ...g.debits },
      timePar: [...g.timePar],
      caps: g.caps.map((c) => ({ ...c })),
      branchPoints: g.branchPoints,
    },
    ...(d.holds ? { holds: { ...d.holds, events: [...d.holds.events] } } : {}),
    ...(d.ring
      ? {
          ring: {
            caps: { solo: [...d.ring.caps.solo], coop: [...d.ring.caps.coop] },
            frames: { ...d.ring.frames },
            formations: d.ring.formations.map((f) => ({
              id: f.id,
              members: f.members.map((m) => ({ ...m, coop: m.coop ?? false })),
              specialists: (f.specialists ?? []).map((x) => ({ ...x })),
            })),
          },
        }
      : {}),
  };
}

// --- M26 Mission Hub catalogue -----------------------------------------------------------

const MissionStage = T.String({ pattern: '^stage[0-9]+$' });
const MissionId = T.String({ pattern: '^(chronicle|remix|curated|operation)\\.[a-z0-9-]+$' });
const CastId = T.String({ pattern: '^[a-z][a-z0-9-]*$' });
const MissionDifficulty = T.Union(
  ['easy', 'medium', 'hard', 'extreme', 'ultimate'].map((x) => T.Literal(x)),
);

/** M26: missions.yaml, the Mission Hub's content packages and the story choice record. */
export const MissionsSchema = T.Object(
  {
    timeline: T.Array(MissionStage, { minItems: 1, maxItems: 20 }),
    packages: T.Array(
      T.Object(
        {
          id: MissionId,
          version: T.Integer({ minimum: 1, maximum: 1000 }),
          family: T.Union(['chronicle', 'remix', 'curated', 'operation'].map((x) => T.Literal(x))),
          canon: T.Union(
            ['canonical', 'side-story', 'remix', 'generated'].map((x) => T.Literal(x)),
          ),
          after: MissionStage,
          place: T.Integer({ minimum: 1, maximum: 99 }),
          gate: T.Union([
            T.Object({ stage: MissionStage }, { additionalProperties: false }),
            T.Object({ chronicle: MissionId }, { additionalProperties: false }),
          ]),
          objective: T.Union(
            ['rescue', 'escort', 'recover', 'apprehension', 'record', 'defeat', 'safeguard'].map(
              (x) => T.Literal(x),
            ),
          ),
          players: T.Array(T.Union([T.Literal(1), T.Literal(2)]), { minItems: 1, maxItems: 2 }),
          heroes: T.Union([
            T.Literal('any'),
            // M32c: any unique pickable heroes plus these (the Stage 5 Remix: the historical
            // heroes, S5-2).
            T.Object(
              { any: T.Array(CastId, { minItems: 1, maxItems: 8 }) },
              { additionalProperties: false },
            ),
            T.Object(
              { pool: T.Array(CastId, { minItems: 1, maxItems: 16 }) },
              { additionalProperties: false },
            ),
            T.Object(
              {
                fixed: T.Array(CastId, { minItems: 1, maxItems: 4 }),
                // M32c (Stage 5 §4): solo picks any one of the fixed heroes; co-op takes them
                // in order.
                soloPick: T.Optional(T.Boolean()),
                // M38a (Road Between spec 1.0 §3, review 30 check 2): co-op picks two different
                // heroes of the list instead of taking the first two (needs three or more).
                coopPick: T.Optional(T.Boolean()),
              },
              { additionalProperties: false },
            ),
          ]),
          difficulties: T.Array(MissionDifficulty, { minItems: 1, maxItems: 5 }),
          status: T.Union([T.Literal('available'), T.Literal('planned')]),
          milestone: T.Optional(T.String({ pattern: '^M[0-9]+$' })),
          /** An arena (a one-room mission) or, from M30, a stage file (a journey mission). */
          launch: T.Optional(
            T.Union([
              T.Object({ arena: KitId }, { additionalProperties: false }),
              T.Object(
                {
                  stage: KitId,
                  // M32c: the run's rule flag (a Mission Remix of the stage).
                  rules: T.Optional(T.Literal('remix')),
                },
                { additionalProperties: false },
              ),
            ]),
          ),
          lab: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
      { maxItems: 200 },
    ),
    storyChoices: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^story\\.stage[0-9]+\\.[a-z0-9-]+$' }),
          stage: MissionStage,
          options: T.Array(T.String({ pattern: '^[a-z][a-z_]*$' }), { minItems: 2, maxItems: 6 }),
        },
        { additionalProperties: false },
      ),
      { maxItems: 100 },
    ),
  },
  { additionalProperties: false },
);

/**
 * M26: validates missions.yaml against the campaign stages (the timeline starts with them,
 * in order), the hero roster and the arenas: IDs are unique, gates name a timeline stage
 * or a Chronicle of the catalogue, an available package names playable heroes and an arena
 * to launch, a planned one names no arena.
 */
export function loadMissions(
  source: string,
  campaign: readonly string[],
  heroIds: readonly string[],
  arenaIds: readonly string[],
  file = 'missions.yaml',
  stageIds: readonly string[] = [],
): unknown {
  const d = validate(MissionsSchema, source, file) as Static<typeof MissionsSchema>;
  const problems: string[] = [];
  const timeline = d.timeline;
  if (new Set(timeline).size !== timeline.length) problems.push('timeline stages repeat');
  campaign.forEach((c, i) => {
    if (timeline[i] !== c)
      problems.push(`timeline must start with the campaign stages in order ("${c}" at ${i + 1})`);
  });
  const ids = new Set<string>();
  for (const m of d.packages) {
    if (ids.has(m.id)) problems.push(`id "${m.id}" repeats`);
    ids.add(m.id);
  }
  for (const m of d.packages) {
    const at = (what: string) => problems.push(`${m.id}: ${what}`);
    if (m.id.split('.')[0] !== m.family) at(`the id prefix must be its family "${m.family}"`);
    if (!timeline.includes(m.after)) at(`follows unknown stage "${m.after}"`);
    if ('stage' in m.gate && !timeline.includes(m.gate.stage))
      at(`gate names unknown stage "${m.gate.stage}"`);
    if ('chronicle' in m.gate) {
      const c = d.packages.find((x) => x.id === (m.gate as { chronicle: string }).chronicle);
      if (!c || c.family !== 'chronicle') at(`gate names unknown Chronicle "${m.gate.chronicle}"`);
      else if (!!c.lab !== !!m.lab) at('a Lab package and its Chronicle are both Lab packages');
    }
    const canon: Record<string, string> = {
      chronicle: 'canonical',
      remix: 'remix',
      curated: 'side-story',
      operation: 'generated',
    };
    if (m.canon !== canon[m.family]) at(`a ${m.family} entry is labelled "${canon[m.family]}"`);
    if (m.family === 'remix' && !('chronicle' in m.gate))
      at('a Remix opens when its Chronicle is authenticated');
    if (new Set(m.players).size !== m.players.length) at('player counts repeat');
    if (new Set(m.difficulties).size !== m.difficulties.length) at('difficulties repeat');
    if (m.status === 'available') {
      // An operation opens the operations board (M41), which generates its own arena.
      if (!m.launch) {
        if (m.family !== 'operation') at('an available package names the arena it launches');
      } else if ('arena' in m.launch && !arenaIds.includes(m.launch.arena))
        at(`launches unknown arena "${m.launch.arena}"`);
      else if ('stage' in m.launch && !stageIds.includes(m.launch.stage))
        at(`launches unknown stage "${m.launch.stage}"`);
      if (typeof m.heroes === 'object') {
        const list =
          'pool' in m.heroes ? m.heroes.pool : 'any' in m.heroes ? m.heroes.any : m.heroes.fixed;
        for (const h of list) if (!heroIds.includes(h)) at(`unknown hero "${h}"`);
        if ('fixed' in m.heroes && m.heroes.fixed.length < Math.max(...m.players))
          at('fixed heroes cover every player');
      }
    } else {
      if (m.launch) at('a planned package launches nothing yet');
    }
    if (typeof m.heroes === 'object' && 'fixed' in m.heroes && m.heroes.coopPick) {
      if (m.heroes.fixed.length < 3) at('coopPick needs three or more fixed heroes');
      if (!m.players.includes(2)) at('coopPick needs a co-op package');
    }
    if (m.status !== 'available') {
      if (!m.milestone) at('a planned package names its milestone');
    }
  }
  const choices = new Set<string>();
  for (const c of d.storyChoices) {
    if (choices.has(c.id)) problems.push(`story choice "${c.id}" repeats`);
    choices.add(c.id);
    if (!timeline.includes(c.stage)) problems.push(`${c.id}: unknown stage "${c.stage}"`);
    if (!c.id.startsWith(`story.${c.stage}.`)) problems.push(`${c.id}: the id names its stage`);
    if (new Set(c.options).size !== c.options.length) problems.push(`${c.id}: options repeat`);
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    timeline: [...timeline],
    packages: d.packages.map((m) => ({
      id: m.id,
      version: m.version,
      family: m.family,
      canon: m.canon,
      after: m.after,
      place: m.place,
      gate:
        'stage' in m.gate
          ? { stage: m.gate.stage, chronicle: null }
          : { stage: null, chronicle: m.gate.chronicle },
      objective: m.objective,
      players: [...m.players],
      heroes:
        m.heroes === 'any'
          ? { rule: 'any', list: [] }
          : 'any' in m.heroes
            ? { rule: 'any', list: [...m.heroes.any] }
            : 'pool' in m.heroes
              ? { rule: 'pool', list: [...m.heroes.pool] }
              : {
                  rule: 'fixed',
                  list: [...m.heroes.fixed],
                  ...(m.heroes.soloPick ? { soloPick: true } : {}),
                  ...(m.heroes.coopPick ? { coopPick: true } : {}),
                },
      difficulties: [...m.difficulties],
      status: m.status,
      milestone: m.milestone ?? null,
      arena: m.launch && 'arena' in m.launch ? m.launch.arena : null,
      stage: m.launch && 'stage' in m.launch ? m.launch.stage : null,
      rules: m.launch && 'stage' in m.launch ? (m.launch.rules ?? null) : null,
      lab: m.lab ?? false,
    })),
    storyChoices: d.storyChoices.map((c) => ({
      id: c.id,
      stage: c.stage,
      options: [...c.options],
    })),
  };
}

/** M36b: an area on the floor (centre and half sizes, pixels). */
const Area = T.Object(
  {
    x: T.Integer({ minimum: 0, maximum: 7680 }),
    z: T.Integer({ minimum: 0, maximum: 2000 }),
    hw: T.Integer({ minimum: 1, maximum: 4000 }),
    hd: T.Integer({ minimum: 1, maximum: 1000 }),
  },
  { additionalProperties: false },
);
const FloorPoint = T.Object(
  { x: T.Integer({ minimum: 0, maximum: 7680 }), z: T.Integer({ minimum: 0, maximum: 2000 }) },
  { additionalProperties: false },
);
const DistrictLook = T.String({ pattern: '^s6-[a-z]+-[0-5]$' });
const BreakableName = T.String({ pattern: '^[a-z][a-z0-9-]*$' });

/** M36c (Stage 6 §16): one member of a composition preset (offset from the pattern's spot). */
const PatternMember = T.Object(
  {
    kit: KitId,
    dx: T.Integer({ minimum: -1200, maximum: 1200 }),
    dz: T.Integer({ minimum: -400, maximum: 400 }),
    minDifficulty: T.Optional(DifficultyId),
    coop: T.Optional(T.Boolean()),
  },
  { additionalProperties: false },
);
/** M36c: a composition preset (Escort Wedge, Split Pressure, …). */
const Pattern = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    members: T.Array(PatternMember, { minItems: 2, maxItems: 6 }),
  },
  { additionalProperties: false },
);

/**
 * M36c (Stage 6 plan decisions 1–9, review 26 checks 6, 8, 9, 10, 12): the room's crew systems.
 * Breakables are named scenery breakables; robot racks and the clamp are `holds`.
 */
const Crew = T.Object(
  {
    /** §16: the active-hostile caps and the reserve rule apply (the Stage 6 director). */
    caps: T.Optional(T.Boolean()),
    /** The surveillance loads (§14.1): where each lies, its fixed drop marker and its path. */
    loads: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^load\\.[a-z0-9-]+$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            drop: FloorPoint,
            path: T.Array(FloorPoint, { minItems: 1, maxItems: 6 }),
            /** Frames of the visible pickup channel. */
            pickup: T.Integer({ minimum: 30, maximum: 600 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** The extraction truck (static scenery; VEH-S6-EXTRACT-STATES). */
    truck: T.Optional(FloorPoint),
    /** The restricted heavy gun (§17.4), placed once with its fixed supply. */
    gun: T.Optional(FloorPoint),
    /** The interior boundary (x): a hero holding the heavy gun is refused and sent to the clamp. */
    boundary: T.Optional(T.Integer({ minimum: 0, maximum: 7680 })),
    /** Tieniu's home in the bay, where he starts and retracts to (§13). */
    tieniu: T.Optional(FloorPoint),
    /** *Clear the Evacuation Line* (§12.1): the three areas in order. */
    areas: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.Union([T.Literal('calibration'), T.Literal('charging'), T.Literal('gate')]),
            zone: Area,
            /** The wave whose hostiles hold it; the area clears once they are gone from it. */
            wave: T.Integer({ minimum: 0, maximum: 8 }),
            /** Frames a hostile may hold the cleared area before the emergency reroute. */
            warn: T.Integer({ minimum: 60, maximum: 1200 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** *Every Helping Hand* (§12.2): the three civilian robots, each released at its rack. */
    robots: T.Optional(
      T.Array(
        T.Object(
          {
            look: T.Union([T.Literal('crawler'), T.Literal('lifter'), T.Literal('carrier')]),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            speed: T.Number({ exclusiveMinimum: 0, maximum: 10 }),
            route: T.Array(FloorPoint, { minItems: 1, maxItems: 6 }),
            /** Frames a hostile may hold its route before it stops safely (lost). */
            stop: T.Integer({ minimum: 60, maximum: 1200 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** Where the history alcove opens (Old Helper's component) once all three are saved. */
    alcove: T.Optional(FloorPoint),
    /** The courier at the Yard (§10.1): where he places the jammer, and how long it takes. */
    courier: T.Optional(
      T.Object(
        {
          x: T.Integer({ minimum: 0, maximum: 7680 }),
          z: T.Integer({ minimum: 0, maximum: 2000 }),
          place: T.Integer({ minimum: 30, maximum: 600 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** The Systems Breacher's targets (§15.6): a shutter or barrier (breakable) or a station. */
    breach: T.Optional(
      T.Array(
        T.Object(
          {
            kind: T.Union([T.Literal('barrier'), T.Literal('station')]),
            /** The barrier's breakable name, or the station's index in the scenery. */
            target: T.Union([BreakableName, T.Integer({ minimum: 0, maximum: 5 })]),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            tell: T.Integer({ minimum: 60, maximum: 1200 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** The Recovery Specialist's two long interactions (frames). */
    recover: T.Optional(T.Integer({ minimum: 60, maximum: 1200 })),
    restart: T.Optional(T.Integer({ minimum: 60, maximum: 1200 })),
  },
  { additionalProperties: false },
);

/** M37b: a candidate id of The Vanishing Survey (vanishingsurvey.yaml). */
const SurveyCaseId = T.String({ pattern: '^(case\\.[a-z-]+|decoy\\.[a-z]+-[0-9]+)$' });
const SurveyCase = T.Object(
  {
    id: SurveyCaseId,
    /** The Depot exercise's untimed reference copy of the item (never the record, §7). */
    reference: T.Optional(T.Boolean()),
    x: T.Integer({ minimum: 0, maximum: 7680 }),
    z: T.Integer({ minimum: 0, maximum: 2000 }),
    drop: FloorPoint,
    exit: T.Optional(T.Integer({ minimum: 0, maximum: 7 })),
    /** M37c: the Case Rigger's faster quick-haul exit (§15.2). */
    haul: T.Optional(T.Integer({ minimum: 0, maximum: 7 })),
  },
  { additionalProperties: false },
);
/**
 * M39b (Stage 7 M39b plan, decisions 1 to 7; review 32 checks 3 to 6): a room's part of the Hidden
 * Ledger record: the records on its floor and their warned erasures, the witness groups with
 * their authored routes, Wenshou's allocation, the property clusters by ledger and the cleanup
 * clusters, and Tomas's handover. Ids name hiddenledger.yaml.
 */
const HlPoint = T.Object(
  { x: T.Integer({ minimum: 0, maximum: 7680 }), z: T.Integer({ minimum: 0, maximum: 2000 }) },
  { additionalProperties: false },
);
const HlCoord = T.Integer({ minimum: 0, maximum: 7680 });
const HlDepth = T.Integer({ minimum: 0, maximum: 2000 });
const HiddenRoom = T.Object(
  {
    preset: T.Optional(
      T.Object(
        {
          ledgers: T.Optional(
            T.Array(
              T.Object(
                {
                  ledger: T.String({ pattern: '^ledger\\.[a-z]+$' }),
                  state: T.Union([
                    T.Literal('identified'),
                    T.Literal('stabilized'),
                    T.Literal('secured'),
                  ]),
                  integrity: T.Optional(T.Integer({ minimum: 0, maximum: 2 })),
                },
                { additionalProperties: false },
              ),
              { maxItems: 3 },
            ),
          ),
          groups: T.Optional(
            T.Array(
              T.Object(
                {
                  group: T.String({ pattern: '^group\\.[a-z]+$' }),
                  actions: T.Integer({ minimum: 0, maximum: 2 }),
                },
                { additionalProperties: false },
              ),
              { maxItems: 4 },
            ),
          ),
          /** M39d: the three records are authenticated already (needs all three secured). */
          authenticated: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
    records: T.Optional(
      T.Array(
        T.Object(
          {
            ledger: T.String({ pattern: '^ledger\\.[a-z]+$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    erasures: T.Optional(
      T.Array(
        T.Object(
          {
            record: T.Integer({ minimum: 0, maximum: 2 }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            tell: T.Integer({ minimum: 120, maximum: 1800 }),
            start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
            cooldown: T.Optional(T.Integer({ minimum: 60, maximum: 3600 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 6 },
      ),
    ),
    groups: T.Optional(
      T.Array(
        T.Object(
          {
            group: T.String({ pattern: '^group\\.[a-z]+$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            control: HlPoint,
            /** Protected, Disrupted (the alternate) and Emergency Extracted (the slower exit). */
            routes: T.Tuple([
              T.Array(HlPoint, { minItems: 1, maxItems: 6 }),
              T.Array(HlPoint, { minItems: 1, maxItems: 6 }),
              T.Array(HlPoint, { minItems: 1, maxItems: 6 }),
            ]),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    wenshou: T.Optional(
      T.Object(
        {
          robot: T.String({ pattern: '^robot\\.stage7\\.[a-z-]+$' }),
          dock: HlPoint,
          station: HlPoint,
          cover: T.Object(
            {
              x: T.Integer({ minimum: 0, maximum: 7680 }),
              z: T.Integer({ minimum: 0, maximum: 2000 }),
              hw: T.Integer({ minimum: 10, maximum: 300 }),
              hd: T.Integer({ minimum: 5, maximum: 100 }),
              h: T.Integer({ minimum: 40, maximum: 400 }),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** Every protected cluster names exactly one property ledger (spec §9 attribution). */
    property: T.Optional(
      T.Array(
        T.Object(
          {
            cluster: T.Integer({ minimum: 0, maximum: 1000 }),
            ledger: T.String({ pattern: '^property\\.[a-z]+$' }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 12 },
      ),
    ),
    /** Cleanup-tagged clusters: they belong to no ledger. */
    cleanup: T.Optional(T.Array(T.Integer({ minimum: 0, maximum: 1000 }), { maxItems: 12 })),
    tomas: T.Optional(
      T.Object(
        {
          x: T.Integer({ minimum: 0, maximum: 7680 }),
          z: T.Integer({ minimum: 0, maximum: 2000 }),
          exit: HlPoint,
        },
        { additionalProperties: false },
      ),
    ),
    // M39c (spec §7.5 to §7.7, §10): Forum security and Kong Rui, the freight lifts, carts and
    // temporary barriers, and the Strategy Index handshake.
    forum: T.Optional(
      T.Object(
        {
          kong: T.Object({ x: HlCoord, z: HlDepth, to: HlPoint }, { additionalProperties: false }),
          guards: T.Array(
            T.Object(
              {
                x: HlCoord,
                z: HlDepth,
                answer: T.Union([
                  T.Literal('withdraw'),
                  T.Literal('surrender'),
                  T.Literal('assist'),
                ]),
                to: HlPoint,
              },
              { additionalProperties: false },
            ),
            { minItems: 1, maxItems: 6 },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    lifts: T.Optional(
      T.Array(
        T.Object(
          {
            x: HlCoord,
            z: HlDepth,
            hw: T.Integer({ minimum: 20, maximum: 200 }),
            hd: T.Integer({ minimum: 5, maximum: 100 }),
            h: T.Integer({ minimum: 40, maximum: 300 }),
            control: HlPoint,
            down: T.Integer({ minimum: 60, maximum: 1800 }),
            up: T.Integer({ minimum: 60, maximum: 1800 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    carts: T.Optional(
      T.Array(
        T.Object(
          {
            track: T.Array(HlPoint, { minItems: 2, maxItems: 6 }),
            redirect: T.Array(HlPoint, { minItems: 2, maxItems: 6 }),
            control: HlPoint,
            speed: T.Number({ minimum: 0.5, maximum: 6 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    barriers: T.Optional(
      T.Array(
        T.Object(
          {
            x: HlCoord,
            z: HlDepth,
            hw: T.Integer({ minimum: 20, maximum: 300 }),
            hd: T.Integer({ minimum: 5, maximum: 100 }),
            h: T.Integer({ minimum: 40, maximum: 300 }),
            owner: T.Union([T.Literal('cleanup'), T.Literal('council')]),
            up: T.Optional(T.Boolean()),
            /**
             * M39e (§7.3): the Exchange openings this barrier stands in (absent: always);
             * `exchangeSetup` of the record carried from the corridor picks one.
             */
            setup: T.Optional(
              T.Array(T.Union([T.Literal('barrier'), T.Literal('reinforced')]), { maxItems: 2 }),
            ),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    index: T.Optional(
      T.Object(
        {
          panel: HlPoint,
          need: T.Integer({ minimum: 30, maximum: 1200 }),
          manual: T.Integer({ minimum: 60, maximum: 2400 }),
          debit: T.Integer({ minimum: 0, maximum: 7200 }),
          corrupt: HlPoint,
          tell: T.Integer({ minimum: 120, maximum: 1800 }),
          start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** M39d (spec §7.9): the three authentication nodes' stands, in node order. */
    nodes: T.Optional(
      T.Object(
        {
          stands: T.Array(HlPoint, { minItems: 3, maxItems: 3 }),
          need: T.Integer({ minimum: 60, maximum: 1800 }),
          tell: T.Integer({ minimum: 120, maximum: 1800 }),
          start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
          retry: T.Optional(T.Integer({ minimum: 60, maximum: 3600 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** M39d (spec §11, §12): Silas's emitters, the purge console, the shutter, the statement. */
    silas: T.Optional(
      T.Object(
        {
          emitters: T.Array(HlPoint, { minItems: 3, maxItems: 3 }),
          console: HlPoint,
          shutter: HlPoint,
          statement: T.Optional(
            T.Object({ x: HlCoord, z: HlDepth, from: HlPoint }, { additionalProperties: false }),
          ),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);
/**
 * M40b (Stage 8 M40b plan; spec §5, §6, §11, §12, §15; review 34 checks 3, 7, 8, 9): a room's part
 * of the Intervention record: the order and the exits of Open the Forum Doors with ordinary Forum
 * security, the cohorts with their authored routes and the warned hostile action sites, the exit
 * indicators and the safe partitions, Wenshou's allocation, the property clusters by ledger and the
 * exempt clusters (tagged Compact equipment), the protected medical, access and emergency assets,
 * and *Care Must Continue*. Ids name intervention.yaml.
 */
const PkPoint = HlPoint;
/** M40e: a leader's warned attempt (its tell and the earliest frame of the first try). */
const PkAttempt = T.Object(
  {
    tell: T.Integer({ minimum: 60, maximum: 1800 }),
    start: T.Integer({ minimum: 0, maximum: 7200 }),
  },
  { additionalProperties: false },
);
const PeaceRoom = T.Object(
  {
    preset: T.Optional(
      T.Object(
        {
          cohorts: T.Optional(
            T.Array(
              T.Object(
                {
                  cohort: T.String({ pattern: '^cohort\\.[a-z]+$' }),
                  /** Indices of the cohort's listed hostile actions completed before the room. */
                  actions: T.Array(T.Integer({ minimum: 0, maximum: 2 }), { maxItems: 2 }),
                },
                { additionalProperties: false },
              ),
              { maxItems: 2 },
            ),
          ),
          /** M40c: archive tokens spent before the room (token ids of intervention.yaml). */
          tokens: T.Optional(
            T.Array(T.String({ pattern: '^archive\\.[a-z-]+$' }), { maxItems: 2 }),
          ),
          /** M40c: Custody Incident Ledger entries made before the room. */
          custody: T.Optional(T.Array(T.String({ pattern: '^[a-z0-9-]+$' }), { maxItems: 3 })),
          /** M40d: route seals completed and Hub Pressure Gates won before the room. */
          seals: T.Optional(
            T.Array(T.String({ pattern: '^seal\\.stage8\\.[a-z0-9-]+$' }), { maxItems: 2 }),
          ),
          gates: T.Optional(T.Array(T.String({ pattern: '^gate\\.[a-z-]+$' }), { maxItems: 3 })),
          /** M40e: leaders in live custody before the room (damon, rhea; in custody order). */
          leaders: T.Optional(T.Array(T.String({ pattern: '^[a-z]+$' }), { maxItems: 2 })),
        },
        { additionalProperties: false },
      ),
    ),
    /** Open the Forum Doors: where a hero authenticates the intervention order. */
    order: T.Optional(PkPoint),
    /** Open the Forum Doors: the two exits a hero releases once the order is authenticated. */
    exits: T.Optional(T.Array(PkPoint, { maxItems: 4 })),
    /** Ordinary Forum security: never bodies; each gives its authored answer on the order. */
    security: T.Optional(
      T.Array(
        T.Object(
          {
            x: HlCoord,
            z: HlDepth,
            answer: T.Union([T.Literal('withdraw'), T.Literal('surrender'), T.Literal('assist')]),
            to: PkPoint,
            /** An assisting guard holds this exit (index into `exits`) open for the Council. */
            exit: T.Optional(T.Integer({ minimum: 0, maximum: 3 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 6 },
      ),
    ),
    cohorts: T.Optional(
      T.Array(
        T.Object(
          {
            cohort: T.String({ pattern: '^cohort\\.[a-z]+$' }),
            x: HlCoord,
            z: HlDepth,
            control: PkPoint,
            /** Secure (primary), Delayed (alternate) and Emergency Assisted (slower extraction). */
            routes: T.Tuple([
              T.Array(PkPoint, { minItems: 1, maxItems: 6 }),
              T.Array(PkPoint, { minItems: 1, maxItems: 6 }),
              T.Array(PkPoint, { minItems: 1, maxItems: 6 }),
            ]),
            /** One site per listed hostile action of the cohort, in the data's order. */
            actions: T.Array(
              T.Object(
                {
                  x: HlCoord,
                  z: HlDepth,
                  tell: T.Integer({ minimum: 120, maximum: 1800 }),
                  start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
                  /** Emergency Re-seal: the restored safe partition it closes again. */
                  partition: T.Optional(T.Integer({ minimum: 0, maximum: 2 })),
                },
                { additionalProperties: false },
              ),
              { minItems: 1, maxItems: 3 },
            ),
            /** The exit indicators a Systems Jammer may disable (tactical pressure only). */
            indicators: T.Optional(T.Array(PkPoint, { maxItems: 2 })),
            /** The safe partitions restored by hand before the routes open. */
            partitions: T.Optional(T.Array(PkPoint, { maxItems: 3 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 2 },
      ),
    ),
    wenshou: T.Optional(
      T.Object(
        {
          robot: T.String({ pattern: '^robot\\.stage8\\.[a-z-]+$' }),
          dock: PkPoint,
          station: PkPoint,
          cover: T.Object(
            {
              x: HlCoord,
              z: HlDepth,
              hw: T.Integer({ minimum: 10, maximum: 300 }),
              hd: T.Integer({ minimum: 5, maximum: 100 }),
              h: T.Integer({ minimum: 40, maximum: 400 }),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** Every protected cluster names exactly one property ledger (spec §12 attribution). */
    property: T.Optional(
      T.Array(
        T.Object(
          {
            cluster: T.Integer({ minimum: 0, maximum: 1000 }),
            ledger: T.String({ pattern: '^property\\.[a-z-]+$' }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 12 },
      ),
    ),
    /** Exempt clusters: tagged Compact equipment (never on a ledger). */
    exempt: T.Optional(T.Array(T.Integer({ minimum: 0, maximum: 1000 }), { maxItems: 12 })),
    /** Medical, access and emergency assets: protected, drawn, never objects or items (§6, §12). */
    assets: T.Optional(
      T.Array(
        T.Object(
          {
            kind: T.Union([T.Literal('medical'), T.Literal('access'), T.Literal('emergency')]),
            x: HlCoord,
            z: HlDepth,
            /** The PROP-S8 picture (`s8-<sheet>-<cell>`). */
            tag: T.String({ pattern: '^s8-[a-z]+-[0-5]$' }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    /** *Care Must Continue*: the wing's door, the decline point, the three care zones, the care
     *  group and its evacuation route, and where the heroes rejoin. */
    care: T.Optional(
      T.Object(
        {
          door: PkPoint,
          skip: PkPoint,
          zones: T.Tuple([PkPoint, PkPoint, PkPoint]),
          group: PkPoint,
          route: T.Array(PkPoint, { minItems: 1, maxItems: 6 }),
          exit: PkPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** M40c Preserve the Physical Record: three archive groups, the Council custody point and
     *  the warned relocation and inventory-corruption actions (each once). */
    archive: T.Optional(
      T.Object(
        {
          groups: T.Tuple([PkPoint, PkPoint, PkPoint]),
          custody: PkPoint,
          actions: T.Array(
            T.Object(
              {
                group: T.Integer({ minimum: 0, maximum: 2 }),
                kind: T.Union([T.Literal('relocate'), T.Literal('corrupt')]),
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
            { minItems: 1, maxItems: 4 },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** M40c Hold the Data Spine: three backup nodes with their manual key switches, the manual
     *  transmission path, the victim and asset index, the warned deletions and the path cut. */
    spine: T.Optional(
      T.Object(
        {
          nodes: T.Tuple([
            T.Object(
              { x: HlCoord, z: HlDepth, fallback: PkPoint },
              { additionalProperties: false },
            ),
            T.Object(
              { x: HlCoord, z: HlDepth, fallback: PkPoint },
              { additionalProperties: false },
            ),
            T.Object(
              { x: HlCoord, z: HlDepth, fallback: PkPoint },
              { additionalProperties: false },
            ),
          ]),
          path: PkPoint,
          index: PkPoint,
          deletions: T.Array(
            T.Object(
              {
                kind: T.Union([T.Literal('backup'), T.Literal('index')]),
                node: T.Optional(T.Integer({ minimum: 0, maximum: 2 })),
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
            { minItems: 1, maxItems: 4 },
          ),
          cut: T.Optional(
            T.Object(
              {
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** M40c *Accounts for Every Victim*: the two vault keys, the decline point, the victim index,
     *  the three folios, the Council custody point and where the heroes rejoin. */
    accounts: T.Optional(
      T.Object(
        {
          keys: T.Tuple([PkPoint, PkPoint]),
          skip: PkPoint,
          index: PkPoint,
          folios: T.Tuple([PkPoint, PkPoint, PkPoint]),
          custody: PkPoint,
          exit: PkPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** M40c Damon's Last Transaction: his place in the suite, its door, the three controls and
     *  his three warned actions (index deletion, asset-key transfer, sealing), and the way out. */
    damon: T.Optional(
      T.Object(
        {
          x: HlCoord,
          z: HlDepth,
          door: PkPoint,
          controls: T.Tuple([PkPoint, PkPoint, PkPoint]),
          actions: T.Tuple([
            T.Object(
              {
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Integer({ minimum: 0, maximum: 7200 }),
              },
              { additionalProperties: false },
            ),
            T.Object(
              {
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Integer({ minimum: 0, maximum: 7200 }),
              },
              { additionalProperties: false },
            ),
            T.Object(
              {
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Integer({ minimum: 0, maximum: 7200 }),
              },
              { additionalProperties: false },
            ),
          ]),
          exit: PkPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** M40c: the review the Lab plays at the room's boundary once it clears. */
    review: T.Optional(T.Union([T.Literal('archive'), T.Literal('leader')])),
    /** M40d Break the Command Line (§8): three finite, readable command platforms (one benefit
     *  each: formation timing, defensive positioning, reserve-route guidance) and the reserve
     *  point the guidance sends reserves to. */
    yard: T.Optional(
      T.Object(
        {
          platforms: T.Array(
            T.Object(
              {
                x: HlCoord,
                z: HlDepth,
                benefit: T.Union([
                  T.Literal('timing'),
                  T.Literal('positioning'),
                  T.Literal('reserve'),
                ]),
                pulses: T.Integer({ minimum: 1, maximum: 6 }),
                tell: T.Integer({ minimum: 60, maximum: 600 }),
                window: T.Integer({ minimum: 60, maximum: 900 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
            { minItems: 3, maxItems: 3 },
          ),
          reserve: PkPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** M40d Open the Transport Route (§8): two warned route seals, the manual override, the Hub
     *  credentials and the fixed convoy's lane. */
    route: T.Optional(
      T.Object(
        {
          seals: T.Tuple([
            T.Object(
              {
                x: HlCoord,
                z: HlDepth,
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
            T.Object(
              {
                x: HlCoord,
                z: HlDepth,
                tell: T.Integer({ minimum: 60, maximum: 1800 }),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
              },
              { additionalProperties: false },
            ),
          ]),
          override: PkPoint,
          credentials: PkPoint,
          convoy: T.Object(
            {
              from: PkPoint,
              to: PkPoint,
              start: T.Integer({ minimum: 0, maximum: 7200 }),
              speed: T.Number({ minimum: 0.5, maximum: 8 }),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** M40d (§9, §10): where the Hub's bounded escort result stands in the room: the vehicle,
     *  its warned lane, finite Guard and ammunition, and the barrier with its marked approach.
     *  Which of them is there (none, neutral cover, an active position, the barrier) is the
     *  record's (`peaceHubOutcome` of the preset's seals and gates). */
    escort: T.Optional(
      T.Object(
        {
          x: HlCoord,
          z: HlDepth,
          lane: T.Object(
            {
              from: HlCoord,
              to: HlCoord,
              z: HlDepth,
              hd: T.Integer({ minimum: 20, maximum: 200 }),
            },
            { additionalProperties: false },
          ),
          guard: T.Integer({ minimum: 1, maximum: 8 }),
          ammo: T.Integer({ minimum: 1, maximum: 8 }),
          tell: T.Integer({ minimum: 45, maximum: 240 }),
          every: T.Integer({ minimum: 120, maximum: 1200 }),
          damage: T.Integer({ minimum: 1, maximum: 80 }),
          barrier: T.Object(
            {
              x: HlCoord,
              z: HlDepth,
              hw: T.Integer({ minimum: 40, maximum: 400 }),
              hd: T.Integer({ minimum: 20, maximum: 200 }),
              approach: PkPoint,
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    /** M40e Secure the Command Floor (§10, Encounter 10): the three command controls and the
     *  noncombatant exits a hero opens; the room also waits for the escort result to be inert. */
    command: T.Optional(
      T.Object(
        {
          controls: T.Tuple([PkPoint, PkPoint, PkPoint]),
          exits: T.Array(PkPoint, { minItems: 1, maxItems: 3 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** M40e End the Withdrawal (§10, Encounter 11): Han at the records station, the two
     *  custody-record cabinets with his two warned destruction attempts, the transport controls
     *  and the protected chamber's door at the end of his fixed transition. */
    withdrawal: T.Optional(
      T.Object(
        {
          han: PkPoint,
          records: T.Tuple([PkPoint, PkPoint]),
          attempts: T.Tuple([PkAttempt, PkAttempt]),
          transport: T.Array(PkPoint, { minItems: 1, maxItems: 2 }),
          chamber: PkPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** M40e Rhea Calder (§10, §14): Han's chamber door (the Council's custody after Rhea's) and
     *  the way out. */
    rhea: T.Optional(
      T.Object({ chamber: PkPoint, exit: PkPoint }, { additionalProperties: false }),
    ),
  },
  { additionalProperties: false },
);
/** M37c: the six market people (§34.5), in the order of NPC-VS-MARKET-STALLS. */
export const VS_PEOPLE = ['vendor', 'tinker', 'customer', 'stall', 'porter', 'traveller'] as const;
/**
 * M37b (Vanishing Survey plan decisions 1, 4, 5 and 9; review 28 readings b and c): a room's
 * survey cases, unrelated containers, carrier exits and the Terminal Recovery Bay.
 */
const SurveyRoom = T.Object(
  {
    link: T.Union([
      T.Literal('depot'),
      T.Literal('yard'),
      T.Literal('market'),
      T.Literal('incline'),
      T.Literal('station'),
    ]),
    cases: T.Array(SurveyCase, { maxItems: 8 }),
    slots: T.Optional(
      T.Array(
        T.Object(
          {
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            drop: FloorPoint,
            exit: T.Optional(T.Integer({ minimum: 0, maximum: 7 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    containers: T.Optional(
      T.Array(
        T.Object(
          {
            kind: T.Union([T.Literal('crate'), T.Literal('tin')]),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    exits: T.Optional(
      T.Array(
        T.Object(
          {
            kind: T.Union([
              T.Literal('advance'),
              T.Literal('relocate'),
              T.Literal('cart'),
              // M37d: on to the next room of the link (a relocation, no advance), and the
              // Station's upper platform and lift cage (§14: an incident, never an exit).
              T.Literal('onward'),
              T.Literal('platform'),
              T.Literal('cage'),
            ]),
            path: T.Array(FloorPoint, { minItems: 1, maxItems: 8 }),
            rough: T.Optional(T.Integer({ minimum: 30, maximum: 600 })),
            to: T.Optional(FloorPoint),
            /** A relocation: the exit a carrier takes the case to from its new slot. */
            then: T.Optional(T.Integer({ minimum: 0, maximum: 7 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    pickup: T.Optional(T.Integer({ minimum: 20, maximum: 600 })),
    bay: T.Optional(FloorPoint),
    preset: T.Optional(
      T.Array(
        T.Object(
          { item: SurveyCaseId, advances: T.Integer({ minimum: 0, maximum: 2 }) },
          { additionalProperties: false },
        ),
        { maxItems: 5 },
      ),
    ),
    // --- M37c (plan decisions 3–7) -----------------------------------------------------------
    /** §15.3, §20: the active caps apply in this room. */
    caps: T.Optional(T.Boolean()),
    /** Tagged obstacles a Hook Runner drags an untagged case across (review 28 check 6). */
    drags: T.Optional(
      T.Array(
        T.Object(
          {
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            reach: T.Integer({ minimum: 40, maximum: 600 }),
            to: FloorPoint,
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** §13: the cable car (a `cart` exit ends at its platform). */
    cart: T.Optional(
      T.Object(
        {
          platform: FloorPoint,
          to: FloorPoint,
          hw: T.Integer({ minimum: 40, maximum: 400 }),
          hd: T.Integer({ minimum: 10, maximum: 200 }),
          speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** §13: the jib crane with its previewed positions and the tagged ring cargo. */
    crane: T.Optional(
      T.Object(
        {
          control: FloorPoint,
          positions: T.Array(FloorPoint, { minItems: 2, maxItems: 4 }),
          radius: T.Integer({ minimum: 40, maximum: 300 }),
          cargo: T.Integer({ minimum: 1, maximum: 3 }),
          damage: T.Integer({ minimum: 0, maximum: 400 }),
        },
        { additionalProperties: false },
      ),
    ),
    /** §10.2: service shutters (solid while closed; they redirect and never trap). */
    shutters: T.Optional(
      T.Array(
        T.Object(
          {
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            hw: T.Integer({ minimum: 10, maximum: 400 }),
            hd: T.Integer({ minimum: 4, maximum: 200 }),
            h: T.Integer({ minimum: 40, maximum: 400 }),
            lever: FloorPoint,
            closed: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** §11: the three market groups on the M25 protected-unit rule and Pan Yue. */
    market: T.Optional(
      T.Object(
        {
          groups: T.Array(
            T.Object(
              {
                group: T.Union([T.Literal('lower'), T.Literal('central'), T.Literal('upper')]),
                zone: Area,
                people: T.Array(
                  T.Object(
                    {
                      who: T.Union(VS_PEOPLE.map((x) => T.Literal(x))),
                      x: T.Integer({ minimum: 0, maximum: 7680 }),
                      z: T.Integer({ minimum: 0, maximum: 2000 }),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 1, maxItems: 2 },
                ),
                route: T.Array(FloorPoint, { minItems: 1, maxItems: 6 }),
              },
              { additionalProperties: false },
            ),
            { minItems: 1, maxItems: 3 },
          ),
          pan: FloorPoint,
        },
        { additionalProperties: false },
      ),
    ),
    /** §17: protected-property clusters by ledger. */
    property: T.Optional(
      T.Array(
        T.Object(
          {
            cluster: T.Integer({ minimum: 0, maximum: 64 }),
            ledger: T.Union([T.Literal('civil-works'), T.Literal('market'), T.Literal('cableway')]),
          },
          { additionalProperties: false },
        ),
        { maxItems: 12 },
      ),
    ),
    /** §18.1: Ivo's room: the protected cradle of the Tablet case. */
    cradle: T.Optional(FloorPoint),
    /** §14.2, §18.3: the emergency lift (the three warned steps and the return point). */
    lift: T.Optional(
      T.Object(
        { gate: FloorPoint, platform: FloorPoint, cage: FloorPoint, back: FloorPoint },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
);

/**
 * M36b (Stage 6 plan decisions 1–11, review 26 checks 4, 5, 7, 11): a room's district systems.
 * Named breakables (`rig`, `jammer`, `cart`) are scenery breakables by `id`.
 */
const District = T.Object(
  {
    /** Bridge corridors (§8.1): each group waits while a hostile stands in its zone. */
    corridors: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            look: T.Union([T.Literal('walkers'), T.Literal('minibus'), T.Literal('van')]),
            zone: Area,
            speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
            route: T.Array(FloorPoint, { minItems: 2, maxItems: 8 }),
            wave: T.Integer({ minimum: 0, maximum: 8 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    /** Warned device channels: each a channel id on one asset's authority list (stage6.yaml). */
    devices: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^s6\\.[a-z]+\\.[a-z-]+$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            look: DistrictLook,
            tether: T.Optional(Area),
            rig: T.Optional(BreakableName),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    jammer: T.Optional(BreakableName),
    current: T.Optional(
      T.Object({ team: T.Integer({ minimum: 0, maximum: 8 }) }, { additionalProperties: false }),
    ),
    cargo: T.Optional(
      T.Array(
        T.Object(
          {
            id: T.String({ pattern: '^cargo\\.[a-z-]+$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            look: DistrictLook,
            zone: Area,
            lane: T.Integer({ minimum: 0, maximum: 1 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 2 },
      ),
    ),
    carts: T.Optional(
      T.Array(
        T.Object(
          {
            cart: BreakableName,
            lane: T.Tuple([
              T.Integer({ minimum: 0, maximum: 7680 }),
              T.Integer({ minimum: 0, maximum: 7680 }),
            ]),
            door: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 3 },
      ),
    ),
    people: T.Optional(
      T.Array(
        T.Object(
          {
            who: T.Union([
              T.Literal('tang'),
              T.Literal('yao'),
              T.Literal('techa'),
              T.Literal('techb'),
            ]),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
            speed: T.Optional(T.Number({ exclusiveMinimum: 0, maximum: 20 })),
            route: T.Optional(T.Array(FloorPoint, { maxItems: 8 })),
            zone: T.Optional(Area),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    food: T.Optional(
      T.Array(
        T.Object(
          {
            weapon: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
            x: T.Integer({ minimum: 0, maximum: 7680 }),
            z: T.Integer({ minimum: 0, maximum: 2000 }),
          },
          { additionalProperties: false },
        ),
        { maxItems: 4 },
      ),
    ),
    /** M36c (Stage 6 plan decisions 1–9): the crew, the retrieval team and the robot bay. */
    crew: T.Optional(Crew),
  },
  { additionalProperties: false },
);

/** M25: an arena's protected units, evidence cases and hostile channels (pixels, frames). */
const ArenaObjectives = T.Object(
  {
    units: T.Optional(
      T.Array(
        T.Object(
          {
            id: ObjId,
            ladder: ObjId,
            x: PxI,
            z: PxI,
            /** Half width and half depth of the protected zone around the unit. */
            zone: T.Tuple([SceneSize, SceneSize]),
            free: HoldFrames,
            cheer: T.Optional(T.Integer({ minimum: 0, maximum: 600 })),
            speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
            /** Waypoints to the shelter (the last one); `wait`: a safe hand-off point. */
            route: T.Array(
              T.Object(
                { x: PxI, z: PxI, wait: T.Optional(T.Boolean()) },
                { additionalProperties: false },
              ),
              { minItems: 1, maxItems: 8 },
            ),
            /** M30: frames other hostile actions against it wait after one completes. */
            grace: T.Optional(T.Integer({ minimum: 0, maximum: 3600 })),
          },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    cases: T.Optional(
      T.Array(
        T.Object(
          {
            id: ObjId,
            outcome: ObjId,
            x: PxI,
            z: PxI,
            collect: HoldFrames,
            seal: HoldFrames,
            recover: HoldFrames,
            /** M30: the unit whose condition this optional case lifts once (a recovery). */
            recovers: T.Optional(ObjId),
            /** M30: optional (one hold, never sealed; the exit does not wait for it). */
            optional: T.Optional(T.Boolean()),
            /**
             * M31 (Stage 4 §7.1): 'collected' starts the case already in the heroes' care
             * (the sealed originals in the convoy, Secure): it is never Missing, a breach
             * Disturbs it and the anchor's seal commits it. Default 'present'.
             */
            start: T.Optional(T.Union([T.Literal('present'), T.Literal('collected')])),
            /**
             * M31b (Stage 4 §7.4): the stage exit waits while the case is Disturbed, so a
             * breach is recovered inside its encounter and committed before the next
             * checkpoint.
             */
            commit: T.Optional(T.Boolean()),
            /**
             * M32b (Stage 5 §7.4): a mandatory evidence anchor. The exit waits until it is
             * sealed (Authenticated), so it can never be missed.
             */
            required: T.Optional(T.Boolean()),
          },
          { additionalProperties: false },
        ),
        { maxItems: 8 },
      ),
    ),
    channels: T.Optional(
      T.Array(
        T.Object(
          {
            /**
             * A unit or case id of this arena (M36b: or a Stage 6 device channel id such as
             * `s6.bridge.lane-cabinet`, or a cargo group such as `cargo.medical-pallet`).
             */
            target: T.String({ pattern: '^[a-z][a-z0-9.-]*$' }),
            /** Label of the visible action (rope, lantern, crate, case…). */
            kind: ObjId,
            x: PxI,
            z: PxI,
            /** Frames of the visible tell; the action completes at its end. */
            tell: T.Integer({ minimum: 30, maximum: 1200 }),
            /** Frames before the channel is first offered to an enemy. */
            start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
            /** Frames after an interruption before it is offered again. */
            cooldown: T.Integer({ minimum: 0, maximum: 3600 }),
            /** Enemy kits that may work it (empty: any enemy). */
            kits: T.Optional(T.Array(KitId, { maxItems: 8 })),
            /**
             * M33a (Reedwater §9.2): the only kits that may commit an escape asset (`target`
             * names an arena asset); required there, and the channel's kits.
             */
            authority: T.Optional(T.Array(KitId, { minItems: 1, maxItems: 8 })),
            /**
             * M34b (Medicine Road §8.5): the road-gang role a channel against the clinic truck
             * (`target: vehicle`) or a marked case (`target: case`) acts for; the Ledger's
             * authority list must name it. In the M34b Lab a dummy kit works it.
             */
            role: T.Optional(ObjId),
          },
          { additionalProperties: false },
        ),
        { maxItems: 12 },
      ),
    ),
  },
  { additionalProperties: false },
);

/** M25: an arena's own 100-point grade (Lab rooms and later missions). */
const ArenaGrade = T.Object(
  {
    categories: T.Array(
      T.Object(
        {
          id: ObjId,
          measure: T.Union([T.Literal('units'), T.Literal('cases')]),
          weight: T.Integer({ minimum: 1, maximum: 100 }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
    ranks: T.Object(
      {
        S: T.Integer({ minimum: 1, maximum: 100 }),
        A: T.Integer({ minimum: 1, maximum: 100 }),
        B: T.Integer({ minimum: 1, maximum: 100 }),
      },
      { additionalProperties: false },
    ),
    caps: T.Optional(
      T.Array(
        T.Object(
          {
            category: ObjId,
            below: T.Integer({ minimum: 1, maximum: 100 }),
            rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
          },
          { additionalProperties: false },
        ),
      ),
    ),
    /** Any unit on `ladder` in `state` (or worse) caps the rank. */
    conditionCaps: T.Optional(
      T.Array(
        T.Object(
          {
            ladder: ObjId,
            state: ObjId,
            rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
          },
          { additionalProperties: false },
        ),
      ),
    ),
    cheat: T.Optional(T.Union([T.Literal('grade'), T.Literal('none')])),
  },
  { additionalProperties: false },
);

/** M25: checks an arena's objectives and grade among themselves (ladders: generate()). */
function objectiveProblems(
  id: string,
  width: number,
  o: Static<typeof ArenaObjectives> | undefined,
  g: Static<typeof ArenaGrade> | undefined,
  named: readonly string[] = [],
): string[] {
  const out: string[] = [];
  const units = o?.units ?? [];
  const cases = o?.cases ?? [];
  const ids = [...units.map((u) => u.id), ...cases.map((c) => c.id)];
  if (new Set(ids).size !== ids.length) out.push(`${id}: unit and case ids repeat`);
  for (const u of units)
    if (u.x > width || u.route.some((p) => p.x > width))
      out.push(`${id}: unit "${u.id}" leaves the arena`);
  for (const c of o?.channels ?? []) {
    if (!ids.includes(c.target) && !named.includes(c.target))
      out.push(`${id}: a channel targets unknown "${c.target}"`);
    // M33a: an escape asset is committed only by its authority.
    if (ASSET_IDS.includes(c.target as never) && !c.authority)
      out.push(`${id}: the channel against asset "${c.target}" needs an authority list`);
    if (c.authority && c.kits) out.push(`${id}: a channel has kits or an authority, not both`);
    if (c.x > width) out.push(`${id}: a channel lies outside the arena`);
  }
  if (g) {
    const w = g.categories.reduce((n, c) => n + c.weight, 0);
    if (w !== 100) out.push(`${id}: grade weights add up to ${w}, not 100`);
    const cats = g.categories.map((c) => c.id);
    if (new Set(cats).size !== cats.length) out.push(`${id}: grade category ids repeat`);
    for (const cap of g.caps ?? [])
      if (!cats.includes(cap.category))
        out.push(`${id}: grade cap names unknown category "${cap.category}"`);
    if (!(g.ranks.S > g.ranks.A && g.ranks.A > g.ranks.B))
      out.push(`${id}: grade ranks must fall from S to A to B`);
    for (const c of g.categories) {
      if (c.measure === 'units' && units.length === 0)
        out.push(`${id}: grade measures units, none`);
      if (c.measure === 'cases' && cases.length === 0)
        out.push(`${id}: grade measures cases, none`);
    }
  }
  return out;
}

/** M33a: the Escape-Network Ledger's assets (Reedwater §9). Indices are encoded. */
const ASSET_IDS = ['relay', 'winch', 'motorbike'] as const;

function convertObjectives(
  o: Static<typeof ArenaObjectives>,
  kits: readonly string[],
  named: readonly string[] = [],
  assets: readonly string[] = [],
  zones: readonly string[] = [],
  devices: readonly string[] = [],
  cargo: readonly string[] = [],
): unknown {
  const units = o.units ?? [];
  const cases = o.cases ?? [];
  return {
    units: units.map((u) => ({
      id: u.id,
      ladder: u.ladder,
      x: u.x,
      z: u.z,
      hw: u.zone[0],
      hd: u.zone[1],
      free: u.free,
      cheer: u.cheer ?? 40,
      speed: u.speed,
      route: u.route.map((p) => ({ x: p.x, z: p.z, wait: p.wait ?? false })),
      grace: u.grace ?? 0,
    })),
    cases: cases.map((c) => ({ ...c })),
    channels: (o.channels ?? []).map((c) => {
      const unit = units.findIndex((u) => u.id === c.target);
      const kase = cases.findIndex((x) => x.id === c.target);
      // M32: a channel against a named breakable (torch saboteurs against structures).
      const breakable = unit < 0 && kase < 0 ? named.indexOf(c.target) : -1;
      // M33a: a channel against an escape asset or a civilian zone.
      const asset = unit < 0 && kase < 0 && breakable < 0 ? assets.indexOf(c.target) : -1;
      const zone = unit < 0 && kase < 0 && breakable < 0 ? zones.indexOf(c.target) : -1;
      // M36b: a channel against a Stage 6 device (its asset) or a cargo group (the breach).
      const device = unit < 0 && kase < 0 ? devices.indexOf(c.target) : -1;
      const group = unit < 0 && kase < 0 ? cargo.indexOf(c.target) : -1;
      // M34b: a channel against the clinic truck or a marked case, for a road-gang role.
      const med =
        unit < 0 && kase < 0 && breakable < 0 && asset < 0 && zone < 0 && device < 0 && group < 0;
      return {
        unit: unit >= 0,
        target: unit >= 0 ? unit : kase,
        ...(breakable >= 0 ? { breakable } : {}),
        ...(asset >= 0 ? { asset: ASSET_IDS.indexOf(c.target as never) } : {}),
        ...(zone >= 0 ? { zone } : {}),
        ...(med && c.target === 'vehicle' ? { vehicle: true } : {}),
        ...(med && c.target === 'case' ? { medcase: true } : {}),
        // M34c: a clearance hold being cleared, or the tagged loose scenery.
        ...(med && c.target === 'obstruction' ? { obstruction: true } : {}),
        ...(med && c.target === 'loose' ? { loose: true } : {}),
        ...(c.role ? { role: c.role } : {}),
        ...(device >= 0 ? { device } : {}),
        ...(group >= 0 ? { cargo: group } : {}),
        kind: c.kind,
        x: c.x,
        z: c.z,
        tell: c.tell,
        start: c.start ?? 0,
        cooldown: c.cooldown,
        kits: (c.authority ?? c.kits ?? []).filter((k) => kits.includes(k)),
      };
    }),
  };
}

function convertArenaGrade(g: Static<typeof ArenaGrade>): unknown {
  return {
    categories: g.categories.map((c) => ({ ...c })),
    ranks: [g.ranks.S, g.ranks.A, g.ranks.B],
    caps: (g.caps ?? []).map((c) => ({ ...c })),
    conditionCaps: (g.conditionCaps ?? []).map((c) => ({ ...c })),
    cheat: g.cheat ?? 'grade',
  };
}

/** M32 Field Protector Support actions (Stage 5 §9.3). Codes are encoded; never renumber. */
const SUPPORT_CODE = {
  'warn-lane': 4,
  'brace-gate': 5,
  'redirect-debris': 6,
  'hand-provision': 7,
} as const;
const SupportKind = T.Union([
  T.Literal('warn-lane'),
  T.Literal('brace-gate'),
  T.Literal('redirect-debris'),
  T.Literal('hand-provision'),
]);

export const ArenaSchema = T.Object(
  {
    /** M36c (Stage 6 §16): composition presets (only in `encounters/stage6.yaml`). */
    patterns: T.Optional(T.Array(Pattern, { maxItems: 12 })),
    arenas: T.Array(
      T.Object(
        {
          id: KitId,
          name: T.String({ minLength: 1 }),
          area: AreaId,
          backdrop: T.Optional(Backdrop),
          width: T.Integer({ minimum: 1920, maximum: 7680 }),
          heroX: T.Optional(T.Integer({ minimum: 0, maximum: 7680 })),
          minDifficulty: T.Optional(DifficultyId),
          /** Stage layout for weapons and scenery (mill: the Lab's mill corner). */
          layout: T.Optional(T.Literal('mill')),
          weaponSpot: T.Optional(Spot),
          devices: T.Optional(Devices),
          surge: T.Optional(Surge),
          /**
           * Guo 2026-12-01: `stage` gives a Lab arena the stage-run food rules (walk over
           * food to eat it when it would help; food picked up with Interact is eaten at once).
           */
          food: T.Optional(T.Literal('stage')),
          // M32b: an arena beat may have no enemies (Stage 5's Ledger Annex).
          waves: T.Array(Waves.items),
          substitutions: T.Optional(Substitutions),
          /** M19: finite reserve for Replace the Line (kit ids). */
          reserve: T.Optional(T.Array(KitId, { maxItems: 4 })),
          /** M24: the arena's own scenery (Lab test scenes and later stages). */
          scenery: T.Optional(Scenery),
          /** M25: protected units, evidence cases and hostile channels. */
          objectives: T.Optional(ArenaObjectives),
          /** M25: the arena's own 100-point grade. */
          grade: T.Optional(ArenaGrade),
          /** M32: the co-op Field Protector's authored support actions (each once). */
          support: T.Optional(T.Array(SupportKind, { minItems: 1, maxItems: 4 })),
          /**
           * M32: the injury event: when the triggered mover `trigger` ends its run (or at the
           * first wave with `start`), the `injured` hero leaves the fight. Solo: control
           * passes to `successor` (hand-over, protected for `protect` frames); co-op: the
           * injured hero's player becomes the supporter.
           */
          injury: T.Optional(
            T.Object(
              {
                trigger: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                injured: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                successor: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                protect: T.Integer({ minimum: 0, maximum: 600 }),
              },
              { additionalProperties: false },
            ),
          ),
          /** M32: story actors (noncombatant kits that walk a route when triggered). */
          actors: T.Optional(
            T.Array(
              T.Object(
                {
                  kit: KitId,
                  x: T.Integer({ minimum: 0, maximum: 7680 }),
                  z: T.Integer({ minimum: 0, maximum: 2000 }),
                  speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
                  /** 'start' (with the first wave) or a triggered mover's device kind. */
                  trigger: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                  route: T.Array(
                    T.Object(
                      {
                        x: T.Integer({ minimum: 0, maximum: 7680 }),
                        z: T.Integer({ minimum: 0, maximum: 2000 }),
                      },
                      { additionalProperties: false },
                    ),
                    { minItems: 1, maxItems: 8 },
                  ),
                },
                { additionalProperties: false },
              ),
              { maxItems: 4 },
            ),
          ),
          /**
           * M33a (Reedwater §9): the Escape-Network Ledger's assets in this room; hostile
           * channels name them as `target` with an `authority` list.
           */
          assets: T.Optional(
            T.Array(
              T.Object(
                {
                  id: T.Union([T.Literal('relay'), T.Literal('winch'), T.Literal('motorbike')]),
                  x: T.Integer({ minimum: 0, maximum: 7680 }),
                  z: T.Integer({ minimum: 0, maximum: 2000 }),
                },
                { additionalProperties: false },
              ),
              { maxItems: 3 },
            ),
          ),
          /**
           * M33a (Reedwater §10, review 19 reading b): civilian zones. Two story actors wait
           * (Occupied), evacuate along `route` (`start` frames after the first wave) to the
           * protected `boundary` (Cleared); `timeout` frames after the start they are snapped
           * there without a disruption.
           */
          zones: T.Optional(
            T.Array(
              T.Object(
                {
                  id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                  kits: T.Tuple([KitId, KitId]),
                  x: T.Integer({ minimum: 0, maximum: 7680 }),
                  z: T.Integer({ minimum: 0, maximum: 2000 }),
                  start: T.Integer({ minimum: 0, maximum: 7200 }),
                  speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
                  route: T.Array(
                    T.Object(
                      {
                        x: T.Integer({ minimum: 0, maximum: 7680 }),
                        z: T.Integer({ minimum: 0, maximum: 2000 }),
                      },
                      { additionalProperties: false },
                    ),
                    { minItems: 1, maxItems: 8 },
                  ),
                  timeout: T.Integer({ minimum: 60, maximum: 7200 }),
                },
                { additionalProperties: false },
              ),
              { maxItems: 3 },
            ),
          ),
          /**
           * M36d (Stage 6 §19.3): the Marshal's room: the perimeter service gate his one
           * extraction attempt runs to.
           */
          marshal: T.Optional(
            T.Object(
              {
                gate: T.Object(
                  {
                    x: T.Integer({ minimum: 0, maximum: 7680 }),
                    z: T.Integer({ minimum: 0, maximum: 2000 }),
                  },
                  { additionalProperties: false },
                ),
              },
              { additionalProperties: false },
            ),
          ),
          /**
           * M38c (The Road Between §5–§7): the room keeps the M38a record (`world.m38`): the
           * traveller groups it has (standing from `x`, `z` or walking behind the caravan
           * truck), the truck's condition it starts at, and crates already scuffed.
           */
          road: T.Optional(
            T.Object(
              {
                travellers: T.Optional(
                  T.Array(T.String({ pattern: '^group\\.[a-z]+(-[a-z]+)*$' }), { maxItems: 4 }),
                ),
                x: T.Optional(T.Integer({ minimum: 0, maximum: 7680 })),
                z: T.Optional(T.Integer({ minimum: 0, maximum: 2000 })),
                truck: T.Optional(T.Integer({ minimum: 0, maximum: 2 })),
                /**
                 * M38d: the truck parked at its last anchor delivers the crates here (default
                 * true: a Lab room); a Chronicle room before the depot sets false.
                 */
                depot: T.Optional(T.Boolean()),
              },
              { additionalProperties: false },
            ),
          ),
          /**
           * M33a (Reedwater §11): the room's custody anchor (where a key target in custody is
           * set if its place becomes invalid) and where the Council officer and medic enter.
           */
          custody: T.Optional(
            T.Object(
              {
                anchor: T.Object(
                  {
                    x: T.Integer({ minimum: 0, maximum: 7680 }),
                    z: T.Integer({ minimum: 0, maximum: 2000 }),
                  },
                  { additionalProperties: false },
                ),
                officer: KitId,
                medic: KitId,
                /**
                 * M38c (The Road Between §7): the medic is this playable hero (Chen Yue's
                 * check): when a player plays them, the medic actor stays away.
                 */
                medicHero: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
              },
              { additionalProperties: false },
            ),
          ),
          /**
           * M34b (Medicine Road §10.2, review 22 check 3, plan decision 1): the clinic truck.
           * It starts parked at the first anchor, drives each leg to the next anchor at the
           * leg's speed (px per frame, no physics) `start` frames after the room starts,
           * waits while a hostile is inside the leg's `zone` (half width, px) and slows, then
           * stops, while every hero is farther behind than `regroup` px. A leg with an
           * `obstruction` (a `clear` hold) waits until it is Reopened. `repairs` are hold
           * targets on its body (x offset from its centre), `hatch` the side hatch where a
           * carried case is set in the rack, `cases` the marked cases racked at the start.
           * `driver` puts Bai Jing in the cab (plan decision 8).
           */
          convoy: T.Optional(
            T.Object(
              {
                anchors: T.Array(
                  T.Object(
                    {
                      x: PxI,
                      z: T.Integer({ minimum: 0, maximum: 2000 }),
                      secure: T.Optional(T.Boolean()),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 1, maxItems: 8 },
                ),
                legs: T.Optional(
                  T.Array(
                    T.Object(
                      {
                        speed: T.Number({ exclusiveMinimum: 0, maximum: 20 }),
                        regroup: T.Integer({ minimum: 100, maximum: 4000 }),
                        zone: T.Integer({ minimum: 0, maximum: 2000 }),
                        obstruction: T.Optional(T.String({ pattern: '^[a-z][a-z0-9-]*$' })),
                      },
                      { additionalProperties: false },
                    ),
                    { maxItems: 7 },
                  ),
                ),
                start: T.Optional(T.Integer({ minimum: 0, maximum: 7200 })),
                repairs: T.Optional(
                  T.Array(
                    T.Object(
                      {
                        id: T.Union([T.Literal('wheel'), T.Literal('frame')]),
                        dx: T.Integer({ minimum: -600, maximum: 600 }),
                        need: T.Integer({ minimum: 30, maximum: 1200 }),
                      },
                      { additionalProperties: false },
                    ),
                    { maxItems: 2 },
                  ),
                ),
                hatch: T.Optional(T.Integer({ minimum: -600, maximum: 600 })),
                cases: T.Optional(
                  T.Array(
                    T.String({ pattern: '^(case\\.[a-z]+-[12]|crate\\.(seed-[1-4]|cracked))$' }),
                    { maxItems: 6 },
                  ),
                ),
                driver: T.Optional(T.Boolean()),
                /**
                 * M38c (The Road Between §5, M38c plan): the caravan truck. Its condition and
                 * the seed crates (`crate.*` in `cases`) live in the M38a record (`applyRb`),
                 * not the Four-Part Ledger; a repair opens only once the truck is Damaged.
                 */
                road: T.Optional(T.Boolean()),
              },
              { additionalProperties: false },
            ),
          ),
          /**
           * M34b (§8.4, §17, plan decision 5): hero hold targets other than the truck's
           * repairs: `clear` (an obstruction, with its fixed `fallback` fitting), `lights`
           * (the tunnel panel), `beacon` (in `segments`), `deliver` (the parcel at a locker).
           */
          holds: T.Optional(
            T.Array(
              T.Object(
                {
                  kind: T.Union([
                    T.Literal('clear'),
                    T.Literal('lights'),
                    T.Literal('beacon'),
                    T.Literal('deliver'),
                    // M36b (Stage 6 §10.2): the *Keep the Current* steps and their skip.
                    T.Literal('switch'),
                    T.Literal('lever'),
                    T.Literal('isolate'),
                    // M36c (§14.1, §17.4): the heavy gun's disposal clamp (a confirmed hold);
                    // (§12.2) a robot's release at its rack (`id`: the robot's look).
                    T.Literal('clamp'),
                    T.Literal('release'),
                  ]),
                  id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                  x: PxI,
                  z: T.Integer({ minimum: 0, maximum: 2000 }),
                  need: T.Integer({ minimum: 30, maximum: 1200 }),
                  segments: T.Optional(T.Integer({ minimum: 1, maximum: 6 })),
                  /** M36b: the *Keep the Current* step it is (1–3). */
                  step: T.Optional(T.Integer({ minimum: 1, maximum: 3 })),
                  fallback: T.Optional(
                    T.Object(
                      {
                        x: PxI,
                        z: T.Integer({ minimum: 0, maximum: 2000 }),
                        need: T.Integer({ minimum: 30, maximum: 1200 }),
                      },
                      { additionalProperties: false },
                    ),
                  ),
                },
                { additionalProperties: false },
              ),
              { maxItems: 8 },
            ),
          ),
          /** M34b (§8.2): where a case whose carrier left the room is found (Scuffed). */
          recovery: T.Optional(
            T.Object(
              { x: PxI, z: T.Integer({ minimum: 0, maximum: 2000 }) },
              { additionalProperties: false },
            ),
          ),
          /**
           * M34c: story figures that are never a body (no Health, never a target): Fang
           * Guangming at the beacon hold, the clinic staff at the door (stand only), and
           * riderless gang bikes as scenery (VEH-MR-BIKES cell).
           */
          cast: T.Optional(
            T.Object(
              {
                fang: T.Optional(
                  T.Object(
                    { x: PxI, z: T.Integer({ minimum: 0, maximum: 2000 }) },
                    { additionalProperties: false },
                  ),
                ),
                staff: T.Optional(
                  T.Object(
                    { x: PxI, z: T.Integer({ minimum: 0, maximum: 2000 }) },
                    { additionalProperties: false },
                  ),
                ),
                bikes: T.Optional(
                  T.Array(
                    T.Object(
                      {
                        x: PxI,
                        z: T.Integer({ minimum: 0, maximum: 2000 }),
                        cell: T.Integer({ minimum: 0, maximum: 4 }),
                      },
                      { additionalProperties: false },
                    ),
                    { minItems: 1, maxItems: 6 },
                  ),
                ),
              },
              { additionalProperties: false },
            ),
          ),
          /** M36b (Stage 6 plan decisions 1–11): the room's district systems. */
          district: T.Optional(District),
          /** M37b (Vanishing Survey plan decisions 1, 4 and 5): survey cases and exits. */
          survey: T.Optional(SurveyRoom),
          /** M39b (Stage 7 M39b plan): the room's part of the Hidden Ledger record. */
          hidden: T.Optional(HiddenRoom),
          /** M40b (Stage 8 M40b plan): the room's part of the Intervention record. */
          peace: T.Optional(PeaceRoom),
        },
        { additionalProperties: false },
      ),
      // M36c: encounters/stage6.yaml holds only the patterns until M36e adds its encounters.
      { minItems: 0 },
    ),
  },
  { additionalProperties: false },
);

const Percent = T.Integer({ minimum: 1, maximum: 100 });
const Pickup = T.Object(
  {
    x: T.Integer({ minimum: 0, maximum: 7680 }),
    z: T.Integer({ minimum: 0, maximum: 2000 }),
    heal: T.Integer({ minimum: 1, maximum: 1000 }),
    /** Cell of the food sheet (PROP-FOOD) drawn for it. */
    look: T.Integer({ minimum: 0, maximum: 5 }),
  },
  { additionalProperties: false },
);
const BeatX = T.Integer({ minimum: 0, maximum: 7680 });
const BeatZ = T.Integer({ minimum: 0, maximum: 2000 });
const Place = T.Object({ x: BeatX, z: BeatZ }, { additionalProperties: false });
const Story = T.Object(
  { x: BeatX, z: BeatZ, text: T.String({ minLength: 1 }) },
  { additionalProperties: false },
);
const WorkerYaml = T.Object(
  { x: BeatX, z: BeatZ, look: T.Union([T.Literal('a'), T.Literal('b')]) },
  { additionalProperties: false },
);
/** A stage definition (M9): beats, camera locks, checkpoints, rescues, clues, evidence. */
const ChannelRef = T.String({ pattern: '^[a-z0-9][a-z0-9.-]*$' });

/**
 * M36a (Stage 6 plan decisions 1–3; review 26 checks 3 and 14): the five graded assets, each
 * with the channels that alone may downgrade it (its authority list) and its M25 ladder; the
 * two optional results; the two cargo groups, the three surveillance loads, the three
 * Pressure Gates and the three robot stations (encoded in this order); and the score's parts.
 */
const Stage6LedgerSchema = T.Object(
  {
    ladder: ObjId,
    assets: T.Array(
      T.Object(
        { id: ChannelRef, authority: T.Array(ChannelRef, { minItems: 1, maxItems: 6 }) },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 8 },
    ),
    /** Infrastructure points per asset by condition (Protected, Functional, Emergency Bypass). */
    points: T.Array(T.Integer({ minimum: 0, maximum: 30 }), { minItems: 3, maxItems: 3 }),
    optional: T.Array(
      T.Object(
        { id: ObjId, values: T.Array(ObjId, { minItems: 2, maxItems: 2 }) },
        { additionalProperties: false },
      ),
      { maxItems: 4 },
    ),
    cargo: T.Array(ChannelRef, { maxItems: 4 }),
    loads: T.Array(ChannelRef, { maxItems: 6 }),
    gates: T.Array(ChannelRef, { maxItems: 6 }),
    stations: T.Array(ChannelRef, { maxItems: 6 }),
    /** Who may write each record change (role ids, `hero`, `canon`). */
    writers: T.Record(T.String({ pattern: '^[a-z][a-z-]*$' }), T.Array(KitId, { maxItems: 8 })),
    /** Emergency Response: the share of the category that load interception carries. */
    loadPart: Percent,
    /** A load's share when it was recovered after combat (a loading incident). */
    loadIncident: Percent,
    /** Tactical Discipline: the share of the category that the cargo groups carry. */
    cargoPart: Percent,
    /** Shown score points per grade point, and per completed branch (never in the rank). */
    pointScale: T.Integer({ minimum: 1, maximum: 10000 }),
    branchPoints: T.Integer({ minimum: 0, maximum: 100000 }),
  },
  { additionalProperties: false },
);

export const StageSchema = T.Object(
  {
    id: KitId,
    name: T.String({ minLength: 1 }),
    continues: T.Object(
      {
        easy: T.Integer({ minimum: 0, maximum: 9 }),
        medium: T.Integer({ minimum: 0, maximum: 9 }),
        hard: T.Integer({ minimum: 0, maximum: 9 }),
        extreme: T.Integer({ minimum: 0, maximum: 9 }),
        ultimate: T.Integer({ minimum: 0, maximum: 9 }),
      },
      { additionalProperties: false },
    ),
    rules: T.Object(
      {
        reviveFrames: Frame1,
        revivePercent: Percent,
        rejoinPercent: Percent,
        continuePercent: Percent,
        reachX: T.Integer({ minimum: 1, maximum: 600 }),
        reachZ: T.Integer({ minimum: 1, maximum: 300 }),
        workerFrames: Frame1,
        clueFrames: Frame1,
        evidenceFrames: Frame1,
        pickupReachX: T.Integer({ minimum: 1, maximum: 300 }),
        pickupReachZ: T.Integer({ minimum: 1, maximum: 300 }),
        defeatHold: Frame1,
        transition: Frame1,
        exitMargin: T.Integer({ minimum: 0, maximum: 1000 }),
      },
      { additionalProperties: false },
    ),
    // A locked hero roster (only these heroes may play the stage) and guest heroes who
    // join the roster for this stage only. Both are optional; Stage 1 declares neither.
    roster: T.Optional(T.Array(KitId, { minItems: 1, maxItems: 8 })),
    guests: T.Optional(T.Array(KitId, { maxItems: 4 })),
    timePar: T.Tuple([
      T.Integer({ minimum: 1 }),
      T.Integer({ minimum: 1 }),
      T.Integer({ minimum: 1 }),
    ]),
    grade: T.Object(
      {
        categories: T.Array(
          T.Object(
            {
              id: KitId,
              measure: T.Union([
                T.Literal('workers'),
                T.Literal('clues'),
                T.Literal('continues'),
                T.Literal('time'),
                T.Literal('preservation'),
                T.Literal('response'),
                // M28 (Stage 3 §22.2): rescue condition, research record, Garran's capture
                // and counterplay, combat quality and completed branches.
                T.Literal('rescues'),
                T.Literal('record'),
                T.Literal('capture'),
                T.Literal('combat'),
                T.Literal('branches'),
                // M30 (Storm §17): route and relief protection, active-time efficiency.
                T.Literal('route'),
                T.Literal('efficiency'),
                // M31b (Stage 4 §15): evidence and chain of custody, protected people,
                // combat and nonlethal control.
                T.Literal('custody'),
                T.Literal('people'),
                T.Literal('control'),
                // M32b (Stage 5 §15.1): reserve stewardship, infrastructure discipline,
                // transport control and boss discipline.
                T.Literal('reserve'),
                T.Literal('collateral'),
                T.Literal('transport'),
                T.Literal('boss'),
                // M33b (Reedwater §20): live apprehension and escape-network control,
                // civilian safety and collateral restraint, combat and restraint mastery,
                // resource and active-time efficiency.
                T.Literal('apprehension'),
                T.Literal('civilian'),
                T.Literal('mastery'),
                T.Literal('resources'),
                // M34d (Medicine Road §18): Medical Delivery Integrity, Protection and
                // Collateral, Combat and Nonlethal Mastery, Efficiency (escort time).
                T.Literal('delivery'),
                T.Literal('protection'),
                T.Literal('nonlethal'),
                T.Literal('escort'),
                // M36a (Stage 6 §23, §35.6): Infrastructure Protection, Emergency Response,
                // Tactical Discipline and Hero and Team Resilience (Combat Mastery is `combat`).
                T.Literal('infrastructure'),
                T.Literal('emergency'),
                T.Literal('discipline'),
                T.Literal('resilience'),
                // M37d (The Vanishing Survey §22): Survey Item Integrity, Custody and Recovery
                // Efficiency and Civilian and Property Care (Mastery and Efficiency as above).
                T.Literal('integrity'),
                T.Literal('recovery'),
                T.Literal('care'),
                // M38d (The Road Between §10): the Wayfarer Escort Grade's Caravan, Travellers
                // and Conduct (Efficiency as above).
                T.Literal('caravan'),
                T.Literal('travellers'),
                T.Literal('conduct'),
                // M39a (Stage 7 §16, §25.7): Evidence Preservation and Authentication, Witness
                // and Civilian Protection, Property and Operational Discipline (Combat and
                // Efficiency as above). M39e measures them on the Hidden Ledger record.
                T.Literal('evidence'),
                T.Literal('witnesses'),
                T.Literal('property'),
                // M40a (Stage 8 §18, §27.7): Archive Preservation and Restitution (Civilian,
                // Apprehension, Combat, Property and Efficiency as above). M40f measures them on
                // the Intervention record.
                T.Literal('archive'),
              ]),
              weight: T.Integer({ minimum: 1, maximum: 100 }),
              allowance: T.Optional(T.Integer({ minimum: 1, maximum: 9 })),
            },
            { additionalProperties: false },
          ),
          { minItems: 1, maxItems: 8 },
        ),
        // M36a (Stage 6 §23, review 26 check 14): an optional fourth threshold C; below it D.
        ranks: T.Object(
          { S: Percent, A: Percent, B: Percent, C: T.Optional(Percent) },
          { additionalProperties: false },
        ),
        caps: T.Optional(
          T.Array(
            T.Object(
              {
                category: KitId,
                below: Percent,
                rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
              },
              { additionalProperties: false },
            ),
          ),
        ),
        /** M25: 'none' gives a Cheat-Assisted run no grade (Stage 3 §22.2); default 'grade'. */
        cheat: T.Optional(T.Union([T.Literal('grade'), T.Literal('none')])),
        /** M28: a rescued person in this ladder state (or worse) caps the rank. */
        conditionCaps: T.Optional(
          T.Array(
            T.Object(
              {
                ladder: ObjId,
                state: ObjId,
                rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
              },
              { additionalProperties: false },
            ),
          ),
        ),
        /**
         * M31b (Stage 4 §15): chain-of-custody caps. `breach-and-disruption`: a breach and a
         * disruption in one run; `second-breach`: two breaches; `protected-damage`: two or
         * more protected groups disrupted.
         */
        custodyCaps: T.Optional(
          T.Array(
            T.Object(
              {
                id: T.Union([
                  T.Literal('breach-and-disruption'),
                  T.Literal('second-breach'),
                  T.Literal('protected-damage'),
                ]),
                rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
              },
              { additionalProperties: false },
            ),
          ),
        ),
        /**
         * M33b (Reedwater §20.2): caps on the run's Ledger, zone and collateral facts. Each
         * is order-independent and names its own cause: the fact at least `min` (or at most
         * `max`) caps the rank at `rank`.
         */
        ledgerCaps: T.Optional(
          T.Array(
            T.Object(
              {
                id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                fact: T.Union([
                  T.Literal('used'),
                  T.Literal('disabled'),
                  T.Literal('disrupted'),
                  T.Literal('undisrupted'),
                  T.Literal('collateral'),
                ]),
                min: T.Optional(T.Integer({ minimum: 0, maximum: 9 })),
                max: T.Optional(T.Integer({ minimum: 0, maximum: 9 })),
                rank: T.Union([T.Literal('A'), T.Literal('B'), T.Literal('C')]),
              },
              { additionalProperties: false },
            ),
          ),
        ),
      },
      { additionalProperties: false },
    ),
    score: T.Object(
      {
        surrendered: T.Integer({ minimum: 0, maximum: 100000 }),
        defeated: T.Integer({ minimum: 0, maximum: 100000 }),
        fled: T.Integer({ minimum: 0, maximum: 100000 }),
        worker: T.Integer({ minimum: 0, maximum: 100000 }),
        clue: T.Integer({ minimum: 0, maximum: 100000 }),
        evidence: T.Integer({ minimum: 0, maximum: 100000 }),
        comboHit: T.Integer({ minimum: 0, maximum: 100000 }),
        timeBonus: T.Integer({ minimum: 0, maximum: 1000 }),
        continuePenalty: T.Integer({ minimum: 0, maximum: 100000 }),
        // M20: a completed branch, Marek's capture routes, points per Preservation percent.
        branch: T.Optional(T.Integer({ minimum: 0, maximum: 100000 })),
        resolve: T.Optional(T.Integer({ minimum: 0, maximum: 100000 })),
        forced: T.Optional(T.Integer({ minimum: 0, maximum: 100000 })),
        preservation: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
        difficulty: T.Tuple([
          T.Integer({ minimum: 1, maximum: 1000 }),
          T.Integer({ minimum: 1, maximum: 1000 }),
          T.Integer({ minimum: 1, maximum: 1000 }),
          T.Integer({ minimum: 1, maximum: 1000 }),
          T.Integer({ minimum: 1, maximum: 1000 }),
        ]),
      },
      { additionalProperties: false },
    ),
    beats: T.Array(
      T.Object(
        {
          id: KitId,
          name: T.String({ minLength: 1 }),
          area: AreaId,
          backdrop: T.Optional(Backdrop),
          width: T.Integer({ minimum: 1920, maximum: 7680 }),
          heroX: T.Optional(T.Integer({ minimum: 0, maximum: 7680 })),
          layout: T.Optional(T.Literal('mill')),
          checkpoint: T.Optional(T.Boolean()),
          objective: T.String({ minLength: 1 }),
          // Branches: the beats that may follow (default: the next beat in the file). With
          // two, the heroes choose by the lane they leave on: the upper half of the floor
          // takes the first, the lower half the second.
          next: T.Optional(T.Array(KitId, { minItems: 1, maxItems: 2 })),
          locks: T.Optional(
            T.Array(
              T.Object(
                {
                  at: T.Integer({ minimum: 0, maximum: 7680 }),
                  view: T.Integer({ minimum: 0, maximum: 7680 }),
                  weaponSpot: T.Optional(Spot),
                  devices: T.Optional(Devices),
                  surge: T.Optional(Surge),
                  waves: Waves,
                  substitutions: T.Optional(Substitutions),
                },
                { additionalProperties: false },
              ),
            ),
          ),
          pickups: T.Optional(T.Array(Pickup)),
          workers: T.Optional(T.Array(WorkerYaml, { maxItems: 4 })),
          pen: T.Optional(Place),
          cache: T.Optional(
            T.Object(
              {
                x: T.Integer({ minimum: 0, maximum: 7680 }),
                z: T.Integer({ minimum: 0, maximum: 2000 }),
                pickups: T.Array(Pickup, { minItems: 1 }),
              },
              { additionalProperties: false },
            ),
          ),
          clue: T.Optional(Story),
          evidence: T.Optional(Story),
          // M20 beat kinds: a mounted pursuit (corridor id) or a greenhouse room (room id),
          // the route segment, and an optional branch's goal and artifact.
          corridor: T.Optional(KitId),
          room: T.Optional(KitId),
          // M28: an arena beat (an arena id): its waves are the beat's one encounter, with
          // the arena's scenery, weapons, food, devices and M25 objectives.
          arena: T.Optional(KitId),
          // M28: a story moment shown when the beat starts (and its flag in the run record).
          story: T.Optional(KitId),
          // M28: a story moment shown when the beat's encounter is cleared.
          storyClear: T.Optional(KitId),
          // M31b: a story moment shown when a Resolve-limited rival of the beat withdraws.
          withdraw: T.Optional(KitId),
          segment: T.Optional(T.Integer({ minimum: 1, maximum: 9 })),
          branch: T.Optional(
            T.Object(
              {
                id: KitId,
                name: T.String({ minLength: 1 }),
                artifact: KitId,
                artifactName: T.String({ minLength: 1 }),
                workers: T.Optional(T.Boolean()),
                clue: T.Optional(T.Boolean()),
                // M28: every protected unit of the beat's arena must be safe.
                units: T.Optional(T.Boolean()),
                assets: T.Optional(T.Array(KitId, { maxItems: 4 })),
                keep: T.Optional(T.Union([T.Literal('damaged'), T.Literal('critical')])),
                // M32b (Stage 5 §14): every case of the beat's arena sealed, and these
                // named arena structures never Broken.
                cases: T.Optional(T.Boolean()),
                holds: T.Optional(T.Array(KitId, { maxItems: 4 })),
              },
              { additionalProperties: false },
            ),
          ),
        },
        { additionalProperties: false },
      ),
      // M36a: a `planned` stage file may have no beats yet (checked in loadStage).
      { minItems: 0 },
    ),
    // M20: the layered epilogue's cards (ids; `by` picks the variants from the run).
    epilogue: T.Optional(
      T.Array(
        T.Object(
          {
            id: KitId,
            by: T.Optional(
              T.Union([
                T.Literal('capture'),
                T.Literal('categories'),
                T.Literal('branches'),
                T.Literal('preservation'),
                // M28: one card per rescued person by condition; the research record.
                T.Literal('rescues'),
                T.Literal('record'),
                // M31b: the originals' outcome, each protected group by condition, the
                // convoy recorder.
                T.Literal('custody'),
                T.Literal('people'),
                T.Literal('recorder'),
                // M32b (Stage 5): the reserve's band and the perimeter's state.
                T.Literal('reserve'),
                T.Literal('perimeter'),
              ]),
            ),
          },
          { additionalProperties: false },
        ),
        { maxItems: 20 },
      ),
    ),
    /**
     * M32b (Stage 5 §14.3, §15.1): leaderboard bonus points per completed branch, shown
     * beside the grade and kept in the Run Archive, never in the rank. Default 0.
     */
    branchBonus: T.Optional(T.Integer({ minimum: 0, maximum: 50 })),
    /**
     * M36a (Stage 6 plan decision 11): a stage file that is in the build but cannot launch yet
     * (`planned`: the frame of a stage whose beats come in a later milestone). Default
     * available.
     */
    status: T.Optional(T.Union([T.Literal('available'), T.Literal('planned')])),
    /** M36a (Stage 6 §7, §11.2, §13, §14.1, §9, §23): the infrastructure ledger's data. */
    ledger: T.Optional(Stage6LedgerSchema),
    /** M32b (Stage 5 §18.4): cheat codes that show "Not Applicable in This Stage". */
    notApplicable: T.Optional(T.Array(T.String({ pattern: '^[A-Z]+$' }), { maxItems: 12 })),
  },
  { additionalProperties: false },
);

function validate<S extends Parameters<typeof Value.Errors>[0]>(
  schema: S,
  source: string,
  file: string,
): unknown {
  const raw: unknown = parse(source);
  const errors = [...Value.Errors(schema, raw)].map(
    (e) => `${file}: ${e.path || '/'} ${e.message}`,
  );
  if (errors.length > 0) throw new HeroDataError(errors.slice(0, 10).join('\n'));
  return raw;
}

/** Validates difficulty.yaml and converts it (order easy … ultimate). */
export function loadDifficulties(source: string, file = 'difficulty.yaml'): unknown[] {
  const d = validate(DifficultySchema, source, file) as Static<typeof DifficultySchema>;
  const ids = d.difficulties.map((x) => x.id);
  if (ids.join() !== DIFFICULTY_ORDER.join())
    throw new HeroDataError(
      `${file}: difficulties must be ${DIFFICULTY_ORDER.join(', ')} in order`,
    );
  return d.difficulties.map((x) => ({
    ...x,
    budget: [...x.budget],
    attackers: [...x.attackers],
    projectiles: [...x.projectiles],
  }));
}

/** Validates arenas.yaml against the enemy kit ids and converts it to pixel data. */
export function loadArenas(
  source: string,
  kits: readonly string[],
  file = 'arenas.yaml',
  weapons: readonly string[] = [],
): unknown[] {
  const d = validate(ArenaSchema, source, file) as Static<typeof ArenaSchema>;
  return convertArenas(d.arenas, kits, file, false, weapons);
}

type ArenaYaml = Static<typeof ArenaSchema>['arenas'][number];

/** M36c: the composition presets of `encounters/stage6.yaml` by id (read before any arena). */
const PATTERNS = new Map<string, Static<typeof Pattern>>();

/** M36c: replaces the known composition presets (generate() reads them first; tests too). */
export function setPatterns(list: readonly Static<typeof Pattern>[]): void {
  PATTERNS.clear();
  for (const p of list) PATTERNS.set(p.id, p);
}

/** M36c: a wave's pattern as enemy entries (offsets from the pattern's spot). */
function patternMembers(p: { id: string; x: number; z: number } | undefined) {
  const def = p ? PATTERNS.get(p.id) : undefined;
  if (!p || !def) return [];
  return def.members.map((m) => ({
    kit: m.kit,
    x: Math.max(0, p.x + m.dx),
    z: Math.max(0, p.z + m.dz),
    ...(m.minDifficulty ? { minDifficulty: m.minDifficulty } : {}),
    ...(m.coop ? { coop: true } : {}),
  }));
}

/** M37c: the salvage ring's formations of vanishingsurvey.yaml by id (read once). */
type VsFormation = {
  id: string;
  members: { kit: string; dx: number; z: number; coop?: boolean; min?: string }[];
  specialists?: { from: string; to: string; minDifficulty: string }[];
};
let VS_FORMATIONS: Map<string, VsFormation> | null = null;
function vsFormations(): Map<string, VsFormation> {
  if (!VS_FORMATIONS) {
    const d = parse(readFileSync(SURVEY_FILE, 'utf8')) as { ring?: { formations: VsFormation[] } };
    VS_FORMATIONS = new Map((d.ring?.formations ?? []).map((f) => [f.id, f]));
  }
  return VS_FORMATIONS;
}

/** M37c: a wave's formation as enemy entries (offsets from its anchor). */
function formationMembers(p: { id: string; x: number } | undefined) {
  const def = p ? (vsFormations().get(p.id) ?? pkFormations().get(p.id)) : undefined;
  if (!p || !def) return [];
  return def.members.map((m) => ({
    kit: m.kit,
    x: Math.max(0, p.x + m.dx),
    z: m.z,
    ...(m.coop ? { coop: true } : {}),
    ...(m.min ? { minDifficulty: m.min } : {}),
  }));
}

/** M40d: the Compact force's formation families of intervention.yaml by id (read once). */
let PK_FORMATIONS: Map<string, VsFormation> | null = null;
function pkFormations(): Map<string, VsFormation> {
  if (!PK_FORMATIONS) {
    const d = parse(readFileSync(INTERVENTION_FILE, 'utf8')) as {
      compact?: { formations: VsFormation[] };
    };
    PK_FORMATIONS = new Map((d.compact?.formations ?? []).map((f) => [f.id, f]));
  }
  return PK_FORMATIONS;
}

/**
 * M37c: the specialists of a room's formations as substitutions. The encounter counts every
 * replacement of one kit together, so the n-th specialist taking that kit's slot has count n
 * (at Extreme the first brawler becomes the Rigger; on Ultimate the next one the Forger).
 */
function formationSubstitutions(a: ArenaYaml) {
  const out: { from: string; to: string; minDifficulty: string; count: number }[] = [];
  for (const w of a.waves) {
    const def = w.formation ? vsFormations().get(w.formation.id) : undefined;
    for (const sp of def?.specialists ?? []) {
      const n = out.filter((x) => x.from === sp.from).length + 1;
      out.push({ from: sp.from, to: sp.to, minDifficulty: sp.minDifficulty, count: n });
    }
  }
  return out;
}

/** Checks arena entries against the enemy kit ids and converts them to pixel data. */
function convertArenas(
  arenas: readonly ArenaYaml[],
  kits: readonly string[],
  file: string,
  stage: boolean,
  weapons: readonly string[] = [],
): unknown[] {
  const d = { arenas };
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const a of d.arenas) {
    if (seen.has(a.id)) problems.push(`duplicate arena "${a.id}"`);
    seen.add(a.id);
    if (a.scenery && a.layout) problems.push(`${a.id}: an arena has a layout or scenery, not both`);
    const sc = a.scenery;
    if (sc && weapons.length > 0) {
      for (const i of sc.items ?? [])
        if (!weapons.includes(i.weapon)) problems.push(`${a.id}: unknown weapon "${i.weapon}"`);
      for (const b of sc.breakables ?? [])
        if (b.fragment && !weapons.includes(b.fragment))
          problems.push(`${a.id}: unknown fragment "${b.fragment}"`);
    }
    for (const b of sc?.breakables ?? [])
      if (!(b.thresholds[0] < b.thresholds[1] && b.thresholds[1] < b.thresholds[2]))
        problems.push(`${a.id}: breakable thresholds must rise`);
    for (const pl of sc?.platforms ?? [])
      if (pl.x0 >= pl.x1 || pl.x1 > a.width)
        problems.push(`${a.id}: a platform travels from x0 to a larger x1 inside the arena`);
    for (const m of sc?.movers ?? [])
      if (m.from[0] > a.width || m.to[0] > a.width)
        problems.push(`${a.id}: a mover leaves the arena`);
    for (const st of sc?.stations ?? [])
      if ((st.kind === 'cover') !== Boolean(st.cover))
        problems.push(`${a.id}: a cover station (and only one) has a cover`);
    const named = (sc?.breakables ?? []).map((b) => b.id ?? '');
    // M33a: channels may also target the room's assets and civilian zones.
    const assetIds = (a.assets ?? []).map((x) => x.id as string);
    const zoneIds = (a.zones ?? []).map((z) => z.id);
    // M34b: and, with a clinic truck, the truck itself and its marked cases.
    // M34c: a room's clearance hold (`obstruction`) and its tagged loose scenery (`loose`).
    const medIds = [
      ...(a.convoy ? ['vehicle', 'case'] : []),
      ...((a.holds ?? []).some((h) => h.kind === 'clear') ? ['obstruction'] : []),
      ...(a.convoy || a.holds ? ['loose'] : []),
    ];
    problems.push(
      ...objectiveProblems(a.id, a.width, a.objectives, a.grade, [
        ...named,
        ...assetIds,
        ...zoneIds,
        ...medIds,
        // M36b: the room's Stage 6 devices and cargo groups.
        ...(a.district?.devices ?? []).map((v) => v.id),
        ...(a.district?.cargo ?? []).map((c) => c.id),
      ]),
    );
    problems.push(...medicineRoadProblems(a));
    problems.push(...districtProblems(a, weapons));
    problems.push(...crewProblems(a));
    problems.push(...surveyProblems(a));
    problems.push(...hiddenProblems(a));
    problems.push(...peaceProblems(a));
    for (const w of a.waves) {
      if (w.pattern && !PATTERNS.has(w.pattern.id))
        problems.push(`${a.id}: unknown pattern "${w.pattern.id}"`);
      if (w.formation && !vsFormations().has(w.formation.id) && !pkFormations().has(w.formation.id))
        problems.push(`${a.id}: unknown formation "${w.formation.id}"`);
      if (w.enemies.length === 0 && !w.pattern && !w.formation)
        problems.push(`${a.id}: a wave has no enemies`);
      for (const m of patternMembers(w.pattern))
        if (!kits.includes(m.kit)) problems.push(`${a.id}: pattern names unknown kit "${m.kit}"`);
    }
    if (new Set(assetIds).size !== assetIds.length) problems.push(`${a.id}: an asset repeats`);
    for (const z of a.zones ?? [])
      for (const k of z.kits)
        if (!kits.includes(k)) problems.push(`${a.id}: zone "${z.id}" names unknown kit "${k}"`);
    if (a.custody)
      for (const k of [a.custody.officer, a.custody.medic])
        if (!kits.includes(k)) problems.push(`${a.id}: the custody team names unknown kit "${k}"`);
    for (const ac of a.actors ?? [])
      if (!kits.includes(ac.kit))
        problems.push(`${a.id}: a story actor names unknown kit "${ac.kit}"`);
    for (const c of a.objectives?.channels ?? [])
      for (const k of c.kits ?? [])
        if (!kits.includes(k)) problems.push(`${a.id}: a channel names unknown kit "${k}"`);
    for (const w of a.waves)
      for (const e of w.enemies) {
        if (!kits.includes(e.kit)) problems.push(`${a.id}: unknown enemy kit "${e.kit}"`);
        if (e.x > a.width) problems.push(`${a.id}: an enemy starts outside the arena`);
      }
    for (const s of a.substitutions ?? [])
      for (const k of [s.from, s.to])
        if (!kits.includes(k)) problems.push(`${a.id}: unknown enemy kit "${k}"`);
    for (const k of a.reserve ?? [])
      if (!kits.includes(k)) problems.push(`${a.id}: unknown reserve kit "${k}"`);
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  const lvl = (x: string | undefined) => DIFFICULTY_ORDER.indexOf((x ?? 'easy') as never);
  return d.arenas.map((a) => ({
    id: a.id,
    name: a.name,
    area: a.area,
    backdrop: a.backdrop ?? 'layers',
    width: a.width,
    heroX: a.heroX ?? 500,
    minDifficulty: lvl(a.minDifficulty),
    layout: a.layout ?? '',
    weaponSpot: a.weaponSpot ?? null,
    devices: a.devices ?? [],
    surge: a.surge ?? null,
    ...(a.food ? { food: a.food } : {}),
    waves: a.waves.map((w) => ({
      next: w.next ?? 0,
      enemies: [
        ...w.enemies,
        ...(patternMembers(w.pattern) as typeof w.enemies),
        ...(formationMembers(w.formation) as typeof w.enemies),
      ].map((e) => ({
        kit: e.kit,
        x: e.x,
        z: e.z,
        minDifficulty: lvl(e.minDifficulty),
        coop: e.coop ?? false,
        ...(e.phase ? { phase: e.phase } : {}),
        ...(e.resume ? { resume: true } : {}),
        ...(e.withdraw ? { withdraw: [...e.withdraw] } : {}),
        ...(e.escort !== undefined ? { escort: e.escort } : {}),
        ...(e.setup ? { setup: e.setup } : {}),
      })),
      ...(w.consequence ? { consequence: ASSET_IDS.indexOf(w.consequence) } : {}),
    })),
    substitutions: [...(a.substitutions ?? []), ...formationSubstitutions(a)].map((s) => ({
      from: s.from,
      to: s.to,
      minDifficulty: lvl(s.minDifficulty),
      count: s.count,
    })),
    reserve: a.reserve ?? [],
    stage,
    scenery: a.scenery ? convertScenery(a.scenery) : null,
    objectives: a.objectives
      ? convertObjectives(
          a.objectives,
          kits,
          (a.scenery?.breakables ?? []).map((b) => b.id ?? ''),
          (a.assets ?? []).map((x) => x.id as string),
          (a.zones ?? []).map((z) => z.id),
          (a.district?.devices ?? []).map((x) => x.id),
          (a.district?.cargo ?? []).map((x) => x.id),
        )
      : null,
    grade: a.grade ? convertArenaGrade(a.grade) : null,
    ...(a.support ? { support: a.support.map((k) => SUPPORT_CODE[k]) } : {}),
    ...(a.injury
      ? {
          injury: {
            trigger: a.injury.trigger,
            injured: a.injury.injured,
            successor: a.injury.successor,
            protect: a.injury.protect,
          },
        }
      : {}),
    ...(a.actors
      ? {
          actors: a.actors.map((ac) => ({
            kit: ac.kit,
            x: ac.x,
            z: ac.z,
            speed: ac.speed,
            trigger: ac.trigger,
            route: ac.route.map((p) => ({ x: p.x, z: p.z })),
          })),
        }
      : {}),
    ...(a.assets
      ? { assets: a.assets.map((x) => ({ id: ASSET_IDS.indexOf(x.id), x: x.x, z: x.z })) }
      : {}),
    ...(a.zones
      ? {
          zones: a.zones.map((z) => ({
            id: z.id,
            kits: [...z.kits],
            x: z.x,
            z: z.z,
            start: z.start,
            speed: z.speed,
            route: z.route.map((p) => ({ x: p.x, z: p.z })),
            timeout: z.timeout,
          })),
        }
      : {}),
    ...(a.custody ? { custody: { ...a.custody, anchor: { ...a.custody.anchor } } } : {}),
    ...(a.road
      ? {
          road: {
            travellers: [...(a.road.travellers ?? [])],
            x: a.road.x ?? 600,
            z: a.road.z ?? 760,
            truck: a.road.truck ?? 0,
            depot: a.road.depot ?? true,
          },
        }
      : {}),
    ...(a.marshal ? { marshal: { gate: { ...a.marshal.gate } } } : {}),
    ...(a.convoy ? { convoy: convertConvoy(a.convoy) } : {}),
    ...(a.holds
      ? {
          holds: a.holds.map((h) => ({
            kind: h.kind,
            id: h.id,
            x: h.x,
            z: h.z,
            need: h.need,
            segments: h.segments ?? 1,
            fallback: h.fallback ? { ...h.fallback } : null,
            ...(h.step ? { step: h.step } : {}),
          })),
        }
      : {}),
    ...(a.recovery ? { recovery: { ...a.recovery } } : {}),
    ...(a.cast ? { cast: { ...a.cast } } : {}),
    ...(a.district ? { district: convertDistrict(a) } : {}),
    ...(a.survey ? { survey: convertSurvey(a) } : {}),
    ...(a.hidden ? { hidden: convertHidden(a) } : {}),
    ...(a.peace ? { peace: convertPeace(a) } : {}),
  }));
}

/** M39b: the Hidden Ledger ids (hiddenledger.yaml), read once. */
let HIDDEN_IDS: {
  ledgers: string[];
  groups: string[];
  property: string[];
  robot: string[];
} | null = null;
function hiddenIds(): NonNullable<typeof HIDDEN_IDS> {
  if (!HIDDEN_IDS) {
    const d = parse(readFileSync(LEDGER_FILE, 'utf8')) as {
      ledgers: string[];
      groups: string[];
      property: string[];
      robot: { id: string }[];
    };
    HIDDEN_IDS = {
      ledgers: [...d.ledgers],
      groups: [...d.groups],
      property: [...d.property],
      robot: d.robot.map((r) => r.id),
    };
  }
  return HIDDEN_IDS;
}

const HL_START = { identified: 1, stabilized: 3, secured: 4 } as const;

/** M39b: a room's Hidden Ledger part in simulation shape (record indices). */
function convertHidden(a: ArenaYaml): unknown {
  const v = a.hidden!;
  const ids = hiddenIds();
  const point = (p: { x: number; z: number }) => ({ x: p.x, z: p.z });
  return {
    preset: {
      ledgers: (v.preset?.ledgers ?? []).map((l) => ({
        ledger: ids.ledgers.indexOf(l.ledger),
        state: HL_START[l.state],
        integrity: l.integrity ?? 0,
      })),
      groups: (v.preset?.groups ?? []).map((g) => ({
        group: ids.groups.indexOf(g.group),
        actions: g.actions,
      })),
      authenticated: v.preset?.authenticated ?? false,
    },
    records: (v.records ?? []).map((r) => ({
      ledger: ids.ledgers.indexOf(r.ledger),
      x: r.x,
      z: r.z,
    })),
    erasures: (v.erasures ?? []).map((e) => ({
      record: e.record,
      x: e.x,
      z: e.z,
      tell: e.tell,
      start: e.start ?? 300,
      cooldown: e.cooldown ?? 420,
    })),
    groups: (v.groups ?? []).map((g) => ({
      group: ids.groups.indexOf(g.group),
      x: g.x,
      z: g.z,
      control: point(g.control),
      routes: g.routes.map((r) => r.map(point)),
    })),
    wenshou: v.wenshou
      ? {
          robot: ids.robot.indexOf(v.wenshou.robot),
          dock: point(v.wenshou.dock),
          station: point(v.wenshou.station),
          cover: { ...v.wenshou.cover },
        }
      : null,
    property: (v.property ?? []).map((p) => ({
      cluster: p.cluster,
      ledger: ids.property.indexOf(p.ledger),
    })),
    cleanup: [...(v.cleanup ?? [])],
    tomas: v.tomas ? { x: v.tomas.x, z: v.tomas.z, exit: point(v.tomas.exit) } : null,
    forum: v.forum
      ? {
          kong: { x: v.forum.kong.x, z: v.forum.kong.z, to: point(v.forum.kong.to) },
          guards: v.forum.guards.map((g) => ({
            x: g.x,
            z: g.z,
            answer: FORUM_ANSWERS.indexOf(g.answer),
            to: point(g.to),
          })),
        }
      : null,
    lifts: (v.lifts ?? []).map((l) => ({ ...l, control: point(l.control) })),
    carts: (v.carts ?? []).map((c) => ({
      track: c.track.map(point),
      redirect: c.redirect.map(point),
      control: point(c.control),
      speed: c.speed,
    })),
    barriers: (v.barriers ?? []).map((b) => ({
      x: b.x,
      z: b.z,
      hw: b.hw,
      hd: b.hd,
      h: b.h,
      council: b.owner === 'council',
      up: b.up ?? true,
      ...(b.setup ? { setup: [...b.setup] } : {}),
    })),
    index: v.index
      ? {
          panel: point(v.index.panel),
          need: v.index.need,
          manual: v.index.manual,
          debit: v.index.debit,
          corrupt: point(v.index.corrupt),
          tell: v.index.tell,
          start: v.index.start ?? 300,
        }
      : null,
    nodes: v.nodes
      ? {
          stands: v.nodes.stands.map(point),
          need: v.nodes.need,
          tell: v.nodes.tell,
          start: v.nodes.start ?? 300,
          retry: v.nodes.retry ?? 420,
        }
      : null,
    silas: v.silas
      ? {
          emitters: v.silas.emitters.map(point),
          console: point(v.silas.console),
          shutter: point(v.silas.shutter),
          statement: v.silas.statement
            ? {
                x: v.silas.statement.x,
                z: v.silas.statement.z,
                from: point(v.silas.statement.from),
              }
            : null,
        }
      : null,
  };
}

/** M39c: Forum security's three answers to the Council's order, in encoded order. */
const FORUM_ANSWERS = ['withdraw', 'surrender', 'assist'] as const;

/**
 * M39b (review 32 checks 3 to 6): every id names hiddenledger.yaml; a record lies in the room
 * once and an erasure names a record of the room; a group is in the room once and each of its
 * three routes ends at a handoff of its own; Wenshou's allocation is not Silas's (M39d); and
 * every authored breakable names exactly one property ledger or `cleanup` by its cluster: a
 * cluster on two ledgers (or on a ledger and cleanup) is refused, a protected object is never
 * cleanup and a cleanup object is never protected (spec §9 attribution).
 */
function hiddenProblems(a: ArenaYaml): string[] {
  const v = a.hidden;
  if (!v) return [];
  const out: string[] = [];
  const ids = hiddenIds();
  const records = v.records ?? [];
  for (const l of v.preset?.ledgers ?? [])
    if (!ids.ledgers.includes(l.ledger)) out.push(`${a.id}: unknown ledger "${l.ledger}"`);
  for (const g of v.preset?.groups ?? [])
    if (!ids.groups.includes(g.group)) out.push(`${a.id}: unknown group "${g.group}"`);
  const seen = new Set<string>();
  for (const r of records) {
    if (!ids.ledgers.includes(r.ledger)) out.push(`${a.id}: unknown ledger "${r.ledger}"`);
    if (seen.has(r.ledger)) out.push(`${a.id}: ledger "${r.ledger}" lies in the room twice`);
    seen.add(r.ledger);
  }
  for (const e of v.erasures ?? [])
    if (e.record >= records.length) out.push(`${a.id}: an erasure names a missing record`);
  const groups = new Set<string>();
  for (const g of v.groups ?? []) {
    if (!ids.groups.includes(g.group)) out.push(`${a.id}: unknown group "${g.group}"`);
    if (groups.has(g.group)) out.push(`${a.id}: group "${g.group}" is in the room twice`);
    groups.add(g.group);
    const ends = g.routes.map((r) => `${r.at(-1)!.x},${r.at(-1)!.z}`);
    if (new Set(ends).size !== 3)
      out.push(`${a.id}: ${g.group}: the primary, alternate and emergency routes must end apart`);
  }
  if (v.wenshou) {
    const i = ids.robot.indexOf(v.wenshou.robot);
    if (i < 0) out.push(`${a.id}: unknown allocation "${v.wenshou.robot}"`);
    // M39d (spec §8): the boss allocation only in a room with Silas, and his only there.
    const boss = i === ids.robot.length - 1;
    if (boss && !v.silas) out.push(`${a.id}: the Silas allocation needs Silas's room`);
    if (!boss && v.silas) out.push(`${a.id}: Silas's room uses the Silas allocation`);
  }
  // M39d: authenticated at the start needs all three records secured; nodes need them too.
  const secured = (v.preset?.ledgers ?? []).filter((l) => l.state === 'secured').length;
  if (v.preset?.authenticated && secured < 3)
    out.push(`${a.id}: an authenticated start needs the three records secured`);
  // M39e: a stage room (`s7-`) takes its record from the run (the earlier links secured them).
  if (v.nodes && secured < 3 && !a.id.startsWith('s7-'))
    out.push(`${a.id}: the authentication nodes need the three records secured`);
  if (v.silas) {
    const zs = new Set(v.silas.emitters.map((e) => e.z));
    if (zs.size !== 3) out.push(`${a.id}: Silas's three emitters must stand at three depths`);
  }
  const owner = new Map<number, string>();
  const claim = (c: number, by: string) => {
    const was = owner.get(c);
    if (was !== undefined) out.push(`${a.id}: cluster ${c} is on ${was} and on ${by}`);
    owner.set(c, by);
  };
  for (const p of v.property ?? []) {
    if (!ids.property.includes(p.ledger))
      out.push(`${a.id}: unknown property ledger "${p.ledger}"`);
    claim(p.cluster, p.ledger);
  }
  for (const c of v.cleanup ?? []) claim(c, 'cleanup');
  // M39c: the manual route is longer than the handshake (a time debit, never a loss); a cart's
  // tagged redirect leaves its track at the track's first point (no free driving).
  if (v.index && v.index.manual <= v.index.need)
    out.push(`${a.id}: the Strategy Index's manual route must be longer than its handshake`);
  for (const c of v.carts ?? []) {
    const [t, r] = [c.track[0]!, c.redirect[0]!];
    if (t.x !== r.x || t.z !== r.z)
      out.push(`${a.id}: a cart's redirect must start where its track starts`);
  }
  for (const b of a.scenery?.breakables ?? []) {
    const c = b.cluster ?? 0;
    const by = owner.get(c);
    if (by === undefined)
      out.push(`${a.id}: a breakable (cluster ${c}) names no ledger or cleanup`);
    else if (by === 'cleanup' && b.property === 'protected')
      out.push(`${a.id}: a cleanup object (cluster ${c}) must not be protected`);
    else if (by !== 'cleanup' && b.property !== 'protected')
      out.push(`${a.id}: a ledger object (cluster ${c}) must be protected`);
  }
  return out;
}

/** M40b: the Intervention ids (intervention.yaml), read once. */
let PEACE_IDS: {
  cohorts: { id: string; actions: string[] }[];
  property: string[];
  robot: string[];
  tokens: string[];
  custody: string[];
  seals: string[];
  gates: string[];
} | null = null;
function peaceIds(): NonNullable<typeof PEACE_IDS> {
  if (!PEACE_IDS) {
    const d = parse(readFileSync(INTERVENTION_FILE, 'utf8')) as {
      cohorts: { id: string; actions: string[] }[];
      property: string[];
      robot: { id: string }[];
      tokens: { id: string }[];
      custody: { id: string }[];
      seals: string[];
      gates: string[];
    };
    PEACE_IDS = {
      seals: [...d.seals],
      gates: [...d.gates],
      cohorts: d.cohorts.map((c) => ({ id: c.id, actions: [...c.actions] })),
      property: [...d.property],
      robot: d.robot.map((r) => r.id),
      tokens: d.tokens.map((t) => t.id),
      custody: d.custody.map((c) => c.id),
    };
  }
  return PEACE_IDS;
}

const PK_ANSWER = { withdraw: 0, surrender: 1, assist: 2 } as const;
const PK_ASSET = { medical: 0, access: 1, emergency: 2 } as const;

/** M40b: a room's Intervention part in simulation shape (record indices). */
function convertPeace(a: ArenaYaml): unknown {
  const v = a.peace!;
  const ids = peaceIds();
  const point = (p: { x: number; z: number }) => ({ x: p.x, z: p.z });
  const cohort = (id: string) => ids.cohorts.findIndex((c) => c.id === id);
  return {
    preset: {
      cohorts: (v.preset?.cohorts ?? []).map((c) => ({
        cohort: cohort(c.cohort),
        actions: [...c.actions],
      })),
      tokens: (v.preset?.tokens ?? []).map((t) => ids.tokens.indexOf(t)),
      custody: (v.preset?.custody ?? []).map((c) => ids.custody.indexOf(c)),
      seals: (v.preset?.seals ?? []).map((x) => ids.seals.indexOf(x)),
      gates: (v.preset?.gates ?? []).map((x) => ids.gates.indexOf(x)),
      leaders: (v.preset?.leaders ?? []).map((x) => PK_LEADER_IDS.indexOf(x)),
    },
    order: v.order ? point(v.order) : null,
    exits: (v.exits ?? []).map(point),
    security: (v.security ?? []).map((s) => ({
      x: s.x,
      z: s.z,
      answer: PK_ANSWER[s.answer],
      to: point(s.to),
      exit: s.exit ?? -1,
    })),
    cohorts: (v.cohorts ?? []).map((c) => ({
      cohort: cohort(c.cohort),
      x: c.x,
      z: c.z,
      control: point(c.control),
      routes: c.routes.map((r) => r.map(point)),
      actions: c.actions.map((s) => ({
        x: s.x,
        z: s.z,
        tell: s.tell,
        start: s.start ?? 300,
        partition: s.partition ?? -1,
      })),
      indicators: (c.indicators ?? []).map(point),
      partitions: (c.partitions ?? []).map(point),
    })),
    wenshou: v.wenshou
      ? {
          robot: ids.robot.indexOf(v.wenshou.robot),
          dock: point(v.wenshou.dock),
          station: point(v.wenshou.station),
          cover: { ...v.wenshou.cover },
        }
      : null,
    property: (v.property ?? []).map((p) => ({
      cluster: p.cluster,
      ledger: ids.property.indexOf(p.ledger),
    })),
    exempt: [...(v.exempt ?? [])],
    assets: (v.assets ?? []).map((s) => ({ kind: PK_ASSET[s.kind], x: s.x, z: s.z, tag: s.tag })),
    care: v.care
      ? {
          door: point(v.care.door),
          skip: point(v.care.skip),
          zones: v.care.zones.map(point),
          group: point(v.care.group),
          route: v.care.route.map(point),
          exit: point(v.care.exit),
        }
      : null,
    archive: v.archive
      ? {
          groups: v.archive.groups.map(point),
          custody: point(v.archive.custody),
          actions: v.archive.actions.map((x) => ({
            group: x.group,
            kind: x.kind === 'relocate' ? 0 : 1,
            tell: x.tell,
            start: x.start ?? 300,
          })),
        }
      : null,
    spine: v.spine
      ? {
          nodes: v.spine.nodes.map((n) => ({ x: n.x, z: n.z, fallback: point(n.fallback) })),
          path: point(v.spine.path),
          index: point(v.spine.index),
          deletions: v.spine.deletions.map((d) => ({
            kind: d.kind === 'backup' ? 0 : 1,
            node: d.kind === 'backup' ? (d.node ?? 0) : -1,
            tell: d.tell,
            start: d.start ?? 300,
          })),
          cut: v.spine.cut ? { tell: v.spine.cut.tell, start: v.spine.cut.start ?? 300 } : null,
        }
      : null,
    accounts: v.accounts
      ? {
          keys: v.accounts.keys.map(point),
          skip: point(v.accounts.skip),
          index: point(v.accounts.index),
          folios: v.accounts.folios.map(point),
          custody: point(v.accounts.custody),
          exit: point(v.accounts.exit),
        }
      : null,
    damon: v.damon
      ? {
          x: v.damon.x,
          z: v.damon.z,
          door: point(v.damon.door),
          controls: v.damon.controls.map(point),
          actions: v.damon.actions.map((x) => ({ tell: x.tell, start: x.start })),
          exit: point(v.damon.exit),
        }
      : null,
    review: v.review ?? '',
    yard: v.yard
      ? {
          platforms: v.yard.platforms.map((x) => ({
            x: x.x,
            z: x.z,
            benefit: PK_BENEFIT[x.benefit],
            pulses: x.pulses,
            tell: x.tell,
            window: x.window,
            start: x.start ?? 240,
          })),
          reserve: point(v.yard.reserve),
        }
      : null,
    route: v.route
      ? {
          seals: v.route.seals.map((x) => ({
            x: x.x,
            z: x.z,
            tell: x.tell,
            start: x.start ?? 300,
          })),
          override: point(v.route.override),
          credentials: point(v.route.credentials),
          convoy: {
            from: point(v.route.convoy.from),
            to: point(v.route.convoy.to),
            start: v.route.convoy.start,
            speed: v.route.convoy.speed,
          },
        }
      : null,
    escort: v.escort
      ? {
          x: v.escort.x,
          z: v.escort.z,
          lane: { ...v.escort.lane },
          guard: v.escort.guard,
          ammo: v.escort.ammo,
          tell: v.escort.tell,
          every: v.escort.every,
          damage: v.escort.damage,
          barrier: { ...v.escort.barrier, approach: point(v.escort.barrier.approach) },
        }
      : null,
    command: v.command
      ? { controls: v.command.controls.map(point), exits: v.command.exits.map(point) }
      : null,
    withdrawal: v.withdrawal
      ? {
          han: point(v.withdrawal.han),
          records: v.withdrawal.records.map(point),
          attempts: v.withdrawal.attempts.map((x) => ({ tell: x.tell, start: x.start })),
          transport: v.withdrawal.transport.map(point),
          chamber: point(v.withdrawal.chamber),
        }
      : null,
    rhea: v.rhea ? { chamber: point(v.rhea.chamber), exit: point(v.rhea.exit) } : null,
  };
}

/** M40e: the leaders in custody order (intervention.yaml `leaders`). */
const PK_LEADER_IDS = ['damon', 'rhea', 'han'];

const PK_BENEFIT = { timing: 0, positioning: 1, reserve: 2 } as const;

/**
 * M40b (review 34 checks 3, 7, 8, 9): every id names intervention.yaml; a cohort is in the room
 * once, has one site per listed hostile action and three routes that end apart; a Re-seal names
 * one of its cohort's partitions; the public cohort's sites are pylons (no partition); exits come
 * with the order and an assisting guard names an exit; Wenshou's allocation is not Rhea's (M40e);
 * every authored breakable names exactly one property ledger or `exempt` by its cluster, an exempt
 * object is tagged Compact equipment (`s8-breaka`, `s8-breakb`) and never protected, a ledger object
 * is protected; and no breakable or item stands on a medical, access or emergency asset.
 */
function peaceProblems(a: ArenaYaml): string[] {
  const v = a.peace;
  if (!v) return [];
  const out: string[] = [];
  const ids = peaceIds();
  const find = (id: string) => ids.cohorts.find((c) => c.id === id);
  for (const c of v.preset?.cohorts ?? []) {
    const d = find(c.cohort);
    if (!d) out.push(`${a.id}: unknown cohort "${c.cohort}"`);
    else if (c.actions.some((i) => i >= d.actions.length))
      out.push(`${a.id}: ${c.cohort}: a preset names an unlisted action`);
    if (new Set(c.actions).size !== c.actions.length)
      out.push(`${a.id}: ${c.cohort}: a preset action is listed twice`);
  }
  const seen = new Set<string>();
  for (const c of v.cohorts ?? []) {
    const d = find(c.cohort);
    if (!d) {
      out.push(`${a.id}: unknown cohort "${c.cohort}"`);
      continue;
    }
    if (seen.has(c.cohort)) out.push(`${a.id}: cohort "${c.cohort}" is in the room twice`);
    seen.add(c.cohort);
    if (c.actions.length !== d.actions.length)
      out.push(`${a.id}: ${c.cohort}: one site per listed hostile action (${d.actions.length})`);
    const ends = c.routes.map((r) => `${r.at(-1)!.x},${r.at(-1)!.z}`);
    if (new Set(ends).size !== 3)
      out.push(`${a.id}: ${c.cohort}: the Secure, Delayed and Emergency routes must end apart`);
    for (const s of c.actions)
      if (s.partition !== undefined && s.partition >= (c.partitions ?? []).length)
        out.push(`${a.id}: ${c.cohort}: a Re-seal names a missing partition`);
    if (c.cohort === 'cohort.public' && c.actions.some((s) => s.partition !== undefined))
      out.push(`${a.id}: the public cohort's actions are pylons (no partition)`);
  }
  if ((v.exits ?? []).length > 0 && !v.order)
    out.push(`${a.id}: exits are released after the order (no order in the room)`);
  for (const s of v.security ?? [])
    if (s.answer === 'assist' && (s.exit === undefined || s.exit >= (v.exits ?? []).length))
      out.push(`${a.id}: an assisting guard names an exit of the room`);
  if (v.wenshou) {
    const i = ids.robot.indexOf(v.wenshou.robot);
    if (i < 0) out.push(`${a.id}: unknown allocation "${v.wenshou.robot}"`);
    // M40e: Rhea's allocation only in her room, and only there (spec §11).
    if (v.wenshou.robot === 'robot.stage8.rhea' && !v.rhea)
      out.push(`${a.id}: the Rhea allocation is in Rhea's room only`);
    if (v.rhea && v.wenshou.robot !== 'robot.stage8.rhea')
      out.push(`${a.id}: Rhea's room uses her allocation (cover and relay only)`);
  }
  const owner = new Map<number, string>();
  const claim = (c: number, by: string) => {
    const was = owner.get(c);
    if (was !== undefined) out.push(`${a.id}: cluster ${c} is on ${was} and on ${by}`);
    owner.set(c, by);
  };
  for (const p of v.property ?? []) {
    if (!ids.property.includes(p.ledger))
      out.push(`${a.id}: unknown property ledger "${p.ledger}"`);
    claim(p.cluster, p.ledger);
  }
  for (const c of v.exempt ?? []) claim(c, 'exempt');
  for (const b of a.scenery?.breakables ?? []) {
    const c = b.cluster ?? 0;
    const by = owner.get(c);
    if (by === undefined) out.push(`${a.id}: a breakable (cluster ${c}) names no ledger or exempt`);
    else if (by === 'exempt') {
      if (b.property === 'protected')
        out.push(`${a.id}: an exempt object (cluster ${c}) must not be protected`);
      if (!(b.tags ?? []).some((t) => /^s8-break[ab]-[0-5]$/.test(t)))
        out.push(`${a.id}: an exempt object (cluster ${c}) must be tagged Compact equipment`);
    } else if (b.property !== 'protected')
      out.push(`${a.id}: a ledger object (cluster ${c}) must be protected`);
    for (const s of v.assets ?? [])
      if (Math.abs(b.x - s.x) < 120 && Math.abs(b.z - s.z) < 60)
        out.push(`${a.id}: a breakable stands on a protected ${s.kind} asset`);
  }
  for (const it of a.scenery?.items ?? [])
    for (const s of v.assets ?? [])
      if (Math.abs(it.x - s.x) < 120 && Math.abs(it.z - s.z) < 60)
        out.push(`${a.id}: an item lies on a protected ${s.kind} asset`);
  // M40c (review 34 checks 4, 5, 9): preset tokens and entries name intervention.yaml, at most two
  // tokens (a third is the special recovery's refusal, never a starting state); the Data Spine
  // deletes a node's backups or the index; one archive or Damon part per room; the records,
  // folios and index are never breakables or items.
  for (const t of v.preset?.tokens ?? [])
    if (!ids.tokens.includes(t)) out.push(`${a.id}: unknown archive token "${t}"`);
  if (new Set(v.preset?.tokens ?? []).size !== (v.preset?.tokens ?? []).length)
    out.push(`${a.id}: a preset token is listed twice`);
  for (const c of v.preset?.custody ?? [])
    if (!ids.custody.includes(c)) out.push(`${a.id}: unknown custody entry "${c}"`);
  for (const d of v.spine?.deletions ?? [])
    if (d.kind === 'backup' && d.node === undefined)
      out.push(`${a.id}: a backup deletion names its node`);
  if ([v.archive, v.spine, v.accounts, v.damon, v.care].filter(Boolean).length > 1)
    out.push(`${a.id}: one archive, spine, branch or Damon part per room`);
  // M40e (§10): leaders listed in custody order (Damon, then Rhea); Rhea's room needs Damon in
  // custody; Rhea's chamber is the withdrawal's when a room has both. M40f: a Stage 8 room
  // (`s8-`) starts from the run's record, where Damon's live custody is the route's own.
  const leaders = v.preset?.leaders ?? [];
  if (leaders.some((x, i) => x !== PK_LEADER_IDS[i]))
    out.push(`${a.id}: preset leaders are listed in custody order (damon, rhea)`);
  if (v.rhea && !leaders.includes('damon') && !a.id.startsWith('s8-'))
    out.push(`${a.id}: Rhea's room starts with Damon in custody (custody order)`);
  if (v.rhea && leaders.includes('rhea'))
    out.push(`${a.id}: Rhea is not yet in custody in her room`);
  if (v.rhea && v.withdrawal) {
    const c = v.withdrawal.chamber;
    if (c.x !== v.rhea.chamber.x || c.z !== v.rhea.chamber.z)
      out.push(`${a.id}: Rhea's chamber door is the withdrawal's`);
  }
  if ([v.command, v.withdrawal, v.yard, v.route].filter(Boolean).length > 1)
    out.push(`${a.id}: one command floor, withdrawal, yard or route part per room`);
  if (v.review === 'leader' && !v.damon)
    out.push(`${a.id}: the Leader Custody Review follows Damon's custody`);
  // M40d (§8, §9): preset seals and gates name intervention.yaml, each once; the three platforms
  // give the three benefits once each; the yard has no civilians (no cohort beside a route part);
  // the barrier's marked approach lies outside it and the escort's lane is in the room.
  for (const [name, list, known] of [
    ['seal', v.preset?.seals ?? [], ids.seals],
    ['gate', v.preset?.gates ?? [], ids.gates],
  ] as const) {
    for (const x of list) if (!known.includes(x)) out.push(`${a.id}: unknown ${name} "${x}"`);
    if (new Set(list).size !== list.length) out.push(`${a.id}: a preset ${name} is listed twice`);
  }
  if (v.yard && new Set(v.yard.platforms.map((p) => p.benefit)).size !== 3)
    out.push(`${a.id}: the three platforms give timing, positioning and reserve guidance once`);
  if ((v.yard || v.route) && (v.cohorts ?? []).length > 0)
    out.push(`${a.id}: the Operations Yard has no civilians (spec §8)`);
  if (v.escort) {
    const b = v.escort.barrier;
    if (Math.abs(b.approach.x - b.x) <= b.hw && Math.abs(b.approach.z - b.z) <= b.hd)
      out.push(`${a.id}: the barrier's marked approach lies outside the barrier`);
    if (v.escort.lane.from >= v.escort.lane.to || v.escort.lane.to > a.width)
      out.push(`${a.id}: the escort's warned lane lies in the room`);
  }
  const records = [
    ...(v.archive?.groups ?? []),
    ...(v.accounts?.folios ?? []),
    ...(v.accounts ? [v.accounts.index] : []),
    ...(v.spine ? [v.spine.index] : []),
  ];
  for (const r of records) {
    for (const b of a.scenery?.breakables ?? [])
      if (Math.abs(b.x - r.x) < 120 && Math.abs(b.z - r.z) < 60)
        out.push(`${a.id}: a breakable stands on a record (records never become environment)`);
    for (const it of a.scenery?.items ?? [])
      if (Math.abs(it.x - r.x) < 120 && Math.abs(it.z - r.z) < 60)
        out.push(`${a.id}: an item lies on a record (records never become weapons)`);
  }
  return out;
}

/** M37b: the mission's links, genuine items and decoys by id (vanishingsurvey.yaml). */
let SURVEY_IDS: { links: string[]; items: string[]; decoys: string[] } | null = null;
function surveyIds(): { links: string[]; items: string[]; decoys: string[] } {
  if (!SURVEY_IDS) {
    const d = parse(readFileSync(SURVEY_FILE, 'utf8')) as {
      links: { id: string }[];
      items: { id: string }[];
      decoys: { id: string }[];
    };
    SURVEY_IDS = {
      links: d.links.map((l) => l.id),
      items: d.items.map((i) => i.id),
      decoys: d.decoys.map((x) => x.id),
    };
  }
  return SURVEY_IDS;
}

/** M37b: a room's survey cases, exits and Bay in simulation shape (record indices). */
function convertSurvey(a: ArenaYaml): unknown {
  const v = a.survey!;
  const ids = surveyIds();
  const point = (p: { x: number; z: number }) => ({ x: p.x, z: p.z });
  return {
    link: ids.links.indexOf(v.link),
    cases: v.cases.map((c) => {
      const item = c.id.startsWith('case.');
      return {
        kind: item ? 'item' : 'decoy',
        index: item ? ids.items.indexOf(c.id) : ids.decoys.indexOf(c.id),
        reference: c.reference ?? false,
        x: c.x,
        z: c.z,
        drop: point(c.drop),
        exit: c.exit ?? -1,
        haul: c.haul ?? -1,
      };
    }),
    slots: (v.slots ?? []).map((c) => ({
      kind: 'slot',
      index: -1,
      reference: false,
      x: c.x,
      z: c.z,
      drop: point(c.drop),
      exit: c.exit ?? -1,
      haul: -1,
    })),
    containers: (v.containers ?? []).map((c) => ({ ...c })),
    exits: (v.exits ?? []).map((e) => ({
      kind: e.kind,
      path: e.path.map(point),
      rough: e.rough ?? 0,
      to: e.to ? point(e.to) : null,
      then: e.then ?? -1,
    })),
    pickup: v.pickup ?? 90,
    bay: v.bay ? point(v.bay) : null,
    preset: (v.preset ?? []).map((p) => ({
      item: ids.items.indexOf(p.item),
      advances: p.advances,
    })),
    caps: v.caps ?? false,
    drags: (v.drags ?? []).map((d) => ({ x: d.x, z: d.z, reach: d.reach, to: point(d.to) })),
    cart: v.cart
      ? {
          platform: point(v.cart.platform),
          to: point(v.cart.to),
          hw: v.cart.hw,
          hd: v.cart.hd,
          speed: v.cart.speed,
        }
      : null,
    crane: v.crane
      ? {
          control: point(v.crane.control),
          positions: v.crane.positions.map(point),
          radius: v.crane.radius,
          cargo: v.crane.cargo,
          damage: v.crane.damage,
        }
      : null,
    shutters: (v.shutters ?? []).map((x) => ({
      x: x.x,
      z: x.z,
      hw: x.hw,
      hd: x.hd,
      h: x.h,
      lever: point(x.lever),
      closed: x.closed ?? false,
    })),
    market: v.market
      ? {
          groups: v.market.groups.map((g) => ({
            group: ['lower', 'central', 'upper'].indexOf(g.group),
            zone: { ...g.zone },
            people: g.people.map((p) => ({ who: VS_PEOPLE.indexOf(p.who), x: p.x, z: p.z })),
            route: g.route.map(point),
          })),
          pan: point(v.market.pan),
        }
      : null,
    property: (v.property ?? []).map((p) => ({
      cluster: p.cluster,
      ledger: ['civil-works', 'market', 'cableway'].indexOf(p.ledger),
    })),
    cradle: v.cradle ? point(v.cradle) : null,
    lift: v.lift
      ? {
          gate: point(v.lift.gate),
          platform: point(v.lift.platform),
          cage: point(v.lift.cage),
          back: point(v.lift.back),
        }
      : null,
  };
}

/** M37b: checks a room's survey cases against the mission data and its own exits. */
function surveyProblems(a: ArenaYaml): string[] {
  const v = a.survey;
  if (!v) return [];
  const out: string[] = [];
  const ids = surveyIds();
  const exits = v.exits ?? [];
  const seen = new Set<string>();
  for (const c of v.cases) {
    if (!ids.items.includes(c.id) && !ids.decoys.includes(c.id))
      out.push(`${a.id}: unknown survey case "${c.id}"`);
    if (seen.has(c.id)) out.push(`${a.id}: survey case "${c.id}" repeats`);
    seen.add(c.id);
    if (c.reference && !c.id.startsWith('case.'))
      out.push(`${a.id}: only a genuine item has a reference copy ("${c.id}")`);
    if (c.exit !== undefined && c.exit >= exits.length)
      out.push(`${a.id}: survey case "${c.id}" names a missing exit`);
    if (c.id === 'case.survey-tablet' && c.exit !== undefined)
      out.push(`${a.id}: the Tablet is never carried (§34.3)`);
  }
  for (const s of v.slots ?? [])
    if (s.exit !== undefined && s.exit >= exits.length)
      out.push(`${a.id}: a survey slot names a missing exit`);
  for (const e of exits) {
    if (e.kind === 'relocate' && !e.to) out.push(`${a.id}: a relocation needs its slot (to)`);
    if (e.then !== undefined && (e.kind !== 'relocate' || e.then >= exits.length))
      out.push(`${a.id}: only a relocation names a next exit, and it must exist`);
    if (e.kind === 'advance' && e.to) out.push(`${a.id}: an advance leaves the room (no to)`);
    if (e.kind === 'advance' && (v.link === 'depot' || v.link === 'station'))
      out.push(`${a.id}: the ${v.link} has no item exit (§9)`);
    // M37d: only the Station has its upper platform and lift cage; `onward` stays in a link
    // that has a next room (the Yard and the Incline).
    if ((e.kind === 'platform' || e.kind === 'cage') && v.link !== 'station')
      out.push(`${a.id}: only the Station has the ${e.kind} (§14)`);
    if (e.kind === 'onward' && (v.link === 'depot' || v.link === 'station'))
      out.push(`${a.id}: the ${v.link} has no next room to carry a case on to`);
    if (e.kind !== 'relocate' && e.kind !== 'advance' && e.to)
      out.push(`${a.id}: only a relocation names its slot (to)`);
  }
  if (v.bay && v.link !== 'incline') out.push(`${a.id}: only the Incline holds the Bay (§9)`);
  // M37c: a Rigger's quick-haul names an exit; the cable car needs its platform exit and the
  // other way round; a market group is named once.
  for (const c of v.cases)
    if (c.haul !== undefined && c.haul >= exits.length)
      out.push(`${a.id}: survey case "${c.id}" names a missing haul exit`);
  const carts = exits.filter((e) => e.kind === 'cart').length;
  if (carts > 0 && !v.cart) out.push(`${a.id}: a cart exit needs the cable car`);
  if (v.cart && carts === 0) out.push(`${a.id}: the cable car needs a cart exit`);
  if (v.cart && (v.link === 'depot' || v.link === 'station'))
    out.push(`${a.id}: the ${v.link} has no item exit for the cable car (§9)`);
  const groups = (v.market?.groups ?? []).map((g) => g.group);
  if (new Set(groups).size !== groups.length) out.push(`${a.id}: a market group repeats`);
  for (const x of v.shutters ?? [])
    if (x.lever.x === x.x && x.lever.z === x.z)
      out.push(`${a.id}: a shutter's lever stands beside it, not inside it`);
  for (const p of v.preset ?? [])
    if (!ids.items.includes(p.item) || p.item === 'case.survey-tablet')
      out.push(`${a.id}: preset names no carriable item "${p.item}"`);
  return out;
}

/** M36b: the Stage 6 cargo groups (the stage file's `ledger.cargo`, in encoded order). */
const S6_CARGO = ['cargo.medical-pallet', 'cargo.civil-cases'] as const;

/** M36b: a room's district systems in simulation shape (breakables by index). */
function convertDistrict(a: ArenaYaml): unknown {
  const d = a.district!;
  const named = (a.scenery?.breakables ?? []).map((b) => b.id ?? '');
  const index = (id: string | undefined) => (id ? named.indexOf(id) : -1);
  const area = (z: { x: number; z: number; hw: number; hd: number }) => ({ ...z });
  return {
    corridors: (d.corridors ?? []).map((c) => ({
      id: c.id,
      look: c.look,
      zone: area(c.zone),
      speed: c.speed,
      route: c.route.map((p) => ({ x: p.x, z: p.z })),
      wave: c.wave,
    })),
    devices: (d.devices ?? []).map((v) => ({
      id: v.id,
      x: v.x,
      z: v.z,
      look: v.look,
      tether: v.tether ? area(v.tether) : null,
      rig: index(v.rig),
    })),
    jammer: index(d.jammer),
    current: d.current ? { team: d.current.team } : null,
    cargo: (d.cargo ?? []).map((c) => ({
      group: S6_CARGO.indexOf(c.id as never),
      x: c.x,
      z: c.z,
      look: c.look,
      zone: area(c.zone),
      lane: c.lane,
    })),
    carts: (d.carts ?? []).map((c) => ({
      breakable: index(c.cart),
      x0: Math.min(c.lane[0], c.lane[1]),
      x1: Math.max(c.lane[0], c.lane[1]),
      door: c.door ?? true,
    })),
    people: (d.people ?? []).map((p) => ({
      who: p.who,
      x: p.x,
      z: p.z,
      speed: p.speed ?? 1.5,
      route: (p.route ?? []).map((q) => ({ x: q.x, z: q.z })),
      zone: p.zone ? area(p.zone) : null,
    })),
    food: (d.food ?? []).map((f) => ({ ...f })),
    crew: d.crew ? convertCrew(a) : null,
  };
}

/** M36c: the Stage 6 surveillance loads (the stage file's `ledger.loads`, in encoded order). */
const S6_LOADS = ['load.surveillance-1', 'load.surveillance-2', 'load.surveillance-3'] as const;
const S6_AREAS = ['calibration', 'charging', 'gate'] as const;
/** M36c: the Stage 6 Pressure Gates (the stage file's `ledger.gates`, in encoded order). */
const S6_GATES = ['gate.bridge-exit', 'gate.service-bend', 'gate.yard-approach'] as const;
/** M39c: the Stage 7 Pressure Gates (hiddenledger.yaml `gates`, in the record's order). */
const S7_GATES = [
  'gate.break-the-screen',
  'gate.clear-the-barrier',
  'gate.stop-the-credential-transfer',
] as const;
/** M40d: the Stage 8 Hub's Pressure Gates (intervention.yaml `gates`, in the record's order). */
const S8_GATES = [
  'gate.close-the-departure-lane',
  'gate.disable-the-escort-relay',
  'gate.secure-the-transfer-bridge',
] as const;

/** M36c: a room's crew systems in simulation shape (breakables by index). */
function convertCrew(a: ArenaYaml): unknown {
  const c = a.district!.crew!;
  const named = (a.scenery?.breakables ?? []).map((b) => b.id ?? '');
  const pt = (p: { x: number; z: number }) => ({ x: p.x, z: p.z });
  return {
    caps: c.caps ?? false,
    loads: (c.loads ?? []).map((l) => ({
      load: S6_LOADS.indexOf(l.id as never),
      x: l.x,
      z: l.z,
      drop: pt(l.drop),
      path: l.path.map(pt),
      pickup: l.pickup,
    })),
    truck: c.truck ? pt(c.truck) : null,
    gun: c.gun ? pt(c.gun) : null,
    boundary: c.boundary ?? -1,
    tieniu: c.tieniu ? pt(c.tieniu) : null,
    areas: (c.areas ?? []).map((r) => ({
      area: S6_AREAS.indexOf(r.id),
      zone: { ...r.zone },
      wave: r.wave,
      warn: r.warn,
    })),
    robots: (c.robots ?? []).map((r) => ({
      look: r.look,
      x: r.x,
      z: r.z,
      speed: r.speed,
      route: r.route.map(pt),
      stop: r.stop,
      rack: (a.holds ?? []).findIndex((h) => h.kind === 'release' && h.id === r.look),
    })),
    alcove: c.alcove ? pt(c.alcove) : null,
    courier: c.courier ? { ...c.courier } : null,
    breach: (c.breach ?? []).map((b) => ({
      kind: b.kind,
      target: typeof b.target === 'number' ? b.target : named.indexOf(b.target),
      x: b.x,
      z: b.z,
      tell: b.tell,
    })),
    recover: c.recover ?? 360,
    restart: c.restart ?? 420,
  };
}

/** M36c: checks a room's crew systems against its scenery, holds and waves. */
function crewProblems(a: ArenaYaml): string[] {
  const c = a.district?.crew;
  const out: string[] = [];
  const holds = a.holds ?? [];
  if (!c) {
    if (holds.some((h) => h.kind === 'clamp' || h.kind === 'release'))
      out.push(`${a.id}: a clamp or release hold needs the district's crew`);
    return out;
  }
  const named = (a.scenery?.breakables ?? []).map((b) => b.id ?? '');
  for (const l of c.loads ?? [])
    if (!S6_LOADS.includes(l.id as never)) out.push(`${a.id}: unknown load "${l.id}"`);
  const loadIds = (c.loads ?? []).map((l) => l.id);
  if (new Set(loadIds).size !== loadIds.length) out.push(`${a.id}: a load repeats`);
  if ((c.loads ?? []).length > 0 && !c.truck)
    out.push(`${a.id}: the loads need the extraction truck`);
  if (c.gun && !holds.some((h) => h.kind === 'clamp'))
    out.push(`${a.id}: the heavy gun needs its disposal clamp (a clamp hold)`);
  if (c.boundary !== undefined && !c.gun)
    out.push(`${a.id}: an interior boundary needs the heavy gun`);
  for (const r of c.areas ?? [])
    if (r.wave >= a.waves.length) out.push(`${a.id}: area "${r.id}" names a missing wave`);
  // M36e: a room may hold some of the three areas (the route splits them over E6 and E7),
  // each known and in the line's order.
  const areaAt = (c.areas ?? []).map((r) => S6_AREAS.indexOf(r.id as never));
  if (areaAt.some((i, k) => i < 0 || (k > 0 && i <= areaAt[k - 1]!)))
    out.push(`${a.id}: the evacuation areas are calibration, charging and gate in order`);
  for (const r of c.robots ?? [])
    if (!holds.some((h) => h.kind === 'release' && h.id === r.look))
      out.push(`${a.id}: robot "${r.look}" needs its release hold (id: ${r.look})`);
  const looks = (c.robots ?? []).map((r) => r.look);
  if (new Set(looks).size !== looks.length) out.push(`${a.id}: a robot repeats`);
  if (c.alcove && looks.length !== 3)
    out.push(`${a.id}: the history alcove needs all three robots`);
  const stations = a.scenery?.stations ?? [];
  for (const b of c.breach ?? []) {
    if (b.kind === 'barrier' && (typeof b.target !== 'string' || !named.includes(b.target)))
      out.push(`${a.id}: a breach barrier names unknown breakable "${String(b.target)}"`);
    if (b.kind === 'station' && (typeof b.target !== 'number' || !stations[b.target]))
      out.push(`${a.id}: a breach station names a missing station`);
  }
  if (c.courier && a.district?.jammer === undefined)
    out.push(`${a.id}: the courier places the jammer, and the room has none`);
  if (c.tieniu && !stations.some((st) => st.request === 'interact'))
    out.push(`${a.id}: Tieniu needs an Interact station`);
  return out;
}

/** M36b: checks a room's district systems among themselves and against its scenery. */
function districtProblems(a: ArenaYaml, weapons: readonly string[]): string[] {
  const d = a.district;
  const out: string[] = [];
  const holds = a.holds ?? [];
  const steps = holds.filter((h) => h.kind === 'switch' || h.kind === 'lever');
  if (steps.some((h) => !h.step)) out.push(`${a.id}: a switch or lever hold needs its step`);
  if (steps.length > 0 && steps.map((h) => h.step).join() !== '1,2,3')
    out.push(`${a.id}: the Keep the Current steps are 1, 2 and 3 in order`);
  if (holds.some((h) => h.kind === 'isolate') && steps.length === 0)
    out.push(`${a.id}: an isolation hold needs the Keep the Current steps`);
  if (!d) return out;
  const named = (a.scenery?.breakables ?? []).map((b) => b.id ?? '');
  const need = (id: string | undefined, what: string) => {
    if (id && !named.includes(id)) out.push(`${a.id}: the ${what} names unknown breakable "${id}"`);
  };
  for (const v of d.devices ?? []) need(v.rig, 'rig');
  need(d.jammer, 'jammer');
  for (const c of d.carts ?? []) {
    need(c.cart, 'cart');
    if (c.lane[0] === c.lane[1] || Math.max(...c.lane) > a.width)
      out.push(`${a.id}: a cart lane runs between two different points inside the arena`);
  }
  for (const c of d.corridors ?? [])
    if (c.wave >= a.waves.length) out.push(`${a.id}: corridor "${c.id}" names a missing wave`);
  if (d.current && d.current.team >= a.waves.length)
    out.push(`${a.id}: the interruption team names a missing wave`);
  if (d.current && steps.length !== 3) out.push(`${a.id}: Keep the Current needs its three steps`);
  for (const c of d.cargo ?? [])
    if (!S6_CARGO.includes(c.id as never)) out.push(`${a.id}: unknown cargo group "${c.id}"`);
  const ids = [...(d.devices ?? []).map((v) => v.id), ...(d.cargo ?? []).map((c) => c.id)];
  if (new Set(ids).size !== ids.length) out.push(`${a.id}: a device or cargo group repeats`);
  if (weapons.length > 0)
    for (const f of d.food ?? [])
      for (const w of [f.weapon, `${f.weapon}-half`])
        if (!weapons.includes(w)) out.push(`${a.id}: unknown provision "${w}"`);
  return out;
}

/** M34b: the clinic truck of an arena in simulation shape (pixels and frames). */
function convertConvoy(c: NonNullable<ArenaYaml['convoy']>): unknown {
  const legs = c.legs ?? [];
  return {
    anchors: c.anchors.map((p) => ({ x: p.x, z: p.z, secure: p.secure ?? false })),
    legs: legs.map((l) => ({
      speed: l.speed,
      regroup: l.regroup,
      zone: l.zone,
      obstruction: l.obstruction ?? '',
    })),
    start: c.start ?? 0,
    repairs: (c.repairs ?? []).map((r) => ({ ...r })),
    hatch: c.hatch ?? -120,
    cases: [...(c.cases ?? [])],
    driver: c.driver ?? false,
    // M38c: only the caravan carries the flag (every earlier room's data stays as it was).
    ...(c.road ? { road: true } : {}),
  };
}

/** M34b: checks a room's clinic truck, its holds and its recovery node among themselves. */
function medicineRoadProblems(a: ArenaYaml): string[] {
  const out: string[] = [];
  const c = a.convoy;
  const holds = a.holds ?? [];
  const holdIds = holds.map((h) => h.id);
  if (new Set(holdIds).size !== holdIds.length) out.push(`${a.id}: a hold id repeats`);
  for (const h of holds) {
    if (h.x > a.width || (h.fallback && h.fallback.x > a.width))
      out.push(`${a.id}: hold "${h.id}" lies outside the arena`);
    if (h.fallback && h.kind !== 'clear')
      out.push(`${a.id}: only a clearance hold has a fixed fallback`);
    if (h.kind === 'clear' && !h.fallback)
      out.push(`${a.id}: clearance "${h.id}" needs its fixed fallback (§8.4)`);
    if (h.segments && h.kind !== 'beacon') out.push(`${a.id}: only the beacon hold has segments`);
  }
  for (const ch of a.objectives?.channels ?? []) {
    const med =
      (!!a.convoy && (ch.target === 'vehicle' || ch.target === 'case')) ||
      ch.target === 'obstruction' ||
      ch.target === 'loose';
    // M36b: a Cargo Breach acts for its record writer (the Gunner) too.
    const breach = (a.district?.cargo ?? []).some((c) => c.id === ch.target);
    if (med && !ch.role) out.push(`${a.id}: a channel against the ${ch.target} needs a role`);
    if (breach && !ch.role) out.push(`${a.id}: a Cargo Breach needs its role`);
    if (!med && !breach && ch.role)
      out.push(`${a.id}: only a road-gang channel (truck, case, obstruction, loose) has a role`);
  }
  if (a.cast?.fang && !holds.some((h) => h.kind === 'beacon'))
    out.push(`${a.id}: Fang Guangming works a beacon hold, and the room has none`);
  for (const p of [a.cast?.fang, a.cast?.staff, ...(a.cast?.bikes ?? [])])
    if (p && p.x > a.width) out.push(`${a.id}: a cast figure stands outside the arena`);
  if (!c) {
    if (a.recovery) out.push(`${a.id}: a recovery node needs the clinic truck`);
    return out;
  }
  for (const p of c.anchors)
    if (p.x > a.width) out.push(`${a.id}: a convoy anchor leaves the arena`);
  const legs = c.legs ?? [];
  if (legs.length !== c.anchors.length - 1)
    out.push(`${a.id}: the convoy has one leg between each pair of anchors`);
  for (const l of legs)
    if (l.obstruction && !holds.some((h) => h.id === l.obstruction && h.kind === 'clear'))
      out.push(`${a.id}: a convoy leg names unknown obstruction "${l.obstruction}"`);
  const repairs = (c.repairs ?? []).map((r) => r.id);
  if (new Set(repairs).size !== repairs.length) out.push(`${a.id}: a repair repeats`);
  const cases = c.cases ?? [];
  if (new Set(cases).size !== cases.length) out.push(`${a.id}: a case repeats`);
  if (cases.length > 0 && !a.recovery) out.push(`${a.id}: cases need a recovery node`);
  // M38c: the caravan carries seed crates only; the clinic truck carries marked cases only.
  if (cases.some((k) => k.startsWith('crate.') !== !!c.road))
    out.push(`${a.id}: the caravan carries seed crates, the clinic truck marked cases`);
  return out;
}

const VIEW_W = 1920;

/**
 * Validates a stage file (M9) and converts it. Every beat gets a quiet base arena (no
 * waves: the time between camera locks) and every camera lock an arena of its own, so the
 * encounter engine runs locks exactly like the M7 arenas. Those arenas are appended to the
 * arena table from index `firstArena` and marked `stage` (they are not Lab arenas).
 */
export function loadStage(
  source: string,
  kits: readonly string[],
  firstArena: number,
  file = 'stage.yaml',
  heroes: readonly string[] = [],
  /** M28: ids of every arena loaded before this stage (arena beats name one). */
  arenaIds: readonly string[] = [],
): { stage: unknown; arenas: unknown[] } {
  const d = validate(StageSchema, source, file) as Static<typeof StageSchema>;
  const problems: string[] = [];
  const seen = new Set<string>();
  const arenas: ArenaYaml[] = [];
  const beats = d.beats.map((b, bi) => {
    if (seen.has(b.id)) problems.push(`duplicate beat "${b.id}"`);
    seen.add(b.id);
    const inside = (what: string, x: number) => {
      if (x > b.width) problems.push(`${b.id}: ${what} is outside the beat`);
    };
    const base = firstArena + arenas.length;
    const shared = {
      name: b.name,
      area: b.area,
      width: b.width,
      ...(b.backdrop ? { backdrop: b.backdrop } : {}),
      ...(b.layout ? { layout: b.layout } : {}),
    };
    arenas.push({ id: `${d.id}.${b.id}`, ...shared, waves: [] as never });
    const locks = (b.locks ?? []).map((l, li) => {
      if (l.view + VIEW_W > b.width) problems.push(`${b.id}: lock ${li + 1} view leaves the beat`);
      inside(`lock ${li + 1}`, l.at);
      for (const w of l.waves)
        for (const e of w.enemies)
          if (e.x < l.view || e.x > l.view + VIEW_W)
            problems.push(`${b.id}: lock ${li + 1} enemy at ${e.x} starts outside its view`);
      const arena = firstArena + arenas.length;
      arenas.push({
        id: `${d.id}.${b.id}.${li + 1}`,
        ...shared,
        waves: l.waves,
        ...(l.weaponSpot ? { weaponSpot: l.weaponSpot } : {}),
        ...(l.devices ? { devices: l.devices } : {}),
        ...(l.surge ? { surge: l.surge } : {}),
        ...(l.substitutions ? { substitutions: l.substitutions } : {}),
      });
      return { at: l.at, view: l.view, arena };
    });
    for (let i = 1; i < locks.length; i += 1)
      if (locks[i]!.at <= locks[i - 1]!.at) problems.push(`${b.id}: locks must be in x order`);
    for (const p of b.pickups ?? []) inside('a pickup', p.x);
    for (const w of b.workers ?? []) inside('a worker', w.x);
    if ((b.pen || b.cache) && !(b.workers ?? []).length)
      problems.push(`${b.id}: a pen or cache needs workers`);
    if (b.clue) inside('the clue', b.clue.x);
    if (b.evidence) inside('the evidence', b.evidence.x);
    if ([b.corridor, b.room, b.arena].filter(Boolean).length > 1)
      problems.push(`${b.id}: a corridor or a room, not both (M28: nor an arena)`);
    const arenaBeat = b.arena ? arenaIds.indexOf(b.arena) : -1;
    if (b.arena && arenaBeat < 0) problems.push(`${b.id}: unknown arena "${b.arena}"`);
    if (b.arena && (b.locks ?? []).length > 0)
      problems.push(`${b.id}: an arena beat has no camera locks (the arena has waves)`);
    if (b.branch?.units && !b.arena)
      problems.push(`${b.id}: only an arena beat has protected units`);
    if (b.withdraw && !b.arena)
      problems.push(`${b.id}: only an arena beat has a rival to withdraw`);
    if ((b.corridor || b.room) && (b.locks ?? []).length > 0)
      problems.push(`${b.id}: a corridor or room beat has no camera locks (the room has waves)`);
    if (b.corridor && ((b.workers ?? []).length > 0 || b.clue || b.evidence || b.pickups?.length))
      problems.push(`${b.id}: a corridor beat holds no workers, clue, evidence or food`);
    if (b.branch?.workers && !(b.workers ?? []).length)
      problems.push(`${b.id}: the branch goal names workers the beat does not have`);
    if (b.branch?.clue && !b.clue)
      problems.push(`${b.id}: the branch goal names a record the beat does not have`);
    if (b.branch?.assets?.length && !b.room)
      problems.push(`${b.id}: only a room beat can keep Ledger assets`);
    return {
      id: b.id,
      name: b.name,
      area: b.area,
      backdrop: b.backdrop ?? 'layers',
      width: b.width,
      heroX: b.heroX ?? 300,
      layout: b.layout ?? '',
      checkpoint: b.checkpoint ?? false,
      objective: b.objective,
      base,
      locks,
      pickups: b.pickups ?? [],
      workers: (b.workers ?? []).map((w) => ({ x: w.x, z: w.z, look: w.look === 'b' ? 1 : 0 })),
      pen: b.pen ?? null,
      cache: b.cache ?? null,
      clue: b.clue ?? null,
      evidence: b.evidence ?? null,
      corridor: b.corridor ?? '',
      room: b.room ?? '',
      arena: arenaBeat,
      story: b.story ?? '',
      storyClear: b.storyClear ?? '',
      withdraw: b.withdraw ?? '',
      segment: b.segment ?? 0,
      branch: b.branch
        ? {
            id: b.branch.id,
            name: b.branch.name,
            artifact: b.branch.artifact,
            artifactName: b.branch.artifactName,
            workers: b.branch.workers ?? false,
            clue: b.branch.clue ?? false,
            units: b.branch.units ?? false,
            assets: b.branch.assets ?? [],
            keep: b.branch.keep === 'critical' ? 2 : 1,
            ...(b.branch.cases ? { cases: true } : {}),
            ...(b.branch.holds?.length ? { holds: [...b.branch.holds] } : {}),
          }
        : null,
      next: (b.next ?? (bi + 1 < d.beats.length ? [d.beats[bi + 1]!.id] : [])).map((id) => {
        const n = d.beats.findIndex((x) => x.id === id);
        if (n < 0) problems.push(`${b.id}: next beat "${id}" is unknown`);
        else if (n <= bi) problems.push(`${b.id}: next beat "${id}" must come later in the file`);
        return n;
      }),
    };
  });
  for (const [what, list] of [
    ['roster', d.roster ?? []],
    ['guest', d.guests ?? []],
  ] as const)
    for (const h of list)
      if (heroes.length > 0 && !heroes.includes(h)) problems.push(`unknown ${what} hero "${h}"`);
  // The stage ends on the sponsor evidence: a beat holds it exactly when no beat follows.
  for (const b of beats) {
    if (b.evidence && b.next.length > 0)
      problems.push(`${b.id}: only a final beat (no next beat) may hold the sponsor evidence`);
    if (!b.evidence && b.next.length === 0)
      problems.push(`${b.id}: a final beat must hold the sponsor evidence (the stage ends on it)`);
  }
  // Every beat can be reached from the first one.
  const reach = new Set([0]);
  for (let i = 0; i < beats.length; i += 1)
    if (reach.has(i)) for (const n of beats[i]!.next) if (n >= 0) reach.add(n);
  for (let i = 0; i < beats.length; i += 1)
    if (!reach.has(i)) problems.push(`${beats[i]!.id}: no beat leads here`);
  // The grade is a 100-point grade; caps name a category of it; ranks fall from S to B.
  const weights = d.grade.categories.reduce((n, c) => n + c.weight, 0);
  if (weights !== 100) problems.push(`grade weights add up to ${weights}, not 100`);
  const cats = new Set(d.grade.categories.map((c) => c.id));
  if (cats.size !== d.grade.categories.length) problems.push('grade category ids repeat');
  for (const cap of d.grade.caps ?? [])
    if (!cats.has(cap.category))
      problems.push(`grade cap names unknown category "${cap.category}"`);
  const r = d.grade.ranks;
  if (!(r.S > r.A && r.A > r.B)) problems.push('grade ranks must fall from S to A to B');
  if (r.C !== undefined && !(r.B > r.C)) problems.push('grade rank C must fall below B');
  if (d.beats.length === 0 && d.status !== 'planned') problems.push('a stage needs beats');
  // M36a: a ledger's assets and channels are each listed once.
  if (d.ledger) {
    const ids = d.ledger.assets.map((a) => a.id);
    const chans = d.ledger.assets.flatMap((a) => a.authority);
    if (new Set(ids).size !== ids.length) problems.push('ledger: an asset is listed twice');
    if (new Set(chans).size !== chans.length) problems.push('ledger: a channel is listed twice');
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  const c = d.continues;
  return {
    stage: {
      id: d.id,
      name: d.name,
      continues: [c.easy, c.medium, c.hard, c.extreme, c.ultimate],
      rules: d.rules,
      roster: d.roster ?? [],
      guests: d.guests ?? [],
      timePar: [...d.timePar],
      grade: {
        categories: d.grade.categories.map((c) => ({
          id: c.id,
          measure: c.measure,
          weight: c.weight,
          allowance: c.allowance ?? 3,
        })),
        ranks: [
          d.grade.ranks.S,
          d.grade.ranks.A,
          d.grade.ranks.B,
          ...(d.grade.ranks.C !== undefined ? [d.grade.ranks.C] : []),
        ],
        caps: (d.grade.caps ?? []).map((c) => ({ ...c })),
        cheat: d.grade.cheat ?? 'grade',
        conditionCaps: (d.grade.conditionCaps ?? []).map((c) => ({ ...c })),
        custodyCaps: (d.grade.custodyCaps ?? []).map((c) => ({ ...c })),
        ...(d.grade.ledgerCaps?.length
          ? { ledgerCaps: d.grade.ledgerCaps.map((c) => ({ ...c })) }
          : {}),
      },
      score: {
        ...d.score,
        branch: d.score.branch ?? 0,
        resolve: d.score.resolve ?? 0,
        forced: d.score.forced ?? 0,
        preservation: d.score.preservation ?? 0,
        difficulty: [...d.score.difficulty],
      },
      beats,
      epilogue: (d.epilogue ?? []).map((e) => ({ id: e.id, by: e.by ?? '' })),
      ...(d.branchBonus ? { branchBonus: d.branchBonus } : {}),
      ...(d.notApplicable?.length ? { notApplicable: [...d.notApplicable] } : {}),
      ...(d.status ? { status: d.status } : {}),
      ...(d.ledger ? { ledger: structuredClone(d.ledger) } : {}),
    },
    arenas: convertArenas(arenas, kits, file, true),
  };
}

/** Compiles one action; `index` maps action ids to indices (links), `all` holds the targets. */
function compileAction(
  a: ActionYaml,
  index: Map<string, number>,
  all: readonly ActionYaml[],
  pose: string,
): unknown {
  const active = Array.isArray(a.frames.active) ? a.frames.active : [a.frames.active];
  return {
    id: a.id,
    name: a.name,
    category: a.category,
    context: a.input.context,
    dir: DIR_CODE[a.input.dir],
    startup: a.frames.startup,
    active,
    recovery: a.frames.recovery,
    landing: a.frames.landing ?? false,
    blockstun: a.frames.blockstun ?? Math.max(6, a.reaction.hitstun - 4),
    hitbox: {
      x: fx(a.hitbox.x),
      w: fx(a.hitbox.w),
      y: fx(a.hitbox.y),
      h: fx(a.hitbox.h),
      depth: fx(a.hitbox.depth),
    },
    hurtbox: a.hurtbox ?? (a.category === 'low' ? 'low' : 'standing'),
    damage: a.damage,
    reaction: {
      kind: a.reaction.kind,
      hitstun: a.reaction.hitstun,
      push: fx(a.reaction.push),
      lift: fx(a.reaction.lift),
      airPop: fx(a.reaction.airPop),
      counterTrip: a.reaction.counterTrip ?? false,
    },
    stunDecayCost: a.costs.stun,
    damageScaleCost: a.costs.scale,
    starterProration: a.costs.starter ?? 0,
    juggleCost: a.costs.juggle ?? 0,
    guardCost: a.costs.guard ?? DEFAULT_GUARD_COST,
    meterGain: a.meter,
    meterDecay: a.costs.meterDecay ?? DEFAULT_METER_DECAY,
    slots: LOADOUT_CONTEXTS.includes(a.input.context)
      ? (a.slots ?? [a.input.dir]).map((d) => DIR_CODE[d])
      : [],
    catalogue: a.catalogue ?? false,
    armor: range(a.armor),
    invulnerable: range(a.invulnerable),
    hurtShift: a.hurtShift
      ? { from: a.hurtShift.from, to: a.hurtShift.to, x: fx(a.hurtShift.x) }
      : null,
    projectile: a.projectile ? { speed: fx(a.projectile.speed), life: a.projectile.life } : null,
    grab: a.grab
      ? {
          hold: a.grab.hold,
          escapeFrom: a.grab.escapeFrom,
          escapeWindow: a.grab.escapeWindow,
          restraint: a.grab.restraint ?? 0,
        }
      : null,
    bodyDamage: a.bodyDamage ?? 0,
    clash: a.clash ? CLASH_CODE[a.clash] : 0,
    disarmPower: a.disarmPower ?? 0,
    breakPower: a.breakPower ?? Math.trunc(a.damage / 2),
    pull: fx(a.pull),
    ammo: a.ammo ?? 0,
    armed: a.armed ?? 'default',
    moves: (a.moves ?? []).map((m) => ({
      from: m.from,
      to: m.to,
      forward: m.forward === undefined ? null : fx(m.forward),
      depth: fx(m.depth),
      depthFromInput: m.depthFrom === 'input',
      vy: m.vy === undefined ? null : fx(m.vy),
    })),
    convert: a.convert
      ? {
          to: index.get(a.convert.to)!,
          large: a.convert.large === undefined ? -1 : index.get(a.convert.large)!,
          unarmed: a.convert.unarmed ?? false,
        }
      : null,
    tags: [...(a.tags ?? [])].sort(),
    links: (a.links ?? []).map((l) => {
      const kind = LINK_KINDS.includes(l.to) ? l.to : 'action';
      const to = kind === 'action' ? index.get(l.to)! : -1;
      const target = kind === 'action' ? all[to] : undefined;
      const dir = l.input ?? (target ? target.input.dir : 'neutral');
      return {
        kind,
        to,
        dir: DIR_CODE[dir],
        category: l.category,
        onHit: l.on.includes('hit'),
        onGuard: l.on.includes('guard'),
        onWhiff: l.on.includes('whiff'),
        onPunish: l.on.includes('punish'),
        premium: l.premium ?? 0,
      };
    }),
    pose,
  };
}

/** Converts a validated hero into the simulation's HeroDef shape (fixed-point units). */
export function compileHero(hero: HeroYaml, kind: 'hero' | 'enemy' = 'hero'): unknown {
  const index = new Map(hero.actions.map((a, i) => [a.id, i]));
  return {
    id: hero.id,
    name: hero.name,
    bodyWidth: hero.bodyWidth,
    tags: [...(hero.tags ?? [])].sort(),
    // M32a: only historical heroes carry these (every earlier kit compiles as before).
    ...(hero.access ? { access: hero.access } : {}),
    ...(hero.guest ? { guest: hero.guest } : {}),
    // M38a: only the Wayfarer Watch founders carry these.
    ...(hero.package ? { package: hero.package } : {}),
    ...(hero.planned ? { planned: hero.planned } : {}),
    ...(hero.storyAfter ? { storyAfter: hero.storyAfter } : {}),
    ...(hero.health !== undefined ? { health: hero.health } : {}),
    actions: hero.actions.map((a) =>
      compileAction(a, index, hero.actions, `${kind}.${hero.id}.pose.${a.category}.${a.id}`),
    ),
    recipes: (hero.recipes ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      family: r.family,
      tags: [...(r.tags ?? [])],
      steps: r.steps.map((step) =>
        step === 'jump'
          ? { jump: true, any: [] }
          : { jump: false, any: step.split('|').map((id) => index.get(id)!) },
      ),
      counterHit: r.setup?.counterHit ?? false,
    })),
  };
}

/**
 * Parses and validates one weapon file. `heroes` are the roster ids its affinity may name.
 * Throws HeroDataError with every problem listed.
 */
export function loadWeapon(
  source: string,
  file = 'weapon.yaml',
  heroes: readonly string[] = [],
): WeaponYaml {
  const raw: unknown = parse(source);
  const errors = [...Value.Errors(WeaponSchema, raw)].map(
    (e) => `${file}: ${e.path || '/'} ${e.message}`,
  );
  if (errors.length > 0) throw new HeroDataError(errors.slice(0, 10).join('\n'));
  const w = raw as WeaponYaml;
  const problems: string[] = [];
  const ids = new Map<string, ActionYaml>();
  const slots = new Map<string, string>();
  for (const a of w.actions) {
    if (ids.has(a.id)) problems.push(`duplicate action id "${a.id}"`);
    ids.set(a.id, a);
    if (a.replaces) problems.push(`"${a.id}": only affinity actions replace core actions`);
    if ((a.category === 'weaponThrow') !== (a.input.context === 'weaponThrow'))
      problems.push(`"${a.id}": weapon throws use category and context weaponThrow together`);
    if (a.input.context === 'chain') continue;
    // M18: a firearm's empty-state strike shares the input of the shot it replaces.
    if (a.tags?.includes('whenEmpty')) continue;
    const dirs = a.input.dir === 'vertical' ? ['up', 'down'] : [a.input.dir];
    for (const d of dirs) {
      const key = `${a.input.context}/${d}`;
      const other = slots.get(key);
      if (other) problems.push(`"${a.id}" and "${other}" both use input ${key}`);
      slots.set(key, a.id);
    }
  }
  const throws = w.actions.filter((a) => a.category === 'weaponThrow');
  if (throws.length !== 1 || throws[0]!.input.dir !== 'neutral')
    problems.push('needs exactly one weapon throw (context weaponThrow, dir neutral)');
  const melee = MELEE_CLASSES.includes(w.class) && w.debris !== 'light';
  if (melee && !slots.has('neutral/neutral'))
    problems.push('a melee weapon needs a neutral starter (context neutral, dir neutral)');
  if (w.class === 'firearm') {
    // M18: a shot that spends rounds, an optional empty-state strike on the same input, a throw.
    // M36b (Stage 6 §17.2): angled variants (dir up and down) of the shot spend the same
    // rounds from the same magazine; they never add any.
    const shots = w.actions.filter((a) => a.ammo && a.input.dir === 'neutral');
    const angled = w.actions.filter((a) => a.ammo && a.input.dir !== 'neutral');
    const empty = w.actions.filter((a) => a.tags?.includes('whenEmpty'));
    if (shots.length !== 1) problems.push('a firearm needs exactly one action that spends rounds');
    if (empty.length > 1) problems.push('a firearm has at most one whenEmpty action');
    if (w.actions.length !== 1 + shots.length + angled.length + empty.length)
      problems.push('a firearm has only its shot, an optional whenEmpty strike and its throw');
    const shot = shots[0];
    for (const v of angled)
      if (
        !shot ||
        (v.input.dir !== 'up' && v.input.dir !== 'down') ||
        v.input.context !== shot.input.context ||
        v.ammo !== shot.ammo
      )
        problems.push(
          `"${v.id}": an angled shot is the shot's input up or down and spends as much`,
        );
    for (const e of empty)
      if (
        shot &&
        (e.input.context !== shot.input.context || e.input.dir !== shot.input.dir || e.ammo)
      )
        problems.push(`"${e.id}": a whenEmpty strike uses the shot's input and spends no rounds`);
  } else if (!melee && w.actions.length !== 1)
    problems.push('only melee weapons have a Weapon Core');
  if (w.fire && w.class !== 'firearm') problems.push('only firearms have a fire cost');
  if ((w.class === 'provision') !== Boolean(w.provision))
    problems.push('a provision (and only a provision) has a provision block');
  // M34b: an objective item (and only one) has an objective block; it is never a weapon.
  if ((w.class === 'objective') !== Boolean(w.objective))
    problems.push('an objective item (and only one) has an objective block');
  if (w.class === 'objective' && (w.never || w.pulls || w.opens || w.redirects || w.guard))
    problems.push('an objective item has no tool rules');
  if (w.heat && w.class !== 'firearm') problems.push('only firearms have heat');
  if (w.blast && w.class !== 'recoverableThrown')
    problems.push('only recoverableThrown items have a blast');
  if (w.integrity.critical > w.integrity.worn || w.integrity.worn > w.integrity.max)
    problems.push('integrity thresholds must satisfy critical <= worn <= max');
  // M37b: the Salvage Pry Bar is a Guard tool (The Vanishing Survey §16.2): a melee weapon
  // may lower the guard's Defense cost too.
  if (w.guard && w.class !== 'guardModifier' && w.class !== 'temporaryMelee')
    problems.push('only guardModifier items and melee tools modify the guard');
  for (const a of w.actions) {
    if (a.ammo && !w.ammo) problems.push(`"${a.id}": spends ammunition the weapon does not carry`);
  }
  const check = (a: ActionYaml) => {
    for (const l of a.links ?? []) {
      if (!LINK_KINDS.includes(l.to) && !ids.has(l.to))
        problems.push(`"${a.id}" links to unknown action "${l.to}"`);
    }
  };
  for (const a of w.actions) check(a);
  for (const [hero, list] of Object.entries(w.affinity ?? {})) {
    if (heroes.length > 0 && !heroes.includes(hero))
      problems.push(`affinity names unknown hero "${hero}"`);
    for (const a of list) {
      const core = a.replaces ? ids.get(a.replaces) : undefined;
      if (!core) {
        problems.push(`${hero} affinity "${a.id}" must replace a core action`);
        continue;
      }
      if (core.input.context !== a.input.context || core.input.dir !== a.input.dir)
        problems.push(`${hero} affinity "${a.id}" must keep the input of "${core.id}"`);
      check(a);
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return w;
}

const RESPONSES = [
  'blockable',
  'exactDeflectable',
  'counterReturnable',
  'strikeDeflectable',
  'catchable',
] as const;

/** Converts a validated weapon into the simulation's WeaponDef shape. */
export function compileWeapon(w: WeaponYaml): unknown {
  const index = new Map(w.actions.map((a, i) => [a.id, i]));
  const pose = (a: ActionYaml) => `weapon.${w.id}.pose.${a.category}.${a.id}`;
  return {
    id: w.id,
    name: w.name,
    class: w.class,
    hands: w.hands,
    debris: w.debris ?? 'none',
    melee: MELEE_CLASSES.includes(w.class) && w.debris !== 'light',
    integrity: { deflect: 0, ...w.integrity },
    gripResistance: w.gripResistance,
    ammo: w.ammo ?? 0,
    fire: { defenseCost: w.fire?.defenseCost ?? 0 },
    pickup: w.pickup,
    hazardDestructible: w.hazardDestructible ?? false,
    guardCostPercent: w.guard?.costPercent ?? 100,
    throw: {
      speed: fx(w.throw.speed),
      lift: fx(w.throw.lift),
      consumed: w.throw.consumed ?? false,
      ...Object.fromEntries(RESPONSES.map((r) => [r, w.throw.responses.includes(r)])),
    },
    opens: w.opens ?? [],
    redirects: w.redirects ?? [],
    bossOnly: w.bossOnly ?? false,
    ...(w.as
      ? { as: Object.fromEntries(Object.entries(w.as).sort(([a], [b]) => a.localeCompare(b))) }
      : {}),
    ...(w.spares ? { spares: true } : {}),
    ...(w.art
      ? { art: Object.fromEntries(Object.entries(w.art).sort(([a], [b]) => a.localeCompare(b))) }
      : {}),
    ...(w.never ? { never: [...w.never] } : {}),
    ...(w.pulls ? { pulls: [...w.pulls] } : {}),
    restrict: {
      jump: w.restrict?.jump ?? false,
      grab: w.restrict?.grab ?? false,
      mount: w.restrict?.mount ?? false,
      carry: w.restrict?.carry ?? false,
      speed: w.restrict?.speed ?? 100,
    },
    heat: w.heat ?? null,
    blast: w.blast
      ? {
          fuse: w.blast.fuse,
          hw: fx(w.blast.hw),
          hd: fx(w.blast.hd),
          damage: w.blast.damage,
          defense: w.blast.defense,
          stun: w.blast.stun,
          push: fx(w.blast.push),
        }
      : null,
    provision: w.provision ?? null,
    ...(w.carryMax ? { carryMax: w.carryMax } : {}),
    ...(w.objective ? { objective: { ...w.objective } } : {}),
    actions: w.actions.map((a) => compileAction(a, index, w.actions, pose(a))),
    affinity: Object.entries(w.affinity ?? {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hero, list]) => ({
        hero,
        actions: list.map((a) => ({
          replaces: index.get(a.replaces!)!,
          action: compileAction(a, index, w.actions, `weapon.${w.id}.pose.${hero}.${a.id}`),
        })),
      })),
  };
}

// --- M8 same-device co-op ---------------------------------------------------------------

const Tag = T.String({ pattern: '^[a-z][A-Za-z0-9]*$' });
const TargetState = T.Union([T.Literal('airborne'), T.Literal('stagger'), T.Literal('down')]);
const STATE_CODE = { airborne: 1, stagger: 2, down: 3 } as const;
const Reach = T.Object(
  { x: T.Integer({ minimum: 1, maximum: 2000 }), z: T.Integer({ minimum: 1, maximum: 1000 }) },
  { additionalProperties: false },
);

/**
 * Co-op rules (F&D §6.5, §6.7; roadmap guardrails M8): handoff states keyed by sender and
 * receiver action tags, team finishers keyed by hero tags, and the tagged co-op actions.
 */
export const CoopSchema = T.Object(
  {
    handoff: T.Object(
      {
        preBuffer: T.Integer({ minimum: 0, maximum: 20 }),
        states: T.Array(
          T.Object(
            {
              tag: Tag,
              state: TargetState,
              window: Frame1,
              receivers: T.Array(Tag, { minItems: 1 }),
              /**
               * M16 authored pair route (Reciprocal Handoffs): opens only when the sender and
               * the partner carry these hero tags (sender first); named in the Lab.
               */
              route: T.Optional(
                T.Object(
                  { id: KitId, name: T.String({ minLength: 1 }), pair: T.Tuple([Tag, Tag]) },
                  { additionalProperties: false },
                ),
              ),
            },
            { additionalProperties: false },
          ),
          { minItems: 1 },
        ),
      },
      { additionalProperties: false },
    ),
    teamFinishers: T.Array(
      T.Object(
        {
          id: KitId,
          name: T.String({ minLength: 1 }),
          pair: T.Tuple([Tag, Tag]),
          targets: T.Array(TargetState, { minItems: 1 }),
          move: KitId,
          range: Reach,
          place: T.Integer({ minimum: 0, maximum: 1000 }),
          cost: T.Integer({ minimum: 0, maximum: 100 }),
          confirm: Frame1,
          minScale: T.Integer({ minimum: 0, maximum: 100 }),
          /**
           * M16: a boss whose Resolve holds may still be the target; it then takes the
           * coordinated strikes as Resolve pressure (a flinch), not the full lift.
           */
          bossStrike: T.Optional(T.Boolean()),
          /**
           * M32a: matched before every other row (appended rows keep the earlier indices;
           * Two Defenders wins over the generic Confluence row for Sheng and Liang).
           */
          first: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
    coopActions: T.Array(
      T.Union([
        T.Object(
          {
            id: KitId,
            kind: T.Literal('release'),
            reach: Reach,
            recovery: Frames,
          },
          { additionalProperties: false },
        ),
        T.Object(
          { id: KitId, kind: T.Union([T.Literal('interrupt'), T.Literal('assist')]), tag: Tag },
          { additionalProperties: false },
        ),
      ]),
    ),
  },
  { additionalProperties: false },
);
export type CoopYaml = Static<typeof CoopSchema>;

/**
 * Validates coop.yaml against the hero kits: every sender or receiver tag on a hero action
 * is declared, every hero a finisher pairs has that finisher's team move, and each kind of
 * co-op action exists once.
 */
export function loadCoop(
  source: string,
  heroes: readonly HeroYaml[],
  file = 'coop.yaml',
): CoopYaml {
  const c = validate(CoopSchema, source, file) as CoopYaml;
  const problems: string[] = [];
  const senders = new Set(c.handoff.states.map((s) => s.tag));
  const receivers = new Set(c.handoff.states.flatMap((s) => s.receivers));
  for (const h of heroes)
    for (const a of h.actions)
      for (const t of a.tags ?? []) {
        if (t.startsWith('handoff') && !senders.has(t))
          problems.push(`${h.id}/${a.id}: handoff tag ${t} is not declared`);
        if (t.startsWith('receive') && !receivers.has(t))
          problems.push(`${h.id}/${a.id}: receiver tag ${t} is not declared`);
      }
  for (const s of c.handoff.states) {
    if (!s.route) continue;
    for (const t of s.route.pair)
      if (!heroes.some((h) => (h.tags ?? []).includes(t)))
        problems.push(`handoff route "${s.route.id}": no hero carries tag ${t}`);
  }
  const ids = new Set<string>();
  for (const f of c.teamFinishers) {
    if (ids.has(f.id)) problems.push(`duplicate team finisher "${f.id}"`);
    ids.add(f.id);
    const paired = heroes.filter((h) => f.pair.some((t) => (h.tags ?? []).includes(t)));
    if (paired.length === 0)
      problems.push(`team finisher "${f.id}": no hero carries its pair tags`);
    for (const h of paired) {
      const move = h.actions.find((a) => a.id === f.move);
      if (!move || move.category !== 'team')
        problems.push(`team finisher "${f.id}": ${h.id} has no team move "${f.move}"`);
    }
  }
  for (const kind of ['release', 'interrupt', 'assist'])
    if (c.coopActions.filter((a) => a.kind === kind).length !== 1)
      problems.push(`exactly one co-op action of kind ${kind} is needed`);
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return c;
}

/** Converts coop.yaml to the simulation's CoopDef (fixed point, state codes). */
export function compileCoop(c: CoopYaml): unknown {
  return {
    preBuffer: c.handoff.preBuffer,
    handoffs: c.handoff.states.map((s) => ({
      tag: s.tag,
      state: STATE_CODE[s.state],
      window: s.window,
      receivers: [...s.receivers].sort(),
      route: s.route ? { id: s.route.id, name: s.route.name, pair: [...s.route.pair] } : null,
    })),
    finishers: c.teamFinishers.map((f) => ({
      id: f.id,
      name: f.name,
      pair: [...f.pair],
      targets: f.targets.map((t) => STATE_CODE[t]),
      move: f.move,
      rangeX: fx(f.range.x),
      rangeZ: fx(f.range.z),
      place: fx(f.place),
      cost: f.cost,
      confirm: f.confirm,
      minScale: f.minScale,
      bossStrike: f.bossStrike ?? false,
      ...(f.first ? { first: true } : {}),
    })),
    actions: c.coopActions.map((a) =>
      a.kind === 'release'
        ? {
            id: a.id,
            kind: a.kind,
            tag: '',
            reachX: fx(a.reach.x),
            reachZ: fx(a.reach.z),
            recovery: a.recovery,
          }
        : { id: a.id, kind: a.kind, tag: a.tag, reachX: 0, reachZ: 0, recovery: 0 },
    ),
  };
}

// --- M11 progression ---------------------------------------------------------------------

const ContentId = T.String({ pattern: '^[a-z0-9]+(\\.[a-z0-9-]+)+$' });
const Credits = T.Integer({ minimum: 0, maximum: 100000 });
const RankLetter = T.Union([T.Literal('S'), T.Literal('A'), T.Literal('B'), T.Literal('C')]);
const GOAL_NAMES = [
  'walk',
  'jump',
  'dash',
  'recipe',
  'guard',
  'exact',
  'counter',
  'special',
  'ultimate',
  // M21 drill goals, read from the drill room's own records.
  'reciprocal',
  'teamFinisher',
  'pursuitControl',
  'pursuitSave',
  'firearmShot',
  'grenadeReturn',
  'disarm',
  'repair',
  'containerOpen',
  'callBreak',
  'breachStop',
  // M28 Stage 3 drill goals.
  'rescue',
  'redirect',
  // M31c Stage 4 drill goals.
  'interrupt',
  'escape',
  'breaker',
  // M35a core goals (review 24 check 3), read from records the yard already keeps.
  'depth',
  'pickup',
  'eat',
  'aerial',
  'low',
  'ground',
  'throw',
  'weaponHit',
  'technique',
  // M35b package goals (review 24 check 3), each read from a record its room already keeps.
  'impact',
  'fragment',
  'hazardGuard',
  'coopRedirect',
  'handoff',
  'stabilize',
  'shelter',
  'debrisRedirect',
  'evacuate',
  'restrain',
  'hookControl',
  'gateInterrupt',
  'barrierClear',
  'caseRecover',
  'repairGuard',
  'safeDismount',
  // M37d Survey Recovery Drill goals (Vanishing Survey §26), each read from the room's record.
  'caseVerify',
  'caseTag',
  'caseIntact',
  'groupClear',
  'liftStop',
] as const;
const GoalName = T.Union(GOAL_NAMES.map((g) => T.Literal(g)));
const StageRef = T.String({ pattern: '^stage[0-9]+$' });
/** M21 unlock rules of Museum, Dossier and research entries. */
const MuseumUnlock = T.Union([
  T.Literal('always'),
  T.Literal('start'),
  T.Literal('complete'),
  T.Literal('open'),
  T.Object({ branch: KitId }, { additionalProperties: false }),
  // M36e: every one of these optional branches completed in one finished run (Renewal through
  // Cooperation needs both Stage 6 branches).
  T.Object(
    { allBranches: T.Array(KitId, { minItems: 2, maxItems: 4 }) },
    { additionalProperties: false },
  ),
  // M39e: any one of these optional branches completed (Stage 7's Forum Public History Exhibit).
  T.Object(
    { anyBranch: T.Array(KitId, { minItems: 2, maxItems: 4 }) },
    { additionalProperties: false },
  ),
  // M30: unlocked by a Curated Mission's clear (and, with `branch`, its completed branch).
  T.Object(
    {
      mission: T.String({ pattern: '^[a-z]+\\.[a-z0-9.-]+$' }),
      branch: T.Optional(KitId),
      // M33b: any one of these completed branches (the Reedwater archive: either branch).
      anyBranch: T.Optional(T.Array(KitId, { minItems: 2, maxItems: 4 })),
      // M37d: every one of these branches completed in one run (the restored Hazard Atlas).
      allBranches: T.Optional(T.Array(KitId, { minItems: 2, maxItems: 4 })),
    },
    { additionalProperties: false },
  ),
]);
const RUN_STATS = [
  'bestHits',
  'revives',
  'allClues',
  'reciprocal',
  'accord',
  'calls',
  'callsBroken',
  'callsUnbroken',
  'breachesStopped',
  'breachesDone',
  'grenadeDamage',
] as const;
const LessonPhase = T.Object(
  {
    goals: T.Array(GoalName, { minItems: 1, maxItems: 4 }),
    count: T.Integer({ minimum: 1, maximum: 10 }),
    frames: T.Integer({ minimum: 0, maximum: 36000 }),
  },
  { additionalProperties: false },
);

const ProgressionYaml = T.Object(
  {
    bands: T.Object(
      { low: Credits, medium: Credits, high: Credits },
      { additionalProperties: false },
    ),
    payout: T.Object(
      {
        completion: Credits,
        difficulty: T.Tuple([Credits, Credits, Credits, Credits, Credits]),
        rank: T.Object(
          { C: Credits, B: Credits, A: Credits, S: Credits },
          { additionalProperties: false },
        ),
        once: T.Object(
          {
            firstClear: Credits,
            firstRank: T.Object(
              { B: Credits, A: Credits, S: Credits },
              { additionalProperties: false },
            ),
            allClues: Credits,
          },
          { additionalProperties: false },
        ),
        academy: T.Object(
          { certified: Credits, mastered: Credits },
          { additionalProperties: false },
        ),
        masteryLevel: Credits,
      },
      { additionalProperties: false },
    ),
    mastery: T.Object(
      {
        clear: Credits,
        perRank: Credits,
        perLevel: T.Integer({ minimum: 1, maximum: 100000 }),
        maxLevel: T.Integer({ minimum: 1, maximum: 100 }),
      },
      { additionalProperties: false },
    ),
    store: T.Array(
      T.Object(
        {
          id: ContentId,
          group: T.Union([
            T.Literal('wardrobe'),
            T.Literal('training'),
            T.Literal('technique'),
            T.Literal('collection'),
          ]),
          hero: T.Optional(KitId),
          kind: T.Union([
            T.Literal('special'),
            T.Literal('ultimate'),
            T.Literal('outfit'),
            T.Literal('badge'),
          ]),
          action: T.Optional(KitId),
          name: T.Optional(T.String({ minLength: 1 })),
          tint: T.Optional(T.String({ pattern: '^#[0-9a-f]{6}$' })),
          band: T.Union([T.Literal('low'), T.Literal('medium'), T.Literal('high')]),
          reveal: T.Union([
            T.Literal('always'),
            T.Object({ clear: ContentId }, { additionalProperties: false }),
            // M21: visible once a campaign stage is open (Stage 2's outfits and moves).
            T.Object({ open: StageRef }, { additionalProperties: false }),
          ]),
          requires: T.Optional(
            T.Object({ achievement: ContentId }, { additionalProperties: false }),
          ),
          mastery: T.Optional(T.Integer({ minimum: 1, maximum: 100 })),
          /** M28: a Coming-soon preview (the DLC outfits): shown with its art, no price. */
          soon: T.Optional(T.Boolean()),
        },
        { additionalProperties: false },
      ),
    ),
    achievements: T.Array(
      T.Object(
        {
          id: ContentId,
          group: T.Union(
            [
              'story',
              'stageMastery',
              'heroMastery',
              'combatTechnique',
              'discovery',
              'coop',
              'academy',
              'difficulty',
              // M41d (RO-18): the Random Operations group.
              'operations',
            ].map((g) => T.Literal(g)),
          ),
          name: T.String({ minLength: 1 }),
          credits: Credits,
          narrative: T.Optional(T.Boolean()),
          /**
           * M31b (Stage 4 §15, §18.2): Assisted aids that disable this achievement
           * (protection, road, grapple); the other aids leave it available.
           */
          aids: T.Optional(
            T.Array(T.Union([T.Literal('protection'), T.Literal('road'), T.Literal('grapple')]), {
              maxItems: 3,
            }),
          ),
          /**
           * M32b (Stage 5 §15.3): never earned by a run that used a continue (the Continued
           * boundary); default false.
           */
          unbroken: T.Optional(T.Boolean()),
          rule: T.Object(
            {
              kind: T.Union(
                [
                  'clear',
                  'heroes',
                  'stat',
                  'academy',
                  // M21 Stage 2 rules (spec §14.1).
                  'preservation',
                  'response',
                  'stats',
                  'capture',
                  'branch',
                  'branches',
                  // M28 Stage 3 rules (spec §22.3).
                  'rescues',
                  'steady',
                  'dossier',
                  // M30 Storm over Qinglan rules (spec §18).
                  'recoveries',
                  'brake',
                  // M31b Stage 4 rules (spec §15): no breach (Unbroken Chain), no
                  // disruption (Safe Testimony).
                  'chain',
                  'testimony',
                  // M32b Stage 5 rules (spec §15.2): every People group Secure, every
                  // reserve category secured, no forced ride dismount and the wagon never
                  // Critical, Rovan bound after an Exact Block and a Counter.
                  'people',
                  'reserve',
                  'alarm',
                  'bound',
                  // M33b Reedwater rules (spec §21): all three escape assets Disabled, every
                  // zone undisrupted with S-band collateral, the gate interrupted with the deck
                  // unharmed, a partner defended during a restraint (co-op).
                  'routes',
                  'passage',
                  'gate',
                  'guardians',
                  // M34d Medicine Road rule (spec §19.3): all six seals Intact, both repairs
                  // Completed, the truck Roadworthy or Stabilized.
                  'seals',
                  // M36e Stage 6 rules (spec §24.1): the three corridors and a Protected
                  // Bridge, all five assets Protected, every escort stopped with every bike
                  // kept, the Reversal Chain awarded.
                  'lanes',
                  'renewal',
                  'pursuit',
                  'reversed',
                  // M37d Vanishing Survey rules (spec §23): every genuine item Intact, no wrong
                  // mark, every market group Cleared without harm, the last lift stopped.
                  'intact',
                  'trail',
                  'market',
                  'lift',
                  // M38d The Road Between rule (spec §13): no property damaged and every
                  // racket member and Ren Qiao in custody.
                  'cleanHands',
                  // M39e Stage 7 rules (spec §17): the three ledgers Preserved, the three
                  // mandatory groups Protected, the three property ledgers Protected, no purge
                  // step and Silas in live custody.
                  'nothingErased',
                  'everyVoiceSafe',
                  'publicTrust',
                  'lastRedaction',
                  // M40f Stage 8 rules (spec §19): every mandatory cohort Secure, Archive
                  // Complete, all four property ledgers Protected, and the three designated
                  // answers with Rhea's live capture in one attempt.
                  'everyoneReturns',
                  'fullAccount',
                  'peaceWithoutRuin',
                  'everyVector',
                  // M41d Random Operations (RO-18, settled by recordOperationRun): a Defeat
                  // clear, a Safeguard clear in the top band, both objectives on Hard or
                  // higher, a clear of an operation opened from a code or a file.
                  'opsLineHeld',
                  'opsHelpArrived',
                  'opsSeasoned',
                  'opsSharedDuty',
                ].map((k) => T.Literal(k)),
              ),
              content: T.Optional(ContentId),
              rank: T.Optional(RankLetter),
              difficulty: T.Optional(T.Union(DIFFICULTY_ORDER.map((d) => T.Literal(d)))),
              count: T.Optional(T.Integer({ minimum: 1, maximum: 100 })),
              stat: T.Optional(T.Union(RUN_STATS.map((x) => T.Literal(x)))),
              /** M21: every listed run counter within its bounds (kind stats). */
              all: T.Optional(
                T.Array(
                  T.Object(
                    {
                      stat: T.Union(RUN_STATS.map((x) => T.Literal(x))),
                      min: T.Optional(T.Integer({ minimum: 0, maximum: 100000 })),
                      max: T.Optional(T.Integer({ minimum: 0, maximum: 100000 })),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 1, maxItems: 6 },
                ),
              ),
              /** M21: Preservation grade id (kind preservation). */
              grade: T.Optional(T.String({ pattern: '^[a-z]+$' })),
              /** M21: most mounted rewinds allowed (kind response). */
              rewinds: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
              /** M21 capture rules: route, how the gun was lost, least rounds left, and
               * whether a completed Scorched Claim is allowed. */
              route: T.Optional(T.Union([T.Literal('surrender'), T.Literal('forced')])),
              gun: T.Optional(
                T.Union([T.Literal('disarmed'), T.Literal('broken'), T.Literal('emptied')]),
              ),
              rounds: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
              scorch: T.Optional(T.Boolean()),
              /** M21: branch id (kind branch). */
              branch: T.Optional(KitId),
              /** M28: Sponsor Dossier page that must be opened (kind dossier). */
              entry: T.Optional(ContentId),
              min: T.Optional(T.Integer({ minimum: 1, maximum: 100000 })),
              coop: T.Optional(T.Boolean()),
              state: T.Optional(T.Union([T.Literal('certified'), T.Literal('mastered')])),
              /**
               * M35b (kind academy, plan decision 11): `courses` one lesson at `state` in each of
               * the seven courses; `route` every lesson of the package `route`; `drills` every
               * open drill package; `open` every open lesson that has a Mastery Goal.
               */
              scope: T.Optional(
                T.Union([
                  T.Literal('courses'),
                  T.Literal('route'),
                  T.Literal('drills'),
                  T.Literal('open'),
                ]),
              ),
              academyRoute: T.Optional(ContentId),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    academy: T.Array(
      T.Object(
        {
          id: ContentId,
          name: T.String({ minLength: 1 }),
          /** M35a (AC-6): `false` records the learning states but pays no Credits. */
          credits: T.Optional(T.Boolean()),
          /** M35a (AC-5): a guest hero is offered here before the unlock (no Mastery). */
          guestOnly: T.Optional(T.Boolean()),
          /**
           * M38a (review 30 check 4): heroes this package never offers (a playable Kael in
           * `academy.kael-matchup` would fight himself).
           */
          excludeHeroes: T.Optional(T.Array(KitId, { minItems: 1, maxItems: 4 })),
          /**
           * M35b (plan decision 1): when the package opens on a profile. `start` (first
           * launch, the default), a campaign stage open (`stage`) or completed (`complete`), a
           * Curated Mission open on the Hub (`mission`), or a guest hero unlocked (`hero`).
           */
          opens: T.Optional(
            T.Union([
              T.Literal('start'),
              T.Object({ stage: StageRef }, { additionalProperties: false }),
              T.Object({ complete: StageRef }, { additionalProperties: false }),
              T.Object({ mission: ContentId }, { additionalProperties: false }),
              T.Object({ hero: KitId }, { additionalProperties: false }),
              // M37d: a Curated Mission cleared on the profile.
              T.Object({ cleared: ContentId }, { additionalProperties: false }),
            ]),
          ),
          lessons: T.Array(
            T.Object(
              {
                id: ContentId,
                course: T.Union(
                  [
                    'orientation',
                    'foundations',
                    'defense',
                    'conversion',
                    'resources',
                    'specialization',
                    'mastery',
                  ].map((c) => T.Literal(c)),
                ),
                name: T.String({ minLength: 1 }),
                demo: T.Optional(KitId),
                recipe: T.Optional(KitId),
                trainer: T.Optional(T.Boolean()),
                meter: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
                /** M21: the lesson's fixed hero (else the Academy's chosen hero). */
                hero: T.Optional(KitId),
                /** M35a (AC-5): a fixed short list of heroes to choose from. */
                heroes: T.Optional(T.Array(KitId, { minItems: 2, maxItems: 4 })),
                /** M35a: the technique (action id) the `technique` goal reads. */
                technique: T.Optional(KitId),
                /**
                 * M35b: a second hero joins the lesson: Player 2 in same-device co-op, else the
                 * demonstration partner (a scripted helper in slot 2; plan decisions 3 to 5, 8).
                 */
                partner: T.Optional(T.Boolean()),
                /** M35b: training partners who attack in a yard lesson (`trainer`: 1). */
                attackers: T.Optional(T.Integer({ minimum: 1, maximum: 2 })),
                /** M35b: the yard's floor weapons are out (weapon and pick-up lessons). */
                armory: T.Optional(T.Boolean()),
                /**
                 * M35b: a tool laid beside the hero for the lesson (the Hook Pole on Runoff Road,
                 * which the mission carries in from the yard).
                 */
                loan: T.Optional(KitId),
                /** M35b: provisions lie on the yard floor beside the hero (the pick-up lesson). */
                provisions: T.Optional(T.Boolean()),
                /** M35a (AC-11): where a lesson without a drill runs (default the yard). */
                place: T.Optional(T.Union([T.Literal('yard'), T.Literal('mill')])),
                /** M21 drill: a Stage 2 test room, a corridor, or a showcase with its partner. */
                drill: T.Optional(
                  T.Object(
                    {
                      room: T.Optional(KitId),
                      corridor: T.Optional(KitId),
                      showcase: T.Optional(KitId),
                      /** M28: an arena (a Stage 3 encounter or a Combat Lab room). */
                      arena: T.Optional(KitId),
                    },
                    { additionalProperties: false },
                  ),
                ),
                guided: T.Array(GoalName, { minItems: 1, maxItems: 4 }),
                trial: LessonPhase,
                mastery: LessonPhase,
              },
              { additionalProperties: false },
            ),
            { minItems: 1 },
          ),
        },
        { additionalProperties: false },
      ),
    ),
    campaign: T.Array(
      T.Object(
        {
          id: StageRef,
          content: ContentId,
          opens: T.Optional(T.Object({ complete: StageRef }, { additionalProperties: false })),
          whatsNew: T.Optional(T.Array(KitId, { minItems: 1, maxItems: 10 })),
          /** M36a: a stage shown on the stage select that cannot launch yet (Stage 6 frame). */
          status: T.Optional(T.Union([T.Literal('available'), T.Literal('planned')])),
          titleScreen: T.Object(
            {
              clip: T.String({ minLength: 1 }),
              still: T.String({ minLength: 1 }),
              menuBg: T.String({ minLength: 1 }),
              music: T.Object(
                { cue: T.String({ minLength: 1 }), state: T.String({ minLength: 1 }) },
                { additionalProperties: false },
              ),
            },
            { additionalProperties: false },
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    museum: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^[a-z]+\\.[a-z0-9.-]+$' }),
          section: T.Union(
            ['picture', 'cinema', 'music', 'sound', 'collection'].map((x) => T.Literal(x)),
          ),
          stage: StageRef,
          asset: T.String({ minLength: 1 }),
          unlock: MuseumUnlock,
        },
        { additionalProperties: false },
      ),
    ),
    dossier: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^[a-z]+\\.[a-z0-9-]+$' }),
          /** M28: a `page` is a document the player opens (its picture and text). */
          kind: T.Union([T.Literal('fact'), T.Literal('theory'), T.Literal('page')]),
          stage: StageRef,
          asset: T.Optional(T.String({ minLength: 1 })),
          unlock: MuseumUnlock,
        },
        { additionalProperties: false },
      ),
    ),
    research: T.Object(
      {
        milestones: T.Array(
          T.Object(
            {
              id: KitId,
              complete: T.Optional(T.Object({ stage: StageRef }, { additionalProperties: false })),
            },
            { additionalProperties: false },
          ),
          { minItems: 1 },
        ),
        inputs: T.Array(
          T.Object(
            { id: KitId, milestone: KitId, stage: StageRef, unlock: MuseumUnlock },
            { additionalProperties: false },
          ),
        ),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);
type ProgressionYaml = Static<typeof ProgressionYaml>;

/** M21: an unlock rule as data: { kind, branch } (branch only for branch rules). */
function unlockOf(u: Static<typeof MuseumUnlock>): {
  kind: string;
  branch: string | null;
  mission?: string;
  anyBranch?: string[];
  allBranches?: string[];
} {
  if (typeof u === 'string') return { kind: u, branch: null };
  if ('mission' in u)
    return {
      kind: 'mission',
      branch: u.branch ?? null,
      mission: u.mission,
      ...(u.anyBranch ? { anyBranch: [...u.anyBranch] } : {}),
      ...(u.allBranches ? { allBranches: [...u.allBranches] } : {}),
    };
  if ('allBranches' in u)
    return { kind: 'branch', branch: u.allBranches[0]!, allBranches: [...u.allBranches] };
  if ('anyBranch' in u)
    return { kind: 'branch', branch: u.anyBranch[0]!, anyBranch: [...u.anyBranch] };
  return { kind: 'branch', branch: u.branch };
}

/**
 * M35b Acquisition Challenges (review 23 AC-8, review 24 reading b; plan decision 10): one
 * lesson per Store technique, generated at load so a new Store technique brings its
 * challenge with it. The hero is fixed to the item's hero, the technique is equipped for the
 * lesson only, the trial is the technique three times within 30 s, there is no Mastery Goal,
 * and Certified grants ownership (`grantTechnique`, no Credits). Course 7 (Mastery).
 */
function acquisitionRoute(
  store: readonly { id: string; group: string; hero?: string; kind: string; action?: string }[],
  heroes: readonly { id: string; actions: readonly { id: string; name?: string }[] }[],
) {
  const moveName = (hero: string, action: string) =>
    heroes.find((h) => h.id === hero)?.actions.find((a) => a.id === action)?.name ?? action;
  const lessons = store
    .filter((e) => e.group === 'technique' && e.hero && e.action)
    .map((e) => ({
      id: `academy.acquisition.${e.action!}`,
      course: 'mastery',
      name: `Acquisition Challenge: ${moveName(e.hero!, e.action!)}`,
      demo: null,
      recipe: null,
      trainer: false,
      meter: 100,
      hero: e.hero!,
      heroes: [] as string[],
      technique: e.action!,
      place: 'yard' as const,
      drill: null,
      partner: false,
      attackers: 0,
      armory: false,
      provisions: false,
      loan: null,
      grants: e.id,
      guided: ['technique'] as (typeof GOAL_NAMES)[number][],
      trial: { goals: ['technique'] as (typeof GOAL_NAMES)[number][], count: 3, frames: 1800 },
      mastery: null,
    }));
  return {
    id: 'academy.acquisition',
    name: 'Acquisition Challenges',
    credits: false,
    guestOnly: false,
    opens: 'start' as const,
    lessons,
  };
}

/** Validates progression.yaml against the heroes it names. */
export function loadProgression(
  source: string,
  heroes: readonly {
    id: string;
    actions: readonly { id: string; name?: string; category: string; catalogue?: boolean }[];
    recipes?: readonly { id: string }[];
  }[],
  file = 'progression.yaml',
): unknown {
  const d = validate(ProgressionYaml, source, file) as ProgressionYaml;
  const problems: string[] = [];
  const ids = new Set<string>();
  const unique = (id: string) => {
    if (ids.has(id)) problems.push(`id "${id}" repeats`);
    ids.add(id);
  };
  const achievements = new Set(d.achievements.map((a) => a.id));
  for (const e of d.store) {
    unique(e.id);
    const hero = e.hero ? heroes.find((h) => h.id === e.hero) : undefined;
    if (e.hero && !hero) problems.push(`${e.id}: unknown hero "${e.hero}"`);
    if (e.kind === 'special' || e.kind === 'ultimate') {
      if (e.group !== 'technique')
        problems.push(`${e.id}: techniques belong to the technique group`);
      const a = hero?.actions.find((x) => x.id === e.action);
      if (!a) problems.push(`${e.id}: unknown action "${e.action}"`);
      else if (a.category !== e.kind || !a.catalogue)
        problems.push(`${e.id}: "${e.action}" is not a catalogue ${e.kind}`);
    } else if (e.action) problems.push(`${e.id}: only techniques name an action`);
    if ((e.kind === 'outfit' || e.kind === 'badge') && !e.name)
      problems.push(`${e.id}: needs a name`);
    if (e.kind === 'outfit' && (!hero || e.group !== 'wardrobe'))
      problems.push(`${e.id}: an outfit is a wardrobe entry of one hero`);
    if (e.requires && !achievements.has(e.requires.achievement))
      problems.push(`${e.id}: unknown achievement "${e.requires.achievement}"`);
  }
  for (const a of d.achievements) {
    unique(a.id);
    const r = a.rule;
    const need = (ok: boolean, what: string) => {
      if (!ok) problems.push(`${a.id}: rule ${r.kind} needs ${what}`);
    };
    if (r.kind === 'stats') need(!!r.all, 'all');
    if (r.kind === 'preservation') need(!!r.grade, 'grade');
    if (r.kind === 'branch') need(!!r.branch, 'branch');
    if (r.kind === 'stat') need(!!r.stat, 'stat');
  }
  const stageIds = new Set(d.campaign.map((c) => c.id));
  for (const c of d.campaign) {
    unique(`campaign.${c.id}`);
    if (c.opens && !stageIds.has(c.opens.complete))
      problems.push(`campaign ${c.id}: opens after unknown stage "${c.opens.complete}"`);
  }
  for (const e of d.store)
    if (typeof e.reveal === 'object' && 'open' in e.reveal && !stageIds.has(e.reveal.open))
      problems.push(`${e.id}: revealed by unknown campaign stage "${e.reveal.open}"`);
  for (const m of [...d.museum, ...d.dossier, ...d.research.inputs]) {
    unique(`museum.${m.id}`);
    if (!stageIds.has(m.stage)) problems.push(`${m.id}: unknown campaign stage "${m.stage}"`);
  }
  const milestones = new Set(d.research.milestones.map((m) => m.id));
  for (const i of d.research.inputs)
    if (!milestones.has(i.milestone)) problems.push(`${i.id}: unknown milestone "${i.milestone}"`);
  const lastSegments = new Set<string>();
  for (const r of d.academy) {
    unique(r.id);
    for (const l of r.lessons) {
      unique(l.id);
      const usesRecipe = [...l.guided, ...l.trial.goals, ...l.mastery.goals].includes('recipe');
      if (usesRecipe && !l.recipe) problems.push(`${l.id}: a recipe goal needs a recipe`);
      const usesTechnique = [...l.guided, ...l.trial.goals, ...l.mastery.goals].includes(
        'technique',
      );
      if (usesTechnique && !l.technique)
        problems.push(`${l.id}: a technique goal needs a technique`);
      if (l.hero && l.heroes) problems.push(`${l.id}: name either hero or heroes`);
      // M35b: a hero-fixed lesson (or a short list) needs the recipe only on its heroes.
      const offered = l.hero ? [l.hero] : (l.heroes ?? null);
      for (const name of [l.recipe, l.demo])
        if (name)
          for (const h of heroes)
            if (
              (!offered || offered.includes(h.id)) &&
              !(h.recipes ?? []).some((x) => x.id === name)
            )
              problems.push(`${l.id}: ${h.id} has no recipe "${name}"`);
      // M35b: lesson ids end in a segment unique across the Academy (plan decision 1).
      const last = l.id.split('.').pop()!;
      // Two pairs predate the rule and keep their ids (no profile migration).
      if (lastSegments.has(last) && !['mounted', 'chain'].includes(last))
        problems.push(`${l.id}: last segment "${last}" is used twice`);
      lastSegments.add(last);
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  return {
    bands: d.bands,
    payout: {
      ...d.payout,
      difficulty: [...d.payout.difficulty],
    },
    mastery: d.mastery,
    store: d.store.map((e) => ({
      id: e.id,
      group: e.group,
      hero: e.hero ?? null,
      kind: e.kind,
      action: e.action ?? null,
      name: e.name ?? null,
      tint: e.tint ?? null,
      price: d.bands[e.band],
      band: e.band,
      reveal: e.reveal !== 'always' && 'clear' in e.reveal ? e.reveal.clear : null,
      revealStage: e.reveal !== 'always' && 'open' in e.reveal ? e.reveal.open : null,
      requires: e.requires?.achievement ?? null,
      mastery: e.mastery ?? 0,
      soon: e.soon ?? false,
    })),
    achievements: d.achievements.map((a) => ({
      id: a.id,
      group: a.group,
      name: a.name,
      credits: a.credits,
      narrative: a.narrative ?? false,
      aids: [...(a.aids ?? [])],
      ...(a.unbroken ? { unbroken: true } : {}),
      rule: {
        kind: a.rule.kind,
        content: a.rule.content ?? null,
        rank: a.rule.rank ?? null,
        difficulty: a.rule.difficulty ?? null,
        count: a.rule.count ?? 1,
        stat: a.rule.stat ?? null,
        min: a.rule.min ?? 1,
        coop: a.rule.coop ?? false,
        state: a.rule.state ?? null,
        scope: a.rule.scope ?? null,
        academyRoute: a.rule.academyRoute ?? null,
        all: (a.rule.all ?? []).map((x) => ({
          stat: x.stat,
          min: x.min ?? null,
          max: x.max ?? null,
        })),
        grade: a.rule.grade ?? null,
        rewinds: a.rule.rewinds ?? null,
        route: a.rule.route ?? null,
        gun: a.rule.gun ?? null,
        rounds: a.rule.rounds ?? 0,
        scorch: a.rule.scorch ?? true,
        branch: a.rule.branch ?? null,
        entry: a.rule.entry ?? null,
      },
    })),
    academy: [
      ...d.academy.map((r) => ({
        id: r.id,
        name: r.name,
        credits: r.credits ?? true,
        guestOnly: r.guestOnly ?? false,
        ...(r.excludeHeroes ? { excludeHeroes: [...r.excludeHeroes] } : {}),
        opens: r.opens ?? 'start',
        lessons: r.lessons.map((l) => ({
          id: l.id,
          course: l.course,
          name: l.name,
          demo: l.demo ?? null,
          recipe: l.recipe ?? null,
          trainer: l.trainer ?? false,
          meter: l.meter ?? 0,
          hero: l.hero ?? null,
          heroes: [...(l.heroes ?? [])],
          technique: l.technique ?? null,
          place: l.place ?? (l.drill ? null : 'yard'),
          drill: l.drill
            ? {
                room: l.drill.room ?? null,
                corridor: l.drill.corridor ?? null,
                showcase: l.drill.showcase ?? null,
                arena: l.drill.arena ?? null,
              }
            : null,
          partner: l.partner ?? false,
          attackers: l.attackers ?? (l.trainer ? 1 : 0),
          armory: l.armory ?? false,
          provisions: l.provisions ?? false,
          loan: l.loan ?? null,
          grants: null,
          guided: [...l.guided],
          trial: { ...l.trial, goals: [...l.trial.goals] },
          mastery: { ...l.mastery, goals: [...l.mastery.goals] },
        })),
      })),
      acquisitionRoute(d.store, heroes),
    ],
    campaign: d.campaign.map((c) => ({
      id: c.id,
      content: c.content,
      opens: c.opens?.complete ?? null,
      whatsNew: c.whatsNew ?? [],
      ...(c.status ? { status: c.status } : {}),
      titleScreen: { ...c.titleScreen, music: { ...c.titleScreen.music } },
    })),
    museum: d.museum.map((m) => ({
      id: m.id,
      section: m.section,
      stage: m.stage,
      asset: m.asset,
      unlock: unlockOf(m.unlock),
    })),
    dossier: d.dossier.map((m) => ({
      id: m.id,
      kind: m.kind,
      stage: m.stage,
      asset: m.asset ?? null,
      unlock: unlockOf(m.unlock),
    })),
    research: {
      milestones: d.research.milestones.map((m) => ({
        id: m.id,
        stage: m.complete?.stage ?? null,
      })),
      inputs: d.research.inputs.map((i) => ({
        id: i.id,
        milestone: i.milestone,
        stage: i.stage,
        unlock: unlockOf(i.unlock),
      })),
    },
  };
}

// --- M17 mounted system ---------------------------------------------------------------

const MPx = T.Number({ minimum: 0, maximum: 4000 });
/** Distance along a corridor (pixels). */
const Dist = T.Integer({ minimum: 0, maximum: 60000 });
const MFrames = T.Integer({ minimum: 0, maximum: 600 });
const Amount = T.Integer({ minimum: 0, maximum: 1000 });
const Speed = T.Number({ minimum: 0, maximum: 40 });
const MountedSlot = T.Union([
  T.Literal('neutral'),
  T.Literal('directional'),
  T.Literal('hop'),
  T.Literal('lean'),
  T.Literal('special'),
  T.Literal('ultimate'),
]);
const MountedAction = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    slot: MountedSlot,
    startup: MFrames,
    active: MFrames,
    recovery: MFrames,
    reach: T.Optional(
      T.Object(
        { x: MPx, z: T.Optional(MPx), near: T.Optional(MPx), far: T.Optional(MPx) },
        { additionalProperties: false },
      ),
    ),
    damage: T.Optional(Amount),
    stability: T.Optional(Amount),
    meter: T.Optional(Amount),
    miss: T.Optional(MFrames),
    evade: T.Optional(T.Object({ from: MFrames, to: MFrames }, { additionalProperties: false })),
    restore: T.Optional(Amount),
    seek: T.Optional(T.Union([T.Literal('threat'), T.Literal('partner'), T.Literal('ahead')])),
    guard: T.Optional(MFrames),
    boost: T.Optional(Speed),
    radius: T.Optional(MPx),
  },
  { additionalProperties: false },
);
const RiderActionKind = T.Union([
  T.Literal('check'),
  T.Literal('boot'),
  T.Literal('cutoff'),
  T.Literal('fade'),
  T.Literal('brace'),
  T.Literal('breakaway'),
]);
const RiderAction = T.Object(
  {
    id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
    name: T.String({ minLength: 1 }),
    kind: RiderActionKind,
    windup: MFrames,
    active: MFrames,
    recovery: MFrames,
    reach: T.Object({ x: MPx, z: MPx }, { additionalProperties: false }),
    damage: Amount,
    stability: Amount,
  },
  { additionalProperties: false },
);
const Recover = T.Object(
  { delay: MFrames, every: T.Integer({ minimum: 1, maximum: 60 }), amount: Amount },
  { additionalProperties: false },
);
const MountedDifficulty = T.Object(
  {
    riderStability: T.Integer({ minimum: 10, maximum: 400 }),
    damage: T.Integer({ minimum: 10, maximum: 400 }),
    windup: MFrames,
    committed: T.Integer({ minimum: 1, maximum: 4 }),
    brace: T.Integer({ minimum: 0, maximum: 10 }),
  },
  { additionalProperties: false },
);
const RoadPoint = T.Object({ at: Dist, top: MPx, bottom: MPx }, { additionalProperties: false });
const Bike = T.Object(
  {
    id: T.String(),
    name: T.String(),
    plates: T.Array(T.String({ minLength: 1 }), { minItems: 2, maxItems: 2 }),
    // M24 mount catalogue: what it is (presentation), what happens at zero Stability
    // ('recover': Stage 2's safe crash and rescue; 'dismount': the mount is lost for the
    // run and the hero finishes the corridor on foot at `fallback` px/frame), defaults
    // bike / recover / 3.
    kind: T.Optional(T.Union([T.Literal('bike'), T.Literal('horse')])),
    atZero: T.Optional(T.Union([T.Literal('recover'), T.Literal('dismount')])),
    fallback: T.Optional(Speed),
    speed: T.Object(
      { base: Speed, min: Speed, max: Speed, accel: Speed, brake: Speed },
      { additionalProperties: false },
    ),
    steer: Speed,
    laneDrift: Speed,
    assistDrift: Speed,
    stability: Amount,
    recover: Recover,
    wobble: MFrames,
    impact: T.Object({ barrier: Amount, gate: Amount, push: MPx }, { additionalProperties: false }),
    crash: MFrames,
    protect: MFrames,
    rescue: T.Object(
      { window: MFrames, x: MPx, z: MPx, restore: Amount },
      { additionalProperties: false },
    ),
    tether: T.Object(
      { soft: MPx, hard: MPx, slow: Speed, assist: Speed },
      { additionalProperties: false },
    ),
    hop: T.Object(
      {
        frames: MFrames,
        height: MPx,
        rampFrames: MFrames,
        rampHeight: MPx,
        shift: MPx,
        shiftFrames: MFrames,
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);
export const MountedSchema = T.Object(
  {
    bike: Bike,
    // M24: further mounts a corridor can name (`mount`); the bike is always mount 0.
    mounts: T.Optional(T.Array(Bike, { maxItems: 16 })),
    roadRider: T.Object(
      {
        id: T.String(),
        name: T.String(),
        health: Amount,
        stability: Amount,
        recover: Recover,
        warn: MFrames,
        catchUp: Speed,
        steer: Speed,
        settle: MFrames,
        crash: MFrames,
        braceShare: T.Integer({ minimum: 0, maximum: 100 }),
        breakaway: T.Integer({ minimum: 1, maximum: 20 }),
        actions: T.Array(RiderAction, { minItems: 6 }),
      },
      { additionalProperties: false },
    ),
    difficulty: T.Object(
      {
        easy: MountedDifficulty,
        medium: MountedDifficulty,
        hard: MountedDifficulty,
        extreme: MountedDifficulty,
        ultimate: MountedDifficulty,
      },
      { additionalProperties: false },
    ),
    heroes: T.Record(T.String(), T.Array(MountedAction)),
    corridors: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
          name: T.String({ minLength: 1 }),
          goal: T.String({ minLength: 1 }),
          // M24: the mount this corridor is ridden on (an id from `mounts`; default the bike).
          mount: T.Optional(T.String()),
          start: Dist,
          finish: Dist,
          length: Dist,
          road: T.Array(RoadPoint, { minItems: 2 }),
          obstacles: T.Array(
            T.Object(
              {
                at: Dist,
                z: MPx,
                kind: T.Union([T.Literal('barrier'), T.Literal('gate'), T.Literal('ramp')]),
              },
              { additionalProperties: false },
            ),
          ),
          equipment: T.Array(
            T.Object(
              {
                id: T.String({ pattern: '^[a-z][a-z0-9-]*$' }),
                name: T.String({ minLength: 1 }),
                at: Dist,
                side: T.Union([T.Literal('top'), T.Literal('bottom')]),
              },
              { additionalProperties: false },
            ),
          ),
          checkpoints: T.Array(Dist),
          // M19 Marek's mounted intercept: the boss rides in once the lead passes `at`;
          // `stability` is his Stability in percent of a Road Rider's. He never breaks away.
          boss: T.Optional(
            T.Object(
              {
                at: Dist,
                stability: T.Integer({ minimum: 100, maximum: 1000 }),
                lane: T.Integer({ minimum: 0, maximum: 2 }),
              },
              { additionalProperties: false },
            ),
          ),
          // M36c (Stage 6 §9): the courier pursuit: the courier rides ahead of the lead hero,
          // and each Pressure Gate (an x-range) awards at most one shared event on its first
          // valid action: a mounted hit on the courier's guarded position, stopping the gate's
          // escort before its screen completes, or the fallback walkway's service control.
          s6: T.Optional(
            T.Object(
              {
                courier: T.Object(
                  {
                    /** Distance ahead of the lead hero (px) and his lane. */
                    lead: T.Integer({ minimum: 200, maximum: 1600 }),
                    lane: T.Integer({ minimum: 0, maximum: 2 }),
                    /** Inside a gate he holds his guarded position this far ahead (px). */
                    guarded: T.Integer({ minimum: 60, maximum: 600 }),
                    /** The guarded position's half size (px). */
                    hw: T.Integer({ minimum: 20, maximum: 200 }),
                    hd: T.Integer({ minimum: 20, maximum: 200 }),
                  },
                  { additionalProperties: false },
                ),
                gates: T.Array(
                  T.Object(
                    {
                      id: T.String({ pattern: '^gate\\.[a-z0-9-]+$' }),
                      from: Dist,
                      to: Dist,
                      /** The escort's lane and the frames its screening manoeuvre takes. */
                      lane: T.Integer({ minimum: 0, maximum: 2 }),
                      screen: T.Integer({ minimum: 60, maximum: 1200 }),
                      /** The fallback walkway's marked service control (x) and its hold. */
                      control: Dist,
                      need: T.Integer({ minimum: 30, maximum: 600 }),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 3, maxItems: 3 },
                ),
              },
              { additionalProperties: false },
            ),
          ),
          // M39c (Stage 7 §7.3): the cleanup convoy corridor: the courier rides ahead to the
          // Exchange (fixed arrival); three Pressure Gates, each with a target in one lane (a
          // mounted move reaching it) and an on-foot control (a hold); a voluntary step-off.
          s7: T.Optional(
            T.Object(
              {
                courier: T.Object(
                  {
                    lead: T.Integer({ minimum: 200, maximum: 2000 }),
                    lane: T.Integer({ minimum: 0, maximum: 2 }),
                  },
                  { additionalProperties: false },
                ),
                dismount: T.Integer({ minimum: 10, maximum: 180 }),
                /** M40d: the Stage 8 Hub (the Yard's completed route seals it inherits). */
                stage8: T.Optional(
                  T.Object(
                    { seals: T.Integer({ minimum: 0, maximum: 2 }) },
                    { additionalProperties: false },
                  ),
                ),
                gates: T.Array(
                  T.Object(
                    {
                      id: T.String({ pattern: '^gate\\.[a-z0-9-]+$' }),
                      from: Dist,
                      to: Dist,
                      lane: T.Integer({ minimum: 0, maximum: 2 }),
                      target: Dist,
                      control: Dist,
                      need: T.Integer({ minimum: 30, maximum: 600 }),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 3, maxItems: 3 },
                ),
              },
              { additionalProperties: false },
            ),
          ),
          waves: T.Array(
            T.Object(
              {
                at: Dist,
                min: DifficultyId,
                target: T.Optional(T.String()),
                riders: T.Array(
                  T.Object(
                    {
                      from: T.Union([T.Literal('behind'), T.Literal('ahead')]),
                      lane: T.Integer({ minimum: 0, maximum: 2 }),
                    },
                    { additionalProperties: false },
                  ),
                  { minItems: 1 },
                ),
              },
              { additionalProperties: false },
            ),
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
  },
  { additionalProperties: false },
);
export type MountedYaml = Static<typeof MountedSchema>;

const MOUNTED_SLOTS = ['neutral', 'directional', 'hop', 'lean', 'special', 'ultimate'] as const;
const SEEK_CODE = { threat: 1, partner: 2, ahead: 3 } as const;
const RIDER_KIND = { check: 0, boot: 1, cutoff: 2, fade: 3, brace: 4, breakaway: 5 } as const;
const OBSTACLE_KIND = { barrier: 0, gate: 1, ramp: 2 } as const;
/** Obstacle half sizes along and across the road (pixels). */
const OBSTACLE_SIZE = { barrier: [30, 40], gate: [40, 40], ramp: [80, 55] } as const;
/** Speeds and sub-pixel amounts: pixels (per frame) to fixed point, rounded. */
const fxs = (v: number) => Math.round(v * FX);

/**
 * Validates mounted.yaml: every roster hero has exactly the six mounted slots, ids are
 * unique, road points run forward, waves name known equipment, and the finish lies on
 * the road. Returns the simulation's MountedDef (fixed point, codes, roster order).
 */
export function loadMounted(
  source: string,
  heroIds: readonly string[],
  file = 'mounted.yaml',
): unknown {
  const m = validate(MountedSchema, source, file) as MountedYaml;
  const problems: string[] = [];
  for (const id of heroIds) {
    const kit = m.heroes[id];
    if (!kit) {
      problems.push(`${file}: hero "${id}" has no mounted kit`);
      continue;
    }
    const slots = kit.map((a) => a.slot);
    for (const s of MOUNTED_SLOTS)
      if (slots.filter((x) => x === s).length !== 1)
        problems.push(`${file}: ${id} needs exactly one "${s}" action`);
    const ids = new Set<string>();
    for (const a of kit) {
      if (ids.has(a.id)) problems.push(`${file}: ${id} repeats "${a.id}"`);
      ids.add(a.id);
      if (a.slot === 'directional' && (a.reach?.near === undefined || a.reach.far === undefined))
        problems.push(`${file}: ${id}/${a.id} needs reach near and far`);
      if ((a.slot === 'neutral' || a.slot === 'special') && a.reach?.z === undefined)
        problems.push(`${file}: ${id}/${a.id} needs reach x and z`);
      if (a.slot === 'ultimate' && a.radius === undefined)
        problems.push(`${file}: ${id}/${a.id} needs a radius`);
      if (a.evade && a.evade.from > a.evade.to)
        problems.push(`${file}: ${id}/${a.id} evade runs backwards`);
    }
  }
  for (const h of Object.keys(m.heroes))
    if (!heroIds.includes(h)) problems.push(`${file}: unknown hero "${h}"`);
  for (const k of Object.keys(RIDER_KIND))
    if (!m.roadRider.actions.some((a) => a.kind === k))
      problems.push(`${file}: the Road Rider needs a "${k}" action`);
  const mountIds = [m.bike.id, ...(m.mounts ?? []).map((x) => x.id)];
  if (new Set(mountIds).size !== mountIds.length) problems.push(`${file}: mount ids repeat`);
  for (const c of m.corridors) {
    if (c.mount !== undefined && !mountIds.includes(c.mount))
      problems.push(`${file}: ${c.id} names unknown mount "${c.mount}"`);
    for (let i = 1; i < c.road.length; i += 1)
      if (c.road[i]!.at <= c.road[i - 1]!.at)
        problems.push(`${file}: ${c.id} road points must run forward`);
    for (const r of c.road)
      if (r.bottom - r.top < 200) problems.push(`${file}: ${c.id} road is too narrow at ${r.at}`);
    if (c.road[c.road.length - 1]!.at < c.length)
      problems.push(`${file}: ${c.id} road ends before the corridor`);
    if (!(c.start < c.finish && c.finish < c.length))
      problems.push(`${file}: ${c.id} needs start < finish < length`);
    const eq = c.equipment.map((e) => e.id);
    for (const w of c.waves)
      if (w.target !== undefined && !eq.includes(w.target))
        problems.push(`${file}: ${c.id} wave at ${w.at} targets unknown "${w.target}"`);
    for (let i = 1; i < c.checkpoints.length; i += 1)
      if (c.checkpoints[i]! <= c.checkpoints[i - 1]!)
        problems.push(`${file}: ${c.id} checkpoints must run forward`);
    // M39c: the Stage 7 gates are the M39a record's three, in order, each inside the ride with
    // its target and control inside it, never overlapping.
    if (c.s7) {
      const ids: readonly string[] = c.s7.stage8 ? S8_GATES : S7_GATES;
      if (c.s7.gates.map((g) => g.id).join() !== ids.join())
        problems.push(`${file}: ${c.id} gates are ${ids.join(', ')} in order`);
      c.s7.gates.forEach((g, i) => {
        if (!(c.start <= g.from && g.from < g.to && g.to <= c.finish))
          problems.push(`${file}: ${c.id} gate ${g.id} must lie inside the ride`);
        for (const x of [g.control, g.target])
          if (x < g.from || x > g.to)
            problems.push(`${file}: ${c.id} gate ${g.id} target and control must lie inside it`);
        const prev = c.s7!.gates[i - 1];
        if (prev && g.from <= prev.to) problems.push(`${file}: ${c.id} gates must not overlap`);
      });
    }
    // M36c: the three Pressure Gates in order, each inside the ride, its control inside it.
    if (c.s6) {
      if (c.s6.gates.map((g) => g.id).join() !== S6_GATES.join())
        problems.push(`${file}: ${c.id} gates are ${S6_GATES.join(', ')} in order`);
      c.s6.gates.forEach((g, i) => {
        if (!(c.start <= g.from && g.from < g.to && g.to <= c.finish))
          problems.push(`${file}: ${c.id} gate ${g.id} must lie inside the ride`);
        if (g.control < g.from || g.control > g.to)
          problems.push(`${file}: ${c.id} gate ${g.id} control must lie inside the gate`);
        const prev = c.s6!.gates[i - 1];
        if (prev && g.from <= prev.to) problems.push(`${file}: ${c.id} gates must not overlap`);
      });
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.join('\n'));
  const recover = (r: Static<typeof Recover>) => ({ ...r });
  const bike = (b: Static<typeof Bike>) => ({
    id: b.id,
    name: b.name,
    plates: [...b.plates],
    kind: b.kind === 'horse' ? 0 : 1,
    atZero: b.atZero ?? 'recover',
    fallback: fxs(b.fallback ?? 3),
    base: fxs(b.speed.base),
    min: fxs(b.speed.min),
    max: fxs(b.speed.max),
    accel: fxs(b.speed.accel),
    brake: fxs(b.speed.brake),
    steer: fxs(b.steer),
    laneDrift: fxs(b.laneDrift),
    assistDrift: fxs(b.assistDrift),
    stability: b.stability,
    recover: recover(b.recover),
    wobble: b.wobble,
    impact: { barrier: b.impact.barrier, gate: b.impact.gate, push: fx(b.impact.push) },
    crash: b.crash,
    protect: b.protect,
    rescue: {
      window: b.rescue.window,
      x: fx(b.rescue.x),
      z: fx(b.rescue.z),
      restore: b.rescue.restore,
    },
    tether: {
      soft: fx(b.tether.soft),
      hard: fx(b.tether.hard),
      slow: fxs(b.tether.slow),
      assist: fxs(b.tether.assist),
    },
    hop: {
      frames: b.hop.frames,
      height: fx(b.hop.height),
      rampFrames: b.hop.rampFrames,
      rampHeight: fx(b.hop.rampHeight),
      shift: fx(b.hop.shift),
      shiftFrames: b.hop.shiftFrames,
    },
  });
  const mounts = [m.bike, ...(m.mounts ?? [])];
  return {
    bike: bike(m.bike),
    mounts: mounts.map(bike),
    rider: {
      id: m.roadRider.id,
      name: m.roadRider.name,
      health: m.roadRider.health,
      stability: m.roadRider.stability,
      recover: recover(m.roadRider.recover),
      warn: m.roadRider.warn,
      catchUp: fxs(m.roadRider.catchUp),
      steer: fxs(m.roadRider.steer),
      settle: m.roadRider.settle,
      crash: m.roadRider.crash,
      braceShare: m.roadRider.braceShare,
      breakaway: m.roadRider.breakaway,
      actions: m.roadRider.actions.map((a) => ({
        id: a.id,
        name: a.name,
        kind: RIDER_KIND[a.kind],
        windup: a.windup,
        active: a.active,
        recovery: a.recovery,
        reachX: fx(a.reach.x),
        reachZ: fx(a.reach.z),
        damage: a.damage,
        stability: a.stability,
      })),
    },
    difficulty: DIFFICULTY_ORDER.map((d) => ({ ...m.difficulty[d] })),
    heroes: heroIds.map((id) =>
      MOUNTED_SLOTS.map((slot) => {
        const a = m.heroes[id]!.find((x) => x.slot === slot)!;
        return {
          id: a.id,
          name: a.name,
          slot: MOUNTED_SLOTS.indexOf(slot),
          startup: a.startup,
          active: a.active,
          recovery: a.recovery,
          reachX: fx(a.reach?.x ?? 0),
          reachZ: fx(a.reach?.z ?? 0),
          near: fx(a.reach?.near ?? 0),
          far: fx(a.reach?.far ?? 0),
          damage: a.damage ?? 0,
          stability: a.stability ?? 0,
          meter: a.meter ?? 0,
          miss: a.miss ?? 0,
          evadeFrom: a.evade?.from ?? 0,
          evadeTo: a.evade?.to ?? -1,
          restore: a.restore ?? 0,
          seek: a.seek ? SEEK_CODE[a.seek] : 0,
          guard: a.guard ?? 0,
          boost: fxs(a.boost ?? 0),
          radius: fx(a.radius ?? 0),
        };
      }),
    ),
    corridors: m.corridors.map((c) => ({
      id: c.id,
      name: c.name,
      goal: c.goal,
      mount: c.mount === undefined ? 0 : mounts.findIndex((x) => x.id === c.mount),
      start: fx(c.start),
      finish: fx(c.finish),
      length: fx(c.length),
      road: c.road.map((r) => ({ at: fx(r.at), top: fx(r.top), bottom: fx(r.bottom) })),
      obstacles: c.obstacles.map((o) => ({
        at: fx(o.at),
        z: fx(o.z),
        kind: OBSTACLE_KIND[o.kind],
        hw: fx(OBSTACLE_SIZE[o.kind][0]),
        hd: fx(OBSTACLE_SIZE[o.kind][1]),
      })),
      equipment: c.equipment.map((e) => ({
        id: e.id,
        name: e.name,
        at: fx(e.at),
        side: e.side === 'top' ? 0 : 1,
      })),
      checkpoints: c.checkpoints.map((x) => fx(x)),
      boss: c.boss ? { at: fx(c.boss.at), stability: c.boss.stability, lane: c.boss.lane } : null,
      ...(c.s6
        ? {
            s6: {
              courier: {
                lead: fx(c.s6.courier.lead),
                lane: c.s6.courier.lane,
                guarded: fx(c.s6.courier.guarded),
                hw: fx(c.s6.courier.hw),
                hd: fx(c.s6.courier.hd),
              },
              gates: c.s6.gates.map((g) => ({
                gate: S6_GATES.indexOf(g.id as never),
                from: fx(g.from),
                to: fx(g.to),
                lane: g.lane,
                screen: g.screen,
                control: fx(g.control),
                need: g.need,
              })),
            },
          }
        : {}),
      ...(c.s7
        ? {
            s7: {
              courier: { lead: fx(c.s7.courier.lead), lane: c.s7.courier.lane },
              dismount: c.s7.dismount,
              ...(c.s7.stage8 ? { stage8: { seals: c.s7.stage8.seals } } : {}),
              gates: c.s7.gates.map((g) => ({
                gate: ((c.s7!.stage8 ? S8_GATES : S7_GATES) as readonly string[]).indexOf(g.id),
                from: fx(g.from),
                to: fx(g.to),
                lane: g.lane,
                target: fx(g.target),
                control: fx(g.control),
                need: g.need,
              })),
            },
          }
        : {}),
      waves: c.waves.map((w) => ({
        at: fx(w.at),
        min: DIFFICULTY_ORDER.indexOf(w.min),
        target: w.target === undefined ? -1 : c.equipment.findIndex((e) => e.id === w.target),
        riders: w.riders.map((r) => ({ from: r.from === 'behind' ? 0 : 1, lane: r.lane })),
      })),
    })),
  };
}

// --- M18 greenhouse: pantry, containers, Preservation Ledger, grenade, rooms -------------

const Id = T.String({ pattern: '^[a-z][a-z0-9-]*$' });
const Pos = T.Integer({ minimum: 0, maximum: 7680 });
const Depth = T.Integer({ minimum: 0, maximum: 2000 });
const Long = T.Integer({ minimum: 1, maximum: 7200 });
const Size = T.Tuple([
  T.Integer({ minimum: 1, maximum: 400 }),
  T.Integer({ minimum: 1, maximum: 400 }),
  T.Integer({ minimum: 1, maximum: 600 }),
]);
const Category = T.Union([
  T.Literal('workers'),
  T.Literal('aquatic'),
  T.Literal('crops'),
  T.Literal('systems'),
  T.Literal('supplies'),
]);
const Content = T.Object(
  { item: T.Optional(Id), weapon: T.Optional(Id) },
  { additionalProperties: false },
);
export const GreenhouseSchema = T.Object(
  {
    pantry: T.Object(
      {
        reach: T.Object(
          {
            x: T.Integer({ minimum: 1, maximum: 400 }),
            z: T.Integer({ minimum: 1, maximum: 400 }),
          },
          { additionalProperties: false },
        ),
        items: T.Array(
          T.Object(
            {
              id: Id,
              name: T.String({ minLength: 1 }),
              health: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
              defense: T.Optional(T.Integer({ minimum: 0, maximum: 100 })),
              meter: T.Optional(T.Integer({ minimum: 0, maximum: 1000 })),
              rare: T.Optional(T.Boolean()),
            },
            { additionalProperties: false },
          ),
          { minItems: 1 },
        ),
      },
      { additionalProperties: false },
    ),
    containers: T.Array(
      T.Object(
        {
          id: Id,
          name: T.String({ minLength: 1 }),
          ownership: T.Union([T.Literal('protected'), T.Literal('hostile')]),
          open: T.Optional(Frame1),
          integrity: T.Optional(T.Integer({ minimum: 1, maximum: 1000 })),
          size: Size,
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
    ledger: T.Object(
      {
        kinds: T.Array(
          T.Object(
            {
              id: Id,
              name: T.String({ minLength: 1 }),
              category: Category,
              condition: T.Integer({ minimum: 1, maximum: 1000 }),
              damaged: T.Integer({ minimum: 0, maximum: 1000 }),
              critical: T.Integer({ minimum: 0, maximum: 1000 }),
              weight: T.Integer({ minimum: 1, maximum: 10 }),
              essential: T.Optional(T.Boolean()),
              aquatic: T.Optional(T.Boolean()),
              circulation: T.Optional(T.Boolean()),
              /** M19: a control a Systems Saboteur may breach. */
              control: T.Optional(T.Boolean()),
              repair: T.Object(
                { every: Frame1, amount: T.Integer({ minimum: 1, maximum: 100 }) },
                { additionalProperties: false },
              ),
              size: Size,
            },
            { additionalProperties: false },
          ),
          { minItems: 1 },
        ),
        rules: T.Object(
          {
            strike: T.Integer({ minimum: 0, maximum: 1000 }),
            impact: T.Integer({ minimum: 0, maximum: 1000 }),
            maxHit: T.Integer({ minimum: 1, maximum: 1000 }),
            guard: Frames,
            drain: T.Object(
              { every: Frame1, floor: T.Integer({ minimum: 0, maximum: 100 }) },
              { additionalProperties: false },
            ),
            stable: Long,
            reach: T.Object(
              {
                x: T.Integer({ minimum: 1, maximum: 400 }),
                z: T.Integer({ minimum: 1, maximum: 400 }),
              },
              { additionalProperties: false },
            ),
          },
          { additionalProperties: false },
        ),
        grades: T.Array(
          T.Object(
            {
              id: Id,
              name: T.String({ minLength: 1 }),
              min: T.Integer({ minimum: 0, maximum: 100 }),
            },
            { additionalProperties: false },
          ),
          { minItems: 2 },
        ),
      },
      { additionalProperties: false },
    ),
    grenade: T.Object(
      {
        weapon: Id,
        remove: Frame1,
        arm: Frame1,
        aim: Frame1,
        fuse: Long,
        radius: T.Integer({ minimum: 1, maximum: 1000 }),
        damage: T.Integer({ minimum: 0, maximum: 1000 }),
        push: T.Number({ minimum: 0, maximum: 60 }),
        lift: T.Number({ minimum: 0, maximum: 60 }),
        integrity: T.Integer({ minimum: 0, maximum: 1000 }),
        ledger: T.Integer({ minimum: 0, maximum: 1000 }),
        every: Long,
      },
      { additionalProperties: false },
    ),
    rooms: T.Array(
      T.Object(
        {
          id: Id,
          name: T.String({ minLength: 1 }),
          width: T.Integer({ minimum: 1920, maximum: 7680 }),
          waves: T.Optional(Waves),
          /** M19: hidden-arena extras (hero start, weapon spot, substitutions, reserve). */
          heroX: T.Optional(Pos),
          substitutions: T.Optional(Substitutions),
          reserve: T.Optional(T.Array(Id, { maxItems: 4 })),
          /** M19: the room's one grenade belongs to its first Systems Saboteur. */
          grenade: T.Optional(T.Literal('saboteur')),
          /** M19: the optional asset Marek's Scorched Claim threatens (asset id). */
          scorch: T.Optional(Id),
          /** M19: story NPCs (Tomas Rell). */
          npcs: T.Optional(
            T.Array(
              T.Object(
                { id: T.Literal('tomas'), x: Pos, z: Depth },
                { additionalProperties: false },
              ),
              { maxItems: 2 },
            ),
          ),
          assets: T.Array(
            T.Object({ id: Id, kind: Id, x: Pos, z: Depth }, { additionalProperties: false }),
          ),
          containers: T.Array(
            T.Object(
              { kind: Id, x: Pos, z: Depth, contents: T.Array(Content, { maxItems: 4 }) },
              { additionalProperties: false },
            ),
          ),
          pantry: T.Array(
            T.Object({ item: Id, x: Pos, z: Depth }, { additionalProperties: false }),
          ),
          shutter: T.Optional(
            T.Object({ x: Pos, z: Depth, asset: Id }, { additionalProperties: false }),
          ),
          rack: T.Optional(
            T.Object(
              {
                x: Pos,
                z: Depth,
                asset: Id,
                thresholds: T.Tuple([
                  T.Integer({ minimum: 1, maximum: 1000 }),
                  T.Integer({ minimum: 1, maximum: 1000 }),
                ]),
                fragment: Id,
                fall: T.Object(
                  {
                    w: T.Integer({ minimum: 1, maximum: 1000 }),
                    d: T.Integer({ minimum: 1, maximum: 400 }),
                    damage: T.Integer({ minimum: 0, maximum: 1000 }),
                    seedlings: T.Integer({ minimum: 0, maximum: 1000 }),
                  },
                  { additionalProperties: false },
                ),
                right: Frame1,
              },
              { additionalProperties: false },
            ),
          ),
          jet: T.Optional(
            T.Object(
              {
                valve: T.Object({ x: Pos, z: Depth }, { additionalProperties: false }),
                lanes: T.Array(
                  T.Object(
                    { x0: Pos, x1: Pos, z0: Depth, z1: Depth },
                    { additionalProperties: false },
                  ),
                  { minItems: 1, maxItems: 2 },
                ),
                warn: Frame1,
                active: Frame1,
                cooldown: Long,
                damage: T.Integer({ minimum: 0, maximum: 1000 }),
                push: T.Number({ minimum: 0, maximum: 60 }),
                restore: T.Integer({ minimum: 0, maximum: 1000 }),
              },
              { additionalProperties: false },
            ),
          ),
          redirect: T.Optional(
            T.Object(
              {
                x: Pos,
                z: Depth,
                solo: Long,
                coop: Long,
                restore: T.Integer({ minimum: 0, maximum: 1000 }),
                cooldown: Long,
              },
              { additionalProperties: false },
            ),
          ),
          restraint: T.Optional(
            T.Object(
              {
                x: Pos,
                z: Depth,
                zone: T.Object(
                  {
                    x: Pos,
                    z: Depth,
                    hw: T.Integer({ minimum: 1, maximum: 1000 }),
                    hd: T.Integer({ minimum: 1, maximum: 400 }),
                  },
                  { additionalProperties: false },
                ),
                frames: Long,
                large: Long,
                cooldown: Long,
              },
              { additionalProperties: false },
            ),
          ),
          grenadier: T.Optional(T.Object({ x: Pos, z: Depth }, { additionalProperties: false })),
        },
        { additionalProperties: false },
      ),
      { minItems: 1 },
    ),
  },
  { additionalProperties: false },
);
export type GreenhouseYaml = Static<typeof GreenhouseSchema>;

const CATEGORY_CODE = { workers: 0, aquatic: 1, crops: 2, systems: 3, supplies: 4 } as const;

/**
 * Validates greenhouse.yaml against the weapon and enemy ids and converts it to the
 * simulation's GreenhouseDef (fixed point positions, indices). Room waves become hidden
 * arenas appended from index `firstArena` (like stage camera locks).
 */
export function loadGreenhouse(
  source: string,
  weapons: readonly string[],
  kits: readonly string[],
  firstArena: number,
  file = 'greenhouse.yaml',
): { greenhouse: unknown; arenas: unknown[] } {
  const g = validate(GreenhouseSchema, source, file) as GreenhouseYaml;
  const problems: string[] = [];
  const unique = (list: readonly { id: string }[], what: string) => {
    const seen = new Set<string>();
    for (const x of list) {
      if (seen.has(x.id)) problems.push(`duplicate ${what} "${x.id}"`);
      seen.add(x.id);
    }
  };
  unique(g.pantry.items, 'pantry item');
  unique(g.containers, 'container');
  unique(g.ledger.kinds, 'ledger kind');
  unique(g.rooms, 'room');
  const pantryIds = g.pantry.items.map((p) => p.id);
  const containerIds = g.containers.map((c) => c.id);
  const kindIds = g.ledger.kinds.map((k) => k.id);
  for (const p of g.pantry.items)
    if (!p.health && !p.defense && !p.meter) problems.push(`pantry "${p.id}" restores nothing`);
  for (const c of g.containers) {
    if (c.ownership === 'protected' && (!c.open || c.integrity))
      problems.push(
        `container "${c.id}": protected containers open with Interact (open, no integrity)`,
      );
    if (c.ownership === 'hostile' && (!c.integrity || c.open))
      problems.push(`container "${c.id}": hostile containers break (integrity, no open)`);
  }
  for (const k of g.ledger.kinds)
    if (!(k.critical <= k.damaged && k.damaged < k.condition))
      problems.push(`ledger kind "${k.id}" needs critical <= damaged < condition`);
  const mins = g.ledger.grades.map((x) => x.min);
  if (mins.some((m, i) => i > 0 && m >= mins[i - 1]!) || mins[mins.length - 1] !== 0)
    problems.push('grades run from the highest band down to a band at 0');
  if (!weapons.includes(g.grenade.weapon))
    problems.push(`grenade: unknown weapon "${g.grenade.weapon}"`);
  for (const r of g.rooms) {
    const where = `room "${r.id}"`;
    unique(r.assets, `${where} asset`);
    for (const a of r.assets)
      if (!kindIds.includes(a.kind)) problems.push(`${where}: unknown ledger kind "${a.kind}"`);
    for (const c of r.containers) {
      if (!containerIds.includes(c.kind)) problems.push(`${where}: unknown container "${c.kind}"`);
      for (const x of c.contents) {
        if (!!x.item === !!x.weapon) problems.push(`${where}: a content is an item or a weapon`);
        if (x.item && !pantryIds.includes(x.item))
          problems.push(`${where}: unknown item "${x.item}"`);
        if (x.weapon && !weapons.includes(x.weapon))
          problems.push(`${where}: unknown weapon "${x.weapon}"`);
      }
    }
    for (const p of r.pantry)
      if (!pantryIds.includes(p.item)) problems.push(`${where}: unknown item "${p.item}"`);
    if (r.scorch) {
      const a = r.assets.find((x) => x.id === r.scorch);
      const k = a ? g.ledger.kinds.find((x) => x.id === a.kind) : undefined;
      if (!a) problems.push(`${where}: unknown scorch asset "${r.scorch}"`);
      else if (k?.essential)
        problems.push(`${where}: Scorched Claim may only threaten an optional asset`);
    }
    if (r.grenade && r.grenadier) problems.push(`${where}: one grenade owner (drill or saboteur)`);
    if (r.grenade && !(r.waves ?? []).some((w) => w.enemies.some((e) => e.kit === 'saboteur')))
      problems.push(`${where}: grenade: saboteur needs a saboteur in its waves`);
    for (const a of [r.shutter?.asset, r.rack?.asset])
      if (a !== undefined && !kindIds.includes(a))
        problems.push(`${where}: unknown ledger kind "${a}"`);
    if (r.rack) {
      if (r.rack.thresholds[0] >= r.rack.thresholds[1])
        problems.push(`${where}: rack thresholds must rise`);
      if (!weapons.includes(r.rack.fragment))
        problems.push(`${where}: unknown fragment "${r.rack.fragment}"`);
    }
    for (const l of r.jet?.lanes ?? [])
      if (l.x0 >= l.x1 || l.z0 >= l.z1)
        problems.push(`${where}: a jet lane needs x0 < x1, z0 < z1`);
    if (r.redirect && !r.jet) problems.push(`${where}: a redirect needs a jet`);
    if (r.redirect && r.redirect.coop >= r.redirect.solo)
      problems.push(`${where}: the cooperative redirect is faster than the solo one`);
    if (r.redirect && r.jet && r.jet.lanes.length < 2)
      problems.push(`${where}: a redirect needs two jet lanes`);
    if (r.restraint && r.restraint.large > r.restraint.frames)
      problems.push(`${where}: a large enemy is held no longer than others`);
  }
  if (problems.length > 0) throw new HeroDataError(problems.map((p) => `${file}: ${p}`).join('\n'));
  const f = (v: number) => fx(v);
  const kindOf = (id: string) => kindIds.indexOf(id);
  const arenas: unknown[] = [];
  const rooms = g.rooms.map((r) => {
    let arena = -1;
    if (r.waves) {
      arena = firstArena + arenas.length;
      arenas.push(
        ...convertArenas(
          [
            {
              id: `${r.id}-waves`,
              name: r.name,
              area: 'mill',
              width: r.width,
              heroX: r.heroX,
              waves: r.waves,
              substitutions: r.substitutions,
              reserve: r.reserve,
            },
          ],
          kits,
          file,
          true,
        ),
      );
    }
    // The shutter's and the rack's own assets follow the authored ones.
    const assets = r.assets.map((a) => ({ id: a.id, kind: kindOf(a.kind), x: f(a.x), z: f(a.z) }));
    let shutterAsset = -1;
    if (r.shutter) {
      shutterAsset = assets.length;
      assets.push({
        id: 'shutter',
        kind: kindOf(r.shutter.asset),
        x: f(r.shutter.x),
        z: f(r.shutter.z),
      });
    }
    let rackAsset = -1;
    if (r.rack) {
      rackAsset = assets.length;
      assets.push({ id: 'seedlings', kind: kindOf(r.rack.asset), x: f(r.rack.x), z: f(r.rack.z) });
    }
    return {
      id: r.id,
      name: r.name,
      width: r.width,
      arena,
      assets,
      containers: r.containers.map((c) => ({
        kind: containerIds.indexOf(c.kind),
        x: f(c.x),
        z: f(c.z),
        contents: c.contents.map((x) => ({
          item: x.item ? pantryIds.indexOf(x.item) : -1,
          weapon: x.weapon ?? '',
        })),
      })),
      pantry: r.pantry.map((p) => ({ item: pantryIds.indexOf(p.item), x: f(p.x), z: f(p.z) })),
      shutter: r.shutter ? { x: f(r.shutter.x), z: f(r.shutter.z), asset: shutterAsset } : null,
      rack: r.rack
        ? {
            x: f(r.rack.x),
            z: f(r.rack.z),
            asset: rackAsset,
            loose: r.rack.thresholds[0],
            topple: r.rack.thresholds[1],
            fragment: r.rack.fragment,
            fallW: f(r.rack.fall.w),
            fallD: f(r.rack.fall.d),
            fallDamage: r.rack.fall.damage,
            seedlings: r.rack.fall.seedlings,
            right: r.rack.right,
          }
        : null,
      jet: r.jet
        ? {
            x: f(r.jet.valve.x),
            z: f(r.jet.valve.z),
            lanes: r.jet.lanes.map((l) => ({ x0: f(l.x0), x1: f(l.x1), z0: f(l.z0), z1: f(l.z1) })),
            warn: r.jet.warn,
            active: r.jet.active,
            cooldown: r.jet.cooldown,
            damage: r.jet.damage,
            push: fxs(r.jet.push),
            restore: r.jet.restore,
          }
        : null,
      redirect: r.redirect ? { ...r.redirect, x: f(r.redirect.x), z: f(r.redirect.z) } : null,
      restraint: r.restraint
        ? {
            x: f(r.restraint.x),
            z: f(r.restraint.z),
            zx: f(r.restraint.zone.x),
            zz: f(r.restraint.zone.z),
            hw: f(r.restraint.zone.hw),
            hd: f(r.restraint.zone.hd),
            frames: r.restraint.frames,
            large: r.restraint.large,
            cooldown: r.restraint.cooldown,
          }
        : null,
      grenadier: r.grenadier ? { x: f(r.grenadier.x), z: f(r.grenadier.z) } : null,
      saboteurGrenade: r.grenade === 'saboteur',
      scorch: r.scorch ? assets.findIndex((a) => a.id === r.scorch) : -1,
      npcs: (r.npcs ?? []).map((n) => ({ id: n.id, x: f(n.x), z: f(n.z) })),
    };
  });
  const size = (s: readonly [number, number, number]) => ({ hw: f(s[0]), hd: f(s[1]), h: f(s[2]) });
  const gr = g.grenade;
  const greenhouse = {
    pantry: g.pantry.items.map((p) => ({
      id: p.id,
      name: p.name,
      health: p.health ?? 0,
      defense: p.defense ?? 0,
      meter: p.meter ?? 0,
      rare: p.rare ?? false,
    })),
    pantryReach: { x: f(g.pantry.reach.x), z: f(g.pantry.reach.z) },
    containers: g.containers.map((c) => ({
      id: c.id,
      name: c.name,
      hostile: c.ownership === 'hostile',
      open: c.open ?? 0,
      integrity: c.integrity ?? 0,
      ...size(c.size),
    })),
    ledger: g.ledger.kinds.map((k) => ({
      id: k.id,
      name: k.name,
      category: CATEGORY_CODE[k.category],
      condition: k.condition,
      damaged: k.damaged,
      critical: k.critical,
      weight: k.weight,
      essential: k.essential ?? false,
      aquatic: k.aquatic ?? false,
      circulation: k.circulation ?? false,
      control: k.control ?? false,
      repairEvery: k.repair.every,
      repairAmount: k.repair.amount,
      ...size(k.size),
    })),
    rules: {
      ...g.ledger.rules,
      drain: { ...g.ledger.rules.drain },
      reach: { x: f(g.ledger.rules.reach.x), z: f(g.ledger.rules.reach.z) },
    },
    grades: g.ledger.grades.map((x) => ({ ...x })),
    grenade: {
      weapon: gr.weapon,
      remove: gr.remove,
      arm: gr.arm,
      aim: gr.aim,
      fuse: gr.fuse,
      radius: f(gr.radius),
      damage: gr.damage,
      push: fxs(gr.push),
      lift: fxs(gr.lift),
      integrity: gr.integrity,
      ledger: gr.ledger,
      every: gr.every,
    },
    rooms,
  };
  return { greenhouse, arenas };
}

const MOUNTED_FILE = fileURLToPath(new URL('../mounted/mounted.yaml', import.meta.url));
const GREENHOUSE_FILE = fileURLToPath(new URL('../greenhouse/greenhouse.yaml', import.meta.url));

const PROGRESSION_FILE = fileURLToPath(new URL('../progression/progression.yaml', import.meta.url));

const COOP_FILE = fileURLToPath(new URL('../coop/coop.yaml', import.meta.url));
const OBJECTIVES_FILE = fileURLToPath(new URL('../objectives/objectives.yaml', import.meta.url));
const MISSIONS_FILE = fileURLToPath(new URL('../missions/missions.yaml', import.meta.url));
const MEDICINE_FILE = fileURLToPath(new URL('../missions/medicineroad.yaml', import.meta.url));
const SURVEY_FILE = fileURLToPath(new URL('../missions/vanishingsurvey.yaml', import.meta.url));
const ROAD_FILE = fileURLToPath(new URL('../missions/roadbetween.yaml', import.meta.url));
const LEDGER_FILE = fileURLToPath(new URL('../missions/hiddenledger.yaml', import.meta.url));
const INTERVENTION_FILE = fileURLToPath(new URL('../missions/intervention.yaml', import.meta.url));
const OPERATIONS_FILE = fileURLToPath(new URL('../operations/operations.yaml', import.meta.url));
const STAGES_DIR = fileURLToPath(new URL('../stages/', import.meta.url));

/** Stage files (M9), in file-name order (stage1.yaml first). */
export function stageFileList(dir = STAGES_DIR): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => join(dir, f));
}

const WEAPONS_DIR = fileURLToPath(new URL('../weapons/', import.meta.url));

/**
 * M24 (Constitution audit, lesson G1): registry indices are part of the encoded world state,
 * so they must never move when content is added. The order of every file that existed up
 * to M23 is frozen here; files added later follow by file name. Never reorder or remove an
 * entry, and never delete a listed file (retire its content instead).
 */
/** M28: stage files whose arenas load before the greenhouse and Lab arenas (frozen). */
export const FROZEN_STAGES = ['stage1.yaml', 'stage2.yaml'] as const;
/**
 * M31: stage files loaded after the M27 Lab rooms and before the M31 Lab rooms (frozen);
 * stage files added since (Stage 4 onwards) load after the M31 rooms.
 */
export const FROZEN_LATE_STAGES = ['stage3.yaml', 'storm.yaml'] as const;
/** M32: stage files loaded after the M31 Lab rooms and before the M32 Lab rooms (frozen). */
export const STAGES_AFTER_M31 = ['stage4.yaml'] as const;
/**
 * M33a: stage files loaded after the M32 Lab rooms and before the M33 Lab rooms (frozen);
 * stage files added since (Reedwater onwards) load after the M33 rooms.
 */
export const STAGES_AFTER_M32 = ['stage5.yaml'] as const;
/**
 * M34b: stage files loaded after the M33 Lab rooms and before the M34 Lab rooms (frozen);
 * stage files added since (the Medicine Road onwards) load after the M34 rooms.
 */
export const STAGES_AFTER_M33 = ['reedwater.yaml'] as const;
/**
 * M36a: stage files loaded after the M34 Lab rooms and before the M36 Lab rooms (frozen);
 * The Medicine Road's arenas keep their indices.
 */
export const STAGES_AFTER_M34 = ['medicineroad.yaml'] as const;
/**
 * M36a (review 26 check 16): stage files loaded after the M36 Lab rooms, so every arena of
 * 0.35.2 keeps its index and the Stage 6 rooms of M36b–M36d come before its stage arenas.
 */
export const STAGES_AFTER_M35 = ['stage6.yaml'] as const;
/**
 * M37a (review 28 check 14): stage files loaded after the M37 Lab rooms (The Vanishing Survey's
 * in M37d), so every arena of 0.36.4 keeps its index.
 */
export const STAGES_AFTER_M36 = ['vanishingsurvey.yaml'] as const;
/**
 * M39e (review 32 check 14): stage files loaded after the M39 Lab rooms (Stage 7), so every
 * arena of 0.39.3 keeps its index.
 */
export const STAGES_AFTER_M39 = ['stage7.yaml'] as const;
/**
 * M40a (review 34 check 14): stage files loaded after Stage 7 (and, from M40b, after the M40 Lab
 * rooms), so every arena of 0.39.4 keeps its index. The planned Stage 8 file has no arenas yet.
 */
export const STAGES_AFTER_M40 = ['stage8.yaml'] as const;

export const FROZEN_WEAPONS = [
  'workstaff.yaml',
  'handwheel.yaml',
  'timber-board.yaml',
  'breaching-grenade.yaml',
  'service-lance.yaml',
  'six-round-sidearm.yaml',
  'support-gun.yaml',
  'support-rail.yaml',
  // M24 Lab files, frozen by M27 so the Stage 3 weapons append after them.
  'm24-concussion.yaml',
  'm24-heavy-gun.yaml',
  'm24-hook-pole.yaml',
  'm24-pry-bar.yaml',
  'm24-ration.yaml',
  // M27 Stage 3 weapons and food (frozen in their order: later files append after them).
  'bandit-revolver.yaml',
  'camp-meal.yaml',
  'hiking-staff.yaml',
  'quarry-hammer.yaml',
  'quarry-hookstaff.yaml',
  'seed-cake.yaml',
  'trail-rice.yaml',
  'vegetable-broth.yaml',
  'wood-axe.yaml',
  // M30 Storm over Qinglan weapons and food (frozen in their order: later files append).
  'citrus-water.yaml',
  'mara-hook.yaml',
  'rescue-hook-pole.yaml',
  'rescue-meal.yaml',
  'rice-porridge.yaml',
  'sesame-bar.yaml',
  'utility-hook.yaml',
  'wooden-cudgel.yaml',
  // M31 Stage 4 tools and provisions (frozen in their order: later files append).
  'convoy-lunchbox.yaml',
  'electrolyte-drink.yaml',
  'noodle-box.yaml',
  'nut-bar.yaml',
  'road-baton.yaml',
  'tire-iron.yaml',
  // M32a Stage 5 weapons, tools and provisions (frozen in their order: later files append).
  'communal-stew.yaml',
  'fire-bucket.yaml',
  'grain-bun.yaml',
  'raider-saber.yaml',
  'rovan-pole.yaml',
  'rovan-saber.yaml',
  'sesame-cake.yaml',
  'village-staff.yaml',
  'wagon-hook.yaml',
  'warm-tea.yaml',
  'work-axe.yaml',
  // M33a Reedwater tools, evidence and provisions (frozen by M34b in their order: later
  // files, the Medicine Road cases and provisions first, append after them).
  'citrus-barley-tea.yaml',
  'fish-rice-bowl.yaml',
  'mooring-hook.yaml',
  'peanut-sesame-crisp.yaml',
  'reedwater-lunchbox.yaml',
  'restraint-baton.yaml',
  'rw-bag.yaml',
  'rw-mooring-line.yaml',
  'rw-permits.yaml',
  'toll-baton.yaml',
  // M34b Medicine Road cases, parcel and provisions (frozen by M34c in their order).
  'clinic-route-lunchbox.yaml',
  'ginger-chicken-congee.yaml',
  'medicine-case.yaml',
  'relief-parcel.yaml',
  'salted-plum-drink.yaml',
  'sesame-peanut-cake.yaml',
  // M34c Luo Jian's baton (frozen by M36b: the Stage 6 weapons and provisions append after it).
  'luo-baton.yaml',
  // M36b–M36e Stage 6 weapons and provisions (frozen by M37b in their order: The Vanishing
  // Survey's tools and provisions append after them).
  'aquaponic-broth-half.yaml',
  'aquaponic-broth.yaml',
  'barrier-post.yaml',
  'cart-door.yaml',
  'compact-auto.yaml',
  'fruit-gel-half.yaml',
  'fruit-gel.yaml',
  'greenhouse-wrap-half.yaml',
  'greenhouse-wrap.yaml',
  'polymer-panel.yaml',
  'restraint-bar.yaml',
  'tool-case-lid.yaml',
  'village-meal-half.yaml',
  'village-meal.yaml',
  // M37 and M38a/b (frozen by M38c: The Road Between's weapons append after them).
  'dried-fruit-seed-bar.yaml',
  'mineral-barley-tea.yaml',
  'salvage-pry-bar.yaml',
  'survey-crew-lunchbox.yaml',
  'surveyor-tripod.yaml',
  'terrace-vegetable-bun.yaml',
  // M38c The Road Between (frozen by M39b: Stage 7's weapons append after them).
  'barley-cake.yaml',
  'caravan-rice-parcel.yaml',
  'ginger-jujube-tea.yaml',
  'pass-keeper-staff.yaml',
  'seed-crate.yaml',
  'walnut-brittle.yaml',
  // M39b Stage 7 (frozen by M40b: Stage 8's pickup and provisions append after them).
  'cocoa-nut-bar.yaml',
  'control-baton.yaml',
  'coop-meal-box.yaml',
  'mineral-hydration.yaml',
  'yunzhou-rice-bowl.yaml',
] as const;
export const FROZEN_ENEMIES = [
  'trainer.yaml',
  'claimhand.yaml',
  'commander.yaml',
  'enforcer.yaml',
  'enforcer2.yaml',
  'glassrunner.yaml',
  'lookout.yaml',
  'marauder.yaml',
  'marek.yaml',
  'overseer.yaml',
  'reaver.yaml',
  'recruit.yaml',
  'rider.yaml',
  'runner.yaml',
  'saboteur.yaml',
  'shield.yaml',
  'signalman.yaml',
  // M24 Lab kits, frozen by M27 so the Stage 3 roles append after them.
  'm24-bystander.yaml',
  'm24-false-merchant.yaml',
  'm24-feinter.yaml',
  'm24-marshal.yaml',
  'm24-mounted-raider.yaml',
  'm24-rival.yaml',
  'm24-shield-escort.yaml',
  // M27 Stage 3 roles and Garran Voss.
  'ambusher.yaml',
  'bruiser.yaml',
  'captain.yaml',
  'garran.yaml',
  'raider.yaml',
  'stalker.yaml',
  'trapper.yaml',
  // M30 Storm over Qinglan looters and Mara Venn.
  'brawler.yaml',
  'breaker.yaml',
  'caller.yaml',
  'hooklooter.yaml',
  'mara.yaml',
  'rainfeinter.yaml',
  'snatcher.yaml',
  // M31 Stage 4 road crew, Soren Beck, Chen Yue and Kael Rell.
  'blocker.yaml',
  'cbreaker.yaml',
  'chenyue.yaml',
  'grappler.yaml',
  'interceptor.yaml',
  'kael.yaml',
  'pursuer.yaml',
  'restrainer.yaml',
  'soren.yaml',
  // M32a Stage 5 raiders, Qiao Lan and Rovan Kest.
  'fieldcaptain.yaml',
  'guard.yaml',
  'merchant.yaml',
  'qiao.yaml',
  'raidrider.yaml',
  'rovan.yaml',
  'torch.yaml',
  'veteran.yaml',
  // M33a Reedwater band, lieutenants, Cassian Rook, civilians and Council (frozen by M34c in
  // their order: the Medicine Road road gang and Luo Jian append after them).
  'bikecpt.yaml',
  'bikeint.yaml',
  'cargoctl.yaml',
  'cassian.yaml',
  'ferryfeint.yaml',
  'lockcpt.yaml',
  'relaylt.yaml',
  'rw-ada.yaml',
  'rw-gufen.yaml',
  'rw-heping.yaml',
  'rw-luqing.yaml',
  'rw-makun.yaml',
  'rw-medic.yaml',
  'rw-officer.yaml',
  'rw-peng.yaml',
  'rw-steward.yaml',
  'rw-taoyu.yaml',
  'rw-yubo.yaml',
  'signalrunner.yaml',
  'tollenforcer.yaml',
  'winchlt.yaml',
  // M34c The Medicine Road road gang, Luo Jian and Deng Hao (frozen by M36c in their order:
  // the Stage 6 crew, retrieval team and courier append after them).
  'casesnatch.yaml',
  'gangdisp.yaml',
  'harrier.yaml',
  'luojian.yaml',
  'mr-denghao.yaml',
  'ridgelook.yaml',
  'roadbuilder.yaml',
  'towchain.yaml',
  // M36c Stage 6 crew, retrieval team and courier (frozen by M36d in their order: Hollis Brandt
  // appends after them).
  'breacher.yaml',
  'courier.yaml',
  'gunner.yaml',
  'hijacktech.yaml',
  'recspec.yaml',
  'retshield.yaml',
  'revgunner.yaml',
  'striker.yaml',
  // M36d Hollis Brandt (frozen by M37b: The Vanishing Survey's kits append after him).
  'brandt.yaml',
  // M37 The Vanishing Survey (frozen by M38c: The Road Between's kits append after them).
  'caserigger.yaml',
  'decoycarrier.yaml',
  'eqguard.yaml',
  'forger.yaml',
  'hookrunner.yaml',
  'ivo.yaml',
  'salvbrawler.yaml',
  // M38c The Road Between (frozen by M39b: Stage 7's kits append after them).
  'cratelifter.yaml',
  'passtout.yaml',
  'rb-chen.yaml',
  'renqiao.yaml',
  'staffguide.yaml',
  'whistle.yaml',
  // M39b Stage 7's first four roles (frozen by M39c: the Shield Escort, the Counter-Intelligence
  // Captain and the credential courier append after them).
  'disabler.yaml',
  'eraser.yaml',
  'grabber.yaml',
  'suppressor.yaml',
  // M39c Stage 7's other roles (frozen by M39d: Silas Kern appends after them).
  'cntrcpt.yaml',
  'credcourier.yaml',
  'escort.yaml',
  // M39d Silas Kern (frozen by M40b: Stage 8's Lab stand-ins append after him).
  'silas.yaml',
  // M40b Stage 8's three Lab stand-ins (frozen by M40d: the other four roles append after them).
  'batonint.yaml',
  'formguard.yaml',
  'sysjammer.yaml',
  // M40d Stage 8's other four roles (frozen by M40e: Rhea Calder appends after them).
  'cmdanchor.yaml',
  'cmdstriker.yaml',
  'shieldctl.yaml',
  'vectorlt.yaml',
] as const;

/** Files of a registry directory: the frozen ones in their order, then new ones by name. */
export function registryOrder(files: readonly string[], frozen: readonly string[]): string[] {
  const rank = (f: string) => (frozen.includes(f) ? frozen.indexOf(f) : frozen.length);
  return [...files].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Weapon files in registry order (FROZEN_WEAPONS first, then new files by name). */
export function weaponFiles(dir = WEAPONS_DIR): string[] {
  return registryOrder(
    readdirSync(dir).filter((f) => f.endsWith('.yaml')),
    FROZEN_WEAPONS,
  ).map((f) => join(dir, f));
}

const HEROES_DIR = fileURLToPath(new URL('../heroes/', import.meta.url));
const ENEMIES_DIR = fileURLToPath(new URL('../enemies/', import.meta.url));
export const GENERATED_PATH = fileURLToPath(
  new URL('../../sim/src/combat/heroes.gen.ts', import.meta.url),
);

/** Hero files in roster order: founders first (by file name order), then the rest. */
export function heroFiles(dir = HEROES_DIR): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort((a, b) => order(a) - order(b) || a.localeCompare(b))
    .map((f) => join(dir, f));
}

/** Enemy kit files: the training enemy first (kit 0, the Lab dummies), FROZEN_ENEMIES, then new files by name. */
export function enemyFiles(dir = ENEMIES_DIR): string[] {
  return registryOrder(
    readdirSync(dir).filter((f) => f.endsWith('.yaml')),
    FROZEN_ENEMIES,
  ).map((f) => join(dir, f));
}

/** The art key of an enemy kit (a variant draws with its base kit's sheets). */
const VARIANT_BASE = new Map<string, string>();
function artOf(k: HeroYaml): string {
  return VARIANT_BASE.get(k.id) ?? k.art ?? k.id;
}

/** Each base kit followed by its generated variants (ids must be unique overall). */
export function expandVariants(kits: readonly HeroYaml[]): HeroYaml[] {
  const out: HeroYaml[] = [];
  for (const k of kits) {
    const { variants, ...base } = k;
    out.push(base);
    for (const v of variants ?? []) {
      VARIANT_BASE.set(v.id, k.art ?? k.id);
      out.push({ ...base, id: v.id, name: v.name, profile: variantProfile(k.profile!, v) });
    }
  }
  const seen = new Set<string>();
  for (const k of out) {
    if (seen.has(k.id)) throw new HeroDataError(`duplicate enemy kit "${k.id}"`);
    seen.add(k.id);
  }
  return out;
}

/** Variant kit id -> [base kit id, difficulty index] (the encounter's variant pick). */
export function variantTable(kits: readonly HeroYaml[]): Record<string, [string, number][]> {
  const t: Record<string, [string, number][]> = {};
  for (const k of kits)
    t[k.id] = (k.variants ?? []).map((v) => [v.id, DIFFICULTY_ORDER.indexOf(v.minDifficulty)]);
  return t;
}

/**
 * Fixed roster order (lessons G1, K1): the founders, then the M32a historical heroes (Sheng
 * then Liang). A later hero file is appended here so it never shifts an earlier index.
 */
const ROSTER_ORDER = [
  'mountain.yaml',
  'river.yaml',
  'wind.yaml',
  'fire.yaml',
  'young-sheng-guo.yaml',
  'liang-zhen.yaml',
  // M33a (Reedwater plan decision 1): Lin Lan, the guest hero of No Escape at Reedwater.
  'lin-lan.yaml',
  // M38a (review 30 check 3): the Wayfarer Watch founders of The Road Between.
  'kael.yaml',
  'soren.yaml',
  'chen-yue.yaml',
];
function order(file: string): number {
  const i = ROSTER_ORDER.indexOf(file);
  return i === -1 ? ROSTER_ORDER.length : i;
}

const ENCOUNTERS_DIR = fileURLToPath(new URL('../encounters/', import.meta.url));

/** Builds the source of heroes.gen.ts from the given hero, enemy and weapon files. */
export function generate(
  files = heroFiles(),
  enemies = enemyFiles(),
  weapons = weaponFiles(),
  encounters: string | null = ENCOUNTERS_DIR,
  coopFile: string | null = COOP_FILE,
  stageFiles: readonly string[] = encounters === ENCOUNTERS_DIR ? stageFileList() : [],
  progressionFile: string | null = encounters === ENCOUNTERS_DIR ? PROGRESSION_FILE : null,
  mountedFile: string | null = encounters === ENCOUNTERS_DIR ? MOUNTED_FILE : null,
  greenhouseFile: string | null = encounters === ENCOUNTERS_DIR ? GREENHOUSE_FILE : null,
  objectivesFile: string | null = encounters === ENCOUNTERS_DIR ? OBJECTIVES_FILE : null,
  missionsFile: string | null = encounters === ENCOUNTERS_DIR ? MISSIONS_FILE : null,
  medicineFile: string | null = encounters === ENCOUNTERS_DIR ? MEDICINE_FILE : null,
  surveyFile: string | null = encounters === ENCOUNTERS_DIR ? SURVEY_FILE : null,
  roadFile: string | null = encounters === ENCOUNTERS_DIR ? ROAD_FILE : null,
  ledgerFile: string | null = encounters === ENCOUNTERS_DIR ? LEDGER_FILE : null,
  interventionFile: string | null = encounters === ENCOUNTERS_DIR ? INTERVENTION_FILE : null,
  operationsFile: string | null = encounters === ENCOUNTERS_DIR ? OPERATIONS_FILE : null,
): string {
  const load = (f: string, kind: 'hero' | 'enemy') =>
    loadHero(readFileSync(f, 'utf8'), basename(f), kind);
  // M36c: the Stage 6 composition presets come first: any arena file may place one.
  const s6Patterns = encounters ? join(encounters, 'stage6.yaml') : null;
  setPatterns(
    s6Patterns && existsSync(s6Patterns)
      ? ((
          validate(ArenaSchema, readFileSync(s6Patterns, 'utf8'), 'stage6.yaml') as Static<
            typeof ArenaSchema
          >
        ).patterns ?? [])
      : [],
  );
  const heroYaml = files.map((f) => load(f, 'hero'));
  const showcases = compileShowcases(heroYaml);
  const roster = heroYaml.map((h, i) => ({
    ...(compileHero(h, 'hero') as { id: string }),
    showcases: showcases[i] ?? [],
  }));
  const heroes = JSON.stringify(roster, null, 2);
  // M19: every variant becomes its own kit right after its base (same actions and art).
  const baseEnemies = enemies.map((f) => load(f, 'enemy'));
  const enemyYaml = expandVariants(baseEnemies);
  const variants = JSON.stringify(variantTable(baseEnemies), null, 2);
  const kits = JSON.stringify(
    enemyYaml.map((h) => ({ ...(compileHero(h, 'enemy') as object), art: artOf(h) })),
    null,
    2,
  );
  const heroIds = roster.map((h) => h.id);
  const weaponYaml = weapons.map((f) => loadWeapon(readFileSync(f, 'utf8'), basename(f), heroIds));
  const arms = JSON.stringify(weaponYaml.map(compileWeapon), null, 2);
  // Boss phases may use the actions of the weapon the phase claims.
  const problems: string[] = [];
  // M32: `as` names a roster hero and a known melee weapon.
  for (const w of weaponYaml)
    for (const [hero, other] of Object.entries(w.as ?? {})) {
      if (!heroIds.includes(hero)) problems.push(`${w.id}: as names unknown hero "${hero}"`);
      if (!weaponYaml.some((x) => x.id === other && x.id !== w.id))
        problems.push(`${w.id}: as names unknown weapon "${other}"`);
    }
  // M33a: `art` names a roster hero and another known weapon (its sheets only).
  for (const w of weaponYaml)
    for (const [hero, other] of Object.entries(w.art ?? {})) {
      if (!heroIds.includes(hero)) problems.push(`${w.id}: art names unknown hero "${hero}"`);
      if (!weaponYaml.some((x) => x.id === other && x.id !== w.id))
        problems.push(`${w.id}: art names unknown weapon "${other}"`);
      if (w.as?.[hero]) problems.push(`${w.id}: ${hero} has both as and art`);
    }
  for (const k of enemyYaml) {
    // M19: an armed profile spawns with its weapon; its attacks may use the weapon's actions.
    const armed = k.profile?.armed;
    if (armed) {
      const w = weaponYaml.find((x) => x.id === armed.weapon);
      if (!w) problems.push(`${k.id}: armed with unknown weapon "${armed.weapon}"`);
      const ids = new Set([...k.actions.map((a) => a.id), ...(w?.actions.map((a) => a.id) ?? [])]);
      for (const a of k.profile!.attacks)
        if (!ids.has(a.action)) problems.push(`${k.id}: attack "${a.action}" is unknown`);
    }
    for (const ph of k.profile?.boss?.phases ?? []) {
      const claim = ph.weapon ?? ph.armed ?? ph.keep;
      const w = claim ? weaponYaml.find((x) => x.id === claim) : undefined;
      if (claim && !w)
        problems.push(`${k.id}: phase "${ph.name}" claims unknown weapon "${claim}"`);
      const ids = new Set([...k.actions.map((a) => a.id), ...(w?.actions.map((a) => a.id) ?? [])]);
      for (const a of ph.attacks)
        if (!ids.has(a.action))
          problems.push(`${k.id}: phase "${ph.name}" attack "${a.action}" is unknown`);
      for (const s of [
        ...(ph.supports ?? []),
        ...(ph.eliteSupports ?? []),
        ...(ph.coopSupports?.kits ?? []),
      ])
        if (!enemyYaml.some((e) => e.id === s))
          problems.push(`${k.id}: unknown support kit "${s}"`);
    }
  }
  if (problems.length > 0) throw new HeroDataError(problems.join('\n'));
  const profiles = JSON.stringify(
    enemyYaml.map((h) => (h.profile ? compileProfile(h.profile) : null)),
    null,
    2,
  );
  const kitIds = enemyYaml.map((e) => e.id);
  const difficulty = encounters
    ? loadDifficulties(readFileSync(join(encounters, 'difficulty.yaml'), 'utf8'))
    : [];
  const arenas = encounters
    ? loadArenas(
        readFileSync(join(encounters, 'arenas.yaml'), 'utf8'),
        kitIds,
        'arenas.yaml',
        weaponYaml.map((w) => w.id),
      )
    : [];
  const stages: unknown[] = [];
  // Stage 1 and 2 arenas sit here, before the greenhouse and Lab arenas; stage files added
  // since M28 load after every arena file (arena indices only ever append, lesson G1).
  const early = stageFiles.filter((f) => FROZEN_STAGES.includes(basename(f) as never));
  const late = stageFiles.filter((f) => !FROZEN_STAGES.includes(basename(f) as never));
  for (const f of early) {
    const out = loadStage(readFileSync(f, 'utf8'), kitIds, arenas.length, basename(f), heroIds);
    stages.push(out.stage);
    arenas.push(...out.arenas);
  }
  const progression = progressionFile
    ? loadProgression(readFileSync(progressionFile, 'utf8'), heroYaml, basename(progressionFile))
    : {
        bands: { low: 0, medium: 0, high: 0 },
        payout: null,
        mastery: null,
        store: [],
        achievements: [],
        academy: [],
        campaign: [],
        museum: [],
        dossier: [],
        research: { milestones: [], inputs: [] },
      };
  const coop = coopFile
    ? compileCoop(loadCoop(readFileSync(coopFile, 'utf8'), heroYaml, basename(coopFile)))
    : { preBuffer: 0, handoffs: [], finishers: [], actions: [] };
  const mounted = mountedFile
    ? loadMounted(readFileSync(mountedFile, 'utf8'), heroIds, basename(mountedFile))
    : null;
  let greenhouse: unknown = null;
  if (greenhouseFile) {
    const out = loadGreenhouse(
      readFileSync(greenhouseFile, 'utf8'),
      weaponYaml.map((w) => w.id),
      kitIds,
      arenas.length,
      basename(greenhouseFile),
    );
    greenhouse = out.greenhouse;
    arenas.push(...out.arenas);
  }
  // M24 Lab test scenes come after every stage and greenhouse arena: arena indices are encoded, so new
  // arenas are only ever appended (lesson G1).
  const labFile = encounters ? join(encounters, 'lab-m24.yaml') : null;
  if (labFile && existsSync(labFile))
    arenas.push(
      ...loadArenas(
        readFileSync(labFile, 'utf8'),
        kitIds,
        'lab-m24.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M25 Lab test rooms come after the M24 scenes (append only, lesson G1).
  const lab25 = encounters ? join(encounters, 'lab-m25.yaml') : null;
  if (lab25 && existsSync(lab25))
    arenas.push(
      ...loadArenas(
        readFileSync(lab25, 'utf8'),
        kitIds,
        'lab-m25.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M27 Stage 3 systems rooms come after the M25 rooms (append only, lesson G1).
  const lab27 = encounters ? join(encounters, 'lab-m27.yaml') : null;
  if (lab27 && existsSync(lab27))
    arenas.push(
      ...loadArenas(
        readFileSync(lab27, 'utf8'),
        kitIds,
        'lab-m27.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M28 Stage 3 arenas (the journey's encounters, named by its arena beats), then the
  // stage files after Stage 2 (append only, lesson G1).
  const s3 = encounters ? join(encounters, 'stage3.yaml') : null;
  if (s3 && existsSync(s3))
    arenas.push(
      ...loadArenas(
        readFileSync(s3, 'utf8'),
        kitIds,
        'stage3.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  const lateFrozen = late.filter((f) => FROZEN_LATE_STAGES.includes(basename(f) as never));
  const lateNew = late.filter((f) => !FROZEN_LATE_STAGES.includes(basename(f) as never));
  const loadLate = (f: string) => {
    // M30: a later stage file's encounters (encounters/<same name>) load right before it,
    // after every arena already listed (Stage 3's own file loaded above, before its stage).
    const enc = encounters && basename(f) !== 'stage3.yaml' ? join(encounters, basename(f)) : null;
    if (enc && existsSync(enc))
      arenas.push(
        ...loadArenas(
          readFileSync(enc, 'utf8'),
          kitIds,
          basename(f),
          weaponYaml.map((w) => w.id),
        ),
      );
    const ids = (arenas as { id: string }[]).map((a) => a.id);
    const out = loadStage(
      readFileSync(f, 'utf8'),
      kitIds,
      arenas.length,
      basename(f),
      heroIds,
      ids,
    );
    stages.push(out.stage);
    arenas.push(...out.arenas);
  };
  for (const f of lateFrozen) loadLate(f);
  // M31 Stage 4 systems rooms come after Storm over Qinglan (append only, lesson G1).
  const lab31 = encounters ? join(encounters, 'lab-m31.yaml') : null;
  if (lab31 && existsSync(lab31))
    arenas.push(
      ...loadArenas(
        readFileSync(lab31, 'utf8'),
        kitIds,
        'lab-m31.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M32: the Stage 4 files stay right after the M31 rooms; the M32 Lab rooms follow them and
  // later stage files load after those (append only, lesson G1).
  const afterM31 = lateNew.filter((f) => STAGES_AFTER_M31.includes(basename(f) as never));
  const newer = lateNew.filter((f) => !STAGES_AFTER_M31.includes(basename(f) as never));
  for (const f of afterM31) loadLate(f);
  const lab32 = encounters ? join(encounters, 'lab-m32.yaml') : null;
  if (lab32 && existsSync(lab32))
    arenas.push(
      ...loadArenas(
        readFileSync(lab32, 'utf8'),
        kitIds,
        'lab-m32.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M33a: Stage 5 stays right after the M32 rooms; the M33 Lab rooms follow it and later
  // stage files (reedwater.yaml in M33b) load after those (append only, lesson G1).
  const afterM32 = newer.filter((f) => STAGES_AFTER_M32.includes(basename(f) as never));
  const newest = newer.filter((f) => !STAGES_AFTER_M32.includes(basename(f) as never));
  for (const f of afterM32) loadLate(f);
  const lab33 = encounters ? join(encounters, 'lab-m33.yaml') : null;
  if (lab33 && existsSync(lab33))
    arenas.push(
      ...loadArenas(
        readFileSync(lab33, 'utf8'),
        kitIds,
        'lab-m33.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M34b: Reedwater stays right after the M33 rooms; the M34 Lab rooms follow it and later
  // stage files (medicineroad.yaml in M34d) load after those (append only, lesson G1).
  const afterM33 = newest.filter((f) => STAGES_AFTER_M33.includes(basename(f) as never));
  const newest34 = newest.filter((f) => !STAGES_AFTER_M33.includes(basename(f) as never));
  for (const f of afterM33) loadLate(f);
  const lab34 = encounters ? join(encounters, 'lab-m34.yaml') : null;
  if (lab34 && existsSync(lab34))
    arenas.push(
      ...loadArenas(
        readFileSync(lab34, 'utf8'),
        kitIds,
        'lab-m34.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M36a: The Medicine Road stays right after the M34 rooms; the M36 Lab rooms follow it,
  // then Stage 6 (append only, lesson G1, review 26 check 16).
  const afterM34 = newest34.filter((f) => STAGES_AFTER_M34.includes(basename(f) as never));
  const newest36 = newest34.filter((f) => !STAGES_AFTER_M34.includes(basename(f) as never));
  for (const f of afterM34) loadLate(f);
  const lab36 = encounters ? join(encounters, 'lab-m36.yaml') : null;
  // M36a creates the file with no rooms (`arenas: []`); M36b adds the first.
  if (lab36 && existsSync(lab36) && !/^arenas:\s*\[\]\s*$/m.test(readFileSync(lab36, 'utf8')))
    arenas.push(
      ...loadArenas(
        readFileSync(lab36, 'utf8'),
        kitIds,
        'lab-m36.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  const afterM35 = newest36.filter((f) => STAGES_AFTER_M35.includes(basename(f) as never));
  const newest37 = newest36.filter((f) => !STAGES_AFTER_M35.includes(basename(f) as never));
  for (const f of afterM35) loadLate(f);
  // M37a: the M37 Lab rooms follow Stage 6; The Vanishing Survey (M37d) follows them, and any
  // later stage file after that (append only, lesson G1, review 28 check 14).
  const lab37 = encounters ? join(encounters, 'lab-m37.yaml') : null;
  if (lab37 && existsSync(lab37) && !/^arenas:\s*\[\]\s*$/m.test(readFileSync(lab37, 'utf8')))
    arenas.push(
      ...loadArenas(
        readFileSync(lab37, 'utf8'),
        kitIds,
        'lab-m37.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  const afterM36 = newest37.filter((f) => STAGES_AFTER_M36.includes(basename(f) as never));
  const newest38 = newest37.filter((f) => !STAGES_AFTER_M36.includes(basename(f) as never));
  for (const f of afterM36) loadLate(f);
  // M38c: the M38 Lab rooms follow The Vanishing Survey; later stage files load after them
  // (append only, lesson G1).
  const lab38 = encounters ? join(encounters, 'lab-m38.yaml') : null;
  if (lab38 && existsSync(lab38) && !/^arenas:\s*\[\]\s*$/m.test(readFileSync(lab38, 'utf8')))
    arenas.push(
      ...loadArenas(
        readFileSync(lab38, 'utf8'),
        kitIds,
        'lab-m38.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M39e: Stage 7 loads after the M39 Lab rooms (below).
  const late40 = (f: string) =>
    STAGES_AFTER_M39.includes(basename(f) as never) ||
    STAGES_AFTER_M40.includes(basename(f) as never);
  for (const f of newest38.filter((f) => !late40(f))) loadLate(f);
  // M39b: the M39 Lab rooms follow every arena of 0.39.0 (The Road Between's included), so
  // each earlier arena keeps its index (review 32 check 14, lesson G1).
  const lab39 = encounters ? join(encounters, 'lab-m39.yaml') : null;
  if (lab39 && existsSync(lab39) && !/^arenas:\s*\[\]\s*$/m.test(readFileSync(lab39, 'utf8')))
    arenas.push(
      ...loadArenas(
        readFileSync(lab39, 'utf8'),
        kitIds,
        'lab-m39.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  for (const f of newest38.filter((f) => STAGES_AFTER_M39.includes(basename(f) as never)))
    loadLate(f);
  // M40b: the M40 Lab rooms follow Stage 7, so every arena of 0.40.0 keeps its index (review 34
  // check 14, lesson G1); Stage 8's arenas (M40f) load after them.
  const lab40 = encounters ? join(encounters, 'lab-m40.yaml') : null;
  if (lab40 && existsSync(lab40) && !/^arenas:\s*\[\]\s*$/m.test(readFileSync(lab40, 'utf8')))
    arenas.push(
      ...loadArenas(
        readFileSync(lab40, 'utf8'),
        kitIds,
        'lab-m40.yaml',
        weaponYaml.map((w) => w.id),
      ),
    );
  // M40a: Stage 8 loads after Stage 7 and (M40b) the M40 Lab rooms (lesson G1).
  for (const f of newest38.filter((f) => STAGES_AFTER_M40.includes(basename(f) as never)))
    loadLate(f);
  // M32: an injury names two roster heroes.
  for (const a of arenas as { id: string; injury?: { injured: string; successor: string } }[])
    if (a.injury && !(heroIds.includes(a.injury.injured) && heroIds.includes(a.injury.successor)))
      problems.push(`${a.id}: the injury names unknown heroes`);
  if (problems.length > 0) throw new HeroDataError(problems.join('\n'));
  // M25: ladders and evidence outcomes shared by stages; arenas name known ones.
  const objectives = (
    objectivesFile
      ? loadObjectives(readFileSync(objectivesFile, 'utf8'), basename(objectivesFile))
      : { ladders: [], outcomes: [] }
  ) as { ladders: { id: string; states: { id: string }[] }[]; outcomes: { id: string }[] };
  const objectiveProblemsAll: string[] = [];
  type ArenaObj = {
    id: string;
    objectives: { units: { id: string; ladder: string }[]; cases: { outcome: string }[] } | null;
    grade: { conditionCaps: { ladder: string; state: string }[] } | null;
  };
  for (const a of arenas as ArenaObj[]) {
    for (const u of a.objectives?.units ?? [])
      if (!objectives.ladders.some((l) => l.id === u.ladder))
        objectiveProblemsAll.push(`${a.id}: unit "${u.id}" names unknown ladder "${u.ladder}"`);
    for (const c of a.objectives?.cases ?? [])
      if (!objectives.outcomes.some((o) => o.id === c.outcome))
        objectiveProblemsAll.push(`${a.id}: a case names unknown outcome "${c.outcome}"`);
    for (const cap of a.grade?.conditionCaps ?? []) {
      const l = objectives.ladders.find((x) => x.id === cap.ladder);
      if (!l || !l.states.some((x) => x.id === cap.state))
        objectiveProblemsAll.push(
          `${a.id}: condition cap names unknown "${cap.ladder}.${cap.state}"`,
        );
    }
  }
  if (objectiveProblemsAll.length > 0) throw new HeroDataError(objectiveProblemsAll.join('\n'));
  // M20: corridor and room beats name a known corridor and room; a room beat is as wide
  // as its room (the exit is at the room's right edge).
  const stageProblems: string[] = [];
  const corridorIds = new Set(
    ((mounted as { corridors?: { id: string }[] } | null)?.corridors ?? []).map((c) => c.id),
  );
  const rooms =
    (greenhouse as { rooms?: { id: string; width: number; assets: { id: string }[] }[] } | null)
      ?.rooms ?? [];
  type StageBeat = {
    id: string;
    corridor: string;
    room: string;
    arena: number;
    width: number;
    branch: { assets: string[] } | null;
  };
  for (const st of stages as { id: string; beats: StageBeat[] }[])
    for (const b of st.beats) {
      if (b.corridor && !corridorIds.has(b.corridor))
        stageProblems.push(`${st.id}.${b.id}: unknown corridor "${b.corridor}"`);
      // M28: an arena beat is as wide as its arena (the exit is at the arena's right edge).
      const ar = (arenas as { id: string; width: number }[])[b.arena];
      if (b.arena >= 0 && ar && ar.width !== b.width)
        stageProblems.push(
          `${st.id}.${b.id}: width ${b.width} differs from arena "${ar.id}" (${ar.width})`,
        );
      if (b.room) {
        const r = rooms.find((x) => x.id === b.room);
        if (!r) stageProblems.push(`${st.id}.${b.id}: unknown room "${b.room}"`);
        else if (r.width !== b.width)
          stageProblems.push(
            `${st.id}.${b.id}: width ${b.width} differs from room "${r.id}" (${r.width})`,
          );
        for (const name of b.branch?.assets ?? [])
          if (r && !r.assets.some((x) => x.id === name))
            stageProblems.push(
              `${st.id}.${b.id}: the branch keeps "${name}", not an asset of room "${r.id}"`,
            );
      }
    }
  // M21: Academy drills name a known room, corridor or showcase of the lesson's hero.
  type Drill = {
    room: string | null;
    corridor: string | null;
    showcase: string | null;
    arena: string | null;
  };
  const routes =
    (
      progression as {
        academy?: { lessons: { id: string; hero: string | null; drill: Drill | null }[] }[];
      }
    ).academy ?? [];
  for (const r of routes)
    for (const l of r.lessons) {
      if (l.hero && !heroIds.includes(l.hero))
        stageProblems.push(`progression.yaml: ${l.id}: unknown hero "${l.hero}"`);
      const d = l.drill;
      if (!d) continue;
      if (d.room && !rooms.some((x) => x.id === d.room))
        stageProblems.push(`progression.yaml: ${l.id}: unknown room "${d.room}"`);
      if (d.corridor && !corridorIds.has(d.corridor))
        stageProblems.push(`progression.yaml: ${l.id}: unknown corridor "${d.corridor}"`);
      if (d.showcase) {
        const h = heroYaml.find((x) => x.id === (l.hero ?? ''));
        if (!h?.showcases?.some((s) => s.id === d.showcase && s.partner))
          stageProblems.push(
            `progression.yaml: ${l.id}: "${d.showcase}" is not a pair showcase of the lesson's hero`,
          );
      }
      if (d.arena && !(arenas as { id: string }[]).some((x) => x.id === d.arena))
        stageProblems.push(`progression.yaml: ${l.id}: unknown arena "${d.arena}"`);
      if ([d.room, d.corridor, d.showcase, d.arena].filter(Boolean).length !== 1)
        stageProblems.push(
          `progression.yaml: ${l.id}: a drill names one room, corridor or showcase`,
        );
    }
  // Campaign stages are stage files.
  for (const c of (progression as { campaign?: { id: string }[] }).campaign ?? [])
    if (!(stages as { id: string }[]).some((s) => s.id === c.id))
      stageProblems.push(`progression.yaml: campaign stage "${c.id}" has no stage file`);
  if (stageProblems.length > 0) throw new HeroDataError(stageProblems.join('\n'));
  // M26: the Mission Hub catalogue names campaign stages, heroes and arenas.
  const missions = missionsFile
    ? loadMissions(
        readFileSync(missionsFile, 'utf8'),
        ((progression as { campaign?: { id: string }[] }).campaign ?? []).map((c) => c.id),
        heroIds,
        (arenas as { id: string }[]).map((a) => a.id),
        basename(missionsFile),
        (stages as { id: string }[]).map((s) => s.id),
      )
    : { timeline: [], packages: [], storyChoices: [] };
  // M34a: the Medicine Road ledger and grade.
  const medicine = medicineFile
    ? loadMedicineRoad(readFileSync(medicineFile, 'utf8'), basename(medicineFile))
    : null;
  // M37a: The Vanishing Survey's manifest, records and grade.
  const survey = surveyFile
    ? loadVanishingSurvey(readFileSync(surveyFile, 'utf8'), basename(surveyFile))
    : null;
  // M38a: The Road Between's escort records and grade.
  const road = roadFile
    ? loadRoadBetween(readFileSync(roadFile, 'utf8'), basename(roadFile))
    : null;
  // M39a: Stage 7's Hidden Ledger record and grade.
  const ledger = ledgerFile
    ? loadHiddenLedger(readFileSync(ledgerFile, 'utf8'), basename(ledgerFile))
    : null;
  // M40a: Stage 8's Intervention record and grade.
  const intervention = interventionFile
    ? loadIntervention(readFileSync(interventionFile, 'utf8'), basename(interventionFile))
    : null;
  // M41a: the Random Operations data (its own export, outside the rules hash; review 36 a).
  const operations = operationsFile
    ? loadOperations(
        readFileSync(operationsFile, 'utf8'),
        {
          kits: baseEnemies.map((e) => ({
            id: e.id,
            role: e.profile?.role ?? null,
            bodyWidth: e.bodyWidth,
          })),
          arenas: (arenas as { id: string; width: number }[]).map((a) => ({
            id: a.id,
            width: a.width,
          })),
          weapons: weaponYaml.map((w) => w.id),
          stages: (stages as { id: string }[]).map((x) => x.id),
          missions: (missions as { packages: { id: string }[] }).packages.map((m) => m.id),
        },
        basename(operationsFile),
      )
    : null;
  // M41b (review 36 reading c): one registry arena per operation profile, with no waves (the
  // manifest's acts are handed to the wave runner at launch). They load after every arena of
  // 0.41.0, so no arena index moves (lesson G1).
  if (operations) arenas.push(...opsRegistryArenas(operations, arenas));
  return `// GENERATED by packages/data/src/generate.ts from packages/data/heroes/*.yaml,
// packages/data/enemies/*.yaml, packages/data/weapons/*.yaml,
// packages/data/encounters/*.yaml, packages/data/stages/*.yaml, packages/data/coop/coop.yaml,
// packages/data/progression/progression.yaml, packages/data/mounted/mounted.yaml,
// packages/data/greenhouse/greenhouse.yaml, packages/data/objectives/objectives.yaml,
// packages/data/missions/missions.yaml, packages/data/missions/medicineroad.yaml,
// packages/data/missions/vanishingsurvey.yaml, packages/data/missions/roadbetween.yaml,
// packages/data/missions/hiddenledger.yaml, packages/data/missions/intervention.yaml and
// packages/data/operations/operations.yaml. Do not edit by hand:
// change the YAML and run \`pnpm gen:heroes\`.
import type {
  ArenaDef,
  CoopDef,
  DifficultyDef,
  EnemyProfile,
  GreenhouseDef,
  HeroDef,
  HiddenLedgerDef,
  InterventionDef,
  MedicineRoadDef,
  MissionsDef,
  MountedDef,
  ObjectivesDef,
  OperationsDef,
  ProgressionDef,
  RoadBetweenDef,
  StageDef,
  VanishingSurveyDef,
  WeaponDef,
} from './types';

export const HERO_DATA: readonly HeroDef[] = ${heroes};

export const ENEMY_DATA: readonly HeroDef[] = ${kits};

/** AI profiles aligned with ENEMY_DATA (null: the training enemy has none). */
export const ENEMY_PROFILES: readonly (EnemyProfile | null)[] = ${profiles};

/** M19: base kit id -> its [variant kit id, minimum difficulty index] list. */
export const ENEMY_VARIANTS: Readonly<Record<string, readonly (readonly [string, number])[]>> =
  ${variants};

export const WEAPON_DATA: readonly WeaponDef[] = ${arms};

export const DIFFICULTY_DATA: readonly DifficultyDef[] = ${JSON.stringify(difficulty, null, 2)};

export const ARENA_DATA: readonly ArenaDef[] = ${JSON.stringify(arenas, null, 2)};

export const COOP_DATA: CoopDef = ${JSON.stringify(coop, null, 2)};

export const STAGE_DATA: readonly StageDef[] = ${JSON.stringify(stages, null, 2)};

export const PROGRESSION_DATA: ProgressionDef = ${JSON.stringify(progression, null, 2)};

export const MOUNTED_DATA: MountedDef | null = ${JSON.stringify(mounted, null, 2)};

export const GREENHOUSE_DATA: GreenhouseDef | null = ${JSON.stringify(greenhouse, null, 2)};

export const OBJECTIVES_DATA: ObjectivesDef = ${JSON.stringify(objectives, null, 2)};

export const MISSIONS_DATA: MissionsDef = ${JSON.stringify(missions, null, 2)};

export const MEDICINE_ROAD_DATA: MedicineRoadDef | null = ${JSON.stringify(medicine, null, 2)};

export const VANISHING_SURVEY_DATA: VanishingSurveyDef | null = ${JSON.stringify(survey, null, 2)};

export const ROAD_BETWEEN_DATA: RoadBetweenDef | null = ${JSON.stringify(road, null, 2)};

export const HIDDEN_LEDGER_DATA: HiddenLedgerDef | null = ${JSON.stringify(ledger, null, 2)};

export const INTERVENTION_DATA: InterventionDef | null = ${JSON.stringify(intervention, null, 2)};

export const OPERATIONS_DATA: OperationsDef | null = ${JSON.stringify(operations, null, 2)};
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(GENERATED_PATH, generate());
  console.log(`wrote ${GENERATED_PATH}`);
}
