import * as Phaser from 'phaser';
import {
  CoopEvent,
  type CoopState,
  TEAM_FINISHERS,
  BODY_HALF_D,
  BODY_HALF_W,
  BreakState,
  WENSHOU_COVER_ID,
  opsPerimeterSurface,
  PK_WENSHOU_COVER_ID,
  m39cSurface,
  DefEvent,
  EnvEvent,
  type Environment,
  type Fighter,
  HazardPhase,
  type Item,
  ItemState,
  ENEMIES,
  WEAPONS,
  WeaponEvent,
  conditionOf,
  GrabEvent,
  HEROES,
  METER,
  MoveState,
  MoverPhase,
  type SharedState,
  type Projectile,
  activeHitbox,
  fxToPixels,
  type StageRun,
  STAGES,
  WorkerState,
  RunPhase,
  ChannelKind,
  groundFocus,
  hurtbox,
  kitOf,
  phaseOf,
  RiderState,
  MOUNTED,
  mountedKit,
  riderActionLength,
  runningAction,
  ARENAS,
  crewJobNeed,
  EscortState,
  S7Gate,
  S7Courier,
  s7Target,
  CORRIDORS,
  mountOf,
  ROOMS,
  type Encounter,
  type Greenhouse,
  SharedEvent,
} from '@ffp/sim';
import {
  AssetRegistry,
  type PlaceholderFamily,
  RENDER_SCALE,
  enemyMountCell,
  heroMountCell,
  cargoBikeCell,
  s7CourierCell,
  raiderHorseCell,
  type MountPick,
  type QualityLevel,
  SpritePicker,
  m33View,
  m34View,
  m36CrewView,
  s6CourierCell,
  s6EscortCell,
  gangRiders,
  heroDrawScale,
  opsMountDrawScale,
  workerFlip,
  LIANG_SPOT_X,
  liangPose,
  type AcademyPhase,
} from '@ffp/platform';
import type { RenderSnapshot } from '../game';
import { ArenaView } from './arenaView';
import { PursuitView } from './pursuitView';
import { GreenhouseView } from './greenhouseView';
import { SharedView } from './sharedView';
import { ObjectivesView } from './objectivesView';
import { M33View } from './m33View';
import { M34GangView } from './m34gangView';
import { BrandtView } from './brandtView';
import { M34View } from './m34View';
import { M36View } from './m36View';
import { M37View } from './m37View';
import { M38View } from './m38View';
import { OpsGuardView } from './opsGuardView';

/** Guo 2026-12-30: the timber barrier's draw factor in an operation room. */
const OPS_TIMBER_SCALE = 0.75;
import { M39View, m39PoseView } from './m39View';
import { M40View, m40PoseView } from './m40View';
import { GuideView } from './guideView';
import { EffectsLayer } from './effects';
import { ArtLoader } from './artLoader';
import { YARD_AREA, artPlan, heroIds, rosterFamilies, stage2AreaOf, stage3Outfit } from './artPlan';
import { LoadGate, loadingScreen } from './loading';
import { onlineArt } from './onlineArt';
import { PresentationTracker, Stage3SoundTracker } from '@ffp/platform';
import {
  DismountWatch,
  ReedwaterStingWatch,
  MedicineStingWatch,
  M36SoundWatch,
  playEventSounds,
  playStage4Stingers,
  playStage5Stingers,
  playStormStingers,
} from '../media/sounds';
import { audio } from '../media/audio';
import { callout, dt, heroName, locale, t as tr, type TextId } from '../text/i18n';
import { presentation } from '../shell/presentation';

/**
 * Loose and flying weapon props, drawn at the size the heroes' weapon sheets show them in
 * hand (the handwheel about 100 px across, the workstaff about a hero's height).
 */
/** Frames between two hit flashes on the same fighter. */
const FLASH_GAP = 12;

/**
 * M22 Stage 2 villagers per beat: the cells while bound (in a fight, otherwise), just freed
 * and after, and leaving. NPC-S2-WORKER: 0 wrench, 1 trapped, 2 waving, 3 helped up,
 * 4 walking to safety, 5 bow. NPC-S2-RESEARCHER: 0 working, 1 hiding, 2 relieved,
 * 3 following, 4 handing over the ledger, 5 walking to safety.
 */
const S2_WORKERS: Partial<
  Record<
    string,
    {
      sheet: string;
      bound: [number, number];
      freed: [number, number];
      leaving: number;
      /** M22: the walk-to-safety cycle, drawn while leaving. */
      walk: string;
    }
  >
> = {
  'aeration-annex': {
    sheet: 'npc.s2-worker.sheet',
    bound: [1, 2],
    freed: [3, 5],
    leaving: 4,
    walk: 'npc.s2-worker.walk',
  },
  'prep-room': {
    sheet: 'npc.s2-researcher.sheet',
    bound: [1, 1],
    freed: [2, 4],
    leaving: 5,
    walk: 'npc.s2-researcher.walk',
  },
};

/** M32a: sprite keys of the platform art, apart from the movers' and the scenery's ids. */
const PLATFORM_ART = 900_000;

/** M34c: a medicine case on its rack tray under the truck (three fit side by side). */
const RACKED_CASE = 0.72;
/** Loose items' draw scales by weapon id. */
const PROP_SCALE: Partial<Record<string, number>> = {
  handwheel: 0.3,
  workstaff: 0.9,
  // M22: the Stage 2 weapon props at their in-hand size.
  'service-lance': 0.9,
  'six-round-sidearm': 0.3,
  'support-gun': 0.55,
  'breaching-grenade': 0.22,
  'support-rail': 0.9,
  // M27: the Stage 3 weapon and food props.
  'hiking-staff': 0.6,
  'quarry-hookstaff': 0.7,
  'wood-axe': 0.5,
  'quarry-hammer': 0.6,
  'bandit-revolver': 0.3,
  'trail-rice': 0.3,
  'vegetable-broth': 0.3,
  'seed-cake': 0.28,
  'camp-meal': 0.32,
  // M31a: the Stage 4 tools and the Roadside Provision Set.
  'road-baton': 0.4,
  'tire-iron': 0.45,
  'noodle-box': 0.28,
  'electrolyte-drink': 0.26,
  'nut-bar': 0.26,
  'convoy-lunchbox': 0.3,
  // M32a: the Stage 5 tools, Rovan's weapons (evidence) and the historical provisions; the
  // bun was drawn at the 0.6 default, as large as a hero's head (Guo 2026-12-06).
  'village-staff': 0.6,
  'work-axe': 0.5,
  'raider-saber': 0.45,
  'wagon-hook': 0.7,
  'rovan-pole': 0.7,
  'rovan-saber': 0.45,
  'grain-bun': 0.28,
  'warm-tea': 0.26,
  'sesame-cake': 0.26,
  'communal-stew': 0.3,
  // M33a Reedwater: the Custody Arsenal (the baton about 40 % of a figure, PROP-RW-MARKS),
  // Cassian's baton as evidence, the provisions and the protected evidence.
  'mooring-hook': 0.7,
  'restraint-baton': 0.4,
  'toll-baton': 0.4,
  // M34c: Luo's folding baton on the ground.
  'luo-baton': 0.4,
  'fish-rice-bowl': 0.3,
  'citrus-barley-tea': 0.26,
  'peanut-sesame-crisp': 0.26,
  'reedwater-lunchbox': 0.3,
  'rw-permits': 0.35,
  'rw-bag': 0.4,
  'rw-mooring-line': 0.5,
  // M34b Medicine Road: the cases and the parcel as big as in the arms of the CARGO sheets (Guo
  // 2026-12-21: a dropped case was less than half its size in the hands), the provisions.
  'medicine-case': 1,
  'relief-parcel': 0.9,
  // M36b Stage 6: the district provisions and the safe throwables (drawn at prop scale 1.0,
  // the size they have beside a 400 px adult on PROP-S6-BREAK-A and -B).
  'greenhouse-wrap': 0.3,
  'aquaponic-broth': 0.3,
  'fruit-gel': 0.26,
  'village-meal': 0.32,
  'greenhouse-wrap-half': 0.26,
  'aquaponic-broth-half': 0.24,
  'fruit-gel-half': 0.22,
  'village-meal-half': 0.26,
  'barrier-post': 1,
  'polymer-panel': 1,
  'restraint-bar': 1,
  'tool-case-lid': 1,
  'cart-door': 1.1,
  'ginger-chicken-congee': 0.3,
  'salted-plum-drink': 0.26,
  'sesame-peanut-cake': 0.26,
  'clinic-route-lunchbox': 0.3,
  // M37b: the tools at the size the TRIPOD and PRYBAR sheets show them in hand (Guo 2026-12-23:
  // the tripod lay too big and the pry bar too small): the tripod about 200 px long, the pry bar
  // about 145 px; the provisions about a hand's size (the bun lay too big).
  'surveyor-tripod': 0.8,
  'salvage-pry-bar': 1.15,
  'terrace-vegetable-bun': 0.17,
  'mineral-barley-tea': 0.21,
  'dried-fruit-seed-bar': 0.18,
  'survey-crew-lunchbox': 0.26,
  // M38c *The Road Between*: the seed crates as big as the case in the CARGO arms; Ren Qiao's
  // staff lying full length, as long as in her hands (Guo 2026-12-27: 1.25 drew it far longer than
  // her); the provisions about a hand's size.
  'seed-crate': 1,
  'pass-keeper-staff': 0.66,
  'barley-cake': 0.2,
  'ginger-jujube-tea': 0.24,
  'walnut-brittle': 0.2,
  'caravan-rice-parcel': 0.26,
  // M39b *The Hidden Ledger*: the Control Baton as long as the road baton (prop.s7-weapons cell 0
  // is laid out at the Stage 4 baton's size, so the same 0.4; 1 drew it as long as a hero, Guo
  // 2026-12-28); the provisions about a hand's size.
  'control-baton': 0.4,
  // M39d playtest: the compact automatic about half a figure long, the device a fist.
  'compact-auto': 0.5,
  'm24-concussion': 0.5,
  'yunzhou-rice-bowl': 0.22,
  'mineral-hydration': 0.22,
  'cocoa-nut-bar': 0.2,
  'coop-meal-box': 0.26,
  // M40b playtest (Guo 2026-12-29): the Stage 8 provisions had no entry and lay at the 0.6
  // default, bigger than the weapons beside them; about a hand's size like every stage's (AZ8).
  'employee-meal-pack': 0.22,
  'hydration-pouch': 0.22,
  'energy-chew': 0.2,
  'coordination-meal': 0.26,
};

/** M34b: the broken cell of a Medicine Road prop (PROP-MR-YARD 0 crate -> 1 broken crate). */
const MR_BROKEN: Record<string, number> = {
  'yard-0': 1,
  'yard-5': 1,
  'forest-0': 1,
  'viaduct-0': 0,
};

/**
 * M36b: the broken cell of a Stage 6 prop (PROP-S6-BREAK-A 0 divider -> 1, 2 barrier -> 3,
 * 4 reel -> 5; PROP-S6-BREAK-B 0 cabinet -> 1; the jammer 4 -> 5; the override rig 3 -> 4).
 */
const S6_BROKEN: Record<string, number> = {
  'breaka-0': 1,
  'breaka-2': 3,
  'breaka-4': 5,
  'breakb-0': 1,
  'solar-4': 5,
  'logistics-3': 4,
};

export const VIEW_WIDTH = 1920;
export const VIEW_HEIGHT = 1080;
const FLOOR_TOP = 620;
const FLOOR_BOTTOM = 1000;
const DUMMY_W = 70;
const BODY_H = 300;
const NOTCH = 24;
const HERO_COLORS = [0x4fa3ff, 0xff9a3c];
const DUMMY_COLOR = 0x9a9ea6;
/** Placeholder strike colours per pose family (standing yellow, low cyan, aerial magenta). */
export const STRIKE_COLORS: Record<string, number> = {
  standing: 0xfff2a8,
  dash: 0xfff2a8,
  low: 0x5ef2e6,
  aerial: 0xff4fd8,
  ground: 0xb0ff6a,
  special: 0xffb347,
  ultimate: 0xff5ea0,
  grab: 0xc8a2ff,
  grabStrike: 0xc8a2ff,
  throw: 0xc8a2ff,
  team: 0x7dffb0,
};
const PROJECTILE_COLOR = 0x8fe3ff;
const RECOVERY_COLOR = 0x8a8f99;
/** Words drawn over a fighter for weapon events. */
const WEAPON_CALLOUTS: Partial<Record<number, { text: string; color: string }>> = {
  [WeaponEvent.Clash]: { text: 'CLASH', color: '#ffe066' },
  [WeaponEvent.Disarmed]: { text: 'DISARMED', color: '#ff8f6b' },
  [WeaponEvent.Disarm]: { text: 'DISARM', color: '#ffd166' },
  [WeaponEvent.Break]: { text: 'WEAPON BREAK', color: '#ff6b6b' },
  [WeaponEvent.Reclaim]: { text: 'RECLAIMED', color: '#7ddc7d' },
  [WeaponEvent.Contested]: { text: 'contested', color: '#bbbbbb' },
  [WeaponEvent.Deflect]: { text: 'DEFLECT', color: '#7df9ff' },
  [WeaponEvent.Return]: { text: 'RETURNED', color: '#ffd166' },
  [WeaponEvent.StruckAside]: { text: 'STRUCK ASIDE', color: '#7df9ff' },
};
const CONDITION_COLOR = [0x7ddc7d, 0xe0c050, 0xe05050];
const POPUP_MS = 700;
const CALLOUT_MS = 900;
/** Words drawn over a hero for defensive outcomes (shape and text, not colour alone). */
const CALLOUTS: Partial<Record<number, { text: string; color: string }>> = {
  [DefEvent.Exact]: { text: 'EXACT', color: '#7df9ff' },
  [DefEvent.ExactBreak]: { text: 'EXACT · BREAK', color: '#7df9ff' },
  [DefEvent.Counter]: { text: 'COUNTER', color: '#ffd166' },
  [DefEvent.GuardCrush]: { text: 'GUARD CRUSH', color: '#ff6b6b' },
  [DefEvent.Breaker]: { text: 'BREAKER', color: '#c3a6ff' },
  [DefEvent.CounterMiss]: { text: 'counter missed', color: '#bbbbbb' },
  [DefEvent.Armored]: { text: 'ARMOR', color: '#ffb347' },
};
/** Words drawn over a hero for grab outcomes. */
const GRAB_CALLOUTS: Partial<Record<number, { text: string; color: string }>> = {
  [GrabEvent.Throw]: { text: 'THROW', color: '#c8a2ff' },
  [GrabEvent.Escape]: { text: 'ESCAPED', color: '#7df9ff' },
  [GrabEvent.EscapeEarly]: { text: 'too early', color: '#bbbbbb' },
  [GrabEvent.EscapeLate]: { text: 'too late', color: '#bbbbbb' },
  [GrabEvent.Interrupted]: { text: 'GRAB BROKEN', color: '#ffd166' },
  [GrabEvent.Rescued]: { text: 'FREED', color: '#7ddc7d' },
  [GrabEvent.RescuedPartner]: { text: 'RESCUE', color: '#7ddc7d' },
};

