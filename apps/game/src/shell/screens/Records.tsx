import {
  ACHIEVEMENTS,
  STORY_STAGE1,
  achievementProgress,
  masteryLevel,
  opsScoreboard,
  opsSeasonedProgress,
  profileRewards,
  stageOfContent,
  stageOpen,
} from '@ffp/platform';
import { PICKER_ROSTER } from '../shell';
import { clock } from '@ffp/sim';
import { difficultyName, dt, heroName, locale, stageName, t, type TextId } from '../../text/i18n';
import type { Shell } from '../shell';
import { useNav } from '../hooks';
import { ART, Button, Panel, Screen } from '../ui';
import { PersonalPaths, contentName } from './MissionHub';

/** M31c: each emblem's picture (the Storm emblem is the default). */
const EMBLEM_ART: Record<string, string> = {
  'emblem.verified-passage': 'badge-verified-passage',
  'emblem.warning-bell': 'badge-warning-bell',
  // M34d: the text-free Six-Case Convoy emblem (UI-BADGE-SIX-CASE).
  'emblem.six-case-convoy': 'badge-six-case',
  // M36e: the text-free bridge-and-sun emblem (UI-BADGE-BRIDGE-SUN).
  'emblem.bridge-sun': 'badge-bridge-sun',
  // M37d: the text-free Survey Triangle emblem (UI-BADGE-SURVEY-TRIANGLE).
  'emblem.survey-triangle': 'badge-survey-triangle',
  // M38d: the text-free Three Paths emblem (UI-BADGE-THREE-PATHS).
  'emblem.three-paths': 'badge-three-paths',
  'emblem.three-keys': 'badge-three-keys',
  // M40f: the text-free Open Hands and Shield emblem (UI-BADGE-OPEN-HANDS).
  'emblem.open-hands': 'badge-open-hands',
};

/**
 * M32c: the Stage 5 achievements show their own icons, cut from the two 3 × 2 icon sheets
 * (UI-S5-ACHIEVEMENTS A and B) by CSS: [sheet, column, row].
 */
