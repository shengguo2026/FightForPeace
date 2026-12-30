import {
  ENEMIES,
  type Fighter,
  HEROES,
  PICKABLE_HEROES,
  ItemState,
  MoveState,
  WEAPONS,
  claim,
  createWorld,
  heroOf,
  kitOf,
  spawnItem,
  startAction,
  totalFrames,
  weaponIndex,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker, WORKER_RUN_CELL, enemyArt, workerFlip } from '../src/assets/sprites';

const reg = new AssetRegistry();
const pick = new SpritePicker(reg);

function hero(id: string): Fighter {
  const w = createWorld(1, { heroes: [id, 'river'] });
  return heroOf(w, 0)!;
}

/** The picked cell exists in the sheet and is not empty. */
function expectDrawable(f: Fighter, frame = 0): void {
  const s = pick.fighter(f, frame);
  expect(s, `state ${f.state} action ${f.action}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)!.sheet;
  expect(meta.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
}

/** M38a: a hero still `planned` (no sheets yet: the founders until M38b) is not drawn. */
const DRAWN = HEROES.filter((h) => !h.planned);

test('Stage 1 founder, dummy, weapon and prop sheets are in the manifest', () => {
  const ids = reg.sheets().map((s) => s.id);
  for (const h of ['mountain', 'river'])
    for (const k of [
      'idle',
      'walk',
      'jump',
      'hurt',
      'knockdown',
      'guard',
      'staff-a',
      'staff-b',
      'handwheel',
    ])
      expect(ids).toContain(`hero.${h}.sheet.${k}`);
  for (const k of ['idle-walk', 'attack', 'react']) {
    expect(ids).toContain(`enemy.trainer.sheet.${k}`);
    // M35a (AC-12): the Pressed Recruit's own key and the Sparring Partner's sheets.
    expect(ids).toContain(`enemy.recruit.sheet.${k}`);
    expect(ids).toContain(`enemy.sparring.sheet.${k}`);
  }
  for (const p of ['workstaff', 'handwheel', 'sluiceboards', 'impact-hazard'])
    expect(ids).toContain(`prop.${p}`);
});

/** M22: Stage 2 mounted hero sheets and the bikes are 2x2 grids (wide 576 px mounted cells). */
// M27: the Stage 3 horse sheets and the Mounted Raider's bandit horse too; M31a: the Bike
// Pursuer's mounted sheets and the convoy van states; M32a: the Stage 5 horses and wagon;
// M33a: the Reedwater bikes (Cassian, the Bike Interceptor and Nadia Sorel); M34a: Luo Jian's
// and the Bike Harrier's rides and the clinic truck. (M34c: the riderless bikes are a 3x2 sheet.)
// M39a: the cargo-bike rides and the credential courier's ride.
const TWO_BY_TWO =
  /^(hero\.[\w-]+\.((s3|base)\.)?sheet\.(mount|horse|cbike)-|prop\.s2-bike-|prop\.s4-convoy|prop\.s5-(horses|wagon)$|enemy\.(rider3?|pursuer|raidrider|rovan|bikeint|bikecpt|cassian|luojian|harrier|striker|courier)\.sheet\.mount-|enemy\.credcourier\.sheet\.(ride|transfer)$|enemy\.marek\.sheet\.mounted|vehicle\.(?!mr-bikes)|robot\.)/;

test('every sheet is a 3x2 grid of 384 px cells (M13 effect sheets: 256 px)', () => {
  for (const s of reg.sheets()) {
    if (TWO_BY_TWO.test(s.id)) {
      expect([s.sheet.cols, s.sheet.rows]).toEqual([2, 2]);
      continue;
    }
    // M36b: the derived Batch B8 breakable pairs (four props, whole and broken) are 4 x 2.
    // M41a: the two Safeguard object sheets are 4 x 2 (one object a row, its four states Stable,
    // Damaged, Critical and Lost).
    if (s.id === 'prop.s6-breakb-pairs' || /^prop\.ro-targets-[ab]$/.test(s.id)) {
      expect([s.sheet.cols, s.sheet.rows]).toEqual([4, 2]);
      continue;
    }
    // M36e (Guo 2026-12-23): the technicians' one standing picture, cut from the cast sheet.
    // M40e: Rhea's boss portrait is one 1024 px bust, imported as a 1 x 1 card at 75 %.
    if (s.id === 'enemy.rhea.sheet.portrait') {
      expect([s.sheet.cols, s.sheet.rows, s.sheet.cell]).toEqual([1, 1, 768]);
      continue;
    }
    if (/^npc\.s6-tech[ab]\.idle$/.test(s.id)) {
      expect([s.sheet.cols, s.sheet.rows, s.sheet.cell]).toEqual([1, 1, 384]);
      continue;
    }
    expect([s.sheet.cols, s.sheet.rows, s.sheet.cell]).toEqual([
      3,
      2,
      // M37c: the Vanishing Survey warnings (landing ring, cage outline) keep 384 px cells.
      // M38c: so do the Road Between effects.
      s.id.startsWith('vfx.') && s.id !== 'vfx.vs.sheet' && s.id !== 'vfx.rb.sheet' ? 256 : 384,
    ]);
  }
});

test('character sheets share one ground line (aerial sheets are drawn in the air)', () => {
  for (const s of reg.sheets()) {
    if (s.id.startsWith('prop.') || s.id.startsWith('vfx.') || s.id.includes('.pose.aerial.'))
      continue;
    // M36b: the district portraits are busts cut at the cell edge, with no feet.
    if (s.id.endsWith('.s6-portraits')) continue;
    // M39d: the reveal's dossier portraits and Silas's expressions are busts too.
    if (s.id.endsWith('.s7-circle-portraits') || s.id === 'enemy.silas.sheet.expressions') continue;
    // M40e: Rhea's portrait and expressions are busts.
    if (s.id === 'enemy.rhea.sheet.portrait' || s.id === 'enemy.rhea.sheet.expressions') continue;
    // The twins' sheets were drawn a few pixels higher (Rising Cast stands on 317).
    // M36a: Tieniu's approved v2 drive sheet (2 x 2) stands its tracks on 302.
    // M36c: Tieniu's other v2 sheets and the robots' (2 x 2) stand on the same line.
    const high: Record<string, number> = { 'robot.tieniu.drive': 300 };
    if (s.id.startsWith('robot.')) high[s.id] = 300;
    expect(s.sheet.ground, s.id).toBeGreaterThan(high[s.id] ?? 310);
    // River's walk (v3, v4) stands lower in its cells (375 of 384); the renderer stands every
    // sheet on its own ground line, so only feet touching the cell edge would be wrong.
    // M27: Mountain's S3 Brace Elbow stands on 380 (its feet 6 px above the source cell).
    // M33a: Cassian's HIT (seated, giving up) stands on 381, his MOUNT-ATTACK braking sweep
    // on 382 (the bike's tyre at the cell edge). M38b: Chen Yue's motorbike ride stands the
    // tyres on 381 (2 x 2 grid, 3 px above the cell edge), Soren's motorbike Ultimate too.
    const low: Record<string, number> = {
      'enemy.cassian.sheet.hit': 382,
      'hero.chen-yue.sheet.mount-ride': 382,
      'hero.soren.sheet.mount-ultimate': 382,
      'enemy.cassian.sheet.mount-attack': 383,
    };
    expect(s.sheet.ground, s.id).toBeLessThan(low[s.id] ?? 381);
  }
});

test('every movement and reaction state of every hero has a drawable pose', () => {
  for (const h of DRAWN) {
    const f = hero(h.id);
    for (const state of Object.values(MoveState)) {
      f.state = state;
      f.stateFrame = 0;
      f.action = -1;
      f.stun = 20;
      for (const frame of [0, 7, 31, 59]) expectDrawable(f, frame);
    }
  }
});

test('every action of every hero, with and without a weapon, is drawable in every phase', () => {
  for (const h of DRAWN) {
    for (const weapon of [-1, ...WEAPONS.map((_, i) => i)]) {
      const w = createWorld(1, { heroes: [h.id, 'river'] });
      const f = heroOf(w, 0)!;
      if (weapon >= 0) claim(w, f, spawnItem(w, weapon, f.x, f.z));
      const kit = kitOf(f)!;
      kit.actions.forEach((a, i) => {
        startAction(f, i);
        for (let n = 0; n < totalFrames(a); n += 1) {
          f.stateFrame = n;
          expectDrawable(f);
        }
      });
    }
  }
  // M32a: six heroes and every Stage 5 weapon make this sweep about 1.5x longer; CI runners
  // took just over the default 5 s.
}, 30_000);

test('a back throw is drawn as a turn toward the back, not the forward throw', () => {
  const backs: Record<string, [forward: string, back: string]> = {
    mountain: ['sluicegate-toss', 'turning-weir'],
    river: ['downstream-fling', 'eddy-swing'],
    wind: ['clear-path-cast', 'clear-path-turn'],
    fire: ['foundry-reap', 'foundry-turn'],
  };
  for (const [id, [fwd, back]] of Object.entries(backs)) {
    const f = hero(id);
    const kit = kitOf(f)!;
    const frames = (actionId: string) => {
      const i = kit.actions.findIndex((a) => a.id === actionId);
      expect(i, actionId).toBeGreaterThanOrEqual(0);
      startAction(f, i);
      const a = kit.actions[i]!;
      const seen: string[] = [];
      for (let n = 0; n < totalFrames(a); n += 1) {
        f.stateFrame = n;
        const s = pick.fighter(f, 0)!;
        seen.push(`${s.sheet}#${s.cell}`);
      }
      return seen;
    };
    const forward = new Set(frames(fwd));
    const backward = frames(back);
    // The release (active) frame of the back throw never repeats a forward-throw pose.
    const release = backward[a(kit, back).startup]!;
    expect(forward.has(release), `${id} ${release}`).toBe(false);
    // A single back-throw pose stays on screen long enough to see (at least a fifth of a
    // second); Wind's own sheet moves through several poses instead (checked below).
    if (id !== 'wind') {
      const shown = backward.filter((c) => c === release).length;
      expect(shown, `${id} back-throw pose frames`).toBeGreaterThanOrEqual(12);
    }
  }
  // Wind plays the whole BT01 back-throw sheet: pivot, load, release, follow-through, recovery.
  const w = hero('wind');
  const kit = kitOf(w)!;
  const i = kit.actions.findIndex((x) => x.id === 'clear-path-turn');
  startAction(w, i);
  const cells = new Set<number>();
  for (let n = 0; n < totalFrames(kit.actions[i]!); n += 1) {
    w.stateFrame = n;
    const s = pick.fighter(w, 0)!;
    expect(s.sheet).toBe('hero.wind.sheet.back-throw');
    cells.add(s.cell);
  }
  expect([...cells].sort()).toEqual([1, 2, 3, 4, 5]);
});

