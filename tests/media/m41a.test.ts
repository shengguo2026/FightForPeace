import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ENEMIES, HEROES, OPS_DATA, WEAPONS } from '@ffp/sim';
import {
  OPERATIONS_MUSIC,
  OPERATIONS_STINGERS,
  OPS_BOARD_BG,
  OPS_CARD_STILL,
  OPS_DUTY_ROOM,
  OPS_F01,
  OPS_F01_STILL,
  OPS_ICONS,
  opsIcon,
} from '../../packages/platform/src/media/operations';
import { OPERATIONS_AMBIENCE_BEDS } from '../../packages/platform/src/media/operationssfx';
import {
  OPERATIONS_SFX,
  SFX_GROUPS,
  codedSfx,
  renderCodedSfx,
} from '../../packages/platform/src/media/codedSfx';
import { barMs } from '../../packages/platform/src/media/music';
import { stanceOf } from '../../packages/platform/src/assets/sprites';
import { M41_EN } from '../../apps/game/src/text/strings.m41';
import manifest from '../../packages/platform/src/assets/manifest.json';

/**
 * M41a Random Operations frame media (plan decisions 1, 5 to 7 and the Phase A scale check):
 * every picture, sheet, loop, cue and stinger is a delivered file; the RO-F01 loop keeps its
 * sound; every pool kit can walk in and leave; every weapon that may drop has a stance for every
 * hero and outfit; every sound is a coded recipe of family `sfx.ops.*` with a caption; and the
 * generator's modules read no clock and no world.
 */
type Sheet = { cols: number; rows: number; cells: unknown[] };
type Entry = {
  url: string;
  audio?: { ms: number };
  video?: { ms: number; audio?: boolean };
  sheet?: Sheet;
};
const assets = (manifest as { assets: Record<string, Entry> }).assets;
const root = join(__dirname, '../..');
const pub = (url: string) => join(root, 'apps/game/public', url);
const shell = (name: string) => pub(`art/shell/${name}.webp`);
const en = M41_EN as Record<string, string>;

describe('M41a pictures and the RO-F01 loop (decision 5)', () => {
  test('the board pictures, the key art, the cards and the icons exist', () => {
    for (const name of [OPS_BOARD_BG, OPS_CARD_STILL, OPS_F01_STILL])
      expect(existsSync(shell(name)), name).toBe(true);
    for (let i = 0; i < 6; i += 1) expect(existsSync(shell(`ro-card-${i}`))).toBe(true);
    expect(OPS_ICONS).toHaveLength(6);
    for (const icon of OPS_ICONS) expect(existsSync(shell(opsIcon(icon))), icon).toBe(true);
    for (const key of ['ui.ro-board-bg', 'story.operations.keyart', OPS_F01.still])
      expect(existsSync(pub(assets[key]!.url)), key).toBe(true);
  });

  test('RO-F01 is a seamless loop of about 7.6 s, silent (Guo, 2026-12-30)', () => {
    const clip = assets[OPS_F01.clip]!;
    expect(existsSync(pub(clip.url))).toBe(true);
    expect(clip.video!.ms).toBeGreaterThan(7000);
    expect(clip.video!.ms).toBeLessThan(8200);
    expect(clip.video!.audio).toBe(false);
  });

  test('the Stage 8 title loop carries no sound (Guo, 2026-12-30: no river sound in Stage 8)', () => {
    expect(assets['cine.stage8.title-loop']!.video!.audio).toBe(false);
  });

  test('every target names a sheet of the manifest (objects a cell of their sheet)', () => {
    expect(OPS_DATA.targets).toHaveLength(8);
    for (const t of OPS_DATA.targets) {
      const e = assets[t.art];
      expect(e?.sheet, t.id).toBeDefined();
      expect(existsSync(pub(e!.url)), t.id).toBe(true);
      expect(t.cell).toBeLessThan(e!.sheet!.cols * e!.sheet!.rows);
      expect(en[`ops.target.${t.id.slice('ops-target.'.length)}`], t.id).toBeTruthy();
    }
    // The four people each have a walk to leave with the responders (RO-6, lesson T1).
    for (const p of ['engineer', 'resident', 'courier', 'researcher'])
      expect(assets[`npc.ro-${p}.sheet.walk`], p).toBeDefined();
    for (const k of [
      'npc.ro-lead.sheet.walk',
      'npc.ro-lead.sheet.case-walk',
      'npc.ro-medic.sheet.walk',
      'npc.ro-responders.sheet.actions',
      'prop.ro-field',
    ])
      expect(existsSync(pub(assets[k]!.url)), k).toBe(true);
    expect(existsSync(join(root, 'docs/art/m41a-lineup.png'))).toBe(true);
  });
});