const ACH_ICON: Record<string, readonly [string, number, number, number?, number?]> = {
  'ach.stage5.bell-before-dawn': ['icons-ach-s5-a', 0, 0],
  'ach.stage5.ledger-holds': ['icons-ach-s5-a', 1, 0],
  'ach.stage5.warning-endures': ['icons-ach-s5-a', 2, 0],
  'ach.stage5.memory-defended': ['icons-ach-s5-a', 0, 1],
  'ach.stage5.every-evacuee-safe': ['icons-ach-s5-a', 1, 1],
  'ach.stage5.reserve-for-tomorrow': ['icons-ach-s5-a', 2, 1],
  'ach.stage5.steady-through-the-alarm': ['icons-ach-s5-b', 1, 1],
  'ach.stage5.road-cutter-bound': ['icons-ach-s5-b', 1, 0],
  // M34d: the four Medicine Road achievements on one 2 × 2 sheet (UI-MR-ACH).
  'ach.medicine-road.delivery-arrives': ['icons-ach-mr', 0, 0, 2, 2],
  'ach.medicine-road.care-every-road': ['icons-ach-mr', 1, 0, 2, 2],
  'ach.medicine-road.every-seal-intact': ['icons-ach-mr', 0, 1, 2, 2],
  'ach.medicine-road.guardian': ['icons-ach-mr', 1, 1, 2, 2],
  // M36e: the eight Stage 6 achievements on two 2 x 2 sheets (UI-S6-ACH-A and -B).
  'ach.stage6.price-of-leverage': ['icons-ach-s6-a', 0, 0, 2, 2],
  'ach.stage6.every-lane-open': ['icons-ach-s6-a', 1, 0, 2, 2],
  'ach.stage6.keep-the-current': ['icons-ach-s6-a', 0, 1, 2, 2],
  'ach.stage6.every-helping-hand': ['icons-ach-s6-a', 1, 1, 2, 2],
  'ach.stage6.systems-in-harmony': ['icons-ach-s6-b', 0, 0, 2, 2],
  'ach.stage6.renewal-defended': ['icons-ach-s6-b', 1, 0, 2, 2],
  'ach.stage6.close-pursuit': ['icons-ach-s6-b', 0, 1, 2, 2],
  'ach.stage6.leverage-reversed': ['icons-ach-s6-b', 1, 1, 2, 2],
  // M35b: the four Academy achievements (UI-AC-ACH, 2 x 2).
  // M37d: The Vanishing Survey's two 2 × 2 sheets (UI-VS-ACHIEVEMENTS A and B).
  'ach.vanishing-survey.clear': ['icons-ach-vs-a', 0, 0, 2, 2],
  'ach.vanishing-survey.warning-bench': ['icons-ach-vs-a', 1, 0, 2, 2],
  'ach.vanishing-survey.every-route': ['icons-ach-vs-a', 0, 1, 2, 2],
  'ach.vanishing-survey.routes-margin': ['icons-ach-vs-a', 1, 1, 2, 2],
  'ach.vanishing-survey.every-case-intact': ['icons-ach-vs-b', 0, 0, 2, 2],
  'ach.vanishing-survey.no-false-trail': ['icons-ach-vs-b', 1, 0, 2, 2],
  'ach.vanishing-survey.market-without-harm': ['icons-ach-vs-b', 0, 1, 2, 2],
  'ach.vanishing-survey.last-lift-stopped': ['icons-ach-vs-b', 1, 1, 2, 2],
  // M39e: the eight Stage 7 achievements on two 2 x 2 sheets (UI-S7-ACH-A and -B).
  'ach.stage7.hidden-ledger': ['icons-ach-s7-a', 0, 0, 2, 2],
  'ach.stage7.voices-behind-the-door': ['icons-ach-s7-a', 1, 0, 2, 2],
  'ach.stage7.routes-of-the-forgotten': ['icons-ach-s7-a', 0, 1, 2, 2],
  'ach.stage7.many-witnesses': ['icons-ach-s7-a', 1, 1, 2, 2],
  'ach.stage7.nothing-erased': ['icons-ach-s7-b', 0, 0, 2, 2],
  'ach.stage7.every-voice-safe': ['icons-ach-s7-b', 1, 0, 2, 2],
  'ach.stage7.public-trust': ['icons-ach-s7-b', 0, 1, 2, 2],
  'ach.stage7.last-redaction': ['icons-ach-s7-b', 1, 1, 2, 2],
  // M40f: the eight Stage 8 achievements on two 2 x 2 sheets (UI-S8-ACH-A and -B).
  'ach.stage8.fight-for-peace': ['icons-ach-s8-a', 0, 0, 2, 2],
  'ach.stage8.care-must-continue': ['icons-ach-s8-a', 1, 0, 2, 2],
  'ach.stage8.accounts-for-every-victim': ['icons-ach-s8-a', 0, 1, 2, 2],
  'ach.stage8.no-one-left-unrecorded': ['icons-ach-s8-a', 1, 1, 2, 2],
  'ach.stage8.everyone-returns-safely': ['icons-ach-s8-b', 0, 0, 2, 2],
  'ach.stage8.the-full-account': ['icons-ach-s8-b', 1, 0, 2, 2],
  'ach.stage8.peace-without-ruin': ['icons-ach-s8-b', 0, 1, 2, 2],
  'ach.stage8.every-vector-answered': ['icons-ach-s8-b', 1, 1, 2, 2],
  // M38d: The Road Between's four medallions (UI-RB-ACH, 2 x 2).
  'ach.road-between.clear': ['icons-ach-rb', 0, 0, 2, 2],
  'ach.road-between.returned-fees': ['icons-ach-rb', 1, 0, 2, 2],
  'ach.road-between.clean-hands': ['icons-ach-rb', 0, 1, 2, 2],
  'ach.road-between.three-together': ['icons-ach-rb', 1, 1, 2, 2],
  // M41d: the four Operations achievements (UI-RO-ACH, 2 x 2).
  'ach.ops.line-held': ['icons-ach-ro', 0, 0, 2, 2],
  'ach.ops.help-arrived': ['icons-ach-ro', 1, 0, 2, 2],
  'ach.ops.seasoned': ['icons-ach-ro', 0, 1, 2, 2],
  'ach.ops.shared-duty': ['icons-ach-ro', 1, 1, 2, 2],
  'ach.academy.seven-courses': ['icons-ach-ac', 0, 0, 2, 2],
  'ach.academy.two-paths': ['icons-ach-ac', 1, 0, 2, 2],
  'ach.academy.every-drill': ['icons-ach-ac', 0, 1, 2, 2],
  'ach.academy.masters-nod': ['icons-ach-ac', 1, 1, 2, 2],
};