function a(kit: NonNullable<ReturnType<typeof kitOf>>, id: string) {
  return kit.actions.find((x) => x.id === id)!;
}

test('the training dummy is drawn as the Sparring Partner (M35a, AC-12)', () => {
  const w = createWorld(1, { dummies: 1 });
  const d = w.bodies.find((b) => b.team === 'enemy')!;
  expect(ENEMIES[d.hero]!.id).toBe('trainer');
  expect(pick.fighter(d, 0)!.sheet).toBe('enemy.sparring.sheet.idle-walk');
  for (const state of Object.values(MoveState)) {
    d.state = state;
    d.action = state === MoveState.Attack ? 0 : -1;
    expectDrawable(d);
  }
});

test('an armed founder stands with the staff; loose weapons show their condition', () => {
  const w = createWorld(1);
  const f = heroOf(w, 0)!;
  const staff = spawnItem(w, weaponIndex('workstaff'), f.x, f.z);
  expect(pick.item(staff, 0)).toEqual({ sheet: 'prop.workstaff', cell: 0 });
  staff.integrity = 20;
  expect(pick.item(staff, 0)!.cell).toBe(3);
  claim(w, f, staff);
  expect(pick.item(staff, 0)).toBeNull();
  expect(pick.fighter(f, 0)).toEqual({ sheet: 'hero.mountain.sheet.staff-a', cell: 0 });
  const wheel = spawnItem(w, weaponIndex('handwheel'), f.x, f.z);
  wheel.state = ItemState.Flying;
  expect([1, 2, 3]).toContain(pick.item(wheel, 5)!.cell);
});

