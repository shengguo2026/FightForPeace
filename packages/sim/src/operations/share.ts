/**
 * M41d · sharing a Random Operation (expanded game modes spec §5.5.7, §12, §14, §19.4; review 35
 * RO-14, RO-15; plan docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md).
 *
 * - **The share code**: 20 Crockford Base32 characters in four groups of five (100 bits): the
 *   generator version (6 bits), the 40-bit root seed, the objective (1), the difficulty (3), the
 *   player profile (1), the board's four options (enemy source, cover, floor weapons, riders:
 *   1 each, since they change what is generated), the 32-bit pool signature and a 13-bit
 *   checksum. An importer regenerates the manifest from it with the code's pool.
 * - **The `.ffp-operation` file**: JSON with the format, its schema, the generator version, the
 *   optional name, the code, the whole resolved manifest and the SHA-256 of their canonical form;
 *   at most 64 KB; checked field by field, never trusted; unknown ids are listed, never
 *   substituted.
 * - **Variants**: Regenerate Variant (the same seed, pool and options with another objective,
 *   difficulty or player count) and Create Updated Variant (the same request under this
 *   version's generator).
 *
 * Pure: no clock, no profile, no world.
 */
import { ARENA_DATA } from '../combat/heroes.gen';
import {
  OPS_DATA,
  OPS_DIFFICULTIES,
  OPS_ENEMY_SOURCES,
  OPS_GENERATOR_VERSION,
  OPS_MANIFEST_SCHEMA,
  OPS_OBJECTIVES,
  OPS_PACKAGES,
  opsArena,
  opsArmsCatalogue,
  opsEnemy,
  opsGenerate,
  type OpsManifest,
  type OpsRequest,
} from './generate';
import { opsCanonical } from './manifest';
import { OPS_SEED_LIMIT, opsHash } from './rng';
import { sha256, utf8 } from './sha256';
import { opsValidate } from './validate';

// --- the share code ---------------------------------------------------------------------------

/** Crockford Base32 (no I, L, O, U). */
export const OPS_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const OPS_CODE_LENGTH = 20;
const CHECK_BITS = 13n;

/** The request a manifest was generated from (what the code carries). */
export function opsRequestOf(m: OpsManifest): OpsRequest {
  return {
    seed: m.seed,
    objective: m.objective,
    difficulty: m.difficulty,
    players: m.players,
    pool: m.pool,
    enemies: m.enemies,
    cover: m.extras.cover,
    arms: m.extras.arms,
    mounted: m.extras.mounted,
  };
}

function payload(req: OpsRequest, generator: number): bigint {
  const d = (OPS_DIFFICULTIES as readonly string[]).indexOf(req.difficulty);
  if (d < 0) throw new Error(`opsCode: difficulty ${req.difficulty}`);
  if (!Number.isInteger(generator) || generator < 0 || generator > 63)
    throw new Error(`opsCode: generator ${generator}`);
  let v = BigInt(generator);
  const put = (value: number | boolean, bits: number) => {
    v = (v << BigInt(bits)) | BigInt(typeof value === 'boolean' ? (value ? 1 : 0) : value);
  };
  put(req.seed, 40);
  put(req.objective === 'safeguard', 1);
  put(d, 3);
  put(req.players === 2, 1);
  put(req.enemies === 'local', 1);
  put(!!req.cover, 1);
  put(!!req.arms, 1);
  put(!!req.mounted, 1);
  put(req.pool, 32);
  return v;
}

function checksum(p: bigint): bigint {
  return BigInt(opsHash('ffp-operation-code', p.toString(16)) & 0x1fff);
}

/** The share code of a request under a generator version (`XXXXX-XXXXX-XXXXX-XXXXX`). */
export function opsCodeOf(req: OpsRequest, generator = OPS_GENERATOR_VERSION): string {
  const p = payload(req, generator);
  let v = (p << CHECK_BITS) | checksum(p);
  let s = '';
  for (let i = 0; i < OPS_CODE_LENGTH; i += 1) {
    s = OPS_CODE_ALPHABET[Number(v & 31n)]! + s;
    v >>= 5n;
  }
  return `${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10, 15)}-${s.slice(15)}`;
}

/** The share code of a manifest. */
export function opsCode(m: OpsManifest): string {
  return opsCodeOf(opsRequestOf(m), m.generator);
}

