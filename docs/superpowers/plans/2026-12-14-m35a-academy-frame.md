# M35a · Academy frame: seven courses, the yard, Master Liang, loop and music (0.35.0)

Roadmap row M35a (expanded game modes spec §18.5: M35 is built as M35a Academy frame, M35b courses and drills,
M35c Release 2). Decisions: expanded game modes specification §18 (review 23, AC-1 to AC-24, accepted
2026-12-14). Builder review: `docs/review/24-academy-builder-review.md` (its M35a conditions are listed under
*Review 24 conditions*). Media: Pictures `main`, `FightForPeace/codex_prompts_academy.md` (#001–#026),
`flow_prompts_academy.md` (AC-F01), `music_prompts_academy.md` (M01, M02), with the approvals in
`FightForPeace/APPROVED_VARIANTS.md` (*Academy*). Rules version `m35a`, version 0.35.0. Starts after M34d is
merged. Every golden replay keeps its hash (lessons G1, P2, V1).

## Why this part comes first

M35b's 42 lessons all appear on the course screen, use the new goal plumbing, the lesson hero rule and the Credits
rule, and most run in the yard against the Sparring Partner. M35a builds that frame once, with the core goals, so
M35b is lesson data plus rooms. The art comes from Part A and Batches B1–B5 of the Academy prompts; whatever is not
approved when M35a starts shows as a labelled placeholder (the code never waits) and is imported in M35b.

## Decisions (builder calls, recorded here)

1. **Courses on screen (AC-1, review 24 reading a).** `AcademyScreen` shows seven course sections in spec order,
   built from each lesson's `course`; inside a section, lessons follow package order and carry a small package tag
   (`First Steps`, `Stage 2`, …). Routes stay the storage and unlock unit. The four mount and weapon lessons change
   their tag to `resources`. A course with no open lesson shows one line on what opens it. The detail panel shows
   the course description, the lesson's hero rule, its package and "No Credits" where it applies.
2. **Strings.** `apps/game/src/text/strings.m35.ts` (EN, ZH-CN, DE): the seven course names and descriptions (review
   23 §4), package tags, Master Liang's lines, the Sparring Partner, the yard, the two still sequences' subtitles,
   the achievements, the "No Credits" and hero-rule notes. `academy.title` in Chinese becomes 武馆 (AC-18). All
   captions go through the prompt-text lint (lesson AC3).
3. **Lesson heroes (AC-5).** The lesson picker uses `practiceHeroes`. A lesson definition may name `hero` (fixed) or
   `heroes: [..]` (a fixed short list); `guestOnly: true` on a route offers a guest hero there before the unlock.
   `advanceLesson` refuses `mastered` for a guest before the unlock fact (review 24 check 4).
4. **Credits (AC-6).** A route flag `credits: false` skips the Certified and Mastered payout but records the state
   and checks achievements (review 24 check 5).
5. **Core goals (AC-4).** `LessonGoal` gains `depth`, `pickup`, `eat`, `aerial`, `low`, `ground`, `throw`,
   `weaponHit`, `technique`, read as in review 24 check 3; the package goals come in M35b. Each new goal is met in a
   test and never by idling (lesson Q1).
6. **The Sparring Partner (AC-12).** Art key `enemy.sparring.*` for the `trainer` kit from
   `npcs/NPC-AC-PARTNER-{IDLE-WALK,ATTACK,REACT,EXIT,FLEE}`; the recruit kit draws `enemy.recruit.*` (the importer
   writes his sheets under both keys until `trainer` is removed); fallback to the recruit sheets while the partner's
   are missing; `EXIT_CELLS.sparring` = surrender 0, kneel 2, flee [3, 4]. Name strings *Sparring Partner* replace
   *Training Enemy* in the Academy and the Lab.
7. **The yard (AC-11).** `bg.academy.yard.{far,mid,floor,fg}` from `environments/academy/ENV-AC-YARD-*` (with
   `_tiled` copies where a layer repeats, as Stage 1). `startPractice({ place: 'yard' })` is the default for Free
   Practice and every lesson without a `drill`; the Stage 1 package and the Combat Lab keep the mill corner
   (`place: 'mill'`). Floor at the shared 0.62; the yard has no hazards, breakables or weapons on the floor (the
   armory for Free Practice stays as today).
8. **Master Liang (AC-9).** `npc.ac-liang.{teach,walk}` from `NPC-AC-LIANG-TEACH|WALK`, portrait and expressions
   from `NPC-AC-LIANG-PORTRAIT|EXPRESSIONS`. In the yard he stands at the left edge by the pavilion; the
   Demonstration phase shows teach cell 4 ("watch"), Guided cell 1, Trial cell 0, Mastery cell 2, done cell 5; when a
   yard lesson starts he walks from the pavilion mark to his spot (walk cycle, 6 cells at 8 frames). He is
   presentation only: not a body in the simulation, never hit, never in a replay hash. The lesson panel shows his
   portrait (expression by phase) and one line per phase for the core courses; drill packages show no speaker.
   **Spoiler rule:** `storyRevealed(profile, 'stage5')` switches his description from "the village's old teacher"
   to the full one and opens the Museum record `museum.academy.master-liang`; a test scans every string shown before
   it for *Liang Zhen*, *Rovan*, *wagon* and *injur*.
9. **Title loop and stills (AC-13, AC-14).** AC-F01 loops behind the Academy, Free Practice set-up and My Combos
   (reduced motion: the start still). `cine.academy.the-yard-opens` (AC-W01 start and end) plays once on the first
   Academy visit of a persistent profile (flag in the profile; guests see it every session), replayable from an
   *Academy* entry; `cine.academy.two-paths` (AC-W02) is registered here and first played by M35b's course. M28
   still mode: slow pan or zoom of a few percent, 1 s cross-fade, subtitles, tap to advance, skip.
10. **Music (AC-15).** `tools/audio/build_academy_score.py` writes the in-game files from the approved "Use" files
    (−18 LUFS, key and tempo fixed in the edit, lesson C4, S2): M01 part 1 for the Academy screens, part 2 for the
    stills, the sparse section for Demonstration; M02 low for Guided and Free Practice, main for Trial, mastery for
    Mastery, switched on four-bar boundaries; the stingers of the music file. `lesson`, `practice` and the Academy
    screens leave `QUIET`; the Lab and `preview` stay quiet. The *Stone and Current* family joins
    `docs/production/campaign_music_direction.md`.
11. **Sounds.** `packages/platform/src/media/academysfx.ts`, coded recipes (lesson J1): practice-bell tap on a phase
    change, padded-stick contact, mat thud for the partner's fall, the try-again tone (encouraging, not a buzzer).
    A Lab sound group *Academy*.

## Phase A scale check (lesson W2)

1. **Keys.** `enemy.sparring.idle-walk` (and its four other sheets once approved), `npc.ac-liang.teach`,
   `npc.ac-liang.walk`.
2. **Reference cells and targets.** Partner idle cell 0 at 1.0 × Mountain's idle; Master Liang teach cell 0 at
   0.97 (an old man, a little shorter than the young Liang sheet); his walk against his own teach sheet (± 3 %).
3. to 7. As W2: `fit_head_scale.py`, one strip per sheet at draw scale, a line-up beside Mountain and the recruit
   (who must keep his own size), findings into `tools/art/size_fixes.py` with comments.
8. The line-up picture is attached to the pull request and is a numbered step in `Guo_tests.md` M35a.

## Review 24 conditions met here

- Check 2: course view, strings, retagged lessons, no lesson id changed, gamepad path.
- Check 3: core goals with tests.
- Check 4: lesson hero rule, fixed heroes, guest Lin without Mastery.
- Check 5: the `credits: false` rule.
- Check 6: the `sparring` key split with the recruit test; the yard.
- Check 7: Master Liang as presentation only, the spoiler rule, stills, music map.

## Tests

- `packages/sim/test/m35a.test.ts`: each core goal met in the yard by a scripted input and never by idling; Master
  Liang adds nothing to the world state (hash equal with and without him).
- `packages/platform/test/m35a.test.ts`: course view (seven sections, every lesson once, retagged four, ids equal to
  the 0.33.2 list); lesson heroes before and after the Stage 5 clear and the Lin unlock; guest Lin refused Mastery;
  `credits: false` pays nothing and still grants achievements; the recruit resolves to his own sheets; the spoiler
  scan; every cue, stinger and sound id exists.
- `tests/lint/m35-text.test.ts`: every new string in three languages; prompt-text lint.
- `apps/game/e2e/m35a.spec.ts`: the Academy by course with keyboard and gamepad; the yard lesson with the partner and
  Master Liang's lines; *The Yard Opens* once, then from its entry; the loop behind the Academy.

## Left for M35b and M35c

- M35b: the 42 new lessons, *Two Paths* (with its still sequence), the drill packages and their goals, Acquisition
  Challenges, achievements, Guide chapter, `story_line.md`.
- M35c: Release 2.

## Tasks

- [x] Course view, package tags, retagged lessons; strings EN/ZH-CN/DE, 武馆.
- [x] Lesson hero rule, fixed heroes, guest rule; `credits: false`.
- [x] Core goals and `GOAL_KEY` strings.
- [x] `sparring` key, importer, recruit key, fallback, exit cells.
- [x] Yard background and `place` option.
- [x] Master Liang in the yard and the lesson panel; spoiler rule; Museum record.
- [x] AC-F01 loop; *The Yard Opens*; *Two Paths* registered.
- [x] Score build script, cue map, stingers; music direction section *Stone and Current*.
- [x] `academysfx.ts`, Lab sound group.
- [x] Phase A scale check; line-up picture.
- [x] Tests, rules `m35a`, version 0.35.0, README, lessons, `Guo_tests.md` M35a.
