import type { ReplayLog, TrainerSettings } from '@ffp/sim';
import type { PadSnapshot, SlotState } from '@ffp/platform';

export interface DebugBody {
  x: number;
  z: number;
  y: number;
  state: number;
  facing: number;
  attackKind: number;
  action: string | null;
  category: string | null;
  stateFrame: number;
  hero: string | null;
  meter: number;
  health: number;
  combo: { open: boolean; hits: number; damage: number; scale: number };
  juggle: number;
  groundWindow: number;
  protectedRecovery: boolean;
  route: string[];
  wallBounceUsed: boolean;
  groundBounceUsed: boolean;
  contactAt: number;
  defense: number;
  defEvent: number;
  defOffset: number;
  defFrame: number;
  aiStep: number;
  grabbedBy: number;
  grabId: number;
  grabEvent: number;
  grabOffset: number;
  loadout: number[];
  /** M11: the action ids in the loadout slots (null: empty). */
  loadoutIds: (string | null)[];
  /** Weapon id held (null = empty hands), and the last weapon event (WeaponEvent). */
  weapon: string | null;
  weaponEvent: number;
}

export interface DebugItem {
  id: number;
  weapon: string;
  state: number;
  holder: number;
  integrity: number;
  x: number;
  z: number;
  reserveFor: number;
  /** M36b: the exact rounds left in a firearm (0 for anything else). */
  ammo: number;
}

export interface DebugScenery {
  pillar: { cracked: boolean; impacts: number };
  boards: { state: number; power: number };
  cog: { phase: number; phaseFrame: number };
  log: { kind: number; frame: number; damage: number; detail: number };
}

/** Test hook, installed in dev and e2e builds only (see debug.ts). */
/** M12: the Wi-Fi session as tests see it. */
export interface DebugNet {
  status: string;
  role: string;
  error: string | null;
  room: { code: string; port: number; addresses: string[] } | null;
  lobby: unknown;
  phase: string | null;
  hold: { kind: string; by: number } | null;
  ready: boolean[];
  frame: number;
  delay: number;
  matched: number;
  resyncs: number;
  ended: string | null;
  hashes: [number, number][];
  /** M15: player slot, authority, missing partner, rollbacks and the session log. */
  slot: number;
  /** The input delay the session started with (quality monitoring may raise it). */
  startDelay: number;
  authority: boolean;
  partnerAbsent: boolean;
  linkUp: boolean;
  rollbacks: number;
  maxRollback: number;
  confirmed: number;
  standby: { code: string; port: number; addresses: string[] } | null;
  log: { frame: number; ev: string; slot: number }[];
  /** Results recorded on this computer for this session. */
  credited: boolean;
}

export interface DebugMedia {
  /** The cinematic on screen: id, shot, index, mode, paused, time in the shot. */
  cine: {
    id: string;
    shot: string;
    index: number;
    count: number;
    time: number;
    paused: boolean;
    video: boolean;
  } | null;
  music: { cue: string; state: string } | null;
  musicLog: string[];
  played: string[];
  audioRunning: boolean;
  effects: Record<string, number>;
  /** M22: the ambience bed playing (null: none) and the narration log. */
  ambience: string | null;
  narration: string[];
}

