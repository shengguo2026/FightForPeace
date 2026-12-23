import { COVER, loadingScreen } from '../scenes/loading';
import { t } from '../text/i18n';

/**
 * The loading screen (2026-12-20): covers the game while a run's pictures load, with a bar
 * of the share loaded, so nobody sees an empty or half-drawn stage. It shows for every mode
 * (scenes/loading.ts), and the game is drawn the moment the last picture is in.
 */
export function LoadingScreen({ visible }: { visible: () => boolean }) {
  const share = loadingScreen.value;
  if (share === null || !visible()) return null;
  // Guo 2026-12-23 (M36e): the plain cover before the bar is due (no placeholder flash).
  if (share === COVER)
    return (
      <div
        data-testid="loading-cover"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 50,
          background: 'radial-gradient(ellipse at center, #1a1d25 0%, #0b0d12 70%)',
          pointerEvents: 'none',
        }}
      />
    );
  const percent = Math.round(share * 100);
  return (
    <div
      data-testid="loading-screen"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '18px',
        background: 'radial-gradient(ellipse at center, #1a1d25 0%, #0b0d12 70%)',
        color: '#f4efe6',
        font: '24px/1.4 system-ui, "Microsoft YaHei", "PingFang SC", sans-serif',
        pointerEvents: 'none',
      }}
    >
      <div style={{ fontSize: '30px', fontWeight: 700, letterSpacing: '0.04em' }}>
        {t('loading.title')}
      </div>
      <div
        role="progressbar"
        aria-label={t('loading.title')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        data-testid="loading-bar"
        style={{
          width: 'min(560px, 70vw)',
          height: '14px',
          borderRadius: '7px',
          background: 'rgba(255,255,255,0.14)',
          border: '1px solid rgba(255,255,255,0.22)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${percent}%`,
            height: '100%',
            background: 'var(--ffp-accent, #f2c36b)',
          }}
        />
      </div>
      <div style={{ fontSize: '18px', opacity: 0.8 }} data-testid="loading-percent">
        {t('loading.percent', { percent })}
      </div>
    </div>
  );
}
