# M39c · Stage 7 the corridor, the cleanup crew and the Forum in the Combat Lab (0.39.2)

Roadmap row M39c. Spec §7.3 to §7.7, §10, §14, §25; builder review 32 checks 7 to 9. Starts after M39b has merged and
Guo has started M39c.

## Scope

- **The Council cargo bike** for all fourteen playable looks (56 sheets): finite Stability, safe and voluntary
  dismount, the on-foot path of equal length, the three Pressure Gates (Break the Screen, Clear the Barrier, Stop the
  Credential Transfer) writing the M39a record; `exchangeSetup` chooses the Exchange opening. Bikes never ram people,
  explode, carry evidence or persist.
- **The cleanup crew.** Archive Suppressor, Witness Grabber, Shield Escort (finite Guard), Technology Disabler (its
  closed list of eligible targets), Erasure Specialist, Counter-Intelligence Captain (one interruptible coordination
  command) and the credential courier, with surrender and group custody; the formation caps of spec §10 per difficulty,
  one objective, one ranged aim and one specialist action solo, two staggered co-op; specialists never overlap.
- **Forum security.** Neutral by default; on the Council's authenticated order each guard withdraws, surrenders or
  assists; never a target and never counted. Kong Rui orders the step back.
- **Lifts and carts.** Deterministic pallet lifts and freight carts with safe cover and tagged redirects, no free
  driving and no harm to protected people.
- **The Strategy Index.** The archive lift handshake; completed interference forces the longer manual route and a time
  debit, never a loss.
- **Lab rooms** appended to `encounters/lab-m39.yaml`.
- **Art.** Batches B2, B4 and B7 at the M39a scale.

## Tests

`packages/sim/test/m39c.test.ts` (the corridor mounted and on foot with 0 to 3 gates, each role in arena scenarios,
the formation caps, the Forum separation, the handshake interrupted), `apps/game/e2e/m39c.spec.ts`, line-up
`docs/art/m39c-lineup.png`, `Guo_tests.md` section.
