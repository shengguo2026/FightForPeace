import type * as Phaser from 'phaser';
import {
  DamonMode,
  type Fighter,
  M40Event,
  type M40State,
  PK_ACCOUNTS,
  PK_TOKENS,
  PkHold,
  PkJob,
  fxToPixels,
  nonCombatant,
  pkArchiveCondition,
  pkBranchDone,
  pkHoldNeed,
} from '@ffp/sim';
import { t, type TextId } from '../text/i18n';
import type { TextPool } from './pursuitView';
import type { M40Snapshot, M40Step } from './m40View';

const px = fxToPixels;
/** The suite door's size: as the Forum doors, about 1.2 times a person (playtest M40b). */
const DOOR_SIZE = 1.2;
/** Damon looks startled this long after a control is secured under his hand (frames). */
const STARTLED = 45;

/** What the M40c drawing needs of the M40b view: its brushes and its sprite placing. */
export interface M40cPen {
  g: Phaser.GameObjects.Graphics;
  words: TextPool;
  /** Places a sheet cell standing at (x, z); false without art. */
  place(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    flip?: boolean,
    size?: number,
    prop?: boolean,
  ): boolean;
  put(id: number, ok: boolean): void;
}

const tokenName = (i: number) => t(`m40c.hud.token.${i}` as TextId);

/** The site text of an M40c job (its warning key part), '' for other jobs. */
export function m40cSite(m: { room: M40Snapshot['room'] }, kind: number, target: number): string {
  const v = m.room;
  if (kind === PkJob.Archive)
    return v.archive?.actions[target]?.kind === 1 ? 'corrupt' : 'relocate';
  if (kind === PkJob.Delete) return v.spine?.deletions[target]?.kind === 1 ? 'index' : 'backup';
  if (kind === PkJob.Cut) return 'cut';
  return '';
}

/** The warning text key of a job (M40b keys for M40b jobs). */
export function m40cWarnKey(kind: number, site: string): TextId | null {
  if (kind === PkJob.Archive || kind === PkJob.Delete || kind === PkJob.Cut)
    return `m40c.warn.${site}` as TextId;
  return null;
}

/** The label of an M40c hold or its hint (PkHold 10 to 23), null for M40b holds. */
export function m40cHoldKey(kind: 'hold' | 'hint', hold: number): TextId | null {
  return hold >= PkHold.Secure && hold < PkHold.Platform
    ? (`m40c.${kind}.${hold}` as TextId)
    : null;
}

/** A ring on the floor and a label above an object (the M40b look). */
function ring(p: M40cPen, x: number, z: number, w: number, color: number, alpha: number): void {
  p.g.lineStyle(3, color, alpha);
  p.g.strokeEllipse(x, z + 4, w, 40);
}

/**
 * M40c on screen: the records cages and Council custody (PROP-S8-ARCHIVE, PROP-S8-COMMAND), the
 * Data Spine's backup nodes, their manual key switches, the patch panel and the index
 * (PROP-S8-DATA), the vault's keys, index and folios, and Damon in his suite with its three
 * controls and the door. Reads the simulation only.
 */
