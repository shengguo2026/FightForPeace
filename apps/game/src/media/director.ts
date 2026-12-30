import { signal } from '@preact/signals';
import {
  GARRAN_CUE,
  JACKAL_CUE,
  STAGE1_BEAT_MUSIC,
  STAGE2_AMBIENCE,
  STAGE2_BEAT_MUSIC,
  STAGE2_ROOM_AREA,
  STAGE3_AMBIENCE,
  STAGE3_BEAT_MUSIC,
  STAGE3_ROOM_AREA,
  MARA_CUE,
  STORM_AMBIENCE,
  STORM_BEAT_MUSIC,
  STORM_ROOM_AREA,
  KAEL_CUE,
  STAGE4_AMBIENCE,
  STAGE4_BEAT_MUSIC,
  STAGE4_RIVAL_MUSIC,
  STAGE4_ROOM_AREA,
  ROVAN_CUE,
  ROVAN_PHASE_STATES,
  STAGE5_AMBIENCE,
  STAGE5_BEAT_MUSIC,
  STAGE5_ROOM_AREA,
  CASSIAN_CUE,
  LUO_CUE,
  LUO_PHASE_STATES,
  MEDICINE_ROAD_BEAT_MUSIC,
  MEDICINE_ROAD_ROOM_AREA,
  medicineRoadAmbience,
  STAGE6_ROOM_AREA,
  stage6Ambience,
  stage6BeatMusic,
  VS_ROOM_AREA,
  vanishingSurveyAmbience,
  vanishingSurveyBeatMusic,
  ROAD_BETWEEN_AMBIENCE,
  STAGE7_AMBIENCE,
  STAGE7_BEAT_LINK,
  STAGE8_AMBIENCE,
  STAGE8_BEAT_LINK,
  stage8BeatMusic,
  stage7BeatMusic,
  ROAD_BETWEEN_BEAT_LINK,
  roadBetweenBeatMusic,
  CASSIAN_PHASE_STATES,
  REEDWATER_BEAT_LINES,
  ACADEMY_MENU_MUSIC,
  OPS_BOARD_MUSIC,
  academyLessonMusic,
  type AcademyPhase,
} from '@ffp/platform';
import {
  ARENAS,
  AssetState,
  ChannelPhase,
  CORRIDORS,
  MoveState,
  OpsPhase,
  ROOMS,
  RunPhase,
  STAGES,
  profileOf,
  type World,
} from '@ffp/sim';
import type { Screen } from '../shell/shell';
import { activeCinematic } from './Cinematic';
import { audio } from './audio';
import { museumListen } from '../shell/screens/Museum';
import {
  MR_BRIEF,
  RW_BRIEF,
  STAGE_BRIEF_MUSIC,
  STAGE_TITLE_MUSIC,
  VS_BRIEF,
  RB_BRIEF,
} from '../shell/stageScreens';

export { STAGE_BRIEF_MUSIC };

export interface MusicContext {
  screen: Screen;
  /** The screen settings were opened from (the game's music keeps playing over them). */
  settingsFrom: Screen;
  world: World;
  results: boolean;
  ending: boolean;
  paused: boolean;
  /** The village music: the title screen of the latest completed stage (Guo, 14 Nov). */
  title: { cue: string; state: string };
  /**
   * M33c: the stage file of the mission the menus are about (the Hub case page in focus, or
   * the picked mission from its set-up to its briefing), if any.
   */
  menuStage?: string | null;
  /** M35a: the phase of the Academy lesson on screen (its Practice Rhythm state), if any. */
  lessonPhase?: AcademyPhase | null;
  /** M36a: the stage picked on the Story Mode stage select. */
  storyStage?: string | null;
}

/** M35a (plan decision 10): the Academy's menus play *The Training Yard* part 1. */
const ACADEMY_MENUS: ReadonlySet<Screen> = new Set(['academy', 'practiceSetup', 'combos']);

/** M33c: the menus of a mission, from its case page to its readiness screen. */
const MISSION_MENUS: ReadonlySet<Screen> = new Set([
  'mission',
  'lobby',
  'stage',
  'heroes',
  'briefing',
  'ready',
]);
const BRIEF_SCREENS: ReadonlySet<Screen> = new Set(['briefing', 'ready']);
/** M36a: a planned stage's briefing preview is open on the stage select (M39a: any stage). */
export const plannedPreview = signal(false);

