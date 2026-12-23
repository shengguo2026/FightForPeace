import { signal } from '@preact/signals';
import {
  VANISHING_SURVEY_AMBIENCE,
  VANISHING_SURVEY_MUSIC,
  VANISHING_SURVEY_STINGERS,
  VS_EVERY_LINE_RESTORED,
  VS_LAB_RECORDS,
  linesThatProtect,
  surveyLabState,
  type CinematicDef,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { VanishingSurveyBriefing } from '../shell/screens/VanishingSurveyBriefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';

/** The record the ending is played with, the open sequence, and the briefing preview. */
const record = signal(VS_LAB_RECORDS[0]!.id);
const playing = signal<{ def: CinematicDef; state?: StoryState } | null>(null);
const briefing = signal(false);

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};
const PREFIX = 'mus.vanishing-survey.'.length;
const AMB = 'amb.vanishing-survey.'.length;

/**
 * M37a: the Lab's *Vanishing Survey* panel (plan decisions 5–9). *Vanishing Survey stills*
 * plays *Lines That Protect* with the Lab players' heroes and *Every Line Restored* with the
 * inserts of the chosen record; the briefing preview draws the manifest, the route and Wen
 * Shuyi's priorities over VS-BRIEF; the music list plays every cue state and stinger of
 * *Lines That Must Remain*, and the five ambience beds.
 */
export function VanishingSurveyPanel({ players }: { players: PlayerView[] }) {
  const listen = labListen.value;
  const heroes = [...new Set(players.map((p) => p.heroId))];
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
      data-testid="lab-vanishing-survey"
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
      <div>{t('vs.lab.stills' as TextId)}</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('vs.lab.record' as TextId)}{' '}
        <select
          data-testid="vs-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {VS_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {t(`vs.lab.record.${r.id}` as TextId)} ({surveyLabState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button(t('vs.lab.opening' as TextId), 'vs-play-opening', () => {
          playing.value = { def: linesThatProtect(heroes) };
        })}
        {button(t('vs.lab.ending' as TextId), 'vs-play-ending', () => {
          playing.value = {
            def: VS_EVERY_LINE_RESTORED,
            state: surveyLabState(record.value).state,
          };
        })}
        {button(t('vs.lab.briefing' as TextId), 'vs-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        {t('vs.lab.music' as TextId)}
        {listen?.cue.startsWith('mus.vanishing-survey.')
          ? ` · ${listen.cue.slice(PREFIX)}/${listen.state}`
          : ''}
      </div>
      <div>
        {VANISHING_SURVEY_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `vs-music-${c.id.slice(PREFIX)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
      </div>
      <div style={{ marginTop: '4px' }}>{t('vs.lab.stingers' as TextId)}</div>
      <div>
        {Object.entries(VANISHING_SURVEY_STINGERS).map(([role, id]) =>
          button(t(`vs.caption.${role}` as TextId), `vs-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button(t('vs.lab.stop' as TextId), 'vs-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>{t('vs.lab.ambience' as TextId)}</div>
      <div>
        {Object.values(VANISHING_SURVEY_AMBIENCE).map((id) => {
          const on = labAmbience.value === id;
          return button(
            id.slice(AMB),
            `vs-amb-${id.slice(AMB)}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

/** The open Vanishing Survey sequence or briefing, over the whole Lab. */
export function VanishingSurveyScreen({ players }: { players: PlayerView[] }) {
  const p = playing.value;
  const ctx = players[0]?.ctx;
  if (briefing.value)
    return <VanishingSurveyBriefing onClose={() => void (briefing.value = false)} />;
  if (!p || !ctx) return null;
  return (
    // The shell font and colours, with the captions on their dark band (subtitle background).
    <div
      class="ffp-shell ffp-subtitle-bg"
      style={{ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'auto' }}
    >
      <Cinematic
        def={p.def}
        state={p.state}
        stills={true}
        speakerLabels={true}
        ctx={ctx}
        testId="vs-cinema"
        onDone={() => void (playing.value = null)}
      />
    </div>
  );
}
