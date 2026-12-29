import { readFileSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import {
  GENERATED_PATH,
  HeroDataError,
  compileHero,
  enemyFiles,
  generate,
  heroFiles,
  loadCoop,
  loadHero,
  loadGreenhouse,
  loadMounted,
  loadMissions,
  loadObjectives,
  loadArenas,
  loadStage,
  loadWeapon,
  stageFileList,
} from '../src/generate';

const files = heroFiles();
const load = (name: string) =>
  loadHero(
    readFileSync(
      files.find((f) => f.endsWith(name))!,
      'utf8',
    ),
  );

test('the committed heroes.gen.ts is up to date (run pnpm gen:heroes)', () => {
  // A Windows checkout may have CRLF line endings; compare the text, not the line endings.
  expect(readFileSync(GENERATED_PATH, 'utf8').replace(/\r\n/g, '\n')).toBe(generate());
});

test('roster order puts the founders first, then the twins (M16), then Stage 5 (M32)', () => {
  expect(files.map((f) => basename(f))).toEqual([
    'mountain.yaml',
    'river.yaml',
    'wind.yaml',
    'fire.yaml',
    // M32: the historical heroes, appended (roster indices are encoded).
    'young-sheng-guo.yaml',
    'liang-zhen.yaml',
    // M33a: Lin Lan, the Reedwater guest hero, appended.
    'lin-lan.yaml',
    // M38a: the Wayfarer Watch founders of The Road Between, appended.
    'kael.yaml',
    'soren.yaml',
    'chen-yue.yaml',
  ]);
});

const NORMAL = ['standing', 'aerial', 'ground', 'dash', 'low'];

const SAR: Record<string, [number, number | number[], number]> = {
  'masons-touch': [5, 3, 9],
  'brace-elbow': [7, 3, 12],
  'gatepost-hammer': [11, 4, 19],
  'stone-shoulder': [12, 5, 18],
  'anchor-hook': [8, 3, 14],
  'high-bank-lift': [10, 4, 20],
  'low-bank-sweep': [9, 4, 17],
  'rafter-palm': [5, 4, 8],
  'stonefall-knee': [9, 6, 14],
  'cornerstone-sweep': [8, 5, 12],
  'settling-palm': [8, 4, 15],
  'lockgate-press': [10, [6, 1, 5, 1, 5], 20],
  'foundation-rise': [12, 5, 23],
  'rampart-charge': [9, 5, 18],
  'faultline-reap': [8, 5, 22],
  'reed-tap': [4, 3, 8],
  'turning-current': [6, 3, 10],
  'open-channel-kick': [9, 4, 16],
  'rapids-step': [7, 4, 13],
  'ebb-heel': [8, 3, 15],
  'northbank-arc': [8, 4, 16],
  'southbank-slide': [9, 6, 18],
  'reedwing-tap': [4, 4, 7],
  'current-chase': [7, 5, 10],
  'bank-switch-arc': [8, 6, 12],
  'ebbturn-heel': [6, 4, 9],
  'skipping-current': [6, 4, 12],
  'rising-eddy': [9, 5, 20],
  'rapid-crossing': [6, 5, 15],
  'undertow-slide': [6, 7, 24],
};

test.each([
  ['mountain.yaml', { standing: 7, aerial: 3, ground: 3, dash: 1, low: 1 }],
  ['river.yaml', { standing: 7, aerial: 4, ground: 2, dash: 1, low: 1 }],
])('%s has 15 actions with the §10.2 category split and Appendix B frame data', (file, split) => {
  const hero = load(file);
  // Counters, Specials, Ultimates and grab moves are counted separately from the 15
  // normal actions (F&D §13).
  const normals = hero.actions.filter((a) => NORMAL.includes(a.category));
  expect(normals).toHaveLength(15);
  const counts: Record<string, number> = {};
  for (const a of normals) counts[a.category] = (counts[a.category] ?? 0) + 1;
  expect(counts).toEqual(split);
  for (const a of normals) {
    expect([a.frames.startup, a.frames.active, a.frames.recovery]).toEqual(SAR[a.id]);
    expect(a.frames.landing ?? false).toBe(a.category === 'aerial');
  }
});

// A Windows checkout may have CRLF line endings: edits below match LF text.
const base = readFileSync(files[0]!, 'utf8').replace(/\r\n/g, '\n');

test('a missing link target fails with a readable message', () => {
  const bad = base.replace('to: brace-elbow,', 'to: brace-elbo,');
  expect(() => loadHero(bad)).toThrow(/unknown action "brace-elbo"/);
});

test('two actions on one input slot fail', () => {
  const bad = base.replace(
    'input: { context: neutral, dir: backward }',
    'input: { context: neutral, dir: forward }',
  );
  expect(() => loadHero(bad)).toThrow(HeroDataError);
  expect(() => loadHero(bad)).toThrow(/both use input neutral\/forward/);
});

test('a negative frame count fails the schema', () => {
  const bad = base.replace('recovery: 9 }', 'recovery: -9 }');
  expect(() => loadHero(bad)).toThrow(/frames\/recovery/);
});

test('pose IDs name the hero, category and action', () => {
  const compiled = compileHero(load('mountain.yaml')) as { actions: { pose: string }[] };
  expect(compiled.actions[7]!.pose).toBe('hero.mountain.pose.aerial.rafter-palm');
});

test('another hero file becomes another roster entry with no code change (Review Focus 7)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'heroes-'));
  for (const f of files) copyFileSync(f, join(dir, basename(f)));
  writeFileSync(join(dir, 'zz-test.yaml'), base.replace('id: mountain', 'id: test-hero'));
  const source = generate(heroFiles(join(dir, '/')), [], undefined, null);
  expect(source).toContain('"id": "test-hero"');
  expect(source.match(/"bodyWidth"/g)).toHaveLength(files.length + 1);
});