/** M34a: the cue and state the Lab's Medicine Road panel is listening to (null: quiet). */
export const labListen = signal<{ cue: string; state: string } | null>(null);
/** M34a: the ambience bed the Lab's Medicine Road panel is listening to. */
export const labAmbience = signal<string | null>(null);

/**
 * Screens with no score of their own: the Lab and the Move Preview stay quiet. M35a: lessons
 * and Free Practice play the Academy score (plan decision 10).
 */
const QUIET: ReadonlySet<Screen> = new Set(['lab', 'preview', 'boot']);

/** M22: the Stage 2 area of the room or corridor the world is in (null: none). */
export function stage2Area(world: World): string | null {
  const room = world.greenhouse ? ROOMS[world.greenhouse.room]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = room ?? corridor;
  return id ? (STAGE2_ROOM_AREA[id] ?? null) : null;
}

/**
 * M22: Stage 2's Prosperity Under Siege. The intercept is the Gilded Jackal's mounted
 * state; in the dispatch yard Marek's armed phase, Predator Unbound, Scorched Claim and
 * the surrender are its four other states (authored stingers between them); elsewhere
 * each beat has an explore cue, a combat cue and, while a Ledger asset is Critical,
 * Protect the Living System.
 */
function stage2Music(c: MusicContext, beatId: string): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.stage2.what-we-protected', state: 'victory' };
  if (beatId === 'intercept') return { cue: JACKAL_CUE, state: 'mounted' };
  const boss = w.encounter?.boss;
  if (beatId === 'dispatch-yard' && boss) {
    const body = w.bodies.find((b) => b.id === boss.id);
    if (boss.capture > 0 || body?.state === MoveState.Surrender || run.phase === RunPhase.Complete)
      return { cue: JACKAL_CUE, state: 'surrender' };
    if (boss.scorch > 0) return { cue: JACKAL_CUE, state: 'scorched' };
    return { cue: JACKAL_CUE, state: boss.phase >= 1 ? 'unbound' : 'armed' };
  }
  const m = STAGE2_BEAT_MUSIC[beatId];
  if (!m) return null;
  const fighting = run.phase === RunPhase.Locked || w.pursuit !== null;
  if (!fighting) return m.explore;
  const danger = w.greenhouse?.assets.some((a) => a.state === AssetState.Critical) ?? false;
  return danger && m.danger ? m.danger : m.combat;
}

/** M28: the Stage 3 area of the arena or horse corridor the world is in (null: none). */
export function stage3Area(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = corridor ?? arena;
  return id ? (STAGE3_ROOM_AREA[id] ?? null) : null;
}

/**
 * M28: Stage 3's Mist and Resolve. On the terrace Garran's cue follows his phase
 * (Hookstaff Control, Clinch and Cast, Winch Pressure) and his capture; the horse corridors
 * ride Hooves above the Ravine; elsewhere each beat has an explore and a combat cue, and
 * Captives in the High Camp while a hostile action is under way against someone.
 */
function stage3Music(c: MusicContext, beatId: string): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.stage3.paths-through-the-mist', state: 'victory' };
  const boss = w.encounter?.boss;
  if (beatId === 'terrace') {
    if (!boss || boss.capture > 0 || run.phase === RunPhase.Complete)
      return boss ? { cue: GARRAN_CUE, state: 'capture' } : null;
    return { cue: GARRAN_CUE, state: ['hookstaff', 'clinch', 'winch'][boss.phase] ?? 'winch' };
  }
  const m = STAGE3_BEAT_MUSIC[beatId];
  if (!m) return null;
  const fighting = run.phase === RunPhase.Locked || w.pursuit !== null;
  if (!fighting) return m.explore;
  const danger = w.objectives?.channels.some((x) => x.phase === ChannelPhase.Working) ?? false;
  return danger && m.danger ? m.danger : m.combat;
}

/** M30: the Storm over Qinglan area of the arena the world is in (null: none). */
export function stormArea(world: World): string | null {
  const id = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  return id ? (STORM_ROOM_AREA[id] ?? null) : null;
}

