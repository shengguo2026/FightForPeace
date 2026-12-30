import { signal } from '@preact/signals';
import { can } from '../../system/probe';
import { useLayoutEffect, useState } from 'preact/hooks';
import type { DeviceId } from '@ffp/platform';
import { AID_IDS, DIFFICULTIES, HEROES, STAGES, defaultLoadout, equipMove, SLOTS } from '@ffp/sim';
import { moveInputText } from '../../text/en';
import { difficultyName, dt, heroName, locale, stageName, t, type TextId } from '../../text/i18n';
import { PLAYER_COLORS, PromptText } from '../../ui/InputPrompt';
import { AID_STAGES, HERO_ROSTER, type Shell } from '../shell';
import { useNav } from '../hooks';
import type { NavEvent } from '../nav';
import { ART, Button, Choice, Panel, Screen } from '../ui';
import {
  type CinematicDef,
  STAGE1_ENDING,
  STAGE1_INTRO,
  STAGE2_BRIEF_STILLS,
  STAGE2_ENDING,
  STAGE2_INTRO,
  STAGE3_BRIEF_STILLS,
  STAGE3_ENDING,
  STAGE3_INTRO,
  STORM_BRIEF_STILLS,
  STORM_ENDING,
  STORM_INTRO,
  STAGE4_BRIEF_STILLS,
  STAGE4_ENDING,
  STAGE4_INTRO,
  STAGE5_AFTER_BRIEF,
  STAGE5_BRIEF_STILLS,
  STAGE5_ENDING,
  STAGE5_INTRO,
  S5_REMIX_ENDING,
  S5_REMIX_OPENING,
  REEDWATER_ENDING,
  REEDWATER_INTRO,
  MR_ROAD_REACHES_THEM,
  VS_EVERY_LINE_RESTORED,
  linesThatProtect,
  firstContract,
  nothingTaken,
  beforeTheLongRoad,
  reedwaterBriefSpeaker,
  reedwaterBriefStills,
  isStageRemix,
  type StoryState,
  campaignList,
  campaignStage,
  S7_F01,
  S8_F01,
  mandateToProtect,
  convergingTestimony,
  nameBehindTheLedger,
  S6_LEVERAGE_RETAINED,
  S6_MORNING_OF_RENEWAL,
} from '@ffp/platform';
import { plannedPreview } from '../../media/director';
import { MissionTitleLoop } from './MissionLoop';
import { Stage6Briefing } from './Stage6Briefing';
import { Stage7Briefing } from './Stage7Briefing';
import { Stage8Briefing } from './Stage8Briefing';
import { Stage8Ending } from './Stage8Ending';
import { VanishingSurveyBriefing } from './VanishingSurveyBriefing';
import { RoadBetweenBriefing } from './RoadBetweenBriefing';
import { readyStill } from '../stageScreens';
import { Cinematic } from '../../media/Cinematic';
import { MissionSetupScreen, missionName } from './MissionHub';
import { promptContext } from '../../ui/views';
import type { VoiceSettings } from '../../media/narration';

/** Player 1's prompt context (bindings, labels, pad family) from the Lab's player views. */
function ctxOf(shell: Shell, slot: number) {
  // M26: a screen can open before the first frame has published the player views (the
  // Mission Hub's Lab profiles open straight on the Hub while the art still loads).
  return (
    shell.lab.players.value[slot]?.ctx ??
    shell.lab.players.value[0]?.ctx ??
    promptContext(shell.session, shell.lab, slot)
  );
}

function deviceName(id: DeviceId): string {
  if (id === 'kb:p1') return t('remap.keyboard');
  if (id === 'kb:p2') return `${t('remap.keyboard')} 2`;
  return `${t('remap.gamepad')} ${Number(id.slice(4)) + 1}`;
}

/** Which lobby player an event belongs to (solo: Player 1 follows any device). */
function slotFor(shell: Shell, e: NavEvent): number {
  const l = shell.lobby.value;
  const i = l.findIndex((p) => p.device === e.source);
  if (i >= 0) return i;
  if (shell.mode.value === 'solo' || l.length >= 2) return 0;
  return -1;
}

export function ModeScreen({ shell }: { shell: Shell }) {
  void locale.value;
  useNav(() => shell.go('village'));
  return (
    <Screen bg={ART('menu-bg')} dim align="start" testId="mode">
      <Panel style={{ width: '620px' }}>
        <h1 class="ffp-title">{t('play.modeTitle')}</h1>
        <Button
          label={t('play.solo')}
          detail={t('play.soloDetail')}
          onPress={() => shell.chooseMode('solo')}
          icon={0}
          autofocus
          testId="mode-solo"
        />
        <Button
          label={t('play.coop')}
          detail={t('play.coopDetail')}
          onPress={() => shell.chooseMode('coop')}
          icon={1}
          testId="mode-coop"
        />
        <Button
          label={t('play.wifi')}
          detail={can('wifiCoop') ? t('play.wifiDetail') : t('system.feature.wifiCoop.off')}
          disabled={!can('wifiCoop')}
          onPress={() => {
            shell.fromShell.value = true;
            shell.go('wifi');
          }}
          icon={2}
          testId="mode-wifi"
        />
        <Button label={t('common.back')} onPress={() => shell.go('village')} />
      </Panel>
    </Screen>
  );
}

/**
 * The Adaptive Readiness Lobby (Module 16): one card per player with profile, controls and
 * an own ready state. Player 2 joins by pressing Attack on an unused keyboard half or pad.
 */
