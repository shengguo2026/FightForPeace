/**
 * M37a · *The Vanishing Survey*: the genuine manifest, the decoys, the evidence, custody,
 * condition and advance records, the civilians, the three property ledgers, Ivo's Escape
 * Pressure and the 100-point Survey Recovery Grade as pure functions (spec §7–§9, §11, §14,
 * §15.2, §17–§19, §22, §34.3, §34.4; review 28 checks 3, 4, 7, 8, 11–13, builder readings a and
 * d; plan docs/superpowers/plans/2026-12-23-m37a-vanishing-survey-frame.md, decisions 1–3 and 7).
 *
 * Every candidate (the five genuine items and the decoys) follows `Unknown → Inspected →
 * Verified` with one authoritative mark; a wrong mark verifies the true class and is kept
 * (§8). Each genuine item has its custody (`Hostile → Carried → Dropped → Tagged → Council`),
 * its link, its condition (`Intact → Scuffed → Damaged`, only through a completed Rough Transfer
 * or Hook drag, before the tag, at most twice; never the Tablet), its advances (at most two,
 * only from a link with an item exit; an item reaching the Incline at count two is locked in
 * the Terminal Recovery Bay; the Station has no exit) and at most one Station incident (§9,
 * §14). A decoy may leave unverified and may carry the Manifest Forger's sleeve over one field
 * (§15.2). Every change goes through `applyVs`, which refuses every illegal step and every
 * source the data's authority list does not name. Nothing here reads a world: M37b–M37d only
 * write the record (`RunSurvey`, in the run; encoded only when present, lesson P2).
 *
 * Numbers below are encoded in the run record: never renumber.
 */
import { VANISHING_SURVEY_DATA } from '../combat/heroes.gen';
import type { VanishingSurveyDef } from '../combat/types';
import { type ConditionCap, type GradeOutcome, type GradeRules, NO_RANK, grade100 } from './grade';

export const Evidence = { Unknown: 0, Inspected: 1, Verified: 2 } as const;
export const VsMark = { None: 0, Genuine: 1, Decoy: 2 } as const;
export const VsCustody = { Hostile: 0, Carried: 1, Dropped: 2, Tagged: 3, Council: 4 } as const;
export const ItemCondition = { Intact: 0, Scuffed: 1, Damaged: 2 } as const;
export const Downgrade = { None: 0, RoughTransfer: 1, HookDrag: 2 } as const;
export const StationIncident = { None: 0, Transfer: 1, LiftCage: 2 } as const;
export const Sleeve = { None: 0, Sleeved: 1, Removed: 2 } as const;
export const GroupState = { Occupied: 0, Evacuating: 1, Cleared: 2 } as const;
export const PropertyState = { Protected: 0, Disturbed: 1, Damaged: 2 } as const;

/** The mission data (packages/data/missions/vanishingsurvey.yaml). */
export const VANISHING_SURVEY: VanishingSurveyDef = VANISHING_SURVEY_DATA!;
/** The five links in route order (§6). */
export const VS_LINKS: readonly string[] = VANISHING_SURVEY.links.map((l) => l.id);
/** The genuine items in encoded order (§7). */
export const VS_ITEMS: readonly string[] = VANISHING_SURVEY.items.map((i) => i.id);
/** The decoy instances in encoded order (§34.7). */
export const VS_DECOYS: readonly string[] = VANISHING_SURVEY.decoys.map((d) => d.id);
/** The six evidence fields (§34.3). */
export const VS_FIELDS: readonly string[] = VANISHING_SURVEY.fields;
export const TABLET = VS_ITEMS.indexOf('case.survey-tablet');
const INCLINE = VS_LINKS.indexOf('incline');
const STATION = VS_LINKS.indexOf('station');
/** At most two counted advances per item (§9). */
export const MAX_ADVANCES = 2;
/** At most two condition downgrades per item (§9). */
export const MAX_DOWNGRADES = 2;
/** Ivo's three warned lift steps (§18.3). */
export const MAX_ESCAPE = 3;

/** The record of one candidate's evidence (§8). */
export interface VsEvidence {
  evidence: number;
  /** The player's one authoritative mark (VsMark). */
  mark: number;
}

