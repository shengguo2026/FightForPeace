import * as Phaser from 'phaser';
import {
  CareMode,
  CohortMode,
  type Fighter,
  M40Event,
  type M40State,
  PK_COHORTS,
  PK_DATA,
  PK_EFFECTS,
  type PeaceRoomDef,
  PkCohortState,
  PkHold,
  PkJob,
  LinkPhase,
  PkRobotState,
  PkWenshouMode,
  SecurityMode,
  fxToPixels,
  indicatorsDark,
  nonCombatant,
  pkBranchDone,
  pkCohortCondition,
  pkHoldNeed,
  pkPropertyBand,
} from '@ffp/sim';
import { type AssetRegistry, type M39PoseView, PK_CHANNEL_JOB } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { audio } from '../media/audio';
import { m40Sounds } from './m40Sounds';
import { TextPool } from './pursuitView';
import {
  type M40cPen,
  drawM40c,
  m40cEventKey,
  m40cHoldKey,
  m40cLedgerName,
  m40cNext,
  m40cPanel,
  m40cWarnKey,
} from './m40cView';
import {
  drawM40d,
  m40dEventKey,
  m40dHoldKey,
  m40dLedgerName,
  m40dNext,
  m40dPanel,
  m40dWarnKey,
} from './m40dView';
import {
  drawM40e,
  m40eEventKey,
  m40eHoldKey,
  m40eLedgerName,
  m40eNext,
  m40ePanel,
} from './m40eView';

const px = fxToPixels;
/** Playtest M40b (Guo 2026-12-29: "the door is too small"): doors stand a head above the
 *  heroes (296 px), as a real door does (about 1.2 times a person). */
const DOOR_SIZE = 1.2;
/** The Atrium bench's middle sits this far left of its cell's middle (pixels). */
const BENCH_SHIFT = 62;
const EXIT_SIZE = 1.15;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;
/** Simulation frames walking people may keep their place before they are drawn standing. */
const STILL = 8;

/** One Compact job as the renderer reads it. */
export interface M40JobView {
  kind: number;
  working: boolean;
  /** Share of the marked tell done (0 to 1). */
  share: number;
  paused: boolean;
  /** The cohort action id of a hostile action (`pylon-1`, `isolation-lock`, ...), '' otherwise. */
  site: string;
  /** The art the actor is drawn with (its kit's stand-in sheet: suppressor, grabber, disabler). */
  art: string;
}

/** What the renderer reads of an Intervention room each frame. */
export interface M40Snapshot {
  state: M40State;
  room: PeaceRoomDef;
  jobs: ReadonlyMap<number, M40JobView>;
  /** Wenshou's effects in this room's allocation (PK_EFFECTS ids). */
  effects: readonly string[];
  /** The standing heroes: where they are and what Interact would start there (PkHold). */
  heroes: readonly { slot: number; x: number; z: number; hint: number }[];
  /** The Council's hollow-diamond marker shows over marked hostiles (the order came). */
  marked: boolean;
  /** M40c: Damon's warned action now (its index, share done 0 to 1), or null. */
  damon: { act: number; share: number } | null;
  /** M40e: Han's warned records attempt now (its index, share done 0 to 1), or null. */
  han: { act: number; share: number } | null;
  /** M40d: the Command pairs' links (the two members' feet in pixels, the LinkPhase). */
  pairs: readonly {
    anchor: number;
    ax: number;
    az: number;
    bx: number;
    bz: number;
    phase: number;
  }[];
}

/**
 * Each cohort drawn as two of its people (B4): their walks while they walk, and their cells on
 * NPC-S8-COHORT-STATES while they shelter or are safe (0 the visitor seated, 1 the student on her
 * phone, 2 the employee standing, 3 the analyst walking carefully, 4 relieved in a blanket, 5 the
 * care worker waving). The slower extraction adds the assisted worker's wheelchair loop.
 */
const COHORT_ART: readonly {
  walks: readonly string[];
  shelter: number;
  safe: { sheet: string; cell: number };
}[] = [
  // Playtest M40b round 5 (Guo 2026-12-29: "the old man changed to a young man"): cells 4 and 5
  // of the states sheet are other people, so the people who arrive safe stand as themselves: the
  // older visitor on his walk's standing frame, the employee in her grey blazer (cell 2).
  {
    walks: ['npc.s8-visitor.walk', 'npc.s8-student.walk'],
    shelter: 0,
    safe: { sheet: 'npc.s8-visitor.walk', cell: 0 },
  },
  {
    walks: ['npc.s8-employee.walk', 'npc.s8-care.walk'],
    shelter: 2,
    safe: { sheet: 'npc.s8-cohort.states', cell: 2 },
  },
];