describe('M41a content tables (decision 1)', () => {
  test('every enemy file has one row; every arena and target has a name', () => {
    const files = readdirSync(join(root, 'packages/data/enemies'))
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => f.replace(/\.yaml$/, ''))
      .sort();
    const rows = OPS_DATA.enemies.map((e) => e.kit).sort();
    expect(rows).toEqual([...new Set(rows)]);
    expect(rows).toEqual(files);
    // The elite and master tiers are derived kits of their file, never rows of their own.
    for (const e of ENEMIES)
      if (!files.includes(e.id)) expect(e.id, e.id).toMatch(/-(elite|master)$/);
    expect(OPS_DATA.arenas).toHaveLength(21);
    for (const a of OPS_DATA.arenas)
      expect(en[`ops.arena.${a.id.slice('ops-arena.'.length)}`], a.id).toBeTruthy();
  });

  test('every pool kit can walk in, fight and leave (lesson T1)', () => {
    const missing: string[] = [];
    const keys = Object.keys(assets);
    for (const e of OPS_DATA.enemies) {
      if (e.exclude !== null) continue;
      const def = ENEMIES.find((x) => x.id === e.kit) as { art?: string } | undefined;
      const art = def?.art ?? e.kit;
      const sheets = keys
        .filter((k) => k.startsWith(`enemy.${art}.sheet.`))
        .map((k) => k.slice(`enemy.${art}.sheet.`.length));
      if (!sheets.some((x) => /walk|run|idle/.test(x))) missing.push(`${e.kit}: move`);
      if (!sheets.some((x) => /exit|flee|surrender|react|hit/.test(x)))
        missing.push(`${e.kit}: leave`);
    }
    expect(missing).toEqual([]);
  });

  test('every weapon that may drop has a stance for every hero and outfit (review 36 check 10)', () => {
    const missing: string[] = [];
    for (const w of OPS_DATA.weapons) {
      const def = WEAPONS.find((x) => x.id === w);
      expect(def, w).toBeDefined();
      for (const h of HEROES) {
        const outfits = [`hero.${h.id}.sheet.`];
        if (assets[`hero.${h.id}.base.sheet.idle`]) outfits.push(`hero.${h.id}.base.sheet.`);
        for (const pre of outfits) {
          const has = (k: string) => !!assets[pre + k];
          const s = stanceOf(def!, h.id, has);
          if (!s || !has(s.sheet) || !has(s.walk)) missing.push(`${w} ${pre}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test('the generator reads no clock, no platform random source and no world (RO-13)', () => {
    const dir = join(root, 'packages/sim/src/operations');
    for (const f of readdirSync(dir)) {
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src, f).not.toMatch(/\bDate\b|performance\.|Math\.random|crypto/);
      // M41b: the runtime of an operation (defeat.ts, ledger.ts) runs in the world; the
      // generator's own modules never read one.
      if (['rng.ts', 'generate.ts', 'manifest.ts', 'validate.ts'].includes(f))
        expect(src, f).not.toMatch(/from '\.\.\/(math\/rng|world)|from '\.\/(defeat|ledger)'/);
    }
  });
});

describe('M41a the score (decision 6)', () => {
  test('every cue state and stinger is a delivered file; loops hold whole bars', () => {
    expect(OPERATIONS_MUSIC.map((c) => c.id)).toEqual([
      'mus.ops.board',
      'mus.ops.waves',
      'mus.ops.help',
      'mus.ops.secured',
    ]);
    let states = 0;
    for (const c of OPERATIONS_MUSIC)
      for (const [name, s] of Object.entries(c.states)) {
        states += 1;
        const e = assets[s.asset];
        expect(e, s.asset).toBeDefined();
        expect(existsSync(pub(e!.url)), s.asset).toBe(true);
        const want = s.bars * barMs(c, name);
        expect(Math.abs(e!.audio!.ms - want) / want, s.asset).toBeLessThan(0.03);
        expect(en[c.title], c.id).toBeTruthy();
      }
    // The fourteen family states: board loop plus thirteen named states.
    expect(states).toBe(14);
    for (const id of Object.values(OPERATIONS_STINGERS)) {
      const e = assets[id];
      expect(e, id).toBeDefined();
      expect(existsSync(pub(e!.url)), id).toBe(true);
      expect(e!.audio!.ms, id).toBeLessThan(3000);
    }
  });

  test('the four Safeguard sections come from the approved second take', () => {
    for (const s of ['perimeter', 'threats', 'hold-the-line', 'extraction']) {
      const p = (assets[`mus.ops.help.${s}`] as { provenance?: { source: string } }).provenance;
      expect(p?.source).toBe('music/operations/03_Until Help Arrives_v2.mp3');
    }
  });
});

describe('M41a sounds (decision 7)', () => {
  test('every sound is a coded recipe of the Operations group with a caption', () => {
    expect(SFX_GROUPS.some((g) => g.group === 'operations' && g.label === 'Operations')).toBe(true);
    expect(OPERATIONS_SFX.length).toBeGreaterThanOrEqual(13);
    for (const d of OPERATIONS_SFX) {
      expect(d.id).toMatch(/^sfx\.ops\.[a-z-]+$/);
      expect(d.group).toBe('operations');
      expect(codedSfx(d.id)).toEqual(d);
      expect(en[`ops.caption.${d.id.slice('sfx.ops.'.length)}`], d.id).toBeTruthy();
      const a = renderCodedSfx(d.id)!;
      const b = renderCodedSfx(d.id)!;
      expect(a).toEqual(b);
      expect(Math.max(...a.map(Math.abs)), d.id).toBeGreaterThan(0.05);
    }
    expect(codedSfx('sfx.ops.objective-warning')!.category).toBe('critical');
  });

  test('the duty-room bed is a coded bed of the ambience synth', () => {
    expect(OPERATIONS_AMBIENCE_BEDS).toEqual([OPS_DUTY_ROOM]);
    expect(OPS_DUTY_ROOM).toBe('amb.ops.duty-room');
    const synth = readFileSync(join(root, 'apps/game/src/media/synth.ts'), 'utf8');
    expect(synth).toContain("kind === 'duty-room'");
    expect(en['ops.caption.duty-room']).toBeTruthy();
  });
});
