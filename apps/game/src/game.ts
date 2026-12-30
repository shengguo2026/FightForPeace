import { setOpsArt } from './scenes/artPlan';
import { type OpsGuardSnapshot, opsGuardSnapshot } from './scenes/opsGuardView';
import {
  type FacingMode,
  type SharedState,
  type ArenaObjectivesDef,
  type ObjectiveCheckpoint,
  type ObjectiveGrade,
  type ObjectiveState,
  objectiveCheckpoint,
  objectiveDefs,
  objectiveGrade,
  objectiveHint,
  restoreObjectives,
  unitCondition,
  becomeSupporter,
  claimCache,
  handOver,
  ItemState,
  MoveState,
  type TrainerSettings,
  type RecipeDef,
  fx,
  heroOf,
  type Fighter,
  type FrameInput,
  SIM_HZ,
  type World,
  createAccumulator,
  createWorld,
  escapeOpen,
  hashWorld,
  type Projectile,
  type Item,
  type Environment,
  type Encounter,
  HEROES,
  armDummy,
  resetArmory,
  resetEnvironment,
  setFacingMode,
  setHero,
  applyHeroChoices,
  step,
  type CoopState,
  type StageRun,
  STAGES,
  METER,
  type WorldOptions,
  type Pursuit,
  type Greenhouse,
  ROOMS,
  greenhouseHint,
  CORRIDORS,
  DIFFICULTIES,
  PursuitPhase,
  actionable,
  proxyInput,
  restoreWorld,
  snapshotWorld,
  setupShowcase,
  showcaseOptions,
  type ShowcaseDef,
  type M33State,
  bikeRecord,
  carryingObjective,
  holdSpots,
  ARENAS,
  CurrentResult,
  m36HoldOpen,
  fxToPixels,
  m34ChannelSpot,
  m34Hint,
  m37Hint,
  caseInReach,
  surveyOf,
  surveyTray,
  m37Poses,
  jobProgress,
  hiddenOf,
  hlJobProgress,
  m39Hint,
  ENEMIES,
  PK_DATA,
  m40Hint,
  peaceOf,
  pkJobProgress,
  pkMarked,
  pkWenshouEffects,
  pkDamonAction,
  pkHanAttempt,
  Result,
  type PkRecord,
  wenshouEffects,
  renJarred,
  roadExitShut,
  roadConvoy,
  cranePreview,
  cartInReach,
  collateralCare,
  districtChannel,
  districtOf,
  m36ChannelSpot,
  markersHidden,
  loadInReach,
  crewOf,
  yardState,
  stationInReach,
  type WorldSnapshot,
  labArmChain,
  marshalCheckpoint,
  restartMarshal,
  revealDue,
  exitOpen,
  nextBeat,
  RunPhase,
  surveyExitShut,
  custodyRecord,
  type GuideNext,
  stageGuide,
  opsGuide,
  opsGuardGuide,
  S8_REVIEWS,
} from '@ffp/sim';
import type { M34Snapshot } from './scenes/m34View';
import type { M36CrewSnapshot, M36Snapshot } from './scenes/m36View';
import type { M37Snapshot } from './scenes/m37View';
import type { M38Snapshot } from './scenes/m38View';
import type { M39Snapshot } from './scenes/m39View';
import type { M40JobView, M40Snapshot } from './scenes/m40View';
import { m40cSite } from './scenes/m40cView';

const IDLE: FrameInput = { moveX: 0, moveZ: 0, pressed: 0, held: 0, dirPressed: 0 };
/** M19: Marek's mounted intercept and the greenhouse room it leads into. */
export const INTERCEPT = 'marek-intercept';
export const MAREK_ROOM = 'boss-marek';
/** M36c Lab: the courier pursuit and the Yard it leads into. */
export const S6_PURSUIT = 'pursuit-s6';
export const S6_YARD = 'lab-m36-pursuit';
/** Frames the intercept's result stays on screen before Marek's room opens. */
const CHAIN_FRAMES = 150;
/** M36b: how far behind a cart (px of depth, fixed point) its picture covers a person. */
const CART_COVER = 180 * 256;
/** M36c: how far behind the extraction truck its picture covers a body (fixed point). */
const TRUCK_COVER = 260 * 256;
/** M34c Lab: the two rooms of *The Roadmaster Stopped*. */
const ROADMASTER_ROOMS = ['lab-m34-roadmaster', 'lab-m34-roadmaster-end'] as const;
/** M36d: Brandt's Lab rooms (each phase alone, then the whole fight). */
export const BRANDT_ROOMS = [
  'lab-m36-brandt-1',
  'lab-m36-brandt-2',
  'lab-m36-brandt-3',
  'lab-m36-brandt',
] as const;
/** M34b: the two bike sections the Lab chains (the second follows the first, §10.1). */
const BIKE_SECTIONS = ['broken-road-track', 's4-broken-road'] as const;
import {
  DEFAULT_GAMEPAD,
  DEFAULT_KEYBOARD_P1,
  DeviceHub,
  KeyLabelSource,
  type KeyboardP2Preset,
  keyboardP2,
  type SimHooks,
} from '@ffp/platform';

/** Max simulation steps per render frame; any further debt is dropped (tab was hidden). */
export const MAX_STEPS_PER_FRAME = 5;
/** Training dummies in the M1 Lab stage. */
export const LAB_DUMMIES = 2;

