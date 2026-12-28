import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  STAGE7_AMBIENCE,
  STAGE7_BEAT_LINK,
  STAGE7_MUSIC,
  stage7BeatMusic,
} from '../../packages/platform/src/media/stage7';
import { MUSEUM } from '../../packages/platform/src/index';
import { STAGES } from '../../packages/sim/src/index';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M39e Stage 7 on the route (spec §20, §25.5): every beat has its link (the ambience bed) and
 * its *Lines behind the Ledger* cue and state; Silas's room follows his four phases and his
 * custody; the results play the ending; every Museum picture of Stage 7 and every art sheet the
 * results, strip, Records and Store draw is a delivered file (lesson AW5 keeps them defringed:
 * tests/art/fringe.test.ts).
 */
type Entry = { url: string };
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const pub = (url: string) => join(__dirname, '../../apps/game/public', url);
const stage = STAGES.find((s) => s.id === 'stage7')!;
const has = (cue: string, state: string) => !!STAGE7_MUSIC.find((c) => c.id === cue)?.states[state];

test('every Stage 7 beat has a link with an ambience bed and a delivered cue state', () => {
  for (const b of stage.beats) {
    const link = STAGE7_BEAT_LINK[b.id];
    expect(link, b.id).toBeDefined();
    expect(STAGE7_AMBIENCE[link!], b.id).toBeDefined();
    const m = stage7BeatMusic(b.id)!;
    expect(has(m.cue, m.state), `${b.id}: ${m.cue} ${m.state}`).toBe(true);
  }
});

test("Silas's room follows his phase and his custody; the results play the ending", () => {
  expect([0, 1, 2, 3].map((phase) => stage7BeatMusic('silas-kern', { phase })!.state)).toEqual([
    'access',
    'geometry',
    'redaction',
    'closed-file',
  ]);
  expect(stage7BeatMusic('silas-kern', { phase: 2, custody: true })!.state).toBe('custody');
  expect(stage7BeatMusic('three-keys')).toEqual({
    cue: 'mus.stage7.public-face',
    state: 'three-keys',
  });
  expect(stage7BeatMusic('safe-route', { results: true })).toEqual({
    cue: 'mus.stage7.name-behind',
    state: 'ending',
  });
});

test('every Stage 7 Museum entry and art sheet is a delivered file', () => {
  for (const e of MUSEUM.filter((x) => x.stage === 'stage7')) {
    if (e.section === 'collection')
      expect(existsSync(pub(`art/shell/artifact-${e.asset}.webp`)), e.id).toBe(true);
    if (e.section === 'picture') {
      const url = assets[e.asset]?.url ?? `art/shell/${e.asset}.webp`;
      expect(existsSync(pub(url)), `${e.id}: ${url}`).toBe(true);
    }
    if (e.section === 'music') {
      const [cue, state] = e.asset.split(':');
      expect(has(cue!, state!), e.id).toBe(true);
    }
  }
  for (const id of [
    'keyart-s7',
    'badge-three-keys',
    'icons-ach-s7-a',
    'icons-ach-s7-b',
    'icons-s7-evidence',
    'icons-s7-witness',
    ...['mountain', 'river', 'wind', 'fire', 'kael', 'soren', 'chen-yue', 'lin-lan'].flatMap(
      (h) => [`outfit-${h}-evidence-protection`, `outfit-${h}-cooperative-formal`],
    ),
  ])
    expect(existsSync(pub(`art/shell/${id}.webp`)), id).toBe(true);
});
