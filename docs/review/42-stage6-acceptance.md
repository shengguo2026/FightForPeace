# 42 · Stage 6 *The Price of Leverage*: acceptance record (M36e)

**Status:** automated part complete with M36e (version 0.36.4, rules `m36e`, network protocol and state
format unchanged; every golden replay keeps its hash). The plan asked for "the next free review number"; 28 to
38 are held by the production-readiness series, 40 and 41 are taken, so this record is filed as 42. The manual
part (a human Medium run solo and in co-op, two PCs over Wi-Fi, a gamepad, the score on real speakers, Ultimate
by hand) is Guo's checklist in `Guo_tests.md`, section M36e. This record maps the Stage 6 specification §33 to
its evidence and closes the conditions of `26-stage6-builder-review.md` checks 6, 15 and 16.

## 1. Configurations (§33.1)

| Requirement | Evidence (automated) | Manual (Guo_tests M36e) |
|---|---|---|
| Four solo heroes and six pairs, every mandatory objective and both branches | `packages/sim/test/m36e-sweep.test.ts`: the stage bot (`packages/sim/test/medicineBot.ts`, Stage 6 holds and branch guard) clears the stage at Medium with `SAFEHEART` and `SOFTERBLOWS` (lesson AB1) for Mountain, River, Wind and Fire alone and for all six pairs; both branches completed (microgrid stabilized, robots protected), Brandt in custody, Tomas's escape canon, every load recovered; solo runs replayed for determinism | a human Medium run solo and in co-op |
| All five difficulties solo for one hero | the same file: Fire at Easy, Hard, Extreme and Ultimate (Medium in the sweep) | Hard and above by hand |
| Per-beat probes without cheats | `packages/sim/test/m36e.test.ts`: every room except the pursuit corridor (a mounted corridor, proved in M36c) cleared by the bot without cheats at Easy and Medium | the human run |
| Standard, Open, Assisted, Cheat-Assisted, Continued | `m36e.test.ts` grade/integrity block (Cheat-Assisted, then a Standard ranked run, then Continued, then Party Changed); `packages/platform/test/m36e.test.ts` settles each class (only Standard pays) | an Open Loadout run |
| Same-device and local Wi-Fi co-op | same-device: the pair sweep and the co-op route test (provisions split into owned halves after the join); Wi-Fi: the stage runs on the M12/M15 lockstep with all new state in the snapshot and the hash (`encodeS6Route`); the host's *Continue alone* marks Party Changed (`netplay.ts`); no Wi-Fi-specific automated test | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m36e.spec.ts` (launch, *Morning of Renewal*, the map, the briefing with the Guide card, the district with the asset strip, *Leverage Retained*, the results, back to the village); every M36e string in three languages (`apps/game/src/text/strings.m36e.ts`, `tests/lint/m36e-text.test.ts`, `catalogues`, `prompt-text`, `localization-qa`) | German keyboard, gamepad |

## 2. Content (§33.1 "reached in at least one recorded run")

| Item | Reached in |
|---|---|
| Fourteen beats (district walk, nine encounters, pursuit corridor, two branches, Brandt) | `m36e.test.ts` solo route (beat order) and every sweep run |
| Ledger states Protected / Functional / Emergency Bypass with causes | M36a ledger tests for every step; `m36e.test.ts` declined-branch run (isolation, robot losses) and the checkpoint round trips |
| Cargo Secured / Damaged, loads (apron, carried, dropped, vehicle, recovered), pressure count and sealed record, robot states | M36b/M36c record tests; `m36e.test.ts` (a carried load comes back dropped after a restore; pressure sealed once on leaving the pursuit) |
| Both branches, taken and declined; branch confirmation | `m36e.test.ts` (taken; declined writes the second optional result; leaving needs `LEAVE_CONFIRM` frames at the exit) |
| CP1 to CP7 and the snapshot | `m36e.test.ts` (every checkpoint round trip; restore never improves; taken provisions stay taken) |
| Inserts, *The Line Is Cut*, *Leverage Retained* | `m36e.test.ts` (i06/i07 from the branches); the reveal hold now also runs in story mode (`Stage6Screen` is mounted with the Lab overlay in every mode); e2e plays *Leverage Retained* |
| Rewards, achievements, Museum, Chronicle, Academy | `packages/platform/test/m36e.test.ts` (eight achievements and their rules; first eligible A emblem, S title, once; previews after the clear; *The Abandoned Instrument*, branch exhibits, the both-branches exhibit; Chronicle entries; the two Academy packages and their gates); `packages/sim/test/m36e-lessons.test.ts` (six lessons Certified and Mastered) |
| B10, B11, B12 media; music and ambience per room | `tests/media/m36e.test.ts` (36 environment layers, key art, the six HUD sheets, two achievement sheets, emblem, four exhibits, twelve outfit renders); `packages/platform/test/m36e.test.ts` (every room has its plate; music by beat, Brandt phase and results) |