/** A genuine item (§9). */
export interface VsItem extends VsEvidence {
  custody: number;
  /** Index into VS_LINKS: where the item is now. */
  link: number;
  condition: number;
  /** The cause of each downgrade, in order (Downgrade; at most two). */
  causes: number[];
  /** The links it was carried out of, in order (at most two). */
  history: number[];
  /** Locked in the Terminal Recovery Bay: it may not leave the Incline (§9). */
  bay: boolean;
  /** Its one Station incident (StationIncident). */
  station: number;
  /** Who tagged it: -1 nobody, else the player index (§9 tag owner). */
  tagOwner: number;
}

/** A decoy (§8, §10.2, §15.2). */
export interface VsDecoy extends VsEvidence {
  /** Carried away while unverified (no penalty, §10.2). */
  left: boolean;
  sleeve: number;
  /** The field the sleeve covers (index into VS_FIELDS), -1 none. */
  field: number;
}

export interface VsGroup {
  state: number;
  /** The group's one Disrupted Evacuation (§11). */
  disrupted: boolean;
}

export interface VsRecord {
  items: VsItem[];
  decoys: VsDecoy[];
  groups: VsGroup[];
  /** Player-attributed incident clusters per property ledger (§17). */
  property: number[];
  /** Completed lift steps (§18.3, 0–3). */
  escape: number;
  captured: boolean;
  /** The Warning Bench, Routes in the Margin (§19). */
  branches: [boolean, boolean];
}

/** A fresh record: every item in Hostile Custody at its own link, every decoy Unknown. */
export function newVsRecord(): VsRecord {
  return {
    items: VANISHING_SURVEY.items.map((i) => ({
      evidence: Evidence.Unknown,
      mark: VsMark.None,
      custody: VsCustody.Hostile,
      link: VS_LINKS.indexOf(i.link),
      condition: ItemCondition.Intact,
      causes: [],
      history: [],
      bay: false,
      station: StationIncident.None,
      tagOwner: -1,
    })),
    decoys: VS_DECOYS.map(() => ({
      evidence: Evidence.Unknown,
      mark: VsMark.None,
      left: false,
      sleeve: Sleeve.None,
      field: -1,
    })),
    groups: VANISHING_SURVEY.civilians.map(() => ({
      state: GroupState.Occupied,
      disrupted: false,
    })),
    property: VANISHING_SURVEY.property.map(() => 0),
    escape: 0,
    captured: false,
    branches: [false, false],
  };
}

export function copyVsRecord(r: VsRecord): VsRecord {
  return {
    items: r.items.map((i) => ({ ...i, causes: [...i.causes], history: [...i.history] })),
    decoys: r.decoys.map((d) => ({ ...d })),
    groups: r.groups.map((g) => ({ ...g })),
    property: [...r.property],
    escape: r.escape,
    captured: r.captured,
    branches: [r.branches[0], r.branches[1]],
  };
}

/** A candidate: a genuine item or a decoy, by index. */
export type VsTarget = { item: number } | { decoy: number };

/** One record change (§8–§19): its kind and, where it has one, its target. */
export type VsEvent =
  | { kind: 'inspect'; target: VsTarget }
  | { kind: 'mark'; target: VsTarget; as: 'genuine' | 'decoy' }
  | {
      kind: 'pickup' | 'drop' | 'relocate' | 'advance' | 'rough-transfer' | 'hook-drag' | 'handoff';
      item: number;
    }
  | { kind: 'station-incident'; item: number; incident: 'transfer' | 'lift-cage' }
  | { kind: 'tag'; item: number; owner: number }
  | { kind: 'decoy-leave' | 'unsleeve'; decoy: number }
  | { kind: 'sleeve'; decoy: number; field: string }
  | { kind: 'evacuate' | 'clear' | 'disrupt'; group: number }
  | { kind: 'property'; ledger: number }
  | { kind: 'escape' | 'capture' }
  | { kind: 'branch'; branch: 0 | 1 };

/** Why a change was refused (tests and the Lab name it). */
export type VsRefusal =
  | 'authority'
  | 'target'
  | 'state'
  | 'repeat'
  | 'uninspected'
  | 'carried'
  | 'fixed'
  | 'no-exit'
  | 'bay'
  | 'cap'
  | 'tagged'
  | 'gone'
  | 'ineligible'
  | 'field'
  | 'captured';

export type VsResult = { ok: true; record: VsRecord } | { ok: false; reason: VsRefusal };