/**
 * M30: Hands through the Rain. At the turnout Mara's cue follows her phase (Recovery Hook,
 * Pry-Bar Clinch, Brake Release) and her capture; elsewhere each beat has an explore and a
 * combat cue, and Guide Them Home while a hostile action is under way. The results play
 * Shelter Lights.
 */
function stormMusic(c: MusicContext, beatId: string): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.storm.shelter-lights', state: 'ending' };
  const boss = w.encounter?.boss;
  if (beatId === 'mara') {
    if (!boss || boss.capture > 0 || run.phase === RunPhase.Complete)
      return boss ? { cue: MARA_CUE, state: 'capture' } : null;
    return { cue: MARA_CUE, state: ['hook', 'clinch', 'brake'][boss.phase] ?? 'brake' };
  }
  const m = STORM_BEAT_MUSIC[beatId];
  if (!m) return null;
  if (run.phase !== RunPhase.Locked) return m.explore;
  const danger = w.objectives?.channels.some((x) => x.phase === ChannelPhase.Working) ?? false;
  return danger && m.danger ? m.danger : m.combat;
}

/** M31c: the Stage 4 area of the arena or Council-bike corridor the world is in (null: none). */
export function stage4Area(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = corridor ?? arena;
  return id ? (STAGE4_ROOM_AREA[id] ?? null) : null;
}

/** M31c: Soren or Chen Yue is in the fight (a Resolve-limited rival that has not withdrawn). */
function rivalInFight(w: World): boolean {
  return w.bodies.some(
    (b) =>
      b.team !== 'hero' &&
      b.health > 0 &&
      b.state !== MoveState.Flee &&
      profileOf(b)?.rival !== null &&
      profileOf(b)?.rival !== undefined,
  );
}

/**
 * M31c: Stage 4's Burden of Blood. At the facility gate Kael's cue follows his phase
 * (Measured Pursuit, Chain Control, Burdened Resolve) and his capture; the broken road rides
 * Wheels under Pressure's pursuit loop; while Soren or Chen Yue is in the fight, Three Who
 * Stand Together plays; elsewhere each beat has an explore and a combat cue, and the low
 * loop while a hostile action is under way. The results play A Road Chosen Freely.
 */
function stage4Music(c: MusicContext, beatId: string): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.stage4.a-road-chosen-freely', state: 'ending' };
  const boss = w.encounter?.boss;
  if (beatId === 'kael') {
    if (!boss || boss.capture > 0 || run.phase === RunPhase.Complete)
      return boss ? { cue: KAEL_CUE, state: 'capture' } : null;
    return { cue: KAEL_CUE, state: ['pursuit', 'chain', 'resolve'][boss.phase] ?? 'resolve' };
  }
  const m = STAGE4_BEAT_MUSIC[beatId];
  if (!m) return null;
  if (w.pursuit !== null) return m.combat;
  if (rivalInFight(w)) return STAGE4_RIVAL_MUSIC;
  if (run.phase !== RunPhase.Locked) return m.explore;
  const danger = w.objectives?.channels.some((x) => x.phase === ChannelPhase.Working) ?? false;
  return danger && m.danger ? m.danger : m.combat;
}

/**
 * M13: which cue and state of the Stage 1 score plays now. Menus play the title state;
 * cinematics play their own (or nothing, when the clips carry their own sound); in the
 * stage each beat has its cue, a camera lock switches to its combat state, the boss's
 * phases and surrender are the four states of Keeper of the Gate, and the results open
 * River Returned with the delivered victory stinger. M22: Stage 2 runs play its score.
 */
/** M40f: a full-screen page's own cue (Campaign Completed, the credits), over everything else. */
export const screenMusic = signal<{ cue: string; state: string } | null>(null);

/**
 * M41a: the Random Operations board's own state of *Operations Board* after Generate
 * (*Operation Assembled* or *Safeguard Assigned*); the board loop when null.
 */
const OPS_SECURED_MUSIC = { cue: 'mus.ops.secured', state: 'field-secured' } as const;
const OPS_ACT_STATES = [
  'first-contact',
  'first-contact',
  'pressure-rising',
  'breakpoint',
  'final-wave',
];