export type OpsCodeError = 'length' | 'characters' | 'checksum' | 'values';
export type OpsDecoded =
  | { ok: true; request: OpsRequest; generator: number; code: string }
  | { ok: false; error: OpsCodeError };

/**
 * Reads a typed or pasted code: case, spaces and dashes do not matter, and the letters people
 * confuse read as Crockford says (O as 0, I and L as 1). A wrong character, length or checksum
 * is refused, and so is a code naming no difficulty or pool this game knows.
 */
export function opsDecode(text: string): OpsDecoded {
  const raw = text
    .slice(0, 64)
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  if (raw.length !== OPS_CODE_LENGTH) return { ok: false, error: 'length' };
  let v = 0n;
  for (const c of raw) {
    const i = OPS_CODE_ALPHABET.indexOf(c);
    if (i < 0) return { ok: false, error: 'characters' };
    v = (v << 5n) | BigInt(i);
  }
  const p = v >> CHECK_BITS;
  if ((v & ((1n << CHECK_BITS) - 1n)) !== checksum(p)) return { ok: false, error: 'checksum' };
  let rest = p;
  const take = (bits: number): number => {
    const x = Number(rest & ((1n << BigInt(bits)) - 1n));
    rest >>= BigInt(bits);
    return x;
  };
  const pool = take(32);
  const mounted = take(1) === 1;
  const arms = take(1) === 1;
  const cover = take(1) === 1;
  const local = take(1) === 1;
  const players = take(1) === 1 ? 2 : 1;
  const d = take(3);
  const objective = take(1) === 1 ? 'safeguard' : 'defeat';
  const seed = take(40);
  const generator = Number(rest);
  const difficulty = OPS_DIFFICULTIES[d];
  if (!difficulty || pool === 0 || pool >= 2 ** OPS_PACKAGES.length || seed >= OPS_SEED_LIMIT)
    return { ok: false, error: 'values' };
  const request: OpsRequest = {
    seed,
    objective,
    difficulty,
    players,
    pool,
    enemies: local ? 'local' : 'mixed',
    cover,
    arms,
    mounted,
  };
  return { ok: true, request, generator, code: opsCodeOf(request, generator) };
}

// --- variants ---------------------------------------------------------------------------------

/**
 * Regenerate Variant (§5.5.7): the same root seed, pool and board options with another
 * objective, difficulty or player count, a distinct manifest (null when no place can hold it).
 */
export function opsVariant(
  m: OpsManifest,
  change: Partial<Pick<OpsRequest, 'objective' | 'difficulty' | 'players'>>,
): OpsManifest | null {
  return opsGenerate({ ...opsRequestOf(m), ...change });
}

/**
 * Create Updated Variant (§5.5.7, §12): an operation from another generator version, remade from
 * its request by this version's generator. A new copy: the old one is never rewritten.
 */
export function opsUpdatedVariant(req: OpsRequest): OpsManifest | null {
  return opsGenerate(req);
}

// --- names ------------------------------------------------------------------------------------

export const OPS_NAME_LIMIT = 32;

/**
 * A player's operation name (spec §13, §14, RO-15): no control or format characters, no markup
 * brackets, spaces collapsed, at most 32 characters (code points). Shown as text, never markup.
 */
export function opsSanitizeName(text: unknown): string {
  if (typeof text !== 'string') return '';
  const clean = text
    .slice(0, 256)
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(clean).slice(0, OPS_NAME_LIMIT).join('').trim();
}

// --- the manifest, checked field by field ------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isId = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= 80 && /^[a-z0-9][a-z0-9._-]*$/.test(v);
const keys = (o: Record<string, unknown>, list: readonly string[]) =>
  Object.keys(o).every((k) => list.includes(k)) && list.every((k) => k in o);

/**
 * A manifest from outside (a file, a save, the network) with every field of the right type and
 * range and nothing else, or null. Ids are only checked for their form here (opsUnknownIds says
 * which this game does not know).
 */