test('every hero holds the Stage 1 weapons in its own poses (no placeholder prop)', () => {
  // M32a: the historical heroes play Stage 5 only, with the Stage 5 weapons.
  for (const h of HEROES.filter((x) => PICKABLE_HEROES.includes(x.id))) {
    for (const [weapon, sheet] of [
      ['workstaff', 'staff-a'],
      ['handwheel', 'handwheel'],
    ] as const) {
      const w = createWorld(1, { heroes: [h.id] });
      const f = heroOf(w, 0)!;
      claim(w, f, spawnItem(w, weaponIndex(weapon), f.x, f.z));
      expect(pick.heldProp(f)).toBeNull();
      expect(pick.fighter(f, 0)).toEqual({ sheet: `hero.${h.id}.sheet.${sheet}`, cell: 0 });
    }
  }
});

test('an armed founder steps while walking instead of sliding on one cell', () => {
  const w = createWorld(1);
  const f = heroOf(w, 0)!;
  claim(w, f, spawnItem(w, weaponIndex('workstaff'), f.x, f.z));
  f.state = MoveState.Walk;
  // Mountain has a drawn staff walk cycle.
  const cells = new Set([0, 6, 12, 18, 24, 30].map((t) => pick.fighter(f, t)!.cell));
  expect(pick.fighter(f, 0)!.sheet).toBe('hero.mountain.sheet.staff-walk');
  expect(cells.size).toBe(6);
  // River too.
  const rw = createWorld(1, { heroes: ['river', 'mountain'] });
  const r = heroOf(rw, 0)!;
  claim(rw, r, spawnItem(rw, weaponIndex('workstaff'), r.x, r.z));
  r.state = MoveState.Walk;
  expect(pick.fighter(r, 0)!.sheet).toBe('hero.river.sheet.staff-walk');
});

