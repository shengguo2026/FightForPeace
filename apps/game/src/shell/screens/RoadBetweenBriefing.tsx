import { RB_BRIEF_CRATES, RB_BRIEF_LINKS, RB_BRIEF_RULES } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

/**
 * M38a (plan decision 8): the *Road Between* briefing. The RB-BRIEF backdrop (the tea-stall
 * table with the blank map and three tokens) has no writing, so the three link names on the
 * dashed route, the five crate names and the Wayfarer Watch's three rules are drawn over it
 * here, in the player's language. The Lab's *Road Between* panel shows it now; M38d opens it
 * from the Chronicle's set-up.
 */
export function RoadBetweenBriefing({ onClose }: { onClose?: () => void }) {
  const label = {
    position: 'absolute' as const,
    transform: 'translate(-50%, -100%)',
    padding: '2px 8px',
    borderRadius: '4px',
    background: 'rgba(30, 24, 16, 0.75)',
    color: '#f7ecd2',
    font: '600 13px system-ui, sans-serif',
    whiteSpace: 'nowrap' as const,
  };
  const card = {
    position: 'absolute' as const,
    padding: '8px 14px',
    borderRadius: '6px',
    background: 'rgba(20, 16, 10, 0.8)',
    color: '#f7ecd2',
    font: '14px/1.45 system-ui, sans-serif',
  };
  return (
    <div
      data-testid="rb-briefing"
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
          src="art/shell/rb-brief.webp"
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
          {t('rb.brief.title' as TextId)}
        </div>
        {RB_BRIEF_LINKS.map((p, i) => (
          <div
            data-testid={`rb-brief-link-${p.id}`}
            style={{ ...label, left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          >
            {i + 1} · {t(`rb.link.${p.id}` as TextId)}
          </div>
        ))}
        <div
          data-testid="rb-brief-crates"
          style={{
            ...card,
            left: `${RB_BRIEF_CRATES.x * 100}%`,
            top: `${RB_BRIEF_CRATES.y * 100}%`,
            width: '17%',
          }}
        >
          <b>{t('rb.brief.crates' as TextId)}</b>
          <ul style={{ margin: '4px 0 0', paddingLeft: '18px', fontSize: '13px' }}>
            {RB_BRIEF_CRATES.ids.map((id) => (
              <li data-testid={`rb-brief-${id.replace('.', '-')}`}>{t(`rb.${id}` as TextId)}</li>
            ))}
          </ul>
        </div>
        <div
          data-testid="rb-brief-rules"
          style={{
            ...card,
            left: `${RB_BRIEF_RULES.x * 100}%`,
            top: `${RB_BRIEF_RULES.y * 100}%`,
            transform: 'translateY(-50%)',
            width: '40%',
          }}
        >
          <b>{t('rb.brief.rules' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '20px' }}>
            {RB_BRIEF_RULES.ids.map((id) => (
              <li>{t(id as TextId)}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
