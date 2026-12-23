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
  BotMode,
  Intervention,
  JobKind,
  RobotState,
  RobotsResult,
  type Station,
  TruckState,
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
  /** M36e: a story run (the HUD's five-asset strip shows the assets, so the panel moves down). */
  story?: boolean;
  /** While the jammer stands, the objective markers (floor rings) hide. */
  markersHidden: boolean;
  /** Lab hints over each hero: a cart within reach (its index) or -1. */
  carts: readonly { x: number; z: number; cart: number }[];
  /** Per cart: someone stands behind it, so its picture turns see-through. */
  behind: readonly boolean[];
  /** M36c: the crew room's extras (null outside a crew room). */
  crew: M36CrewSnapshot | null;
}

/** M36c: what the renderer reads of a crew room beyond the M36 state. */
export interface M36CrewSnapshot {
  /** The room's robot stations (Tieniu's three requests) and the one being worked (id, 0). */
  stations: readonly Station[];
  busy: number;
  /** Hostiles in reserve and hostiles on a job (where they stand). */
  reserves: readonly { x: number; z: number }[];
  jobs: readonly { x: number; z: number; kind: number }[];
  /** Lab hints over each hero: a load (refused) or a station within reach. */
  hints: readonly { x: number; z: number; hint: 'load' | 'station' | null }[];
  /** The Breacher holds a station or barrier. */
  breach: boolean;
  /** Someone stands behind the extraction truck, so its picture turns see-through. */
  truckBehind: boolean;
}

/** Each robot's loop and its stopped cell in `robot.stopped` (§12.2). */
const BOT_LOOK: Record<string, { loop: string; stopped: number }> = {
  crawler: { loop: 'robot.crawler.loop', stopped: 0 },
  lifter: { loop: 'robot.lifter.loop', stopped: 1 },
  carrier: { loop: 'robot.carrier.loop', stopped: 2 },
};
/** The load picture is the cargo sheet at this share of a prop (M36c line-up). */
const LOAD_SCALE = 0.42;
/** Tieniu's action cell per station kind (cover, lane, gate cable). */
const TIENIU_ACTION = [0, 1, 2] as const;
/** The route-preview effect per station kind while active (cover deploy, lane, gate power). */
const STATION_VFX = [1, 3, 2] as const;
const JOB_WORD: Record<number, string> = {
  [JobKind.Pickup]: 'm36c.job.pickup',
  [JobKind.Carry]: 'm36c.job.carry',
  [JobKind.Reroute]: 'm36c.job.reroute',
  [JobKind.Block]: 'm36c.job.block',
  [JobKind.Place]: 'm36c.job.place',
  [JobKind.Recover]: 'm36c.job.recover',
  [JobKind.Restart]: 'm36c.job.restart',
  [JobKind.Breach]: 'm36c.job.breach',
};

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
  [M36Event.LoadCarried]: 'm36c.event.load-carried',
  [M36Event.LoadDropped]: 'm36c.event.load-dropped',
  [M36Event.LoadVehicle]: 'm36c.event.load-vehicle',
  [M36Event.LoadsRecovered]: 'm36c.event.loads-recovered',
  [M36Event.LoadRefused]: 'm36c.event.load-refused',
  [M36Event.TruckImmobilized]: 'm36c.event.truck',
  [M36Event.GunRefused]: 'm36c.event.gun-refused',
  [M36Event.GunClamped]: 'm36c.event.gun-clamped',
  [M36Event.StationRequested]: 'm36c.event.station-requested',
  [M36Event.StationDisrupted]: 'm36c.event.station-disrupted',
  [M36Event.StationRetry]: 'm36c.event.station-retry',
  [M36Event.StationActive]: 'm36c.event.station-active',
  [M36Event.StationConsumed]: 'm36c.event.station-consumed',
  [M36Event.StationRefused]: 'm36c.event.station-refused',
  [M36Event.AreaCleared]: 'm36c.event.area-cleared',
  [M36Event.Reroute]: 'm36c.event.reroute',
  [M36Event.RobotReleased]: 'm36c.event.robot-released',
  [M36Event.RobotSaved]: 'm36c.event.robot-saved',
  [M36Event.RobotStopped]: 'm36c.event.robot-stopped',
  [M36Event.RobotsProtected]: 'm36c.event.robots-protected',
  [M36Event.RobotsLosses]: 'm36c.event.robots-losses',
  [M36Event.JammerPlaced]: 'm36c.event.jammer-placed',
  [M36Event.DeviceHandover]: 'm36c.event.handover',
  [M36Event.FirearmRecovered]: 'm36c.event.firearm-recovered',
  [M36Event.RigRestarted]: 'm36c.event.rig-restarted',
  [M36Event.BreachTaken]: 'm36c.event.breach-taken',
  [M36Event.BreachReleased]: 'm36c.event.breach-released',
  [M36Event.JobInterrupted]: 'm36c.event.job-interrupted',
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
/**
 * `stand`: a one-cell standing picture for people with no pose sheet (Guo 2026-12-23: the
 * technicians held a walk cell mid-stride while they sheltered).
 */