export function LobbyScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const lobby = shell.lobby.value;
  const profiles = shell.profiles.value;
  useLayoutEffect(() => {
    if (lobby.length > 0 && lobby.every((p) => p.ready)) shell.lobbyDone();
  }, [lobby]);
  const cycleP1 = (d: number) => {
    const ids = profiles.map((p) => p.id);
    if (ids.length < 2) return;
    const i = ids.indexOf(shell.active.value?.id ?? '');
    void shell.useProfile(ids[(i + d + ids.length) % ids.length]!);
    shell.setLobbyReady(0, false);
  };
  const p2Options = () => [
    'guest',
    ...profiles.filter((p) => p.id !== shell.active.value?.id).map((p) => p.id),
  ];
  const cycleP2 = (d: number) => {
    const ids = p2Options();
    const i = Math.max(0, ids.indexOf(lobby[1]?.profile ?? 'guest'));
    void shell.setPartnerProfile(ids[(i + d + ids.length) % ids.length]!);
  };
  // M26: a mission's lobby goes back to its card.
  const back = () => (shell.missionPick.value ? shell.go('mission') : shell.go('mode'));
  useNav(back, (e) => {
    const slot = slotFor(shell, e);
    if (slot < 0) {
      if (e.confirm) shell.joinLobby(e.source);
      return true;
    }
    if (shell.mode.value === 'solo' && lobby[0] && lobby[0].device !== e.source)
      shell.lobby.value = [{ ...lobby[0], device: e.source }];
    if (e.back) {
      if (slot === 1) shell.leaveLobby(1);
      else if (lobby[0]?.ready) shell.setLobbyReady(0, false);
      else back();
      return true;
    }
    if (e.confirm) shell.setLobbyReady(slot, !lobby[slot]!.ready);
    if (e.dir === 'left' || e.dir === 'right') {
      const d = e.dir === 'left' ? -1 : 1;
      if (slot === 0) cycleP1(d);
      else cycleP2(d);
    }
    return true;
  });
  const card = (slot: number) => {
    const p = lobby[slot];
    const color = PLAYER_COLORS[slot];
    if (!p)
      return (
        <Panel style={{ width: '420px', minHeight: '260px' }} testId={`lobby-card-p${slot + 1}`}>
          <h2 style={{ color }}>{t('common.player', { n: slot + 1 })}</h2>
          <p data-testid="lobby-join">
            <PromptText text={t('play.lobbyJoin')} ctx={ctxOf(shell, 1)} />
          </p>
          <Button label="+" onPress={() => shell.joinLobby('kb:p2')} testId="lobby-join-button" />
        </Panel>
      );
    const profile = slot === 0 ? shell.active.value : shell.partner.value;
    return (
      <Panel style={{ width: '420px', minHeight: '260px' }} testId={`lobby-card-p${slot + 1}`}>
        <h2 style={{ color }}>{t('common.player', { n: slot + 1 })}</h2>
        <div class="ffp-btn" style={{ justifyContent: 'space-between' }}>
          <span>{t('play.lobbyProfile')}</span>
          <span>
            <button
              type="button"
              class="ffp-btn"
              style={{ display: 'inline', width: 'auto' }}
              onClick={() => (slot === 0 ? cycleP1(-1) : cycleP2(-1))}
            >
              ‹
            </button>{' '}
            <b data-testid={`lobby-profile-p${slot + 1}`}>
              {profile?.guest ? t('play.lobbyGuest') : (profile?.name ?? '—')}
            </b>{' '}
            <button
              type="button"
              class="ffp-btn"
              style={{ display: 'inline', width: 'auto' }}
              onClick={() => (slot === 0 ? cycleP1(1) : cycleP2(1))}
            >
              ›
            </button>
          </span>
        </div>
        <p data-testid={`lobby-device-p${slot + 1}`}>
          {t('play.lobbyDevice', { device: deviceName(p.device) })}
        </p>
        <button
          type="button"
          class="ffp-btn"
          data-testid={`lobby-ready-p${slot + 1}`}
          onClick={() => shell.setLobbyReady(slot, !p.ready)}
          style={{ borderColor: p.ready ? '#7ddc7d' : undefined }}
        >
          {p.ready ? `✓ ${t('play.lobbyReady')}` : t('play.lobbyNotReady')}
          <span class="ffp-mark">
            <PromptText text={t('play.lobbyToggleReady')} ctx={ctxOf(shell, slot)} color={color} />
          </span>
        </button>
      </Panel>
    );
  };
  return (
    <Screen bg={ART('menu-bg')} dim testId="lobby">
      <h1 class="ffp-title" style={{ position: 'relative' }}>
        {t('play.lobbyTitle')}
      </h1>
      <div class="ffp-row" style={{ position: 'relative' }}>
        {card(0)}
        {shell.mode.value === 'coop' ? card(1) : null}
      </div>
      <p class="ffp-hint" style={{ position: 'relative' }}>
        {t('play.lobbyWaiting')}
      </p>
    </Screen>
  );
}

export function StageScreen({ shell }: { shell: Shell }) {
  // M26: a Mission Mode run picks only its difficulty here.
  if (shell.missionPick.value) return <MissionSetupScreen shell={shell} />;
  return <StoryStageScreen shell={shell} />;
}

/**
 * M39a (lesson AP8): what the stage select shows for a planned stage (one the data lists with
 * `status: planned`, which cannot launch yet): its title loop, the picture behind it with video
 * off, the briefing preview and the text prefix of its notes (`<code>.planned`,
 * `<code>.planned.note`, `<code>.preview`). Stage 6 was planned until M36e.
 */
const PLANNED_STAGES: Readonly<
  Record<
    string,
    {
      code: string;
      loop: typeof S7_F01;
      bg: string;
      Briefing: (p: { onClose?: () => void }) => preact.JSX.Element;
    }
  >
> = {
  // M39e: Stage 7 launches (its stage select shows KEYART-S7-TITLE).
  // M40f: Stage 8 launches (its stage select shows KEYART-S8-TITLE). No stage is planned now.
};

function StoryStageScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const pick = shell.stagePick.value;
  useNav(() => shell.go('lobby'));
  const diffs = DIFFICULTIES.map((d) => ({ value: d.id, label: difficultyName(d.id) }));
  const stage = STAGES.find((s) => s.id === pick.stage);
  const di = DIFFICULTIES.findIndex((d) => d.id === pick.difficulty);
  const continues = stage?.continues[di] ?? 0;
  // M21: every campaign stage of the data, in Story Mode order; locked ones say why.
  const me = shell.active.value;
  const list = me ? campaignList(me) : [];
  const open = list.filter((c) => c.open).map((c) => c.def.id);
  const locked = list.filter((c) => !c.open);
  if (open.length === 0) open.push('stage1');
  useLayoutEffect(() => {
    if (!open.includes(pick.stage)) shell.setStagePick({ stage: open[0]! });
  }, [pick.stage, open.join()]);
  // M36a: a planned stage shows with its title loop and briefing preview but cannot launch.
  // M36e: Stage 6 launches; its stage select shows the KEYART-S6-TITLE key art.
  // M39a (lesson AP8): every planned stage names its loop, picture and briefing in PLANNED_STAGES.
  const plannedDef =
    campaignStage(pick.stage)?.status === 'planned' ? PLANNED_STAGES[pick.stage] : undefined;
  const planned = campaignStage(pick.stage)?.status === 'planned';
  const s6 = pick.stage === 'stage6';
  const s7 = pick.stage === 'stage7';
  const s8 = pick.stage === 'stage8';
  const preview = planned && plannedPreview.value;
  useLayoutEffect(() => {
    if (!planned) plannedPreview.value = false;
    return () => {
      plannedPreview.value = false;
    };
  }, [planned]);
  const Briefing = plannedDef?.Briefing;
  return (
    <Screen
      bg={ART(
        s8
          ? 'keyart-s8'
          : s7
            ? 'keyart-s7'
            : s6
              ? 'keyart-s6'
              : plannedDef
                ? plannedDef.bg
                : 's1-intro-01',
      )}
      dim
      align="start"
      testId="stage-select"
    >
      {s7 ? (
        // M39e: the S7-F01 Forum loop stays behind the stage select (video off: the key art).
        <MissionTitleLoop shell={shell} loop={S7_F01} testId="s7-f01-loop" />
      ) : null}
      {s8 ? (
        // M40f: the S8-F01 Atrium loop stays behind the stage select (video off: the key art).
        <MissionTitleLoop shell={shell} loop={S8_F01} testId="s8-f01-loop" />
      ) : null}
      {plannedDef ? (
        <MissionTitleLoop
          shell={shell}
          loop={plannedDef.loop}
          testId={`${plannedDef.code}-f01-loop`}
        />
      ) : null}
      {preview && Briefing ? <Briefing onClose={() => (plannedPreview.value = false)} /> : null}
      <Panel style={{ width: '640px' }}>
        <h1 class="ffp-title">{t('play.stageTitle')}</h1>
        <Choice
          label={t('play.stage')}
          value={pick.stage}
          options={open.map((id) => ({ value: id, label: stageName(id) }))}
          onChange={(v) => shell.setStagePick({ stage: v })}
          testId="stage-pick"
        />
        {locked.map((c) => (
          <p class="ffp-hint" data-testid={`stage-locked-${c.def.id}`}>
            🔒 {stageName(c.def.id)} ·{' '}
            {t('m21.stageLocked', { stage: stageName(c.def.opens ?? 'stage1') })}
          </p>
        ))}
        <Choice
          label={t('play.difficulty')}
          value={pick.difficulty}
          options={diffs}
          onChange={(v) => shell.setStagePick({ difficulty: v })}
          testId="stage-difficulty"
          autofocus
        />
        {planned ? (
          <>
            <p class="ffp-hint" data-testid="stage-planned">
              {t(`${plannedDef?.code ?? 's6'}.planned` as TextId)}
            </p>
            <p class="ffp-hint">{t(`${plannedDef?.code ?? 's6'}.planned.note` as TextId)}</p>
            {plannedDef ? (
              <Button
                label={t(`${plannedDef.code}.preview` as TextId)}
                onPress={() => (plannedPreview.value = true)}
                testId={`${plannedDef.code}-preview`}
              />
            ) : null}
          </>
        ) : (
          <p class="ffp-hint">{t('play.continues', { n: continues })}</p>
        )}
        {AID_STAGES.includes(pick.stage) && !shell.net.active ? <AidChoices shell={shell} /> : null}
        <Button
          label={t('common.next')}
          onPress={() => {
            if (!planned) shell.stageDone();
          }}
          disabled={planned}
          testId="stage-next"
        />
        <Button label={t('common.back')} onPress={() => shell.go('lobby')} />
      </Panel>
    </Screen>
  );
}

/**
 * M31b (Stage 4 §18.2): the three Assisted aids of a local Stage 4 run. Any aid keeps the
 * run's records in the Assisted category and disables exactly the achievement it names.
 */
function AidChoices({ shell }: { shell: Shell }) {
  const aids = shell.stageAids.value;
  const onOff = [
    { value: false, label: t('m31b.aid.off') },
    { value: true, label: t('m31b.aid.on') },
  ];
  return (
    <>
      {AID_IDS.map((id, i) => (
        <Choice
          label={t(`m31b.aid.${id}` as TextId)}
          value={(aids & (1 << i)) !== 0}
          options={onOff}
          onChange={(v) => {
            if (v !== ((shell.stageAids.value & (1 << i)) !== 0)) shell.toggleAid(1 << i);
          }}
          testId={`stage-aid-${id}`}
        />
      ))}
      <p class="ffp-hint" data-testid="stage-aids-note">
        {aids ? t('m31b.aid.assisted') : t('m31b.aid.note')}
      </p>
    </>
  );
}

/**
 * Split Independent Selection with Unique Heroes (Module 16): every player has a panel;
 * a confirmed hero is reserved and the other panel shows who chose it.
 */
