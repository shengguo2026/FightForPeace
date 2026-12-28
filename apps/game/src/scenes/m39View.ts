import * as Phaser from 'phaser';
import {
  type Fighter,
  HL_EFFECTS,
  HL_GROUPS,
  HL_LEDGERS,
  HL_PROPERTY,
  type HiddenRoomDef,
  HlHold,
  HlJob,
  HlLedgerState,
  HlRobotState,
  M39Event,
  type M39State,
  TomasStep,
  WenshouMode,
  WitnessMode,
  GuardMode,
  LiftMode,
  HL_C,
  handshakeNeed,
  fxToPixels,
  hlPropertyBand,
} from '@ffp/sim';
import { type AssetRegistry, ledgerName } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { audio } from '../media/audio';
import { m39Sounds } from './m39Sounds';
import { TextPool } from './pursuitView';

const px = fxToPixels;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;
/** Simulation frames a walking group may keep its place before it is drawn standing. */
const STILL = 8;

/** What the renderer reads of a Hidden Ledger room each frame. */
export interface M39Snapshot {
  state: M39State;
  room: HiddenRoomDef;
  /** Each crew job by actor id: its kind, whether it is being worked, its tell share (0 to 1). */
  jobs: ReadonlyMap<number, { kind: number; working: boolean; share: number; paused: boolean }>;
  /** Wenshou's effects in this room's allocation (HL_EFFECTS ids). */
  effects: readonly string[];
  /** The standing heroes: where they are and what Interact would start there (HlHold). */
  heroes: readonly { slot: number; x: number; z: number; hint: number }[];
}

/**
 * Each record drawn as the place it is kept (B8): the Acquisition Ledger in the consultancy's
 * filing cabinet (PROP-S7-CONSULT 4), the Operations Register in the route-history mirror unit
 * (PROP-S7-FREIGHT 5, unplugged once secured), the Strategy Memorandum at the Forum's catalogue
 * desk (PROP-S7-FORUM 3).
 */
const RECORD_ART: readonly { sheet: string; cell: number; secured: number }[] = [
  { sheet: 'prop.s7-consult', cell: 4, secured: 4 },
  { sheet: 'prop.s7-freight', cell: 5, secured: 5 },
  { sheet: 'prop.s7-forum', cell: 3, secured: 3 },
];

/**
 * Each witness group drawn as two of its people (B5): their walks while they walk, and their
 * cells on NPC-S7-WITNESS-STATES while they shelter or are safe (0 Zhou crouched, 1 Qin waiting,
 * 2 Xie relieved, 3 the staffer walking carefully, 4 Zhou safe in a blanket, 5 Qin speaking).
 */
const GROUP_ART: readonly { walks: readonly string[]; shelter: number; safe: number }[] = [
  { walks: ['npc.s7-auditor.walk', 'npc.s7-staff.walk'], shelter: 0, safe: 4 },
  { walks: ['npc.s7-dispatch.walk', 'npc.s7-worker.walk'], shelter: 1, safe: 5 },
  { walks: ['npc.s7-archivist.walk', 'npc.s7-clerk.walk'], shelter: 2, safe: 2 },
  { walks: ['npc.s7-analyst.walk'], shelter: 3, safe: 3 },
];

/**
 * VEH-S7-ROBOT-ACTIONS draws Wenshou 113 source px further left than the drive and states
 * sheets (its rear at x=92, not 205): the actions are shifted forward by that much.
 */
const ACTIONS_SHIFT = 113 * 0.75;

const EVENT_WORDS: Partial<Record<number, string>> = {
  [M39Event.Ordered]: 'm39c.event.ordered',
  [M39Event.FreightPaused]: 'm39c.event.paused',
  [M39Event.BarrierChanged]: 'm39c.event.barrier',
  [M39Event.Redirected]: 'm39c.event.redirected',
  [M39Event.Reset]: 'm39c.event.reset',
  [M39Event.Command]: 'm39c.event.command',
  [M39Event.Restored]: 'm39b.event.restored',
  [M39Event.Rerouted]: 'm39b.event.rerouted',
  [M39Event.RobotRefused]: 'm39b.event.refused',
  [M39Event.Paused]: 'm39b.event.paused',
  [M39Event.Busy]: 'm39b.event.busy',
};

