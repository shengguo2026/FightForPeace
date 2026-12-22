// `pnpm smoke:portable [zip]`: the portable build's unzip-and-start smoke test (M9).
// Unzips the release zip into a fresh temp folder whose path has a space in it, starts
// the game with the zip's own start script (start.bat on Windows, start.sh elsewhere) the
// way a player would, waits for the local server, checks the page, the game script (it
// must carry this version) and the server's id answer, then stops the server again.
import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { readZip } from './zip.mjs';

const REPO = resolve(fileURLToPath(new URL('..', import.meta.url)));
const { version } = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
const zipPath = resolve(process.argv[2] ?? join(REPO, 'release', `FightForPeace-${version}.zip`));
const port = Number(process.env.FFP_SMOKE_PORT ?? 6400 + Math.floor(Math.random() * 200));
const windows = process.platform === 'win32';

function fail(message) {
  console.error(`Portable smoke test FAILED: ${message}`);
  process.exitCode = 1;
}

function unzip(file, into) {
  const zip = readFileSync(file);
  for (const e of readZip(zip)) {
    if (e.name.endsWith('/')) continue;
    const raw = zip.subarray(e.start, e.start + e.size);
    const out = join(into, ...e.name.split('/'));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, e.method === 8 ? inflateRawSync(raw) : raw);
    if (!windows) chmodSync(out, e.mode & 0o777 || 0o644);
  }
}

async function get(path) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.text();
}

function stop(child) {
  if (child.exitCode !== null) return;
  if (windows) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  }
}

/**
 * M14 browser matrix: `FFP_SMOKE_BROWSER=msedge` (or chromium, firefox, webkit) also plays
 * the first launch in that browser against the unzipped game and records its System check
 * (every capability and what it falls back to) in release/system-check-<browser>.json.
 */
async function browserCheck(name) {
  const require = createRequire(join(REPO, 'apps', 'game', 'package.json'));
  const pw = require('@playwright/test');
  const engine = name === 'firefox' ? pw.firefox : name === 'webkit' ? pw.webkit : pw.chromium;
  const channel = name === 'msedge' || name === 'chrome' ? name : undefined;
  const browser = await engine.launch({ channel });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://localhost:${port}/`);
    const id = (t) => page.locator(`[data-testid="${t}"]`);
    await id('setup-language-en').click({ timeout: 60_000 });
    await id('setup-next').click();
    await id('setup-layout-qwerty').click();
    await page.keyboard.press('Enter');
    await id('setup-name').fill('Guo');
    await id('setup-finish').click();
    await id('village').waitFor();
    await id('menu-settings').click();
    await id('settings-system').click();
    await id('system-check').waitFor();
    const caps = await page.locator('[data-testid^="system-cap-"]').evaluateAll((rows) =>
      rows.map((r) => ({
        id: r.getAttribute('data-testid').slice('system-cap-'.length),
        ok: r.getAttribute('data-ok') === 'true',
        text: r.innerText.replace(/\s+/g, ' ').trim(),
      })),
    );
    const browserLine = await id('system-browser').innerText();
    mkdirSync(join(REPO, 'release'), { recursive: true });
    writeFileSync(
      join(REPO, 'release', `system-check-${name}.json`),
      JSON.stringify({ browser: browserLine, caps }, null, 2),
    );
    await page.screenshot({ path: join(REPO, 'release', `system-check-${name}.png`) });
    for (const c of caps) console.log(`  ${c.ok ? 'ok     ' : 'missing'} ${c.text}`);
    const missingRequired = caps.filter((c) => ['renderer', 'keyboard'].includes(c.id) && !c.ok);
    if (missingRequired.length) throw new Error(`${name}: required capability missing`);
    if (!caps.find((c) => c.id === 'storage')?.ok) throw new Error(`${name}: saves are not kept`);
    if (errors.length) throw new Error(`${name}: page errors: ${errors.join('; ')}`);
    console.log(`${browserLine}: first launch and System check passed`);
  } finally {
    await browser.close();
  }
}

/**
 * M35c Release 2 (`FFP_SMOKE_RELEASE2=1`, with FFP_SMOKE_BROWSER): in the unzipped build,
 * plays the first beat of each Release 2 content (Stage 4, Stage 5, Storm over Qinglan, No
 * Escape at Reedwater, The Medicine Road) for a few seconds with the keyboard: the HUD
 * stands, the picture moves, no page error. Returns the first-launch profile's name.
 */
export const RELEASE2_CONTENT = ['stage4', 'stage5', 'storm', 'reedwater', 'medicineroad'];