## 3. Negative proof (§33.2)

| Claim | Evidence |
|---|---|
| No civilian hurt, no mandatory evidence lost | M36b person and corridor tests (people are non-combatants); the evidence appears only after custody (`stage6.yaml` marshal beat) |
| The bridge never collapses; incidental damage never downgrades a ledger | M36a ledger authority tests (only listed channels write); M36b property classes |
| No impossible warning overlap; no firearm attacks off screen or without end | M36b channel budget; M36c Gunner ammunition and warning tests |
| No infinite combat, environment or co-op loop | the sweep and probes finish within their frame budgets; Keep the Current now completes when a team member surrenders (fix in `m36.ts`) |
| Equipment never missing, duplicated or stolen for good | restore keeps the record as it is now; a carried load returns dropped; FULLPANTRY copies one ordinary provision only (`m36e.test.ts` cheats block) |
| No bike softlock; mounted play not required | the pursuit's on-foot fallback (M36c); bikes are recorded, forecourt riding is not offered (plan builder decision below) |
| A robot never completes an objective | M36c robot tests |
| The heavy gun never enters the boss arena | `m36e.test.ts` heavy-gun boundary |
| Brandt never dies, escapes or skips a phase | M36d tests; the sweep ends every run with custody |
| Tomas's escape never blamed on the player | `stage6Result.tomas` is canon; results line *His departure was never in the heroes' hands* |
| The Compact is never named early | `tests/lint/m36e-text.test.ts` and the M36a–d text tests |
| No optional or co-op gate on S, canon, progress or mandatory records | the grade reads the five assets and the categories only (M36a); achievements need no co-op (`m36e` platform test) |
| No cheat rewards | settlement suppresses Credits, achievements, records and rank rewards for Cheat-Assisted and Party Changed (Guo 2026-12-23: a continued run is ranked and paid, as on every other stage) (`packages/platform/test/m36e.test.ts`) |
| No Story Highlights | the Stage 6 results have no Highlights section and the stage engine records none (`m36e.test.ts` solo route) |
| No save, replay or import duplication | Suspend uses the M32c transactional record (consumed on resume); `tests/release` manifest and migration tests |
| Accessibility settings never change the simulation | presentation-only settings (M32c/M36a); the world hash ignores them |

## 4. Review 26 conditions closed

- **Check 6 (pursuit on the route):** the pursuit is a stage beat (`pursuit-s6`); escorts and bikes carry into the Yard and the results.
- **Check 15 (checkpoints, Suspend, Continue, Party Changed):** seven anchors with the restore invariants; `stage6` in `SUSPEND_STAGES`; Continue marks Continued; the host's *Continue alone* marks Party Changed; rejoin never restores eligibility.
- **Check 16 (stage package and registry order):** the `s6-` arenas append after `lab-m36`; the registry-order tests of M24, M25, M27, M31 and M33b accept them; the stage launches from the stage select and ends on the stage results.

## 5. Open items

- Manual: everything in `Guo_tests.md` M36e (human runs, two PCs, gamepad, speakers, Ultimate).
- The e2e covers the shell path from launch to results with the dev finish; the checkpoint jump and the reveal are proved headless, not in the browser.
- Leaderboard per player count and integrity uses the existing record categories (Standard/Open, solo/co-op, difficulty); integrity classes other than Standard write no record.

No Critical or High defect is open in the automated part.
