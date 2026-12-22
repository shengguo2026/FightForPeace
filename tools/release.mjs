// `pnpm release`: packs the production build into release/FightForPeace-<version>.zip
// (docs/review/06 §2.6). Run after `pnpm build` (the package script does both).
import {
  cpSync,
  realpathSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildZip } from './zip.mjs';

const REPO = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORTABLE = join(REPO, 'tools', 'portable');

/** Text with Windows line endings (for cmd.exe and Notepad), whatever the checkout has. */
export function crlf(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
}

/** Text with Unix line endings (a CRLF shebang line breaks start.sh). */
export function lf(text) {
  return text.replace(/\r\n/g, '\n');
}

function files(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else out.push(full);
  }
  return out;
}

/** Zip entry name for a file under `base`: always "/" separators. */
export function entryName(prefix, base, file) {
  return `${prefix}/${relative(base, file).split(sep).join('/')}`;
}

/** The third-party packages bundled into the game build (apps/game runtime dependencies). */
export const BUNDLED = ['phaser', 'preact', '@preact/signals', '@preact/signals-core'];

function packageDir(name) {
  const game = join(REPO, 'apps', 'game', 'node_modules');
  if (existsSync(join(game, name))) return realpathSync(join(game, name));
  // @preact/signals-core is a dependency of @preact/signals: its pnpm sibling.
  const signals = realpathSync(join(game, '@preact', 'signals'));
  return join(dirname(signals), name.split('/').pop());
}

/**
 * THIRD-PARTY-NOTICES.txt: name, version, licence and the full licence text of every
 * bundled package, plus the runtime and game content notes.
 */
export function notices(packages = BUNDLED, find = packageDir) {
  const parts = [
    'Fight For Peace - third-party notices',
    '=====================================',
    '',
    'The game build bundles the open-source packages below. Their licence texts follow.',
    '',
  ];
  for (const name of packages) {
    const dir = find(name);
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const file = readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
    if (!file) throw new Error(`No licence file in ${dir}`);
    parts.push(
      '-'.repeat(78),
      `${pkg.name} ${pkg.version} (${pkg.license})`,
      pkg.homepage ?? '',
      '',
      readFileSync(join(dir, file), 'utf8').trim(),
      '',
    );
  }
  parts.push(
    '-'.repeat(78),
    'Node.js',
    '',
    'Node.js is not included in this zip. When this computer has no Node.js 24 or newer,',
    'the start script downloads the official portable build from https://nodejs.org into',
    'the "runtime" folder (MIT licence and bundled notices: runtime/node/LICENSE).',
    '',
    '-'.repeat(78),
    'Game content',
    '',
    'The Fight For Peace code, characters, story text and artwork are by Guo Sheng.',
    'All rights reserved. Placeholder shapes are drawn by the game at run time.',
    '',
  );
  return parts.join('\n');
}

/**
 * Assembles the release folder and zip. Returns the paths and the zip's entry names.
 * @param {{ version: string, gameDir: string, outDir: string, portableDir?: string, noticeText?: string, manifestFile?: string }} o
 */
export function assemble({
  version,
  gameDir,
  outDir,
  portableDir = PORTABLE,
  noticeText = notices(),
  manifestFile = join(REPO, 'docs', 'release-manifest.json'),
}) {
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error(`No built game in ${gameDir}. Run pnpm build first.`);
  }
  // M23: the release manifest (versions, hashes, golden replays, provenance) goes into the
  // zip; it must be the one recorded for this version.
  const manifest = readFileSync(manifestFile, 'utf8');
  if (JSON.parse(manifest).game !== version) {
    throw new Error(
      `${relative(REPO, manifestFile)} is for ${JSON.parse(manifest).game}, not ${version}. Run RECORD=1 pnpm vitest run tests/release/manifest.test.ts.`,
    );
  }
  const name = `FightForPeace-${version}`;
  const stage = join(outDir, name);
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(join(stage, 'server'), { recursive: true });
  cpSync(gameDir, join(stage, 'game'), { recursive: true });
  const read = (f) => readFileSync(join(portableDir, f), 'utf8');
  const text = {
    'start.bat': crlf(read('start.bat')),
    'start.sh': lf(read('start.sh')),
    'start.command': lf(read('start.sh')),
    'README.txt': crlf(read('README.txt').replaceAll('@VERSION@', version)),
    'runtime.json': lf(read('runtime.json')),
    'THIRD-PARTY-NOTICES.txt': crlf(noticeText),
    VERSION: `${version}\n`,
    'manifest.json': lf(manifest),
    'server/server.mjs': lf(read('server.mjs')),
    'server/room.mjs': lf(read('room.mjs')),
    'server/get-node.ps1': crlf(read('get-node.ps1')),
  };
  for (const [file, body] of Object.entries(text)) writeFileSync(join(stage, file), body);
  const executable = new Set(['start.sh', 'start.command']);
  const entries = files(stage).map((f) => {
    const rel = relative(stage, f).split(sep).join('/');
    return {
      name: entryName(name, stage, f),
      data: readFileSync(f),
      mode: executable.has(rel) ? 0o755 : 0o644,
    };
  });
  const zipPath = join(outDir, `${name}.zip`);
  writeFileSync(zipPath, buildZip(entries));
  return { stage, zipPath, names: entries.map((e) => e.name) };
}

