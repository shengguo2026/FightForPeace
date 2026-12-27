# 12 · Stage 3 (Shadows over the Herb Mountain): acceptance record (M29)

**Status:** automated part complete with M29 (version 0.29.0, rules `m29`). The manual part (two real PCs over Wi-Fi, a pulled cable during a rescue, a real gamepad, a German keyboard, a human Medium run with Wind Sentinel, a look at Hard and Ultimate) is Guo's checklist in `Guo_tests.md`, section M29. This record maps Stage 3 spec §19 (risk-tiered complete-path acceptance) and §17 (checkpoint, replay and synchronization state) to their evidence, as `09-stage2-acceptance.md` did for Stage 2.

## 1. Coverage matrix

| §19 / §17 requirement | Evidence (automated) | Manual (Guo_tests M29) |
|---|---|---|
| All four heroes complete Medium solo | `packages/sim/test/m29-paths.test.ts`: the whole stage from the switchback ride to the invoice, no cheats, continues and stage restarts as a player would use them: Mountain, River and Fire. Wind reaches Garran (known issue K1) | step 4 (Wind on Medium by hand) |
| All six pairs complete Medium (hot-seat) | `m29-paths.test.ts`, all six pairs on Medium | — |
| All six pairs over local Wi-Fi | `packages/platform/test/m29-net.test.ts`: each pair rides the switchback and fights into the first arenas through two rollback sessions over a jittery link; both end on the offline replay's hash, rollbacks inside the window, no resync; a 150 s soak | step 3 |
| Easy, Hard, Extreme, Ultimate: solo and representative co-op | Easy: 4 solo + 3 pairs complete paths; Hard: 3 pairs complete paths; every difficulty × every hero and pair: `m29-progression.test.ts` (every beat to the results) and `m29-balance.test.ts` (every beat cleared by some bot variant, except Mountain and Wind alone at the Ultimate Outer Fence). Extreme and Ultimate in one sitting are beyond the bot, as in M23 | step 8 |
| Every mandatory rescue commits and restores at Secure, Strained and Critical | `m29-outcomes.test.ts`: Gao Wen and Tao Min at each band commit when safe, survive a continue (waiting at shelter, locked) and are never recorded twice | step 5 |
| Every captive survives; no hidden timer, downgrade, escort softlock or inaccessible shelter | `m29-outcomes.test.ts`: a captive left alone ten minutes is still there to be freed; `m29-progression.test.ts`: every run from the start ends with four main-route rescues and no case left behind, 17 beats × 5 difficulties × 10 line-ups | — |
| Both branches, Museum discovery, replay recovery, unlock clues | `m29-progression.test.ts` (upper lane takes both branches at every difficulty); `m28.test.ts` (branch artifacts, Folio); `packages/platform/test/m29.test.ts` (a branch done on a later run unlocks just its artifact) | step 6 |
| Clean and Cheat-Assisted completion, reward suppression, `STEADYRIDE` | clean: `m29-paths.test.ts` (no cheat, capture, four rescues, record, invoice card, a grade); Cheat-Assisted: `m28.test.ts`, `m29-outcomes.test.ts` (`STEADYRIDE`: no horse crash on Hard, run marked, no grade), `packages/platform/test/m29.test.ts` (no Credits); gamepad-only `STEADYRIDE`: `apps/game/e2e/m29.spec.ts` | step 7 |
| Five checkpoints restore without duplication or loss | `m29-outcomes.test.ts`: snapshot/restore at each checkpoint (solo and co-op) gives the same hash 900 frames later; a continue anywhere in each segment returns to its checkpoint keeping every rescue, case record and Tomas moment; the revolver comes back with its exact rounds and never twice; the last continue restarts at the switchback with an empty record (D8) and still reaches the results | step 5 |
| Garran's phases, disarm, grab interruption, Combo Breaker, winch warnings, redirect, live capture, case discovery | `m27.test.ts`, `m27-scenes.test.ts` (each phase and mechanic in its Lab room), `m28.test.ts` (capture record, private case), `m29-outcomes.test.ts` (the case only after capture), `m29-stress.test.ts` (two heroes on Garran) | step 8 |
| The invoice cannot be skipped, destroyed, duplicated or spoiled | `m29-outcomes.test.ts`: never available while Garran stands, the stage never ends without examining it, examined once (one evidence, one epilogue card), not an item anything can carry or break | — |
| Ridge Stalker and Pack Captain only at approved difficulties | `m29-outcomes.test.ts`: by data (Stalker from Extreme, Captain at Ultimate) and in play (the Watch Path on Hard has neither, on Ultimate both) | step 8 |
| No infinite combo, firearm loop, bounce loop, mounted trap, unbreakable restraint, unavoidable boss sequence | `m29-stress.test.ts` (each hero and three pairs, full meter, against every Stage 3 role and Garran: nothing held past 6 s); `m29-progression.test.ts` found a mounted trap and an endless Garran stagger, both fixed (section 4) | — |
| Controls | `tests/lint/prompt-matrix.test.ts` (unchanged, covers the Stage 3 catalogues since M28); `apps/game/e2e/m29.spec.ts`: German first launch on QWERTZ, `STEADYRIDE` chosen with the gamepad only on the switchbacks | step 7 |
| Localization and accessibility | `m29.spec.ts` in German and Chinese: Museum, Store wardrobe, stage select (Stage 3), What's New; the switchback ride, a rescue prompt, the terrace, the epilogue and the results in play. No overflow, no fallback text, axe without serious or critical issues; `tests/lint/localization-qa.test.ts` | step 9 |
| Performance | headless: `tests/perf/stage3-step-cost.test.ts` (crowded Ultimate co-op arenas, both horse corridors in co-op, Garran with the winch: under 4 ms per step); browser: `m29.spec.ts`, the Outer Fence on Ultimate with Chromium throttled ×2 and the Canvas renderer | step 10 |
| Release package | `docs/release-manifest.json` (version, rules, content and replay hashes, this record) checked by `tests/release/manifest.test.ts`; golden replay `tests/replays/stage3-journey.json` (the research record and both basin rescues) | step 1 |

