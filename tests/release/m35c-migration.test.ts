import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { PROGRESSION } from '@ffp/sim';
import {
  MemoryBackend,
  ProfileStore,
  chronicleAuthenticated,
  missionPackage,
  missionState,
  packageOpen,
  stageOpen,
  storeStatus,
  itemDef,
  unlockedGuests,
  lessonState,
  type Profile,
} from '../../packages/platform/src/index';

/**
 * M35c (review 23 AC-20, review 24 check 9, plan decision 3): profiles exported by earlier
 * portable builds load in the 0.35 save code with every record kept, and Release 2 content
 * opens by its normal gates. The fixtures were written by the 0.30.0 (Release 1) and 0.33.2
 * code itself: bot-played clears without cheats (Reedwater with the safety cheats, so its
 * clear is Cheat-Assisted), settled the way that build's shell settles a run, Store purchases,
 * Academy states, My Combos and an outfit, exported with `ProfileStore.exportBackup` (the
 * Settings > Export path). Generator: `tests/fixtures/release-profile.gen.ts.txt` (README beside it).
 */
const FIXTURES = resolve(__dirname, '../fixtures');

interface Raw {
  gameVersion: string;
  version: number;
  profiles: { data: Record<string, unknown> }[];
}

function raw(name: string): Raw {
  return JSON.parse(readFileSync(join(FIXTURES, name), 'utf8')) as Raw;
}

async function importAll(name: string): Promise<Profile[]> {
  const text = readFileSync(join(FIXTURES, name), 'utf8');
  const store = new ProfileStore(new MemoryBackend(), '0.35.2', () => Date.UTC(2026, 11, 22));
  const preview = await store.previewImport(text);
  expect(preview.ok, preview.error).toBe(true);
  await store.applyImport(text, { mode: 'replace', ids: preview.profiles.map((p) => p.id) });
  return store.loadAll();
}

/** Every record the old build wrote, field by field, kept by the 0.35 profile. */
function keepsEverything(old: Record<string, unknown>, now: Profile) {
  const o = old as unknown as Profile;
  expect(now.id).toBe(o.id);
  expect(now.name).toBe(o.name);
  expect(now.locale).toBe(o.locale);
  expect(now.guest).toBe(false);
  expect(now.missions).toEqual(o.missions);
  expect(now.campaign).toMatchObject(o.campaign);
  expect(now.museum.unlocked).toEqual(o.museum.unlocked);
  expect(now.chronicles).toEqual(o.chronicles);
  expect(now.storyChoices).toEqual(o.storyChoices);
  expect(now.runArchive).toEqual(o.runArchive);
  const pr = now.progress;
  const op = o.progress;
  expect(pr.credits).toBe(op.credits);
  expect(pr.owned).toEqual(op.owned);
  expect(pr.academy).toEqual(op.academy);
  expect(pr.combos).toEqual(op.combos);
  expect(pr.achievements).toEqual(op.achievements);
  expect(pr.claimed).toEqual(op.claimed);
  expect(pr.mastery).toEqual(op.mastery);
  expect(pr.records).toEqual(op.records);
  expect(pr.cheatHighest).toEqual(op.cheatHighest);
  expect(pr.equipped).toEqual(op.equipped);
  expect(pr.badge).toEqual(op.badge);
  expect(pr.ledger).toEqual(op.ledger);
  // Unlock facts and achievement progress (guest unlocks, mission clears, rewards).
  for (const [k, v] of Object.entries(op.progress)) expect(pr.progress[k], k).toEqual(v);
  for (const id of pr.owned) expect(storeStatus(now, itemDef(id)!), id).toBe('owned');
  for (const [id, state] of Object.entries(op.academy))
    expect(lessonState(now, id), id).toBe(state);
}

const route = (id: string) => PROGRESSION.academy.find((r) => r.id === id)!;
const curated = (id: string) => missionPackage(id)!;