/** May `source` (a role id, `hero`, `canon` or `ivo`) make this change? */
export function vsAuthorized(kind: VsEvent['kind'], source: string): boolean {
  return VANISHING_SURVEY.authority[kind]?.includes(source) ?? false;
}

const refuse = (reason: VsRefusal): VsResult => ({ ok: false, reason });

/** The design of a decoy (its imitated item, the fields it changes, sleeve eligibility). */
export function decoyDesign(decoy: number) {
  const id = VANISHING_SURVEY.decoys[decoy]?.design;
  return VANISHING_SURVEY.designs.find((d) => d.id === id);
}

/** The link a decoy instance belongs to (index into VS_LINKS). */
export function decoyLink(decoy: number): number {
  const id = VS_DECOYS[decoy] ?? '';
  return VS_LINKS.indexOf(id.slice('decoy.'.length).replace(/-[0-9]+$/, ''));
}

/** The untimed Depot exercise's decoy (§7): never graded, never a debit. */
export function isExerciseDecoy(decoy: number): boolean {
  return decoyLink(decoy) === VS_LINKS.indexOf('depot');
}

function evidenceOf(r: VsRecord, t: VsTarget): VsEvidence | undefined {
  return 'item' in t ? r.items[t.item] : r.decoys[t.decoy];
}

/**
 * Applies one record change made by `source`, or refuses it. The input is never changed; a
 * success returns a new record. See the module comment for the rules; each refusal names its
 * reason.
 */
export function applyVs(r: VsRecord, e: VsEvent, source: string): VsResult {
  if (!vsAuthorized(e.kind, source)) return refuse('authority');
  const n = copyVsRecord(r);
  switch (e.kind) {
    case 'inspect':
    case 'mark': {
      const c = evidenceOf(n, e.target);
      if (!c) return refuse('target');
      if ('decoy' in e.target && n.decoys[e.target.decoy]!.left) return refuse('gone');
      // A carried case is Unknown while it moves (§34.3).
      if ('item' in e.target && n.items[e.target.item]!.custody === VsCustody.Carried)
        return refuse('carried');
      if (e.kind === 'inspect') {
        // First inspection is authoritative; repetition adds no facts (§8).
        if (c.evidence !== Evidence.Unknown) return refuse('repeat');
        c.evidence = Evidence.Inspected;
      } else {
        if (c.evidence === Evidence.Unknown) return refuse('uninspected');
        if (c.evidence === Evidence.Verified) return refuse('repeat');
        // Exactly one authoritative mark; a wrong one verifies the true class (§8).
        c.mark = e.as === 'genuine' ? VsMark.Genuine : VsMark.Decoy;
        c.evidence = Evidence.Verified;
      }
      return { ok: true, record: n };
    }
    case 'decoy-leave':
    case 'sleeve':
    case 'unsleeve': {
      const d = n.decoys[e.decoy];
      if (!d) return refuse('target');
      if (d.left) return refuse('gone');
      if (e.kind === 'decoy-leave') {
        // Unverified decoys may leave; a verified one is noninteractive scenery (§10.2).
        if (d.evidence === Evidence.Verified) return refuse('state');
        d.left = true;
      } else if (e.kind === 'sleeve') {
        const design = decoyDesign(e.decoy);
        if (!design?.sleeve) return refuse('ineligible');
        if (d.evidence !== Evidence.Unknown || d.sleeve !== Sleeve.None) return refuse('state');
        // The sleeve covers one of the decoy's own inconsistencies (§15.2).
        if (!(e.field in design.changes)) return refuse('field');
        d.sleeve = Sleeve.Sleeved;
        d.field = VS_FIELDS.indexOf(e.field);
      } else {
        if (d.sleeve !== Sleeve.Sleeved) return refuse('state');
        d.sleeve = Sleeve.Removed;
      }
      return { ok: true, record: n };
    }
    case 'evacuate':
    case 'clear':
    case 'disrupt': {
      const g = n.groups[e.group];
      if (!g) return refuse('target');
      if (e.kind === 'evacuate') {
        if (g.state !== GroupState.Occupied) return refuse('state');
        g.state = GroupState.Evacuating;
      } else if (e.kind === 'clear') {
        if (g.state !== GroupState.Evacuating) return refuse('state');
        g.state = GroupState.Cleared;
      } else {
        // One Disrupted Evacuation per group, never after it is Cleared (§11).
        if (g.state === GroupState.Cleared) return refuse('state');
        if (g.disrupted) return refuse('repeat');
        g.disrupted = true;
      }
      return { ok: true, record: n };
    }
    case 'property': {
      if (e.ledger < 0 || e.ledger >= n.property.length) return refuse('target');
      n.property[e.ledger] = Math.min(255, n.property[e.ledger]! + 1);
      return { ok: true, record: n };
    }
    case 'escape':
      if (n.captured) return refuse('captured');
      if (n.escape >= MAX_ESCAPE) return refuse('cap');
      n.escape += 1;
      return { ok: true, record: n };
    case 'capture':
      if (n.captured) return refuse('repeat');
      n.captured = true;
      return { ok: true, record: n };
    case 'branch':
      if (e.branch !== 0 && e.branch !== 1) return refuse('target');
      if (n.branches[e.branch]) return refuse('repeat');
      n.branches[e.branch] = true;
      return { ok: true, record: n };
    default:
      return applyItem(n, e);
  }
}

