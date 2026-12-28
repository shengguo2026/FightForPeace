import { signal } from '@preact/signals';
import {
  STAGE7_AMBIENCE,
  STAGE7_MUSIC,
  STAGE7_STINGERS,
  S7_LAB_RECORDS,
  convergingTestimony,
  nameBehindTheLedger,
  stage7LabState,
  type CinematicDef,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { Stage7Briefing } from '../shell/screens/Stage7Briefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';

/** The record the ending is played with, the open sequence, and the briefing preview. */
const record = signal(S7_LAB_RECORDS[0]!.id);
const playing = signal<{ def: CinematicDef; state?: StoryState } | null>(null);
const briefing = signal(false);

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};
const PREFIX = 'mus.stage7.'.length;
const AMB = 'amb.stage7.'.length;

/**
 * M39a: the Lab's *Stage 7* panel (plan decisions 5–8). *Stage 7 stills* plays *Converging
 * Testimony* and *The Name behind the Ledger* with the Lab players' heroes (only the five Stage 7
 * heroes speak; any other Lab hero is left out, and Kael speaks when none is chosen), the ending
 * with the inserts of the chosen record; the briefing preview draws the route, the three records
 * by their neutral names and Sheng Guo's priorities over S7-BRIEF; the music list plays every cue
 * state and stinger of *Lines behind the Ledger*, and the five ambience beds.
 */
export function Stage7Panel({ players }: { players: PlayerView[] }) {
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
      data-testid="lab-stage7"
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
      <div>{t('s7.lab.stills' as TextId)}</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('s7.lab.record' as TextId)}{' '}
        <select
          data-testid="s7-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {S7_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {t(`s7.lab.record.${r.id}` as TextId)} ({stage7LabState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button(t('s7.lab.opening' as TextId), 's7-play-opening', () => {
          playing.value = { def: convergingTestimony(heroes) };
        })}
        {button(t('s7.lab.ending' as TextId), 's7-play-ending', () => {
          playing.value = {
            def: nameBehindTheLedger(heroes),
            state: stage7LabState(record.value).state,
          };
        })}
        {button(t('s7.lab.briefing' as TextId), 's7-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        {t('s7.lab.music' as TextId)}
        {listen?.cue.startsWith('mus.stage7.')
          ? ` · ${listen.cue.slice(PREFIX)}/${listen.state}`
          : ''}
      </div>
      <div>
        {STAGE7_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `s7-music-${c.id.slice(PREFIX)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
      </div>
      <div style={{ marginTop: '4px' }}>{t('s7.lab.stingers' as TextId)}</div>
      <div>
        {Object.entries(STAGE7_STINGERS).map(([role, id]) =>
          button(t(`s7.caption.${role}` as TextId), `s7-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button(t('s7.lab.stop' as TextId), 's7-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>{t('s7.lab.ambience' as TextId)}</div>
      <div>
        {Object.values(STAGE7_AMBIENCE).map((id) => {
          const on = labAmbience.value === id;
          return button(
            id.slice(AMB),
            `s7-amb-${id.slice(AMB)}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

/** The open Stage 7 sequence or briefing, over the whole Lab. */
export function Stage7Screen({ players }: { players: PlayerView[] }) {
  const p = playing.value;
  const ctx = players[0]?.ctx;
  if (briefing.value) return <Stage7Briefing onClose={() => void (briefing.value = false)} />;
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
        testId="s7-cinema"
        onDone={() => void (playing.value = null)}
      />
    </div>
  );
}
