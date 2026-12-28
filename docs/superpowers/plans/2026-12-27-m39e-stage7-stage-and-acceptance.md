# M39e · Stage 7 *The Hidden Ledger*, the stage and acceptance (0.39.4)

Roadmap row M39e. Spec §3, §13 to §22, §25; builder review 32 checks 2 and 12. Starts after M39d has merged and Guo has
started M39e.

## Scope

- **The route.** Six links, nine encounters, the two branches with their reconnecting steps, three safe review
  transitions, five checkpoints (Forward Office Departure, Consultancy Secured, Freight Exchange Secured, Public Wing
  Cleared, Three Keys Authenticated) and the snapshot; Suspend, Continue and Party Changed; the record carried in the
  run (encoded only when present, lesson P2) and merged on restore so nothing improves.
- **Who can play.** Kael's offer rule for Stage 7 (`story` and `challenge` for a stage that lists him, once *The Road
  Between* is cleared or as a canonical guest), 5 solo heroes and 10 pairs; the free-mode picker tests (lesson AC2).
- **Results.** The live ledgers and score, the M39a grade, eight achievements, rewards, the Wardrobe previews (16),
  environments and layers, key art, Museum and Chronicle, the Guide card, `academy.stage7`, cheats with their scopes,
  the unlock facts for Stage 8, the Chapter Challenge and the Random Operations path ("coming in a later update").
- **Acceptance** against spec §22 (5 solo heroes, 10 pairs) and Wi-Fi co-op; a written acceptance review.
- **Art.** Batches B9 to B12.

## Tests

`packages/sim/test/m39e.test.ts` (the route, checkpoints and restore, Continue and Party Changed, achievements),
`apps/game/e2e/m39e.spec.ts` (Stage 7 from the Forward Office to Silas's custody, solo with each of the five heroes and
in co-op), the bot sweep, `Guo_tests.md` section.

## Results (M39e, 0.39.4)

- **Route:** `packages/data/stages/stage7.yaml` (13 beats, 5 checkpoints, two branches, `notApplicable: SAFEPASSAGE`), `packages/data/encounters/stage7.yaml` (13 `s7-` arenas appended, lesson G1), `packages/sim/src/stage/stage7.ts` (results, integrity, exit reasons, awards) and `hlroute.ts` (the route record, merged on restore). The Hidden Ledger bot (`packages/sim/test/hiddenLedgerBot.ts`) clears it solo and in co-op; `m39e.test.ts` (route, integrity classes, branches declined, co-op, checkpoints, snapshot, the Three Keys exit) and `m39e-sweep.test.ts` (5 heroes, 10 pairs at Medium, River at Easy to Ultimate).
- **Who can play:** Kael in Story and Challenge for a stage that lists him (`roster.ts`); the shell fixes the heroes only when the roster is no larger than the party.
- **Results and rewards:** the Ledger Report (`views.ts`), the record strip, exit reasons at the exit, Continued ranked but not achievement-eligible (spec §17), the eight achievements, the Three Keys emblem and two titles (`missions.ts`, `economy.ts`), `packages/platform/test/m39e.test.ts`.
- **Presentation:** stage select with KEYART-S7 and the S7-F01 loop, *Converging Testimony*, the Forward Office briefing (Sheng Guo), Get Ready over S7-BRIEF, *The Name behind the Ledger*, music by room and Silas's phase (`stage7BeatMusic`), ambience by link, the Guide chapter, Records icons, Store previews, Museum, Chronicle; erasure rings and Wenshou's interference pause drawn from VFX-S7 (`m39View.ts`). `apps/game/e2e/m39e.spec.ts`, `tests/media/m39e.test.ts`.
- **Academy:** `academy.stage7` (4 lessons) and `academy.stage7-after` (1), each certified and mastered by the lesson bot (`m39e-lessons.test.ts`).
- **Text:** `apps/game/src/text/strings.m39e.ts` in three languages; `tests/lint/m39e-text.test.ts` (spoilers, harm, key names).
- **Acceptance:** `docs/review/45-stage7-acceptance.md`; manual part in `Guo_tests.md` M39e.
- **Fixed:** the crew's custody and flight counters (lesson AX7).
