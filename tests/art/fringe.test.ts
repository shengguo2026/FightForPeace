/**
 * Lesson AW5 (Guo, M39c playtest): a cut-out picture imported without the defringe pass shows a
 * light border on a dark floor. This happened from M38 to M39c, each time found only in play.
 *
 * Every picture the manifest ships carries a provenance note that its light rim was recoloured
 * (`tools/art/defringe_env.py`, or an importer's own defringe), unless it shipped before this
 * check (`fringe-baseline.json`, frozen) or is listed in NO_RIM with the reason it needs none.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

interface Asset {
  url: string;
  sheet?: unknown;
  layer?: unknown;
  provenance?: { edits?: string };
}

interface Manifest {
  assets: Record<string, Asset>;
}

/** A cut-out picture: a sheet, or a middle or foreground layer (far and floor are opaque). */
function cutOut(key: string, a: Asset): boolean {
  if (!a.url.endsWith('.webp') || a.url.startsWith('art/shell/')) return false;
  if (a.sheet) return true;
  return Boolean(a.layer) && (key.endsWith('.mid') || key.endsWith('.fg'));
}

/** Pictures with no cut-out edge to clean (url: reason). */
const NO_RIM: Record<string, string> = {};

const DEFRINGED = /defringe|rim recoloured|light rim/i;

test('every new picture went through the defringe pass (lesson AW5)', () => {
  const manifest = JSON.parse(
    readFileSync(`${ROOT}packages/platform/src/assets/manifest.json`, 'utf8'),
  ) as Manifest;
  const baseline = new Set(
    (
      JSON.parse(readFileSync(`${ROOT}tests/art/fringe-baseline.json`, 'utf8')) as {
        urls: string[];
      }
    ).urls,
  );
  const done = new Set<string>();
  const missing = new Set<string>();
  for (const [key, a] of Object.entries(manifest.assets)) {
    if (!cutOut(key, a)) continue;
    if (DEFRINGED.test(a.provenance?.edits ?? '')) done.add(a.url);
    else missing.add(a.url);
  }
  const unclean = [...missing].filter((u) => !done.has(u) && !baseline.has(u) && !NO_RIM[u]);
  expect(
    unclean,
    'run tools/art/defringe_env.py on these (or list them in NO_RIM with a reason)',
  ).toEqual([]);
});

test('the frozen baseline only shrinks', () => {
  const baseline = (
    JSON.parse(readFileSync(`${ROOT}tests/art/fringe-baseline.json`, 'utf8')) as {
      urls: string[];
    }
  ).urls;
  expect(baseline.length).toBeLessThanOrEqual(2215);
});
