import {
  Cheat,
  DIFFICULTIES,
  type FrameInput,
  PROGRESSION,
  RunPhase,
  type StageResults,
  type World,
  createWorld,
  stageResults,
  step,
} from '@ffp/sim';
import { describe, expect, test } from 'vitest';
import {
  type Profile,
  type RunCanon,
  type RunMode,
  archiveRun,
  authenticateStoryChronicle,
  chronicleAuthenticated,
  completeMissionStage,
  completeStage,
  contentIdOf,
  createProfile,
  grantRankRewards,
  missionOfStage,
  missionPackage,
  missionState,
  noteStageStart,
  packageOpen,
  recordClear,
  settleRun,
  stageOpen,
  unlockedGuests,
} from '../../packages/platform/src/index';
import { medicineBotInput } from '../../packages/sim/test/medicineBot';
import { reedwaterBotInput } from '../../packages/sim/test/reedwaterBot';
import { stage3BotInput } from '../../packages/sim/test/stage3Bot';
import { stageBotInput } from '../../packages/sim/test/stageBot';

/**
 * M35c complete path (plan decision 4): a new profile reaches every Release 2 clear in the
 * order the gates open them, each content played whole by its bot and settled the way the
 * shell settles a finished run (apps/game/src/shell/shell.ts: archive, completion, rank
 * rewards, Chronicle authentication, clear record, payout). Before each content, its gate is
 * checked closed and then open. The stage bots fight for themselves; the two newest Curated
 * Missions take the safety cheats as their M33b and M34d sweeps do (their clears are
 * Cheat-Assisted: story progress and Lin Lan's unlock fact are kept, no clear record). A run
 * that stalls is caught by the cap.
 */
const ORDER = DIFFICULTIES.map((d) => d.id);
const SAFE = Cheat.SAFEHEART | Cheat.SOFTERBLOWS;
type Bot = (w: World, slot: number) => FrameInput;
interface Step {
  stage: string;
  heroes: string[];
  bot: Bot;
  cheats?: boolean;
  /** Open before this content is cleared (and not before the previous one). */
  gate: (p: Profile) => boolean;
}
const curated = (id: string) => (p: Profile) => missionState(p, missionPackage(id)!) === 'open';
const PATH: Step[] = [
  { stage: 'stage1', heroes: ['mountain'], bot: (w, s) => stageBotInput(w, s), gate: (p) => stageOpen(p, 'stage1') },
  { stage: 'stage2', heroes: ['mountain'], bot: (w, s) => stageBotInput(w, s), gate: (p) => stageOpen(p, 'stage2') },
  { stage: 'stage3', heroes: ['mountain'], bot: (w, s) => stage3BotInput(w, s, { branches: true }), gate: (p) => stageOpen(p, 'stage3') },
  { stage: 'storm', heroes: ['wind'], bot: (w, s) => stage3BotInput(w, s, { branches: true }), gate: curated('curated.storm-over-qinglan') },
  { stage: 'stage4', heroes: ['mountain'], bot: (w, s) => stage3BotInput(w, s, { branches: true }), gate: (p) => stageOpen(p, 'stage4') },
  { stage: 'stage5', heroes: ['young-sheng-guo'], bot: (w, s) => stage3BotInput(w, s, { branches: true }), gate: (p) => stageOpen(p, 'stage5') },
  { stage: 'reedwater', heroes: ['fire'], bot: (w, s) => reedwaterBotInput(w, s, { branches: true, card: s }), cheats: true, gate: curated('curated.no-escape-at-reedwater') },
  { stage: 'medicineroad', heroes: ['lin-lan'], bot: (w, s) => medicineBotInput(w, s, { branches: true }), cheats: true, gate: curated('curated.medicine-road') },
];

function play(s: Step): StageResults | null {
  const w = createWorld(7, {
    stage: s.stage,
    difficulty: 'easy',
    heroes: s.heroes,
    ...(s.cheats ? { cheats: { hero: s.heroes.map(() => SAFE), session: 0 } } : {}),
  });
  for (let i = 0; i < 60 * 60 * 120 && w.run!.phase !== RunPhase.Complete; i += 1)
    step(
      w,
      s.heroes.map((_, slot) => s.bot(w, slot)),
    );
  return w.run!.phase === RunPhase.Complete ? stageResults(w)! : null;
}

let clock = Date.UTC(2026, 11, 22, 9);