describe('Academy recipes (M3)', () => {
  test.each(['mountain.yaml', 'river.yaml'])('%s has the three §8.3 recipes', (file) => {
    const hero = load(file);
    // M35b adds the Core Curriculum's cancel route after them.
    expect(hero.recipes?.map((r) => r.family)).toEqual([
      'foundation',
      'aerial',
      'ground',
      'cancel',
    ]);
    expect(hero.recipes?.find((r) => r.family === 'ground')?.setup?.counterHit).toBe(true);
  });

  test('a recipe step naming an unknown action fails with a readable message', () => {
    const bad = base.replace(
      'steps: [masons-touch, brace-elbow, gatepost-hammer]',
      'steps: [masons-touch, brace-elbo]',
    );
    expect(() => loadHero(bad)).toThrow(/recipe "foundation" names unknown action "brace-elbo"/);
  });

  test('alternatives compile to action indices and jump steps are hints', () => {
    const compiled = compileHero(load('mountain.yaml')) as {
      actions: { id: string }[];
      recipes: { steps: { jump: boolean; any: number[] }[] }[];
    };
    const ids = (any: number[]) => any.map((i) => compiled.actions[i]!.id);
    expect(compiled.recipes[1]!.steps[1]).toEqual({ jump: true, any: [] });
    expect(ids(compiled.recipes[2]!.steps[2]!.any)).toEqual(['lockgate-press', 'foundation-rise']);
  });
});

describe('Defense data (M4)', () => {
  const trainer = () => loadHero(readFileSync(enemyFiles()[0]!, 'utf8'), 'trainer.yaml', 'enemy');

  test.each(['mountain.yaml', 'river.yaml'])(
    '%s has one counter action, after the normals',
    (file) => {
      const hero = load(file);
      const counters = hero.actions.filter((a) => a.category === 'counter');
      expect(counters).toHaveLength(1);
      expect(hero.actions[15]!.category).toBe('counter');
      expect(counters[0]!.input.context).toBe('counter');
    },
  );

  test('the training enemy has one attack per defense-response profile', () => {
    const t = trainer();
    expect(enemyFiles().map((f) => basename(f))[0]).toBe('trainer.yaml');
    const tags = Object.fromEntries(t.actions.map((a) => [a.id, a.tags ?? []]));
    expect(Object.keys(tags)).toEqual([
      'jab',
      'club',
      'thrust',
      'two-step',
      'barrage',
      'bell-hammer',
      'collar-grab',
      'rope-snare',
      'disarming-swipe',
    ]);
    expect(tags['disarming-swipe']).toEqual(expect.arrayContaining(['selectOnly']));
    expect(tags['jab']).toContain('counterable');
    expect(tags['club']).toContain('guardPressure');
    expect(tags['thrust']).toEqual(expect.arrayContaining(['guardPiercing', 'uncounterable']));
    expect(tags['two-step']).toContain('deflectBreak');
    expect(tags['bell-hammer']).toEqual(expect.arrayContaining(['unblockable', 'uncounterable']));
    for (const a of t.actions) expect(a.input.context).toBe('script');
  });

  test('guard cost and block-stun compile with defaults', () => {
    const c = compileHero(trainer(), 'enemy') as {
      actions: { id: string; guardCost: number; blockstun: number; pose: string }[];
    };
    const club = c.actions.find((a) => a.id === 'club')!;
    expect(club.guardCost).toBe(35);
    expect(club.blockstun).toBe(18);
    expect(club.pose).toBe('enemy.trainer.pose.standing.club');
    const m = compileHero(load('mountain.yaml')) as {
      actions: { guardCost: number; blockstun: number }[];
    };
    expect(m.actions[0]).toMatchObject({ guardCost: 10, blockstun: 14 });
  });

  test('a hero attack cannot be unblockable', () => {
    const bad = base.replace('tags: [wallBounce]', 'tags: [wallBounce, unblockable]');
    expect(() => loadHero(bad)).toThrow(/tag unblockable is for enemies only/);
  });

  test('a counter action must use the counter context', () => {
    const bad = base.replace(
      'input: { context: counter, dir: neutral }',
      'input: { context: neutral, dir: neutral }',
    );
    expect(() => loadHero(bad)).toThrow(/counter actions use category and context counter/);
  });
});