## 2. Complete paths (bot, no cheats)

The bot plays the whole stage; when its continues run out it starts the stage again, as a player would. "Habit" is which of the six bot styles finished first (habits 4 and 5 take both branches). Minutes are game time. Full numbers: `packages/sim/test/__snapshots__/m29-paths.test.ts.snap`.

| Difficulty | Line-up | Habit | Last run (min) | Total (min) | Continues used | Stage restarts |
|---|---|---|---|---|---|---|
| Medium | Mountain | 0 | 9 | 47 | 3 | 4 |
| Medium | River | 1 | 8 | 76 | 3 | 7 |
| Medium | Wind | — | reaches Garran | — | — | — |
| Medium | Fire | 0 | 10 | 148 | 3 | 16 |
| Medium | Mountain + River | 0 | 9 | 9 | 2 | 0 |
| Medium | Mountain + Wind | 0 | 10 | 10 | 2 | 0 |
| Medium | Mountain + Fire | 0 | 10 | 10 | 2 | 0 |
| Medium | River + Wind | 0 | 9 | 9 | 2 | 0 |
| Medium | River + Fire | 0 | 9 | 9 | 2 | 0 |
| Medium | Wind + Fire | 0 | 8 | 8 | 1 | 0 |
| Easy | Mountain | 0 | 12 | 26 | 5 | 1 |
| Easy | River | 0 | 11 | 11 | 3 | 0 |
| Easy | Wind | 0 | 11 | 40 | 4 | 2 |
| Easy | Fire | 0 | 9 | 9 | 3 | 0 |
| Easy | Mountain + River | 0 | 9 | 9 | 2 | 0 |
| Easy | River + Fire | 0 | 8 | 8 | 1 | 0 |
| Easy | Wind + Fire | 0 | 8 | 8 | 1 | 0 |
| Hard | Mountain + River | 0 | 18 | 38 | 2 | 2 |
| Hard | River + Fire | 0 | 10 | 10 | 2 | 0 |
| Hard | Wind + Fire | 0 | 19 | 38 | 2 | 2 |

