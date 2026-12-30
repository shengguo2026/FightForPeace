import { OPERATIONS_MUSIC, OPERATIONS_STINGERS, OPS_DUTY_ROOM } from '@ffp/platform';
import { audio } from '../media/audio';
import { labAmbience, labListen } from '../media/director';
import { t, type TextId } from '../text/i18n';
import type { LabActions } from './LabOverlay';

const PREFIX = 'mus.ops.'.length;

/**
 * M41a: the Lab's *Operations* panel (plan decisions 6 and 7): every cue state of the operations
 * score (*Operations Board*, *Five Waves, One Stand*, *Until Help Arrives*, *Field Secured / Safe
 * Transfer*), its stingers and the duty-room bed. The coded sounds are the "Operations" group of
 * the sound panel.
 */
export function OperationsPanel({ actions }: { actions?: LabActions }) {
  const listen = labListen.value;
  const button = (label: string, testId: string, run: () => void, on = false) => (
    <button
      data-testid={testId}
      style={{ marginRight: '4px', marginTop: '4px', fontWeight: on ? 700 : 400 }}
      onClick={(e) => {
        (e.target as HTMLElement).blur();
        audio.unlock();
        run();
      }}
    >
      {label}
    </button>
  );
  const bed = labAmbience.value === OPS_DUTY_ROOM;
  return (
    <div
      data-testid="lab-operations"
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
      <div>
        {t('ops.lab.group')}
        {listen?.cue.startsWith('mus.ops.') ? ` · ${listen.cue.slice(PREFIX)}/${listen.state}` : ''}
      </div>
      {actions?.opsDefeat ? (
        <div>
          {button(`${t('ops.lab.defeat')} · 1P`, 'ops-lab-defeat-1', () => actions.opsDefeat!(1))}
          {button(`${t('ops.lab.defeat')} · 2P`, 'ops-lab-defeat-2', () => actions.opsDefeat!(2))}
          {button(t('ops.lab.skipAct'), 'ops-lab-end-act', () => actions.opsEndAct?.())}
        </div>
      ) : null}
      {actions?.opsSafeguard ? (
        <div>
          {button(`${t('ops.lab.safeguard')} · 1P`, 'ops-lab-safeguard-1', () =>
            actions.opsSafeguard!(1),
          )}
          {button(`${t('ops.lab.safeguard')} · 2P`, 'ops-lab-safeguard-2', () =>
            actions.opsSafeguard!(2),
          )}
          {button(t('ops.lab.extraction'), 'ops-lab-extraction', () => actions.opsExtraction?.())}
          {button(t('ops.lab.band'), 'ops-lab-band', () => actions.opsBand?.())}
        </div>
      ) : null}
      <div>
        {OPERATIONS_MUSIC.flatMap((c) =>
          Object.keys(c.states).map((st) => {
            const on = listen?.cue === c.id && listen.state === st;
            return button(
              `${t(c.title as TextId)} · ${st}`,
              `ops-music-${c.id.slice(PREFIX)}-${st}`,
              () => void (labListen.value = on ? null : { cue: c.id, state: st }),
              on,
            );
          }),
        )}
      </div>
      <div>
        {Object.entries(OPERATIONS_STINGERS).map(([role, id]) =>
          button(id.slice(PREFIX + 'sting.'.length), `ops-sting-${role}`, () => {
            if (!audio.sting(id)) setTimeout(() => audio.sting(id), 150);
          }),
        )}
        {button('■', 'ops-music-stop', () => void (labListen.value = null))}
        {button(
          t('ops.caption.duty-room'),
          'ops-amb-duty-room',
          () => void (labAmbience.value = bed ? null : OPS_DUTY_ROOM),
          bed,
        )}
      </div>
    </div>
  );
}
