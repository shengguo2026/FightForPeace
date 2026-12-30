import {
  HEROES,
  MountedSlot,
  MoveState,
  RiderState,
  WEAPONS,
  createWorld,
  heroOf,
  kitOf,
  totalFrames,
} from '@ffp/sim';
import { AssetRegistry } from '../src/assets/registry';
import { SpritePicker } from '../src/assets/sprites';
import { heroMountCell } from '../src/assets/mounted';
import {
  CASSIAN_PHASE_STATES,
  REEDWATER_BEAT_LINES,
  REEDWATER_MUSIC,
  REEDWATER_STINGERS,
  RW_F01,
  RW_PASSAGE_RESTORED,
  RW_TOLL_AT_DAWN,
  reedwaterSoundIds,
  reedwaterStingers,
  type ReedwaterStingView,
} from '../src/media/reedwater';
import {
  MISSION_PACKAGES,
  guestFacts,
  guestsOffered,
  missionHeroes,
  missionPackage,
  operationPool,
  unlockGuest,
} from '../src/progress/missions';
import { MUSEUM, practiceHeroes } from '../src/progress/campaign';
import { createProfile } from '../src/save/schema';
import manifest from '../src/assets/manifest.json';

/**
 * M33c: Lin Lan draws her own sheet and walk for every weapon and every mount she can reach
 * (decision 5, lessons U1 and Z1), her unlock opens the modes of §6.2 and never Story Mode,
 * and the Reedwater score, stingers and RW-F01 loop are wired to delivered files.
 */
const reg = new AssetRegistry();
const pick = new SpritePicker(reg);
const assets = (manifest as { assets: Record<string, unknown> }).assets;

function lin(wkit = -1) {
  const f = heroOf(createWorld(1, { heroes: ['lin-lan'] }), 0)!;
  f.wkit = wkit;
  return f;
}

function sheetOf(f: ReturnType<typeof lin>, frame = 0): string {
  const s = pick.fighter(f, frame);
  expect(s, `state ${f.state}`).not.toBeNull();
  const meta = reg.sheet(s!.sheet)?.sheet;
  expect(meta, s!.sheet).toBeDefined();
  expect(meta!.cells[s!.cell], `${s!.sheet} cell ${s!.cell}`).toBeTruthy();
  return s!.sheet;
}