export function drawM40c(p: M40cPen, m: M40Snapshot, frame: number): void {
  const c = m.state.c;
  const v = m.room;
  if (!c) return;
  const blink = Math.floor(frame / 8) % 2 === 0;
  const a = c.archive;
  if (v.archive && a) {
    v.archive.groups.forEach((g, i) => {
      const id = 500 + i;
      const cell = a.secured[i] ? 2 : a.hit[i] ? 1 : 0;
      p.put(id, p.place(id, 'prop.s8-archive', cell, g.x, g.z - 30, false, 1, true));
      const key = a.secured[i] ? 'm40c.group.secured' : a.hit[i] ? 'm40c.group.hit' : 'm40c.group';
      const color = a.secured[i] ? '#a8f0b0' : a.hit[i] ? '#ffb38a' : '#e8dcc0';
      p.words.put(g.x, g.z - 330, t(key), 13, color);
    });
    const k = v.archive.custody;
    p.put(509, p.place(509, 'prop.s8-command', 2, k.x, k.z - 30, false, 1, true));
    if (!a.transferred && a.secured.every(Boolean))
      ring(p, k.x, k.z, 200, 0xa8f0b0, blink ? 0.9 : 0.5);
    p.words.put(
      k.x,
      k.z - 300,
      t(a.transferred ? 'm40c.custody.done' : 'm40c.custody'),
      14,
      a.transferred ? '#a8f0b0' : '#cfe0ff',
    );
  }
  const s = c.spine;
  if (v.spine && s) {
    v.spine.nodes.forEach((n, i) => {
      const id = 510 + i;
      p.put(id, p.place(id, 'prop.s8-data', s.isolated[i] ? 1 : 0, n.x, n.z - 30, false, 1, true));
      const key = s.isolated[i] ? 'm40c.node.isolated' : s.hit[i] ? 'm40c.node.hit' : 'm40c.node';
      const color = s.isolated[i] ? '#a8f0b0' : s.hit[i] ? '#ffb38a' : '#e8dcc0';
      p.words.put(n.x, n.z - 330, t(key), 13, color);
      if (!s.isolated[i]) {
        // The slower manual key switch in front: a ring and its name (the floor shows it).
        const f = n.fallback;
        ring(p, f.x, f.z, 150, 0xffe7a3, s.path ? 0.45 : blink ? 0.9 : 0.5);
        p.words.put(f.x, f.z - 60, t('m40c.fallback'), 12, '#ffe7a3');
      }
    });
    const pa = v.spine.path;
    p.put(520, p.place(520, 'prop.s8-data', 2, pa.x, pa.z - 30, false, 1, true));
    if (!s.path) ring(p, pa.x, pa.z, 170, 0xff9a7a, blink ? 0.9 : 0.5);
    p.words.put(
      pa.x,
      pa.z - 300,
      t(s.path ? 'm40c.path.up' : 'm40c.path.cut'),
      13,
      s.path ? '#a8f0b0' : '#ff9a7a',
    );
    const ix = v.spine.index;
    p.put(521, p.place(521, 'prop.s8-data', 3, ix.x, ix.z - 30, false, 1, true));
    const ik = s.preserved ? 'm40c.index.preserved' : s.indexHit ? 'm40c.index.hit' : 'm40c.index';
    p.words.put(
      ix.x,
      ix.z - 300,
      t(ik),
      13,
      s.preserved ? '#a8f0b0' : s.indexHit ? '#ffb38a' : '#e8dcc0',
    );
  }
  if (v.accounts && c.accounts) vault(p, m, blink);
  if (v.damon && c.damon) suite(p, m, frame, blink);
}

function vault(p: M40cPen, m: M40Snapshot, blink: boolean): void {
  const def = m.room.accounts!;
  const acc = m.state.c!.accounts!;
  const r = m.state.record;
  const b = r.branches[PK_ACCOUNTS]!;
  const open = !b.skipped && !pkBranchDone(r, PK_ACCOUNTS);
  def.keys.forEach((k, i) => {
    const id = 530 + i;
    p.put(id, p.place(id, 'prop.s8-data', 5, k.x, k.z - 30, false, 1, true));
    p.words.put(
      k.x,
      k.z - 300,
      t(acc.keys[i] ? 'm40c.key.turned' : 'm40c.key'),
      13,
      acc.keys[i] ? '#a8f0b0' : '#ffe7a3',
    );
  });
  if (open && b.step <= 1) {
    ring(p, def.skip.x, def.skip.z, 150, 0xd8d8d8, 0.6);
    p.words.put(def.skip.x, def.skip.z - 60, t('m40c.skip'), 13, '#d8d8d8');
  }
  const ix = def.index;
  p.put(533, p.place(533, 'prop.s8-data', 3, ix.x, ix.z - 30, false, 1, true));
  p.words.put(ix.x, ix.z - 300, t('m40c.vault.index'), 13, acc.index ? '#a8f0b0' : '#cfe0ff');
  def.folios.forEach((f, i) => {
    const id = 534 + i;
    p.put(id, p.place(id, 'prop.s8-archive', acc.folios[i] ? 4 : 5, f.x, f.z - 30, false, 1, true));
    p.words.put(
      f.x,
      f.z - 300,
      t(acc.folios[i] ? 'm40c.folio.secured' : 'm40c.folio'),
      13,
      acc.folios[i] ? '#a8f0b0' : '#cfe0ff',
    );
  });
  const k = def.custody;
  p.put(538, p.place(538, 'prop.s8-command', 2, k.x, k.z - 30, false, 1, true));
  if (open && b.step === 5) ring(p, k.x, k.z, 200, 0xa8f0b0, blink ? 0.9 : 0.5);
  p.words.put(k.x, k.z - 300, t('m40c.vault.custody'), 13, '#cfe0ff');
  if (open && b.step === 6) {
    ring(p, def.exit.x, def.exit.z, 220, 0xa8f0b0, blink ? 0.9 : 0.4);
    p.words.put(def.exit.x, def.exit.z - 60, t('m40c.exit'), 14, '#a8f0b0');
  }
}