describe('Specials, Ultimates and grabs (M5)', () => {
  const B3: Record<string, [number, number | number[], number]> = {
    'stonewake-palm': [12, 4, 22],
    'gatebreaker-advance': [16, 8, 28],
    'rising-rampart': [7, 8, 30],
    'rivergate-oath': [10, [3, 4, 3, 4, 3, 4, 3], 42],
    'current-crescent': [10, 3, 20],
    'gale-wheel': [8, [3, 1, 2, 1, 3, 1, 2, 1, 4], 23],
    'ebbstep-return': [6, 4, 26],
    'tempest-crossing': [8, [3, 3, 3, 2, 3, 2, 3, 2, 5], 40],
  };
  const span = (a: number | number[]) => (Array.isArray(a) ? a.reduce((s, n) => s + n, 0) : a);

  test.each([
    [
      'mountain.yaml',
      ['stonewake-palm', 'gatebreaker-advance', 'rising-rampart'],
      'rivergate-oath',
    ],
    ['river.yaml', ['current-crescent', 'gale-wheel', 'ebbstep-return'], 'tempest-crossing'],
  ])('%s: core Specials and signature Ultimate with Appendix B.3 frames', (file, specials, ult) => {
    const hero = load(file);
    const core = hero.actions.filter((a) => a.category === 'special' && !a.catalogue);
    expect(core.map((a) => a.id)).toEqual(specials);
    expect(core.map((a) => a.input.dir)).toEqual(['neutral', 'forward', 'backward']);
    const ults = hero.actions.filter((a) => a.category === 'ultimate' && !a.catalogue);
    expect(ults.map((a) => [a.id, a.input.dir])).toEqual([[ult, 'neutral']]);
    for (const a of [...core, ...ults]) {
      expect([a.frames.startup, a.frames.active, a.frames.recovery]).toEqual(B3[a.id]);
    }
    // Ultimates: 24 (Mountain) and 26 (River) active frames, as in B.3.
    expect(span(ults[0]!.frames.active)).toBe(file === 'mountain.yaml' ? 24 : 26);
  });

  test.each(['mountain.yaml', 'river.yaml'])(
    '%s has two catalogue moves and the six grab-route moves',
    (file) => {
      const hero = load(file);
      const cat = hero.actions.filter((a) => a.catalogue);
      expect(cat.map((a) => a.category).sort()).toEqual(['special', 'ultimate']);
      const ctx = hero.actions
        .filter((a) => a.input.context.startsWith('grab'))
        .map((a) => `${a.input.context}/${a.input.dir}`)
        .sort();
      expect(ctx).toEqual([
        'grab/neutral',
        'grabExtension/neutral',
        'grabRelease/neutral',
        'grabSpecial/neutral',
        'grabThrow/backward',
        'grabThrow/neutral',
      ]);
      expect(hero.actions.length).toBeLessThanOrEqual(32);
    },
  );

  test('the neutral slot holds a fixed signature only', () => {
    const bad = base.replace(
      'input: { context: special, dir: neutral }\n    frames: { startup: 12',
      'input: { context: special, dir: neutral }\n    catalogue: true\n    frames: { startup: 12',
    );
    expect(() => loadHero(bad)).toThrow(/neutral slot holds a fixed signature/);
  });

  test('a hero kit without a grab fails', () => {
    const bad = base.replace(
      'input: { context: grab, dir: neutral }',
      'input: { context: grab, dir: up }',
    );
    expect(() => loadHero(bad)).toThrow(/no grab move/);
  });

  test('restraint is an enemy-only outcome', () => {
    const bad = base.replace(
      'tags: [opensGroundWindow]\n',
      'tags: [opensGroundWindow, restraint]\n',
    );
    expect(() => loadHero(bad)).toThrow(/tag restraint is for enemies only/);
  });

  test("the training enemy's grabs carry their hold data and tags", () => {
    const t = loadHero(readFileSync(enemyFiles()[0]!, 'utf8'), 'trainer.yaml', 'enemy');
    const collar = t.actions.find((a) => a.id === 'collar-grab')!;
    const snare = t.actions.find((a) => a.id === 'rope-snare')!;
    expect(collar.grab).toEqual({ hold: 48, escapeFrom: 20, escapeWindow: 11 });
    expect(collar.tags).toContain('rescueInterruptible');
    expect(snare.tags).toEqual(expect.arrayContaining(['restraint', 'rescueInterruptible']));
    expect(snare.grab?.restraint).toBe(150);
  });
});

describe('co-op rules (M8)', () => {
  const coopPath = new URL('../coop/coop.yaml', import.meta.url);
  // CRLF-safe: a Windows checkout may have CRLF endings; YAML parsing does not care.
  const coop = readFileSync(coopPath, 'utf8');
  const heroes = () => files.map((f) => loadHero(readFileSync(f, 'utf8'), basename(f)));

  test('coop.yaml loads against the roster and names no hero', () => {
    const c = loadCoop(coop, heroes());
    expect(c.teamFinishers.map((f) => [f.id, f.pair])).toEqual([
      ['twin-accord', ['twin', 'twin']],
      ['confluence', ['guardian', 'guardian']],
      // M32: Sheng Guo and Liang Zhen (tag `defender`) before the generic rows.
      ['two-defenders', ['defender', 'defender']],
      // M38b: two founders of the Wayfarer Watch (tag `wayfarer`).
      ['wayfarer-strike', ['wayfarer', 'wayfarer']],
    ]);
    expect(coop).not.toMatch(/\bmountain\b|\briver\b|\bwind\b|\bfire\b/);
  });

  test('a hero action with an undeclared handoff tag fails', () => {
    const hs = heroes();
    hs[0]!.actions[0]!.tags = ['handoffSomewhere'];
    expect(() => loadCoop(coop, hs)).toThrow(/handoff tag handoffSomewhere is not declared/);
  });

  test('a paired hero without the team move fails', () => {
    const hs = heroes();
    hs[1]!.actions = hs[1]!.actions.filter((a) => a.category !== 'team');
    expect(() => loadCoop(coop, hs)).toThrow(/river has no team move "confluence-strike"/);
  });

  test('team finisher parts use category and context team together', () => {
    const bad = base.replace('category: team', 'category: special');
    expect(() => loadHero(bad)).toThrow(HeroDataError);
  });
});

