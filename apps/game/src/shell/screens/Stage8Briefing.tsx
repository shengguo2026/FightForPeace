import { S8_BRIEF_MARKERS, S8_BRIEF_ROUTE, S8_PRIORITIES } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

/**
 * M40a (plan decision 5, spec §4, §27.5): the Stage 8 briefing at the staging canopy. The
 * S8-BRIEF backdrop (the riverside promenade, the map table under the canopy, the Council vans
 * and Wenshou parked, the Forum across the river, no people) has no writing, so the seven links
 * of the intervention, two place markers, Sheng Guo's four priorities and the note that Kael and
 * the Wayfarer Watch coordinate voluntarily are drawn over it here, in the player's language.
 * The stage select's preview and the Lab's *Stage 8* panel show it now; M40f opens it before the
 * run.
 */
export function Stage8Briefing({ onClose }: { onClose?: () => void }) {
  const card = {
    position: 'absolute' as const,
    padding: '10px 16px',
    borderRadius: '6px',
    background: 'rgba(16, 22, 30, 0.82)',
    color: '#eef3f6',
    font: '15px/1.45 system-ui, sans-serif',
  };
  return (
    <div
      data-testid="s8-briefing"
      onClick={() => onClose?.()}
      style={{
        position: 'absolute',
        inset: 0,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
        zIndex: 40,
      }}
    >
      <div style={{ position: 'relative', width: 'min(100vw, 177.78vh)', aspectRatio: '16 / 9' }}>
        <img
          src="art/shell/s8-brief.webp"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
        <div
          style={{
            position: 'absolute',
            top: '3%',
            left: '4%',
            color: '#fff',
            font: '700 28px system-ui, sans-serif',
            textShadow: '0 2px 6px #000',
          }}
        >
          {t('s8.brief.title' as TextId)}
        </div>
        <div
          data-testid="s8-brief-route"
          style={{ ...card, left: `${S8_BRIEF_ROUTE.x * 100}%`, top: `${S8_BRIEF_ROUTE.y * 100}%` }}
        >
          <b>{t('s8.brief.route' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '22px' }}>
            {S8_BRIEF_ROUTE.ids.map((id) => (
              <li data-testid={`s8-brief-link-${id}`}>{t(`s8.link.${id}` as TextId)}</li>
            ))}
          </ol>
        </div>
        {S8_BRIEF_MARKERS.map((m) => (
          <div
            data-testid={`s8-brief-marker-${m.id}`}
            style={{
              position: 'absolute',
              left: `${m.x * 100}%`,
              top: `${m.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              padding: '2px 7px',
              borderRadius: '4px',
              background: 'rgba(22, 28, 34, 0.8)',
              color: '#eef3f6',
              font: '600 13px system-ui, sans-serif',
              whiteSpace: 'nowrap',
            }}
          >
            ◇ {t(`s8.brief.marker.${m.id}` as TextId)}
          </div>
        ))}
        <div
          data-testid="s8-brief-priorities"
          style={{ ...card, right: '3%', width: '42%', bottom: '5%' }}
        >
          <b>{t('s8.brief.priorities' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '22px' }}>
            {S8_PRIORITIES.map((k) => (
              <li>{t(k as TextId)}</li>
            ))}
          </ol>
          <div data-testid="s8-brief-voluntary" style={{ marginTop: '6px', opacity: 0.9 }}>
            {t('s8.brief.voluntary' as TextId)}
          </div>
        </div>
      </div>
    </div>
  );
}
