import {
  ARENAS,
  CORRIDORS,
  ENEMIES,
  HEROES,
  ROOMS,
  STAGES,
  mountOf,
  opsArena,
  type Encounter,
  type OpsManifest,
} from '@ffp/sim';
import {
  REEDWATER_ROOM_AREA,
  enemyArt,
  MEDICINE_ROAD_ROOM_AREA,
  STAGE6_ROOM_AREA,
  VS_ROOM_AREA,
  RB_ROOM_AREA,
  S7_ROOM_AREA,
  S8_ROOM_AREA,
  STAGE2_ROOM_AREA,
  STAGE3_ROOM_AREA,
  STAGE4_ROOM_AREA,
  STAGE5_ROOM_AREA,
  STORM_ROOM_AREA,
  stormBackdrop,
} from '@ffp/platform';

/**
 * Stage loading screen (2026-12-20): the pictures a run will draw, worked out from the data
 * when the run starts, so they all load behind the loading screen before the first frame
 * is shown (lessons_learned.md M1 keeps the start of the game itself light: nothing here
 * loads before a run starts).
 *
 * A stage run plans every beat it can still reach from the beat it starts at (branches
 * included); a single arena, room or corridor (missions, Academy, Free Practice, Lab
 * rooms) plans just that place. The plan names art families (artLoader.ts) and backdrop
 * areas (`stage2.road`, `storm.tunnel`…, whose `bg.<area>.*` layers arenaView.ts draws).
 */
export interface ArtPlan {
  families: string[];
  areas: string[];
}

/** What the plan is made from (the render snapshot of the run's first frame). */
export interface PlanInput {
  /** STAGES index and the beat the run is on, for a stage run. */
  run: { stage: number; beat: number } | null;
  encounter: Encounter | null;
  corridor?: number;
  room?: number;
  /** HEROES ids of the heroes on stage. */
  heroes: readonly string[];
  /** M35a: the practice place (the training yard brings its layers, Master Liang, the partner). */
  place?: 'yard' | 'mill' | null;
}

/**
 * M41b: the Random Operations manifest being played (set when a world starts): an operation's
 * registry arena (`ops-arena.<x>`) has no waves of its own, so its enemy art comes from the
 * manifest's kits, its backdrop and room art from the arena it was drawn from (`source`), and
 * the heroes' outfit from the package (lesson M1: only what the run draws loads).
 */
let opsManifest: OpsManifest | null = null;
export function setOpsArt(m: OpsManifest | null): void {
  opsManifest = m;
}
/** The arena id whose art an arena draws (an operation's registry arena: its source). */
function artId(id: string): string {
  return id.startsWith('ops-arena.') ? (opsArena(id)?.source ?? id) : id;
}

/** M35a: the training yard's backdrop area (`bg.academy.yard.*`). */
export const YARD_AREA = 'academy.yard';