describe('M33c Lin Lan everywhere (decision 5: the coverage check)', () => {
  // Provisions are carried in hand over the plain poses by every hero (FOOD_GRIP, by design);
  // every other pickup is drawn on a sheet of Lin's own.
  // M36b (Guo 2026-12-23): the flat cart door and polymer panel are carried as their own
  // pictures by every hero (a staff pose made the door look like a staff).
  const FLAT = new Set(['cart-door', 'polymer-panel']);
  // M38c: the seed crate is drawn over the case of her CARGO poses (PROP-RB-CRATES).
  const OVER_CARGO = new Set(['seed-crate']);
  const HELD = WEAPONS.map((w, i) => ({ w, i })).filter(
    ({ w }) => w.class !== 'provision' && !FLAT.has(w.id),
  );

  const THROWN_IN_HAND = new Set(['breaching-grenade', 'm24-concussion']);

  test('every weapon id in packages/data/weapons has Lin’s own stance and walk, no picture over her idle', () => {
    pick.setOutfit('base');
    expect(HELD.length).toBeGreaterThan(30);
    for (const { w, i } of HELD) {
      const f = lin(i);
      // M39e playtest (Guo 2026-12-28): a hand grenade is held in the fist on the plain poses,
      // never in the handwheel carry (it turned into a wheel in hand).
      if (THROWN_IN_HAND.has(w.id)) {
        f.state = MoveState.Idle;
        expect(sheetOf(f), `${w.id} idle`).toBe('hero.lin-lan.sheet.idle');
        expect(pick.heldProp(f)?.cell, `${w.id} in her fist`).toBe(4);
        continue;
      }
      f.state = MoveState.Idle;
      const idle = sheetOf(f);
      expect(idle, `${w.id} idle`).toMatch(/^hero\.lin-lan\.sheet\./);
      expect(idle, `${w.id} idle`).not.toBe('hero.lin-lan.sheet.idle');
      if (!OVER_CARGO.has(w.id)) expect(pick.heldProp(f), `${w.id} drawn over her pose`).toBeNull();
      f.state = MoveState.Walk;
      const walk = sheetOf(f);
      expect(walk, `${w.id} walk`).toMatch(/^hero\.lin-lan\.sheet\.[a-z-]+-walk$/);
      expect(walk, `${w.id} walk`).not.toBe('hero.lin-lan.sheet.walk');
      if (!OVER_CARGO.has(w.id))
        expect(pick.heldProp(f), `${w.id} carried over her walk`).toBeNull();
    }
  });

  test('every action of every weapon is drawn from Lin’s sheets in every phase', () => {
    pick.setOutfit('base');
    for (const { w, i } of HELD) {
      const f = lin(i);
      const kit = kitOf(f)!;
      kit.actions.forEach((a, k) => {
        if (!w.actions.some((x) => x.id === a.id)) return;
        f.state = MoveState.Attack;
        f.action = k;
        for (const t of [0, Math.floor(totalFrames(a) / 2), totalFrames(a) - 1]) {
          f.stateFrame = t;
          expect(sheetOf(f), `${w.id} ${a.id} @${t}`).toMatch(/^hero\.lin-lan\./);
        }
      });
    }
  });

  test('both mounts: every slot and rider state resolves to a sheet of Lin’s own', () => {
    const ride = {
      state: RiderState.Ride,
      critical: false,
      slot: -1,
      actionAge: 0,
      actionLength: 30,
      steer: 0,
      braking: false,
      frame: 0,
      gallop: true,
      stateAge: 0,
    };
    const views = [
      ride,
      { ...ride, steer: 40 },
      { ...ride, steer: -40 },
      { ...ride, braking: true },
      { ...ride, critical: true },
      { ...ride, state: RiderState.Crash },
      { ...ride, state: RiderState.Downed },
      ...Object.values(MountedSlot).flatMap((slot) =>
        [0, 10, 20, 29].map((age) => ({
          ...ride,
          state: RiderState.Action,
          slot,
          actionAge: age,
        })),
      ),
    ];
    for (const horse of [false, true])
      for (const v of views) {
        const p = heroMountCell('lin-lan', v, horse)!;
        expect(p.sheet).toMatch(horse ? /\.horse-/ : /\.mount-/);
        const meta = reg.sheet(p.sheet)?.sheet;
        expect(meta, p.sheet).toBeDefined();
        expect(meta!.cells[p.cell], `${p.sheet} ${p.cell}`).toBeTruthy();
      }
  });

  test('every new key exists (Batch B11, the bucket, horse and motorbike)', () => {
    const keys = [
      ...[
        'staff-a',
        'staff-b',
        'hike',
        'handwheel',
        'lance-a',
        'revolver',
        'heavy',
        'axe',
        'hammer',
        'hookpole',
        'cudgel',
        'utilhook',
        'tireiron',
        'saber',
        'vstaff',
        'waxe',
        'whook',
        'bucket',
      ].flatMap((k) => [
        k,
        k === 'staff-a' || k === 'staff-b' ? 'staff-walk' : `${k === 'lance-a' ? 'lance' : k}-walk`,
      ]),
      'hook-rescue',
      'rescue',
      ...['ride', 'gallop', 'attack', 'defense', 'special', 'ultimate', 'stability'].map(
        (k) => `horse-${k}`,
      ),
      ...['ride', 'attack', 'defense', 'special', 'ultimate', 'stability'].map((k) => `mount-${k}`),
    ];
    for (const k of keys) expect(assets[`hero.lin-lan.sheet.${k}`], k).toBeDefined();
  });
});

describe('M33c the unlock opens the modes (§6.2)', () => {
  const fresh = () => createProfile('Guo', 'en');
  const unlocked = () => {
    const p = fresh();
    unlockGuest(p, 'lin-lan', 1);
    return p;
  };

  test('Free Practice offers Lin only after her unlock', () => {
    const base = ['mountain', 'river', 'wind', 'fire'];
    expect(practiceHeroes(fresh(), base, guestFacts(fresh()))).not.toContain('lin-lan');
    const p = unlocked();
    expect(practiceHeroes(p, base, guestFacts(p))).toContain('lin-lan');
  });

  test('every Curated Mission and Remix offers her once unlocked; a Chronicle never', () => {
    const p = unlocked();
    for (const m of MISSION_PACKAGES) {
      const offered = missionHeroes(m, 1, guestFacts(p)).eligible.includes('lin-lan');
      if (m.family === 'chronicle') expect(offered, m.id).toBe(false);
      else if (m.heroes.rule !== 'fixed' || m.heroes.soloPick)
        expect(offered || m.heroes.rule === 'fixed', m.id).toBe(true);
    }
    const storm = missionPackage('curated.storm-over-qinglan')!;
    const remix = missionPackage('remix.bell-before-dawn')!;
    expect(missionHeroes(storm, 1, guestFacts(fresh())).eligible).not.toContain('lin-lan');
    expect(missionHeroes(storm, 1, guestFacts(p)).eligible).toContain('lin-lan');
    expect(missionHeroes(remix, 1, guestFacts(p)).eligible).toContain('lin-lan');
  });

  test('Reedwater offers her as a guest before the unlock', () => {
    const rw = missionPackage('curated.no-escape-at-reedwater')!;
    expect(missionHeroes(rw, 1, guestFacts(fresh())).eligible).toContain('lin-lan');
    expect(guestsOffered(rw, guestFacts(fresh()))).toEqual(['lin-lan']);
  });

  test('without the package installed the unlock offers nothing (UnlockedAssetsNotInstalled)', () => {
    const p = unlocked();
    const facts = { ...guestFacts(p), installed: [] };
    const storm = missionPackage('curated.storm-over-qinglan')!;
    expect(missionHeroes(storm, 1, facts).eligible).not.toContain('lin-lan');
    expect(practiceHeroes(p, ['mountain'], facts)).not.toContain('lin-lan');
  });

  test('the Random Operations pool offers her before and after the unlock (M41a follow-up)', () => {
    expect(operationPool(fresh()).heroes).toContain('lin-lan');
    expect(operationPool(unlocked()).heroes).toContain('lin-lan');
  });

  test('either local profile’s unlock counts for a local co-op pool', () => {
    expect(guestFacts(fresh(), unlocked()).unlocked).toEqual(['lin-lan']);
    expect(HEROES.find((h) => h.id === 'lin-lan')!.access).toBe('guest');
  });
});