export function HeroesScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const picks = shell.heroPicks.value;
  useLayoutEffect(() => {
    if (picks.length > 0 && picks.every((p) => p.confirmed)) {
      const id = setTimeout(() => shell.heroesDone(), 400);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [picks]);
  useNav(
    () => shell.go('stage'),
    (e) => {
      const slot = Math.max(0, slotFor(shell, e));
      const p = picks[slot];
      if (!p) return true;
      if (e.back) {
        if (p.confirmed) shell.releaseHero(slot);
        else if (slot === 0) shell.go('stage');
        return true;
      }
      if (e.dir === 'left' || e.dir === 'up') shell.moveHeroCursor(slot, -1);
      if (e.dir === 'right' || e.dir === 'down') shell.moveHeroCursor(slot, 1);
      if (e.confirm) shell.confirmHero(slot);
      return true;
    },
  );
  return (
    <Screen bg={ART('menu-bg')} dim testId="heroes">
      <h1 class="ffp-title" style={{ position: 'relative' }}>
        {t('play.heroesTitle')}
      </h1>
      <div class="ffp-row" style={{ position: 'relative' }}>
        {picks.map((p, slot) => {
          const id = HERO_ROSTER[p.cursor]!;
          const owner = shell.heroOwner(p.cursor);
          const taken = owner >= 0 && owner !== slot;
          const color = PLAYER_COLORS[slot];
          return (
            <Panel
              style={{ width: '440px', textAlign: 'center' }}
              testId={`hero-panel-p${slot + 1}`}
            >
              <h2 style={{ color, margin: '0 0 6px' }}>{t('common.player', { n: slot + 1 })}</h2>
              <div class="ffp-row" style={{ justifyContent: 'center', alignItems: 'center' }}>
                <button
                  type="button"
                  class="ffp-btn"
                  style={{ width: 'auto' }}
                  onClick={() => shell.moveHeroCursor(slot, -1)}
                >
                  ‹
                </button>
                <img
                  src={ART(`select-${id}`)}
                  alt={heroName(id)}
                  onClick={() => shell.confirmHero(slot)}
                  style={{ height: '420px', opacity: taken ? 0.35 : 1, cursor: 'pointer' }}
                />
                <button
                  type="button"
                  class="ffp-btn"
                  style={{ width: 'auto' }}
                  onClick={() => shell.moveHeroCursor(slot, 1)}
                >
                  ›
                </button>
              </div>
              <div
                data-testid={`hero-name-p${slot + 1}`}
                style={{ fontSize: '28px', fontWeight: 700 }}
              >
                {heroName(id)}
              </div>
              <div class="ffp-hint" data-testid={`hero-state-p${slot + 1}`}>
                {p.confirmed ? (
                  <>
                    ✓ {t('play.heroConfirmed')} ·{' '}
                    <PromptText text={t('play.heroChange')} ctx={ctxOf(shell, slot)} />
                  </>
                ) : taken ? (
                  t('play.heroTaken', { n: owner + 1 })
                ) : (
                  <PromptText text={t('play.heroPick')} ctx={ctxOf(shell, slot)} color={color} />
                )}
              </div>
            </Panel>
          );
        })}
      </div>
    </Screen>
  );
}

/** M22: the profile's narration settings for a cinematic. */
export function voiceOf(shell: Shell): VoiceSettings | undefined {
  const s = shell.active.value?.settings;
  return s
    ? {
        voiceLanguage: s.voiceLanguage,
        systemVoice: s.systemVoice,
        volumeMaster: s.volumeMaster,
        volumeVoice: s.volumeVoice,
      }
    : undefined;
}

/** M22: a chapter's localized title (`cine.stage2.roadside` → `m22.chapter.roadside`). */
export function chapterTitle(def: CinematicDef): string {
  return t(`m22.chapter.${def.id.split('.').pop()}` as TextId);
}

/**
 * M22: several chapters in a row (each skippable on its own; Skip all leaves the
 * sequence). Each chapter is a fresh cinematic with its own music, subtitles and voice.
 */
export function Chapters({
  shell,
  defs,
  state,
  testId,
  onDone,
}: {
  shell: Shell;
  defs: readonly CinematicDef[];
  state?: StoryState;
  testId: string;
  onDone: () => void;
}) {
  const [i, setI] = useState(0);
  const s = shell.active.value?.settings;
  const def = defs[i];
  if (!def) return null;
  return (
    <Cinematic
      key={def.id}
      def={def}
      {...(state ? { state } : {})}
      stills={s?.cinematics === 'stills'}
      speakerLabels={s?.speakerLabels ?? true}
      ctx={ctxOf(shell, 0)}
      testId={testId}
      title={chapterTitle(def)}
      {...(voiceOf(shell) ? { voice: voiceOf(shell)! } : {})}
      onDone={() => (i + 1 < defs.length ? setI(i + 1) : onDone())}
      onSkipAll={onDone}
    />
  );
}

/**
 * The intro cinematic (M13): the six Flow clips with subtitles, or the same shots as
 * still pictures (setting, missing or failing clips). Skip, next and pause. M22: Stage 2
 * opens with its four chapters (Prosperity Interlude, Roadside Deception, Guest Under
 * Observation, The Night Signal).
 */
export function IntroScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const s = shell.active.value?.settings;
  const intro = shell.stagePick.value.stage;
  // M32c: Stage 5 opens with Records under Lamplight (a Remix with its Remix card, S5-1).
  const remix = isStageRemix(shell.stageMission());
  if (
    intro === 'stage2' ||
    intro === 'stage3' ||
    intro === 'storm' ||
    intro === 'reedwater' ||
    intro === 'medicineroad' ||
    intro === 'stage4' ||
    intro === 'stage5' ||
    intro === 'stage6' ||
    intro === 'vanishingsurvey' ||
    intro === 'roadbetween' ||
    intro === 'stage7' ||
    intro === 'stage8'
  )
    return (
      <Chapters
        shell={shell}
        defs={
          intro === 'stage8'
            ? // M40f: Mandate to Protect with the selected heroes' portraits and lines.
              [mandateToProtect(shell.chosenHeroes())]
            : intro === 'stage7'
              ? // M39e: Converging Testimony with the selected heroes' portraits and lines.
                [convergingTestimony(shell.chosenHeroes())]
              : intro === 'roadbetween'
                ? // M38d: The First Contract with the selected founders' portraits and lines.
                  [firstContract(shell.chosenHeroes())]
                : intro === 'vanishingsurvey'
                  ? // M37d: Lines That Protect, the route traced with the selected heroes' lines.
                    [linesThatProtect(shell.chosenHeroes())]
                  : intro === 'stage6'
                    ? // M36e: Morning of Renewal, the silent montage before the briefing.
                      [S6_MORNING_OF_RENEWAL]
                    : intro === 'stage5'
                      ? remix
                        ? [S5_REMIX_OPENING]
                        : STAGE5_INTRO
                      : intro === 'stage4'
                        ? STAGE4_INTRO
                        : intro === 'storm'
                          ? STORM_INTRO
                          : intro === 'reedwater'
                            ? REEDWATER_INTRO
                            : intro === 'medicineroad'
                              ? // M34d: Before the Long Road (BL03 with the selected heroes' portraits).
                                [beforeTheLongRoad(shell.chosenHeroes())]
                              : intro === 'stage3'
                                ? STAGE3_INTRO
                                : STAGE2_INTRO
        }
        testId="intro"
        onDone={() => {
          s6MapDone.value = false;
          vsMapDone.value = false;
          rbMapDone.value = false;
          s7MapDone.value = false;
          s8MapDone.value = false;
          shell.go('briefing');
        }}
      />
    );
  return (
    <Cinematic
      def={STAGE1_INTRO}
      stills={s?.cinematics === 'stills'}
      speakerLabels={s?.speakerLabels ?? true}
      ctx={ctxOf(shell, 0)}
      testId="intro"
      {...(voiceOf(shell) ? { voice: voiceOf(shell)! } : {})}
      onDone={() => shell.go('briefing')}
    />
  );
}