export function artPlan(input: PlanInput): ArtPlan {
  const families = new Set<string>();
  const areas = new Set<string>();
  let s3 = false;
  const arena = (index: number) => {
    const def = ARENAS[index];
    if (!def) return;
    for (const f of rosterFamilies(index)) families.add(f);
    const area = stage2AreaOf(undefined, undefined, { arena: index } as Encounter);
    if (area) areas.add(area);
    if (stage3Outfit({ arena: index } as Encounter)) s3 = true;
  };
  const corridor = (index: number) => {
    const c = CORRIDORS[index];
    if (!c) return;
    for (const f of corridorFamilies(index)) families.add(f);
    const area = stage2AreaOf(undefined, index);
    if (area) areas.add(area);
    if (stage3Outfit(null, index)) s3 = true;
  };
  const room = (index: number) => {
    const r = ROOMS[index];
    if (!r) return;
    const area = stage2AreaOf(index, undefined);
    if (area) areas.add(area);
    if (r.arena >= 0) for (const f of rosterFamilies(r.arena)) families.add(f);
  };
  const stage = input.run ? STAGES[input.run.stage] : undefined;
  if (stage && input.run) {
    for (const i of reachableBeats(input.run.stage, input.run.beat)) {
      const b = stage.beats[i]!;
      if (b.corridor) corridor(CORRIDORS.findIndex((c) => c.id === b.corridor));
      if (b.room) room(ROOMS.findIndex((r) => r.id === b.room));
      for (const a of [b.arena, b.base, ...b.locks.map((l) => l.arena)]) if (a >= 0) arena(a);
    }
  } else if (input.corridor !== undefined) corridor(input.corridor);
  else if (input.room !== undefined) room(input.room);
  else if (input.encounter) arena(input.encounter.arena);
  if (input.place === 'yard' && !input.encounter && !input.run) {
    areas.add(YARD_AREA);
    families.add('ac');
    families.add(`enemy.${enemyArt('trainer', null)}`);
  }
  for (const h of input.heroes) {
    // The Stage 3 outfit draws a pose it has no picture for from the base outfit's sheets.
    families.add(`hero.${h}`);
    if (s3) families.add(`hero.${h}.s3`);
    if (families.has('mr')) families.add(`hero.${h}.mr`);
    if (families.has('s6')) families.add(`hero.${h}.s6`);
    if (families.has('s7')) families.add(`hero.${h}.s7`);
  }
  return { families: [...families].sort(), areas: [...areas].sort() };
}

const MR_HERO_SHEETS = new Set(['cargo', 'cargo-walk', 'work']);
/** M36b: the compact automatic's two sheets per look load with the Stage 6 rooms. */
const S6_HERO_SHEETS = new Set(['auto', 'auto-walk']);
/** M39c: the Council cargo bike's four sheets per look load with the Stage 7 rooms (B2). */
const S7_HERO_SHEETS = new Set(['cbike-ride', 'cbike-action', 'cbike-defense', 'cbike-stability']);

/** The art family of a sprite sheet id (artLoader.ts loads a family at once). */
export function familyOf(id: string): string {
  const p = id.split('.');
  // M34b: the Medicine Road carry and work sheets (up to six per hero) load with the first
  // Medicine Road room or the first carry, not with the hero (lesson M1).
  if (p[0] === 'hero' && MR_HERO_SHEETS.has(p[p.length - 1] ?? '')) return `hero.${p[1]}.mr`;
  if (p[0] === 'hero' && S6_HERO_SHEETS.has(p[p.length - 1] ?? '')) return `hero.${p[1]}.s6`;
  if (p[0] === 'hero' && S7_HERO_SHEETS.has(p[p.length - 1] ?? '')) return `hero.${p[1]}.s7`;
  if (p[0] === 'hero') return p[2] === 's3' ? `hero.${p[1]}.s3` : `hero.${p[1]}`;
  if (p[0] === 'enemy') return `enemy.${p[1]}`;
  // M33a: the Reedwater people and props (28 sheets, a quarter more core pixels) load with
  // the first Reedwater room, not at start (lesson M1; requested by StageScene.requestRoster).
  if (p[1]?.startsWith('rw-')) return 'rw';
  // M34b: the Medicine Road truck, Bai Jing, props and effects load with the first Medicine
  // Road room (the B2 hero carry and work sheets load with their hero).
  if (p[1]?.startsWith('mr-')) return 'mr';
  // M36b: the Stage 6 district (people, vehicles, props, effects) loads with its rooms.
  if (p[1]?.startsWith('s6-')) return 's6';
  // M39d playtest: the floor arms sheet (Control Baton, compact automatic, concussion device) is
  // core: the automatic and the device lie on the floor in Stage 6 rooms too (Guo 2026-12-28: a
  // dropped Short Automatic was invisible).
  if (id === 'prop.s7-weapons') return 'core';
  // M39b: the Stage 7 people, Wenshou, the vehicles and props load with the Stage 7 rooms.
  if (p[1]?.startsWith('s7-') || p[1] === 'wenshou' || p[1] === 'tomas-s7') return 's7';
  // M40b: the Stage 8 people and props load with the Stage 8 rooms (Wenshou's Stage 8 actions
  // with the machine's other sheets, above).
  if (p[1]?.startsWith('s8-')) return 's8';
  // M35a: Master Liang's yard sheets load with the training yard.
  if (p[1]?.startsWith('ac-')) return 'ac';
  return 'core';
}

