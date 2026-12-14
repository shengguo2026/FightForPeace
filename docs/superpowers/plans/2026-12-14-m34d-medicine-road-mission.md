# M34d · *The Medicine Road*, the mission and acceptance (0.34.3)

Roadmap row M34d (Medicine Road spec §32.7). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-medicine-road-specification.md` (1.1: §7, §11,
§16.1, §17–§28, §32). Builder review: `docs/review/22-medicine-road-builder-review.md` (checks 6, 7, 10 and 11;
its conditions are closed in the Medicine Road acceptance review (the next free review number; 23 and 24 are the Academy reviews)). Media from Pictures `main` (`APPROVED_VARIANTS.md`,
*The Medicine Road*, "Use" column): the plates (#020–#027), Batch B7 environment layers (#152–#183), Batch B8
portraits, UI, Museum and key art (#184–#194), Batch B9 colourway previews (#195–#199), plus everything M34a
to M34c imported. Rules version `m34d`, version 0.34.3. Every golden replay keeps its hash.

M34d puts the M34b and M34c systems on the route and finishes the case: the five links, the eight encounters
and the boss, both branches, four checkpoints, the live Ledger and grade, results and rewards, the Hub and
Museum records, the Guide card, Highlights and cheats, and acceptance against §28.

## Decisions (builder calls, recorded here)

1. **The stage file (review 22 check 10, lesson P3).** `packages/data/stages/medicineroad.yaml` (stage id
   `medicineroad`) and its beats in `packages/data/encounters/medicineroad.yaml`; `curated.medicine-road`
   becomes `status: available` with `launch: { stage: medicineroad }`. Archive, records, achievements, Museum,
   rewards and spoiler gates are routed through `missionOfStage`; the gate is Stage 5 (a Cheat-Assisted Stage 5
   clear counts). The stage ends on the stage results (AC4). Registry order as fixed in M34b.
2. **Route (§7, §11).** Beats with the M34b convoy legs and anchors:

   | Link | Beats | Checkpoint |
   |---|---|---|
   | Council Medical Dispatch Yard | E1 *Dispatch Test* (Roadblock Builders; clearance tutorial, no case can be lost) | mission start |
   | Forest Switchbacks | E2 *First Bend* (moving defence, Builders and Harriers), anchor, E3 *Cedar Rest Raid* (first Snatcher, Lookout), E4 *Harrier Run* (mounted section with the on-foot fallback) | CP1 *Switchback Secured* |
   | Old Service Tunnel | E5 *Tunnel Breakdown* (wheel repair with Bai Jing, lights, Lookout, controlled snatch; first Tire Iron), E6 *Tunnel Exit Blockade*; branch *Beacon Beyond the Tunnel* after the lights | CP2 *Tunnel Reopened* |
   | Stone Viaduct and Service Turnout | E7 *Viaduct Seizure* (strongest snatch; recovery node; Tow-Chain on Extreme+), E8 *Turnout Repair Siege* (frame repair; Dispatcher on Ultimate; Baton rack); branch *One More Clinic* from the turnout | CP3 *Viaduct Cleared* |
   | Remote Clinic Approach | Luo's demand still, *Road Closure Run* (with the carried bikes), CP4, *Baton Interception*, *Cornered Leader*, custody, delivery | CP4 *Roadmaster Dismounted* |

   Envelopes are §11.1 (solo 3–6, co-op 5–8). Before a Lab enemy fills a beat, the per-beat probe runs without
   cheats at Easy and Medium (lesson AB1).
3. **Branches (§17).** `branch.medicine-road.beacon`: after the lights a side alcove (beacon plate) where the
   heroes defend Fang Guangming through the beacon hold; declining it closes the alcove at CP2.
   `branch.medicine-road.one-more-clinic`: at the turnout the parcel is carried along the footpath plate to the
   Pine Hollow locker (`Deliver` hold); declining it at CP3 records Council delivery. Both: active time excluded
   from Efficiency; both in one eligible run grant *Care Reaches Every Road* and the two Museum exhibits.
4. **Provisions (§16.1).** Medium solo three Congees, two Drinks, two Cakes; co-op one more of each; Easy one more
   of each; Hard, Extreme, Ultimate one, two, three fewer common items; one Lunchbox per active hero before Luo
   on every profile. All in lockers, rest caches, cupboards and route containers, never in the manifest.
5. **Checkpoints and snapshot (§23, review 22 check 11).** CP1–CP4 as above, mission start the fallback before
   CP1. The snapshot carries everything §23.2 lists that exists in the engine (convoy, Ledger, cases with
   carriers and locks, holds, bike records, enemies and custody, Luo's carried record, provisions, tools,
   scenery, score components, active time, Highlights candidates). Restore follows §23.3: nothing reseals,
   refills, rerolls or repeats; bike loss stays.
6. **Grade and results (§18, §24).** The M34a grade reads the live record. Results show the four Ledger parts,
   the incidents with their causes, the components, caps and rank, co-op contributions without a winner, and
   the coda inserts M34a chose. Comparable records need the same difficulty, players, ruleset and mission
   version.
7. **Rewards and achievements (§19).** First valid clear: Credits by difficulty, the Chronicle entry, the
   `museum.medicine-road.clinic-network` case, the music track in Museum listening, *The Delivery Arrives*.
   First A: the *Six-Case Convoy* emblem (`UI-BADGE-SIX-CASE`). First S: the *Clinic Route Patrol* fact and the
   Wardrobe **Coming soon** preview for the four heroes and Lin (B9, §32.5). First Ultimate: the *Road of Care*
   title. Achievements *The Delivery Arrives*, *Care Reaches Every Road*, *Every Seal Intact*, *Guardian of the
   Medicine Road* (`UI-MR-ACH`). Profile-once; Cheat-Assisted keeps completion, Chronicle and base Museum
   access only.
8. **Museum (§24.3).** The clinic-network case (`UI-MR-MUSEUM-NETWORK`), the beacon lens (`-LENS`) and the
   route token (`-TOKEN`) with Sheng Guo's commentary; locked entries show their discovery clues.
9. **Presentation.** Hub card key art `KEYART-MR-CARD` replaces the BL04 still; speaker portraits
   (`NPC-MR-PORTRAITS`, `ENM-LUO-PORTRAIT`, `ENM-LUO-EXPRESSIONS`) join the M34a subtitles; the HUD uses the B8
   icons for the truck, repairs, mechanic, case categories and custody, route states, seals, branches and bikes;
   the secure-anchor summaries of §20.2 are drawn at each anchor. Environments: the B7 layers for the eight
   plates (five links and the two branch places, with the turnout apart from the viaduct), with the tunnel's own floor line (M34a override). Gameplay music switching on the M34a cue map, with
   the stingers at checkpoints, repairs, recoveries, branches and Luo's dismount; ambience beds per link.
10. **Guide, Highlights, cheats (§22, §25).** The *Medical Escort Operations* Guide card and its pause entry. The
    Highlight profile of §22 (six families, at most three, no reward). Cheats as §25.4: `STEADYRIDE` player bikes
    only, `TRUSTYTOOLS` carried integrity only, `FULLPANTRY` never touches cargo, `QUIETCROWD` ordinary density
    only; any cheat makes the run Cheat-Assisted. The *Medicine Road Convoy Drill* stays in M35 (MR-17).
11. **Network (§26).** The mission over local Wi-Fi co-op with host authority for the Ledger, item ownership and
    holds; reconnect at a checkpoint; no new host-migration path.

## Acceptance (§28, the acceptance review)

- **Configurations (§28.1, §32.1).** Every solo hero (Mountain, River, Wind, Fire, Lin Lan) and every unique pair
  (10) complete every mandatory objective and both branches: a bot sweep at Medium with `SAFEHEART` and
  `SOFTERBLOWS` (they prove the route, not balance; AB1) plus the per-beat probes without cheats; all five
  difficulties solo for one hero.
- **Content (§28.2).** Every encounter, role, Luo phase, Ledger state, insert, branch, checkpoint, reward and
  Museum entry is reached in at least one recorded run.
- **Negative proof (§28.3).** Tests that no case can be destroyed, eaten, thrown into unreachable space or lost;
  no vehicle state after the frame repair; no seal heals; no restore improves anything; no score from protected
  people, surrendered enemies or props; the mission is completable with every bike lost and every tool gone.
- **Release gate (§28.4).** The acceptance review records the result against every §28 line and closes the review 22
  conditions.

## Tests

- `packages/sim/test/m34d.test.ts`: the route from E1 to custody solo and co-op; branches taken and declined;
  every checkpoint round trip with each Ledger state; restore invariants; provisions per profile; grade from the
  live record against the M34a table; no score from protected or surrendered actors; bike loss carried into
  Luo's phase; Cheat-Assisted unranked.
- `packages/sim/test/m34d-sweep.test.ts`: the five solo heroes and ten pairs (bot, Medium), deterministic.
- `packages/platform/test/m34d.test.ts`: Hub routing (archive, Museum, rewards, achievements, spoiler gates);
  first-clear, first A, first S fact and preview, first Ultimate; Museum entries and clues; every B7, B8, B9 file
  imported and drawn; cue switching per beat.
- `apps/game/e2e/m34d.spec.ts`: launch from the Hub, the briefing, *Before the Long Road*, play to CP1 with the
  dev skip, jump to Luo, custody, *The Road Reaches Them*, results, leave through `results-village` (AC4).
- Strings: everything on the route, results, Guide card, Highlights, Museum, rewards and clues in three
  languages; prompt-text lint.
- Every golden replay keeps its hash.

## Tasks

- [ ] Stage file and beats; Hub launch and routing (P3); registry order check.
- [ ] Route with convoy legs, compositions, envelopes, per-beat probes.
- [ ] Both branches; provisions per profile.
- [ ] CP1–CP4 and the snapshot; restore invariants.
- [ ] Live grade, results, coda inserts; achievements, rewards, colourway preview; Museum.
- [ ] Environments (B7), key art, portraits and HUD icons (B8), previews (B9); music switching and ambience.
- [ ] Guide card, Highlights, cheats; Wi-Fi co-op.
- [ ] Strings EN/ZH-CN/DE.
- [ ] Acceptance sweep; the acceptance review; tests, rules `m34d`, version 0.34.3, README, lessons, `Guo_tests.md` M34d.