/** M35c (review 23 AC-21): a release may grow this much over the last recorded one. */
export const SIZE_GROWTH_LIMIT = 1.25;

/**
 * The n largest folders of the release folder, by the bytes of the files directly or
 * indirectly inside them, counted at `depth` folder levels below the release folder
 * (game/assets/environments, game/assets/heroes, …).
 * @returns {{ folder: string, bytes: number }[]}
 */
export function largestFolders(stage, n = 5, depth = 3) {
  const sizes = new Map();
  for (const f of files(stage)) {
    const parts = relative(stage, f).split(sep);
    if (parts.length < 2) continue;
    const folder = parts.slice(0, Math.min(depth, parts.length - 1)).join('/');
    sizes.set(folder, (sizes.get(folder) ?? 0) + statSync(f).size);
  }
  return [...sizes.entries()]
    .map(([folder, bytes]) => ({ folder, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.folder.localeCompare(b.folder))
    .slice(0, n);
}

/** Compares two dotted versions (0.30.0 < 0.35.2). */
function versionOrder(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1)
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}

/**
 * The zip size against the newest size recorded for an earlier version in the manifest's
 * `zipBytes`. `warn` when it grew more than SIZE_GROWTH_LIMIT (a soft check: the release is
 * still written; re-encoding is only done if Guo finds the zip too big).
 * @param {Record<string, number> | undefined} zipBytes
 * @returns {{ previous: { version: string, bytes: number } | null, ratio: number | null, warn: boolean }}
 */
export function sizeCheck(zipBytes, version, bytes) {
  const earlier = Object.entries(zipBytes ?? {})
    .filter(([v]) => versionOrder(v, version) < 0)
    .sort(([a], [b]) => versionOrder(b, a));
  if (earlier.length === 0) return { previous: null, ratio: null, warn: false };
  const [v, b] = earlier[0];
  const ratio = bytes / b;
  return { previous: { version: v, bytes: b }, ratio, warn: ratio > SIZE_GROWTH_LIMIT };
}

/** "412.3 MB" */
export function megabytes(bytes) {
  return `${(bytes / 1e6).toFixed(1)} MB`;
}

/** The lines `pnpm release` prints about the zip's size. */
export function sizeReport(stage, zipPath, version, zipBytes) {
  const bytes = statSync(zipPath).size;
  const lines = [`Zip size: ${megabytes(bytes)} (${bytes} bytes)`, 'Largest folders:'];
  for (const { folder, bytes: b } of largestFolders(stage))
    lines.push(`  ${megabytes(b).padStart(9)}  ${folder}`);
  const check = sizeCheck(zipBytes, version, bytes);
  if (check.previous)
    lines.push(
      `Against ${check.previous.version} (${megabytes(check.previous.bytes)}): ${Math.round(
        check.ratio * 100,
      )} %`,
    );
  else lines.push('No earlier release size is recorded in docs/release-manifest.json.');
  return { bytes, lines, check };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { version } = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  const manifestFile = join(REPO, 'docs', 'release-manifest.json');
  const { stage, zipPath, names } = assemble({
    version,
    gameDir: join(REPO, 'apps', 'game', 'dist'),
    outDir: join(REPO, 'release'),
    manifestFile,
  });
  console.log(`Wrote ${relative(REPO, zipPath)} (${names.length} files)`);
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  const { bytes, lines, check } = sizeReport(stage, zipPath, version, manifest.zipBytes);
  for (const l of lines) console.log(l);
  if (check.warn) {
    const text = `The zip grew ${Math.round((check.ratio - 1) * 100)} % since ${check.previous.version} (limit ${Math.round((SIZE_GROWTH_LIMIT - 1) * 100)} %).`;
    console.warn(
      process.env.GITHUB_ACTIONS ? `::warning title=Zip size::${text}` : `WARNING: ${text}`,
    );
  }
  // `--record-size` keeps this version's size in the manifest (once per release).
  if (process.argv.includes('--record-size')) {
    manifest.zipBytes = { ...(manifest.zipBytes ?? {}), [version]: bytes };
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`Recorded ${version}: ${bytes} bytes in ${relative(REPO, manifestFile)}`);
  }
}
