import {
  EscortMode,
  LinkPhase,
  M40Event,
  type M40State,
  PkBenefit,
  PkHold,
  PkJob,
  PlatformPhase,
  fxToPixels,
  peaceHubOutcome,
  pkRouteState,
} from '@ffp/sim';
import { t, type TextId } from '../text/i18n';
import type { M40cPen } from './m40cView';
import type { M40Snapshot, M40Step } from './m40View';

const px = fxToPixels;

/** The label of an M40d hold or its hint (PkHold 24 to 27), null for other holds. */
export function m40dHoldKey(kind: 'hold' | 'hint', hold: number): TextId | null {
  return hold >= PkHold.Platform ? (`m40d.${kind}.${hold}` as TextId) : null;
}

/** The warning text key of a route seal (null for other jobs). */
export function m40dWarnKey(kind: number): TextId | null {
  return kind === PkJob.Seal ? 'm40d.warn.seal' : null;
}

function ring(p: M40cPen, x: number, z: number, w: number, color: number, alpha: number): void {
  p.g.lineStyle(3, color, alpha);
  p.g.strokeEllipse(x, z + 4, w, 40);
}

const BENEFIT = ['timing', 'positioning', 'reserve'] as const;

/**
 * M40d on screen: the three command platforms with their amber lamps (PROP-S8-YARD 0 active, 1
 * dark), the seal boxes (2 closed, 3 opened with the key), the override cabinet (4) and the Hub
 * credentials (5), the fixed convoy (VEH-S8-CONVOY-LOOP), the Command pair's link (a dashed amber
 * line with a diamond at each end, broken when it rests), and the Hub's escort result: the active
 * position (VEH-S8-ESCORT 1) with its warned lane and finite Guard and ammunition, disabled
 * neutral cover (2), and the barrier (VEH-S8-BARRIER 0) with its marked alternate approach.
 */
/** Guo 2026-12-29: the vans at adult-to-van proportion (a van stands a head above the heroes). */
const VAN = 1.7;
/** The convoy is a high-roof van: a little smaller in its cell, so it draws at 1.5. */
const CONVOY = 1.5;

