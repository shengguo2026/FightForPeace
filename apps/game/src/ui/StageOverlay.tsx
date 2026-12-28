import {
  ACHIEVEMENTS,
  S3_PREPARED_ROUTE,
  S4_MOMENTS,
  STAGE5_MOMENTS,
  REEDWATER_MOMENTS,
  SQ_MOMENTS,
  STORE,
  type Settlement,
} from '@ffp/platform';
import { StoryPip } from '../media/Cinematic';
import { HEROES } from '@ffp/sim';
import { useState } from 'preact/hooks';
import { dt, heroName, t, type TextId } from '../text/i18n';
import { PLAYER_COLORS, PromptText } from './InputPrompt';
import type { LabState } from './labState';
import { ART } from '../shell/ui';
import { soundCaption } from '../media/sounds';
import type { StageHudView } from './labState';

const box = {
  background: 'rgba(10,12,16,0.82)',
  border: '1px solid rgba(255,255,255,0.18)',
  borderRadius: '6px',
  padding: '8px 14px',
  color: '#f2f2f2',
} as const;

/**
 * M9 stage HUD on the interface layer: each player's interaction prompt on the lower edge
 * (only while actionable, drawn from that player's own bindings), the hold progress, the
 * story text of a clue or the sponsor evidence, and short notices.
 */
