import { signal } from '@preact/signals';
import type { PkRecord } from '@ffp/sim';
import { useEffect, useRef } from 'preact/hooks';
import {
  STAGE8_AMBIENCE,
  STAGE8_MUSIC,
  STAGE8_STINGERS,
  S8_ARCHIVE_REVIEW,
  S8_CHOICE_CARDS,
  S8_CHOICE_OPTIONS,
  S8_EVACUATION_REVIEW,
  S8_LAB_RECORDS,
  S8_LEADER_CUSTODY_REVIEW,
  S8_PEACE_ANSWER,
  S8_PEACE_INVITATION,
  lastOrderEnds,
  mandateToProtect,
  peaceAccountability,
  peaceHomecoming,
  stage8LabState,
  stage8State,
  type CinematicDef,
  type Stage8Answer,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { Stage8Briefing } from '../shell/screens/Stage8Briefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';

/**
 * One step of what the panel plays: a sequence (with the record's story state), or Kael's choice
 * card between the invitation and the answer.
 */
type Step = { def: CinematicDef; state?: StoryState } | { choice: true };

/** The record the reviews and the ending read, the steps left to play, and the briefing. */
const record = signal(S8_LAB_RECORDS[0]!.id);
const queue = signal<Step[]>([]);
const answer = signal<Stage8Answer | null>(null);
const briefing = signal(false);

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};
const PREFIX = 'mus.stage8.'.length;
const AMB = 'amb.stage8.'.length;

/**
 * M40c: a Lab room's review at its boundary (the room cleared): the Archive Review or the Leader
 * Custody Review, with the story state of the room's own record.
 */
export function playStage8Review(kind: 'archive' | 'leader', r: PkRecord): void {
  const def = kind === 'archive' ? S8_ARCHIVE_REVIEW : S8_LEADER_CUSTODY_REVIEW;
  queue.value = [{ def, state: stage8State(r) }];
}

/**
 * M40f: the stage's review transitions (§3). The game holds the simulation while one plays; the
 * hook lets it go on once the review ended, was skipped (its recap first) or closed. Over Wi-Fi
 * nothing holds: the recap line is shown instead of the stills.
 */
export const s8StageHooks = { endReview: () => {} };
type ReviewKind = 'evacuation' | 'archive' | 'leader';
const stageReview = signal<{ kind: ReviewKind; recap: boolean; hold: boolean } | null>(null);
const REVIEW_DEF: Readonly<Record<ReviewKind, CinematicDef>> = {
  evacuation: S8_EVACUATION_REVIEW,
  archive: S8_ARCHIVE_REVIEW,
  leader: S8_LEADER_CUSTODY_REVIEW,
};
export function playStage8StageReview(kind: ReviewKind, r: PkRecord, hold: boolean): void {
  stageReview.value = { kind, recap: !hold, hold };
  if (hold) queue.value = [{ def: REVIEW_DEF[kind], state: stage8State(r) }];
}
/** Which review is on screen (e2e and the pause menu). */
export function stage8ReviewOpen(): ReviewKind | null {
  return stageReview.value?.kind ?? null;
}
function endStageReview(): void {
  const held = !!stageReview.value?.hold;
  stageReview.value = null;
  queue.value = [];
  if (held) s8StageHooks.endReview();
}

function ReviewRecap({ kind, onDone }: { kind: ReviewKind; onDone: () => void }) {
  return (
    <div
      data-testid="s8-review-recap"
      class="ffp-shell ffp-subtitle-bg"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
        background: 'rgba(0,0,0,0.75)',
      }}
    >
      <div style={{ maxWidth: '720px', color: '#fff', textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 12px' }}>{t(`m40f.review.${kind}.title` as TextId)}</h2>
        <p style={{ font: '20px/1.5 system-ui, sans-serif' }}>
          {t(`m40f.review.${kind}.recap` as TextId)}
        </p>
        <button
          type="button"
          class="ffp-btn"
          style={{ width: 'auto' }}
          data-testid="s8-review-continue"
          onClick={onDone}
        >
          {t('m40f.review.continue' as TextId)}
        </button>
      </div>
    </div>
  );
}

/** *Peace Is Built* in its three chapters, Kael's choice between chapter 2's two halves. */
function peaceSteps(heroes: string[]): Step[] {
  return [
    { def: peaceAccountability(heroes) },
    { def: S8_PEACE_INVITATION },
    { choice: true },
    { def: S8_PEACE_ANSWER },
    { def: peaceHomecoming(heroes) },
  ];
}

