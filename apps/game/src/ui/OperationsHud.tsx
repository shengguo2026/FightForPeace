import { signal } from '@preact/signals';
import {
  OPS_CACHES,
  OPS_DATA,
  OpsCacheBlock,
  OpsEvent,
  OpsPhase,
  HEROES,
  opsCacheBlock,
  opsGuardHint,
  opsGuardView,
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
  /** M41c: the Safeguard panel (null in Defeat). */
  guard: OpsGuardHud | null;
}

/** M41c: what the Safeguard panel shows. */
export interface OpsGuardHud {
  /** The phase (0 to 2; -1 before the first). */
  phase: number;
  target: string;
  person: boolean;
  band: number;
  /** Extraction percent (phase 2 on), -1 before it starts. */
  extraction: number;
  transfer: boolean;
  /** The stabilization: 'here' (a hero beside the target can start it), 'out', 'used' or ''. */
  stabilize: '' | 'here' | 'out' | 'used';
}

/** The localized name of a target id (`ops-target.engineer`). */
export const opsTargetText = (id: string) =>
  t(`ops.target.${id.replace(/^ops-target\./, '')}` as TextId);
/** The localized condition of a band for a person or an object. */
export const opsBandText = (person: boolean, band: number) =>
  t(`ops.band.${person ? 'person' : 'object'}.${band}` as TextId);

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
  const g = opsGuardView(world);
  const name = g ? opsTargetText(g.target) : '';
  const guardCall = (): string => {
    if (!g) return '';
    switch (e.kind) {
      case OpsEvent.Perimeter:
        return t('ops.call.perimeter');
      case OpsEvent.Inbound:
        return t('ops.call.inbound');
      case OpsEvent.ChannelStopped:
        return t('ops.call.stopped');
      case OpsEvent.BandDown:
      case OpsEvent.TargetLost:
        return t('ops.call.band', { target: name, band: opsBandText(g.person, e.a) });
      case OpsEvent.Stabilized:
        return t('ops.call.stabilized', { target: name, band: opsBandText(g.person, e.a) });
      case OpsEvent.Responders:
        return t('ops.call.responders');
      case OpsEvent.Cleared:
        return t('ops.call.transferred');
      default:
        return '';
    }
  };
  const call =
    age < CALL_FRAMES && g
      ? guardCall()
      : age < CALL_FRAMES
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
    guard: g
      ? {
          phase: v.phase === OpsPhase.Before ? -1 : v.act,
          target: g.target,
          person: g.person,
          band: g.band,
          extraction: v.act >= 1 || g.transfer ? Math.trunc(g.progress / 10) : -1,
          transfer: g.transfer,
          stabilize: g.stabilized
            ? 'used'
            : team.some((f) => opsGuardHint(world, f))
              ? 'here'
              : g.kit && g.band > 0
                ? 'out'
                : '',
        }
      : null,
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
    // M41c Safeguard.
    case OpsEvent.Perimeter:
      audio.sting(OPERATIONS_STINGERS.perimeter);
      return;
    case OpsEvent.ChannelStart:
      audio.sfx('sfx.ops.objective-warning', 'critical');
      return;
    case OpsEvent.ChannelStopped:
      audio.sting(OPERATIONS_STINGERS.interrupted);
      return;
    case OpsEvent.Stabilized:
      audio.sfx('sfx.ops.stabilized', 'confirm');
      audio.sting(OPERATIONS_STINGERS.stabilized);
      return;
    case OpsEvent.Responders:
      audio.sfx('sfx.ops.responders', 'confirm');
      audio.sting(OPERATIONS_STINGERS.responders);
      return;
    default:
      return;
  }
}

let quarter = 0;
/** M41c: a short tick at each quarter of the extraction. */
function extractionTicks(world: World): void {
  const g = world.ops?.guard;
  if (!g) {
    quarter = 0;
    return;
  }
  const q = Math.trunc((g.progress * 4) / Math.max(1, g.need));
  if (q > quarter) audio.sfx('sfx.ops.extraction-tick', 'confirm');
  quarter = q;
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
  extractionTicks(w);
  // *Regroup and Retry* once when every hero is down (or the Safeguard target is lost).
  if (w.encounter?.result === 2 && failedAt < 0) {
    failedAt = w.frame;
    audio.sting(w.ops.guard ? OPERATIONS_STINGERS.retrySafeguard : OPERATIONS_STINGERS.retryDefeat);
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
      {v.guard ? <GuardPanel g={v.guard} /> : null}
      {v.phase === OpsPhase.Act && !v.guard ? (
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

const BAND_COLORS = ['#9fe07a', '#ffd27a', '#ff9a6a', '#ff7a7a'];

/**
 * M41c: the Safeguard panel: the phase, the protected target and its condition, the extraction
 * bar (phase 2 on), and the stabilization (where it can be started, or that it is used).
 */
function GuardPanel({ g }: { g: OpsGuardHud }) {
  const name = opsTargetText(g.target);
  return (
    <div
      data-testid="ops-guard"
      data-phase={g.phase}
      data-band={g.band}
      style={{
        ...box,
        position: 'absolute',
        right: '16px',
        top: '110px',
        fontSize: '17px',
        minWidth: '300px',
      }}
    >
      {g.phase >= 0 ? (
        <b data-testid="ops-guard-phase">
          {g.transfer
            ? t('ops.hud.transfer')
            : t('ops.hud.phase', { n: g.phase + 1, name: t(`ops.phase.${g.phase}` as TextId) })}
        </b>
      ) : null}
      <div data-testid="ops-guard-target">
        {t('ops.hud.protect')}: {name} ·{' '}
        <b data-testid="ops-guard-band" style={{ color: BAND_COLORS[g.band] }}>
          {opsBandText(g.person, g.band)}
        </b>
      </div>
      {g.extraction >= 0 ? (
        <div data-testid="ops-guard-extraction" data-percent={g.extraction}>
          <div style={{ fontSize: '0.85em' }}>
            {g.extraction >= 100
              ? t('ops.hud.extractionReady')
              : t('ops.hud.extraction', { n: g.extraction })}
          </div>
          <div
            style={{
              height: '8px',
              background: 'rgba(255,255,255,0.15)',
              borderRadius: '4px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.min(100, g.extraction)}%`,
                height: '100%',
                background: '#ffcf5a',
              }}
            />
          </div>
        </div>
      ) : null}
      {g.stabilize ? (
        <div
          data-testid="ops-guard-stabilize"
          data-state={g.stabilize}
          style={{ fontSize: '0.85em', color: g.stabilize === 'used' ? '#bbb' : '#9fe07a' }}
        >
          {g.stabilize === 'here'
            ? t('ops.hud.stabilize', { target: name })
            : g.stabilize === 'out'
              ? t('ops.hud.stabilizeOut', { target: name })
              : t('ops.hud.stabilizeUsed')}
        </div>
      ) : null}
    </div>
  );
}