/** What the renderer draws: the last two simulation states and how far between them we are. */
export interface RenderSnapshot {
  previous: readonly Fighter[];
  current: readonly Fighter[];
  alpha: number;
  /** Projectiles in flight (current state; they are not interpolated). */
  projectiles: readonly Projectile[];
  /** Held heroes whose Grab escape window is open this frame (the telegraph). */
  escapeOpen: ReadonlySet<number>;
  /** Simulation frame of `current`. */
  frame: number;
  /** Weapons and fragments (current state). */
  items: readonly Item[];
  /** Scenery: the pillar, the sluice boards and the cog (current state). */
  environment: Environment;
  /** M7 arena mode: the encounter (waves, view, boss, devices), or null in the Lab. */
  encounter: Encounter | null;
  /** Stage width in pixels (the arena width; 1920 in the Lab). */
  stageWidth: number;
  /** Changes whenever the session replaces its world (arena start, restart, Lab). */
  generation: number;
  /** M8 co-op: the invitation, the last co-op event and telemetry (current state). */
  coop: CoopState;
  /** M9 stage journey: beat, locks, workers, food, checkpoint and counters (or null). */
  run: StageRun | null;
  /** M37d: the sim's own exit test (every stage gate, the survey's included), so the GO arrow
   * never points at a closed exit (Guo, M37d test). */
  exitOpen: boolean;
  /** Playtest M40d: the Stages 1 to 6 next-step guide (or null; Stage 7 and 8 have their own). */
  guide: GuideNext | null;
  /** M41b: the Operation Captain's body id while he stands (0: none). */
  opsCaptain: number;
  /** M41b follow-up 2: a Random Operations run (the bikes are drawn at on-foot size). */
  ops: boolean;
  /** M41c: a Safeguard operation's target, channels, extraction and transfer (or null). */
  guard: OpsGuardSnapshot | null;
  /** M17 mounted pursuit (or null). */
  pursuit: Pursuit | null;
  /** M18 greenhouse room (or null) and each standing hero's Interact prompt there. */
  greenhouse: Greenhouse | null;
  greenhouseHints: readonly { x: number; z: number; hint: number }[];
  /** M17: the run is Cheat-Assisted; the Lab's infinite Attack Bar is on. */
  cheatAssisted: boolean;
  infiniteMeter: boolean;
  /** M24 shared systems (movers, platforms, stations, incidents), or null. */
  shared: SharedState | null;
  /** M25 objectives (units, cases, channels), the room's live grade and each hero's hold hint. */
  objectives: ObjectivesSnapshot | null;
  /** M33a Reedwater state (custody, Ledger, zones, escapes, the gate), or null. */
  m33: M33State | null;
  /** M34b Medicine Road state (truck, cases, holds, Ledger) with its hold spots, or null. */
  m34: M34Snapshot | null;
  /** M36b Stage 6 district (corridors, devices, cargo, carts, record), or null. */
  m36: M36Snapshot | null;
  /** M37b *The Vanishing Survey* cases, holds, carriers and the Evidence Tray, or null. */
  m37: M37Snapshot | null;
  /** M38c *The Road Between* record, travellers and racket jobs, or null. */
  m38: M38Snapshot | null;
  /** M39b *The Hidden Ledger* record, holds, people, crew jobs and Wenshou, or null. */
  m39: M39Snapshot | null;
  /** M40b *Fight for Peace* record, holds, cohorts, Compact jobs and Wenshou, or null. */
  m40: M40Snapshot | null;
  /** M35a: the practice place (the Academy's training yard or the Lab's mill corner), or null. */
  place: PracticePlace | null;
}

/** M35a (AC-11): where Free Practice and a lesson without a drill stand. */
export type PracticePlace = 'yard' | 'mill';

export interface ObjectivesSnapshot {
  state: ObjectiveState;
  defs: ArenaObjectivesDef;
  grade: ObjectiveGrade | null;
  conditions: number[];
  /** M34c: where each hostile channel is worked now (px): a truck or a barrier moves it. */
  spots: readonly { x: number; z: number }[];
  hints: readonly { x: number; z: number; hint: number }[];
  /** A Lab checkpoint copy is held (the Restore button works). */
  checkpoint: boolean;
  /** M28: part of a stage run (the player HUD holds the upper left corner). */
  inRun: boolean;
  /** M36b: the jammer stands, so the floor markers hide (labels, shapes, colours stay). */
  markersHidden?: boolean;
}

/**
 * LAN co-op: while set, the session steps with the partner's game (M12 lockstep, M15
 * prediction and rollback; see apps/game/src/net/netplay.ts). This game's player is always
 * the local Player 1 device; in the world it plays slot `localSlot`.
 */
export interface NetDriver {
  readonly localSlot: number;
  /** Once per render frame before stepping: timers, and pause or focus requests. */
  poll(): void;
  /**
   * Re-simulates what late inputs corrected, then up to `steps` new frames: `sample`
   * reads this computer's input, `before` runs before every new frame. Returns the inputs
   * of every new frame.
   */
  advance(steps: number, sample: () => FrameInput, before: () => void): FrameInput[][];
}

export interface FrameReport {
  frame: number;
  hash: number;
  paused: boolean;
  /** Inputs fed to the simulation during this render frame: steps × players. */
  inputs: FrameInput[][];
}

/**
 * Owns the simulation, the input devices and the fixed-step accumulator. The renderer
 * only reads snapshots; it never writes to the world. While the hub reports a pause
 * (user pause or a lost controller) the simulation does not step at all.
 */
export class GameSession {
  world: World;
  readonly labels = new KeyLabelSource();
  readonly devices = new DeviceHub({
    keyboardP1: DEFAULT_KEYBOARD_P1,
    keyboardP2: keyboardP2('numpad'),
    gamepad: DEFAULT_GAMEPAD,
  });
  private readonly accumulator = createAccumulator({ hz: SIM_HZ, maxSteps: MAX_STEPS_PER_FRAME });
  private previous: Fighter[];
  private alpha = 0;
  private generation = 0;
  /** Counts the worlds started (each start opens the loading screen's gate, loading.ts). */
  get worldGeneration(): number {
    return this.generation;
  }
  /**
   * Test hooks (dev and e2e builds): run before every simulation step, so browser tests
   * press keys on exact simulation frames however slowly the browser renders. A hook
   * that returns true is removed.
   */
  readonly stepHooks: (() => boolean | void)[] = [];
  /**
   * M10: while a shell screen (menus, briefing, results) is open the simulation does not
   * step at all; the world waits exactly where it is.
   */
  held = false;
  /**
   * M11 recipe playback: while set, Player 1's input comes from this pilot (Academy
   * demonstrations, My Combos playback); the player's own input is still sampled and
   * passed in, so a press can stop the playback.
   */
  pilot: ((world: World, own: FrameInput) => FrameInput) | null = null;
  /**
   * M21 Move Preview and pair lessons: while set, Player 2's seat is the demonstration
   * partner and its input comes from this pilot.
   */
  partnerPilot: ((world: World) => FrameInput) | null = null;
  /** M21 Move Preview: simulation speed (1 normal, 0.5 half speed). Local play only. */
  speed = 1;
  /** M11: run after every simulation step (Academy lesson goals). */
  readonly afterStep: ((world: World) => void)[] = [];
  /** M12: the Wi-Fi lockstep driver (null: solo and same-device play). */
  net: NetDriver | null = null;

  constructor(
    private readonly seed: number,
    private readonly trainer: Partial<TrainerSettings> = {},
  ) {
    this.world = this.labWorld();
    this.previous = cloneFighters(this.world.bodies);
    this.generation += 1;
  }

