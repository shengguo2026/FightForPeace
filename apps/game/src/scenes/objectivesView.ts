import * as Phaser from 'phaser';
import {
  CaseState,
  ChannelPhase,
  HoldKind,
  OBJECTIVES,
  UnitPhase,
  caseOutcome,
  fxToPixels,
} from '@ffp/sim';
import type { AssetRegistry } from '@ffp/platform';
import { t, type TextId } from '../text/i18n';
import type { ObjectivesSnapshot } from '../game';
import { TextPool } from './pursuitView';
import { S5_CASE_ART, type CaseArt } from './caseArt';

const px = fxToPixels;
/** Condition icons beside the text (never colour alone): full, half and empty shields. */
const CONDITION_ICON = ['◆', '◈', '◇'];
const CONDITION_COLOR = ['#9be8b0', '#ffd27a', '#ff9a8a'];
/**
 * M28: the Stage 3 rescued people's pose cells (npc.s3-<id>.sheet, 3 x 2): bound, freed,
 * then Secure / Strained / Critical once safe; walking uses their walk sheet. An Bo has no
 * Critical pose (his sheet calms the horses instead) and Wei Shan waves when safe.
 */
const S3_POSES: Record<string, { safe: [number, number, number] }> = {
  'gao-wen': { safe: [2, 3, 4] },
  'tao-min': { safe: [2, 3, 4] },
  'an-bo': { safe: [2, 3, 3] },
  'ren-xia': { safe: [2, 3, 4] },
  'wei-shan': { safe: [4, 4, 4] },
  // M30 Storm over Qinglan group leads (NPC-SQ sheets: 0 waiting, 1 freed, 2 Secure,
  // 3 Strained, 4 Critical, 5 sheltered).
  'lu-ya': { safe: [2, 3, 4] },
  'bao-shun': { safe: [2, 3, 4] },
  teacher: { safe: [2, 3, 4] },
};

/**
 * M31a: the Stage 4 protected people (npc.s4-<id>.sheet, 3 x 2): 0 Protected, 1 its
 * second beat, 2 disrupted, 3 Evacuating, 4 Cleared, 5 at rest; walking uses their walk
 * sheet.
 */
const S4_PEOPLE = new Set(['archivist', 'travelers', 'waystation', 'annex']);
/**
 * M32b (Guo 2026-12-07): the Stage 5 People groups. Du Shan's, Fang Ru's and Tan Xiu's
 * groups share NPC-S5-PEOPLE-STATES (3 x 2: each group's Secure, then Strained pose); Su
 * Yan's clerks have their own states sheet (0 Secure, 2 Strained, 4 Cleared). Each walks on
 * its own walk sheet. Bound or under pressure shows Strained; safe and unhurt shows Secure
 * (the clerks Cleared).
 */
const S5_PEOPLE: Record<
  string,
  { sheet: string; walk: string; secure: number; strained: number; cleared: number }
> = {
  'du-shan-workers': {
    sheet: 'npc.s5-people.states',
    walk: 'npc.s5-workers.walk',
    secure: 0,
    strained: 1,
    cleared: 0,
  },
  'fang-ru-staff': {
    sheet: 'npc.s5-people.states',
    walk: 'npc.s5-reserve.walk',
    secure: 2,
    strained: 3,
    cleared: 2,
  },
  'tan-xiu-evacuees': {
    sheet: 'npc.s5-people.states',
    walk: 'npc.s5-evacuees.walk',
    secure: 4,
    strained: 5,
    cleared: 4,
  },
  'su-yan-clerks': {
    sheet: 'npc.s5-clerks.states',
    walk: 'npc.s5-clerks.walk',
    secure: 0,
    strained: 2,
    cleared: 4,
  },
};
/**
 * M31a: the Stage 4 evidence pictures (prop.s4-evidence: 0 originals Secure, 1 Disturbed,
 * 2 Recovered; 3 recorder Intact, 4 Damaged, 5 Lost) by case outcome.
 */
/**
 * M37d (Guo): the Survey's branch objects on PROP-VS-BRANCH (0 calibration plate, 1 reference
 * housing, 2 engineer's notes, 5 the tied annotation folios). Once a hero has taken one it is
 * gone from the floor (lesson AP6).
 */
