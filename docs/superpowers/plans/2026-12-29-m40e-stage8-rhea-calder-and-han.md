# M40e · Stage 8 Rhea Calder and Han in the Combat Lab (0.40.4)

Roadmap row M40e. Spec §10, §11, §14, §16, §17, §19, §27; builder review 34 checks 5, 7, 10. Starts after M40d has
merged and Guo has started M40e.

## Scope

- **Secure the Command Floor** and **End the Withdrawal.** The command formation, three controls, noncombatant exits,
  the inherited escort made inert; Han's two warned custody-record destruction attempts (each a Custody Incident Ledger
  entry) and his untargetable fixed transition; completion clears every add and opens Rhea. The Command robot allocation.
- **Rhea Calder.** *Vector Authority* with the three wearables (each break one stagger and one removed benefit, never
  required); *Baton Directive* at the Resolve threshold with the non-pickable baton and one warned disarm; *Last Order*
  with the baton removed and surviving functions disconnected, the warned desperation grab with co-op rescue; the three
  designated answers; non-QTE disarm, assessment, restraint and live custody. No mid-fight checkpoint: a Phase 1
  restart copies the pre-attempt record back (review 34 reading c).
- **The boss allocation** (Cover and Relay only) spanning the three phases, and Rhea's one warned suppression.
- **Han's live custody** after Rhea's (`order`).
- **Music.** The `vector.*` states and the phase and Resolve stingers wired to the fight.
- **Art.** Batch B2 at the M40a scale.

## Tests

`packages/sim/test/m40e.test.ts` (each phase and the whole fight to custody solo and co-op, a restart clearing the
answers and restoring the allocation, Han's entries), `apps/game/e2e/m40e.spec.ts`, `Guo_tests.md` section.

## Results

- Sim: `packages/sim/src/shared/m40e.ts` (the command floor, Han's attempts, transition and custody, the withdrawal and
  Rhea's held wave, Rhea's record facts: wearables, the shortened transition, Last Order's disconnect and baton removal,
  the disarm, the answers through the `defenseHooks` leaf, her suppression) hooked through `m40.ts`; `boss.ts`,
  `stage2.ts`, `ai.ts` and `encounter.ts` call it only when `world.m40.e` exists; the `pkRecord` world option (and
  `rheaAnchor`) restarts her fight from the pre-attempt record.
- Data: `rhea.yaml` (three phases, three wearables, the three designated answers), the `command`, `withdrawal` and
  `rhea` room parts and preset `leaders` in `generate.ts`, seven Lab rooms in `lab-m40.yaml`; M40d's four kits frozen.
- Tests: `packages/sim/test/m40e.test.ts` (23), `tests/lint/m40e-text.test.ts`, `apps/game/e2e/m40e.spec.ts`; rules
  version `m40e`; golden replays and `docs/release-manifest.json` re-recorded.
- Art: B2 and the command floor and chamber backdrops imported by `tools/art/import_stage8_m40e.py`; line-up
  `docs/art/m40e-lineup.png`; Rhea's poses in `sprites.ts` (`rhea()`).
- Music: `rheaMusic` plays `mus.stage8.vector` (authority, baton, last-order, custody) in her rooms.