export interface StageOptions {
  getSnapshot: () => RenderSnapshot;
  showCollision: () => boolean;
  showLabels: () => boolean;
  /** M8 Auto Quality: the presentation level to draw with (decorative layers only). */
  quality?: () => QualityLevel;
  /** Called once the sprite sheets have loaded and the stage is drawn. */
  onReady?: () => void;
  /**
   * M35a: the yard lesson Master Liang teaches (its phase and the frame it began), or null
   * (Free Practice and the drill packages: he stays by the pavilion out of the way).
   */
  yardLesson?: () => { phase: AcademyPhase; since: number } | null;
  /** The session's world counter (a new world holds until the scene has planned its art). */
  generation?: () => number;
}

interface Popup {
  text: Phaser.GameObjects.Text;
  born: number;
}

/**
 * Greybox stage drawn from simulation snapshots only: the floor band, placeholder heroes
 * and training dummies, floor shadows, pose placeholders chosen through the asset
 * registry by pose family, the hitbox view and hit feedback.
 */
export class StageScene extends Phaser.Scene {
  private gfx!: Phaser.GameObjects.Graphics;
  private labels = new Map<number, Phaser.GameObjects.Text>();
  private moveLabels = new Map<number, Phaser.GameObjects.Text>();
  private comboLabels = new Map<number, Phaser.GameObjects.Text>();
  private lastHits = new Map<number, number>();
  private lastDefense = new Map<number, string>();
  private lastGrab = new Map<number, string>();
  private cues = new Map<number, Phaser.GameObjects.Text>();
  private popups: Popup[] = [];
  private readonly assets = new AssetRegistry();
  private readonly picker = new SpritePicker(this.assets);
  /** Sprite sheets load per hero, outfit and enemy when first drawn (artLoader.ts). */
  private readonly art = new ArtLoader(this, this.assets);
  /** The arena whose enemy roster was asked for ahead of its waves. */
  private rosterArena = -1;
  /** The loading screen's gate (loading.ts): a new world waits for its planned pictures. */
  private readonly gate = new LoadGate();
  /** The world counter whose pictures were planned. */
  private plannedGeneration = -1;
  /** Drawn above every body: hitboxes, projectiles, tethers. */
  private overlay!: Phaser.GameObjects.Graphics;
  private sprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** Where each fighter was drawn last, and the way it last moved (for runners' facing). */
  private lastDrawn = new Map<number, { x: number; way: number }>();
  private itemSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private propSprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** The movers' and moving platforms' pictures (dropped with their room). */
  private moverSprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** M32a: whether this arena's moving platforms are drawn as the reserve wagon. */
  private wagonPlatforms = false;
  /** Placeholder weapons in the hands of heroes without weapon sheets (by fighter id). */
  private heldSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private heldKeep = new Set<number>();
  /** World frame of each fighter's latest hit flash (by fighter id). */
  private flashAt = new Map<number, number>();
  /** M9 stage objects: workers, their pen, food, the cache, the clue and the evidence. */
  private runSprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** M19 story NPCs of a greenhouse room (Tomas Rell in Marek's yard). */
  private npcSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private weaponTags = new Map<number, Phaser.GameObjects.Text>();
  private lastWeapon = new Map<number, string>();
  private lastEnv = '';
  private lastCoop = '';
  private teamWord: Phaser.GameObjects.Text | undefined;
  private boss: ReturnType<ArenaView['bossView']>;
  private worldKey = '';
  private inArena = false;
  private readonly arena = new ArenaView(this, this.assets);
  /** M31c: heroes' safe dismounts on the broken road (the Stage 4 dismount stinger). */
  private readonly dismounts = new DismountWatch();
  /** M33c: Reedwater's stingers from the M33 state (Ledger, zones, custody, gate). */
  private readonly rwStings = new ReedwaterStingWatch();
  private readonly mrStings = new MedicineStingWatch();
  private readonly pursuit = new PursuitView(this);
  private readonly greenhouse = new GreenhouseView(this);
  private readonly sharedView = new SharedView(this);
  private readonly objectivesView = new ObjectivesView(this, this.assets);
  private readonly m33View = new M33View(this);
  private readonly m34View = new M34View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  private readonly m36View = new M36View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M37b: the survey cases, holds, Mark choice, carriers and the Evidence Tray. */
  private readonly m37View = new M37View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
    (id) => this.sprites.get(id),
  );
  /** M38c: the traveller groups, the racket's marked warnings and the Road Between record. */
  private readonly m38View = new M38View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M41c: the Safeguard target, extraction post, warned channels and responders. */
  private readonly guardView = new OpsGuardView(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M39b: the records, holds, witness groups, crew warnings, Wenshou and Tomas. */
  private readonly m39View = new M39View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M40b: the doors, cohorts, pylons, partitions, exit signs, Compact warnings and Wenshou. */
  private readonly m40View = new M40View(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** Playtest M40d: the next-step guide of Stages 1 to 6. */
  private readonly guideView = new GuideView(this);
  /** M41b: the Operation Captain's body id (0: none standing). */
  private opsCaptain = 0;
  /** M41b follow-up 2: drawing a Random Operations run. */
  private inOps = false;
  private readonly m34GangView = new M34GangView(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M36d: Hollis Brandt's gate, fallen shield, warnings, chain and lines. */
  private readonly brandtView = new BrandtView(
    this,
    this.assets,
    (sheet) => this.art.has(sheet),
    (z) => this.depthAt(z),
  );
  /** M13: presentation events (stable ids) for sound and the effect layers. */
  private readonly tracker = new PresentationTracker();
  private readonly stage3Sounds = new Stage3SoundTracker();
  private readonly effects = new EffectsLayer(this, this.assets);
  private lastTime = 0;
  private labFloor!: Phaser.GameObjects.Graphics;
  /** M18: the greenhouse shutter's impact surface (drawn by GreenhouseView). */
  private shutterId = 0;
  /** M36b: surfaces the district view draws (the cargo groups). */
  private districtSurfaces = new Set<number>();
  private readonly m36Sounds = new M36SoundWatch();

  constructor(private readonly opts: StageOptions) {
    super('stage');
  }

  /** An arena's enemies load as soon as it starts, ahead of its later waves. */
  private requestRoster(arena: number): void {
    if (arena === this.rosterArena) return;
    this.rosterArena = arena;
    const def = ARENAS[arena];
    if (!def) return;
    const families = rosterFamilies(arena);
    this.art.request(...families);
  }

  /**
   * A fighter on screen still waits for its sprite sheets: the game holds the simulation
   * until they arrive (app.ts), so nobody acts as a greybox.
   */
  get artPending(): boolean {
    const generation = this.opts.generation?.();
    if (generation !== undefined && generation !== this.plannedGeneration) return true;
    return this.gate.hold || this.art.pending;
  }

  /**
   * A new world: asks for every picture the run will draw (artPlan.ts) and opens the loading
   * screen's gate until they are in.
   */
  private planWorld(snap: RenderSnapshot, time: number): void {
    this.plannedGeneration = snap.generation;
    // Files already on their way (asked for before this frame) count toward the bar too.
    this.gate.open(time, this.load.list.size + this.load.inflight.size + this.load.queue.size);
    const plan = artPlan({
      run: snap.run ? { stage: snap.run.stage, beat: snap.run.beat } : null,
      encounter: snap.encounter,
      corridor: snap.pursuit?.corridor,
      room: snap.greenhouse?.room,
      heroes: heroIds(snap.current),
      place: snap.place,
    });
    this.art.request(...plan.families);
    for (const area of plan.areas) this.arena.requestArea(area);
  }

  /** Approved sprite sheets from the asset manifest (M6: the first real art). */
  preload(): void {
    // Only props, effects and villagers at start; heroes and enemies load when first drawn.
    this.art.preloadCore();
    this.arena.preload();
  }

  create(): void {
    const bg = this.add.graphics();
    this.labFloor = bg;
    bg.fillStyle(0x1b1d22, 1);
    bg.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    bg.fillStyle(0x4a4d55, 1);
    bg.fillRect(0, FLOOR_TOP, VIEW_WIDTH, FLOOR_BOTTOM - FLOOR_TOP);
    bg.lineStyle(2, 0x6b6f78, 1);
    for (let x = 0; x <= VIEW_WIDTH; x += 120) bg.lineBetween(x, FLOOR_TOP, x, FLOOR_BOTTOM);
    this.gfx = this.add.graphics();
    this.overlay = this.add.graphics();
    this.overlay.setDepth(8);
    this.arena.create();
    this.pursuit.create();
    this.greenhouse.create();
    this.sharedView.create();
    this.objectivesView.create();
    this.m33View.create();
    this.m34View.create();
    this.m36View.create();
    this.m37View.create();
    this.m38View.create();
    this.guardView.create();
    this.m39View.create();
    this.m40View.create();
    this.guideView.create();
    this.m34GangView.create();
    this.brandtView.create();
    this.effects.create();
    // Loading screen progress: every file queued and downloaded while the gate is open
    // (Phaser reports `filecomplete` only once its whole batch is in).
    this.load.on(Phaser.Loader.Events.ADD, () => this.gate.added());
    this.load.on(Phaser.Loader.Events.FILE_LOAD, () => this.gate.finished());
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.gate.finished());
    this.opts.onReady?.();
  }

  /** M14 Auto Quality: the internal resolution in use (1 = 1920 × 1080). */
  private renderScale = 1;

  /** Draws at a lower internal resolution on the lowest quality level (spec §18.3). */
  private applyRenderScale(level: QualityLevel): void {
    const scale = RENDER_SCALE[level];
    if (scale === this.renderScale) return;
    this.renderScale = scale;
    this.scale.resize(Math.round(VIEW_WIDTH * scale), Math.round(VIEW_HEIGHT * scale));
    // Zoom from the top-left corner, so screen-fixed HUD text keeps its place.
    this.cameras.main.setOrigin(scale === 1 ? 0.5 : 0, scale === 1 ? 0.5 : 0).setZoom(scale);
  }

  override update(time: number): void {
    this.drawFrame(time);
    // The loading screen: shown while the run's pictures load (and the run is held).
    const shown = this.gate.frame(time, {
      loading: this.load.isLoading() || this.art.loadingAny || this.arena.backdropPending,
      missing: this.art.pending || this.arena.backdropPending,
    });
    const value = shown === null ? null : Math.round(shown * 100) / 100;
    if (loadingScreen.value !== value) loadingScreen.value = value;
  }

  private drawFrame(time: number): void {
    this.applyRenderScale(this.opts.quality?.() ?? 'high');
    this.art.beginFrame();
    const online = onlineArt.plan.value;
    if (online && !onlineArt.ready.value) {
      this.art.request(...online.families);
      for (const area of online.areas) this.arena.requestArea(area);
      if (this.art.readyAll(online.families) && !this.arena.backdropPending)
        onlineArt.ready.value = true;
    }
    const snap = this.opts.getSnapshot();
    const worldKey = `${snap.generation}`;
    if (worldKey !== this.worldKey) {
      this.worldKey = worldKey;
      this.forgetWorld();
      this.planWorld(snap, time);
    }
    this.requestRoster(snap.encounter?.arena ?? -1);
    const { previous, current, alpha } = snap;
    const byId = new Map(previous.map((b) => [b.id, b]));
    const drawn = current
      .map((b) => ({ f: b, p: interpolate(byId.get(b.id) ?? b, b, alpha) }))
      .sort((a, b) => a.p.z - b.p.z || a.f.id - b.f.id);
    const g = this.gfx;
    g.clear();
    this.overlay.clear();
    const collision = this.opts.showCollision();
    this.arena.update(
      snap.encounter,
      current,
      snap.frame,
      snap.stageWidth,
      this.opts.quality?.() ?? 'high',
      snap.run,
      stage2AreaOf(snap.greenhouse?.room, snap.pursuit?.corridor, snap.encounter) ??
        (this.yardShown(snap) ? YARD_AREA : null),
      snap.exitOpen,
    );
    // M27: the Stage 3 rooms and the horse corridors dress the heroes in the Stage 3
    // outfit, which their Stage 3 weapon and horse sheets are drawn in.
    this.picker.setOutfit(stage3Outfit(snap.encounter, snap.pursuit?.corridor) ? 's3' : 'base');
    this.picker.setM33(
      m33View(snap.m33, snap.frame, snap.objectives?.state, snap.objectives?.defs),
    );
    this.picker.setM34(
      m34View(
        snap.m34?.state,
        current,
        snap.frame,
        (i) => {
          const a = snap.encounter ? ARENAS[snap.encounter.arena] : undefined;
          return a?.convoy?.repairs[i]?.id === 'frame';
        },
        snap.objectives?.state,
        snap.objectives?.defs,
        snap.m38?.caravan ? snap.m38.state.record.crates : null,
      ),
    );
    // M38c: the racket's jobs and Ren Qiao's warned disarm window pick their poses.
    this.picker.setM38(snap.m38 ? { jobs: snap.m38.jobs, jarred: snap.m38.jarred } : null);
    // M39c/M39d: the crew's jobs, the empty magazines and Silas's fight pick their poses.
    // M40b: the stand-in kits' channel poses (as the Stage 7 crew they are drawn as).
    this.picker.setM39(
      snap.m39
        ? m39PoseView(snap.m39, current, snap.items)
        : snap.m40
          ? m40PoseView(snap.m40)
          : null,
    );
    // M36c: the crew's jobs, carried loads and the heavy gun's holder pick their poses.
    const crewDef = snap.encounter ? ARENAS[snap.encounter.arena]?.district?.crew : undefined;
    this.picker.setM36(
      m36CrewView(
        snap.m36?.state,
        (kind, target) => (crewDef ? crewJobNeed(crewDef, kind, target) : 1),
        snap.objectives?.state,
        snap.objectives?.defs,
      ),
    );
    // M37b: the survey holds and the Decoy Carrier's carry pick their poses.
    this.picker.setM37(snap.m37?.poses ?? null);
    this.picker.setRiders(gangRiders(current, snap.frame, snap.shared?.log));
    const art = this.arena.hasStage2Backdrop();
    this.labFloor.setVisible(
      snap.encounter === null && snap.pursuit === null && snap.greenhouse === null && !art,
    );
    this.drawYard(snap);
    this.shutterId = snap.greenhouse?.shutterId ?? 0;
    this.arena.setBackdropVisible(snap.greenhouse === null || art);
    // M18: a greenhouse room draws its own greybox room over the hidden arena's backdrop
    // (M22: over the Stage 2 area's art, it draws only its interactive pieces).
    if (snap.greenhouse) {
      this.greenhouse.draw(
        snap.greenhouse,
        current,
        snap.items,
        snap.frame,
        snap.greenhouseHints,
        art,
      );
    } else this.greenhouse.hide();
    if (snap.pursuit) {
      this.sharedView.hide();
      this.objectivesView.hide();
      this.m33View.hide();
      this.m34View.hide();
      this.m36View.hide();
      this.m37View.hide();
      this.m38View.hide();
      this.guardView.hide();
      this.m39View.hide();
      this.m40View.hide();
      this.guideView.hide();
      this.m34GangView.hide();
      this.brandtView.hide();
      // The last room's props and movers are not on the road.
      this.dropStale(this.propSprites, new Set());
      this.dropStale(this.moverSprites, new Set());
      this.drawPursuit(snap, time);
      return;
    }
    this.pursuit.hide();
    // M39e playtest: the road's riders and parked bikes are not in the next room.
    this.dropStale(this.mountSprites, new Set());
    this.boss = this.arena.bossView(snap.encounter, current, snap.frame);
    this.inArena = snap.encounter !== null;
    // M36b: the cargo groups' solid surfaces and the utility carts are drawn by the district view.
    const truck = snap.m36?.district.crew?.truck;
    // M37b: the Terminal Recovery Bay's cage is a solid surface the survey view draws.
    const bay = snap.m37?.survey.bay;
    this.districtSurfaces = new Set(
      [
        ...(snap.m36?.district.cargo ?? []),
        ...(truck ? [truck] : []),
        ...(bay ? [bay] : []),
      ].flatMap((c) =>
        snap.environment.surfaces
          .filter(
            (sf) =>
              Math.abs(fxToPixels(sf.x) - c.x) <= fxToPixels(sf.hw) &&
              Math.abs(fxToPixels(sf.z) - c.z) <= fxToPixels(sf.hd) + 20,
          )
          .map((sf) => sf.id),
      ),
    );
    this.inOps = snap.ops;
    this.drawScenery(snap.environment, snap.frame, collision);
    this.wagonPlatforms = stage5Arena(snap.encounter);
    this.sharedView.platformArt = this.wagonPlatforms && this.art.has('prop.s5-wagon');
    this.drawMoverArt(snap.shared, snap.frame);
    // M24 shared systems (placeholder boxes and labels).
    this.sharedView.draw(snap.shared, current, snap.items, snap.frame, snap.environment.breakables);
    // M25 objectives (protected units, evidence cases, hostile channels, live grade).
    this.objectivesView.draw(snap.objectives, snap.frame);
    // M33a Reedwater states (custody, zones, escapes, gate, Ledger).
    this.m33View.draw(snap.m33, current, VIEW_WIDTH, snap.encounter);
    // M34b Medicine Road (truck, Bai Jing, holds, darkness, Ledger).
    this.m34View.draw(
      snap.m34,
      snap.encounter ? ARENAS[snap.encounter.arena] : undefined,
      current,
      snap.frame,
      VIEW_WIDTH,
    );
    // M34c the road gang and Luo Jian (bikes, Fang, staff, lines, warnings).
    // M36b the Stage 6 district (corridors, people, devices, cargo, carts, record).
    this.m36View.draw(
      snap.m36,
      snap.encounter ? ARENAS[snap.encounter.arena] : undefined,
      snap.environment.breakables,
      snap.objectives?.state ?? null,
      snap.frame,
      VIEW_WIDTH,
    );
    this.m36Sounds.update(snap.generation, snap.m36?.state ?? null, current, snap.frame);
    this.m34GangView.draw(
      {
        arena: snap.encounter ? ARENAS[snap.encounter.arena] : undefined,
        encounter: snap.encounter,
        m33: snap.m33,
        m34: snap.m34?.state ?? null,
        objectives: snap.objectives?.state ?? null,
        defs: snap.objectives?.defs ?? null,
        spots: snap.objectives?.spots ?? null,
        log: snap.shared?.log ?? null,
      },
      current,
      snap.frame,
    );
    this.brandtView.draw(
      { encounter: snap.encounter, frame: snap.frame, m33: snap.m33, items: snap.items },
      current,
    );
    this.drawItems(snap.items, snap.frame);
    this.drawRun(snap.run, current, snap.frame);
    this.drawNpcs(snap.greenhouse, snap.encounter, snap.frame);
    // Ground-Opportunity Focus: a ring under each marked target a hero is focused on.
    const focused = new Set<number>();
    for (const f of current) {
      if (f.team !== 'hero') continue;
      const t = groundFocus(current, f);
      if (t) focused.add(t.id);
    }
    for (const { f, p } of drawn) {
      if (focused.has(f.id)) {
        g.lineStyle(4, 0xb0ff6a, 0.9);
        g.strokeEllipse(p.x, p.z - 6, 300, 52);
      }
      if (f.id === this.opsCaptain) {
        g.lineStyle(4, 0xffb36b, 0.9);
        g.strokeEllipse(p.x, p.z - 6, 260, 46);
      }
      this.drawShadow(p);
      if (f.state === MoveState.Guard || f.state === MoveState.Blockstun) this.drawGuard(f, p);
      const top = this.drawSprite(f, p, snap.frame) ?? this.drawBody(f, p);
      this.drawHeldProp(f, p, snap.frame);
      this.label(f, p, top);
      this.weapon(f, p, top, time, snap.items);
      this.collected(f, p, top, time, snap.shared);
      this.feedback(f, p, top, time);
      this.defense(f, p, top, time);
      this.grabCue(f, p, top, time, snap.escapeOpen.has(f.id));
    }
    // M18: a warned line ahead of a firearm shot while it winds up (spec §9.2).
    for (const { f, p } of drawn) {
      const a = runningAction(f);
      if (!a || !a.tags.includes('warnedLine')) continue;
      if (f.stateFrame < a.startup) {
        const blink = Math.floor(snap.frame / 6) % 2 === 0;
        this.overlay.lineStyle(4, 0xff4040, blink ? 0.95 : 0.45);
        this.overlay.lineBetween(p.x, p.z - 120, p.x + f.facing * 860, p.z - 120);
        continue;
      }
      // Guo 2026-12-28 (M39c): each round shows as a muzzle flash and a tracer along the
      // warned line, so a hit from a shot reads as coming from its shooter.
      if (!activeSegment(a, f.stateFrame - a.startup)) continue;
      const reach = a.hitbox.x + a.hitbox.w;
      const muzzle = p.x + f.facing * 70;
      this.overlay.fillStyle(0xfff1a8, 0.95);
      this.overlay.fillCircle(muzzle, p.z - 120, 12);
      this.overlay.lineStyle(3, 0xffe066, 0.9);
      this.overlay.lineBetween(muzzle, p.z - 120, p.x + f.facing * reach, p.z - 120);
    }
    // M37b *The Vanishing Survey* (cases, holds, the Mark choice, carriers, the Evidence Tray),
    // after the bodies: a carried case is drawn in the carrier's hands of this frame.
    if (snap.m37) this.m37View.draw(snap.m37, current, snap.frame, VIEW_WIDTH);
    else this.m37View.hide();
    if (snap.m38) this.m38View.draw(snap.m38, current, snap.frame, VIEW_WIDTH);
    else this.m38View.hide();
    if (snap.guard) this.guardView.draw(snap.guard, current, snap.frame);
    else this.guardView.hide();
    if (snap.m39) this.m39View.draw(snap.m39, current, snap.frame, VIEW_WIDTH);
    else this.m39View.hide();
    if (snap.m40) this.m40View.draw(snap.m40, current, snap.frame, VIEW_WIDTH);
    else this.m40View.hide();
    this.guideView.draw(snap.m39 || snap.m40 ? null : snap.guide, snap.frame);
    this.opsCaptain = snap.opsCaptain;
    this.drawTethers(drawn);
    this.coopCues(snap.coop, drawn, snap.frame, time);
    for (const pr of snap.projectiles) this.drawProjectile(pr);
    // Boxes go on top of every body, so a hitbox inside a target stays visible.
    if (collision) for (const { f, p } of drawn) this.drawBoxes(f, p);
    const live = new Set(current.map((b) => b.id));
    this.dropStale(this.sprites, live);
    // Names, move names and cues of fighters who left (fled, cleared) go with them.
    for (const map of [
      this.labels,
      this.moveLabels,
      this.comboLabels,
      this.cues,
      this.weaponTags,
      this.ready,
    ])
      for (const [id, t] of map)
        if (!live.has(id)) {
          t.destroy();
          map.delete(id);
        }
    this.dropStale(this.heldSprites, this.heldKeep);
    this.heldKeep = new Set();
    this.environmentCallout(snap.environment, time);
    const events = this.tracker.update({
      frame: snap.frame,
      fighters: current,
      run: snap.run,
      coop: snap.coop,
      bossPhase: snap.encounter?.boss?.phase ?? -1,
      bossId: snap.encounter?.boss?.id ?? 0,
      generation: snap.generation,
    });
    this.effects.play(events, time, this.opts.quality?.() ?? 'high');
    playEventSounds(events);
    // M30: the Storm over Qinglan stingers (people sheltered, checkpoint, branch, anchor,
    // capture).
    if (snap.run && STAGES[snap.run.stage]?.id === 'storm') playStormStingers(events);
    // M31c: the Stage 4 stingers (checkpoint, convoy released, encounter cleared, recorder,
    // rival withdraws, seals ready, branch, and a hero's safe dismount on the broken road).
    if (snap.run && STAGES[snap.run.stage]?.id === 'stage4')
      playStage4Stingers(
        events,
        STAGES[snap.run.stage]?.beats[snap.run.beat]?.id ?? '',
        this.dismounts.update(snap.generation, snap.pursuit),
      );
    // M32c: the Stage 5 stingers (checkpoint, reserve secured, Warning Raised, cleared, branch,
    // Rovan withdraws, evidence committed, a dismount on the relay road).
    if (snap.run && STAGES[snap.run.stage]?.id === 'stage5')
      playStage5Stingers(
        events,
        STAGES[snap.run.stage]?.beats[snap.run.beat]?.id ?? '',
        this.dismounts.update(snap.generation, snap.pursuit),
      );
    // M33c: the Reedwater stingers (asset disabled or used, zone cleared, custody, gate).
    if (snap.run && STAGES[snap.run.stage]?.id === 'reedwater')
      this.rwStings.update(snap.generation, snap.m33);
    // M34d: the Medicine Road stingers (checkpoint, repair, recovery, branch, dismount).
    this.mrStings.update(
      snap.generation,
      snap.run && STAGES[snap.run.stage]?.id === 'medicineroad' ? snap.run : null,
    );
    // M27: the Stage 3 recipes (weapons, bandits, Garran, quarry scenery, food, riders).
    const boss = snap.encounter?.boss;
    for (const snd of this.stage3Sounds.update({
      frame: snap.frame,
      generation: snap.generation,
      fighters: current,
      items: snap.items,
      shared: snap.shared,
      breakables: snap.environment.breakables,
      boss: boss
        ? { id: boss.id, phase: boss.phase, capture: boss.capture, stagger: boss.stagger }
        : null,
    }))
      audio.sfx(snd.id, snd.category);
    for (const e of events)
      if (e.kind === 'firearm')
        this.arena.soundCaption(tr(`m22.cap.${e.what === 'aim' ? 'aim' : e.what}`), this.time.now);
    this.effects.update(time, Math.min(50, time - this.lastTime));
    this.lastTime = time;
    this.updatePopups(time);
  }

  /**
   * M17 mounted pursuit: the corridor, bikes and HUD from PursuitView, the camera on the
   * pursuit's shared view, and each hero's figure seated on its bike.
   */
  private drawPursuit(snap: RenderSnapshot, time: number): void {
    const p = snap.pursuit!;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, Math.max(VIEW_WIDTH, snap.stageWidth), VIEW_HEIGHT);
    cam.setScroll(this.pursuit.camX(p), 0);
    this.pursuit.draw(
      p,
      snap.current,
      snap.frame,
      snap.cheatAssisted,
      snap.infiniteMeter,
      !!snap.run,
      this.arena.hasStage2Backdrop(),
    );
    const keep = new Set<number>();
    const mountKeep = new Set<number>();
    const art = new Set<string>();
    const scale = 0.62;
    // M27: corridors ridden on the mountain horse draw the Stage 3 horse sheets.
    // M32a: and the village lanes on the village horse (Stage 5 rider and raider sheets).
    const mountId = mountOf(CORRIDORS[p.corridor]!).id;
    const horse = mountId === 'mountain-horse' || mountId === 'village-horse';
    const raider = mountId === 'village-horse' ? 'raidrider' : 'rider3';
    // M31a: the Council bike is the Stage 2 hero bike ridden in the Stage 3 outfit.
    const s3bike = mountOf(CORRIDORS[p.corridor]!).id === 'council-bike';
    // M39c: the Council cargo bike (B2), in the Stage 3 outfit where the look has one.
    const cargo = mountId === 'cargo-bike';
    for (const f of snap.current) {
      if (f.team !== 'hero') continue;
      const r = p.riders.find((x) => x.slot === f.slot);
      if (!r || r.state === RiderState.Out) continue;
      // M22: the hero on the Stage 2 mounted sheets when the hero has them.
      const kit = mountedKit(f.hero);
      const a = r.action >= 0 ? kit[r.action] : undefined;
      const view = {
        state: r.state,
        critical: r.critical,
        slot: a?.slot ?? -1,
        actionAge: snap.frame - r.actionAt,
        actionLength: a ? riderActionLength(r, a) : 0,
        steer: fxToPixels(r.targetZ - r.z),
        braking: r.speed < MOUNTED.bike.base * 0.85,
        stateAge: snap.frame - r.since,
        frame: snap.frame,
        gallop:
          this.assets.sheet(`hero.${HEROES[f.hero]?.id ?? ''}.sheet.horse-gallop`) !== undefined,
      };
      const pick = cargo
        ? cargoBikeCell(HEROES[f.hero]?.id ?? '', view)
        : heroMountCell(HEROES[f.hero]?.id ?? '', view, horse);
      if (pick && (s3bike || cargo)) {
        const twin = pick.sheet.replace('.sheet.', '.s3.sheet.');
        if (this.assets.sheet(twin)) pick.sheet = twin;
      }
      if (
        pick &&
        this.mountSprite(
          1000 + f.id,
          pick,
          fxToPixels(r.x),
          fxToPixels(r.z) - fxToPixels(r.y),
          scale,
        )
      ) {
        mountKeep.add(1000 + f.id);
        art.add(`h${r.slot}`);
        continue;
      }
      // Guo 2026-12-23 (M36e): a hero whose ride is over stands beside the parked bike
      // picture, not the grey placeholder bike.
      if (
        r.state === RiderState.Done &&
        !horse &&
        this.mountSprite(
          1000 + f.id,
          { sheet: 'prop.s2-bike-parked', cell: 0 },
          fxToPixels(r.x),
          fxToPixels(r.z),
          scale,
        )
      ) {
        mountKeep.add(1000 + f.id);
        art.add(`h${r.slot}`);
      }
      // Guo 2026-12-27 (Stage 5 relay ride): after the dismount the horse vanished and the
      // grey placeholder bike stood in its place; the rider now stands beside the saddled
      // riderless horse (VEH-S5-HORSES 0, drawn at the ridden horse's size).
      if (
        r.state === RiderState.Done &&
        horse &&
        this.mountSprite(
          1000 + f.id,
          { sheet: 'prop.s5-horses', cell: 0 },
          fxToPixels(r.x),
          fxToPixels(r.z),
          scale * 0.83,
        )
      ) {
        mountKeep.add(1000 + f.id);
        art.add(`h${r.slot}`);
      }
      const down = r.state === RiderState.Crash || r.state === RiderState.Downed;
      const pos = {
        x: fxToPixels(r.x) - (r.state === RiderState.Done || down ? 110 : 0),
        z:
          fxToPixels(r.z) -
          (r.state === RiderState.Done || r.state === RiderState.OnFoot || down ? 0 : 46),
        y: fxToPixels(r.y),
      };
      if (this.drawSprite(f, pos, snap.frame) !== null) {
        keep.add(f.id);
        const sp = this.sprites.get(f.id);
        sp?.setScale(0.62 * heroDrawScale(sp.texture.key));
        sp?.setDepth(2);
      }
    }
    // M36c: the courier pursuit's escorts are Strikers on bikes; the courier rides ahead.
    const s6 = p.s6;
    const s6def = CORRIDORS[p.corridor]?.s6;
    for (const e of p.enemies) {
      const gallop = this.assets.sheet(`enemy.${raider}.sheet.mount-gallop`) !== undefined;
      const escort = s6 ? s6.escorts.findIndex((x) => x.id === e.id) : -1;
      const pick =
        escort >= 0
          ? s6EscortCell(
              { ...e, frame: snap.frame },
              s6!.escorts[escort]!.state === EscortState.Riding &&
                snap.frame - s6!.escorts[escort]!.since < (s6def?.gates[escort]?.screen ?? 0),
            )
          : horse && !e.boss
            ? raiderHorseCell({ ...e, frame: snap.frame, gallop }, raider)
            : enemyMountCell(e);
      if (this.mountSprite(-1 - e.id, pick, fxToPixels(e.x), fxToPixels(e.z), scale)) {
        mountKeep.add(-1 - e.id);
        art.add(`e${e.id}`);
      }
    }
    if (s6) {
      const pick = s6CourierCell(s6.state, s6.pressure.count > 0, snap.frame);
      if (this.mountSprite(-100000, pick, fxToPixels(s6.x), fxToPixels(s6.z), scale)) {
        mountKeep.add(-100000);
        art.add('courier');
      }
    }
    // M39c: the cleanup convoy corridor: the courier on his bike, the Shield Escort's screen
    // at the first gate and the cleanup barrier at the second (each drawn broken once won).
    const s7 = p.s7;
    // M40d: the Stage 8 Hub: the convoy van ahead (VEH-S8-CONVOY-LOOP: driving 0 to 2, stopped
    // 3), the rolling barrier at the departure lane (VEH-S8-BARRIER 0, closed once won 2) and the
    // escort relay van (VEH-S8-ESCORT 1, disabled once won 2).
    if (s7?.pk) {
      const stopped = s7.state === S7Courier.Arrived || s7.state === S7Courier.Stopped;
      const van = {
        sheet: 'vehicle.s8-convoy.loop',
        cell: stopped ? 3 : Math.floor(snap.frame / 8) % 3,
      };
      // Guo 2026-12-29: the vans at twice the cell size (a van a head above the riders).
      if (this.figureSprite(-100001, van, fxToPixels(s7.x), fxToPixels(s7.z), scale, 2)) {
        mountKeep.add(-100001);
        art.add('courier');
      }
      const gates: readonly [string, number, number][] = [
        ['vehicle.s8-barrier.states', 0, 2],
        ['vehicle.s8-escort.states', 1, 2],
      ];
      gates.forEach(([sheet, cell, done], i) => {
        const at = s7Target(p, i);
        const won = s7.gates[i] === S7Gate.Won;
        const key = -100010 - i;
        if (
          this.figureSprite(
            key,
            { sheet, cell: won ? done : cell },
            fxToPixels(at.x),
            fxToPixels(at.z),
            scale,
            sheet.includes('escort') ? 2 : 1,
          )
        ) {
          mountKeep.add(key);
          art.add(`gate${i}`);
        }
      });
    } else if (s7) {
      const pick = s7CourierCell(
        s7.state,
        snap.frame - s7.since,
        snap.frame,
        s7.gates[2] === S7Gate.Won,
      );
      if (this.mountSprite(-100001, pick, fxToPixels(s7.x), fxToPixels(s7.z), scale)) {
        mountKeep.add(-100001);
        art.add('courier');
      }
      // M39e playtest (Guo 2026-12-28: "the enemy disappeared, only the bike was there"): at the
      // Exchange the courier stands beside his parked bike (CREDCOUR-WALK 0, or startled with
      // his case gone, HIT 0, once the transfer was stopped).
      if (s7.state === S7Courier.Arrived) {
        const stopped = s7.gates[2] === S7Gate.Won;
        const pick = stopped
          ? { sheet: 'enemy.credcourier.sheet.hit', cell: 0 }
          : { sheet: 'enemy.credcourier.sheet.walk', cell: 0 };
        if (this.figureSprite(-100009, pick, fxToPixels(s7.x) + 150, fxToPixels(s7.z) + 10, scale))
          mountKeep.add(-100009);
      }
      const targets: readonly [string, number, string, number][] = [
        ['enemy.escort.sheet.screen', 0, 'enemy.escort.sheet.screen', 3],
        ['prop.s7-breaka', 3, 'prop.s7-breaka-broken', 3],
      ];
      targets.forEach(([sheet, cell, broken, done], i) => {
        const at = s7Target(p, i);
        const won = s7.gates[i] === S7Gate.Won;
        const key = -100010 - i;
        const pick = { sheet: won ? broken : sheet, cell: won ? done : cell };
        if (this.figureSprite(key, pick, fxToPixels(at.x), fxToPixels(at.z), scale)) {
          mountKeep.add(key);
          art.add(`gate${i}`);
        }
      });
    }
    this.dropStale(this.mountSprites, mountKeep);
    this.pursuit.mountArt = art;
    this.dropStale(this.sprites, keep);
    this.updatePopups(time);
  }

  /** M22: mounted sprites (riders on their bikes), keyed apart from the fighters'. */
  private mountSprites = new Map<number, Phaser.GameObjects.Sprite>();

  /**
   * M39c: one standing figure or prop cell on the corridor (a pose sheet's foot line, at its
   * sheet scale against the mounted scale); false when the sheet is missing.
   */
  private figureSprite(
    key: number,
    pick: MountPick,
    x: number,
    z: number,
    scale: number,
    size = 1,
  ): boolean {
    const meta = this.assets.sheet(pick.sheet)?.sheet;
    const cell = meta?.cells[pick.cell];
    if (!meta || !cell || !this.art.has(pick.sheet)) return false;
    const sp = this.sprite(this.mountSprites, key, pick.sheet);
    sp.setVisible(true);
    sp.setTexture(pick.sheet, pick.cell);
    sp.setOrigin(0.5, cell.foot / meta.cell);
    sp.setScale((pick.sheet.startsWith('prop.') ? 296 / 300 : (meta.scale ?? 1)) * scale * size);
    sp.setFlipX(pick.sheet.startsWith('enemy.'));
    sp.setPosition(x, z);
    sp.setDepth(2);
    return true;
  }

  /** Draws one mounted cell at a rider's road position; false when the sheet is missing. */
  private mountSprite(key: number, pick: MountPick, x: number, z: number, scale: number): boolean {
    const meta = this.assets.sheet(pick.sheet)?.sheet;
    if (!meta || !this.art.has(pick.sheet)) return false;
    const sp = this.sprite(this.mountSprites, key, pick.sheet);
    sp.setVisible(true);
    sp.setTexture(pick.sheet, pick.cell);
    sp.setOrigin(0.5, meta.ground / meta.cell);
    sp.setScale(scale);
    sp.setFlipX(false);
    sp.setPosition(x, z);
    sp.setDepth(2);
    return true;
  }

  /**
   * M8 co-op cues: a handoff ring in the receiving partner's colour under an open target,
   * a TEAM? ring and word over the invitation's target, and callouts for the team
   * finisher, grab assists and rescues.
   */
  private coopCues(
    coop: CoopState,
    drawn: readonly { f: Fighter; p: Pos }[],
    frame: number,
    time: number,
  ): void {
    const g = this.overlay;
    const byId = new Map(drawn.map((d) => [d.f.id, d]));
    const partnerColor = (sender: number) => {
      const s = byId.get(sender)?.f;
      return HERO_COLORS[s ? 1 - s.slot : 0] ?? 0xffffff;
    };
    for (const { f, p } of drawn) {
      if (f.handoff === 0 || frame < f.handoffAt) continue;
      const left = Math.max(0, f.handoffUntil - frame);
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(frame / 5));
      g.lineStyle(5, partnerColor(f.handoffFrom), pulse);
      g.strokeEllipse(p.x, p.z - 6, 220 + left, 40 + left / 4);
    }
    const inv = coop.invite;
    const target = inv ? byId.get(inv.target) : undefined;
    if (inv && target) {
      g.lineStyle(6, partnerColor(inv.from), 0.95);
      g.strokeEllipse(target.p.x, target.p.z - 6, 320, 58);
      if (!this.teamWord) {
        this.teamWord = this.add.text(0, 0, 'TEAM?', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '34px',
          fontStyle: 'bold',
          color: '#7dffb0',
          stroke: '#000000',
          strokeThickness: 6,
        });
        this.teamWord.setOrigin(0.5, 1).setDepth(13);
      }
      const top = target.p.z - fxToPixels(BODY_HALF_D) - 300;
      this.teamWord.setPosition(target.p.x, top).setVisible(true);
      this.teamWord.setText(`${callout('TEAM?')} ${Math.max(0, inv.until - frame + 1)}`);
    } else this.teamWord?.setVisible(false);
    const l = coop.log;
    const key = `${l.kind}/${l.frame}`;
    if (key === this.lastCoop) return;
    this.lastCoop = key;
    if (l.frame === 0) return;
    const fin = TEAM_FINISHERS[0];
    const finisher = fin ? dt(`coop.finisher.${fin.id}`, fin.name).toUpperCase() : 'TEAM FINISHER';
    const words: Partial<Record<number, [string, string, number]>> = {
      [CoopEvent.Finisher]: [finisher, '#7dffb0', l.target],
      [CoopEvent.Assist]: ['ASSIST', '#7ddc7d', l.target],
      [CoopEvent.Release]: ['RESCUE', '#7ddc7d', l.partner || l.actor],
      [CoopEvent.Interrupt]: ['RESCUE', '#7ddc7d', l.partner || l.target],
      [CoopEvent.HandoffClaim]: ['HANDOFF', '#7dffb0', l.target],
    };
    const word = words[l.kind];
    const at = word ? byId.get(word[2]) : undefined;
    if (!word || !at) return;
    const t = this.add.text(at.p.x, at.p.z - 340, callout(word[0]), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: l.kind === CoopEvent.Finisher ? '52px' : '38px',
      fontStyle: 'bold',
      color: word[1],
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1).setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  /** A new world (arena start, restart, back to the Lab): drop every per-id object. */
  private forgetWorld(): void {
    this.effects.clear();
    this.m34GangView.forget();
    this.brandtView.forget();
    for (const map of [
      this.sprites,
      this.itemSprites,
      this.heldSprites,
      this.propSprites,
      this.moverSprites,
      this.runSprites,
      this.npcSprites,
    ]) {
      for (const sp of map.values()) sp.destroy();
      map.clear();
    }
    for (const map of [
      this.labels,
      this.moveLabels,
      this.comboLabels,
      this.cues,
      this.weaponTags,
      this.ready,
    ]) {
      for (const t of map.values()) t.destroy();
      map.clear();
    }
    this.lastHits.clear();
    this.lastDrawn.clear();
    this.lastDefense.clear();
    this.lastGrab.clear();
    this.lastWeapon.clear();
    this.flashAt.clear();
  }

  /** Depth of anything standing on the floor at screen row z (bodies, items, scenery). */
  private depthAt(z: number): number {
    return 1 + z / 2000;
  }

  private sprite(map: Map<number, Phaser.GameObjects.Sprite>, id: number, sheet: string) {
    let sp = map.get(id);
    if (!sp) {
      sp = this.add.sprite(0, 0, sheet, 0);
      map.set(id, sp);
    }
    return sp;
  }

  private dropStale(map: Map<number, Phaser.GameObjects.Sprite>, keep: Set<number>): void {
    for (const [id, sp] of map) {
      if (keep.has(id)) continue;
      sp.destroy();
      map.delete(id);
    }
  }

  /**
   * A hero without weapon pose art (Wind and Fire with the Stage 1 workstaff or handwheel)
   * holds the prop sprite in front of the chest, so the pickup stays visible. Heroes with
   * the weapon sheets carry the weapon in their pose art and draw nothing here.
   */
  private drawHeldProp(f: Fighter, p: Pos, frame: number): void {
    const hold = this.picker.heldProp(f);
    const body = this.sprites.get(f.id);
    if (!hold || !body?.visible || !this.art.has(hold.sheet)) return;
    const meta = this.assets.sheet(hold.sheet)?.sheet;
    if (!meta) return;
    this.heldKeep.add(f.id);
    const sp = this.sprite(this.heldSprites, f.id, hold.sheet);
    sp.setTexture(hold.sheet, hold.cell);
    // The grip point mirrors with the picture when it is drawn flipped.
    const flip = (f.facing === -1) !== (hold.mirror ?? false);
    sp.setOrigin(flip ? 1 - (hold.ox ?? 0.5) : (hold.ox ?? 0.5), hold.oy ?? 0.5);
    sp.setScale(hold.scale * body.scaleX);
    // M28: while walking the hands hang lower, so the prop follows them (its walk grip).
    // Guo 2026-12-01: where the walk cycle's hand points are known, it follows the hand.
    const walking = f.state === MoveState.Walk;
    const swing = walking ? hold.walkCells?.[Number(body.frame.name) % 6] : undefined;
    const grip = swing ?? (walking && hold.walk ? hold.walk : hold);
    sp.setRotation(f.facing * (grip.angle ?? hold.angle));
    sp.setFlipX(flip);
    // Small bob while walking so the carried prop moves with the stride.
    const bob = walking && !swing ? Math.abs(((frame % 20) - 10) / 10) * 6 : 0;
    sp.setPosition(p.x + f.facing * grip.dx * body.scaleX, p.z - p.y - grip.dy * body.scaleX + bob);
    sp.setAlpha(body.alpha);
    sp.setDepth(body.depth + 0.0001);
  }

  /**
   * The fighter's sprite-sheet pose: cell chosen from simulation state, mirrored for
   * facing left, feet on the ground line. Returns the top of the drawn figure, or null
   * when this fighter has no art yet (the greybox body is drawn instead).
   */
  /**
   * The way a fighter faces on screen. A runner (Flee) faces the way it is actually going:
   * Guo 2026-12-27, Rovan ran off to the left while facing right. Standing still it keeps
   * the way it last ran.
   */
  private facingOf(f: Fighter): number {
    const last = this.lastDrawn.get(f.id);
    const dx = last ? f.x - last.x : 0;
    const way = dx > 64 ? 1 : dx < -64 ? -1 : (last?.way ?? 0);
    this.lastDrawn.set(f.id, { x: f.x, way });
    if (f.state !== MoveState.Flee || way === 0) return f.facing;
    return way;
  }

  private drawSprite(f: Fighter, p: Pos, frame: number): number | null {
    const pick = this.picker.fighter(f, frame, this.boss);
    const meta = pick ? this.assets.sheet(pick.sheet)?.sheet : undefined;
    if (!pick || !meta || !this.art.has(pick.sheet)) {
      this.sprites.get(f.id)?.setVisible(false);
      return null;
    }
    const sp = this.sprite(this.sprites, f.id, pick.sheet);
    sp.setVisible(true);
    sp.setTexture(pick.sheet, pick.cell);
    sp.setFlipX(pick.drawnLeft ? this.facingOf(f) === 1 : this.facingOf(f) === -1);
    sp.setOrigin(0.5, meta.ground / meta.cell);
    // Sheets drawn at another figure size are corrected so the hero keeps one size, and a
    // hero drawn larger than the others is brought to their size (Wind, 2026-11-29).
    const scale =
      (meta.scale ?? 1) *
      (meta.cellScale?.[pick.cell] ?? 1) *
      heroDrawScale(pick.sheet) *
      (this.inOps ? opsMountDrawScale(pick.sheet) : 1);
    sp.setScale(scale);
    sp.setPosition(p.x, p.z - p.y);
    sp.setDepth(this.depthAt(p.z));
    sp.setAlpha(f.protectedRecovery ? 0.55 : f.state === MoveState.Dash ? 0.85 : 1);
    // Hit flash: the first frames of hit-stun draw the figure solid white. A new flash
    // starts at most every FLASH_GAP frames, so a target hit again and again (two heroes
    // in co-op) blinks instead of staying a white silhouette.
    if (f.state === MoveState.Hitstun && f.stateFrame < 4) {
      const start = frame - f.stateFrame;
      const last = this.flashAt.get(f.id);
      if (last === undefined || start - last >= FLASH_GAP || start < last)
        this.flashAt.set(f.id, start);
    }
    const flashStart = this.flashAt.get(f.id);
    const flashing =
      f.state === MoveState.Hitstun &&
      flashStart !== undefined &&
      frame - flashStart < 4 &&
      frame >= flashStart;
    if (flashing) {
      // Reduced flashing (M10): a soft red tint instead of the solid white flash.
      sp.setTint(presentation.reducedFlashing ? 0xffb0b0 : 0xffffff);
      sp.setTintMode(
        presentation.reducedFlashing ? Phaser.TintModes.MULTIPLY : Phaser.TintModes.FILL,
      );
    } else {
      sp.setTintMode(Phaser.TintModes.MULTIPLY);
      // M11: a worn outfit (placeholder treatment) tints the hero's sprite.
      const outfit = f.team === 'hero' ? presentation.outfitTint[f.slot] : null;
      if (outfit !== null && outfit !== undefined) sp.setTint(outfit);
      else if (f.team === 'hero' && f.slot === 1) sp.setTint(0xffe2c4);
      else sp.clearTint();
    }
    const cell = meta.cells[pick.cell];
    const head = cell ? (meta.ground - cell.y0) * scale : BODY_H;
    if (f.state === MoveState.Down) return p.z - 90;
    return p.z - p.y - Math.max(head, 140);
  }

  /** M35a: the training yard is on screen (Free Practice or a yard lesson, no arena). */
  private yardShown(snap: RenderSnapshot): boolean {
    return (
      snap.place === 'yard' &&
      snap.encounter === null &&
      snap.pursuit === null &&
      snap.greenhouse === null
    );
  }

  private liangSprite: Phaser.GameObjects.Sprite | null = null;

  /**
   * M35a (AC-9, plan decision 8): Master Liang in the training yard, at its left edge by the
   * pavilion. In a yard lesson he walks from the pavilion mark to his spot when it starts, then
   * shows the phase's teaching cell; in Free Practice he stands at ease. Presentation only: he
   * is not a body, nothing can hit him and the simulation never sees him.
   */
  private drawYard(snap: RenderSnapshot): void {
    if (!this.yardShown(snap)) {
      this.liangSprite?.setVisible(false);
      return;
    }
    const lesson = this.opts.yardLesson?.() ?? null;
    const pose = lesson
      ? liangPose(lesson.phase, snap.frame - lesson.since)
      : { sheet: 'npc.ac-liang.teach' as const, cell: 0, x: LIANG_SPOT_X, walking: false };
    const meta = this.assets.sheet(pose.sheet)?.sheet;
    if (!meta || !this.art.has(pose.sheet)) {
      this.liangSprite?.setVisible(false);
      return;
    }
    if (!this.liangSprite) this.liangSprite = this.add.sprite(0, 0, pose.sheet, pose.cell);
    const sp = this.liangSprite;
    const z = FLOOR_TOP + 40;
    sp.setVisible(true);
    sp.setTexture(pose.sheet, pose.cell);
    sp.setOrigin(0.5, meta.ground / meta.cell);
    sp.setScale(meta.scale ?? 1);
    sp.setFlipX(false);
    sp.setPosition(pose.x, z);
    sp.setDepth(this.depthAt(z));
    this.gfx.fillStyle(0x000000, 0.25);
    this.gfx.fillEllipse(pose.x, z, 100, 18);
  }

  /**
   * M9 stage objects, drawn with the delivered art where it exists (worker pose sheets,
   * PROP-FOOD, PROP-BARRICADE) and as labelled shapes otherwise: the coerced workers and
   * their rope pen, food, the recovery cache, the clue, the sponsor evidence, and a hold
   * ring over every hero who is holding Interact.
   */
  /**
   * M19 story NPCs: Tomas Rell, exposed and under guard by the cargo bay. He is not a
   * body (nothing can hit him or path through him); his pose follows the fight.
   */
  private drawNpcs(gh: Greenhouse | null, enc: Encounter | null, frame: number): void {
    const keep = new Set<number>();
    const npcs = gh ? (ROOMS[gh.room]?.npcs ?? []) : [];
    npcs.forEach((n, i) => {
      const x = fxToPixels(n.x);
      const z = fxToPixels(n.z);
      const b = enc?.boss;
      // Poses (exposed sheet): 0 watchful, 2 caught, 3 lowering the lantern, 5 looking back.
      const cell = !b ? 0 : b.capture > 0 ? 5 : b.scorch === 1 ? 3 : b.stagger > 0 ? 2 : 0;
      const sheet = 'npc.tomas-exposed.sheet';
      const meta = this.assets.sheet(sheet)?.sheet;
      const g = this.gfx;
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(x, z, 110, 20);
      if (!meta || !this.art.has(sheet)) {
        g.fillStyle(0xc9b8a0, 1);
        g.fillRect(x - 30, z - 250, 60, 250);
        return;
      }
      keep.add(990 + i);
      const sp = this.sprite(this.npcSprites, 990 + i, sheet);
      sp.setVisible(true);
      sp.setTexture(sheet, cell);
      sp.setOrigin(0.5, meta.ground / meta.cell);
      sp.setScale(0.95);
      sp.setPosition(x, z);
      sp.setDepth(this.depthAt(z));
      // He faces the yard (left of the cargo bay) unless he looks back after the capture.
      sp.setFlipX(cell !== 5);
      void frame;
    });
    this.dropStale(this.npcSprites, keep);
  }

  private drawRun(run: StageRun | null, bodies: readonly Fighter[], frame: number): void {
    const keep = new Set<number>();
    if (!run) {
      this.dropStale(this.runSprites, keep);
      return;
    }
    const beat = STAGES[run.stage]!.beats[run.beat]!;
    const g = this.gfx;
    const prop = (key: number, sheet: string, cell: number, x: number, z: number, h: number) => {
      const meta = this.assets.sheet(sheet)?.sheet;
      const c = meta?.cells[cell];
      keep.add(key);
      if (!meta || !c || !this.art.has(sheet)) {
        g.fillStyle(0x9a7b4f, 1);
        g.fillRect(x - 40, z - h, 80, h);
        return null;
      }
      const sp = this.sprite(this.runSprites, key, sheet);
      sp.setVisible(true);
      sp.setTexture(sheet, cell);
      sp.setOrigin(0.5, c.foot / meta.cell);
      sp.setScale(Math.max(0.1, h / Math.max(1, c.foot - c.y0)));
      sp.setPosition(x, z);
      sp.setDepth(this.depthAt(z));
      sp.setFlipX(false);
      return sp;
    };
    const anyBound = run.workers.some((w) => w.state === WorkerState.Bound);
    if (beat.pen && anyBound) prop(900, 'prop.barricade', 2, beat.pen.x, beat.pen.z, 150);
    run.workers.forEach((w, i) => {
      const x = fxToPixels(w.x);
      const z = fxToPixels(w.z);
      if (w.state === WorkerState.Safe) return;
      const age = frame - w.since;
      // Poses: 0 carrying, 1 burdened walk, 2 cowering, 3 freed, 4 cheering, 5 running home.
      const fighting = run.phase === RunPhase.Locked;
      const cell =
        w.state === WorkerState.Bound
          ? fighting
            ? 2
            : Math.floor(frame / 40) % 2 === 0
              ? 0
              : 1
          : w.state === WorkerState.Freed
            ? age < 20
              ? 3
              : 4
            : 5;
      // M22: Stage 2's villagers (the annex's maintenance worker, the prep room's
      // researcher) on their own sheets.
      const s2 = S2_WORKERS[beat.id];
      const s2cell = s2
        ? w.state === WorkerState.Bound
          ? fighting
            ? s2.bound[0]
            : s2.bound[1]
          : w.state === WorkerState.Freed
            ? age < 20
              ? s2.freed[0]
              : s2.freed[1]
            : s2.leaving
        : -1;
      // M22: leaving walks (Stage 2) or runs home (Stage 1) through the villager's own
      // cycle where it was delivered; those sheets face right like every other cell.
      const cycle = s2 ? s2.walk : w.look === 1 ? 'npc.worker-b.run' : 'npc.worker-a.run';
      const walking =
        w.state === WorkerState.Leaving &&
        this.art.has(cycle) &&
        this.assets.sheet(cycle) !== undefined;
      const sheet = walking
        ? cycle
        : s2
          ? s2.sheet
          : w.look === 1
            ? 'npc.worker-b.sheet'
            : 'npc.worker-a.sheet';
      const meta = this.assets.sheet(sheet)?.sheet;
      keep.add(910 + i);
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(x, z, 110, 20);
      if (!meta || !this.art.has(sheet)) {
        g.fillStyle(0xd8cfb8, 1);
        g.fillRect(x - 30, z - 250, 60, 250);
        return;
      }
      const sp = this.sprite(this.runSprites, 910 + i, sheet);
      sp.setVisible(true);
      sp.setTexture(
        sheet,
        walking ? Math.floor(frame / (s2 ? 9 : 6)) % meta.cells.length : s2 ? s2cell : cell,
      );
      sp.setOrigin(0.5, meta.ground / meta.cell);
      sp.setScale(0.95 * (meta.scale ?? 1));
      sp.setPosition(x, z);
      sp.setDepth(this.depthAt(z));
      // A worker running home moves left; the sheet is mirrored only where needed.
      sp.setFlipX(
        s2 || walking
          ? w.state === WorkerState.Leaving
          : workerFlip(cell, w.state === WorkerState.Leaving ? -1 : 0),
      );
    });
    if (beat.cache) prop(920, 'prop.barricade', 3, beat.cache.x, beat.cache.z, 120);
    run.pickups.forEach((p, i) => {
      if (p.taken) return;
      const x = fxToPixels(p.x);
      const z = fxToPixels(p.z);
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(x, z, 80, 14);
      const bob = Math.sin(frame / 12) * 4;
      prop(930 + i, 'prop.food', p.look, x, z - 6 + bob, 64);
    });
    if (beat.clue) prop(960, 'prop.barricade', 5, beat.clue.x, beat.clue.z, 130);
    // Guo 2026-12-23 (M36e): the recovered order is taken when it is examined; the Stage 1
    // evidence crate stays where it lies. Guo (M37d): the Survey's evidence box after Ivo stayed
    // too, because the M36e fix named Stage 6 alone: every stage but Stage 1 takes it (AP8).
    const taken = run.evidence === 2 && STAGES[run.stage]?.id !== 'stage1';
    if (beat.evidence && run.evidence >= 1 && !taken)
      prop(961, 'prop.barricade', 4, beat.evidence.x, beat.evidence.z, 120);
    // Interactable spots glow softly until they are done.
    const glow = 0.35 + 0.25 * Math.abs(Math.sin(frame / 10));
    g.lineStyle(4, 0xffd166, glow);
    if (beat.clue && run.clue === 1) g.strokeEllipse(beat.clue.x, beat.clue.z, 200, 44);
    if (beat.evidence && run.evidence === 1)
      g.strokeEllipse(beat.evidence.x, beat.evidence.z, 200, 44);
    for (const w of run.workers)
      if (w.state === WorkerState.Bound) g.strokeEllipse(fxToPixels(w.x), fxToPixels(w.z), 160, 36);
    // Hold rings over heroes holding Interact, and a marker over downed heroes.
    for (const f of bodies) {
      if (f.team !== 'hero') continue;
      const x = fxToPixels(f.x);
      const z = fxToPixels(f.z);
      const c = run.channel[f.slot];
      if (f.state === MoveState.Channel && c && c.kind !== ChannelKind.None) {
        const t = Math.min(1, c.progress / Math.max(1, c.need));
        const top = z - 340;
        this.overlay.lineStyle(8, 0x333333, 0.8);
        this.overlay.strokeCircle(x, top, 26);
        this.overlay.lineStyle(8, HERO_COLORS[f.slot] ?? 0xffffff, 1);
        this.overlay.beginPath();
        this.overlay.arc(x, top, 26, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
        this.overlay.strokePath();
      }
      if (f.ko && f.state === MoveState.Defeated) {
        this.overlay.lineStyle(4, HERO_COLORS[f.slot] ?? 0xffffff, 0.6 + 0.4 * glow);
        this.overlay.strokeEllipse(x, z - 6, 240, 50);
      }
    }
    this.dropStale(this.runSprites, keep);
  }

  /** Loose and flying weapons; held weapons are part of the holder's pose art. */
  private drawItems(items: readonly Item[], frame: number): void {
    const g = this.gfx;
    const keep = new Set<number>();
    for (const item of items) {
      if (item.state === ItemState.Held || item.state === ItemState.Gone) continue;
      keep.add(item.id);
      const x = fxToPixels(item.x);
      const z = fxToPixels(item.z);
      const y = fxToPixels(item.y);
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(x, z, 90, 16);
      // Short Reclaim Priority: a ring in the reserved holder's colour while it lasts.
      if (item.state === ItemState.Ground && item.reserveFor !== 0 && frame < item.reserveUntil) {
        g.lineStyle(4, 0x7ddc7d, 0.8);
        g.strokeEllipse(x, z, 120, 30);
      }
      const pick = this.picker.item(item, frame);
      const meta = pick ? this.assets.sheet(pick.sheet)?.sheet : undefined;
      if (!pick || !meta || !this.art.has(pick.sheet)) {
        g.fillStyle(0xc89b5a, 1);
        g.fillRect(x - 40, z - y - 10, 80, 10);
        continue;
      }
      const sp = this.sprite(this.itemSprites, item.id, pick.sheet);
      sp.setTexture(pick.sheet, pick.cell);
      const cell = meta.cells[pick.cell];
      sp.setOrigin(0.5, cell ? cell.foot / meta.cell : 1);
      // Each prop is drawn at the size the heroes' weapon poses show it in hand.
      // A secured case (cell 0) stands on its rack tray, drawn wider than the case itself.
      const racked = pick.sheet === 'prop.mr-cases' && pick.cell === 0;
      sp.setScale(racked ? RACKED_CASE : (PROP_SCALE[WEAPONS[item.def]?.id ?? ''] ?? 0.6));
      sp.setPosition(x, z - y);
      sp.setDepth(this.depthAt(z));
      const flying = item.state === ItemState.Flying;
      const spin = WEAPONS[item.def]?.id === 'workstaff' && flying;
      sp.setRotation(spin ? (frame % 24) * ((2 * Math.PI) / 24) : 0);
      sp.setFlipX(item.vx < 0);
    }
    this.dropStale(this.itemSprites, keep);
  }

  /** The pillar, the sluice boards (by state) and the cog (telegraph ring by phase). */
  /**
   * M27: the quarry movers drawn with the Stage 3 prop art (mine cart, the winch's cargo
   * net, the sliding cover panel); the warning band and labels stay in the shared view.
   */
  private drawMoverArt(shared: SharedState | null, frame: number): void {
    // Guo 2026-12-27 (Stage 5): a stage run keeps one world from room to room, so a mover's
    // or platform's picture outlived its room: the reserve wagon of the Wagon Passage stood,
    // with nothing solid under it, in every later room up to Rovan's last stand. Only the
    // current room's movers and platforms keep their pictures.
    const keep = new Set<number>();
    for (const m of shared?.movers ?? []) {
      const art = m.tags.includes('cart')
        ? (['prop.s3-quarry', 0] as const)
        : m.tags.includes('cargo')
          ? (['prop.s3-quarry', 5] as const)
          : m.tags.includes('cover')
            ? (['prop.s3-scaffold', 4] as const)
            : // M30 Storm: rolling debris (muddy rock, twigs) and loose timber logs.
              m.tags.includes('debris')
              ? (['prop.sq-timber', 4] as const)
              : m.tags.includes('timber')
                ? (['prop.sq-timber', 0] as const)
                : // M31a: the Stage 4 handcart (PROP-S4-ROADSIDE 2).
                  m.tags.includes('handcart')
                  ? (['prop.s4-roadside', 2] as const)
                  : // M32a: the Broken Wagon (VEH-S5-WAGON: 2 the covered wagon, 3 the same
                    // wrecked), which stays where its run ended.
                    m.tags.includes('wagon')
                    ? (['prop.s5-wagon', m.phase === MoverPhase.Done ? 3 : 2] as const)
                    : null;
      if (!art || !this.art.has(art[0])) continue;
      const meta = this.assets.sheet(art[0])?.sheet;
      const c = meta?.cells[art[1]];
      if (!meta || !c) continue;
      const sp = this.sprite(this.moverSprites, m.id, art[0]);
      keep.add(m.id);
      sp.setVisible(m.phase !== MoverPhase.Done || art[0] === 'prop.s5-wagon');
      sp.setTexture(art[0], art[1]);
      sp.setOrigin(0.5, c.foot / meta.cell);
      const h = fxToPixels(m.h);
      // The Broken Wagon's box is its bed (140 px); the covered wagon stands taller.
      const tall = art[0] === 'prop.s5-wagon' ? 1.7 : 1;
      sp.setScale(Math.max(0.3, (h * tall) / Math.max(1, c.foot - c.y0)));
      const z = fxToPixels(m.z) + fxToPixels(m.hd);
      sp.setPosition(fxToPixels(m.x), z);
      sp.setDepth(this.depthAt(z));
      sp.setTint(m.redirectedBy ? 0xb8ffc8 : 0xffffff);
    }
    // M32a: a Stage 5 moving platform is the reserve wagon with its team (VEH-S5-WAGON 0),
    // which drew as a bare box (Guo 2026-12-06); it faces the way it travels.
    for (const p of shared?.platforms ?? []) {
      const sheet = 'prop.s5-wagon';
      if (!this.wagonPlatforms || !this.art.has(sheet)) continue;
      const meta = this.assets.sheet(sheet)?.sheet;
      // The team steps between its two frames (0 and 1) while the wagon rolls (Guo
      // 2026-12-06: the horses stood still); it stands on frame 0 while it waits.
      const cell = p.moved !== 0 ? Math.floor(frame / 12) % 2 : 0;
      const c = meta?.cells[cell];
      if (!meta || !c) continue;
      const sp = this.sprite(this.moverSprites, PLATFORM_ART + p.id, sheet);
      keep.add(PLATFORM_ART + p.id);
      sp.setTexture(sheet, cell);
      sp.setOrigin(0.5, c.foot / meta.cell);
      // The wagon body (source x 20 to 290 of the 576-wide cell) spans the platform; the
      // team pulls ahead of it, so the picture's centre sits 133 source pixels forward.
      const scale = (fxToPixels(p.hw) * 2.7) / 270;
      const dir = p.dir < 0 ? -1 : 1;
      sp.setScale(scale);
      const z = fxToPixels(p.z) + fxToPixels(p.hd);
      sp.setPosition(fxToPixels(p.x) + dir * 133 * scale, z);
      sp.setFlipX(dir < 0);
      sp.setDepth(this.depthAt(fxToPixels(p.z) - fxToPixels(p.hd)));
    }
    this.dropStale(this.moverSprites, keep);
  }

  private drawScenery(env: Environment, frame: number, collision: boolean): void {
    const g = this.gfx;
    // Guo 2026-12-27: as with the movers, a prop's picture is dropped with its room.
    const keep = new Set<number>();
    const place = (id: number, sheet: string, cell: number, x: number, z: number, h: number) => {
      const meta = this.assets.sheet(sheet)?.sheet;
      const c = meta?.cells[cell];
      if (!meta || !c || !this.art.has(sheet)) return false;
      const sp = this.sprite(this.propSprites, id, sheet);
      keep.add(id);
      sp.setTexture(sheet, cell);
      sp.setOrigin(0.5, c.foot / meta.cell);
      sp.setScale(Math.max(0.4, h / Math.max(1, c.foot - c.y0)));
      sp.setPosition(x, z);
      sp.setDepth(this.depthAt(z));
      return true;
    };
    for (const s of env.surfaces) {
      // M18: the loading shutter's surface is drawn as its Ledger asset.
      if (s.id === this.shutterId) continue;
      // M39b: Wenshou's Mobile Cover is drawn by the robot's action sheet (its panel).
      if (s.id === WENSHOU_COVER_ID && !collision) continue;
      // M40b: and its Stage 8 panel.
      if (s.id === PK_WENSHOU_COVER_ID && !collision) continue;
      // M39c: the lifts, barriers and the archive lift door are drawn by the M39 view.
      if (m39cSurface(s.id) && !collision) continue;
      if (this.districtSurfaces.has(s.id) && !collision) continue;
      // M41d: the Safeguard perimeter barriers are drawn by the operations view.
      if (opsPerimeterSurface(s.id) && !collision) continue;
      const [x, z, hw, hd, h] = [s.x, s.z, s.hw, s.hd, s.h].map(fxToPixels) as number[];
      if (!place(s.id, 'prop.impact-hazard', s.cracked ? 1 : 0, x!, z! + hd!, h!) || collision) {
        g.fillStyle(0x6d6a66, collision ? 0.35 : 1);
        g.fillRect(x! - hw!, z! - h!, hw! * 2, h!);
      }
    }
    for (const b of env.breakables) {
      const [x, z, hw, hd, h] = [b.x, b.z, b.hw, b.hd, b.h].map(fxToPixels) as number[];
      const height = b.state === BreakState.Broken ? h! * 0.45 : h!;
      // M27 quarry scenery: the scaffold by state (intact, cracked brace, leaning,
      // collapsed), the timber barrier (splintered once broken) and loose stone.
      // M34b Medicine Road props: a `mr-<sheet>-<cell>` tag names the PROP-MR sheet and cell
      // (a broken crate or timber barrier shows its broken cell).
      // M36b Stage 6 props: an `s6-<sheet>-<cell>` tag names the PROP-S6 sheet and cell, drawn
      // at prop scale (the size beside a 296 px adult); broken, its broken cell (S6_BROKEN) or
      // the broken half of a PROP-S6-BREAK-B pair. A utility cart (`s6-cart`) is drawn by the
      // district view (its states and drive loop).
      if (b.tags?.includes('s6-cart')) {
        if (collision) {
          g.fillStyle(0x8b5a2b, 0.35);
          g.fillRect(x! - hw!, z! - h!, hw! * 2, h!);
        }
        continue;
      }
      const s6 = b.tags?.map((t) => /^s6-([a-z]+)-([0-5])$/.exec(t)).find((m) => m);
      if (s6) {
        const broken = b.state === BreakState.Broken;
        const pair = s6[1] === 'breakb' && Number(s6[2]) >= 2;
        const sheetId = pair ? 'prop.s6-breakb-pairs' : `prop.s6-${s6[1]}`;
        const cell = pair
          ? (Number(s6[2]) - 2) * 2 + (broken ? 1 : 0)
          : broken
            ? (S6_BROKEN[`${s6[1]}-${s6[2]}`] ?? Number(s6[2]))
            : Number(s6[2]);
        const meta = this.assets.sheet(sheetId)?.sheet;
        const c = meta?.cells[cell];
        const tall = c ? (c.foot - c.y0) * (296 / 300) : height;
        if (!place(b.id, sheetId, cell, x!, z! + hd!, tall) || collision) {
          g.fillStyle(0x8b8f94, collision ? 0.35 : 1);
          g.fillRect(x! - hw!, z! - height, hw! * 2, height);
        }
        continue;
      }
      // M39b Stage 7 props: an `s7-<sheet>-<cell>` tag names the PROP-S7 sheet and cell, drawn
      // at prop scale. The breakable sheets (`breaka`, `breakb`) were cut into their three
      // states: Intact, Damaged (Loosened or Critical) and Broken.
      const s7 = b.tags?.map((t) => /^s7-([a-z]+)-([0-5])$/.exec(t)).find((m) => m);
      if (s7) {
        const breaks = s7[1] === 'breaka' || s7[1] === 'breakb';
        const suffix = !breaks
          ? ''
          : b.state === BreakState.Broken
            ? '-broken'
            : b.state === BreakState.Intact
              ? ''
              : '-damaged';
        const sheetId = `prop.s7-${s7[1]}${suffix}`;
        const cell = Number(s7[2]);
        const meta = this.assets.sheet(sheetId)?.sheet;
        const c = meta?.cells[cell];
        const tall = c ? (c.foot - c.y0) * (296 / 300) : height;
        if (!place(b.id, sheetId, cell, x!, z! + hd!, tall) || collision) {
          g.fillStyle(0x8b8f94, collision ? 0.35 : 1);
          g.fillRect(x! - hw!, z! - height, hw! * 2, height);
        }
        continue;
      }
      // M40b Stage 8 props: an `s8-<sheet>-<cell>` tag names the PROP-S8 sheet and cell, drawn
      // at prop scale. The breakable sheets hold each object Intact, Damaged and Broken in three
      // cells side by side (BREAK-A 0 to 2 the stanchion, 3 to 5 the frame; BREAK-B the tubing
      // barrier and the emitter): the tag names the intact cell.
      const s8 = b.tags?.map((t) => /^s8-([a-z]+)-([0-5])$/.exec(t)).find((m) => m);
      if (s8) {
        const breaks = s8[1] === 'breaka' || s8[1] === 'breakb';
        const step = !breaks
          ? 0
          : b.state === BreakState.Broken
            ? 2
            : b.state === BreakState.Intact
              ? 0
              : 1;
        const sheetId = `prop.s8-${s8[1]}`;
        const cell = Math.min(5, Number(s8[2]) + step);
        const meta = this.assets.sheet(sheetId)?.sheet;
        const c = meta?.cells[cell];
        const tall = c ? (c.foot - c.y0) * (296 / 300) : height;
        if (!place(b.id, sheetId, cell, x!, z! + hd!, tall) || collision) {
          g.fillStyle(0x8b8f94, collision ? 0.35 : 1);
          g.fillRect(x! - hw!, z! - height, hw! * 2, height);
        }
        continue;
      }
      // M37b: the ring tool crate the Pry Bar opens (PROP-VS-TOOLS cut, cell 3) and the light
      // shutter the Tripod braces (PROP-VS-YARD 0 closed, 1 half open once it gives).
      const vs = b.tags?.includes('ring-crate')
        ? (['prop.vs-tools', 3] as const)
        : b.tags?.includes('light-shutter')
          ? (['prop.vs-yard', b.state === BreakState.Broken ? 1 : 0] as const)
          : null;
      if (vs) {
        if (!place(b.id, vs[0], vs[1], x!, z! + hd!, height) || collision) {
          g.fillStyle(0x8b8f94, collision ? 0.35 : 1);
          g.fillRect(x! - hw!, z! - height, hw! * 2, height);
        }
        continue;
      }
      const mr = b.tags?.map((t) => /^mr-([a-z]+)-([0-5])$/.exec(t)).find((m) => m);
      if (mr) {
        const sheetId = `prop.mr-${mr[1]}`;
        const cell = Number(mr[2]);
        const broken =
          b.state === BreakState.Broken ? (MR_BROKEN[`${mr[1]}-${cell}`] ?? cell) : cell;
        if (!place(b.id, sheetId, broken, x!, z! + hd!, height) || collision) {
          g.fillStyle(0x8b5a2b, collision ? 0.35 : 1);
          g.fillRect(x! - hw!, z! - height, hw! * 2, height);
        }
        continue;
      }
      const [sheet, cell] = b.tags?.includes('scaffold')
        ? ['prop.s3-scaffold', b.state]
        : b.tags?.includes('timber')
          ? b.state === BreakState.Broken
            ? ['prop.s3-scaffold', 5]
            : ['prop.s3-quarry', 2]
          : b.tags?.includes('stone')
            ? ['prop.s3-quarry', 1]
            : // M31a Stage 4 roadside (PROP-S4-ROADSIDE: 0 safety barrier, 1 the same
              // knocked flat, 3 cargo crate, 4 dented guardrail).
              b.tags?.includes('barrier')
              ? ['prop.s4-roadside', b.state === BreakState.Broken ? 1 : 0]
              : b.tags?.includes('crate')
                ? ['prop.s4-roadside', 3]
                : b.tags?.includes('guardrail')
                  ? ['prop.s4-roadside', 4]
                  : ['prop.sluiceboards', b.state];
      // Guo 2026-12-30 (M41c playtest): in an operation room the Stage 3 timber barrier stood
      // taller than the people beside it (200 px, about 1.2 m beside a 296 px adult); it is
      // drawn at three quarters there, the size of a sawhorse. Stage 3 keeps its tested look.
      const drawn = this.inOps && b.tags?.includes('timber') ? height * OPS_TIMBER_SCALE : height;
      if (!place(b.id, sheet, cell, x!, z! + hd!, drawn) || collision) {
        g.fillStyle(0x8b5a2b, collision ? 0.35 : 1);
        g.fillRect(x! - hw!, z! - height, hw! * 2, height);
      }
    }
    for (const hz of env.hazards) {
      const [x, z, hw, hd, h] = [hz.x, hz.z, hz.hw, hz.hd, hz.h].map(fxToPixels) as number[];
      // Telegraph: the danger zone on the floor, amber while warning, red while active.
      if (hz.phase !== HazardPhase.Rest) {
        const active = hz.phase === HazardPhase.Active;
        const pulse = active ? 0.55 : 0.25 + 0.25 * Math.abs(Math.sin(hz.phaseFrame / 4));
        g.fillStyle(active ? 0xff3b30 : 0xffb020, pulse);
        g.fillEllipse(x!, z!, hw! * 2.4, hd! * 3);
      }
      // A triggered hazard (rest 0) is the boss arena's sluice surge: a water band.
      if (hz.rest === 0) {
        if (hz.phase === HazardPhase.Active) {
          g.fillStyle(0x6fc3ff, 0.55);
          g.fillRect(x! - hw!, z! - hd!, hw! * 2, hd! * 2);
        }
        continue;
      }
      const speed = hz.phase === HazardPhase.Active ? 2 : hz.phase === HazardPhase.Warn ? 6 : 0;
      const cell = 2 + (speed === 0 ? 0 : Math.floor(frame / speed) % 4);
      place(hz.id, 'prop.impact-hazard', cell, x!, z! + hd!, h!);
    }
    this.dropStale(this.propSprites, keep);
  }

  /** IMPACT (or a separation) and break call-outs at the scenery. */
  private environmentCallout(env: Environment, time: number): void {
    const l = env.log;
    const key = `${l.kind}/${l.frame}/${l.target}`;
    if (key === this.lastEnv) return;
    this.lastEnv = key;
    const text =
      l.kind === EnvEvent.Impact
        ? `IMPACT ${l.damage}`
        : l.kind === EnvEvent.Break && l.detail === BreakState.Broken
          ? 'BROKEN'
          : '';
    if (!text || l.frame === 0) return;
    const prop = [...env.surfaces, ...env.breakables].find((s) => s.id === l.prop);
    if (!prop) return;
    const t = this.add.text(fxToPixels(prop.x), fxToPixels(prop.z - prop.h) - 20, text, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '40px',
      fontStyle: 'bold',
      color: '#ffb347',
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1);
    t.setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  /** Weapon HUD (Layered Information Display): integrity gauge, condition word, ammo. */
  private weapon(f: Fighter, p: Pos, top: number, time: number, items: readonly Item[]): void {
    let tag = this.weaponTags.get(f.id);
    if (!tag) {
      tag = this.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      });
      tag.setOrigin(0.5, 1);
      tag.setDepth(12);
      this.weaponTags.set(f.id, tag);
    }
    const item = f.item !== 0 ? items.find((i) => i.id === f.item) : undefined;
    const def = item ? WEAPONS[item.def] : undefined;
    if (item && def) {
      const cond = conditionOf(def, item.integrity);
      const g = this.overlay;
      const w = 90;
      const y = top - 120;
      g.fillStyle(0x222222, 0.8);
      g.fillRect(p.x - w / 2, y, w, 6);
      g.fillStyle(CONDITION_COLOR[cond]!, 1);
      g.fillRect(p.x - w / 2, y, (w * item.integrity) / def.integrity.max, 6);
      const ammo = def.ammo > 0 ? ` · ${item.ammo}/${def.ammo}` : '';
      const name = dt(`weapon.${def.id}.name`, def.name);
      tag.setText(`${name} · ${tr(`over.condition.${cond}` as TextId)}${ammo}`);
      tag.setPosition(p.x, y - 2);
      tag.setVisible(true);
    } else tag.setVisible(false);
    const key = `${f.weaponEvent}/${f.weaponFrame}`;
    if (this.lastWeapon.get(f.id) === key) return;
    this.lastWeapon.set(f.id, key);
    const c = WEAPON_CALLOUTS[f.weaponEvent];
    if (!c || f.weaponFrame === 0) return;
    const t = this.add.text(p.x, top - 150, callout(c.text), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '34px',
      fontStyle: 'bold',
      color: c.color,
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1);
    t.setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  /**
   * M33b (Guo 2026-12-13): Reedwater evidence is collected on touch, never held; the hero who
   * collected it shows "Collected: <name>" once over the head.
   */
  private lastCollect = '';
  private collected(
    f: Fighter,
    p: Pos,
    top: number,
    time: number,
    shared: SharedState | null | undefined,
  ): void {
    const l = shared?.log;
    if (!l || l.kind !== SharedEvent.Collect || l.a !== f.id) return;
    const key = `${l.frame}/${l.a}/${l.b}`;
    if (key === this.lastCollect) return;
    this.lastCollect = key;
    const def = WEAPONS[l.b];
    if (!def) return;
    const name = dt(`weapon.${def.id}.name`, def.name);
    const t = this.add.text(p.x, top - 150, tr('m33b.collected', { name }), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#9be8b0',
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1);
    t.setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  private drawShadow(p: Pos): void {
    const g = this.gfx;
    const lift = Math.min(p.y / 200, 0.6);
    g.fillStyle(0x000000, 0.35 * (1 - lift));
    g.fillEllipse(p.x, p.z, DUMMY_W * 1.3 * (1 - lift / 2), 24 * (1 - lift / 2));
  }

  /** The pose family of what the fighter is doing, resolved through the asset registry. */
  private family(f: Fighter): PlaceholderFamily | 'stub' | null {
    if (f.state !== MoveState.Attack) return null;
    if (f.action < 0) return 'stub';
    const a = kitOf(f)?.actions[f.action];
    if (!a) return null;
    const r = this.assets.resolve(a.pose);
    return r.kind === 'placeholder' ? r.family : a.category;
  }

  /** Draws the body and its strike; returns the top of the body in screen pixels. */
  private drawBody(f: Fighter, p: Pos): number {
    const g = this.gfx;
    const hero = f.team === 'hero' ? HEROES[f.hero] : undefined;
    const width = hero?.bodyWidth ?? DUMMY_W;
    const fam = this.family(f);
    const color = f.team === 'hero' ? (HERO_COLORS[f.slot] ?? 0xd8d8d8) : DUMMY_COLOR;
    const flash = f.state === MoveState.Hitstun && f.stateFrame < 4;

    // Protected recovery is drawn translucent: nothing can hit it.
    const alpha = f.protectedRecovery ? 0.45 : 1;
    if (f.state === MoveState.Down) {
      // Lying on the floor.
      g.fillStyle(color, alpha);
      g.fillRect(p.x - BODY_H * 0.45, p.z - 50, BODY_H * 0.9, 46);
      return p.z - 60;
    }
    let height = BODY_H;
    if (fam === 'low') height = BODY_H * 0.6;
    else if (fam === 'aerial') height = BODY_H * 0.7;
    else if (fam === 'ground') height = BODY_H * 0.55;
    else if (
      f.state === MoveState.Landing ||
      f.state === MoveState.GetUp ||
      f.state === MoveState.Recover
    )
      height = BODY_H * 0.82;
    const left = p.x - width / 2;
    const top = p.z - p.y - height;
    g.fillStyle(flash ? 0xffffff : color, f.state === MoveState.Dash ? 0.7 : alpha);
    g.fillRect(left, top, width, height);
    // Facing notch.
    g.fillStyle(0xe0503c, 1);
    g.fillRect(f.facing === 1 ? left + width - NOTCH : left, top + 34, NOTCH, NOTCH);

    if (fam === 'aerial') {
      // Tucked knees and a strike limb angled diagonally downward: the aerial placeholder.
      g.fillStyle(0x000000, 0.25);
      g.fillRect(left + 8, top + height * 0.55, width - 16, 18);
    }
    if (fam && fam !== 'stub') this.drawStrike(f, p, fam, left, top, width, height);
    else if (fam === 'stub') {
      g.fillStyle(0xd0d0ff, 1);
      g.fillRect(f.facing === 1 ? left + width : left - 60, top + 110, 60, 22);
    }
    return top;
  }

  private drawStrike(
    f: Fighter,
    p: Pos,
    fam: PlaceholderFamily,
    left: number,
    top: number,
    width: number,
    height: number,
  ): void {
    const a = kitOf(f)!.actions[f.action]!;
    const { phase } = phaseOf(a, f.stateFrame + 1);
    const reach = phase === 'active' ? 1 : phase === 'startup' ? 0.45 : 0.65;
    const color = phase === 'recovery' ? RECOVERY_COLOR : (STRIKE_COLORS[fam] ?? 0xffffff);
    const alpha = phase === 'startup' ? 0.55 : 1;
    const g = this.gfx;
    const front = f.facing === 1 ? left + width : left;
    const dir = f.facing;
    g.fillStyle(color, alpha);
    if (fam === 'low') {
      const len = 130 * reach;
      g.fillRect(dir === 1 ? front - 10 : front - len + 10, p.z - p.y - 34, len, 26);
    } else if (fam === 'aerial') {
      g.lineStyle(24, color, alpha);
      const hipX = p.x + dir * width * 0.25;
      const hipY = top + height * 0.7;
      g.lineBetween(hipX, hipY, hipX + dir * 95 * reach, hipY + 80 * reach);
    } else if (fam === 'ground') {
      g.fillRect(front - (dir === 1 ? 0 : 20), top + height - 20, 20, 60 * reach + 20);
    } else {
      const len = 80 * reach;
      g.fillRect(dir === 1 ? front : front - len, top + 110, len, 22);
    }
  }

  private drawBoxes(f: Fighter, p: Pos): void {
    const g = this.overlay;
    const hw = fxToPixels(BODY_HALF_W);
    const hd = fxToPixels(BODY_HALF_D);
    g.lineStyle(2, f.passEnemies || f.ghost ? 0xff4040 : 0x40ff80, 0.9);
    g.strokeRect(p.x - hw, p.z - hd, hw * 2, hd * 2);
    const dx = p.x - fxToPixels(f.x);
    const dz = p.z - fxToPixels(f.z);
    const dy = p.y - fxToPixels(f.y);
    if (f.state !== MoveState.Down && f.state !== MoveState.GetUp) {
      const hb = hurtbox(f);
      g.lineStyle(2, 0x4f8cff, 0.95);
      g.strokeRect(
        fxToPixels(hb.x0) + dx,
        fxToPixels(hb.z) + dz - fxToPixels(hb.y1) - dy,
        fxToPixels(hb.x1 - hb.x0),
        fxToPixels(hb.y1 - hb.y0),
      );
    }
    const box = activeHitbox(f);
    if (box) {
      const x = fxToPixels(box.x0) + dx;
      const w = fxToPixels(box.x1 - box.x0);
      const z = fxToPixels(box.z) + dz;
      g.fillStyle(0xff3030, 0.35);
      g.fillRect(x, z - fxToPixels(box.y1) - dy, w, fxToPixels(box.y1 - box.y0));
      g.lineStyle(2, 0xff3030, 1);
      g.strokeRect(x, z - fxToPixels(box.y1) - dy, w, fxToPixels(box.y1 - box.y0));
      // Depth band on the floor.
      g.fillStyle(0xff3030, 0.18);
      const d = fxToPixels(box.depth);
      g.fillRect(x, z - d, w, d * 2);
    }
  }

  private label(f: Fighter, p: Pos, top: number): void {
    let t = this.labels.get(f.id);
    if (!t) {
      t = this.add.text(0, 0, '', { fontFamily: 'system-ui, sans-serif', fontSize: '26px' });
      t.setOrigin(0.5, 1);
      t.setDepth(10);
      this.labels.set(f.id, t);
    }
    // M41b: the Operation Captain's drawn marker (plan decision 4; an ordinary kit).
    const captain = f.id === this.opsCaptain;
    t.setText(captain ? `★ ${tr('ops.hud.captain')}\n${this.nameOf(f)}` : this.nameOf(f));
    t.setColor(captain ? '#ffb36b' : '#ffffff');
    t.setAlign('center');
    t.setPosition(p.x, top - 8);
    // An enemy out of the fight (fleeing, kneeling, defeated) no longer carries its name.
    t.setVisible(
      f.team !== 'enemy' ||
        (f.state !== MoveState.Flee &&
          f.state !== MoveState.Surrender &&
          f.state !== MoveState.Defeated),
    );
    // Current move name above the label while the Lab is visible.
    let m = this.moveLabels.get(f.id);
    if (!m) {
      m = this.add.text(0, 0, '', {
        fontFamily: 'ui-monospace, Consolas, monospace',
        fontSize: '20px',
        color: '#ffe9a8',
      });
      m.setOrigin(0.5, 1);
      m.setDepth(10);
      this.moveLabels.set(f.id, m);
    }
    const a =
      f.state === MoveState.Attack && f.action >= 0 ? kitOf(f)?.actions[f.action] : undefined;
    // An enemy attack is always announced with its defense profile in words (telegraph).
    const profile = f.team === 'enemy' && a ? overProfile(a.tags) : '';
    const text = a && (f.team === 'enemy' || this.opts.showLabels()) ? this.moveName(f, a) : '';
    m.setText(profile ? `${text}\n${profile}` : text);
    m.setColor(a?.tags.includes('unblockable') ? '#ff8080' : '#ffe9a8');
    m.setPosition(p.x, top - 38);
  }

  /** The name over a fighter in the chosen language: P1 · River, an enemy's name. */
  private nameOf(f: Fighter): string {
    if (f.team === 'hero') {
      const id = HEROES[f.hero]?.id ?? '';
      const full = heroName(id);
      // English and German keep the short form (Mountain, River); Chinese the full name.
      const name = locale.value === 'zh-CN' ? full : full.split(' ')[0];
      return `P${f.slot + 1} · ${name}`;
    }
    if (!this.inArena) return `Dummy ${f.id - 100}`;
    const e = ENEMIES[f.hero];
    return e ? dt(`enemy.${e.id}.name`, e.name) : '';
  }

  /** A running move's name in the chosen language (data name as the fallback). */
  private moveName(f: Fighter, a: { id: string; name: string }): string {
    const owner = f.team === 'hero' ? HEROES[f.hero] : ENEMIES[f.hero];
    const key =
      f.team === 'hero' ? `hero.${owner?.id}.action.${a.id}` : `enemy.${owner?.id}.action.${a.id}`;
    return dt(key, a.name);
  }

  /** Damage pop-ups, the combo counter and the ground-window marker on targets. */
  private feedback(f: Fighter, p: Pos, top: number, time: number): void {
    if (f.team !== 'enemy') return;
    const hits = f.ctx.open ? f.ctx.hits : 0;
    const before = this.lastHits.get(f.id) ?? 0;
    if (hits > before) {
      const t = this.add.text(p.x + 30, top - 20, `${f.ctx.lastDamage}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        color: '#ffd166',
        stroke: '#000000',
        strokeThickness: 5,
      });
      t.setDepth(12);
      this.popups.push({ text: t, born: time });
    }
    this.lastHits.set(f.id, hits);
    let c = this.comboLabels.get(f.id);
    if (!c) {
      c = this.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      });
      c.setOrigin(0.5, 1);
      c.setDepth(11);
      this.comboLabels.set(f.id, c);
    }
    const ground =
      f.groundWindow > 0 && !f.protectedRecovery && f.state === MoveState.Down
        ? `▼ ground window ${f.groundWindow}`
        : f.protectedRecovery
          ? 'protected'
          : '';
    const combo = f.ctx.open && f.ctx.hits > 1 ? `${f.ctx.hits} hits · ${f.ctx.damage}` : '';
    c.setText([combo, ground].filter(Boolean).join('\n'));
    c.setPosition(p.x, top - 44);
  }

  /** Defensive facing: a 150° arc in front of a guarding hero, on the floor. */
  private drawGuard(f: Fighter, p: Pos): void {
    const g = this.gfx;
    const angle = Math.atan2(f.guardZ * 0.6, f.guardX);
    const crushed = f.defense <= 0;
    g.lineStyle(8, crushed ? 0xaaaaaa : 0x7df9ff, crushed ? 0.4 : 0.85);
    g.beginPath();
    g.arc(p.x, p.z, 110, angle - (75 * Math.PI) / 180, angle + (75 * Math.PI) / 180);
    g.strokePath();
  }

  /** Defense bar above heroes, and the call-out words for defensive outcomes. */
  private defense(f: Fighter, p: Pos, top: number, time: number): void {
    if (f.team !== 'hero') return;
    const g = this.gfx;
    const w = 90;
    const y = top - 74;
    g.fillStyle(0x222222, 0.8);
    g.fillRect(p.x - w / 2, y, w, 8);
    g.fillStyle(f.defense >= 75 ? 0x7ddc7d : f.defense >= 25 ? 0xe0c050 : 0xe05050, 1);
    g.fillRect(p.x - w / 2, y, (w * f.defense) / 100, 8);
    // Tick at the 75 % breaker threshold.
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(p.x - w / 2 + w * 0.75, y - 2, 2, 12);
    // Attack meter below it; a full bar is an Ultimate.
    const full = f.meter >= METER.max;
    g.fillStyle(0x222222, 0.8);
    g.fillRect(p.x - w / 2, y + 12, w, 8);
    g.fillStyle(full ? 0xff5ea0 : 0xffb347, 1);
    g.fillRect(p.x - w / 2, y + 12, (w * f.meter) / METER.max, 8);
    this.readyLabel(f, p.x, y + 22, full);
    const key = `${f.defEvent}/${f.defFrame}`;
    if (this.lastDefense.get(f.id) === key) return;
    this.lastDefense.set(f.id, key);
    const c = CALLOUTS[f.defEvent];
    if (!c || f.defFrame === 0) return;
    const t = this.add.text(p.x, top - 100, callout(c.text), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '38px',
      fontStyle: 'bold',
      color: c.color,
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1);
    t.setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  private ready = new Map<number, Phaser.GameObjects.Text>();

  private readyLabel(f: Fighter, x: number, y: number, full: boolean): void {
    let t = this.ready.get(f.id);
    if (!t) {
      t = this.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ff8fbf',
        stroke: '#000000',
        strokeThickness: 4,
      });
      t.setOrigin(0.5, 0);
      t.setDepth(12);
      this.ready.set(f.id, t);
    }
    t.setText(tr('hud.ready'));
    t.setVisible(full);
    t.setPosition(x, y);
  }

  /** A line from each grabber to the fighter it holds. */
  private drawTethers(drawn: { f: Fighter; p: Pos }[]): void {
    const at = new Map(drawn.map((d) => [d.f.id, d.p]));
    const g = this.overlay;
    for (const { f, p } of drawn) {
      if (!f.grabbedBy) continue;
      const q = at.get(f.grabbedBy);
      if (!q) continue;
      g.lineStyle(6, 0xc8a2ff, 0.8);
      g.lineBetween(q.x, q.z - q.y - 150, p.x, p.z - p.y - 150);
    }
  }

  private drawProjectile(pr: Projectile): void {
    const g = this.overlay;
    const x = fxToPixels(pr.x);
    const z = fxToPixels(pr.z);
    const y = fxToPixels(pr.y);
    const w = fxToPixels(pr.hw) * 2;
    const h = fxToPixels(pr.h);
    g.fillStyle(0x000000, 0.3);
    g.fillEllipse(x, z, w, 16);
    g.fillStyle(PROJECTILE_COLOR, 0.9);
    g.fillEllipse(x, z - y - h / 2, w, h);
  }

  /**
   * Grab state words over a fighter: ESCAPE while the Grab escape window is open (the
   * telegraph), GRABBED or RESTRAINED otherwise, plus grab-outcome call-outs for heroes.
   */
  private grabCue(f: Fighter, p: Pos, top: number, time: number, escape: boolean): void {
    let c = this.cues.get(f.id);
    if (!c) {
      c = this.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 6,
      });
      c.setOrigin(0.5, 1);
      c.setDepth(14);
      this.cues.set(f.id, c);
    }
    let text = '';
    let color = '#ffffff';
    if (escape) {
      text = tr('over.escape');
      color = '#ffd166';
    } else if (f.state === MoveState.Grabbed) {
      text = tr('over.grabbed');
      color = '#c8a2ff';
    } else if (f.state === MoveState.Restrained) {
      text = tr('over.restrained', { n: Math.max(0, f.stun - f.stateFrame) });
      color = '#ff9a9a';
    }
    c.setText(text);
    c.setColor(color);
    c.setScale(escape ? 1.2 : 1);
    c.setPosition(p.x, top - 140);
    if (f.team !== 'hero') return;
    const key = `${f.grabEvent}/${f.grabFrame}`;
    if (this.lastGrab.get(f.id) === key) return;
    this.lastGrab.set(f.id, key);
    const call = GRAB_CALLOUTS[f.grabEvent];
    if (!call || f.grabFrame === 0) return;
    const t = this.add.text(p.x, top - 100, callout(call.text), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '38px',
      fontStyle: 'bold',
      color: call.color,
      stroke: '#000000',
      strokeThickness: 6,
    });
    t.setOrigin(0.5, 1);
    t.setDepth(13);
    this.popups.push({ text: t, born: time + (CALLOUT_MS - POPUP_MS) });
  }

  private updatePopups(time: number): void {
    this.popups = this.popups.filter((pop) => {
      const age = time - pop.born;
      if (age > POPUP_MS) {
        pop.text.destroy();
        return false;
      }
      pop.text.setY(pop.text.y - 1.2);
      pop.text.setAlpha(1 - age / POPUP_MS);
      return true;
    });
  }
}

interface Pos {
  x: number;
  z: number;
  y: number;
}

function interpolate(a: Fighter, b: Fighter, alpha: number): Pos {
  const lerp = (p: number, q: number) => fxToPixels(p + (q - p) * alpha);
  return { x: lerp(a.x, b.x), z: lerp(a.z, b.z), y: lerp(a.y, b.y) };
}

/** An enemy attack's defense profile in words, in the chosen language. */
function overProfile(tags: readonly string[]): string {
  const parts: string[] = [];
  if (tags.includes('unblockable')) parts.push(tr('over.unblockable'));
  else if (tags.includes('guardPiercing')) parts.push(tr('over.piercesGuard'));
  else if (tags.includes('guardPressure')) parts.push(tr('over.guardPressure'));
  if (tags.includes('counterable') && !tags.includes('uncounterable'))
    parts.push(tr('over.counterable'));
  return parts.join(' · ');
}

/** M32a: a Stage 5 arena (the M32 Lab rooms and the village stage). */
function stage5Arena(encounter: Encounter | null): boolean {
  const id = ARENAS[encounter?.arena ?? -1]?.id ?? '';
  return encounter !== null && (id.startsWith('lab-m32') || id.startsWith('s5-'));
}

/** Kept here for older imports; the function lives in artPlan.ts. */
export { stage3Outfit };

/** Is `t` frames after the startup inside one of the action's active segments (a round)? */
function activeSegment(a: { active: readonly number[] }, t: number): boolean {
  let at = 0;
  for (let i = 0; i < a.active.length; i += 1) {
    const n = a.active[i]!;
    if (t < at + n) return i % 2 === 0;
    at += n;
  }
  return false;
}