const VS_BRANCH_CELL: Record<string, number> = {
  'bench-plates': 0,
  'bench-housing': 1,
  'bench-notes': 2,
  'margin-folios': 5,
};
const S4_CASE_CELL: Record<string, Record<string, number>> = {
  originals: { documented: 0, disturbed: 1, recovered: 2, missing: 0 },
  recorder: { documented: 3, disturbed: 4, recovered: 4, missing: 5 },
};

/** Objective events with a caption line (ObjEvent numbers). */
const EVENT_TEXT: readonly number[] = [1, 2, 4, 6, 7, 8, 9, 10, 11, 12, 13];

/**
 * M25 placeholder presentation of the objective framework: each protected unit as a
 * labelled figure box with its zone, route, hand-off point and shelter; its phase,
 * condition (text and icon) and hostile-action count with the lock; each evidence case
 * with its state; each hostile channel's spot with its action label and a tell bar while
 * an enemy works it (or "paused by the robot"); the hold prompt over a hero; and a screen
 * panel with the room's live 100-point grade. Reads the simulation only.
 */
/** Hostile-channel kinds whose spot has its own wait, done and closed words (M33a). */
const OWN_SPOT_WORDS = new Set([
  'relay',
  'winch',
  'intimidate',
  'snatch',
  'mallet',
  'barricade',
  'hook',
  // M36b: the Stage 6 device channels and the Cargo Breach.
  's6-hijack',
  's6-overload',
  's6-relay',
  's6-sabotage',
  's6-override',
  's6-record',
  's6-breach',
]);