/** M41b: *Waves of Resolve* by act (plan decision 10); *Field Secured* once the last act ends. */
export function opsDefeatMusic(world: World): { cue: string; state: string } {
  const s = world.ops!;
  if (s.phase === OpsPhase.Done) return OPS_SECURED_MUSIC;
  if (s.phase === OpsPhase.Intermission || s.phase === OpsPhase.Countdown)
    return { cue: 'mus.ops.waves', state: 'intermission' };
  const act = s.phase === OpsPhase.Before ? 0 : s.act;
  return { cue: 'mus.ops.waves', state: OPS_ACT_STATES[Math.min(act, 4)]! };
}

const OPS_SAFE_MUSIC = { cue: 'mus.ops.secured', state: 'safe-transfer' } as const;

/**
 * M41c: *Until Help Arrives* by phase (plan decision 9): *Perimeter* before and through phase 1,
 * *Threats* in the first half of the extraction, *Hold the Line* in its second half, *Extraction*
 * in phase 3 (the extraction is ready) and while the responders take over; *Safe
 * Transfer* once they are gone. A lost target returns to the board loop with the result.
 */
export function opsGuardMusic(world: World): { cue: string; state: string } {
  const s = world.ops!;
  const g = s.guard!;
  if (s.phase === OpsPhase.Done) return g.failed ? OPS_BOARD_MUSIC : OPS_SAFE_MUSIC;
  if (s.phase === OpsPhase.Transfer) return { cue: 'mus.ops.help', state: 'extraction' };
  if (s.phase === OpsPhase.Before || s.act === 0)
    return { cue: 'mus.ops.help', state: 'perimeter' };
  if (s.act === 1 && g.progress * 2 < g.need) return { cue: 'mus.ops.help', state: 'threats' };
  if (s.act === 1 && g.progress < g.need) return { cue: 'mus.ops.help', state: 'hold-the-line' };
  return { cue: 'mus.ops.help', state: 'extraction' };
}

export const opsBoardMusic = signal<{ cue: string; state: string } | null>(null);

/** M32c: true while the village title loop plays with its own sound (F01). */
export const titleLoopSound = signal(false);

