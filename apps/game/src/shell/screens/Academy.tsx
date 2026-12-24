import { useState } from 'preact/hooks';
import {
  CHEATS,
  HEROES,
  type AcademyRouteDef,
  type ActionDef,
  type LessonDef,
  type LessonGoal,
  type RecipeStep,
} from '@ffp/sim';
import {
  ACADEMY_ROUTES,
  AC_F01,
  AC_F01_STILL,
  AC_THE_YARD_OPENS,
  AC_TWO_PATHS,
  TWO_PATHS_SEEN,
  LIANG_EXPRESSION,
  MY_COMBOS_CAP,
  STORE,
  YARD_OPENS_SEEN,
  academyCourses,
  deleteCombo,
  guestBeforeUnlock,
  liangLine,
  packageTag,
  paysCredits,
  renameCombo,
  routeOfLesson,
  storyRevealed,
  practiceHeroes,
  guestFacts,
} from '@ffp/platform';
import type { PromptContext } from '@ffp/platform';
import { PromptText } from '../../ui/InputPrompt';
import { moveInputText } from '../../text/en';
import { dt, heroName, locale, stageName, t, type TextId } from '../../text/i18n';
import { lessonDef, type LessonView } from '../../academy/runner';
import type { Shell } from '../shell';
import { PICKER_ROSTER } from '../shell';
import { useNav } from '../hooks';
import { ART, Button, Choice, Panel, Screen } from '../ui';
import { Chapters } from './PlayFlow';
import { MissionTitleLoop } from './MissionLoop';

/** Player 1's prompt context (current bindings and device). */
export function ctx0(shell: Shell): PromptContext | undefined {
  return shell.lab.players.value[0]?.ctx;
}

/** The input of a move as prompt tokens, drawn with the player's current bindings. */
export function actionInput(a: ActionDef): string {
  return moveInputText(a.context, a.dir < 0 ? 0 : a.dir);
}

const actionName = (hero: string, a: ActionDef) => dt(`hero.${hero}.action.${a.id}`, a.name);