  /** M35a: the place the current practice world stands in (presentation; null: elsewhere). */
  private practicePlace: { place: PracticePlace; generation: number } | null = null;
  /** M35a: the place of the world on screen: the training yard, the mill corner, or null. */
  get place(): PracticePlace | null {
    const p = this.practicePlace;
    return p && p.generation === this.generation ? p.place : null;
  }

  /**
   * M11 Academy and Free Practice: one training enemy in front of Player 1, the hero and
   * loadout picked, and (Cheat Practice only) cheats. M35a (AC-11, plan decision 7): in the
   * training yard by default (no hazards, breakables or scenery; the floor's weapons only
   * with `armory`); `place: 'mill'` keeps the Lab's mill corner with its scenery and weapons.
   */
  startPractice(options: {
    hero: string;
    loadout?: WorldOptions['loadouts'];
    cheats?: WorldOptions['cheats'];
    trainer?: Partial<TrainerSettings>;
    meter?: number;
    place?: PracticePlace;
    armory?: boolean;
    /** M35b: a lesson's training dummies (two for the two-partner defense lesson). */
    dummies?: number;
    /** M35b: the demonstration partner's hero (Player 2's seat) in a partner lesson. */
    partner?: string;
    /** M35b: the dummy takes counter-hits (a recipe that opens with a counter-trip). */
    counterHit?: boolean;
  }): void {
    const place = options.place ?? 'yard';
    this.world = createWorld(this.seed, {
      dummies: options.dummies ?? 1,
      armory: place === 'mill' || (options.armory ?? true),
      environment: place === 'mill',
      heroes: options.partner ? [options.hero, options.partner] : [options.hero],
      loadouts: options.loadout,
      cheats: options.cheats,
      trainer: { ...this.trainer, ...options.trainer },
      ...(options.counterHit ? { counterHit: true } : {}),
    });
    const h = heroOf(this.world, 0);
    const d = this.world.bodies.find((b) => b.team === 'enemy');
    if (h && d) this.placeHero(0, d, 160);
    if (h && options.meter) h.meter = Math.trunc((METER.max * options.meter) / 100);
    this.previous = cloneFighters(this.world.bodies);
    this.generation += 1;
    this.practicePlace = { place, generation: this.generation };
  }

  /**
   * M21 Move Preview: the practice yard with one training dummy, the hero in front of it
   * and, for a pair route, the demonstration partner behind it (Player 2's seat).
   */
  startShowcase(hero: string, sc: ShowcaseDef | null, loadout?: WorldOptions['loadouts']): void {
    this.world = createWorld(this.seed, showcaseOptions(hero, sc, { loadouts: loadout }));
    setupShowcase(this.world, sc);
    this.previous = cloneFighters(this.world.bodies);
    this.generation += 1;
  }

  /** M6: the Lab is the mill corner, with its two weapons and its scenery. */
  private labWorld(): World {
    return createWorld(this.seed, {
      dummies: LAB_DUMMIES,
      trainer: this.trainer,
      armory: true,
      environment: true,
    });
  }

  /**
   * M7 arena mode: a fresh world for `arena` at `difficulty` (ids from the arena table),
   * or the Lab again when `arena` is null. Player heroes keep their selection.
   */
  startArena(
    arena: string | null,
    difficulty = 'medium',
    beat = 0,
    extra: Pick<
      WorldOptions,
      | 'loadouts'
      | 'cheats'
      | 'heroes'
      | 'steeringAssist'
      | 'intercept'
      | 'aids'
      | 'bikes'
      | 'escorts'
      | 'yardDenied'
      | 'operation'
    > = {},
    seed = this.seed,
  ): void {
    const heroes = [0, 1].map((slot) => heroOf(this.world, slot)?.hero);
    // M9: a stage id starts the stage journey (from `beat` when practising a later beat).
    const stage = arena !== null && STAGES.some((s) => s.id === arena);
    // M17: a corridor id starts a mounted pursuit with the heroes on stage.
    const corridor = arena !== null && CORRIDORS.some((c) => c.id === arena);
    // M18: a greenhouse room id starts that room with the heroes on stage.
    const room = arena !== null && ROOMS.some((r) => r.id === arena);
    const players = heroes.flatMap((h) => (h === undefined ? [] : [HEROES[h]?.id ?? 'mountain']));
    this.world = stage
      ? createWorld(seed, { stage: arena, difficulty, beat, ...extra })
      : corridor
        ? createWorld(seed, {
            pursuit: arena,
            difficulty,
            heroes: extra.heroes ?? players,
            ...extra,
          })
        : room
          ? createWorld(seed, {
              greenhouse: arena,
              difficulty,
              heroes: extra.heroes ?? players,
              ...extra,
            })
          : arena
            ? createWorld(seed, {
                arena,
                difficulty,
                holdForm: this.labHoldForm,
                ...(this.labYardDenied ? { yardDenied: true } : {}),
                ...carryOver(this.world),
                ...extra,
              })
            : this.labWorld();
    // The heroes carry over from the previous world unless the caller chose them.
    if (!extra.heroes)
      heroes.forEach((h, slot) => {
        const id = h === undefined ? undefined : HEROES[h]?.id;
        if (id && heroOf(this.world, slot)) setHero(this.world, slot, id);
      });
    // M41b: an operation's art comes from its manifest (artPlan.ts).
    setOpsArt(this.world.ops?.manifest ?? null);
    this.previous = cloneFighters(this.world.bodies);
    this.generation += 1;
  }

  /** Lab: the training enemy's script (who attacks, which attack, how often). */
  setTrainer(settings: Partial<TrainerSettings>): void {
    Object.assign(this.world.trainer, settings);
    for (const d of this.world.bodies)
      if (d.team === 'enemy') d.aiTimer = this.world.trainer.interval;
  }