/** The genuine-item changes (§9, §14). `n` is already a copy. */
function applyItem(n: VsRecord, e: Extract<VsEvent, { item: number }>): VsResult {
  const it = n.items[e.item];
  if (!it) return refuse('target');
  const settled = it.custody === VsCustody.Tagged || it.custody === VsCustody.Council;
  const carriable = e.item !== TABLET;
  switch (e.kind) {
    case 'pickup':
      if (!carriable) return refuse('fixed');
      if (settled) return refuse('tagged');
      if (it.custody !== VsCustody.Hostile && it.custody !== VsCustody.Dropped)
        return refuse('state');
      it.custody = VsCustody.Carried;
      return { ok: true, record: n };
    case 'drop':
      if (it.custody !== VsCustody.Carried) return refuse('state');
      it.custody = VsCustody.Dropped;
      return { ok: true, record: n };
    case 'relocate':
      // A within-link move (Sensor A between the two Yard encounters): no advance (§9).
      if (it.custody !== VsCustody.Carried) return refuse('state');
      it.custody = VsCustody.Hostile;
      return { ok: true, record: n };
    case 'advance': {
      if (it.custody !== VsCustody.Carried) return refuse('state');
      if (!VANISHING_SURVEY.links[it.link]?.exit) return refuse('no-exit');
      if (it.bay) return refuse('bay');
      if (it.history.length >= MAX_ADVANCES) return refuse('cap');
      it.history.push(it.link);
      it.link += 1;
      it.custody = VsCustody.Hostile;
      // Arriving at the Incline at count two: the Terminal Recovery Bay (§9).
      if (it.link === INCLINE && it.history.length >= MAX_ADVANCES) it.bay = true;
      return { ok: true, record: n };
    }
    case 'station-incident':
      if (!carriable) return refuse('fixed');
      if (it.link !== STATION) return refuse('state');
      if (it.custody !== VsCustody.Carried) return refuse('state');
      if (it.station !== StationIncident.None) return refuse('repeat');
      // The carrier is stopped where it stands; the case waits there (no loss, no advance).
      it.station = e.incident === 'lift-cage' ? StationIncident.LiftCage : StationIncident.Transfer;
      it.custody = VsCustody.Dropped;
      return { ok: true, record: n };
    case 'rough-transfer':
    case 'hook-drag':
      if (!carriable) return refuse('fixed');
      if (settled) return refuse('tagged');
      if (e.kind === 'rough-transfer' && it.custody !== VsCustody.Carried) return refuse('state');
      if (it.causes.length >= MAX_DOWNGRADES || it.condition === ItemCondition.Damaged)
        return refuse('cap');
      it.condition += 1;
      it.causes.push(e.kind === 'rough-transfer' ? Downgrade.RoughTransfer : Downgrade.HookDrag);
      return { ok: true, record: n };
    case 'tag':
      if (settled) return refuse('repeat');
      if (it.evidence !== Evidence.Verified) return refuse('uninspected');
      if (it.custody === VsCustody.Carried) return refuse('carried');
      it.custody = VsCustody.Tagged;
      it.tagOwner = Math.max(0, Math.min(1, e.owner));
      return { ok: true, record: n };
    case 'handoff':
      if (it.custody === VsCustody.Council) return refuse('repeat');
      // The Council handoff at the next safe transition (§9); a case Secured in the Lift Cage
      // transfers automatically after the clear (§14.2).
      if (it.custody !== VsCustody.Tagged && it.station !== StationIncident.LiftCage)
        return refuse('state');
      if (it.custody === VsCustody.Carried) return refuse('carried');
      it.custody = VsCustody.Council;
      return { ok: true, record: n };
  }
}