function suite(p: M40cPen, m: M40Snapshot, frame: number, blink: boolean): void {
  const def = m.room.damon!;
  const s = m.state;
  const d = s.c!.damon!;
  def.controls.forEach((k, i) => {
    const id = 540 + i;
    const off = d.secured[i] || d.done[i];
    p.put(id, p.place(id, 'prop.s8-command', off ? 1 : 0, k.x, k.z - 30, false, 1, true));
    const working = d.act === i;
    if (working) ring(p, k.x, k.z, 190, 0xff7a5a, blink ? 0.9 : 0.5);
    const state = d.secured[i]
      ? ` · ${t('m40c.control.secured')}`
      : d.done[i]
        ? ` · ${t(`m40c.control.done.${i}` as TextId)}`
        : '';
    const color = d.secured[i]
      ? '#a8f0b0'
      : d.done[i]
        ? '#ffb38a'
        : working
          ? '#ff9a7a'
          : '#e8dcc0';
    p.words.put(k.x, k.z - 300, `${t(`m40c.control.${i}` as TextId)}${state}`, 13, color);
  });
  const door = def.door;
  const opened = d.mode !== DamonMode.Suite;
  // Playtest M40c (Guo 2026-12-29: "the door is too small"): the Forum's full-height door
  // (PROP-S8-SERVICES cells 2 and 3) a head above the heroes, as the care wing door.
  p.put(
    545,
    p.place(545, 'prop.s8-services', opened ? 3 : 2, door.x, door.z - 40, false, DOOR_SIZE, true),
  );
  const doorKey = opened ? 'm40c.door.open' : s.record.sealed ? 'm40c.door.sealed' : 'm40c.door';
  p.words.put(door.x, door.z - 470, t(doorKey), 14, opened ? '#a8f0b0' : '#ffe7a3');
  if (d.mode === DamonMode.Out) return;
  const x = px(d.x);
  const z = px(d.z);
  const flip = d.facing < 0;
  let ok: boolean;
  if (d.mode === DamonMode.Escorted)
    ok = p.place(546, 'npc.s8-damon.escort-walk', Math.floor(frame / 8) % 6, x, z, flip);
  else if (d.mode === DamonMode.Raised) {
    // The custody hold's thirds: assessment, rights notification, restraint (NPC-S8-DAMON-CUSTODY).
    const h = s.hold.find((k) => k.kind === PkHold.Custody);
    const third = h
      ? Math.min(2, Math.floor((h.progress * 3) / pkHoldNeed(PkHold.Custody, s)))
      : -1;
    ok =
      third < 0
        ? p.place(546, 'npc.s8-damon.sheet.suite', 4, x, z, flip)
        : p.place(546, 'npc.s8-damon.custody', [1, 3, 5][third]!, x, z, flip);
  } else {
    const startled =
      s.log.kind === M40Event.Damon && s.log.b === 2 && frame - s.log.frame < STARTLED;
    const cell = startled ? 3 : d.act >= 0 ? d.act : 5;
    ok = p.place(546, 'npc.s8-damon.sheet.suite', cell, x, z, flip);
  }
  p.put(546, ok);
  if (!ok) {
    p.g.fillStyle(0x3a4050, 1);
    p.g.fillRect(x - 24, z - 260, 48, 260);
  }
  const mode = t(`m40c.damon.mode.${d.mode}` as TextId);
  p.words.put(x, z - 320, `${t('m40c.damon.name')} · ${mode}`, 14, '#e8dcc0');
  const act = m.damon;
  if (act && d.mode === DamonMode.Suite) {
    // His warned action: written out with the share done (lesson AA5), above him and the control.
    const pct = Math.round(act.share * 100);
    p.words.put(
      x,
      z - 380,
      `${t(`m40c.damon.warn.${act.act}` as TextId)} ${pct}%`,
      16,
      blink ? '#ff9a7a' : '#ffd27a',
    );
    p.g.lineStyle(6, 0xffd27a, 0.9);
    p.g.beginPath();
    p.g.arc(x, z - 150, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * act.share);
    p.g.strokePath();
  }
}