export function musicFor(c: MusicContext): { cue: string; state: string } | null {
  const cine = activeCinematic.value;
  if (cine) return cine.video ? null : (cine.music ?? null);
  // M40f: the Campaign Completed screen and the credits play their own cue.
  if (screenMusic.value) return screenMusic.value;
  const screen = c.screen === 'settings' ? c.settingsFrom : c.screen;
  if (screen === 'lab' && labListen.value) return labListen.value;
  if (QUIET.has(screen)) return null;
  // M35a: the Academy's score (Stone and Current): menus, lesson phases, Free Practice.
  if (ACADEMY_MENUS.has(screen)) return ACADEMY_MENU_MUSIC;
  if (screen === 'lesson') return academyLessonMusic(c.lessonPhase ?? 'guided');
  if (screen === 'practice') return academyLessonMusic('practice');
  // M41a: the Random Operations board and its briefing play *Operations Board*.
  if (screen === 'operations') return opsBoardMusic.value ?? OPS_BOARD_MUSIC;
  // M41b: the result plays *Field Secured* after a cleared operation, the board loop otherwise.
  if (screen === 'opsResults')
    return c.world.ops?.phase === OpsPhase.Done
      ? c.world.ops.guard
        ? c.world.ops.guard.failed
          ? OPS_BOARD_MUSIC
          : OPS_SAFE_MUSIC
        : OPS_SECURED_MUSIC
      : OPS_BOARD_MUSIC;
  // M21: the Museum's Music page plays the chosen cue and state.
  if (screen === 'museum' && museumListen.value) return museumListen.value;
  // M32c: the F01 title loop carries its own approved sound, so the title music rests while
  // it plays (with video off its still and Before the Bell play instead).
  // M33c (§34.6): Reedwater's case page, set-up and briefing play *Reedwater Before the Bell*.
  // M39a: a planned stage's entry plays its title music, and its briefing music with the preview.
  if (screen === 'stage' && c.storyStage && STAGE_TITLE_MUSIC[c.storyStage])
    return plannedPreview.value
      ? STAGE_BRIEF_MUSIC[c.storyStage]!
      : STAGE_TITLE_MUSIC[c.storyStage]!;
  const briefStage = c.menuStage ?? c.storyStage;
  if (BRIEF_SCREENS.has(screen) && briefStage && STAGE_BRIEF_MUSIC[briefStage])
    return STAGE_BRIEF_MUSIC[briefStage];
  if (screen !== 'game' && c.menuStage === 'reedwater' && MISSION_MENUS.has(screen))
    return RW_BRIEF;
  if (
    screen !== 'game' &&
    (c.menuStage === 'medicine-road' || c.menuStage === 'medicineroad') &&
    MISSION_MENUS.has(screen)
  )
    return MR_BRIEF;
  if (
    screen !== 'game' &&
    (c.menuStage === 'curated.vanishing-survey' || c.menuStage === 'vanishingsurvey') &&
    MISSION_MENUS.has(screen)
  )
    return VS_BRIEF;
  if (
    screen !== 'game' &&
    (c.menuStage === 'chronicle.road-between' || c.menuStage === 'roadbetween') &&
    MISSION_MENUS.has(screen)
  )
    return RB_BRIEF;
  if (screen !== 'game') return screen === 'village' && titleLoopSound.value ? null : c.title;
  // M41b: a Defeat operation plays *Waves of Resolve* by act, its intermission bed between.
  // M41c: a Safeguard operation plays *Until Help Arrives* by phase.
  if (c.world.ops?.guard) return opsGuardMusic(c.world);
  if (c.world.ops) return opsDefeatMusic(c.world);
  const run = c.world.run;
  // M40e: Rhea's fight in the Lab plays *Vector Command* by phase, then her custody.
  if (!run) return rheaMusic(c.world);
  const beat = STAGES[run.stage]?.beats[run.beat];
  if (STAGES[run.stage]?.id === 'stage2') return beat ? stage2Music(c, beat.id) : null;
  if (STAGES[run.stage]?.id === 'stage3') return beat ? stage3Music(c, beat.id) : null;
  if (STAGES[run.stage]?.id === 'storm') return beat ? stormMusic(c, beat.id) : null;
  // M33c: Reedwater's own score.
  if (STAGES[run.stage]?.id === 'reedwater') return beat ? reedwaterMusic(c, beat.id) : null;
  // M34d: The Medicine Road's *Roads of Care*.
  if (STAGES[run.stage]?.id === 'medicineroad') return beat ? medicineRoadMusic(c, beat.id) : null;
  if (STAGES[run.stage]?.id === 'stage4') return beat ? stage4Music(c, beat.id) : null;
  // M32c: Stage 5's Warning Remembered.
  if (STAGES[run.stage]?.id === 'stage5') return beat ? stage5Music(c, beat.id) : null;
  // M36e: Stage 6's *A Village Tested Again* (the M36a cue map, Brandt's phases).
  if (STAGES[run.stage]?.id === 'stage6') return beat ? stage6Music(c, beat.id) : null;
  // M37d: The Vanishing Survey by beat; Ivo's room follows his phase and his custody.
  if (STAGES[run.stage]?.id === 'vanishingsurvey')
    return beat ? vanishingSurveyMusic(c, beat.id) : null;
  // M38d: The Road Between by link; Ren Qiao's room follows her phase and her custody.
  if (STAGES[run.stage]?.id === 'roadbetween') return beat ? roadBetweenMusic(c, beat.id) : null;
  // M39e: Stage 7 by link; Silas's room follows his phase and his custody.
  if (STAGES[run.stage]?.id === 'stage7') return beat ? stage7Music(c, beat.id) : null;
  // M40f: Stage 8 by link; Rhea's room follows her phase and her custody.
  if (STAGES[run.stage]?.id === 'stage8')
    return beat
      ? stage8BeatMusic(beat.id, {
          ...(c.results ? { results: true } : {}),
          rhea: rheaMusic(c.world),
        })
      : null;
  if (c.results) return { cue: 'mus.stage1.river-returned', state: 'victory' };
  const m = beat ? STAGE1_BEAT_MUSIC[beat.id] : undefined;
  if (!m) return null;
  const boss = c.world.encounter?.boss;
  if (boss && beat?.id === 'sluice') {
    const body = c.world.bodies.find((b) => b.id === boss.id);
    if (body?.state === MoveState.Surrender || run.phase === RunPhase.Complete)
      return { cue: m.cue, state: 'surrender' };
    return { cue: m.cue, state: `phase${Math.min(3, boss.phase + 1)}` };
  }
  return { cue: m.cue, state: run.phase === RunPhase.Locked ? m.combat : m.explore };
}