const STATE_COLOR: Record<number, string> = {
  [HlLedgerState.Unlocated]: '#b8b8b8',
  [HlLedgerState.Identified]: '#ffe7a3',
  [HlLedgerState.UnderErasure]: '#ff9a7a',
  [HlLedgerState.Stabilized]: '#cfe0ff',
  [HlLedgerState.Secured]: '#a8f0b0',
  [HlLedgerState.Authenticated]: '#a8f0b0',
};

/** The label of a hold or its hint (M39b kinds 1 to 6, M39c 7 to 10). */
function holdKey(kind: 'hold' | 'hint', hold: number): TextId {
  return `${hold >= HlHold.Handshake ? 'm39c' : 'm39b'}.${kind}.${hold}` as TextId;
}

/** The marked warning of a crew job (M39b kinds 1 to 4, M39c 5 to 8). */
function warnKey(job: number): TextId {
  return `${job >= HlJob.Freight ? 'm39c' : 'm39b'}.warn.${job}` as TextId;
}

/**
 * Forum security on NPC-S7-FORUMSEC (Kong Rui's sheet, worn by his guards too): 0 at the post,
 * 2 withdrawing, 3 surrendering politely, 4 holding a door; Kong raises his palm (1) as the
 * order is given. Walking on NPC-S7-FORUMSEC-WALK.
 */
const GUARD_CELL: Record<number, number> = {
  [GuardMode.Post]: 0,
  [GuardMode.Withdrawn]: 2,
  [GuardMode.Surrendered]: 3,
  [GuardMode.Assisting]: 4,
};

/**
 * M39b: *The Hidden Ledger* on screen. The records where they are kept, with their state and
 * integrity; the heroes' holds and the untimed safe review; the witness groups on their routes
 * and the route controls; the crew's marked warnings with the tell written out (lesson AA5);
 * Wenshou driving, working and cooling, with the effect choice; Tomas's handover; the record
 * panel and event call-outs. Reads the simulation only.
 */