/** The M40c lines of the record panel (upper right). */
export function m40cPanel(
  m: M40Snapshot,
  line: (text: string, color?: string, size?: number) => void,
): void {
  const c = m.state.c;
  const r = m.state.record;
  const v = m.room;
  if (!c) return;
  if (v.archive || v.spine || v.damon) {
    line(t('m40c.hud.archive'), '#cfe0ff');
    const cond = pkArchiveCondition(r);
    line(
      `${t('m40c.hud.condition')}: ${t(`m40c.hud.condition.${cond}` as TextId)}`,
      cond > 0 ? '#ffd27a' : '#a8f0b0',
      16,
    );
    PK_TOKENS.forEach((_, i) =>
      line(
        `${tokenName(i)}: ${t(r.tokens[i] ? 'm40c.hud.spent' : 'm40c.hud.kept')}`,
        r.tokens[i] ? '#ffd27a' : '#d8d8d8',
        16,
      ),
    );
    if (r.repeats > 0) line(`${t('m40c.hud.repeats')}: ${r.repeats}`, '#ffd27a', 16);
  }
  if (v.accounts) {
    const b = r.branches[PK_ACCOUNTS]!;
    line(
      `${t('m40c.accounts.title')}: ${t(b.skipped ? 'm40c.accounts.skipped' : (`m40c.accounts.${b.step}` as TextId))}`,
      b.skipped ? '#d8d8d8' : pkBranchDone(r, PK_ACCOUNTS) ? '#a8f0b0' : '#ffe7a3',
      16,
    );
  }
  if (v.damon && c.damon) {
    line(
      `${t('m40c.hud.damon')}: ${t(`m40c.damon.mode.${c.damon.mode}` as TextId)}`,
      '#d8d8d8',
      16,
    );
    const n = r.custodyEntries.filter(Boolean).length;
    line(`${t('m40c.hud.ledger')}: ${n}`, n > 0 ? '#ffd27a' : '#d8d8d8', 16);
    if (r.sealed) line(t('m40c.hud.sealed'), '#ffd27a', 16);
  }
  if (c.recoveries > 0) line(`${t('m40c.hud.recoveries')}: ${c.recoveries}`, '#ffd27a', 16);
}

/** The name of the Archive and Data Preservation ledger (null for other ledgers). */
export function m40cLedgerName(id: string): string | null {
  return id === 'property.archive-data' ? t('m40c.hud.archive-data') : null;
}

/** The call-out of an M40c event (or null). */
export function m40cEventKey(s: M40State): TextId | null {
  const l = s.log;
  switch (l.kind) {
    case M40Event.Recovered:
      return 'm40c.event.recovered';
    case M40Event.Spent:
      return 'm40c.event.spent';
    case M40Event.Repeat:
      return 'm40c.event.repeat';
    case M40Event.Secured:
      return `m40c.event.secured.${l.a}` as TextId;
    case M40Event.Path:
      return `m40c.event.path.${l.b === 1 ? 1 : 0}` as TextId;
    case M40Event.Damon:
      return `m40c.event.damon.${l.b}` as TextId;
    case M40Event.Suite:
      return l.a === 0 || l.a === 3 || l.a === 4 ? (`m40c.event.suite.${l.a}` as TextId) : null;
    case M40Event.Accounts:
      return l.a < 0 ? 'm40c.event.accounts.declined' : 'm40c.event.accounts';
    default:
      return null;
  }
}

/**
 * The next M40c step (lesson AZ7: a "Next:" line in every room): the records, the spine, the
 * vault, then Damon's suite. Null when no M40c part holds the room (the M40b steps follow).
 */