export function drawM40d(p: M40cPen, m: M40Snapshot, frame: number): void {
  const d = m.state.d;
  const v = m.room;
  if (!d) return;
  const blink = Math.floor(frame / 8) % 2 === 0;
  if (v.yard && d.platforms) {
    v.yard.platforms.forEach((def, i) => {
      const pl = d.platforms![i]!;
      const id = 600 + i;
      const lit = pl.phase === PlatformPhase.Benefit || (pl.phase === PlatformPhase.Tell && blink);
      const cell = pl.phase === PlatformPhase.Disabled || pl.phase === PlatformPhase.Dark ? 1 : 0;
      p.put(id, p.place(id, 'prop.s8-yard', cell, def.x, def.z - 30, false, 1, true));
      const name = t(`m40d.platform.${BENEFIT[def.benefit] ?? 'timing'}` as TextId);
      const state =
        pl.phase === PlatformPhase.Disabled
          ? t('m40d.platform.disabled')
          : pl.phase === PlatformPhase.Dark
            ? t('m40d.platform.dark')
            : pl.phase === PlatformPhase.Tell
              ? t('m40d.platform.tell')
              : pl.phase === PlatformPhase.Benefit
                ? t('m40d.platform.active')
                : t('m40d.platform.idle');
      p.words.put(
        def.x,
        def.z - 330,
        `${name} · ${state} · ${t('m40d.platform.pulses').replace('{n}', String(pl.pulses))}`,
        13,
        pl.phase === PlatformPhase.Disabled ? '#a8f0b0' : lit ? '#ffb38a' : '#e8dcc0',
      );
      if (pl.phase === PlatformPhase.Tell)
        ring(p, def.x, def.z + 20, 220, 0xffb38a, blink ? 0.9 : 0.4);
      if (lit && def.benefit === PkBenefit.Reserve) {
        ring(p, v.yard!.reserve.x, v.yard!.reserve.z, 240, 0xffd27a, 0.6);
        p.words.put(v.yard!.reserve.x, v.yard!.reserve.z - 60, t('m40d.reserve'), 12, '#ffd27a');
      }
    });
  }
  const r = d.route;
  if (v.route && r) {
    v.route.seals.forEach((def, i) => {
      const id = 610 + i;
      const done = m.state.record.seals[i] === true;
      const shut = r.boxes[i] === true;
      p.put(id, p.place(id, 'prop.s8-yard', shut ? 3 : 2, def.x, def.z - 30, false, 1, true));
      const key = done ? 'm40d.seal.done' : shut ? 'm40d.seal.secured' : 'm40d.seal';
      p.words.put(def.x, def.z - 380, t(key), 13, done ? '#ffb38a' : shut ? '#a8f0b0' : '#e8dcc0');
    });
    const o = v.route.override;
    p.put(620, p.place(620, 'prop.s8-yard', 4, o.x, o.z - 30, false, 1, true));
    p.words.put(
      o.x,
      o.z - 320,
      t(r.override ? 'm40d.override.done' : 'm40d.override'),
      13,
      r.override ? '#a8f0b0' : '#cfe0ff',
    );
    const c = v.route.credentials;
    p.put(621, p.place(621, 'prop.s8-yard', 5, c.x, c.z - 30, false, 1, true));
    if (r.override && !r.credentials) ring(p, c.x, c.z, 200, 0xa8f0b0, blink ? 0.9 : 0.5);
    p.words.put(
      c.x,
      c.z - 320,
      t(r.credentials ? 'm40d.credentials.done' : 'm40d.credentials'),
      13,
      r.credentials ? '#a8f0b0' : '#cfe0ff',
    );
    // The convoy on the back lane: driving cells 0 to 2, stopped 3 (it always reaches the Hub).
    const moving = !r.arrived && frame > 0;
    const cell = r.arrived ? 3 : Math.floor(frame / 8) % 3;
    p.put(
      630,
      moving || r.arrived
        ? p.place(
            630,
            'vehicle.s8-convoy.loop',
            cell,
            px(r.convoyX),
            px(r.convoyZ),
            false,
            CONVOY,
            true,
          )
        : false,
    );
  }
  // The Command pair's link: a dashed amber line between them while it holds.
  for (const l of m.pairs) {
    if (l.phase === LinkPhase.Spent) continue;
    const up = l.phase === LinkPhase.Up;
    const cmd = l.phase === LinkPhase.Command;
    const color = up ? 0xffc04d : cmd ? 0xffe7a3 : 0x8a8a8a;
    const ax = l.ax;
    const ay = l.az - 230;
    const bx = l.bx;
    const by = l.bz - 230;
    const n = 14;
    p.g.lineStyle(3, color, up || cmd ? 0.9 : 0.4);
    for (let k = 0; k < n; k += 2) {
      if (!up && !cmd && k === n / 2) continue;
      p.g.lineBetween(
        ax + ((bx - ax) * k) / n,
        ay + ((by - ay) * k) / n,
        ax + ((bx - ax) * (k + 1)) / n,
        ay + ((by - ay) * (k + 1)) / n,
      );
    }
    for (const [x, y] of [
      [ax, ay],
      [bx, by],
    ] as const) {
      p.g.fillStyle(color, up || cmd ? 1 : 0.5);
      p.g.fillTriangle(x, y - 10, x + 8, y, x, y + 10);
      p.g.fillTriangle(x, y - 10, x - 8, y, x, y + 10);
    }
    p.words.put(
      (ax + bx) / 2,
      Math.min(ay, by) - 24,
      t(up ? 'm40d.link.up' : cmd ? 'm40d.link.command' : 'm40d.link.rest'),
      12,
      up ? '#ffc04d' : '#d8d8d8',
    );
  }
  const e = d.escort;
  const def = v.escort;
  if (e && def) {
    if (e.barrier) {
      const b = def.barrier;
      p.put(640, p.place(640, 'vehicle.s8-barrier.states', 0, b.x, b.z + b.hd, false, 1, true));
      p.words.put(b.x, b.z - 230, t('m40d.barrier'), 13, '#ffd27a');
      ring(p, b.approach.x, b.approach.z, 200, 0xa8f0b0, blink ? 0.8 : 0.45);
      p.words.put(b.approach.x, b.approach.z - 50, t('m40d.approach'), 12, '#a8f0b0');
    } else p.put(640, false);
    if (e.mode !== EscortMode.None) {
      const cell = e.mode === EscortMode.Active ? 1 : 2;
      p.put(
        641,
        p.place(641, 'vehicle.s8-escort.states', cell, def.x, def.z + 30, true, VAN, true),
      );
      const key =
        e.mode === EscortMode.Active
          ? 'm40d.escort.active'
          : e.mode === EscortMode.Neutral
            ? 'm40d.escort.neutral'
            : 'm40d.escort.inert';
      p.words.put(
        def.x,
        def.z - 450,
        t(key),
        14,
        e.mode === EscortMode.Active ? '#ff9a7a' : '#d8d8d8',
      );
      if (e.mode === EscortMode.Active) {
        p.words.put(
          def.x,
          def.z - 426,
          `${t('m40d.escort.guard')}: ${e.guard} · ${t('m40d.escort.ammo')}: ${e.ammo}`,
          13,
          '#ffd27a',
        );
        // The warned lane: always marked; bright with its tell before each shot.
        const l = def.lane;
        const warn = e.phase === 1;
        p.g.fillStyle(0xff7a5a, warn ? (blink ? 0.32 : 0.2) : 0.07);
        p.g.fillRect(l.from, l.z - l.hd, l.to - l.from, l.hd * 2);
        p.g.lineStyle(2, 0xff7a5a, warn ? 0.9 : 0.35);
        p.g.strokeRect(l.from, l.z - l.hd, l.to - l.from, l.hd * 2);
        if (warn)
          p.words.put((l.from + l.to) / 2, l.z - l.hd - 20, t('m40d.warn.shot'), 15, '#ff9a7a');
      }
      // Guo 2026-12-29 ("I saw the warning, but no attack came"): the shot itself shows for a
      // moment: a flash at the van's window and a tracer down the whole lane at chest height.
      const shotAt = e.ammo < def.ammo && e.phase === 0 ? e.at - def.every : -1;
      const since = frame - shotAt;
      if (shotAt >= 0 && since >= 0 && since < 18) {
        const l = def.lane;
        const a = 1 - since / 18;
        const mx = def.x - 260;
        const my = def.z - 240;
        p.g.fillStyle(0xfff2b0, a);
        p.g.fillCircle(mx, my, Math.max(8, 34 - since * 2));
        p.g.lineStyle(6, 0xffe08a, a);
        p.g.lineBetween(mx, my, l.from, l.z - 110);
        p.g.lineStyle(2, 0xffffff, a);
        p.g.lineBetween(mx, my, l.from, l.z - 110);
      }
    } else p.put(641, false);
  }
}