/**
 * M33c (§34.6): *No Escape at Reedwater*. Links 1 and 2 play *Close the Crossing* part 1 and
 * links 3 and 4 part 2 (explore, and its combat state in a locked fight); wherever Cassian
 * fights his cue follows his phase (*Mounted Toll Run*, *Deck Counter-Control*, *The Last
 * Tollgate*) and his custody plays the 30-second *Custody* section; the results play
 * *Passage Restored*.
 */
export function reedwaterMusic(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.reedwater.passage-restored', state: 'ending' };
  const boss = w.encounter?.boss;
  if (boss) {
    const body = w.bodies.find((b) => b.id === boss.id);
    if (boss.capture > 0 || body?.state === MoveState.Surrender || (body && body.health <= 0))
      return { cue: CASSIAN_CUE, state: 'custody' };
    if (body) return { cue: CASSIAN_CUE, state: CASSIAN_PHASE_STATES[boss.phase] ?? 'gate' };
  }
  // After Cassian's hand-off the deck keeps his custody section until the records.
  if (beatId === 'ferry-deck') return { cue: CASSIAN_CUE, state: 'custody' };
  const lines = REEDWATER_BEAT_LINES[beatId] ?? false;
  const fighting = run.phase === RunPhase.Locked || w.pursuit !== null;
  return {
    cue: 'mus.reedwater.close-the-crossing',
    state: lines ? (fighting ? 'lines-combat' : 'lines') : fighting ? 'combat' : 'explore',
  };
}

/**
 * M34d (§21, plan decision 9): *The Medicine Road*. Each link has its cue and state
 * (`MEDICINE_ROAD_BEAT_MUSIC`); the Yard and Switchbacks play *Wheels Along Changling*'s
 * blockade state in a locked fight; wherever Luo Jian fights his cue follows his three phases
 * and his custody plays its section; the results play *The Road Reaches Them*.
 */
export function medicineRoadMusic(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.medicine-road.road-reaches-them', state: 'ending' };
  const boss = w.encounter?.boss;
  if (boss) {
    const body = w.bodies.find((b) => b.id === boss.id);
    if (boss.capture > 0 || body?.state === MoveState.Surrender || (body && body.health <= 0))
      return { cue: LUO_CUE, state: 'custody' };
    if (body) return { cue: LUO_CUE, state: LUO_PHASE_STATES[boss.phase] ?? 'run' };
  }
  const m = MEDICINE_ROAD_BEAT_MUSIC[beatId];
  if (!m) return null;
  const fighting = run.phase === RunPhase.Locked || w.pursuit !== null;
  if (m.cue === 'mus.medicine-road.wheels-along-changling' && fighting)
    return { cue: m.cue, state: 'blockade' };
  return m;
}

/**
 * M36e (M36a plan decision 8): Stage 6 by beat; in the Marshal Brandt's phase (sections B, C,
 * D) and his custody (E); the results play *Leverage Retained*.
 */
export function stage6Music(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const boss = w.encounter?.boss;
  const body = boss ? w.bodies.find((b) => b.id === boss.id) : undefined;
  const custody =
    !!boss &&
    (boss.capture > 0 || body?.state === MoveState.Surrender || (!!body && body.health <= 0));
  return stage6BeatMusic(beatId, {
    ...(c.results ? { results: true } : {}),
    ...(boss?.brandt && body ? { phase: boss.phase } : {}),
    custody,
  });
}

/**
 * M37d: The Vanishing Survey by beat (§29); in Ivo's room his phase (Reinforced Inventory,
 * Appraiser's Counter, The Last Cable, Final Appraisal) and his custody; the results play
 * *Every Line Restored*.
 */
