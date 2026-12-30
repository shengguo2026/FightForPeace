import { labAmbience, labListen, tickMusic } from './media/director';
import { activeCinematic } from './media/Cinematic';
import { audio } from './media/audio';
import * as Phaser from 'phaser';
import { render, h } from 'preact';
import {
  DEFAULT_KEYBOARD_P1,
  QualityGovernor,
  missionPackage,
  rebind,
  titleScreenFor,
  type AcademyPhase,
} from '@ffp/platform';
import {
  CORRIDORS,
  Cheat,
  OPS_PACKAGES,
  ROOMS,
  HEROES,
  STAGES,
  equip,
  heroOf,
  opsGenerate,
  opsLabBand,
  opsLabEndAct,
  opsLabExtraction,
  opsSignature,
  stageResults,
} from '@ffp/sim';
import { GameSession, MAX_STEPS_PER_FRAME } from './game';
import { capabilities, perf } from './system/probe';
import { EQUIP_TEXT } from './text/en';
import { StageScene, VIEW_HEIGHT, VIEW_WIDTH } from './scenes/StageScene';
import { LabOverlay, type LabActions } from './ui/LabOverlay';
import { mrLabHooks } from './ui/MedicineRoadLab';
import { playReveal, s6LabHooks } from './ui/Stage6Lab';
import { playStage8Review, playStage8StageReview, s8StageHooks } from './ui/Stage8Lab';
import { voiceOf } from './shell/screens/PlayFlow';
import { PauseOverlay } from './ui/PauseOverlay';
import { ResultsOverlay, StageHud, VersionTag } from './ui/StageOverlay';
import { createLabState } from './ui/labState';
import { LoadingScreen } from './ui/LoadingScreen';
import { hubLabPreset } from './shell/hubLab';
import {
  heldKeys,
  refreshDefense,
  refreshGrab,
  refreshWeapons,
  refreshPlayers,
  refreshRecipes,
  refreshTarget,
  refreshArena,
  refreshCoop,
  refreshStage,
} from './ui/views';
import { captureNextKey, installKeyboard, readPads } from './input/browserInput';
import { installDebugHook } from './debug';
import { Shell, applyUiScale } from './shell/shell';
import { ShellRoot, menuPaused } from './shell/ShellRoot';
import { refreshHud } from './shell/screens/Hud';
import { OpsHud, refreshOps } from './ui/OperationsHud';
import { injectShellStyles } from './shell/ui';
import { PadNav, dispatchNav, keyNav } from './shell/nav';
import { locale, setLocale } from './text/i18n';
import { effect } from '@preact/signals';