test('M22: a hero walking with a Stage 2 weapon steps through its armed walk sheet', () => {
  for (const hero of ['wind', 'fire', 'mountain', 'river'])
    for (const [weapon, sheet] of [
      ['service-lance', 'lance-walk'],
      ['six-round-sidearm', 'revolver-walk'],
      ['support-gun', 'heavy-walk'],
    ] as const) {
      const w = createWorld(1, { heroes: [hero] });
      const f = heroOf(w, 0)!;
      claim(w, f, spawnItem(w, weaponIndex(weapon), f.x, f.z));
      f.state = MoveState.Walk;
      const cells = new Set([0, 6, 12, 18, 24, 30].map((t) => pick.fighter(f, t)!.cell));
      expect(pick.fighter(f, 0)!.sheet).toBe(`hero.${hero}.sheet.${sheet}`);
      expect(cells.size, `${hero} ${weapon}`).toBe(6);
      // The weapon is in the drawing: no separate prop.
      expect(pick.heldProp(f)).toBeNull();
    }
});

test('M22: Stage 2 enemies flee on a six-pose run; the rider, disarmed Marauder and Scorched Marek walk', () => {
  const enemy = (id: string, state: number) => {
    const w = createWorld(1, { heroes: ['mountain'] });
    const f = heroOf(w, 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === id);
    f.wkit = -1;
    f.item = 0;
    f.state = state as MoveState;
    return f;
  };
  for (const id of [
    'claimhand',
    'glassrunner',
    'reaver',
    'marauder',
    'saboteur',
    'rider',
    'enforcer2',
    'signalman',
  ]) {
    const f = enemy(id, MoveState.Flee);
    const cells = new Set([0, 5, 10, 15, 20, 25].map((t) => pick.fighter(f, t)!.cell));
    expect(pick.fighter(f, 0)!.sheet, id).toBe(`enemy.${id}.sheet.flee`);
    expect(pick.fighter(f, 0)!.drawnLeft, id).toBeFalsy();
    expect(cells.size, id).toBe(6);
  }
  expect(pick.fighter(enemy('rider', MoveState.Walk), 0)!.sheet).toBe('enemy.rider.sheet.walk');
  expect(pick.fighter(enemy('marauder', MoveState.Walk), 0)!.sheet).toBe(
    'enemy.marauder.sheet.disarmed-walk',
  );
  const marek = enemy('marek', MoveState.Walk);
  const boss = { id: marek.id, phase: 2, look: 3, shift: 0, shiftFrames: 1, stagger: 0 };
  expect(pick.fighter(marek, 0, boss as never)!.sheet).toBe('enemy.marek.sheet.scorched-walk');
  for (const id of ['npc.s2-worker.walk', 'npc.s2-researcher.walk'])
    expect(reg.sheet(id)?.sheet.cols, id).toBe(3);
});