// --- the Evidence Tray's reading (§8, §15.2) ------------------------------------------------

/** One field of a candidate as the Evidence Tray shows it. */
export interface TrayField {
  field: string;
  /** The value presented (under a sleeve: the genuine item's, §15.2). */
  value: string;
  /** Does the presented value match the genuine item's? */
  matches: boolean;
  /** Covered by the Forger's sleeve right now. */
  sleeved: boolean;
}

/** The genuine item a candidate is compared against (a decoy: the item it imitates). */
export function referenceItem(t: VsTarget): number {
  if ('item' in t) return t.item;
  return VS_ITEMS.indexOf(decoyDesign(t.decoy)?.imitates ?? '');
}

/**
 * The fields of a candidate the Tray shows once it is inspected (none before): a genuine item
 * matches all six; a decoy differs on its design's fields, except one under a sleeve, which
 * shows the genuine value as presented until the sleeve is removed (§15.2).
 */
export function trayFields(r: VsRecord, t: VsTarget): TrayField[] {
  const c = evidenceOf(r, t);
  if (!c || c.evidence === Evidence.Unknown) return [];
  const ref = VANISHING_SURVEY.items[referenceItem(t)];
  if (!ref) return [];
  const design = 'decoy' in t ? decoyDesign(t.decoy) : undefined;
  const d = 'decoy' in t ? r.decoys[t.decoy] : undefined;
  return VS_FIELDS.map((f, i) => {
    const genuine = ref.evidence[f]!;
    const sleeved = !!d && d.sleeve === Sleeve.Sleeved && d.field === i;
    const own = design?.changes[f] ?? genuine;
    const value = sleeved ? genuine : own;
    return { field: f, value, matches: value === genuine, sleeved };
  });
}

// --- the run record (encoded only on The Vanishing Survey) ----------------------------------

/**
 * M37a: the record as the run keeps it (`RunJourney.vs`): small integers, packed.
 * Item: evidence (bits 0–1), mark (2–3), custody (4–6), link (7–9), condition (10–11), causes
 * (12–13, 14–15), advances (16–17), history (18–20, 21–23), bay (24), station (25–26), tag
 * owner + 1 (27–28). Decoy: evidence (0–1), mark (2–3), left (4), sleeve (5–6), field + 1
 * (7–9). Group: state (0–1), disrupted (2). Ivo: escape (0–1), captured (2), branches (3, 4).
 */
export interface RunSurvey {
  items: number[];
  decoys: number[];
  groups: number[];
  property: number[];
  ivo: number;
}

export function packVsRecord(r: VsRecord): RunSurvey {
  return {
    items: r.items.map(
      (i) =>
        i.evidence |
        (i.mark << 2) |
        (i.custody << 4) |
        (i.link << 7) |
        (i.condition << 10) |
        ((i.causes[0] ?? 0) << 12) |
        ((i.causes[1] ?? 0) << 14) |
        (i.history.length << 16) |
        ((i.history[0] ?? 0) << 18) |
        ((i.history[1] ?? 0) << 21) |
        ((i.bay ? 1 : 0) << 24) |
        (i.station << 25) |
        ((i.tagOwner + 1) << 27),
    ),
    decoys: r.decoys.map(
      (d) =>
        d.evidence |
        (d.mark << 2) |
        ((d.left ? 1 : 0) << 4) |
        (d.sleeve << 5) |
        ((d.field + 1) << 7),
    ),
    groups: r.groups.map((g) => g.state | ((g.disrupted ? 1 : 0) << 2)),
    property: [...r.property],
    ivo:
      r.escape |
      ((r.captured ? 1 : 0) << 2) |
      ((r.branches[0] ? 1 : 0) << 3) |
      ((r.branches[1] ? 1 : 0) << 4),
  };
}

