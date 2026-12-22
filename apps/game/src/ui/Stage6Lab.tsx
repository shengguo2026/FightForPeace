import { signal } from '@preact/signals';
import {
  S6_EVIDENCE,
  S6_EVIDENCE_SHOT,
  S6_LAB_RECORDS,
  S6_LEVERAGE_RETAINED,
  S6_LINE_IS_CUT,
  S6_MORNING_OF_RENEWAL,
  STAGE6_AMBIENCE,
  STAGE6_MUSIC,
  STAGE6_STINGERS,
  stage6LabState,
  type CinematicDef,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { Stage6Briefing } from '../shell/screens/Stage6Briefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';

/** M36b: the solar yard's pressure toggle (true: the attackers prepared it, the jammer stands). */
const yardPrepared = signal(true);
/** M36b: set by app.ts (the session's `labYardDenied`; takes effect when the room restarts). */
export const s6LabHooks: { setYardDenied: (denied: boolean) => void } = {
  setYardDenied: () => {},
};

/** The record the ending is played with, the open sequence, and the briefing preview. */
const record = signal(S6_LAB_RECORDS[0]!.id);
const playing = signal<{ def: CinematicDef; state?: StoryState } | null>(null);
const briefing = signal(false);

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};

/**
 * M36a: the Lab's *Stage 6* panel (plan decisions 5-9). *Stage 6 stills* plays *Morning of
 * Renewal*, *The Line Is Cut* (with the evidence labels) and *Leverage Retained* with the
 * inserts of the chosen record; the briefing preview draws the zone names, asset markers,
 * branch indicators and Sheng Guo's priorities over S6-BRIEF; the music list plays every cue
 * state and stinger of *A Village Tested Again*, and the six ambience beds.
 */
export function Stage6Panel() {
  const listen = labListen.value;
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
  const cue = (id: string) => id.slice('mus.stage6.'.length);
  return (
    <div
      data-testid="lab-stage6"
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
      <label style={{ display: 'block', margin: '2px 0' }}>
        <input
          type="checkbox"
          data-testid="s6-yard"
          checked={yardPrepared.value}
          onChange={(e) => {
            const el = e.target as HTMLInputElement;
            yardPrepared.value = el.checked;
            s6LabHooks.setYardDenied(!el.checked);
            el.blur();
          }}
        />{' '}
        {t('lab.m36.yard' as TextId)}
      </label>
      <div>{t('s6.lab.stills' as TextId)}</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('s6.lab.record' as TextId)}{' '}
        <select
          data-testid="s6-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {S6_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {t(`s6.lab.record.${r.id}` as TextId)} ({stage6LabState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button('Morning of Renewal', 's6-play-morning', () => {
          playing.value = { def: S6_MORNING_OF_RENEWAL };
        })}
        {button('The Line Is Cut', 's6-play-line', () => {
          playing.value = { def: S6_LINE_IS_CUT };
        })}
        {button('Leverage Retained', 's6-play-leverage', () => {
          playing.value = { def: S6_LEVERAGE_RETAINED, state: stage6LabState(record.value).state };
        })}
        {button(t('s6.lab.briefing' as TextId), 's6-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        {t('s6.lab.music' as TextId)}
        {listen?.cue.startsWith('mus.stage6.') ? ` · ${cue(listen.cue)}/${listen.state}` : ''}
      </div>
      <div>
        {STAGE6_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${cue(c.id)} · ${st}`,
              `s6-music-${cue(c.id)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
        {Object.entries(STAGE6_STINGERS).map(([role, id]) =>
          button(`${t('s6.lab.stingers' as TextId)} · ${role}`, `s6-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button(t('s6.lab.stop' as TextId), 's6-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>{t('s6.lab.ambience' as TextId)}</div>
      <div>
        {Object.entries(STAGE6_AMBIENCE).map(([zone, id]) => {
          const on = labAmbience.value === id;
          return button(
            t(`s6.zone.${zone}` as TextId),
            `s6-amb-${zone}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

/** The five evidence labels over S6-I00 (§20.1): the documents in the picture are blank. */
export function evidenceOverlay(shotId: string) {
  if (shotId !== S6_EVIDENCE_SHOT) return null;
  return (
    <div
      data-testid="s6-evidence"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {S6_EVIDENCE.map((d) => (
        <div
          data-testid={`s6-evidence-${d.id}`}
          style={{
            position: 'absolute',
            left: `${d.x * 100}%`,
            top: `${d.y * 100}%`,
            transform: 'translate(-50%, 0)',
            maxWidth: '13.5%',
            padding: '3px 6px',
            borderRadius: '4px',
            background: 'rgba(16, 20, 26, 0.82)',
            color: '#eef3f6',
            font: '600 13px/1.25 system-ui, sans-serif',
            textAlign: 'center',
          }}
        >
          {t(`s6.evidence.${d.id}` as TextId)}
        </div>
      ))}
    </div>
  );
}

/** The open Stage 6 sequence or briefing, over the whole Lab. */
export function Stage6Screen({ players }: { players: PlayerView[] }) {
  const p = playing.value;
  const ctx = players[0]?.ctx;
  if (briefing.value) return <Stage6Briefing onClose={() => void (briefing.value = false)} />;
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
        testId="s6-cinema"
        overlay={evidenceOverlay}
        onDone={() => void (playing.value = null)}
      />
    </div>
  );
}
