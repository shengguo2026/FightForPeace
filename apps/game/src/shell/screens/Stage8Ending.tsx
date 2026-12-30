import { useEffect, useRef, useState } from 'preact/hooks';
import {
  CREDITS,
  CREDITS_CHAPTERS,
  CREDITS_MUSIC,
  S8_CHOICE_ID,
  S8_PEACE_ANSWER,
  S8_PEACE_INVITATION,
  lastOrderEnds,
  peaceAccountability,
  peaceHomecoming,
  recordKaelAnswer,
  type CinematicDef,
  type CreditsChapter,
  type Stage8Answer,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../../media/audio';
import { Cinematic } from '../../media/Cinematic';
import { screenMusic } from '../../media/director';
import type { VoiceSettings } from '../../media/narration';
import { Stage8Choice } from '../../ui/Stage8Lab';
import { heroName, t, type TextId } from '../../text/i18n';
import type { Shell } from '../shell';
import { useNav } from '../hooks';
import { ART, Button } from '../ui';

/**
 * M40f (Stage 8 spec §21, §23, §24; §27.5, §27.6): the end of the campaign, after the last
 * custody. *The Last Order Ends* (the Final Accountability Review, with the run's inserts), the
 * three chapters of *Peace Is Built* with Kael's choice between chapter 2's invitation and its
 * answer (written to the profile once per playback; it changes nothing but that still and the
 * Chronicle note), the Campaign Completed page (KEYART-S8-FINALE) and the credits *Those Who
 * Built Peace*. Campaign Completed itself was committed with the clear, before the review played.
 */
type Step =
  { def: CinematicDef; answer?: true } | { choice: true } | { campaign: true } | { credits: true };

function steps(heroes: string[]): Step[] {
  return [
    { def: lastOrderEnds(heroes) },
    { def: peaceAccountability(heroes) },
    { def: S8_PEACE_INVITATION },
    { choice: true },
    { def: S8_PEACE_ANSWER, answer: true },
    { def: peaceHomecoming(heroes) },
    { campaign: true },
    { credits: true },
  ];
}

export function Stage8Ending({
  shell,
  state,
  ctx,
  voice,
  onDone,
}: {
  shell: Shell;
  state: StoryState;
  ctx: Parameters<typeof Cinematic>[0]['ctx'];
  voice?: VoiceSettings;
  onDone: () => void;
}) {
  const heroes = shell.chosenHeroes();
  const [list] = useState(() => steps(heroes));
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Stage8Answer | null>(null);
  // One playback writes Kael's answer once (§21: the profile keeps the latest).
  const playback = useRef({ written: false });
  const s = shell.active.value?.settings;
  const step = list[i];
  const next = () => (i + 1 < list.length ? setI(i + 1) : onDone());
  // Skip All jumps to the Campaign Completed page (the choice is never skipped silently: an
  // unanswered choice keeps the profile's earlier answer).
  const skipAll = () => setI(list.findIndex((x) => 'campaign' in x));
  if (!step) return null;
  if ('choice' in step)
    return (
      <Stage8Choice
        onPick={(a) => {
          setAnswer(a);
          audio.sfx('sfx.peace.choice', 'ui');
          if (!shell.active.value?.guest)
            shell.update((x) => void recordKaelAnswer(x, a, playback.current));
          next();
        }}
      />
    );
  if ('campaign' in step) return <CampaignCompleted shell={shell} onDone={next} />;
  if ('credits' in step) return <Stage8Credits shell={shell} onDone={next} />;
  const chosen = answer ?? (shell.active.value?.storyChoices[S8_CHOICE_ID] as Stage8Answer);
  // Without an answer (Skip All earlier), the answer still is skipped.
  if (step.answer && !chosen) {
    queueMicrotask(next);
    return null;
  }
  return (
    <Cinematic
      key={`${step.def.id}-${i}`}
      def={step.def}
      state={step.answer ? { ...state, [S8_CHOICE_ID]: chosen! } : state}
      stills={s?.cinematics === 'stills'}
      speakerLabels={s?.speakerLabels ?? true}
      ctx={ctx}
      testId="ending"
      title={t(`m22.chapter.${step.def.id.split('.').pop()}` as TextId)}
      {...(voice ? { voice } : {})}
      onDone={next}
      onSkipAll={skipAll}
    />
  );
}

/** M40f (§23, §27.6): Campaign Completed, on KEYART-S8-FINALE, with what the clear opened. */
export function CampaignCompleted({ shell, onDone }: { shell: Shell; onDone: () => void }) {
  useNav(onDone, (e) => {
    if (e.confirm || e.back) onDone();
    return true;
  });
  useEffect(() => {
    screenMusic.value = { cue: 'mus.stage8.peace', state: 'ending' };
    audio.sting('mus.stage8.sting.campaign');
    return () => void (screenMusic.value = null);
  }, []);
  void shell;
  return (
    <div
      data-testid="s8-campaign-completed"
      class="ffp-shell"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 41,
        pointerEvents: 'auto',
        background: `#0c1016 url(${ART('keyart-s8-finale')}) center / cover no-repeat`,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          margin: '0 0 6vh',
          padding: '18px 28px',
          maxWidth: '760px',
          textAlign: 'center',
          color: '#f3f0e8',
          background: 'rgba(8,10,14,0.72)',
          borderRadius: '10px',
        }}
      >
        <h1 class="ffp-title" style={{ margin: '0 0 8px' }}>
          {t('m40f.cc.title' as TextId)}
        </h1>
        <p style={{ font: '20px/1.5 system-ui, sans-serif', margin: '0 0 6px' }}>
          {t('m40f.cc.line1' as TextId)}
        </p>
        <p class="ffp-hint" style={{ margin: '0 0 12px' }}>
          {t('m40f.cc.line2' as TextId)}
        </p>
        <Button
          label={t('m40f.cc.continue' as TextId)}
          testId="s8-campaign-continue"
          autofocus
          onPress={onDone}
        />
      </div>
    </div>
  );
}