  /** Advances by the wall time since the last render frame. Pads must be polled first. */
  advance(elapsedMs: number): FrameReport {
    if (this.net) return this.advanceNet(this.net, elapsedMs);
    this.devices.poll();
    const paused = this.devices.paused || this.held || this.revealHold;
    // While paused the accumulator is not fed, so no time debt builds up.
    const { steps, alpha } = this.accumulator.advance(paused ? 0 : elapsedMs * this.speed);
    const inputs: FrameInput[][] = [];
    for (let i = 0; i < (paused ? 0 : steps); i += 1) {
      this.runStepHooks();
      if (this.devices.paused) break; // a test hook paused the game on this exact step
      this.previous = cloneFighters(this.world.bodies);
      const frame = this.devices.sampleFrame();
      if (this.pilot) frame[0] = this.pilot(this.world, frame[0] ?? IDLE);
      if (this.partnerPilot) frame[1] = this.partnerPilot(this.world);
      inputs.push(frame);
      step(this.world, frame);
      for (const after of this.afterStep) after(this.world);
      // M36d: *The Line Is Cut* holds the clock on the calm frame Brandt's order reached.
      if (revealDue(this.world)) {
        this.revealHold = true;
        this.onReveal?.();
        break;
      }
    }
    if (!paused) this.alpha = alpha;
    this.chainMarshal();
    this.chainIntercept();
    this.chainYard();
    this.chainBikes();
    this.chainRoadmaster();
    this.noteReview();
    this.noteStageReview();
    this.noteBeat();
    return {
      frame: this.world.frame,
      hash: hashWorld(this.world),
      paused: this.devices.paused,
      inputs,
    };
  }

  /**
   * M20: a stage run moving between a corridor beat and a room beat (or one room and the
   * next) swaps what the scene draws; the renderer starts over on such a change.
   */
  private beatKey = '';
  private noteBeat(): void {
    const w = this.world;
    const key = w.run ? `${w.pursuit ? 1 : 0}/${w.greenhouse?.room ?? -1}` : '';
    if (key === this.beatKey) return;
    this.beatKey = key;
    if (key !== '') this.worldReplaced();
  }

  /**
   * M19: the intercept leads straight into Marek's room, carrying its outcome (an earned
   * opening when he was broken, his forced dismount otherwise). Local play only.
   */
  private chainIntercept(): void {
    // M20: inside a stage run the journey itself moves on to the yard.
    if (this.world.run) return;
    const p = this.world.pursuit;
    if (!p || CORRIDORS[p.corridor]?.id !== INTERCEPT || p.phase !== PursuitPhase.Complete) return;
    if (this.world.frame - p.phaseFrame < CHAIN_FRAMES) return;
    const difficulty = DIFFICULTIES[p.difficulty]?.id ?? 'medium';
    const cheats = this.world.cheats;
    this.startArena(MAREK_ROOM, difficulty, 0, {
      intercept: p.marek,
      cheats: { hero: [cheats.hero[0] ?? 0, cheats.hero[1] ?? 0], session: cheats.session },
    });
  }

  /**
   * M36c Lab: *The Courier Pursuit* leads into the Yard (lab-m36-pursuit) with what the ride
   * left: `yard_preparation_denied` and the escorts that got away (they take their formation
   * slots; a stopped escort is absent). Local play only.
   */
  private chainYard(): void {
    if (this.world.run) return;
    const p = this.world.pursuit;
    if (!p?.s6 || CORRIDORS[p.corridor]?.id !== S6_PURSUIT) return;
    if (p.phase !== PursuitPhase.Complete || this.world.frame - p.phaseFrame < CHAIN_FRAMES) return;
    const y = yardState(p);
    const difficulty = DIFFICULTIES[p.difficulty]?.id ?? 'medium';
    const cheats = this.world.cheats;
    this.startArena(S6_YARD, difficulty, 0, {
      escorts: y.escorts,
      ...(y.yardDenied ? { yardDenied: true } : {}),
      cheats: { hero: [cheats.hero[0] ?? 0, cheats.hero[1] ?? 0], session: cheats.session },
    });
  }

  /** M34b Lab: the hold form of the Medicine Road rooms (HoldForm: 0 hold, 1 toggle, 2 reduced). */
  labHoldForm = 0;
  /** M36b Lab: the pressure record's `yard_preparation_denied` (no jammer in the solar yard). */
  labYardDenied = false;
  /** M34b Lab: the second bike section follows the first (Two Bike Sections). */
  private bikeChain: string | null = null;

  /**
   * M34b Lab (§10.1): *Two Bike Sections* rides the Broken-Road Test Track, then the Stage 4
   * Broken Road straight after it, each hero's bike carried over with its exact Stability
   * (a bike at zero is lost for the run and its rider finishes on foot).
   */
  startBikeSections(difficulty = 'medium'): void {
    this.bikeChain = BIKE_SECTIONS[1];
    this.startArena(BIKE_SECTIONS[0], difficulty);
  }

  private chainBikes(): void {
    const next = this.bikeChain;
    const p = this.world.pursuit;
    if (!next || this.world.run) return;
    if (!p || CORRIDORS[p.corridor]?.id !== BIKE_SECTIONS[0]) {
      this.bikeChain = null;
      return;
    }
    if (p.phase !== PursuitPhase.Complete || this.world.frame - p.phaseFrame < CHAIN_FRAMES) return;
    this.bikeChain = null;
    const difficulty = DIFFICULTIES[p.difficulty]?.id ?? 'medium';
    const cheats = this.world.cheats;
    this.startArena(next, difficulty, 0, {
      bikes: bikeRecord(this.world),
      cheats: { hero: [cheats.hero[0] ?? 0, cheats.hero[1] ?? 0], session: cheats.session },
    });
  }

  /** M34c Lab: the second room of *The Roadmaster Stopped* follows the first. */
  private roadmasterAt: number | null = null;

  /**
   * M34c Lab: *The Roadmaster Stopped* plays Luo Jian's run on the road, then, once he has left
   * his bike and drawn back, the clinic yard straight after it with his carried record (his
   * Health goes on from there; nothing refills).
   */
  startRoadmaster(difficulty = 'medium'): void {
    this.startArena(ROADMASTER_ROOMS[0], difficulty);
    this.roadmasterAt = 0;
  }

  private chainRoadmaster(): void {
    const w = this.world;
    if (this.roadmasterAt === null || w.run) return;
    const e = w.encounter;
    if (!e || ARENAS[e.arena]?.id !== ROADMASTER_ROOMS[0]) {
      this.roadmasterAt = null;
      return;
    }
    if (!w.m32?.carried) return;
    if (this.roadmasterAt === 0) this.roadmasterAt = w.frame;
    if (w.frame - this.roadmasterAt < CHAIN_FRAMES) return;
    this.roadmasterAt = null;
    this.startArena(ROADMASTER_ROOMS[1], DIFFICULTIES[e.difficulty]?.id ?? 'medium', 0, {
      cheats: { hero: [w.cheats.hero[0] ?? 0, w.cheats.hero[1] ?? 0], session: w.cheats.session },
    });
  }

