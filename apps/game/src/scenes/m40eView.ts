import { HanMode, M40Event, type M40State, PkHold, fxToPixels } from '@ffp/sim';
import { t, type TextId } from '../text/i18n';
import type { M40cPen } from './m40cView';
import type { M40Snapshot, M40Step } from './m40View';

const px = fxToPixels;

/** The label of an M40e hold or its hint (PkHold 28 to 31), null for other holds. */
export function m40eHoldKey(kind: 'hold' | 'hint', hold: number): TextId | null {
  return hold >= PkHold.CommandControl && hold <= PkHold.Transport
    ? (`m40e.${kind}.${hold}` as TextId)
    : null;
}

function ring(p: M40cPen, x: number, z: number, w: number, color: number, alpha: number): void {
  p.g.lineStyle(3, color, alpha);
  p.g.strokeEllipse(x, z + 4, w, 40);
}

/** The Forum's full-height door a head above the heroes (as M40b's exits). */
const EXIT_SIZE = 1.15;
/**
 * Playtest M40e (Guo 2026-12-30: "devices were standing in air"): the consoles and controls stand
 * on the floor just in front of the wall's foot, below their floor point (the solids stay put).
 */
const PROP_DROP = 12;
/** The chamber's door: the care wing's and Damon's suite door size (m40cView). */
const DOOR_SIZE = 1.2;
/** The door stands this far right of where Han waits (pixels). */
const CHAMBER_DOOR_DX = 260;
/** The Atrium bench's middle sits this far left of its cell's middle (m40View). */
const BENCH_SHIFT = 62;

/**
 * M40e on screen: the command floor's three facility controls (PROP-S8-COMMAND 0 working, 1
 * secured by the Council) and its exits (PROP-S8-ATRIUM doors); End the Withdrawal's two
 * custody-records consoles (2 open, 3 locked), the transport controls (4) and the leadership
 * chamber's door (5); Han Weiming at the records station (NPC-S8-HAN-POSES), his warned attempt
 * written out with its share (lesson AA5), his untargetable walk to the chamber (NPC-S8-HAN-WALK),
 * seated in the chamber, the Council's custody steps at its door (NPC-S8-HAN-CUSTODY) and his
 * escorted walk out (NPC-S8-HAN-ESCORT-WALK); Rhea's warned suppression over Wenshou.
 */
export function drawM40e(p: M40cPen, m: M40Snapshot, frame: number): void {
  const e = m.state.e;
  const v = m.room;
  if (!e) return;
  const blink = Math.floor(frame / 8) % 2 === 0;
  const cmd = e.command;
  if (v.command && cmd) {
    v.command.controls.forEach((k, i) => {
      const id = 700 + i;
      const done = cmd.controls[i] === true;
      p.put(id, p.place(id, 'prop.s8-command', done ? 1 : 0, k.x, k.z + PROP_DROP, false, 1, true));
      p.words.put(
        k.x,
        k.z - 300,
        t(done ? 'm40e.control.done' : 'm40e.control'),
        13,
        done ? '#a8f0b0' : '#e8dcc0',
      );
    });
    v.command.exits.forEach((k, i) => {
      const id = 705 + i;
      const open = cmd.exits[i] === true;
      p.put(id, p.place(id, 'prop.s8-atrium', open ? 1 : 0, k.x, k.z - 40, false, EXIT_SIZE, true));
      p.words.put(
        k.x,
        k.z - 470,
        t(open ? 'm40e.exit.open' : 'm40e.exit'),
        13,
        open ? '#a8f0b0' : '#cfe0ff',
      );
    });
  }
  const wd = v.withdrawal;
  const h = e.han;
  if (wd && h) {
    wd.records.forEach((k, i) => {
      const id = 710 + i;
      const locked = h.secured[i] === true;
      const lost = h.done[i] === true && !locked;
      p.put(
        id,
        p.place(id, 'prop.s8-command', locked ? 3 : 2, k.x, k.z + PROP_DROP, false, 1, true),
      );
      if (h.act === i) ring(p, k.x, k.z, 190, 0xff7a5a, blink ? 0.9 : 0.5);
      const key = locked ? 'm40e.records.secured' : lost ? 'm40e.records.lost' : 'm40e.records';
      p.words.put(
        k.x,
        k.z - 300,
        t(key),
        13,
        locked ? '#a8f0b0' : lost ? '#ffb38a' : h.act === i ? '#ff9a7a' : '#e8dcc0',
      );
    });
    (e.transport ?? []).forEach((done, i) => {
      const k = wd.transport[i]!;
      const id = 715 + i;
      p.put(id, p.place(id, 'prop.s8-command', 4, k.x, k.z + PROP_DROP, false, 1, true));
      p.words.put(
        k.x,
        k.z - 300,
        t(done ? 'm40e.transport.done' : 'm40e.transport'),
        13,
        done ? '#a8f0b0' : '#e8dcc0',
      );
    });
  } else p.put(715, false);
  // The leadership chamber's door: where Han waits, and where the Council takes him.
  // Playtest M40e (Guo 2026-12-30: "the door are too small"): the Forum's full-height door
  // (PROP-S8-SERVICES 2 closed, 3 open) a head above the heroes, beside where Han waits.
  const chamber = v.rhea?.chamber ?? wd?.chamber;
  if (chamber) {
    const open = !!h && h.mode >= HanMode.Custody;
    const dx = chamber.x + CHAMBER_DOOR_DX;
    p.put(
      720,
      p.place(720, 'prop.s8-services', open ? 3 : 2, dx, chamber.z - 40, false, DOOR_SIZE, true),
    );
    p.words.put(dx, chamber.z - 470, t('m40e.chamber'), 13, '#cfe0ff');
  }
  if (h) han(p, m, h, frame, blink);
  // Rhea's one warned suppression of Wenshou's active effect (the tell over Wenshou).
  const w = m.state.wenshou;
  if (e.rhea.suppress === 1 && w) {
    const x = px(w.x);
    const z = px(w.z);
    ring(p, x, z, 260, 0xff7a5a, blink ? 0.9 : 0.45);
    p.words.put(x, z - 330, t('m40e.warn.suppress'), 16, blink ? '#ff9a7a' : '#ffd27a');
  }
}

