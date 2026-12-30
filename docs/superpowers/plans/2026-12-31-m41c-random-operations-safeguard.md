# M41c · Random Operations, *Safeguard*: protect a person or object until the responders take over (0.41.3)

Roadmap row M41c (expanded game modes spec §5.5 and §19.6: M41a frame and generator, M41b *Defeat*, **M41c
*Safeguard***, M41d records, sharing and acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` §5.5.3 to §5.5.6
  and §19.3 (review 35, RO-1 to RO-28).
- **Media:** nothing new; every M41 picture, cue and stinger came with M41a. The briefing's *You protect* stills
  (`apps/game/public/art/shell/ro-target-<id>.webp`) are cut from the approved target sheets by
  `python3 tools/art/ops_previews.py targets`.
- **Versions:** version 0.41.3; rules id `m41c`; generator version 4 (manifest schema stays 3). Golden replays keep
  their hashes (only their rules id was re-recorded).
- **Starts after:** PRs 164 and 165 (the Defeat board options) and Guo's go-ahead (2026-12-30: "Please start M41c with
  all of your suggestions").

## Decisions (builder calls, recorded here)

1. **Targets as data.** The four people and four objects of `operations.yaml` (`targets:`), each with its sheet and
   ladder: person Secure → Strained → Critical → Emergency evacuation; object Stable → Damaged → Critical → Lost. The
   generator picks a target whose tags fit the place.
2. **Runner (`packages/sim/src/operations/safeguard.ts`).** Reuses the Defeat runner's helpers (queue, entries,
   settle, step-around, stand-up) with its own phases: phase 1 *Establish the Perimeter*, phase 2 *Protection
   Pressure* (entries spread over the extraction, which fills in 240 s; the phase ends when it is full and nobody
   stands), phase 3 *Secure the Transfer*, then the transfer (the responders walk in, care, walk off) and Done.
   No intermissions; a downed co-op partner stands up between phases. The heroes start on both sides of the target.
3. **Warned objective channel.** Every objective-attacker kit can walk to the target and work on it for `tell` (5 s):
   ring, line, progress mark, the tell written out and the warning sound (lesson AA5). One at a time solo, two in
   co-op with a 2 s stagger. A hit, grab or knockdown interrupts it (counted); a completed channel costs one band,
   clears the other channels and starts a 25 s grace. The attacker then cools down for 15 s.
4. **SAFEPASSAGE** stops the ladder at Critical (spec §10); the run is Cheat-Assisted.
5. **Stabilization.** Once per operation, offered in phase 2 from half the extraction (or in phase 3) while the target
   is one or two bands down: hold Grab / Interact within reach of the target for 2.5 s; a hit ends the hold. One band
   better.
6. **Lost.** The last band ends the operation at once (*Emergency evacuation* for a person, *Lost* for an object):
   nothing scored. Every hero down: *Regroup and Retry*.
7. **Ledger (Safeguard half).** Objective 45 by the final band (45 / 30 / 15), Combat 25, Efficiency 20 (warned attacks
   stopped of those begun), Difficulty 10. Ranks S 90, A 75, B 60.
8. **Scene.** `apps/game/src/scenes/opsGuardView.ts`: the target's condition poses (being steadied while held, relieved
   after a stabilization, greeting the responders), the extraction post (lit when ready), perimeter posts after phase 1,
   the stabilization kit, warned channels, hold rings, the responders' walk, care and walk off (presentation walkers).
9. **Music.** *Until Help Arrives*: Perimeter (phase 1), Threats (first half of the extraction), Hold the Line (second
   half), Extraction (phase 3 and the transfer); *Safe Transfer* on the result; the board loop after a loss.

## The Defeat board options in Safeguard (Guo, 2026-12-30)

10. **Enemy origin** and **Weapons at the start** work as in Defeat.
11. **Cover and props** never stand on the way out: the stretch between the target and the extraction post, plus
    300 px on each side, is kept clear (`opsOnWayOut`). Cover also keeps off the target, as in Defeat.
12. **Mounted troublemakers** only in wide places (2,880 px or more), one per phase from phase 2.
13. **Rider rule around the target** (replaces "never straight through the target"). Aiming is unchanged: the rider
    marks the hero's line with the same warning. On the target's line (the target's half depth plus the rider's lane
    width) the rider keeps that line only when the hero stands between it and the target with room to brake; the pass
    then brakes and turns `brakeGap` (220 px) before the target, so the hero can be hit and the target never. When the
    hero stands right next to the target there is no room to brake, so the rider takes the nearest free line beside the
    target on the hero's side; the hero is safe from that ride but troublemakers on foot still come. The target's line
    is therefore never a lasting safe spot.

## Tests

- `packages/sim/test/m41c.test.ts`: set-up, phases to Safe Transfer, the ladder and SAFEPASSAGE, Lost, channel counts
  and co-op stagger, stabilization, cover off the way out, riders from phase 2 in wide places, the rider rule (keep,
  brake, nearest free line), the transfer steps, the ledger, determinism, and a bot run for each difficulty and player
  count with SAFEPASSAGE and a stall detector. Bot runs while tuning (before the extraction went to 240 s): with
  SAFEPASSAGE 40 of 40 cleared; without it solo 17 of 20 and co-op 20 of 20.
- `tests/lint/m41c-text.test.ts`: every line in three languages, no harm, no key names, guide lines start with the
  next step.
- `apps/game/e2e/m41c.spec.ts`: board to briefing (*You protect* picture loads), Start, the Safeguard panel, phases,
  responders, *Safe Transfer*; and a lost target without a rank.

## Not in M41c

- Hero-specific stabilization poses and an enemy wind-up pose during the channel: the hero shows the shared channel
  pose and the attacker stands facing the target; the ring, line and mark carry the warning.
- Saving, codes, the archive and rewards (M41d).