export interface FfpDebugHook {
  /** M14: capability gates and the performance probe. */
  system: {
    capabilities(): {
      blocking: string[];
      disabled: string[];
      renderer: string | null;
      video: string | null;
      results: { id: string; ok: boolean; via: string | null }[];
    };
    perf(): import('@ffp/platform').PerfSnapshot;
    resetPerf(): void;
  };
  /** M13 media hooks. */
  media: {
    state(): DebugMedia;
    /** Advance the cinematic on screen by this many ms (its own clock). */
    advanceCine(ms: number): void;
  };
  /** M12 Wi-Fi co-op hooks. */
  net: {
    state(): DebugNet;
    /** Pretend to be another game version (lobby mismatch test). */
    fakeVersion(v: string | null): void;
    /** First launch with the defaults and this name (the M10 tests cover the real one). */
    quickSetup(name: string): Promise<void>;
    /** Request a courtesy hold as if this window lost focus. */
    loseFocus(): void;
    /** Make this game's world differ from the partner's (resync test). */
    corrupt(): void;
    /** M15: no message gets through either way for `ms` (a pulled cable). */
    cutFor(ms: number): void;
    /** M15: the courtesy hold of the next Wi-Fi session (ms; null: the default). */
    setCourtesy(ms: number | null): void;
  };
  frame(): number;
  body(id: number): DebugBody | undefined;
  hero(slot: number): DebugBody | undefined;
  /** Puts a player's hero next to the first dummy (offsets in pixels) and faces it. */
  place(slot: number, dx: number, dz: number): void;
  hash(): number;
  /**
   * Runs `hook` before every simulation step until it returns true. Keys dispatched from
   * the hook are sampled on that very step.
   */
  onStep(hook: () => boolean | void): void;
  /** Pauses at once (as Esc would); called from a step hook, no further step runs. */
  pauseNow(): void;
  /** M10 game shell: the open screen, the active profile and the saves. */
  shell: {
    screen(): string;
    /** M41d: open a shell screen (tests). */
    go(screen: string): void;
    profile(): unknown;
    storage(): string;
    flush(): Promise<void>;
    exportText(): Promise<string>;
    grantCredits(n: number): void;
    /** Ends the running stage as if the evidence had been secured. */
    finishStage(): void;
    lesson(): {
      lesson: string;
      phase: string;
      met: string[];
      done: number;
      count: number;
      /** M35a: a yard lesson (Master Liang teaches it). */
      yard: boolean;
    } | null;
    /** M35a: the practice place on screen (the training yard, the mill corner), or null. */
    place(): string | null;
    lastCombo(): { steps: string[]; hits: number } | null;
    cheats(): { hero: string[][]; session: string[]; marked: boolean };
    pilotActive(): boolean;
    /** M14: text that fell back to English or is missing (localization QA). */
    diagnostics(): string[];
    /** M21: records a completed stage on the active profile (opens the next one). */
    completeStage(stage: string): void;
    authenticate(stage: string): void;
    /** M35b: writes a guest hero's unlock on the active profile. */
    unlockGuest(hero: string): void;
    /** M35b: Player 1 performs the current lesson's technique on a loop. */
    autoplayTechnique(): void;
    /** M21: the Move Preview state, or null. */
    preview(): { mode: string; landed: boolean[]; current: number; plays: number } | null;
    /** M21: the running stage's id, or null. */
    stageId(): string | null;
    /** M26: ends the running encounter as cleared or failed (Mission Mode tests). */
    endEncounter(cleared: boolean): void;
  };
  runReplay(log: ReplayLog): number;
  /** Replaces real gamepads with these virtual ones from now on. */
  fakePads(pads: (PadSnapshot | null)[]): void;
  paused(): boolean;
  slots(): SlotState[];
  /** Lab: changes the training enemy's script. */
  setTrainer(settings: Partial<TrainerSettings>): void;
  setDefense(slot: number, value: number): void;
  /** Sets a hero's attack meter, in percent. */
  setMeter(slot: number, percent: number): void;
  equip(slot: number, kind: 'special' | 'ultimate', dir: number, action: string | null): string;
  /** Is this player's Grab escape window open (the ESCAPE telegraph)? */
  escapeOpen(slot: number): boolean;
  projectiles(): number;
  /** M6: weapons and fragments on stage. */
  items(): DebugItem[];
  scenery(): DebugScenery;
  /** Puts a player's hero at a stage position (pixels), facing right. */
  placeAt(slot: number, x: number, z: number): void;
  /** Puts a weapon or provision into a hero's hands (nothing when the hands are full). */
  giveItem(slot: number, weapon: string): void;
  /** Lab: Dummy 1 fights with this weapon (null = unarmed). */
  armDummy(weapon: string | null): void;
  dummyToPillar(): void;
  /** M7: starts an arena at a difficulty (ids), or the Lab again (null). */
  startArena(arena: string | null, difficulty?: string, beat?: number): void;
  /** M17: starts a mounted pursuit (corridor id) with options. */
  startPursuit(
    corridor: string,
    options?: { difficulty?: string; steady?: boolean; assist?: boolean },
  ): void;
  /** M17 mounted pursuit: riders, Road Riders, equipment and the Response Record. */
  pursuit(): DebugPursuit | null;
  /** M17: moves every rider forward to corridor x (pixels), keeping their lanes. */
  rideTo(x: number): void;
  /** M17: sets a rider's Stability (0 = critical next frame is the warned state). */
  setStability(slot: number, value: number): void;
  /** M18: starts a greenhouse room (room id) at a difficulty. */
  startGreenhouse(room: string, difficulty?: string): void;
  /** M18 greenhouse room: the Preservation Ledger, containers, grenade drill and record. */
  greenhouse(): DebugGreenhouse | null;
  /** M18: damages a Ledger asset (room name, e.g. bed-west) within the asset rules. */
  damageAsset(name: string, amount: number): void;
  /** M9 stage run: beat, phase, locks, continues, workers, evidence and counters. */
  run(): DebugRun | null;
  /** M9: moves the heroes' centre to beat x (pixels), e.g. next to a worker or a lock. */
  moveHeroes(x: number, z?: number): void;
  /** M9: defeats every enemy still fighting (testing the flow, not the combat). */
  clearEnemies(): void;
  /** M9: a hero's Health (0 defeats it). */
  setHealth(slot: number, health: number): void;
  /** M7: the encounter's state (null in the Lab). */
  encounter(): DebugEncounter | null;
  /** M34b: the Medicine Road state of the room (truck, cases, holds, Ledger), or null. */
  m34(): DebugM34 | null;
  /** M34b Lab: the hold form of the Medicine Road rooms (0 hold, 1 toggle, 2 reduced). */
  setHoldForm(form: number): void;
  /** M36b: the Stage 6 district state of the room (corridors, carts, jammer, record), or null. */
  m36(): DebugM36 | null;
  /** M37b: the survey room (cases with their evidence and Tray fields, carrier jobs, holds), or null. */
  m37(): {
    cases: {
      x: number;
      z: number;
      decoy: boolean;
      reference: boolean;
      gone: boolean;
      carried: boolean;
      evidence: number;
      fields: number;
    }[];
    jobs: { phase: number; target: number }[];
    hold: number[];
    log: { kind: number; frame: number };
  } | null;
  /** M38c: the Road Between record, the travellers and the racket's jobs, or null. */
  m38(): {
    truck: number;
    crates: { state: number; condition: number }[];
    travellers: ({ x: number; z: number; mode: number } | null)[];
    stumbled: number;
    custody: number;
    disarm: number;
    captured: boolean;
    delivered: boolean;
    jobs: { kind: number; working: boolean }[];
    carried: number;
  } | null;
  /** Playtest M39b: the foreground layer's alpha last drawn (below 1 while it covers a hero). */
  fgAlpha(): number;
  /** Playtest M40b: how many foreground layers were drawn last frame (none in Stage 7 and 8). */
  fgLayers(): number;
  /** M41b: the running Defeat operation (act, phase, units left, captain, result), or null. */
  ops(): {
    act: number;
    phase: number;
    remaining: number;
    captain: number;
    captainDown: boolean;
    result: number;
    guide: number | null;
  } | null;
  /** M41b: ends the operation's current wave (the Lab's "End this wave"). */
  opsEndAct(): void;
  /** M41c: the running Safeguard operation (target, band, extraction share, phase), or null. */
  guard(): {
    target: string;
    person: boolean;
    band: number;
    worst: number;
    progress: number;
    phase: number;
    act: number;
    channels: number;
    stabilized: boolean;
    offered: boolean;
    transfer: boolean;
    failed: boolean;
    result: number;
  } | null;
  /** M41c: finishes the extraction (phase 2) and moves the target one band down. */
  opsExtraction(): void;
  opsBand(): void;
  /** Playtest M40d: the Stages 1 to 6 next-step guide (its step, count, place and line), or null. */
  guide(): { step: number; left: number; x: number | null; text: string } | null;
  /** M39b: the Hidden Ledger record, holds, crew jobs, people and Wenshou, or null. */
  m39(): {
    ledgers: { state: number; integrity: number }[];
    groups: { state: number; actions: number }[];
    robot: { state: number; effect: number; suppressed: boolean }[];
    property: number[];
    custody: number;
    fled: number;
    hold: { kind: number; target: number; progress: number }[];
    jobs: { kind: number; working: boolean; paused: boolean }[];
    witnesses: { x: number; z: number; mode: number; route: number }[];
    wenshou: { x: number; z: number; mode: number } | null;
    tomas: { x: number; step: number } | null;
    delayUntil: number;
    restores: number;
    log: { kind: number; frame: number };
    frame: number;
    /** M39c: reserves, Forum security, lifts, carts, barriers and the Strategy Index. */
    c: {
      reserves: number[];
      ordered: boolean;
      guards: number[];
      lifts: { mode: number; paused: boolean }[];
      carts: { x: number; route: number; held: boolean; paused: boolean }[];
      barriers: boolean[];
      index: { progress: number; manual: boolean; done: boolean } | null;
    } | null;
    /** M39d: the key nodes, the reveal and Silas's fight. */
    d: {
      nodes: { progress: number; done: boolean }[];
      incidents: number;
      revealAt: number;
      phase: number;
      purge: number;
      purgeSteps: number;
      lanes: number;
      suppress: number;
      captured: boolean;
      isolated: boolean;
      /** Silas's place (null before he enters or once he has left). */
      at: { x: number; z: number } | null;
      statement: { step: number; line: number } | null;
    } | null;
  } | null;
  /** M40b: the Intervention record, the doors, holds, Compact jobs, people, Wenshou and the care wing. */
  m40(): {
    cohorts: { state: number; done: number }[];
    robot: { state: number; effect: number; suppressed: boolean }[];
    branch: { step: number; skipped: boolean };
    property: number[];
    custody: number;
    fled: number;
    ordered: boolean;
    exits: boolean[];
    security: number[];
    hold: { kind: number; target: number; progress: number }[];
    jobs: { kind: number; target: number; working: boolean; paused: boolean }[];
    people: {
      x: number;
      z: number;
      mode: number;
      route: number;
      partitions: boolean[];
      indicators: boolean[];
    }[];
    wenshou: { x: number; z: number; mode: number } | null;
    care: { open: boolean; zones: boolean[]; mode: number } | null;
    log: { kind: number; frame: number };
    frame: number;
    /** M40c: the archive tokens, the floor's records, spine, vault and Damon (null in M40b rooms). */
    tokens: boolean[];
    repeats: number;
    custodyEntries: boolean[];
    sealed: boolean;
    captured: boolean[];
    accounts: { step: number; skipped: boolean };
    c: {
      recoveries: number;
      archive: { secured: boolean[]; hit: boolean[]; transferred: boolean } | null;
      spine: {
        isolated: boolean[];
        hit: boolean[];
        path: boolean;
        preserved: boolean;
        indexHit: boolean;
      } | null;
      vault: { keys: boolean[]; index: boolean; folios: boolean[] } | null;
      damon: {
        x: number;
        z: number;
        mode: number;
        act: number;
        done: boolean[];
        secured: boolean[];
      } | null;
    } | null;
    /** M40d: the reserves, the platforms' phases, the links, the route and the Hub escort. */
    d: {
      reserves: number;
      platforms: number[] | null;
      links: number[];
      route: { boxes: boolean[]; override: boolean; credentials: boolean; arrived: boolean } | null;
      escort: { mode: number; guard: number; ammo: number } | null;
    } | null;
    /** M40e: Rhea's record facts and the command floor, withdrawal, Han and her fight. */
    answers: boolean[];
    wearables: boolean[];
    batonRemoved: boolean;
    disarmed: boolean;
    e: {
      command: { controls: boolean[]; exits: boolean[]; secured: boolean } | null;
      transport: boolean[] | null;
      cleared: boolean;
      han: {
        x: number;
        z: number;
        mode: number;
        act: number;
        done: boolean[];
        secured: boolean[];
      } | null;
      rhea: { pieces: boolean[]; disconnected: boolean; suppress: number; captured: boolean };
    } | null;
  } | null;
  /** M39d: deals Health damage to Silas, breaking his projection shield first if asked. */
  silasDamage(amount: number, breakShield?: boolean): void;
  /** M40e: deals Health damage to Rhea, breaking all her wearables first if asked. */
  rheaDamage(amount: number, breakGear?: boolean): void;
  /**
   * M36d: Brandt's fight (null outside his rooms): his record, the reveal hold, the CP7
   * restarts, and the Lab's chain and restore buttons.
   */
  brandt(): {
    phase: number;
    health: number;
    resolve: number;
    item: number;
    chain: number;
    extract: number;
    line: number;
    reveal: number;
    recovered: number;
    grenade: number;
    labArmed: boolean;
    revealHold: boolean;
    restarts: number;
    custody: number;
  } | null;
  /** M36d: sets his Resolve (a share of the phase maximum, 0-100) for a quick test. */
  brandtResolve(percent: number): void;
  /** M36e: plays *The Line Is Cut* now, holding the clock (the browser test of its keys). */
  revealNow(): void;
  /** M36d: deals Health damage to him (tests reach a later phase or the capture). */
  brandtDamage(amount: number): void;
  /** M36b Lab: the solar yard's pressure toggle (true: no jammer; on the next room start). */
  setYardDenied(denied: boolean): void;
  /** M36c: the courier pursuit's state (null outside it): courier, gates earned, escorts. */
  /** M39c: the cleanup convoy corridor (null on any other ride). */
  s7ride(): {
    courier: number;
    x: number;
    gates: number[];
    control: number[];
    setup: string;
    /** M40d: the Hub ride's escort and barrier result (null on the Stage 7 ride). */
    hub: { escort: string; barrier: boolean } | null;
  } | null;
  s6ride(): {
    courier: number;
    pressure: number;
    gates: number[];
    escorts: number[];
    denied: boolean;
  } | null;
  /** M34c Lab: Luo's run on the road, then the clinic yard with his carried record. */
  startRoadmaster(difficulty?: string): void;
  /** M34b Lab: rides the two bike sections back to back (the bike record carries over). */
  startBikeSections(difficulty?: string): void;
  /** M25: the objective state and the room's live grade (null without objectives). */
  objectives(): DebugObjectives | null;
  /** M25 Lab: take or restore the test room's checkpoint copy. */
  m25Action(kind: 'checkpoint' | 'restore'): void;
  /** M8: co-op state (invitation, last event, telemetry). */
  coop(): DebugCoop;
  /** M8: holds the first enemy in Hitstun with its combo open (a Stagger target). */
  staggerDummy(frames: number): void;
  /** M8 Auto Quality: setting and the level being drawn. */
  quality(): { setting: string; level: string };
  /** Forces a quality setting ('auto', 'high' … 'minimal'). */
  setQuality(setting: 'auto' | 'high' | 'medium' | 'low' | 'minimal'): void;
  focusPaused(): boolean;
  /** M8: e2e builds start with the focus pause off (headless focus noise); this sets it. */
  pauseOnFocusLoss(on: boolean): void;
}