export function opsManifestOf(x: unknown): OpsManifest | null {
  if (!isObj(x)) return null;
  const top = [
    'schema',
    'generator',
    'seed',
    'objective',
    'difficulty',
    'players',
    'pool',
    'enemies',
    'extras',
    'arena',
    'outfit',
    'weapons',
    'target',
    'acts',
  ];
  if (!keys(x, top)) return null;
  if (!isInt(x.schema, 1, 999) || !isInt(x.generator, 0, 63)) return null;
  if (!isInt(x.seed, 0, OPS_SEED_LIMIT - 1)) return null;
  if (!OPS_OBJECTIVES.includes(x.objective as never)) return null;
  if (!OPS_DIFFICULTIES.includes(x.difficulty as never)) return null;
  if (x.players !== 1 && x.players !== 2) return null;
  if (!isInt(x.pool, 1, 2 ** 32 - 1)) return null;
  if (!OPS_ENEMY_SOURCES.includes(x.enemies as never)) return null;
  if (!isId(x.arena) || (x.outfit !== 'base' && x.outfit !== 's3')) return null;
  if (x.target !== null && !isId(x.target)) return null;
  if (!Array.isArray(x.weapons) || x.weapons.length > 16 || !x.weapons.every(isId)) return null;
  const e = x.extras;
  if (!isObj(e) || !keys(e, ['cover', 'arms', 'mounted', 'props', 'items'])) return null;
  if (typeof e.cover !== 'boolean' || typeof e.arms !== 'boolean') return null;
  if (typeof e.mounted !== 'boolean') return null;
  const at = (o: Record<string, unknown>) => isInt(o.x, 0, 20000) && isInt(o.z, 0, 2000);
  if (
    !Array.isArray(e.props) ||
    e.props.length > 16 ||
    !e.props.every(
      (p) =>
        isObj(p) &&
        keys(p, ['from', 'index', 'x', 'z']) &&
        isId(p.from) &&
        isInt(p.index, 0, 999) &&
        at(p),
    )
  )
    return null;
  if (
    !Array.isArray(e.items) ||
    e.items.length > 16 ||
    !e.items.every((p) => isObj(p) && keys(p, ['weapon', 'x', 'z']) && isId(p.weapon) && at(p))
  )
    return null;
  if (!Array.isArray(x.acts) || x.acts.length < 1 || x.acts.length > 8) return null;
  for (const a of x.acts) {
    if (!isObj(a) || !keys(a, ['units', 'captain', 'cost', 'budget'])) return null;
    if (a.captain !== null && !isId(a.captain)) return null;
    if (!isInt(a.cost, 0, 100000) || !isInt(a.budget, 0, 100000)) return null;
    if (!Array.isArray(a.units) || a.units.length < 1 || a.units.length > 32) return null;
    if (
      !a.units.every(
        (u) => isObj(u) && keys(u, ['kit', 'count']) && isId(u.kit) && isInt(u.count, 1, 99),
      )
    )
      return null;
  }
  // A fresh copy, so nothing outside can change the manifest later.
  return JSON.parse(JSON.stringify(x)) as OpsManifest;
}

/** The ids of a manifest this game does not know (missing content, never substituted). */
export function opsUnknownIds(m: OpsManifest): string[] {
  const out: string[] = [];
  const miss = (id: string) => void (out.includes(id) ? 0 : out.push(id));
  if (!opsArena(m.arena)) miss(m.arena);
  if (m.target !== null && !OPS_DATA.targets.some((t) => t.id === m.target)) miss(m.target);
  const arms = opsArmsCatalogue();
  for (const w of m.weapons) if (!OPS_DATA.weapons.includes(w)) miss(w);
  for (const i of m.extras.items) if (!arms.includes(i.weapon)) miss(i.weapon);
  for (const p of m.extras.props) if (!ARENA_DATA.some((a) => a.id === p.from)) miss(p.from);
  for (const a of m.acts) {
    for (const u of a.units) if (!opsEnemy(u.kit)) miss(u.kit);
    if (a.captain !== null && !opsEnemy(a.captain)) miss(a.captain);
  }
  return out;
}

/**
 * The pool packages a manifest's content comes from (its place, its troublemakers and its lent
 * cover), in bit order: what a profile must have cleared to play it (spoiler-safe report, §19.4).
 */
export function opsUsedPackages(m: OpsManifest): string[] {
  const used = new Set<string>();
  const arena = opsArena(m.arena);
  if (arena) used.add(arena.origin);
  for (const a of m.acts)
    for (const u of a.units) {
      const o = opsEnemy(u.kit)?.origin;
      if (o) used.add(o);
    }
  for (const p of m.extras.props) {
    const o = OPS_DATA.arenas.find((x) => x.source === p.from)?.origin;
    if (o) used.add(o);
  }
  return OPS_PACKAGES.filter((p) => used.has(p));
}

// --- the .ffp-operation file -------------------------------------------------------------------

