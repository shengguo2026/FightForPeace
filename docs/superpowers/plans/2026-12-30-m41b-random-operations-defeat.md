# M41b · Random Operations, *Defeat*: five acts, the Operation Captain, caches and the ledger (0.41.1)

Roadmap row M41b (expanded game modes spec §5.5 and §19.6: M41a frame and generator, **M41b *Defeat***, M41c
*Safeguard*, M41d records, sharing and acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` §5.5.3 to §5.5.6
  and §19 (review 35, RO-1 to RO-28).
- **Builder review:** `docs/review/36-random-operations-builder-review.md` (reading c: one registry arena per profile).
- **Media:** nothing new; every M41 picture, cue and stinger came with M41a.
- **Versions:** version 0.41.1; rules id `m41b` (operation data now reaches a run, so `OPERATIONS_DATA` joins the
  rules hash). Golden replays keep their hashes (only their rules id was re-recorded).
- **Starts after:** PR 163 (M41a) and Guo's go-ahead (2026-12-30).

## Decisions (builder calls, recorded here)

1. **Registry arenas (review 36 reading c).** `opsRegistryArenas` appends one `ops-arena.<package>.<place>` arena per
   profile after every arena of 0.41.0 (no index moves, lesson G1): the source arena's area, backdrop, the profile's
   width, its scenery inside that width (floor items only from the operation's weapons), no waves, no hazards. The
   manifest's acts are handed to the runner at launch (`WorldOptions.operation`).
2. **The runner (`packages/sim/src/operations/defeat.ts`).** Phases Before, Act, Intermission, Countdown, Done. An act
   queues its units (the captain first in act 5, kits interleaved, the difficulty variant of each kit), lets them in
   from just outside the view on alternating lanes (solo act 1 from the right), at most `pressureCap` on the floor
   (co-op one more) and one every 40 frames.
3. **Acts end** when no unit is left to enter and nobody stands: defeated, surrendered or gone. A knocked-down runner
   or a surrendered body is settled as defeated; a runner stuck on scenery steps around it (as in Reedwater), and one
   still running after 900 frames counts as gone.
4. **Operation Captain.** An ordinary kit with a drawn marker (★ and an orange ring, the act banner names him). When
   he is down the queue is cleared and his escorts withdraw (they flee when they can act).
5. **Intermission (20 s).** Heroes are held; ◀ ▶ move the cache cursor, Attack takes the cache and says ready. Caches
   (Life, Defense, Momentum) after waves 2 and 4; an option that would restore nothing is shown with its reason and
   cannot be taken. The next wave comes when every hero is ready (unanimous), or when the time is up (a hero who chose
   nothing takes the first cache that helps). A 1.5 s countdown follows.
6. **Co-op.** A hero who went down in an act stands up at the intermission with 35 % Health. Every hero down ends the
   operation (*Regroup and Retry*, nothing scored).
7. **Ledger (Defeat half, `ledger.ts`).** Out of 100: Objective 45 (6 for each wave with nobody down, 15 for the
   protected scenery left standing), Combat 25 (Health kept), Efficiency 20 (time against the profile's target time:
   full to 100 %, falling to 0 at 150 %), Difficulty 10. Ranks S 90, A 75, B 60, else C. A cheat-assisted run keeps
   its result without a rank.
8. **Result screen.** *Field Secured* or *Regroup and Retry*, the rank, four lines, the facts (defeated, surrendered,
   withdrew, caches), heroes and seed, **Play this operation again** (the same manifest) and **Back to the board**.
   The pause menu's *Restart* plays the same manifest; *Return to the village* goes back to the board.
9. **Interface.** The act banner (wave n of 5, units left, the captain), the intermission panel per hero, the
   countdown and short call-outs (`apps/game/src/ui/OperationsHud.tsx`); the guide line (lesson AZ5b) for every phase.
10. **Music and sounds.** *Waves of Resolve*: first contact (waves 1 and 2), pressure rising (3), breakpoint (4), final
    wave (5), its intermission bed between waves; *Field Secured* after the last wave and on a cleared result. The
    wave start, wave cleared, cache, captain and retry stingers and the coded `sfx.ops.*` sounds.
11. **Art.** An operation's enemy families come from its manifest, the backdrop from the source arena, the heroes'
    outfit from the package (`artPlan.ts`, `setOpsArt`).
12. **Lab.** The *Operations* panel starts a Defeat operation (1P or 2P, every package, a fresh seed) and ends the
    current wave.

13. **Playtest follow-up (Guo 2026-12-30).** The briefing shows the generated place (a picture of the backdrop the
    arena draws, `tools/art/ops_previews.py` with `tools/art/ops_places.json`) and one still per troublemaker kind (the
    captain first) instead of the duty-room window. The board's **Enemies** row: *From every cleared stage* (default;
    Stage 5's past era now mixes with the others both ways, lifting the era half of RO-1 at Guo's request) or *From
    this place's own stage*. The manifest records the choice (`enemies`); generator version 2 and manifest schema 2
    (nothing is saved before M41d). A disguised troublemaker now counts toward the floor cap.

14. **Board extras (Guo 2026-12-30, 0.41.2).** Three more board rows, recorded in the manifest's `extras`
    (generator version 3, schema 3): *Cover and props* lends up to 3 breakable props (crates, timber, barriers,
    guardrails and the tagged Medicine Road and Stage 6 to 8 props) from cleared places, never protected property;
    *Weapons at the start* lays up to 3 of the operation weapons on the floor; *Mounted troublemakers* lets one lane
    rider (the Reedwater and Medicine Road bikes, the Stage 3 and Stage 5 horses, the Stage 4 bike) replace one unit of
    its role in each of waves 3 to 5, only in places at least 2,880 px wide. Extras stand on free spots away from the
    entries (520 px), the target (300 px) and the place's own scenery. Troublemakers walking into solid scenery now
    step round it in depth, and a still-disguised escort withdraws with the others when the captain is down.

## Tests

- `packages/sim/test/m41b.test.ts`: registry arenas, act sizes and floor caps, co-op, captain and withdrawal, caches and
  their blocks, intermission and readiness, revive, ledger, determinism, and a bot that clears a Defeat operation in
  each of the 10 categories (5 difficulties × solo/co-op) with a stall detector.
- `tests/lint/m41b-text.test.ts`: every line in three languages, no harm, no key names, guide lines start with the
  next step.
- `apps/game/e2e/m41b.spec.ts`: from the board to the result through five waves and both cache intermissions.