export function unpackVsRecord(p: RunSurvey): VsRecord {
  return {
    items: p.items.map((v) => {
      const causes = [(v >> 12) & 3, (v >> 14) & 3].filter((c) => c !== 0);
      const count = (v >> 16) & 3;
      return {
        evidence: v & 3,
        mark: (v >> 2) & 3,
        custody: (v >> 4) & 7,
        link: (v >> 7) & 7,
        condition: (v >> 10) & 3,
        causes,
        history: [(v >> 18) & 7, (v >> 21) & 7].slice(0, count),
        bay: ((v >> 24) & 1) === 1,
        station: (v >> 25) & 3,
        tagOwner: ((v >> 27) & 3) - 1,
      };
    }),
    decoys: p.decoys.map((v) => ({
      evidence: v & 3,
      mark: (v >> 2) & 3,
      left: ((v >> 4) & 1) === 1,
      sleeve: (v >> 5) & 3,
      field: ((v >> 7) & 7) - 1,
    })),
    groups: p.groups.map((v) => ({ state: v & 3, disrupted: ((v >> 2) & 1) === 1 })),
    property: [...p.property],
    escape: p.ivo & 3,
    captured: ((p.ivo >> 2) & 1) === 1,
    branches: [((p.ivo >> 3) & 1) === 1, ((p.ivo >> 4) & 1) === 1],
  };
}

export function newRunSurvey(): RunSurvey {
  return packVsRecord(newVsRecord());
}

export function copyRunSurvey(r: RunSurvey): RunSurvey {
  return {
    items: [...r.items],
    decoys: [...r.decoys],
    groups: [...r.groups],
    property: [...r.property],
    ivo: r.ivo,
  };
}

/**
 * A restore's merge (§21): restoring never improves, rerolls, erases, replenishes,
 * duplicates, reverses or reopens anything, so the record stays as it is now.
 */
export function mergeRunSurvey(_back: RunSurvey, now: RunSurvey): RunSurvey {
  return copyRunSurvey(now);
}

/** The run record's bytes for the world hash (absent: nothing written; lesson P2). */
export function encodeRunSurvey(
  w: { u8(v: number): void; u32(v: number): void; i32(v: number): void },
  r: RunSurvey,
): void {
  w.u8(0x37);
  for (const list of [r.items, r.decoys, r.groups, r.property]) {
    w.u32(list.length);
    for (const v of list) w.i32(v);
  }
  w.i32(r.ivo);
}

// --- facts, inserts and the grade ----------------------------------------------------------

/** The facts the grade, the caps, the results and the inserts read from a record. */
export interface VsFacts {
  /** Survey Item Integrity points (§22: 5 / 3 / 1 per item). */
  integrity: number;
  scuffed: number;
  damaged: number;
  /** Counted advances over every item. */
  advances: number;
  /** Station incidents over every item. */
  stationIncidents: number;
  /** Resolved route/Station incidents for the S rule (advances + Station incidents, §22). */
  incidents: number;
  /** Escape Pressure steps (§34.4: never an incident for the S rule). */
  escape: number;
  /** Property ledgers by state, in data order. */
  property: number[];
  /** Property ledgers Damaged. */
  propertyDamaged: number;
  /** Property ledgers Disturbed or Damaged. */
  propertyHarmed: number;
  disrupted: number;
  /** Wrong marks on route candidates (the Depot exercise is untimed, §7). */
  wrongMarks: number;
  /** Route decoys correctly identified (the routine debit, §8). */
  decoysIdentified: number;
  /** Debit seconds added to active time (§8). */
  debitSeconds: number;
  branches: number;
  /** All five items in Council Custody, every group Cleared, Ivo captured alive (§22). */
  valid: boolean;
}

/** A property ledger's state by its incident clusters (§17). */
export function propertyState(incidents: number): number {
  const b = VANISHING_SURVEY.grade.propertyBands;
  return incidents >= b.damaged
    ? PropertyState.Damaged
    : incidents >= b.disturbed
      ? PropertyState.Disturbed
      : PropertyState.Protected;
}