/**
 * M40a: the Lab's *Stage 8* panel (plan decisions 5–8). It plays *Mandate to Protect*, the three
 * reviews, *The Last Order Ends* with the chosen sample record's inserts and *Peace Is Built*
 * with Kael's choice, with the Lab players' heroes (only the five Stage 8 heroes speak; Kael
 * speaks when none is chosen); the briefing preview; every cue state and stinger of *Strength in
 * Service of Peace*; and the seven ambience beds. The Lab's choice is never written to a profile
 * (review 34 check 13): it lives in this panel only.
 */
export function Stage8Panel({ players }: { players: PlayerView[] }) {
  const listen = labListen.value;
  const heroes = [...new Set(players.map((p) => p.heroId))];
  const state = () => stage8LabState(record.value).state;
  const button = (label: string, testId: string, run: () => void, on = false) => (
    <button
      data-testid={testId}
      style={{ marginRight: '4px', marginTop: '4px', fontWeight: on ? 700 : 400 }}
      onClick={blurred(() => {
        audio.unlock();
        run();
      })}
    >
      {label}
    </button>
  );
  return (
    <div
      data-testid="lab-stage8"
      style={{
        background: 'rgba(0,0,0,0.6)',
        color: '#fff',
        padding: '8px 10px',
        font: '12px/1.4 monospace',
        borderRadius: '6px',
        maxWidth: '460px',
        pointerEvents: 'auto',
      }}
    >
      <div>{t('s8.lab.stills' as TextId)}</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('s8.lab.record' as TextId)}{' '}
        <select
          data-testid="s8-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {S8_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {t(`s8.lab.record.${r.id}` as TextId)} ({stage8LabState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button(t('s8.lab.opening' as TextId), 's8-play-opening', () => {
          queue.value = [{ def: mandateToProtect(heroes) }];
        })}
        {button(t('s8.lab.reviews' as TextId), 's8-play-reviews', () => {
          queue.value = [S8_EVACUATION_REVIEW, S8_ARCHIVE_REVIEW, S8_LEADER_CUSTODY_REVIEW].map(
            (def) => ({ def, state: state() }),
          );
        })}
        {button(t('s8.lab.ending' as TextId), 's8-play-ending', () => {
          queue.value = [{ def: lastOrderEnds(heroes), state: state() }];
        })}
        {button(t('s8.lab.peace' as TextId), 's8-play-peace', () => {
          answer.value = null;
          queue.value = peaceSteps(heroes);
        })}
        {button(t('s8.lab.briefing' as TextId), 's8-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        {t('s8.lab.music' as TextId)}
        {listen?.cue.startsWith('mus.stage8.')
          ? ` · ${listen.cue.slice(PREFIX)}/${listen.state}`
          : ''}
      </div>
      <div>
        {STAGE8_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `s8-music-${c.id.slice(PREFIX)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
      </div>
      <div style={{ marginTop: '4px' }}>{t('s8.lab.stingers' as TextId)}</div>
      <div>
        {Object.entries(STAGE8_STINGERS).map(([role, id]) =>
          button(t(`s8.caption.${role}` as TextId), `s8-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button(t('s8.lab.stop' as TextId), 's8-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>{t('s8.lab.ambience' as TextId)}</div>
      <div>
        {Object.values(STAGE8_AMBIENCE).map((id) => {
          const on = labAmbience.value === id;
          return button(
            id.slice(AMB),
            `s8-amb-${id.slice(AMB)}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

const ART = (asset: string) => `art/shell/s8-choice-${asset.slice('ui.s8.choice.'.length)}.webp`;

/**
 * Kael's choice (spec §21, §27.5): the invitation card above three text-free answer cards
 * (UI-S8-CHOICE), the words drawn by the game. A click, Enter, the arrows or a gamepad (the
 * d-pad or stick to move, A to pick) choose; nothing is written anywhere.
 */
export function Stage8Choice({ onPick }: { onPick: (a: Stage8Answer) => void }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cards = () => [...(root.current?.querySelectorAll('button') ?? [])];
    cards()[0]?.focus();
    const move = (d: number) => {
      const all = cards();
      const i = all.indexOf(document.activeElement as HTMLButtonElement);
      all[(Math.max(0, i) + d + all.length) % all.length]?.focus();
    };
    // Gamepads: the d-pad or left stick moves, A (button 0) picks.
    let raf = 0;
    let held = true;
    const poll = () => {
      const pads = navigator.getGamepads?.() ?? [];
      let x = 0;
      let a = false;
      for (const p of pads) {
        if (!p) continue;
        if (p.buttons[14]?.pressed || (p.axes[0] ?? 0) < -0.5) x = -1;
        if (p.buttons[15]?.pressed || (p.axes[0] ?? 0) > 0.5) x = 1;
        if (p.buttons[0]?.pressed) a = true;
      }
      if (!held && x) move(x);
      if (!held && a) (document.activeElement as HTMLButtonElement | null)?.click();
      held = !!x || a;
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div
      ref={root}
      data-testid="s8-choice"
      class="ffp-shell"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const all = [...(root.current?.querySelectorAll('button') ?? [])];
          const i = all.indexOf(document.activeElement as HTMLButtonElement);
          const d = e.key === 'ArrowRight' ? 1 : -1;
          all[(Math.max(0, i) + d + all.length) % all.length]?.focus();
        }
      }}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 41,
        background: '#0c1016',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
        color: '#f3f0e8',
        pointerEvents: 'auto',
      }}
    >
      <img src={ART(S8_CHOICE_CARDS.invitation)} alt="" style={{ width: '120px' }} />
      <div style={{ font: '600 22px system-ui, sans-serif', textAlign: 'center', maxWidth: '70%' }}>
        {t('s8.choice.question' as TextId)}
      </div>
      <div style={{ display: 'flex', gap: '24px' }}>
        {S8_CHOICE_OPTIONS.map((o) => (
          <button
            data-testid={`s8-choice-${o}`}
            onClick={() => {
              audio.unlock();
              onPick(o);
            }}
            style={{
              background: 'transparent',
              border: '3px solid transparent',
              borderRadius: '14px',
              padding: '8px',
              color: 'inherit',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              font: '600 17px system-ui, sans-serif',
              outlineOffset: '2px',
            }}
            onFocus={(e) => ((e.currentTarget as HTMLElement).style.borderColor = '#f2c14e')}
            onBlur={(e) => ((e.currentTarget as HTMLElement).style.borderColor = 'transparent')}
          >
            <img src={ART(S8_CHOICE_CARDS[o])} alt="" style={{ width: '180px' }} />
            {t(`m26.option.${o}` as TextId)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The open Stage 8 sequence, choice card or briefing, over the whole Lab. */
export function Stage8Screen({ players }: { players: PlayerView[] }) {
  const step = queue.value[0];
  const ctx = players[0]?.ctx;
  const review = stageReview.value;
  const next = () => {
    queue.value = queue.value.slice(1);
    if (review && !review.recap && queue.value.length === 0) endStageReview();
  };
  if (briefing.value) return <Stage8Briefing onClose={() => void (briefing.value = false)} />;
  // M40f: a stage review skipped (or over Wi-Fi): its recap, then the stage goes on.
  if (review?.recap) return <ReviewRecap kind={review.kind} onDone={endStageReview} />;
  if (!step || !ctx) return null;
  if ('choice' in step)
    return (
      <Stage8Choice
        onPick={(a) => {
          answer.value = a;
          audio.sfx('sfx.peace.choice', 'ui');
          // The answer's still reads the Lab's answer only (no profile write).
          queue.value = queue.value
            .slice(1)
            .map((s) =>
              'def' in s && s.def.id === S8_PEACE_ANSWER.id
                ? { def: s.def, state: { ...stage8LabState(record.value, a).state } }
                : s,
            );
        }}
      />
    );
  return (
    <div
      class="ffp-shell ffp-subtitle-bg"
      style={{ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'auto' }}
    >
      <Cinematic
        key={`${step.def.id}-${queue.value.length}`}
        def={step.def}
        state={step.state}
        stills={true}
        speakerLabels={true}
        ctx={ctx}
        testId="s8-cinema"
        {...(review
          ? { onSkipped: () => void (stageReview.value = { ...review, recap: true }) }
          : {})}
        onDone={() => {
          if (stageReview.value?.recap) queue.value = [];
          else next();
        }}
      />
    </div>
  );
}
