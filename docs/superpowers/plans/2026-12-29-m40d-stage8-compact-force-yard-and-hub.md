# M40d · Stage 8 the Compact force, the Yard and the Hub in the Combat Lab (0.40.3)

Roadmap row M40d. Spec §8, §9, §13, §16, §27; builder review 34 checks 6, 8. Starts after M40c has merged and Guo has
started M40d.

## Scope

- **The seven roles** (`formguard`, `batonint`, `shieldctl`, `sysjammer`, `vectorlt`, `cmdanchor`, `cmdstriker`) with
  their kits, the seven formation families and the difficulty caps of §13; surrender and group custody after defeat.
- **Break the Command Line.** Three formations and three finite, readable command platforms; the Yard robot allocation
  (never completes a platform).
- **Open the Transport Route.** Two warned route seals, the manual override, the Hub credentials; the convoy reaches the
  Hub; the Yard state through `applyPk`.
- **Cut Off the Withdrawal.** The 2–3-minute Hub sequence on the Council cargo bike (finite Stability, safe dismount,
  the equal on-foot path) with the three Pressure Gates; `peaceHubOutcome` sets the escort and barrier; the route lock.
- **Property.** The Operations and Transport Infrastructure ledger.
- **Art.** Batches B3 and B6 at the M40a scale.

## Tests

`packages/sim/test/m40d.test.ts` (each role in arena scenarios; the Yard to the Hub with 0 to 3 gates from every Yard
state, mounted and on foot), `apps/game/e2e/m40d.spec.ts`, line-up `docs/art/m40d-lineup.png`, `Guo_tests.md` section.

## Results

- Sim: `packages/sim/src/shared/m40d.ts` (reserves and caps, the link, the platforms, the route, the convoy, the escort
  and the barrier) hooked through `m40.ts` as a leaf module; Director verdict, AI pace and Guard scale hooks; the
  `linked` attack condition; the Hub ride writes its gates into the Intervention record (`S7Ride.pk`, `s8Outcome`).
- Data: seven enemy kits (`formguard`, `batonint`, `sysjammer` now with their own art and kits), the `compact` block of
  `intervention.yaml`, eight Lab rooms in `lab-m40.yaml`, three Hub corridors in `mounted.yaml`.
- Tests: `packages/sim/test/m40d.test.ts` (46), `tests/lint/m40d-text.test.ts`, `apps/game/e2e/m40d.spec.ts`; rules
  version `m40d`; golden replays and `docs/release-manifest.json` re-recorded.
- Art: B3 and B6 imported by `tools/art/import_stage8_m40d.py`; line-up `docs/art/m40d-lineup.png`.
