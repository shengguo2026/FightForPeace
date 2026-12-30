import data from './credits.gen.json';

/**
 * M40f: *Those Who Built Peace* (Stage 8 spec §24, §27.6), data-driven: the heroes, people and
 * roles of tools/credits/credits.yaml and the provenance of every installed picture, clip and cue
 * (APPROVED_VARIANTS.md batches with their review dates, the manifest counted by tool), written
 * by tools/credits/build_credits.py. The credits screen shows them in chapters; nothing in them
 * changes with the run.
 */
export interface CreditsData {
  heroes: readonly string[];
  /** Text keys of the people (speakers). */
  people: readonly string[];
  roles: readonly { role: string; names: readonly string[] }[];
  media: {
    source: string;
    use: string;
    kinds: Readonly<Record<string, number>>;
    tools: readonly { tool: string; assets: number }[];
    batches: readonly { title: string; from: string | null; to: string | null; entries: number }[];
  };
}

export const CREDITS: CreditsData = data as CreditsData;

/** The credits' chapters, in order (each a text key `m40f.credits.chapter.<id>`). */
export const CREDITS_CHAPTERS = ['heroes', 'people', 'makers', 'media', 'summary'] as const;
export type CreditsChapter = (typeof CREDITS_CHAPTERS)[number];

/** The credits' cue: the eight-family medley, once. */
export const CREDITS_MUSIC = { cue: 'mus.stage8.credits', state: 'medley' } as const;
