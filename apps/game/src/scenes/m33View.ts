import * as Phaser from 'phaser';
import {
  ARENAS,
  ASSET_NAMES,
  CustodyState,
  EscapePhase,
  type Fighter,
  type Encounter,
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

  draw(
    m33: M33State | null,
    bodies: readonly Fighter[],
    width: number,
    enc: Encounter | null = null,
  ): void {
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
        // Above the civilians' own name and role labels (Guo 2026-12-13: they overlapped).
        const y = px(f.z) - px(f.y) - 390;
        this.words.put(px(f.x), y, t(`m33.zone.${z.state}` as TextId), 18, '#a8e0ff');
        if (z.disrupted) this.words.put(px(f.x), y - 24, t('m33.zone.disrupted'), 16, '#ffb3a3');
      }
      for (const e of m33.escapes) {
        const f = at(e.id);
        if (f && (e.phase === EscapePhase.Warn || e.phase === EscapePhase.Run))
          this.words.put(px(f.x), px(f.z) - px(f.y) - 360, t('m33.escape'), 20, '#ff9a6a');
      }
      // The emergency gate's floor ring says what it is and what to do (Guo 2026-12-13: the
      // bare yellow oval gave no hint). Shown while the gate can still be worked.
      const boss = enc?.boss ? at(enc.boss.id) : undefined;
      for (const d of enc?.devices ?? []) {
        if (d.kind !== 'emergency-gate' || !d.active || !boss || boss.ko) continue;
        const commit = m33.gate === GateState.Commit;
        this.words.put(px(d.x), px(d.z) - 50, t('m33.gate.spot'), 20, '#ffd27a');
        this.words.put(
          px(d.x),
          px(d.z) + 44,
          t(commit ? 'm33.gate.stop' : 'm33.gate.hint'),
          17,
          commit ? '#ff9a6a' : '#ffe7a3',
        );
      }
      if (m33.gate !== GateState.Ready)
        this.hud.put(width / 2, 120, t(`m33.gate.${m33.gate}` as TextId), 22, '#ffd27a');
      // The Medicine Road and Vanishing Survey rooms use the custody rules, but the Ledger is
      // Reedwater's (in the survey rooms it lay over the Evidence Tray; 2026-12-23; M38c: the
      // Road Between rooms have their own record panel; M39e playtest: so do the Stage 7 rooms;
      // M40b: and the Stage 8 rooms).
      if (
        enc &&
        /^(lab-m34-|mr-|lab-m37-|vs-|lab-m38-|rb-|lab-m39-|s7-|lab-m40-|s8-)/.test(
          ARENAS[enc.arena]?.id ?? '',
        )
      ) {
        this.words.end();
        this.hud.end();
        return;
      }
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
