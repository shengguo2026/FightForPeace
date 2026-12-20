import { MEDICINE_ROAD } from '@ffp/sim';
import { MR_BRIEF_PLACES, MR_BRIEF_TAGS } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

const CASES = MEDICINE_ROAD.ledger.cases;

/**
 * M34a (plan decision 5): the *Medicine Road* briefing. The MR-BRIEF backdrop has no writing,
 * so the route map's place names, the six case tags and the manifest are drawn over it here,
 * in the player's language. The Lab's *Medicine Road* panel shows it now; M34d opens it from
 * the mission's set-up.
 */
export function MedicineRoadBriefing({ onClose }: { onClose?: () => void }) {
  const label = {
    position: 'absolute' as const,
    transform: 'translate(-50%, -50%)',
    padding: '2px 8px',
    borderRadius: '4px',
    background: 'rgba(30, 24, 16, 0.72)',
    color: '#f7ecd2',
    font: '600 15px system-ui, sans-serif',
    whiteSpace: 'nowrap' as const,
  };
  const count = (cat: string) => CASES.filter((c) => c.category === cat).length;
  return (
    <div
      data-testid="mr-briefing"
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
          src="art/shell/mr-brief.webp"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
        <div
          style={{
            position: 'absolute',
            top: '5%',
            left: 0,
            right: 0,
            textAlign: 'center',
            color: '#fff',
            font: '700 30px system-ui, sans-serif',
            textShadow: '0 2px 6px #000',
          }}
        >
          {t('mr.brief.title' as TextId)}
        </div>
        {MR_BRIEF_PLACES.map((p) => (
          <div
            data-testid={`mr-brief-place-${p.id}`}
            style={{ ...label, left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          >
            {t(`mr.place.${p.id}` as TextId)}
          </div>
        ))}
        {CASES.map((c, i) => (
          // A short word and the number on two lines, so each fits its paper tag.
          <div
            data-testid={`mr-brief-tag-${i}`}
            style={{
              ...label,
              left: `${(MR_BRIEF_TAGS[i] ?? 0.5) * 100}%`,
              top: '67%',
              maxWidth: '4.4%',
              padding: '0 2px',
              textAlign: 'center',
              whiteSpace: 'normal',
              font: '700 10px/1.2 system-ui, sans-serif',
              background: 'transparent',
              color: '#2a2014',
            }}
          >
            {t(`mr.tag.${c.category}` as TextId)}
            <br />
            {c.id.slice(-1)}
          </div>
        ))}
        <div
          data-testid="mr-brief-manifest"
          style={{
            position: 'absolute',
            left: '6%',
            right: '6%',
            bottom: '5%',
            padding: '10px 16px',
            borderRadius: '6px',
            background: 'rgba(20, 16, 10, 0.78)',
            color: '#f7ecd2',
            font: '15px/1.45 system-ui, sans-serif',
          }}
        >
          <b>{t('mr.brief.manifest' as TextId)}</b>{' '}
          {['medicine', 'diagnostic', 'supply']
            .map((cat) => `${count(cat)} × ${t(`mr.case.${cat}` as TextId)}`)
            .join(' · ')}
          <div>{t('mr.brief.line1' as TextId)}</div>
          <div>{t('mr.brief.line2' as TextId)}</div>
        </div>
      </div>
    </div>
  );
}
