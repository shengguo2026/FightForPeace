import { S6_ASSETS } from '@ffp/sim';
import { S6_BRIEF_BRANCHES, S6_BRIEF_ZONES, S6_PRIORITIES } from '@ffp/platform';
import { t, type TextId } from '../../text/i18n';

/**
 * M36a (plan decision 5, spec §6.2): the Stage 6 civil-protection briefing. The S6-BRIEF
 * backdrop (the coordination room, no people) has no writing, so the wall map's six zone
 * names, the five asset markers, the two spoiler-safe branch indicators and Sheng Guo's four
 * priorities are drawn over it here, in the player's language. The stage select's preview and
 * the Lab's *Stage 6* panel show it now; M36e opens it before the run.
 */
export function Stage6Briefing({ onClose }: { onClose?: () => void }) {
  const label = {
    position: 'absolute' as const,
    transform: 'translate(-50%, -50%)',
    padding: '2px 7px',
    borderRadius: '4px',
    background: 'rgba(22, 28, 34, 0.8)',
    color: '#eef3f6',
    font: '600 13px system-ui, sans-serif',
    whiteSpace: 'nowrap' as const,
    textAlign: 'center' as const,
  };
  const branchOf = (zone: string) => S6_BRIEF_BRANCHES.find((b) => b.zone === zone);
  return (
    <div
      data-testid="s6-briefing"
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
          src="art/shell/s6-brief.webp"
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
          {t('s6.brief.title' as TextId)}
        </div>
        {S6_BRIEF_ZONES.map((z) => {
          const branch = branchOf(z.id);
          return (
            <div
              data-testid={`s6-brief-zone-${z.id}`}
              style={{ ...label, left: `${z.x * 100}%`, top: `${z.y * 100}%` }}
            >
              {t(`s6.zone.${z.id}` as TextId)}
              {z.asset !== undefined ? (
                <div
                  data-testid={`s6-brief-asset-${S6_ASSETS[z.asset]}`}
                  style={{ font: '500 11px system-ui, sans-serif', color: '#9fe0b4' }}
                >
                  ◆ {t(`s6.asset.${S6_ASSETS[z.asset]!.replace('asset.', '')}` as TextId)}
                </div>
              ) : null}
              {branch ? (
                <div
                  data-testid={`s6-brief-branch-${branch.branch}`}
                  style={{ font: '500 11px system-ui, sans-serif', color: '#f2c36b' }}
                >
                  ★ {t('s6.brief.branch' as TextId)}
                </div>
              ) : null}
            </div>
          );
        })}
        <div
          data-testid="s6-brief-priorities"
          style={{
            position: 'absolute',
            left: '4%',
            width: '46%',
            bottom: '5%',
            padding: '10px 16px',
            borderRadius: '6px',
            background: 'rgba(16, 20, 26, 0.82)',
            color: '#eef3f6',
            font: '15px/1.45 system-ui, sans-serif',
          }}
        >
          <b>{t('s6.brief.priorities' as TextId)}</b>
          <ol style={{ margin: '4px 0 0', paddingLeft: '22px' }}>
            {S6_PRIORITIES.map((k) => (
              <li>{t(k as TextId)}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
