import * as Phaser from 'phaser';
import {
  type Fighter,
  M38Event,
  type M38State,
  RB_CRATES,
  RB_TRAVELLERS,
  RacketJob,
  RbCrateState,
  RbDisarm,
  TravMode,
  fxToPixels,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { audio } from '../media/audio';
import { m38Sounds } from './m38Sounds';
import { TextPool } from './pursuitView';

const px = fxToPixels;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;

/** What the renderer reads of a Road Between room each frame. */
/** Simulation frames a walking group may keep its place before it is drawn standing. */
const STILL = 8;

export interface M38Snapshot {
  state: M38State;
  /** Shares (0 to 1) of each racket job's tell, by actor id. */
  jobs: ReadonlyMap<number, { kind: number; working: boolean; share: number }>;
  /** The room has the caravan truck (the record panel names its crates). */
  caravan: boolean;
  /** Frames since Ren Qiao's staff guard broke (-1: no warned disarm window). */
  jarred: number;
  /** M38d (lesson AP5): what still holds a Chronicle room's exit (0 open), the exit in px. */
  exitShut: number;
  exitX: number;
  /** M38d: the standing heroes' positions (fixed point) for the exit hint. */
  heroes: readonly { x: number; z: number }[];
}

/**
 * Each traveller group drawn as its lead figure: the walk sheet while it walks, and its cells
 * on NPC-RB-TRAVELLERS (0 Granny Hu calm, 1 startled; 2 Lu Peng calm, 3 shielding his family;
 * 4 Wen Jia; 5 Old Kang ducking) while it stands, shelters or stumbles.
 */
const GROUP_ART: readonly { walk: string; calm: number; startled: number }[] = [
  { walk: 'npc.rb-granny.walk', calm: 0, startled: 1 },
  { walk: 'npc.rb-father.walk', calm: 2, startled: 3 },
  { walk: 'npc.rb-student.walk', calm: 4, startled: 4 },
  { walk: 'npc.rb-porter.walk', calm: 5, startled: 5 },
];

const EVENT_WORDS: Partial<Record<number, string>> = {
  [M38Event.Stumbled]: 'm38c.event.stumbled',
  [M38Event.Called]: 'm38c.event.called',
  [M38Event.JobStopped]: 'm38c.event.stopped',
  [M38Event.Jarred]: 'm38c.event.jarred',
  [M38Event.Disarmed]: 'm38c.event.disarmed',
  [M38Event.Captured]: 'm38c.event.captured',
  [M38Event.Delivered]: 'm38c.event.delivered',
  [M38Event.Left]: 'm38c.event.left',
};

/**
 * M38c: *The Road Between* on screen. The traveller groups (walking with the truck, sheltering
 * from a standing hostile, stumbling after a shove); the racket's marked warnings (the shove's
 * arrow and the whistle call's mark over the actor, with the tell written out, lesson AA5); the
 * record panel (truck, crates, travellers, conduct); event call-outs. Reads the simulation only.
 */
export class M38View {
  private g!: Phaser.GameObjects.Graphics;
  private card!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private hud!: TextPool;
  private readonly sprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** The whistle calls already sounded (actor ids) and the last log frame heard. */
  private readonly calls = new Set<number>();
  private lastLog = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.25);
    // Guo 2026-12-27: the record panel on a dark card, readable over the bright backdrops.
    this.card = this.scene.add.graphics().setDepth(29.5).setScrollFactor(0);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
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
    sp.setScale((meta.scale ?? 1) * size);
    sp.setFlipX(flip);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(m: M38Snapshot, bodies: readonly Fighter[], frame: number, width: number): void {
    this.g.clear();
    this.words.begin();
    this.hud.begin();
    const used = new Set<number>();
    const s = m.state;
    // --- the traveller groups ------------------------------------------------------------
    s.travellers.forEach((tr, i) => {
      if (!tr) return;
      const art = GROUP_ART[i]!;
      const x = px(tr.x);
      const z = px(tr.z);
      const flip = tr.facing < 0;
      const id = 10 + i;
      const walking =
        tr.mode === TravMode.Walk && frame - tr.since > 2 && !this.standing(i, tr, frame);
      const ok = walking
        ? this.place(id, art.walk, Math.floor(frame / 7) % 6, x, z, flip)
        : this.place(
            id,
            'npc.rb-travellers.sheet',
            tr.mode === TravMode.Shelter || tr.mode === TravMode.Stumble ? art.startled : art.calm,
            x,
            z,
            flip,
          );
      if (ok) used.add(id);
      else {
        this.g.fillStyle(0xc9b38f, 1);
        this.g.fillRect(x - 24, z - 250, 48, 250);
      }
      const name = t(`rb.group.${RB_TRAVELLERS[i]!.slice(6)}` as TextId);
      const mode = tr.mode === TravMode.Walk ? '' : ` · ${t(`m38c.mode.${tr.mode}` as TextId)}`;
      this.words.put(
        x,
        z - 300,
        `${name}${mode}`,
        14,
        tr.mode === TravMode.Walk ? '#e8dcc0' : '#ffd27a',
      );
    });
    // --- the racket's marked warnings ----------------------------------------------------
    for (const f of bodies) {
      const j = m.jobs.get(f.id);
      if (!j) continue;
      const x = px(f.x);
      const z = px(f.z);
      // VFX-RB-SHEET 0 the amber work arc (the shove), 2 the whistle warning, at half size
      // above the name.
      const cell = j.kind === RacketJob.Call ? 2 : 0;
      const id = 1000 + f.id;
      if (this.place(id, 'vfx.rb.sheet', cell, x, z - 380, false, 0.5)) used.add(id);
      const key = j.kind === RacketJob.Call ? 'm38c.warn.call' : 'm38c.warn.shove';
      const pct = j.working ? ` ${Math.round(j.share * 100)}%` : '';
      const blink = Math.floor(frame / 8) % 2 === 0;
      this.words.put(x, z - 400, `${t(key as TextId)}${pct}`, 16, blink ? '#ff9a7a' : '#ffd27a');
    }
    // --- sounds (whistle call, crates, truck, custody) -----------------------------------
    if (s.log.frame < this.lastLog) this.lastLog = -1;
    for (const [id, cat] of m38Sounds(m, this.calls, this.lastLog)) audio.sfx(id, cat);
    this.lastLog = s.log.frame;
    // --- event call-outs -----------------------------------------------------------------
    const ev = EVENT_WORDS[s.log.kind];
    if (ev && frame - s.log.frame < CALLOUT)
      this.hud.put(Math.round(width / 2), 210, t(ev as TextId), 22, '#ffe7a3');
    // --- M38d (lesson AP5): at the closed exit, say what still holds it --------------------
    if (m.exitShut !== 0)
      for (const h of m.heroes)
        if (px(h.x) > m.exitX - 520)
          this.words.put(
            Math.min(px(h.x), m.exitX - 420),
            px(h.z) - 470,
            t(`m38d.exit.${m.exitShut}` as TextId),
            20,
            '#ffb347',
          );
    this.panel(m, width);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  /** A walking group that has caught up stands (no walk on the spot). */
  /**
   * Guo (M38d): a group stands only when it has not moved for STILL simulation frames. The
   * view draws more often than the simulation steps (a 120 or 144 Hz screen draws two or three
   * times per frame) and the group keeps its place on a frame between two steps, so comparing
   * with the last draw switched between the walk sheet and the standing cell and froze the legs.
   * Keyed by the group's index: the snapshot hands a new object each frame.
   */
  private standing(i: number, tr: { x: number; z: number }, frame: number): boolean {
    const prev = this.last.get(i);
    if (!prev || prev.x !== tr.x || prev.z !== tr.z) {
      this.last.set(i, { x: tr.x, z: tr.z, frame });
      return !prev;
    }
    return frame - prev.frame > STILL;
  }
  private readonly last = new Map<number, { x: number; z: number; frame: number }>();

  /** The record panel (upper right): the truck, the crates, the travellers, conduct. */
  private panel(m: M38Snapshot, width: number): void {
    const r = m.state.record;
    const x = width - 24;
    let y = 150;
    const top = y;
    let wide = 0;
    const line = (text: string, color = '#ffffff', size = 18) => {
      this.hud.put(x, y, text, size, color, 1);
      wide = Math.max(wide, [...text].reduce((n, c) => n + (c > '\u2e80' ? 1 : 0.52), 0) * size);
      y += size + 8;
    };
    line(t('m38c.hud.title'), '#ffe7a3', 20);
    line(`${t('m38c.hud.truck')}: ${t(`rb.truck.${r.truck}` as TextId)}`);
    if (m.caravan) {
      line(t('m38c.hud.crates'), '#cfe0ff');
      r.crates.forEach((c, i) => {
        const name = t(`rb.crate.${RB_CRATES[i]!.slice(6)}` as TextId);
        const cond = c.condition > 0 ? ` · ${t('rb.crate.state.scuffed')}` : '';
        line(
          `${name}: ${t(`m38c.crate-state.${c.state}` as TextId)}${cond}`,
          c.state === RbCrateState.Lost ? '#ffb3a3' : c.condition > 0 ? '#ffd27a' : '#d8d8d8',
          16,
        );
      });
    }
    const present = m.state.travellers.map((g, i) => (g ? i : -1)).filter((i) => i >= 0);
    if (present.length > 0) {
      line(t('m38c.hud.travellers'), '#cfe0ff');
      for (const i of present) {
        const g = r.travellers[i]!;
        const st = g.left ? 'left' : g.stumbled ? 'stumbled' : 'with';
        line(
          `${t(`rb.group.${RB_TRAVELLERS[i]!.slice(6)}` as TextId)}: ${t(`rb.group.state.${st}` as TextId)}`,
          st === 'with' ? '#d8d8d8' : '#ffd27a',
          16,
        );
      }
    }
    line(t('m38c.hud.conduct'), '#cfe0ff');
    line(
      `${t('m38c.hud.custody')}: ${r.custody} · ${t('m38c.hud.fled')}: ${r.fled}`,
      '#d8d8d8',
      16,
    );
    if (r.disarm !== RbDisarm.None || r.captured)
      line(
        `${t(`m38c.disarm.${r.disarm}` as TextId)}${r.captured ? ` · ${t('m38c.hud.captured')}` : ''}`,
        '#d8d8d8',
        16,
      );
    if (r.delivered) line(t('m38c.hud.delivered'), '#a8f0b0', 16);
    this.card.clear();
    this.card.fillStyle(0x0b0d12, 0.6);
    this.card.fillRoundedRect(x - wide - 16, top - 18, wide + 28, y - top + 14, 8);
  }
}
