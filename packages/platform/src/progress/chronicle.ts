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
 * M39e (Stage 7 spec §17, §21): what the Stage 7 clear adds: the three authenticated records
 * (confirmed), the Meridian Compact behind them (confirmed by the authentication, never
 * before), Tomas's statement without a pardon (confirmed), and Stage 8's open question, the
 * steering circle still outside custody (unresolved).
 */
export const CHRONICLE_STAGE7: readonly ChronicleEntry[] = [
  { id: 's7-records', timeline: 'present', label: 'confirmed' },
  { id: 's7-compact', timeline: 'present', label: 'confirmed' },
  { id: 's7-statement', timeline: 'present', label: 'confirmed' },
  { id: 's7-circle', timeline: 'present', label: 'unresolved' },
];

/**
 * M40f (Stage 8 spec §19, §21, §23): what the campaign clear adds: the three leaders in
 * custody, the Forum's archive and its independent administration (all confirmed), and Kael's
 * answer to Xu Lian, which is the one Chronicle note the personal choice changes
 * (`s8-kael-<answer>`; none until he has answered).
 */
export const CHRONICLE_STAGE8: readonly ChronicleEntry[] = [
  { id: 's8-custody', timeline: 'present', label: 'confirmed' },
  { id: 's8-archive', timeline: 'present', label: 'confirmed' },
  { id: 's8-forum', timeline: 'present', label: 'confirmed' },
];
export const S8_KAEL_ANSWERS = ['meet_now', 'meet_later', 'not_yet'] as const;

/**
 * The Chronicle entries the profile can read: all of them once Stage 5 was completed; the
 * Stage 6 entries once Stage 6 was, the Stage 7 entries once Stage 7 was (any canonical clear:
 * mandatory records, Stage 6 §24.2, Stage 7 §17).
 */
export function chronicleView(p: Profile): readonly ChronicleEntry[] {
  if (!stageCompleted(p, 'stage5')) return [];
  const out = stageCompleted(p, 'stage6') ? [...CHRONICLE, ...CHRONICLE_STAGE6] : [...CHRONICLE];
  if (stageCompleted(p, 'stage7')) out.push(...CHRONICLE_STAGE7);
  if (stageCompleted(p, 'stage8')) {
    out.push(...CHRONICLE_STAGE8);
    const a = p.storyChoices['story.stage8.kael-reunion'];
    if (a && (S8_KAEL_ANSWERS as readonly string[]).includes(a))
      out.push({ id: `s8-kael-${a.replace('_', '-')}`, timeline: 'present', label: 'confirmed' });
  }
  return out;
}
