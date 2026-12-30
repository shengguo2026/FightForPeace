/**
 * The game's sound effects made in code (decided 2026-11-16: every sound effect is coded;
 * pictures, music cues and title loops are delivered files). One list for all stages:
 * the shared fight sounds, Stage 1, Stage 2, Stage 3, Stage 5 (M32a), Reedwater (M33a) and
 * The Medicine Road (M34a), the Academy (M35a), Stage 6 (M36a), The Vanishing Survey (M37a), The Road Between (M38a), Stages 7 and 8 and Random Operations (M41a).
 * See sfxKit.ts for
 * the rules.
 */
import { renderRecipe, type Recipe, type SfxDef, type SfxGroup } from './sfxKit.ts';
import { STAGE12_RECIPES } from './stage12sfx.ts';
import { STAGE3_RECIPES } from './stage3sfx.ts';
import { STAGE5_RECIPES } from './stage5sfx.ts';
import { REEDWATER_RECIPES } from './reedwatersfx.ts';
import { MEDICINE_ROAD_RECIPES } from './medicineroadsfx.ts';
import { ACADEMY_RECIPES } from './academysfx.ts';
import { STAGE6_RECIPES } from './stage6sfx.ts';
import { VANISHING_SURVEY_RECIPES } from './vanishingsurveysfx.ts';
import { ROAD_BETWEEN_RECIPES } from './roadbetweensfx.ts';
import { STAGE7_RECIPES } from './stage7sfx.ts';
import { STAGE8_RECIPES } from './stage8sfx.ts';
import { OPERATIONS_RECIPES } from './operationssfx.ts';

export { SFX_RATE, SFX3_RATE, type SfxDef, type SfxGroup } from './sfxKit.ts';

/** Lab and export groups in order, with the stage each belongs to (0: shared). */
/** `label` names a group that belongs to a mission package rather than a stage (M33a). */
export const SFX_GROUPS: readonly { group: SfxGroup; stage: 0 | 1 | 2 | 3 | 5; label?: string }[] =
  [
    { group: 'combat', stage: 0 },
    { group: 'stage1', stage: 1 },
    { group: 'stage2', stage: 2 },
    { group: 'pursuit', stage: 2 },
    { group: 'greenhouse', stage: 2 },
    { group: 'horse', stage: 3 },
    { group: 'weapons', stage: 3 },
    { group: 'enemies', stage: 3 },
    { group: 'garran', stage: 3 },
    { group: 'environment', stage: 3 },
    { group: 'rescue', stage: 3 },
    { group: 'food', stage: 3 },
    { group: 'stage5', stage: 5 },
    { group: 'reedwater', stage: 0, label: 'Reedwater' },
    { group: 'medicineroad', stage: 0, label: 'Medicine Road' },
    { group: 'academy', stage: 0, label: 'Academy' },
    // M36a: labelled like a package group until the stage is playable (M36e).
    { group: 'stage6', stage: 0, label: 'Stage 6' },
    { group: 'vanishingsurvey', stage: 0, label: 'Vanishing Survey' },
    { group: 'roadbetween', stage: 0, label: 'Road Between' },
    // M39a: labelled like a package group until the stage is playable (M39e).
    { group: 'stage7', stage: 0, label: 'Stage 7' },
    // M40a: labelled like a package group until the stage is playable (M40f).
    { group: 'stage8', stage: 0, label: 'Stage 8' },
    // M41a: the Random Operations board and objectives.
    { group: 'operations', stage: 0, label: 'Operations' },
  ];

const def = ({ id, group, category, ms, use }: Recipe): SfxDef => ({
  id,
  group,
  category,
  ms,
  use,
});

/** Every coded sound (ids, groups, mixer categories, lengths, uses). */
export const CODED_SFX: readonly SfxDef[] = [
  ...STAGE12_RECIPES,
  ...STAGE3_RECIPES,
  ...STAGE5_RECIPES,
  ...REEDWATER_RECIPES,
  ...MEDICINE_ROAD_RECIPES,
  ...ACADEMY_RECIPES,
  ...STAGE6_RECIPES,
  ...VANISHING_SURVEY_RECIPES,
  ...ROAD_BETWEEN_RECIPES,
  ...STAGE7_RECIPES,
  ...STAGE8_RECIPES,
  ...OPERATIONS_RECIPES,
].map(def);
/** The Stage 3 sounds. */
export const STAGE3_SFX: readonly SfxDef[] = STAGE3_RECIPES.map(def);
/** The shared fight sounds and the Stage 1 and 2 sounds. */
export const STAGE12_SFX: readonly SfxDef[] = STAGE12_RECIPES.map(def);
/** M32a: the Stage 5 sounds. */
export const STAGE5_SFX: readonly SfxDef[] = STAGE5_RECIPES.map(def);
/** M33a: the Reedwater sounds. */
export const REEDWATER_SFX: readonly SfxDef[] = REEDWATER_RECIPES.map(def);
/** M34a: the Medicine Road sounds. */
export const MEDICINE_ROAD_SFX: readonly SfxDef[] = MEDICINE_ROAD_RECIPES.map(def);
/** M35a: the Academy sounds. */
export const ACADEMY_SFX: readonly SfxDef[] = ACADEMY_RECIPES.map(def);
/** M36a: the Stage 6 sounds. */
export const STAGE6_SFX: readonly SfxDef[] = STAGE6_RECIPES.map(def);
/** M37a: the Vanishing Survey sounds. */
export const VANISHING_SURVEY_SFX: readonly SfxDef[] = VANISHING_SURVEY_RECIPES.map(def);
/** M38a: the Road Between sounds. */
export const ROAD_BETWEEN_SFX: readonly SfxDef[] = ROAD_BETWEEN_RECIPES.map(def);
/** M39a: the Stage 7 sounds. */
export const STAGE7_SFX: readonly SfxDef[] = STAGE7_RECIPES.map(def);
/** M40a: the Stage 8 sounds. */
export const STAGE8_SFX: readonly SfxDef[] = STAGE8_RECIPES.map(def);
/** M41a: the Random Operations sounds. */
export const OPERATIONS_SFX: readonly SfxDef[] = OPERATIONS_RECIPES.map(def);

const BY_ID = new Map(
  [
    ...STAGE12_RECIPES,
    ...STAGE3_RECIPES,
    ...STAGE5_RECIPES,
    ...REEDWATER_RECIPES,
    ...MEDICINE_ROAD_RECIPES,
    ...ACADEMY_RECIPES,
    ...STAGE6_RECIPES,
    ...VANISHING_SURVEY_RECIPES,
    ...ROAD_BETWEEN_RECIPES,
    ...STAGE7_RECIPES,
    ...STAGE8_RECIPES,
    ...OPERATIONS_RECIPES,
  ].map((r) => [r.id, r]),
);

/** The definition of a coded sound id, if it is one. */
export function codedSfx(id: string): SfxDef | undefined {
  const r = BY_ID.get(id);
  return r ? def(r) : undefined;
}

/** Renders a coded sound (mono, `SFX_RATE`), or null for other ids. Deterministic. */
export function renderCodedSfx(id: string): Float32Array | null {
  const r = BY_ID.get(id);
  return r ? renderRecipe(r) : null;
}

/** Stage 3 names from before the Stage 1/2 sounds (kept for callers and tests). */
export const stage3Sfx = (id: string): SfxDef | undefined =>
  STAGE3_RECIPES.some((r) => r.id === id) ? codedSfx(id) : undefined;
export const renderStage3Sfx = (id: string): Float32Array | null =>
  STAGE3_RECIPES.some((r) => r.id === id) ? renderCodedSfx(id) : null;
