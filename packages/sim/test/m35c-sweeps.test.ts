import { describe, expect, test } from 'vitest';
import { nonCombatant } from '../src/combat/damage';
import { DIFFICULTIES } from '../src/enemies/data';
import { STAGES, beatOf } from '../src/stage/run';
import { RunPhase, type FrameInput, type World } from '../src/world/types';
import { createWorld, step } from '../src/world/world';
import { medicineBotInput } from './medicineBot';
import { reedwaterBotInput } from './reedwaterBot';
import { stage3BotInput } from './stage3Bot';

/**
 * M35c Release 2 sweeps (plan decision 4, pre-flight item 19) over the content Release 1 did
 * not have: Stage 4, Stage 5, *No Escape at Reedwater* and *The Medicine Road*.
 *
 * 1. **Progression with the stall detector**: from every beat, at every difficulty, solo and
 *    in co-op, the stage's bot reaches the next beat (the last beat: the results). The heroes
 *    are kept alive, so this tests the route (rides, arenas, custody, zones, the convoy,
 *    holds, checkpoints, the capture), not the bot's fighting. A run fails when nothing
 *    advances for 60 seconds outside a fight. The whole-stage runs are m31b, m32b, m33b and
 *    m34d; each beat to the next beat covers every hand-over between them at every difficulty.
 * 2. **Balance harness** (as M23 and M29): every beat from its own start with full Health, four
 *    bot habits, solo and a pair, every difficulty, no cheats. A beat counts as cleared when the
 *    bot reaches the next beat without going down. The bot is a deterministic stand-in, so the
 *    harness checks the shape (more Health is lost as the difficulty rises), not values; the
 *    table is the snapshot in docs/review/41-release2-acceptance.md.
 */
type Bot = (w: World, slot: number, style: Style) => FrameInput;
interface Style {
  guardEvery?: number;
  attackEvery?: number;
  branches?: boolean;
  card?: number;
}
interface Content {
  stage: string;
  solo: string[];
  pair: string[];
  bot: Bot;
}
const CONTENT: Content[] = [
  { stage: 'stage4', solo: ['fire'], pair: ['mountain', 'river'], bot: stage3BotInput },
  {
    stage: 'stage5',
    solo: ['young-sheng-guo'],
    pair: ['young-sheng-guo', 'liang-zhen'],
    bot: stage3BotInput,
  },
  {
    stage: 'reedwater',
    solo: ['lin-lan'],
    pair: ['wind', 'lin-lan'],
    bot: (w, s, style) => reedwaterBotInput(w, s, { ...style, card: s }),
  },
  { stage: 'medicineroad', solo: ['river'], pair: ['fire', 'lin-lan'], bot: medicineBotInput },
];
const DIFFS = DIFFICULTIES.map((d) => d.id);
const STALL = 60 * 60;
const CAP = 60 * 60 * 15;

function signature(w: World): string {
  const r = w.run!;
  const enemies = w.bodies.filter((b) => b.team === 'enemy' && !b.ko).length;
  const others = w.bodies.filter((b) => b.team !== 'hero' && b.team !== 'enemy');
  // Allies, civilians and the truck moving (escorts, evacuations, the convoy) are progress.
  const moved = others.reduce((n, b) => n + Math.trunc(b.x / (256 * 64)), 0);
  // Items picked up or set down (cases carried back to the rack), and cases racked.
  const items = w.items.map((it) => it.state).join('');
  const racked = w.m34 ? w.m34.cases.filter((c) => c.racked).length : 0;
  return [r.beat, r.phase, enemies, moved, items, racked].join('/');
}

/** From `beat`, kept alive: the next beat (or the results) within the cap, without a stall. */
function progress(c: Content, difficulty: string, heroes: string[], beat: number): string | null {
  const w = createWorld(7, { stage: c.stage, difficulty, heroes, beat });
  const last = STAGES.find((s) => s.id === c.stage)!.beats.length - 1;
  let sig = signature(w);
  let lastChange = 0;
  let farthest = -Infinity;
  for (let i = 0; i < CAP; i += 1) {
    if (w.run!.phase === RunPhase.Complete) return null;
    if (beat < last && w.run!.beat > beat) return null;
    for (const b of w.bodies) if (b.team === 'hero' && !b.ko) b.health = b.maxHealth;
    step(
      w,
      heroes.map((_, s) => c.bot(w, s, { branches: true })),
    );
    const now = signature(w);
    const x = Math.max(...w.bodies.filter((b) => b.team === 'hero').map((b) => b.x));
    if (now !== sig || x > farthest + 256 * 40) {
      sig = now;
      farthest = Math.max(farthest, x);
      lastChange = i;
    }
    const fighting = w.bodies.some((e) => e.team === 'enemy' && !e.ko && !nonCombatant(e));
    if (fighting) lastChange = i;
    if (!fighting && i - lastChange > STALL) return `stall at ${beatOf(w)?.id}: ${now}`;
  }
  return `cap at ${beatOf(w)?.id}: ${signature(w)}`;
}