function han(
  p: M40cPen,
  m: M40Snapshot,
  h: NonNullable<NonNullable<M40State['e']>['han']>,
  frame: number,
  blink: boolean,
): void {
  if (h.mode === HanMode.Out) {
    p.put(725, false);
    return;
  }
  const x = px(h.x);
  const z = px(h.z);
  const flip = h.facing < 0;
  let ok: boolean;
  switch (h.mode) {
    case HanMode.Transition:
      ok = p.place(725, 'npc.s8-han.walk', Math.floor(frame / 8) % 6, x, z, flip);
      break;
    case HanMode.Chamber:
      // Playtest M40e ("Han sit on air"): he sits on a bench (PROP-S8-ATRIUM 5) drawn behind him.
      p.put(
        726,
        p.place(
          726,
          'prop.s8-atrium',
          5,
          x + (flip ? -BENCH_SHIFT : BENCH_SHIFT),
          z - 2,
          flip,
          1,
          true,
        ),
      );
      ok = p.place(725, 'npc.s8-han.sheet.poses', 4, x, z, flip);
      break;
    case HanMode.Custody:
      ok = p.place(725, 'npc.s8-han.custody', [0, 2, 3, 5][Math.min(3, h.custody)]!, x, z, flip);
      break;
    case HanMode.Escorted:
      ok = p.place(725, 'npc.s8-han.escort-walk', Math.floor(frame / 8) % 6, x, z, flip);
      break;
    default:
      ok = p.place(725, 'npc.s8-han.sheet.poses', h.act >= 0 ? 2 : 0, x, z, flip);
  }
  p.put(725, ok);
  if (!ok) {
    p.g.fillStyle(0x3a4050, 1);
    p.g.fillRect(x - 24, z - 260, 48, 260);
  }
  p.words.put(
    x,
    z - 320,
    `${t('m40e.han.name')} · ${t(`m40e.han.mode.${h.mode}` as TextId)}`,
    14,
    '#e8dcc0',
  );
  const act = m.han;
  if (act && h.mode === HanMode.Station) {
    const pct = Math.round(act.share * 100);
    p.words.put(x, z - 380, `${t('m40e.warn.records')} ${pct}%`, 16, blink ? '#ff9a7a' : '#ffd27a');
    p.g.lineStyle(6, 0xffd27a, 0.9);
    p.g.beginPath();
    p.g.arc(x, z - 150, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * act.share);
    p.g.strokePath();
  }
}