describe('M35c a Release 1 (0.30.0) profile in Release 2', () => {
  const file = 'profile-release1.ffpsave';

  test('the fixture is a 0.30.0 export of two profiles, no guest', () => {
    const r = raw(file);
    expect(r.gameVersion).toBe('0.30.0');
    expect(r.profiles).toHaveLength(2);
    expect(r.profiles.every((p) => p.data.guest === false)).toBe(true);
  });

  test('every record, unlock fact, owned item, Academy state and combo is kept', async () => {
    const old = raw(file).profiles.map((p) => p.data);
    const now = await importAll(file);
    expect(now).toHaveLength(2);
    for (const o of old)
      keepsEverything(
        o,
        now.find((p) => p.id === o.id)!,
      );
    const guo = now.find((p) => p.name === 'Guo')!;
    expect(guo.campaign.completed).toEqual(['stage1', 'stage2', 'stage3']);
    expect(guo.missions['curated.storm-over-qinglan']!.clears).toBe(1);
    expect(guo.progress.owned.length).toBeGreaterThan(0);
    expect(guo.progress.combos).toHaveLength(2);
    expect(Object.keys(guo.progress.academy)).toHaveLength(9);
  });

  test('Release 2 content opens by its normal gates', async () => {
    const guo = (await importAll(file)).find((p) => p.name === 'Guo')!;
    const lan = (await importAll(file)).find((p) => p.name === 'Lan')!;
    // Stage 3 cleared: Stage 4 and Reedwater open; Stage 5 and the Medicine Road wait.
    expect(stageOpen(guo, 'stage4')).toBe(true);
    expect(stageOpen(guo, 'stage5')).toBe(false);
    expect(missionState(guo, curated('curated.no-escape-at-reedwater'))).not.toBe('locked');
    expect(missionState(guo, curated('curated.medicine-road'))).toBe('locked');
    expect(unlockedGuests(guo)).toEqual([]);
    expect(packageOpen(guo, route('academy.core'))).toBe(true);
    expect(packageOpen(guo, route('academy.storm'))).toBe(true);
    expect(packageOpen(guo, route('academy.lin-lan'))).toBe(false);
    // Only Stage 1 cleared: Stage 2 opens, Stage 4 and every curated mission wait.
    expect(stageOpen(lan, 'stage2')).toBe(true);
    expect(stageOpen(lan, 'stage4')).toBe(false);
    expect(missionState(lan, curated('curated.storm-over-qinglan'))).toBe('locked');
  });
});

describe('M35c a 0.33.2 profile (Lin Lan unlocked) in Release 2', () => {
  const file = 'profile-0.33.2.ffpsave';

  test('the fixture is a 0.33.2 export with Lin Lan unlocked by a Reedwater clear', () => {
    const r = raw(file);
    expect(r.gameVersion).toBe('0.33.2');
    const guo = r.profiles[0]!.data as unknown as Profile;
    expect(guo.progress.progress['heroes.lin-lan.unlocked']).toHaveLength(1);
    expect(guo.runArchive[0]!.labels).toContain('cheat-assisted');
  });

  test('every record is kept', async () => {
    const old = raw(file).profiles.map((p) => p.data);
    const now = await importAll(file);
    for (const o of old)
      keepsEverything(
        o,
        now.find((p) => p.id === o.id)!,
      );
  });

  test('the Release 2 previews open: Medicine Road, Lin Lan, Remix and her Academy lesson', async () => {
    const guo = (await importAll(file)).find((p) => p.name === 'Guo')!;
    expect(guo.campaign.completed).toEqual(['stage1', 'stage2', 'stage3', 'stage4', 'stage5']);
    expect(chronicleAuthenticated(guo, 'chronicle.bell-before-dawn')).toBe(true);
    expect(missionState(guo, curated('remix.bell-before-dawn'))).not.toBe('locked');
    expect(missionState(guo, curated('curated.medicine-road'))).not.toBe('locked');
    expect(unlockedGuests(guo)).toEqual(['lin-lan']);
    expect(packageOpen(guo, route('academy.lin-lan'))).toBe(true);
    expect(packageOpen(guo, route('academy.medicine-road'))).toBe(true);
    expect(packageOpen(guo, route('academy.stage5'))).toBe(true);
    // A Cheat-Assisted Reedwater clear writes no clear record (unchanged since 0.33).
    expect(guo.missions['curated.no-escape-at-reedwater']).toBeUndefined();
  });
});