Every clean bot clear grades C: the bot never interrupts hostile actions on purpose, so rescues end Strained or Critical, and it skips the branches. Stage 3 is three beats longer than Stage 2 and Health carries between beats, so a solo bot loses more fights per run than in Stage 2; Medium solo clears need several stage restarts.

## 3. Balance (harness snapshot)

Each cell: beats cleared by the 12 bot variants · mean Health left (of 1000). Founders = Mountain + River, twins = Wind + Fire. Full table: `packages/sim/test/__snapshots__/m29-balance.test.ts.snap` (re-recorded 2026-12-27 after the rider crash fix and rebalance). Invariants that hold: Medium is harder than Easy (Health; clears within two); each step above Medium costs Health and clears fewer beats than Medium; co-op on Medium never clears fewer beats than solo; no ordinary Medium beat is cleared by fewer than 3 of 12; Garran is the hardest solo Medium fight (at most one clear above the fewest, and then the least Health).

| Line-up | Rope across the Trail | Two Voices | Loose Scaffold | Hammer Line | Outer Fence | Ren Xia's Enclosure | Terrace (Garran) |
|---|---|---|---|---|---|---|---|
| Mountain medium | 8 · 375 | 11 · 819 | 10 · 497 | 12 · 779 | 9 · 317 | 11 · 552 | 8 · 253 |
| Mountain hard | 6 · 252 | 7 · 407 | 8 · 290 | 7 · 207 | 8 · 283 | 9 · 312 | 7 · 244 |
| Mountain ultimate | 4 · 126 | 7 · 418 | 6 · 201 | 3 · 61 | 0 · 0 | 6 · 246 | 6 · 306 |
| River medium | 8 · 524 | 11 · 772 | 8 · 484 | 12 · 780 | 8 · 370 | 9 · 510 | 8 · 261 |
| Wind medium | 8 · 486 | 11 · 841 | 11 · 554 | 12 · 738 | 7 · 338 | 8 · 465 | 3 · 82 |
| Wind hard | 6 · 287 | 8 · 469 | 6 · 173 | 8 · 235 | 5 · 78 | 7 · 328 | 7 · 237 |
| Wind ultimate | 3 · 142 | 8 · 412 | 5 · 140 | 2 · 43 | 0 · 0 | 7 · 233 | 5 · 164 |
| Fire medium | 8 · 407 | 10 · 758 | 11 · 544 | 12 · 742 | 8 · 417 | 10 · 530 | 7 · 205 |
| Founders medium | 11 · 744 | 12 · 890 | 12 · 817 | 12 · 792 | 12 · 771 | 12 · 810 | 10 · 644 |
| Founders hard | 12 · 690 | 8 · 583 | 8 · 491 | 10 · 603 | 8 · 550 | 12 · 804 | 12 · 749 |
| Founders ultimate | 12 · 739 | 9 · 600 | 8 · 488 | 9 · 507 | 9 · 298 | 9 · 586 | 11 · 708 |
| Twins medium | 12 · 827 | 12 · 876 | 11 · 660 | 12 · 813 | 12 · 723 | 12 · 876 | 12 · 693 |
| Twins hard | 10 · 726 | 10 · 729 | 9 · 617 | 12 · 696 | 10 · 587 | 10 · 720 | 12 · 622 |
| Twins ultimate | 11 · 662 | 8 · 602 | 8 · 590 | 8 · 473 | 8 · 493 | 10 · 569 | 12 · 654 |

## 4. What the harnesses found and what changed

