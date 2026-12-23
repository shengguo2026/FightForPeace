import { can } from '../system/probe';
import { signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  AssetRegistry,
  type CinematicDef,
  type PromptContext,
  CinematicPlayer,
  type Locale,
  MOTIFS,
  type ShotDef,
  type StoryState,
  narrationStep,
  resolveCinematic,
  stillMix,
} from '@ffp/platform';
import { locale, t, tIn, type TextId } from '../text/i18n';
import { useNav } from '../shell/hooks';
import { PromptText } from '../ui/InputPrompt';
import { audio } from './audio';
import { hush, narrate, speaking, type VoiceSettings } from './narration';

const assets = new AssetRegistry();

/**
 * M28: a story moment as a picture-in-picture over the fight (The Prepared Route): the
 * still sequence of its shot at `ms` (game time) with its subtitle. The fight never stops,
 * so co-op and Wi-Fi stay in step; it never takes input.
 */
export function StoryPip({ shot, ms }: { shot: ShotDef; ms: number }) {
  const mix = stillMix(shot, ms);
  const start = assets.url(shot.still);
  const end = shot.end ? assets.url(shot.end) : undefined;
  const cue = shot.cues.find((c) => ms >= c.at && ms < c.until);
  const fade = Math.min(1, ms / 300, (shot.ms - ms) / 300);
  const pic = (url: string | undefined, opacity: number, id: string) =>
    url ? (
      <img
        src={url}
        alt=""
        data-testid={id}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity,
          transform: `scale(${mix.zoom.toFixed(4)})`,
        }}
      />
    ) : null;
  return (
    <div
      data-testid="story-pip"
      data-shot={shot.id}
      style={{
        position: 'absolute',
        right: '16px',
        top: '120px',
        width: 'min(34vw, 520px)',
        opacity: Math.max(0, fade),
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          aspectRatio: '16 / 9',
          overflow: 'hidden',
          borderRadius: '6px',
          border: '2px solid rgba(255,255,255,0.5)',
          background: '#000',
        }}
      >
        {pic(start, 1, 'story-pip-start')}
        {pic(end, mix.end, 'story-pip-end')}
      </div>
      {cue ? (
        <div
          class="ffp-caption"
          data-testid="story-pip-line"
          style={{ marginTop: '6px', fontSize: '17px', textAlign: 'left' }}
        >
          {cue.speaker ? <b>{t(cue.speaker as TextId)}: </b> : null}
          {t(cue.text as TextId)}
        </div>
      ) : null}
    </div>
  );
}

/** The cinematic on screen (music and tests read it), or null. */
export const activeCinematic = signal<{
  id: string;
  player: CinematicPlayer<Locale>;
  /** Clips with their own soundtrack are playing (the score stays out of the way). */
  video: boolean;
  music?: { cue: string; state: string };
} | null>(null);

/**
 * M13 cinematic screen: the shots of a cinematic as video clips (WebM, MP4 fallback)
 * with the approved still behind each one, or as the stills alone (setting, missing
 * clip or a clip that fails to load), localized subtitles latched per cue, and pause,
 * next and skip by mouse, keyboard or gamepad. The player's own clock drives timing,
 * so both modes tell the same story at the same pace.
 */
