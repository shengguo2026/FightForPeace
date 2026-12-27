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
