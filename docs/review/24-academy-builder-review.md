# Review 24 · Academy curriculum and Release 2 builder review (review 23 AC-23)

Date: 2026-12-14 (before M35 starts). Decisions: `docs/review/23-academy-release2-production-readiness.md`
(AC-1 to AC-24, accepted unchanged by Guo on 2026-12-14) and the expanded game modes specification §18
(*Production decisions (M35)*). Companions: review 22 (the template for this check), `lessons_learned.md`
(pre-flight checklist and lessons A1 to AC4). Engine state checked: `main` at 0.33.2, rules `m33b`. M35 starts
after M34d (0.34.3), so the code paths named here are re-checked against `main` on the first day of M35a and any
drift is noted in the M35a pull request.

**Result:** M35 needs no new engine system. Every item maps onto the M11 lesson runner, the M21 drill rooms, the
M26 Hub packages, the economy module and the sprite picker, each with a small extension. Ten checks follow. Every
check passes, eight with conditions that M35a (frame), M35b (courses and drills) or M35c (Release 2) must meet.
Two answers needed a builder reading, recorded here and in the plans, neither changing an approved decision: (a)
the curriculum stays stored per package (`academy:` routes in `progression.yaml`) and the course view is built from
each lesson's `course` tag, so no lesson id moves and old profiles need no migration; (b) the Acquisition
Challenges are generated lesson definitions (one per Store technique) rather than hand-written YAML, so a
technique added later gets its challenge without a data edit. No question returns to Guo.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Seven courses on screen without moving a lesson | **Pass with conditions** (M35a, reading a) |
| 3 | New lesson goals read from existing records | **Pass with conditions** (M35a plumbing; M35b per package) |
| 4 | Lesson heroes, hero-fixed lessons and guest Lin | **Pass with conditions** (M35a) |
| 5 | Credits rule and Acquisition Challenges | **Pass with conditions** (M35a rule; M35b challenges, reading b) |
| 6 | The Sparring Partner key and the training yard | **Pass with conditions** (M35a) |
| 7 | Master Liang, the spoiler rule, stills and music | **Pass with conditions** (M35a) |
| 8 | Drill packages on their rooms | **Pass with conditions** (M35b; Medicine Road after M34d) |
| 9 | Release 2 manifest, golden replays and migration | **Pass with conditions** (M35c) |
| 10 | Deferred values stay data | **Pass** |

## 1 · The shared runtime is pinned

