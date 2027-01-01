import * as Phaser from 'phaser';
import {
  ARENAS,
  AiMode,
  DIFFICULTIES,
  ENEMIES,
  WEAPONS,
  DEFENSE,
  bossWithdrawsAfter,
  EncEvent,
  type Encounter,
  type Fighter,
  MoveState,
  PROFILES,
  Threat,
  fxToPixels,
  nonCombatant,
  BranchOutcome,
  RunEvent,
  RunPhase,
  STAGES,
  type StageRun,
  lockCount,
} from '@ffp/sim';
import { plateFloor, type AssetRegistry, type BossView, type QualityLevel } from '@ffp/platform';
import { ARENA_TEXT, STAGE_TEXT } from '../text/en';
import { arenaName, dt, difficultyName, t, type TextId } from '../text/i18n';
import { presentation } from '../shell/presentation';
import { followCamera } from './cameraFollow';
import { guardShown } from './opsGuardView';

/** Localized stage and arena words (English from en.ts is the fallback). */
const S = (k: keyof typeof STAGE_TEXT) => t(`run.${k}` as TextId);
const A = (k: keyof typeof ARENA_TEXT) => t(`arena.${k}` as TextId);

/** M19: frames an encounter caption and a subtitle stay on screen. */
const CAPTION_FRAMES = 120;
const SUBTITLE_FRAMES = 240;
/** Tomas Rell's line for an encounter event (Marek's room). */
const TOMAS_LINE: Partial<Record<number, string>> = {
  [EncEvent.Disarmed]: 'm19.tomas.gun',
  [EncEvent.ScorchStart]: 'm19.tomas.scorch',
  [EncEvent.Capture]: 'm19.tomas.capture',
};

/** The caption of an M19 encounter event (empty for events without one). */
function eventCaption(kind: number, b: number, boss: string): string {
  // M34c: the capture named Marek in every later leader's fight; it names the leader now.
  if (boss && boss !== 'marek') {
    if (kind === EncEvent.Capture)
      return t(b === 2 ? 'm34c.captured' : 'm34c.captured.resolve', {
        name: dt(`enemy.${boss}.name`, ENEMIES.find((k) => k.id === boss)?.name ?? ''),
      });
    if (kind === EncEvent.Disarmed && b === 0 && boss === 'luojian') return t('m34c.baton.down');
  }
  switch (kind) {
    case EncEvent.Call:
      return t(`m19.call.${b}` as TextId);
    case EncEvent.CallDone:
      return t('m19.ev.callDone');
    case EncEvent.CallBroken:
      return t('m19.ev.callBroken');
    case EncEvent.BreachStep:
      return t(`m19.breach.${Math.max(1, Math.min(3, b))}` as TextId);
    case EncEvent.BreachDone:
      return t('m19.ev.breachDone');
    case EncEvent.BreachStopped:
      return t('m19.ev.breachStopped');
    case EncEvent.ReserveWarn:
      return t('m19.ev.reserveWarn');
    case EncEvent.ReserveIn:
      return t('m19.ev.reserveIn');
    case EncEvent.Summon:
      return t('m19.ev.summon');
    case EncEvent.Disarmed:
      return t(`m19.gun.${b}` as TextId);
    case EncEvent.ScorchStart:
      return t('m19.ev.scorchStart');
    case EncEvent.ScorchStopped:
      return t('m19.ev.scorchStopped');
    case EncEvent.ScorchDone:
      return t('m19.ev.scorchDone');
    case EncEvent.Capture:
      return t(`m19.capture.${b === 2 ? 2 : 1}` as TextId);
    case EncEvent.Escort:
      return t('m19.ev.escort');
    default:
      return '';
  }
}

const VIEW_W = 1920;
const VIEW_H = 1080;
const FLOOR_TOP = 620;
/** Parallax factors of the Stage 1 layers (far sky, landmark band, floor, foreground). */
const PARALLAX = { far: 0.25, mid: 0.55, floor: 1, fg: 1.2 } as const;
/** Bottom of a middle layer's landmark sits this far below the floor's top edge. */
const MID_BASE = FLOOR_TOP + 40;

/** The foreground's alpha while it covers a hero (playtest M39b). */
const FG_SEE_THROUGH = 0.3;
/** The foreground layer's alpha last drawn (1 without one), for the e2e test (`__ffp.fgAlpha`). */
export const fgShown = { alpha: 1, layers: 0 };
/** Points sampled on a hero (x offset, height above the feet, px). */
const FG_PROBES: readonly (readonly [number, number])[] = [
  [0, 30],
  [0, 130],
  [0, 230],
  [-35, 150],
  [35, 150],
];

interface Layer {
  obj: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image;
  factor: number;
  /** Which Stage 1 layer this is (Auto Quality drops or freezes decorative ones). */
  name: 'far' | 'mid' | 'floor' | 'fg' | 'plate';
}

/** The exit is open (the beat's locks are done and another beat follows). */
function exitOpenRun(run: StageRun): boolean {
  const beat = STAGES[run.stage]!.beats[run.beat]!;
  return beat.next.length > 0 && run.locksDone >= lockCount(beat);
}
/**
 * M7 arena presentation: the Stage 1 area backdrop drawn through the asset manifest (four
 * parallax layers, or the full plate for the boss), the camera following the
 * simulation's visibility zone, and the arena HUD (waves, boss bar, off-screen warnings,
 * group-attack telegraphs, device progress and the result). Reads snapshots only.
 */
