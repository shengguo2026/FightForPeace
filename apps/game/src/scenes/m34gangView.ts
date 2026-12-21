import * as Phaser from 'phaser';
import {
  type ArenaDef,
  type ArenaObjectivesDef,
  BaiMode,
  ChannelPhase,
  CustodyState,
  ENEMIES,
  type Encounter,
  type Fighter,
  type M33State,
  type M34State,
  type ObjectiveState,
  PassPhase,
  SharedEvent,
  fxToPixels,
  runningAction,
} from '@ffp/sim';
import { gangDismounting, type AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;

/** What the renderer reads of the road gang each frame. */
export interface GangSnapshot {
  arena: ArenaDef | undefined;
  encounter: Encounter | null;
  m33: M33State | null;
  m34: M34State | null;
  objectives: ObjectiveState | null;
  defs: ArenaObjectivesDef | null;
  /** Where each hostile channel is worked now (px). */
  spots: readonly { x: number; z: number }[] | null;
  log: { kind: number; frame: number; a: number; b: number } | null;
}

/** How long a spoken line, a call-out and the dust of a bike stay (frames). */
const LINE = 260;
const CALLOUT = 90;
const DUST = 24;
/** The laid bike's centre from the figure in the dismount pictures (px, facing side). */
const LEFT_BIKE = { luojian: 82, harrier: -85 } as const;
/** `vehicle.mr-bikes` cells: 1 the Harrier's bike laid down, 3 Luo's with his helmet. */
const LAID = { luojian: 3, harrier: 1 } as const;
/** `prop.mr-vfx` cells and their picture heights (px). */
const WHISTLE = { cell: 4, h: 90 } as const;
const PUFF = { cell: 5, h: 70 } as const;

const CALLS: Partial<Record<number, { key: TextId; color: string; dust: boolean }>> = {
  [SharedEvent.Brake]: { key: 'm34c.brake', color: '#7dffa8', dust: true },
  [SharedEvent.LaneShift]: { key: 'm34c.lane', color: '#ffd27a', dust: false },
  [SharedEvent.BarrierKick]: { key: 'm34c.kick', color: '#ff9a6a', dust: true },
  [SharedEvent.BarrierCrash]: { key: 'm34c.crash', color: '#7dffa8', dust: true },
};

/**
 * M34c: the road gang and Luo Jian on screen, beyond the figures themselves: parked bikes and
 * the bikes their riders left on the road; Fang Guangming at the beacon and the clinic staff;
 * the lines of Luo, Deng Hao and Fang; the Dispatcher's whistle, the Tow-Chain Enforcer's
 * dashed line to the barrier he hooks, and the bikes' call-outs, each written out as well as
 * drawn (lessons AA5 and H3); names on the road barriers, which stop a bike. Reads the
 * simulation only.
 */
export class M34GangView {
  private g!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private readonly sprites = new Map<string, Phaser.GameObjects.Sprite>();
  /** Which way each rider faced while leaving the bike (the bike keeps lying that way). */
  private readonly left = new Map<number, number>();
  /** The boss phase shown, and the frame it began. */
  private phase = { id: 0, phase: -1, at: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.3);
    this.words = new TextPool(this.scene, false, 7);
  }

  /** A new world: nothing of the last room stays. */
  forget(): void {
    this.left.clear();
    this.phase = { id: 0, phase: -1, at: 0 };
  }

  hide(): void {
    this.g.clear();
    this.words.begin();
    this.words.end();
    for (const sp of this.sprites.values()) sp.setVisible(false);
  }

  draw(s: GangSnapshot, bodies: readonly Fighter[], frame: number): void {
    this.g.clear();
    this.words.begin();
    const used = new Set<string>();
    const put = (
      id: string,
      sheet: string,
      cell: number,
      x: number,
      z: number,
      o: { h?: number; flip?: boolean; depth?: number } = {},
    ) => {
      if (this.place(id, sheet, cell, x, z, o)) used.add(id);
    };
    if (s.arena?.id.startsWith('lab-m34-')) {
      this.bikes(s.arena, bodies, put);
      this.people(s, frame, put);
      this.barriers(s, bodies, frame, put);
      this.whistle(bodies, put);
      this.lines(s, bodies, frame);
    }
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
  }

  /** Places one picture (sheet cell) standing at (x, z); false without art. */
  private place(
    id: string,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    o: { h?: number; flip?: boolean; depth?: number },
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
    sp.setScale(
      o.h ? o.h / Math.max(1, c.foot - c.y0) : (meta.scale ?? 1) * (meta.cellScale?.[cell] ?? 1),
    );
    sp.setFlipX(o.flip ?? false);
    sp.setPosition(x, z);
    sp.setDepth(o.depth ?? this.depthAt(z));
    return true;
  }

  /** The parked bikes of the room, and each bike whose rider has left it. */
  private bikes(arena: ArenaDef, bodies: readonly Fighter[], put: Put): void {
    arena.cast?.bikes?.forEach((b, i) => put(`parked${i}`, 'vehicle.mr-bikes', b.cell, b.x, b.z));
    for (const f of bodies) {
      const r = f.ext?.rider;
      if (!r?.gang || r.phase !== PassPhase.Dismounted) continue;
      // The dismount pictures hold the falling bike themselves.
      if (gangDismounting(f)) {
        this.left.set(f.id, f.facing);
        continue;
      }
      const role = artOf(f) === 'luojian' ? 'luojian' : 'harrier';
      const facing = this.left.get(f.id) ?? 1;
      const x = px(r.gang.leftX) + facing * LEFT_BIKE[role];
      put(`left${f.id}`, 'vehicle.mr-bikes', LAID[role], x, px(r.gang.leftZ) - 4, {
        flip: facing < 0,
      });
    }
  }

  /** Fang Guangming (story actor, never a target) and the clinic staff. */
  private people(s: GangSnapshot, frame: number, put: Put): void {
    const n = s.arena?.convoy?.repairs.length ?? 0;
    const at = (s.arena?.holds ?? []).findIndex((h) => h.kind === 'beacon');
    const beacon = at >= 0 ? s.m34?.targets[n + at] : undefined;
    const lit = beacon?.state === 2;
    const fang = s.m34?.fang;
    if (fang) {
      const x = px(fang.x);
      const z = px(fang.z);
      const flip = fang.facing < 0;
      const def = s.arena!.holds![at];
      const segments = def?.segments ?? 1;
      const part = beacon
        ? Math.floor((beacon.progress * segments) / Math.max(1, def?.need ?? 1))
        : 0;
      if (fang.mode === BaiMode.Walk)
        put('fang', 'npc.mr-fang.walk', Math.floor(frame / 9) % 6, x, z, { flip });
      else {
        const cell =
          fang.mode === BaiMode.Work
            ? Math.min(2, part)
            : fang.mode === BaiMode.Shelter
              ? 3
              : fang.mode === BaiMode.Cheer
                ? 5
                : 4;
        put('fang', 'npc.mr-fang', cell, x, z, { flip });
      }
      this.words.put(x, z - 320, t('speaker.fangguangming'), 16, '#bfe8c8');
      if (fang.mode === BaiMode.Shelter)
        this.words.put(x, z - 344, t('m34c.fang.shelter'), 14, '#ffd27a');
      else {
        const key: TextId =
          fang.mode === BaiMode.Walk
            ? 'm34c.line.fang.walk'
            : fang.mode === BaiMode.Work
              ? 'm34c.line.fang.work'
              : fang.mode === BaiMode.Cheer
                ? 'm34c.line.fang.lit'
                : 'm34c.line.fang.stand';
        if (frame - fang.since < LINE) this.say(x, z - 352, key);
      }
    }
    const staff = s.arena?.cast?.staff;
    if (staff) {
      const safe = lit || !!s.m33?.custody.some((c) => c.state === CustodyState.HandedOff);
      put('nurse', 'npc.mr-clinic-staff', safe ? 1 : 0, staff.x, staff.z);
      put('orderly', 'npc.mr-clinic-staff', safe ? 5 : 4, staff.x - 150, staff.z - 6);
    }
  }

  /** The hooked barrier's dashed line, the road barriers' names, the bikes' call-outs. */
  private barriers(s: GangSnapshot, bodies: readonly Fighter[], frame: number, put: Put): void {
    const g = this.g;
    s.objectives?.channels.forEach((c, i) => {
      const spot = s.spots?.[i];
      if (!s.defs?.channels[i]?.loose || c.phase !== ChannelPhase.Working || !spot) return;
      const f = bodies.find((b) => b.id === c.actor);
      if (!f) return;
      const [x, z] = [px(f.x), px(f.z) - 60];
      const n = Math.max(1, Math.round(Math.hypot(spot.x - x, spot.z - 40 - z) / 28));
      g.lineStyle(5, 0xffd27a, 0.95);
      for (let k = 0; k < n; k += 1) {
        const [p, q] = [k / n, (k + 0.55) / n];
        g.lineBetween(
          x + (spot.x - x) * p,
          z + (spot.z - 40 - z) * p,
          x + (spot.x - x) * q,
          z + (spot.z - 40 - z) * q,
        );
      }
    });
    const e = s.log ? CALLS[s.log.kind] : undefined;
    const f = e && bodies.find((b) => b.id === s.log!.a);
    if (e && f?.ext?.rider?.gang && s.log!.frame > 0) {
      const age = frame - s.log!.frame;
      if (age < CALLOUT) this.words.put(px(f.x), px(f.z) - 430, t(e.key), 22, e.color);
      if (e.dust && age < DUST)
        put('dust', 'prop.mr-vfx', PUFF.cell, px(f.x) + f.facing * 150, px(f.z) + 6, {
          h: PUFF.h * (0.7 + (0.6 * age) / DUST),
          flip: f.facing < 0,
        });
    }
  }

  /** The Dispatcher's order warning: the arcs at his whistle, and what stops it. */
  private whistle(bodies: readonly Fighter[], put: Put): void {
    for (const f of bodies) {
      const a = f.team === 'enemy' ? runningAction(f) : null;
      if (a?.id !== 'whistle-order' || f.stateFrame >= a.startup) continue;
      const x = px(f.x);
      const z = px(f.z);
      put(`whistle${f.id}`, 'prop.mr-vfx', WHISTLE.cell, x + f.facing * 90, z - 215, {
        h: WHISTLE.h,
        flip: f.facing < 0,
        depth: this.depthAt(z) + 0.001,
      });
      this.words.put(x, z - 400, t('m34c.whistle'), 22, '#ffd27a');
    }
  }

  /** Luo Jian's lines by phase and custody, and Deng Hao's assessment. */
  private lines(s: GangSnapshot, bodies: readonly Fighter[], frame: number): void {
    const boss = s.encounter?.boss;
    const luo = boss ? bodies.find((b) => b.id === boss.id) : undefined;
    if (!boss || !luo || artOf(luo) !== 'luojian') return;
    if (this.phase.id !== boss.id || this.phase.phase !== boss.phase)
      this.phase = { id: boss.id, phase: boss.phase, at: frame };
    const x = px(luo.x);
    const y = px(luo.z) - px(luo.y) - 372;
    const c = s.m33?.custody.find((r) => r.id === luo.id);
    if (!c || c.state === CustodyState.Combatant) {
      if (frame - this.phase.at < LINE && boss.phase <= 2)
        this.say(x, y - 90, `m34c.line.luo.${boss.phase}` as TextId, 'speaker.luojian');
      return;
    }
    if (c.state === CustodyState.ControlledIncapacitation) {
      this.words.put(x, y + 14, t('m34c.restrain'), 18, '#ffe7a3');
      if (frame - c.since < LINE) this.say(x, y - 16, 'm34c.line.luo.controlled');
    }
    if (c.state === CustodyState.DocumentedCustody) this.say(x, y - 10, 'm34c.line.luo.admission');
    const medic = bodies.find((b) => b.id === c.medic);
    if (medic && c.state === CustodyState.Assessment)
      this.say(px(medic.x), px(medic.z) - 400, 'm34c.line.deng.assess');
    if (medic && c.state === CustodyState.HandedOff && frame - c.since < LINE)
      this.say(px(medic.x), px(medic.z) - 400, 'm34c.line.deng.fit');
  }

  /**
   * A spoken line, kept inside the picture. With a speaker it carries their name (Luo opens the
   * fight from far down the road, outside the picture).
   */
  private say(x: number, y: number, key: TextId, speaker?: TextId): void {
    const text = speaker ? `${t(speaker)}: ${t(key)}` : t(key);
    const v = this.scene.cameras.main.worldView;
    // Half the line's width: Chinese characters are as wide as they are tall, Latin about half.
    const half = [...text].reduce((n, c) => n + (c > '\u2e80' ? 11 : 6), 24);
    const inside = Math.max(v.left + half, Math.min(v.right - half, x));
    this.words.put(inside, y, text, 22, '#ffffff');
  }
}

type Put = (
  id: string,
  sheet: string,
  cell: number,
  x: number,
  z: number,
  o?: { h?: number; flip?: boolean; depth?: number },
) => void;

/** The base kit id of an enemy (a variant's `art` is its base kit). */
function artOf(f: Fighter): string {
  const k = ENEMIES[f.hero];
  return k?.art ?? k?.id ?? '';
}