/** The M40d lines of the record panel (upper right). */
export function m40dPanel(
  m: M40Snapshot,
  line: (text: string, color?: string, size?: number) => void,
): void {
  const d = m.state.d;
  const v = m.room;
  const r = m.state.record;
  if (!d) return;
  if (v.yard && d.platforms) {
    const off = d.platforms.filter((p) => p.phase === PlatformPhase.Disabled).length;
    line(`${t('m40d.hud.platforms')}: ${off}/3`, off === 3 ? '#a8f0b0' : '#d8d8d8', 16);
  }
  if (v.route || v.escort) {
    const s = pkRouteState(r);
    line(
      `${t('m40d.hud.route')}: ${t(`m40d.route.${s}` as TextId)}`,
      s > 0 ? '#ffd27a' : '#a8f0b0',
      16,
    );
  }
  if (v.escort) {
    const out = peaceHubOutcome(r);
    line(
      `${t('m40d.hud.gates')}: ${r.gates.filter(Boolean).length}/3 · ${t(`m40d.hub.${out.escort}` as TextId)}${out.barrier ? ` · ${t('m40d.barrier')}` : ''}`,
      out.escort === 'active' ? '#ffd27a' : '#d8d8d8',
      16,
    );
  }
  if (d.reserves.length > 0) line(`${t('m40d.hud.reserves')}: ${d.reserves.length}`, '#d8d8d8', 16);
}

/** The call-out of an M40d event (or null). */
export function m40dEventKey(s: M40State): TextId | null {
  const l = s.log;
  switch (l.kind) {
    case M40Event.Platform:
      return `m40d.event.platform.${l.b}` as TextId;
    case M40Event.Link:
      return `m40d.event.link.${l.b}` as TextId;
    case M40Event.Seal:
      return `m40d.event.seal.${l.b}` as TextId;
    case M40Event.Route:
      return `m40d.event.route.${l.a}` as TextId;
    case M40Event.Escort:
      return l.a === 0 ? null : (`m40d.event.escort.${l.a}` as TextId);
    default:
      return null;
  }
}

/** The next M40d step (lesson AZ7): the platforms, the seal boxes, the override, the credentials. */
export function m40dNext(m: M40Snapshot): M40Step | null {
  const d = m.state.d;
  const v = m.room;
  if (!d) return null;
  if (v.yard && d.platforms) {
    const left = v.yard.platforms.filter(
      (_, i) => d.platforms![i]!.phase !== PlatformPhase.Disabled,
    );
    if (left.length > 0)
      return {
        text: t('m40d.next.platforms').replace('{n}', String(left.length)),
        x: left[0]!.x,
        z: left[0]!.z,
      };
  }
  const r = d.route;
  if (v.route && r) {
    const open = v.route.seals.findIndex((_, i) => !r.boxes[i] && !m.state.record.seals[i]);
    if (open >= 0) {
      const s = v.route.seals[open]!;
      return { text: t('m40d.next.seal'), x: s.x, z: s.z };
    }
    if (!r.override)
      return { text: t('m40d.next.override'), x: v.route.override.x, z: v.route.override.z };
    if (!r.credentials)
      return {
        text: t('m40d.next.credentials'),
        x: v.route.credentials.x,
        z: v.route.credentials.z,
      };
    if (!r.arrived) return { text: t('m40d.next.convoy'), x: px(r.convoyX), z: px(r.convoyZ) };
  }
  return null;
}

/** M40d: the Operations and Transport Infrastructure ledger's panel name (or null). */
export function m40dLedgerName(id: string): string | null {
  return id === 'property.operations-transport' ? t('m40d.hud.operations-transport') : null;
}
