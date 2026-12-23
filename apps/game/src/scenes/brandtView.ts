import * as Phaser from 'phaser';
import {
  BRANDT,
  BrandtExtract,
  BrandtRecover,
  ChainState,
  CustodyState,
  ENEMIES,
  type Encounter,
  type Fighter,
  type M33State,
  Special,
  fxToPixels,
  ARENAS,
  type World,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;

/** How long a spoken line and a call-out stay (frames). */
const LINE = 260;
const CALLOUT = 120;

/**
 * M36d: Hollis Brandt on screen beyond his figure: the perimeter gate, the fallen shield where
 * it broke, the written warnings of his recovery window, the toss, the withdrawal order, the
 * extraction signal, run, channel and defence, the Reversal Chain's state, and his lines by
 * phase and custody (he names no one behind the order). Reads the simulation only.
 */
export class BrandtView {
  private g!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private shield: Phaser.GameObjects.Sprite | null = null;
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

  forget(): void {
    this.phase = { id: 0, phase: -1, at: 0 };
  }

  hide(): void {
    this.g.clear();
    this.words.begin();
    this.words.end();
    this.shield?.setVisible(false);
  }

  draw(
    world: Pick<World, 'encounter' | 'frame'> & {
      m33: M33State | null;
      items: readonly { id: number; x: number; z: number }[];
    },
    bodies: readonly Fighter[],
  ): void {
    this.g.clear();
    this.words.begin();
    const enc: Encounter | null = world.encounter;
    const r = enc?.boss?.brandt;
    const b = r ? bodies.find((x) => x.id === enc!.boss!.id) : undefined;
    if (!r || !b || ENEMIES[b.hero]?.id !== 'brandt') {
      this.shield?.setVisible(false);
      this.words.end();
      return;
    }
    const frame = world.frame;
    const boss = enc!.boss!;
    // The perimeter gate (his extraction goal): a post pair with its name.
    const gate = ARENAS[enc!.arena]?.marshal?.gate;
    if (gate) {
      this.g.lineStyle(4, 0xffd27a, 0.85);
      this.g.strokeRect(gate.x - 40, gate.z - 220, 80, 220);
      this.words.put(gate.x, gate.z - 240, t('m36d.gate' as TextId), 18, '#ffd27a');
    }
    // The shield lies where it broke (a prop, never collectible).
    this.drawShield(r.shieldAt >= 0 ? { x: px(r.shieldX), z: px(r.shieldZ) } : null, b.facing);
    const x = px(b.x);
    const y = px(b.z) - px(b.y) - 400;
    const callout = (key: string, color = '#ffe7a3') =>
      this.words.put(x, y - 30, t(key as TextId), 20, color);
    // Warnings, each written out as well as drawn.
    if (r.recover === BrandtRecover.Walk || b.special === Special.Recover) {
      callout('m36d.window');
      const it = world.items.find((i) => i.id === r.target);
      if (it) {
        this.g.lineStyle(3, 0xffe7a3, 0.8);
        this.g.strokeCircle(px(it.x), px(it.z), 46);
      }
    } else if (r.stopped > 0 && b.stun > 0 && frame - (r.log.frame ?? 0) < 60)
      callout('m36d.punish', '#7dffa8');
    else if (r.tossAt >= 0 && frame - r.tossAt < BRANDT.toss + 30) callout('m36d.toss');
    if (r.line >= 0 && frame - r.line < BRANDT.order + 40) callout('m36d.order');
    if (r.extract === BrandtExtract.Signal) callout('m36d.signal', '#ffd27a');
    if (r.extract === BrandtExtract.Run) callout('m36d.run', '#ff9a6a');
    if (r.extract === BrandtExtract.Channel) {
      callout('m36d.channel', '#ff6a6a');
      const share = Math.min(1, (frame - r.extractAt) / 174);
      this.g.fillStyle(0x000000, 0.6);
      this.g.fillRect(x - 70, y - 4, 140, 10);
      this.g.fillStyle(0xff6a6a, 0.95);
      this.g.fillRect(x - 70, y - 4, 140 * share, 10);
    }
    if (r.extract === BrandtExtract.Interrupted && frame - r.extractAt < CALLOUT)
      callout('m36d.stopped', '#7dffa8');
    if (r.extract === BrandtExtract.Completed && frame < r.defendUntil) callout('m36d.defend');
    // The Reversal Chain's state, on the screen's upper edge above the fight.
    if (r.chain !== ChainState.None) {
      const v = this.scene.cameras.main.worldView;
      const color =
        r.chain === ChainState.Complete
          ? '#7dffa8'
          : r.chain === ChainState.Expired
            ? '#bbbbbb'
            : '#ffd27a';
      this.words.put(v.centerX, v.top + 150, t(`m36d.chain.${r.chain}` as TextId), 22, color);
    }
    // His lines: the phase opening, then custody.
    if (this.phase.id !== boss.id || this.phase.phase !== boss.phase)
      this.phase = { id: boss.id, phase: boss.phase, at: frame };
    const c = world.m33?.custody.find((k) => k.id === b.id);
    if (!c || c.state === CustodyState.Combatant) {
      if (frame - this.phase.at < LINE)
        this.say(x, y - 70, `m36d.line.${boss.phase}` as TextId, 'speaker.brandt');
    } else {
      if (c.state === CustodyState.ControlledIncapacitation) {
        this.words.put(x, y + 40, t('m36d.restrain' as TextId), 18, '#ffe7a3');
        if (frame - c.since < LINE) this.say(x, y, 'm36d.line.controlled' as TextId);
      }
      if (c.state === CustodyState.DocumentedCustody)
        this.say(x, y, 'm36d.line.confirm' as TextId, 'speaker.brandt');
      const medic = bodies.find((m) => m.id === c.medic);
      if (medic && c.state === CustodyState.Assessment)
        this.say(px(medic.x), px(medic.z) - 400, 'm34c.line.deng.assess' as TextId);
    }
    this.words.end();
  }

  private drawShield(at: { x: number; z: number } | null, facing: number): void {
    const sheet = 'prop.s6-brandt-shield';
    const meta = this.assets.sheet(sheet)?.sheet;
    const c = meta?.cells[0];
    if (!at || !meta || !c || !this.loaded(sheet)) {
      this.shield?.setVisible(false);
      return;
    }
    if (!this.shield) this.shield = this.scene.add.sprite(0, 0, sheet, 0);
    this.shield.setVisible(true);
    this.shield.setOrigin(0.5, c.foot / meta.cell);
    this.shield.setScale(meta.scale ?? 1);
    this.shield.setFlipX(facing < 0);
    this.shield.setPosition(at.x, at.z);
    this.shield.setDepth(this.depthAt(at.z) - 0.01);
  }

  private say(x: number, y: number, key: TextId, speaker?: TextId): void {
    const text = speaker ? `${t(speaker)}: ${t(key)}` : t(key);
    const v = this.scene.cameras.main.worldView;
    const half = [...text].reduce((n, ch) => n + (ch > '\u2e80' ? 11 : 6), 24);
    const inside = Math.max(v.left + half, Math.min(v.right - half, x));
    this.words.put(inside, y, text, 22, '#ffffff');
  }
}