  /**
   * Wi-Fi play: the driver predicts the partner's late input, rolls back and re-simulates
   * when it arrives, and steps new frames with this computer's input applied at once.
   * Pauses are network holds (the driver handles them).
   */
  private advanceNet(net: NetDriver, elapsedMs: number): FrameReport {
    this.devices.poll();
    net.poll();
    const { steps, alpha } = this.accumulator.advance(this.held ? 0 : elapsedMs);
    const inputs = net.advance(
      this.held ? 0 : steps,
      () => this.devices.sampleFrame()[0] ?? IDLE,
      () => this.runStepHooks(),
    );
    this.alpha = alpha;
    this.noteStageReview();
    this.noteBeat();
    return { frame: this.world.frame, hash: hashWorld(this.world), paused: false, inputs };
  }

  /** M12: the partner's snapshot replaces the world (resynchronisation). */
  replaceWorld(world: World): void {
    this.world = world;
    this.previous = cloneFighters(world.bodies);
    this.generation += 1;
  }

  /** M15: the renderer starts over (the world jumped to an authoritative snapshot). */
  worldReplaced(): void {
    this.previous = cloneFighters(this.world.bodies);
    this.generation += 1;
  }

  /**
   * M40c: the Archive Review and the Leader Custody Review at their boundaries (plan): the Lab's
   * Stage 8 panel plays the room's review with the room's record once the room is cleared.
   */
  onPeaceReview: ((kind: 'archive' | 'leader', record: PkRecord) => void) | null = null;
  private reviewed: object | null = null;
  private noteReview(): void {
    const w = this.world;
    const e = w.encounter;
    const room = peaceOf(w);
    if (!e || !w.m40 || !room?.review || e.result !== Result.Cleared || this.reviewed === e) return;
    this.reviewed = e;
    this.onPeaceReview?.(room.review, w.m40.record);
  }

  /**
   * M40f (Stage 8 §3): the Evacuation, Archive and Leader Custody Reviews in the stage. Each plays
   * as the next link starts, after that link's checkpoint has committed (so a quit during the
   * review resumes at the checkpoint and plays it again), over the held simulation. Over Wi-Fi
   * the simulation is never held; the review's recap line is shown instead.
   */
  onStageReview:
    ((kind: 'evacuation' | 'archive' | 'leader', record: PkRecord, hold: boolean) => void) | null =
    null;
  private stageReviewKey = '';
  private noteStageReview(): void {
    const run = this.world.run;
    const j = run?.journey;
    if (!run || !j?.pk || !j.pkr) return;
    const beat = STAGES[run.stage]?.beats[run.beat];
    const kind = beat ? S8_REVIEWS[beat.id] : undefined;
    const key = `${this.generation}/${run.beat}`;
    if (!kind) {
      this.stageReviewKey = key;
      return;
    }
    if (this.stageReviewKey.endsWith(`/${run.beat}`)) return;
    this.stageReviewKey = key;
    // The review needs its checkpoint to have committed first (the commit before playback).
    if (run.checkpoint?.beat !== run.beat) return;
    const hold = !this.net;
    if (hold) this.revealHold = true;
    this.onStageReview?.(kind, j.pk, hold);
  }

  /** M36d: *The Line Is Cut* is playing; the fight waits on its calm frame. */
  revealHold = false;
  /** M36d: set by the Lab's Stage 6 panel (plays the stills, then calls endReveal). */
  onReveal: (() => void) | null = null;
  /** M36d: CP7, the world as Brandt's fight began, and the world it belongs to. */
  private marshal: { cp: WorldSnapshot; generation: number } | null = null;
  /** M36d: how many times a defeat restarted the fight from CP7 (Lab readout, tests). */
  marshalRestarts = 0;

  /** M36d: the stills ended (or were skipped): the fight goes on. */
  endReveal(): void {
    this.revealHold = false;
  }

  /** M36d: is this Brandt's fight (a Lab room of his)? */
  inMarshal(): boolean {
    const e = this.world.encounter;
    return !!e && (BRANDT_ROOMS as readonly string[]).includes(ARENAS[e.arena]?.id ?? '');
  }

  /**
   * M36d (§22.1): no boss-phase checkpoint. CP7 is taken as his fight begins; a defeat in any
   * phase restores it and restarts Phase 1 with exactly the pre-boss state.
   */
  private chainMarshal(): void {
    if (this.net || !this.inMarshal()) {
      this.marshal = null;
      return;
    }
    if (this.marshal?.generation !== this.generation) {
      this.marshal = { cp: marshalCheckpoint(this.world), generation: this.generation };
      this.revealHold = false;
      return;
    }
    if (this.world.encounter!.result !== 2) return;
    this.restoreMarshal();
    this.marshalRestarts += 1;
  }

  /** M36d Lab: back to CP7 (the Restore button and a defeat); clears the chain. */
  restoreMarshal(): void {
    if (!this.marshal) return;
    const cp = this.marshal.cp;
    this.world = restartMarshal(cp);
    this.revealHold = false;
    this.worldReplaced();
    this.marshal = { cp, generation: this.generation };
  }

  /** M36d Lab: arms the Reversal Chain for testing (never an award). */
  armChain(): boolean {
    return labArmChain(this.world, 0);
  }

  /**
   * M15: the simulation as the rollback session sees it. Saves are full copies of the
   * world (plain data); loading one never shares objects with the save.
   */
  netHooks(): SimHooks<World> {
    return {
      frame: () => this.world.frame,
      save: () => structuredClone(this.world),
      load: (w) => {
        this.world = structuredClone(w);
        this.previous = cloneFighters(this.world.bodies);
      },
      step: (inputs) => {
        this.previous = cloneFighters(this.world.bodies);
        step(this.world, inputs);
        for (const after of this.afterStep) after(this.world);
      },
      hash: (w) => hashWorld(w ?? this.world),
      snapshot: (w) => snapshotWorld(w ?? this.world),
      restore: (s) => restoreWorld(s),
      proxy: (slot, frames, handover) => proxyInput(this.world, slot, frames, handover),
      actionable: (slot) => actionable(this.world, slot),
    };
  }

  private runStepHooks(): void {
    for (const hook of [...this.stepHooks])
      if (hook()) this.stepHooks.splice(this.stepHooks.indexOf(hook), 1);
  }