function AchIcon({ id, got }: { id: string; got: boolean }) {
  const icon = ACH_ICON[id];
  if (!icon) return null;
  const [sheet, col, row, cols = 3, rows = 2] = icon;
  return (
    <span
      data-testid="record-achievement-icon"
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: '32px',
        height: '32px',
        verticalAlign: 'middle',
        marginRight: '6px',
        backgroundImage: `url(${ART(sheet)})`,
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${(col * 100) / (cols - 1)}% ${(row * 100) / (rows - 1)}%`,
        filter: got ? 'none' : 'grayscale(1) opacity(0.5)',
      }}
    />
  );
}

/** Collection and Records: the mission record per content ID and the recent runs. */
export function RecordsScreen({ shell }: { shell: Shell }) {
  void locale.value;
  useNav(() => shell.go('village'));
  const p = shell.active.value;
  const m = p?.missions[STORY_STAGE1];
  return (
    <Screen bg={ART('menu-bg')} dim align="start" testId="records">
      <Panel style={{ width: '760px', maxHeight: '86vh', overflow: 'auto' }}>
        <h1 class="ffp-title">{t('records.title')}</h1>
        <h2>{t('records.stage')}</h2>
        <div class="ffp-btn" data-testid="record-stage1" style={{ display: 'block' }}>
          <b>{stageName('stage1')}</b>
          {m && m.clears > 0 ? (
            <div class="ffp-hint">
              {t('records.clears', { n: m.clears })} ·{' '}
              {t('records.best', { grade: m.bestGrade ?? '—' })} ·{' '}
              {t('records.time', {
                time: m.bestTimeFrames === null ? '—' : clock(m.bestTimeFrames),
              })}{' '}
              ·{' '}
              {t('records.highest', {
                difficulty: m.highestDifficulty ? difficultyName(m.highestDifficulty) : '—',
              })}
            </div>
          ) : (
            <div class="ffp-hint">{t('records.none')}</div>
          )}
        </div>
        {p ? (
          <>
            <h2>{t('records.categories')}</h2>
            {Object.entries(p.progress.records[STORY_STAGE1] ?? {}).length === 0 ? (
              <p class="ffp-hint">{t('records.none')}</p>
            ) : (
              Object.entries(p.progress.records[STORY_STAGE1] ?? {}).map(([cat, r]) => {
                const [kind, mode, diff] = cat.split('.');
                return (
                  <div class="ffp-hint" data-testid="record-category">
                    {kind === 'open' ? t('results.open') : t('results.standard')} ·{' '}
                    {t(mode === 'coop' ? 'records.coop' : 'records.solo')} ·{' '}
                    {difficultyName(diff ?? '')} ·{' '}
                    {t('records.bestScore', { n: r.bestScore.toLocaleString(), rank: r.bestRank })}
                  </div>
                );
              })
            )}
            {p.progress.cheatHighest[STORY_STAGE1] ? (
              <p class="ffp-hint" data-testid="record-cheat">
                {t('records.cheatHighest', {
                  difficulty: difficultyName(p.progress.cheatHighest[STORY_STAGE1]!),
                })}
              </p>
            ) : null}
            {/* M41d (spec §7, §5.5.8): the Operations Scoreboard by category. */}
            <h2>{t('opsd.board.title')}</h2>
            {opsScoreboard(p).length === 0 ? (
              <p class="ffp-hint" data-testid="record-ops-none">
                {t('opsd.board.none')}
              </p>
            ) : (
              opsScoreboard(p).map(({ category, record }) => {
                const [objective, mode, diff, loadout] = category.split('.');
                return (
                  <div class="ffp-hint" data-testid="record-ops" data-category={category}>
                    {t(`ops.objective.${objective}` as TextId)} ·{' '}
                    {t(mode === 'coop' ? 'records.coop' : 'records.solo')} ·{' '}
                    {difficultyName(diff ?? '')} ·{' '}
                    {loadout === 'open' ? t('results.open') : t('results.standard')} ·{' '}
                    {t('opsd.board.line', {
                      n: record.clears,
                      rank: record.bestRank,
                      points: record.bestPoints,
                    })}
                  </div>
                );
              })
            )}
            <h2>{t('records.mastery')}</h2>
            {PICKER_ROSTER.map((h) => (
              <div class="ffp-hint" data-testid={`record-mastery-${h}`}>
                {heroName(h)} ·{' '}
                {t('records.masteryLevel', {
                  level: masteryLevel(p.progress.mastery[h] ?? 0),
                  points: p.progress.mastery[h] ?? 0,
                })}
              </div>
            ))}
            {profileRewards(p).length > 0 ? (
              <>
                <h2>{t('m30.rewardsTitle')}</h2>
                {profileRewards(p).map((r) => (
                  <div class="ffp-hint" data-testid="record-reward" data-reward={r.id}>
                    {r.kind === 'emblem' ? (
                      <img
                        src={ART(EMBLEM_ART[r.id] ?? 'badge-rescue-knot')}
                        alt=""
                        style={{ width: '40px', height: '40px', verticalAlign: 'middle' }}
                      />
                    ) : null}{' '}
                    <b>{t(`reward.${r.id}` as TextId)}</b> · {t(`m30.reward.${r.kind}` as TextId)}
                  </div>
                ))}
              </>
            ) : null}
            <h2>{t('records.achievements')}</h2>
            {ACHIEVEMENTS.filter((a) => {
              // M21: a later stage's achievements show once that stage is open (no spoilers).
              const c = 'content' in a.rule ? a.rule.content : undefined;
              const st = c ? stageOfContent(c) : null;
              return !st || stageOpen(p, st);
            }).map((a) => {
              const got = p.progress.achievements[a.id] !== undefined;
              const prog =
                a.id === 'ach.ops.seasoned' ? opsSeasonedProgress(p) : achievementProgress(p, a);
              return (
                <div
                  class="ffp-hint"
                  data-testid="record-achievement"
                  data-earned={got ? 'yes' : 'no'}
                >
                  {got ? '✓ ' : '○ '}
                  <AchIcon id={a.id} got={got} />
                  <b>{dt(`${a.id}.name`, a.name)}</b> · {t(`achgroup.${a.group}` as TextId)} ·{' '}
                  {t('records.achCredits', { n: a.credits })}
                  {!got && prog ? ` · ${prog.n}/${prog.of}` : ''}
                </div>
              );
            })}
            <h2>{t('records.ledger')}</h2>
            {p.progress.ledger.length === 0 ? (
              <p class="ffp-hint">{t('records.ledgerEmpty')}</p>
            ) : (
              p.progress.ledger.slice(0, 8).map((l) => (
                <div class="ffp-hint" data-testid="record-ledger">
                  {new Date(l.at).toLocaleString(locale.value)} · {t(`ledger.${l.kind}` as TextId)}{' '}
                  · {l.amount > 0 ? `+${l.amount}` : l.amount}
                </div>
              ))
            )}
          </>
        ) : null}
        {p ? <PersonalPaths p={p} /> : null}
        <h2>{t('records.archive')}</h2>
        {(p?.runArchive ?? []).length === 0 ? (
          <p class="ffp-hint">{t('records.archiveEmpty')}</p>
        ) : (
          (p?.runArchive ?? []).slice(0, 8).map((r) => (
            <div class="ffp-hint" data-testid="record-run">
              {new Date(r.endedAt).toLocaleString(locale.value)} · {contentName(r.contentId)} ·{' '}
              {t(`m26.mode.${r.mode}` as TextId)} · {difficultyName(r.difficulty)} ·{' '}
              {r.grade ?? '—'} · {r.heroes.map(heroName).join(' + ')}
              {r.labels.map((l) => ` · ${t(`m26.label.${l}` as TextId)}`).join('')}
            </div>
          ))
        )}
        <Button
          label={t('m26.archive')}
          detail={t('m26.archive.detail')}
          onPress={() => {
            shell.archiveFrom.value = 'records';
            shell.go('archive');
          }}
          testId="records-archive"
        />
        <p class="ffp-hint">{t('records.collection')}</p>
        <Button
          label={t('profile.view')}
          onPress={() => shell.go('profile')}
          testId="records-profile"
        />
        <Button label={t('common.back')} onPress={() => shell.go('village')} autofocus />
      </Panel>
    </Screen>
  );
}
