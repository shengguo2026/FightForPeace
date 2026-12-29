# M40b · Stage 8 civilians, Employee Services and the support network in the Combat Lab (0.40.1)

Roadmap row M40b. Spec §5, §6, §11, §12, §15, §20, §27; builder review 34 checks 3, 7, 8, 9. Starts after M40a has
merged and Guo has started M40b.

## Scope

- **Open the Forum Doors.** Authenticate the intervention order; the Council's hollow-diamond marker over marked
  hostiles; ordinary Forum security that surrenders, withdraws or assists on a Council event; two exits released.
- **Hold the Public Atrium.** The public cohort's lifecycle through `applyPk`; three warned route-control pylons (each
  once-only, the first completion Delayed with the alternate route, the second Emergency Assisted with the slower
  extraction); the Jammer's exit indicators as tactical pressure only (review 34 check 3: a test shows the record
  unchanged); solo one channel, co-op two staggered.
- **Protect the Support Corridor.** Three safe partitions restored by hand; the warned *Isolation Lock* and *Emergency
  Re-seal* (each once); the employee cohort; partitions never crush, trap or remove manual access.
- **Wenshou.** Mobile Cover, Objective Interference (a pause), Evacuation Guidance (`VEH-S8-ROBOT-ACTIONS`: extends one
  current interruption window) and Recovery Relay (shortens one hero-performed interaction) on the M24 machine; the
  Atrium and Corridor allocations; disruption, retry and the Jammer's suppression.
- **Property.** The Public and Employee Services ledger; every authored object names its ledger or `exempt`; medical,
  access and emergency assets are protected and never items.
- **Pickups and provisions.** The response staff, security sidearm, compact automatic and concussion capsule on the
  existing sheets (Grab only); the four provisions (walk-over; FULLPANTRY ordinary only).
- **Care Must Continue** with its five steps and rejoin.
- **Lab rooms** in `encounters/lab-m40.yaml`, loaded after the M39 rooms (every earlier arena keeps its index).
- **Art.** Batches B4, B5 and B7 at the M40a scale, defringed (AW5), measured pose by pose (AX5).

## Tests

`packages/sim/test/m40b.test.ts` (every cohort Secure, Delayed and Emergency Assisted from real hostile actions, each
robot effect used, disrupted and suppressed, the property ledger), `apps/game/e2e/m40b.spec.ts`, line-up
`docs/art/m40b-lineup.png`, `Guo_tests.md` section.

## Results (2026-12-29, 0.40.1)

- **Simulation:** `packages/sim/src/shared/m40.ts` and `m40state.ts` run the Lab rooms on the M40a record (`applyPk`): the
  order and its marker, Forum security (withdraw, stand aside, hold an exit), the exits, both cohorts' walk with
  reroutes, three once-only pylons (first Delayed, second Emergency Assisted), the Jammer's exit signs (people wait,
  the record is unchanged: tested), the three partitions with the Isolation Lock and Emergency Re-seal (never closing
  on a body), Wenshou's four effects with disruption, one retry and suppression, the Services ledger with exempt and
  protected assets, and *Care Must Continue* (accept or decline, five steps, rejoin). Solo runs one Compact job at a
  time, co-op two staggered by 90 frames. Rules id `m40b`; golden replays and the release manifest re-recorded.
- **Data:** `encounters/lab-m40.yaml` (8 rooms) loads after every arena of 0.40.0. Stand-in crews `formguard`,
  `batonint`, `sysjammer`; the Telescoping Response Staff and four provisions (walk-over).
- **Tests:** `packages/sim/test/m40b.test.ts` (33), `tests/media/m40b.test.ts`, `tests/lint/m40b-text.test.ts`,
  `apps/game/e2e/m40b.spec.ts`.
- **Art:** `tools/art/import_stage8_m40b.py`; line-up `docs/art/m40b-lineup.png`. People at 296 px from their walk
  cells (scales 0.96 to 1.003), Wenshou's Stage 8 actions at 1.057 of the drive loop, the B5 props and four B7 places
  (entry, atrium, services, care wing), all defringed. Head-width flags left as drawn: Han's custody cell 1 (glasses
  off), the cohort states sheet (different people per cell), Ye Qing's cell 4 (raised arm).
- **Decisions:** the stand-in crews draw with Stage 7 crew art until M40d; the Response Staff uses the hike staff
  poses; Forum security reuses the Stage 7 Forum security sheets; only four of the B7 places are imported (the rest
  come with their encounters). The Reedwater record panel is hidden in the M40 and Stage 8 rooms, as in Stage 7.

### Playtest, first round (Guo 2026-12-29)

- Doors, partitions, cabinets and the care wing door are solid from the back wall to their front
  (`wallSolids`); the Re-seal's work site moved in front of its partition. Lesson AZ3.
- The Formation Guard carries the Suppressor's compact automatic and drops it on giving up. AZ4.
- Every room shows its next step under the title with an arrow or marker (`m40Next`). AZ5.
- Stage 8 places repeat across wide rooms like Stage 7's (the scene seemed stuck). AZ6.
- The Atrium floor's water channel is taken out of the floor picture; the sheltering visitor sits
  on the Atrium bench; doors drawn 1.15 to 1.2 times larger, partitions at full size.

### Playtest, second round (Guo 2026-12-29)

- Foreground occluders out of every Stage 7 and Stage 8 place: pillars, beams, balconies, lamps,
  lanterns and curtains (`tools/art/cut_fg_occluders.py`; box cuts for the Atrium and the
  Support Corridor, which keep their leaves, planter and plant). Lesson AZ7.
