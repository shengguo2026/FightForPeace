import { useState } from 'preact/hooks';
import { HEROES, STAGES, DIFFICULTIES } from '@ffp/sim';
import { PromptText } from '../../ui/InputPrompt';
import type { LabState } from '../../ui/labState';
import { difficultyName, dt, heroName, locale, moveInput, t, type TextId } from '../../text/i18n';
import type { Shell } from '../shell';
import { useNav } from '../hooks';
import { Button, Panel } from '../ui';
import type { Category } from './Settings';

type Item =
  | 'resume'
  | 'continueSolo'
  | 'moves'
  | 'howTo'
  | 'controls'
  | 'access'
  | 'objective'
  | 'restart'
  | 'suspend'
  | 'takePlace'
  | 'village'
  | 'secrets'
  | 'guide'
  | 'lessonRestart'
  | 'lessonNext'
  | 'lessonLeave'
  | 'saveCombo'
  | 'practiceLeave'
  | 'previewPlay'
  | 'previewStep'
  | 'previewHalf'
  | 'previewTry'
  | 'previewLeave';

const HOW_TO: TextId[] = [
  'pause.howTo1',
  'pause.howTo2',
  'pause.howTo3',
  'pause.howTo4',
  'pause.howTo5',
  'pause.howTo6',
];

/**
 * The Pause menu with a detail pane (Module 16). Restart and Return to Village ask for a
 * confirmation; in co-op every player confirms from their own controls.
 */