describe('M35c progression: every Release 2 beat reaches the next, at every difficulty', () => {
  for (const c of CONTENT) {
    const beats = STAGES.find((s) => s.id === c.stage)!.beats;
    for (const d of DIFFS)
      for (const heroes of [c.solo, c.pair])
        test(`${c.stage} ${d} ${heroes.join(' + ')}`, () => {
          const stalls = beats
            .map((b, i) => [b.id, progress(c, d, heroes, i)] as const)
            .filter(([, s]) => s !== null)
            .map(([id, s]) => `${id}: ${s}`);
          expect(stalls).toEqual([]);
        }, 900_000);
  }
});

// --- Balance harness -----------------------------------------------------------------------

const STYLES: Style[] = [
  { guardEvery: 1, attackEvery: 9 },
  { guardEvery: 2, attackEvery: 7 },
  { guardEvery: 3, attackEvery: 11 },
  { guardEvery: 3, attackEvery: 9, branches: true },
];

interface Row {
  cleared: number[];
  health: number[];
}

function measure(c: Content, difficulty: string, heroes: string[]): Row {
  const beats = STAGES.find((s) => s.id === c.stage)!.beats;
  const cleared = beats.map(() => 0);
  const health = beats.map(() => 0);
  for (const style of STYLES)
    beats.forEach((_, beat) => {
      const w = createWorld(7, { stage: c.stage, difficulty, heroes, beat });
      const run = w.run!;
      for (
        let i = 0;
        i < 60 * 60 * 8 &&
        w.run!.phase !== RunPhase.Complete &&
        w.run!.phase !== RunPhase.Defeat &&
        w.run!.beat === beat &&
        run.stats.downs === 0;
        i += 1
      )
        step(
          w,
          heroes.map((_, s) => c.bot(w, s, style)),
        );
      if (w.run!.phase === RunPhase.Complete || w.run!.beat !== beat) cleared[beat]! += 1;
      const hs = w.bodies.filter((b) => b.team === 'hero');
      health[beat]! += Math.round(
        hs.reduce((n, b) => n + (b.ko ? 0 : b.health), 0) / Math.max(1, hs.length),
      );
    });
  return { cleared, health: health.map((h) => Math.round(h / STYLES.length)) };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const TABLES = new Map<string, Row[]>();
/** The five difficulty rows of a line-up (measured once, shared by the tests below). */
function table(c: Content, heroes: string[]): Row[] {
  const key = `${c.stage} ${heroes.join(' + ')}`;
  let rows = TABLES.get(key);
  if (!rows) TABLES.set(key, (rows = DIFFS.map((d) => measure(c, d, heroes))));
  return rows;
}

describe('M35c balance shape of the Release 2 content (four bot habits per beat)', () => {
  for (const c of CONTENT)
    for (const heroes of [c.solo, c.pair]) {
      const name = `${c.stage} ${heroes.join(' + ')}`;
      test(
        name,
        () => {
          const rows = table(c, heroes);
          const beats = STAGES.find((s) => s.id === c.stage)!.beats.map((b) => b.id);
          const lines = [`| ${name} | ${beats.join(' | ')} |`];
          DIFFS.forEach((d, i) =>
            lines.push(
              `| ${d} | ${rows[i]!.cleared.map((n, b) => `${n}/4 · ${rows[i]!.health[b]}`).join(' | ')} |`,
            ),
          );
          expect(lines.join('\n')).toMatchSnapshot();
          // The two Curated Missions (tuned with this harness in M33b and M34d): Ultimate costs
          // more Health than Easy for every line-up. Stage 4 and Stage 5 measure flat for this
          // bot (review 41, finding R2-3): Guo's manual runs judge them.
          if (c.stage === 'reedwater' || c.stage === 'medicineroad')
            expect(sum(rows[4]!.health), `${name}: ultimate vs easy`).toBeLessThan(
              sum(rows[0]!.health),
            );
          // Easy is never a wall: every beat is cleared by at least one habit. Solo Reedwater is
          // the exception the M33b runs name: this bot does not beat the Toll Enforcers' crate
          // shields from the front (lesson AB1), so it is measured but not held to it.
          if (!(c.stage === 'reedwater' && heroes.length === 1))
            rows[0]!.cleared.forEach((n, i) =>
              expect(n, `${name} easy ${beats[i]}`).toBeGreaterThan(0),
            );
        },
        1_800_000,
      );
    }

  test('over all Release 2 content, each step from Easy to Hard costs Health, and Ultimate more than Easy', () => {
    const total = DIFFS.map((_, d) =>
      sum(CONTENT.flatMap((c) => [c.solo, c.pair].map((h) => sum(table(c, h)[d]!.health)))),
    );
    expect(total[1]).toBeLessThan(total[0]!);
    expect(total[2]).toBeLessThan(total[1]!);
    expect(total[4]).toBeLessThan(total[0]!);
  }, 3_600_000);
});