export const OPS_FILE_FORMAT = 'ffp-operation';
export const OPS_FILE_SCHEMA = 1;
export const OPS_FILE_LIMIT = 64 * 1024;
export const OPS_FILE_EXTENSION = '.ffp-operation';

interface OpsFileBody {
  format: string;
  schema: number;
  generator: number;
  name: string;
  code: string;
  manifest: OpsManifest;
}

function digest(body: OpsFileBody): string {
  return sha256(opsCanonical(body as unknown as OpsManifest));
}

/** The text of a `.ffp-operation` file for a manifest and its optional name. */
export function opsFileText(m: OpsManifest, name = ''): string {
  const body: OpsFileBody = {
    format: OPS_FILE_FORMAT,
    schema: OPS_FILE_SCHEMA,
    generator: m.generator,
    name: opsSanitizeName(name),
    code: opsCode(m),
    manifest: m,
  };
  return `${JSON.stringify({ ...body, sha256: digest(body) }, null, 1)}\n`;
}

/** A file name for the download (`fight-for-peace-operation-XXXXX.ffp-operation`). */
export function opsFileName(m: OpsManifest, name = ''): string {
  const slug = opsSanitizeName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  const code = opsCode(m).slice(0, 5).toLowerCase();
  return `fight-for-peace-operation-${slug ? `${slug}-` : ''}${code}${OPS_FILE_EXTENSION}`;
}

export type OpsFileError =
  'size' | 'json' | 'format' | 'schema' | 'checksum' | 'manifest' | 'invalid';

export type OpsFileRead =
  | {
      ok: true;
      manifest: OpsManifest;
      name: string;
      /** Made by another generator version: kept and exportable, played as an Updated Variant. */
      legacy: boolean;
      /** Ids this game does not know (missing content). */
      unknown: string[];
    }
  | { ok: false; error: OpsFileError; problems?: string[] };

/**
 * Reads a `.ffp-operation` file (spec §14: schema, version, checksum, size, identifier and
 * content validation). A file of this generator version with only known ids must also pass the
 * static check, which regenerates it: a manifest edited by hand, even with a new checksum, is
 * refused. Legacy files and files with unknown ids are read but not playable as they are.
 */
export function opsReadFile(text: string): OpsFileRead {
  if (text.length > OPS_FILE_LIMIT || utf8(text).length > OPS_FILE_LIMIT)
    return { ok: false, error: 'size' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObj(raw) || raw.format !== OPS_FILE_FORMAT) return { ok: false, error: 'format' };
  if (raw.schema !== OPS_FILE_SCHEMA) return { ok: false, error: 'schema' };
  if (!keys(raw, ['format', 'schema', 'generator', 'name', 'code', 'manifest', 'sha256']))
    return { ok: false, error: 'format' };
  if (
    typeof raw.name !== 'string' ||
    typeof raw.code !== 'string' ||
    typeof raw.sha256 !== 'string'
  )
    return { ok: false, error: 'format' };
  const manifest = opsManifestOf(raw.manifest);
  if (!manifest || raw.generator !== manifest.generator) return { ok: false, error: 'manifest' };
  const body: OpsFileBody = {
    format: OPS_FILE_FORMAT,
    schema: OPS_FILE_SCHEMA,
    generator: manifest.generator,
    name: raw.name,
    code: raw.code,
    manifest,
  };
  if (digest(body) !== raw.sha256.toLowerCase()) return { ok: false, error: 'checksum' };
  const name = opsSanitizeName(raw.name);
  const legacy =
    manifest.generator !== OPS_GENERATOR_VERSION || manifest.schema !== OPS_MANIFEST_SCHEMA;
  const unknown = opsUnknownIds(manifest);
  if (!legacy && unknown.length === 0) {
    const problems = opsValidate(manifest);
    if (problems.length > 0) return { ok: false, error: 'invalid', problems };
    if (opsCode(manifest) !== raw.code.toUpperCase()) return { ok: false, error: 'invalid' };
  }
  return { ok: true, manifest, name, legacy, unknown };
}

/**
 * Can this manifest be played as it is by this game (this generator version, every id known,
 * the static check clean)? Saves and the network read manifests through it too.
 */
export function opsPlayable(m: OpsManifest): boolean {
  return (
    m.generator === OPS_GENERATOR_VERSION &&
    m.schema === OPS_MANIFEST_SCHEMA &&
    opsUnknownIds(m).length === 0 &&
    opsValidate(m).length === 0
  );
}