export function vsFacts(r: VsRecord): VsFacts {
  const g = VANISHING_SURVEY.grade;
  const integrity = r.items.reduce((n, i) => n + (g.integrity[i.condition] ?? 0), 0);
  const advances = r.items.reduce((n, i) => n + i.history.length, 0);
  const stationIncidents = r.items.filter((i) => i.station !== StationIncident.None).length;
  const property = r.property.map(propertyState);
  const routeDecoys = r.decoys.filter((_, i) => !isExerciseDecoy(i));
  const wrongMarks =
    r.items.filter((i) => i.mark === VsMark.Decoy).length +
    routeDecoys.filter((d) => d.mark === VsMark.Genuine).length;
  const decoysIdentified = routeDecoys.filter((d) => d.mark === VsMark.Decoy).length;
  return {
    integrity,
    scuffed: r.items.filter((i) => i.condition === ItemCondition.Scuffed).length,
    damaged: r.items.filter((i) => i.condition === ItemCondition.Damaged).length,
    advances,
    stationIncidents,
    incidents: advances + stationIncidents,
    escape: r.escape,
    property,
    propertyDamaged: property.filter((p) => p === PropertyState.Damaged).length,
    propertyHarmed: property.filter((p) => p !== PropertyState.Protected).length,
    disrupted: r.groups.filter((x) => x.disrupted).length,
    wrongMarks,
    decoysIdentified,
    debitSeconds: wrongMarks * g.debits.wrong + decoysIdentified * g.debits.decoy,
    branches: r.branches.filter(Boolean).length,
    valid:
      r.items.every((i) => i.custody === VsCustody.Council) &&
      r.groups.every((x) => x.state === GroupState.Cleared) &&
      r.captured,
  };
}

/** The state inserts of *Every Line Restored* (§28.3, §34.6): I01 to I07, in story order. */
export const VS_INSERTS = ['i01', 'i02', 'i03', 'i04', 'i05', 'i06', 'i07'] as const;
export type VsInsert = (typeof VS_INSERTS)[number];

/**
 * The inserts a record earns (plan decision 7): I01 all five cases in custody and I04 the
 * digital Atlas on every clear; I02 the service bench for any Scuffed or Damaged item; I03 a
 * stall repaired for any Disturbed or Damaged property ledger; I05 the Warning Bench layer and
 * I06 the margin folios with their branches; I07 the restored Atlas with both.
 */
export function surveyInserts(r: VsRecord): VsInsert[] {
  const f = vsFacts(r);
  const out: VsInsert[] = ['i01'];
  if (f.scuffed + f.damaged > 0) out.push('i02');
  if (f.propertyHarmed > 0) out.push('i03');
  out.push('i04');
  if (r.branches[0]) out.push('i05');
  if (r.branches[1]) out.push('i06');
  if (r.branches[0] && r.branches[1]) out.push('i07');
  return out;
}

/** What the grade reads besides the record (the measures M37d takes from the run). */
export interface VsMeasures {
  /** Combat and Nonlethal Mastery share, 0–100 (M37d measures it on the route). */
  mastery: number;
  /** Active seconds (pause, the Tray, cinematics, loading and so on already excluded, §22). */
  seconds: number;
  /** Compensated branch seconds, not counted (§19). */
  branchSeconds: number;
  /** Cheat-Assisted, Continued and Party Changed runs get no grade (§21, §27). */
  cheat: boolean;
  continued: boolean;
  partyChanged: boolean;
}

/** Custody and Recovery Efficiency points (§22, §34.4). */
export function custodyPoints(f: VsFacts): number {
  const c = VANISHING_SURVEY.grade.custody;
  const w = VANISHING_SURVEY.grade.categories.find((x) => x.id === 'custody')!.weight;
  return Math.max(
    0,
    w - c.advance * f.advances - c.station * f.stationIncidents - c.escape * f.escape,
  );
}

/** Civilian and Property Care points (§22: civilians 12, property 8). */
export function carePoints(r: VsRecord): { civilians: number; property: number } {
  const c = VANISHING_SURVEY.grade.care;
  const civilians = r.groups.reduce(
    (n, g) => n + (g.state !== GroupState.Cleared ? 0 : g.disrupted ? c.disrupted : c.group),
    0,
  );
  const shares = r.property.map((v) => [100, 50, 0][propertyState(v)]!);
  const avg = shares.reduce((n, x) => n + x, 0) / Math.max(1, shares.length);
  return { civilians, property: Math.trunc((c.property * avg) / 100) };
}

/** Active seconds counted: without branch time, with the evidence debits (§8, §19, §22). */
export function countedSeconds(f: VsFacts, m: VsMeasures): number {
  return Math.max(0, m.seconds - m.branchSeconds) + f.debitSeconds;
}

