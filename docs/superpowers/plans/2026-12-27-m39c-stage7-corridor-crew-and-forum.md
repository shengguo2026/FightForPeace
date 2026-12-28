# M39c · Stage 7 the corridor, the cleanup crew and the Forum in the Combat Lab (0.39.2)

Roadmap row M39c. Spec §7.3 to §7.7, §10, §14, §25; builder review 32 checks 7 to 9. Starts after M39b has merged and
Guo has started M39c.

## Scope

- **The Council cargo bike** for all fourteen playable looks (56 sheets): finite Stability, safe and voluntary
  dismount, the on-foot path of equal length, the three Pressure Gates (Break the Screen, Clear the Barrier, Stop the
  Credential Transfer) writing the M39a record; `exchangeSetup` chooses the Exchange opening. Bikes never ram people,
  explode, carry evidence or persist.
- **The cleanup crew.** Archive Suppressor, Witness Grabber, Shield Escort (finite Guard), Technology Disabler (its
  closed list of eligible targets), Erasure Specialist, Counter-Intelligence Captain (one interruptible coordination
  command) and the credential courier, with surrender and group custody; the formation caps of spec §10 per difficulty,
  one objective, one ranged aim and one specialist action solo, two staggered co-op; specialists never overlap.
- **Forum security.** Neutral by default; on the Council's authenticated order each guard withdraws, surrenders or
  assists; never a target and never counted. Kong Rui orders the step back.
- **Lifts and carts.** Deterministic pallet lifts and freight carts with safe cover and tagged redirects, no free
  driving and no harm to protected people.
- **The Strategy Index.** The archive lift handshake; completed interference forces the longer manual route and a time
  debit, never a loss.
- **Lab rooms** appended to `encounters/lab-m39.yaml`.
- **Art.** Batches B2, B4 and B7 at the M39a scale.

## Tests

`packages/sim/test/m39c.test.ts` (the corridor mounted and on foot with 0 to 3 gates, each role in arena scenarios,
the formation caps, the Forum separation, the handshake interrupted), `apps/game/e2e/m39c.spec.ts`, line-up
`docs/art/m39c-lineup.png`, `Guo_tests.md` section.

## Results (2026-12-28)

Built on branch `claude/project-thread-dyxvyu` after M39b (PR 146).

- **Corridor.** `pursuit-s7` *Intercept the Cleanup Convoy* on the new `cargo-bike` mount (a `dismount` mount:
  Stability at zero sets the hero down safely), `packages/sim/src/mounted/s7ride.ts` (tag `0xc8`): the courier rides
  ahead, holds his case out at the transfer gate's reader, and arrives at the Exchange whatever happens. The three
  Pressure Gates each succeed once, by a legal mounted move (not a hop or a lean) reaching the gate's target, or on foot
  by holding Interact at the gate's marked control (two heroes at one control are one hold). Each writes `gate` in the
  M39a record through `applyHl` (source `hero`); `s7Setup` gives `denied`, `barrier` or `reinforced`. A hero may step
  off voluntarily by holding Interact at the slowest pace.
- **Crew.** The seven kits draw their own B4 sheets: Archive Suppressor (warned aim with a compact automatic, three
  rounds), Witness Grabber, Shield Escort (a safety panel with finite Guard 200, front), Technology Disabler, Erasure
  Specialist, Counter-Intelligence Captain and the Credential Courier. Their ids did not change; their actions did.
- **Formation** (`packages/sim/src/shared/m39c.ts`): standing hostiles beyond 4/5/6/6/6 solo and 6/7/8/8/8 co-op are
  reserves that never commit or take a job; one ranged aim solo, two co-op on different heroes and 60 frames apart.
- **Forum security and Kong Rui** are never bodies: no attack reaches them and none is counted. The Council's order to
  Kong Rui (a 60-frame hold) sends each guard to withdraw, surrender or assist; Kong Rui steps back last.
- **Lifts, carts and barriers.** A pallet lift cycles down, rising, up (a cover surface), lowering and never rises
  onto anyone; an automatic cart drives its track and stops for anyone ahead (never a push); a hero calls its tagged
  redirect at the dispatch control, taken at its next return to the start. A Disabler's signal box pauses one (a hero
  resets it by hand) or switches a barrier once.
- **Captain** (Ultimate): one interruptible command each; done, every waiting crew job may start at once.
- **Strategy Index.** The handshake hold keeps its progress; a Suppressor's completed corruption forces the longer
  manual route and adds the time debit.
- **Lab rooms.** `lab-m39-crew`, `-formation`, `-forum`, `-freight`, `-index`, `-captain` (Ultimate), appended after the
  M39b rooms; the corridor is in the Lab's corridor list.
- **Art.** B2 (56 cargo bike sheets for 14 looks), B4 (the crew's role sheets) and B7 (vehicles, imported in M39b),
  `tools/art/import_stage7_m39c.py`, line-up `docs/art/m39c-lineup.png`. The cargo bike sheets load with the Stage 7
  rooms (`hero.<id>.s7`), not with the hero.
- **Tests.** `packages/sim/test/m39c.test.ts` (27), `apps/game/e2e/m39c.spec.ts` (4). Every golden replay keeps its
  hash; rules `m39c`.

### Decisions

1. **Forum security** is drawn from NPC-S7-FORUMSEC (Kong Rui's sheet) and NPC-S7-FORUMSEC-WALK for every guard; the
   portraits stay Kong Rui's.
2. **The gate targets** on the corridor are the Shield Escort's screen (ENM-ESCORT-SCREEN 0, broken 3), the cleanup
   barricade (PROP-S7-BREAK-A 3, broken) and the courier himself at the reader; the reader post is a greybox.
3. **Reserves** show a hollow diamond over their heads, so the player can see who waits behind the cap.
4. **The courier leads by 560 px** so he is on screen ahead of the riders.
