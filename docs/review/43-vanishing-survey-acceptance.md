# 43 · *The Vanishing Survey*: acceptance record (M37d)

**Status:** automated part complete with M37d (version 0.37.3, rules `m37d`, network protocol unchanged; every golden
replay keeps its hash, only the rules label moved). This record maps the Vanishing Survey specification §31 to its
evidence and closes builder review 28 checks 13 and 14. The manual part (human runs solo and in co-op, two PCs, a
gamepad, the score on real speakers, Ultimate by hand) is Guo's checklist in `Guo_tests.md`, section M37d.

## 1. Configurations (§31)

| Requirement | Evidence (automated) | Manual (Guo_tests M37d) |
|---|---|---|
| Five solo heroes and ten pairs, every mandatory objective and both branches | `packages/sim/test/m37d.test.ts` sweep: the survey bot (`packages/sim/test/surveyBot.ts`: holds, Genuine/Decoy choice, shutter lever, pinned-enemy and lure rules, optional cases) clears the mission at Medium with `SAFEHEART` and `SOFTERBLOWS` (lesson AB1) for Mountain, River, Wind, Fire and Lin Lan alone and for all ten pairs; both branches, Ivo in custody, all five items in Council Custody | a human Medium run solo and in co-op |
| All five difficulties | Fire at Easy, Hard, Extreme and Ultimate (Medium in the sweep) | Hard and above by hand |
| Standard, Cheat-Assisted, Continued, Party Changed | `m37d.test.ts` integrity block; `packages/platform/test/m37d.test.ts` settles each class (only Standard pays, records or rewards) | an Open Loadout run |
| Same-device and Wi-Fi co-op | same-device: the pair sweep and the solo/co-op archive counters; Wi-Fi: the record and the route record (`encodeVsRoute`) are in the snapshot and the hash, the host's *Continue alone* marks Party Changed (`netplay.ts`) | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m37d.spec.ts` (Hub launch, *Lines That Protect*, the depot-office briefing, the panel and its Guide button, the Depot with the survey strip, *Every Line Restored*, the Survey Report, back); `apps/game/src/text/strings.m37d.ts` in three languages (`catalogues`, `prompt-text`, `m35-text`) | German keyboard, gamepad |

## 2. Content

| Item | Reached in |
|---|---|
| Twelve beats (Depot, eight encounters, two branches, Ivo) | `m37d.test.ts` whole solo mission (beat order, deterministic replay) and every sweep run |
| Depot exit (all three exercise candidates verified), room exits, cases waiting in the next room | `m37d.test.ts` depot and waitsIn tests |
| The record across rooms and restores | `m37d.test.ts` record and snapshot round trip |
| Wrong marks (45 s each, *No False Trail* lost) | `m37d.test.ts` wrong-mark test (Guo's M37 finding 1) |
| Escape Pressure from Ivo's lift steps | `m37d.test.ts` escape custody points (Guo's M37 finding 2) |
| Per-enemy Hook Runner, Case Rigger and Equipment Guard fixes | carried by the enemy kits (M37c); the sweep meets them in the mission rooms (Guo's M37 finding 3) |
| Grade, Survey Report, Protective Duty, Highlights | `stageResults` with `journey.survey`; results screen in the e2e |
| Achievements, rewards, Museum, Academy | `packages/platform/test/m37d.test.ts` (eight achievements and their verdicts; emblem at A, fact at S, title on Ultimate; the Atlas, both branch exhibits, the restoration with both branches in one run; the drill and its after-clear package) |
| Environments, HUD sheets, emblem, exhibits, portraits, outfit renders, music and ambience per room | `tests/media/m37d.test.ts` |

## 3. Negative proof (§31)

| Claim | Evidence |
|---|---|
| No civilian or case harmed by machinery | M37c machinery tests (the crane never strikes people or cases; shutters never close on anybody) |
| No barrier traps the fight | the shutter of *Shutter Transfer* is off every carrier route (lessons AP1) |
| No cheat rewards | settlement suppresses Credits, achievements, records and rank rewards for Cheat-Assisted, Continued and Party Changed survey runs (`economy.ts`, `missions.ts`, platform test) |
| No optional gate on S or canon | the branches add leaderboard points only; the grade never reads them |
| Accessibility settings never change the simulation | presentation-only settings; the hash ignores them |

## 4. Deviations recorded

- *The Warning Bench* has no Case Rigger harness target in the room (its cases are optional objective cases, not survey items).
- The *two threats* Highlight family is never detected in the survey (no simultaneous-warning signal on the record); the other families are.
- The Evidence Tray's open time is not excluded from active time.
- The hold-or-toggle input option is not applied to the survey holds.
- The Survey Line Patrol is written as a profile fact at the first S; its five outfit renders are imported, but no wardrobe preview is drawn yet (as with the Clinic Route Patrol).
- *Read the Case* and the other drill lessons use the M37 Lab rooms; their goals read the room's record (`caseVerify`, `caseTag`, `caseIntact`, `groupClear`, `liftStop`).

## 5. Open items

- Manual: everything in `Guo_tests.md` M37d.
- The e2e covers the shell path from launch to results with the dev finish; checkpoints are proved headless.

No Critical or High defect is open in the automated part.
