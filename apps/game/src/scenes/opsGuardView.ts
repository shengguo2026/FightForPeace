import * as Phaser from 'phaser';
import {
  type Fighter,
  type GuardView,
  OPS_DATA,
  OpsEvent,
  OPS_PERIMETER,
  OPS_PERIMETER_ID,
  ResponderPose,
  type World,
  opsGuardView,
  opsTransfer,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

/**
 * M41c: a *Safeguard* operation on screen (plan
 * docs/superpowers/plans/2026-12-31-m41c-random-operations-safeguard.md, decision 8). The
 * protected person (their condition poses: Secure, Strained, Critical, being steadied, relieved,
 * greeting) or object (Stable, Damaged, Critical, Lost) at the target node; the extraction post
 * (its lamp lit when the extraction is ready); the perimeter posts once phase 1 is done; the
 * stabilization kit while it is offered; the warned objective channels (a ring under the
 * attacker, a line to the target and the tell written out with its share, lesson AA5); a hold
 * ring over a hero steadying the target; and the two responders' arrival, care and walk off
 * (presentation walkers, review 36 check 9). Reads the simulation only.
 */
export interface OpsGuardSnapshot {
  view: GuardView;
  transfer: ReturnType<typeof opsTransfer>;
  event: { kind: number; frame: number; a: number; b: number };
  /** Heroes holding the stabilization: slot, position (px) and share (0 to 1). */
  holds: { slot: number; x: number; z: number; share: number }[];
  /** The solid perimeter barriers stand (M41d). */
  perimeter: boolean;
}

export function opsGuardSnapshot(world: World): OpsGuardSnapshot | null {
  const view = opsGuardView(world);
  if (!view) return null;
  const holds: OpsGuardSnapshot['holds'] = [];
  for (const f of world.bodies) {
    if (f.team !== 'hero') continue;
    const h = view.holds[f.slot] ?? -1;
    if (h >= 0)
      holds.push({
        slot: f.slot,
        x: Math.round(f.x / 256),
        z: Math.round(f.z / 256),
        share: h / 1000,
      });
  }
  const perimeter = world.environment.surfaces.some((x) => x.id === OPS_PERIMETER_ID);
  return {
    view,
    transfer: opsTransfer(world),
    event: { ...world.ops!.event },
    holds,
    perimeter,
  };
}

/** True while a Safeguard operation is drawn (the arena title names the objective from it). */
export const guardShown = { on: false };

/** The person sheets by target id (`ops-target.engineer` → `npc.ro-engineer.sheet.*`). */
const personKey = (target: string) => `npc.ro-${target.replace(/^ops-target\./, '')}.sheet`;
/** PROP-RO-FIELD cells: 0 post unlit, 1 lit, 2 case closed, 3 case open, 4 perimeter, 5 kit. */
const FIELD = 'prop.ro-field';
const RESPONDERS = 'npc.ro-responders.sheet.actions';
/**
 * Guo 2026-12-30 (M41c playtest): the field sheet was drawn at the people's scale, so the kit's
 * bag, bottle and blanket stood half as tall as the resident. Each cell's draw factor brings it
 * to its real size beside a 296 px adult (a bottle about 40 px, the transport case about 100 px
 * wide, the barrier about waist high); the post keeps its size.
 */
export const FIELD_SCALE: Readonly<Record<number, number>> = { 2: 0.5, 3: 0.5, 4: 0.85, 5: 0.55 };
/**
 * Guo 2026-12-30 (M41c playtest): the people were drawn larger when they crouch or sit (their
 * heads measured 1.10 to 1.20 times the standing head on the same sheet). The squatting
 * (Strained), sitting (Critical) and being-steadied cells of every person's condition sheet, and
 * the two responders' kneeling cells, are drawn smaller so the head stays the standing size.
 */
const PERSON_POSE_SCALE: Readonly<Record<number, number>> = { 1: 0.85, 2: 0.87, 3: 0.9 };
const RESPONDER_POSE_SCALE: Readonly<Record<number, number>> = { 1: 0.87, 4: 0.87 };

/** The extra draw factor of a sheet cell in the Safeguard scene. */
export function guardCellScale(sheet: string, cell: number): number {
  if (sheet === FIELD) return FIELD_SCALE[cell] ?? 1;
  if (sheet === RESPONDERS) return RESPONDER_POSE_SCALE[cell] ?? 1;
  if (/^npc\.ro-[a-z]+\.sheet\.states$/.test(sheet)) return PERSON_POSE_SCALE[cell] ?? 1;
  return 1;
}
const RELIEVED = 120;
const HERO_COLORS = [0x4fa3ff, 0xff9a3c];

export class OpsGuardView {
  private g!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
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
  }

  hide(): void {
    guardShown.on = false;
    this.g.clear();
    this.words.begin();
    this.words.end();
    for (const sp of this.sprites.values()) sp.setVisible(false);
  }

  /** Places one sheet cell standing at (x, z) at its sheet scale; false without art. */
  private place(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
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
    sp.setScale((meta.scale ?? 1) * guardCellScale(sheet, cell));
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(s: OpsGuardSnapshot, bodies: readonly Fighter[], frame: number): void {
    guardShown.on = true;
    const g = this.g;
    g.clear();
    this.words.begin();
    const used = new Set<number>();
    const put = (id: number, sheet: string, cell: number, x: number, z: number, flip = false) => {
      if (this.place(id, sheet, cell, x, z, flip)) used.add(id);
      else {
        // Greybox stand-in until the art has loaded.
        g.fillStyle(0xc9b38f, 0.8);
        g.fillRect(x - 20, z - 120, 40, 120);
      }
    };
    const v = s.view;
    const px = (n: number) => Math.round(n / 256);
    const tr = s.transfer;
    const def = OPS_DATA.targets.find((x) => x.id === v.target);
    const name = t(`ops.target.${v.target.replace(/^ops-target\./, '')}` as TextId);
    const exitFlip = v.edge < 0;
    // --- the extraction post, the perimeter, the kit ------------------------------------------
    const ready = v.progress >= 1000 || v.transfer;
    put(1, FIELD, ready ? 1 : 0, v.ex, v.ez - 30);
    // The barriers stand where the simulation's solid perimeter is (M41d playtest).
    if (s.perimeter) {
      put(2, FIELD, 4, v.x - OPS_PERIMETER.dx, v.z + OPS_PERIMETER.dz);
      put(3, FIELD, 4, v.x + OPS_PERIMETER.dx, v.z + OPS_PERIMETER.dz, true);
    }
    if (v.kit) put(4, FIELD, 5, v.x - v.edge * 90, v.z + 40);
    // --- the warned objective channels ---------------------------------------------------------
    let threatened = false;
    for (const c of v.channels) {
      const f = bodies.find((b) => b.id === c.actor);
      if (!f || !c.working) continue;
      threatened = true;
      const x = px(f.x);
      const z = px(f.z);
      const blink = Math.floor(frame / 8) % 2 === 0;
      g.lineStyle(5, 0xff5a3c, blink ? 0.95 : 0.6);
      g.strokeEllipse(x, z, 170, 40);
      g.lineStyle(3, 0xff5a3c, 0.5);
      g.lineBetween(x, z - 10, v.x, v.z - 10);
      // The tell's share as an arc over the attacker.
      const top = z - 360;
      g.lineStyle(8, 0x333333, 0.8);
      g.strokeCircle(x, top, 22);
      g.lineStyle(8, 0xff5a3c, 1);
      g.beginPath();
      g.arc(x, top, 22, -Math.PI / 2, -Math.PI / 2 + (c.share / 1000) * Math.PI * 2);
      g.strokePath();
      const key = v.person ? 'ops.warn.person' : 'ops.warn.object';
      this.words.put(
        x,
        top - 52,
        t(key as TextId, { target: name, n: Math.round(c.share / 10) }),
        26,
        blink ? '#ff9a7a' : '#ffd27a',
      );
      this.words.put(x, top + 52, t('ops.warn.stop'), 22, '#ffd27a');
    }
    // --- the target -----------------------------------------------------------------------------
    const since = frame - s.event.frame;
    const relieved = s.event.kind === OpsEvent.Stabilized && since < RELIEVED;
    const holding = s.holds.length > 0;
    const leaving = tr && tr.step === 2;
    if (def?.kind === 'person') {
      const key = personKey(v.target);
      if (leaving && tr.person)
        put(
          10,
          `${key}.walk`,
          Math.floor(frame / 7) % 6,
          px(tr.person.x),
          px(tr.person.z),
          exitFlip,
        );
      else {
        const cell = tr
          ? tr.step === 0
            ? 5 // greeting the responders
            : tr.t < 75
              ? 3 // being steadied
              : 4 // relieved
          : v.band >= 2
            ? 2
            : holding
              ? 3
              : relieved
                ? 4
                : threatened
                  ? Math.max(1, v.band)
                  : v.band;
        put(10, `${key}.states`, cell, v.x, v.z, tr ? exitFlip : false);
      }
    } else if (def) {
      const sheet = def.art;
      // The object is closed into the transport case during the care and leaves with the lead.
      if (!tr || tr.step === 0 || (tr.step === 1 && tr.t < 90))
        put(10, sheet, def.cell + Math.min(3, v.band), v.x, v.z);
      if (tr && tr.step === 1) put(11, FIELD, tr.t < 90 ? 3 : 2, v.x + v.edge * 40, v.z + 10);
    }
    // The target's ring and label (red while it is threatened, green while it is steadied).
    const ring = threatened ? 0xff5a3c : holding ? 0x7ddc7d : 0xffd27a;
    g.lineStyle(4, ring, threatened ? 0.9 : 0.55);
    g.strokeEllipse(v.x, v.z, 200, 46);
    if (!leaving)
      this.words.put(
        v.x,
        v.z - (def?.kind === 'person' ? 330 : 170),
        `${name} · ${t(`ops.band.${v.person ? 'person' : 'object'}.${Math.min(3, v.band)}` as TextId)}`,
        26,
        threatened ? '#ff9a7a' : '#f6ead6',
      );
    // --- the stabilization hold rings ------------------------------------------------------------
    for (const h of s.holds) {
      const top = h.z - 340;
      g.lineStyle(8, 0x333333, 0.8);
      g.strokeCircle(h.x, top, 26);
      g.lineStyle(8, HERO_COLORS[h.slot] ?? 0xffffff, 1);
      g.beginPath();
      g.arc(h.x, top, 26, -Math.PI / 2, -Math.PI / 2 + h.share * Math.PI * 2);
      g.strokePath();
    }
    // --- the responders ---------------------------------------------------------------------------
    if (tr) {
      const flip = (facing: number) => facing < 0;
      const lead = tr.lead;
      const medic = tr.medic;
      if (lead.pose === ResponderPose.Walk)
        put(
          20,
          'npc.ro-lead.sheet.walk',
          Math.floor(frame / 7) % 6,
          px(lead.x),
          px(lead.z),
          flip(lead.facing),
        );
      else if (lead.pose === ResponderPose.Carry)
        put(
          20,
          'npc.ro-lead.sheet.case-walk',
          Math.floor(frame / 7) % 6,
          px(lead.x),
          px(lead.z),
          flip(lead.facing),
        );
      else {
        // Care: an object is closed into the case (kneeling, then lifting it); a person is greeted.
        const cell = v.person ? 0 : tr.t < 110 ? 1 : 2;
        put(20, RESPONDERS, cell, px(lead.x), px(lead.z), flip(lead.facing));
      }
      if (medic.pose === ResponderPose.Walk)
        put(
          21,
          'npc.ro-medic.sheet.walk',
          Math.floor(frame / 7) % 6,
          px(medic.x),
          px(medic.z),
          flip(medic.facing),
        );
      else {
        // Care: kneeling to the person, then the forearm out to help them up; greeting an object.
        const cell = v.person ? (tr.t < 75 ? 4 : 5) : 3;
        put(21, RESPONDERS, cell, px(medic.x), px(medic.z), flip(medic.facing));
      }
    }
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
  }
}