/** Seconds each credits chapter stays (the player can go on or back at any time). */
const CHAPTER_MS = 30_000;

/**
 * M40f (§24, §27.6): *Those Who Built Peace*, chaptered and accessible: one chapter at a time over
 * the credits backdrop (S8-CREDITS), the eight-family medley playing once; Next, Back and Skip by
 * mouse, keyboard or gamepad; each chapter moves on by itself after a while. The last chapter is
 * the postgame summary. Replayable from the Museum.
 */
export function Stage8Credits({ shell, onDone }: { shell: Shell; onDone: () => void }) {
  const [c, setC] = useState(0);
  // Up and down scroll a long chapter (the media chapter's batch list) by keyboard or gamepad.
  const panel = useRef<HTMLDivElement>(null);
  const chapter: CreditsChapter = CREDITS_CHAPTERS[c]!;
  const last = c === CREDITS_CHAPTERS.length - 1;
  const go = (d: number) => {
    const n = c + d;
    if (n >= CREDITS_CHAPTERS.length) onDone();
    else setC(Math.max(0, n));
  };
  useNav(onDone, (e) => {
    if (e.confirm || e.dir === 'right') go(1);
    else if (e.dir === 'left') go(-1);
    else if (e.dir === 'up' || e.dir === 'down')
      panel.current?.scrollBy({ top: e.dir === 'up' ? -120 : 120, behavior: 'smooth' });
    else if (e.back) onDone();
    return true;
  });
  useEffect(() => {
    screenMusic.value = { ...CREDITS_MUSIC };
    return () => void (screenMusic.value = null);
  }, []);
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
    if (last) return;
    const id = setTimeout(() => go(1), CHAPTER_MS);
    return () => clearTimeout(id);
  }, [c]);
  const p = shell.active.value;
  return (
    <div
      data-testid="s8-credits"
      class="ffp-shell"
      role="dialog"
      aria-label={t('m40f.credits.title' as TextId)}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 41,
        pointerEvents: 'auto',
        background: `#0c1016 url(${ART('s8-credits')}) center / cover no-repeat`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        ref={panel}
        aria-live="polite"
        style={{
          width: 'min(820px, 86vw)',
          maxHeight: '80vh',
          overflowY: 'auto',
          padding: '22px 30px',
          color: '#f3f0e8',
          background: 'rgba(8,10,14,0.74)',
          borderRadius: '10px',
          textAlign: 'center',
        }}
      >
        <div class="ffp-hint" style={{ letterSpacing: '0.08em' }}>
          {t('m40f.credits.title' as TextId)}
        </div>
        <h2 data-testid="s8-credits-chapter" style={{ margin: '6px 0 14px' }}>
          {t(`m40f.credits.chapter.${chapter}` as TextId)}
        </h2>
        {chapter === 'heroes' ? (
          <p style={{ font: '22px/1.7 system-ui, sans-serif' }}>
            {CREDITS.heroes.map((h) => heroName(h)).join(' · ')}
          </p>
        ) : null}
        {chapter === 'people' ? (
          <p style={{ font: '20px/1.7 system-ui, sans-serif' }}>
            {CREDITS.people.map((k) => t(k as TextId)).join(' · ')}
          </p>
        ) : null}
        {chapter === 'makers'
          ? CREDITS.roles.map((r) => (
              <p style={{ margin: '0 0 10px' }}>
                <span class="ffp-hint">{t(r.role as TextId)}</span>
                <br />
                <b style={{ fontSize: '20px' }}>{r.names.join(', ')}</b>
              </p>
            ))
          : null}
        {chapter === 'media' ? (
          <div data-testid="s8-credits-media" style={{ textAlign: 'left' }}>
            <p>
              {t('m40f.credits.mediaCounts' as TextId, {
                pictures: CREDITS.media.kinds.pictures ?? 0,
                clips: CREDITS.media.kinds.clips ?? 0,
                music: CREDITS.media.kinds.music ?? 0,
              })}
            </p>
            <p class="ffp-hint">{t('m40f.credits.use' as TextId)}</p>
            <ul style={{ margin: '6px 0', paddingLeft: '20px' }}>
              {CREDITS.media.tools.map((x) => (
                <li>
                  {x.tool}: {x.assets}
                </li>
              ))}
            </ul>
            <p class="ffp-hint" style={{ margin: '10px 0 4px' }}>
              {t('m40f.credits.batches' as TextId)}
            </p>
            <ul style={{ margin: 0, paddingLeft: '20px', columns: 2, fontSize: '14px' }}>
              {CREDITS.media.batches
                .filter((b) => b.from)
                .map((b) => (
                  <li style={{ breakInside: 'avoid' }}>
                    {b.title} ({b.from === b.to ? b.from : `${b.from} – ${b.to}`})
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
        {chapter === 'summary' ? (
          <div data-testid="s8-credits-summary">
            <p style={{ font: '20px/1.5 system-ui, sans-serif' }}>
              {t('m40f.credits.summary1' as TextId)}
            </p>
            <p>{t('m40f.credits.summary2' as TextId)}</p>
            <p class="ffp-hint">{t('m40f.challengeLater' as TextId)}</p>
            {p ? (
              <p class="ffp-hint">{t('m40f.credits.thanks' as TextId, { name: p.name })}</p>
            ) : null}
          </div>
        ) : null}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '14px' }}>
          {c > 0 ? (
            <Button
              label={t('m40f.credits.back' as TextId)}
              testId="s8-credits-back"
              onPress={() => go(-1)}
            />
          ) : null}
          <Button
            label={t(last ? 'm40f.credits.done' : ('m40f.credits.next' as TextId))}
            testId="s8-credits-next"
            autofocus
            onPress={() => go(1)}
          />
          {!last ? (
            <Button
              label={t('m40f.credits.skip' as TextId)}
              testId="s8-credits-skip"
              onPress={onDone}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
