import {
  STAGE2_BRIEF_STILLS,
  STAGE3_BRIEF_STILLS,
  STAGE4_BRIEF_STILLS,
  STAGE5_BRIEF_STILLS,
  STORM_BRIEF_STILLS,
  reedwaterBriefStills,
} from '@ffp/platform';

/**
 * The picture and the music of the screens between the stage select and the first room, per
 * stage (lessons AM9 and AP4). Kept out of the screens so a test can list every stage file.
 */
export const RW_BRIEF = { cue: 'mus.reedwater.before-the-bell', state: 'brief' };
/** M34a: *Dawn Dispatch* under the Medicine Road case page and briefing. */
export const MR_BRIEF = { cue: 'mus.medicine-road.dawn-dispatch', state: 'brief' };
/** M36a: *Renewal in Motion* behind the Stage 6 entry on the stage select, and its briefing. */
export const S6_TITLE = { cue: 'mus.stage6.renewal-in-motion', state: 'title' };
export const S6_BRIEF = { cue: 'mus.stage6.renewal-in-motion', state: 'brief' };
/** M39a: *Converging Testimony* behind the Stage 7 entry, and its quiet opening under the briefing. */
export const S7_TITLE = { cue: 'mus.stage7.converging-testimony', state: 'title' };
export const S7_BRIEF = { cue: 'mus.stage7.converging-testimony', state: 'title' };
/** M40a: *Mandate to Protect* behind the Stage 8 entry, and its even middle under the briefing. */
export const S8_TITLE = { cue: 'mus.stage8.mandate', state: 'title' };
export const S8_BRIEF = { cue: 'mus.stage8.mandate', state: 'staging' };
/** M37a: *The Missing Measure* under the Vanishing Survey case page and briefing. */
export const VS_BRIEF = { cue: 'mus.vanishing-survey.missing-measure', state: 'brief' };
/** M38a: *The First Contract* under the Road Between Chronicle page and briefing. */
export const RB_BRIEF = { cue: 'mus.road-between.first-contract', state: 'brief' };
/**
 * Guo 2026-12-23 (M36e): the briefing and readiness screens play the picked stage's own
 * music (its briefing cue, or its opening theme where it has none). Before, every stage but
 * Reedwater and the Medicine Road played the village title music there.
 */
export const STAGE_BRIEF_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  stage1: { cue: 'mus.stage1.river-before-silence', state: 'title' },
  stage2: { cue: 'mus.stage2.water-became-a-future', state: 'interlude' },
  stage3: { cue: 'mus.stage3.silver-veins-in-morning-mist', state: 'title' },
  stage4: { cue: 'mus.stage4.records-in-transit', state: 'brief' },
  storm: { cue: 'mus.storm.rain-over-qinglan', state: 'brief' },
  stage5: { cue: 'mus.stage5.before-the-bell', state: 'brief' },
  reedwater: RW_BRIEF,
  medicineroad: MR_BRIEF,
  'medicine-road': MR_BRIEF,
  stage6: S6_BRIEF,
  // M37a: a package with no stage file is named by its id (app.ts menuStageOf); M37d gave
  // it its stage file (Guo 2026-12-24: the Get Ready screen played the village music).
  'curated.vanishing-survey': VS_BRIEF,
  vanishingsurvey: VS_BRIEF,
  // M38a: the Chronicle page (its package id) and, from M38d, its stage file.
  'chronicle.road-between': RB_BRIEF,
  roadbetween: RB_BRIEF,
  stage7: S7_BRIEF,
  stage8: S8_BRIEF,
};

/**
 * M36a/M39a: the music behind a planned stage's entry on the stage select (M36e: Stage 6 took
 * the village title music when it launched).
 */
export const STAGE_TITLE_MUSIC: Readonly<Record<string, { cue: string; state: string }>> = {
  stage7: S7_TITLE,
  stage8: S8_TITLE,
};

/**
 * Guo 2026-12-23 (M36e): the readiness screen shows the picked stage's own place, the last
 * picture of its briefing (Stage 1 the village path with the elder). Before, every stage but
 * Reedwater and the Medicine Road fell back to Stage 1's picture. A mission on an arena (no
 * stage file) shows the menu picture. Reedwater (Guo 2026-12-13, M33b) gets ready at its own
 * command post (Lin at the map, or the dispatcher when Lin plays).
 */
export function readyStill(stage: string | null, lin: boolean): string {
  switch (stage) {
    case null:
      return 'menu-bg';
    case 'stage2':
      return STAGE2_BRIEF_STILLS.at(-1)!;
    case 'stage3':
      return STAGE3_BRIEF_STILLS.at(-1)!;
    case 'stage4':
      return STAGE4_BRIEF_STILLS.at(-1)!;
    case 'storm':
      return STORM_BRIEF_STILLS.at(-1)!;
    case 'stage5':
      return STAGE5_BRIEF_STILLS.at(-1)!;
    case 'reedwater':
      return reedwaterBriefStills(lin).at(-1)!;
    case 'medicineroad':
      return 'mr-bl04';
    case 'stage6':
      return 's6-brief';
    // M37d: the depot office before dawn (VS-BRIEF).
    case 'vanishingsurvey':
      return 'vs-brief';
    // M38d: the tea-stall table with the blank map (RB-BRIEF).
    case 'roadbetween':
      return 'rb-brief';
    // M39a: the Forward Office table at grey dawn (S7-BRIEF).
    case 'stage7':
      return 's7-brief';
    // M40a: the staging canopy on the riverside promenade (S8-BRIEF).
    case 'stage8':
      return 's8-brief';
    case 'stage1':
      return 's1-intro-06';
    default:
      // Guo 2026-12-24 (M37d): a stage with no entry here is a bug, never Stage 1's picture
      // (tests/shell/stage-screens.test.ts lists every stage file).
      return 'menu-bg';
  }
}
