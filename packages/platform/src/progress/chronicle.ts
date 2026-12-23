import type { Profile } from '../save/schema';
import { stageCompleted } from './campaign';

/**
 * M32c Campaign Chronicle (expanded modes §9.2, Stage 5 spec §19.4): Stage 5's two timelines,
 * the present investigation and the reconstructed history, each entry labelled by how well
 * the record supports it. It separates Oren's proven guilt from the exile's inherited blame
 * and links Stage 4 to Stage 6 (a locked entry with a spoiler-safe clue). Entries for
 * Stages 1–4 are a follow-up. Text is `m32c.chron.<id>` (controlled UI text, never generated).
 */
export type ChronicleLabel = 'confirmed' | 'corroborated' | 'unresolved' | 'locked';
export interface ChronicleEntry {
  id: string;
  timeline: 'present' | 'reconstructed' | 'link';
  label: ChronicleLabel;
}

export const CHRONICLE: readonly ChronicleEntry[] = [
  { id: 'records', timeline: 'present', label: 'confirmed' },
  { id: 'contradictions', timeline: 'present', label: 'corroborated' },
  { id: 'onward', timeline: 'present', label: 'unresolved' },
  { id: 'warning', timeline: 'reconstructed', label: 'confirmed' },
  { id: 'oren', timeline: 'reconstructed', label: 'confirmed' },
  { id: 'exile', timeline: 'reconstructed', label: 'corroborated' },
  { id: 'rovan', timeline: 'reconstructed', label: 'confirmed' },
  { id: 'depot', timeline: 'reconstructed', label: 'unresolved' },
  { id: 'stage4', timeline: 'link', label: 'corroborated' },
  { id: 'stage6', timeline: 'link', label: 'locked' },
];

/**
 * M36e (Stage 6 spec §26): what the Stage 6 clear adds: the recovered order (confirmed), the
 * larger organization that financed and used Tomas (corroborated), and the fragment the heroes
 * saw Tomas take, which the patrol cannot authenticate (unresolved). None names the sponsor.
 */
export const CHRONICLE_STAGE6: readonly ChronicleEntry[] = [
  { id: 's6-order', timeline: 'present', label: 'confirmed' },
  { id: 's6-sponsor', timeline: 'present', label: 'corroborated' },
  { id: 's6-fragment', timeline: 'present', label: 'unresolved' },
];

/**
 * The Chronicle entries the profile can read: all of them once Stage 5 was completed; the
 * Stage 6 entries once Stage 6 was (any canonical clear: mandatory records, §24.2).
 */
export function chronicleView(p: Profile): readonly ChronicleEntry[] {
  if (!stageCompleted(p, 'stage5')) return [];
  return stageCompleted(p, 'stage6') ? [...CHRONICLE, ...CHRONICLE_STAGE6] : CHRONICLE;
}