/**
 * M32c: Stage 5's Two Defenders after the briefing (the transition into the corroborated
 * past, §5.1), then readiness. A Remix has no reconstruction chapter (S5-1).
 */
export function ReconstructionScreen({ shell }: { shell: Shell }) {
  void locale.value;
  return (
    <Chapters
      shell={shell}
      defs={STAGE5_AFTER_BRIEF}
      testId="reconstruction"
      onDone={() => shell.go('ready')}
    />
  );
}

/**
 * The ending cinematic over the finished stage (M13), chosen by the run's outcome. M22:
 * Stage 2's Community Recovery and Justice and Mystery Coda chapters, after its epilogue.
 */
export function EndingScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const s = shell.active.value?.settings;
  const state = shell.ending.value;
  if (!state) return null;
  // M40f: Stage 8's ending, Kael's choice, Campaign Completed and the credits.
  if (state.stage === 'stage8')
    return (
      <div class="ffp-shell" style={{ pointerEvents: 'auto', zIndex: 40 }}>
        <Stage8Ending
          shell={shell}
          state={state}
          ctx={ctxOf(shell, 0)}
          {...(voiceOf(shell) ? { voice: voiceOf(shell)! } : {})}
          onDone={() => (shell.ending.value = null)}
        />
      </div>
    );
  return (
    <div class="ffp-shell" style={{ pointerEvents: 'auto', zIndex: 40 }}>
      {state.stage === 'stage2' ||
      state.stage === 'stage3' ||
      state.stage === 'storm' ||
      state.stage === 'reedwater' ||
      state.stage === 'medicineroad' ||
      state.stage === 'stage4' ||
      state.stage === 'stage5' ||
      state.stage === 'stage6' ||
      state.stage === 'vanishingsurvey' ||
      state.stage === 'roadbetween' ||
      state.stage === 'stage7' ? (
        <Chapters
          shell={shell}
          defs={
            state.stage === 'stage7'
              ? // M39e: The Name behind the Ledger with the record's inserts.
                [nameBehindTheLedger(shell.chosenHeroes())]
              : state.stage === 'roadbetween'
                ? // M38d: Nothing Taken, Nothing Owed with the record's inserts.
                  [nothingTaken(shell.chosenHeroes())]
                : state.stage === 'vanishingsurvey'
                  ? // M37d: Every Line Restored with the record's inserts.
                    [VS_EVERY_LINE_RESTORED]
                  : state.stage === 'stage6'
                    ? // M36e: Leverage Retained with the record's inserts.
                      [S6_LEVERAGE_RETAINED]
                    : state.stage === 'stage5'
                      ? state.remix
                        ? [S5_REMIX_ENDING]
                        : STAGE5_ENDING
                      : state.stage === 'stage4'
                        ? STAGE4_ENDING
                        : state.stage === 'storm'
                          ? STORM_ENDING
                          : state.stage === 'reedwater'
                            ? REEDWATER_ENDING
                            : state.stage === 'medicineroad'
                              ? [MR_ROAD_REACHES_THEM]
                              : state.stage === 'stage3'
                                ? STAGE3_ENDING
                                : STAGE2_ENDING
          }
          state={state}
          testId="ending"
          onDone={() => (shell.ending.value = null)}
        />
      ) : (
        <Cinematic
          def={STAGE1_ENDING}
          state={state}
          stills={s?.cinematics === 'stills'}
          speakerLabels={s?.speakerLabels ?? true}
          ctx={ctxOf(shell, 0)}
          testId="ending"
          {...(voiceOf(shell) ? { voice: voiceOf(shell)! } : {})}
          onDone={() => (shell.ending.value = null)}
        />
      )}
    </div>
  );
}

const BRIEF = [1, 2, 3, 4, 5] as const;
/** The briefing lines of a stage (M21: Stage 2 has its own). */
function briefKey(stage: string, n: (typeof BRIEF)[number]): TextId {
  if (stage === 'stage8') return `m40f.brief.${n}` as TextId;
  if (stage === 'stage7') return `m39e.brief.${n}` as TextId;
  if (stage === 'roadbetween') return `m38d.brief.${n}` as TextId;
  if (stage === 'vanishingsurvey') return `m37d.brief.${n}` as TextId;
  if (stage === 'stage6') return `m36e.brief.${n}` as TextId;
  if (stage === 'stage5') return `m32b.brief.${n}`;
  if (stage === 'stage4') return `m31b.brief.${n}`;
  if (stage === 'storm') return `m30.brief.${n}`;
  if (stage === 'reedwater') return `m33b.brief.${n}`;
  if (stage === 'medicineroad') return `m34d.brief.${n}`;
  if (stage === 'stage3') return `m28.brief.${n}`;
  return stage === 'stage2' ? `m21.brief.stage2.${n}` : `brief.${n}`;
}
/** Elder briefing pose (cell of the 3 × 2 sheet) for each line. */
const POSE = [0, 1, 3, 4, 2];

