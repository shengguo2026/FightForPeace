import { signal } from '@preact/signals';
import {
  OPS_CACHES,
  OPS_DATA,
  OpsCacheBlock,
  OpsEvent,
  OpsPhase,
  HEROES,
  opsCacheBlock,
  opsView,
  type World,
} from '@ffp/sim';
import { OPERATIONS_STINGERS } from '@ffp/platform';
import type { GameSession } from '../game';
import { audio } from '../media/audio';
import { heroName, locale, t, type TextId } from '../text/i18n';
import { PLAYER_COLORS } from './InputPrompt';

/**
 * M41b: the *Defeat* operation's interface (plan decision 9): the act banner with the count left
 * and the Operation Captain's name while he stands, the intermission panel (each hero's column:
 * the three caches after acts 2 and 4 with the reason an option is disabled, or Ready; the time
 * left; the unanimity line), the countdown, and short call-outs. The panel only shows what the
 * simulation holds (`opsView`); every choice is made by the players' own inputs in the
 * simulation, so Wi-Fi peers and replays agree.
 */
export interface OpsHudSeat {
  slot: number;
  hero: string;
  cursor: number;
  cache: number;
  ready: boolean;
  blocks: number[];
}
export interface OpsHudView {
  act: number;
  acts: number;
  phase: number;
  seconds: number;
  remaining: number;
  captain: boolean;
  cacheOffered: boolean;
  seats: OpsHudSeat[];
  call: string;
}

export const opsHud = signal<OpsHudView | null>(null);

const CALL_FRAMES = 150;
let lastEvent = -1;

function view(world: World): OpsHudView | null {
  const v = opsView(world);
  if (!v) return null;
  const s = world.ops!;
  const seats: OpsHudSeat[] = [];
  const team = world.bodies
    .filter((b) => b.team === 'hero' && !b.ext?.support)
    .sort((a, b) => a.slot - b.slot);
  for (const f of team) {
    const slot = f.slot;
    const seat = v.seats[slot]!;
    seats.push({
      slot,
      hero: HEROES[f.hero]?.id ?? '',
      cursor: seat.cursor,
      cache: seat.cache,
      ready: seat.ready,
      blocks: OPS_CACHES.map((_, i) => opsCacheBlock(f, i)),
    });
  }
  const e = s.event;
  const age = world.frame - e.frame;
  const call =
    age < CALL_FRAMES
      ? e.kind === OpsEvent.CaptainDown
        ? t('ops.call.captainDown')
        : e.kind === OpsEvent.ActCleared
          ? t('ops.call.waveCleared', { n: e.a + 1 })
          : e.kind === OpsEvent.Cleared
            ? t('ops.call.cleared')
            : ''
      : '';
  return {
    act: v.act,
    acts: v.acts,
    phase: v.phase,
    seconds: Math.ceil(v.left / 60),
    remaining: v.remaining,
    captain: v.captain !== 0 && !v.captainDown,
    cacheOffered: v.cacheOffered,
    seats,
    call,
  };
}

/** Sounds and stingers of the operation's events (once each, presentation only). */
function sounds(world: World): void {
  const e = world.ops?.event;
  if (!e || e.kind === OpsEvent.None || e.frame === lastEvent) return;
  lastEvent = e.frame;
  switch (e.kind) {
    case OpsEvent.ActStart:
      audio.sfx('sfx.ops.wave-start', 'confirm');
      audio.sting(OPERATIONS_STINGERS.waveStart);
      return;
    case OpsEvent.ActCleared:
      audio.sfx('sfx.ops.wave-cleared', 'confirm');
      audio.sting(OPERATIONS_STINGERS.waveCleared);
      return;
    case OpsEvent.Cache:
      audio.sfx('sfx.ops.cache-chosen', 'confirm');
      audio.sting(OPERATIONS_STINGERS.cache);
      return;
    case OpsEvent.CaptainDown:
      audio.sting(OPERATIONS_STINGERS.captain);
      return;
    default:
      return;
  }
}

let failedAt = -1;
/** Every render frame: the panel's view, and the operation's sounds. */
export function refreshOps(session: GameSession): void {
  const w = session.world;
  if (!w.ops) {
    if (opsHud.value) opsHud.value = null;
    lastEvent = -1;
    failedAt = -1;
    return;
  }
  sounds(w);
  // *Regroup and Retry* once when every hero is down.
  if (w.encounter?.result === 2 && failedAt < 0) {
    failedAt = w.frame;
    audio.sting(OPERATIONS_STINGERS.retryDefeat);
  }
  const next = view(w);
  if (JSON.stringify(next) !== JSON.stringify(opsHud.value)) opsHud.value = next;
}

const box = {
  background: 'rgba(36,24,12,0.88)',
  border: '2px solid #ff9f4a',
  borderRadius: '8px',
  padding: '10px 16px',
  color: '#f6ead6',
} as const;