export class ObjectivesView {
  private g!: Phaser.GameObjects.Graphics;
  private words!: TextPool;
  private hud!: TextPool;
  private panel!: Phaser.GameObjects.Graphics;
  /** M28: the rescued people's sprites, by unit index. */
  private readonly people = new Map<number, Phaser.GameObjects.Sprite>();
  /** M31a: the Stage 4 evidence sprites, by case index. */
  private readonly cases = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets?: AssetRegistry,
  ) {}

  /** M32b: draws a Stage 5 People group (S5_PEOPLE); false when there is no art. */
  private person5(
    i: number,
    p: (typeof S5_PEOPLE)[string],
    phase: number,
    cond: number,
    x: number,
    z: number,
    toLeft: boolean,
    frame: number,
  ): boolean {
    if (!this.assets) return false;
    const walking = phase === UnitPhase.Moving && this.scene.textures.exists(p.walk);
    const sheet = walking ? p.walk : p.sheet;
    const meta = this.assets.sheet(sheet)?.sheet;
    if (!meta || !this.scene.textures.exists(sheet)) return false;
    const cell = walking
      ? Math.floor(frame / 9) % meta.cells.length
      : phase === UnitPhase.Captive || cond > 0
        ? p.strained
        : phase === UnitPhase.Safe
          ? p.cleared
          : p.secure;
    let sp = this.people.get(i);
    if (!sp) {
      sp = this.scene.add.sprite(x, z, sheet, cell);
      this.people.set(i, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, cell);
    sp.setOrigin(0.5, meta.ground / meta.cell);
    sp.setScale(0.95 * (meta.scale ?? 1));
    sp.setPosition(x, z);
    sp.setDepth(1 + z / 2000);
    sp.setFlipX(phase === UnitPhase.Moving && toLeft);
    return true;
  }

  /** M28: draws a Stage 3 person on their own sheet; false when there is no art for them. */
  private person(
    i: number,
    id: string,
    phase: number,
    cond: number,
    x: number,
    z: number,
    toLeft: boolean,
    frame: number,
  ): boolean {
    const s5 = S5_PEOPLE[id];
    if (s5) return this.person5(i, s5, phase, cond, x, z, toLeft, frame);
    const s4 = S4_PEOPLE.has(id);
    const poses = s4 ? { safe: [4, 4, 4] as [number, number, number] } : S3_POSES[id];
    if (!poses || !this.assets) return false;
    const base = s4 ? `npc.s4-${id}.sheet` : `npc.s3-${id}.sheet`;
    const walkId = s4 ? `npc.s4-${id}.walk` : `npc.s3-${id}.walk`;
    const walking = phase === UnitPhase.Moving && this.scene.textures.exists(walkId);
    const sheet = walking ? walkId : base;
    const meta = this.assets.sheet(sheet)?.sheet;
    if (!meta || !this.scene.textures.exists(sheet)) return false;
    const cell = walking
      ? Math.floor(frame / 9) % meta.cells.length
      : phase === UnitPhase.Captive
        ? s4
          ? cond > 0
            ? 2
            : Math.floor(frame / 50) % 2
          : 0
        : phase === UnitPhase.Safe
          ? poses.safe[Math.min(cond, 2)]!
          : phase === UnitPhase.Moving
            ? s4
              ? 3
              : 5
            : s4
              ? 3
              : 1;
    let sp = this.people.get(i);
    if (!sp) {
      sp = this.scene.add.sprite(x, z, sheet, cell);
      this.people.set(i, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, cell);
    sp.setOrigin(0.5, meta.ground / meta.cell);
    sp.setScale(0.95 * (meta.scale ?? 1));
    sp.setPosition(x, z);
    sp.setDepth(1 + z / 2000);
    sp.setFlipX(phase === UnitPhase.Moving && toLeft);
    return true;
  }

  /** M31a: draws a Stage 4 evidence object (prop.s4-evidence); false without its art. */
  private evidence(
    i: number,
    cell: number,
    x: number,
    z: number,
    faded: boolean,
    sheet = 'prop.s4-evidence',
  ): boolean {
    const meta = this.assets?.sheet(sheet)?.sheet;
    const c = meta?.cells[cell];
    if (!meta || !c || !this.scene.textures.exists(sheet)) return false;
    let sp = this.cases.get(i);
    if (!sp) {
      sp = this.scene.add.sprite(x, z, sheet, cell);
      this.cases.set(i, sp);
    }
    sp.setVisible(true);
    sp.setTexture(sheet, cell);
    sp.setOrigin(0.5, c.foot / meta.cell);
    // The branch objects are carried by one person: half their sheet size (about knee-high).
    sp.setScale(sheet === 'prop.s4-evidence' ? 0.32 : 0.5 * (meta.scale ?? 1));
    sp.setPosition(x, z);
    sp.setDepth(1 + z / 2000);
    sp.setAlpha(faded ? 0.75 : 1);
    return true;
  }

  /**
   * Draws a Stage 5 case picture (S5_CASE_ART), a piece of a cell where named; its drawn
   * height in pixels, or 0 without its art.
   */
  private caseArt(i: number, art: CaseArt, x: number, z: number): number {
    const meta = this.assets?.sheet(art.sheet)?.sheet;
    const c = meta?.cells[art.cell];
    if (!meta || !c || !this.scene.textures.exists(art.sheet)) return 0;
    let frame: string | number = art.cell;
    let foot = c.foot / meta.cell;
    if (art.piece) {
      const tex = this.scene.textures.get(art.sheet);
      const [px0, py0, w, h] = art.piece.rect;
      frame = `${art.cell}:${px0},${py0}`;
      if (!tex.has(frame)) {
        const cols = meta.cols;
        const cx = (art.cell % cols) * meta.cell;
        const cy = Math.floor(art.cell / cols) * meta.cell;
        tex.add(frame, 0, cx + px0, cy + py0, w, h);
      }
      foot = art.piece.foot / h;
    }
    let sp = this.cases.get(i);
    if (!sp) {
      sp = this.scene.add.sprite(x, z, art.sheet, frame);
      this.cases.set(i, sp);
    }
    sp.setVisible(true);
    sp.setTexture(art.sheet, frame);
    sp.setOrigin(0.5, foot);
    const scale = (art.scale ?? 0.5) * (meta.scale ?? 1);
    sp.setScale(scale);
    sp.setPosition(x, z);
    sp.setDepth(1 + z / 2000);
    sp.setAlpha(1);
    return (art.piece ? art.piece.foot : c.foot - c.y0) * scale;
  }

  private dropCases(keep: Set<number>): void {
    for (const [i, sp] of this.cases) {
      if (keep.has(i)) continue;
      sp.destroy();
      this.cases.delete(i);
    }
  }

  private dropPeople(keep: Set<number>): void {
    for (const [i, sp] of this.people) {
      if (keep.has(i)) continue;
      sp.destroy();
      this.people.delete(i);
    }
  }

  create(): void {
    this.g = this.scene.add.graphics().setDepth(2.4);
    this.panel = this.scene.add.graphics().setDepth(9).setScrollFactor(0);
    this.words = new TextPool(this.scene, false, 7);
    this.hud = new TextPool(this.scene, true, 9.1);
  }

  hide(): void {
    this.dropPeople(new Set());
    this.dropCases(new Set());
    this.g.clear();
    this.panel.clear();
    for (const p of [this.words, this.hud]) {
      p.begin();
      p.end();
    }
  }

  draw(o: ObjectivesSnapshot | null, frame: number): void {
    if (!o) {
      this.hide();
      return;
    }
    const g = this.g;
    g.clear();
    this.words.begin();
    const say = (key: string, vars?: Record<string, string>) => t(key as TextId, vars);
    const label = (x: number, y: number, text: string, color = '#ffffff', size = 18) =>
      this.words.put(x, y, text, size, color);
    const { state, defs } = o;
    const drawn = new Set<number>();

    defs.units.forEach((d, i) => {
      const u = state.units[i]!;
      const cond = o.conditions[i] ?? 0;
      const ladder = OBJECTIVES.ladders.find((l) => l.id === d.ladder);
      const condName = say(`objective.ladder.${d.ladder}.${ladder?.states[cond]?.id ?? ''}`);
      // Zone around the enclosure (where the hostile actions happen), dashed by segments.
      g.lineStyle(2, 0xcfe0ff, 0.6);
      const [zx, zz, hw, hd] = [d.x, d.z, d.hw, d.hd];
      for (let s = -hw; s < hw; s += 40) {
        g.lineBetween(zx + s, zz - hd, zx + Math.min(s + 20, hw), zz - hd);
        g.lineBetween(zx + s, zz + hd, zx + Math.min(s + 20, hw), zz + hd);
      }
      for (let s = -hd; s < hd; s += 40) {
        g.lineBetween(zx - hw, zz + s, zx - hw, zz + Math.min(s + 20, hd));
        g.lineBetween(zx + hw, zz + s, zx + hw, zz + Math.min(s + 20, hd));
      }
      label(zx - hw + 90, zz - hd - 14, say('m25.zone'), '#cfe0ff', 16);
      // Route: hand-off points and the shelter.
      let [lx, lz] = [d.x, d.z];
      d.route.forEach((p, k) => {
        g.lineStyle(2, 0xffffff, 0.35);
        g.lineBetween(lx, lz, p.x, p.z);
        [lx, lz] = [p.x, p.z];
        const last = k === d.route.length - 1;
        g.lineStyle(3, last ? 0x9be8b0 : 0xffd27a, 0.9);
        g.strokeCircle(p.x, p.z, last ? 34 : 22);
        if (last) label(p.x, p.z + 50, say('m25.shelter'), '#9be8b0', 16);
        else if (p.wait) label(p.x, p.z + 40, say('m25.handoff'), '#ffd27a', 16);
      });
      // The person: their own pose sheet (M28), else a placeholder figure box, bound
      // (crossed) while captive.
      const [x, z] = [px(u.x), px(u.z)];
      const shelter = d.route[d.route.length - 1];
      if (this.person(i, d.id, u.phase, cond, x, z, !!shelter && shelter.x < x, frame)) {
        drawn.add(i);
        g.fillStyle(0x000000, 0.3);
        g.fillEllipse(x, z, 110, 20);
      } else {
        g.fillStyle(0x6b5b8a, 0.95);
        g.fillRect(x - 34, z - 230, 68, 230);
        g.lineStyle(3, 0x000000, 0.8);
        g.strokeRect(x - 34, z - 230, 68, 230);
        if (u.phase === UnitPhase.Captive) {
          g.lineStyle(5, 0xd8c7a0, 1);
          g.lineBetween(x - 34, z - 170, x + 34, z - 90);
          g.lineBetween(x + 34, z - 170, x - 34, z - 90);
        }
      }
      const color = CONDITION_COLOR[Math.min(cond, 2)]!;
      label(x, z - 320, say(`m25.unit.${d.id}`), '#ffffff', 20);
      // M31a: the Stage 4 people's own words (Protected, Evacuating, Cleared).
      const phaseKey =
        d.ladder === 'testimony' ? `m31.unit.phase.${u.phase}` : `m25.unit.phase.${u.phase}`;
      label(x, z - 296, say(phaseKey), '#dddddd', 18);
      label(x, z - 270, `${CONDITION_ICON[Math.min(cond, 2)]} ${condName}`, color, 20);
      label(
        x,
        z - 246,
        say('m25.count', { n: String(u.count) }) + (u.locked ? ` · ${say('m25.locked')}` : ''),
        u.locked ? '#9be8b0' : '#ffffff',
        16,
      );
    });

    this.dropPeople(drawn);
    const drawnCases = new Set<number>();

    defs.cases.forEach((d, i) => {
      const c = state.cases[i]!;
      const disturbed = c.state === CaseState.Disturbed;
      const vs = VS_BRANCH_CELL[d.id];
      if (vs !== undefined) {
        if (c.state !== CaseState.Present && c.state !== CaseState.Disturbed) return;
        if (this.evidence(i, vs, d.x, d.z, false, 'prop.vs-branch')) drawnCases.add(i);
        else {
          g.fillStyle(0x5a6a7a, 0.95);
          g.fillRect(d.x - 40, d.z - 50, 80, 50);
        }
        label(d.x, d.z - 130, say(`m25.case.${d.id}`), '#ffffff', 18);
        label(d.x, d.z - 108, say(`m25.case.state.${c.state}`), '#dddddd', 16);
        return;
      }
      const s4 = d.outcome ? S4_CASE_CELL[d.outcome] : undefined;
      const s5 = S5_CASE_ART[d.id];
      const s5art = s5
        ? ((disturbed ? s5.disturbed : c.state === CaseState.Sealed ? s5.sealed : undefined) ??
          s5.intact)
        : undefined;
      const tall = s5art ? this.caseArt(i, s5art, d.x, d.z) : 0;
      // The words stand above the picture (the grey box they replace was 50 px tall).
      const wz = d.z - Math.max(0, tall - 40);
      if (tall > 0) {
        drawnCases.add(i);
        if (c.state === CaseState.Sealed) {
          g.lineStyle(3, 0x9be8b0, 0.9);
          g.strokeEllipse(d.x, d.z, 130, 30);
        }
      } else if (
        s4 &&
        this.evidence(
          i,
          s4[caseOutcome(c)] ?? 0,
          d.x,
          d.z,
          c.state === CaseState.Present && d.outcome === 'recorder',
        )
      ) {
        drawnCases.add(i);
        if (c.state === CaseState.Sealed) {
          g.lineStyle(3, 0x9be8b0, 0.9);
          g.strokeEllipse(d.x, d.z, 130, 30);
        }
      } else {
        g.fillStyle(disturbed ? 0x8a5a3a : 0x5a6a7a, 0.95);
        g.fillRect(d.x - 40, d.z - 50, 80, 50);
        g.lineStyle(3, c.state === CaseState.Sealed ? 0x9be8b0 : 0x000000, 0.9);
        g.strokeRect(d.x - 40, d.z - 50, 80, 50);
      }
      if (disturbed && !s4 && tall === 0) {
        // Scattered papers beside the case.
        g.fillStyle(0xf0e8d0, 0.9);
        for (const [ox, oz] of [
          [-70, 6],
          [60, 14],
          [-20, 22],
        ] as const)
          g.fillRect(d.x + ox, d.z + oz, 22, 10);
      }
      label(d.x, wz - 104, say(`m25.case.${d.id}`), '#ffffff', 18);
      // Guo 2026-12-01: a disturbed Stage 4 case read "Disturbed" twice (state and outcome);
      // its state line names what to do instead (hold Interact to recover, then seal).
      // Guo 2026-12-07 (M32b): a Stage 5 evidence anchor holds the exit until it is sealed
      // (authenticated); collected, it says so instead of reading as done.
      const toSeal =
        d.required && (c.state === CaseState.Collected || c.state === CaseState.Recovered);
      label(
        d.x,
        wz - 82,
        say(
          toSeal
            ? 'm32b.case.seal'
            : s4 && c.state === CaseState.Disturbed
              ? 'm25.hold.4'
              : `m25.case.state.${c.state}`,
        ),
        disturbed ? '#ffb3a3' : toSeal ? '#ffe7a3' : '#dddddd',
        16,
      );
      // M30: the bridge anchor names its own outcomes (Secure, Stabilized, Threatened);
      // M31a: the sealed originals (Secure, Disturbed, Recovered) and the convoy recorder
      // (Intact, Damaged, Lost) name theirs too, in every state.
      if (s4)
        label(
          d.x,
          d.z - 60,
          say(`m31.${d.outcome}.${caseOutcome(c)}`),
          disturbed ? '#ffb3a3' : '#cfe0ff',
          16,
        );
      else if (c.state !== CaseState.Present && !disturbed && !toSeal)
        label(
          d.x,
          wz - 60,
          say(
            d.outcome === 'anchor'
              ? `m30.anchor.${caseOutcome(c)}`
              : `objective.case.${caseOutcome(c)}`,
          ),
          '#cfe0ff',
          16,
        );
    });

    defs.channels.forEach((d, i) => {
      const c = state.channels[i]!;
      // M34c: a spot at the truck or at a loose barrier moves with it.
      const at = o.spots?.[i] ?? d;
      const working = c.phase === ChannelPhase.Working;
      // M36b: while the jammer stands the floor ring (the marker) hides; the words stay.
      if (!o.markersHidden) {
        g.lineStyle(3, working ? 0xff6b4a : 0xffb020, working ? 0.95 : 0.5);
        g.strokeEllipse(at.x, at.z, 70, 26);
      }
      // M33a: the Reedwater spots name themselves and their outcome (Guo 2026-12-13: a bare
      // "Done" under the relay ring said nothing; lesson AA5).
      const own = OWN_SPOT_WORDS.has(d.kind) ? `m25.channel.${d.kind}` : 'm25.channel';
      if (c.phase === ChannelPhase.Done || c.phase === ChannelPhase.Closed) {
        label(
          at.x,
          at.z + 26,
          say(c.phase === ChannelPhase.Done ? `${own}.done` : `${own}.closed`),
          '#999999',
          14,
        );
        return;
      }
      if (!working) {
        label(at.x, at.z + 26, say(`${own}.wait`), '#ffd27a', 14);
        return;
      }
      // The tell: what the enemy is doing and how far along it is.
      const share = Math.min(1, c.progress / d.tell);
      const pulse = c.paused ? 0.9 : 0.6 + 0.4 * Math.abs(Math.sin(frame / 6));
      g.fillStyle(0x000000, 0.75);
      g.fillRect(at.x - 90, at.z + 22, 180, 14);
      g.fillStyle(c.paused ? 0x8fb8ff : 0xff6b4a, pulse);
      g.fillRect(at.x - 90, at.z + 22, 180 * share, 14);
      label(
        at.x,
        at.z + 52,
        say(c.paused ? 'm25.channel.paused' : `m25.channel.${d.kind}`),
        c.paused ? '#cfe0ff' : '#ffb3a3',
        18,
      );
    });

    this.dropCases(drawnCases);

    for (const h of o.hints) {
      if (h.hint === HoldKind.None) continue;
      label(px(h.x), px(h.z) - 300, say(`m25.hold.${h.hint}`), '#ffe7a3', 18);
    }
    this.words.end();
    this.drawPanel(o, frame, say);
  }

  private drawPanel(
    o: ObjectivesSnapshot,
    frame: number,
    say: (key: string, vars?: Record<string, string>) => string,
  ): void {
    const p = this.panel;
    const hud = this.hud;
    p.clear();
    hud.begin();
    const lines: [string, string][] = [];
    const gr = o.grade;
    if (gr) {
      lines.push([say('m25.grade.title'), '#ffffff']);
      for (const l of gr.lines)
        lines.push([
          say('m25.grade.line', {
            name: say(`m25.grade.${l.id}`),
            points: String(l.points),
            weight: String(l.weight),
          }) + `  (${l.value})`,
          '#dddddd',
        ]);
      if (gr.overall === '-') lines.push([say('m25.grade.none'), '#ffb3a3']);
      else lines.push([say('m25.grade.total', { n: String(gr.points), r: gr.overall }), '#ffe7a3']);
      if (gr.capped) {
        const [ladder, state] = gr.capped.split('.');
        const reason = state
          ? say(`objective.ladder.${ladder}.${state}`)
          : say(`m25.grade.${gr.capped}`);
        lines.push([say('m25.grade.capped', { r: reason }), '#ffb3a3']);
      }
    }
    const ev = o.state.log;
    if (EVENT_TEXT.includes(ev.kind) && frame - ev.frame < 180)
      lines.push([say(`m25.event.${ev.kind}`), '#9be8b0']);
    // M28: nothing to say draws no panel (an empty one showed as a dark strip beside the
    // player HUD), and in a stage run the panel sits below the HUD and its notices.
    if (lines.length > 0) {
      const x = 24;
      const y = o.inRun ? 330 : 120;
      p.fillStyle(0x000000, 0.6);
      p.fillRect(x - 10, y - 18, 470, lines.length * 28 + 16);
      lines.forEach(([text, color], i) => hud.put(x, y + i * 28, text, 20, color, 0));
    }
    hud.end();
  }
}