  snapshot(): RenderSnapshot {
    const open = new Set<number>();
    for (const b of this.world.bodies) if (escapeOpen(this.world, b)) open.add(b.id);
    return {
      previous: this.previous,
      current: this.world.bodies,
      alpha: this.alpha,
      projectiles: this.world.projectiles,
      escapeOpen: open,
      frame: this.world.frame,
      items: this.world.items,
      environment: this.world.environment,
      encounter: this.world.encounter,
      stageWidth: Math.round(this.world.bounds.maxX / 256),
      generation: this.generation,
      coop: this.world.coop,
      run: this.world.run,
      exitOpen: this.world.run ? exitOpen(this.world) : false,
      // M41b: a Random Operations run has its own guide line (lesson AZ5b).
      guide:
        stageGuide(this.world) ??
        (this.world.ops?.guard ? opsGuardGuide(this.world) : opsGuide(this.world)),
      opsCaptain: this.world.ops && !this.world.ops.captainDown ? this.world.ops.captain : 0,
      ops: this.world.ops !== undefined && this.world.ops !== null,
      guard: this.world.ops?.guard ? opsGuardSnapshot(this.world) : null,
      pursuit: this.world.pursuit,
      greenhouse: this.world.greenhouse,
      greenhouseHints: this.world.greenhouse
        ? this.world.bodies
            .filter((f) => f.team === 'hero' && !f.ko)
            .map((f) => ({ x: f.x, z: f.z, hint: greenhouseHint(this.world, f) }))
        : [],
      cheatAssisted: this.world.cheats.marked,
      infiniteMeter: this.world.infiniteMeter,
      shared: this.world.shared ?? null,
      objectives: this.objectivesSnapshot(),
      m33: this.world.m33 ?? null,
      m34: this.m34Snapshot(),
      m36: this.m36Snapshot(),
      m37: this.m37Snapshot(),
      m38: this.m38Snapshot(),
      m39: this.m39Snapshot(),
      m40: this.m40Snapshot(),
      place: this.place,
    };
  }