export class M39View {
  private g!: Phaser.GameObjects.Graphics;
  private card!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private hud!: TextPool;
  private readonly sprites = new Map<number, Phaser.GameObjects.Sprite>();
  private readonly warned = new Set<number>();
  private lastLog = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.25);
    this.card = this.scene.add.graphics().setDepth(29.5).setScrollFactor(0);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
    this.card.clear();
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
    for (const sp of this.sprites.values()) sp.setVisible(false);
  }

  /** Places one picture (sheet cell) standing at (x, z) at its sheet scale; false without art. */
  private place(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    flip = false,
    size = 1,
    prop = false,
  ): boolean {
    const meta = this.assets.sheet(sheet)?.sheet;
    const c = meta?.cells[cell];
    if (!meta || !c || !this.loaded(sheet)) return false;
    let sp = this.sprites.get(id);
    if (!sp) {
      sp = this.scene.add.sprite(0, 0, sheet, cell);
      this.sprites.set(id, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, cell);
    sp.setOrigin(0.5, c.foot / meta.cell);
    // Props are drawn at prop scale (an adult 300 px on the sheet, 296 px in play).
    // M39c: a cell drawn at another figure size (Zhou Yiran crouched) keeps the others' size.
    sp.setScale((prop ? 296 / 300 : (meta.scale ?? 1)) * (meta.cellScale?.[cell] ?? 1) * size);
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(m: M39Snapshot, bodies: readonly Fighter[], frame: number, width: number): void {
    this.g.clear();
    this.card.clear();
    this.words.begin();
    this.hud.begin();
    const used = new Set<number>();
    const s = m.state;
    const v = m.room;
    const put = (id: number, ok: boolean) => ok && used.add(id);
    // --- the records -----------------------------------------------------------------------
    v.records.forEach((r, i) => {
      const l = s.record.ledgers[r.ledger]!;
      const art = RECORD_ART[r.ledger]!;
      const cell = l.state >= HlLedgerState.Secured ? art.secured : art.cell;
      put(20 + i, this.place(20 + i, art.sheet, cell, r.x, r.z, false, 1, true));
      const color = STATE_COLOR[l.state] ?? '#ffffff';
      this.g.lineStyle(3, Phaser.Display.Color.HexStringToColor(color).color, 0.9);
      this.g.strokeEllipse(r.x, r.z + 6, 220, 46);
      const name = t(ledgerName(HL_LEDGERS[r.ledger]!, false) as TextId);
      this.words.put(r.x, r.z - 330, name, 16, '#ffffff');
      this.words.put(
        r.x,
        r.z - 308,
        `${t(`s7.ledger.state.${l.state}` as TextId)} · ${t(`s7.integrity.${l.integrity}` as TextId)}`,
        14,
        color,
      );
    });
    // --- route controls and the groups ------------------------------------------------------
    v.groups.forEach((g, i) => {
      const id = 40 + i;
      const rec = s.record.groups[g.group]!;
      put(
        id,
        this.place(id, 'prop.s7-consult', 5, g.control.x, g.control.z - 60, false, 0.6, true),
      );
      // The route the group will take, dotted on the floor.
      const w = s.witnesses[i];
      if (w && w.mode !== WitnessMode.Safe) {
        const pts = g.routes[w.route] ?? [];
        this.g.lineStyle(3, w.route === 0 ? 0x9fd3a8 : w.route === 1 ? 0xffd27a : 0xff9a7a, 0.6);
        let ax = px(w.x);
        let az = px(w.z);
        for (const p of pts.slice(w.point)) {
          this.g.lineBetween(ax, az, p.x, p.z);
          ax = p.x;
          az = p.z;
        }
      }
      if (!w) return;
      const art = GROUP_ART[g.group] ?? GROUP_ART[0]!;
      const x = px(w.x);
      const z = px(w.z);
      const flip = w.facing < 0;
      const walking =
        (w.mode === WitnessMode.Walking && !this.standing(i, w, frame)) ||
        w.mode === WitnessMode.Rerouting;
      art.walks.forEach((walk, k) => {
        const fid = 60 + i * 4 + k;
        const dx = k * -70 * (flip ? -1 : 1);
        const ok = walking
          ? this.place(fid, walk, (Math.floor(frame / 7) + k * 2) % 6, x + dx, z - k * 12, flip)
          : k === 0
            ? this.place(
                fid,
                'npc.s7-witness.states',
                w.mode === WitnessMode.Safe ? art.safe : art.shelter,
                x,
                z,
                flip,
              )
            : this.place(fid, walk, 0, x + dx, z - k * 12, flip);
        if (ok) used.add(fid);
        else if (k === 0) {
          this.g.fillStyle(0xb7c3d0, 1);
          this.g.fillRect(x - 24, z - 250, 48, 250);
        }
      });
      const name = t(`s7.group.${HL_GROUPS[g.group]!.slice(6)}` as TextId);
      const cond = rec.actions > 0 ? ` · ${t(`s7.condition.${rec.actions}` as TextId)}` : '';
      this.words.put(
        x,
        z - 320,
        `${name} · ${t(`m39b.witness.${w.mode}` as TextId)}${cond}`,
        14,
        w.mode === WitnessMode.Safe ? '#a8f0b0' : rec.actions > 0 ? '#ffd27a' : '#e8dcc0',
      );
    });
    // --- Wenshou ---------------------------------------------------------------------------
    if (v.wenshou && s.wenshou) this.wenshou(m, frame, put);
    // --- Tomas -------------------------------------------------------------------------------
    if (s.tomas && s.tomas.step !== TomasStep.Gone) {
      const tm = s.tomas;
      const x = px(tm.x);
      const z = px(tm.z);
      const ok =
        tm.step === TomasStep.Escort
          ? this.place(5, 'npc.tomas-s7.escort-walk', Math.floor(frame / 8) % 6, x, z)
          : this.place(
              5,
              'npc.tomas-s7.handover',
              tm.step === TomasStep.Handover ? 0 : tm.step === TomasStep.Signing ? 2 : 5,
              x,
              z,
            );
      if (ok) used.add(5);
      else {
        this.g.fillStyle(0x5a5f66, 1);
        this.g.fillRect(x - 24, z - 260, 48, 260);
      }
      this.words.put(x, z - 330, t('speaker.tomas'), 16, '#ffffff');
      this.words.put(x, z - 308, t(`m39b.tomas.${tm.step}` as TextId), 14, '#cfe0ff');
      // Playtest M39b (Guo 2026-12-28): the Council custody officer who takes the annex (spec
      // §4: Tomas enters documented custody), facing Tomas at the counter, then walking him out
      // at his side. The Stage 5 officer's sheets (npc.s7-custody*), drawn from Tomas's place.
      const walking = tm.step === TomasStep.Escort;
      const ox = walking ? x + 110 : x + 180;
      const oz = walking ? z + 24 : z;
      const officer = walking
        ? this.place(6, 'npc.s7-custody.walk', Math.floor(frame / 8) % 6, ox, oz)
        : this.place(6, 'npc.s7-custody', 5, ox, oz, true);
      if (officer) used.add(6);
      else {
        this.g.fillStyle(0x4b5a44, 1);
        this.g.fillRect(ox - 24, oz - 280, 48, 280);
      }
      this.words.put(ox, oz - 320, t('m39b.officer'), 14, '#cfe0ff');
    }
    // --- M39c: Forum security, the lifts, carts and barriers, the Strategy Index -------------
    if (s.c) this.drawC(m, bodies, frame, put);
    // --- the crew's marked warnings ---------------------------------------------------------
    for (const f of bodies) {
      const j = m.jobs.get(f.id);
      if (!j) continue;
      const x = px(f.x);
      const z = px(f.z);
      const pct = j.working ? ` ${Math.round(j.share * 100)}%` : '';
      const blink = Math.floor(frame / 8) % 2 === 0;
      const text = j.paused ? t('m39b.warn.paused') : `${t(warnKey(j.kind))}${pct}`;
      this.words.put(x, z - 380, text, 16, j.paused ? '#cfe0ff' : blink ? '#ff9a7a' : '#ffd27a');
      if (j.working && !j.paused) {
        this.g.lineStyle(4, 0xff7a5a, blink ? 0.9 : 0.5);
        this.g.strokeCircle(x, z - 150, 70);
      }
    }
    // --- the heroes: hints, holds, the review and the choice ---------------------------------
    for (const h of m.heroes) {
      const hold = s.hold[h.slot];
      const x = px(h.x);
      const z = px(h.z);
      if (hold && hold.kind !== HlHold.None) {
        if (hold.kind === HlHold.Review) this.review(m, hold.target, width);
        else if (hold.kind === HlHold.Choose) this.choose(m, hold.target, width);
        else {
          const need =
            hold.kind === HlHold.Handshake
              ? handshakeNeed(s, v)
              : ({ 1: 60, 3: 72, 4: 60, 5: 60, 8: HL_C.order, 9: HL_C.reset, 10: HL_C.redirect }[
                  hold.kind
                ] ?? 60);
          const progress =
            hold.kind === HlHold.Handshake ? (s.c?.index?.progress ?? 0) : hold.progress;
          const share = Math.min(1, progress / need);
          this.g.fillStyle(0x0b0d12, 0.7);
          this.g.fillRect(x - 60, z - 360, 120, 12);
          this.g.fillStyle(0xa8f0b0, 1);
          this.g.fillRect(x - 60, z - 360, 120 * share, 12);
          this.words.put(x, z - 384, t(holdKey('hold', hold.kind)), 16, '#a8f0b0');
        }
      } else if (h.hint !== HlHold.None)
        this.words.put(x, z - 360, t(holdKey('hint', h.hint)), 16, '#ffe7a3');
    }
    // --- sounds ------------------------------------------------------------------------------
    if (s.log.frame < this.lastLog) this.lastLog = -1;
    for (const [id, cat] of m39Sounds(m, this.warned, this.lastLog)) audio.sfx(id, cat);
    this.lastLog = s.log.frame;
    // --- event call-outs ---------------------------------------------------------------------
    let ev = EVENT_WORDS[s.log.kind];
    if (s.log.kind === M39Event.JobStopped && s.log.a !== HlJob.Accelerate)
      ev = 'm39b.event.stopped';
    if (s.log.kind === M39Event.Handshake)
      ev = s.log.a === 2 ? 'm39c.event.corrupted' : 'm39c.event.handshake';
    if (ev && frame - s.log.frame < CALLOUT)
      this.hud.put(Math.round(width / 2), 210, t(ev as TextId), 22, '#ffe7a3');
    this.panel(m, width);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  private wenshou(m: M39Snapshot, frame: number, put: (id: number, ok: boolean) => void): void {
    const s = m.state;
    const def = m.room.wenshou!;
    const w = s.wenshou!;
    const a = s.record.robot[def.robot]!;
    const x = px(w.x);
    const z = px(w.z);
    const flip = w.facing < 0;
    // The marked point on the floor.
    this.g.lineStyle(3, 0x9fc6ff, 0.7);
    this.g.strokeEllipse(def.station.x, def.station.z + 4, 160, 36);
    let ok: boolean;
    if (w.mode === WenshouMode.Active) {
      const meta = this.assets.sheet('robot.wenshou.actions')?.sheet;
      const shift = ACTIONS_SHIFT * (meta?.scale ?? 1) * (flip ? -1 : 1);
      const cell = a.effect >= 0 ? a.effect + 1 : 0;
      ok = this.place(1, 'robot.wenshou.actions', cell, x + shift, z, flip);
    } else if (w.mode === WenshouMode.Approach || w.mode === WenshouMode.Return) {
      // Driving back after a disruption or a suppression shows its state for a moment.
      const recent = frame - w.since < 45;
      const cell =
        w.mode === WenshouMode.Return && recent
          ? a.suppressed
            ? 2
            : a.state === HlRobotState.Retracted
              ? 0
              : a.state === HlRobotState.Consumed
                ? 3
                : -1
          : -1;
      ok =
        cell >= 0
          ? this.place(1, 'robot.wenshou.states', cell, x, z, flip)
          : this.place(1, 'robot.wenshou.drive', Math.floor(frame / 6) % 4, x, z, flip);
    } else {
      const cooling = frame < w.readyAt;
      ok = this.place(
        1,
        cooling || a.state === HlRobotState.Consumed
          ? 'robot.wenshou.states'
          : 'robot.wenshou.drive',
        cooling ? 1 : a.state === HlRobotState.Consumed ? 3 : 0,
        x,
        z,
        flip,
      );
    }
    put(1, ok);
    if (!ok) {
      this.g.fillStyle(0x8fa3b8, 1);
      this.g.fillRect(x - 80, z - 110, 160, 110);
    }
    const state = a.suppressed
      ? t('m39b.robot.suppressed')
      : frame < w.readyAt && w.mode === WenshouMode.Docked
        ? t('m39b.robot.cooling')
        : t(`m39b.robot.${a.state}` as TextId);
    const effect = a.effect >= 0 ? ` · ${t(`s7.robot.${HL_EFFECTS[a.effect]}` as TextId)}` : '';
    this.words.put(x, z - 200, `${t('s7.robot.wenshou')} · ${state}${effect}`, 14, '#cfe0ff');
  }

  /**
   * M39c: Forum security and Kong Rui (never bodies: drawn here), the pallet lifts and their
   * control pedestals, the automatic carts with their tagged redirect dotted, the temporary
   * barriers, the Strategy Index's archive lift and handshake, the reserves' hollow marker
   * (holding back under the formation cap) and the Captain's command.
   */
  private drawC(
    m: M39Snapshot,
    bodies: readonly Fighter[],
    frame: number,
    put: (id: number, ok: boolean) => void,
  ): void {
    const c = m.state.c!;
    const v = m.room;
    // Forum security: the guards, then Kong Rui (the last one).
    c.guards.forEach((gd, i) => {
      const id = 200 + i;
      const x = px(gd.x);
      const z = px(gd.z);
      const kong = i === c.guards.length - 1;
      const flip = gd.facing < 0;
      const ok =
        gd.mode === GuardMode.Going
          ? kong && frame - gd.since < 40
            ? this.place(id, 'npc.s7-forumsec.sheet', 1, x, z, flip)
            : this.place(id, 'npc.s7-forumsec.walk', Math.floor(frame / 7) % 6, x, z, flip)
          : this.place(id, 'npc.s7-forumsec.sheet', GUARD_CELL[gd.mode] ?? 0, x, z, flip);
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(0xc8ccd2, 1);
        this.g.fillRect(x - 24, z - 260, 48, 260);
      }
      const name = kong ? t('m39c.forum.kong') : t('m39c.forum.guard');
      this.words.put(
        x,
        z - 320,
        `${name} · ${t(`m39c.forum.${gd.mode}` as TextId)}`,
        14,
        '#cfe0ff',
      );
    });
    // The pallet lifts.
    v.lifts.forEach((l, i) => {
      const r = c.lifts[i]!;
      const id = 220 + i;
      const cell = r.mode === LiftMode.Down ? 0 : r.mode === LiftMode.Up ? 2 : 1;
      const ok = this.place(id, 'vehicle.s7-lift.states', cell, l.x, l.z + l.hd, false, 1, true);
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(0x8c949c, 1);
        const h = r.mode === LiftMode.Up ? l.h : r.mode === LiftMode.Down ? 20 : l.h / 2;
        this.g.fillRect(l.x - l.hw, l.z + l.hd - h, l.hw * 2, h);
      }
      this.freightControl(240 + i, l.control, r.paused, put);
      this.words.put(
        l.x,
        l.z - l.h - 90,
        `${t('m39c.lift')} · ${t(r.paused ? 'm39c.paused' : (`m39c.lift.${r.mode}` as TextId))}`,
        14,
        r.paused ? '#ffb3a3' : '#cfe0ff',
      );
    });
    // The automatic carts: the tagged redirect dotted on the floor when called.
    v.carts.forEach((k, i) => {
      const r = c.carts[i]!;
      const id = 250 + i;
      const x = px(r.x);
      const z = px(r.z);
      if (r.want !== r.route) {
        const pts = r.want === 1 ? k.redirect : k.track;
        this.g.lineStyle(3, 0x9fc6ff, 0.6);
        for (let n = 1; n < pts.length; n += 1)
          this.g.lineBetween(pts[n - 1]!.x, pts[n - 1]!.z, pts[n]!.x, pts[n]!.z);
      }
      const stopped = r.paused || r.held;
      const cell = stopped ? 3 : Math.floor(frame / 8) % 3;
      const ok = this.place(
        id,
        'vehicle.s7-cart.loop',
        cell,
        x,
        z + HL_C.cartHalfD,
        r.facing < 0,
        1,
        true,
      );
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(0xd0a040, 1);
        this.g.fillRect(x - HL_C.cartHalfW, z - 70, HL_C.cartHalfW * 2, 70);
      }
      this.freightControl(260 + i, k.control, r.paused, put);
      const state = r.paused ? 'm39c.paused' : r.held ? 'm39c.cart.held' : 'm39c.cart.moving';
      this.words.put(
        x,
        z - 140,
        `${t('m39c.cart')} · ${t(state as TextId)}`,
        14,
        r.paused ? '#ffb3a3' : '#cfe0ff',
      );
    });
    // Temporary barriers (a surface while up).
    v.barriers.forEach((b, i) => {
      const r = c.barriers[i]!;
      const id = 270 + i;
      if (!r.up) {
        this.g.lineStyle(2, 0x9fc6ff, 0.5);
        this.g.strokeRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2);
        return;
      }
      const ok = this.place(id, 'prop.s7-breaka', 3, b.x, b.z + b.hd, false, 1, true);
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(b.council ? 0x6c88a8 : 0x5c5470, 1);
        this.g.fillRect(b.x - b.hw, b.z - b.h, b.hw * 2, b.h);
      }
      this.words.put(
        b.x,
        b.z - b.h - 40,
        t(b.council ? 'm39c.barrier.council' : 'm39c.barrier.cleanup'),
        14,
        b.council ? '#cfe0ff' : '#ffd27a',
      );
    });
    // The Strategy Index: the archive lift door and its handshake panel.
    if (v.index && c.index) {
      const ix = c.index;
      const p = v.index.panel;
      // Guo 2026-12-28: drawn larger, a door a hero walks through (and solid in the sim).
      const ok = this.place(280, 'prop.s7-forum', 4, p.x, p.z, false, 1.35, true);
      put(280, ok);
      if (!ok) {
        this.g.fillStyle(0x7a8290, 1);
        this.g.fillRect(p.x - 60, p.z - 240, 120, 240);
      }
      const need = handshakeNeed(m.state, v);
      const share = Math.min(1, ix.progress / need);
      this.g.fillStyle(0x0b0d12, 0.7);
      this.g.fillRect(p.x - 80, p.z - 300, 160, 12);
      this.g.fillStyle(ix.manual ? 0xffd27a : 0xa8f0b0, 1);
      this.g.fillRect(p.x - 80, p.z - 300, 160 * share, 12);
      const state = ix.done
        ? 'm39c.index.done'
        : ix.manual
          ? 'm39c.index.manual'
          : 'm39c.index.ready';
      this.words.put(
        p.x,
        p.z - 324,
        `${t('m39c.index')} · ${t(state)}`,
        15,
        ix.done ? '#a8f0b0' : '#ffe7a3',
      );
      if (ix.debit > 0)
        this.words.put(
          p.x,
          p.z - 346,
          t('m39c.index.debit', { n: String(Math.round(ix.debit / 60)) }),
          14,
          '#ffd27a',
        );
    }
    // Reserves hold back under the formation cap: a hollow diamond over each one.
    for (const f of bodies) {
      if (!c.reserves.includes(f.id)) continue;
      const x = px(f.x);
      const y = px(f.z) - 330;
      this.g.lineStyle(3, 0xcfe0ff, 0.8);
      this.g.beginPath();
      this.g.moveTo(x, y - 14);
      this.g.lineTo(x + 10, y);
      this.g.lineTo(x, y + 14);
      this.g.lineTo(x - 10, y);
      this.g.closePath();
      this.g.strokePath();
    }
  }

  /** A freight control pedestal (PROP-S7-FREIGHT 0 running, 1 paused). */
  private freightControl(
    id: number,
    at: { x: number; z: number },
    paused: boolean,
    put: (id: number, ok: boolean) => void,
  ): void {
    const ok = this.place(id, 'prop.s7-freight', paused ? 1 : 0, at.x, at.z, false, 0.8, true);
    put(id, ok);
    if (!ok) {
      this.g.fillStyle(paused ? 0xd09040 : 0x8c9aa6, 1);
      this.g.fillRect(at.x - 16, at.z - 110, 32, 110);
    }
  }

  /** The untimed safe review (spec §5): every field compared for the player; nothing to guess. */
  private review(m: M39Snapshot, record: number, width: number): void {
    const r = m.room.records[record];
    if (!r) return;
    const cx = Math.round(width / 2);
    const top = 300;
    const rows = ['id', 'time', 'signature', 'routing', 'custody'];
    this.card.fillStyle(0x0b0d12, 0.82);
    this.card.fillRoundedRect(cx - 330, top - 30, 660, 120 + rows.length * 34, 10);
    this.hud.put(cx, top, t('m39b.review.title'), 24, '#ffe7a3');
    this.hud.put(
      cx,
      top + 30,
      t(ledgerName(HL_LEDGERS[r.ledger]!, false) as TextId),
      18,
      '#ffffff',
    );
    rows.forEach((k, i) => {
      const y = top + 70 + i * 34;
      this.hud.put(cx - 300, y, t(`m39b.review.${k}` as TextId), 18, '#cfe0ff', 0);
      this.hud.put(cx + 300, y, `✓ ${t('m39b.review.match')}`, 18, '#a8f0b0', 1);
    });
    const y = top + 70 + rows.length * 34;
    this.hud.put(cx, y + 6, t('m39b.review.note'), 15, '#d8d8d8');
    this.hud.put(cx, y + 30, t('m39b.review.confirm'), 17, '#ffe7a3');
  }

  /** Wenshou's effect choice: the room's allocation, the picked one marked. */
  private choose(m: M39Snapshot, pick: number, width: number): void {
    const cx = Math.round(width / 2);
    const top = 320;
    this.card.fillStyle(0x0b0d12, 0.82);
    this.card.fillRoundedRect(cx - 330, top - 30, 660, 150, 10);
    this.hud.put(cx, top, t('m39b.choose.title'), 22, '#ffe7a3');
    m.effects.forEach((e, i) => {
      const x = cx + (i - (m.effects.length - 1) / 2) * 210;
      const on = i === pick;
      this.hud.put(
        x,
        top + 50,
        `${on ? '▶ ' : ''}${t(`s7.robot.${e}` as TextId)}`,
        on ? 20 : 17,
        on ? '#a8f0b0' : '#d8d8d8',
      );
    });
    this.hud.put(cx, top + 96, t('m39b.choose.confirm'), 16, '#ffe7a3');
  }

  /**
   * Guo (M38d): a group stands only when it has not moved for STILL simulation frames (the view
   * draws more often than the simulation steps). Keyed by the group's index.
   */
  private standing(i: number, w: { x: number; z: number }, frame: number): boolean {
    const prev = this.last.get(i);
    if (!prev || prev.x !== w.x || prev.z !== w.z) {
      this.last.set(i, { x: w.x, z: w.z, frame });
      return !prev;
    }
    return frame - prev.frame > STILL;
  }
  private readonly last = new Map<number, { x: number; z: number; frame: number }>();

  /** The record panel (upper right): records, witnesses, Wenshou, property, conduct. */
  private panel(m: M39Snapshot, width: number): void {
    const s = m.state;
    const r = s.record;
    const v = m.room;
    const x = width - 24;
    let y = 150;
    const top = y;
    let wide = 0;
    const line = (text: string, color = '#ffffff', size = 18) => {
      this.hud.put(x, y, text, size, color, 1);
      wide = Math.max(wide, [...text].reduce((n, c) => n + (c > '\u2e80' ? 1 : 0.52), 0) * size);
      y += size + 8;
    };
    line(t('m39b.hud.title'), '#ffe7a3', 20);
    if (v.records.length > 0) {
      line(t('m39b.hud.records'), '#cfe0ff');
      for (const rec of v.records) {
        const l = r.ledgers[rec.ledger]!;
        line(
          `${t(ledgerName(HL_LEDGERS[rec.ledger]!, false) as TextId)}: ${t(`s7.ledger.state.${l.state}` as TextId)} · ${t(`s7.integrity.${l.integrity}` as TextId)}`,
          STATE_COLOR[l.state] ?? '#d8d8d8',
          16,
        );
      }
    }
    if (v.groups.length > 0) {
      line(t('m39b.hud.groups'), '#cfe0ff');
      for (const g of v.groups) {
        const rec = r.groups[g.group]!;
        line(
          `${t(`s7.group.${HL_GROUPS[g.group]!.slice(6)}` as TextId)}: ${t(`s7.group.state.${rec.state}` as TextId)} · ${t(`s7.condition.${rec.actions}` as TextId)}`,
          rec.actions > 0 ? '#ffd27a' : '#d8d8d8',
          16,
        );
      }
    }
    if (v.property.length > 0) {
      line(t('m39b.hud.property'), '#cfe0ff');
      for (const p of v.property) {
        const n = r.property[p.ledger] ?? 0;
        const band = hlPropertyBand(n);
        line(
          `${t(`m39b.property.${HL_PROPERTY[p.ledger]!.slice(9)}` as TextId)}: ${t(`m39b.property.band.${band}` as TextId)} (${n})`,
          band > 0 ? '#ffd27a' : '#d8d8d8',
          16,
        );
      }
    }
    line(t('m39b.hud.conduct'), '#cfe0ff');
    line(
      `${t('m39b.hud.custody')}: ${r.custody} · ${t('m39b.hud.fled')}: ${r.fled}`,
      '#d8d8d8',
      16,
    );
    if (s.restores > 0) line(`${t('m39b.hud.restores')}: ${s.restores}`, '#ffb3a3', 16);
    this.card.fillStyle(0x0b0d12, 0.6);
    this.card.fillRoundedRect(x - wide - 16, top - 18, wide + 28, y - top + 14, 8);
  }
}
