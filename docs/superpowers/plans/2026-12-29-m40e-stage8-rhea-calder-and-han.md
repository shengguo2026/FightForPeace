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
