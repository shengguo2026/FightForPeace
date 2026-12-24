import * as Phaser from 'phaser';
import {
  CartState,
  GroupState,
  CraneState,
  LiftPhase,
  RingJob,
  CarryPhase,
  Evidence,
  HoldKind,
  ItemCondition,
  M37Event,
  type M37Poses,
  type M37State,
  MarkChoice,
  type Fighter,
  SurveyHold,
  type SurveyRoomDef,
  type TrayEntry,
  VANISHING_SURVEY,
  VS_HOLDS,
  VsCustody,
  VsMark,
  decoyDesign,
  fxToPixels,
  hauls,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import { TextPool } from './pursuitView';

const px = fxToPixels;
/** How long an event call-out stays (frames). */
const CALLOUT = 120;
/**
 * The five case sheets (import_vanishingsurvey.py --m37b, CASE_CELLS), six cells each: a case
 * cell number c is cell c % 6 of sheet c / 6 (0 intact and the tag, 6 scuffed, 12 damaged and
 * the Bay, 18 and 24 the decoy designs).
 */
const CASES = [
  'prop.vs-cases',
  'prop.vs-wear-a',
  'prop.vs-wear-b',
  'prop.vs-decoys-a',
  'prop.vs-decoys-b',
] as const;
const TAG_CELL = 5;
/**
 * Where the Decoy Carrier's sheets draw the case (x0, y0, x1, y1 in the 384 px cell), measured
 * from the art: the case on the floor is drawn over it at that place, so she lifts and carries
 * the very case that lay there (Guo 2026-12-23). Cells without a case are missing.
 */
type Box = readonly [number, number, number, number];
const CARRY_BOX: Record<string, readonly (Box | null)[]> = {
  'enemy.decoycarrier.sheet.carry': [
    [180, 280, 264, 351],
    [171, 177, 251, 243],
    [165, 133, 245, 200],
    null,
    [254, 108, 331, 172],
    [72, 150, 311, 195],
  ],
  'enemy.decoycarrier.sheet.carry-walk': [
    [183, 149, 257, 214],
    [181, 158, 257, 222],
    [184, 147, 259, 208],
    [184, 149, 257, 214],
    [184, 159, 259, 223],
    [187, 146, 259, 208],
  ],
  'enemy.decoycarrier.sheet.long-walk': [
    [72, 164, 311, 206],
    [72, 166, 312, 207],
    [72, 160, 312, 201],
    [72, 163, 312, 205],
    [72, 166, 312, 207],
    [72, 160, 312, 201],
  ],
};
const BAY_CELL = 16;
/** PROP-VS-DEPOT: the storage shelf with the ribbed blue produce crate. */
const DEPOT_CRATE = 3;

/** What the renderer reads of a survey room each frame. */
export interface M37Snapshot {
  state: M37State;
  survey: SurveyRoomDef;
  tray: readonly TrayEntry[];
  /** Each standing hero: the hold it would start here (HoldKind, 0 none) and the case in reach. */
  heroes: readonly { id: number; slot: number; x: number; z: number; hint: number; near: number }[];
  /** The sprite picker's view: holds and carrier jobs. */
  poses: M37Poses | null;
  /** M37c: the crane's previewed next position (index into its positions). */
  cranePreview: number;
  /** M37d: why the Survey holds the exit (SurveyExitShut; 0 open or not walking). */
  exitShut: number;
  /** The room's right edge (px), where the exit is. */
  exitX: number;
}

const EVENT_WORDS: Partial<Record<number, string>> = {
  [M37Event.Inspected]: 'm37b.event.inspected',
  [M37Event.InspectPaused]: 'm37b.event.paused',
  [M37Event.MarkCorrect]: 'm37b.event.correct',
  [M37Event.MarkWrong]: 'm37b.event.wrong',
  [M37Event.MarkTaken]: 'm37b.event.taken',
  [M37Event.Tagged]: 'm37b.event.tagged',
  [M37Event.Handoff]: 'm37b.event.handoff',
  [M37Event.PickupStart]: 'm37b.event.pickup',
  [M37Event.PickedUp]: 'm37b.event.picked',
  [M37Event.Dropped]: 'm37b.event.dropped',
  [M37Event.Rough]: 'm37b.event.rough',
  [M37Event.Advanced]: 'm37b.event.advanced',
  [M37Event.Relocated]: 'm37b.event.relocated',
  [M37Event.DecoyLeft]: 'm37b.event.decoy-left',
  [M37Event.NotACase]: 'm37b.event.not-a-case',
  [M37Event.Busy]: 'm37b.event.busy',
  [M37Event.DragWarn]: 'm37c.event.drag-warn',
  [M37Event.Dragged]: 'm37c.event.dragged',
  [M37Event.LeverWarn]: 'm37c.event.lever-warn',
  [M37Event.ShutterClosed]: 'm37c.event.shutter-closed',
  [M37Event.ShutterOpened]: 'm37c.event.shutter-opened',
  [M37Event.HarnessWarn]: 'm37c.event.harness-warn',
  [M37Event.Harnessed]: 'm37c.event.harnessed',
  [M37Event.SleeveWarn]: 'm37c.event.sleeve-warn',
  [M37Event.Sleeved]: 'm37c.event.sleeved',
  [M37Event.Unsleeved]: 'm37c.event.unsleeved',
  [M37Event.IntimidateWarn]: 'm37c.event.intimidate-warn',
  [M37Event.Disrupted]: 'm37c.event.disrupted',
  [M37Event.Evacuating]: 'm37c.event.evacuating',
  [M37Event.GroupCleared]: 'm37c.event.group-cleared',
  [M37Event.CartLoading]: 'm37c.event.cart-loading',
  [M37Event.CartWarn]: 'm37c.event.cart-warn',
  [M37Event.CartMoving]: 'm37c.event.cart-moving',
  [M37Event.CartLock]: 'm37c.event.cart-lock',
  [M37Event.CraneSwing]: 'm37c.event.crane-swing',
  [M37Event.CraneWarn]: 'm37c.event.crane-warn',
  [M37Event.CraneDrop]: 'm37c.event.crane-drop',
  [M37Event.Property]: 'm37c.event.property',
  [M37Event.RingStopped]: 'm37c.event.ring-stopped',
  [M37Event.TabletCradle]: 'm37c.event.tablet-cradle',
  [M37Event.LiftWarn]: 'm37c.event.lift-warn',
  [M37Event.LiftStep]: 'm37c.event.lift-step',
  [M37Event.LiftStagger]: 'm37c.event.lift-stagger',
  [M37Event.LiftBrake]: 'm37c.event.lift-brake',
  [M37Event.Captured]: 'm37c.event.captured',
  // M37d: a case carried on to the next room, into the Station, into the lift cage.
  [M37Event.Onward]: 'm37d.event.onward',
  [M37Event.StationTransfer]: 'm37d.event.station',
  [M37Event.LiftCaged]: 'm37d.event.caged',
};

/** M37c: the warned ring job words (RingJob) over its actor. */
const RING_WORDS: Record<number, string> = {
  [RingJob.Drag]: 'm37c.ring.drag',
  [RingJob.Shutter]: 'm37c.ring.shutter',
  [RingJob.Harness]: 'm37c.ring.harness',
  [RingJob.Sleeve]: 'm37c.ring.sleeve',
  [RingJob.Intimidate]: 'm37c.ring.intimidate',
};
/** M37c: the market people's sheets in VS_PEOPLE order (the stall and alarm cells too). */
const PEOPLE = ['vendor', 'tinker', 'customer', 'stall', 'porter', 'traveller'] as const;
/** M37c VFX cells (vfx.vs.sheet): chevrons on the cable, the landing ring, the cage outline. */
const VFX_CHEVRONS = 3;
const VFX_LANDING = 4;
const VFX_CAGE = 5;

const ITEM_WORD = [
  'vs.item.sensor-a',
  'vs.item.sensor-b',
  'vs.item.sensor-c',
  'vs.item.hazard-archive',
  'vs.item.survey-tablet',
];
const CUSTODY_WORD = [
  'vs.custody.hostile',
  'vs.custody.carried',
  'vs.custody.dropped',
  'vs.custody.tagged',
  'vs.custody.council',
];
const CONDITION_WORD = ['vs.condition.intact', 'vs.condition.scuffed', 'vs.condition.damaged'];

/** The case sheet cell of a genuine item by its condition (row 0 intact, 1 scuffed, 2 damaged). */
function itemCell(index: number, condition: number): number {
  if (index === 4) return 4; // The Tablet case has no wear pictures (it is never carried).
  if (condition === ItemCondition.Scuffed) return 6 + index;
  if (condition === ItemCondition.Damaged) return 12 + index;
  return index;
}

/** The case sheet cell of a decoy: its design, in manifest order, from row 3. */
function decoyCell(decoy: number): number {
  const d = decoyDesign(decoy);
  const i = d ? VANISHING_SURVEY.designs.indexOf(d) : 0;
  return 18 + Math.max(0, i);
}

/** The words (and a shape, never colour alone) for an evidence state and mark. */
export function stateWords(e: TrayEntry): { text: string; shape: string } {
  if (e.evidence === Evidence.Unknown) return { text: t('vs.state.unknown'), shape: '?' };
  if (e.evidence === Evidence.Inspected) return { text: t('vs.state.inspected'), shape: '◇' };
  const genuine = e.genuine === true;
  return {
    text: t(genuine ? 'vs.state.verified-genuine' : 'vs.state.verified-decoy'),
    shape: genuine ? '●' : '✕',
  };
}

/**
 * M37b: *The Vanishing Survey* evidence and custody on screen (plan decisions 4–8). Every
 * candidate case where it lies (its condition picture; a decoy its own design, never told
 * apart before its mark), its evidence state in words and a shape over it, the tag on a tagged
 * case, the Terminal Recovery Bay, the unrelated containers; each hero's hold progress, the
 * Mark choice (genuine left, decoy right) and the Lab prompts; the Decoy Carrier's pickup and
 * Rough Transfer warnings with their progress and a marker over a carried case (Unknown until
 * verified, then the item's name); the Evidence Tray panel (the case in reach, else the last
 * worked, with its six fields in words against the reference, each marked matches or
 * differs). Reads the simulation only.
 */
export class M37View {
  private g!: Phaser.GameObjects.Graphics;
  private panel!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private hud!: TextPool;
  private readonly sprites = new Map<number, Phaser.GameObjects.Sprite>();
  /** The case the Tray shows when no hero stands at one (the last one in reach). */
  private shown = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
    private readonly loaded: (sheet: string) => boolean,
    private readonly depthAt: (z: number) => number,
    /** A fighter's drawn sprite (the carrier's pose, to put the carried case in its hands). */
    private readonly bodySprite: (id: number) => Phaser.GameObjects.Sprite | undefined,
  ) {}

  create(): void {
    this.g = this.scene.add.graphics().setDepth(1.26);
    // The Tray panel is on the screen like its words (Guo 2026-12-23: the words ran past it).
    this.panel = this.scene.add.graphics().setScrollFactor(0).setDepth(29.9);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 30);
  }

  hide(): void {
    this.g.clear();
    this.panel.clear();
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
    for (const sp of this.sprites.values()) sp.setVisible(false);
    this.shown = -1;
  }

  private place(id: number, at: number, x: number, z: number, k = 1): boolean {
    const sheet = CASES[Math.floor(at / 6)]!;
    const cell = at % 6;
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
    sp.setScale((meta.scale ?? 1) * k);
    sp.setPosition(x, z);
    sp.setDepth(this.depthAt(z));
    return true;
  }

  draw(m: M37Snapshot | null, bodies: readonly Fighter[], frame: number, width: number): void {
    this.g.clear();
    this.panel.clear();
    this.words.begin();
    this.hud.begin();
    const used = new Set<number>();
    if (m) this.room(m, bodies, frame, width, used);
    for (const [id, sp] of this.sprites) if (!used.has(id)) sp.setVisible(false);
    this.words.end();
    this.hud.end();
  }

  private room(
    m: M37Snapshot,
    bodies: readonly Fighter[],
    frame: number,
    width: number,
    used: Set<number>,
  ): void {
    const s = m.state;
    const g = this.g;
    const label = (x: number, y: number, key: string, color: string, size = 16) =>
      this.words.put(x, y, t(key as TextId), size, color);
    // --- the Bay and the unrelated containers -------------------------------------------------
    if (m.survey.bay) {
      const x = m.survey.bay.x;
      const z = m.survey.bay.z;
      if (this.place(900, BAY_CELL, x, z - 2, 1)) used.add(900);
      label(x, z - 230, 'm37b.bay', '#bfe8c4', 15);
    }
    m.survey.containers.forEach((k, i) => {
      const near = m.heroes.some(
        (h) => Math.abs(px(h.x) - k.x) < 140 && Math.abs(px(h.z) - k.z) < 60 && h.near < 0,
      );
      // M37d (Guo): the crate is the blue produce crate on its shelf (PROP-VS-DEPOT cell 3);
      // a box only while the sheet loads, or for the Lab's tin.
      const art = k.kind === 'crate' && this.prop(3900 + i, 'prop.vs-depot', DEPOT_CRATE, k.x, k.z);
      if (art) used.add(3900 + i);
      else {
        g.fillStyle(k.kind === 'crate' ? 0x3a6fb0 : 0x9a9a9a, 1);
        g.fillRoundedRect(k.x - 40, k.z - 56, 80, 56, 6);
        g.lineStyle(2, 0x222222, 1);
        g.strokeRoundedRect(k.x - 40, k.z - 56, 80, 56, 6);
      }
      if (near) label(k.x, k.z - (art ? 200 : 80), 'm37b.container', '#dddddd', 14);
    });
    // --- the cases ---------------------------------------------------------------------------
    // A case being lifted, carried or shoved is drawn in the carrier's hands, over the case
    // her sheet draws, so it is the same case as on the floor (Guo 2026-12-23).
    const inHands = new Set<number>();
    for (const j of s.jobs) {
      const c = s.cases[j.target];
      const e = m.tray[j.target];
      if (!c || !e || c.gone) continue;
      if (j.phase !== CarryPhase.Pickup && c.carrier === 0) continue;
      const id = 3000 + j.target;
      if (this.inHands(id, this.caseCell(m, c, e), j.actor)) {
        used.add(id);
        inHands.add(j.target);
      }
    }
    s.cases.forEach((c, i) => {
      // A case the Case Rigger hauls slides on the floor at his rope's end.
      const hauler = c.carrier !== 0 ? bodies.find((b) => b.id === c.carrier) : undefined;
      const hauled = !!hauler && hauls(hauler);
      if (c.gone || (c.carrier !== 0 && !hauled) || inHands.has(i)) return;
      if (hauler && hauled) {
        g.lineStyle(3, 0x8a7a5a, 1);
        g.lineBetween(px(hauler.x) - hauler.facing * 40, px(hauler.z) - 150, px(c.x), px(c.z) - 40);
      }
      const e = m.tray[i];
      if (!e) return;
      const x = px(c.x);
      const z = px(c.z);
      const cell = this.caseCell(m, c, e);
      g.fillStyle(0x000000, 0.28);
      g.fillEllipse(x, z, 110, 18);
      if (this.place(1000 + i, cell, x, z)) used.add(1000 + i);
      else {
        g.fillStyle(0x3d5a5a, 1);
        g.fillRect(x - 46, z - 60, 92, 60);
      }
      const tagged = !c.decoy && !c.reference && this.custodyOf(m, c.index) === VsCustody.Tagged;
      if (tagged && this.place(2000 + i, TAG_CELL, x + 34, z - 4, 0.8)) used.add(2000 + i);
      // The evidence state over the case: words and a shape (review 28 check 5).
      const st = stateWords(e);
      const color =
        e.evidence === Evidence.Unknown
          ? '#e6e6e6'
          : e.evidence === Evidence.Inspected
            ? '#ffe7a3'
            : e.genuine
              ? '#a8f0b0'
              : '#ffb0a0';
      this.words.put(x, z - 120, `${st.shape} ${st.text}`, 18, color);
      if (c.reference) label(x, z - 142, 'm37b.reference', '#cfe0ff', 13);
      if (tagged) label(x, z - 142, 'vs.custody.tagged', '#a8f0b0', 13);
      // Inspection progress kept on the floor (a paused inspection).
      if (c.inspect > 0 && e.evidence === Evidence.Unknown)
        this.bar(x, z - 100, c.inspect / VS_HOLDS.inspect, 0xffe7a3);
    });
    this.machinery(m, bodies, frame, used);
    // --- the carriers -------------------------------------------------------------------------
    for (const j of s.jobs) {
      const f = bodies.find((b) => b.id === j.actor);
      const c = s.cases[j.target];
      if (!f || !c) continue;
      const x = px(f.x);
      const z = px(f.z);
      if (j.phase === CarryPhase.Pickup) {
        label(x, z - 360, 'm37b.carrier.pickup', '#ffb347', 16);
        this.bar(x, z - 340, j.progress / Math.max(1, m.survey.pickup), 0xffb347);
      } else if (j.phase === CarryPhase.Rough) {
        const ex = m.survey.exits[c.exit];
        const flash = Math.floor(frame / 8) % 2 === 0;
        label(x, z - 360, 'm37b.carrier.rough', flash ? '#ff6a4d' : '#ffd0c0', 18);
        this.bar(x, z - 340, j.progress / Math.max(1, ex?.rough ?? 1), 0xff6a4d);
      }
      if (c.carrier !== 0) {
        // The carried case is in the carrier's arms (the CARRY sheets); its marker says what
        // it is once verified, else Unknown.
        const e = m.tray[j.target];
        const verified = e?.evidence === Evidence.Verified;
        const name = !verified
          ? t('m37b.carried.unknown')
          : c.decoy
            ? t('vs.item.decoy')
            : t((ITEM_WORD[c.index] ?? 'vs.item.decoy') as TextId);
        this.words.put(x, z - 330, `▼ ${name}`, 18, verified ? '#a8f0b0' : '#e6e6e6');
        if (j.phase === CarryPhase.Carry) label(x, z - 352, 'm37b.carrier.carry', '#ffb347', 14);
      }
    }
    // --- the heroes: holds, the Mark choice and the Lab prompts --------------------------------
    for (const h of m.heroes) {
      const hold = s.hold[h.slot];
      const x = px(h.x);
      const z = px(h.z);
      if (hold && hold.kind !== SurveyHold.None) {
        const c = s.cases[hold.target];
        if (hold.kind === SurveyHold.Inspect && c)
          this.bar(x, z - 330, c.inspect / VS_HOLDS.inspect, 0xffe7a3);
        if (hold.kind === SurveyHold.Tag && c) this.bar(x, z - 330, c.tag / VS_HOLDS.tag, 0xa8f0b0);
        if (hold.kind === SurveyHold.Mark)
          this.bar(x, z - 330, hold.progress / VS_HOLDS.mark, 0xcfe0ff);
        if (hold.kind === SurveyHold.Choose) this.choice(x, z - 380, hold.choice);
        const share = m.poses?.holds.get(h.id)?.share ?? 0;
        if (hold.kind === SurveyHold.Unsleeve) this.bar(x, z - 330, share, 0xcfe0ff);
        if (hold.kind === SurveyHold.Lever || hold.kind === SurveyHold.Crane)
          this.bar(x, z - 330, share, 0xffb347);
        continue;
      }
      if (h.hint !== HoldKind.None) label(x, z - 340, `m37b.hint.${h.hint}`, '#ffe7a3', 17);
    }
    // --- M37d (Guo): at the closed exit, say what still holds it ---------------------------------
    if (m.exitShut !== 0)
      for (const h of m.heroes)
        if (px(h.x) > m.exitX - 520)
          this.words.put(
            Math.min(px(h.x), m.exitX - 420),
            px(h.z) - 470,
            t(`m37d.exit.${m.exitShut}` as TextId),
            20,
            '#ffb347',
          );
    // --- event call-out -----------------------------------------------------------------------
    const ev = EVENT_WORDS[s.log.kind];
    if (ev && frame - s.log.frame < CALLOUT) {
      const near = bodies.find((b) => b.id === s.log.b) ?? null;
      const c = s.cases[s.log.a];
      const x = near ? px(near.x) : c ? px(c.x) : width / 2;
      const y = near ? px(near.z) - 420 : c ? px(c.z) - 200 : 400;
      this.words.put(x, y, t(ev as TextId), 22, '#ffb347');
    }
    this.tray(m, width);
  }

  /** Draws cell `cell` of any sheet at a floor point (px), the foot on it. */
  private prop(
    id: number,
    sheet: string,
    cell: number,
    x: number,
    z: number,
    k = 1,
    flip = false,
    depth?: number,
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
    sp.setScale((meta.scale ?? 1) * k);
    sp.setFlipX(flip);
    sp.setAlpha(1);
    sp.setPosition(x, z);
    sp.setDepth(depth ?? this.depthAt(z));
    return true;
  }

  /** Last drawn x and facing of each story actor (they have no body to face with). */
  private readonly lastX = new Map<number, { x: number; left: boolean }>();

  /** True when the actor drawn as `id` now walks (or last walked) to the left. */
  private facesLeft(id: number, x: number): boolean {
    const was = this.lastX.get(id);
    const left = was ? (x < was.x ? true : x > was.x ? false : was.left) : false;
    this.lastX.set(id, { x, left });
    return left;
  }

  /** The number of cells of a sheet (a walk cycle), 0 when not loaded. */
  private cells(sheet: string): number {
    return this.loaded(sheet) ? (this.assets.sheet(sheet)?.sheet?.cells.length ?? 0) : 0;
  }

  /**
   * M37c: the room's machinery and people: shutters and their levers, the cable car and its
   * departure warning, the jib crane with the previewed and the warned landing ring, the market
   * groups and Pan Yue, Ivo's cradle and the lift, and each warned ring job over its actor (words,
   * a progress bar and a shape, never colour alone).
   */
  private machinery(
    m: M37Snapshot,
    bodies: readonly Fighter[],
    frame: number,
    used: Set<number>,
  ): void {
    const s = m.state;
    const v = m.survey;
    const g = this.g;
    const label = (x: number, y: number, key: string, color: string, size = 16) =>
      this.words.put(x, y, t(key as TextId), size, color);
    const flash = Math.floor(frame / 8) % 2 === 0;
    // --- shutters ----------------------------------------------------------------------------
    (v.shutters ?? []).forEach((d, i) => {
      const closed = s.shutters[i] ?? d.closed;
      const top = d.z - d.h;
      g.lineStyle(3, 0x2a2a2a, 1);
      g.strokeRect(d.x - d.hw, top, d.hw * 2, d.h);
      if (closed) {
        g.fillStyle(0x7d8388, 0.95);
        g.fillRect(d.x - d.hw, top, d.hw * 2, d.h);
        g.lineStyle(2, 0x50565a, 1);
        for (let y = top + 14; y < d.z; y += 16) g.lineBetween(d.x - d.hw, y, d.x + d.hw, y);
      } else {
        g.fillStyle(0x7d8388, 1);
        g.fillRect(d.x - d.hw, top, d.hw * 2, 18);
      }
      g.fillStyle(0xffb347, 1);
      g.fillRect(d.lever.x - 6, d.lever.z - 70, 12, 70);
      g.fillCircle(d.lever.x, d.lever.z - 74, 10);
      label(d.x, top - 24, closed ? 'm37c.shutter.closed' : 'm37c.shutter.open', '#dddddd', 14);
    });
    // --- the cable car -----------------------------------------------------------------------
    if (v.cart && s.cart) {
      const c = v.cart;
      g.lineStyle(4, 0x303030, 1);
      g.lineBetween(c.platform.x - 200, c.platform.z - 330, c.to.x + 200, c.to.z - 330);
      const x = px(s.cart.x);
      const z = px(s.cart.z);
      const cell =
        s.cart.state === CartState.Loading
          ? 1
          : s.cart.state === CartState.DepartureWarning
            ? 2
            : 0;
      if (this.prop(4000, 'vehicle.vs-cart.states', cell, x, z)) used.add(4000);
      else {
        g.fillStyle(0x5a6b3a, 1);
        g.fillRect(x - c.hw, z - 90, c.hw * 2, 90);
      }
      // The front panel over anyone riding (cell 3).
      if (this.prop(4001, 'vehicle.vs-cart.states', 3, x, z, 1, false, this.depthAt(z + 40)))
        used.add(4001);
      const warn = s.cart.state === CartState.DepartureWarning;
      if (warn) {
        for (let i = 0; i < 3; i++) {
          const cx = x + 160 + i * 120;
          if (this.prop(4010 + i, 'vfx.vs.sheet', VFX_CHEVRONS, cx, z - 300, 0.5))
            used.add(4010 + i);
        }
        label(x, z - 380, 'm37c.cart.warn', flash ? '#ff6a4d' : '#ffd0c0', 18);
        this.bar(x, z - 360, s.cart.timer / 150, 0xff6a4d);
      } else if (s.cart.state === CartState.Loading) {
        label(x, z - 380, 'm37c.cart.loading', '#ffb347', 16);
      } else if (s.cart.state === CartState.Moving) {
        label(x, z - 380, 'm37c.cart.moving', '#ffb347', 16);
      } else if (s.cart.state === CartState.DestinationLock) {
        label(x, z - 380, 'm37c.cart.lock', '#ffb347', 16);
      }
    }
    // --- the jib crane -----------------------------------------------------------------------
    if (v.crane && s.crane) {
      const c = v.crane;
      const r = s.crane;
      const cell =
        r.cargo <= 0 ? 3 : r.state === CraneState.Warn ? 2 : r.state === CraneState.Swing ? 1 : 0;
      if (this.prop(4100, 'vehicle.vs-crane', cell, c.control.x + 120, c.control.z - 20))
        used.add(4100);
      g.fillStyle(0xffb347, 1);
      g.fillRoundedRect(c.control.x - 18, c.control.z - 90, 36, 50, 6);
      label(c.control.x, c.control.z - 110, 'm37c.crane.control', '#ffe7a3', 14);
      const ring = (at: number, id: number, alpha: number) => {
        const p = c.positions[at];
        if (!p) return;
        if (this.prop(id, 'vfx.vs.sheet', VFX_LANDING, p.x, p.z + 20, 0.7, false, 1.25)) {
          this.sprites.get(id)?.setAlpha(alpha);
          used.add(id);
        } else {
          g.lineStyle(3, 0xffb347, alpha);
          g.strokeEllipse(p.x, p.z, c.radius * 2, c.radius * 0.6);
        }
      };
      if (r.state === CraneState.Warn) {
        ring(r.next, 4101, flash ? 1 : 0.6);
        const p = c.positions[r.next];
        if (p) label(p.x, p.z - 80, 'm37c.crane.warn', flash ? '#ff6a4d' : '#ffd0c0', 18);
      } else if (r.state === CraneState.Rest && r.cargo > 0) {
        const near = m.heroes.some((h) => h.hint === HoldKind.Operate);
        if (near) ring(m.cranePreview, 4101, 0.45);
      }
      label(c.control.x, c.control.z - 130, 'm37c.crane.cargo', '#cccccc', 13);
      this.words.put(c.control.x + 60, c.control.z - 130, `${r.cargo}`, 13, '#cccccc');
    }
    // --- the market and Pan Yue --------------------------------------------------------------
    if (v.market) {
      s.people.forEach((p, i) => {
        const group = v.market!.groups[p.group];
        if (!group) return;
        const who = PEOPLE[p.who] ?? 'vendor';
        const x = px(p.x);
        const z = px(p.z);
        const id = 4200 + i;
        const still = (s.pause[p.group] ?? 0) > frame;
        const leaving = s.record.groups[group.group]?.state === GroupState.Evacuating;
        const walk = `npc.vs-market.${who}-walk`;
        const n = this.cells(walk);
        const sheet = still ? 'npc.vs-market.alarm' : 'npc.vs-market.stalls';
        // The sheets face right: a person walking left is mirrored (Guo 2026-12-24).
        const flip = this.facesLeft(id, x);
        const ok =
          leaving && !still && n
            ? this.prop(id, walk, Math.floor(frame / 9) % n, x, z, 1, flip)
            : this.prop(id, sheet, p.who, x, z, 1, flip);
        if (ok) used.add(id);
      });
      if (s.pan) {
        const x = px(s.pan.x);
        const z = px(s.pan.z);
        const sheet =
          s.pan.task === 2
            ? 'npc.vs-pan.carry-walk'
            : s.pan.task === 1
              ? 'npc.vs-pan.walk'
              : 'npc.vs-pan.guide';
        const n = this.cells(sheet);
        const cell =
          sheet === 'npc.vs-pan.guide'
            ? Math.floor(frame / 60) % 3
            : n
              ? Math.floor(frame / 9) % n
              : 0;
        if (this.prop(4300, sheet, cell, x, z, 1, this.facesLeft(4300, x))) used.add(4300);
        label(x, z - 330, 'm37c.pan', '#bfe8c4', 15);
      }
    }
    // --- Ivo's cradle and the lift -----------------------------------------------------------
    if (v.cradle) {
      const c = v.cradle;
      g.fillStyle(0x2d3b44, 1);
      g.fillRoundedRect(c.x - 60, c.z - 40, 120, 40, 6);
      g.lineStyle(2, 0xbfe8c4, 1);
      g.strokeRoundedRect(c.x - 60, c.z - 40, 120, 40, 6);
      label(c.x, c.z - 160, s.ivo?.cradle ? 'm37c.cradle.held' : 'm37c.cradle', '#bfe8c4', 14);
    }
    if (v.lift && s.ivo) {
      const l = v.lift;
      const ivo = s.ivo;
      const braked = ivo.lift === LiftPhase.Brake || (ivo.lift === LiftPhase.Done && ivo.step >= 3);
      const cell = braked ? 3 : ivo.step >= 2 ? 2 : ivo.step >= 1 ? 1 : 0;
      if (this.prop(4400, 'vehicle.vs-lift', cell, l.cage.x, l.cage.z)) used.add(4400);
      g.fillStyle(0x8a8f94, 1);
      g.fillRect(l.gate.x - 6, l.gate.z - 80, 12, 80);
      if (ivo.lift === LiftPhase.Walk || ivo.lift === LiftPhase.Step) {
        if (this.prop(4401, 'vfx.vs.sheet', VFX_CAGE, l.cage.x, l.cage.z, 0.9, false, 1.25)) {
          this.sprites.get(4401)?.setAlpha(flash ? 1 : 0.6);
          used.add(4401);
        }
        label(l.cage.x, l.cage.z - 420, 'm37c.lift.warn', flash ? '#ff6a4d' : '#ffd0c0', 18);
        if (ivo.lift === LiftPhase.Step)
          this.bar(
            l.cage.x,
            l.cage.z - 400,
            (ivo.step + Math.min(1, ivo.timer / 60)) / 3,
            0xff6a4d,
          );
      } else if (braked) {
        label(l.cage.x, l.cage.z - 420, 'm37c.lift.brake', '#bfe8c4', 16);
      }
    }
    // --- the warned ring jobs ----------------------------------------------------------------
    for (const j of s.ring) {
      if (j.phase !== 1) continue;
      const f = bodies.find((b) => b.id === j.actor);
      const key = RING_WORDS[j.kind];
      if (!f || !key) continue;
      const x = px(f.x);
      const z = px(f.z);
      label(x, z - 380, key, flash ? '#ff6a4d' : '#ffd0c0', 17);
      const need = m.poses?.ring?.get(j.actor)?.share ?? 0;
      this.bar(x, z - 360, need, 0xff6a4d);
    }
  }

  /** The case sheet cell of a case: its decoy design, or its item in its condition. */
  private caseCell(m: M37Snapshot, c: M37State['cases'][number], e: TrayEntry): number {
    const cond = c.decoy || c.reference ? 0 : (e.condition ?? this.conditionOf(m, c.index));
    return c.decoy ? decoyCell(c.index) : itemCell(c.index, cond);
  }

  /**
   * Draws case cell `at` over the case in carrier `actor`'s current pose (CARRY_BOX), at least
   * as large as the drawn one so it hides it. False when the pose holds no case.
   */
  private inHands(id: number, at: number, actor: number): boolean {
    const body = this.bodySprite(actor);
    if (!body || !body.visible) return false;
    const box = CARRY_BOX[body.texture.key]?.[Number(body.frame.name)];
    const bodyCell = this.assets.sheet(body.texture.key)?.sheet?.cell ?? 384;
    const sheet = CASES[Math.floor(at / 6)]!;
    const meta = this.assets.sheet(sheet)?.sheet;
    const c = meta?.cells[at % 6];
    if (!box || !meta || !c || !this.loaded(sheet)) return false;
    const k = body.scaleX;
    const flip = body.flipX ? -1 : 1;
    const x = body.x + flip * ((box[0] + box[2]) / 2 - bodyCell / 2) * k;
    const y = body.y + ((box[1] + box[3]) / 2 - body.originY * bodyCell) * k;
    const base = meta.scale ?? 1;
    const w = (c.x1 - c.x0) * base;
    const h = (c.foot - c.y0) * base;
    const cover = Math.max(((box[2] - box[0]) * k) / w, ((box[3] - box[1]) * k) / h) * 1.04;
    const scale = base * Math.min(1.25, Math.max(1, cover));
    let sp = this.sprites.get(id);
    if (!sp) {
      sp = this.scene.add.sprite(0, 0, sheet, at % 6);
      this.sprites.set(id, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, at % 6);
    // Centred on the drawn case: the cell's picture centre at (x, y).
    sp.setOrigin((c.x0 + c.x1) / 2 / meta.cell, (c.y0 + c.foot) / 2 / meta.cell);
    sp.setScale(scale);
    sp.setFlipX(false);
    sp.setPosition(x, y);
    sp.setAlpha(body.alpha);
    sp.setDepth(body.depth + 0.0002);
    return true;
  }

  private conditionOf(m: M37Snapshot, index: number): number {
    return m.state.record.items[index]?.condition ?? ItemCondition.Intact;
  }

  private custodyOf(m: M37Snapshot, index: number): number {
    return m.state.record.items[index]?.custody ?? -1;
  }

  private bar(x: number, y: number, share: number, color: number): void {
    const g = this.g;
    g.fillStyle(0x000000, 0.6);
    g.fillRect(x - 50, y - 5, 100, 10);
    g.fillStyle(color, 1);
    g.fillRect(x - 48, y - 3, Math.round(96 * Math.max(0, Math.min(1, share))), 6);
  }

  /** The two-choice Mark confirm: Genuine (left) and Decoy (right), the picked one boxed. */
  private choice(x: number, y: number, pick: number): void {
    const g = this.g;
    const opts: [number, string, string][] = [
      [MarkChoice.Genuine, 'm37b.mark.genuine', '◀ ●'],
      [MarkChoice.Decoy, 'm37b.mark.decoy', '✕ ▶'],
    ];
    g.fillStyle(0x101418, 0.85);
    g.fillRoundedRect(x - 230, y - 52, 460, 110, 10);
    this.words.put(x, y - 30, t('m37b.mark.title'), 20, '#ffffff');
    opts.forEach(([value, key, shape], i) => {
      const ox = x + (i === 0 ? -110 : 110);
      if (pick === value) {
        g.lineStyle(3, 0xffe7a3, 1);
        g.strokeRoundedRect(ox - 100, y - 16, 200, 38, 6);
      }
      this.words.put(
        ox,
        y + 3,
        `${i === 0 ? shape : ''} ${t(key as TextId)} ${i === 1 ? shape : ''}`.trim(),
        22,
        pick === value ? '#ffe7a3' : '#cccccc',
      );
    });
    this.words.put(x, y + 40, t('m37b.mark.help'), 15, '#bbbbbb');
  }

  /** The Evidence Tray panel (screen space, top right). */
  private tray(m: M37Snapshot, width: number): void {
    const near = m.heroes.find((h) => h.near >= 0)?.near ?? -1;
    const holding = m.heroes
      .map((h) => m.state.hold[h.slot])
      .find((x) => x && x.kind !== SurveyHold.None);
    const show = holding ? holding.target : near >= 0 ? near : this.shown;
    if (show >= 0) this.shown = show;
    const e = m.tray[show];
    const g = this.panel;
    const x0 = width - 600;
    // Below the boss bar in Ivo's rooms (it covered the bar's right end, 2026-12-24).
    const y0 = m.state.ivo ? 200 : 110;
    const lines: [string, string][] = [];
    if (!e) {
      lines.push([t('m37b.tray.empty'), '#cccccc']);
    } else {
      const st = stateWords(e);
      lines.push([
        `${st.shape} ${st.text}`,
        e.evidence === Evidence.Verified ? (e.genuine ? '#a8f0b0' : '#ffb0a0') : '#ffe7a3',
      ]);
      const ref = ITEM_WORD[VANISHING_SURVEY.items.findIndex((it) => it.id === e.reference)] ?? '';
      lines.push([
        `${t('m37b.tray.reference')}: ${ref ? t(ref as TextId) : ''} (${e.serial})`,
        '#cfe0ff',
      ]);
      if (e.fields.length === 0) lines.push([t('m37b.tray.empty'), '#cccccc']);
      for (const f of e.fields) {
        const value = f.field === 'serial' ? f.value : t(`vs.value.${f.value}` as TextId);
        const mark = f.matches ? `✓ ${t('m37b.tray.matches')}` : `✗ ${t('m37b.tray.differs')}`;
        lines.push([
          `${t(`vs.field.${f.field}` as TextId)}: ${value}  ${mark}`,
          f.matches ? '#e6e6e6' : '#ffd27a',
        ]);
      }
      if (e.mark !== VsMark.None)
        lines.push([
          t(e.mark === VsMark.Genuine ? 'vs.state.marked-genuine' : 'vs.state.marked-decoy'),
          '#cfe0ff',
        ]);
      if (e.custody !== undefined)
        lines.push([
          `${t((CUSTODY_WORD[e.custody] ?? 'vs.custody.hostile') as TextId)} · ${t((CONDITION_WORD[e.condition ?? 0] ?? 'vs.condition.intact') as TextId)}`,
          '#a8f0b0',
        ]);
      if (e.advances !== undefined && e.advances > 0)
        lines.push([t('m37b.tray.advances', { n: e.advances }), '#cccccc']);
      if (e.carried) lines.push([t('m37b.tray.carried'), '#ffb347']);
      if (e.bay) lines.push([t('m37b.tray.bay'), '#bfe8c4']);
    }
    const h = 48 + lines.length * 30;
    g.fillStyle(0x0c1014, 0.82);
    g.fillRoundedRect(x0, y0, 580, h, 10);
    g.lineStyle(2, 0x6a8a7a, 1);
    g.strokeRoundedRect(x0, y0, 580, h, 10);
    this.hud.put(x0 + 16, y0 + 22, t('vs.tray'), 24, '#ffffff', 0);
    lines.forEach(([text, color], i) =>
      this.hud.put(x0 + 16, y0 + 54 + i * 30, text, 20, color, 0),
    );
  }
}
