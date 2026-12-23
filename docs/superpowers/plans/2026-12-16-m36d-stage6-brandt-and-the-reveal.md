# M36d · Stage 6: Hollis Brandt and the reveal (0.36.3)

Roadmap row M36d (Stage 6 spec §35.8). Spec 1.1: §19, §20, §24.1 (*Leverage Reversed*), §21 co-op rules for the
boss. Builder review: `docs/review/26-stage6-builder-review.md`, check 13.

**Media:** Pictures `main`, `APPROVED_VARIANTS.md`, *Stage 6* ("Use" column):

- Batch B3, Hollis Brandt (#083–#097), with his idle (#010), model sheet and states (#001, #002).
- *The Line Is Cut* stills, already imported in M36a.
- Deng Hao (`NPC-MR-DENGHAO`, `-WALK`) and the Council officer (`NPC-RW-OFFICER-WALK`), reused.

**Versions:** rules `m36d`, version 0.36.3. Builds on M36c. Every golden replay keeps its hash.

M36d builds the Procurement Recovery Marshal's three phases and his live capture. It also places the stage's turn
inside the fight: the withdrawal order, Tomas intercepting the packet, and his fixed escape.

## Decisions (builder calls, recorded here)

1. **Kit and boss (§19).** Kit `brandt`, boss id `hollis-brandt`, with a visible Resolve and Defense bar. He walks
   on `ENM-BRANDT-WALK` (shield) and `ENM-BRANDT-WALK-BATON` (phases 2 and 3).
2. **Phase 1 · *Control the Perimeter* (§19.1).**
   - The compact shield is E5 gear: finite Guard, no regeneration. The phase needs both its Resolve threshold and
     the shield's break (`require: gear`).
   - Standing strings and shield checks (`ENM-BRANDT-SHIELD-A`).
   - Joint-control throw, warned low sweep, committed jumping baton strike, and the ground restraint as an M19
     restraint grab with escape and partner rescue (`-SHIELD-B`).
   - The shield breaks on `-SHIELD-BREAK`.
3. **Phase 2 · *Reclaim the Assets* (§19.2).**
   - Faster baton, throws and an aerial interception (`-BATON-A`).
   - **Weapon recovery:** two warned windows per phase. He moves to a dropped firearm and picks it up with its
     exact remaining rounds (`-RECOVER`), and fires it with a warned line. An interrupted recovery leaves him open
     to a punish.
   - **Disarm counter:** warned. It drops the hero's held weapon at a safe anchor, never deletes it, and never
     takes it out of reach.
   - **Grenade:** at most one standard concussion grenade.
   - No heavy gun (the M36c boundary) and no generated weapons.
4. **Phase 3 · *Cut the Line* (§19.3).**
   - Entry plays the withdrawal order: he pulls out the earpiece and throws it down (`-LINE`). His firearms drop as
     `loose` props, which the heroes can take.
   - His kit: empty-hand control, baton, low attacks, aerial approaches, grounded recovery, counter throws.
   - At low Resolve (candidate 25 %) he makes **one** warned extraction attempt (`-EXTRACT`), a channel toward the
     perimeter gate:
     - interrupted: a major punish window;
     - completed: he repositions and gets a short visible defence. He never leaves and never regains Resolve.
5. **Fairness (§19.4).**
   - No hidden armour and no silent phase refill. Combo Breakers cost visible Defense (`-GUARD`).
   - Anti-infinite rules for launch, wall, ground and co-op relaunch.
   - Throws target one hero, and the partner can interrupt them.
   - No camping a downed hero, and no unavoidable crossfire.
   - Co-op changes target coverage, not phases or the weapon supply.
   - Higher difficulty adds legal feints only.
   - The Terminal's condition changes the scenery and cover only.
6. ***Leverage Reversed* (§24.1).** The Reversal Chain is a small record in the boss state:
   - `armed`: an Exact Block or a legal Counter on the designated setup attack that follows the extraction signal.
   - `deadline`: the earlier of Brandt returning to neutral and 4 s.
   - `set`: a legal interruption of the extraction channel before the deadline.
   - `complete`: a live capture in the same attempt, after any amount of normal combat.

   Further rules:
   - A plain interruption without the setup defence does not count.
   - Expiry needs a new setup defence.
   - In co-op one hero may arm and the other set it; both are credited.
   - Restore clears the chain. Cheat-Assisted, Continued and Party Changed runs record the facts but never award
     it.
7. **Live capture (§19.4, §35.3).**
   - Zero Resolve starts the M33a custody pipeline: restraint (`HERO … RESTRAIN`), then Deng Hao's assessment
     (story actor, `NPC-MR-DENGHAO`), then the handoff to the Council officer (`NPC-RW-OFFICER-WALK`).
   - Brandt confirms the order and the procurement cutout (`-CUSTODY`, subtitle lines; he names neither the Compact
     nor anyone in its circle, §20.3) and walks off escorted (`-CUSTODY-WALK`).
   - Health 0 never completes custody (AA1). Ordinary reinforcements never join (§14.2).
8. **The reveal and the escape (§20, review 26 check 13).**
   - *The Line Is Cut* (M36a stills, LC01–LC03, then the evidence insert) plays at the Phase 3 entry, between the
     withdrawal order and the first exchange. It pauses the fight cleanly, with no live hostile action under way.
   - It is skippable with a localized recap (§29.3).
   - Tomas's escape is shown only in LC03, and the results never attribute it.
   - The run record stores `tomas.escaped = canon` with no cause field.
9. **No boss-phase checkpoint (§22.1).** A defeat in any phase restores Marshal Confrontation (CP7) and restarts
   Phase 1, with the exact pre-boss state: weapons, rounds, food, Defense.
10. **Portraits and expressions.** `ENM-BRANDT-PORTRAIT` and `-EXPRESSIONS` join the M36a subtitles and the boss
    bar. *Leverage Retained* LR01 now has his portrait line.
11. **Lab rooms.**
    - `lab-m36-brandt-1`, `-2`, `-3`: each phase alone, with the carried-boss record for entering a later phase.
    - `lab-m36-brandt`: the whole fight with the reveal and custody.
    - A Lab button arms the chain for testing.

## Phase A scale check (lessons W2, AD1)

- Every B3 sheet against Brandt's idle (1.0 ± 3 %).
- The shield and baton against `PROP-S6-WEAPONS`.
- The escorted walk beside the Council officer.

The line-up picture is a numbered step in `Guo_tests.md` M36d.

## Review 26 conditions met here

Check 13: phases, recovery, disarm, grenade, extraction, chain, fairness, custody, reveal, CP7 restart.

## Tests

- **`packages/sim/test/m36d.test.ts`:**
  - Phase gates: Phase 1 ends only with both the threshold and the shield break.
  - Phase 2: two recovery windows (exact rounds), an interrupted recovery is punishable, the disarm never deletes
    a weapon, at most one grenade, no heavy gun.
  - Phase 3: firearms discarded; the extraction completed, interrupted and never escaping.
  - Every way to arm, expire, set and complete the chain, solo and co-op.
  - The chain cleared on restore, and refused for Cheat-Assisted, Continued and Party Changed.
  - Health 0 never completes custody.
  - Defeat restarts Phase 1 from CP7 with nothing improved.
  - The reveal never starts during a hostile action.
- **`packages/sim/test/m36d-sweep.test.ts`:** the four heroes and the six pairs defeat and capture Brandt (bot,
  Medium), deterministic.
- **`packages/platform/test/m36d.test.ts`:** every B3 file imported and drawn; the portrait lines.
- **`apps/game/e2e/m36d.spec.ts`:** the whole-fight room to custody with the reveal stills, skip and recap.

## Tasks

- [x] `brandt` kit, boss phases, bars.
- [x] Phase 1: shield gear, strings, throw, sweep, jump strike, ground restraint.
- [x] Phase 2: recovery windows, disarm counter, one grenade.
- [x] Phase 3: withdrawal order, discarded firearms, extraction attempt.
- [x] Reversal Chain record and award rules.
- [x] Custody with Deng Hao and the officer; Brandt's lines.
- [x] *The Line Is Cut* at the Phase 3 entry; fixed escape with no attribution.
- [x] CP7 restart rule.
- [x] Portraits; Lab rooms.
- [x] Phase A scale check; line-up picture.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m36d`, version 0.36.3, README, lessons, `Guo_tests.md` M36d.

## As built (0.36.3)

- **Kit and bars.** `packages/data/enemies/brandt.yaml` (kit `brandt`, live custody, gear `brandt-shield` with
  finite Guard 300). The boss bar shows his portrait and his Defense below Resolve.
- **Brandt's rules** are in `packages/sim/src/enemies/brandt.ts` with a small record in the boss state
  (`BossState.brandt`, encoded only in his fight, so every older world and golden replay keeps its hash):
  - Recovery windows: two in Reclaim the Assets, only the compact automatic or the revolver lying on the floor, never
    a gun reserved for a hero. He takes it with its exact rounds, fires warned shots, tosses it when empty and sets
    it down loose after 10 s. A hit during the crouch stops it and leaves him in a 75-frame punish window.
  - The disarm counter (`safeDisarm`) sets the weapon down beside its hero, inside the room, reserved for that hero,
    and never breaks it, even a weapon with no Integrity left.
  - One concussion grenade, thrown underarm on the action's first active frame.
  - Held at the phase floor with the shield up, every hit also wears the shield, so Phase 1 never stalls.
  - Cut the Line: the withdrawal order (90 frames, his firearm dropped loose), then the reveal frame once nothing
    hostile is under way (`calm`: no attack, hold, enemy shot or live grenade, no hero held).
  - One extraction at 25 % Resolve: the signal with the setup attack (Wrist Control), the run to the room's
    `marshal.gate`, a 150-frame channel there. Interrupted: a Stagger Break. Completed: 90 frames of guard where he
    stands; he never leaves and gets no Resolve back.
  - The Reversal Chain: armed by an Exact Block or Counter on the setup attack, deadline the earlier of 4 s and the
    completed channel, set by a hit on the channel, complete with the live capture. `leverageReversed` credits every
    hero who armed or set it and never awards with cheats, a continue, a party change or the Lab button.
- **The reveal and CP7.** `packages/sim/src/stage/marshal.ts`: `revealDue` (the game holds its clock on that frame
  while *The Line Is Cut* plays; a skip shows the localized recap), `marshalCheckpoint`/`restartMarshal` (a defeat
  in any of his Lab rooms restarts from the room's start, Phase 1, nothing improved; the Lab's Restore does the
  same and clears the chain), `recordMarshal` (`tomas: 'canon'` with no cause field, and the chain's state, on the
  Stage 6 run record; encoded only when present). Stage 6 has no beats until M36e, so CP7 is the Lab room's start.
- **Arena worlds take no cheats at creation** (only stages, corridors and rooms do); the sim test sets them with
  `setCheats` as the Lab's Elder's Secrets panel does.

