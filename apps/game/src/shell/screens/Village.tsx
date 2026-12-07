import { can } from '../../system/probe';
import { useEffect, useState } from 'preact/hooks';
import { titleLoopSound } from '../../media/director';
import { locale, difficultyName, stageName, t } from '../../text/i18n';
import type { Shell } from '../shell';
import { useNav } from '../hooks';
import { ART, MenuIcon, Panel, Screen, hoverFocus } from '../ui';
import { AssetRegistry, STORE, museumNew, titleScreenFor } from '@ffp/platform';

/**
 * M13: the seamless Flow title loop behind the village menu (muted, decorative). The loop
 * and the menu picture are those of the latest stage this profile completed at least once
 * (`titleScreen` in progression.yaml), so Stage 2's dawn loop shows after a Stage 2 clear.
 */
const registry = new AssetRegistry();
import { itemName } from './Store';

type Item =
  | 'resume'
  | 'continue'
  | 'play'
  | 'missions'
  | 'academy'
  | 'store'
  | 'records'
  | 'museum'
  | 'guide'
  | 'settings';

/**
 * The Hybrid Village Command Menu (Module 16): the illustrated village with a short focus
 * menu. Continue only appears with a saved checkpoint and then takes the default focus.
 */
export function VillageScreen({ shell }: { shell: Shell }) {
  void locale.value;
  const p = shell.active.value;
  const cp = p?.checkpoint ?? null;
  const [focused, setFocused] = useState<Item>(
    p?.suspended ? 'resume' : cp ? 'continue' : 'play',
  );
  useNav();
  const detail: Record<Item, string> = {
    resume: p?.suspended
      ? t('m32c.resumeDetail', {
          stage: stageName(p.suspended.stage),
          difficulty: difficultyName(p.suspended.difficulty),
        })
      : '',
    continue: cp
      ? t('menu.continueDetail', {
          stage: stageName(cp.stage),
          beat: cp.beat + 1,
          difficulty: difficultyName(cp.difficulty),
        })
      : '',
    play: t('play.modeTitle'),
    missions: t('menu.missionsDetail'),
    academy: t('menu.academyDetail'),
    store: t('menu.storeDetail'),
    records: t('records.collection'),
    museum: t('m21.museumDetail'),
    guide: t('menu.guideDetail'),
    settings: t('settings.title'),
  };
  const item = (
    id: Item,
    label: string,
    icon: number | null,
    onPress: () => void,
    sheet?: string,
  ) => (
    <button
      type="button"
      class="ffp-btn"
      data-nav
      data-autofocus={focused === id ? '' : undefined}
      data-testid={`menu-${id}`}
      onFocus={() => setFocused(id)}
      onMouseMove={hoverFocus}
      onClick={onPress}
      style={{ padding: '4px 14px', margin: '4px 0' }}
    >
      {icon !== null ? <MenuIcon index={icon} sheet={sheet} /> : null}
      <span style={{ fontSize: '22px' }}>{label}</span>
    </button>
  );
  const fresh = p ? museumNew(p) : 0;
  const badgeItem = STORE.find((s) => s.id === p?.progress.badge);
  const badge = badgeItem ? itemName(badgeItem) : '';
  const storage =
    shell.storage.value === 'server'
      ? t('menu.storageServer')
      : shell.storage.value === 'indexeddb'
        ? t('menu.storageBrowser')
        : t('menu.storageMemory');
  const screen = titleScreenFor(p ?? null);
  const titleLoop = registry.video(screen.clip);
  const menuBg = screen.menuBg;
  // M32c: F01 plays with its approved sound at the music volume (the title music rests).
  const sounding =
    !!titleLoop?.video.audio &&
    can('videoCinematics') &&
    p?.settings.cinematics !== 'stills' &&
    !p?.settings.reducedFlashing;
  useEffect(() => {
    titleLoopSound.value = sounding;
    return () => void (titleLoopSound.value = false);
  }, [sounding]);
  const volume = p ? (p.settings.volumeMaster / 100) * (p.settings.volumeMusic / 100) : 0;
  return (
    <Screen bg={ART(menuBg)} dim align="start" testId="village">
      {titleLoop &&
      can('videoCinematics') &&
      p?.settings.cinematics !== 'stills' &&
      !p?.settings.reducedFlashing ? (
        <video
          key={titleLoop.url}
          data-testid="title-loop"
          data-clip={screen.clip}
          aria-hidden="true"
          autoplay
          muted={!sounding}
          ref={(v) => {
            if (v) v.volume = Math.max(0, Math.min(1, volume));
          }}
          loop
          playsInline
          poster={ART(menuBg)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: -2,
            pointerEvents: 'none',
          }}
        >
          {titleLoop.video.webm ? <source src={titleLoop.video.webm} type="video/webm" /> : null}
          <source src={titleLoop.video.mp4} type="video/mp4" />
        </video>
      ) : null}
      <div class="ffp-row" style={{ width: '88vw', alignItems: 'flex-start' }}>
        <div class="ffp-col" style={{ width: '440px' }}>
          <h1
            data-testid="title-logo"
            style={{
              fontSize: '54px',
              margin: '0 0 10px',
              color: '#f7e2b0',
              textShadow: '0 3px 12px rgba(0,0,0,0.8)',
              letterSpacing: '0.03em',
            }}
          >
            {t('title.logo')}
          </h1>
          {p?.suspended
            ? item('resume', t('m32c.resume'), 2, () => shell.resumeSuspended(), 'icons-hud')
            : null}
          {cp
            ? item('continue', t('menu.continue'), 2, () => shell.continueRun(), 'icons-hud')
            : null}
          {item('play', t('menu.play'), 0, () => shell.startPlay())}
          {item('missions', t('menu.missions'), 3, () => shell.openHub())}
          {item('academy', t('menu.academy'), 1, () => shell.go('academy'))}
          {item('store', t('menu.store'), 2, () => shell.go('store'))}
          {item('records', t('menu.records'), 3, () => shell.go('records'))}
          {item(
            'museum',
            fresh > 0 ? `${t('m21.museum')} · ${t('m21.newMark', { n: fresh })}` : t('m21.museum'),
            0,
            () => shell.go('museum'),
            'icons-extra',
          )}
          {item('guide', t('menu.guide'), 4, () => {
            shell.guideFrom.value = 'village';
            shell.go('guide');
          })}
          {item('settings', t('menu.settings'), 5, () => {
            shell.settingsFrom.value = 'village';
            shell.go('settings');
          })}
        </div>
        <div class="ffp-col" style={{ marginLeft: 'auto', width: '420px', gap: '12px' }}>
          <Panel testId="menu-detail">
            <div style={{ fontSize: '22px', fontWeight: 600 }}>{detail[focused]}</div>
          </Panel>
          {shell.readOnly.value ? <Panel testId="menu-readonly">{t('menu.readOnly')}</Panel> : null}
          {shell.recovered.value ? <Panel>{t('menu.recovered')}</Panel> : null}
          {shell.storage.value === 'memory' ? <Panel>{t('menu.noStorage')}</Panel> : null}
        </div>
      </div>
      <div
        class="ffp-hint"
        style={{
          position: 'absolute',
          right: '4%',
          bottom: '14px',
          display: 'flex',
          gap: '24px',
          pointerEvents: 'none',
        }}
      >
        <span data-testid="menu-profile">
          {t('menu.profile', { name: p?.name ?? '—' })}
          {badge ? ` · ${badge}` : ''}
        </span>
        <span data-testid="menu-credits">
          {t('store.credits', { n: p?.progress.credits ?? 0 })}
        </span>
        <span data-testid="menu-storage">{storage}</span>
        <span>{t('menu.version', { v: shell.gameVersion })}</span>
      </div>
    </Screen>
  );
}