/** M36b: the Stage 6 district systems as the debug hook reports them. */
export interface DebugM36 {
  corridors: { phase: number; x: number }[];
  people: number[];
  carts: { pusher: number; braked: boolean; door: boolean; damaged: boolean }[];
  jammer: boolean;
  team: boolean;
  result: number;
  shots: number;
  completed: number[][];
  cargo: {
    state: number;
    position: boolean;
    breached: boolean;
    cause: number;
    interruptions: number;
  }[];
  log: { kind: number; frame: number };
  /** M36c: the crew room's state (null outside a crew room). */
  crew: {
    reserves: number;
    jobs: number[];
    loads: { carrier: boolean }[];
    truck: number;
    recovered: boolean;
    clamped: boolean;
    bots: number[];
    robots: number;
    stations: number[];
    lead: boolean;
    placed: boolean;
  } | null;
}

export interface DebugM34 {
  truck: { x: number; z: number; state: number; anchor: number } | null;
  bai: number | null;
  vehicle: number;
  cases: { custody: number; seal: number; racked: boolean; carrier: number }[];
  targets: { kind: number; progress: number; state: number }[];
  lights: boolean;
  parcel: number;
  bikes: { available: boolean; stability: number }[];
  form: number;
  fang: number | null;
  log: { kind: number; frame: number };
}