const PEOPLE: Record<string, { pose: string | null; walk: string; name: string; stand?: string }> =
  {
    tang: { pose: 'npc.s6-tang', walk: 'npc.s6-tang.walk', name: 'speaker.tangruoxi' },
    yao: { pose: 'npc.s6-yao', walk: 'npc.s6-yao.walk', name: 'speaker.yaobin' },
    techa: {
      pose: null,
      walk: 'npc.s6-techa.walk',
      name: 'm36b.person.techa',
      stand: 'npc.s6-techa.idle',
    },
    techb: {
      pose: null,
      walk: 'npc.s6-techb.walk',
      name: 'm36b.person.techb',
      stand: 'npc.s6-techb.idle',
    },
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
        const ok = walking
          ? this.place(id, look.walk, Math.floor(frame / 6) % 6, x, z, 0, flip)
          : look.pose
            ? this.place(id, look.pose, poseCell, x, z, 0, flip)
            : (look.stand !== undefined && this.place(id, look.stand, 0, x, z, 0, flip)) ||
              this.place(id, look.walk, 0, x, z, 0, flip);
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
      this.crew(m, arena, frame, label, put);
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

  /**
   * M36c: the crew room (plan decisions 3–9): the loads and their drop markers, the
   * extraction truck by state, the heavy gun's boundary and the disposal clamp, the evacuation
   * areas, the three robots (loop while moving, their stopped picture once lost), the racks,
   * the history alcove, Tieniu at work with the station props and route effects, and labels
   * over reserves and crew jobs. Reads the simulation only.
   */
  private crew(
    m: M36Snapshot,
    arena: ArenaDef,
    frame: number,
    label: (x: number, y: number, key: string, color: string, size?: number) => void,
    put: (id: number, ok: boolean) => void,
  ): void {
    const crew = m.state.crew;
    const def = m.district.crew;
    const view = m.crew;
    if (!crew || !def || !view) return;
    const g = this.g;
    const markers = !m.markersHidden;
    const propK = (this.assets.sheet('prop.s6-cargo')?.sheet.scale ?? 1) * PROP_K;
    // --- loads, drop markers, the truck -----------------------------------------------------
    def.loads.forEach((l, i) => {
      const rec = crew.loads[i]!;
      if (markers && rec.carrier === 0 && !crew.recovered) {
        g.lineStyle(2, 0xffd27a, 0.5);
        g.strokeEllipse(l.drop.x, l.drop.z, 120, 40);
      }
      if (rec.carrier !== 0) return;
      const x = px(rec.x);
      const z = px(rec.z);
      const id = 1500 + i;
      const ok = this.place(id, 'prop.s6-cargo', crew.recovered ? 5 : 4, x, z, propK * LOAD_SCALE);
      put(id, ok);
      if (!ok) {
        g.fillStyle(0x6a7a8a, 1);
        g.fillRect(x - 40, z - 50, 80, 50);
      }
      label(x, z - 90, 'm36c.load', crew.recovered ? '#9be8b0' : '#cfe0ff', 14);
    });
    if (def.truck) {
      const id = 1510;
      const ok = this.place(id, 'vehicle.s6-extract.states', crew.truck, def.truck.x, def.truck.z);
      put(id, ok);
      this.sprites.get(id)?.setAlpha(view.truckBehind ? 0.45 : 1);
      if (!ok) {
        g.fillStyle(0x4a4f55, 1);
        g.fillRect(def.truck.x - 260, def.truck.z - 260, 520, 260);
      }
      label(
        def.truck.x,
        def.truck.z - 320,
        crew.truck === TruckState.Immobilized ? 'm36c.truck.immobilized' : 'm36c.truck',
        crew.truck === TruckState.Immobilized ? '#9be8b0' : '#ffb3a3',
        16,
      );
    }
    // --- the heavy gun's boundary and the clamp ----------------------------------------------
    if (crew.gun !== 0 && !crew.clamped && def.boundary >= 0) {
      g.lineStyle(3, 0xff6b4a, 0.6);
      for (let y = 560; y < 1080; y += 40) g.lineBetween(def.boundary, y, def.boundary, y + 22);
      label(def.boundary, 540, 'm36c.boundary', '#ffb3a3', 14);
    }
    (arena.holds ?? []).forEach((h, i) => {
      if (h.kind !== 'clamp') return;
      const id = 1520 + i;
      const ok = this.place(id, 'prop.s6-terminal', crew.clamped ? 5 : 4, h.x, h.z, PROP_K);
      put(id, ok);
      if (!ok) {
        g.fillStyle(0x8c9aa6, 1);
        g.fillRect(h.x - 40, h.z - 120, 80, 120);
      }
      label(h.x, h.z - 200, crew.clamped ? 'm36c.clamp.done' : 'm36c.clamp', '#cfe0ff', 15);
    });
    // --- evacuation areas ---------------------------------------------------------------------
    def.areas.forEach((a, i) => {
      const rec = crew.areas[i]!;
      const zone = a.zone;
      if (markers && !rec.done) {
        g.lineStyle(2, rec.cleared ? 0x7dffa8 : 0xffb020, 0.5);
        g.strokeRect(zone.x - zone.hw, zone.z - zone.hd, zone.hw * 2, zone.hd * 2);
      }
      label(
        zone.x,
        zone.z - zone.hd - 18,
        rec.done ? 'm36c.area.rerouted' : rec.cleared ? 'm36c.area.cleared' : `m36c.area.${a.area}`,
        rec.done ? '#ffb3a3' : rec.cleared ? '#9be8b0' : '#ffd27a',
        14,
      );
    });
    // --- robots, racks, the alcove -------------------------------------------------------------
    def.robots.forEach((r, i) => {
      const b = crew.bots[i]!;
      const look = BOT_LOOK[r.look]!;
      const rack = arena.holds?.[r.rack];
      if (rack) {
        const id = 1530 + i;
        const ok = this.place(
          id,
          'prop.s6-robotbay',
          b.mode === BotMode.Stopped ? 4 : 3,
          rack.x,
          rack.z - 40,
          PROP_K,
        );
        put(id, ok);
      }
      const x = px(b.x);
      const z = px(b.z);
      const id = 1540 + i;
      const loopScale = this.assets.sheet(look.loop)?.sheet.scale ?? 1;
      const ok =
        b.mode === BotMode.Stopped
          ? this.place(id, 'robot.stopped', look.stopped, x, z, loopScale)
          : this.place(
              id,
              look.loop,
              b.mode === BotMode.Moving ? Math.floor(frame / 6) % 4 : 0,
              x,
              z,
              0,
              b.facing < 0,
            );
      put(id, ok);
      if (!ok) {
        g.fillStyle(b.mode === BotMode.Stopped ? 0x5a5a5a : 0xd8c070, 1);
        g.fillRect(x - 40, z - 80, 80, 80);
      }
      label(x, z - 130, `m36c.robot.${r.look}`, '#cfe0ff', 14);
      label(
        x,
        z - 112,
        `m36c.robot.mode.${b.mode}`,
        b.mode === BotMode.Stopped ? '#ffb3a3' : b.mode === BotMode.Saved ? '#9be8b0' : '#dddddd',
        13,
      );
    });
    if (def.alcove && crew.robots === RobotsResult.Protected) {
      const id = 1550;
      const k = this.assets.sheet('robot.lifter.loop')?.sheet.scale ?? 1;
      put(id, this.place(id, 'robot.stopped', 3, def.alcove.x, def.alcove.z, k));
      label(def.alcove.x, def.alcove.z - 240, 'm36c.alcove', '#ffe7a3', 15);
    }
    // --- Tieniu and the stations ---------------------------------------------------------------
    view.stations.forEach((st, i) => {
      if (!st.interact) return;
      const x = px(st.x);
      const z = px(st.z);
      const id = 1560 + i;
      const hostile =
        st.state === RobotState.Disrupted ||
        (view.breach &&
          crew.breach >= 0 &&
          def.breach[crew.breach]?.kind === 'station' &&
          def.breach[crew.breach]?.target === i);
      const cell = st.state === RobotState.Consumed ? 1 : hostile ? 2 : 0;
      put(id, this.place(id, 'prop.s6-robotbay', cell, x, z - 30, PROP_K));
      const vfx =
        st.state === RobotState.Approaching
          ? 0
          : st.state === RobotState.Active
            ? STATION_VFX[st.kind]
            : -1;
      if (vfx !== undefined && vfx >= 0) {
        const vid = 1570 + i;
        put(vid, this.place(vid, 'prop.s6-robot-vfx', vfx, x + 160, z + 20, PROP_K));
      }
      if (st.state === RobotState.RetryAvailable)
        label(x, z - 230, 'm36c.station.retry', '#ffd27a', 14);
    });
    const home = def.tieniu;
    if (home) {
      const st = view.stations.find((x) => x.id === view.busy && x.interact);
      let x = home.x;
      let z = home.z;
      let sheet = 'robot.tieniu.drive';
      let cell = 0;
      if (st) {
        const sx = px(st.x) - 130;
        const sz = px(st.z) + 10;
        if (st.state === RobotState.Approaching) {
          const k = Math.min(1, st.frame / Math.max(1, st.approach));
          x = Math.round(home.x + (sx - home.x) * k);
          z = Math.round(home.z + (sz - home.z) * k);
          cell = Math.floor(frame / 6) % 4;
        } else {
          x = sx;
          z = sz;
          if (st.state === RobotState.Active) {
            sheet = 'robot.tieniu.actions';
            cell = TIENIU_ACTION[st.kind] ?? 0;
          } else {
            sheet = 'robot.tieniu.states';
            cell = st.state === RobotState.Disrupted ? 1 : 3;
          }
        }
      } else if (view.stations.some((x) => x.interact && x.state === RobotState.Cooldown)) {
        sheet = 'robot.tieniu.states';
        cell = 3;
      }
      const id = 1580;
      const ok = this.place(id, sheet, cell, x, z, 0, x < home.x);
      put(id, ok);
      if (!ok) {
        g.fillStyle(0xc89a40, 1);
        g.fillRect(x - 70, z - 140, 140, 140);
      }
      label(x, z - 200, 's6.robot.tieniu', '#ffe7a3', 15);
    }
    // --- reserves, jobs, hints -----------------------------------------------------------------
    for (const r of view.reserves) label(px(r.x), px(r.z) - 330, 'm36c.reserve', '#bbbbbb', 13);
    for (const j of view.jobs) {
      const key = JOB_WORD[j.kind];
      if (key) label(px(j.x), px(j.z) - 350, key, '#ffb347', 15);
    }
    for (const h of view.hints)
      if (h.hint) label(px(h.x), px(h.z) - 362, `m36c.hint.${h.hint}`, '#ffe7a3', 16);
    void Intervention;
  }

  /** The record panel (upper right): the five ledgers, the cargo, the branch, Collateral Care. */
  private panel(m: M36Snapshot, width: number): void {
    const s = m.state;
    const x = width - 24;
    // M36e: in a story run the B11 asset strip sits here; the panel starts below it.
    let y = m.story ? 440 : 150;
    const line = (text: string, color = '#ffffff', size = 16) => {
      this.hud.put(x, y, text, size, color, 1);
      y += size + 7;
    };
    line(t('m36b.panel.title'), '#ffe7a3', 19);
    const states = ['s6.state.protected', 's6.state.functional', 's6.state.bypass'];
    S6_ASSETS.forEach((id, a) => {
      if (m.story) return;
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
    const crew = s.crew;
    if (crew) {
      if (crew.loads.length > 0)
        line(
          t(crew.recovered ? 'm36c.panel.loads.recovered' : 'm36c.panel.loads', {
            n: String(crew.loads.filter((l) => l.carrier === 0).length),
          }),
          crew.recovered ? '#9be8b0' : '#d8d8d8',
        );
      if (crew.bots.length > 0)
        line(
          t(
            crew.robots === RobotsResult.Protected
              ? 'm36c.panel.robots.protected'
              : crew.robots === RobotsResult.Losses
                ? 'm36c.panel.robots.losses'
                : 'm36c.panel.robots',
            { n: String(crew.bots.filter((b) => b.mode === BotMode.Saved).length) },
          ),
          crew.robots === RobotsResult.Losses ? '#ffb3a3' : '#d8d8d8',
        );
      if (crew.gun !== 0)
        line(t(crew.clamped ? 'm36c.panel.gun.clamped' : 'm36c.panel.gun'), '#cccccc', 14);
      if (crew.lead) line(t('m36c.panel.lead'), '#9be8b0', 14);
      if (crew.reserves.length > 0)
        line(t('m36c.panel.reserve', { n: String(crew.reserves.length) }), '#cccccc', 14);
    }
    line(t('m36b.panel.care', { n: String(m.care) }), m.care >= 100 ? '#9be8b0' : '#ffd27a');
    if (s.shots > 0) line(t('m36b.panel.shots', { n: String(s.shots) }), '#cccccc', 14);
  }
}
