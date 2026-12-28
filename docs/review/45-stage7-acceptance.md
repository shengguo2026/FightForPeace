# 45 · Stage 7 *The Hidden Ledger*: acceptance record (M39e)

**Status:** automated part complete with M39e (version 0.39.4, rules `m39e`, network protocol unchanged; every earlier
golden replay keeps its hash, only the rules label moved). This record maps the Stage 7 specification §3, §13 to §22
and §25 to its evidence and closes builder review 32 checks 2 and 12. The manual part (human runs with each hero and in
co-op, two PCs, a gamepad, the score on real speakers, Ultimate by hand) is Guo's checklist in `Guo_tests.md`, section
M39e.

## 1. Configurations (§22, review 32 check 12)

| Requirement | Evidence (automated) | Manual (Guo_tests M39e) |
|---|---|---|
| Five solo heroes and ten pairs, every mandatory objective | `packages/sim/test/m39e-sweep.test.ts`: the Hidden Ledger bot (`packages/sim/test/hiddenLedgerBot.ts`: holds at records and route controls, the forum order, the index panel, the freight controls, the key nodes, the chosen fork lane) clears Stage 7 for Mountain, River, Wind, Fire and Kael alone and for all ten pairs at Medium (the SAFEHEART and SOFTERBLOWS aids prove the route, not the balance: lesson AB1) | a run with each hero, and in co-op |
| All five difficulties | River at Easy, Hard, Extreme and Ultimate in the sweep; a co-op pair at Easy without cheats ranks (`m39e.test.ts`) | Hard and above by hand |
| Standard, Continued, Cheat-Assisted, Party Changed, invalid | `m39e.test.ts` integrity classes; `packages/platform/test/m39e.test.ts` settles each (Standard pays and earns; Continued is ranked and paid, no achievement or rank reward; Cheat-Assisted and Party Changed keep only access) | an Open Loadout run, a run with a continue |
| Same-device and Wi-Fi co-op | the pair sweep; the route record is in the snapshot (`m39e.test.ts` mid-stage snapshot); the host's *Continue alone* marks Party Changed (`netplay.ts`, `confirmStage7Solo`) | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m39e.spec.ts` (stage select with the loop, *Converging Testimony*, the Forward Office briefing with its labels, the panel and its Evidence Protection button, Get Ready over S7-BRIEF, the Forward Office, *The Name behind the Ledger*, the Ledger Report, back); `strings.m39e.ts` in three languages, `tests/lint/m39e-text.test.ts`, the catalogue test | German keyboard, gamepad |

## 2. Content (§3, §13 to §21)

| Item | Reached in |
|---|---|
| Thirteen beats over six links, two branches with their reconnecting steps, five checkpoints | `m39e.test.ts` stage-file and whole-run tests; checkpoint round trips (Silas restores the pre-boss anchor) |
| The record across rooms; a restore never improves it | `hlroute.ts` merge on restore; `m39e.test.ts` checkpoint and snapshot tests |
| Room exits (record, witnesses, handover, order, index, keys, custody) with the reason at the exit | `stage7ExitShut`; `m39e.test.ts` (the Three Keys started directly shows Keys); `views.ts` within 520 px of the exit (lesson AP5) |
| The 100-point grade, caps, branch points, the Ledger Report | `stageResults` with `journey.stage7`; `views.ts` `stage7Sections`; the e2e |
| Kael's offer rule; five heroes; the picker | `roster.ts` (`wayfarerOffered`), `shell.ts` (`missionHeroRule`), `m39e.test.ts` Kael offer test |
| Eight achievements; Three Keys emblem (first eligible A), *Guardian of the Record* (first eligible S), *Witness to the Truth* (first eligible Ultimate clear) | `packages/platform/test/m39e.test.ts` |
| Museum: key art, briefing, 4 opening and 6 ending pictures, 8 inserts, both films, seven score entries, the Public History (either branch), the Accountability Gallery (both), the Three Ledgers (clear) | `packages/platform/test/m39e.test.ts`; `tests/media/m39e.test.ts`; `Museum.tsx` |
| Chronicle: three confirmed entries and the unresolved steering circle, only after the clear | `chronicle.ts`; platform test |
| Ledger Protection Drill: four lessons with the stage, one after the clear | `packages/sim/test/m39e-lessons.test.ts` (each certified and mastered); platform test |
| Guide chapter *Evidence Protection Operations* (briefing and pause) | `Guide.tsx`, `Pause.tsx`, the e2e |
| Sixteen Coming-soon outfits with pictures | `progression.yaml` (`soon`), `Store.tsx`, `tests/media/m39e.test.ts` |
| Music by room and Silas's phase and custody; ambience by link | `stage7BeatMusic`, `STAGE7_BEAT_LINK`, `tests/media/m39e.test.ts` |
| Erasure warning and Wenshou's interference pause drawn | `m39View.ts` (VFX-S7 cells 0 and robot cell 2 under the working crew member) |
| Unlock facts (Stage 8, Chapter Challenge, Wayfarer Random Operations path, Kael in Curated Missions) | `packages/platform/src/progress/stage7.ts`; platform test |
| Suspend Stage | `SUSPEND_STAGES`; the snapshot round trip |
| Art defringed (lesson AW5) | `tools/art/import_stage7_m39e.py`; `tests/art/fringe.test.ts` |

## 3. Negative proof

| Claim | Evidence |
|---|---|
| Nobody hurt who surrenders; crew taken into custody | the crew's custody now counts (lesson AX7: in a solo run 20 in custody, 11 fled at the edge) |
| No cheat or Continued rewards | settlement and `grantRankRewards` suppress them (platform test) |
| No optional gate on S | the branches add leaderboard points only |
| No spoiler before the clear | `tests/lint/m39e-text.test.ts`; records named only once authenticated (`ledgerName`) |
| Earlier content unchanged | every earlier golden replay keeps its hash; arena indices append only (lesson G1) |

## 4. Deviations recorded

- The browser test covers the shell path from launch to results with the dev finish; the whole route to Silas's custody is played headless by the Hidden Ledger bot, not by a browser run for each hero.
- No Stage 7 golden replay yet: the whole-run tests and the sweep are deterministic (`m39e.test.ts` runs the co-op route twice and compares).
- Without aids the solo bot often goes down; balance is for the manual runs (lesson AB1).
- The unlock facts for Stage 8, the Chapter Challenge and the Random Operations path are recorded but their content comes with M40 to M42.

## 5. Open items

- Manual: everything in `Guo_tests.md` M39e.

No Critical or High defect is open in the automated part.