| Finding | Caught by | Fix | Lesson |
|---|---|---|---|
| A mounted raider whose lane met solid scenery (the Outer Fence's timber, the Watch Path's post) walked into it and stood there for good; the arena never cleared | progression sweep | a pass ends in front of solid scenery as at the arena edge (`shared/riders.ts`) | O1 |
| Two heroes hitting Garran from both sides kept him in hitstun forever once his Stagger window was closing; his queued phase change never started | progression sweep (co-op) | a closing window waits at most one more window length for the boss to get up (`enemies/boss.ts`); solo fights and every golden replay unchanged | O1 |
| A continue erased a research record left disturbed or unsealed, and Tomas's cabin sighting, so the beat replayed them as new | outcome tests | a continue keeps every case record and story moment; a case comes back in the state it was left; a later seal updates the record (`stage/run.ts`) | O2 |
| Medium had 35 ordinary enemies and Easy 27 (spec §11.3: about 30 and 22); no solo bot cleared Medium | complete paths, balance | five Medium extras start on Hard (Rope across the Trail, Drying Racks, Two Voices, Loose Scaffold, Ren Xia's Enclosure) and two more (Hammer Line, the Outer Fence's second wave); four Easy enemies start on Medium. Medium 28, Easy 23, Hard unchanged (44) | O3 |
| The terrace post left a pocket by the right edge: Garran knocked behind it walked into it on his way to the winch for good, and the heroes could not reach him | full sweep after the Stagger fix | the post stands flush with the right edge (`encounters/stage3.yaml`) | N1 |
| From Hard the Mounted Raider Outrider drew as a placeholder box (no horse, no rider): a generated variant kit took its base kit's id ('raider') as art instead of the base kit's art ('rider3') | Guo's Extreme playtest | variants draw with their base kit's art (`packages/data/src/generate.ts`); a test checks that every enemy kit and variant has approved sheets | — |
| Test bot: counted walking in depth as stuck and sidestepped away from a rider; never walked to food lying off its lane | progression sweep, complete paths | bot only (`stage3Bot.ts`): a stuck check per axis; walks to rice when below 70% Health | — |

## 5. Performance

| Situation | Measured | Budget |
|---|---|---|
| Simulation step: Loose Scaffold, Cart Rails, Outer Fence, Ren Xia's Enclosure on Ultimate in co-op; both horse corridors in co-op; Garran on Hard with the winch (headless) | under 4 ms in every case | 4 ms per 60 Hz step |
| Outer Fence, Ultimate, Chromium throttled ×2, Canvas renderer (local run) | simulation in real time (> 50 steps/s), step under 4 ms (`test-results/m29-performance.json`) | simulation in real time, step < 4 ms |

## 6. Known issues

| # | Severity | Issue | Plan |
|---|---|---|---|
| K1 | Low (test coverage) | Wind Sentinel alone on Medium: the bot reaches Garran but does not finish the stage within six habits and three hours of game time. River and Fire needed 7 and 16 restarts. | Guo's manual run (Guo_tests M29 step 4); revisit if a human finds Medium solo too long. |
| K2 | Low (balance) | In co-op the bot pairs capture Garran on Hard and Ultimate in 11–12 of 12 runs, more than ordinary beats: two heroes share his Stagger windows well. | A look in Guo's co-op run (step 8); tuning is production data (§20). |
| K3 | Low (balance) | Wind alone on Ultimate never clears the Outer Fence (0 of 12; Mountain alone too since the rider crash fix of 2026-12-27, when a pass started to run down a hero in its lane) and Hammer Line is 2–3 of 12 for every solo hero on Ultimate. | Ultimate is the hardest tier; kept unless Guo finds it unfair. |

No Critical or High defect is open.

## 7. Open points for Guo

1. **Medium population.** To reach the spec's "about 30" and let a solo player finish Medium, seven Medium extras now start on Hard (Medium 28 ordinary enemies, was 35). If Medium now feels too light, the first two to bring back are the Outer Fence's second-wave ambusher and the Loose Scaffold bruiser.
2. **Stage length and D8.** A full Stage 3 run takes the bot 8–12 minutes, a human longer; after the last continue the stage starts again from the switchback (D8, kept for Stage 2 on 2026-11-14).
3. **Out of scope** (§20): final dialogue wording, voice, ambience recordings.