// --- M9 stage definitions -----------------------------------------------------------------

const KITS = [
  'trainer',
  'recruit',
  'shield',
  'runner',
  'overseer',
  'lookout',
  'enforcer',
  'commander',
];
/** M33b: stage files sort by name (reedwater.yaml before stage1.yaml): pick by name. */
const stageFile = (name: string) => stageFileList().find((f) => f.endsWith(`/${name}`))!;
const stage1 = () => readFileSync(stageFile('stage1.yaml'), 'utf8');

test('stage1.yaml compiles to eight beats with one arena per beat and per camera lock', () => {
  const { stage, arenas } = loadStage(stage1(), KITS, 100) as {
    stage: { beats: { base: number; locks: { arena: number }[] }[] };
    arenas: { id: string; stage: boolean }[];
  };
  expect(stage.beats).toHaveLength(8);
  const locks = stage.beats.reduce((n, b) => n + b.locks.length, 0);
  expect(arenas).toHaveLength(8 + locks);
  expect(arenas.every((a) => a.stage)).toBe(true);
  expect(stage.beats[0]!.base).toBe(100);
  expect(stage.beats[0]!.locks[0]!.arena).toBe(101);
});

test('a lock whose enemies start outside its view is rejected', () => {
  const bad = stage1().replace(
    '{ kit: recruit, x: 1500, z: 760 }',
    '{ kit: recruit, x: 4000, z: 760 }',
  );
  expect(() => loadStage(bad, KITS, 0)).toThrow(/starts outside its view/);
});

test('an unknown enemy kit in a lock is rejected', () => {
  const bad = stage1().replace(
    '{ kit: shield, x: 4000, z: 820 }',
    '{ kit: dragon, x: 4000, z: 820 }',
  );
  expect(() => loadStage(bad, KITS, 0)).toThrow(/unknown enemy kit "dragon"/);
});

