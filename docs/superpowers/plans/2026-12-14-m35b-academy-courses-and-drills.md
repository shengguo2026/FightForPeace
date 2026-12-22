# M35b · Academy courses and drills: 42 new lessons (0.35.1)

Roadmap row M35b (expanded game modes spec §18). Decisions: §18.1 to §18.3 (review 23 AC-2, AC-3, AC-8, AC-10,
AC-16, the curriculum table in review 23 §3). Builder review: `docs/review/24-academy-builder-review.md` checks 3,
5 and 8. Builds on M35a (course view, goal plumbing, hero and Credits rules, yard, partner, Master Liang). Needs
M34d merged (the Medicine Road drill uses the M34 Lab rooms). Rules version `m35b`, version 0.35.1. Every golden
replay keeps its hash.

## Decisions (builder calls, recorded here)

1. **Lesson data.** New routes in `packages/data/progression/progression.yaml` `academy:`, each with its gate:
   `academy.core` (first launch), `academy.two-paths` (first launch), `academy.stage1` (first launch),
   `academy.stage5` (Stage 5 open), `academy.storm` (Storm open on the Hub, `credits: false`),
   `academy.reedwater` (Reedwater open, `credits: false`, `guestOnly: true`), `academy.medicine-road` (Medicine Road
   open, `credits: false`), `academy.lin-lan` (Lin unlocked), `academy.acquisition` (generated). Lesson ids
   `<route>.<lesson>` with unique last segments (lessons I1, S1). Goal counts and time limits are candidates.
2. **Core lessons (10).**

   | Lesson id | Course | Guided | Trial | Mastery |
   |---|---|---|---|---|
   | `academy.core.depth` | orientation | depth, walk | depth ×2 | depth ×3 in 10 s |
   | `academy.core.pickup` | orientation | eat, pickup | pickup ×2 | eat, pickup in 15 s |
   | `academy.core.four-heights` | foundations | aerial, low, ground | all three ×1 | all three in 12 s |
   | `academy.core.grab-throw` | foundations | throw | throw ×2 | throw ×3 in 15 s |
   | `academy.core.weapon` | foundations | pickup, weaponHit | weaponHit ×3 | weaponHit ×5 in 20 s |
   | `academy.core.counter-breaker` | defense (trainer) | counter, breaker | counter ×2 | breaker ×1 |
   | `academy.core.two-at-once` | defense (two partners) | guard, dash | exact ×2 | exact ×3 in 30 s |
   | `academy.core.launch` | conversion | recipe (hero's launch showcase) | recipe ×2 | recipe ×3 in 20 s |
   | `academy.core.low-ground` | conversion | recipe (low-to-ground) | recipe ×2 | recipe ×3 in 20 s |
   | `academy.core.cancel` | conversion | recipe (cancel route) | recipe ×2 | recipe ×3 in 20 s |

   The three conversion lessons pick the hero's existing showcase or recipe by tag (`launch`, `low-ground`,
   `cancel`); a hero without one shows the lesson as not available for that hero (none today: every kit has the
   three, checked by a test). A missed route shows the Lab's cancel reason in the lesson panel.
