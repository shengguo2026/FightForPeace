import * as Phaser from 'phaser';
import {
  ASSET_NAMES,
  CustodyState,
  EscapePhase,
  type Fighter,
  GateState,
  type M33State,
  fxToPixels,
} from '@ffp/sim';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;

/**
 * M33a: the Reedwater states written out on screen (never by colour alone, lesson H3): the
 * custody state over each custody target, the zone state over each civilian pair, an escape
 * run over the lieutenant making it, the emergency gate, and the Escape-Network Ledger in the
 * upper right corner. Reads the simulation only.
 */
export class M33View {
  private words!: TextPool;
  private hud!: TextPool;

  constructor(private readonly scene: Phaser.Scene) {}

  create(): void {
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
  }

  draw(m33: M33State | null, bodies: readonly Fighter[], width: number): void {
    this.words.begin();
    this.hud.begin();
    if (m33) {
      const at = (id: number) => bodies.find((b) => b.id === id);
      const over = (f: Fighter, key: string, color: string) =>
        this.words.put(px(f.x), px(f.z) - px(f.y) - 330, t(key as TextId), 18, color);
      for (const c of m33.custody) {
        const f = at(c.id);
        if (f && c.state !== CustodyState.Combatant)
          over(f, `m33.custody.${c.state}`, c.key ? '#ffe7a3' : '#d8d8d8');
      }
      for (const z of m33.zones) {
        const f = at(z.a);
        if (!f) continue;
        over(f, `m33.zone.${z.state}`, '#a8e0ff');
        if (z.disrupted)
          this.words.put(px(f.x), px(f.z) - 360, t('m33.zone.disrupted'), 16, '#ffb3a3');
      }
      for (const e of m33.escapes) {
        const f = at(e.id);
        if (f && (e.phase === EscapePhase.Warn || e.phase === EscapePhase.Run))
          this.words.put(px(f.x), px(f.z) - px(f.y) - 360, t('m33.escape'), 20, '#ff9a6a');
      }
      if (m33.gate !== GateState.Ready)
        this.hud.put(width / 2, 120, t(`m33.gate.${m33.gate}` as TextId), 22, '#ffd27a');
      this.hud.put(width - 20, 150, t('m33.ledger'), 18, '#ffffff', 1);
      ASSET_NAMES.forEach((_, i) => {
        const v = m33.ledger[i] ?? 0;
        this.hud.put(
          width - 20,
          174 + i * 22,
          `${t(`m33.asset.${i}` as TextId)}: ${t(`m33.ledger.${v}` as TextId)}`,
          16,
          v === 0 ? '#ffffff' : v === 1 ? '#9be39b' : '#ffb3a3',
          1,
        );
      });
    }
    this.words.end();
    this.hud.end();
  }
}