| Need | Existing system |
|---|---|
| Four-phase lessons, retry, time limits, goals read every step (spec §8.1) | M11 `packages/sim/src/academy/lesson.ts` (`goalsNow`, `stepGuided`, `stepPhase`), `apps/game/src/academy/runner.ts` |
| Lessons in a test room, corridor, arena or showcase | M21/M28/M31c `drill: { room, corridor, arena, showcase }` (`runner.ts` 256 ff.) |
| Learning states and payout | `advanceLesson` in `packages/platform/src/progress/economy.ts` (states only rise, Certified and Mastered paid once by `claimed` key) |
| Lesson heroes | `practiceHeroes` (`packages/platform/src/progress/campaign.ts`), `heroOffered` |
| Training enemy | `trainer` kit (`packages/data/enemies/trainer.yaml`), drawn by the art key `trainer` (`sprites.ts` 1745) |
| Practice place | `startPractice` in `apps/game/src/game.ts` (the Lab's mill corner: `environment: true`) |
| Academy music | none: `QUIET` in `apps/game/src/media/director.ts` holds `lesson` and `practice` |
| Hub packages, still sequences, loops | M26 `missions.yaml`, M28 still mode, M33c case-page loop |
| Release manifest and portable zip | `tools/release.mjs`, `docs/release-manifest.json`, `tools/portable/` |

## 2 · Seven courses on screen (AC-1)

`AcademyScreen` renders `ACADEMY_ROUTES` (one heading per route). Each `LessonDef` already has `course`. **Reading
a:** keep the routes as the storage and unlock unit (a route = a package: its gate, its tag) and build the screen
from `course`: seven sections in spec order, lessons sorted by package order inside each. **Conditions (M35a):** the
three missing strings `academy.course.conversion`, `.specialization`, `.mastery` in EN/ZH-CN/DE plus seven course
names; the four retagged lessons (`academy.stage2.mounted`, `academy.stage2.revolver`, `academy.stage3.mounted`,
`academy.stage4.road-control`) change only their `course:`; a test that every lesson's course has strings in three
languages and that no lesson id changed (list compared with 0.33.2); keyboard and gamepad paths through the sections
(lesson F4).

## 3 · New lesson goals (AC-4)

`LessonGoal` is a closed union in `packages/sim/src/combat/types.ts` and `GOAL_KEY` in `Academy.tsx` must name every
member (TypeScript enforces it). Each new goal is read in `goalsNow`/`drillCounters` from state the room already
keeps:

| Goal | Read from |
|---|---|
| `depth` | the hero's depth moved since the attempt began (as `walk` reads x) |
| `pickup`, `eat` | an item entering `ItemState.Held` by the hero; a food item consumed by walking over it (lesson T3 pickup log) |
| `aerial`, `low`, `ground` | the action category of the hero's moves in the dummy's route (as `special` is read) |
| `throw` | `GrabEvent.Throw` on the hero this frame |
| `weaponHit` | a held weapon's integrity falling on contact |
| `impact`, `fragment`, `hazardGuard`, `coopRedirect` | the environment log of the frame (`EnvEvent.Impact`, `Fragment`, `HazardGuard`, `Corrected`) |
| `stabilize`, `shelter`, `debrisRedirect` | Storm objective records (unit states, shelter lock, the Hook Pole redirect count) |
| `evacuate`, `restrain`, `hookControl`, `gateInterrupt` | `M33State` (zones Cleared, custody records, Mooring Hook pulls, the gate) |
| `barrierClear`, `caseRecover`, `repairGuard`, `safeDismount` | the M34 Ledger and holds; the bike record's safe dismount |
| `technique` | the lesson's technique action id in the hero's route |

Review 23 named `hazardDodge`; the record is a hazard **guarded** (`EnvEvent.HazardGuard`), so the goal is
`hazardGuard`. **Conditions:** M35a adds the union members, `GOAL_KEY` strings and the reading for the core goals
(`depth`, `pickup`, `eat`, `aerial`, `low`, `ground`, `throw`, `weaponHit`, `technique`); M35b adds the package goals
with their rooms. Where a record is missing, the counter goes into the room's sim record, encoded only when present
(lessons P2, V1: every golden replay keeps its hash). One test per goal: met in its room, never met by idling (lesson
Q1).

## 4 · Lesson heroes (AC-5)

The lesson picker uses `PICKER_ROSTER`; Free Practice uses `practiceHeroes`. **Conditions (M35a):** the lesson picker
uses `practiceHeroes`; hero-fixed lessons ignore it; *Answer the Bell* 1 and 2 are fixed to `young-sheng-guo` and
`liang-zhen` and open with `stageOpen(stage5)` (a lesson-only exception like guest Lin's drill); guest Lin
(`heroOffered(lin, 'academy')` false, Reedwater open) is offered only in `academy.reedwater.*`, and `advanceLesson`
refuses `mastered` for her there. Tests for each rule, with and without the Stage 5 clear and the Lin unlock.

## 5 · Credits and Acquisition Challenges (AC-6, AC-8)

`advanceLesson` pays every lesson. **Condition (M35a):** a route flag `credits: false` (set on `academy.storm`,
`academy.reedwater`, `academy.medicine-road`) skips the payout but still records the state and checks achievements;
the lesson panel shows "No Credits" for those. **Reading b (M35b):** `academy.acquisition` is generated at load from
the Store's `technique` items: one lesson per item, hero fixed to the item's hero, loadout with the technique
equipped for the lesson only, trial `{ goals: [technique], count: 3, frames: 1800 }` (candidate), no mastery goal.
Certified grants `owned` without Credits (a new `grantTechnique` beside `purchase`, recorded in the ledger as
`academy`); an already-owned technique shows the lesson as done. Cheat Practice never calls it (as today).

## 6 · The Sparring Partner and the yard (AC-11, AC-12)

`sprites.ts` maps both kits to the art key `trainer`; `tools/art/import_art.py` fills `trainer` from
`enemies/recruit/`. **Conditions (M35a):** the recruit kit draws `enemy.recruit.*` (the importer writes the recruit
sheets under that key too); the `trainer` kit draws `enemy.sparring.*` from `npcs/NPC-AC-PARTNER-*`, falling back to
the recruit sheets until those are approved; `EXIT_CELLS.sparring` = the recruit's (surrender 0, kneel 2, flee
[3, 4]); a test that Stage 1's recruit still resolves to his own sheets. The yard is a new background
`bg.academy.yard.*` used by `startPractice` and the yard lessons (an `arena`-less lesson); `startPractice` keeps the
mill's environment logic (Stage 1's drill needs it) only for the Stage 1 package and the Combat Lab. Plate floor at
the shared 0.62.