export function StageHud({ state }: { state: LabState }) {
  const hud = state.stage.value;
  if (!hud.active || state.results.value) return null;
  const players = state.players.value;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        font: '20px/1.5 system-ui, sans-serif',
      }}
      data-testid="stage-hud"
    >
      {hud.ledgers ? <LedgerStrip l={hud.ledgers} /> : null}
      {hud.medicine ? <MedicineStrip m={hud.medicine} /> : null}
      {hud.stage6 ? <MedicineStrip m={hud.stage6} id="stage6" /> : null}
      {hud.survey ? (
        // M37d (Guo): on the left under the hero panels, clear of the Evidence Tray (top right).
        <MedicineStrip m={hud.survey} id="survey" place={{ left: '16px', top: '250px' }} />
      ) : null}
      {hud.stage7 ? (
        // M39e: on the left just under the hero panel, clear of the beat banner.
        <MedicineStrip m={hud.stage7} id="stage7" place={{ left: '16px', top: '152px' }} />
      ) : null}
      <SoundCaption />
      {hud.remix ? (
        <div
          data-testid="hud-remix"
          style={{
            ...box,
            position: 'absolute',
            right: '16px',
            top: '110px',
            color: '#ffd27a',
            fontSize: '16px',
          }}
        >
          {t('m32c.remixBanner')}
        </div>
      ) : null}
      {hud.pip
        ? (() => {
            const shot = [
              ...S3_PREPARED_ROUTE.shots,
              ...SQ_MOMENTS.shots,
              ...S4_MOMENTS.shots,
              ...STAGE5_MOMENTS.flatMap((c) => c.shots),
              ...REEDWATER_MOMENTS.flatMap((c) => c.shots),
            ].find((x) => !('motif' in x) && x.id === hud.pip!.shot);
            return shot && !('motif' in shot) ? <StoryPip shot={shot} ms={hud.pip.ms} /> : null;
          })()
        : null}
      {hud.notice ? (
        <div
          data-testid="stage-notice"
          style={{ ...box, position: 'absolute', left: '16px', top: '150px' }}
        >
          {hud.notice}
        </div>
      ) : null}
      {hud.story ? (
        <div
          data-testid="stage-story"
          style={{
            ...box,
            position: 'absolute',
            left: '50%',
            top: '22%',
            transform: 'translateX(-50%)',
            maxWidth: '760px',
            textAlign: 'center',
            fontStyle: 'italic',
          }}
        >
          {hud.story}
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: `${promptBottom()}px`,
          display: 'flex',
          justifyContent: 'center',
          gap: '24px',
        }}
      >
        {hud.prompts.map((p) => {
          const ctx = players[p.slot]?.ctx ?? players[0]?.ctx;
          if (!ctx) return null;
          const color = PLAYER_COLORS[p.slot];
          return (
            <div style={box} data-testid={`stage-prompt-p${p.slot + 1}`}>
              <span style={{ color }}>P{p.slot + 1}</span>{' '}
              <PromptText text={p.text} ctx={ctx} color={color} />
              {p.progress >= 0 ? (
                <div
                  style={{
                    marginTop: '6px',
                    height: '8px',
                    background: 'rgba(255,255,255,0.15)',
                    borderRadius: '4px',
                  }}
                >
                  <div
                    data-testid={`stage-progress-p${p.slot + 1}`}
                    style={{
                      width: `${Math.round(Math.min(1, p.progress) * 100)}%`,
                      height: '100%',
                      background: color,
                      borderRadius: '4px',
                    }}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const GRADE_COLORS: Record<string, string> = {
  S: '#ffd76a',
  A: '#7ddc7d',
  B: '#8fc7ff',
  C: '#d0d0d0',
};

/**
 * The hold prompts sit just above the control hint bar, whose height grows when the hints
 * of two players wrap onto several lines (co-op), so a prompt is never hidden behind it.
 */
/** M32c: the caption of a meaningful Stage 5 sound (M33c: or Reedwater stinger), for 2.5 s. */
function SoundCaption() {
  const c = soundCaption.value;
  const [, tick] = useState(0);
  if (!c) return null;
  const left = 2500 - (performance.now() - c.at);
  if (left <= 0) return null;
  setTimeout(() => tick((n) => n + 1), left + 20);
  return (
    <div
      class="ffp-caption"
      data-testid="sound-caption"
      style={{
        ...box,
        position: 'absolute',
        left: '50%',
        bottom: '18%',
        transform: 'translateX(-50%)',
        fontSize: '16px',
      }}
    >
      [
      {c.key.startsWith('rw.')
        ? t(`m33c.caption.${c.key.slice(3)}` as TextId)
        : c.key.startsWith('mr.')
          ? t(`mr.caption.${c.key.slice(3)}` as TextId)
          : c.key.startsWith('s6.')
            ? t(`s6.sfx.${c.key.slice(3)}` as TextId)
            : t(`m32c.caption.${c.key}` as TextId)}
      ]
    </div>
  );
}

/**
 * M32c: the Stage 5 ledger strip (UI-S5-LEDGERS, cut by CSS from the 768 × 512 sheet: each
 * icon its own box) and a polite live region that announces a ledger change.
 */
const LEDGER_ICONS = {
  reserve: [
    [411, 38, 109, 116],
    [525, 21, 110, 132],
    [640, 29, 113, 133],
  ],
  warning: [
    [16, 190, 119, 114],
    [140, 190, 118, 114],
    [262, 190, 120, 114],
  ],
  evidence: [
    [405, 187, 117, 123],
    [522, 186, 115, 124],
    [640, 187, 114, 124],
  ],
} as const;
function LedgerStrip({ l }: { l: NonNullable<StageHudView['ledgers']> }) {
  return (
    <div
      data-testid="hud-ledgers"
      style={{
        position: 'absolute',
        right: '16px',
        top: '150px',
        display: 'flex',
        gap: '4px',
        alignItems: 'flex-start',
      }}
    >
      {(['reserve', 'warning', 'evidence'] as const).map((id) => {
        // Each icon's exact box on the sheet (M32c finding: a 120 px square showed the edge of
        // the next icon), scaled so its longer side is 36 px.
        const [x, y, w, h] = LEDGER_ICONS[id][l[id]]!;
        const k = 36 / Math.max(w, h);
        const [name, state] = l.labels[id];
        return (
          <div
            key={id}
            aria-hidden="true"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '64px',
              textAlign: 'center',
              lineHeight: 1.15,
              textShadow: '0 1px 2px #000',
            }}
          >
            <span
              data-testid={`hud-ledger-${id}`}
              data-state={l[id]}
              style={{
                width: `${w * k}px`,
                height: `${h * k}px`,
                margin: `${(36 - h * k) / 2}px 0`,
                backgroundImage: `url(${ART('icons-ledgers-s5')})`,
                backgroundSize: `${768 * k}px ${512 * k}px`,
                backgroundPosition: `${-x * k}px ${-y * k}px`,
              }}
            />
            <span style={{ fontSize: '11px', color: '#e8dcc0', marginTop: '3px' }}>{name}</span>
            <span
              data-testid={`hud-ledger-${id}-state`}
              style={{ fontSize: '11px', color: l[id] === 1 ? '#f0a070' : '#cfe8c8' }}
            >
              {state}
            </span>
          </div>
        );
      })}
      <span class="ffp-sr" role="status" aria-live="polite" data-testid="hud-ledger-live">
        {l.text}
      </span>
    </div>
  );
}

/** M34d: the Medicine Road convoy strip (B8 icon sheets, 3 × 2 cells of 256 px). */
function MedicineStrip({
  m,
  id = 'medicine',
  place = { right: '16px', top: '150px' },
}: {
  m: NonNullable<StageHudView['medicine']>;
  id?: string;
  place?: { left?: string; right?: string; top: string };
}) {
  return (
    <div
      data-testid={`hud-${id}`}
      style={{
        position: 'absolute',
        ...place,
        display: 'flex',
        gap: '4px',
        alignItems: 'flex-start',
        padding: '6px 8px',
        borderRadius: '8px',
        background: 'rgba(12, 14, 20, 0.62)',
      }}
    >
      {m.icons.map((i) => (
        <div
          key={i.id}
          aria-hidden="true"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '74px',
            textAlign: 'center',
            lineHeight: 1.15,
            textShadow: '0 1px 2px #000',
          }}
        >
          <span
            data-testid={`hud-${id}-${i.id}`}
            data-state={i.col}
            style={{
              width: '36px',
              height: '36px',
              backgroundImage: `url(${ART(i.sheet)})`,
              backgroundSize: '108px 72px',
              backgroundPosition: `${-i.col * 36}px ${-i.row * 36}px`,
            }}
          />
          <span style={{ fontSize: '13px', color: '#f3e7c8', marginTop: '3px' }}>{i.name}</span>
          <span style={{ fontSize: '13px', color: '#d6f0cf' }}>{i.state}</span>
        </div>
      ))}
      <span class="ffp-sr" role="status" aria-live="polite" data-testid={`hud-${id}-live`}>
        {m.text}
      </span>
    </div>
  );
}

function promptBottom(): number {
  let bar = 0;
  for (const el of document.querySelectorAll('[data-testid^="hint-p"]'))
    bar = Math.max(bar, (el as HTMLElement).offsetHeight);
  return Math.max(64, Math.ceil(bar) + 20);
}

/** M22: epilogue cards told by the Stage 2 ending chapters instead. */
const CHAPTER_CARDS = /^(formula|seal|justice|recovery\.|depot|invoice|lowland)/;

/** M9 results screen: the list of grades, the overall grade, the counters and the hook. */
export function ResultsOverlay({
  state,
  onAgain,
  onLab,
  village,
  continuedFrom,
  settlement,
  completion,
  again,
  hidden,
  chapters,
  onEpilogueDone,
}: {
  state: LabState;
  /** M13: hidden while the ending cinematic plays over it. */
  hidden?: () => boolean;
  onAgain: () => void;
  /** M12: whether Play again is offered (not in a Wi-Fi game). */
  again?: () => boolean;
  onLab: () => void;
  /** M10: started from the village, so the second button returns there. */
  village?: () => boolean;
  /** M10: the beat (0-based) a Continue started from, or null. */
  continuedFrom?: () => number | null;
  /** M11: each player's payout, records and achievements (null: not settled). */
  settlement?: () => readonly (Settlement | null)[];
  /** M21: what the run completed (a stage opened, new Museum entries). */
  completion?: () => readonly string[];
  /**
   * M22: the Community Recovery and Justice chapters play after the in-engine epilogue
   * cards (they tell the formula, seal, justice, recovery and depot cards' story), so
   * those cards are left out here; `onEpilogueDone` starts them.
   */
  chapters?: () => boolean;
  onEpilogueDone?: () => void;
}) {
  const r = state.results.value;
  // M20: the layered epilogue's cards come one by one before the results (Next / Skip).
  const [seen, setSeen] = useState<{ of: unknown; page: number }>({ of: null, page: 0 });
  if (!r || hidden?.()) return null;
  const page = seen.of === r ? seen.page : 0;
  const chaptered = chapters?.() ?? false;
  const cards = (r.epilogue ?? []).filter(
    (_, i) => !chaptered || !CHAPTER_CARDS.test(r.epilogueIds?.[i] ?? ''),
  );
  const turn = (to: number) => {
    setSeen({ of: r, page: to });
    if (to >= cards.length && chaptered) onEpilogueDone?.();
  };
  const toVillage = village?.() ?? false;
  const cont = continuedFrom?.() ?? null;
  const settled = settlement?.() ?? [];
  const button = (label: string, testId: string, run: () => void) => (
    <button
      data-testid={testId}
      data-nav
      style={{ font: '18px system-ui, sans-serif', padding: '8px 18px', marginRight: '12px' }}
      onClick={(e) => {
        (e.target as HTMLElement).blur();
        run();
      }}
    >
      {label}
    </button>
  );
  if (page < cards.length)
    return (
      <div
        data-testid="epilogue"
        data-shell-screen
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.75)',
          font: '22px/1.6 system-ui, sans-serif',
          color: '#f2f2f2',
          pointerEvents: 'auto',
        }}
      >
        <div style={{ ...box, padding: '28px 36px', maxWidth: '760px' }}>
          <div style={{ opacity: 0.7, fontSize: '16px', marginBottom: '10px' }}>
            {t('m20.epilogue')} · {page + 1}/{cards.length}
          </div>
          <div data-testid="epilogue-card" style={{ marginBottom: '20px' }}>
            {cards[page]}
          </div>
          {button(t('m20.next'), 'epilogue-next', () => turn(page + 1))}
          {button(t('m20.skip'), 'epilogue-skip', () => turn(cards.length))}
        </div>
      </div>
    );
  return (
    <div
      data-testid="results"
      data-shell-screen
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
        font: '20px/1.6 system-ui, sans-serif',
        color: '#f2f2f2',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          ...box,
          padding: '24px 32px',
          minWidth: '560px',
          maxWidth: '820px',
          maxHeight: '94vh',
          overflowY: 'auto',
        }}
      >
        <div style={{ fontSize: '30px', fontWeight: 'bold' }}>{r.title}</div>
        <div style={{ opacity: 0.8, marginBottom: '12px' }} data-testid="results-difficulty">
          {cont !== null && toVillage
            ? `${r.difficulty.split(' · ')[0]} · ${t('results.continued', { n: cont + 1 })}`
            : r.difficulty}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px' }}>
          <tbody>
            {r.grades.map((g) => (
              <tr data-testid="results-grade">
                <td style={{ padding: '4px 0' }}>{g.label}</td>
                <td style={{ textAlign: 'right', padding: '4px 16px' }}>{g.value}</td>
                <td
                  style={{
                    textAlign: 'right',
                    fontWeight: 'bold',
                    fontSize: '26px',
                    color: GRADE_COLORS[g.grade] ?? '#fff',
                  }}
                >
                  {g.grade}
                </td>
              </tr>
            ))}
            <tr>
              <td style={{ paddingTop: '8px', fontWeight: 'bold' }}>{t('run.overall')}</td>
              <td />
              <td
                data-testid="results-overall"
                style={{
                  textAlign: 'right',
                  fontWeight: 'bold',
                  fontSize: '40px',
                  color: GRADE_COLORS[r.overall] ?? '#fff',
                }}
              >
                {r.overall}
              </td>
            </tr>
            {r.rankNote ? (
              <tr>
                <td colSpan={3} data-testid="results-rank-note" style={{ color: '#ffd27a' }}>
                  {r.rankNote}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        <div data-testid="results-points" style={{ fontSize: '17px' }}>
          {t('results.points', { n: r.points })}
          {r.capped ? ` · ${t('results.capped', { category: r.capped })}` : ''}
        </div>
        <div data-testid="results-score" style={{ fontSize: '17px' }}>
          {t('results.score', { n: r.score.toLocaleString() })} ·{' '}
          {r.standard ? t('results.standard') : t('results.open')}
        </div>
        {r.remix ? (
          <div data-testid="results-remix" style={{ color: '#ffd27a', fontSize: '17px' }}>
            {t('m32c.remixBanner')}
          </div>
        ) : null}
        {r.cheatAssisted ? (
          <div data-testid="results-cheat" style={{ color: '#ffb36b', fontSize: '17px' }}>
            {t('results.cheatAssisted', { codes: r.cheatCodes.join(', ') })}
          </div>
        ) : null}
        {r.lines.map((l) => (
          <div style={{ fontSize: '17px' }}>{l}</div>
        ))}
        {(r.sections ?? []).map((sec) => (
          <div data-testid="results-section" style={{ marginTop: '10px', fontSize: '16px' }}>
            <div style={{ fontWeight: 'bold' }}>{sec.title}</div>
            {sec.lines.map((l) => (
              <div style={{ opacity: 0.9 }}>{l}</div>
            ))}
          </div>
        ))}
        {settled.map((s, slot) =>
          s ? <Payout s={s} slot={slot} many={settled.length > 1} /> : null,
        )}
        {(completion?.() ?? []).map((l) => (
          <div data-testid="results-completion" style={{ marginTop: '8px', color: '#9fe3a8' }}>
            {l}
          </div>
        ))}
        <div style={{ marginTop: '16px' }}>
          {(again?.() ?? true) ? button(t('results.again'), 'results-again', onAgain) : null}
          {toVillage
            ? button(t('results.village'), 'results-village', onLab)
            : button(t('run.backToLab'), 'results-lab', onLab)}
        </div>
      </div>
    </div>
  );
}