function CacheOption({ seat, i }: { seat: OpsHudSeat; i: number }) {
  const id = OPS_CACHES[i]!;
  const def = OPS_DATA.caches[i]!;
  const block = seat.blocks[i]!;
  const taken = seat.cache === i;
  const focus = seat.cache < 0 && seat.cursor === i;
  return (
    <div
      data-testid={`ops-cache-p${seat.slot + 1}-${i}`}
      data-focus={focus ? 'true' : 'false'}
      data-taken={taken ? 'true' : 'false'}
      data-blocked={block !== OpsCacheBlock.None ? 'true' : 'false'}
      style={{
        border: `2px solid ${taken ? '#9fe07a' : focus ? '#ffd27a' : 'rgba(255,255,255,0.2)'}`,
        borderRadius: '6px',
        padding: '4px 8px',
        marginTop: '4px',
        opacity: block !== OpsCacheBlock.None && !taken ? 0.5 : 1,
      }}
    >
      <b>
        {taken ? '✓ ' : focus ? '▶ ' : ''}
        {t(`ops.cache.${id}` as TextId)}
      </b>
      <div style={{ fontSize: '0.8em' }}>
        {block !== OpsCacheBlock.None && !taken
          ? t(`ops.cache.block.${block}` as TextId)
          : t(`ops.cache.desc.${id}` as TextId, { n: def.percent })}
      </div>
    </div>
  );
}

/** The operation's interface on the game screen. */
export function OpsHud() {
  void locale.value;
  const v = opsHud.value;
  if (!v) return null;
  const inter = v.phase === OpsPhase.Intermission;
  return (
    <div
      data-testid="ops-hud"
      data-act={v.act}
      data-phase={v.phase}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        font: '20px/1.4 system-ui, sans-serif',
      }}
    >
      {v.phase === OpsPhase.Act ? (
        <div
          data-testid="ops-act"
          style={{ ...box, position: 'absolute', right: '16px', top: '110px', fontSize: '17px' }}
        >
          <b>{t('ops.hud.act', { n: v.act + 1, of: v.acts })}</b>
          {' · '}
          {t('ops.hud.left', { n: v.remaining })}
          {v.captain ? (
            <div data-testid="ops-captain" style={{ color: '#ffb36b' }}>
              ★ {t('ops.hud.captain')}
            </div>
          ) : null}
        </div>
      ) : null}
      {v.phase === OpsPhase.Countdown ? (
        <div
          data-testid="ops-countdown"
          style={{
            ...box,
            position: 'absolute',
            left: '50%',
            top: '38%',
            transform: 'translateX(-50%)',
          }}
        >
          <b>{t('ops.hud.countdown', { n: v.act + 2 })}</b>
        </div>
      ) : null}
      {inter ? (
        <div
          data-testid="ops-intermission"
          data-cache={v.cacheOffered ? 'true' : 'false'}
          style={{
            ...box,
            position: 'absolute',
            left: '50%',
            top: '30%',
            transform: 'translateX(-50%)',
            minWidth: '420px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '24px' }}>
            <b>{t('ops.hud.intermission')}</b>
            <span data-testid="ops-seconds">{t('ops.hud.seconds', { n: v.seconds })}</span>
          </div>
          <div style={{ display: 'flex', gap: '18px', marginTop: '6px' }}>
            {v.seats.map((seat) => (
              <div
                data-testid={`ops-seat-p${seat.slot + 1}`}
                style={{ flex: 1, minWidth: '200px' }}
              >
                <div style={{ color: PLAYER_COLORS[seat.slot] }}>
                  {t('ops.hud.player', { n: seat.slot + 1 })} · {heroName(seat.hero)}
                </div>
                {v.cacheOffered ? [0, 1, 2].map((i) => <CacheOption seat={seat} i={i} />) : null}
                <div
                  data-testid={`ops-ready-p${seat.slot + 1}`}
                  data-ready={seat.ready ? 'true' : 'false'}
                  style={{
                    marginTop: '6px',
                    color: seat.ready ? '#9fe07a' : '#ffd27a',
                    fontSize: '0.85em',
                  }}
                >
                  {seat.ready
                    ? `✓ ${t('ops.hud.ready')}`
                    : v.cacheOffered && seat.cache < 0
                      ? t('ops.hud.cacheHint')
                      : t('ops.hud.readyHint')}
                </div>
              </div>
            ))}
          </div>
          {v.seats.length > 1 ? (
            <div class="ffp-hint" style={{ fontSize: '0.75em', marginTop: '6px' }}>
              {t('ops.hud.unanimous')}
            </div>
          ) : null}
        </div>
      ) : null}
      {v.call ? (
        <div
          data-testid="ops-call"
          style={{
            ...box,
            position: 'absolute',
            left: '50%',
            top: '120px',
            transform: 'translateX(-50%)',
            fontSize: '18px',
          }}
        >
          {v.call}
        </div>
      ) : null}
    </div>
  );
}