test('an enemy walks on its own walk sheet once delivered, else on its idle-walk poses', () => {
  // Guo, 14 Nov: the Stage 2 IDLE-WALK walk poses never swap the legs; EW01-EW08 add walk
  // sheets for the approach. Stage 1 kits keep their idle-walk poses, which do alternate.
  const enemy = (id: string) => {
    const f = heroOf(createWorld(1, { heroes: ['mountain'] }), 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === id);
    f.wkit = -1;
    f.state = MoveState.Walk;
    return f;
  };
  for (const [id, art] of [
    ['claimhand', 'claimhand'],
    ['reaver', 'reaver'],
    ['saboteur', 'saboteur'],
    ['signalman', 'signalman'],
    ['recruit', 'recruit'],
  ] as const) {
    const own = reg.sheet(`enemy.${art}.sheet.walk`) ? 'walk' : 'idle-walk';
    const cells = new Set<number>();
    for (let fr = 0; fr < 60; fr++) {
      const got = pick.fighter(enemy(id), fr)!;
      expect(got.sheet, art).toBe(`enemy.${art}.sheet.${own}`);
      cells.add(got.cell);
    }
    expect(cells.size, art).toBeGreaterThanOrEqual(4);
  }
});

test('weapon sheets are drawn at the same figure size as the idle sheet', () => {
  // The founders' staff sheets were drawn about 12 % smaller than their idle sheets.
  const size = (id: string) => reg.sheet(id)!.sheet.scale ?? 1;
  expect(size('hero.mountain.sheet.staff-a')).toBeGreaterThan(1.1);
  expect(size('hero.mountain.sheet.staff-b')).toBeGreaterThan(1.1);
  expect(size('hero.river.sheet.walk')).toBeLessThan(0.9);
  // Action poses drawn larger than idle are scaled down, so a hero keeps its size when it hits.
  expect(size('hero.river.pose.standing.reed-tap')).toBeLessThan(0.9);
  expect(size('hero.mountain.pose.ground.settling-palm')).toBeLessThan(0.8);
  for (const s of reg.sheets()) {
    // M34a: a vehicle is fitted to the people beside it, not to a figure (lesson AD2).
    if (s.id.startsWith('vehicle.')) continue;
    // M36c: so are the robots (the crawler and carrier are knee-high machines, lesson AD2).
    if (s.id.startsWith('robot.')) continue;
    const k = s.sheet.scale ?? 1;
    // M27: Mountain's S3 Lockgate Press, drawn larger still than its original (0.71), is 0.7.
    expect(k, s.id).toBeGreaterThanOrEqual(0.7);
    expect(k, s.id).toBeLessThan(1.3);
  }
});

test('a fleeing enemy is drawn running the way it moves (Stage 1 and Stage 2 exit sheets)', () => {
  // Stage 1 exit sheets draw the flee run facing left, the M19 sheets facing right: the
  // renderer flips by drawnLeft, so the run faces the fighter's facing either way.
  const flee = (id: string) => {
    const w = createWorld(1, { heroes: ['mountain'] });
    const f = w.bodies.find((b) => b.team === 'enemy') ?? heroOf(w, 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === id);
    f.state = MoveState.Flee;
    return pick.fighter(f, 0);
  };
  // M22: the Pressed Recruit's six-pose flee run (S1W01) replaces its two Stage 1 cells.
  expect(flee('recruit')?.sheet).toBe('enemy.recruit.sheet.flee');
  expect(flee('recruit')?.drawnLeft).toBeFalsy();
  for (const id of ['npc.worker-a.run', 'npc.worker-b.run'])
    expect(reg.sheet(id)?.sheet.cells.filter(Boolean)).toHaveLength(6);
  for (const id of ['claimhand', 'marauder', 'saboteur', 'signalman', 'enforcer2'])
    expect(flee(id)?.drawnLeft, id).toBe(false);
});