3. **Stone and Current: Two Paths (AC-10).** Course `specialization`, in the yard with Master Liang's lines, opened
   by `cine.academy.two-paths` once: `rooting` (Mountain fixed; guard against the partner's push: guard, exact),
   `redirect` (River fixed; counter, dash), `stone-to-current` (Mountain or River; guard then a dash-started
   recipe), `protect-partner` (either; same-device co-op, or solo with the demonstration partner as in the Stage 5
   reciprocal lesson: reciprocal), `rebuild` (either; mastery exam: exact, counter, recipe within 30 s).
4. **Stage 1 (game spec §14.2).** `academy.stage1.mill` in the mill corner: impact, fragment, hazardGuard,
   coopRedirect (solo with the demonstration partner). Course `resources`.
5. **Answer the Bell (Stage 5 §18.2).** `measured-hand` (Sheng fixed, `recipe`), `stone-current-foundations`
   (Liang fixed, `recipe`), `protect-first` (`lab-m32-two-defenders`: interrupt, rescue), `ride-defend`
   (`lab-m32-wagon`: safeDismount, guard), `reciprocal-rescue` (`lab-m32-support`, solo partner: reciprocal),
   `binding` (`lab-m32-rovan-last-stand`: exact, breaker; course `mastery`). Room names are re-checked on the first
   day and recorded in the pull request.
6. **Storm Rescue Drill (§23.2).** One lesson on the Storm arenas (`sq-stabilize` for stabilize and
   debrisRedirect, `sq-clinic` for interrupt and shelter): guided all four, trial all four, mastery in 90 s.
7. **Reedwater Apprehension Drill (§26.2).** `assets` (`lab-m33-relay`: interrupt, evacuate), `restraint`
   (`lab-m33-restraint`: restrain with and without a held tool, hookControl), `bike-gate` (`lab-m33-cassian-gate`:
   safeDismount, gateInterrupt). Guest Lin offered here only before the unlock; no Mastery for her before it.
8. **Medicine Road Convoy Drill (§25.2).** `barrier` (barrierClear, normal and fixed fallback), `snatch`
   (interrupt, caseRecover), `mechanic` (repairGuard), `ride-finish` (safeDismount), `together` (repairGuard,
   reciprocal; co-op or solo partner) on the M34b/M34c Lab rooms named in M34d. Practice cargo cannot be lost
   (the drill's rooms run with the case-loss step disabled).
9. **Lin Lan (AC-5).** `academy.lin-lan.circle-restrain`: Lin fixed, recipe (her circular redirect showcase) and
   restrain on the partner; course `specialization`.
10. **Acquisition Challenges (AC-8, review 24 reading b).** Generated at load from every Store item with
    `group: technique`: hero fixed, the technique equipped for the lesson, trial `technique ×3 in 30 s`, no
    mastery; Certified grants ownership through `grantTechnique` (no Credits, ledger entry `academy`). An owned
    technique shows its challenge as done.
11. **Achievements (AC-16).** In `progression.yaml`, group `academy`: `ach.academy.seven-courses` (one certified
    lesson in each course), `ach.academy.two-paths` (all five certified), `ach.academy.every-drill` (every
    stage and mission drill route open on the profile certified), `ach.academy.masters-nod` (every open lesson
    mastered; held once earned). Icons from `UI-AC-ACH`.
12. **Media.** Imports every remaining approved Academy picture (Batches B2–B5): Master Liang's walk, portrait and
    expressions, the partner's four sheets, the yard layers, the course, state and phase icons (cut by each icon's
    own box, lesson Z2), the achievement icons. Phase A scale check on each newly imported sheet (W2).
13. **Guide and story line.** The Guide chapter *Academy and My Combos* is rewritten for the seven courses, the
    packages, the no-Credits drills and the Acquisition Challenges. `story_line.md` §8 gets the course name *Stone
    and Current: Two Paths* (review 23 AC-10).

## Review 24 conditions met here

- Check 3: the package goals with their rooms, one test each.
- Check 5: generated Acquisition Challenges and the ownership grant.
- Check 8: every package on its room; a bot drives every lesson to Certified.

## Tests

- `packages/sim/test/m35b-lessons.test.ts`: the M21-style bot drives every one of the 69 lessons to Certified
  (and Mastered where a mastery goal exists) for every hero the lesson offers; a lesson that cannot be completed
  fails CI with its id.
- `packages/platform/test/m35b.test.ts`: routes open by their gates; the conversion tags exist for every kit; the
  Acquisition Challenges match the Store list and grant ownership without Credits; the four achievements;
  no Credits from the three mission drills.
- `tests/lint/m35b-text.test.ts`: every lesson, goal and Guide string in three languages.
- `apps/game/e2e/m35b.spec.ts`: *Two Paths* with its still sequence; one lesson from each package from the course
  screen; an acquisition challenge passed and the technique owned in the Store.

## As built (deviations from the decisions above)

- **Lesson count.** 33 authored lessons plus one Acquisition Challenge per Store technique (10 today), so 43 new
  lessons and 70 in all. The bot test drives the 43 new ones with every hero each offers; the 27 M35a lessons
  keep their own M11 to M31c tests (several Stage 2 to 4 drills need stage state the bot does not set up).
- **Storm Rescue Drill** is two lessons, *Stabilize and shelter* (`sq-clinic`) and *Turn the debris*
  (`sq-runoff`, the Hook Pole lent by the lesson: `loan: rescue-hook-pole`), because no single Storm room has
  both the clinic people and the runoff debris.
- **Rooms.** *Rescue each other* uses `lab-m32-two-defenders` (in `lab-m32-support` the second defender cannot
  move). Its goal is a handoff the partner takes, so it works for every pair, not only the twins.
- **Counts.** Where a room offers one event only (the raiders' interrupt, the gate, the case recovery, the
  dismount, the debris), the trial and mastery ask for it once.
- **Every phase in a fresh room**, and a knocked-out hero (or partner) restarts the room after two seconds with
  the goals already met kept: a drill's one-time events (a broken board, a restrained leader, the gate) come
  back, and a lesson can always be finished.
- **The demonstration partner** (`packages/sim/src/academy/partner.ts`) takes Player 2's seat in a partner lesson
  unless a second player has joined; it is a lesson pilot like M21's, never in the simulation rules.
- **Two Paths' lessons** are named as in review 23 AC-10 (*Rooting against pressure*, *Redirect the advance*,
  *From Stone to Current*, *Protect your partner*, *Rebuild the principle*). *Every Drill Answered* pays no Credits
  (the drills it counts pay none either); the other three pay 150, 150 and 300.
- **Evacuation** counts a market zone cleared without an intimidation disrupting it; the zone's people walk out on
  their own, so a cleared zone alone would be met by standing still.
- **Media.** Every approved Academy picture was already imported by M35a (`tools/art/import_academy.py`, Phase A
  line-up `docs/art/m35a-lineup.png`); M35b only cuts the achievement sheet (`icons-ach-ac`, 2 x 2) by CSS.
- **Museum.** Both Academy still sequences are Cinema entries, open from the start (no spoiler).

## Tasks

- [x] Routes and gates; core lessons; conversion tags per kit.
- [x] *Two Paths* and its still sequence.
- [x] Stage 1, *Answer the Bell*, Storm, Reedwater, Medicine Road packages with their goals and rooms.
- [x] Lin's lesson.
- [x] Generated Acquisition Challenges and `grantTechnique`.
- [x] Four achievements.
- [x] Remaining Academy media and their Phase A check (nothing left to import, see above).
- [x] Guide chapter; `story_line.md` course name.
- [x] Tests, rules `m35b`, version 0.35.1, README, lessons, `Guo_tests.md` M35b.
