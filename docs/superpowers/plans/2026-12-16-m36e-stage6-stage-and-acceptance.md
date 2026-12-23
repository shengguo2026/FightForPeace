# M36e · Stage 6 *The Price of Leverage*, the stage and acceptance (0.36.4)

Roadmap row M36e (Stage 6 spec §35.8). Spec 1.1: §5–§7, §8–§14 on the route, §21–§33. Builder review:
`docs/review/26-stage6-builder-review.md`, checks 6, 10, 12, 15 and 16. Its conditions are closed in the Stage 6
acceptance review (the next free review number).

**Media:** Pictures `main`, `APPROVED_VARIANTS.md`, *Stage 6* ("Use" column):

- the plates (#021–#029);
- Batch B10, environment layers (#169–#204);
- Batch B11, interface, achievements, Museum and key art (#205–#218);
- Batch B12, outfit previews (#219–#230);
- everything M36a to M36d imported.

**Versions:** rules `m36e`, version 0.36.4. Every golden replay keeps its hash.

M36e puts the M36b to M36d systems on the route and finishes the stage:

- the six links, nine encounters, two branches and seven checkpoints;
- the live ledgers and score, results and rewards;
- the Museum and Chronicle, Guide, Academy package and cheats;
- the network and integrity paths;
- acceptance against §33.

## Decisions (builder calls, recorded here)

1. **The stage file (review 26 check 16, lesson P3).**
   - `packages/data/stages/stage6.yaml` gets its beats; the arenas go in `encounters/stage6.yaml`. The status
     becomes `available`.
   - The gate is a Stage 5 canonical clear.
   - Archive, records, achievements, Museum, rewards and spoiler gates are routed and tested.
   - The stage ends on the stage results (AC4).
   - `stage6` joins `SUSPEND_STAGES`.
2. **Route (§5.3, §8–§14).** The route is streamed, with 20–40 s traversal spaces between links and no loading
   screen.

   | Link | Beats | Checkpoint |
   |---|---|---|
   | Renewal District Briefing | *Morning of Renewal*, the briefing, the interactive district walk (Tang and Yao at work, provisions shown) | stage start |
   | Modern Transport Bridge | E1 *Open the Crossing* (three corridors; Strikers, one Shield), E2 *Hold the Bridge Controls* (three attempts), the courier's escape | CP1 *Bridge Response* |
   | Bridge exit and service road | the pursuit, three Pressure Gates, the on-foot fallback | CP2 *Pursuit Launch* (at its start) |
   | Solar Service Yard | E3 *False Maintenance* (courier, jammer if allowed, three sabotage actions, courier captured), branch *Keep the Current* | CP3 *Solar Departure* |
   | Charging and Logistics Concourse | E4 *Break the Hijack* (forecourt with the parked bikes, three rigs, carts), the hall (bikes park), E5 *Secure the Freight Spine* (Shields, Gunners, Strikers, the two cargo groups) | CP4 *Logistics Secured* |
   | Robot Maintenance Bay | E6 *Clear the Evacuation Line*, branch *Every Helping Hand*, E7 *Hold the Service Gate* with Tieniu | CP5 *Maintenance Secured* |
   | Recovery Terminal and Village Perimeter | E8 *Break the Extraction Line* (loads, heavy gun, clamp), CP6, E9 *Preserve the Record*, CP7, Brandt, custody, *Leverage Retained* | CP6 *Recovery Interior Entry*, CP7 *Marshal Confrontation* |

   - Encounter shape (§5.2): three short transitions (E1, E3 opening, E6), four standard formations (E2, E4, E7,
     E9), and two set pieces (E5, E8).
   - Compositions come from the M36c patterns within the director caps.
   - Before a Lab enemy fills a beat, the per-beat probe runs without cheats at Easy and Medium (lesson AB1).
3. **Branches (§10.2, §12.2).**
   - Signposted before their exit, confirmed before they are left behind, and reconnecting forward.
   - *Keep the Current* opens off the Yard. *Every Helping Hand* opens off the evacuation line.
   - Both are optional; neither is needed for S.
   - Each pays up to 2,500 bonus points and its preservation result.
4. **Provisions (§25.2).** Placed exactly:
   - Bridge: one Wrap.
   - Solar: one Broth, plus one Gel only after *Keep the Current* succeeds.
   - Logistics: one Gel and the post-hall Wrap.
   - Maintenance: one Wrap and one Broth.
   - Terminal approach: one Gel.
   - Pre-boss: the Balanced Village Meal.
   - Co-op: two portions of each. Difficulty tunes values only.
5. **Weapons on the route (§17).**
   - Revolvers and automatics come from defeated Gunners and at fixed placements in the Concourse and apron.
   - Grenades: one in the Concourse hall, one on the apron.
   - The heavy gun once on the apron.
   - Ammunition carries exactly between links and through every checkpoint. Bikes are stowed while weapons are
     held (E10).
6. **Checkpoints and snapshot (§22, review 26 check 15).**
   - The seven anchors carry everything §22.2 lists that the engine holds: heroes, loadouts, weapons and rounds,
     food, bikes, ledgers and causes, branches, robot states, carts, breakables, cargo, Collateral Care, enemies
     and permissions, timers, loads, pressure record, Brandt, score, difficulty, players, integrity.
   - Restore never repairs, refills, rerolls, duplicates, reverses or improves anything.
   - Suspend Stage makes one record at an anchor, which is consumed on resume.
   - Continue marks *Continued*. Restart starts fresh.
7. **Network and integrity (§22.4).**
   - Local Wi-Fi co-op with host authority for ledgers, pressure, robot and loads.
   - A disconnected client goes to protected standby, and a bounded reconnect restores exact ownership.
   - The host may confirm solo continuation, which marks **Party Changed** at once. The integrity class is new: it
     keeps canon, Stage 7 access, difficulty access, mandatory records and catalogue visibility, and removes
     score, rank, Credits, achievements, emblem, title and leaderboard.
   - Rejoin happens only at an anchor and cannot restore eligibility.
   - The Archive records the pair, the disconnect, the confirmation, the rejoin and the time under each player
     count.
8. **Score, results and rank (§23).**
   - The M36a grade reads the live record.
   - Results show the five assets with their causes, the optional results, cargo, loads, pressure, Collateral
     Care, the five categories, the branch bonus and the rank (S to D), and co-op contributions without a winner.
   - Leaderboards are kept per difficulty, player count, hero or pair, loadout and integrity. Clear time breaks
     ties only.
9. **Achievements and rewards (§24).**
   - The eight §24.1 achievements (`UI-S6-ACH-A`, `-B`), none needing co-op.
   - First canonical clear (any integrity): the M36a unlock facts, the mandatory Chronicle and Museum records, the
     difficulty steps, and the free Stage 6 default recorded.
   - First eligible clear: Credits by difficulty; the two families recorded; the Wardrobe **Coming soon** previews
     (B12).
   - First eligible A: the bridge-and-sun emblem (`UI-BADGE-BRIDGE-SUN`).
   - First eligible S: the *Guardian of the Renewal* title.
   - Cheat-Assisted and Continued keep access, catalogue and mandatory records only.
10. **Museum and Chronicle (§26).**
    - *The Abandoned Instrument* (`UI-S6-MUSEUM-INSTRUMENT`): six localized fields, the three source classes, and
      no Compact name.
    - *Power in Balance* (after *Keep the Current*).
    - Old Helper (after *Every Helping Hand*).
    - *Renewal through Cooperation* (both).
    - Galleries for the §26 list from the imported art, music and sounds.
    - Missed optional content can be recovered by replaying.
    - The Chronicle notes that Tomas took a fragment the patrol cannot authenticate.
11. **Guide, Academy and cheats (§27, §28, §35.5).**
    - The *Infrastructure Defense Operations* Guide card and its pause entry.
    - `academy.stage6` on the M35 course tags *(M35)*: lessons 1–4 open with the stage, lessons 5–6 after the
      clear. They run in the M36 Lab rooms with training actors, pay Credits like the other packages, and have
      three languages with key and pad diagrams.
    - Cheats as §28: `STEADYRIDE` covers player bikes only; `SAFEPASSAGE` shows *Not Applicable in This Stage*;
      `FULLPANTRY` excludes the meal and the branch Gel. Any code makes the run Cheat-Assisted.
12. **Highlights (§31).** None in the story stage: no toggle, no detector, no capture. A test proves it. Replay
    bookmarks exist for a Protected Bridge, robot preservation and Brandt's capture.
13. **Presentation.**
    - Environments: the B10 layers for the nine plates.
    - Key art `KEYART-S6-TITLE` on the stage select.
    - The HUD uses the B11 icons: assets, states, pursuit and bikes, robot, arms, cargo and loads.
    - Gameplay music switching on the M36a cue map, with stingers at the M36a moments.
    - An ambience bed per link. Music ducks under alarms, firearm cues, Stability warnings, robot confirmation,
      the extraction warning and speech (§30).
    - Reduced motion, flash, shake and particles change nothing in the simulation.

## Acceptance (§33, the acceptance review)

- **Configurations (§33.1).**
  - The four solo heroes and the six pairs complete every mandatory objective and both branches: a bot sweep at
    Medium with `SAFEHEART` and `SOFTERBLOWS` (proving the route, not balance; AB1), plus the per-beat probes
    without cheats.
  - All five difficulties solo for one hero.
  - Standard, Open, Assisted, Cheat-Assisted and Continued; same-device and local Wi-Fi co-op.
- **Content.** Every encounter, role, specialist, Brandt phase, ledger state, preservation result, cargo and load
  state, pressure count, robot state, weapon state, insert, branch, checkpoint, reward, Museum entry and integrity
  path is reached in at least one recorded run.
- **Negative proof (§33.2).** Tests show that none of the following can happen:
  - a civilian is hurt or mandatory evidence lost;
  - the bridge collapses;
  - a ledger is downgraded by an incidental source;
  - warnings overlap impossibly;
  - a firearm attacks off screen or without end;
  - an infinite loop of combat, environment or co-op;
  - equipment goes missing, is duplicated or is stolen for good;
  - a bike softlock, or mounted play is required to finish;
  - a robot completes an objective;
  - the heavy gun enters the boss arena;
  - Brandt dies, escapes or skips a phase;
  - Tomas's escape is blamed on the player;
  - the Compact is named early;
  - an optional or co-op gate on S, canon, progress or mandatory records;
  - cheat rewards;
  - Story Highlights;
  - save, replay or import duplication;
  - accessibility settings change the simulation.
- **Release gate.** The acceptance review records the result against every §33 line, closes the review 26
  conditions, and lists zero open Critical or High defects.

## Tests

- **`packages/sim/test/m36e.test.ts`:**
  - the route from the district walk to custody, solo and co-op;
  - branches taken and declined;
  - every checkpoint round trip with each ledger, cargo, load, pressure, robot and bike state;
  - the restore invariants;
  - provisions per profile;
  - the grade from the live record against the M36a table;
  - Party Changed and Cheat-Assisted unranked (Continued ranked, Guo 2026-12-23);
  - the heavy-gun boundary;
  - the fixed escape.
- **`packages/sim/test/m36e-sweep.test.ts`:** four solo heroes and six pairs (bot, Medium), deterministic.
- **`packages/platform/test/m36e.test.ts`:**
  - Hub and stage-select routing (archive, Museum, rewards, achievements, spoiler gates, unlock facts);
  - first clear, first A, first S;
  - previews; Museum entries and clues; Academy package and gates;
  - every B10, B11 and B12 file imported and drawn;
  - cue switching per beat; Suspend; no Highlights.
- **`apps/game/e2e/m36e.spec.ts`:** launch from the stage select, the briefing, *Morning of Renewal*, play to CP1
  with the dev skip, jump to CP7, the reveal, custody, *Leverage Retained*, results, and leave through
  `results-village` (AC4).
- **Strings:** everything on the route, results, Guide, Museum, Academy, rewards and clues in three languages;
  the prompt-text lint.
- Every golden replay keeps its hash.

## Tasks

- [x] Stage file and beats; routing (P3); registry check; Suspend.
- [x] Route with the six links, compositions, envelopes, per-beat probes.
- [x] Both branches; provisions; weapon placements.
- [x] CP1–CP7 and the snapshot; restore invariants.
- [x] Network paths; the Party Changed integrity class; Archive records.
- [x] Live score, results, inserts; achievements, rewards, previews, unlock facts.
- [x] Museum exhibits, galleries, Chronicle.
- [x] Guide card, `academy.stage6`, cheats, no-Highlights test, replay bookmarks.
- [x] Environments (B10), key art and HUD icons (B11), previews (B12); music switching and ambience.
- [x] Strings EN/ZH-CN/DE.
- [x] Acceptance sweep; the acceptance review; tests, rules `m36e`, version 0.36.4, README, lessons,
      `Guo_tests.md` M36e.

## Builder decisions taken while building (M36e)

1. **Checkpoints.** A checkpoint named after a link is taken as the heroes leave it (the next beat's start), so
   CP1 *Bridge Response* is the pursuit's start and CP7 the Marshal's room. Restore keeps the record as it is now:
   taken provisions stay taken, a carried load comes back dropped, nothing improves.
2. **Branches.** A skipped or failed branch writes its second optional result (*Emergency Isolation Used*,
   *Technicians Evacuated with Robot Losses*). Leaving an unfinished branch needs 90 frames (1.5 s) at its exit; a
   HUD bar shows the confirmation.
3. **Heavy gun.** It never leaves the apron (it is not carried between beats), so it never reaches the boss arena.
4. **Bikes.** The surviving bikes and stopped escorts are recorded from the pursuit; riding in the forecourt is not
   offered (mounted play stays optional, §33.2).
5. **Score and integrity.** Score = grade points × 1,000 (0 when unranked). Guo 2026-12-23: a continued run is ranked
   and paid as on every other stage (the spec's §22.4 is amended). Cheat-Assisted and Party
   Changed runs get no grade; the settlement suppresses Credits, achievements, records and rank rewards for all
   three. Party Changed is marked when the Wi-Fi host chooses *Continue alone* from the pause menu while the partner
   is missing; a rejoin never restores eligibility.
6. **Academy.** A package opens as one, so the two post-clear lessons are their own package
   (`academy.stage6-after`, opens on the Stage 6 clear). The lessons run in the M36 Lab rooms with the existing
   lesson goals (interrupt, exact, pickup, throw).
7. **Museum.** *Renewal through Cooperation* needs both branches completed in one run (a new `allBranches`
   unlock); replay recovers missed exhibits.
8. **Lab rooms.** The six M36b district rooms use the real roles now: Hijack Technicians on the channels, a Gunner
   or Revolver Gunner on the Cargo Breach (`role: gunner`), Mercenary Strikers elsewhere.
9. **Highlights.** None: the Stage 6 results have no Highlights section and the stage records none.
10. **Browser test.** `apps/game/e2e/m36e.spec.ts` covers the launch, the cinematics, the briefing, the district
    with the asset strip, the ending and the results with the dev finish; the checkpoint jump, the reveal and
    custody are proved headless (`packages/sim/test/m36e*.test.ts`).
