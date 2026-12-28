import { S7_BRIEF_RECORDS, S7_BRIEF_ROUTE, S7_PRIORITIES, ledgerName } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

/**
 * M39a (plan decision 5, spec §4, §25.5): the Stage 7 briefing at the Forward Office. The
 * S7-BRIEF backdrop (the long table at grey dawn, no people) has no writing, so the six links of
 * the route, the three records by their neutral names over the three document crates and Sheng
 * Guo's four priorities are drawn over it here, in the player's language. Nothing on it names
 * the Compact or the leaders (spec §25.4). The stage select's preview and the Lab's *Stage 7*
 * panel show it now; M39e opens it before the run.
 */
export function Stage7Briefing({ onClose }: { onClose?: () => void }) {
  const card = {
    position: 'absolute' as const,
    padding: '10px 16px',
    borderRadius: '6px',
    background: 'rgba(16, 20, 26, 0.82)',
    color: '#eef3f6',
    font: '15px/1.45 system-ui, sans-serif',
  };
  return (
    <div
      data-testid="s7-briefing"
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
          src="art/shell/s7-brief.webp"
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
          {t('s7.brief.title' as TextId)}
        </div>
        <div
          data-testid="s7-brief-route"
          style={{ ...card, left: `${S7_BRIEF_ROUTE.x * 100}%`, top: `${S7_BRIEF_ROUTE.y * 100}%` }}
        >
          <b>{t('s7.brief.route' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '22px' }}>
            {S7_BRIEF_ROUTE.ids.map((id) => (
              <li data-testid={`s7-brief-link-${id}`}>{t(`s7.link.${id}` as TextId)}</li>
            ))}
          </ol>
        </div>
        {S7_BRIEF_RECORDS.map((r) => (
          <div
            data-testid={`s7-brief-record-${r.id}`}
            style={{
              position: 'absolute',
              left: `${r.x * 100}%`,
              top: `${r.y * 100}%`,
              transform: 'translate(-50%, -50%)',
              padding: '2px 7px',
              borderRadius: '4px',
              background: 'rgba(22, 28, 34, 0.8)',
              color: '#eef3f6',
              font: '600 13px system-ui, sans-serif',
              whiteSpace: 'nowrap',
            }}
          >
            ◇ {t(ledgerName(r.id, false) as TextId)}
          </div>
        ))}
        <div
          data-testid="s7-brief-priorities"
          style={{ ...card, left: '4%', width: '46%', bottom: '5%' }}
        >
          <b>{t('s7.brief.priorities' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '22px' }}>
            {S7_PRIORITIES.map((k) => (
              <li>{t(k as TextId)}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