export interface DebugCoop {
  invite: { from: number; target: number; until: number } | null;
  log: { kind: number; frame: number; actor: number; target: number; detail: number };
  handoffs: number;
  finishers: number;
  assists: number;
  rescues: number;
  bundles: number;
  reciprocal: number;
}

export interface DebugObjectives {
  units: { phase: number; count: number; locked: boolean; condition: number }[];
  cases: { state: number; outcome: string }[];
  channels: { phase: number; progress: number; stops: number; paused: boolean }[];
  grade: { points: number; overall: string; capped: string | null } | null;
}

export interface DebugEncounter {
  arena: string;
  difficulty: string;
  wave: number;
  result: number;
  viewMin: number;
  enemies: { id: number; kit: string; state: number; health: number; threat: number }[];
  boss: {
    phase: number;
    resolve: number;
    stagger: number;
    pending: boolean;
    /** M19: 1 surrender, 2 forced capture; the intercept's outcome; supports summoned. */
    capture: number;
    intercept: number;
    summoned: boolean;
    gunLost: number;
  } | null;
  threat: number;
  budget: number;
}

export interface DebugGreenhouse {
  room: string;
  grade: string;
  score: number;
  assets: {
    name: string;
    kind: string;
    x: number;
    z: number;
    condition: number;
    max: number;
    state: number;
  }[];
  containers: { kind: string; x: number; z: number; opened: boolean }[];
  grenadePhase: number;
  record: Record<string, number>;
}

