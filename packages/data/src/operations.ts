/**
 * M41a · Random Operations data (expanded game modes spec §19, review 36 reading a, M41a plan
 * decision 1): validates packages/data/operations/operations.yaml against the enemy files, the
 * arenas, the missions and the difficulties, and converts it into OPERATIONS_DATA. The table is
 * its own export, outside the deterministic-rules hash, so no golden replay or peer hash changes.
 */
import { type Static, Type as T } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';
import { parse } from 'yaml';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'extreme', 'ultimate'] as const;
const TAGS = [
  'village',
  'river',
  'mountain',
  'road',
  'market',
  'industrial',
  'civic',
  'historical',
  'indoor',
] as const;
const OPS_ROLES = ['core', 'complement', 'specialist', 'elite'] as const;
/** The floor band every node must stand on (the arena bounds are z 620 to 1000). */
export const OPS_FLOOR_Z = [640, 980] as const;
/** How far a node keeps from the arena's ends. */
export const OPS_EDGE_MARGIN = 100;
/** How far the Safeguard target stands from each spawn edge (review 36 check 3). */
export const OPS_TARGET_CLEARANCE = 600;

const Node = T.Object({ x: T.Integer(), z: T.Integer() }, { additionalProperties: false });
const Difficulty = T.Union(DIFFICULTIES.map((d) => T.Literal(d)));
const Tag = T.Union(TAGS.map((t) => T.Literal(t)));
const Era = T.Union([T.Literal('modern'), T.Literal('historical')]);
const PerDifficulty = (n: number) =>
  T.Object(
    Object.fromEntries(
      DIFFICULTIES.map((d) => [
        d,
        T.Array(T.Integer({ minimum: 1 }), { minItems: n, maxItems: n }),
      ]),
    ),
    { additionalProperties: false },
  );

