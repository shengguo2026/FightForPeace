import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { ARENAS, STAGES } from '@ffp/sim';
import manifest from '../../packages/platform/src/assets/manifest.json';
import {
  MUSEUM,
  VANISHING_SURVEY_CHAPTERS,
  VANISHING_SURVEY_MUSIC,
  VS_HEROES,
  VS_ROOM_AREA,
  vanishingSurveyAmbience,
  vanishingSurveyBeatMusic,
  vanishingSurveyLayerIds,
} from '../../packages/platform/src/index';

/**
 * M37d art and audio (plan): the nine environment plates (four layers each), the HUD and
 * achievement sheets, the Survey Triangle emblem, the four Museum exhibits, the cast portraits
 * and the Survey Line Patrol renders are delivered files; every mission room draws a plate, has
 * an ambience bed and a cue; the Museum's cinema and music entries resolve.
 */
const assets = (manifest as { assets: Record<string, { url: string; provenance?: unknown }> })
  .assets;
const PUBLIC = resolve(__dirname, '../../apps/game/public');
const AREAS = [
  'depot',
  'yard',
  'bench',
  'market',
  'switchback',
  'incline',
  'margin',
  'station',
  'lift',
];
const shell = (name: string) => resolve(PUBLIC, 'art/shell', `${name}.webp`);
const def = STAGES.find((s) => s.id === 'vanishingsurvey')!;

test('four layers for each of the nine plates, in the manifest and on disk', () => {
  for (const area of AREAS)
    for (const layer of ['far', 'mid', 'floor', 'fg']) {
      const a = assets[`bg.vanishing-survey.${area}.${layer}`];
      expect(a, `${area}.${layer}`).toBeTruthy();
      expect(existsSync(resolve(PUBLIC, a!.url)), a!.url).toBe(true);
      expect(a!.provenance, `${area}.${layer}`).toBeTruthy();
    }
  expect(vanishingSurveyLayerIds()).toHaveLength(AREAS.length * 4);
  for (const area of Object.values(VS_ROOM_AREA)) expect(AREAS).toContain(area);
});

test('every mission room draws a plate, rides an ambience bed and has a cue', () => {
  for (const b of def.beats) {
    const id = ARENAS[b.arena!]!.id;
    const area = VS_ROOM_AREA[id];
    expect(area, id).toBeTruthy();
    expect(vanishingSurveyAmbience(area), id).toBeTruthy();
    expect(vanishingSurveyBeatMusic(b.id, {}), b.id).not.toBeNull();
  }
  expect(vanishingSurveyBeatMusic('ivo', { phase: 2 })!.state).toBe('last-cable');
  expect(vanishingSurveyBeatMusic('ivo', { custody: true })!.state).toBe('custody');
});

test('the HUD and achievement sheets, the emblem, the portraits and the exhibits are delivered', () => {
  for (const name of [
    'badge-survey-triangle',
    'icons-ach-vs-a',
    'icons-ach-vs-b',
    'icons-vs-items',
    'icons-vs-evidence',
    'icons-vs-custody',
    'icons-vs-condition',
    'icons-vs-civic',
    'icons-vs-machine',
    'portraits-vs-cast',
    'portrait-vs-wen',
    'portrait-ivo',
    'portraits-ivo-expressions',
    'vs-brief',
  ])
    expect(existsSync(shell(name)), name).toBe(true);
  const vs = MUSEUM.filter((e) => e.id.includes('vanishing-survey'));
  expect(vs).toHaveLength(8);
  for (const m of vs) {
    if (m.section === 'collection')
      expect(existsSync(shell(`artifact-${m.asset}`)), m.id).toBe(true);
    if (m.section === 'cinema')
      expect(
        VANISHING_SURVEY_CHAPTERS.map((c) => c.id),
        m.id,
      ).toContain(m.asset);
    if (m.section === 'music') {
      const [cue, state] = m.asset.split(':');
      const c = VANISHING_SURVEY_MUSIC.find((x) => x.id === cue);
      expect(c, m.id).toBeTruthy();
      expect(c!.states[state!], m.id).toBeTruthy();
    }
  }
});

test('the Survey Line Patrol render for each hero', () => {
  for (const hero of VS_HEROES)
    expect(existsSync(shell(`outfit-${hero}-survey-line-patrol`)), hero).toBe(true);
});
