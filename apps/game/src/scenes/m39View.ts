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
  HlGroupState,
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
  HL_D,
  LaneMode,
  PurgeMode,
  StatementStep,
  type Item,
  nonCombatant,
} from '@ffp/sim';
import { type AssetRegistry, type M39PoseView, ledgerName } from '@ffp/platform';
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
  /** M39d: Silas's live custody state (CustodyState; 0 while he fights or before he enters). */
  silasCustody?: number;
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
const GROUP_ART: readonly {
  walks: readonly string[];
  shelter: number;
  safe: number;
  /** Their own states sheet, when not NPC-S7-WITNESS-STATES. */
  states?: string;
}[] = [
  { walks: ['npc.s7-auditor.walk', 'npc.s7-staff.walk'], shelter: 0, safe: 4 },
  { walks: ['npc.s7-dispatch.walk', 'npc.s7-worker.walk'], shelter: 1, safe: 5 },
  { walks: ['npc.s7-archivist.walk', 'npc.s7-clerk.walk'], shelter: 2, safe: 2 },
  // M39e playtest (Guo 2026-12-28: "the consultancy staff started without a coat, ... as he
  // reached the end, his coat disappeared"): Tian Hao, the supplemental witness, was drawn with
  // the contract staffer's states cell while waiting and safe. His own sheet (NPC-S7-TIANHAO-
  // STATES: 0 crouched, 1 waiting, 2 relieved, 3 careful step, 4 blanket, 5 speaking).
  { walks: ['npc.s7-analyst.walk'], shelter: 0, safe: 4, states: 'npc.s7-tianhao.states' },
];

/**
 * VEH-S7-ROBOT-ACTIONS draws Wenshou 113 source px further left than the drive and states
 * sheets (its rear at x=92, not 205): the actions are shifted forward by that much.
 */
const ACTIONS_SHIFT = 113 * 0.75;

