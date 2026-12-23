import * as Phaser from 'phaser';
import {
  type ArenaDef,
  type Breakable,
  BreakState,
  CargoState,
  ChannelPhase,
  CorridorPhase,
  CurrentResult,
  type DistrictDef,
  M36Event,
  type M36State,
  type ObjectiveState,
  PersonMode,
  S6,
  S6_ASSETS,
  assetCondition,
  deviceAsset,
  fxToPixels,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;
/** One adult is 296 px on screen and 300 px in a 384 px prop cell (a 400 px adult at 75 %). */
const PROP_K = 296 / 300;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;

/** What the renderer reads of the M36 district each frame. */
export interface M36Snapshot {
  state: M36State;
  district: DistrictDef;
  /** The Collateral Care share (0–100). */
  care: number;
  /** While the jammer stands, the objective markers (floor rings) hide. */
  markersHidden: boolean;
  /** Lab hints over each hero: a cart within reach (its index) or -1. */
  carts: readonly { x: number; z: number; cart: number }[];
  /** Per cart: someone stands behind it, so its picture turns see-through. */
  behind: readonly boolean[];
}

const EVENT_WORDS: Partial<Record<number, string>> = {
  [M36Event.CorridorSafe]: 'm36b.event.corridor-safe',
  [M36Event.DeviceDone]: 'm36b.event.device-done',
  [M36Event.DeviceEnded]: 'm36b.event.device-ended',
  [M36Event.RigBroken]: 'm36b.event.rig-broken',
  [M36Event.JammerBroken]: 'm36b.event.jammer-broken',
  [M36Event.CargoPosition]: 'm36b.event.cargo-position',
  [M36Event.CargoBreach]: 'm36b.event.cargo-breach',
  [M36Event.CargoInterrupted]: 'm36b.event.cargo-interrupted',
  [M36Event.CartBraked]: 'm36b.event.cart-braked',
  [M36Event.CartDoor]: 'm36b.event.cart-door',
  [M36Event.CartDamaged]: 'm36b.event.cart-damaged',
  [M36Event.StepDone]: 'm36b.event.step-done',
  [M36Event.Team]: 'm36b.event.team',
  [M36Event.Stabilized]: 'm36b.event.stabilized',
  [M36Event.IsolationUsed]: 'm36b.event.isolation',
  [M36Event.Extension]: 'm36b.event.extension',
};

/** A compromised device's picture (`s6-<sheet>-<cell>` -> the changed cell), where there is one. */
const COMPROMISED: Record<string, number> = {
  'bridge-0': 1,
  'bridge-2': 3,
  'solar-0': 1,
  'terminal-0': 1,
};

/** The corridor pictures: walkers (three people), the civic minibus, the response van. */
const CORRIDOR_LOOK: Record<string, { sheet: string; still: number }> = {
  minibus: { sheet: 'vehicle.s6-civic.drive', still: 0 },
  van: { sheet: 'vehicle.s6-response.drive', still: 0 },
};
const WALKERS = ['npc.s6-civa.walk', 'npc.s6-civb.walk', 'npc.s6-civa.walk'] as const;

/** The district people's sheets: a pose sheet (if any) and a walk. */
const PEOPLE: Record<string, { pose: string | null; walk: string; name: string }> = {
  tang: { pose: 'npc.s6-tang', walk: 'npc.s6-tang.walk', name: 'speaker.tangruoxi' },
  yao: { pose: 'npc.s6-yao', walk: 'npc.s6-yao.walk', name: 'speaker.yaobin' },
  techa: { pose: null, walk: 'npc.s6-techa.walk', name: 'm36b.person.techa' },
  techb: { pose: null, walk: 'npc.s6-techb.walk', name: 'm36b.person.techb' },
};

/** The step shapes of *Keep the Current* (§10.2: a shape and a sound beside each colour). */
const STEP_SHAPE = ['', 'circle', 'triangle', 'square'] as const;

/**
 * M36b: the Stage 6 district systems on screen (plan decisions 1–12). The three bridge
 * corridors (walkers, the civic minibus and the response van, their drive loops while they
 * move) with their names and what to do (lesson AA5); the district people with their walks;
 * each device by its state with its name, the tether area and its override rig; the cargo
 * groups with their firing positions and lanes; the utility carts by state (the drive loop
 * while pushed, lesson T1); the *Keep the Current* step shapes; the record panel (the five
 * ledgers, the cargo, the microgrid result, Collateral Care). While the jammer stands only the
 * floor markers hide; labels, shapes and colours stay. Reads the simulation only.
 */
export class M36View {
  private g!: Phaser.GameObjects.Graphics;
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
    this.g = this.scene.add.graphics().setDepth(1.25);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
    for (const sp of this.sprites.values()) sp.setVisible(false);
  }

  /** Places one picture (sheet cell) standing at (x, z); `k` scales it (default the sheet's). */
  private place(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    k = 0,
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
    sp.setScale(k > 0 ? k : (meta.scale ?? 1));
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(
    m: M36Snapshot | null,
    arena: ArenaDef | undefined,
    breakables: readonly Breakable[],
    objectives: ObjectiveState | null,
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
      const d = m.district;
      const g = this.g;
      const label = (x: number, y: number, key: string, color: string, size = 16) =>
        this.words.put(x, y, t(key as TextId), size, color);
      const markers = !m.markersHidden;
      // --- corridors ------------------------------------------------------------------------
      d.corridors.forEach((def, i) => {
        const c = s.corridors[i]!;
        const x = px(c.x);
        const z = px(c.z);
        const moving = c.phase === CorridorPhase.Moving;
        const base = 1000 + i * 10;
        const look = CORRIDOR_LOOK[def.look];
        if (look) {
          const cell = moving ? Math.floor(frame / 6) % 4 : look.still;
          const ok = this.place(base, look.sheet, cell, x, z);
          put(base, ok);
          if (!ok) {
            g.fillStyle(def.look === 'van' ? 0xf2f2ee : 0xe8e0c8, 1);
            g.fillRect(x - 280, z - 300, 560, 300);
          }
        } else
          WALKERS.forEach((sheet, k) => {
            const wx = x - 90 + k * 90;
            const cell = moving ? (Math.floor(frame / 6) + k * 2) % 6 : 0;
            const ok = this.place(base + 1 + k, sheet, cell, wx, z + (k % 2) * 10, 0);
            put(base + 1 + k, ok);
            if (!ok) {
              g.fillStyle(0xc8b89a, 1);
              g.fillRect(wx - 25, z - 280, 50, 280);
            }
          });
        const top = look ? 340 : 320;
        label(x, z - top - 24, `m36b.corridor.${def.id}`, '#bfe8c8', 18);
        label(
          x,
          z - top,
          `m36b.corridor.phase.${c.phase}`,
          c.phase === CorridorPhase.Waiting ? '#ffd27a' : '#dddddd',
          15,
        );
        // The zone strip: amber while a hostile holds it (what to do: clear it), a marker.
        if (markers && c.phase !== CorridorPhase.Safe) {
          const zone = def.zone;
          g.lineStyle(2, c.phase === CorridorPhase.Waiting ? 0xffb020 : 0x7dffa8, 0.45);
          g.strokeRect(zone.x - zone.hw, zone.z - zone.hd, zone.hw * 2, zone.hd * 2);
        }
      });
      // --- district people --------------------------------------------------------------------
      d.people.forEach((def, i) => {
        const p = s.people[i]!;
        const look = PEOPLE[def.who];
        if (!look) return;
        const x = px(p.x);
        const z = px(p.z);
        const id = 1100 + i;
        const flip = p.facing < 0;
        const walking = p.mode === PersonMode.Walk;
        const poseCell = p.mode === PersonMode.Wait ? 3 : p.mode === PersonMode.Done ? 5 : 0;
        const ok =
          walking || !look.pose
            ? this.place(id, look.walk, walking ? Math.floor(frame / 6) % 6 : 0, x, z, 0, flip)
            : this.place(id, look.pose, poseCell, x, z, 0, flip);
        put(id, ok);
        if (!ok) {
          g.fillStyle(0x7aa38a, 1);
          g.fillRect(x - 28, z - 290, 56, 290);
        }
        label(x, z - 316, look.name, '#bfe8c8', 15);
        if (p.mode === PersonMode.Wait) label(x, z - 338, 'm36b.person.wait', '#ffd27a', 14);
      });
      // --- devices, tether areas, rigs ---------------------------------------------------------
      const defs = arena.objectives?.channels ?? [];
      d.devices.forEach((dev, i) => {
        const x = dev.x;
        const z = dev.z;
        const asset = deviceAsset(dev.id);
        const done = (s.record.ledger.completed[asset] ?? []).includes(
          S6.assets[asset]?.authority.indexOf(dev.id) ?? -1,
        );
        const rig = dev.rig >= 0 ? breakables[dev.rig] : undefined;
        const ci = defs.findIndex((c) => c.device === i);
        const ch = ci >= 0 ? objectives?.channels[ci] : undefined;
        const working = ch?.phase === ChannelPhase.Working;
        const look = /^s6-([a-z]+)-([0-5])$/.exec(dev.look);
        const id = 1200 + i;
        if (look) {
          const sheet = look[1] === 'cart' ? 'vehicle.s6-cart.states' : `prop.s6-${look[1]}`;
          const cell = Number(look[2]);
          const shown = done ? (COMPROMISED[`${look[1]}-${cell}`] ?? cell) : cell;
          const ok = this.place(id, sheet, shown, x, z, look[1] === 'cart' ? 0 : PROP_K);
          put(id, ok);
          if (!ok) {
            g.fillStyle(0x8c9aa6, 1);
            g.fillRect(x - 50, z - 200, 100, 200);
          }
        }
        // The tether area (a floor marker) and its name.
        const tether = dev.tether;
        if (tether && markers && !done) {
          g.lineStyle(2, working ? 0xff6b4a : 0xa8e0ff, working ? 0.9 : 0.5);
          const [x0, z0, w, h] = [
            tether.x - tether.hw,
            tether.z - tether.hd,
            tether.hw * 2,
            tether.hd * 2,
          ];
          for (let k = 0; k < w; k += 24) {
            g.lineBetween(x0 + k, z0, x0 + Math.min(w, k + 12), z0);
            g.lineBetween(x0 + k, z0 + h, x0 + Math.min(w, k + 12), z0 + h);
          }
          for (let k = 0; k < h; k += 24) {
            g.lineBetween(x0, z0 + k, x0, z0 + Math.min(h, k + 12));
            g.lineBetween(x0 + w, z0 + k, x0 + w, z0 + Math.min(h, k + 12));
          }
        }
        if (tether && !done)
          label(tether.x, tether.z + tether.hd + 18, 'm36b.tether', '#a8e0ff', 13);
        label(x, z - 250, `m36b.device.${dev.id.split('.').pop()}`, '#cfe0ff', 16);
        label(
          x,
          z - 230,
          done
            ? 'm36b.device.done'
            : rig && rig.state === BreakState.Broken
              ? 'm36b.device.rig-broken'
              : working
                ? 'm36b.device.working'
                : 'm36b.device.safe',
          done ? '#ffb3a3' : working ? '#ffb347' : '#dddddd',
          14,
        );
        if (rig && rig.state !== BreakState.Broken && working)
          label(px(rig.x), px(rig.z) - 100, 'm36b.rig.break', '#ffe7a3', 15);
      });
      // --- cargo groups, firing positions, lanes --------------------------------------------
      d.cargo.forEach((cg, i) => {
        const rec = s.record.cargo[cg.group];
        if (!rec) return;
        const look = /^s6-cargo-([0-5])$/.exec(cg.look);
        const cell = look ? Number(look[1]) + (rec.state === CargoState.Damaged ? 1 : 0) : 0;
        const id = 1300 + i;
        const ok = this.place(id, 'prop.s6-cargo', cell, cg.x, cg.z, PROP_K);
        put(id, ok);
        if (!ok) {
          g.fillStyle(rec.state === CargoState.Damaged ? 0xb07a5a : 0xe8e8e0, 1);
          g.fillRect(cg.x - 100, cg.z - 110, 200, 110);
        }
        label(
          cg.x,
          cg.z - 170,
          `m36b.cargo.${S6.cargo[cg.group]?.replace('cargo.', '')}`,
          '#cfe0ff',
          16,
        );
        label(
          cg.x,
          cg.z - 150,
          rec.state === CargoState.Damaged ? 's6.state.damaged' : 's6.state.secured',
          rec.state === CargoState.Damaged ? '#ffb3a3' : '#9be8b0',
          14,
        );
        const zone = cg.zone;
        if (markers && rec.state !== CargoState.Damaged) {
          g.lineStyle(2, rec.position ? 0xff6b4a : 0xffd27a, rec.position ? 0.9 : 0.5);
          g.strokeEllipse(zone.x, zone.z, zone.hw * 2, zone.hd * 2);
        }
        if (rec.state !== CargoState.Damaged) {
          label(
            zone.x,
            zone.z + zone.hd + 18,
            rec.position ? 'm36b.cargo.position.held' : 'm36b.cargo.position',
            rec.position ? '#ffb3a3' : '#ffd27a',
            14,
          );
          label(zone.x, zone.z + zone.hd + 36, `m36b.cargo.lane.${cg.lane}`, '#cccccc', 13);
        }
      });
      // --- carts -------------------------------------------------------------------------------
      d.carts.forEach((c, i) => {
        const b = breakables[c.breakable];
        const cart = s.carts[i];
        if (!b || !cart) return;
        const x = px(b.x);
        const z = px(b.z) + px(b.hd);
        const id = 1400 + i;
        // The states sheet only (Guo 2026-12-23): cell 1 also draws the removed door lying on
        // the floor, which doubled the door that drops as an item, so a cart without its door
        // shows cell 3 (no door anywhere); the drive loop has a driver at the wheel, wrong for
        // a cart a hero pushes. Damaged: cell 2.
        const ok = this.place(
          id,
          'vehicle.s6-cart.states',
          cart.damaged ? 2 : cart.door ? 0 : 3,
          x,
          z,
        );
        put(id, ok);
        this.sprites.get(id)?.setAlpha(m.behind[i] ? 0.45 : 1);
        if (!ok) {
          g.fillStyle(cart.damaged ? 0x7a6a5a : 0xe6ece6, 1);
          g.fillRect(x - px(b.hw), z - 150, px(b.hw) * 2, 150);
        }
        // The marked lane (a floor marker) and the cart's state.
        if (markers && !cart.damaged) {
          g.lineStyle(2, 0xa8e0ff, 0.35);
          g.lineBetween(c.x0, z + 12, c.x1, z + 12);
          g.lineBetween(c.x0, z + 4, c.x0, z + 20);
          g.lineBetween(c.x1, z + 4, c.x1, z + 20);
        }
        label(
          x,
          z - 190,
          cart.damaged
            ? 'm36b.cart.damaged'
            : cart.braked && cart.pusher !== 0
              ? 'm36b.cart.braked'
              : 'm36b.cart',
          cart.damaged ? '#ffb3a3' : cart.braked ? '#ffd27a' : '#cfe0ff',
          15,
        );
      });
      for (const h of m.carts)
        if (h.cart >= 0) label(px(h.x), px(h.z) - 362, 'm36b.cart.hint', '#ffe7a3', 16);
      // --- Keep the Current: step shapes beside each step's ring ---------------------------
      const nRepairs = arena.convoy?.repairs.length ?? 0;
      (arena.holds ?? []).forEach((h) => {
        if (!h.step) return;
        const x = h.x - 110;
        const y = h.z - 60;
        g.fillStyle(0xffe7a3, 1);
        g.lineStyle(3, 0x000000, 0.8);
        const shape = STEP_SHAPE[h.step];
        if (shape === 'circle') {
          g.fillCircle(x, y, 16);
          g.strokeCircle(x, y, 16);
        } else if (shape === 'triangle') {
          g.fillTriangle(x, y - 18, x - 17, y + 13, x + 17, y + 13);
          g.strokeTriangle(x, y - 18, x - 17, y + 13, x + 17, y + 13);
        } else {
          g.fillRect(x - 15, y - 15, 30, 30);
          g.strokeRect(x - 15, y - 15, 30, 30);
        }
        this.words.put(x, y - 34, t('m36b.step', { n: String(h.step) }), 14, '#ffe7a3');
      });
      void nRepairs;
      if (d.current && s.team && s.result === CurrentResult.Open)
        this.words.put(width / 2, 140, t('m36b.current.team'), 20, '#ffb347');
      // --- the jammer --------------------------------------------------------------------------
      if (s.jammer && d.jammer >= 0) {
        const jam = breakables[d.jammer];
        if (jam) {
          const r = 60 + ((frame * 2) % 60);
          g.lineStyle(2, 0x9a9a9a, 0.6 - r / 300);
          g.strokeCircle(px(jam.x), px(jam.z) - 40, r);
          label(px(jam.x), px(jam.z) - 120, 'm36b.jammer', '#ffd27a', 16);
          this.hud.put(width / 2, 104, t('m36b.jammer.markers'), 18, '#ffd27a');
        }
      }
      // --- event call-out ----------------------------------------------------------------------
      const ev = EVENT_WORDS[s.log.kind];
      if (ev && s.log.frame > 0 && frame - s.log.frame < CALLOUT)
        this.hud.put(width / 2, 180, t(ev as TextId), 24, '#ffb347');
      this.panel(m, width);
    }
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  /** The record panel (upper right): the five ledgers, the cargo, the branch, Collateral Care. */
  private panel(m: M36Snapshot, width: number): void {
    const s = m.state;
    const x = width - 24;
    let y = 150;
    const line = (text: string, color = '#ffffff', size = 16) => {
      this.hud.put(x, y, text, size, color, 1);
      y += size + 7;
    };
    line(t('m36b.panel.title'), '#ffe7a3', 19);
    const states = ['s6.state.protected', 's6.state.functional', 's6.state.bypass'];
    S6_ASSETS.forEach((id, a) => {
      const c = assetCondition(s.record.ledger, a);
      line(
        `${t(`s6.asset.${id.replace('asset.', '')}` as TextId)}: ${t(states[c] as TextId)}`,
        c === 0 ? '#d8d8d8' : c === 1 ? '#ffd27a' : '#ffb3a3',
      );
    });
    s.record.cargo.forEach((c, i) => {
      const name = t(`m36b.cargo.${S6.cargo[i]?.replace('cargo.', '')}` as TextId);
      const state = t(c.state === CargoState.Damaged ? 's6.state.damaged' : 's6.state.secured');
      const stops =
        c.interruptions > 0 ? ` · ${t('m36b.panel.stopped', { n: String(c.interruptions) })}` : '';
      line(`${name}: ${state}${stops}`, c.state === CargoState.Damaged ? '#ffb3a3' : '#d8d8d8');
    });
    if (m.district.current) {
      const r = s.result;
      line(
        `${t('s6.encounter.keep-the-current')}: ${t(
          (r === CurrentResult.Stabilized
            ? 's6.state.microgrid.stabilized'
            : r === CurrentResult.IsolationUsed
              ? 's6.state.microgrid.isolation'
              : 'm36b.panel.open') as TextId,
        )}`,
        '#cfe0ff',
      );
    }
    if (m.district.jammer >= 0)
      line(
        t(s.record.pressure.yardDenied ? 'm36b.panel.denied' : 'm36b.panel.prepared'),
        '#cccccc',
        14,
      );
    line(t('m36b.panel.care', { n: String(m.care) }), m.care >= 100 ? '#9be8b0' : '#ffd27a');
    if (s.shots > 0) line(t('m36b.panel.shots', { n: String(s.shots) }), '#cccccc', 14);
  }
}