/** Beats a run on `beat` can still reach (itself, then every `next`, branches included). */
export function reachableBeats(stage: number, beat: number): number[] {
  const beats = STAGES[stage]?.beats ?? [];
  const seen = new Set<number>();
  const todo = [beat];
  while (todo.length > 0) {
    const i = todo.pop()!;
    if (seen.has(i) || !beats[i]) continue;
    seen.add(i);
    todo.push(...beats[i]!.next);
  }
  return [...seen].sort((a, b) => a - b);
}

/** The enemy art (and Reedwater) families an arena's waves and substitutions draw. */
export function rosterFamilies(arena: number): string[] {
  const def = ARENAS[arena];
  if (!def) return [];
  // Variants share their base kit's art, so the base ids cover every difficulty.
  const ids = new Set<string>(def.substitutions.map((s) => s.to));
  for (const w of def.waves) for (const e of w.enemies) ids.add(e.kit);
  const lent: string[] = [];
  if (opsManifest && opsManifest.arena === def.id) {
    for (const a of opsManifest.acts) for (const u of a.units) ids.add(u.kit);
    // Guo 2026-12-30: cover lent by another place brings that place's prop sheets.
    for (const p of opsManifest.extras?.props ?? [])
      lent.push(...(ARENAS.find((a) => a.id === p.from)?.scenery?.breakables[p.index]?.tags ?? []));
  }
  const families = new Set<string>();
  for (const id of ids) {
    const kit = ENEMIES.find((k) => k.id === id);
    const art = enemyArt(id, kit?.art);
    families.add(`enemy.${art}`);
  }
  const id = artId(def.id);
  // M33a: a Reedwater room brings its people and props (M33b: and the mission's rooms).
  if (id.includes('m33') || id.startsWith('rw-') || id.startsWith('reedwater.')) families.add('rw');
  // M34b: a Medicine Road room brings its truck, people and props.
  if (id.startsWith('lab-m34') || id.startsWith('mr-') || id.startsWith('medicineroad.'))
    families.add('mr');
  // M36b: a Stage 6 room brings the district's people, vehicles, props and the automatic.
  if (id.startsWith('lab-m36') || id.startsWith('s6-') || id.startsWith('stage6.'))
    families.add('s6');
  // M39b: a Stage 7 room brings its people, Wenshou and props.
  if (id.startsWith('lab-m39') || id.startsWith('s7-') || id.startsWith('stage7.'))
    families.add('s7');
  // M40b: a Stage 8 room brings its people and props, and Wenshou and Forum security (s7).
  if (lent.some((t) => t.startsWith('mr-'))) families.add('mr');
  if (lent.some((t) => t.startsWith('s6-'))) families.add('s6');
  if (lent.some((t) => t.startsWith('s7-'))) families.add('s7');
  if (lent.some((t) => t.startsWith('s8-'))) {
    families.add('s7');
    families.add('s8');
  }
  if (id.startsWith('lab-m40') || id.startsWith('s8-') || id.startsWith('stage8.')) {
    families.add('s7');
    families.add('s8');
  }
  return [...families];
}