export function m40cNext(m: M40Snapshot, bodies: readonly Fighter[]): M40Step | null {
  const c = m.state.c;
  const v = m.room;
  const r = m.state.record;
  if (!c) return null;
  const n = (key: TextId, k: number) => t(key).replace('{n}', String(k));
  const fighting = bodies.filter((b) => b.team === 'enemy' && !b.ko && !nonCombatant(b));
  const a = c.archive;
  if (v.archive && a && !a.transferred) {
    const left = v.archive.groups.filter((_, i) => !a.secured[i]);
    if (left.length > 0)
      return { text: n('m40c.next.groups', left.length), x: left[0]!.x, z: left[0]!.z };
    return { text: t('m40c.next.transfer'), x: v.archive.custody.x, z: v.archive.custody.z };
  }
  const s = c.spine;
  if (v.spine && s && !(s.isolated.every(Boolean) && s.preserved)) {
    const left = v.spine.nodes.filter((_, i) => !s.isolated[i]);
    if (!s.path) {
      if (left.length > 0)
        return {
          text: n('m40c.next.fallback', left.length),
          x: left[0]!.fallback.x,
          z: left[0]!.fallback.z,
        };
      return { text: t('m40c.next.path'), x: v.spine.path.x, z: v.spine.path.z };
    }
    if (left.length > 0)
      return { text: n('m40c.next.nodes', left.length), x: left[0]!.x, z: left[0]!.z };
    return { text: t('m40c.next.index'), x: v.spine.index.x, z: v.spine.index.z };
  }
  const acc = c.accounts;
  if (v.accounts && acc) {
    const b = r.branches[PK_ACCOUNTS]!;
    const def = v.accounts;
    if (!b.skipped && !pkBranchDone(r, PK_ACCOUNTS)) {
      if (b.step === 0)
        return { text: t('m40c.next.accounts.0'), x: def.keys[0]!.x, z: def.keys[0]!.z };
      if (b.step === 1) {
        const k = def.keys.find((_, i) => !acc.keys[i]) ?? def.keys[1]!;
        return { text: t('m40c.next.accounts.1'), x: k.x, z: k.z };
      }
      if (b.step === 2) {
        const f = fighting[0];
        return f
          ? { text: t('m40c.next.accounts.2'), x: px(f.x), z: px(f.z) }
          : { text: t('m40c.next.accounts.2'), x: null };
      }
      if (b.step === 3) return { text: t('m40c.next.accounts.3'), x: def.index.x, z: def.index.z };
      if (b.step === 4) {
        const left = def.folios.filter((_, i) => !acc.folios[i]);
        const f = left[0] ?? def.folios[0]!;
        return { text: n('m40c.next.accounts.4', left.length), x: f.x, z: f.z };
      }
      if (b.step === 5)
        return { text: t('m40c.next.accounts.5'), x: def.custody.x, z: def.custody.z };
      return { text: t('m40c.next.accounts.6'), x: def.exit.x, z: def.exit.z };
    }
  }
  const d = c.damon;
  if (v.damon && d && d.mode !== DamonMode.Out) {
    const def = v.damon;
    if (d.mode === DamonMode.Escorted)
      return { text: t('m40c.next.damon.out'), x: px(d.x), z: px(d.z) };
    if (d.mode === DamonMode.Raised)
      return { text: t('m40c.next.damon.custody'), x: px(d.x), z: px(d.z) };
    if (d.act >= 0) {
      const k = def.controls[d.act]!;
      const control = t(`m40c.control.${d.act}` as TextId);
      return { text: t('m40c.next.damon.stop').replace('{control}', control), x: k.x, z: k.z };
    }
    const left = def.controls.filter((_, i) => !d.secured[i] && !d.done[i]);
    if (left.length > 0)
      return { text: n('m40c.next.damon.controls', left.length), x: left[0]!.x, z: left[0]!.z };
    const f = fighting[0];
    if (f) return { text: t('m40c.next.damon.protection'), x: px(f.x), z: px(f.z) };
    return { text: t('m40c.next.damon.suite'), x: def.door.x, z: def.door.z };
  }
  return null;
}
