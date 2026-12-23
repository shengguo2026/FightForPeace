import { VS_BRIEF_ITEMS, VS_BRIEF_LINKS, VS_BRIEF_PRIORITIES } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

/**
 * M37a (plan decision 5): the *Vanishing Survey* briefing. The VS-BRIEF backdrop (the depot
 * office before dawn) has no writing, so the manifest board's five item names, the map's five
 * link names and Wen Shuyi's three priorities are drawn over it here, in the player's
 * language. The Lab's *Vanishing Survey* panel shows it now; M37d opens it from the mission's
 * set-up.
 */
export function VanishingSurveyBriefing({ onClose }: { onClose?: () => void }) {
  const label = {
    position: 'absolute' as const,
    transform: 'translate(-50%, -50%)',
    padding: '2px 8px',
    borderRadius: '4px',
    background: 'rgba(30, 24, 16, 0.72)',
    color: '#f7ecd2',
    font: '600 14px system-ui, sans-serif',
    whiteSpace: 'nowrap' as const,
  };
  return (
    <div
      data-testid="vs-briefing"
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
          src="art/shell/vs-brief.webp"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
        <div
          style={{
            position: 'absolute',
            top: '4%',
            left: 0,
            right: 0,
            textAlign: 'center',
            color: '#fff',
            font: '700 30px system-ui, sans-serif',
            textShadow: '0 2px 6px #000',
          }}
        >
          {t('vs.brief.title' as TextId)}
        </div>
        <div style={{ ...label, left: '64.5%', top: '12.5%' }}>
          {t('vs.brief.manifest' as TextId)}
        </div>
        {VS_BRIEF_ITEMS.map((p) => (
          <div
            data-testid={`vs-brief-item-${p.id.replace('case.', '')}`}
            style={{
              ...label,
              left: `${p.x * 100}%`,
              top: `${p.y * 100}%`,
              // Two lines where needed, so neighbouring names on the board never overlap.
              maxWidth: '7%',
              whiteSpace: 'normal',
              textAlign: 'center',
              font: '600 12px/1.2 system-ui, sans-serif',
            }}
          >
            {t(`vs.item.${p.id.replace('case.', '')}` as TextId)}
          </div>
        ))}
        <div style={{ ...label, left: '89.5%', top: '14%' }}>{t('vs.brief.route' as TextId)}</div>
        {VS_BRIEF_LINKS.map((p) => (
          <div
            data-testid={`vs-brief-link-${p.id}`}
            style={{ ...label, left: `${p.x * 100}%`, top: `${p.y * 100}%`, fontSize: '12px' }}
          >
            {t(`vs.link.${p.id}` as TextId)}
          </div>
        ))}
        <div
          data-testid="vs-brief-priorities"
          style={{
            position: 'absolute',
            left: `${VS_BRIEF_PRIORITIES.x * 100}%`,
            top: `${VS_BRIEF_PRIORITIES.y * 100}%`,
            width: '34%',
            padding: '10px 16px',
            borderRadius: '6px',
            background: 'rgba(20, 16, 10, 0.8)',
            color: '#f7ecd2',
            font: '15px/1.45 system-ui, sans-serif',
          }}
        >
          <b>{t('vs.brief.priorities' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '20px' }}>
            {VS_BRIEF_PRIORITIES.ids.map((id) => (
              <li>{t(id as TextId)}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