function Loadout({ heroId, slot, shell }: { heroId: string; slot: number; shell: Shell }) {
  const kit = HEROES.find((h) => h.id === heroId)!;
  const lo = defaultLoadout(kit);
  // M11: owned catalogue moves the player equipped replace the default in their slot.
  const changes = shell.loadoutsFor(shell.chosenHeroes())[slot] ?? [];
  for (const c of changes) {
    const ai = kit.actions.findIndex((a) => a.id === c.action);
    if (ai >= 0) equipMove(lo, kit, c.kind, c.dir, ai);
  }
  const open = changes.length > 0;
  const rows = lo
    .map((ai, i) => ({ ai, kind: i < SLOTS ? 'special' : 'ultimate', dir: i % SLOTS }))
    .filter((r) => r.ai >= 0);
  return (
    <div data-testid={`loadout-p${slot + 1}`}>
      <b style={{ color: PLAYER_COLORS[slot] }}>
        {t('common.player', { n: slot + 1 })} · {heroName(heroId)}
      </b>{' '}
      <span class="ffp-scope" data-testid={`loadout-kind-p${slot + 1}`}>
        {open ? t('results.open') : t('results.standard')}
      </span>
      {(shell.cheatDraft.value.hero[slot] ?? []).length > 0 ? (
        <span class="ffp-scope" style={{ color: '#ffb36b' }}>
          {t('hud.cheatAssisted')}
        </span>
      ) : null}
      {rows.map((r) => {
        const a = kit.actions[r.ai]!;
        return (
          <div class="ffp-hint">
            {dt(`hero.${heroId}.action.${a.id}`, a.name)} ·{' '}
            <PromptText
              text={moveInputText(r.kind, a.dir < 0 ? 0 : a.dir)}
              ctx={ctxOf(shell, slot)}
            />
          </div>
        );
      })}
    </div>
  );
}

/** The elder's briefing: dialogue with speaker labels, objective, loadout, transcript. */
export function BriefingScreen({ shell }: { shell: Shell }) {
  void locale.value;
  // M36e (plan decision 2): Stage 6 opens its in-engine civil-protection briefing (the M36a
  // map over S6-BRIEF) first, then the briefing panel (loadout, transcript, Guide, cheats).
  if (shell.stagePick.value.stage === 'stage6' && !s6MapDone.value)
    return <Stage6MapScreen onDone={() => (s6MapDone.value = true)} />;
  // M37d (plan decision 5): The Vanishing Survey opens its depot-office briefing (the
  // manifest board, the route map and Wen Shuyi's three priorities) first.
  if (shell.stagePick.value.stage === 'vanishingsurvey' && !vsMapDone.value)
    return <SurveyBriefingScreen onDone={() => (vsMapDone.value = true)} />;
  // M38d (Road Between §11): the tea-stall map (RB-BRIEF with its drawn labels) first.
  if (shell.stagePick.value.stage === 'roadbetween' && !rbMapDone.value)
    return <RoadBriefingScreen onDone={() => (rbMapDone.value = true)} />;
  // M39e (Stage 7 §4, §20): the Forward Office briefing (S7-BRIEF with the six links, the three
  // records by their neutral names and Sheng Guo's four priorities) first.
  if (shell.stagePick.value.stage === 'stage7' && !s7MapDone.value)
    return <Stage7BriefingScreen onDone={() => (s7MapDone.value = true)} />;
  // M40f (Stage 8 §4): the staging-canopy briefing (S8-BRIEF with the seven links, the two
  // places and Sheng Guo's four priorities) first.
  if (shell.stagePick.value.stage === 'stage8' && !s8MapDone.value)
    return <Stage8BriefingScreen onDone={() => (s8MapDone.value = true)} />;
  return <StageBriefing shell={shell} />;
}

/** M40f: the Stage 8 briefing map was shown for this launch. */
const s8MapDone = signal(false);