/**
 * M40b: the stand-in kits' channel poses (until M40d's own sheets): the picker reads the M39
 * pose view, so each Compact job is handed over as the crew job its stand-in art works (the
 * Suppressor's erasure, the Grabber's route tamper, the Disabler's signal box).
 */
const ART_JOB: Record<string, number> = { suppressor: 1, grabber: 3, disabler: 4 };
export function m40PoseView(m: M40Snapshot): M39PoseView {
  const jobs = new Map<number, { kind: number; working: boolean; share: number }>();
  // M40d: the Compact force works its own CHANNEL sheet (Wenshou's suppression stays a stand).
  for (const [id, j] of m.jobs)
    jobs.set(id, {
      kind: ART_JOB[j.art] ?? (j.kind === PkJob.Suppress ? 0 : PK_CHANNEL_JOB),
      working: j.working && !j.paused,
      share: j.share,
    });
  const links = new Map<number, number>();
  for (const l of m.pairs) links.set(l.anchor, l.phase === LinkPhase.Rest ? 3 : l.phase);
  return { jobs, empty: new Set(), links };
}

/** VEH-S7-ROBOT-ACTIONS draws Wenshou further left than the drive sheet (M39b). */
const ACTIONS_SHIFT = 113 * 0.75;

/** The Forum security cells on Kong Rui's sheet (NPC-S7-FORUMSEC; Stage 8 reuses it). */
const GUARD_CELL: Record<number, number> = {
  [SecurityMode.Post]: 0,
  [SecurityMode.Withdrawn]: 2,
  [SecurityMode.Surrendered]: 3,
  [SecurityMode.Assisting]: 4,
};

/** The label of a hold or its hint (PkHold 1 to 9). */
const holdKey = (kind: 'hold' | 'hint', hold: number) =>
  m40eHoldKey(kind, hold) ??
  m40dHoldKey(kind, hold) ??
  m40cHoldKey(kind, hold) ??
  (`m40b.${kind}.${hold}` as TextId);

/**
 * M40b: *Fight for Peace* on screen. The order stand and the exits (PROP-S8-ATRIUM doors), Forum
 * security answering, the Council's hollow diamond over marked hostiles; the cohorts on their
 * routes with their condition; the pylons, partitions (PROP-S8-SERVICES) and exit signs; the
 * Compact force's marked warnings with the tell written out (lesson AA5); Wenshou and its effect
 * choice; the care wing; the protected assets; the record panel and the event call-outs. Reads
 * the simulation only.
 */