/** A list of recipe steps, each with its move name and input for the player's bindings. */
export function StepList({
  hero,
  steps,
  ctx,
  done = 0,
  testId,
}: {
  hero: string;
  steps: readonly RecipeStep[];
  ctx: PromptContext | undefined;
  done?: number;
  testId?: string;
}) {
  const kit = HEROES.find((h) => h.id === hero)!;
  let k = 0;
  return (
    <ol style={{ margin: '4px 0', paddingLeft: '22px' }} data-testid={testId}>
      {steps.map((s) => {
        if (s.jump)
          return (
            <li class="ffp-hint">
              {t('academy.jumpChase')} {ctx ? <PromptText text="{action:Jump}" ctx={ctx} /> : null}
            </li>
          );
        k += 1;
        const a = s.any.map((i) => kit.actions[i]!).filter(Boolean);
        return (
          <li style={{ opacity: k <= done ? 0.55 : 1 }} data-testid="step">
            {k <= done ? '✓ ' : ''}
            {a.map((x) => actionName(hero, x)).join(' / ')} ·{' '}
            {ctx && a[0] ? <PromptText text={actionInput(a[0])} ctx={ctx} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

const STATE_KEY: Record<string, TextId> = {
  available: 'academy.state.available',
  practiced: 'academy.state.practiced',
  certified: 'academy.state.certified',
  mastered: 'academy.state.mastered',
};

/** M35a: the guests who saw *The Yard Opens* this session (guests see it every session). */
let guestSawYard = false;

/** M35b: the guests who saw *Two Paths* this session. */
let guestSawTwoPaths = false;

/** M35a: whether *The Yard Opens* plays on this Academy visit (the first of a profile). */
function yardOpensDue(shell: Shell): boolean {
  const p = shell.active.value;
  if (!p) return false;
  if (p.guest) return !guestSawYard;
  return !p.campaign.whatsNewSeen.includes(YARD_OPENS_SEEN);
}

/** M35b: whether *Two Paths* plays before a lesson of its course (the first one opened). */
function twoPathsDue(shell: Shell): boolean {
  const p = shell.active.value;
  if (!p) return false;
  if (p.guest) return !guestSawTwoPaths;
  return !p.campaign.whatsNewSeen.includes(TWO_PATHS_SEEN);
}

/** Records that a film was seen (a Guest: for this session). */
function markSeen(shell: Shell, flag: string): void {
  const me = shell.active.value;
  if (!me) return;
  if (me.guest) {
    if (flag === YARD_OPENS_SEEN) guestSawYard = true;
    else guestSawTwoPaths = true;
    return;
  }
  if (!me.campaign.whatsNewSeen.includes(flag))
    shell.update((x) => {
      if (!x.campaign.whatsNewSeen.includes(flag)) x.campaign.whatsNewSeen.push(flag);
    });
}

/**
 * M35b: a lesson's display name; an Acquisition Challenge is named after the technique it
 * grants (its move name in the player's language).
 */
export function lessonName(def: LessonDef): string {
  const item = def.grants ? STORE.find((s) => s.id === def.grants) : undefined;
  if (item) {
    const a = HEROES.find((h) => h.id === item.hero)?.actions.find((x) => x.id === item.action);
    const move = a ? actionName(item.hero!, a) : item.id;
    return t('m35b.acquisition.name', { move });
  }
  return dt(`${def.id}.name`, def.name);
}

/** M35a: a package tag (`First Steps`, `Stage 2`, …), falling back to the route's own name. */
export function packageName(route: AcademyRouteDef): string {
  return dt(`academy.package.${packageTag(route)}`, route.name);
}

/** M35a: the course screen's backdrop: the AC-F01 loop over its start still. */
export function AcademyLoop({ shell }: { shell: Shell }) {
  return <MissionTitleLoop shell={shell} loop={AC_F01} testId="ac-f01-loop" />;
}

/** M35a (AC-5): the lesson hero rule shown in the detail panel. */
function heroRule(shell: Shell, def: LessonDef): string {
  const me = shell.active.value;
  if (def.hero) return t('academy.heroRule.fixed', { hero: heroName(def.hero) });
  if (def.heroes && def.heroes.length > 0)
    return t('academy.heroRule.list', { heroes: def.heroes.map(heroName).join(', ') });
  const guest = shell.academy.heroesOf(def).find((h) => guestBeforeUnlock(me, h));
  return guest ? t('academy.heroRule.guest', { hero: heroName(guest) }) : t('academy.heroRule.any');
}

/**
 * The Academy (M35a, AC-1): seven course sections in spec order, built from each lesson's
 * course; inside a section the lessons follow package order with a package tag. A closed
 * package's lessons stay hidden, and a course with no open lesson says what opens it. Free
 * Practice, My Combos, the Move List and the Training Lab follow; *The Yard Opens* plays on
 * the first visit and can be watched again from its entry.
 */
export function AcademyScreen({ shell }: { shell: Shell }) {
  void locale.value;
  // M35b: which film plays: *The Yard Opens* on the first visit, *Two Paths* before the first
  // lesson of its course (then that lesson starts), or either again from its entry.
  const [film, setFilm] = useState<{ yard: boolean; then: string | null } | null>(() =>
    yardOpensDue(shell) ? { yard: true, then: null } : null,
  );
  if (film)
    return (
      <Chapters
        shell={shell}
        defs={[film.yard ? AC_THE_YARD_OPENS : AC_TWO_PATHS]}
        testId={film.yard ? 'yard-opens' : 'two-paths'}
        onDone={() => {
          markSeen(shell, film.yard ? YARD_OPENS_SEEN : TWO_PATHS_SEEN);
          setFilm(null);
          if (film.then) shell.academy.startLesson(film.then);
        }}
      />
    );
  return (
    <AcademyCourses
      shell={shell}
      watch={(yard) => setFilm({ yard, then: null })}
      start={(id) => {
        if (routeOfLesson(id, ACADEMY_ROUTES)?.id === 'academy.two-paths' && twoPathsDue(shell))
          setFilm({ yard: false, then: id });
        else shell.academy.startLesson(id);
      }}
    />
  );
}

/** The course screen itself (its own component, so its navigation layer sits under a film). */
function AcademyCourses({
  shell,
  watch,
  start,
}: {
  shell: Shell;
  watch: (yard: boolean) => void;
  start: (lesson: string) => void;
}) {
  useNav(() => shell.go('village'));
  const set = shell.practice.value;
  const me = shell.active.value;
  const heroOptions = practiceHeroes(me, PICKER_ROSTER, guestFacts(me)).map((h) => ({
    value: h,
    label: heroName(h),
  }));
  const [focus, setFocus] = useState<string | null>(null);
  const def = focus ? lessonDef(focus) : undefined;
  const route = def ? routeOfLesson(def.id, ACADEMY_ROUTES) : undefined;
  const stage2 = shell.academy.packageOpen('academy.stage2');
  const stage3 = shell.academy.packageOpen('academy.stage3');
  const open = (r: AcademyRouteDef) => shell.academy.packageOpen(r.id);
  const sections = academyCourses(ACADEMY_ROUTES);
  const revealed = storyRevealed(me, 'stage5');
  let first = true;
  return (
    <Screen bg={ART(AC_F01_STILL)} dim align="start" testId="academy">
      <AcademyLoop shell={shell} />
      <div class="ffp-row" style={{ width: '88vw', alignItems: 'flex-start' }}>
        <Panel style={{ width: '560px', maxHeight: '88vh', overflow: 'auto' }}>
          <h1 class="ffp-title">{t('academy.title')}</h1>
          <Choice
            label={t('academy.hero')}
            value={set.hero}
            options={heroOptions}
            testId="academy-hero"
            onChange={(hero) => (shell.practice.value = { ...set, hero, trial: [] })}
          />
          {sections.map((sec) => {
            const shown = sec.lessons.filter((x) => open(x.route));
            const closed = sec.lessons.find((x) => !open(x.route));
            return (
              <div data-testid={`academy-course-${sec.course}`} data-count={shown.length}>
                <h2 style={{ margin: '12px 0 4px' }}>
                  {t(`academy.courseName.${sec.course}` as TextId)}
                </h2>
                {shown.length === 0 ? (
                  <p class="ffp-hint" data-testid={`academy-course-${sec.course}-empty`}>
                    {closed
                      ? t('academy.courseOpens', { name: packageName(closed.route) })
                      : t('academy.courseLater')}
                  </p>
                ) : null}
                {shown.map(({ lesson: l, route: r }) => {
                  const auto = first;
                  first = false;
                  return (
                    <Button
                      label={lessonName(l)}
                      detail={`${packageName(r)}${l.hero ? ` · ${heroName(l.hero)}` : ''}`}
                      mark={t(STATE_KEY[shell.academy.stateOf(l.id)]!)}
                      testId={`lesson-${l.id.split('.').pop()}`}
                      autofocus={auto}
                      onFocus={() => setFocus(l.id)}
                      onPress={() => start(l.id)}
                    />
                  );
                })}
              </div>
            );
          })}
          <h2 style={{ margin: '12px 0 4px' }}>{t('academy.more')}</h2>
          <Button
            label={t('academy.practice')}
            detail={t('academy.practiceDetail')}
            testId="academy-practice"
            onFocus={() => setFocus(null)}
            onPress={() => shell.go('practiceSetup')}
          />
          <Button
            label={t('academy.combos')}
            detail={t('academy.combosDetail', {
              n: shell.active.value?.progress.combos.length ?? 0,
              max: MY_COMBOS_CAP,
            })}
            testId="academy-combos"
            onFocus={() => setFocus(null)}
            onPress={() => shell.go('combos')}
          />
          <Button
            label={t('m21.moveList')}
            detail={t('m21.moveListDetail')}
            testId="academy-movelist"
            onFocus={() => setFocus(null)}
            onPress={() => shell.go('movelist')}
          />
          <Button
            label={t('academy.yardOpens')}
            detail={t('academy.yardOpensDetail')}
            testId="academy-yard-opens"
            onFocus={() => setFocus(null)}
            onPress={() => watch(true)}
          />
          {open(ACADEMY_ROUTES.find((r) => r.id === 'academy.two-paths')!) ? (
            <Button
              label={t('m35b.twoPaths')}
              detail={t('m35b.twoPathsDetail')}
              testId="academy-two-paths"
              onFocus={() => setFocus(null)}
              onPress={() => watch(false)}
            />
          ) : null}
          {stage2 ? (
            <Button
              label={t('m21.whatsNewTitle')}
              detail={t('m21.whatsNewDetail')}
              testId="academy-whats-new"
              onFocus={() => setFocus(null)}
              onPress={() => shell.openWhatsNew('stage2', 'academy', true)}
            />
          ) : null}
          {stage3 ? (
            <Button
              label={`${t('m21.whatsNewTitle')} · ${stageName('stage3')}`}
              detail={t('m28.whatsNewDetail')}
              testId="academy-whats-new-s3"
              onFocus={() => setFocus(null)}
              onPress={() => shell.openWhatsNew('stage3', 'academy', true)}
            />
          ) : null}
          <Button
            label={t('academy.lab')}
            detail={t('menu.academyDetail')}
            testId="academy-lab"
            onFocus={() => setFocus(null)}
            onPress={() => shell.openLab()}
          />
          <Button label={t('common.back')} onPress={() => shell.go('village')} />
        </Panel>
        <Panel style={{ flex: 1, marginLeft: 'auto', maxWidth: '520px' }} testId="academy-detail">
          {def ? (
            <>
              <h2 style={{ marginTop: 0 }}>{lessonName(def)}</h2>
              <p data-testid="lesson-course">
                <b>{t(`academy.courseName.${def.course}` as TextId)}</b>
                {' · '}
                {t(`academy.course.${def.course}` as TextId)}
              </p>
              {route ? (
                <p class="ffp-hint" data-testid="lesson-package">
                  {t('academy.packageLabel', { name: packageName(route) })}
                </p>
              ) : null}
              <p data-testid="lesson-hero">{heroRule(shell, def)}</p>
              {!def.hero ? (
                <p class="ffp-hint" data-testid="lesson-hero-picked">
                  {t('academy.heroRule.picked', { hero: heroName(shell.academy.heroFor(def)) })}
                </p>
              ) : null}
              <p class="ffp-hint" data-testid="lesson-place">
                {shell.academy.inYard(def) ? t('academy.placeYard') : t('academy.placeRoom')}
              </p>
              {def.drill && ctx0(shell) ? (
                <p data-testid="lesson-drill">
                  <PromptText text={t(GOAL_KEY[def.guided[0]!])} ctx={ctx0(shell)!} />
                </p>
              ) : null}
              {def.partner ? (
                <p class="ffp-hint" data-testid="lesson-partner">
                  {t('m35b.partner')}
                </p>
              ) : null}
              {def.grants ? (
                <p class="ffp-hint" data-testid="lesson-acquisition">
                  {t('m35b.acquisition.detail')}
                </p>
              ) : null}
              <p class="ffp-hint">{t('academy.phases')}</p>
              {paysCredits(route) ? (
                <p class="ffp-hint">{t('academy.rewards', { certified: 100, mastered: 150 })}</p>
              ) : (
                <p class="ffp-hint" data-testid="lesson-no-credits">
                  {t('academy.noCredits')}
                </p>
              )}
            </>
          ) : (
            <>
              <p>{t('academy.intro')}</p>
              <p class="ffp-hint" data-testid="academy-liang">
                {revealed ? t('academy.liang.full') : t('academy.liang.short')}
              </p>
            </>
          )}
        </Panel>
      </div>
    </Screen>
  );
}

const GOAL_KEY: Record<LessonGoal, TextId> = {
  walk: 'lesson.goal.walk',
  jump: 'lesson.goal.jump',
  dash: 'lesson.goal.dash',
  recipe: 'lesson.goal.recipe',
  guard: 'lesson.goal.guard',
  exact: 'lesson.goal.exact',
  counter: 'lesson.goal.counter',
  special: 'lesson.goal.special',
  ultimate: 'lesson.goal.ultimate',
  reciprocal: 'm21.goal.reciprocal',
  teamFinisher: 'm21.goal.teamFinisher',
  pursuitControl: 'm21.goal.pursuitControl',
  pursuitSave: 'm21.goal.pursuitSave',
  firearmShot: 'm21.goal.firearmShot',
  grenadeReturn: 'm21.goal.grenadeReturn',
  disarm: 'm21.goal.disarm',
  repair: 'm21.goal.repair',
  containerOpen: 'm21.goal.containerOpen',
  callBreak: 'm21.goal.callBreak',
  breachStop: 'm21.goal.breachStop',
  rescue: 'm28.goal.rescue',
  redirect: 'm28.goal.redirect',
  interrupt: 'm31c.goal.interrupt',
  escape: 'm31c.goal.escape',
  breaker: 'm31c.goal.breaker',
  depth: 'm35.goal.depth',
  pickup: 'm35.goal.pickup',
  eat: 'm35.goal.eat',
  aerial: 'm35.goal.aerial',
  low: 'm35.goal.low',
  ground: 'm35.goal.ground',
  throw: 'm35.goal.throw',
  weaponHit: 'm35.goal.weaponHit',
  technique: 'm35.goal.technique',
  // M35b: the package goals.
  impact: 'm35b.goal.impact',
  fragment: 'm35b.goal.fragment',
  hazardGuard: 'm35b.goal.hazardGuard',
  coopRedirect: 'm35b.goal.coopRedirect',
  handoff: 'm35b.goal.handoff',
  stabilize: 'm35b.goal.stabilize',
  shelter: 'm35b.goal.shelter',
  debrisRedirect: 'm35b.goal.debrisRedirect',
  evacuate: 'm35b.goal.evacuate',
  restrain: 'm35b.goal.restrain',
  hookControl: 'm35b.goal.hookControl',
  gateInterrupt: 'm35b.goal.gateInterrupt',
  barrierClear: 'm35b.goal.barrierClear',
  caseRecover: 'm35b.goal.caseRecover',
  repairGuard: 'm35b.goal.repairGuard',
  safeDismount: 'm35b.goal.safeDismount',
  // M37d: the Survey Recovery Drill goals.
  caseVerify: 'm37d.goal.caseVerify',
  caseTag: 'm37d.goal.caseTag',
  caseIntact: 'm37d.goal.caseIntact',
  groupClear: 'm37d.goal.groupClear',
  liftStop: 'm37d.goal.liftStop',
};

const PHASE_KEY: Record<string, TextId> = {
  demo: 'lesson.phase.demo',
  guided: 'lesson.phase.guided',
  trial: 'lesson.phase.trial',
  mastery: 'lesson.phase.mastery',
  done: 'lesson.phase.done',
};

/**
 * M35a (AC-9): Master Liang in the lesson panel of a yard lesson: his face (the expression of
 * the phase, or the encouraging one after a missed attempt) and one line per phase. Drill
 * packages show no speaker.
 */
function LiangSays({ phase, retry }: { phase: LessonView['phase']; retry: boolean }) {
  const mood = retry && (phase === 'trial' || phase === 'mastery') ? 'retry' : phase;
  const cell = LIANG_EXPRESSION[mood];
  return (
    <div
      style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '6px 0' }}
      data-testid="lesson-liang"
      data-mood={mood}
    >
      <div
        aria-hidden="true"
        style={{
          width: '72px',
          height: '72px',
          flex: '0 0 72px',
          borderRadius: '8px',
          backgroundImage: `url(${ART('expressions-ac-liang')})`,
          backgroundSize: '300% 200%',
          backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 100}%`,
          backgroundColor: 'rgba(0,0,0,0.25)',
        }}
      />
      <div>
        <div class="ffp-hint">{t('academy.liang.name')}</div>
        <div data-testid="lesson-liang-line">{t(liangLine(mood) as TextId)}</div>
      </div>
    </div>
  );
}

/** The lesson panel over live practice: phase, goals and the inputs for this player. */
export function LessonHud({ shell }: { shell: Shell }) {
  void locale.value;
  const v = shell.academy.lesson.value;
  const ctx = ctx0(shell);
  if (!v || !ctx) return null;
  const def = lessonDef(v.lesson)!;
  const kit = HEROES.find((h) => h.id === v.hero)!;
  const recipe = def.recipe ?? def.demo;
  const r = recipe ? kit.recipes.find((x) => x.id === recipe) : undefined;
  const nextId = v.phase === 'done' ? shell.academy.nextLessonId() : null;
  const next = nextId ? lessonDef(nextId) : undefined;
  return (
    <div class="ffp-hud" data-testid="lesson-hud">
      <div
        class="ffp-panel"
        style={{
          position: 'absolute',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '620px',
          padding: '12px 18px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
          <b>{lessonName(def)}</b>
          <span data-testid="lesson-phase" data-phase={v.phase}>
            {t(PHASE_KEY[v.phase]!)}
          </span>
        </div>
        {v.yard ? <LiangSays phase={v.phase} retry={v.timeouts > 0} /> : null}
        {v.phase === 'demo' ? (
          <p style={{ margin: '6px 0' }} data-testid="lesson-demo">
            <PromptText text={t('lesson.demoHint')} ctx={ctx} />
          </p>
        ) : v.phase === 'done' ? (
          <p style={{ margin: '6px 0' }}>
            <PromptText text={t('lesson.doneHint')} ctx={ctx} />
            {next ? (
              <>
                <br />
                <span data-testid="lesson-next-hint">
                  <PromptText text={t('m21.nextHint', { name: lessonName(next) })} ctx={ctx} />
                </span>
              </>
            ) : null}
          </p>
        ) : (
          <>
            {v.count > 1 ? (
              <div class="ffp-hint" data-testid="lesson-count">
                {t('lesson.count', { done: v.done, count: v.count })}
                {v.left !== null ? ` · ${t('lesson.left', { s: v.left })}` : ''}
              </div>
            ) : v.left !== null ? (
              <div class="ffp-hint">{t('lesson.left', { s: v.left })}</div>
            ) : null}
            <ul style={{ margin: '6px 0', paddingLeft: '20px' }}>
              {v.goals.map((g) => (
                <li data-testid={`lesson-goal-${g}`} data-met={v.met.includes(g) ? 'yes' : 'no'}>
                  {v.met.includes(g) ? '✓ ' : ''}
                  <PromptText text={t(GOAL_KEY[g])} ctx={ctx} />
                </li>
              ))}
            </ul>
          </>
        )}
        {r && v.phase !== 'done' ? (
          <StepList hero={v.hero} steps={r.steps} ctx={ctx} testId="lesson-steps" />
        ) : null}
        <div class="ffp-hint">
          <PromptText text={t('lesson.pauseHint')} ctx={ctx} />
        </div>
      </div>
    </div>
  );
}

/** Free Practice set-up: hero, technique trials (no Credits needed) and Cheat Practice. */
export function PracticeSetupScreen({ shell }: { shell: Shell }) {
  void locale.value;
  useNav(() => shell.go('academy'));
  const set = shell.practice.value;
  const owned = shell.active.value?.progress.owned ?? [];
  const techniques = STORE.filter((s) => s.group === 'technique' && s.hero === set.hero);
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  const kit = HEROES.find((h) => h.id === set.hero)!;
  return (
    <Screen bg={ART(AC_F01_STILL)} dim align="start" testId="practice-setup">
      <AcademyLoop shell={shell} />
      <Panel style={{ width: '760px', maxHeight: '88vh', overflow: 'auto' }}>
        <h1 class="ffp-title">{t('academy.practice')}</h1>
        <Choice
          label={t('academy.hero')}
          value={set.hero}
          options={practiceHeroes(
            shell.active.value,
            PICKER_ROSTER,
            guestFacts(shell.active.value),
          ).map((h) => ({
            value: h,
            label: heroName(h),
          }))}
          onChange={(hero) => (shell.practice.value = { ...set, hero, trial: [] })}
          autofocus
        />
        <h2 style={{ margin: '10px 0 2px' }}>{t('practice.trials')}</h2>
        <p class="ffp-hint">{t('practice.trialsHint')}</p>
        {techniques.map((s) => {
          const a = kit.actions.find((x) => x.id === s.action)!;
          return (
            <Button
              label={actionName(set.hero, a)}
              testId={`trial-${s.action}`}
              detail={owned.includes(s.id) ? t('store.owned') : t('practice.notOwned')}
              mark={set.trial.includes(s.id) ? '✓' : ''}
              onPress={() => (shell.practice.value = { ...set, trial: toggle(set.trial, s.id) })}
            />
          );
        })}
        <h2 style={{ margin: '10px 0 2px' }}>{t('practice.cheats')}</h2>
        <p class="ffp-hint">{t('practice.cheatsHint')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          {CHEATS.filter((c) => c.active).map((c) => (
            <Button
              label={t(`cheat.${c.code}.name` as TextId)}
              testId={`practice-cheat-${c.code}`}
              mark={set.cheats.includes(c.code) ? '✓' : ''}
              onPress={() =>
                (shell.practice.value = { ...set, cheats: toggle(set.cheats, c.code) })
              }
            />
          ))}
        </div>
        <Button
          label={t('practice.start')}
          testId="practice-start"
          onPress={() => shell.academy.startPractice()}
        />
        <Button label={t('common.back')} onPress={() => shell.go('academy')} />
      </Panel>
    </Screen>
  );
}

/** Free Practice over live play: the last recorded combo and the playback state. */
export function PracticeHud({ shell }: { shell: Shell }) {
  void locale.value;
  const v = shell.academy.practice.value;
  const last = shell.academy.lastCombo.value;
  const ctx = ctx0(shell);
  if (!v || !ctx) return null;
  const kit = HEROES.find((h) => h.id === (last?.hero ?? v.hero))!;
  return (
    <div class="ffp-hud" data-testid="practice-hud">
      <div
        class="ffp-panel"
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          width: '430px',
          padding: '12px 16px',
        }}
      >
        <b>{v.playing ? t('practice.playing', { name: v.playing }) : t('academy.practice')}</b>
        {v.cheats.length > 0 ? (
          <div data-testid="practice-cheat-label" style={{ color: '#ffb36b' }}>
            {t('practice.cheatLabel')}
          </div>
        ) : null}
        {v.playing && v.yourTurn ? (
          <div data-testid="practice-your-turn">
            {t('practice.yourTurn')} {v.performed > 0 ? `✓ ×${v.performed}` : ''}
          </div>
        ) : null}
        {last ? (
          <div data-testid="practice-last">
            <div class="ffp-hint">
              {t('practice.last', { hits: last.hits, damage: last.damage })}
            </div>
            <ol style={{ margin: '2px 0', paddingLeft: '20px' }}>
              {last.steps.map((s) => {
                if (s === 'jump') return <li class="ffp-hint">{t('academy.jumpChase')}</li>;
                const a = kit.actions.find((x) => x.id === s);
                return a ? (
                  <li>
                    {actionName(kit.id, a)} · <PromptText text={actionInput(a)} ctx={ctx} />
                  </li>
                ) : null;
              })}
            </ol>
            <div class="ffp-hint">
              <PromptText text={t('practice.saveHint')} ctx={ctx} />
            </div>
          </div>
        ) : (
          <div class="ffp-hint">{t('practice.recordHint')}</div>
        )}
      </div>
    </div>
  );
}

/** My Combos: saved recipes with their inputs for the current bindings; watch, rename, delete. */
export function CombosScreen({ shell }: { shell: Shell }) {
  void locale.value;
  useNav(() => shell.go('academy'));
  const p = shell.active.value;
  const combos = p?.progress.combos ?? [];
  const ctx = ctx0(shell);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [name, setName] = useState('');
  return (
    <Screen bg={ART(AC_F01_STILL)} dim align="start" testId="combos">
      <AcademyLoop shell={shell} />
      <Panel style={{ width: '820px', maxHeight: '88vh', overflow: 'auto' }}>
        <h1 class="ffp-title">{t('academy.combos')}</h1>
        <p class="ffp-hint">{t('combos.hint', { n: combos.length, max: MY_COMBOS_CAP })}</p>
        {combos.length === 0 ? <p data-testid="combos-empty">{t('combos.empty')}</p> : null}
        {combos.map((c) => {
          const kit = HEROES.find((h) => h.id === c.hero)!;
          return (
            <div
              class="ffp-panel"
              style={{ margin: '8px 0', padding: '10px 14px' }}
              data-testid="combo"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <b data-testid="combo-name">{c.name}</b>
                <span class="ffp-hint">
                  {heroName(c.hero)} · {t('practice.last', { hits: c.hits, damage: c.damage })}
                </span>
              </div>
              {c.cheats.length > 0 ? (
                <div class="ffp-hint" style={{ color: '#ffb36b' }}>
                  {t('practice.cheatLabel')}
                </div>
              ) : null}
              {c.needs.length > 0 ? (
                <div class="ffp-hint">
                  {t('combos.needs', {
                    moves: c.needs
                      .map((n) => STORE.find((s) => s.id === n))
                      .map((s) => {
                        const a = kit.actions.find((x) => x.id === s?.action);
                        return a ? actionName(c.hero, a) : '';
                      })
                      .join(', '),
                  })}
                </div>
              ) : null}
              <ol style={{ margin: '4px 0', paddingLeft: '22px' }}>
                {c.steps.map((s) => {
                  if (s === 'jump') return <li class="ffp-hint">{t('academy.jumpChase')}</li>;
                  const a = kit.actions.find((x) => x.id === s);
                  return a ? (
                    <li data-testid="combo-step">
                      {actionName(c.hero, a)} ·{' '}
                      {ctx ? <PromptText text={actionInput(a)} ctx={ctx} /> : null}
                    </li>
                  ) : null;
                })}
              </ol>
              {renaming === c.id ? (
                <div class="ffp-row" style={{ alignItems: 'center' }}>
                  <input
                    data-nav
                    data-testid="combo-rename-input"
                    value={name}
                    maxLength={40}
                    onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
                    style={{ font: 'inherit', padding: '6px 10px', borderRadius: '6px', flex: 1 }}
                  />
                  <Button
                    label={t('combos.save')}
                    testId="combo-rename-save"
                    onPress={() => {
                      shell.update((x) => renameCombo(x, c.id, name.trim()));
                      setRenaming(null);
                    }}
                  />
                </div>
              ) : (
                <div class="ffp-row">
                  <Button
                    label={t('combos.watch')}
                    testId="combo-watch"
                    onPress={() => shell.academy.playCombo(c.id)}
                  />
                  <Button
                    label={t('combos.rename')}
                    testId="combo-rename"
                    onPress={() => {
                      setName(c.name);
                      setRenaming(c.id);
                    }}
                  />
                  <Button
                    label={t('combos.delete')}
                    testId="combo-delete"
                    onPress={() => shell.update((x) => deleteCombo(x, c.id))}
                  />
                </div>
              )}
            </div>
          );
        })}
        <Button
          label={t('common.back')}
          onPress={() => shell.go('academy')}
          autofocus={combos.length === 0}
        />
      </Panel>
    </Screen>
  );
}