function Stage8BriefingScreen({ onDone }: { onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  return (
    <Screen testId="s8-briefing-map">
      <Stage8Briefing onClose={onDone} />
    </Screen>
  );
}

/** M39e: the Stage 7 briefing map was shown for this launch. */
const s7MapDone = signal(false);

function Stage7BriefingScreen({ onDone }: { onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  return (
    <Screen testId="s7-briefing-map">
      <Stage7Briefing onClose={onDone} />
    </Screen>
  );
}

/** M38d: the Road Between map was shown for this launch. */
const rbMapDone = signal(false);

function RoadBriefingScreen({ onDone }: { onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  return (
    <Screen testId="rb-briefing-map">
      <RoadBetweenBriefing onClose={onDone} />
    </Screen>
  );
}

/** M37d: the survey briefing was shown for this launch. */
const vsMapDone = signal(false);

function SurveyBriefingScreen({ onDone }: { onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  return (
    <Screen testId="vs-briefing-map">
      <VanishingSurveyBriefing onClose={onDone} />
    </Screen>
  );
}

/** M36e: the Stage 6 map was shown for this launch (a Guide visit does not show it again). */
const s6MapDone = signal(false);

function Stage6MapScreen({ onDone }: { onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  return (
    <Screen testId="s6-briefing-map">
      <Stage6Briefing onClose={onDone} />
    </Screen>
  );
}

function StageBriefing({ shell }: { shell: Shell }) {
  const [line, setLine] = useState(0);
  const done = line >= BRIEF.length;
  useNav(
    () => (done ? shell.go('heroes') : setLine(BRIEF.length)),
    (e) => {
      if (done) return false;
      if (e.confirm) setLine(line + 1);
      else if (e.back) setLine(BRIEF.length);
      return true;
    },
  );
  const speaker = shell.active.value?.settings.speakerLabels ?? true;
  const heroes = shell.chosenHeroes();
  const pose = POSE[Math.min(line, BRIEF.length - 1)]!;
  const stage = shell.stagePick.value.stage;
  // M22: the Stage 2 briefing over its own stills (the room, then the perimeter at night).
  const at = Math.min(line, BRIEF.length - 1);
  // M30: Storm over Qinglan's briefing over the operation map (the elder briefs it).
  const storm = stage === 'storm';
  const bg = storm
    ? STORM_BRIEF_STILLS[at]!
    : // M31c: Stage 4 over the Council transfer room, then the four seal groups.
      stage === 'stage4'
      ? STAGE4_BRIEF_STILLS[at]!
      : stage === 'stage3'
        ? STAGE3_BRIEF_STILLS[at]!
        : stage === 'stage2'
          ? STAGE2_BRIEF_STILLS[at]!
          : 's1-brief-01';
  // M32c (§18.1): Stage 5's two-layer briefing: the present orientation over the four
  // contradictions, then the historical deployment over the old village before dawn.
  const s5 = stage === 'stage5';
  const remix = isStageRemix(shell.stageMission());
  // M33b (§6.3): Reedwater's command post, then Lin at the map table, or the dispatcher
  // Ruan Qiu when Lin is playing (no frame shows her twice); the speaker follows.
  const rw = stage === 'reedwater';
  // M34d: the Medicine Road briefing over the route map (MR-BRIEF), Su Wanqing at dispatch.
  const mr = stage === 'medicineroad';
  // M37d: the survey briefing over the depot office (VS-BRIEF), Wen Shuyi at the manifest.
  const vs = stage === 'vanishingsurvey';
  // M38d: the Road Between briefing over the tea-stall table (RB-BRIEF), Ma Lihua speaking.
  const rb = stage === 'roadbetween';
  const lin = heroes.includes('lin-lan');
  const bgUrl = s5
    ? ART(STAGE5_BRIEF_STILLS[at]!)
    : stage === 'stage6'
      ? ART('s6-brief')
      : rw
        ? ART(reedwaterBriefStills(lin)[at]!)
        : mr
          ? ART('mr-brief')
          : vs
            ? ART('vs-brief')
            : rb
              ? ART('rb-brief')
              : stage === 'stage7'
                ? ART('s7-brief')
                : stage === 'stage8'
                  ? ART('s8-brief')
                  : ART(bg);
  return (
    <Screen bg={bgUrl} testId="briefing">
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '2%',
          bottom: 0,
          width: '34vw',
          height: '34vw',
          maxWidth: '520px',
          maxHeight: '520px',
          // M33b: Reedwater's briefer is in the backdrop itself.
          display: rw || mr || vs || rb ? 'none' : undefined,
          backgroundImage: `url(${ART('elder-briefing')})`,
          backgroundSize: '300% 200%',
          backgroundPosition: `${(pose % 3) * 50}% ${Math.floor(pose / 3) * 100}%`,
        }}
      />
      {!done ? (
        <div style={{ position: 'absolute', bottom: '60px', left: '30%', right: '4%' }}>
          {s5 ? (
            <div class="ffp-hint" data-testid="briefing-layer" style={{ marginBottom: '6px' }}>
              {t(at < 2 ? 'm32c.brief.present' : 'm32c.brief.historical')}
              {remix ? ` · ${t('m32c.remixBanner')}` : ''}
            </div>
          ) : null}
          <div class="ffp-caption" data-testid="briefing-line" style={{ textAlign: 'left' }}>
            {speaker ? (
              <b>
                {t(
                  (rw
                    ? reedwaterBriefSpeaker(lin)
                    : mr
                      ? 'speaker.suwanqing'
                      : rb
                        ? 'speaker.malihua'
                        : stage === 'stage7' || stage === 'stage8'
                          ? 'speaker.shengguo'
                          : 'speaker.elder') as TextId,
                )}
                :{' '}
              </b>
            ) : null}
            {t(briefKey(stage, BRIEF[line]!))}
          </div>
          <div class="ffp-hint" style={{ marginTop: '8px' }}>
            <PromptText text={t('play.skipHint')} ctx={ctxOf(shell, 0)} />{' '}
            <button
              type="button"
              class="ffp-btn"
              style={{ display: 'inline', width: 'auto' }}
              data-testid="briefing-next"
              onClick={() => setLine(line + 1)}
            >
              {t('common.next')}
            </button>
          </div>
        </div>
      ) : (
        <div
          class="ffp-row"
          style={{ position: 'absolute', right: '3%', top: '6%', bottom: '6%', width: '62%' }}
        >
          <Panel style={{ flex: 1, overflow: 'auto' }} testId="briefing-summary">
            <h1 class="ffp-title">{t('play.briefingTitle')}</h1>
            <h3>{t('play.objective')}</h3>
            <p data-testid="briefing-objective">
              {t(
                stage === 'stage8'
                  ? ('m40f.brief.objective' as TextId)
                  : stage === 'stage7'
                    ? ('m39e.brief.objective' as TextId)
                    : rb
                      ? ('m38d.brief.objective' as TextId)
                      : vs
                        ? ('m37d.brief.objective' as TextId)
                        : storm
                          ? 'm30.brief.objective'
                          : rw
                            ? 'm33b.brief.objective'
                            : mr
                              ? 'm34d.brief.objective'
                              : s5
                                ? 'm32b.brief.objective'
                                : stage === 'stage4'
                                  ? 'm31b.brief.objective'
                                  : stage === 'stage3'
                                    ? 'm28.brief.objective'
                                    : stage === 'stage2'
                                      ? 'm21.brief.stage2.objective'
                                      : 'brief.objective',
              )}
            </p>
            {s5 ? (
              <>
                <p class="ffp-hint" data-testid="briefing-responsibilities">
                  {remix ? t('m32c.remixBanner') : t('m32c.brief.responsibilities')}
                </p>
                <div class="ffp-row" style={{ gap: '8px' }} data-testid="briefing-heroes">
                  {heroes.map((h) => (
                    <img
                      src={ART(`select-${h}`)}
                      alt={heroName(h)}
                      style={{ height: '150px', objectFit: 'contain' }}
                    />
                  ))}
                </div>
              </>
            ) : null}
            <h3>{t('play.loadout')}</h3>
            {heroes.map((h, slot) => (
              <Loadout heroId={h} slot={slot} shell={shell} />
            ))}
            <h3>{t('play.transcript')}</h3>
            {BRIEF.map((n) => (
              <p class="ffp-hint">
                {speaker ? (
                  <b>
                    {t(
                      (rb
                        ? 'speaker.malihua'
                        : stage === 'stage7' || stage === 'stage8'
                          ? 'speaker.shengguo'
                          : 'speaker.elder') as TextId,
                    )}
                    :{' '}
                  </b>
                ) : null}
                {t(briefKey(stage, n))}
              </p>
            ))}
            <Button
              label={t('common.next')}
              onPress={() => shell.go(s5 && !remix ? 'reconstruction' : 'ready')}
              autofocus
              testId="briefing-continue"
            />
            {s5 ? (
              <Button
                label={t('guide.bell.title')}
                detail={t('m32c.guideDetail')}
                testId="briefing-guide-bell"
                onPress={() => {
                  shell.guideChapter.value = 'bell';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {mr ? (
              <Button
                label={t('guide.escort.title')}
                testId="briefing-guide-escort"
                onPress={() => {
                  shell.guideChapter.value = 'escort';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {rb ? (
              <Button
                label={t('guide.wayfarer.title' as TextId)}
                testId="briefing-guide-wayfarer"
                onPress={() => {
                  shell.guideChapter.value = 'wayfarer';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {vs ? (
              <Button
                label={t('guide.survey.title' as TextId)}
                testId="briefing-guide-survey"
                onPress={() => {
                  shell.guideChapter.value = 'survey';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {stage === 'stage7' ? (
              <Button
                label={t('guide.evidence.title' as TextId)}
                testId="briefing-guide-evidence"
                onPress={() => {
                  shell.guideChapter.value = 'evidence';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {stage === 'stage6' ? (
              <Button
                label={t('guide.infrastructure.title' as TextId)}
                testId="briefing-guide-infrastructure"
                onPress={() => {
                  shell.guideChapter.value = 'infrastructure';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            {stage === 'stage4' ? (
              <Button
                label={t('guide.chain.title')}
                detail={t('m31c.guideDetail')}
                testId="briefing-guide-chain"
                onPress={() => {
                  shell.guideChapter.value = 'chain';
                  shell.guideFrom.value = 'briefing';
                  shell.go('guide');
                }}
              />
            ) : null}
            <Button
              label={t('secrets.title')}
              detail={shell.draftCheats() ? t('secrets.chosen') : t('secrets.briefingDetail')}
              testId="briefing-secrets"
              onPress={() => {
                shell.secretsFrom.value = 'briefing';
                shell.go('secrets');
              }}
            />
          </Panel>
        </div>
      )}
    </Screen>
  );
}

/** Readiness: every player confirms on their own device, then the stage starts. */
export function ReadyScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const ready = shell.ready.value;
  const n = shell.lobby.value.length;
  useLayoutEffect(() => {
    if (n > 0 && ready.length === n && ready.every(Boolean)) shell.startStage();
  }, [ready]);
  const mark = (slot: number) => {
    const r = [...shell.ready.value];
    r[slot] = true;
    shell.ready.value = r;
  };
  // M26: a mission has no briefing screen (its card was the briefing).
  // M30: a mission played as a stage file (Storm over Qinglan) has its briefing again.
  const back = () =>
    shell.go(shell.missionPick.value && !shell.stageMission() ? 'heroes' : 'briefing');
  // M32c: a Mission Remix shows its banner before the run starts.
  const remixRun = isStageRemix(shell.stageMission());
  useNav(back, (e) => {
    const slot = Math.max(0, slotFor(shell, e));
    if (e.confirm) mark(slot);
    else if (e.back) back();
    return true;
  });
  const waiting = ready.findIndex((r) => !r);
  const bg = readyStill(
    shell.missionPick.value && !shell.stageMission() ? null : shell.stagePick.value.stage,
    shell.chosenHeroes().includes('lin-lan'),
  );
  return (
    <Screen bg={ART(bg)} dim testId="ready">
      <Panel style={{ width: '620px', textAlign: 'center' }}>
        <h1 class="ffp-title">{t('play.readyTitle')}</h1>
        <p data-testid="ready-content">
          {shell.missionPick.value
            ? `${missionName(shell.missionPick.value.id)} · ${difficultyName(shell.missionPick.value.difficulty)}`
            : `${stageName(shell.stagePick.value.stage)} · ${difficultyName(shell.stagePick.value.difficulty)}`}
        </p>
        {shell.chosenHeroes().map((h, slot) => (
          <p style={{ color: PLAYER_COLORS[slot] }} data-testid={`ready-p${slot + 1}`}>
            {t('common.player', { n: slot + 1 })} · {heroName(h)} {ready[slot] ? '✓' : ''}
          </p>
        ))}
        {remixRun ? (
          <p data-testid="ready-remix" style={{ color: '#9fd3ff' }}>
            {t('m32c.remixBanner')}
          </p>
        ) : null}
        {shell.draftCheats() ? (
          <p data-testid="ready-cheat" style={{ color: '#ffb36b' }}>
            {t('hud.cheatAssisted')}
          </p>
        ) : null}
        <p class="ffp-hint">
          <PromptText text={t('play.readyHint')} ctx={ctxOf(shell, 0)} />
        </p>
        {waiting >= 0 && n > 1 ? (
          <p class="ffp-hint">{t('play.readyWaiting', { n: waiting + 1 })}</p>
        ) : null}
        <Button
          label={t('play.start')}
          onPress={() => (n === 1 ? shell.startStage() : mark(waiting >= 0 ? waiting : 0))}
          autofocus
          testId="ready-start"
        />
      </Panel>
    </Screen>
  );
}