export class ArenaView {
  private key = '';
  private layers: Layer[] = [];
  private hud!: Phaser.GameObjects.Graphics;
  private world!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private bossName!: Phaser.GameObjects.Text;
  /** M36d: the boss's portrait beside his bar (ENM-BRANDT-PORTRAIT), loaded on demand. */
  private portrait: Phaser.GameObjects.Image | null = null;
  private banner!: Phaser.GameObjects.Text;
  private objective!: Phaser.GameObjects.Text;
  /** M19: the encounter's event caption (calls, breaches, the gun, capture) and subtitles. */
  private caption!: Phaser.GameObjects.Text;
  /** M22: captions of essential sounds (a raised firearm, shots), localized. */
  private soundText!: Phaser.GameObjects.Text;
  private soundUntil = 0;
  private subtitle!: Phaser.GameObjects.Text;
  private go!: Phaser.GameObjects.Text;
  /** Full-screen black for the fade between two beats. */
  private fade!: Phaser.GameObjects.Graphics;
  private warnTexts: Phaser.GameObjects.Text[] = [];
  /** M20: the two lane signs at a branching exit (in world space, at the exit). */
  private signs: Phaser.GameObjects.Text[] = [];
  private tags = new Map<number, Phaser.GameObjects.Text>();
  /** The Stage 1 winch: a handwheel on its floor ring and a label over the crank pips. */
  private winchWheel: Phaser.GameObjects.Sprite | null = null;
  private winchLabel: Phaser.GameObjects.Text | null = null;
  private beeped = new Set<number>();
  private audio: AudioContext | null = null;
  private camX = 0;
  private boundsWidth = VIEW_W;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly assets: AssetRegistry,
  ) {}

  preload(): void {
    // M22: Stage 2's twelve areas load when a run first enters them (see rebuild).
    for (const l of this.assets.layers())
      if (
        !l.id.startsWith('bg.stage2.') &&
        !l.id.startsWith('bg.stage3.') &&
        !l.id.startsWith('bg.stage4.') &&
        !l.id.startsWith('bg.stage5.') &&
        !l.id.startsWith('bg.reedwater.') &&
        !l.id.startsWith('bg.medicineroad.') &&
        // M36e: Stage 6's B10 areas.
        !l.id.startsWith('bg.stage6.') &&
        // M37d: The Vanishing Survey's places.
        !l.id.startsWith('bg.vanishing-survey.') &&
        // M38c: The Road Between's places.
        !l.id.startsWith('bg.road-between.') &&
        // M39b: the twelve Stage 7 places.
        !l.id.startsWith('bg.stage7.') &&
        // M35a: the training yard loads with the Academy (artPlan YARD_AREA).
        !l.id.startsWith('bg.academy.')
      )
        this.scene.load.image(l.id, l.url);
  }

  /**
   * M22: the Stage 2 area whose layers are drawn now (null: the arena's Stage 1 area). M28:
   * the stage and area, `stage2.road` or `stage3.basin`.
   */
  private s2area: string | null = null;
  /** M22: Stage 2 layer textures being loaded. */
  private readonly loading = new Set<string>();

  /** M22: whether a Stage 2 area's backdrop is drawn (its rooms then skip the greybox). */
  hasStage2Backdrop(): boolean {
    return this.s2area !== null && this.layers.length > 0;
  }

  /** Backdrop layers are still loading (the loading screen waits for them). */
  get backdropPending(): boolean {
    return this.loading.size > 0;
  }

  /** Loads an area's layers ahead of its first use (the run's plan, artPlan.ts). */
  requestArea(area: string): void {
    this.ensureStage2(area);
  }

  /**
   * M22: loads a Stage 2 area's layers on first use; the backdrop is rebuilt once they
   * arrive (until then the room's greybox shows).
   */
  private ensureStage2(area: string): void {
    const want = this.assets
      .layers()
      .filter((l) => l.id.startsWith(`bg.${area}.`))
      .filter((l) => !this.scene.textures.exists(l.id) && !this.loading.has(l.id));
    if (want.length === 0) return;
    for (const l of want) {
      this.loading.add(l.id);
      this.scene.load.image(l.id, l.url);
    }
    this.scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const l of want) this.loading.delete(l.id);
      this.key = '';
    });
    this.scene.load.start();
  }

  create(): void {
    this.world = this.scene.add.graphics().setDepth(7);
    this.hud = this.scene.add.graphics().setScrollFactor(0).setDepth(20);
    const style = {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '28px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 5,
    };
    this.title = this.scene.add.text(VIEW_W / 2, 14, '', style).setOrigin(0.5, 0);
    this.title.setScrollFactor(0).setDepth(21);
    this.bossName = this.scene.add.text(VIEW_W / 2, 64, '', { ...style, fontSize: '26px' });
    this.bossName.setOrigin(0.5, 0).setScrollFactor(0).setDepth(21);
    this.banner = this.scene.add
      .text(VIEW_W / 2, 420, '', {
        ...style,
        fontSize: '72px',
        fontStyle: 'bold',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22);
    this.objective = this.scene.add.text(VIEW_W / 2, 54, '', { ...style, fontSize: '22px' });
    this.objective.setOrigin(0.5, 0).setScrollFactor(0).setDepth(21);
    this.go = this.scene.add.text(VIEW_W - 40, 470, '', {
      ...style,
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#ffd166',
      strokeThickness: 8,
    });
    this.go.setOrigin(1, 0.5).setScrollFactor(0).setDepth(21);
    this.caption = this.scene.add.text(VIEW_W / 2, 200, '', {
      ...style,
      fontSize: '40px',
      fontStyle: 'bold',
      color: '#ffd166',
      strokeThickness: 8,
    });
    this.caption.setOrigin(0.5, 0).setScrollFactor(0).setDepth(21);
    this.soundText = this.scene.add.text(VIEW_W / 2, 1010, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '26px',
      color: '#ffe7a3',
      backgroundColor: '#000000aa',
      padding: { x: 10, y: 4 },
    });
    this.soundText.setOrigin(0.5, 1).setScrollFactor(0).setDepth(21);
    this.subtitle = this.scene.add.text(VIEW_W / 2, VIEW_H - 120, '', {
      ...style,
      fontSize: '30px',
      wordWrap: { width: 1500 },
      align: 'center',
    });
    this.subtitle.setOrigin(0.5, 1).setScrollFactor(0).setDepth(21);
    this.fade = this.scene.add.graphics().setScrollFactor(0).setDepth(30);
    for (let i = 0; i < 2; i += 1) {
      const sign = this.scene.add.text(0, 0, '', {
        ...style,
        fontSize: '30px',
        fontStyle: 'bold',
        color: i === 0 ? '#9fe8a8' : '#ffd166',
      });
      sign.setOrigin(1, 0.5).setDepth(21);
      this.signs.push(sign);
    }
    for (let i = 0; i < 2; i += 1) {
      const t = this.scene.add.text(0, 0, '', { ...style, fontSize: '30px', color: '#ffb020' });
      t.setScrollFactor(0).setDepth(21);
      this.warnTexts.push(t);
    }
  }

  /** M22: shows a sound caption for a moment (the newest replaces the last). */
  soundCaption(text: string, now: number): void {
    this.soundText.setText(text);
    this.soundUntil = now + 1400;
  }

  /**
   * Playtest M39b (Guo 2026-12-28): the foreground layer turns see-through while it covers a
   * hero, so a pillar, a plant or a shelf in front never hides the fighter. The layer's own
   * pixels are sampled down the hero's body; any opaque one fades the whole layer (eased).
   */
  private fadeForeground(bodies: readonly Fighter[], scrollX: number): void {
    fgShown.alpha = 1;
    fgShown.layers = 0;
    for (const l of this.layers) {
      if (l.name !== 'fg' || !l.obj.visible) continue;
      fgShown.layers += 1;
      const covered = bodies.some(
        (f) =>
          f.team === 'hero' && !f.ko && this.fgCovers(l, fxToPixels(f.x) - scrollX, f, scrollX),
      );
      const target = covered ? FG_SEE_THROUGH : 1;
      const a = l.obj.alpha;
      l.obj.setAlpha(Math.abs(target - a) < 0.02 ? target : a + (target - a) * 0.25);
      fgShown.alpha = Math.min(fgShown.alpha, l.obj.alpha);
    }
  }

  /** Any of a few points down the hero's body (screen x `sx`) falls on an opaque fg pixel. */
  private fgCovers(l: Layer, sx: number, f: Fighter, scrollX: number): boolean {
    const feet = fxToPixels(f.z) - fxToPixels(f.y);
    const tex = this.scene.textures;
    const key = l.obj.texture.key;
    for (const [dx, up] of FG_PROBES) {
      const x = sx + dx;
      const y = feet - up;
      let tx: number;
      let ty: number;
      if (l.obj instanceof Phaser.GameObjects.TileSprite) {
        const w = l.obj.texture.getSourceImage().width;
        tx = (((x / l.obj.tileScaleX + l.obj.tilePositionX) % w) + w) % w;
        ty = (y - l.obj.y) / l.obj.tileScaleY;
      } else {
        const left = l.obj.x - scrollX * l.obj.scrollFactorX;
        tx = (x - left) / l.obj.scaleX;
        ty = (y - l.obj.y) / l.obj.scaleY;
        // M39c: a mirrored copy of a repeated Stage 7 layer.
        if (l.obj.flipX) tx = l.obj.width - tx;
      }
      if (tx < 0 || ty < 0) continue;
      const alpha = tex.getPixelAlpha(Math.floor(tx), Math.floor(ty), key);
      if (alpha !== null && alpha !== undefined && alpha > 96) return true;
    }
    return false;
  }

  /** M18: a greenhouse room draws its own greybox room, so the arena's layers stay hidden. */
  setBackdropVisible(on: boolean): void {
    // The decorative foreground follows the quality setting (update); only hiding touches it.
    for (const l of this.layers) if (!on || l.name !== 'fg') l.obj.setVisible(on);
  }

  /** Boss state for the sprite picker (null outside a boss arena). */
  bossView(enc: Encounter | null, bodies: readonly Fighter[], frame: number): BossView | undefined {
    const b = enc?.boss;
    if (!b) return undefined;
    const prof = this.bossProfile(enc, bodies);
    const boss = bodies.find((x) => x.id === b.id);
    const ph = prof?.phases[b.phase];
    // M19 looks: the phase's, Scorched Claim's once tried, captured last.
    const look =
      b.capture > 0 ? 4 : ph?.scorch && b.scorch !== 0 ? ph.scorch.look : (ph?.look ?? 1);
    return {
      id: b.id,
      phase: b.phase,
      stagger: b.stagger,
      shift: b.shift,
      shiftFrames: prof?.transition.shift ?? 90,
      look,
      capture: b.capture,
      captureAge: frame - b.captureAt,
      withdrawing:
        b.shift > 0 && boss !== undefined && bossWithdrawsAfter(enc.arena, boss, b.phase),
      ...(b.brandt ? { brandt: b.brandt, frame } : {}),
    };
  }

  /** The boss profile of the encounter's boss (its own kit, not the first boss's). */
  private bossProfile(enc: Encounter | null, bodies: readonly Fighter[]) {
    const b = enc?.boss;
    if (!b) return undefined;
    const f = bodies.find((x) => x.id === b.id);
    return f ? PROFILES[f.hero]?.boss : PROFILES.find((p) => p?.boss)?.boss;
  }

  /** Per render frame: backdrop for this arena, camera, HUD. */
  update(
    enc: Encounter | null,
    bodies: readonly Fighter[],
    frame: number,
    stageWidth: number,
    quality: QualityLevel = 'high',
    run: StageRun | null = null,
    /** M22: the Stage 2 area of the room or corridor being played (its own art); M28: as
     * `stage2.<area>` or `stage3.<area>`. */
    stage2Area: string | null = null,
    /** M37d: the sim's exit test (the snapshot's `exitOpen`). */
    simExitOpen = true,
  ): void {
    const arena = enc ? ARENAS[enc.arena] : undefined;
    // Keyed by what is drawn, so the camera locks of one stage beat share one backdrop.
    const key = stage2Area
      ? `${stage2Area}/${stageWidth}`
      : arena
        ? `${arena.area}/${arena.backdrop}/${arena.width}`
        : 'lab';
    if (key !== this.key) {
      this.s2area = stage2Area;
      if (stage2Area) this.ensureStage2(stage2Area);
      this.rebuild(arena, stageWidth);
      // A new room starts where its view is; only moves inside one room are eased.
      if (enc) this.camX = fxToPixels(enc.viewMin);
      this.key = key;
    }
    const cam = this.scene.cameras.main;
    if (enc) {
      const target = fxToPixels(enc.viewMin);
      // Ease toward the simulation's view so a wave change or a hero going down never snaps
      // the screen (the step is capped, see cameraFollow.ts).
      this.camX = followCamera(this.camX, target);
      cam.setScroll(Math.round(this.camX), 0);
    } else {
      this.camX = 0;
      cam.setScroll(0, 0);
    }
    // M8 Auto Quality: medium drops the decorative foreground; low also holds the far and
    // middle backdrops still. The floor, bodies, telegraphs and HUD are never reduced.
    // The camera bounds assume zoom around the centre; the reduced resolution zooms from
    // the corner, and the simulation's view already keeps the camera inside the stage.
    if (cam.zoom !== 1) cam.removeBounds();
    else if (!cam.useBounds) cam.setBounds(0, 0, Math.max(VIEW_W, this.boundsWidth), VIEW_H);
    const still = quality === 'low' || quality === 'minimal';
    for (const l of this.layers) {
      if (l.name === 'fg') l.obj.setVisible(quality === 'high');
      const frozen = still && (l.name === 'far' || l.name === 'mid');
      if (l.obj instanceof Phaser.GameObjects.TileSprite) {
        // Tiled layers stay on screen and scroll their texture at the layer's rate.
        // (Scroll factor 0 on x: the tile sprite stays on screen; only its texture moves.)
        if (!frozen) l.obj.tilePositionX = (cam.scrollX * l.factor) / l.obj.tileScaleX;
      } else if (l.name === 'far' || l.name === 'mid') {
        l.obj.setScrollFactor(frozen ? 0 : l.factor, 1);
      }
    }
    this.fadeForeground(bodies, cam.scrollX);
    if (this.soundUntil > 0 && this.scene.time.now > this.soundUntil) {
      this.soundText.setText('');
      this.soundUntil = 0;
    }
    this.drawHud(enc, bodies, frame);
    this.drawStage(run, frame, simExitOpen);
  }

  /**
   * M9 stage HUD on the canvas: stage, beat and continues, the objective, banners for the
   * beat title, a cleared lock, defeat and the river, the GO arrow and the beat fade.
   */
  private drawStage(run: StageRun | null, frame: number, simExitOpen = true): void {
    this.fade.clear();
    if (!run) {
      this.objective.setText('');
      this.go.setText('');
      return;
    }
    const def = STAGES[run.stage]!;
    const beat = def.beats[run.beat]!;
    const diff = DIFFICULTIES[run.difficulty]!;
    const bk = `stage.${def.id}.beat.${beat.id}`;
    const beatName = dt(`${bk}.name`, beat.name);
    // M30: a stage file that is not a campaign stage (Storm over Qinglan) shows its name.
    const head = /^stage\d+$/.test(def.id)
      ? `${S('stage')} ${def.id.slice(5)}`
      : dt(`stage.${def.id}.name`, def.name);
    this.title.setText(
      `${head} · ${S('beat')} ${run.beat + 1}/${def.beats.length}: ${beatName} · ${difficultyName(diff.id)} · ${S('continues')} ${run.continues}`,
    );
    const workers = run.workers.length
      ? ` · ${S('workers')} ${run.workers.filter((w) => w.state !== 0).length}/${run.workers.length}`
      : '';
    this.objective.setText(
      run.phase === RunPhase.Complete ? '' : `${dt(`${bk}.objective`, beat.objective)}${workers}`,
    );
    // The boss bar takes the line under the title while the Commander fights.
    this.objective.setVisible(this.bossName.text === '');
    const e = run.event;
    const age = frame - e.frame;
    let banner = '';
    let color = '#ffffff';
    if (run.phase === RunPhase.Defeat) {
      banner = `${S('defeated')}
${run.continues > 0 ? S('continueLeft').replace('{n}', String(run.continues)) : S('noContinues')}`;
      color = '#ff6b6b';
    } else if (run.phase === RunPhase.Complete) {
      banner = S('complete');
      color = '#7ddc7d';
    } else if (e.kind === RunEvent.RiverRestored && age < 180) {
      banner = S('riverRestored');
      color = '#8fe3ff';
    } else if (e.kind === RunEvent.EvidenceReady && age < 180) {
      banner = t('m20.evidenceReady');
      color = '#ffd166';
    } else if (e.kind === RunEvent.BranchEnd && age < 150) {
      banner = t(e.detail === BranchOutcome.Completed ? 'm20.branch.1' : 'm20.branch.2');
      color = e.detail === BranchOutcome.Completed ? '#7ddc7d' : '#ffb36b';
    } else if (e.kind === RunEvent.BeatStart && age < 120 && run.phase !== RunPhase.Transition) {
      banner = `${S('beat')} ${run.beat + 1} · ${beatName}`;
    } else if (e.kind === RunEvent.LockClear && age < 60) {
      banner = S('lockClear');
      color = '#7ddc7d';
    }
    this.banner.setText(banner);
    this.banner.setColor(color);
    this.banner.setAlign('center');
    // GO: the way on to the right is free (the next lock or the exit).
    const ahead =
      run.phase === RunPhase.Walk &&
      run.workers.every((w) => w.state !== 0) &&
      (run.locksDone < lockCount(beat) || exitOpenRun(run)) &&
      // M37d (Guo): in the Survey the arrow waits for the sim's whole exit test (every case
      // verified in the Depot, nothing carried, every item tagged).
      (!run.journey?.vsr || run.locksDone < lockCount(beat) || simExitOpen) &&
      // M39e playtest (Guo 2026-12-28): in Stage 7 too (GO showed while the witnesses waited).
      (!run.journey?.hlr || run.locksDone < lockCount(beat) || simExitOpen);
    const blink = Math.floor(frame / 20) % 2 === 0;
    this.go.setText(ahead && blink && banner === '' ? `${S('go')} →` : '');
    // M20: a two-way exit names both lanes (the optional branch above, the spine below).
    const signs = ahead && exitOpenRun(run) && beat.next.length === 2;
    this.signs.forEach((sign, i) => {
      const next = def.beats[beat.next[i] ?? -1];
      if (!signs || !next) {
        sign.setText('');
        return;
      }
      const name = dt(`stage.${def.id}.beat.${next.id}.name`, next.name);
      sign.setText(t(i === 0 ? 'm20.sign.branch' : 'm20.sign.main', { name }));
      sign.setPosition(beat.width - 60, i === 0 ? 690 : 900);
    });
    if (run.phase === RunPhase.Transition) {
      const t = frame - run.phaseFrame;
      const half = def.rules.transition / 2;
      const a = t < half ? t / half : Math.max(0, 1 - (t - half) / half);
      this.fade.fillStyle(0x000000, Math.min(1, a));
      this.fade.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  private rebuild(arena: (typeof ARENAS)[number] | undefined, stageWidth: number): void {
    for (const l of this.layers) l.obj.destroy();
    this.layers = [];
    this.beeped.clear();
    const cam = this.scene.cameras.main;
    this.boundsWidth = stageWidth;
    cam.setBounds(0, 0, Math.max(VIEW_W, stageWidth), VIEW_H);
    const s2 = this.s2area;
    if (!arena && !s2) return;
    const id = (layer: string) => (s2 ? `bg.${s2}.${layer}` : `bg.stage1.${arena!.area}.${layer}`);
    const has = (layer: string) =>
      this.assets.layer(id(layer)) !== undefined && this.scene.textures.exists(id(layer));
    if (!s2 && arena?.backdrop === 'plate' && has('plate')) {
      const meta = this.assets.layer(id('plate'))!.layer;
      const scale = Math.max(VIEW_W / meta.w, VIEW_H / meta.h);
      // The plate's floor line meets the walkable band's top edge.
      // M34a: a plate may set its own floor line (the Medicine Road tunnel, `plateFloor`).
      const y = FLOOR_TOP - meta.h * plateFloor(arena?.area) * scale;
      const img = this.scene.add.image(0, Math.min(0, y), id('plate')).setOrigin(0, 0);
      img.setScale(Math.max(scale, stageWidth / meta.w));
      img.setScrollFactor(1).setDepth(0.05);
      this.layers.push({ obj: img, factor: 1, name: 'plate' });
      return;
    }
    const range = Math.max(0, stageWidth - VIEW_W);
    /**
     * A layer: seamless (`_tiled`) art repeats across the arena at its parallax rate; a
     * single image is scaled to cover the view, and scrolls only as far as it reaches.
     */
    const layer = (
      name: 'far' | 'mid' | 'floor' | 'fg',
      y: number,
      h: number,
      scale: number,
      depth: number,
    ) => {
      const meta = this.assets.layer(id(name))?.layer;
      if (!meta || !has(name)) return;
      if (meta.tiled) {
        const t = this.scene.add.tileSprite(0, y, VIEW_W, h, id(name));
        t.setOrigin(0, 0).setScrollFactor(0, 1).setDepth(depth);
        t.setTileScale(scale, scale);
        this.layers.push({ obj: t, factor: PARALLAX[name], name });
        return;
      }
      const s = Math.max(scale, VIEW_W / meta.w);
      const spare = meta.w * s - VIEW_W;
      // Guo 2026-12-28 (M39c): a Stage 7 room wider than its picture held the floor and the
      // middle layer still (one picture, nothing left to scroll), so a hero walking right looked
      // stuck in the middle of the screen. There the picture repeats, every other copy mirrored
      // so the joins meet, and each layer scrolls at its parallax rate. Never the foreground:
      // repeated, its pillars and walls landed in front of the room's machines (Guo, second
      // round: a wall over the archive lift door). Guo 2027-01-01 (M41d): Random Operations
      // borrows places from every stage in rooms up to 3600 px wide, and there the earlier
      // stages' pictures stood still the same way, so the repeat now holds for every place.
      if (name !== 'fg' && range > 0 && spare < range * PARALLAX[name]) {
        const w = meta.w * s;
        const need = VIEW_W + range * PARALLAX[name];
        for (let i = 0; i * w < need; i += 1) {
          const img = this.scene.add
            .image(i * w, y, id(name))
            .setOrigin(0, 0)
            .setScale(s);
          img.setFlipX(i % 2 === 1);
          img.setScrollFactor(PARALLAX[name], 1).setDepth(depth);
          if (name === 'floor') img.setCrop(0, 0, meta.w, h / s);
          this.layers.push({ obj: img, factor: PARALLAX[name], name });
        }
        return;
      }
      const factor = range > 0 ? Math.min(PARALLAX[name], spare / range) : 0;
      const img = this.scene.add.image(0, y, id(name)).setOrigin(0, 0).setScale(s);
      img.setScrollFactor(factor, 1).setDepth(depth);
      if (name === 'floor') img.setCrop(0, 0, meta.w, h / s);
      this.layers.push({ obj: img, factor, name });
    };
    const far = this.assets.layer(id('far'))?.layer;
    if (far) layer('far', 0, VIEW_H, VIEW_H / far.h, 0.01);
    const mid = this.assets.layer(id('mid'))?.layer;
    if (mid) {
      const s = mid.tiled ? 1.15 : Math.max(1.15, VIEW_W / mid.w);
      layer('mid', MID_BASE - mid.bottom * s, VIEW_H, s, 0.02);
    }
    if (this.assets.layer(id('floor'))) layer('floor', FLOOR_TOP, VIEW_H - FLOOR_TOP, 0.55, 0.03);
    // Playtest M40b (Guo 2026-12-29): Stage 7 and Stage 8 draw no foreground layer at all; its
    // pillars, balconies, lamps, lanterns and side furniture covered the fight (lesson AZ7).
    const bare = s2?.startsWith('stage7.') || s2?.startsWith('stage8.');
    const fg = bare ? undefined : this.assets.layer(id('fg'))?.layer;
    if (fg) layer('fg', VIEW_H - fg.h, fg.h, 1, 15);
  }

  private drawHud(enc: Encounter | null, bodies: readonly Fighter[], frame: number): void {
    const g = this.hud;
    const w = this.world;
    g.clear();
    w.clear();
    if (!enc) {
      this.title.setText('');
      this.bossName.setText('');
      this.banner.setText('');
      this.caption.setText('');
      this.subtitle.setText('');
      for (const t of this.warnTexts) t.setVisible(false);
      for (const t of this.tags.values()) t.setVisible(false);
      this.hideWinch();
      return;
    }
    const arena = ARENAS[enc.arena]!;
    const diff = DIFFICULTIES[enc.difficulty]!;
    const waves = arena.waves.length;
    const left = bodies.filter((b) => b.team === 'enemy' && !b.ko && !nonCombatant(b)).length;
    // M41b: an operation names its objective and place; its waves are on the act banner.
    const ops = arena.id.startsWith('ops-arena.');
    this.title.setText(
      ops
        ? `${t(guardShown.on ? 'ops.objective.safeguard' : 'ops.objective.defeat')} · ${dt(`ops.arena.${arena.id.slice('ops-arena.'.length)}`, arena.name)} · ${difficultyName(diff.id)}`
        : `${arenaName(arena)} · ${difficultyName(diff.id)} · ${A('wave')} ${Math.max(1, enc.wave + 1)}/${waves} · ${left} ${A('left')}`,
    );
    // A stage lock's boss bar goes once the lock is cleared (the Commander has surrendered).
    if (arena.stage && enc.result !== 0) this.bossName.setText('');
    else this.drawBoss(enc, bodies);
    // The winch ring and its crank pips go with the boss bar once the lock is cleared, so
    // after the surrender the only floor marker is the evidence crate's glow.
    if (!(arena.stage && enc.result !== 0)) this.drawDevices(enc, bodies);
    else this.hideWinch();
    this.drawWarnings(enc, bodies, frame);
    this.drawTags(enc, bodies);
    this.drawM19(enc, bodies, frame);
    const result = enc.result === 1 ? A('cleared') : enc.result === 2 ? A('defeated') : '';
    // Stage beats (M9) draw their own banners in drawStage.
    if (arena.stage) {
      this.banner.setText('');
      return;
    }
    this.banner.setText(result ? `${result}\n${A('restart')}` : '');
    this.banner.setColor(enc.result === 1 ? '#7ddc7d' : '#ff6b6b');
    this.banner.setAlign('center');
  }

  /** M36d: the portrait left of the boss bar (shell art, not a manifest sheet). */
  private drawPortrait(id: string | null): void {
    if (!id) {
      this.portrait?.setVisible(false);
      return;
    }
    const key = `portrait-${id}`;
    if (!this.scene.textures.exists(key)) {
      if (!this.scene.load.isLoading()) {
        this.scene.load.image(key, `art/shell/${key}.webp`);
        this.scene.load.start();
      }
      return;
    }
    if (!this.portrait) {
      this.portrait = this.scene.add.image(300, 126, key).setScrollFactor(0).setDepth(21);
      this.portrait.setDisplaySize(96, 96);
    }
    this.portrait.setVisible(true);
  }

  /** Boss bar: Health with phase ticks, Resolve below it, carryover and STAGGER. */
  private drawBoss(enc: Encounter, bodies: readonly Fighter[]): void {
    const b = enc.boss;
    const f = b ? bodies.find((x) => x.id === b.id) : undefined;
    const prof = this.bossProfile(enc, bodies);
    if (!b || !f || !prof) {
      this.bossName.setText('');
      this.portrait?.setVisible(false);
      return;
    }
    const g = this.hud;
    // M36d (§19): Brandt's bar shows his portrait and his Defense (Combo Breakers cost it).
    const brandt = !!b.brandt;
    this.drawPortrait(brandt ? 'brandt' : null);
    const x = 360;
    const y = 104;
    const width = 1200;
    g.fillStyle(0x000000, 0.6);
    g.fillRect(x - 4, y - 4, width + 8, 46);
    g.fillStyle(0x3a1d1d, 1);
    g.fillRect(x, y, width, 22);
    // M28: a boss who surrendered (Resolve broken at the surrender line) is beaten: his
    // Health bar empties instead of keeping the Health he had left (Guo 2026-11-25).
    const health = b.capture > 0 ? 0 : f.health;
    g.fillStyle(0xd94b4b, 1);
    g.fillRect(x, y, (width * health) / f.maxHealth, 22);
    // Stored carryover (damage past the phase floor, applied when the next phase starts).
    if (b.carry > 0 && b.capture === 0) {
      g.fillStyle(0xffb3b3, 0.8);
      const at = (width * f.health) / f.maxHealth;
      g.fillRect(x + at - (width * b.carry) / f.maxHealth, y, (width * b.carry) / f.maxHealth, 22);
    }
    g.fillStyle(0xffffff, 1);
    for (const ph of prof.phases)
      if (ph.from < 100) g.fillRect(x + (width * ph.from) / 100 - 2, y - 6, 4, 34);
    const resolveW = b.resolveMax > 0 ? (width * b.resolve) / b.resolveMax : 0;
    g.fillStyle(0x223344, 1);
    g.fillRect(x, y + 28, width, 10);
    g.fillStyle(b.stagger > 0 ? 0xffd166 : 0x7df9ff, 1);
    g.fillRect(
      x,
      y + 28,
      b.stagger > 0 ? (width * b.stagger) / prof.stagger.duration : resolveW,
      10,
    );
    if (brandt) {
      g.fillStyle(0x000000, 0.6);
      g.fillRect(x - 4, y + 42, width + 8, 14);
      g.fillStyle(0x2a2a1a, 1);
      g.fillRect(x, y + 44, width, 8);
      g.fillStyle(0xf2e27a, 1);
      g.fillRect(x, y + 44, (width * Math.max(0, f.defense)) / DEFENSE.max, 8);
    }
    const phase = prof.phases[b.phase]!;
    const state =
      b.stagger > 0
        ? ` · ${A('stagger')}`
        : b.shift > 0
          ? ` · ${A('phaseShift')}`
          : b.pending
            ? ` · ${A('phaseQueued')}`
            : '';
    const kit = ENEMIES[f.hero]!;
    // M19: the armed phase's gun (rounds left, or how it was lost).
    // M27: a melee armed phase (Garran's Hookstaff) names the weapon, held or lost.
    const armedDef = phase.armed ? WEAPONS.find((w) => w.id === phase.armed) : undefined;
    const melee = armedDef && armedDef.class !== 'firearm';
    const gun = melee
      ? ` · ${dt(`weapon.${armedDef.id}.name`, armedDef.name)}${f.item !== 0 ? '' : ` (${t(armedDef.bossOnly ? 'm32.armed.evidence' : 'm27.armed.loose')})`}`
      : phase.armed
        ? b.gunLost > 0
          ? ` · ${t(`m19.gun.${b.gunLost}` as TextId)}`
          : f.item !== 0
            ? ` · ${b.gunAmmo} ${t('m19.rounds')}`
            : ` · ${t('m19.gun.0')}`
        : '';
    this.bossName.setText(
      `${dt(`enemy.${kit.id}.name`, kit.name)} · ${A('phase')} ${b.phase + 1}: ${dt(`enemy.${kit.id}.phase.${b.phase}`, phase.name)} · ${A('resolve')} ${b.resolve}/${b.resolveMax}${state}${gun}`,
    );
    this.bossName.setColor(b.stagger > 0 ? '#ffd166' : '#ffffff');
  }

  /**
   * M19 captions: the last encounter event for a few seconds (calls, Control Breach steps,
   * the reserve, the gun, Scorched Claim, capture), the warned reserve edge, a call's
   * raised-arm marker, and Tomas Rell's subtitles in Marek's room.
   */
  private drawM19(enc: Encounter, bodies: readonly Fighter[], frame: number): void {
    const e = enc.event;
    const age = frame - e.frame;
    let text = '';
    const leader = enc.boss ? bodies.find((x) => x.id === enc.boss!.id) : undefined;
    if (e.kind !== EncEvent.None && age < CAPTION_FRAMES)
      text = eventCaption(e.kind, e.b, leader ? (ENEMIES[leader.hero]?.id ?? '') : '');
    this.caption.setText(text);
    // The warned reserve entry: an arrow at that edge until the enemy steps in.
    if (enc.entryKit >= 0) {
      const x = fxToPixels(enc.entryX);
      const z = fxToPixels(enc.entryZ);
      const w = this.world;
      w.fillStyle(0xffb020, (frame >> 3) % 2 === 0 ? 0.9 : 0.4);
      const dir = x < fxToPixels(enc.viewMin) + 400 ? 1 : -1;
      w.fillTriangle(x, z - 200, x + dir * 70, z - 240, x + dir * 70, z - 160);
    }
    // Tomas's lines (subtitles) on Marek's entrance, the gun's loss, Scorched Claim, capture.
    const b = enc.boss;
    let line = '';
    // M27: only Marek's fight has Tomas's lines (not Garran's).
    const bossBody = b ? bodies.find((x) => x.id === b.id) : undefined;
    if (b && bossBody && ENEMIES[bossBody.hero]?.id === 'marek') {
      const tomas = TOMAS_LINE[e.kind];
      if (tomas && age < SUBTITLE_FRAMES) line = tomas;
      else if (enc.wave === 0 && frame - enc.start < SUBTITLE_FRAMES + 30 && b.phase === 0)
        line = 'm19.tomas.entry';
    }
    this.subtitle.setText(line ? `${t('m19.tomas.name')}: ${t(line as TextId)}` : '');
  }

  /**
   * Device progress pips at the device (the winch), counted cranks, never time. The Stage 1
   * winch has no winch in its plate, so a handwheel stands on the ring and a label names
   * it and counts the cranks (Guo, 18 Nov: the bare yellow ring read as a leftover).
   */
  private drawDevices(enc: Encounter, bodies: readonly Fighter[]): void {
    const w = this.world;
    const boss = enc.boss ? bodies.find((x) => x.id === enc.boss!.id) : undefined;
    const ownWinch = boss !== undefined && ENEMIES[boss.hero]?.id === 'commander';
    let shown = false;
    for (const d of enc.devices) {
      // M32a: the Broken Wagon's pin is the wagon itself (drawn by the stage); its winch
      // ring and crank pip read as an empty oval and a stray dot (Guo 2026-12-06).
      if (!d.active || d.kind === 'broken-wagon') continue;
      // M33a: Cassian's emergency gate is his to work, never a hero's: no crank pip, and the
      // ring goes once he is down (its words are drawn by the M33 view; Guo 2026-12-13).
      const gate = d.kind === 'emergency-gate';
      if (gate && boss?.ko) continue;
      const x = fxToPixels(d.x);
      const z = fxToPixels(d.z);
      // The winch spot on the floor and its cranks.
      w.lineStyle(6, 0xffb020, 0.9);
      w.strokeEllipse(x, z, 220, 50);
      for (let i = 0; i < (gate ? 0 : d.count); i += 1) {
        w.fillStyle(i < d.progress ? 0xffb020 : 0x333333, 1);
        w.lineStyle(3, 0x000000, 1);
        w.fillCircle(x - (d.count - 1) * 22 + i * 44, z - 330, 15);
        w.strokeCircle(x - (d.count - 1) * 22 + i * 44, z - 330, 15);
      }
      if (!ownWinch || d.kind !== 'winch' || shown) continue;
      shown = true;
      this.showWinch(x, z, d.progress, d.count);
    }
    if (!shown) this.hideWinch();
  }

  private showWinch(x: number, z: number, progress: number, count: number): void {
    if (!this.winchWheel && this.scene.textures.exists('prop.handwheel')) {
      const meta = this.assets.sheet('prop.handwheel')?.sheet;
      this.winchWheel = this.scene.add.sprite(0, 0, 'prop.handwheel', 1);
      this.winchWheel.setOrigin(0.5, meta ? meta.ground / meta.cell : 1).setScale(0.55);
    }
    // Just behind the boss, who cranks it from its left (fighters draw at 1 + z / 2000).
    this.winchWheel
      ?.setVisible(true)
      .setPosition(x + 20, z)
      .setDepth(1 + z / 2000 - 0.002);
    if (!this.winchLabel) {
      this.winchLabel = this.scene.add.text(0, 0, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#000000',
        strokeThickness: 5,
      });
      this.winchLabel.setOrigin(0.5, 1).setDepth(21);
    }
    this.winchLabel
      .setVisible(true)
      .setPosition(x, z - 355)
      .setText(`${A('winch')} ${progress}/${count}`);
  }

  private hideWinch(): void {
    this.winchWheel?.setVisible(false);
    this.winchLabel?.setVisible(false);
  }

  /**
   * Off-screen warnings: an arrow and a word at the screen edge, and a short beep, while
   * an off-screen-capable attack shows its warning (visual and audio, never colour alone).
   */
  private drawWarnings(enc: Encounter, bodies: readonly Fighter[], frame: number): void {
    const g = this.hud;
    let n = 0;
    // The screen as drawn: the camera may still be panning toward the simulation's view.
    const viewMin = Math.round(this.camX);
    const viewMax = viewMin + fxToPixels(enc.viewMax - enc.viewMin);
    for (const e of bodies) {
      if (e.team !== 'enemy' || e.warnUntil <= frame) {
        this.beeped.delete(e.id);
        continue;
      }
      const x = fxToPixels(e.x);
      const side = x < viewMin + 80 ? -1 : x > viewMax - 80 ? 1 : 0;
      const ex = side === -1 ? 30 : side === 1 ? VIEW_W - 30 : x - viewMin;
      const ey = fxToPixels(e.z) - 150;
      const pulse = 0.6 + 0.4 * Math.abs(Math.sin(frame / 5));
      g.fillStyle(0xffb020, pulse);
      const dir = side === 0 ? 1 : side;
      g.fillTriangle(ex + dir * 26, ey, ex - dir * 18, ey - 30, ex - dir * 18, ey + 30);
      const t = this.warnTexts[n];
      if (t) {
        t.setText(`⚠ ${A('incoming')}`);
        t.setOrigin(side === 1 ? 1 : 0, 0.5);
        t.setPosition(side === 1 ? ex - 40 : ex + 40, ey);
        t.setVisible(true);
      }
      n += 1;
      if (!this.beeped.has(e.id)) {
        this.beeped.add(e.id);
        this.beep(side);
      }
    }
    for (let i = n; i < this.warnTexts.length; i += 1) this.warnTexts[i]!.setVisible(false);
  }

  /** Above each enemy: a Health bar, and the group telegraph or the defense it plans. */
  private drawTags(enc: Encounter, bodies: readonly Fighter[]): void {
    const w = this.world;
    const keep = new Set<number>();
    for (const e of bodies) {
      if (e.team !== 'enemy' || !PROFILES[e.hero]) continue;
      if (enc.boss?.id === e.id) continue;
      keep.add(e.id);
      const x = fxToPixels(e.x);
      const top = fxToPixels(e.z) - 375;
      if (!e.ko && !nonCombatant(e)) {
        w.fillStyle(0x222222, 0.85);
        w.fillRect(x - 50, top, 100, 8);
        w.fillStyle(0xd94b4b, 1);
        w.fillRect(x - 50, top, (100 * e.health) / e.maxHealth, 8);
      }
      let t = this.tags.get(e.id);
      if (!t) {
        t = this.scene.add.text(0, 0, '', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 5,
        });
        t.setOrigin(0.5, 1).setDepth(13);
        this.tags.set(e.id, t);
      }
      const group = e.aiMode === AiMode.Group || (e.threatFlags & Threat.Group) !== 0;
      const text = group
        ? A('teamAttack')
        : e.state === MoveState.Flee
          ? A('flee')
          : e.state === MoveState.Surrender
            ? A('surrender')
            : '';
      t.setText(text);
      t.setColor(group ? '#ff9a3c' : '#dddddd');
      t.setPosition(x, top - 6);
      t.setVisible(text !== '');
    }
    for (const [id, t] of this.tags) {
      if (keep.has(id)) continue;
      t.destroy();
      this.tags.delete(id);
    }
  }

  /** A short two-tone beep panned toward the warning's side. */
  private beep(side: number): void {
    try {
      this.audio ??= new AudioContext();
      const ctx = this.audio;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner();
      pan.pan.value = side * 0.8;
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(660, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(Math.max(0.0001, 0.12 * presentation.effects), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain).connect(pan).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    } catch {
      // No audio device: the arrow and the word still warn.
    }
  }
}
