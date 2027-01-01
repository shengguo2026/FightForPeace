// `pnpm release:ops`: the Random Operations Seed-to-Result Validation Matrix at release size
// (expanded game modes spec §5.5.8, §19.4; review 35 RO-23; M41d plan decision 9): the static
// check of 10,000 manifests per category (two objectives × five difficulties × two player
// profiles), each validated, generated twice and carried through its share code and file, and
// the acceptance sweep of 20 bot runs per category with a stall detector. `pnpm release` runs
// the static layer before it packs the zip; `--sweep` adds the bot runs (about an hour).
//
//   node tools/ops-release.mjs [--sweep] [--manifests=N] [--bots=N]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const REPO = resolve(fileURLToPath(new URL('..', import.meta.url)));
const arg = (name, d) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.split('=')[1] : d;
};
const sweep = process.argv.includes('--sweep');
const env = {
  ...process.env,
  OPS_RELEASE_MANIFESTS: arg('manifests', '10000'),
  OPS_RELEASE_BOTS: sweep ? arg('bots', '20') : arg('bots', '0'),
};
console.log(
  `Random Operations release matrix: ${env.OPS_RELEASE_MANIFESTS} manifests and ${env.OPS_RELEASE_BOTS} bot runs per category`,
);
const r = spawnSync('pnpm', ['exec', 'vitest', 'run', 'packages/sim/test/m41d-release.test.ts'], {
  cwd: REPO,
  env,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(r.status ?? 1);