describe('M33c media: score, stingers and RW-F01', () => {
  test('every score section, stinger and the loop are delivered files', () => {
    for (const id of reedwaterSoundIds()) expect(assets[id], id).toBeDefined();
    expect(assets[RW_F01.clip]).toBeDefined();
    expect(assets[RW_F01.still]).toBeDefined();
    expect(
      (assets[RW_F01.clip] as { video: { audio: boolean } }).video.audio,
      'RW-F01 keeps its water sound',
    ).toBe(true);
  });

  test('the cinematics and Cassian’s phases play Reedwater’s own cues', () => {
    expect(RW_TOLL_AT_DAWN.music?.cue).toBe('mus.reedwater.before-the-bell');
    expect(RW_PASSAGE_RESTORED.music?.cue).toBe('mus.reedwater.passage-restored');
    const cassian = REEDWATER_MUSIC.find((c) => c.id === 'mus.reedwater.tollmasters-last-run')!;
    for (const s of CASSIAN_PHASE_STATES) expect(cassian.states[s]).toBeDefined();
    // §23: the custody section is 20-40 s.
    const ms = (assets['mus.reedwater.tollmasters-last-run.custody'] as { audio: { ms: number } })
      .audio.ms;
    expect(ms).toBeGreaterThanOrEqual(20000);
    expect(ms).toBeLessThanOrEqual(40000);
    // Links 1 and 2 play part 1, links 3 and 4 part 2.
    expect(REEDWATER_BEAT_LINES['relay-control']).toBe(false);
    expect(REEDWATER_BEAT_LINES['crane-yard-entry']).toBe(true);
  });

  test('the Museum lists the four Reedwater cues', () => {
    const music = MUSEUM.filter((m) => m.id.startsWith('music.reedwater.'));
    expect(music.map((m) => m.asset.split(':')[0])).toEqual(REEDWATER_MUSIC.map((c) => c.id));
  });

  test('stingers fire once on each transition, and never across worlds', () => {
    const v = (o: Partial<ReedwaterStingView> = {}): ReedwaterStingView => ({
      ledger: [0, 0, 0],
      zones: [{ state: 0 }],
      custody: [{ id: 5, key: true, state: 4 }],
      gate: 0,
      ...o,
    });
    expect(reedwaterStingers(null, v({ ledger: [1, 0, 0] }))).toEqual([]);
    expect(reedwaterStingers(v(), v({ ledger: [1, 2, 0] }))).toEqual(['disabled', 'used']);
    expect(reedwaterStingers(v({ ledger: [2, 0, 0] }), v({ ledger: [3, 0, 0] }))).toEqual([]);
    expect(reedwaterStingers(v(), v({ zones: [{ state: 2 }] }))).toEqual(['cleared']);
    expect(reedwaterStingers(v(), v({ custody: [{ id: 5, key: true, state: 5 }] }))).toEqual([
      'custody',
    ]);
    expect(
      reedwaterStingers(
        v({ custody: [{ id: 5, key: true, state: 5 }] }),
        v({ custody: [{ id: 5, key: true, state: 6 }] }),
      ),
    ).toEqual([]);
    expect(reedwaterStingers(v(), v({ custody: [{ id: 6, key: false, state: 8 }] }))).toEqual([]);
    expect(reedwaterStingers(v({ gate: 1 }), v({ gate: 2 }))).toEqual(['gate']);
    expect(Object.keys(REEDWATER_STINGERS).sort()).toEqual(
      ['cleared', 'custody', 'disabled', 'gate', 'used'].sort(),
    );
  });
});
