import { signal } from '@preact/signals';
import {
  ROAD_BETWEEN_AMBIENCE,
  ROAD_BETWEEN_MUSIC,
  ROAD_BETWEEN_STINGERS,
  RB_LAB_RECORDS,
  firstContract,
  nothingTaken,
  roadLabState,
  type CinematicDef,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { RoadBetweenBriefing } from '../shell/screens/RoadBetweenBriefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';

/** The record the ending is played with, the open sequence, and the briefing preview. */
const record = signal(RB_LAB_RECORDS[0]!.id);
const playing = signal<{ def: CinematicDef; state?: StoryState } | null>(null);
const briefing = signal(false);

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};
const PREFIX = 'mus.road-between.'.length;
const AMB = 'amb.road-between.'.length;

/**
 * M38a: the Lab's *Road Between* panel (plan decisions 8–11). *Road Between stills* plays
 * *The First Contract* and *Nothing Taken, Nothing Owed* with the Lab players' heroes (only the
 * founders speak; any other Lab hero is left out, and Kael answers when no founder is chosen),
 * the ending with the inserts of the chosen record; the briefing preview draws the route, the
 * crates and the Watch's three rules over RB-BRIEF; the music list plays every cue state and
 * stinger of *Three Paths, One Road*, and the three ambience beds.
 */
export function RoadBetweenPanel({ players }: { players: PlayerView[] }) {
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
      data-testid="lab-road-between"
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
      <div>{t('rb.lab.stills' as TextId)}</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('rb.lab.record' as TextId)}{' '}
        <select
          data-testid="rb-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {RB_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {t(`rb.lab.record.${r.id}` as TextId)} ({roadLabState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button(t('rb.lab.opening' as TextId), 'rb-play-opening', () => {
          playing.value = { def: firstContract(heroes) };
        })}
        {button(t('rb.lab.ending' as TextId), 'rb-play-ending', () => {
          playing.value = {
            def: nothingTaken(heroes),
            state: roadLabState(record.value).state,
          };
        })}
        {button(t('rb.lab.briefing' as TextId), 'rb-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        {t('rb.lab.music' as TextId)}
        {listen?.cue.startsWith('mus.road-between.')
          ? ` · ${listen.cue.slice(PREFIX)}/${listen.state}`
          : ''}
      </div>
      <div>
        {ROAD_BETWEEN_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `rb-music-${c.id.slice(PREFIX)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
      </div>
      <div style={{ marginTop: '4px' }}>{t('rb.lab.stingers' as TextId)}</div>
      <div>
        {Object.entries(ROAD_BETWEEN_STINGERS).map(([role, id]) =>
          button(t(`rb.caption.${role}` as TextId), `rb-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button(t('rb.lab.stop' as TextId), 'rb-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>{t('rb.lab.ambience' as TextId)}</div>
      <div>
        {Object.values(ROAD_BETWEEN_AMBIENCE).map((id) => {
          const on = labAmbience.value === id;
          return button(
            id.slice(AMB),
            `rb-amb-${id.slice(AMB)}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

/** The open Road Between sequence or briefing, over the whole Lab. */
export function RoadBetweenScreen({ players }: { players: PlayerView[] }) {
  const p = playing.value;
  const ctx = players[0]?.ctx;
  if (briefing.value) return <RoadBetweenBriefing onClose={() => void (briefing.value = false)} />;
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
        testId="rb-cinema"
        onDone={() => void (playing.value = null)}
      />
    </div>
  );
}