/** Starts the game (main.ts calls it once the capability gates have passed). */
export function startGame(): void {
  const devBuild = import.meta.env.DEV || import.meta.env.MODE === 'e2e';
  // M4: the Lab is the playable build, so it is visible everywhere and Dummy 1 attacks with
  // the Straight Jab. Automated tests start with still dummies and arm them when needed.
  const lab = createLabState(true);
  if (import.meta.env.MODE === 'e2e') lab.trainer.value = { ...lab.trainer.value, attackers: 0 };
  const session = new GameSession(1, lab.trainer.value);
  // M34b: the Lab's Medicine Road panel (hold form, Two Bike Sections).
  mrLabHooks.setHoldForm = (form) => void (session.labHoldForm = form);
  // M36b: the Lab's solar-yard pressure toggle (the jammer stands unless the yard was denied).
  s6LabHooks.setYardDenied = (denied) => void (session.labYardDenied = denied);
  // M36d: Brandt's fight (the chain button, CP7, the reveal hold and its stills).
  s6LabHooks.armChain = () => void session.armChain();
  s6LabHooks.restoreMarshal = () => session.restoreMarshal();
  s6LabHooks.endReveal = () => session.endReveal();
  s6LabHooks.brandt = () => {
    const r = session.inMarshal() ? session.world.encounter?.boss?.brandt : undefined;
    return r
      ? {
          chain: r.chain,
          extract: r.extract,
          labArmed: r.labArmed,
          restarts: session.marshalRestarts,
        }
      : null;
  };
  session.onReveal = playReveal;
  // M40c: the Archive and Leader Custody Reviews at their rooms' boundaries (Lab Stage 8 panel).
  session.onPeaceReview = playStage8Review;
  // M40f: the stage's review transitions over the held game (Wi-Fi: the recap, never a hold).
  session.onStageReview = playStage8StageReview;
  s8StageHooks.endReview = () => session.endReveal();
  s6LabHooks.voice = () => (useShell && shell.live ? voiceOf(shell) : undefined);
  mrLabHooks.startBikes = () => {
    session.startBikeSections(lab.arenaPick.value.difficulty);
    lab.defenseOpen.value = false;
  };
  mrLabHooks.startRoadmaster = () => {
    session.startRoadmaster(lab.arenaPick.value.difficulty);
    lab.defenseOpen.value = false;
  };
  // Browsers driven by automated tests send focus events of their own; the M8 focus test
  // turns the focus pause back on. Players' browsers never set navigator.webdriver.
  if (devBuild && navigator.webdriver) session.devices.pauseOnFocusLoss = false;
  // M8 Fixed Simulation with Independent Adaptive Presentation: only drawing adapts.
  const quality = new QualityGovernor();

  // M35a: the yard lesson Master Liang teaches (set once the shell exists).
  let yardLesson: (() => { phase: AcademyPhase; since: number } | null) | null = null;
  const stage = new StageScene({
    getSnapshot: () => session.snapshot(),
    yardLesson: () => yardLesson?.() ?? null,
    showCollision: () => lab.showCollision.value,
    showLabels: () => lab.visible.value,
    quality: () => quality.level,
    // The simulation starts once the core art has loaded; heroes and enemies load as drawn.
    onReady: () => requestAnimationFrame(tick),
    generation: () => session.worldGeneration,
  });
  new Phaser.Game({
    // M14: Canvas 2D where the browser has no WebGL (capability gates, spec §2).
    type: capabilities.renderer === 'canvas' ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game',
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: '#000000',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    // Keyboard and gamepad input are read by @ffp/platform, not by Phaser.
    input: { keyboard: false, gamepad: false },
    banner: false,
    scene: stage,
  });

  // M41b/M41c: the Lab's operations (a fresh seed each time, every package, the Lab's heroes).
  const labOperation = (objective: 'defeat' | 'safeguard', players: number) => {
    const difficulty = lab.arenaPick.value.difficulty;
    const m = opsGenerate({
      seed: Math.floor(Math.random() * 2 ** 32),
      objective,
      difficulty,
      players,
      pool: opsSignature(OPS_PACKAGES),
    });
    if (!m) return;
    const own = [0, 1].map((slot) => HEROES[heroOf(session.world, slot)?.hero ?? -1]?.id);
    const heroes = [own[0] ?? 'mountain', own[1] ?? 'river'].slice(0, players);
    if (heroes[1] === heroes[0]) heroes[1] = heroes[0] === 'river' ? 'mountain' : 'river';
    session.startArena(m.arena, difficulty, 0, {
      heroes: heroes.slice(0, players),
      operation: m,
    });
    lab.defenseOpen.value = false;
  };
  const actions: LabActions = {
    setFacing: (slot, mode) => session.setFacingMode(slot, mode),
    setPromptStyle: (style) => (lab.promptStyle.value = style),
    setLayout: (layout) => {
      lab.layout.value = layout;
      session.labels.setPickedLayout(layout);
    },
    setP2Preset: (preset) => {
      lab.p2Preset.value = preset;
      session.setKeyboardP2Preset(preset);
    },
    rebindAttack: () => {
      lab.rebinding.value = true;
      captureNextKey((code) => {
        lab.rebinding.value = false;
        const kb = session.devices.keyboardP1;
        kb.setBindings(rebind(kb.bindings, 'Attack', [code]));
      });
    },
    resetBindings: () => session.devices.keyboardP1.setBindings(DEFAULT_KEYBOARD_P1),
    setDummiesChase: (on) => {
      lab.dummiesChase.value = on;
      session.world.dummiesChase = on;
    },
    setShowCollision: (on) => (lab.showCollision.value = on),
    setHero: (slot, heroId) => session.setHero(slot, heroId),
    setInfiniteMeter: (on) => {
      lab.infiniteMeter.value = on;
      session.world.infiniteMeter = on;
    },
    setCounterHit: (on) => {
      lab.counterHit.value = on;
      session.world.dummy.counterHit = on;
    },
    setRefill: (on) => {
      lab.refill.value = on;
      session.world.dummy.refill = on;
    },
    dummyToWall: () => session.dummyToWall(),
    setInfiniteDefense: (on) => {
      lab.infiniteDefense.value = on;
      session.world.infiniteDefense = on;
    },
    setTrainer: (settings) => {
      lab.trainer.value = { ...lab.trainer.value, ...settings };
      session.setTrainer(lab.trainer.value);
    },
    equip: (slot, kind, dir, action) => {
      const result = equip(session.world, slot, kind, dir, action);
      lab.equipNote.value = EQUIP_TEXT[result] ?? '';
      refreshGrab(session, lab);
    },
    armDummy: (weapon) => {
      lab.trainer.value = { ...lab.trainer.value, arm: weapon };
      session.armDummy(weapon);
    },
    resetArmory: () => session.resetArmory(),
    resetEnvironment: () => session.resetEnvironment(),
    m24Action: (kind) => session.m24Action(kind),
    m25Action: (kind) => session.m25Action(kind),
    dummyToPillar: () => session.dummyToPillar(),
    startArena: (arena) => {
      const ride = lab.pursuitPick.value;
      const steady = ride.steady ? Cheat.STEADYRIDE : 0;
      session.startArena(arena, lab.arenaPick.value.difficulty, lab.arenaPick.value.beat, {
        steeringAssist: ride.assist,
        ...(steady && arena && CORRIDORS.some((c) => c.id === arena)
          ? { cheats: { hero: [steady, steady], session: 0 } }
          : {}),
      });
      // Arena play needs the screen: the Defense panel closes (F8 opens it again).
      if (arena) lab.defenseOpen.value = false;
    },
    // M41b: the Operations panel's Defeat operation (a fresh seed each time, every package; M41c:
    // Safeguard too).
    opsDefeat: (players) => labOperation('defeat', players),
    opsSafeguard: (players) => labOperation('safeguard', players),
    opsExtraction: () => opsLabExtraction(session.world),
    opsBand: () => opsLabBand(session.world),
    opsEndAct: () => opsLabEndAct(session.world),
    pickArena: (pick) => (lab.arenaPick.value = { ...lab.arenaPick.value, ...pick }),
    pickPursuit: (pick) => (lab.pursuitPick.value = { ...lab.pursuitPick.value, ...pick }),
    setQuality: (setting) => quality.set(setting),
    practise: (slot, recipeId) => {
      const hero = heroOf(session.world, slot);
      const recipe = hero ? HEROES[hero.hero]?.recipes.find((r) => r.id === recipeId) : undefined;
      if (recipe) lab.counterHit.value = session.practise(slot, recipe);
    },
  };

  // M10: the game shell (first launch, the village, the play flow, settings and saves).
  // Automated tests of earlier milestones open the Lab directly, as do `?lab` and
  // `?stage=`; `?shell` always opens the shell.
  const params = new URLSearchParams(location.search);
  const stageParam = params.get('stage');
  const useShell =
    params.has('shell') ||
    params.has('hublab') ||
    !(
      (devBuild && navigator.webdriver) ||
      params.has('lab') ||
      stageParam ||
      params.has('pursuit') ||
      params.has('greenhouse')
    );
  const shell = new Shell(session, lab, __FFP_VERSION__);
  yardLesson = () => {
    const v = shell.academy.lesson.value;
    return v && v.yard && shell.screen.value === 'lesson'
      ? { phase: v.phase, since: v.since }
      : null;
  };
  let labAudio = false;
  // M14: key names (Space, Ctrl, Enter…) follow the interface language.
  effect(() => session.labels.setKeyNames(locale.value));
  shell.onQuality = (setting) => quality.set(setting);
  injectShellStyles();
  if (useShell) {
    session.held = true;
    lab.visible.value = false;
  } else shell.go('lab');

  const root = document.getElementById('lab')!;
  render(
    h(
      'div',
      null,
      h(StageHud, { state: lab }),
      h(OpsHud, null),
      h(LabOverlay, { state: lab, actions }),
      h(PauseOverlay, { state: lab, menu: () => useShell }),
      h(ResultsOverlay, {
        state: lab,
        village: () => useShell && shell.fromShell.value,
        continuedFrom: () => shell.continued.value?.beat ?? null,
        settlement: () => (useShell ? shell.settlement.value : []),
        completion: () => (useShell ? shell.completionLines() : []),
        again: () => !shell.net.active,
        hidden: () => useShell && shell.ending.value !== null,
        // M22: Stage 2's Community Recovery and Justice chapters after the epilogue cards.
        chapters: () => useShell && shell.chapters.value !== null,
        onEpilogueDone: () => {
          // The chapters state stays set until the next run, so the cards stay filtered.
          const c = shell.chapters.value;
          if (c) shell.ending.value = { ...c };
        },
        onAgain: () => {
          if (useShell && shell.fromShell.value) shell.startStage();
          else actions.startArena(lab.arenaPick.value.arena);
        },
        onLab: () => {
          if (useShell && shell.fromShell.value) shell.returnToVillage();
          else actions.startArena(null);
        },
      }),
      useShell ? h(ShellRoot, { shell, state: lab }) : null,
      // The loading screen over every mode's start (not over the developer Lab).
      h(LoadingScreen, { visible: () => shell.live && shell.screen.value !== 'lab' }),
      h(VersionTag, { version: __FFP_VERSION__ }),
    ),
    root,
  );

  // M9: `?stage=stage1` (optionally `&difficulty=easy&beat=3`) opens the stage journey at once.
  const stageId = stageParam && /^\d+$/.test(stageParam) ? `stage${stageParam}` : stageParam;
  if (stageId && STAGES.some((s) => s.id === stageId)) {
    const id = stageId;
    const beat = Math.max(0, Number(params.get('beat') ?? '1') - 1) || 0;
    lab.arenaPick.value = {
      arena: id,
      difficulty: params.get('difficulty') ?? lab.arenaPick.value.difficulty,
      beat,
    };
    actions.startArena(id);
    lab.visible.value = false;
    shell.go('game');
  }

  // M17: `?pursuit=perimeter-pursuit` (optionally `&difficulty=hard`) opens the mounted
  // pursuit in the Lab at once (F1 shows the arena panel).
  const pursuitParam = params.get('pursuit');
  if (pursuitParam && CORRIDORS.some((c) => c.id === pursuitParam)) {
    lab.arenaPick.value = {
      arena: pursuitParam,
      difficulty: params.get('difficulty') ?? lab.arenaPick.value.difficulty,
      beat: 0,
    };
    actions.startArena(pursuitParam);
    lab.visible.value = false;
  }

  // M18: `?greenhouse=greenhouse-test-room` (optionally `&difficulty=hard`) opens the
  // greenhouse test room in the Lab at once (F1 shows the arena panel and the Ledger).
  const roomParam = params.get('greenhouse');
  if (roomParam && ROOMS.some((r) => r.id === roomParam)) {
    lab.arenaPick.value = {
      arena: roomParam,
      difficulty: params.get('difficulty') ?? lab.arenaPick.value.difficulty,
      beat: 0,
    };
    actions.startArena(roomParam);
    // M19: `&intercept=1` (broken) or `&intercept=2` (forced dismount) opens Marek's room
    // as if the mounted intercept had just ended that way.
    const intercept = Number(params.get('intercept') ?? 0);
    if (intercept === 1 || intercept === 2)
      session.startArena(roomParam, lab.arenaPick.value.difficulty, 0, { intercept });
    lab.visible.value = false;
  }

  /** The shell wants menu input: a menu screen, or the pause menu or results over play. */
  const shellInput = () =>
    useShell &&
    (!shell.live ||
      menuPaused(lab) ||
      lab.results.value !== null ||
      shell.net.menuOpen ||
      // Guo 2026-12-23 (M36e): *The Line Is Cut* takes the keys (next, pause, skip) while it
      // holds the fight; before, they went to the held game and nothing answered.
      session.revealHold);
  const padNav = new PadNav();
  const TYPING_KEYS = new Set(['Escape', 'Enter', 'NumpadEnter', 'ArrowUp', 'ArrowDown', 'Tab']);

  installKeyboard(
    session,
    (code) => {
      // The Lab's function keys work only in the Lab (and in the earlier milestones' tests).
      if (useShell && shell.screen.value !== 'lab') return;
      if (code === 'F1') lab.visible.value = !lab.visible.value;
      if (code === 'F2') lab.settingsOpen.value = !lab.settingsOpen.value;
      if (code === 'F3') actions.setShowCollision(!lab.showCollision.value);
      if (code === 'F4') actions.setDummiesChase(!lab.dummiesChase.value);
      if (code === 'F5') lab.moveListOpen.value = !lab.moveListOpen.value;
      if (code === 'F6') lab.slowMotion.value = !lab.slowMotion.value;
      if (code === 'F7') lab.recipesOpen.value = !lab.recipesOpen.value;
      if (code === 'F8') lab.defenseOpen.value = !lab.defenseOpen.value;
      if (code === 'F9') lab.grabOpen.value = !lab.grabOpen.value;
      if (code === 'F10') lab.weaponOpen.value = !lab.weaponOpen.value;
      // M7 arena mode: Home restarts the picked arena, End goes back to the Lab.
      if (code === 'Home') actions.startArena(lab.arenaPick.value.arena);
      if (code === 'End') actions.startArena(null);
    },
    (e) => {
      if (!shellInput()) return false;
      const target = e.target as HTMLElement | null;
      // Text fields keep their keys (names); only leaving them navigates.
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') &&
        !TYPING_KEYS.has(e.code)
      )
        return true;
      if (e.code === 'Tab') return false;
      e.preventDefault();
      if (e.type !== 'keydown' || e.repeat) return true;
      const p2 = session.devices.keyboardP2.bindings;
      const ev = keyNav(e.code, session.devices.keyboardP1.bindings, p2);
      if (ev) dispatchNav(ev);
      return true;
    },
  );

  // M13: browsers allow audio only after a user gesture.
  for (const type of ['pointerdown', 'keydown'] as const)
    window.addEventListener(type, () => audio.unlock(), { capture: true });
  window.addEventListener('gamepadconnected', () => audio.unlock());

  if (useShell) {
    const d = new URLSearchParams(location.search);
    if (d.has('lang')) setLocale(d.get('lang') as 'en');
    // M26: `?hublab=<preset>` opens the Mission Hub on a temporary Lab profile.
    const booted = d.has('hublab') ? shell.bootHubLab(hubLabPreset(d.get('hublab'))) : shell.boot();
    void booted.then(() => applyUiScale(shell.device.value?.uiScale ?? 100));
    window.addEventListener('beforeunload', () => void shell.flushSave());
  }

  if (devBuild) installDebugHook(session, lab, quality, shell);

  let last: number | undefined;
  let fpsFrames = 0;
  let fpsSince = 0;

  function tick(now: number): void {
    const elapsed = last === undefined ? 0 : now - last;
    last = now;
    const pads = readPads();
    if (shellInput()) {
      for (const ev of padNav.poll(pads)) dispatchNav(ev);
    } else padNav.reset(pads);
    session.devices.pollPads(pads);
    // Slow motion is render-side only: the simulation still steps 1/60 s at a time.
    const before = performance.now();
    // A fighter's sprite sheets are still loading (artLoader.ts): hold the simulation for
    // those frames so nobody acts as a greybox or before it can be seen. Not online: the
    // other computer keeps time, so holding one side would only cost resyncs.
    const artHold = stage.artPending && !shell.net.active;
    const step = artHold ? 0 : lab.slowMotion.value ? elapsed / 4 : elapsed;
    const report = session.advance(step);
    // M14 performance probe: only while the simulation runs (not in menus or paused).
    if (!report.paused && !session.held && !artHold && !lab.slowMotion.value)
      perf.frame(
        elapsed,
        report.inputs.length,
        performance.now() - before,
        elapsed > (MAX_STEPS_PER_FRAME * 1000) / 60 + 1,
      );

    lab.frame.value = report.frame;
    lab.hash.value = report.hash.toString(16).padStart(8, '0');
    lab.paused.value = report.paused;
    lab.focusPaused.value = session.devices.focusPaused;
    quality.sample(report.paused ? 0 : elapsed);
    const q = lab.quality.value;
    const ms = Math.round(quality.average * 10) / 10;
    if (q.setting !== quality.setting || q.level !== quality.level || Math.abs(q.ms - ms) >= 0.5)
      lab.quality.value = { setting: quality.setting, level: quality.level, ms };
    const waiting = session.devices.waitingSlots();
    if (waiting.join() !== lab.waiting.value.join()) lab.waiting.value = waiting;
    // Reading the label version here makes layout changes re-render the prompts.
    void session.labels.version;
    refreshPlayers(session, lab, report.inputs);
    refreshTarget(session, lab);
    refreshRecipes(session, lab);
    refreshDefense(session, lab);
    refreshGrab(session, lab);
    refreshWeapons(session, lab);
    refreshArena(session, lab);
    refreshCoop(session, lab);
    refreshStage(session, lab);
    refreshOps(session);
    // M34a: the Lab opened directly runs the score only once its Medicine Road panel has
    // asked for music or a sequence (earlier Lab tests keep a silent mix).
    if (!useShell && (labListen.value || labAmbience.value || activeCinematic.value))
      labAudio = true;
    if (!useShell && labAudio)
      tickMusic(
        {
          screen: 'lab',
          settingsFrom: 'lab',
          world: session.world,
          results: false,
          ending: false,
          paused: false,
          title: titleScreenFor(shell.active.value).music,
        },
        now,
      );
    if (useShell)
      tickMusic(
        {
          screen: shell.screen.value,
          settingsFrom: shell.settingsFrom.value,
          world: session.world,
          results: lab.results.value !== null,
          ending: shell.ending.value !== null,
          paused: menuPaused(lab),
          title: titleScreenFor(shell.active.value).music,
          // M34a: a package with no stage file (Medicine Road) is named by its id.
          menuStage: menuStageOf(
            shell.screen.value === 'mission'
              ? missionPackage(shell.missionFocus.value)
              : shell.stageMission(),
          ),
          lessonPhase: shell.academy.lesson.value?.phase ?? null,
          storyStage: shell.missionPick.value ? null : shell.stagePick.value.stage,
        },
        now,
      );
    if (useShell && shell.screen.value === 'game') {
      refreshHud(session);
      shell.watchRun(lab.results.value ? stageResults(session.world) : null);
      if (shell.missionActive) shell.watchMission();
      if (shell.opsActive) shell.watchOperation();
    }
    const held = heldKeys(session);
    if (held.join(' ') !== lab.heldKeys.value.join(' ')) lab.heldKeys.value = held;

    fpsFrames += 1;
    if (now - fpsSince >= 500) {
      lab.fps.value = Math.round((fpsFrames * 1000) / (now - fpsSince));
      fpsFrames = 0;
      fpsSince = now;
    }
    requestAnimationFrame(tick);
  }
}

/** M33c/M34a: the stage file the menus are about, or a stage-less package's id. */
function menuStageOf(m: { id: string; stage?: string | null } | null | undefined): string | null {
  return m ? (m.stage ?? m.id) : null;
}