export class M40View {
  private g!: Phaser.GameObjects.Graphics;
  /** The hold bars, above every sprite (doors included) and below the words. */
  private bars!: Phaser.GameObjects.Graphics;
  private card!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private hud!: TextPool;
  private readonly sprites = new Map<number, Phaser.GameObjects.Sprite>();
  private readonly warned = new Set<number>();
  private readonly last = new Map<number, { x: number; z: number; frame: number }>();
  private lastLog = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.25);
    // Playtest M40b round 5 (Guo 2026-12-29: the green bar at the exit door and the care wing
    // door was not visible): drawn at the words' depth, so no door or person covers it.
    this.bars = this.scene.add.graphics().setDepth(7);
    this.card = this.scene.add.graphics().setDepth(29.5).setScrollFactor(0);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
    this.bars.clear();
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
    sp.setScale((prop ? 296 / 300 : (meta.scale ?? 1)) * (meta.cellScale?.[cell] ?? 1) * size);
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    sp.setCrop();
    return true;
  }

  /** One half of a prop cell drawn as two views side by side (the exit sign lit | dark). */
  private placeHalf(
    id: number,
    sheet: string,
    cell: number,
    half: 0 | 1,
    x: number,
    z: number,
  ): boolean {
    if (!this.place(id, sheet, cell, x, z, false, 1, true)) return false;
    const meta = this.assets.sheet(sheet)!.sheet;
    const c = meta.cells[cell]!;
    const fw = meta.w ?? meta.cell;
    const mid = Math.round((c.x0 + c.x1) / 2);
    const a = half === 0 ? c.x0 : mid;
    const b = half === 0 ? mid : c.x1;
    const sp = this.sprites.get(id)!;
    sp.setCrop(a, 0, b - a, meta.cell);
    sp.setPosition(x - ((a + b) / 2 - fw / 2) * sp.scaleX, z);
    return true;
  }

  /**
   * Playtest M40b (Guo 2026-12-29: "should the old man sit on a wheel chair?"): the sheltering
   * visitor (NPC-S8-COHORT-STATES cell 0) sits on the Atrium bench (PROP-S8-ATRIUM cell 5),
   * drawn just behind him. True when nothing is needed or the bench is drawn.
   */
  private seated(
    used: Set<number>,
    id: number,
    on: boolean,
    x: number,
    z: number,
    flip: boolean,
  ): boolean {
    const bench = id + 1000;
    if (!on) return true;
    // The bench is left of the planter in its cell; its middle goes under the visitor.
    const ok = this.place(
      bench,
      'prop.s8-atrium',
      5,
      x + (flip ? -BENCH_SHIFT : BENCH_SHIFT),
      z - 2,
      flip,
      1,
      true,
    );
    if (ok) used.add(bench);
    return true;
  }

  /** Walking people stand when they have not moved for STILL simulation frames (Guo, M38d). */
  private standing(i: number, w: { x: number; z: number }, frame: number): boolean {
    const prev = this.last.get(i);
    if (!prev || prev.x !== w.x || prev.z !== w.z) {
      this.last.set(i, { x: w.x, z: w.z, frame });
      return !prev;
    }
    return frame - prev.frame > STILL;
  }

  draw(m: M40Snapshot, bodies: readonly Fighter[], frame: number, width: number): void {
    this.g.clear();
    this.bars.clear();
    this.card.clear();
    this.words.begin();
    this.hud.begin();
    const used = new Set<number>();
    const put = (id: number, ok: boolean) => ok && used.add(id);
    const s = m.state;
    const v = m.room;
    const blink = Math.floor(frame / 8) % 2 === 0;
    // --- Open the Forum Doors: the order stand, Ye Qing, the exits, Forum security -------------
    if (v.order) {
      const o = v.order;
      this.g.lineStyle(3, s.ordered ? 0xa8f0b0 : 0xffe7a3, 0.8);
      this.g.strokeEllipse(o.x, o.z + 6, 200, 42);
      put(2, this.place(2, 'npc.s8-yeqing.sheet', s.ordered ? 2 : 0, o.x - 130, o.z - 10));
      this.words.put(
        o.x,
        o.z - 330,
        t(s.ordered ? 'm40b.order.done' : 'm40b.order'),
        16,
        s.ordered ? '#a8f0b0' : '#ffe7a3',
      );
    }
    v.exits.forEach((e, i) => {
      const open = s.exits[i] === true;
      put(
        10 + i,
        this.place(10 + i, 'prop.s8-atrium', open ? 1 : 0, e.x, e.z - 40, false, EXIT_SIZE, true),
      );
      this.words.put(
        e.x,
        e.z - 500,
        t(open ? 'm40b.exit.released' : 'm40b.exit.locked'),
        15,
        open ? '#a8f0b0' : '#ffd27a',
      );
    });
    s.security.forEach((g, i) => {
      const id = 20 + i;
      const x = px(g.x);
      const z = px(g.z);
      const flip = g.facing < 0;
      const ok =
        g.mode === SecurityMode.Going
          ? this.assets.sheet('npc.s7-kong.walk')
            ? this.place(id, 'npc.s7-kong.walk', Math.floor(frame / 7) % 6, x, z, flip)
            : this.place(id, 'npc.s7-forumsec.sheet', 2, x, z, flip)
          : this.place(id, 'npc.s7-forumsec.sheet', GUARD_CELL[g.mode] ?? 0, x, z, flip);
      put(id, ok);
      if (!ok) {
        this.g.fillStyle(0x6d7a8a, 1);
        this.g.fillRect(x - 24, z - 260, 48, 260);
      }
      this.words.put(
        x,
        z - 320,
        `${t('m40b.security')} · ${t(`m40b.security.${g.mode}` as TextId)}`,
        13,
        '#cfe0ff',
      );
    });
    // --- the protected assets (solid scenery, never items) --------------------------------------
    v.assets.forEach((a, i) => {
      const [, sheet, cell] = /^s8-([a-z]+)-([0-5])$/.exec(a.tag) ?? [];
      if (sheet)
        put(30 + i, this.place(30 + i, `prop.s8-${sheet}`, Number(cell), a.x, a.z, false, 1, true));
      this.words.put(a.x, a.z - 290, t(`m40b.asset.${a.kind}` as TextId), 13, '#a8d8ff');
    });
    // --- the cohorts: control, partitions, pylons, exit signs, the people ------------------------
    v.cohorts.forEach((def, i) => {
      const c = s.cohorts[i];
      if (!c) return;
      const rec = s.record.cohorts[def.cohort]!;
      const safe = rec.state === PkCohortState.CouncilSafe;
      // The route control: a ring and its label while the routes are closed.
      if (c.mode === CohortMode.Sheltered) {
        this.g.lineStyle(3, 0xffe7a3, blink ? 0.9 : 0.5);
        this.g.strokeEllipse(def.control.x, def.control.z + 4, 180, 40);
        this.words.put(def.control.x, def.control.z - 140, t('m40b.control'), 14, '#ffe7a3');
      }
      def.partitions.forEach((p, k) => {
        const id = 100 + i * 10 + k;
        const open = c.partitions[k] === true;
        put(id, this.place(id, 'prop.s8-services', open ? 0 : 1, p.x, p.z - 30, false, 1, true));
        this.words.put(
          p.x,
          p.z - 330,
          t(open ? 'm40b.partition.open' : 'm40b.partition.closed'),
          13,
          open ? '#a8f0b0' : '#ffd27a',
        );
      });
      def.actions.forEach((a, k) => {
        const id = 140 + i * 10 + k;
        const done = (rec.done & (1 << k)) !== 0;
        if (a.partition < 0) {
          put(id, this.place(id, 'prop.s8-atrium', done ? 3 : 2, a.x, a.z - 30, false, 1, true));
          this.words.put(
            a.x,
            a.z - 420,
            t(done ? 'm40b.pylon.done' : 'm40b.pylon'),
            13,
            done ? '#ffb38a' : '#d8d8d8',
          );
        }
      });
      def.indicators.forEach((p, k) => {
        const id = 180 + i * 10 + k;
        const lit = c.indicators[k] === true;
        put(id, this.placeHalf(id, 'prop.s8-atrium', 4, lit ? 0 : 1, p.x, p.z - 200));
        this.words.put(
          p.x,
          p.z - 290,
          t(lit ? 'm40b.indicator.lit' : 'm40b.indicator.dark'),
          13,
          lit ? '#a8f0b0' : '#ff9a7a',
        );
      });
      // The route the people will take, dotted on the floor.
      if (!safe && c.mode !== CohortMode.Sheltered) {
        const pts = def.routes[c.route] ?? [];
        this.g.lineStyle(3, c.route === 0 ? 0x9fd3a8 : c.route === 1 ? 0xffd27a : 0xff9a7a, 0.6);
        let ax = px(c.x);
        let az = px(c.z);
        for (const p of pts.slice(c.point)) {
          this.g.lineBetween(ax, az, p.x, p.z);
          ax = p.x;
          az = p.z;
        }
      }
      const art = COHORT_ART[def.cohort] ?? COHORT_ART[0]!;
      const x = px(c.x);
      const z = px(c.z);
      const flip = c.facing < 0;
      const walking =
        (c.mode === CohortMode.Walking && !this.standing(i, c, frame)) ||
        c.mode === CohortMode.Rerouting;
      // The assisted worker stays with the group once safe (the same three people throughout).
      const people = [...art.walks, ...(c.route === 2 ? ['npc.s8-assisted.loop'] : [])];
      people.forEach((walk, k) => {
        const id = 200 + i * 8 + k;
        const dx = k * -80 * (flip ? -1 : 1);
        const ok = walking
          ? this.place(id, walk, (Math.floor(frame / 7) + k * 2) % 6, x + dx, z - k * 10, flip)
          : k === 0
            ? safe
              ? this.place(id, art.safe.sheet, art.safe.cell, x, z, flip)
              : this.seated(used, id, art.shelter === 0, x, z, flip) &&
                this.place(id, 'npc.s8-cohort.states', art.shelter, x, z, flip)
            : this.place(id, walk, 0, x + dx, z - k * 10, flip);
        if (ok) used.add(id);
        else if (k === 0) {
          this.g.fillStyle(0xb7c3d0, 1);
          this.g.fillRect(x - 24, z - 250, 48, 250);
        }
      });
      const name = t(`m40b.cohort.${PK_COHORTS[def.cohort]!.slice(7)}` as TextId);
      const cond = pkCohortCondition(rec);
      const held = c.mode === CohortMode.Walking && indicatorsDark(c);
      this.words.put(
        x,
        z - 320,
        `${name} · ${t(held ? 'm40b.mode.held' : (`m40b.mode.${c.mode}` as TextId))}${cond > 0 ? ` · ${t(`m40b.condition.${cond}` as TextId)}` : ''}`,
        14,
        safe ? '#a8f0b0' : held || cond > 0 ? '#ffd27a' : '#e8dcc0',
      );
    });
    // --- Care Must Continue -----------------------------------------------------------------
    if (v.care && s.care) this.care(m, frame, put);
    // --- M40c: the records, the Data Spine, the vault, Damon's suite ---------------------------
    if (s.c) drawM40c(this.pen(put), m, frame);
    // --- M40d: the command platforms, the route, the link, the escort and the barrier ---------
    if (s.d) drawM40d(this.pen(put), m, frame);
    // --- M40e: the command floor, the records consoles, the transport, Han and the chamber ----
    if (s.e) drawM40e(this.pen(put), m, frame);
    // --- what still holds the room, and where (lesson AP5) -----------------------------------
    this.todo(m, bodies, frame);
    // --- Wenshou ---------------------------------------------------------------------------
    if (v.wenshou && s.wenshou) this.wenshou(m, frame, put);
    // --- the Council's hollow diamond over marked hostiles (spec §5) -------------------------
    if (m.marked)
      for (const f of bodies) {
        if (f.team !== 'enemy' || f.ko || f.health <= 0) continue;
        const x = px(f.x);
        const y = px(f.z) - px(f.y) - 430;
        this.g.lineStyle(3, 0x9fc6ff, 0.95);
        this.g.beginPath();
        this.g.moveTo(x, y - 16);
        this.g.lineTo(x + 12, y);
        this.g.lineTo(x, y + 16);
        this.g.lineTo(x - 12, y);
        this.g.closePath();
        this.g.strokePath();
      }
    // --- the Compact force's marked warnings --------------------------------------------------
    for (const f of bodies) {
      const j = m.jobs.get(f.id);
      if (!j) continue;
      const x = px(f.x);
      const z = px(f.z);
      const pct = j.working ? ` ${Math.round(j.share * 100)}%` : '';
      const key =
        m40dWarnKey(j.kind) ??
        m40cWarnKey(j.kind, j.site) ??
        (j.kind === PkJob.Action ? `m40b.warn.${j.site}` : `m40b.warn.${j.kind}`);
      const text = j.paused ? t('m40b.warn.paused') : `${t(key as TextId)}${pct}`;
      this.words.put(x, z - 380, text, 16, j.paused ? '#cfe0ff' : blink ? '#ff9a7a' : '#ffd27a');
      if (j.working && !j.paused) {
        this.g.lineStyle(4, 0xff7a5a, blink ? 0.9 : 0.5);
        this.g.strokeCircle(x, z - 150, 70);
        // The tell written out as an arc (lesson AA5).
        this.g.lineStyle(6, 0xffd27a, 0.9);
        this.g.beginPath();
        this.g.arc(x, z - 150, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * j.share);
        this.g.strokePath();
      }
    }
    // --- the heroes: hints, holds and the choice ----------------------------------------------
    for (const h of m.heroes) {
      const hold = s.hold[h.slot];
      const x = px(h.x);
      const z = px(h.z);
      if (hold && hold.kind !== PkHold.None) {
        if (hold.kind === PkHold.Choose) this.choose(m, hold.target, width);
        else {
          const share = Math.min(
            1,
            hold.progress / Math.max(1, pkHoldNeed(hold.kind, s) - hold.cut),
          );
          this.bars.fillStyle(0x0b0d12, 0.7);
          this.bars.fillRect(x - 60, z - 360, 120, 12);
          this.bars.fillStyle(hold.cut > 0 ? 0x9fc6ff : 0xa8f0b0, 1);
          this.bars.fillRect(x - 60, z - 360, 120 * share, 12);
          this.words.put(x, z - 384, t(holdKey('hold', hold.kind)), 16, '#a8f0b0');
        }
      } else if (h.hint !== PkHold.None)
        this.words.put(x, z - 360, t(holdKey('hint', h.hint)), 16, '#ffe7a3');
    }
    // --- sounds ------------------------------------------------------------------------------
    if (s.log.frame < this.lastLog) this.lastLog = -1;
    for (const [id, cat] of m40Sounds(m, this.warned, this.lastLog)) audio.sfx(id, cat);
    this.lastLog = s.log.frame;
    // --- event call-outs ---------------------------------------------------------------------
    const ev = eventKey(s);
    if (ev && frame - s.log.frame < CALLOUT)
      this.hud.put(Math.round(width / 2), 210, t(ev), 22, '#ffe7a3');
    this.panel(m, width);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  /** The brushes M40c draws with (m40cView.ts). */
  private pen(put: (id: number, ok: boolean) => void): M40cPen {
    return {
      g: this.g,
      words: this.words,
      place: (id, sheet, cell, x, z, flip, size, prop) =>
        this.place(id, sheet, cell, x, z, flip, size, prop),
      put,
    };
  }

  private care(m: M40Snapshot, frame: number, put: (id: number, ok: boolean) => void): void {
    const s = m.state;
    const def = m.room.care!;
    const care = s.care!;
    const b = s.record.branches[0]!;
    const open = !b.skipped && !pkBranchDone(s.record, 0);
    put(
      300,
      this.place(
        300,
        'prop.s8-services',
        care.open ? 3 : 2,
        def.door.x,
        def.door.z - 40,
        false,
        DOOR_SIZE,
        true,
      ),
    );
    this.words.put(
      def.door.x,
      def.door.z - 470,
      t('m40b.care.door'),
      14,
      care.open ? '#a8f0b0' : '#ffe7a3',
    );
    if (open && b.step <= 1) {
      this.g.lineStyle(2, 0xd8d8d8, 0.6);
      this.g.strokeEllipse(def.skip.x, def.skip.z + 4, 150, 34);
      this.words.put(def.skip.x, def.skip.z - 60, t('m40b.care.skip'), 13, '#d8d8d8');
    }
    if (b.step >= 3 && !b.skipped)
      def.zones.forEach((zn, k) => {
        const done = care.zones[k] === true;
        this.g.lineStyle(3, done ? 0xa8f0b0 : 0x9fc6ff, done ? 0.6 : 0.9);
        this.g.strokeEllipse(zn.x, zn.z + 4, 190, 42);
        this.words.put(zn.x, zn.z - 60, t('m40b.care.zone'), 13, done ? '#a8f0b0' : '#cfe0ff');
      });
    if (b.step >= 5 && !pkBranchDone(s.record, 0)) {
      this.g.lineStyle(3, 0xa8f0b0, Math.floor(frame / 15) % 2 === 0 ? 0.9 : 0.4);
      this.g.strokeEllipse(def.exit.x, def.exit.z + 4, 220, 48);
      this.words.put(def.exit.x, def.exit.z - 60, t('m40b.care.exit'), 14, '#a8f0b0');
    }
    // The care group: Bai Shulan's colleagues with the assisted worker, waiting, then walking out.
    if (care.mode !== CareMode.Out && !b.skipped) {
      const x = px(care.x);
      const z = px(care.z);
      const walking = care.mode === CareMode.Walking;
      const ok = this.place(
        301,
        'npc.s8-assisted.loop',
        walking ? Math.floor(frame / 8) % 6 : 0,
        x,
        z,
        care.facing < 0,
      );
      put(301, ok);
      put(
        302,
        this.place(
          302,
          'npc.s8-care.walk',
          walking ? (Math.floor(frame / 7) + 3) % 6 : 0,
          x - 120,
          z - 10,
          care.facing < 0,
        ),
      );
      this.words.put(x, z - 330, t('m40b.care.group'), 14, '#e8dcc0');
    }
  }

  /**
   * Playtest M40b (Guo 2026-12-29: "it is not clear how to finish this encounter"): the next step
   * that still holds the room, always on the objective line under the title, with an arrow to
   * its place when it is off screen and a marker over it when it is on screen (lesson AZ2).
   */
  private todo(m: M40Snapshot, bodies: readonly Fighter[], frame: number): void {
    const next = m40Next(m, bodies);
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

  private wenshou(m: M40Snapshot, frame: number, put: (id: number, ok: boolean) => void): void {
    const s = m.state;
    const def = m.room.wenshou!;
    const w = s.wenshou!;
    const a = s.record.robot[def.robot]!;
    const x = px(w.x);
    const z = px(w.z);
    const flip = w.facing < 0;
    this.g.lineStyle(3, 0x9fc6ff, 0.7);
    this.g.strokeEllipse(def.station.x, def.station.z + 4, 160, 36);
    const effect = a.effect >= 0 ? PK_EFFECTS[a.effect]! : '';
    let ok: boolean;
    if (w.mode === PkWenshouMode.Active) {
      // The Stage 8 effects on VEH-S8-ROBOT-ACTIONS (0 guidance, 1 relay, 3 the warned
      // suppression while a Jammer works it); cover and interference on the Stage 7 actions.
      const jammed = [...m.jobs.values()].some((j) => j.kind === PkJob.Suppress && j.working);
      if (effect === 'guidance' || effect === 'relay' || jammed) {
        const cell = jammed ? 3 : effect === 'guidance' ? 0 : 1;
        ok = this.place(1, 'robot.wenshou.s8-actions', cell, x, z, flip);
      } else {
        const meta = this.assets.sheet('robot.wenshou.actions')?.sheet;
        const shift = ACTIONS_SHIFT * (meta?.scale ?? 1) * (flip ? -1 : 1);
        ok = this.place(1, 'robot.wenshou.actions', effect === 'cover' ? 1 : 2, x + shift, z, flip);
      }
    } else if (w.mode === PkWenshouMode.Return && frame - w.since < 45 && a.suppressed) {
      ok = this.place(1, 'robot.wenshou.s8-actions', 2, x, z, flip);
    } else if (w.mode === PkWenshouMode.Return && frame - w.since < 45) {
      ok = this.place(
        1,
        'robot.wenshou.states',
        a.state === PkRobotState.Retracted ? 0 : 3,
        x,
        z,
        flip,
      );
    } else if (w.mode === PkWenshouMode.Docked) {
      const cooling = frame < w.readyAt;
      ok = this.place(
        1,
        cooling || a.state === PkRobotState.Consumed
          ? 'robot.wenshou.states'
          : 'robot.wenshou.drive',
        cooling ? 1 : a.state === PkRobotState.Consumed ? 3 : 0,
        x,
        z,
        flip,
      );
    } else ok = this.place(1, 'robot.wenshou.drive', Math.floor(frame / 6) % 4, x, z, flip);
    put(1, ok);
    if (!ok) {
      this.g.fillStyle(0x8fa3b8, 1);
      this.g.fillRect(x - 80, z - 110, 160, 110);
    }
    const state = a.suppressed
      ? t('m40b.robot.suppressed')
      : frame < w.readyAt && w.mode === PkWenshouMode.Docked
        ? t('m40b.robot.cooling')
        : t(`m40b.robot.${a.state}` as TextId);
    const what = effect ? ` · ${t(`m40b.effect.${effect}` as TextId)}` : '';
    this.words.put(x, z - 200, `${t('m40b.robot.name')} · ${state}${what}`, 14, '#cfe0ff');
  }

  /** Wenshou's effect choice: the room's allocation, the picked one marked. */
  private choose(m: M40Snapshot, pick: number, width: number): void {
    const cx = Math.round(width / 2);
    const top = 320;
    this.card.fillStyle(0x0b0d12, 0.82);
    this.card.fillRoundedRect(cx - 440, top - 30, 880, 150, 10);
    this.hud.put(cx, top, t('m40b.choose.title'), 22, '#ffe7a3');
    m.effects.forEach((e, i) => {
      const x = cx + (i - (m.effects.length - 1) / 2) * 210;
      const on = i === pick;
      this.hud.put(
        x,
        top + 50,
        `${on ? '▶ ' : ''}${t(`m40b.effect.${e}` as TextId)}`,
        on ? 19 : 16,
        on ? '#a8f0b0' : '#d8d8d8',
      );
    });
    this.hud.put(cx, top + 96, t('m40b.choose.confirm'), 16, '#ffe7a3');
  }

  /** The record panel (upper right): doors, people, Wenshou, care wing, property, conduct. */
  private panel(m: M40Snapshot, width: number): void {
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
    line(t('m40b.hud.title'), '#ffe7a3', 20);
    if (v.order) {
      line(t('m40b.hud.doors'), '#cfe0ff');
      line(t(s.ordered ? 'm40b.order.done' : 'm40b.order'), s.ordered ? '#a8f0b0' : '#d8d8d8', 16);
      line(
        `${t('m40b.hud.exits')}: ${s.exits.filter(Boolean).length} / ${s.exits.length}`,
        s.exits.every(Boolean) ? '#a8f0b0' : '#d8d8d8',
        16,
      );
    }
    if (v.cohorts.length > 0) {
      line(t('m40b.hud.people'), '#cfe0ff');
      for (const def of v.cohorts) {
        const rec = r.cohorts[def.cohort]!;
        const cond = pkCohortCondition(rec);
        line(
          `${t(`m40b.cohort.${PK_COHORTS[def.cohort]!.slice(7)}` as TextId)}: ${t(`m40b.state.${rec.state}` as TextId)} · ${t(`m40b.condition.${cond}` as TextId)}`,
          cond > 0 ? '#ffd27a' : rec.state === PkCohortState.CouncilSafe ? '#a8f0b0' : '#d8d8d8',
          16,
        );
      }
    }
    if (v.care) {
      const b = r.branches[0]!;
      line(
        `${t('m40b.care.title')}: ${t(b.skipped ? 'm40b.care.skipped' : (`m40b.care.${b.step}` as TextId))}`,
        b.skipped ? '#d8d8d8' : pkBranchDone(r, 0) ? '#a8f0b0' : '#ffe7a3',
        16,
      );
    }
    if (v.property.length > 0) {
      line(t('m40b.hud.property'), '#cfe0ff');
      const ledgers = [...new Set(v.property.map((p) => p.ledger))];
      for (const l of ledgers) {
        const n = r.property[l] ?? 0;
        const band = pkPropertyBand(n);
        const name =
          PK_DATA.property[l] === 'property.public-services'
            ? t('m40b.hud.services')
            : (m40cLedgerName(PK_DATA.property[l]!) ??
              m40dLedgerName(PK_DATA.property[l]!) ??
              m40eLedgerName(PK_DATA.property[l]!) ??
              PK_DATA.property[l]!);
        line(
          `${name}: ${t(`m40b.band.${band}` as TextId)} (${n})`,
          band > 0 ? '#ffd27a' : '#d8d8d8',
          16,
        );
      }
    }
    m40cPanel(m, line);
    m40dPanel(m, line);
    m40ePanel(m, line);
    line(t('m40b.hud.conduct'), '#cfe0ff');
    line(
      `${t('m40b.hud.custody')}: ${r.custody} · ${t('m40b.hud.fled')}: ${r.fled}`,
      '#d8d8d8',
      16,
    );
    this.card.fillStyle(0x0b0d12, 0.6);
    this.card.fillRoundedRect(x - wide - 16, top - 18, wide + 28, y - top + 14, 8);
  }
}

/** The call-out of the room's latest event (or null). */
function eventKey(s: M40State): TextId | null {
  const l = s.log;
  switch (l.kind) {
    case M40Event.Authenticated:
      return 'm40b.event.authenticated';
    case M40Event.Released:
      return 'm40b.event.released';
    case M40Event.Rerouted:
      return 'm40b.event.rerouted';
    case M40Event.Indicator:
      return l.b === 1 ? 'm40b.event.lit' : 'm40b.event.dark';
    case M40Event.Held:
      return 'm40b.event.held';
    case M40Event.Partition:
      return l.b === 1 ? 'm40b.event.opened' : 'm40b.event.closed';
    case M40Event.RobotRefused:
      return 'm40b.event.refused';
    case M40Event.Paused:
      return 'm40b.event.paused';
    case M40Event.Guided:
      return 'm40b.event.guided';
    case M40Event.Relayed:
      return 'm40b.event.relayed';
    case M40Event.Busy:
      return 'm40b.event.busy';
    case M40Event.JobStopped:
      return 'm40b.event.stopped';
    case M40Event.Care:
      return l.a < 0 ? 'm40b.event.declined' : 'm40b.event.care';
    default:
      return m40cEventKey(s) ?? m40dEventKey(s) ?? m40eEventKey(s);
  }
}

/** A step's text and, when it has one, its place on the floor (pixels). */
export interface M40Step {
  text: string;
  x: number | null;
  z?: number;
}

/**
 * The next thing a player must do in an Intervention room (playtest M40b), in the order the room
 * holds its result: the order and the exits, each cohort (partitions, the routes, a dark exit
 * sign, the walk out), then *Care Must Continue*; while hostiles still fight and nothing else is
 * open, stopping them. Null once nothing holds the room.
 */
export function m40Next(m: M40Snapshot, bodies: readonly Fighter[]): M40Step | null {
  const s = m.state;
  const v = m.room;
  const r = s.record;
  const fighting = bodies.filter((b) => b.team === 'enemy' && !b.ko && !nonCombatant(b));
  const n = (key: TextId, k: number) => t(key).replace('{n}', String(k));
  if (v.order && !s.ordered) return { text: t('m40b.next.order'), x: v.order.x, z: v.order.z };
  if (v.order) {
    const left = v.exits.filter((_, i) => !s.exits[i]);
    if (left.length > 0)
      return { text: n('m40b.next.exits', left.length), x: left[0]!.x, z: left[0]!.z };
  }
  for (let i = 0; i < v.cohorts.length; i += 1) {
    const def = v.cohorts[i]!;
    const c = s.cohorts[i];
    if (!c || r.cohorts[def.cohort]!.state === PkCohortState.CouncilSafe) continue;
    const closed = def.partitions.filter((_, k) => !c.partitions[k]);
    if (c.mode === CohortMode.Sheltered) {
      if (closed.length > 0)
        return { text: n('m40b.next.partitions', closed.length), x: closed[0]!.x, z: closed[0]!.z };
      return { text: t('m40b.next.routes'), x: def.control.x, z: def.control.z };
    }
    if (c.mode === CohortMode.Safe) continue;
    if (indicatorsDark(c)) {
      const dark = def.indicators.find((_, k) => !c.indicators[k])!;
      return { text: t('m40b.next.sign'), x: dark.x, z: dark.z };
    }
    if (closed.length > 0) return { text: t('m40b.next.reopen'), x: closed[0]!.x, z: closed[0]!.z };
    return { text: t('m40b.next.walk'), x: px(c.x), z: px(c.z) };
  }
  const care = v.care;
  if (care && s.care) {
    const b = r.branches[0]!;
    if (!b.skipped && !pkBranchDone(r, 0)) {
      if (b.step === 0) return { text: t('m40b.next.care.0'), x: care.door.x, z: care.door.z };
      if (b.step <= 2) {
        const f = fighting[0];
        return f
          ? { text: t('m40b.next.care.2'), x: px(f.x), z: px(f.z) }
          : { text: t('m40b.next.care.2'), x: null };
      }
      if (b.step === 3) {
        const left = care.zones.filter((_, i) => !s.care!.zones[i]);
        const z = left[0] ?? care.zones[0]!;
        return { text: n('m40b.next.care.3', left.length), x: z.x, z: z.z };
      }
      if (b.step === 4) return { text: t('m40b.next.care.4'), x: px(s.care.x), z: px(s.care.z) };
      return { text: t('m40b.next.care.5'), x: care.exit.x, z: care.exit.z };
    }
  }
  const c = m40cNext(m, bodies);
  if (c) return c;
  const d = m40dNext(m);
  if (d) return d;
  const e = m40eNext(m);
  if (e) return e;
  const f = fighting[0];
  if (f) return { text: t('m40b.next.fight'), x: px(f.x), z: px(f.z) };
  return null;
}
