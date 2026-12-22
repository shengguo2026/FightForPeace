import { signal } from '@preact/signals';
import {
  MEDICINE_ROAD_AMBIENCE,
  MEDICINE_ROAD_MUSIC,
  MEDICINE_ROAD_STINGERS,
  MR_LAB_RECORDS,
  MR_LUO_DEMAND,
  MR_ROAD_REACHES_THEM,
  beforeTheLongRoad,
  labRecordState,
  type CinematicDef,
  type StoryState,
} from '@ffp/platform';
import { audio } from '../media/audio';
import { Cinematic } from '../media/Cinematic';
import { labAmbience, labListen } from '../media/director';
import { MedicineRoadBriefing } from '../shell/screens/MedicineRoadBriefing';
import { t, type TextId } from '../text/i18n';
import type { PlayerView } from './labState';
import { setLabOutfit } from '../scenes/artPlan';

/** The record the coda is played with, the open sequence, and the briefing preview. */
const record = signal(MR_LAB_RECORDS[0]!.id);
const playing = signal<{ def: CinematicDef; state?: StoryState } | null>(null);
const briefing = signal(false);
/** M34b: the hold form and outfit of the lab-m34 rooms. */
const holdForm = signal(0);
const outfit = signal<'s3' | 'base'>('s3');

/** M34b: what the panel asks of the game session (set by app.ts). */
export const mrLabHooks: {
  setHoldForm: (form: number) => void;
  startBikes: () => void;
  startRoadmaster: () => void;
} = {
  setHoldForm: () => {},
  startBikes: () => {},
  startRoadmaster: () => {},
};

const blurred = (run: () => void) => (e: Event) => {
  (e.target as HTMLElement).blur();
  run();
};

/**
 * M34a: the Lab's *Medicine Road* panel (plan decisions 5–8). *Medicine Road stills* plays
 * *Before the Long Road* with the Lab players' heroes, *The Road Reaches Them* with the coda
 * inserts of the chosen record, and Luo Jian's demand; the briefing preview draws the map
 * labels, case tags and manifest over MR-BRIEF; the music list plays every cue state and
 * stinger of *Roads of Care*.
 */
export function MedicineRoadPanel({ players }: { players: PlayerView[] }) {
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
      data-testid="lab-medicine-road"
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
      <div>{t('lab.m34.title')} · convoy (M34b, M34c)</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        {t('lab.m34.form')}{' '}
        <select
          data-testid="mr-hold-form"
          value={String(holdForm.value)}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            holdForm.value = Number(el.value);
            mrLabHooks.setHoldForm(holdForm.value);
            el.blur();
          }}
        >
          {[0, 1, 2].map((f) => (
            <option value={String(f)}>{t(`lab.m34.form.${f}` as TextId)}</option>
          ))}
        </select>{' '}
        {t('lab.m34.outfit')}{' '}
        <select
          data-testid="mr-outfit"
          value={outfit.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            outfit.value = el.value === 'base' ? 'base' : 's3';
            setLabOutfit(outfit.value);
            el.blur();
          }}
        >
          <option value="s3">{t('lab.m34.outfit.s3')}</option>
          <option value="base">{t('lab.m34.outfit.base')}</option>
        </select>
      </label>
      <div>
        {button(t('lab.m34.bikes'), 'mr-bikes', () => mrLabHooks.startBikes())}
        {button(t('lab.m34.roadmaster'), 'mr-roadmaster', () => mrLabHooks.startRoadmaster())}
      </div>
      <div style={{ marginTop: '4px' }}>Medicine Road stills · music</div>
      <label style={{ display: 'block', margin: '2px 0' }}>
        record{' '}
        <select
          data-testid="mr-record"
          value={record.value}
          onChange={(e) => {
            const el = e.target as HTMLSelectElement;
            record.value = el.value;
            el.blur();
          }}
        >
          {MR_LAB_RECORDS.map((r) => (
            <option value={r.id}>
              {r.id} ({labRecordState(r.id).inserts.join(', ')})
            </option>
          ))}
        </select>
      </label>
      <div>
        {button('Before the Long Road', 'mr-play-before', () => {
          playing.value = { def: beforeTheLongRoad(heroes) };
        })}
        {button('The Road Reaches Them', 'mr-play-reaches', () => {
          playing.value = { def: MR_ROAD_REACHES_THEM, state: labRecordState(record.value).state };
        })}
        {button("Luo's demand", 'mr-play-demand', () => {
          playing.value = { def: MR_LUO_DEMAND };
        })}
        {button('Briefing', 'mr-briefing-open', () => {
          briefing.value = true;
        })}
      </div>
      <div style={{ marginTop: '4px' }}>
        Music{listen ? ` · ${listen.cue.slice(19)}/${listen.state}` : ''}
      </div>
      <div>
        {MEDICINE_ROAD_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `mr-music-${c.id.slice(19)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
        {Object.entries(MEDICINE_ROAD_STINGERS).map(([role, id]) =>
          button(`sting · ${role}`, `mr-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button('stop', 'mr-music-stop', () => void (labListen.value = null))}
      </div>
      <div style={{ marginTop: '4px' }}>Ambience</div>
      <div>
        {[...new Set(Object.values(MEDICINE_ROAD_AMBIENCE))].map((id) => {
          const on = labAmbience.value === id;
          return button(
            id.slice(18),
            `mr-amb-${id.slice(18)}`,
            () => void (labAmbience.value = on ? null : id),
            on,
          );
        })}
      </div>
    </div>
  );
}

/** The open Medicine Road sequence or briefing, over the whole Lab. */
export function MedicineRoadScreen({ players }: { players: PlayerView[] }) {
  const p = playing.value;
  const ctx = players[0]?.ctx;
  if (briefing.value) return <MedicineRoadBriefing onClose={() => void (briefing.value = false)} />;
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
        testId="mr-cinema"
        onDone={() => void (playing.value = null)}
      />
    </div>
  );
}