test('the stage must end on the sponsor evidence', () => {
  const bad = stage1().replace(/\n {4}# Appears when the Commander[\s\S]*$/, '\n');
  expect(() => loadStage(bad, KITS, 0)).toThrow(/must hold the sponsor evidence/);
});

test('a stage may lock its roster and add guests; unknown heroes are rejected', () => {
  const src = stage1().replace(
    "name: 'The Broken Water Pact'",
    "name: 'X'\nroster: [river]\nguests: [mountain]",
  );
  const { stage } = loadStage(src, KITS, 0, 's.yaml', ['mountain', 'river']) as {
    stage: { roster: string[]; guests: string[] };
  };
  expect(stage.roster).toEqual(['river']);
  expect(stage.guests).toEqual(['mountain']);
  const bad = src.replace('roster: [river]', 'roster: [kael]');
  expect(() => loadStage(bad, KITS, 0, 's.yaml', ['mountain', 'river'])).toThrow(
    /unknown roster hero "kael"/,
  );
});

test('beats follow in file order unless they branch with next', () => {
  const { stage } = loadStage(stage1(), KITS, 0) as { stage: { beats: { next: number[] }[] } };
  expect(stage.beats.map((b) => b.next)).toEqual([[1], [2], [3], [4], [5], [6], [7], []]);
  const branch = stage1().replace(
    "objective: 'Cross the dry fields toward the bridge'",
    "objective: 'Cross the dry fields toward the bridge'\n    next: [bridge, rescue]",
  );
  const out = loadStage(branch, KITS, 0) as { stage: { beats: { next: number[] }[] } };
  expect(out.stage.beats[0]!.next).toEqual([1, 2]);
  const back = stage1().replace(
    "objective: 'Break the formation on the bridge'",
    "objective: 'Break the formation on the bridge'\n    next: [fields]",
  );
  expect(() => loadStage(back, KITS, 0)).toThrow(/must come later in the file/);
  const skip = stage1().replace(
    "objective: 'Cross the dry fields toward the bridge'",
    "objective: 'Cross the dry fields toward the bridge'\n    next: [rescue]",
  );
  expect(() => loadStage(skip, KITS, 0)).toThrow(/bridge: no beat leads here/);
});

// --- M20 Stage 2 journey ---------------------------------------------------------------

const S2_KITS = [
  ...KITS,
  'claimhand',
  'glassrunner',
  'reaver',
  'marauder',
  'saboteur',
  'signalman',
  'enforcer2',
  'marek',
  'rider',
];
const stage2 = () => readFileSync(stageFile('stage2.yaml'), 'utf8');

describe('Stage 2 journey (M20)', () => {
  test('stage2.yaml compiles to corridor and room beats with branches and an epilogue', () => {
    const { stage } = loadStage(stage2(), S2_KITS, 0, 'stage2.yaml') as {
      stage: {
        beats: {
          corridor: string;
          room: string;
          segment: number;
          branch: { keep: number } | null;
        }[];
        epilogue: { id: string; by: string }[];
        score: { branch: number };
      };
    };
    expect(stage.beats).toHaveLength(14);
    expect(stage.beats.filter((b) => b.corridor)).toHaveLength(2);
    expect(stage.beats.filter((b) => b.room)).toHaveLength(12);
    expect(stage.beats.filter((b) => b.branch).map((b) => b.branch!.keep)).toEqual([1, 1, 1]);
    expect(stage.epilogue.map((e) => e.id)).toContain('depot');
    expect(stage.score.branch).toBeGreaterThan(0);
  });

  test('a corridor beat holds no workers, a branch goal names what its beat has', () => {
    const workers = stage2().replace(
      'corridor: perimeter-pursuit',
      'corridor: perimeter-pursuit\n    workers:\n      - { x: 500, z: 700, look: a }',
    );
    expect(() => loadStage(workers, S2_KITS, 0)).toThrow(/corridor beat holds no workers/);
    const clue = stage2().replace(/ {4}clue:\n {6}x: 800[\s\S]*?among them\.'\n/, '');
    expect(() => loadStage(clue, S2_KITS, 0)).toThrow(/names a record the beat does not have/);
    const both = stage2().replace(
      'corridor: perimeter-pursuit',
      'corridor: perimeter-pursuit\n    room: beat-loading-yard',
    );
    expect(() => loadStage(both, S2_KITS, 0)).toThrow(/a corridor or a room, not both/);
  });

  test('beats must name a known room (as wide as the room) and a known corridor', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ffp-s2-'));
    const write = (src: string) => {
      const f = join(dir, 'stage2.yaml');
      writeFileSync(f, src);
      return [stageFile('stage1.yaml'), f];
    };
    const gen = (src: string) =>
      generate(heroFiles(), enemyFiles(), undefined, undefined, undefined, write(src));
    expect(() => gen(stage2().replace('room: s2-recovery-bay', 'room: s2-nowhere'))).toThrow(
      /unknown room "s2-nowhere"/,
    );
    expect(() => gen(stage2().replace('corridor: marek-intercept', 'corridor: moon-road'))).toThrow(
      /unknown corridor "moon-road"/,
    );
    expect(() =>
      gen(
        stage2().replace(
          '    width: 1920\n    heroX: 300\n    segment: 4\n    room: s2-recovery-bay',
          '    width: 2400\n    heroX: 300\n    segment: 4\n    room: s2-recovery-bay',
        ),
      ),
    ).toThrow(/differs from room "s2-recovery-bay"/);
    expect(() =>
      gen(stage2().replace('assets: [seed-west, seed-east]', 'assets: [seed-north]')),
    ).toThrow(/keeps "seed-north", not an asset of room "s2-seed-reserve-bay"/);
  }, 20_000); // runs the whole generator five times; it grows with every room added (M36d CI hit 5.2 s)
});

describe('mounted system (M17)', () => {
  const MOUNTED = readFileSync(new URL('../mounted/mounted.yaml', import.meta.url), 'utf8');
  // M38a: the founders appended.
  const IDS = [
    'mountain',
    'river',
    'wind',
    'fire',
    'young-sheng-guo',
    'liang-zhen',
    'lin-lan',
    'kael',
    'soren',
    'chen-yue',
  ];
  const mounted = (src = MOUNTED) =>
    loadMounted(src, IDS) as {
      heroes: { slot: number }[][];
      corridors: { id: string }[];
    };

  test('mounted.yaml compiles: six slots per hero in roster order, the Stage 2 corridors first, then the M24 Lab corridor', () => {
    const m = mounted();
    expect(m.heroes).toHaveLength(10);
    for (const kit of m.heroes) expect(kit.map((a) => a.slot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(m.corridors.map((c) => c.id)).toEqual([
      'perimeter-pursuit',
      'marek-intercept',
      'pursuit-m24-mounts',
      // M27: appended (corridor indices are encoded).
      'horse-test-track',
      // M28: the Stage 3 horse corridors.
      's3-switchback-ride',
      's3-ridge-pursuit',
      // M31a: the Council bike's Broken-Road test track.
      'broken-road-track',
      's4-broken-road',
      // M32a: the Stage 5 relay test ride.
      'relay-test-ride',
      // M32b: the Stage 5 journey's Reserve Relay Ride.
      's5-relay-ride',
      // M34d: the Medicine Road's Harrier Run.
      'mr-harrier-run',
      // M36c: the Stage 6 Courier Pursuit.
      'pursuit-s6',
      // M39c: the Stage 7 cleanup convoy on the cargo bike.
      'pursuit-s7',
      // M40d: the Stage 8 Hub ride in its three route states.
      'pursuit-s8',
      'pursuit-s8-disrupted',
      'pursuit-s8-forced',
    ]);
  });

  test('a hero without a mounted kit is rejected', () => {
    expect(() => loadMounted(MOUNTED, [...IDS, 'lake'])).toThrow(/hero "lake" has no mounted kit/);
  });

  test('a kit missing its lean is rejected', () => {
    const bad = MOUNTED.replace(/slot: lean/, 'slot: hop');
    expect(() => mounted(bad)).toThrow(/needs exactly one "lean" action/);
  });

  test('a wave that targets unknown equipment is rejected', () => {
    const bad = MOUNTED.replace('target: valve', 'target: windmill');
    expect(() => mounted(bad)).toThrow(/targets unknown "windmill"/);
  });
});

describe('greenhouse systems (M18)', () => {
  const SRC = readFileSync(new URL('../greenhouse/greenhouse.yaml', import.meta.url), 'utf8');
  const WEAPONS = [
    'service-lance',
    'six-round-sidearm',
    'support-gun',
    'breaching-grenade',
    'support-rail',
  ];
  const KITS = [
    'training',
    'recruit',
    'runner',
    'claimhand',
    'glassrunner',
    'reaver',
    'marauder',
    'saboteur',
    'rider',
    'enforcer2',
    'signalman',
    'marek',
  ];
  const load = (src = SRC) =>
    loadGreenhouse(src, WEAPONS, KITS, 20) as {
      greenhouse: { rooms: { arena: number; assets: { id: string }[] }[] };
      arenas: { id: string; stage: boolean }[];
    };

  test('greenhouse.yaml compiles: the test room, a hidden arena, the shutter and rack assets', () => {
    const g = load();
    // M18's test room first, then the M19 role trials, beats and Marek's room.
    expect(g.greenhouse.rooms.length).toBeGreaterThan(1);
    expect(g.greenhouse.rooms[0]!.arena).toBe(20);
    expect(g.arenas[0]!.stage).toBe(true);
    expect(g.greenhouse.rooms[0]!.assets.map((a) => a.id)).toContain('shutter');
  });

  test('rejects a protected container with integrity and an unknown content', () => {
    expect(() =>
      load(
        SRC.replace(
          'ownership: protected, open: 18, size: [40, 22, 50]',
          'ownership: protected, integrity: 5, size: [40, 22, 50]',
        ),
      ),
    ).toThrow(/protected containers open with Interact/);
    expect(() => load(SRC.replace('weapon: service-lance }', 'weapon: laser-lance }'))).toThrow(
      /unknown weapon "laser-lance"/,
    );
  });

  test('rejects grade bands that do not fall to 0 and a slow cooperative redirect', () => {
    expect(() =>
      load(
        SRC.replace(
          '{ id: recovered, name: Recovered, min: 0 }',
          '{ id: recovered, name: Recovered, min: 10 }',
        ),
      ),
    ).toThrow(/grades run/);
    expect(() => load(SRC.replace('solo: 180, coop: 60', 'solo: 60, coop: 180'))).toThrow(
      /cooperative redirect is faster/,
    );
  });

  test('firearms: one shot, an optional whenEmpty strike on its input, a throw', () => {
    const src = readFileSync(new URL('../weapons/six-round-sidearm.yaml', import.meta.url), 'utf8');
    expect(() => loadWeapon(src, 'six-round-sidearm.yaml')).not.toThrow();
    expect(() =>
      loadWeapon(
        src.replace('    tags: [whenEmpty]\n', '    tags: [whenEmpty]\n    ammo: 1\n'),
        'x.yaml',
      ),
    ).toThrow(/exactly one action that spends rounds|whenEmpty strike uses/);
    const melee = readFileSync(new URL('../weapons/handwheel.yaml', import.meta.url), 'utf8');
    expect(() =>
      loadWeapon(melee.replace('ammo', 'x') + 'fire: { defenseCost: 5 }\n', 'h.yaml'),
    ).toThrow(/only firearms have a fire cost/);
  });
});

describe('M24 shared systems data', () => {
  const read = (dir: string, f: string) =>
    readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8');
  const enemy = (f: string) => read('enemies', f);
  const KITS = ['recruit', 'm24-shield-escort'];
  const WEAPON_IDS = ['workstaff', 'm24-pry-bar'];

  test('every M24 placeholder file compiles', () => {
    for (const f of [
      'm24-heavy-gun',
      'm24-concussion',
      'm24-pry-bar',
      'm24-hook-pole',
      'm24-ration',
    ])
      expect(() => loadWeapon(read('weapons', `${f}.yaml`), `${f}.yaml`)).not.toThrow();
    for (const f of [
      'm24-shield-escort',
      'm24-mounted-raider',
      'm24-rival',
      'm24-bystander',
      'm24-feinter',
      'm24-false-merchant',
      'm24-marshal',
    ])
      expect(() => loadHero(enemy(`${f}.yaml`), `${f}.yaml`, 'enemy')).not.toThrow();
  });

  test('bad M24 enemy fields are rejected with a clear message', () => {
    const feinter = enemy('m24-feinter.yaml');
    expect(() =>
      loadHero(feinter.replace('feint: { at: 10', 'feint: { at: 40'), 'f.yaml', 'enemy'),
    ).toThrow(/a feint must stop by frame 16/);
    const merchant = enemy('m24-false-merchant.yaml');
    expect(() => loadHero(merchant.replace(/ {2}reveal: .*\n/, ''), 'm.yaml', 'enemy')).toThrow(
      /disguised entry .* needs `reveal`/,
    );
    const marshal = enemy('m24-marshal.yaml');
    expect(() => loadHero(marshal.replace(/ {2}gear:\n.*\n/, ''), 'b.yaml', 'enemy')).toThrow(
      /requires gear it has not/,
    );
    expect(() =>
      loadHero(marshal.replace(/ {2}mount:\n( {4}.*\n)+/, ''), 'b.yaml', 'enemy'),
    ).toThrow(/requires a dismount but has no mount/);
    const by = enemy('m24-bystander.yaml');
    expect(() =>
      loadHero(
        by.replace(
          'attacks: []',
          'attacks:\n    - { action: club-swing, threat: 12, cooldown: 70 }',
        ),
        'n.yaml',
        'enemy',
      ),
    ).toThrow(/a noncombatant has no attacks/);
  });

  test('bad M24 weapon fields are rejected', () => {
    const ration = read('weapons', 'm24-ration.yaml');
    expect(() => loadWeapon(ration.replace(/^provision: .*\n/m, ''), 'r.yaml')).toThrow(
      /provision block/,
    );
    const pry = read('weapons', 'm24-pry-bar.yaml');
    expect(() => loadWeapon(pry + 'heat: { per: 10, max: 100, cool: 1 }\n', 'p.yaml')).toThrow(
      /only firearms have heat/,
    );
    expect(() =>
      loadWeapon(
        pry + 'blast: { fuse: 30, hw: 100, hd: 50, damage: 10, defense: 10, stun: 20, push: 4 }\n',
        'p.yaml',
      ),
    ).toThrow(/only recoverableThrown items have a blast/);
  });

  test('bad scenery is rejected', () => {
    const arena = (scenery: string) =>
      `arenas:\n  - id: t\n    name: T\n    area: mill\n    width: 2880\n    scenery:\n${scenery}    waves:\n      - enemies:\n          - { kit: recruit, x: 1500, z: 800 }\n`;
    expect(() =>
      loadArenas(
        arena('      items:\n        - { weapon: dragon-sword, x: 700, z: 760 }\n'),
        KITS,
        'a.yaml',
        WEAPON_IDS,
      ),
    ).toThrow(/unknown weapon "dragon-sword"/);
    expect(() =>
      loadArenas(
        arena(
          '      stations:\n        - { x: 800, z: 700, kind: cover, approach: 90, frames: 600, cooldown: 240 }\n',
        ),
        KITS,
        'a.yaml',
        WEAPON_IDS,
      ),
    ).toThrow(/cover/);
    expect(() =>
      loadArenas(
        arena(
          '      breakables:\n        - { x: 1100, z: 700, hw: 50, hd: 30, h: 90, thresholds: [80, 40, 120] }\n',
        ),
        KITS,
        'a.yaml',
        WEAPON_IDS,
      ),
    ).toThrow(/thresholds|rising/);
  });

  test('a corridor naming an unknown mount is rejected', () => {
    const src = readFileSync(new URL('../mounted/mounted.yaml', import.meta.url), 'utf8');
    expect(() =>
      loadMounted(src.replace('mount: mountain-horse', 'mount: dragon'), [
        'mountain',
        'river',
        'wind',
        'fire',
      ]),
    ).toThrow(/unknown mount "dragon"/);
  });
});

describe('M25 objectives and arena grades', () => {
  const lab = readFileSync(new URL('../encounters/lab-m25.yaml', import.meta.url), 'utf8');
  const objectives = readFileSync(
    new URL('../objectives/objectives.yaml', import.meta.url),
    'utf8',
  );

  test('the committed objectives and test room validate', () => {
    expect(() => loadObjectives(objectives)).not.toThrow();
    const [room] = loadArenas(lab, ['recruit', 'lookout'], 'lab-m25.yaml') as {
      objectives: { channels: { unit: boolean; target: number }[] };
      grade: { ranks: number[]; cheat: string };
    }[];
    expect(room!.objectives.channels.map((c) => [c.unit, c.target])).toEqual([
      [true, 0],
      [true, 0],
      [false, 0],
    ]);
    expect(room!.grade.ranks).toEqual([90, 75, 55]);
    expect(room!.grade.cheat).toBe('none');
  });

  test('a ladder starts at 0 and never gives a worse state a larger share', () => {
    const bad = objectives.replace(
      '{ id: secure, at: 0, share: 100 }',
      '{ id: secure, at: 1, share: 10 }',
    );
    expect(() => loadObjectives(bad)).toThrow(/first state is reached at 0/);
    expect(() => loadObjectives(bad)).toThrow(/worse state never has a larger share/);
  });

  test('outcome shares fall from documented to missing', () => {
    const bad = objectives.replace('recovered: 66', 'recovered: 120');
    expect(() => loadObjectives(bad)).toThrow(HeroDataError);
  });

  test('a channel names a unit or case of its arena; grade weights add up to 100', () => {
    const kits = ['recruit', 'lookout'];
    expect(() =>
      loadArenas(lab.replace('target: case, kind: crate', 'target: vault, kind: crate'), kits),
    ).toThrow(/a channel targets unknown "vault"/);
    expect(() =>
      loadArenas(lab.replace('measure: cases, weight: 30', 'measure: cases, weight: 20'), kits),
    ).toThrow(/grade weights add up to 90, not 100/);
    expect(() => loadArenas(lab.replace('category: rescue', 'category: x'), kits)).not.toThrow();
  });
});

describe('M26 missions.yaml', () => {
  const source = readFileSync(join(__dirname, '../missions/missions.yaml'), 'utf8');
  // M32c: the Stage 5 packages name the historical heroes and launch stage5.
  // M33b: Reedwater's pool names the guest Lin Lan.
  // M38d: the Road Between Chronicle names the three Wayfarer Watch founders.
  const heroes = [
    'mountain',
    'river',
    'wind',
    'fire',
    'young-sheng-guo',
    'liang-zhen',
    'lin-lan',
    'kael',
    'soren',
    'chen-yue',
  ];
  const arenas = ['lab-m25-objectives'];
  // M30: Storm over Qinglan launches its stage file.
  const stages = [
    'stage1',
    'stage2',
    'stage3',
    'storm',
    'stage5',
    'reedwater',
    'medicineroad',
    // M37d: The Vanishing Survey launches its stage file.
    'vanishingsurvey',
    // M38d: The Road Between launches its stage file.
    'roadbetween',
  ];
  const ok = () =>
    loadMissions(source, ['stage1', 'stage2'], heroes, arenas, 'missions.yaml', stages);

  test('the catalogue validates against the campaign, roster and arenas', () => {
    expect(ok).not.toThrow();
    expect(() => loadMissions(source, ['stage1', 'stage2'], heroes, arenas)).toThrow(
      /launches unknown stage "storm"/,
    );
  });

  test('the timeline starts with the campaign stages in order', () => {
    expect(() => loadMissions(source, ['stage2', 'stage1'], heroes, arenas)).toThrow(
      /timeline must start with the campaign stages/,
    );
  });

  test('an available package launches a known arena with playable heroes', () => {
    expect(() => loadMissions(source, ['stage1', 'stage2'], heroes, [])).toThrow(
      /launches unknown arena "lab-m25-objectives"/,
    );
    expect(() => loadMissions(source, ['stage1', 'stage2'], ['mountain'], arenas)).toThrow(
      /unknown hero "river"/,
    );
  });

  test('ids carry their family, gates name known stages and Chronicles', () => {
    const swap = (from: string, to: string) =>
      loadMissions(source.replace(from, to), ['stage1', 'stage2'], heroes, arenas);
    expect(() =>
      swap('- id: curated.storm-over-qinglan', '- id: remix.storm-over-qinglan'),
    ).toThrow(/id prefix must be its family/);
    expect(() => swap('gate: { stage: stage6 }', 'gate: { stage: stage12 }')).toThrow(
      /gate names unknown stage "stage12"/,
    );
    expect(() =>
      swap('gate: { chronicle: chronicle.road-between }', 'gate: { chronicle: chronicle.nowhere }'),
    ).toThrow(/unknown Chronicle "chronicle.nowhere"/);
    expect(() =>
      swap('canon: side-story\n    after: stage3', 'canon: remix\n    after: stage3'),
    ).toThrow(/is labelled "side-story"/);
  });
});

describe('M39b: the Stage 7 Lab rooms (`hidden`)', () => {
  const src = readFileSync(new URL('../encounters/lab-m39.yaml', import.meta.url), 'utf8');
  const kits = enemyFiles().map((f) => basename(f, '.yaml'));
  const weapons = [
    'control-baton',
    'six-round-sidearm',
    'compact-auto',
    'm24-concussion',
    'yunzhou-rice-bowl',
    'mineral-hydration',
    'cocoa-nut-bar',
    'coop-meal-box',
    'barrier-post',
  ];
  const load = (s: string) => loadArenas(s, kits, 'lab-m39.yaml', weapons);
  const swap = (a: string, b: string) => {
    expect(src).toContain(a);
    return load(src.replace(a, b));
  };

  test('the rooms compile, with the record in simulation shape', () => {
    const rooms = load(src) as { id: string; hidden?: { records: { ledger: number }[] } }[];
    expect(rooms.map((r) => r.id)[0]).toBe('lab-m39-ledger');
    expect(rooms.every((r) => r.hidden)).toBe(true);
    expect(rooms[1]!.hidden!.records.map((r) => r.ledger)).toEqual([0, 1, 2]);
  });

  test('unknown ids, a ledger twice and an erasure without its record are refused', () => {
    expect(() =>
      swap('- { ledger: ledger.acquisition, x: 1700', '- { ledger: ledger.secret, x: 1700'),
    ).toThrow(/ledger/);
    expect(() =>
      swap('- { ledger: ledger.operations, x: 2300', '- { ledger: ledger.acquisition, x: 2300'),
    ).toThrow(/lies in the room twice/);
    expect(() => swap('- { record: 2, x: 3420', '- { record: 5, x: 3420')).toThrow(/record/);
  });

  test('routes must end apart; the Silas allocation is refused before M39d', () => {
    expect(() =>
      swap(
        '[{ x: 1100, z: 980 }, { x: 300, z: 980 }]',
        '[{ x: 1100, z: 980 }, { x: 3900, z: 700 }]',
      ),
    ).toThrow(/must end apart/);
    expect(() => swap('robot: robot.stage7.acquisition', 'robot: robot.stage7.nowhere')).toThrow(
      /allocation/,
    );
  });

  test('every breakable names one owner: a ledger (protected) or cleanup (never protected)', () => {
    expect(() => swap('cleanup: [10, 11, 12]', 'cleanup: [10, 11, 1]')).toThrow(/cluster 1 is on/);
    expect(() => swap('cleanup: [10, 11, 12]', 'cleanup: [10, 11]')).toThrow(/names no ledger/);
    expect(() =>
      swap(
        'tags: [s7-freight-0],\n            property: protected,',
        'tags: [s7-freight-0],\n            property: expendable,',
      ),
    ).toThrow(/must be protected/);
  });
});
