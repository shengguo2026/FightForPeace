# M39b · Stage 7 evidence, witnesses and Wenshou in the Combat Lab (0.39.1)

Roadmap row M39b. Spec §5, §6, §8, §9, §12, §25; builder review 32 checks 3 to 6. Starts after M39a has merged and Guo
has started M39b.

## Scope

- **The three ledgers.** The lifecycle with warned erasure channels (Archive Suppressor, and the Erasure Specialist's
  acceleration on Extreme and Ultimate, never past Essential Core); a completed erasure lowers integrity through
  `applyHl`; the `core` refusal restores the last anchor (review 32 reading b); the safe review screen compares ids,
  timestamps, signatures, routing and custody with no timer and no guessing; neutral names until authentication.
- **Protected Transfer.** The three mandatory groups and the supplemental group (Voices Behind the Door) with their
  route controls, the authored alternate and emergency routes on the first and second completed Witness Grabber
  action, the Wayfarer and Council handoff and the Council Safe lock. People have no Health and are never grabbed.
- **Wenshou.** The three effects on the M24 machine (Mobile Cover, Objective Interference as a pause, Reserve Delay),
  one allocation per supported encounter, the approach, one retry after the first disruption, consumption, and the
  Disabler's temporary suppression of an active effect.
- **Property.** The three exclusive ledgers; every authored object names one ledger or `cleanup`; cleanup objects go
  `Intact → Damaged → Broken` and may yield one safe fragment; one cluster counts once.
- **Pickups and provisions.** The control baton, compact sidearm (one magazine), compact automatic and concussion
  device on the existing sheets (Grab only); the four provisions (walk-over; FULLPANTRY excludes the box).
- **Tomas's handover** in-engine at the Forward Office (the handover sheet and the escorted walk).
- **Lab rooms** in a new `encounters/lab-m39.yaml`, loaded after the M38 rooms (every earlier arena keeps its index).
- **Art.** Batches B5 to B8 at the M39a scale.

## Tests

`packages/sim/test/m39b.test.ts` (every erasure interrupted and completed, the restore, every group Protected,
Disrupted and Emergency Extracted, each robot effect used, disrupted and suppressed, every property ledger state),
`apps/game/e2e/m39b.spec.ts`, line-up `docs/art/m39b-lineup.png`, `Guo_tests.md` section.

## Results (2026-12-28)

Built on branch `claude/project-thread-ylhtxm` after M39a (PR 145).

- **Record in the arena.** `packages/sim/src/shared/m39.ts` (state and encoding in `m39state.ts`, tag `0xb9`, encoded
  only in a room with a `hidden` part, lesson P2). Every change goes through `applyHl` by its listed source; the crew's
  source is its kit id (`suppressor`, `grabber`, `disabler`, `eraser`, variants included).
- **Lab rooms.** `lab-m39-ledger`, `-records`, `-core`, `-eraser` (Extreme), `-witnesses`, `-routes`, `-wenshou`,
  `-property`, `-handover`, loaded after every arena of 0.39.0. The loader refuses unknown ids, a record twice, an
  erasure without its record, routes that end together, the Silas allocation (M39d), a cluster with two owners, a
  breakable with no owner, a protected cleanup object and an unprotected ledger object.
- **Tests.** `packages/sim/test/m39b.test.ts` (34), the loader in `packages/data/test/data.test.ts` (4),
  `tests/media/m39b.test.ts` (9), `apps/game/e2e/m39b.spec.ts` (4). Every golden replay keeps its hash.

### Decisions

1. **Crew stand-ins.** The four roles are Lab kits drawn as the Pressed Recruit (`art: recruit`, no weapons) whose ids
   are the record's sources; M39c replaces their art and AI with the B4 role sheets without renaming them.
2. **Wenshou is its own small machine,** not the M24 support station: the station's single fixed effect and refusal
   rules did not fit three effects per allocation, a disruption on the approach and a retry. It reuses the M24 cover
   surface (a solid surface with its own id, `WENSHOU_COVER_ID`) and the encounter's wave hold.
3. **Objective Interference** pauses the working evidence or civilian job nearest Wenshou, or the first to start while
   it runs (one job, never cancelled); **Reserve Delay** holds the next wave for 600 frames.
4. **Essential Core in the Lab** restores the room's own start (its preset record, people and Wenshou placed again,
   the heroes back at the start, every room timer restarted, lesson AV2). M39e anchors at the stage's checkpoints.
5. **Records on screen** stand where they are kept: the Acquisition Ledger in the consultancy filing cabinet, the
   Operations Register in the route-history mirror unit, the Strategy Memorandum at the Forum catalogue desk (B8).
6. **The supplemental group** is supported by the room data like the mandatory three; its branch (M39e) places it.
7. **Breakable sheets** PROP-S7-BREAK-A and -B are cut into three state sheets (lesson AV3); a breakable tagged
   `s7-breaka-<cell>` draws Intact, Damaged (Loosened or Critical) or Broken.
8. **Backdrops.** The four layers of all twelve Stage 7 places are imported now (lesson AT4); each M39 Lab room
   stands on one (`S7_ROOM_AREA`).