## 7 · Master Liang, stills and music (AC-9, AC-13 to AC-15)

Master Liang is an NPC (`npc.ac-liang.*`), never a fighter: in the yard he stands at a fixed spot (teaching cells
chosen by lesson phase) and walks only between two marks when a lesson starts (lesson T1, his walk sheet). His lines
are localized strings per lesson phase in the lesson panel with his portrait (lesson AC3 lint). **Spoiler rule:** a
`storyRevealed('stage5')` check (first Stage 5 clear) switches his Academy description and opens his Museum record;
a test reads every Academy string before the clear for the words Liang Zhen, Rovan, wagon and injury. Stills: the M28
still mode; *The Yard Opens* once per profile (a profile flag), replayable from the Academy; *Two Paths* once when the
course is first opened. Music: `lesson`, `practice` and `academy` leave `QUIET`; the director maps the Academy menu to
M01, demonstration to the M01 sparse loop and guided, trial and mastery to the M02 layers; the Lab stays quiet.

## 8 · Drill packages (AC-3)

Rooms exist for every package except Medicine Road: Stage 1 (the mill corner), Stage 5 (`lab-m32-*`, e.g.
`lab-m32-two-defenders`, `lab-m32-wagon`, `lab-m32-rovan-*`), Storm (its mission arenas `sq-stabilize`, `sq-clinic`,
`sq-anchor`: `drill.arena` already accepts any arena), Reedwater (`lab-m33-*`). **Conditions (M35b):** each package
is a route with its gate; each drill lesson names its room and goals; every lesson is driven to Certified by a test
bot (the M21 pattern) so a room change that breaks a lesson fails CI; the Medicine Road package uses the M34b/M34c
Lab rooms and is built only once M34d is merged.

## 9 · Release 2 (AC-19 to AC-21)

`docs/release-manifest.json` names Release 1; `goldenReplays` has no Stage 4, Stage 5 or mission journey; no test
loads an old profile from a file. **Conditions (M35c):** the manifest's `release` text and `acceptance` list; five
new golden replays recorded with the existing bots; a fixture profile exported from the 0.30.0 portable build
(checked in under `tests/fixtures/`) loaded by the 0.35 save code with every record kept; `tools/release.mjs` prints
the zip size and largest folders and fails softly (warning) above 125 % of the previous release's recorded size.

## 10 · Deferred values stay data

Goal counts, time limits, payouts, achievement Credits and the size threshold are candidates in YAML or the release
script, tuned in Guo's tests without code changes.