export interface DebugPursuit {
  corridor: string;
  phase: number;
  checkpoint: number;
  camX: number;
  riders: {
    slot: number;
    hero: string;
    state: number;
    x: number;
    z: number;
    speed: number;
    stability: number;
    critical: boolean;
    health: number;
  }[];
  enemies: {
    id: number;
    state: number;
    x: number;
    z: number;
    stability: number;
    target: number;
    /** M19: Marek's own bike. */
    boss: boolean;
  }[];
  /** M19 intercept: 0 none, 1 broken, 2 dismounted, 3 riding. */
  marek: number;
  equipment: number[];
  record: Record<string, number>;
  grades: { id: string; score: number; grade: string }[];
  mastery: boolean;
  cheatAssisted: boolean;
}

interface DebugRun {
  beat: number;
  beatId: string;
  phase: number;
  locksDone: number;
  /** M20: each beat's branch outcome (0 skipped, 1 completed, 2 failed). */
  branches: number[];
  /** M20: Marek's capture record (route 1 resolve, 2 forced), or null. */
  capture: { route: number; intercept: number } | null;
  /** M20: the intercept's outcome carried into the boss room. */
  intercept: number;
  locks: number;
  continues: number;
  continuesUsed: number;
  checkpointBeat: number;
  workers: { x: number; z: number; state: number }[];
  clue: number;
  evidence: number;
  evidenceAt: { x: number; z: number } | null;
  clueAt: { x: number; z: number } | null;
  stats: Record<string, number>;
  width: number;
  bounds: { minX: number; maxX: number };
}

declare global {
  /** The game version from the root package.json (vite.config.ts `define`). */
  const __FFP_VERSION__: string;
  interface Window {
    __ffp?: FfpDebugHook;
  }
}