export function Cinematic({
  def,
  state = {},
  stills,
  speakerLabels,
  ctx,
  testId,
  onDone,
  voice,
  title,
  onSkipAll,
  overlay,
  onSkipped,
}: {
  def: CinematicDef;
  state?: StoryState;
  stills: boolean;
  speakerLabels: boolean;
  ctx: PromptContext;
  testId: string;
  onDone: () => void;
  /** M22: speak each line (voice files or the temporary system voice; subtitles always). */
  voice?: VoiceSettings;
  /** M22: the chapter's localized title (multi-chapter sequences). */
  title?: string;
  /** M22: skips every remaining chapter of a sequence. */
  onSkipAll?: () => void;
  /**
   * M36a: labels the game draws over a shot's picture (the five blank documents of the Stage 6
   * evidence insert), by shot id; nothing for other shots.
   */
  overlay?: (shotId: string) => ComponentChildren;
  /** M36d: called before onDone when the player skipped it (the game shows a recap). */
  onSkipped?: () => void;
}) {
  const player = useMemo(
    () => new CinematicPlayer<Locale>(resolveCinematic(def, MOTIFS, state)),
    // The state is read once: a cinematic does not change shots while it plays.
    [def],
  );
  const [, setTick] = useState(0);
  const failed = useRef(new Set<string>());
  const video = useRef<HTMLVideoElement>(null);
  const finished = useRef(false);
  /** M31c: the shot on screen is a clip with its own sound (it keeps its own clock). */
  const soundClip = useRef(false);
  /** M31c: the player is held for a line still being spoken (a muted clip waits too). */
  const holding = useRef(false);
  const finish = (skipped = false) => {
    if (finished.current) return;
    finished.current = true;
    if (skipped && !player.done) onSkipped?.();
    player.skip();
    // Clear at once: a deferred effect of this screen must not outlive it (music, tests).
    if (activeCinematic.value?.player === player) activeCinematic.value = null;
    onDone();
  };
  useNav(
    () => finish(true),
    (e) => {
      if (e.confirm) player.next();
      else if (e.back) finish(true);
      else if (e.dir === 'down' || e.dir === 'up') player.togglePause();
      else return true;
      setTick((n) => n + 1);
      return true;
    },
  );
  useLayoutEffect(() => {
    let last = performance.now();
    let id = 0;
    let waited = 0;
    let waitKey = '';
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      // M28: a still picture waits for its line to be spoken to the end (paused or skipped
      // shots are not held). M31c: so does a muted clip, or a clip shown as its stills (the
      // last line of A Road Chosen Freely was cut off); only a clip with its own sound keeps
      // its own clock.
      const f = player.frame();
      const cue =
        voice && f && !f.paused && !soundClip.current ? player.subtitle(locale.value) : null;
      const key = cue && f ? `${f.index}:${cue.cue.at}` : '';
      if (key !== waitKey) {
        waitKey = key;
        waited = 0;
      }
      const step = f
        ? narrationStep(dt, f.time, cue ? cue.cue.until : null, speaking(), waited)
        : dt;
      if (step < dt) waited += dt - step;
      holding.current = step < dt;
      player.advance(step);
      if (player.done) {
        finish();
        return;
      }
      setTick((n) => (n + 1) % 1_000_000);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [player]);
  const frame = player.frame();
  const shot = frame?.shot;
  const clip =
    shot?.clip && !stills && can('videoCinematics') && !failed.current.has(shot.clip)
      ? assets.video(shot.clip)
      : undefined;
  soundClip.current = !!clip?.video.audio;
  useEffect(() => {
    if (finished.current) return;
    activeCinematic.value = {
      id: def.id,
      player,
      video: !!clip?.video.audio,
      ...(def.music ? { music: def.music } : {}),
    };
  }, [def, player, !!clip?.video.audio]);
  useEffect(
    () => () => {
      finished.current = true;
      if (activeCinematic.value?.player === player) activeCinematic.value = null;
    },
    [player],
  );
  // Keep the clip on the player's clock: play/pause with it, and re-seek on a jump.
  useEffect(() => {
    const v = video.current;
    if (!v || !frame) return;
    v.volume = Math.max(0, Math.min(1, audio.videoVolume()));
    const hold = frame.paused || holding.current;
    if (hold && !v.paused) v.pause();
    else if (!hold && v.paused && !v.ended && v.readyState >= 2) void v.play().catch(() => {});
    if (v.readyState >= 1 && Math.abs(v.currentTime * 1000 - frame.time) > 500)
      v.currentTime = Math.min(frame.time / 1000, Math.max(0, v.duration - 0.05) || 0);
  });
  const sub = frame && shot ? player.subtitle(locale.value) : null;
  // M22: speak a line when it appears (once per cue); stop speaking when the screen goes.
  const lineKey = sub && frame ? `${frame.index}:${sub.cue.at}` : '';
  useEffect(() => {
    if (!sub || !voice || finished.current) return;
    narrate(sub.cue.text, sub.locale, voice);
  }, [lineKey]);
  useEffect(() => () => hush(), [player]);
  if (!frame || !shot) return null;
  const still = assets.url(shot.still);
  // M28 still sequence: a slow zoom over the shot and the end picture fading in midway.
  const endUrl = !clip && shot.end ? assets.url(shot.end) : undefined;
  const mix = stillMix(shot, frame.time);
  const zoom = clip ? 1 : mix.zoom;
  return (
    <div
      class="ffp-screen"
      data-shell-screen
      data-testid={testId}
      data-shot={shot.id}
      data-mode={clip ? 'video' : 'still'}
      data-paused={frame.paused ? 'true' : 'false'}
      style={{
        backgroundImage: still ? `url(${still})` : undefined,
        background: '#000',
        overflow: 'hidden',
        // M34a: white captions wherever the sequence is shown (the Lab has no shell colours).
        color: '#f4efe6',
      }}
    >
      {still ? (
        <img
          src={still}
          alt=""
          data-testid={`${testId}-still`}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom.toFixed(4)})`,
          }}
        />
      ) : null}
      {endUrl ? (
        <img
          src={endUrl}
          alt=""
          data-testid={`${testId}-end`}
          data-mix={mix.end.toFixed(2)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: mix.end,
            transform: `scale(${zoom.toFixed(4)})`,
          }}
        />
      ) : null}
      {clip ? (
        <video
          key={shot.id}
          ref={video}
          data-testid={`${testId}-video`}
          autoplay
          playsInline
          muted={!clip.video.audio}
          preload="auto"
          poster={still}
          onError={() => failed.current.add(shot.clip!)}
          onCanPlay={(e) => {
            const v = e.currentTarget;
            if (!player.isPaused) void v.play().catch(() => {});
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        >
          {clip.video.webm ? (
            <source src={clip.video.webm} type="video/webm" onError={() => undefined} />
          ) : null}
          <source
            src={clip.video.mp4}
            type="video/mp4"
            // The last source failing means no clip: the still is already behind it.
            onError={() => {
              failed.current.add(shot.clip!);
              setTick((n) => n + 1);
            }}
          />
        </video>
      ) : null}
      {overlay ? overlay(shot.id) : null}
      {shot.portraits?.length ? (
        // M34a: the speaking heroes' portraits over the picture (BL03); the one whose line
        // is on screen is lit.
        <div
          data-testid={`${testId}-portraits`}
          style={{
            position: 'absolute',
            left: '32px',
            bottom: '150px',
            display: 'flex',
            gap: '14px',
            pointerEvents: 'none',
          }}
        >
          {shot.portraits.map((h) => (
            <img
              src={h === 'elder' ? 'art/shell/elder-portrait.webp' : `art/shell/portrait-${h}.webp`}
              alt=""
              data-testid={`${testId}-portrait-${h}`}
              style={{
                width: '150px',
                height: '150px',
                objectFit: 'cover',
                borderRadius: '10px',
                border: '3px solid rgba(255,255,255,0.8)',
                background: '#222',
                opacity: !sub || sub.cue.speaker === `speaker.${h}` ? 1 : 0.55,
              }}
            />
          ))}
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          bottom: '60px',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          minHeight: '1px',
        }}
      >
        {sub ? (
          <div class="ffp-caption" data-testid={`${testId}-caption`} data-locale={sub.locale}>
            {speakerLabels && sub.cue.speaker ? <b>{tIn(sub.locale, sub.cue.speaker)}: </b> : null}
            {tIn(sub.locale, sub.cue.text)}
          </div>
        ) : null}
      </div>
      {title ? (
        <div
          class="ffp-hint"
          data-testid={`${testId}-chapter`}
          style={{
            position: 'absolute',
            top: '18px',
            left: '24px',
            background: 'rgba(0,0,0,0.5)',
            padding: '4px 12px',
            borderRadius: '6px',
            fontSize: '22px',
          }}
        >
          {title}
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          top: '18px',
          right: '24px',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <span
          class="ffp-hint"
          style={{ background: 'rgba(0,0,0,0.5)', padding: '2px 8px', borderRadius: '6px' }}
        >
          <PromptText text={t('cine.hint')} ctx={ctx} />
        </span>
        {!clip ? (
          <span class="ffp-hint" data-testid={`${testId}-stills`}>
            {t('cine.stills')}
          </span>
        ) : null}
        <button
          type="button"
          class="ffp-btn"
          style={{ width: 'auto' }}
          data-testid={`${testId}-pause`}
          onClick={() => {
            player.togglePause();
            setTick((n) => n + 1);
          }}
        >
          {frame.paused ? t('cine.resume') : t('cine.pause')}
        </button>
        <button
          type="button"
          class="ffp-btn"
          style={{ width: 'auto' }}
          data-testid={`${testId}-skip`}
          onClick={() => finish(true)}
        >
          {t('play.skip')}
        </button>
        {onSkipAll ? (
          <button
            type="button"
            class="ffp-btn"
            style={{ width: 'auto' }}
            data-testid={`${testId}-skip-all`}
            onClick={() => {
              finished.current = true;
              player.skip();
              if (activeCinematic.value?.player === player) activeCinematic.value = null;
              onSkipAll();
            }}
          >
            {t('m22.skipAll')}
          </button>
        ) : null}
        <button
          type="button"
          class="ffp-btn"
          style={{ width: 'auto' }}
          data-testid={`${testId}-next`}
          onClick={() => {
            player.next();
            if (player.done) finish();
            else setTick((n) => n + 1);
          }}
        >
          {t('common.next')} ({frame.index + 1}/{frame.count})
        </button>
      </div>
    </div>
  );
}