export const OperationsSchema = T.Object(
  {
    packages: T.Array(
      T.Object(
        {
          id: T.String(),
          clear: T.String(),
          outfit: T.Union([T.Literal('base'), T.Literal('s3')]),
          era: T.Optional(Era),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 32 },
    ),
    arenas: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^ops-arena\\.[a-z0-9]+\\.[a-z0-9]+$' }),
          origin: T.String(),
          source: T.String(),
          place: T.String(),
          width: T.Integer({ minimum: 1920 }),
          objectives: T.Array(T.Union([T.Literal('defeat'), T.Literal('safeguard')]), {
            minItems: 1,
          }),
          players: T.Array(T.Integer({ minimum: 1, maximum: 2 }), { minItems: 1 }),
          spawn: T.Object(
            { left: T.Array(Node, { minItems: 1 }), right: T.Array(Node, { minItems: 1 }) },
            { additionalProperties: false },
          ),
          extraction: T.Object(
            {
              edge: T.Union([T.Literal('left'), T.Literal('right')]),
              x: T.Integer(),
              z: T.Integer(),
            },
            { additionalProperties: false },
          ),
          target: Node,
          camera: T.Object({ min: T.Integer(), max: T.Integer() }, { additionalProperties: false }),
          sizeLimit: T.Integer({ minimum: 40 }),
          pressureCap: T.Integer({ minimum: 2, maximum: 10 }),
          tags: T.Array(Tag, { minItems: 1 }),
          targetTime: T.Integer({ minimum: 60 }),
        },
        { additionalProperties: false },
      ),
    ),
    enemies: T.Array(
      T.Object(
        {
          kit: T.String(),
          origin: T.Optional(T.String()),
          era: T.Optional(Era),
          exclude: T.Optional(
            T.Union(['story', 'mounted', 'civilian', 'lab', 'special'].map((x) => T.Literal(x))),
          ),
          floor: T.Optional(Difficulty),
          opsRole: T.Optional(T.Union(OPS_ROLES.map((r) => T.Literal(r)))),
        },
        { additionalProperties: false },
      ),
    ),
    targets: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^ops-target\\.[a-z-]+$' }),
          kind: T.Union([T.Literal('person'), T.Literal('object')]),
          tags: T.Array(Tag, { minItems: 1 }),
          art: T.String(),
          cell: T.Optional(T.Integer({ minimum: 0 })),
        },
        { additionalProperties: false },
      ),
    ),
    weapons: T.Array(T.String(), { minItems: 1 }),
    caches: T.Array(
      T.Object(
        {
          id: T.String({ pattern: '^ops-cache\\.[a-z]+$' }),
          restores: T.Union([T.Literal('health'), T.Literal('guard'), T.Literal('meter')]),
          percent: T.Integer({ minimum: 1, maximum: 100 }),
        },
        { additionalProperties: false },
      ),
    ),
    budgets: T.Object(
      {
        cost: T.Object(Object.fromEntries(OPS_ROLES.map((r) => [r, T.Integer({ minimum: 1 })])), {
          additionalProperties: false,
        }),
        coop: T.Number({ minimum: 1, maximum: 2 }),
        maxPerAct: T.Integer({ minimum: 1, maximum: 4 }),
        defeat: PerDifficulty(5),
        safeguard: PerDifficulty(3),
      },
      { additionalProperties: false },
    ),
    defeat: T.Object(
      {
        firstAct: T.Integer({ minimum: 0, maximum: 600 }),
        intermission: T.Integer({ minimum: 120, maximum: 3600 }),
        countdown: T.Integer({ minimum: 0, maximum: 300 }),
        cacheAfter: T.Array(T.Integer({ minimum: 1, maximum: 4 })),
        reviveAt: T.Integer({ minimum: 1, maximum: 100 }),
        entryGap: T.Integer({ minimum: 1, maximum: 300 }),
        coopFloor: T.Integer({ minimum: 0, maximum: 2 }),
        ledger: T.Object(
          {
            weights: T.Object(
              {
                objective: T.Integer(),
                combat: T.Integer(),
                efficiency: T.Integer(),
                difficulty: T.Integer(),
              },
              { additionalProperties: false },
            ),
            perAct: T.Integer({ minimum: 1 }),
            scenery: T.Integer({ minimum: 0 }),
            ranks: T.Array(T.Integer({ minimum: 1, maximum: 100 }), { minItems: 3, maxItems: 3 }),
            efficiency: T.Array(T.Integer({ minimum: 50, maximum: 400 }), {
              minItems: 3,
              maxItems: 3,
            }),
            combatLoss: T.Integer({ minimum: 50, maximum: 1000 }),
          },
          { additionalProperties: false },
        ),
      },
      { additionalProperties: false },
    ),
    safeguard: T.Object(
      {
        firstAct: T.Integer({ minimum: 0, maximum: 600 }),
        extraction: T.Integer({ minimum: 600, maximum: 36000 }),
        spread: T.Integer({ minimum: 10, maximum: 100 }),
        tell: T.Integer({ minimum: 60, maximum: 900 }),
        firstOffer: T.Integer({ minimum: 0, maximum: 1800 }),
        cooldown: T.Integer({ minimum: 0, maximum: 3600 }),
        grace: T.Integer({ minimum: 0, maximum: 3600 }),
        stagger: T.Integer({ minimum: 0, maximum: 900 }),
        reach: T.Integer({ minimum: 40, maximum: 300 }),
        approach: T.Integer({ minimum: 60, maximum: 3600 }),
        stabilizeAt: T.Integer({ minimum: 0, maximum: 100 }),
        stabilize: T.Integer({ minimum: 30, maximum: 900 }),
        holdReach: T.Object(
          { x: T.Integer({ minimum: 40 }), z: T.Integer({ minimum: 20 }) },
          { additionalProperties: false },
        ),
        responders: T.Object(
          { speed: T.Integer({ minimum: 1, maximum: 20 }), care: T.Integer({ minimum: 30 }) },
          { additionalProperties: false },
        ),
        brakeGap: T.Integer({ minimum: 80, maximum: 800 }),
        targetHalf: T.Object(
          { x: T.Integer({ minimum: 10 }), z: T.Integer({ minimum: 10 }) },
          { additionalProperties: false },
        ),
        ledger: T.Object(
          {
            weights: T.Object(
              {
                objective: T.Integer(),
                combat: T.Integer(),
                efficiency: T.Integer(),
                difficulty: T.Integer(),
              },
              { additionalProperties: false },
            ),
            bands: T.Array(T.Integer({ minimum: 0, maximum: 100 }), { minItems: 3, maxItems: 3 }),
            ranks: T.Array(T.Integer({ minimum: 1, maximum: 100 }), { minItems: 3, maxItems: 3 }),
            combatLoss: T.Integer({ minimum: 50, maximum: 1000 }),
          },
          { additionalProperties: false },
        ),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);

/** What the loader needs to know about the rest of the data. */
export interface OperationsContext {
  /** Enemy files (base kits): id, AI role and body width. */
  kits: readonly { id: string; role: string | null; bodyWidth: number }[];
  /** Arena ids with their widths. */
  arenas: readonly { id: string; width: number }[];
  /** Weapon file ids. */
  weapons: readonly string[];
  /** Story stage ids and Hub package ids. */
  stages: readonly string[];
  missions: readonly string[];
}

/** RO-3: the operation role of an AI role (`null`: the kit has no AI role). */
export function opsRoleOf(role: string | null): (typeof OPS_ROLES)[number] | null {
  switch (role) {
    case 'pressure':
      return 'core';
    case 'flanker':
      return 'complement';
    case 'grappler':
    case 'ranged':
    case 'defender':
    case 'objective':
      return 'specialist';
    case 'elite':
    case 'commander':
      return 'elite';
    default:
      return null;
  }
}

/** RO-9: the roles that may work the warned objective channel. */
export function objectiveAttackerOf(role: string | null): boolean {
  return role === 'pressure' || role === 'flanker' || role === 'objective';
}

export function loadOperations(
  source: string,
  ctx: OperationsContext,
  file = 'operations.yaml',
): unknown {
  const raw: unknown = parse(source);
  const errors = [...Value.Errors(OperationsSchema, raw)].map(
    (e) => `${file}: ${e.path || '/'} ${e.message}`,
  );
  if (errors.length > 0) throw new Error(errors.slice(0, 10).join('\n'));
  const d = raw as Static<typeof OperationsSchema>;
  const problems: string[] = [];
  const pkgIds = d.packages.map((p) => p.id);
  const unique = (name: string, list: readonly string[]) => {
    if (new Set(list).size !== list.length) problems.push(`${file}: ${name}: ids repeat`);
  };
  unique('packages', pkgIds);
  unique(
    'arenas',
    d.arenas.map((a) => a.id),
  );
  unique(
    'enemies',
    d.enemies.map((e) => e.kit),
  );
  unique(
    'targets',
    d.targets.map((t) => t.id),
  );
  unique(
    'caches',
    d.caches.map((c) => c.id),
  );
  for (const p of d.packages) {
    if (p.clear === 'stage' ? !ctx.stages.includes(p.id) : !ctx.missions.includes(p.clear))
      problems.push(
        `${file}: package ${p.id}: unknown ${p.clear === 'stage' ? 'stage' : 'mission'} "${p.clear === 'stage' ? p.id : p.clear}"`,
      );
  }
  const [zMin, zMax] = OPS_FLOOR_Z;
  for (const a of d.arenas) {
    const at = `${file}: ${a.id}`;
    if (!pkgIds.includes(a.origin)) problems.push(`${at}: unknown origin "${a.origin}"`);
    if (!a.id.startsWith(`ops-arena.${a.origin}.`)) problems.push(`${at}: id names its origin`);
    const src = ctx.arenas.find((x) => x.id === a.source);
    if (!src) problems.push(`${at}: unknown source arena "${a.source}"`);
    else if (a.width > src.width) problems.push(`${at}: wider than its source (${src.width})`);
    const nodes = [...a.spawn.left, ...a.spawn.right, a.extraction, a.target];
    for (const n of nodes) {
      if (n.z < zMin || n.z > zMax) problems.push(`${at}: node z ${n.z} off the floor band`);
      if (n.x < OPS_EDGE_MARGIN || n.x > a.width - OPS_EDGE_MARGIN)
        problems.push(`${at}: node x ${n.x} outside the arena`);
    }
    for (const n of a.spawn.left)
      if (a.target.x - n.x < OPS_TARGET_CLEARANCE)
        problems.push(`${at}: target too near the left spawn`);
    for (const n of a.spawn.right)
      if (n.x - a.target.x < OPS_TARGET_CLEARANCE)
        problems.push(`${at}: target too near the right spawn`);
    const half = a.width / 2;
    if (
      a.extraction.edge === 'left' ? a.extraction.x > half / 2 : a.extraction.x < a.width - half / 2
    )
      problems.push(`${at}: the extraction node stands at its edge`);
    if (a.camera.min < 0 || a.camera.max > a.width || a.camera.min >= a.camera.max)
      problems.push(`${at}: camera limits`);
    const era = d.packages.find((p) => p.id === a.origin)?.era ?? 'modern';
    if ((era === 'historical') !== a.tags.includes('historical'))
      problems.push(`${at}: the historical tag follows its package's era`);
    if (a.tags.includes('historical') && a.objectives.includes('safeguard'))
      problems.push(`${at}: a historical arena offers only Defeat (RO-1)`);
  }
  const kitIds = ctx.kits.map((k) => k.id);
  for (const k of kitIds)
    if (!d.enemies.some((e) => e.kit === k)) problems.push(`${file}: enemy file "${k}" has no row`);
  const enemies = d.enemies.map((e) => {
    const kit = ctx.kits.find((k) => k.id === e.kit);
    if (!kit) problems.push(`${file}: row "${e.kit}" names no enemy file`);
    if (e.exclude !== 'lab' && (!e.origin || !pkgIds.includes(e.origin)))
      problems.push(`${file}: ${e.kit}: unknown origin "${e.origin ?? ''}"`);
    const era = e.era ?? (e.origin && d.packages.find((p) => p.id === e.origin)?.era) ?? 'modern';
    if (e.origin && era !== (d.packages.find((p) => p.id === e.origin)?.era ?? 'modern'))
      problems.push(`${file}: ${e.kit}: the era follows its origin package`);
    const role = kit?.role ?? null;
    const opsRole = e.opsRole ?? opsRoleOf(role);
    if (!e.exclude && !opsRole) problems.push(`${file}: ${e.kit}: a pool kit needs a role`);
    if (role === 'boss' && e.exclude !== 'story' && e.exclude !== 'lab')
      problems.push(`${file}: ${e.kit}: every boss is story-bound (review 36 check 4)`);
    return {
      kit: e.kit,
      origin: e.origin ?? null,
      era,
      exclude: e.exclude ?? null,
      floor: DIFFICULTIES.indexOf(e.floor ?? 'easy'),
      role,
      opsRole,
      objectiveAttacker: objectiveAttackerOf(role),
      bodyWidth: kit?.bodyWidth ?? 0,
    };
  });
  // Every Safeguard arena meets at least one person and one object (review 36 check 8).
  for (const a of d.arenas) {
    if (!a.objectives.includes('safeguard')) continue;
    for (const kind of ['person', 'object'] as const)
      if (!d.targets.some((t) => t.kind === kind && t.tags.some((g) => a.tags.includes(g))))
        problems.push(`${file}: ${a.id}: no ${kind} target matches its tags`);
  }
  for (const w of d.weapons)
    if (!ctx.weapons.includes(w)) problems.push(`${file}: weapons: unknown weapon "${w}"`);
  if (d.caches.map((c) => c.id).join(',') !== 'ops-cache.life,ops-cache.defense,ops-cache.momentum')
    problems.push(`${file}: caches: life, defense, momentum (RO-5)`);
  // M41b: the Defeat ledger adds up to 100, its objective part to its weight (RO-16).
  const L = d.defeat.ledger;
  const w = L.weights;
  if (w.objective + w.combat + w.efficiency + w.difficulty !== 100)
    problems.push(`${file}: defeat.ledger: the weights add up to 100`);
  if (L.perAct * 5 + L.scenery !== w.objective)
    problems.push(`${file}: defeat.ledger: five acts and the scenery make the objective weight`);
  if (d.defeat.cacheAfter.join(',') !== '2,4')
    problems.push(`${file}: defeat.cacheAfter: the caches come after acts 2 and 4 (RO-5)`);
  // M41c: the Safeguard ledger adds up to 100; its top band is the whole objective (RO-16).
  const G = d.safeguard.ledger;
  const gw = G.weights;
  if (gw.objective + gw.combat + gw.efficiency + gw.difficulty !== 100)
    problems.push(`${file}: safeguard.ledger: the weights add up to 100`);
  if (G.bands[0] !== gw.objective || !(G.bands[0]! > G.bands[1]! && G.bands[1]! > G.bands[2]!))
    problems.push(`${file}: safeguard.ledger: bands fall from the objective weight (RO-16)`);
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return {
    packages: d.packages.map((p) => ({ ...p, era: p.era ?? 'modern' })),
    arenas: d.arenas,
    enemies,
    targets: d.targets.map((t) => ({ ...t, cell: t.cell ?? 0 })),
    weapons: d.weapons,
    caches: d.caches,
    budgets: d.budgets,
    defeat: d.defeat,
    safeguard: d.safeguard,
  };
}

/** The compiled arena fields the registry arenas copy from their source. */
interface SourceArena {
  id: string;
  area: string;
  backdrop: string;
  width: number;
  scenery: {
    items: readonly { weapon: string; x: number }[];
    surfaces: readonly { x: number }[];
    breakables: readonly { x: number }[];
  } | null;
}

/**
 * M41b (review 36 reading c, M41b plan decision 1): one registry arena per operation profile,
 * `ops-arena.*`, with the profile's width and its source arena's place, floor, breakables and
 * protected scenery, and no waves, devices, hazards, movers, platforms, stations, objectives or
 * story parts (RO-1: no scripted hazard, no moving platform). Weapons are the source's that an
 * operation may drop (RO-12). The hero starts at the target node, the middle of the floor. Marked
 * `stage` so the Lab's arena list leaves them out (an operation starts from its manifest).
 */
export function opsRegistryArenas(operations: unknown, arenas: readonly unknown[]): unknown[] {
  const ops = operations as {
    arenas: { id: string; source: string; width: number; target: { x: number } }[];
    weapons: string[];
  };
  return ops.arenas.map((o) => {
    const src = (arenas as SourceArena[]).find((a) => a.id === o.source)!;
    const inside = <T extends { x: number }>(list: readonly T[] | undefined): T[] =>
      (list ?? []).filter((x) => x.x > 0 && x.x < o.width);
    return {
      id: o.id,
      name: `Operation · ${o.id.replace(/^ops-arena\./, '')}`,
      area: src.area,
      backdrop: src.backdrop,
      width: o.width,
      heroX: o.target.x,
      minDifficulty: 0,
      layout: '',
      weaponSpot: null,
      devices: [],
      surge: null,
      waves: [],
      substitutions: [],
      reserve: [],
      stage: true,
      scenery: {
        items: inside(src.scenery?.items).filter((i) => ops.weapons.includes(i.weapon)),
        surfaces: inside(src.scenery?.surfaces),
        breakables: inside(src.scenery?.breakables),
        hazards: [],
      },
      objectives: null,
      grade: null,
    };
  });
}