const EVENT_WORDS: Partial<Record<number, string>> = {
  [M39Event.NodeDone]: 'm39d.event.node',
  [M39Event.NodeReset]: 'm39d.event.reset',
  [M39Event.LaneWarn]: 'm39d.event.lane',
  [M39Event.PurgeStep]: 'm39d.event.purge-step',
  [M39Event.PurgeStopped]: 'm39d.event.stopped',
  [M39Event.Isolation]: 'm39d.event.isolation',
  [M39Event.SilasCaptured]: 'm39d.event.captured',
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

/** The label of a hold or its hint (M39b kinds 1 to 6, M39c 7 to 10, M39d 11). */
function holdKey(kind: 'hold' | 'hint', hold: number): TextId {
  const m = hold >= HlHold.Node ? 'm39d' : hold >= HlHold.Handshake ? 'm39c' : 'm39b';
  return `${m}.${kind}.${hold}` as TextId;
}

/** The marked warning of a crew job (M39b kinds 1 to 4, M39c 5 to 8, M39d 9). */
function warnKey(job: number): TextId {
  const m = job >= HlJob.Node ? 'm39d' : job >= HlJob.Freight ? 'm39c' : 'm39b';
  return `${m}.warn.${job}` as TextId;
}

/** M39d: the top of the subtitle box (Silas's confirmation, Tomas's statement), screen px. */
/** M39d playtest: the purge console's and the archive shutter's draw sizes (prop scale). */
const CONSOLE_SIZE = 1.5;
const SHUTTER_SIZE = 1.8;
const SUBTITLE = 790;

/** The reveal's dossiers (NPC-S7-CIRCLE-PORTRAITS top row, front): Han, Rhea, Damon. */
const DOSSIERS = ['han', 'rhea', 'damon'] as const;

/** Splits a long caption at the space (or, in Chinese, the character) nearest its middle. */
function wrap(text: string, max: number): string[] {
  if ([...text].length <= max) return [text];
  const mid = Math.floor(text.length / 2);
  let at = -1;
  for (let d = 0; d < mid; d += 1) {
    if (text[mid + d] === ' ') at = mid + d;
    else if (text[mid - d] === ' ') at = mid - d;
    if (at >= 0) break;
  }
  if (at < 0) return [text.slice(0, mid), text.slice(mid)];
  return [text.slice(0, at), text.slice(at + 1)];
}

/**
 * M39c/M39d: what the sprite picker reads of a Hidden Ledger room: the crew's jobs, the
 * Suppressors holding an empty automatic, and Silas's fight.
 */
export function m39PoseView(
  m: M39Snapshot,
  bodies: readonly Fighter[],
  items: readonly Item[],
): M39PoseView {
  const empty = new Set<number>();
  for (const f of bodies)
    if (f.team === 'enemy' && f.item !== 0 && items.find((i) => i.id === f.item)?.ammo === 0)
      empty.add(f.id);
  const r = m.state.d?.silas;
  return {
    jobs: m.jobs,
    empty,
    silas: r
      ? {
          purge: r.purge,
          step: r.step,
          suppress: r.suppress,
          warned: r.lanes.some((l) => l.mode === LaneMode.Warn),
          stoppedAt: r.purge === PurgeMode.Done && !r.isolated ? 0 : -1,
        }
      : undefined,
  };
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
  /** M39d: the reveal's dossier portraits (screen space). */
  private readonly screen = new Map<number, Phaser.GameObjects.Sprite>();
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
    for (const sp of this.screen.values()) sp.setVisible(false);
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
    sp.setCrop();
    return true;
  }

  /**
   * M39d: one of the two views drawn side by side in one prop cell (PROP-S7-ARCHIVE 4 the shutter
   * open and closed, 5 the emitter idle and active): only that half, centred on (x, z).
   */
  private placeHalf(
    id: number,
    sheet: string,
    cell: number,
    half: 0 | 1,
    x: number,
    z: number,
    flip: boolean,
    size: number,
  ): boolean {
    if (!this.place(id, sheet, cell, x, z, flip, size, true)) return false;
    const meta = this.assets.sheet(sheet)!.sheet;
    const c = meta.cells[cell]!;
    const fw = meta.w ?? meta.cell;
    const mid = Math.round((c.x0 + c.x1) / 2);
    const a = half === 0 ? c.x0 : mid;
    const b = half === 0 ? mid : c.x1;
    const sp = this.sprites.get(id)!;
    sp.setCrop(a, 0, b - a, meta.cell);
    const off = ((a + b) / 2 - fw / 2) * sp.scaleX * (flip ? -1 : 1);
    sp.setPosition(x - off, z);
    return true;
  }

  /**
   * Playtest M40b (Guo 2026-12-29): the Stage 8 guide in Stage 7 too. The next step that still
   * holds the room, always on the objective line under the title, with an arrow to its place
   * when it is off screen and a marker over it when it is on screen (lesson AZ5).
   */
  private todo(m: M39Snapshot, bodies: readonly Fighter[], frame: number): void {
    const next = m39Next(m, bodies);
    if (!next) return;
    const blink = Math.floor(frame / 20) % 2 === 0;
    const color = blink ? '#ffe7a3' : '#ffd27a';
    const view = this.scene.cameras.main.worldView;
    const cx = Math.round(view.width / 2);
    let text = next.text;
    if (next.x !== null) {
      if (next.x < view.x + 60) text = `◀ ${text}`;
      else if (next.x > view.right - 60) text = `${text} ▶`;
      else {
        const bob = Math.round(Math.sin(frame / 8) * 8);
        this.words.put(next.x, (next.z ?? 700) - 380 + bob, '▼', 34, color);
      }
    }
    this.hud.put(cx, 92, text, 24, color);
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
      const named = l.state === HlLedgerState.Authenticated;
      const name = t(ledgerName(HL_LEDGERS[r.ledger]!, named) as TextId);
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
      put(id, this.place(id, 'prop.s7-consult', 5, g.control.x, g.control.z - 60, false, 1, true));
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
                art.states ?? 'npc.s7-witness.states',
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
    // --- M39e playtest (Guo 2026-12-28): what still holds the exit, and where it is ---------
    this.todo(m, bodies, frame);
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
    // --- M39d: the key nodes, the reveal, the emitters, the purge console, the statement -------
    if (s.d) this.drawD(m, bodies, frame, width, put);
    // --- the crew's marked warnings ---------------------------------------------------------
    let fx = 0;
    for (const f of bodies) {
      const j = m.jobs.get(f.id);
      if (!j) continue;
      const x = px(f.x);
      const z = px(f.z);
      // M39e: the VFX-S7 erasure mark over a working crew member's warning, or the robot
      // sheet's interference pause while Wenshou holds the job (lesson AA5: the tell is drawn).
      if (j.working && fx < 40) {
        const id = 900 + fx++;
        const ok = j.paused
          ? this.place(id, 'prop.s7-robot-vfx', 2, x, z - 455, false, 0.45, true)
          : this.place(id, 'prop.s7-vfx', 0, x, z - 455, false, 0.45, true);
        if (ok) {
          this.sprites.get(id)!.setDepth(this.depthAt(z) + 1);
          used.add(id);
        }
      }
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
              : hold.kind === HlHold.Node
                ? (v.nodes?.need ?? 300)
                : ({ 1: 60, 3: 72, 4: 60, 5: 60, 8: HL_C.order, 9: HL_C.reset, 10: HL_C.redirect }[
                    hold.kind
                  ] ?? 60);
          const progress =
            hold.kind === HlHold.Handshake
              ? (s.c?.index?.progress ?? 0)
              : hold.kind === HlHold.Node
                ? (s.d?.nodes[hold.target]?.progress ?? 0)
                : hold.progress;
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
    if (s.log.kind === M39Event.SilasSuppress)
      ev = ['m39d.event.suppress', 'm39d.event.suppressed', 'm39d.event.suppress-stopped'][s.log.a];
    if (s.log.kind === M39Event.PurgeWarn) ev = `m39d.event.purge.${s.log.a}`;
    if (ev && frame - s.log.frame < CALLOUT)
      this.hud.put(Math.round(width / 2), 210, t(ev as TextId), 22, '#ffe7a3');
    this.panel(m, width);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    for (const [id, sp] of this.screen) if (!used.has(1000 + id)) sp.setVisible(false);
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
   * A Forum guard walking away. M39e playtest (Guo 2026-12-28: "all the men became woman and
   * went away with no leg alternating, and at the end they became back to men"): the guards
   * are drawn from Kong Rui's sheet (a man) but walked with NPC-S7-FORUMSEC-WALK, a woman guard.
   * They walk with Kong's own walk (NPC-S7-KONG-WALK, Codex 2026-12-28); without it they step
   * away in his stepping-aside cell (FORUMSEC 2) with a small bob, so they stay men.
   */
  private forumWalk(id: number, frame: number, x: number, z: number, flip: boolean): boolean {
    if (this.assets.sheet('npc.s7-kong.walk'))
      return this.place(id, 'npc.s7-kong.walk', Math.floor(frame / 7) % 6, x, z, flip);
    const bob = Math.floor(frame / 7) % 2 === 0 ? 0 : -4;
    return this.place(id, 'npc.s7-forumsec.sheet', 2, x, z + bob, flip);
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
            : this.forumWalk(id, frame, x, z, flip)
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
      // M39e playtest (Guo 2026-12-28: the bar was hidden behind the larger door): above the
      // door's top (about 395 px tall at 1.35).
      this.g.fillStyle(0x0b0d12, 0.7);
      this.g.fillRect(p.x - 80, p.z - 420, 160, 12);
      this.g.fillStyle(ix.manual ? 0xffd27a : 0xa8f0b0, 1);
      this.g.fillRect(p.x - 80, p.z - 420, 160 * share, 12);
      const state = ix.done
        ? 'm39c.index.done'
        : ix.manual
          ? 'm39c.index.manual'
          : 'm39c.index.ready';
      this.words.put(
        p.x,
        p.z - 444,
        `${t('m39c.index')} · ${t(state)}`,
        15,
        ix.done ? '#a8f0b0' : '#ffe7a3',
      );
      if (ix.debit > 0)
        this.words.put(
          p.x,
          p.z - 466,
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

  /**
   * M39d: the three key nodes (PROP-S7-ARCHIVE 0 the stand, 1 reading amber while aligning, 2 all
   * green once aligned) with their progress; the reveal card with the three dossiers; Silas's
   * emitters (PROP-S7-ARCHIVE 5) and their lanes, warned (blinking amber) then live (a bright
   * band at that depth); the purge console (3) with the step he works and the supplemental
   * archive's shutter (4), isolated or not; Tomas walking in for his statement, its lines as
   * subtitles; Silas's confirmation as he stands in documented custody.
   */
  private drawD(
    m: M39Snapshot,
    bodies: readonly Fighter[],
    frame: number,
    width: number,
    put: (id: number, ok: boolean) => void,
  ): void {
    const d = m.state.d!;
    const v = m.room;
    const blink = Math.floor(frame / 8) % 2 === 0;
    // The key nodes.
    v.nodes?.stands.forEach((p, i) => {
      const n = d.nodes[i]!;
      const id = 300 + i;
      const working = m.state.hold.some((h) => h.kind === HlHold.Node && h.target === i);
      const ok = this.place(
        id,
        'prop.s7-archive',
        n.done ? 2 : working ? 1 : 0,
        p.x,
        p.z,
        false,
        1,
        true,
      );
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(n.done ? 0x6fbf7a : 0x8c949c, 1);
        this.g.fillRect(p.x - 30, p.z - 150, 60, 150);
      }
      const share = Math.min(1, n.progress / v.nodes!.need);
      this.g.fillStyle(0x0b0d12, 0.7);
      this.g.fillRect(p.x - 70, p.z - 236, 140, 10);
      this.g.fillStyle(n.done ? 0xa8f0b0 : 0xffd27a, 1);
      this.g.fillRect(p.x - 70, p.z - 236, 140 * share, 10);
      const state = n.done
        ? t('m39d.node.aligned')
        : frame < n.resetAt
          ? t('m39d.node.retry')
          : t('m39d.node.idle');
      this.words.put(p.x, p.z - 280, t('m39d.node', { n: String(i + 1) }), 16, '#ffffff');
      this.words.put(p.x, p.z - 258, state, 14, n.done ? '#a8f0b0' : '#ffe7a3');
    });
    // The reveal (spec §7.9): the three keys aligned, the mark and the three dossiers.
    if (d.revealAt >= 0 && frame - d.revealAt < HL_D.reveal)
      this.reveal(frame - d.revealAt, width, put);
    const sv = v.silas;
    if (!sv) return;
    const r = d.silas;
    // The emitters and their lanes (fixed points, set down in Suppression Geometry).
    sv.emitters.forEach((p, i) => {
      const id = 320 + i;
      if (!r.planted) return;
      const lane = r.lanes.find((l) => l.emitter === i);
      if (lane) {
        const live = lane.mode === LaneMode.Active;
        const half = HL_D.laneHalf;
        // The warned band, its edges and arrows running from the emitter (where it will come from).
        this.g.fillStyle(0xffb347, live ? 0.12 : blink ? 0.32 : 0.16);
        this.g.fillRect(0, p.z - half, p.x, half * 2);
        this.g.lineStyle(2, 0xffd27a, 0.8);
        this.g.lineBetween(0, p.z - half, p.x, p.z - half);
        this.g.lineBetween(0, p.z + half, p.x, p.z + half);
        if (!live) {
          const run = (frame - lane.since) * 6;
          this.g.lineStyle(4, 0xffe7a3, 0.85);
          for (let x = p.x - 60 - (run % 160); x > 0; x -= 160) {
            this.g.lineBetween(x + 22, p.z - 22, x, p.z);
            this.g.lineBetween(x, p.z, x + 22, p.z + 22);
          }
        } else {
          // Playtest (Guo 2026-12-28): the firing beam runs out from the emitter across the band.
          const t = frame - lane.since;
          const k = Math.min(t, HL_D.laneSweep) / HL_D.laneSweep;
          const front = Math.round(p.x - p.x * k);
          const fade =
            t > HL_D.laneSweep ? 1 - (t - HL_D.laneSweep) / (HL_D.laneActive - HL_D.laneSweep) : 1;
          this.g.fillStyle(0x7fd4ff, 0.45 * fade);
          this.g.fillRect(front, p.z - half, p.x - front, half * 2);
          this.g.fillStyle(0xe8f8ff, 0.9 * fade);
          this.g.fillRect(front, p.z - 12, p.x - front, 24);
          this.g.lineStyle(3, 0xffffff, fade);
          this.g.lineBetween(front, p.z, p.x, p.z);
          if (t <= HL_D.laneSweep) {
            this.g.fillStyle(0xffffff, 0.95);
            this.g.fillCircle(front, p.z, 30);
            this.g.fillStyle(0x7fd4ff, 0.5);
            this.g.fillCircle(front, p.z, 52);
          }
        }
      }
      const ok = this.placeHalf(id, 'prop.s7-archive', 5, lane ? 0 : 1, p.x, p.z, true, 0.7);
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(lane ? 0xffd27a : 0x6c7480, 1);
        this.g.fillCircle(p.x, p.z - 20, 18);
      }
      this.words.put(
        p.x,
        p.z - 120,
        `${t('m39d.lane')} ${i + 1}`,
        13,
        lane ? '#ffd27a' : '#cfe0ff',
      );
    });
    // The purge console and the supplemental archive.
    const c = sv.console;
    // Playtest (Guo 2026-12-28: both too small beside Mountain): the console stands shoulder
    // high and the archive's shutter as tall as an adult; both are solid (CONSOLE_HALF,
    // SHUTTER_HALF in the sim).
    put(330, this.place(330, 'prop.s7-archive', 3, c.x, c.z, false, CONSOLE_SIZE, true));
    const sh = sv.shutter;
    put(
      331,
      this.placeHalf(
        331,
        'prop.s7-archive',
        4,
        r.isolated ? 1 : 0,
        sh.x,
        sh.z,
        false,
        SHUTTER_SIZE,
      ),
    );
    this.words.put(
      sh.x,
      sh.z - 300,
      r.isolated ? t('m39d.shutter.isolated') : t('m39d.shutter'),
      14,
      r.isolated ? '#ffb3a3' : '#cfe0ff',
    );
    if (r.purge === PurgeMode.Walk || r.purge === PurgeMode.Step) {
      const need = HL_D.purge[r.step] ?? 1;
      const share = r.purge === PurgeMode.Step ? Math.min(1, r.progress / need) : 0;
      this.g.fillStyle(0x0b0d12, 0.7);
      this.g.fillRect(c.x - 90, c.z - 262, 180, 12);
      this.g.fillStyle(r.paused ? 0x9fc6ff : 0xff7a5a, 1);
      this.g.fillRect(c.x - 90, c.z - 262, 180 * share, 12);
      this.words.put(
        c.x,
        c.z - 288,
        `${t(`m39d.purge.${r.step}` as TextId)}${r.paused ? ` · ${t('m39d.purge.paused')}` : ''}`,
        16,
        r.paused ? '#cfe0ff' : blink ? '#ff9a7a' : '#ffd27a',
      );
    } else this.words.put(c.x, c.z - 262, t('m39d.console'), 14, '#cfe0ff');
    // Silas's confirmation (spec §11), a subtitle from documented custody until Tomas has walked
    // in for his statement.
    const cs = m.silasCustody ?? 0;
    const walking = d.statement?.step === StatementStep.Walking;
    if (r.captured && (cs === 5 || walking)) {
      const cx = Math.round(width / 2);
      this.card.fillStyle(0x0b0d12, 0.7);
      this.card.fillRoundedRect(cx - 560, SUBTITLE - 20, 1120, 100, 10);
      this.hud.put(cx, SUBTITLE, t('s7.boss.silas'), 17, '#ffe7a3');
      wrap(t('m39d.silas.confirm.named'), 70).forEach((ln, k) =>
        this.hud.put(cx, SUBTITLE + 30 + k * 26, ln, 20, '#ffffff'),
      );
    }
    // Tomas's statement.
    const st = d.statement;
    if (st) {
      const x = px(st.x);
      const z = px(st.z);
      const ok =
        st.step === StatementStep.Walking
          ? this.place(7, 'npc.tomas-s7.escort-walk', Math.floor(frame / 8) % 6, x, z)
          : this.place(7, 'npc.tomas-s7.handover', st.step === StatementStep.Done ? 5 : 0, x, z);
      put(7, ok);
      if (!ok) {
        this.g.fillStyle(0x5a5f66, 1);
        this.g.fillRect(x - 24, z - 260, 48, 260);
      }
      this.words.put(x, z - 330, t('speaker.tomas'), 16, '#ffffff');
      // The officer at his side (the Stage 5 officer's sheets, as at the handover).
      const officer =
        st.step === StatementStep.Walking
          ? this.place(8, 'npc.s7-custody.walk', Math.floor(frame / 8) % 6, x + 110, z + 24)
          : this.place(8, 'npc.s7-custody', 5, x + 180, z, true);
      put(8, officer);
      if (st.step === StatementStep.Speaking) {
        const cx = Math.round(width / 2);
        this.card.fillStyle(0x0b0d12, 0.7);
        this.card.fillRoundedRect(cx - 560, SUBTITLE - 20, 1120, 100, 10);
        this.hud.put(
          cx,
          SUBTITLE,
          `${t('m39d.statement.title')} · ${st.line + 1} / 9`,
          17,
          '#ffe7a3',
        );
        wrap(t(`m39d.statement.${st.line}` as TextId), 80).forEach((ln, k) =>
          this.hud.put(cx, SUBTITLE + 30 + k * 26, ln, 20, '#ffffff'),
        );
      }
    }
  }

  /** The reveal card: the title, the Compact's mark, the three dossier portraits named. */
  private reveal(age: number, width: number, put: (id: number, ok: boolean) => void): void {
    const cx = Math.round(width / 2);
    const top = 170;
    this.card.fillStyle(0x0b0d12, Math.min(0.85, age / 30));
    this.card.fillRoundedRect(cx - 520, top - 40, 1040, 420, 12);
    this.hud.put(cx, top, t('m39d.reveal.title'), 26, '#ffe7a3');
    this.hud.put(cx, top + 36, t('m39d.reveal.mark'), 20, '#ffffff');
    DOSSIERS.forEach((who, i) => {
      const x = cx + (i - 1) * 320;
      const ok = this.portrait(i, x, top + 270, Math.min(1, Math.max(0, (age - 30 - i * 30) / 30)));
      put(1000 + i, ok);
      if (!ok) {
        this.card.fillStyle(0x3a3f48, 1);
        this.card.fillRect(x - 90, top + 70, 180, 200);
      }
      this.hud.put(x, top + 300, t(`m39d.dossier.${who}.named` as TextId), 20, '#ffffff');
    });
    this.hud.put(cx, top + 346, t('m39d.reveal.note'), 15, '#d8d8d8');
  }

  /** One dossier portrait (screen space), fading in; false without art. */
  private portrait(cell: number, x: number, foot: number, alpha: number): boolean {
    const sheet = 'npc.s7-circle-portraits';
    const meta = this.assets.sheet(sheet)?.sheet;
    const c = meta?.cells[cell];
    if (!meta || !c || !this.loaded(sheet)) return false;
    let sp = this.screen.get(cell);
    if (!sp) {
      sp = this.scene.add.sprite(0, 0, sheet, cell).setScrollFactor(0).setDepth(29.7);
      this.screen.set(cell, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, cell);
    sp.setOrigin(0.5, c.foot / meta.cell);
    sp.setScale(0.6);
    sp.setAlpha(alpha);
    sp.setPosition(x, foot);
    return true;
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
          `${t(ledgerName(HL_LEDGERS[rec.ledger]!, l.state === HlLedgerState.Authenticated) as TextId)}: ${t(`s7.ledger.state.${l.state}` as TextId)} · ${t(`s7.integrity.${l.integrity}` as TextId)}`,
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
    if (s.d && v.nodes) {
      const n = s.d.nodes.filter((x) => x.done).length;
      line(
        `${t('m39d.hud.nodes')}: ${n} / ${s.d.nodes.length}`,
        n === 3 ? '#a8f0b0' : '#ffe7a3',
        16,
      );
      line(
        `${t('m39d.hud.incidents')}: ${r.nodeIncidents}`,
        r.nodeIncidents > 0 ? '#ffd27a' : '#d8d8d8',
        16,
      );
    }
    if (s.d && v.silas)
      line(`${t('m39d.hud.purge')}: ${r.purge}`, r.purge > 0 ? '#ffd27a' : '#d8d8d8', 16);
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

/** A step's text and, when it has one, its place on the floor (pixels). */
export interface M39Step {
  text: string;
  x: number | null;
  z?: number;
}

/**
 * The next thing a player must do in a Hidden Ledger room (Stage 7 and its Lab rooms; playtest
 * M40b), in the order the exit waits for it (`stage7ExitShut`): each record found, reviewed,
 * stabilized and secured, each witness group's route opened and walked, Tomas's handover, the
 * Council order for Forum security, the archive-lift handshake, the three keys, Tomas's
 * statement; while hostiles still fight and nothing else is open, stopping them.
 */
export function m39Next(m: M39Snapshot, bodies: readonly Fighter[]): M39Step | null {
  const s = m.state;
  const v = m.room;
  const r = s.record;
  const fighting = bodies.filter((b) => b.team === 'enemy' && !b.ko && !nonCombatant(b));
  const at = (key: string, p: { x: number; z: number }): M39Step => ({
    text: t(key as TextId),
    x: p.x,
    z: p.z,
  });
  for (const rec of v.records) {
    const st = r.ledgers[rec.ledger]!.state;
    if (st === HlLedgerState.Unlocated) return at('m39e.next.search', rec);
    if (st === HlLedgerState.Identified) return at('m39e.next.review', rec);
    if (st === HlLedgerState.UnderErasure) return at('m39e.next.erasure', rec);
    if (st === HlLedgerState.Stabilized) return at('m39e.next.secure', rec);
  }
  for (let i = 0; i < v.groups.length; i += 1) {
    const g = v.groups[i]!;
    if (r.groups[g.group]!.state === HlGroupState.CouncilSafe) continue;
    const w = s.witnesses[i];
    if (!w || w.mode === WitnessMode.Sheltered) return at('m39e.next.route', g.control);
    if (w.mode !== WitnessMode.Safe)
      return { text: t('m39e.next.walk' as TextId), x: px(w.x), z: px(w.z) };
  }
  if (v.tomas && s.tomas && s.tomas.step < TomasStep.Escort) {
    if (s.tomas.step === TomasStep.Waiting)
      return { text: t('m39e.next.tomas' as TextId), x: px(s.tomas.x), z: v.tomas.z };
    return { text: t('m39e.next.handover' as TextId), x: null };
  }
  if (v.forum && !s.c?.ordered) return at('m39e.next.order', v.forum.kong);
  if (v.index && s.c?.index && !s.c.index.done) return at('m39e.next.index', v.index.panel);
  if (v.nodes && s.d) {
    const left = v.nodes.stands.filter((_, k) => !s.d!.nodes[k]?.done);
    if (left.length > 0 && v.records.every((x) => r.ledgers[x.ledger]!.state >= 4))
      return {
        text: t('m39e.next.keys' as TextId).replace('{n}', String(left.length)),
        x: left[0]!.x,
        z: left[0]!.z,
      };
  }
  if (s.d?.statement && s.d.statement.step !== StatementStep.Done)
    return { text: t('m39e.next.statement' as TextId), x: null };
  const f = fighting[0];
  if (f) return { text: t('m39e.next.fight' as TextId), x: px(f.x), z: px(f.z) };
  return null;
}
