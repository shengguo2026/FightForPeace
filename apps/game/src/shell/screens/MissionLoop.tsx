import { AssetRegistry, RW_F01, type TitleLoopDef } from '@ffp/platform';
import { can } from '../../system/probe';
import type { Shell } from '../shell';

const registry = new AssetRegistry();

/**
 * M33c (RW-6): whether the RW-F01 loop moves for this profile: video cinematics are
 * possible and on, and reduced flashing is off (the reduced-motion setting); otherwise its
 * start still stands behind the screen.
 */
export function loopMoves(shell: Shell): boolean {
  const p = shell.active.value;
  return (
    can('videoCinematics') && p?.settings.cinematics !== 'stills' && !p?.settings.reducedFlashing
  );
}

/** The backdrop picture under the loop (and instead of it under reduced motion). */
export const RW_F01_STILL = 'rw-f01-start';

/**
 * M33c (RW-6): the approved RW-F01 ferry-crossing loop behind the Reedwater case page and
 * the mission's set-up, with its water and reed sound at the music volume (*Reedwater Before
 * the Bell* plays under it). Nothing under reduced motion: the screen shows the start still.
 */
export function ReedwaterLoop({ shell }: { shell: Shell }) {
  return <MissionTitleLoop shell={shell} loop={RW_F01} testId="rw-f01-loop" />;
}

/** M34a: The Medicine Road's MR-F01 start still (reduced motion, video off). */
export const MR_F01_STILL = 'mr-f01-start';
/** M37a: The Vanishing Survey's VS-F01 start still (reduced motion, video off). */
export const VS_F01_STILL = 'vs-f01-start';
/** M38a: The Road Between's RB-F01 start still (reduced motion, video off). */
export const RB_F01_STILL = 'rb-f01-start';

/**
 * A Curated Mission's approved title loop behind its case page (RW-F01 since M33c, MR-F01
 * since M34a), with its own sound at the music volume; nothing under reduced motion or with
 * video off, where the screen shows the loop's start still instead.
 */
export function MissionTitleLoop({
  shell,
  loop: def,
  testId,
  style,
}: {
  shell: Shell;
  loop: TitleLoopDef;
  testId: string;
  /** M41a: a framed loop (the duty-room window on the operations board) instead of the backdrop. */
  style?: Record<string, string | number>;
}) {
  const clip = registry.video(def.clip);
  const moves = loopMoves(shell);
  const p = shell.active.value;
  const volume = p ? (p.settings.volumeMaster / 100) * (p.settings.volumeMusic / 100) : 0;
  const sounding = moves && !!clip?.video.audio;
  if (!clip || !moves) return null;
  return (
    <video
      key={clip.url}
      data-testid={testId}
      aria-hidden="true"
      autoplay
      muted={!sounding}
      ref={(v) => {
        if (v) v.volume = Math.max(0, Math.min(1, volume * 0.7));
      }}
      loop
      playsInline
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        zIndex: -2,
        pointerEvents: 'none',
        ...style,
      }}
    >
      <source src={clip.video.mp4} type="video/mp4" />
    </video>
  );
}