/** As the shell's `finishStage` path: archive, completion, rewards, record, payout. */
function settle(p: Profile, stage: string, r: StageResults, heroes: string[]): void {
  const now = (clock += 3_600_000);
  const pkg = missionOfStage(stage);
  archiveRun(
    p,
    {
      contentId: contentIdOf(stage),
      packageVersion: pkg?.version ?? 1,
      mode: (pkg ? pkg.family : 'story') as RunMode,
      canon: (pkg ? pkg.canon : 'canonical') as RunCanon,
      outcome: 'cleared',
      grade: r.overall,
      points: r.points,
      difficulty: ORDER[r.difficulty] ?? 'medium',
      heroes,
      players: heroes.length,
      timeFrames: r.stats.frames,
      labels: r.cheatAssisted ? ['cheat-assisted'] : [],
      gameVersion: '0.35.2',
    },
    now,
  );
  if (pkg) completeMissionStage(p, pkg, r, now);
  else {
    completeStage(p, stage, r, now);
    grantRankRewards(p, contentIdOf(stage), r);
    authenticateStoryChronicle(p, stage, now);
  }
  if (!r.cheatAssisted)
    recordClear(
      p,
      pkg?.id ?? contentIdOf(stage),
      { grade: r.overall, timeFrames: r.stats.frames, difficulty: ORDER[r.difficulty]!, heroes },
      ORDER,
      now,
    );
  settleRun(
    p,
    {
      contentId: contentIdOf(stage),
      results: r,
      mode: heroes.length > 1 ? 'coop' : 'solo',
      heroes,
      hero: heroes[0]!,
      loadout: [],
      gameVersion: '0.35.2',
    },
    now,
  );
}

describe('M35c complete path: a new profile to every Release 2 clear', () => {
  test('Stages 1-5, Storm, Reedwater and the Medicine Road, each opened by its gate', () => {
    const p = createProfile('Path', 'en', clock);
    // The content whose clear opens each step's gate (Reedwater and Storm open with Stage 3).
    const OPENED_BY: Record<string, string | null> = {
      stage1: null,
      stage2: 'stage1',
      stage3: 'stage2',
      storm: 'stage3',
      stage4: 'stage3',
      stage5: 'stage4',
      reedwater: 'stage3',
      medicineroad: 'stage5',
    };
    PATH.forEach((s) => {
      // Every gate this clear opens is closed before it.
      for (const x of PATH.filter((x) => OPENED_BY[x.stage] === s.stage))
        expect(x.gate(p), `${x.stage} before ${s.stage}`).toBe(false);
      expect(s.gate(p), `${s.stage} is open`).toBe(true);
      noteStageStart(p, s.stage, clock);
      const r = play(s);
      expect(r, `${s.stage}: the bot finished it`).not.toBeNull();
      expect(r!.cheatAssisted).toBe(!!s.cheats);
      settle(p, s.stage, r!, s.heroes);
      for (const x of PATH.filter((x) => OPENED_BY[x.stage] === s.stage))
        expect(x.gate(p), `${x.stage} after ${s.stage}`).toBe(true);
    });
    expect(p.campaign.completed).toEqual(['stage1', 'stage2', 'stage3', 'stage4', 'stage5']);
    for (const id of [
      'curated.storm-over-qinglan',
      'curated.no-escape-at-reedwater',
      'curated.medicine-road',
    ])
      expect(p.progress.progress[`clears:${id}`], id).toEqual(['1']);
    expect(chronicleAuthenticated(p, 'chronicle.bell-before-dawn')).toBe(true);
    expect(missionState(p, missionPackage('remix.bell-before-dawn')!)).toBe('open');
    expect(unlockedGuests(p)).toEqual(['lin-lan']);
    // Every Release 2 Academy package is open at the end of the path (M36e: Stage 6's
    // post-clear package needs the Stage 6 clear, beyond Release 2; M37d: The Vanishing
    // Survey's two packages open after Stage 6 and after the survey's clear; M38d: Kael's
    // Chosen Road after The Road Between's clear; M39e: Stage 7's two packages open with
    // Stage 7, after Stage 6, and after its clear).
    const later = [
      'academy.stage7',
      'academy.stage7-after',
      'academy.stage6-after',
      'academy.vanishing-survey',
      'academy.vanishing-survey-after',
      'academy.road-between-after',
      'academy.stage8',
      'academy.stage8-after',
    ];
    for (const route of PROGRESSION.academy)
      if (route.id.startsWith('academy.') && !later.includes(route.id))
        expect(packageOpen(p, route), route.id).toBe(true);
  }, 1_800_000);
});