const PAY_KEY: Record<string, TextId> = {
  completion: 'pay.completion',
  difficulty: 'pay.difficulty',
  rank: 'pay.rank',
  firstClear: 'pay.firstClear',
  'firstRank.B': 'pay.firstRank',
  'firstRank.A': 'pay.firstRank',
  'firstRank.S': 'pay.firstRank',
  allClues: 'pay.allClues',
  achievement: 'pay.achievement',
  mastery: 'pay.mastery',
};

/** One player's payout: Credits lines (struck through when suppressed), records, mastery. */
function Payout({ s, slot, many }: { s: Settlement; slot: number; many: boolean }) {
  const achName = (id: string) =>
    dt(`${id}.name`, ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id);
  return (
    <div
      data-testid={`results-payout-p${slot + 1}`}
      style={{
        marginTop: '10px',
        paddingTop: '8px',
        borderTop: '1px solid rgba(255,255,255,0.2)',
        fontSize: '17px',
      }}
    >
      <b>
        {many ? `${t('common.player', { n: slot + 1 })} · ` : ''}
        {s.practice ? t('pay.practice') : t('pay.total', { n: s.total })}
      </b>
      {s.cheatAssisted ? <div style={{ color: '#ffb36b' }}>{t('pay.suppressed')}</div> : null}
      {s.lines.map((l) => (
        <div
          data-testid="results-pay-line"
          style={{
            textDecoration: l.suppressed ? 'line-through' : undefined,
            opacity: l.suppressed ? 0.6 : 1,
          }}
        >
          {t(PAY_KEY[l.id] ?? 'pay.completion', {
            name:
              l.id === 'achievement' && l.ref
                ? achName(l.ref)
                : l.id.startsWith('firstRank')
                  ? l.id.slice(-1)
                  : (l.ref ?? ''),
          })}{' '}
          +{l.amount}
        </div>
      ))}
      {s.newBest ? <div data-testid="results-best">{t('pay.newBest')}</div> : null}
      {s.achievements.length > 0 ? (
        <div data-testid="results-achievements">
          {t('pay.achievements', { names: s.achievements.map(achName).join(', ') })}
        </div>
      ) : null}
      {s.mastery.gained > 0 ? (
        <div data-testid="results-mastery">
          {t('pay.masteryGain', {
            hero: heroName(s.mastery.hero),
            n: s.mastery.gained,
            level: s.mastery.to,
          })}
        </div>
      ) : null}
      {s.granted.length > 0 ? (
        <div data-testid="results-granted">
          {t('pay.granted', {
            names: s.granted
              .map((id) => {
                const item = STORE.find((x) => x.id === id);
                const a = HEROES.find((h) => h.id === item?.hero)?.actions.find(
                  (x) => x.id === item?.action,
                );
                return a ? dt(`hero.${item!.hero}.action.${a.id}`, a.name) : id;
              })
              .join(', '),
          })}
        </div>
      ) : null}
    </div>
  );
}

/** M9 portable build v1: the game version, always in the lower right corner. */
export function VersionTag({ version }: { version: string }) {
  return (
    <div
      data-testid="version"
      style={{
        position: 'absolute',
        right: '8px',
        bottom: '2px',
        font: '11px system-ui, sans-serif',
        color: 'rgba(255,255,255,0.55)',
        pointerEvents: 'none',
      }}
    >
      Fight For Peace v{version}
    </div>
  );
}
