import type * as Phaser from 'phaser';
import type { GuideNext } from '@ffp/sim';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

/**
 * Playtest M40d (Guo 2026-12-29: "add the guide to the previous stages"): the Stage 7 and 8
 * guide in Stages 1 to 6. The next step that still holds the beat, always on the line under
 * the room title, with an arrow to its place when it is off screen and a ▼ over it when it is
 * on screen (lesson AZ5); the same look as `M39View.todo` and `M40View.todo`.
 */
export class GuideView {
  private words!: TextPool;
  private hud!: TextPool;
  /** The text last drawn (empty: none), for the e2e test (`__ffp.guide()`). */
  static shown = '';

  constructor(private readonly scene: Phaser.Scene) {}

  create(): void {
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    GuideView.shown = '';
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
  }

  draw(next: GuideNext | null, frame: number): void {
    if (!next) {
      this.hide();
      return;
    }
    this.words.begin();
    this.hud.begin();
    const blink = Math.floor(frame / 20) % 2 === 0;
    const color = blink ? '#ffe7a3' : '#ffd27a';
    const view = this.scene.cameras.main.worldView;
    const cx = Math.round(view.width / 2);
    let text = t(`guide.next.${next.step}` as TextId).replace('{n}', String(next.left));
    if (next.x !== null) {
      if (next.x < view.x + 60) text = `◀ ${text}`;
      else if (next.x > view.right - 60) text = `${text} ▶`;
      else {
        const bob = Math.round(Math.sin(frame / 8) * 8);
        this.words.put(next.x, (next.z ?? 700) - 380 + bob, '▼', 34, color);
      }
    }
    GuideView.shown = text;
    this.hud.put(cx, 104, text, 24, color);
    this.words.end();
    this.hud.end();
  }
}