  /** M40b: the Intervention record, the Compact force's jobs, Wenshou's effects and the hints. */
  private m40Snapshot(): M40Snapshot | null {
    const w = this.world;
    const room = peaceOf(w);
    if (!w.m40 || !room) return null;
    const jobs = new Map<number, M40JobView>();
    for (const j of w.m40.jobs) {
      const f = w.bodies.find((b) => b.id === j.actor);
      const def = room.cohorts[j.target >> 2];
      jobs.set(j.actor, {
        kind: j.kind,
        working: j.working,
        share: pkJobProgress(w, j) / 1000,
        paused: j.paused,
        site:
          j.kind === 1 && def
            ? (PK_DATA.cohorts[def.cohort]?.actions[j.target & 3] ?? '')
            : m40cSite({ room }, j.kind, j.target),
        art: (f && ENEMIES[f.hero]?.art) ?? '',
      });
    }
    return {
      state: w.m40,
      room,
      jobs,
      effects: pkWenshouEffects(room),
      heroes: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko)
        .map((f) => ({ slot: f.slot, x: f.x, z: f.z, hint: m40Hint(w, f) })),
      marked: pkMarked(w),
      damon: (() => {
        const d = pkDamonAction(w);
        return d ? { act: d.act, share: d.share / 1000 } : null;
      })(),
      han: (() => {
        const h = pkHanAttempt(w);
        return h ? { act: h.act, share: h.share / 1000 } : null;
      })(),
      pairs: (w.m40.d?.links ?? []).flatMap((l) => {
        const a = w.bodies.find((b) => b.id === l.anchor);
        const b = w.bodies.find((x) => x.id === l.striker);
        return a && b
          ? [
              {
                anchor: l.anchor,
                ax: fxToPixels(a.x),
                az: fxToPixels(a.z),
                bx: fxToPixels(b.x),
                bz: fxToPixels(b.z),
                phase: l.phase,
              },
            ]
          : [];
      }),
    };
  }

  /** M39b: the Hidden Ledger record, the crew's jobs, Wenshou's effects and the hints. */
  private m39Snapshot(): M39Snapshot | null {
    const w = this.world;
    const room = hiddenOf(w);
    if (!w.m39 || !room) return null;
    const jobs = new Map<
      number,
      { kind: number; working: boolean; share: number; paused: boolean }
    >();
    for (const j of w.m39.jobs)
      jobs.set(j.actor, {
        kind: j.kind,
        working: j.working,
        share: hlJobProgress(w, j) / 1000,
        paused: j.paused,
      });
    return {
      state: w.m39,
      room,
      jobs,
      effects: wenshouEffects(room),
      heroes: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko)
        .map((f) => ({ slot: f.slot, x: f.x, z: f.z, hint: m39Hint(w, f) })),
      silasCustody: w.m39.d?.silas.id ? (custodyRecord(w, w.m39.d.silas.id)?.state ?? 0) : 0,
    };
  }

  /** M38c: The Road Between's record, travellers, racket jobs and Ren Qiao's disarm window. */
  private m38Snapshot(): M38Snapshot | null {
    const w = this.world;
    if (!w.m38) return null;
    const jobs = new Map<number, { kind: number; working: boolean; share: number }>();
    for (const j of w.m38.jobs)
      jobs.set(j.actor, { kind: j.kind, working: j.working, share: jobProgress(j) / 1000 });
    // The panel names the crates only where the caravan carries them.
    const caravan = roadConvoy(w) && w.m34!.cases.length > 0;
    const walk = !!w.run && w.run.phase === RunPhase.Walk;
    return {
      state: w.m38,
      jobs,
      caravan,
      jarred: renJarred(w),
      exitShut: walk ? roadExitShut(w) : 0,
      exitX: Math.round(w.bounds.maxX / 256),
      heroes: w.bodies.filter((f) => f.team === 'hero' && !f.ko).map((f) => ({ x: f.x, z: f.z })),
    };
  }

  /** M34b: the Medicine Road state, its hold spots and the Lab hints over each hero. */
  private m34Snapshot(): M34Snapshot | null {
    const w = this.world;
    if (!w.m34 || !w.encounter) return null;
    return {
      state: w.m34,
      // M38c: the caravan truck's condition and a hero at its repair.
      ...(w.m38 && roadConvoy(w)
        ? {
            roadTruck: w.m38.record.truck,
            repairing: w.bodies.some(
              (f) => f.team === 'hero' && (w.m34!.hold[f.slot]?.target ?? -1) >= 0,
            ),
          }
        : {}),
      spots: holdSpots(w),
      hints: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko && !w.run)
        .map((f) => ({
          x: f.x,
          z: f.z,
          hint: f.state === MoveState.Channel ? 0 : m34Hint(w, f),
          carrying: carryingObjective(w, f),
        })),
      parcel: (() => {
        const k = w.m34.cases.find((c) => c.ledger < 0);
        const it = k ? w.items.find((i) => i.id === k.item) : undefined;
        return it && it.state === ItemState.Ground && w.m34.parcel === 0
          ? { x: it.x, z: it.z }
          : null;
      })(),
      waiting: this.m36Waiting(),
    };
  }

  /** M36b: the *Keep the Current* holds that are locked now, with the line that says why. */
  private m36Waiting(): Map<number, string> | undefined {
    const w = this.world;
    const a = w.encounter ? ARENAS[w.encounter.arena] : undefined;
    if (!w.m36 || !w.m34 || !a?.holds) return undefined;
    const out = new Map<number, string>();
    const base = a.convoy?.repairs.length ?? 0;
    a.holds.forEach((h, i) => {
      const target = base + i;
      if (w.m34!.targets[target]?.state === 2 || m36HoldOpen(w, target) !== false) return;
      out.set(
        target,
        w.m36!.result !== CurrentResult.Open || h.kind === 'isolate'
          ? 'm36b.step.closed'
          : h.step === 3
            ? 'm36b.step.after12'
            : 'm36b.step.after1',
      );
    });
    return out;
  }

  /** M37b: the survey cases, each hero's hold and hint, the carriers and the Evidence Tray. */
  private m37Snapshot(): M37Snapshot | null {
    const w = this.world;
    const survey = surveyOf(w);
    if (!w.m37 || !survey) return null;
    const heroes = w.bodies.filter((f) => f.team === 'hero' && !f.ko);
    return {
      state: w.m37,
      survey,
      tray: surveyTray(w),
      poses: m37Poses(w),
      cranePreview: cranePreview(w),
      exitShut:
        w.run && w.run.phase === RunPhase.Walk && STAGES[w.run.stage]
          ? surveyExitShut(w, STAGES[w.run.stage]!, nextBeat(w))
          : 0,
      exitX: Math.round(w.bounds.maxX / 256),
      heroes: heroes.map((f) => ({
        id: f.id,
        slot: f.slot,
        x: f.x,
        z: f.z,
        hint: f.state === MoveState.Channel ? 0 : m37Hint(w, f),
        near: caseInReach(w, f),
      })),
    };
  }

  /** M36b: the Stage 6 district state, Collateral Care and the Lab's cart hints. */
  private m36Snapshot(): M36Snapshot | null {
    const w = this.world;
    const district = districtOf(w);
    if (!w.m36 || !district) return null;
    return {
      state: w.m36,
      district,
      care: collateralCare(w),
      story: !!w.run,
      markersHidden: markersHidden(w),
      carts: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko && !w.run && f.item === 0)
        .map((f) => ({
          x: f.x,
          z: f.z,
          cart: f.state === MoveState.Channel ? -1 : cartInReach(w, f),
        })),
      behind: district.carts.map((c) => {
        const b = w.environment.breakables[c.breakable];
        if (!b) return false;
        // Someone whose body the cart's picture covers (Guo 2026-12-23: a hero fighting
        // behind the cart could not be seen).
        const covered = (x: number, z: number) =>
          z < b.z - b.hd && z > b.z - b.hd - CART_COVER && Math.abs(x - b.x) < b.hw + fx(40);
        return (
          w.bodies.some((f) => !f.ko && covered(f.x, f.z)) ||
          w.m36!.people.some((p) => covered(p.x, p.z))
        );
      }),
      crew: this.m36Crew(),
    };
  }

  /** M36c: the crew room's stations, reserves, jobs and the Lab hints over each hero. */
  private m36Crew(): M36CrewSnapshot | null {
    const w = this.world;
    const crew = w.m36?.crew;
    if (!crew) return null;
    const at = (id: number) => w.bodies.find((b) => b.id === id);
    return {
      stations: w.shared?.stations ?? [],
      busy: w.shared?.robotBusy ?? 0,
      reserves: crew.reserves.flatMap((id) => {
        const b = at(id);
        return b ? [{ x: b.x, z: b.z }] : [];
      }),
      jobs: crew.jobs.flatMap((j) => {
        const b = at(j.actor);
        return b && j.at ? [{ x: b.x, z: b.z, kind: j.kind }] : [];
      }),
      hints: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko && !w.run)
        .map((f) => ({
          x: f.x,
          z: f.z,
          hint: stationInReach(w, f) >= 0 ? 'station' : loadInReach(w, f) >= 0 ? 'load' : null,
        })),
      breach: crew.breach >= 0,
      // Someone the truck's picture covers (Guo 2026-12-23: a hero behind it could not be seen).
      truckBehind: (() => {
        const t = crewOf(w)?.truck;
        if (!t) return false;
        const covered = (x: number, z: number) =>
          z < fx(t.z) && z > fx(t.z) - TRUCK_COVER && Math.abs(x - fx(t.x)) < fx(280);
        return w.bodies.some((f) => !f.ko && covered(f.x, f.z));
      })(),
    };
  }

  /** M25 Lab: the checkpoint copy of the test room's objectives (null: none taken). */
  private objectiveCp: { world: object; cp: ObjectiveCheckpoint } | null = null;

  private objectivesSnapshot(): ObjectivesSnapshot | null {
    const w = this.world;
    const defs = objectiveDefs(w);
    if (!w.objectives || !defs) return null;
    return {
      state: w.objectives,
      defs,
      grade: objectiveGrade(w),
      conditions: w.objectives.units.map((_, i) => unitCondition(w, i)),
      spots: defs.channels.map((d) => {
        // M36b: a Cargo Breach is worked from its group's firing position.
        if (w.m36 && districtChannel(d)) {
          const s = m36ChannelSpot(w, d);
          return { x: fxToPixels(s.x), z: fxToPixels(s.z) };
        }
        if (!(d.vehicle || d.medcase || d.obstruction || d.loose)) return { x: d.x, z: d.z };
        const s = m34ChannelSpot(w, d);
        return { x: fxToPixels(s.x), z: fxToPixels(s.z) };
      }),
      // In a stage run the interface prompt names the player's own Interact key (M28);
      // the floating hint over the hero is for the lab.
      hints: w.bodies
        .filter((f) => f.team === 'hero' && !f.ko && !w.run)
        .map((f) => ({ x: f.x, z: f.z, hint: objectiveHint(w, f) })),
      checkpoint: this.objectiveCp?.world === w,
      inRun: !!w.run,
      markersHidden: markersHidden(w),
    };
  }

  /** M25 Lab: 'checkpoint' keeps a copy of the objectives; 'restore' returns to it. */
  m25Action(kind: 'checkpoint' | 'restore'): void {
    const cp = objectiveCheckpoint(this.world);
    if (kind === 'checkpoint') this.objectiveCp = cp ? { world: this.world, cp } : null;
    else if (this.objectiveCp?.world === this.world)
      restoreObjectives(this.world, this.objectiveCp.cp);
  }

  /**
   * M10: a stage from the shell, with each player's chosen hero. M11: each player's owned
   * loadout changes and the accepted cheats start with the run.
   */
  startStage(
    stage: string,
    difficulty: string,
    beat: number,
    heroes: readonly string[],
    extra: Pick<WorldOptions, 'loadouts' | 'cheats' | 'aids' | 'remix' | 'operation'> = {},
    seed = this.seed,
  ): void {
    // One hero per player, never the same one twice: a solo start gives the seat a partner
    // may join later the first roster hero Player 1 is not playing.
    if (heroes.length === 1) {
      const spare = HEROES.find((h) => h.id !== heroes[0]);
      if (spare) heroes = [heroes[0]!, spare.id];
    }
    this.startArena(stage, difficulty, beat, { ...extra, heroes }, seed);
    heroes.forEach((id, slot) => setHero(this.world, slot, id));
    // The stage opens with the chosen heroes, not the previous ones for a first step.
    applyHeroChoices(this.world);
    this.previous = cloneFighters(this.world.bodies);
  }

  setFacingMode(slot: number, mode: FacingMode): void {
    setFacingMode(this.world, slot, mode);
  }

  setHero(slot: number, heroId: string): void {
    setHero(this.world, slot, heroId);
  }

  /** Lab: puts Dummy 1 next to the right stage edge and Player 1 in front of it. */
  /**
   * M24 Lab: the hand-over scene's buttons. 'handover' swaps Player 1 to another roster hero
   * (bars by percentage, never up; held item into the cache); 'claim' takes the cache;
   * 'support' turns Player 2 into the co-op supporter.
   */
  m24Action(kind: 'handover' | 'claim' | 'support'): void {
    const w = this.world;
    if (kind === 'claim') claimCache(w, 0);
    else if (kind === 'support') becomeSupporter(w, 1);
    else {
      const f = heroOf(w, 0);
      if (!f) return;
      // M38a: skip heroes whose sheets are not imported yet (`planned`).
      const live = HEROES.filter((h) => !h.planned);
      const at = live.findIndex((h) => h.id === HEROES[f.hero]?.id);
      const next = live[(at + 1) % live.length]!;
      handOver(w, 0, next.id);
    }
  }

  dummyToWall(): void {
    const d = this.world.bodies.find((b) => b.team === 'enemy');
    if (!d) return;
    resetBody(d);
    d.x = this.world.bounds.maxX - fx(60);
    this.placeHero(0, d, 80);
  }

  /**
   * Lab: sets up a recipe: the player's hero in front of Dummy 1 (further away for a
   * dash opener), and counter-hit dummies when the recipe needs them.
   */
  practise(slot: number, recipe: RecipeDef): boolean {
    const d = this.world.bodies.find((b) => b.team === 'enemy');
    if (!d) return false;
    resetBody(d);
    if (d.x > this.world.bounds.maxX - fx(400)) d.x = fx(1100);
    this.placeHero(slot, d, recipe.family === 'ground' ? 160 : 80);
    if (recipe.counterHit) this.world.dummy.counterHit = true;
    return this.world.dummy.counterHit;
  }

  /** Lab: Dummy 1 fights with a weapon (index, -1 = unarmed) and reclaims it. */
  armDummy(weapon: number): void {
    armDummy(this.world, weapon);
  }

  /** Lab: puts the stage's weapons back on their spots (and re-arms Dummy 1). */
  resetArmory(): void {
    resetArmory(this.world);
  }

  /** Lab: restores the pillar, the sluice boards and the cog. */
  resetEnvironment(): void {
    resetEnvironment(this.world);
  }

  /** Lab: Dummy 1 just in front of the stone pillar, Player 1 in front of the dummy. */
  dummyToPillar(): void {
    const d = this.world.bodies.find((b) => b.team === 'enemy');
    const pillar = this.world.environment.surfaces[0];
    if (!d || !pillar) return;
    resetBody(d);
    d.x = pillar.x - pillar.hw - fx(70);
    d.z = pillar.z;
    this.placeHero(0, d, 110);
  }

  private placeHero(slot: number, d: Fighter, gap: number): void {
    const h = heroOf(this.world, slot);
    if (!h) return;
    h.x = d.x - fx(gap);
    h.z = d.z;
    h.facing = 1;
  }

  setKeyboardP2Preset(preset: KeyboardP2Preset): void {
    this.devices.keyboardP2.setBindings(keyboardP2(preset));
  }
}