test('a rescued worker running home is drawn running left, the way it moves', () => {
  // Workers run home leftward; the running-home cell is already drawn running left.
  expect(workerFlip(WORKER_RUN_CELL, -1)).toBe(false);
  expect(workerFlip(WORKER_RUN_CELL, 1)).toBe(true);
  // Standing poses (drawn facing right) are not mirrored while the worker stands still.
  for (const cell of [0, 1, 2, 3, 4]) expect(workerFlip(cell, 0)).toBe(false);
});

test('2026-11-18: a running hero uses the RUN sheet; guard into depth shows the high guard', () => {
  for (const h of DRAWN) {
    const f = hero(h.id);
    f.state = MoveState.Walk;
    f.dirX = 1;
    f.dirZ = 0;
    const s = pick.fighter(f, 7)!;
    expect(s.sheet, h.id).toBe(`hero.${h.id}.sheet.run`);
    expectDrawable(f, 7);
    f.dirX = 0;
    expect(pick.fighter(f, 7)!.sheet).toBe(`hero.${h.id}.sheet.walk`);
    f.state = MoveState.Guard;
    f.guardX = 0;
    f.guardZ = 1;
    expect(pick.fighter(f, 0)).toEqual({ sheet: `hero.${h.id}.sheet.guard`, cell: 0 });
    f.guardX = f.facing === 1 ? -1 : 1;
    f.guardZ = 0;
    expect(pick.fighter(f, 0)!.cell).toBe(3);
  }
});

test('the Sluice Commander leaps through his Flying Knee instead of holding a crouch', () => {
  // Guo, 18 Nov: the Stage 1 boss looked smaller whenever he jumped. The crouch cell held
  // the whole 34-frame startup and the landing crouch the whole recovery.
  const f = heroOf(createWorld(1, { heroes: ['mountain'] }), 0)!;
  f.team = 'enemy';
  f.hero = ENEMIES.findIndex((e) => e.id === 'commander');
  f.wkit = -1;
  const kit = ENEMIES[f.hero]!;
  f.action = kit.actions.findIndex((a) => a.id === 'flying-knee');
  const a = kit.actions[f.action]!;
  f.state = MoveState.Attack;
  const cells: number[] = [];
  for (let n = 0; n < a.startup + a.active[0]! + a.recovery; n++) {
    f.stateFrame = n;
    const s = pick.fighter(f, n)!;
    expect(s.sheet).toBe('enemy.commander.sheet.attack-b');
    if (cells[cells.length - 1] !== s.cell) cells.push(s.cell);
  }
  expect(cells).toEqual([0, 1, 2, 3, 4, 5]);
});

test('a weapon throw never draws the weapon in hand once it has let go (Guo, 2026-11-22)', () => {
  for (const h of HEROES) {
    for (const weapon of ['service-lance', 'workstaff', 'six-round-sidearm', 'wood-axe']) {
      const w = createWorld(1, { heroes: [h.id, 'river'] });
      const f = heroOf(w, 0)!;
      claim(w, f, spawnItem(w, weaponIndex(weapon), f.x, f.z));
      const kit = kitOf(f)!;
      const i = kit.actions.findIndex((a) => a.category === 'weaponThrow');
      expect(i, `${h.id} ${weapon} throw`).toBeGreaterThanOrEqual(0);
      const a = kit.actions[i]!;
      startAction(f, i);
      for (let n = 0; n < totalFrames(a); n += 1) {
        f.stateFrame = n;
        const s = pick.fighter(f, 0)!;
        // The weapon leaves the hand on the first active frame (sim items.ts).
        if (n >= a.startup) expect(s.sheet, `${h.id} ${a.id} frame ${n}`).toMatch(/\.idle$/);
      }
    }
  }
});