export function PauseMenu({ shell, state }: { shell: Shell; state: LabState }) {
  void locale.value;
  const [focused, setFocused] = useState<Item>('resume');
  const pv = shell.academy.preview.value;
  const confirm = shell.pauseConfirm.value;
  const players = state.players.value;
  const ctx = players[0]?.ctx;
  const world = shell.session.world;
  const run = world.run;
  const stage = run ? STAGES[run.stage] : undefined;
  const beat = stage && run ? stage.beats[run.beat] : undefined;
  const joined = shell.session.devices.slots.filter((s) => s.joined).length;

  const agree = (slot: number) => {
    const c = shell.pauseConfirm.value;
    if (!c) return;
    const agreed = c.agreed.map((a, i) => a || i === slot);
    if (agreed.every(Boolean)) {
      if (c.kind === 'restart') shell.restartFromCheckpoint();
      // M41b: an operation goes back to its board.
      else if (shell.opsActive) shell.leaveOperation();
      else shell.returnToVillage();
    } else shell.pauseConfirm.value = { ...c, agreed };
  };

  useNav(
    () => {
      if (shell.pauseConfirm.value) shell.pauseConfirm.value = null;
      else shell.resume();
    },
    (e) => {
      const c = shell.pauseConfirm.value;
      if (!c || joined < 2 || !e.confirm) return false;
      // Co-op: each player agrees with their own device.
      const slot = shell.session.devices.slots.findIndex((s) => s.device === e.source);
      if (slot >= 0) agree(slot);
      return true;
    },
  );

  const openSettings = (category: Category) => {
    shell.settingsFrom.value = shell.screen.value;
    shell.settingsCategory.value = category;
    shell.go('settings');
  };
  const ask = (kind: 'restart' | 'village') =>
    (shell.pauseConfirm.value = { kind, agreed: Array.from({ length: joined }, () => false) });

  const item = (id: Item, label: string, run: () => void, disabled = false) => (
    <Button
      label={label}
      testId={`pause-${id}`}
      autofocus={id === 'resume'}
      disabled={disabled}
      onFocus={() => setFocused(id)}
      onPress={run}
    />
  );

  const hero = run || shell.screen.value === 'lab' ? HEROES[world.playerHero[0] ?? 0] : undefined;
  // Every joined player's hero, each with the inputs of their own bindings and device.
  const moveLists = hero
    ? players
        .filter((p) => p.joined)
        .map((p) => ({ p, h: HEROES[world.playerHero[p.slot] ?? 0] }))
        .filter((x) => x.h !== undefined)
    : [];
  const detail = () => {
    if (!ctx) return null;
    switch (focused) {
      case 'resume':
        return <PromptText text={t('prompt.paused')} ctx={ctx} />;
      case 'suspend':
        return <p data-testid="pause-detail-suspend">{t('m32c.suspendHint')}</p>;
      case 'moves':
        return hero ? (
          <div
            data-testid="pause-detail-moves"
            style={{ maxHeight: '86vh', overflowY: 'auto', paddingRight: '6px' }}
          >
            {(moveLists.length > 0 ? moveLists : [{ p: players[0]!, h: hero }]).map(({ p, h }) => (
              <div data-testid={`pause-moves-p${p.slot + 1}`} style={{ marginBottom: '10px' }}>
                <b>
                  {moveLists.length > 1 ? `P${p.slot + 1} · ` : ''}
                  {heroName(h!.id)}
                </b>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
                    columnGap: '18px',
                    rowGap: '2px',
                    fontSize: '0.82em',
                    lineHeight: 1.2,
                    marginTop: '6px',
                  }}
                >
                  {h!.actions.map((a) => {
                    const input = moveInput(a.context, a.dir < 0 ? 0 : a.dir);
                    return (
                      <div data-testid="pause-move">
                        <div>{dt(`hero.${h!.id}.action.${a.id}`, a.name)}</div>
                        {input ? (
                          <div
                            data-testid="pause-move-input"
                            style={{ fontSize: '0.8em', opacity: 0.85 }}
                          >
                            <PromptText text={input} ctx={p.ctx} />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : null;
      case 'howTo':
        return (
          <div data-testid="pause-detail-howto">
            {HOW_TO.map((k) => (
              <p style={{ margin: '4px 0' }}>
                <PromptText text={t(k)} ctx={ctx} />
              </p>
            ))}
          </div>
        );
      case 'controls':
        return <p>{t('settings.remapHint')}</p>;
      case 'access':
        return <p>{t('pause.accessHint')}</p>;
      case 'objective':
        return (
          <div data-testid="pause-detail-objective">
            {stage && beat ? (
              <>
                <b>{dt(`stage.${stage.id}.beat.${beat.id}.name`, beat.name)}</b>
                <p>{dt(`stage.${stage.id}.beat.${beat.id}.objective`, beat.objective)}</p>
              </>
            ) : (
              <p>{t('menu.academyDetail')}</p>
            )}
            {run ? (
              <p class="ffp-hint">
                {t('pause.locked', {
                  difficulty: difficultyName(DIFFICULTIES[run.difficulty]?.id ?? 'medium'),
                })}
              </p>
            ) : null}
          </div>
        );
      case 'secrets':
        return (
          <p data-testid="pause-detail-secrets">
            {world.cheats.marked ? t('secrets.alreadyMarked') : t('secrets.pauseDetail')}
          </p>
        );
      case 'guide':
        return <p>{t('menu.guideDetail')}</p>;
      case 'lessonRestart':
      case 'lessonNext':
      case 'lessonLeave':
        return <p>{t('lesson.pauseDetail')}</p>;
      case 'saveCombo':
      case 'practiceLeave':
        return <p>{t('practice.pauseDetail')}</p>;
      case 'previewPlay':
      case 'previewStep':
      case 'previewHalf':
      case 'previewTry':
      case 'previewLeave':
        return <p>{t('m21.previewPauseDetail')}</p>;
      case 'restart':
        return <p>{t('pause.confirmRestart')}</p>;
      case 'village':
        return <p>{t('pause.confirmVillage')}</p>;
    }
  };

  return (
    <div
      data-testid="pause-overlay"
      data-shell-screen
      class="ffp-shell"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
        pointerEvents: 'auto',
      }}
    >
      <div class="ffp-row" style={{ width: '980px', maxWidth: '94vw' }}>
        <Panel style={{ width: '360px' }} testId="pause-menu">
          <h1 class="ffp-title">{t('pause.title')}</h1>
          {world.cheats.marked ? (
            <div data-testid="pause-cheat" style={{ color: '#ffb36b' }}>
              {t('hud.cheatAssisted')}
            </div>
          ) : null}
          {ctx ? (
            <div class="ffp-hint" data-testid="pause-hint">
              <PromptText text={t('prompt.paused')} ctx={ctx} />
            </div>
          ) : null}
          {item('resume', t('pause.resume'), () => shell.resume())}
          {item('moves', t('pause.moves'), () => setFocused('moves'))}
          {item('howTo', t('pause.howTo'), () => setFocused('howTo'))}
          {item('controls', t('pause.controls'), () => openSettings('controls'))}
          {item('access', t('pause.access'), () => openSettings('accessibility'))}
          {item('objective', t('pause.objective'), () => setFocused('objective'))}
          {run && shell.screen.value === 'game'
            ? item('secrets', t('secrets.title'), () => {
                shell.secretsFrom.value = 'game';
                shell.go('secrets');
              })
            : null}
          {shell.fromShell.value || shell.screen.value !== 'lab'
            ? item('guide', t('menu.guide'), () => {
                shell.guideFrom.value = shell.screen.value;
                // M31c: a Stage 4 run opens the Guide on Protect the Chain.
                if (stage?.id === 'stage4') shell.guideChapter.value = 'chain';
                // M32c: a Stage 5 run opens it on Answer the Bell.
                if (stage?.id === 'stage5') shell.guideChapter.value = 'bell';
                // M34d: a Medicine Road run opens it on Medical Escort Operations.
                if (stage?.id === 'medicineroad') shell.guideChapter.value = 'escort';
                // M36e: a Stage 6 run opens it on Infrastructure Defense Operations.
                if (stage?.id === 'stage6') shell.guideChapter.value = 'infrastructure';
                // M37d: a Vanishing Survey run opens it on Survey Recovery Operations.
                if (stage?.id === 'vanishingsurvey') shell.guideChapter.value = 'survey';
                // M38d: a Road Between run opens it on the Wayfarer Watch.
                if (stage?.id === 'roadbetween') shell.guideChapter.value = 'wayfarer';
                // M39e: a Stage 7 run opens it on Evidence Protection Operations.
                if (stage?.id === 'stage7') shell.guideChapter.value = 'evidence';
                // M40f: a Stage 8 run opens it on Final Intervention and Peacekeeping.
                if (stage?.id === 'stage8') shell.guideChapter.value = 'peacekeeping';
                shell.go('guide');
              })
            : null}
          {shell.screen.value === 'lesson' ? (
            <>
              {item('lessonRestart', t('lesson.restart'), () => {
                shell.academy.restartLesson();
                shell.resume();
              })}
              {shell.academy.nextLessonId()
                ? item('lessonNext', t('m21.nextLesson'), () => {
                    shell.academy.nextLesson();
                    shell.resume();
                  })
                : null}
              {item('lessonLeave', t('lesson.leave'), () => {
                shell.resume();
                shell.academy.leaveLesson();
              })}
            </>
          ) : null}
          {shell.screen.value === 'practice' ? (
            <>
              {item(
                'saveCombo',
                t('practice.save'),
                () => {
                  const id = shell.academy.saveLastCombo();
                  shell.showToast(id ? t('practice.saved') : t('practice.notSaved'));
                },
                !shell.academy.lastCombo.value || !!shell.active.value?.guest,
              )}
              {item('practiceLeave', t('practice.leave'), () => {
                shell.resume();
                shell.academy.leavePractice(
                  shell.academy.practice.value?.playing ? 'combos' : 'academy',
                );
              })}
            </>
          ) : null}
          {shell.screen.value === 'preview' && pv ? (
            <>
              {item('previewPlay', pv.paused ? t('m21.resume') : t('m21.pause'), () => {
                shell.academy.togglePause();
                shell.resume();
              })}
              {pv.mode === 'watch'
                ? item('previewStep', t('m21.step'), () => {
                    shell.academy.stepOnce();
                    shell.resume();
                  })
                : null}
              {item('previewHalf', pv.half ? t('m21.fullSpeed') : t('m21.halfSpeed'), () =>
                shell.academy.toggleHalf(),
              )}
              {item(
                'previewTry',
                pv.mode === 'watch' ? t('m21.tryIt') : t('m21.watchAgain'),
                () => {
                  if (pv.mode === 'watch') shell.academy.tryIt();
                  else shell.academy.watchAgain();
                  shell.resume();
                },
              )}
              {item('previewLeave', t('m21.leavePreview'), () => {
                shell.resume();
                shell.academy.leavePreview();
              })}
            </>
          ) : null}
          {run || shell.opsActive
            ? item('restart', t('pause.restart'), () => ask('restart'))
            : null}
          {shell.net.reassignOffered()
            ? item('takePlace', t('m32c.takePlace'), () => {
                shell.net.takePlace();
                shell.resume();
              })
            : null}
          {shell.net.soloOffered()
            ? item('continueSolo', t('m36e.continueSolo' as TextId), () => {
                shell.net.continueSolo();
                shell.resume();
              })
            : null}
          {run && shell.screen.value === 'game' && shell.suspendOffered()
            ? item('suspend', t('m32c.suspend'), () => shell.suspendRun())
            : null}
          {shell.fromShell.value ? item('village', t('pause.village'), () => ask('village')) : null}
        </Panel>
        <Panel style={{ flex: 1 }} testId="pause-detail">
          {confirm ? (
            <div data-testid="pause-confirm">
              <p>
                {confirm.kind === 'restart' ? t('pause.confirmRestart') : t('pause.confirmVillage')}
              </p>
              {joined < 2 ? (
                <>
                  <Button
                    label={t('common.yes')}
                    testId="pause-confirm-yes"
                    autofocus
                    onPress={() => agree(0)}
                  />
                  <Button
                    label={t('common.no')}
                    onPress={() => (shell.pauseConfirm.value = null)}
                  />
                </>
              ) : (
                confirm.agreed.map((a, i) =>
                  a ? (
                    <p>{t('common.player', { n: i + 1 })} ✓</p>
                  ) : ctx ? (
                    <p data-testid={`pause-confirm-p${i + 1}`}>
                      <PromptText
                        text={t('pause.coopConfirm', { n: i + 1 })}
                        ctx={players[i]?.ctx ?? ctx}
                      />
                    </p>
                  ) : null,
                )
              )}
            </div>
          ) : (
            detail()
          )}
        </Panel>
      </div>
    </div>
  );
}