function efficiencyShare(f: VsFacts, m: VsMeasures): number {
  const secs = countedSeconds(f, m);
  const par = VANISHING_SURVEY.grade.timePar;
  return secs <= par[0]! ? 100 : secs <= par[1]! ? 75 : secs <= par[2]! ? 50 : 25;
}

/**
 * The five category inputs of the grade (share 0–100 and the value shown), in the order of
 * the mission data. Each share gives exactly its points under `grade100`'s truncation.
 */
export function surveyInputs(
  r: VsRecord,
  m: VsMeasures,
): { id: string; weight: number; share: number; value: string }[] {
  const g = VANISHING_SURVEY.grade;
  const f = vsFacts(r);
  const weight = (id: string) => g.categories.find((c) => c.id === id)!.weight;
  const exact = (pts: number, w: number) => Math.min(100, Math.ceil((pts * 100) / w));
  const custody = custodyPoints(f);
  const care = carePoints(r);
  return [
    {
      id: 'integrity',
      weight: weight('integrity'),
      share: exact(f.integrity, weight('integrity')),
      value: `${f.integrity}`,
    },
    {
      id: 'custody',
      weight: weight('custody'),
      share: exact(custody, weight('custody')),
      value: `${f.incidents + f.escape}`,
    },
    {
      id: 'care',
      weight: weight('care'),
      share: exact(care.civilians + care.property, weight('care')),
      value: `${f.disrupted}/${f.propertyHarmed}`,
    },
    {
      id: 'mastery',
      weight: weight('mastery'),
      share: Math.max(0, Math.min(100, m.mastery)),
      value: `${m.mastery}%`,
    },
    {
      id: 'efficiency',
      weight: weight('efficiency'),
      share: efficiencyShare(f, m),
      value: `${countedSeconds(f, m)}`,
    },
  ];
}

/** The §22 caps a record meets, lowest rank first, then by id (the first is named). */
export function surveyCaps(f: VsFacts): ConditionCap[] {
  const facts: Record<string, number> = {
    incidents: f.incidents,
    scuffed: f.scuffed,
    both: f.incidents >= 1 && f.scuffed >= 1 ? 1 : 0,
    damaged: f.damaged,
    property: f.propertyDamaged,
  };
  const order = ['C', 'B', 'A', 'S'];
  return VANISHING_SURVEY.grade.caps
    .filter((c) => (facts[c.fact] ?? 0) >= c.min)
    .map((c) => ({ reason: `survey.${c.id}`, rank: c.rank }))
    .sort(
      (a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || (a.reason < b.reason ? -1 : 1),
    );
}

/** The grade and the leaderboard points beside it (§22). */
export interface SurveyGrade extends GradeOutcome {
  /** Branch points added after the rank (§22: they never gate S); 0 with no grade. */
  branchPoints: number;
  /** Points plus the branch points (the leaderboard value); 0 with no grade. */
  leaderboard: number;
}

/**
 * The 100-point Survey Recovery Grade (§22) on the shared M25 `grade100`: Survey Item
 * Integrity 25, Custody and Recovery Efficiency 20, Civilian and Property Care 20, Combat and
 * Nonlethal Mastery 25, Resource and Active-Time Efficiency 10; thresholds S 90, A 75, B 60;
 * the §22 caps; branch points after the rank. Cheat-Assisted and Party Changed runs and an
 * invalid clear get no grade; a Continued run is ranked (Guo, M37d, as on Stage 6).
 */
export function surveyGrade(r: VsRecord, m: VsMeasures): SurveyGrade {
  const g = VANISHING_SURVEY.grade;
  const f = vsFacts(r);
  const rules: GradeRules = { ranks: g.ranks, caps: [] };
  // Guo (M37d), as for Stage 6: a continued run is ranked; only cheats and a party change are not.
  const noGrade = m.cheat || m.partyChanged || !f.valid;
  const out = grade100(rules, surveyInputs(r, m), surveyCaps(f), noGrade);
  const branchPoints = out.overall === NO_RANK ? 0 : g.branchPoints * f.branches;
  return {
    ...out,
    branchPoints,
    leaderboard: out.overall === NO_RANK ? 0 : out.points + branchPoints,
  };
}
