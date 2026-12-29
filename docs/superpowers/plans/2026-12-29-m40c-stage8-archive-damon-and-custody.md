# M40c · Stage 8 archive, Damon and the custody ledger in the Combat Lab (0.40.2)

Roadmap row M40c. Spec §7, §15, §17, §18, §27; builder review 34 checks 4, 5, 9. Starts after M40b has merged and Guo
has started M40c.

## Scope

- **Preserve the Physical Record.** Three physical archive groups, warned relocation and inventory actions spending the
  Physical Record token through `applyPk`; transfer to Council custody; records never become weapons or environment.
- **Hold the Data Spine.** Three backup nodes with slower manual fallbacks, the manual transmission path, deletion
  spending the Backup Set or Transmission Index; the Spine robot allocation.
- **The special recovery** on the `special-recovery` refusal (review 34 reading b): the encounter boundary restored with
  the record unchanged, time and resources kept, the room's clocks restarted (lesson AV2), no farming.
- **Accounts for Every Victim** with its six steps, the three indestructible folios and rejoin.
- **Damon's Last Transaction.** Damon as an untargetable noncombatant (Tomas rule) with the three warned actions:
  index deletion (the Transmission Index or a repeat), asset-key transfer (the Custody Incident Ledger entry), suite
  sealing (efficiency only); his protection defeated, the suite opened lawfully, non-QTE live custody.
- **The Archive and Leader Custody Reviews** played at their boundaries from the M40a sequences.
- **Property.** The Archive and Data Preservation ledger.
- **Art.** Batches B4 and B7 at the M40a scale.

## Tests

`packages/sim/test/m40c.test.ts` (every archive condition and the special recovery from real hostile actions, Damon's
three actions interrupted and completed, the custody ledger rising above zero, lesson AX7), `apps/game/e2e/m40c.spec.ts`,
`Guo_tests.md` section.

## Results

- Six Lab rooms in `packages/data/encounters/lab-m40.yaml` (`lab-m40-archive`, `-spine`, `-recovery`, `-accounts`,
  `-damon`, `-damon-quick`), played by `packages/sim/src/shared/m40c.ts` (a leaf module: m40.ts hands it its rules) on
  the M40a record. Rules version `m40c`; golden replays and `docs/release-manifest.json` re-recorded.
- `packages/sim/test/m40c.test.ts` 48 tests (every archive condition from real hostile actions, the special recovery
  keeping the record byte for byte, Damon's three actions stopped and completed, the custody ledger above zero, the
  vault's six steps and the decline, determinism and snapshots of all six rooms, the back-wall solids).
- Drawing in `apps/game/src/scenes/m40cView.ts` (props, Damon's suite, custody and escort sheets, the "Next:" line, the
  record panel); text in `strings.m40c.ts`; the Lab plays the Archive Review (spine room) and the Leader Custody Review
  (Damon rooms) when the room clears. Art B4 and B7 places by `tools/art/import_stage8_m40c.py`.