/** The riders of a corridor: the road riders (or horse raiders) and Marek when he rides in. */
export function corridorFamilies(corridor: number): string[] {
  const c = CORRIDORS[corridor];
  if (!c) return [];
  const mount = mountOf(c).id;
  const horse = mount === 'mountain-horse' || mount === 'village-horse';
  const out = [
    horse ? (mount === 'village-horse' ? 'enemy.raidrider' : 'enemy.rider3') : 'enemy.rider',
  ];
  if (c.boss) out.push('enemy.marek');
  // M36c: the courier pursuit's courier and his Striker escorts on their bikes.
  if (c.s6) out.push('enemy.courier', 'enemy.striker');
  // M39c: the cleanup convoy corridor: the courier, the Shield Escort's screen, the barrier
  // and the Stage 7 vehicles (and with them the heroes' cargo bike sheets).
  // M40d: the Stage 8 Hub draws the convoy, the barrier and the escort van (s8) instead.
  if (c.s7?.stage8) out.push('s7', 's8');
  else if (c.s7) out.push('enemy.credcourier', 'enemy.escort', 's7');
  return out;
}

/** HEROES ids of the heroes in a list of bodies. */
export function heroIds(bodies: readonly { team: string; hero: number }[]): string[] {
  const ids = new Set<string>();
  for (const b of bodies) if (b.team === 'hero') ids.add(HEROES[b.hero]?.id ?? '');
  ids.delete('');
  return [...ids];
}

/**
 * M22: the Stage 2 area (backdrop art) of a greenhouse room or a pursuit corridor, as
 * `stage2.<area>`; M28: a Stage 3 arena or horse corridor as `stage3.<area>`.
 */
export function stage2AreaOf(
  room: number | undefined,
  corridor: number | undefined,
  encounter: Encounter | null = null,
): string | null {
  const id =
    room !== undefined
      ? ROOMS[room]?.id
      : corridor !== undefined
        ? CORRIDORS[corridor]?.id
        : encounter
          ? artId(ARENAS[encounter.arena]?.id ?? '')
          : undefined;
  if (!id) return null;
  if (STAGE2_ROOM_AREA[id]) return `stage2.${STAGE2_ROOM_AREA[id]}`;
  // M30: a Storm over Qinglan arena (its own areas, the Stage 3 signal hut for the relay).
  if (STORM_ROOM_AREA[id]) return stormBackdrop(STORM_ROOM_AREA[id]);
  // M31c: a Stage 4 arena, the broken-road corridor or an M31 Lab room of the same places.
  if (STAGE4_ROOM_AREA[id]) return `stage4.${STAGE4_ROOM_AREA[id]}`;
  // M32b: a Stage 5 arena, the relay ride or an M32 Lab room of the same places.
  if (STAGE5_ROOM_AREA[id]) return `stage5.${STAGE5_ROOM_AREA[id]}`;
  // M33b: a Reedwater arena or an M33 Lab room of the same places.
  if (REEDWATER_ROOM_AREA[id]) return `reedwater.${REEDWATER_ROOM_AREA[id]}`;
  // M34d: a Medicine Road arena or the Harrier Run (the B7 layers).
  if (MEDICINE_ROAD_ROOM_AREA[id]) return `medicineroad.${MEDICINE_ROAD_ROOM_AREA[id]}`;
  // M36e: a Stage 6 arena, the courier pursuit or an M36 Lab room of the same places (B10).
  if (STAGE6_ROOM_AREA[id]) return `stage6.${STAGE6_ROOM_AREA[id]}`;
  // M37d: a Vanishing Survey arena or an M37 Lab room of the same places.
  if (VS_ROOM_AREA[id]) return `vanishing-survey.${VS_ROOM_AREA[id]}`;
  // M38c: an M38 Lab room on its Road Between place (Guo 2026-12-27).
  if (RB_ROOM_AREA[id]) return `road-between.${RB_ROOM_AREA[id]}`;
  // M39b: an M39 Lab room on its Stage 7 place (lesson AT4).
  if (S7_ROOM_AREA[id]) return `stage7.${S7_ROOM_AREA[id]}`;
  // M40b: an M40 Lab room on its Stage 8 place.
  if (S8_ROOM_AREA[id]) return `stage8.${S8_ROOM_AREA[id]}`;
  return STAGE3_ROOM_AREA[id] ? `stage3.${STAGE3_ROOM_AREA[id]}` : null;
}