/** Lab reset of a training dummy: standing, idle, combo closed. */
function resetBody(d: Fighter): void {
  d.state = MoveState.Idle;
  d.stateFrame = 0;
  d.stun = 0;
  d.y = 0;
  d.vx = 0;
  d.vy = 0;
  d.vz = 0;
  d.protectedRecovery = false;
  d.groundWindow = 0;
  d.action = -1;
  d.bounce = 0;
  d.airRecover = false;
  d.ctx.open = false;
  d.health = d.maxHealth;
  d.cinematic = false;
  d.grabId = 0;
  d.grabbedBy = 0;
  d.thrownBy = 0;
}

function cloneFighters(bodies: readonly Fighter[]): Fighter[] {
  return bodies.map((b) => ({
    ...b,
    lastTap: [...b.lastTap] as Fighter['lastTap'],
    contactIds: [...b.contactIds],
    contactScales: [...b.contactScales],
    hitIds: [...b.hitIds],
    propHits: [...b.propHits],
    rewardIds: [...b.rewardIds],
    loadout: [...b.loadout],
    ctx: { ...b.ctx, route: [...b.ctx.route] },
  }));
}

/**
 * M33a: what an arena started from another arena carries over (the Lab's two-room proofs):
 * a withdrawn boss's record (M32) and the Escape-Network Ledger (M33). A room that uses
 * neither ignores them.
 */
function carryOver(prev: World): Pick<WorldOptions, 'carried' | 'ledger'> {
  if (!prev.encounter) return {};
  return {
    ...(prev.m32?.carried ? { carried: { ...prev.m32.carried } } : {}),
    ...(prev.m33 ? { ledger: [...prev.m33.ledger] } : {}),
  };
}
