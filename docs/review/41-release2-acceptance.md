# 41 · Release 2 acceptance (M35c)

**Status:** automated part complete with M35c (version 0.35.2, rules `m35c`, save version 4, network protocol 4).
**Result: no open Critical or High defect (§15.2); Release 2 may ship.** Three findings are open at Medium and Low
(section 4), none in mandatory progression, synchronization, save integrity, content access, objective completion,
reward eligibility, record classification, accessibility, localization, import security or privacy.

The M35c plan called this record "review 25"; 25 to 39 are taken or held by the open production-readiness series,
so it is filed as 41 (as 40 was for the Medicine Road). It walks the expanded-modes gate (§15.1) for the content
Release 2 adds to Release 1: Stage 4, Stage 5 with its Chronicle, Canonical Replay and Remix, *No Escape at
Reedwater*, *The Medicine Road*, Lin Lan, and the full Academy (69 lessons). Release 1 content keeps its acceptance
records (09, 12, 16), and Stage 5, Reedwater and the Medicine Road keep theirs (18, 21, 40); this record adds what
crosses them. The manual part is Guo's checklist in `Guo_tests.md`, section M35c (Release 2 from the zip on
Windows).

## 1. Coverage (§15.1)

| §15.1 line | Evidence (automated, M35c unless named) | Manual (Guo_tests M35c) |
|---|---|---|
| Browsers and tiers | CI e2e on Chromium, Firefox and WebKit (`apps/game/e2e/m35c.spec.ts` and every earlier spec); the portable zip played in Chromium (Linux job) and Microsoft Edge (Windows job) by `tools/smoke-portable.mjs` with `FFP_SMOKE_RELEASE2`: the first beat of Stage 4, Stage 5, Storm, Reedwater and the Medicine Road from the unzipped build, then a restart with the profile kept | Edge or Chrome on the PC, from the zip |
| Solo, same-device, local Wi-Fi | solo and pairs in every sweep (section 2); Wi-Fi: `tests/release/m35c-net.test.ts`: two 0.35.2 builds are compatible (another version or content is refused), and Stage 5 (Sheng Guo and Liang Zhen), Storm, Reedwater and the Medicine Road (both with Lin Lan) run over the real rollback session on a jittery link with an uneven guest clock and end on the offline world, no resync | two PCs, one curated mission |
| Eligible heroes, representative pairs | M34d sweep (every Medicine Road solo and pair), M33b runs (Reedwater line-ups incl. Lin Lan), M31b/M32b runs (Stage 4 and 5), M35b lesson bot (every lesson with every hero it offers); M35c sweeps add a solo and a pair per content at every difficulty | - |
| Easy to Ultimate | progression sweep: every beat of the four contents at all five difficulties (section 2) | Hard and above by hand |
| Record categories (Standard, Open, Assisted, Cheat-Assisted, practice, Continued, Legacy) | unchanged since their milestones (M26, M31b, M32c); the complete path settles every Release 2 clear the shell's way and checks Cheat-Assisted clears keep story progress and Lin's unlock but write no clear record (`tests/release/m35c-paths.test.ts`) | Records screen after the runs |
| EN / zh-Hans / DE | `apps/game/e2e/m35c.spec.ts`: in German and Chinese, the Hub cards of the three Curated Missions and the Remix, the Academy, the Store wardrobe, the Museum and the Campaign Chronicle: no English fallback, no text cut off, no serious axe finding (Chromium); catalogue lint for every string file | read the new screens in 简体中文 and Deutsch |
| Keyboard-only, gamepad-only | keyboard: every e2e; gamepad only (`m35c.spec.ts`): village to the Mission Hub, the curated family, the Medicine Road card, solo, ready in the lobby (South) to the set-up with Lin Lan offered; village to the Academy (South skips *The Yard Opens*) to the *Cargo snatch* lesson | a real pad through the same paths |
| Screen reader, captions, non-colour cues, reduced motion | axe on the Release 2 menus (above); the ledger and convoy live regions (M32c, M34d); stills fallback for clips (M33c, M34a) | - |
| Save, reload, backup, migration | `tests/release/m35c-migration.test.ts`: a **0.30.0 (Release 1)** export and a **0.33.2** export (Lin unlocked) load with every record, unlock fact, owned item, Academy state, My Combo, achievement, run-archive entry and Chronicle kept, through `previewImport` and `applyImport`; Release 2 content then opens by its normal gates | import a real Release 1 export |
| Rollback, reconnect, host migration | M15, M23, M29, M32c net tests unchanged; the M35c Wi-Fi runs above | - |
| Reward suppression, unlock ownership | complete path (Cheat-Assisted mission clears); M33b and M34d reward tests | - |
| Import/export, versions, checksums | migration test above (envelope, checksum, version); M10 and M23 tests | - |
| Canon labels, spoiler gates, Chronicle, Remix | complete path: the Stage 5 clear authenticates *The Bell Before Dawn* and opens its Remix; migration test: the 0.33.2 profile's Chronicle and Remix stay open; M32c tests | - |

## 2. Sweeps (pre-flight item 19)

`packages/sim/test/m35c-sweeps.test.ts`, about three minutes in `pnpm test`.

- **Progression with the stall detector:** from every beat of Stage 4 (14), Stage 5 (15), Reedwater (12) and the
  Medicine Road (12), at all five difficulties, solo and in a pair, the content's bot reaches the next beat (the
  last beat: the results) with the heroes kept alive; a run fails when nothing advances for 60 seconds outside a
  fight. 40 line-up × difficulty runs, 530 beat hand-overs: **all pass**. One first report was the detector's own
  blind spot (lesson AI1), not a stall.