/** M34b Lab: the outfit the Medicine Road panel picked for the lab-m34 rooms. */
let labOutfit: 's3' | 'base' = 's3';
export function setLabOutfit(o: 's3' | 'base'): void {
  labOutfit = o;
}
export function getLabOutfit(): 's3' | 'base' {
  return labOutfit;
}

/** M27: whether the heroes wear the Stage 3 outfit (the M27 and M31 Lab rooms, horse and Council bike corridors). */
export function stage3Outfit(encounter: Encounter | null, corridor?: number): boolean {
  if (corridor !== undefined) {
    const c = CORRIDORS[corridor];
    // M31a: and the Council bike (Stage 4 is played in the Stage 3 outfit, spec §24.1).
    // Guo 2026-12-27: and the Stage 5 village horse (the modern heroes play the Stage 5
    // Remix in the Stage 3 outfit; the relay ride put them back in their base clothes).
    const id = c === undefined ? '' : mountOf(c).id;
    // M39c: and the Council cargo bike (Stage 7 is played in the Stage 3 outfit).
    return (
      id === 'mountain-horse' ||
      id === 'council-bike' ||
      id === 'village-horse' ||
      id === 'cargo-bike'
    );
  }
  // M28: and every Stage 3 arena (the s3- encounters of the stage).
  const id = ARENAS[encounter?.arena ?? -1]?.id ?? '';
  // M41b: an operation's heroes wear its package's outfit (the manifest says which).
  if (id.startsWith('ops-arena.')) return opsManifest?.outfit === 's3';
  // M30: and every Storm over Qinglan arena (its hero sheets are drawn in that outfit).
  return (
    encounter !== null &&
    (id.startsWith('lab-m27') ||
      id.startsWith('s3-') ||
      id.startsWith('sq-') ||
      // M31a: the Stage 4 Lab rooms (Stage 4 is played in the Stage 3 outfit). M31b: and
      // every arena of the Stage 4 journey.
      id.startsWith('lab-m31') ||
      id.startsWith('s4-') ||
      // M33a: Reedwater is played in the Stage 3 outfit too (review 17 §6).
      id.startsWith('lab-m33') ||
      // M34b: the Medicine Road is played in the Stage 3 outfit (the Lab's Medicine Road
      // panel can switch the founders to their base outfit, M34 outfit check).
      (id.startsWith('lab-m34') && labOutfit === 's3') ||
      // M34d: and every arena of the mission.
      id.startsWith('mr-') ||
      // M39b: Stage 7 is played in the Stage 3 outfit (spec §25, campaign decision 6).
      id.startsWith('lab-m39') ||
      // M39e: and every arena of the stage.
      id.startsWith('s7-') ||
      // M40b: Stage 8 is played in the Stage 3 outfit too (spec §27, campaign decision 6).
      id.startsWith('lab-m40') ||
      // M40f: and every arena of the stage.
      id.startsWith('s8-') ||
      // M32c (S5-5): the modern heroes play the Stage 5 Remix in the Stage 3 outfit (young
      // Sheng and Liang have one outfit, so it changes nothing for them).
      id.startsWith('s5-'))
  );
}

/**
 * M35a follow-up: the pictures an online match on `stage` (a STAGES id) can draw with these
 * heroes, from any beat (a rejoin or a host handover may land anywhere in the run). Null when
 * the id names no stage.
 */
export function stagePlan(stage: string, heroes: readonly string[]): ArtPlan | null {
  const index = STAGES.findIndex((s) => s.id === stage);
  const def = STAGES[index];
  if (!def) return null;
  const families = new Set<string>();
  const areas = new Set<string>();
  for (let beat = 0; beat < def.beats.length; beat += 1) {
    const plan = artPlan({ run: { stage: index, beat }, encounter: null, heroes });
    for (const f of plan.families) families.add(f);
    for (const a of plan.areas) areas.add(a);
  }
  return { families: [...families].sort(), areas: [...areas].sort() };
}