async function release2Check(name) {
  const require = createRequire(join(REPO, 'apps', 'game', 'package.json'));
  const pw = require('@playwright/test');
  const engine = name === 'firefox' ? pw.firefox : name === 'webkit' ? pw.webkit : pw.chromium;
  const channel = name === 'msedge' || name === 'chrome' ? name : undefined;
  const browser = await engine.launch({ channel });
  try {
    for (const stage of RELEASE2_CONTENT) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${port}/?stage=${stage}&difficulty=easy`);
      await page.locator('[data-testid="stage-hud"]').waitFor({ timeout: 120_000 });
      await page.waitForTimeout(3000);
      const before = await page.locator('canvas').first().screenshot();
      await page.keyboard.down('KeyD');
      await page.waitForTimeout(2500);
      await page.keyboard.up('KeyD');
      await page.keyboard.press('KeyT');
      await page.waitForTimeout(1000);
      const after = await page.locator('canvas').first().screenshot();
      await page.screenshot({ path: join(REPO, 'release', `release2-${stage}-${name}.png`) });
      if (before.equals(after)) throw new Error(`${stage}: the picture did not move`);
      if (errors.length) throw new Error(`${stage}: page errors: ${errors.join('; ')}`);
      console.log(`${stage}: the first beat plays`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

/** After a restart of the start script: the profile made at first launch is still there. */
async function profileKept(name) {
  const require = createRequire(join(REPO, 'apps', 'game', 'package.json'));
  const pw = require('@playwright/test');
  const engine = name === 'firefox' ? pw.firefox : name === 'webkit' ? pw.webkit : pw.chromium;
  const channel = name === 'msedge' || name === 'chrome' ? name : undefined;
  const browser = await engine.launch({ channel });
  try {
    // A new browser profile: only the saves the portable server keeps can bring it back.
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://localhost:${port}/`);
    await page
      .locator('[data-testid="village"], [data-testid="setup-language-en"]')
      .first()
      .waitFor({
        timeout: 60_000,
      });
    if (!(await page.locator('[data-testid="village"]').isVisible()))
      throw new Error('after the restart the game asked for first-launch setup again');
    const who = (await page.locator('[data-testid="menu-profile"]').innerText()).trim();
    if (!who.includes('Guo')) throw new Error(`after the restart the profile is "${who}"`);
    console.log(`Restarted: profile "${who}" kept`);
  } finally {
    await browser.close();
  }
}

/** Starts the zip's own start script the way a player would. */
function startScript(app, env) {
  const args = ['--no-open', '--port', String(port)];
  return windows
    ? // With /s, cmd strips the outermost pair of quotes, so the quoted path (it has a space)
      // goes inside one more pair, as Explorer does when the player double-clicks start.bat.
      spawn('cmd.exe', ['/d', '/s', '/c', `""${join(app, 'start.bat')}" ${args.join(' ')}"`], {
        cwd: app,
        env,
        windowsVerbatimArguments: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawn(join(app, 'start.sh'), args, {
        cwd: app,
        env,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
}

/** Waits for the local server's page (the start script may first fetch Node.js). */
async function waitForPage(child) {
  let html = '';
  const until = Date.now() + 90_000;
  while (!html) {
    if (child.exitCode !== null) throw new Error(`the start script exited (${child.exitCode})`);
    if (Date.now() > until) throw new Error('the server did not answer within 90 s');
    try {
      html = await get('/');
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return html;
}

async function main() {
  if (!existsSync(zipPath)) throw new Error(`${zipPath} not found. Run pnpm release first.`);
  const tmp = mkdtempSync(join(tmpdir(), 'ffp smoke '));
  unzip(zipPath, tmp);
  const app = join(tmp, `FightForPeace-${version}`);
  for (const f of [
    'start.bat',
    'start.sh',
    'start.command',
    'README.txt',
    'THIRD-PARTY-NOTICES.txt',
  ]) {
    if (!existsSync(join(app, f))) throw new Error(`${f} is missing from the zip`);
  }
  console.log(`Unzipped to "${app}"; starting on port ${port}`);
  const env = { ...process.env, FFP_SAVES_DIR: join(tmp, 'user-saves') };
  let output = '';
  const launch = () => {
    const child = startScript(app, env);
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    return child;
  };
  let child = launch();
  try {
    const html = await waitForPage(child);
    if (!html.includes('<title>Fight For Peace</title>')) throw new Error('/ is not the game page');
    const script = /<script[^>]+src="\.?\/?([^"]+\.js)"/.exec(html)?.[1];
    if (!script) throw new Error('the page has no game script');
    const js = await get(`/${script}`);
    if (!js.includes(version)) throw new Error(`the game script does not carry version ${version}`);
    const id = JSON.parse(await get('/__ffp/id'));
    if (id.version !== version) throw new Error(`the server reports version ${id.version}`);
    // M12: the LAN room opens (a code, a port, the host token) and closes again.
    const res = await fetch(`http://127.0.0.1:${port}/__ffp/room`, {
      method: 'POST',
      signal: AbortSignal.timeout(5000),
    });
    const room = await res.json();
    if (!res.ok || !/^[A-Z2-9]{4}$/.test(room.code ?? '') || !room.port || !room.token)
      throw new Error(`the room API answered ${res.status} ${JSON.stringify(room)}`);
    const ping = await fetch(`http://127.0.0.1:${room.port}/ffp-room/ping`, {
      signal: AbortSignal.timeout(3000),
    });
    if ((await ping.json()).app !== 'fight-for-peace-room')
      throw new Error('the room listener does not answer');
    await fetch(`http://127.0.0.1:${port}/__ffp/room`, { method: 'DELETE' });
    console.log(`Room ${room.code} opened on port ${room.port} and closed again`);
    const last = readFileSync(join(app, 'logs', 'last-port.txt'), 'utf8').trim();
    if (last !== String(port)) throw new Error(`logs/last-port.txt says ${last}`);
    const browserName = process.env.FFP_SMOKE_BROWSER;
    if (browserName) await browserCheck(browserName);
    if (browserName && process.env.FFP_SMOKE_RELEASE2) {
      await release2Check(browserName);
      // Quit (the start script stops) and start again: the profile is kept.
      stop(child);
      await new Promise((r) => setTimeout(r, 1500));
      child = launch();
      await waitForPage(child);
      await profileKept(browserName);
    }
    console.log(`Portable smoke test passed: Fight For Peace ${version} on port ${port}`);
  } catch (err) {
    fail(err.message);
    console.error(output);
  } finally {
    stop(child);
  }
}

main().catch((err) => fail(err.message));
