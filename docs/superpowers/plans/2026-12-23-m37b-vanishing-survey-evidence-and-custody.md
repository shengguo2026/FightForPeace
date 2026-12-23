# M37b · *The Vanishing Survey* evidence and custody in the Combat Lab (0.37.1)

Roadmap row M37b (Vanishing Survey spec §34.10).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-the-vanishing-survey-specification.md` (1.1: §7, §8,
  §9, §10, §12, §14, §16, §24, §34.2, §34.3).
- **Builder review:** `docs/review/28-vanishing-survey-builder-review.md` (checks 2 to 6 and 10).
- **Media:** Pictures `main` (`APPROVED_VARIANTS.md`, *The Vanishing Survey*, "Use" column): the A3 anchors
  (#018–#020), Batch B2 (the 52 hero tool and inspection sheets, #052–#103), the Decoy Carrier's sheets of B3
  (#110–#125), the cases, decoys, tools, tags, provisions and depot and yard objects of B6 and B7.
- **Versions:** rules `m37b`, version 0.37.1. Every golden replay keeps its hash.

M37b is Phase A for the evidence chase (lesson W2): every system that a case, a decoy or a hero's hands go through is
built as data on the existing engine, its art is imported, and both are proved in the Combat Lab with a training
actor and the Decoy Carrier before the rest of the salvage ring uses them (M37c).

## Decisions (builder calls, recorded here)

1. **Survey cases (review 28 reading b).** A candidate is an M34b objective item of class `survey-case` that a hero
   can never pick up: Grab beside it opens the case's hold menu instead (lesson T3; §34.2). Its evidence, custody,
   condition and advances are the M37a record (`applyVs`); the world only holds where it is and who carries it.
   Floor size from the carrier and `INSPECT` sheets (lesson B2): a compact case about knee high, the long Archive
   about an arm long.
2. **Inspect, Mark, Tag (§8, §9).** Three hero holds on the M34b hold system (`HoldKind` Inspect 10, Mark 11,
   Tag 12, appended). Inspect is interruptible without penalty and keeps its progress; a completed inspection writes
   `inspect` and fills the Evidence Tray. Mark is a two-choice confirm after it (Genuine or Decoy, both shown with
   text and shape); the first valid mark is authoritative and the host resolves co-op conflicts by input frame, then
   player index. Tag needs a Verified genuine case on the floor. Each hold plays its `INSPECT` cell; the game draws
   the case at the hands' anchor. Candidates: inspect 1.4 s, mark 0.4 s, tag 1.0 s.
3. **The Evidence Tray (§8, review 28 check 5).** A panel over the game (not a pause) listing every candidate seen:
   its five fields as text and shape icons, the serial plate and the reference picture drawn by the game, the state
   and the mark. Reading it, magnifying it, the screen-reader output and language changes are excluded from active
   time. Every field reads without colour.
4. **The Decoy Carrier (review 28 check 6).** An M36c crew carrier with `carries: survey-case`: a visible pickup
   channel, a carry walk (the compact or the long carry walk, §34.3) with the case's marker above it, a safe drop
   at the fixed marker when interrupted, Rough Transfer as a warned channel at the end of its carry (completed:
   `rough-transfer`, one downgrade). It cannot fight while carrying.
5. **Exits and advances (review 28 reading c).** A beat declares `exits:` (an item exit to the next link, or a
   `relocate` exit inside the link). A carrier reaching an item exit writes `advance` and the case leaves the room;
   a relocate exit moves the case to its authored slot and writes nothing. The next link's beat places every
   advanced case in an authored slot from the record (no extra wave). The Incline beat holds the Terminal Recovery
   Bay (`bay.vanishing-survey.terminal`): a case arriving at count two is placed inside and may not be carried out.
6. **The tools (§16, check 10).** `surveyor-tripod` (medium durability, long reach, every route including the
   wake-up sweep and the grounded hook from cells 4 and 5) and `salvage-pry-bar` (high durability, short, Guard,
   route ender), Grab-only pickups, from `PROP-VS-TOOLS`. Tagged uses (brace a light shutter, open a ring tool crate)
   are M24 E3 tool permissions; a test proves neither touches evidence, condition, custody, seals, tags or civilians.
7. **Hero sheets (check 2).** `TRIPOD`, `TRIPOD-WALK`, `PRYBAR`, `PRYBAR-WALK` and `INSPECT` for all eleven looks
   (the four founders in both outfits, Lin Lan, young Sheng Guo, Liang Zhen), each at its outfit idle's scale
   (lesson AL3), refitted only beyond ±3 %.
8. **Provisions (§24).** The four items, walked over (lesson T3), with their effects as data; the Lunchbox restores
   all three bars.
9. **Combat Lab rooms (`lab-m37.yaml`, appended).** *Depot exercise* (one genuine reference, one decoy, one
   unrelated container), *Read the cases* (Sensor A, B, C and four decoys), *Stop the carrier* (a carrier, a safe
   drop, an exit and a relocation), *Rough Transfer*, *The Bay* (an item at count two), *Tripod and Pry Bar*, each
   solo and co-op.

## Tests

- `packages/sim/test/m37b.test.ts`: the holds write only through `applyVs`; a hero cannot pick up a case; co-op
  conflicts; the carrier's pickup, drop, exit, relocation and Rough Transfer; the Bay; the tools' routes and tagged
  uses; determinism per Lab room.
- `tests/media/m37b.test.ts`: every hero table covers the eleven looks; every sheet's scale.
- `apps/game/e2e/m37b.spec.ts`: the Lab rooms with the Evidence Tray and the tag.

## Tasks

- [ ] Survey-case item class and the three holds; the Evidence Tray.
- [ ] Decoy Carrier with pickup, carry, drop, Rough Transfer.
- [ ] Exits, relocations, advances, the Terminal Recovery Bay.
- [ ] Tripod and Pry Bar; tagged uses.
- [ ] 55 hero sheets, the case, decoy, tool and provision art; scale check.
- [ ] Lab rooms; tests; rules `m37b`, version 0.37.1, `Guo_tests.md` M37b.