/** The M40e lines of the record panel (upper right). */
export function m40ePanel(
  m: M40Snapshot,
  line: (text: string, color?: string, size?: number) => void,
): void {
  const e = m.state.e;
  const v = m.room;
  const r = m.state.record;
  if (!e) return;
  if (v.command && e.command) {
    const c = e.command;
    const n = c.controls.filter(Boolean).length;
    const x = c.exits.filter(Boolean).length;
    line(
      `${t('m40e.hud.controls')}: ${n}/${c.controls.length} · ${t('m40e.hud.exits')}: ${x}/${c.exits.length}`,
      c.secured ? '#a8f0b0' : '#d8d8d8',
      16,
    );
  }
  if (v.withdrawal && e.han) {
    const lost = e.han.done.filter((d, i) => d && !e.han!.secured[i]).length;
    const kept = e.han.secured.filter(Boolean).length;
    line(
      `${t('m40e.hud.records')}: ${t('m40e.hud.kept')} ${kept} · ${t('m40e.hud.lost')} ${lost}`,
      lost > 0 ? '#ffb38a' : '#a8f0b0',
      16,
    );
    if (e.transport)
      line(
        `${t('m40e.hud.transport')}: ${e.transport.filter(Boolean).length}/${e.transport.length}`,
        e.cleared ? '#a8f0b0' : '#d8d8d8',
        16,
      );
  }
  if (v.rhea) {
    line(
      `${t('m40e.hud.answers')}: ${r.answers.filter(Boolean).length}/${r.answers.length} · ${t('m40e.hud.wearables')}: ${r.wearables.filter(Boolean).length}/${r.wearables.length}`,
      r.answers.every(Boolean) ? '#a8f0b0' : '#ffe7a3',
      16,
    );
    const facts = [
      r.batonRemoved ? t('m40e.hud.baton') : '',
      r.disarmed ? t('m40e.hud.disarm') : '',
    ].filter(Boolean);
    if (facts.length > 0) line(facts.join(' · '), '#d8d8d8', 16);
  }
}

/** The call-out of an M40e event (or null). */
export function m40eEventKey(s: M40State): TextId | null {
  const l = s.log;
  switch (l.kind) {
    case M40Event.Command:
      return `m40e.event.command.${l.a}` as TextId;
    case M40Event.Han:
      return `m40e.event.han.${l.a}` as TextId;
    case M40Event.Rhea:
      return `m40e.event.rhea.${l.a}` as TextId;
    case M40Event.Transport:
      return 'm40e.event.transport';
    default:
      return null;
  }
}

/**
 * The next M40e step (lesson AZ7): the controls, the exits; Han's warned attempt and its console,
 * the consoles, the transport controls; then Rhea (the fight is the default step); the Council's
 * custody of Han at the chamber door.
 */
export function m40eNext(m: M40Snapshot): M40Step | null {
  const e = m.state.e;
  const v = m.room;
  if (!e) return null;
  const n = (key: TextId, k: number) => t(key).replace('{n}', String(k));
  const c = e.command;
  if (v.command && c) {
    const left = v.command.controls.filter((_, i) => !c.controls[i]);
    if (left.length > 0)
      return { text: n('m40e.next.controls', left.length), x: left[0]!.x, z: left[0]!.z };
    const shut = v.command.exits.filter((_, i) => !c.exits[i]);
    if (shut.length > 0)
      return { text: n('m40e.next.exits', shut.length), x: shut[0]!.x, z: shut[0]!.z };
  }
  const h = e.han;
  const wd = v.withdrawal;
  if (wd && h) {
    if (h.mode === HanMode.Station) {
      const i = h.act >= 0 ? h.act : h.done.findIndex((d, k) => !d && !h.secured[k]);
      if (i >= 0) {
        const k = wd.records[i]!;
        return { text: t(h.act >= 0 ? 'm40e.next.stop' : 'm40e.next.records'), x: k.x, z: k.z };
      }
    }
    if (e.transport) {
      const left = wd.transport.filter((_, i) => !e.transport![i]);
      if (left.length > 0)
        return { text: n('m40e.next.transport', left.length), x: left[0]!.x, z: left[0]!.z };
    }
  }
  if (h && (h.mode === HanMode.Custody || h.mode === HanMode.Escorted))
    return { text: t('m40e.next.han'), x: px(h.x), z: px(h.z) };
  return null;
}

/** M40e: the Command and Custody Infrastructure ledger's panel name (or null). */
export function m40eLedgerName(id: string): string | null {
  return id === 'property.command-custody' ? t('m40e.hud.command-custody') : null;
}