export function vanishingSurveyMusic(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const boss = w.encounter?.boss;
  const body = boss ? w.bodies.find((b) => b.id === boss.id) : undefined;
  const custody = !!w.m37?.record.captured;
  return vanishingSurveyBeatMusic(beatId, {
    ...(c.results ? { results: true } : {}),
    ...(boss && body && beatId === 'ivo' ? { phase: boss.phase } : {}),
    custody,
  });
}

/** M38d: *Three Paths, One Road* in a Chronicle run (spec §12). */
export function roadBetweenMusic(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const boss = w.encounter?.boss;
  const body = boss ? w.bodies.find((b) => b.id === boss.id) : undefined;
  const custody =
    !!boss &&
    (boss.capture > 0 || body?.state === MoveState.Surrender || (!!body && body.health <= 0));
  return roadBetweenBeatMusic(beatId, {
    ...(c.results ? { results: true } : {}),
    ...(boss && body ? { phase: boss.phase } : {}),
    custody,
  });
}

/** M39e: *Lines behind the Ledger* in a Stage 7 run (spec §20). */
export function stage7Music(
  c: MusicContext,
  beatId: string,
): { cue: string; state: string } | null {
  const w = c.world;
  const boss = w.encounter?.boss;
  const body = boss ? w.bodies.find((b) => b.id === boss.id) : undefined;
  return stage7BeatMusic(beatId, {
    ...(c.results ? { results: true } : {}),
    ...(boss && body && beatId === 'silas-kern' ? { phase: boss.phase } : {}),
    custody: !!w.m39?.record.captured,
  });
}

const RHEA_STATES = ['authority', 'baton', 'last-order'] as const;

/**
 * M40e: *Vector Command* (mus.stage8.vector) while Rhea Calder fights: Vector Authority, Baton
 * Directive and Last Order by her phase (the phase stinger plays into the next two), then
 * `custody` with the Resolve stinger once she is in live custody. Null outside her rooms and
 * before she enters (M40f plays the stage's own score around it).
 */
export function rheaMusic(world: World): { cue: string; state: string } | null {
  const e = world.m40?.e;
  if (!e) return null;
  if (e.rhea.captured) return { cue: 'mus.stage8.vector', state: 'custody' };
  const boss = world.encounter?.boss;
  if (!boss || boss.id !== e.rhea.id) return null;
  return { cue: 'mus.stage8.vector', state: RHEA_STATES[Math.min(2, boss.phase)]! };
}

/** M39e: the Stage 7 link of the beat the world is in (null: not a Stage 7 run). */
export function stage7Link(world: World): string | null {
  const run = world.run;
  if (!run || STAGES[run.stage]?.id !== 'stage7') return null;
  return STAGE7_BEAT_LINK[STAGES[run.stage]!.beats[run.beat]?.id ?? ''] ?? null;
}

/** M40f: the Stage 8 link of the beat the world is in (null: not a Stage 8 run). */
export function stage8Link(world: World): string | null {
  const run = world.run;
  if (!run || STAGES[run.stage]?.id !== 'stage8') return null;
  return STAGE8_BEAT_LINK[STAGES[run.stage]!.beats[run.beat]?.id ?? ''] ?? null;
}

/** M38d: the Chronicle link of the beat the world is in (null: not a Chronicle run). */
export function roadBetweenLink(world: World): string | null {
  const run = world.run;
  if (!run || STAGES[run.stage]?.id !== 'roadbetween') return null;
  return ROAD_BETWEEN_BEAT_LINK[STAGES[run.stage]!.beats[run.beat]?.id ?? ''] ?? null;
}

/** M37d: The Vanishing Survey area of the arena the world is in (null: none). */
export function vanishingSurveyArea(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  return arena ? (VS_ROOM_AREA[arena] ?? null) : null;
}

/** M36e: the Stage 6 area of the arena or corridor the world is in (null: none). */
export function stage6Area(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = corridor ?? arena;
  return id ? (STAGE6_ROOM_AREA[id] ?? null) : null;
}

/** M34d: the Medicine Road area of the arena or corridor the world is in (null: none). */
export function medicineRoadArea(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = corridor ?? arena;
  return id ? (MEDICINE_ROAD_ROOM_AREA[id] ?? null) : null;
}