- **Complete path** (`tests/release/m35c-paths.test.ts`): a new profile clears Stage 1, Stage 2, Stage 3, Storm,
  Stage 4, Stage 5, Reedwater and the Medicine Road in gate order, each played whole by its bot and settled as the
  shell does; each gate is closed before the clear that opens it and open after. At the end every Academy package
  is open, Lin Lan is unlocked and the Remix is open. **Passes.**
- **Balance harness:** every beat from its own start with full Health, four bot habits, a solo hero and a pair per
  content, all five difficulties, no cheats. Full tables: the snapshot
  `packages/sim/test/__snapshots__/m35c-sweeps.test.ts.snap`. Totals over all beats (beats cleared · Health left):

| Line-up | Easy | Medium | Hard | Extreme | Ultimate |
|---|---|---|---|---|---|
| Stage 4, Fire Warden | 49 · 8512 | 49 · 9006 | 48 · 8023 | 48 · 8536 | 48 · 8590 |
| Stage 4, Mountain + River | 54 · 11461 | 54 · 10991 | 56 · 11013 | 53 · 11277 | 54 · 11445 |
| Stage 5, young Sheng Guo | 59 · 11553 | 54 · 10598 | 55 · 10444 | 58 · 10799 | 54 · 9782 |
| Stage 5, Sheng Guo + Liang Zhen | 57 · 12960 | 60 · 13082 | 59 · 12446 | 58 · 12495 | 58 · 12708 |
| Reedwater, Lin Lan | 23 · 3792 | 21 · 2969 | 16 · 2275 | 19 · 2560 | 17 · 2396 |
| Reedwater, Wind + Lin Lan | 39 · 7424 | 41 · 7030 | 38 · 6028 | 36 · 6149 | 38 · 6577 |
| Medicine Road, River Shield | 39 · 6488 | 36 · 5812 | 30 · 5056 | 27 · 4083 | 25 · 3843 |
| Medicine Road, Fire + Lin Lan | 45 · 8469 | 44 · 8429 | 42 · 8045 | 45 · 7475 | 41 · 7283 |
| **All** | 365 · 70659 | 359 · 67917 | 344 · 63330 | 344 · 63374 | 335 · 62624 |

  Held by the test: over all Release 2 content each step from Easy to Hard costs Health and Ultimate costs more than
  Easy; for both Curated Missions Ultimate costs more than Easy for each line-up; every pair, and every solo hero
  except solo Reedwater (finding R2-2), clears every beat on Easy with at least one habit.
- **German and Chinese, gamepad only:** section 1.
- **Wi-Fi readiness between two 0.35.2 builds:** section 1.

## 3. Golden replays, manifest and size (review 24 check 9)

- Five new golden replays, recorded with the existing bots and listed in `docs/release-manifest.json`:
  `stage4-journey` (the Broken-Road ride and riders, Mountain + River), `stage5-journey` (the Reserve Relay Ride
  and the reserve, Sheng Guo + Liang Zhen), `reedwater-mission` (the market and its evacuation, River + Lin Lan),
  `medicine-road-mission` (the dispatch test and the first bend, Fire) and `academy-courses` (the M35b lesson bot
  through Guided Practice and the Independent Trial of seven lessons from every kind of room: yard, mill, partner,
  Stage 5, two mission drills and Lin's lesson; `tests/replays/courses.ts`). Rules `m35c`; every earlier replay
  keeps its hash.
- The manifest names *Release 2: Stages 1-5, Storm over Qinglan, No Escape at Reedwater and The Medicine Road* and
  lists acceptance records 09, 12, 16, 18, 21, 40 and this one (`tests/release/m35c.test.ts` checks each exists
  and that every listed replay replays to its hash).
- `tools/release.mjs` prints the zip size and the five largest folders and warns above 125 % of the newest earlier
  recorded size; `--record-size` records a release. Release 1 (0.30.0, built from its own commit): **250.7 MB**.
  Release 2 (0.35.2): **446.9 MB**, the largest folders `game/art` 222.8 MB, `game/media/music` 131.5 MB,
  `game/art/shell` 47.2 MB, `game/media/cine` 45.4 MB.

## 4. Findings

| Id | Severity | Finding | Decision |
|---|---|---|---|
| R2-1 | Medium | The zip is 178 % of Release 1 (446.9 MB against 250.7 MB), above the 125 % warning. The growth is the art (Stage 4, Stage 5, Reedwater, Medicine Road and Academy sheets and backdrops) and the music. | Per AC-21 the warning is soft: re-encode only if Guo finds the zip too big (Guo_tests M35c step 1 asks). |
| R2-2 | Low | Solo, the bot does not clear three opening Reedwater beats (market toll line, toll office, warehouse approach) without cheats at any difficulty; with a partner it does. Known since M33b: this bot does not beat the Toll Enforcers' crate shields from the front (lesson AB1). | Bot limitation, not a game defect: the M33b runs prove the route with the safety cheats, and Guo's Reedwater acceptance (review 21) covered solo play by hand. |
| R2-3 | Medium | Stage 4 (both line-ups) and the Stage 5 pair measure flat across difficulties for the bot: Ultimate leaves about as much Health as Easy. A direct check shows Ultimate does add enemies and Health in those beats; the bot's guard habits absorb it. | A tuning question for Guo's manual runs at Hard and above (values are data, review 24 §10). Nothing is changed in M35c. |

No finding needed a code fix in the game; the lessons of the sweeps are AI1 to AI3 in `lessons_learned.md`.
