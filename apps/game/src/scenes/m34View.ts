import * as Phaser from 'phaser';
import {
  type ArenaDef,
  BaiMode,
  DriveState,
  type Fighter,
  HoldKind,
  M34Event,
  type M34State,
  MED_CASES,
  ParcelState,
  VehicleState,
  fxToPixels,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;

/** A hold spot of the frame (holdSpots of the simulation, copied into the snapshot). */
export interface M34Spot {
  target: number;
  x: number;
  z: number;
  fallback: boolean;
}

/** What the renderer reads of the M34 systems each frame. */
export interface M34Snapshot {
  state: M34State;
  spots: readonly M34Spot[];
  /** Lab hints over each hero: the hold an Interact would start, and carrying. */
  hints: readonly { x: number; z: number; hint: number; carrying: boolean }[];
  /** The relief parcel while it lies loose on the floor (px), else null. */
  parcel: { x: number; z: number } | null;
  /**
   * M36b: holds that cannot be worked yet or any more (*Keep the Current* steps in order),
   * by target, with the line that says why (Guo 2026-12-23: a locked lever looked ready).
   */
  waiting?: ReadonlyMap<number, string>;
  /** M38c: the caravan truck's condition (RbTruck) and a hero at its repair. */
  roadTruck?: number;
  repairing?: boolean;
}

/** Picture heights on screen (px): one adult is 296 px. */
const H = { barrier: 150, winch: 170, panel: 170, beacon: 280, locker: 230 } as const;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;
const EVENT_WORDS: Partial<Record<number, string>> = {
  [M34Event.Snatched]: 'm34.event.snatched',
  [M34Event.Dropped]: 'm34.event.dropped',
  [M34Event.Escaped]: 'm34.event.escaped',
  [M34Event.Recovered]: 'm34.event.recovered',
  [M34Event.Racked]: 'm34.event.racked',
  [M34Event.Damaged]: 'm34.event.damaged',
  [M34Event.Stabilized]: 'm34.event.stabilized',
  [M34Event.Lights]: 'm34.event.lights',
  [M34Event.Delivered]: 'm34.event.delivered',
  [M34Event.Rebuilt]: 'm34.event.rebuilt',
  [M34Event.Order]: 'm34.event.order',
  [M34Event.Hauled]: 'm34.event.hauled',
};

/**
 * M34b: *The Medicine Road* convoy systems on screen. The clinic truck (its drive loop while it
 * rolls, its condition picture when parked: Roadworthy, Damaged, Ready for Repair,
 * Stabilized) and Bai Jing (cab, climbing down, walking, standing by, working, sheltering,
 * thumbs-up); each hold's ring with its name, progress and state written out (lesson AA5,
 * never by colour alone, lesson H3); the barricade, the winch post, the lights panel, the
 * beacon and the health-post locker by state; the tunnel's darkness until the lights are on;
 * the Four-Part Ledger panel; event call-outs. Reads the simulation only.
 */
export class M34View {
  private g!: Phaser.GameObjects.Graphics;
  private dark!: Phaser.GameObjects.Rectangle;
  private words!: TextPool;
  private hud!: TextPool;
  private readonly sprites = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.2);
    this.dark = this.scene.add
      .rectangle(0, 0, 4000, 2400, 0x05070c, 0.55)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(5)
      .setVisible(false);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
    this.dark.setVisible(false);
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
    for (const sp of this.sprites.values()) sp.setVisible(false);
  }

  /** Places one picture (sheet cell) standing at (x, z), `h` px tall; false without art. */
  private place(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    h: number,
    flip = false,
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
    sp.setScale(h > 0 ? h / Math.max(1, c.foot - c.y0) : (meta.scale ?? 1));
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(
    m: M34Snapshot | null,
    arena: ArenaDef | undefined,
    bodies: readonly Fighter[],
    frame: number,
    width: number,
  ): void {
    this.g.clear();
    this.words.begin();
    this.hud.begin();
    const used = new Set<number>();
    const put = (id: number, ok: boolean) => ok && used.add(id);
    if (m && arena) {
      const s = m.state;
      const g = this.g;
      const label = (x: number, y: number, key: string, color: string, size = 18) =>
        this.words.put(x, y, t(key as TextId), size, color);
      // --- the truck and Bai Jing -------------------------------------------------------
      const tr = s.truck;
      const c = arena.convoy;
      if (tr && c) {
        const x = px(tr.x);
        const z = px(tr.z);
        const rolling = tr.speed > 0;
        const openRepair = c.repairs.some((_, i) => s.targets[i]?.state !== 2);
        const cell =
          s.ledger.vehicle === VehicleState.Stabilized
            ? 2
            : s.ledger.vehicle === VehicleState.Damaged
              ? openRepair && s.bai && s.bai.mode !== BaiMode.Cab
                ? 3
                : 1
              : 0;
        // M38c: the caravan truck (VEH-RB-TRUCK-STATES 0 stopped with the chock, 1 damaged
        // against the rock, 2 being repaired on the jack, 3 repaired and rolling; the condition
        // itself is the M38a record's, drawn on the Road Between panel).
        const road = c.road
          ? rolling
            ? this.place(1, 'vehicle.rb-truck.move', Math.floor(frame / 6) % 4, x, z, 0)
            : this.place(
                1,
                'vehicle.rb-truck.states',
                m.roadTruck === 2 ? (m.repairing ? 2 : 1) : m.roadTruck === 1 ? 3 : 0,
                x,
                z,
                0,
              )
          : false;
        const ok = c.road
          ? road
          : rolling
            ? this.place(1, 'vehicle.mr-clinic-truck.drive', Math.floor(frame / 6) % 4, x, z, 0)
            : this.place(1, 'vehicle.mr-clinic-truck.states', cell, x, z, 0) ||
              this.place(1, 'vehicle.mr-clinic-truck.drive', 0, x, z, 0);
        put(1, ok);
        if (!ok) {
          // Greybox: a 750 x 518 px box with the cab forward.
          g.fillStyle(0xdedad0, 1);
          g.fillRect(x - 375, z - 518, 750, 518);
          g.fillStyle(0x3a6ea5, 1);
          g.fillRect(x + 200, z - 400, 175, 220);
        }
        if (tr.state === DriveState.Regrouping || tr.state === DriveState.Waiting)
          label(x, z - 560, `m34.drive.${tr.state}`, '#ffd27a', 20);
        label(x, z - 535, c.road ? 'rb.truck' : 'm34.truck', '#cfe0ff', 14);
        const b = s.bai;
        if (b && b.mode !== BaiMode.Cab) {
          const bx = px(b.x);
          const bz = px(b.z);
          const flip = b.facing < 0;
          const walkCell = Math.floor(frame / 6) % 6;
          const ok2 =
            b.mode === BaiMode.Walk
              ? this.place(2, 'npc.mr-baijing.walk', walkCell, bx, bz, 0, flip) ||
                this.place(2, 'npc.mr-baijing', 0, bx, bz, 0, flip)
              : this.place(
                  2,
                  'npc.mr-baijing',
                  b.mode === BaiMode.Work
                    ? 1 + (Math.floor(frame / 15) % 2)
                    : b.mode === BaiMode.Shelter
                      ? 3
                      : b.mode === BaiMode.Cheer
                        ? 4
                        : b.mode === BaiMode.Climb
                          ? 5
                          : 0,
                  bx,
                  bz,
                  0,
                  flip,
                );
          put(2, ok2);
          if (!ok2) {
            g.fillStyle(0x5a8f6a, 1);
            g.fillRect(bx - 30, bz - 290, 60, 290);
          }
          this.words.put(bx, bz - 320, t('speaker.baijing'), 16, '#bfe8c8');
          if (b.mode === BaiMode.Shelter) label(bx, bz - 344, 'm34.bai.shelter', '#ffd27a', 14);
        }
      }
      // --- holds: props by state, rings, names, progress ----------------------------------
      const nRepairs = c?.repairs.length ?? 0;
      for (const sp of m.spots) {
        const tg = s.targets[sp.target];
        if (!tg) continue;
        const x = px(sp.x);
        const z = px(sp.z);
        const id = 100 + sp.target * 2 + (sp.fallback ? 1 : 0);
        const done = tg.state === 2;
        // M38c: the caravan's repair waits for a Damaged truck (no ring before that); the rock
        // fall on the pass (PROP-RB-PASS 0 blocked, 1 being cleared, 2 reopened; the fixed
        // fallback is the rope barrier, 3).
        if (c?.road && tg.kind === HoldKind.Repair && m.roadTruck !== 2) continue;
        if (c?.road && tg.kind === HoldKind.Clear) {
          const cell = sp.fallback ? 3 : done ? 2 : tg.state === 1 ? 1 : 0;
          put(id, this.place(id, 'prop.rb-pass', cell, sp.fallback ? x : x + 120, z - 20, 0));
        } else if (sp.fallback) put(id, this.place(id, 'prop.mr-barriers', 4, x, z - 20, H.winch));
        else if (tg.kind === HoldKind.Clear)
          put(
            id,
            this.place(
              id,
              'prop.mr-barriers',
              done ? 2 : tg.state === 1 ? 1 : 0,
              x + 120,
              z - 30,
              H.barrier,
            ),
          );
        else if (tg.kind === HoldKind.Lights)
          put(id, this.place(id, 'prop.mr-tunnel', s.lights ? 5 : 4, x, z - 30, H.panel));
        else if (tg.kind === HoldKind.Beacon)
          put(
            id,
            this.place(
              id,
              'prop.mr-branch',
              done ? 2 : tg.progress > 0 ? 1 : 0,
              x,
              z - 30,
              H.beacon,
            ),
          );
        else if (tg.kind === HoldKind.Deliver)
          put(
            id,
            this.place(
              id,
              'prop.mr-branch',
              s.parcel === ParcelState.Delivered ? 5 : 3,
              x,
              z - 30,
              H.locker,
            ),
          );
        if (done) {
          // A finished hold says so once, quietly (Completed never reopens).
          if (!sp.fallback || tg.fallback) label(x, z + 30, 'm34.hold.done', '#9a9a9a', 14);
          continue;
        }
        const wait = m.waiting?.get(sp.target);
        if (wait) {
          g.lineStyle(2, 0x9a9a9a, 0.6);
          g.strokeEllipse(x, z, 150, 44);
          label(x, z + 56, `m34.hold.${tg.kind}`, '#b8b8b8', 15);
          label(x, z + 78, wait, '#ffb3a3', 14);
          continue;
        }
        const need = this.need(arena, sp, nRepairs);
        const share = Math.min(1, tg.progress / Math.max(1, need));
        const working = s.hold.some((h) => h.target === sp.target && h.fallback === sp.fallback);
        g.lineStyle(3, working ? 0x7dffa8 : 0xffd27a, working ? 1 : 0.75);
        g.strokeEllipse(x, z, 150, 44);
        g.fillStyle(0x000000, 0.7);
        g.fillRect(x - 90, z + 26, 180, 12);
        g.fillStyle(0x7dffa8, 1);
        g.fillRect(x - 90, z + 26, 180 * share, 12);
        const segments =
          tg.kind === HoldKind.Beacon ? (arena.holds?.[sp.target - nRepairs]?.segments ?? 1) : 1;
        g.lineStyle(2, 0xffffff, 0.8);
        for (let i = 1; i < segments; i += 1) {
          const sx = x - 90 + (180 * i) / segments;
          g.lineBetween(sx, z + 24, sx, z + 40);
        }
        // The locker asks for the parcel until a hero brings it (Guo 2026-12-21: the bare
        // "Deliver the parcel" ring did not say where the parcel was).
        const bring = tg.kind === HoldKind.Deliver && !m.hints.some((h) => h.carrying);
        label(
          x,
          z + 56,
          sp.fallback ? 'm34.hold.fallback' : bring ? 'm34.hold.9.bring' : `m34.hold.${tg.kind}`,
          '#ffe7a3',
          16,
        );
        if (!working && tg.kind === HoldKind.Repair && tg.progress > 0 && tg.state === 1)
          label(x, z + 78, 'm34.hold.paused', '#ffb3a3', 14);
      }
      // The side hatch (the rack) while a hero carries a case.
      if (tr && c && c.cases.length > 0 && m.hints.some((h) => h.carrying)) {
        const hx = px(tr.x) + c.hatch;
        const hz = px(tr.z) + 40;
        g.lineStyle(3, 0xa8e0ff, 0.9);
        g.strokeEllipse(hx, hz, 120, 36);
        label(hx, hz + 34, 'm34.hold.rack', '#a8e0ff', 16);
      }
      if (m.parcel) {
        label(px(m.parcel.x), px(m.parcel.z) - 90, 'm34.parcel.here', '#a8e0ff', 16);
        g.lineStyle(2, 0xa8e0ff, 0.8);
        g.strokeEllipse(px(m.parcel.x), px(m.parcel.z), 110, 32);
      }
      // --- the hero hints (Lab) --------------------------------------------------------------
      for (const h of m.hints) {
        if (h.carrying) label(px(h.x), px(h.z) - 340, 'm34.carry', '#cfe0ff', 15);
        else if (h.hint !== HoldKind.None)
          label(px(h.x), px(h.z) - 340, `m34.hint.${h.hint}`, '#ffe7a3', 18);
      }
      // --- the tunnel's darkness until the lights are on ----------------------------------
      const tunnel = (arena.holds ?? []).some((h) => h.kind === 'lights');
      this.dark.setVisible(tunnel && !s.lights);
      // --- event call-out ------------------------------------------------------------------
      const ev = EVENT_WORDS[s.log.kind];
      if (ev && s.log.frame > 0 && frame - s.log.frame < CALLOUT) {
        const near = bodies.find((b) => b.id === s.log.b) ?? null;
        const x = near ? px(near.x) : tr ? px(tr.x) : width / 2;
        const y = near ? px(near.z) - 400 : tr ? px(tr.z) - 600 : 400;
        this.words.put(x, y, t(ev as TextId), 24, '#ffb347');
      }
      this.panel(s, arena, width);
    } else this.dark.setVisible(false);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  /** Frames a spot needs (the Tire Iron's half is not shown: the bar fills from progress). */
  private need(arena: ArenaDef, sp: M34Spot, nRepairs: number): number {
    if (sp.target < nRepairs) return arena.convoy?.repairs[sp.target]?.need ?? 1;
    const h = arena.holds?.[sp.target - nRepairs];
    return (sp.fallback ? h?.fallback?.need : h?.need) ?? 1;
  }

  /** The Four-Part Ledger panel (upper right): truck, cases, repairs, road. */
  private panel(s: M34State, arena: ArenaDef, width: number): void {
    const c = arena.convoy;
    // M34d: on the route the convoy strip (StageOverlay `hud-medicine`) replaces the panel.
    // M38c: the caravan's record has its own panel (m38View.ts).
    if (!c || c.road || arena.id.startsWith('mr-')) return;
    const x = width - 24;
    let y = 150;
    const line = (text: string, color = '#ffffff', size = 18) => {
      this.hud.put(x, y, text, size, color, 1);
      y += size + 8;
    };
    line(t('m34.hud.title'), '#ffe7a3', 20);
    line(`${t('m34.hud.truck')}: ${t(`m34.vehicle.${s.ledger.vehicle}` as TextId)}`);
    const shown = c.cases.map((id) => MED_CASES.indexOf(id)).filter((i) => i >= 0);
    if (shown.length > 0) {
      line(t('m34.hud.cases'), '#cfe0ff');
      for (const i of shown) {
        const k = s.ledger.cases[i]!;
        const cat = (MED_CASES[i] ?? '').replace('case.', '').replace(/-([12])$/, ' $1');
        const [name, n] = cat.split(' ');
        line(
          `${t(`mr.tag.${name}` as TextId)} ${n}: ${t(`m34.custody.${k.custody}` as TextId)} · ${t(`m34.seal.${k.seal}` as TextId)}`,
          k.seal === 1 ? '#ffb3a3' : k.custody === 1 ? '#ffd27a' : '#d8d8d8',
          16,
        );
      }
    }
    if (c.repairs.length > 0) {
      line(t('m34.hud.repairs'), '#cfe0ff');
      for (const r of c.repairs) {
        const i = r.id === 'frame' ? 1 : 0;
        line(
          `${t(`m34.repair.${r.id}` as TextId)}: ${t(`m34.repair.${s.ledger.repairs[i]!.state}` as TextId)}`,
          '#d8d8d8',
          16,
        );
      }
    }
    s.ledger.obstructions.forEach((o, i) => {
      if (i === 0) line(t('m34.hud.route'), '#cfe0ff');
      line(t(`m34.route.${o.state}` as TextId), '#d8d8d8', 16);
    });
  }
}