// M29 playtest: the Hard+ Mounted Raider Outrider drew as a brown box with no horse or
// rider, because its generated kit pointed at its base kit's id ('raider') instead of the
// base kit's art ('rider3'). Every enemy kit, variants included, has sheets to draw with.
test('every enemy kit and variant has approved sheets', () => {
  const sheets = new Set(reg.sheets().map((s) => s.id.split('.sheet.')[0]));
  // The M24 Combat Lab test kits draw as placeholders on purpose; they never appear in play.
  const missing = ENEMIES.filter((k) => !k.id.startsWith('m24-'))
    .filter((k) => {
      // M32a: Qiao Lan (a story actor) is drawn with her people sheets.
      if (k.id === 'qiao') return !reg.sheet('npc.s5-qiao.sheet');
      // M34c: Deng Hao (NPC-MR-DENGHAO).
      if (k.id === 'mr-denghao') return !reg.sheet('npc.mr-denghao');
      // M38c: Chen Yue at Ren Qiao's check is drawn with her own hero sheets.
      if (k.id === 'rb-chen') return !reg.sheet('hero.chen-yue.sheet.work');
      // M33a: the Reedwater civilians, witnesses and Council team (npc.rw-* sheets).
      if (k.id.startsWith('rw-'))
        return !reg.sheet(`npc.${k.id}.walk`) && !reg.sheet('npc.rw-council');
      const art = enemyArt(k.id, k.art);
      return !sheets.has(`enemy.${art}`);
    })
    .map((k) => k.id);
  expect(missing).toEqual([]);
});

test('Mara never shows the Recovery Hook once it is gone', () => {
  // Guo, 2026-11-29: in the last phase Mara briefly raised the hook again. The HIT cells
  // 0-2 and DEFENSE 0-3 draw the whole hook; only Recovery Hook Control holding it may.
  const mara = (state: number, item: number, phase: number) => {
    const f = heroOf(createWorld(1, { heroes: ['mountain'] }), 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === 'mara');
    f.wkit = -1;
    f.item = item;
    f.state = state as MoveState;
    f.stun = 10;
    const boss = { id: f.id, phase, look: 0, shift: 0, shiftFrames: 1, stagger: 0 };
    return pick.fighter(f, 0, boss as never)!;
  };
  const hook = (p: { sheet: string; cell: number }) =>
    (p.sheet.endsWith('.hit') && p.cell <= 2) ||
    (p.sheet.endsWith('.defense') && p.cell <= 3) ||
    p.sheet.endsWith('.hook-a') ||
    p.sheet.endsWith('.hook-b');
  const states = [MoveState.Guard, MoveState.Blockstun, MoveState.Hitstun, MoveState.Launched];
  for (const st of states) {
    expect(hook(mara(st, 1, 0)), `armed ${st}`).toBe(true);
    for (const [item, phase] of [
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 2],
      [0, 2],
    ] as const)
      expect(hook(mara(st, item, phase)), `state ${st} item ${item} phase ${phase}`).toBe(false);
  }
});

test('Mara steps on her handle walk once the hook is gone', () => {
  // Guo, 2026-11-29: after the jam her legs never moved (one stance cell while walking).
  for (const phase of [1, 2]) {
    const f = heroOf(createWorld(1, { heroes: ['mountain'] }), 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === 'mara');
    f.wkit = -1;
    f.item = 0;
    f.state = MoveState.Walk;
    const boss = { id: f.id, phase, look: 0, shift: 0, shiftFrames: 1, stagger: 0 };
    const picks = [0, 9, 18, 27, 36, 45].map((t) => pick.fighter(f, t, boss as never)!);
    expect(picks[0]!.sheet, `phase ${phase}`).toBe('enemy.mara.sheet.walk-handle');
    expect(new Set(picks.map((p) => p.cell)).size, `phase ${phase}`).toBeGreaterThan(2);
  }
});

test('M39d playtest: the Suppressor without his automatic surrenders and flees with no gun drawn', () => {
  const enemy = (state: number, armed: boolean) => {
    const w = createWorld(1, { heroes: ['mountain'] });
    const f = heroOf(w, 0)!;
    f.team = 'enemy';
    f.hero = ENEMIES.findIndex((e) => e.id === 'suppressor');
    f.wkit = -1;
    f.item = armed ? 1 : 0;
    f.state = state as MoveState;
    return f;
  };
  expect(pick.fighter(enemy(MoveState.Surrender, false), 0)!.sheet).toBe(
    'enemy.suppressor.sheet.hit-unarmed',
  );
  expect(pick.fighter(enemy(MoveState.Flee, false), 0)!.sheet).toBe(
    'enemy.suppressor.sheet.flee-unarmed',
  );
  expect(pick.fighter(enemy(MoveState.Hitstun, true), 0)!.sheet).toBe('enemy.suppressor.sheet.hit');
});
