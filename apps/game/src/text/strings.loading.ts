import type { Catalog } from '@ffp/platform';

/** The loading screen before a run (2026-12-20, ui/LoadingScreen.tsx). */
export const LOADING_EN = {
  'loading.title': 'Loading…',
  'loading.percent': '{percent} %',
} as const;

export const LOADING_ZH: Catalog = {
  'loading.title': '正在载入…',
  'loading.percent': '{percent}%',
};

export const LOADING_DE: Catalog = {
  'loading.title': 'Wird geladen …',
  'loading.percent': '{percent} %',
};