/** M32c: the Stage 5 area of the arena or relay-road corridor the world is in (null: none). */
export function stage5Area(world: World): string | null {
  const arena = world.encounter ? ARENAS[world.encounter.arena]?.id : undefined;
  const corridor = world.pursuit ? CORRIDORS[world.pursuit.corridor]?.id : undefined;
  const id = corridor ?? arena;
  return id ? (STAGE5_ROOM_AREA[id] ?? null) : null;
}

/**
 * M32c: Stage 5's *Warning Remembered* (plan decision 6). Wherever Rovan fights, his cue
 * follows his phase (Mounted Road-Cutter, Convoy Weapon Control, Last Stand) and his capture;
 * the relay road rides *The Bell Carries*; elsewhere each beat has an explore and a combat cue,
 * and the low loop while a hostile action is under way. The results play *What Judgment Left
 * Behind*.
 */
function stage5Music(c: MusicContext, beatId: string): { cue: string; state: string } | null {
  const w = c.world;
  const run = w.run!;
  if (c.results) return { cue: 'mus.stage5.what-judgment-left-behind', state: 'ending' };
  const boss = w.encounter?.boss;
  if (boss) {
    const body = w.bodies.find((b) => b.id === boss.id);
    if (boss.capture > 0 || body?.state === MoveState.Surrender)
      return { cue: ROVAN_CUE, state: 'capture' };
    if (body && body.health > 0)
      return { cue: ROVAN_CUE, state: ROVAN_PHASE_STATES[boss.phase] ?? 'last-stand' };
  }
  const m = STAGE5_BEAT_MUSIC[beatId];
  if (!m) return null;
  if (w.pursuit !== null) return m.combat;
  if (run.phase !== RunPhase.Locked) return m.explore;
  const danger = w.objectives?.channels.some((x) => x.phase === ChannelPhase.Working) ?? false;
  return danger && m.danger ? m.danger : m.combat;
}

/** M22: the ambience bed now: the Stage 2 area's in a run or a Lab room, else none. */
export function ambienceFor(c: MusicContext): string | null {
  if (activeCinematic.value || c.results) return null;
  const screen = c.screen === 'settings' ? c.settingsFrom : c.screen;
  if (screen === 'lab' && labAmbience.value) return labAmbience.value;
  if (screen !== 'game' && screen !== 'lab') return null;
  const area = stage2Area(c.world);
  if (area) return STAGE2_AMBIENCE[area] ?? null;
  const sq = stormArea(c.world);
  if (sq) return STORM_AMBIENCE[sq] ?? null;
  const s4 = stage4Area(c.world);
  if (s4) return STAGE4_AMBIENCE[s4] ?? null;
  const s5 = stage5Area(c.world);
  if (s5) return STAGE5_AMBIENCE[s5] ?? null;
  // M34d: the Medicine Road's beds by link.
  const mr = medicineRoadArea(c.world);
  if (mr) return medicineRoadAmbience(mr);
  // M36e: Stage 6's beds by link.
  const s6 = stage6Area(c.world);
  if (s6) return stage6Ambience(s6);
  // M37d: The Vanishing Survey's beds by link.
  const vs = vanishingSurveyArea(c.world);
  if (vs) return vanishingSurveyAmbience(vs);
  // M38d: The Road Between's beds by link.
  const rb = roadBetweenLink(c.world);
  if (rb) return ROAD_BETWEEN_AMBIENCE[rb] ?? null;
  // M39e: Stage 7's beds by link.
  const s7 = stage7Link(c.world);
  if (s7) return STAGE7_AMBIENCE[s7] ?? null;
  // M40f: Stage 8's beds by link.
  const s8 = stage8Link(c.world);
  if (s8) return STAGE8_AMBIENCE[s8] ?? null;
  const s3 = stage3Area(c.world);
  return s3 ? (STAGE3_AMBIENCE[s3] ?? null) : null;
}

/** Called every animation frame from the main loop. */
export function tickMusic(c: MusicContext, nowMs: number): void {
  const want = musicFor(c);
  audio.music(want?.cue ?? null, want?.state);
  audio.ambience(ambienceFor(c));
  // The pause menu holds the score quieter; it never stops it.
  audio.setHold(c.paused ? 0.4 : 1);
  audio.tick(nowMs);
}
