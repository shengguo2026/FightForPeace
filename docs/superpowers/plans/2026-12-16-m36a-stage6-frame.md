# M36a · Stage 6 *The Price of Leverage* frame: ledgers, score, story, loop and music (0.36.0)

Roadmap row M36a (Stage 6 spec §35.8: M36 is built as M36a frame, M36b district systems, M36c crew, team, pursuit
and robots, M36d Hollis Brandt and the reveal, M36e the stage and acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-6-specification.md` (1.1, with the §35
  production decisions of review 25).
- **Builder review:** `docs/review/26-stage6-builder-review.md`. Its M36a conditions are listed under *Review 26
  conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *Stage 6* ("Use" column): Part A (#001–#029),
  Batch B1 (#030–#061), the S6-F01 clip and the five music files.
- **Versions:** rules `m36a`, version 0.36.0.
- **Starts after:** M35c (Release 2, 0.35.2) has merged and Guo has started M36.
- **Golden replays:** every one keeps its hash. Everything new is appended, or encoded only when present (lessons
  G1, P2, V1).

## Why this part comes first

Guo makes every Stage 6 picture, the clip and the music before M36 starts. So the order of the five parts follows
what each one needs from the one before, not what art is ready.

M36a takes everything that needs no new system in the arena:

- the stage's records (five ledgers, optional results, cargo, loads, the robot record, pursuit pressure and the
  score), which are pure functions (review 26 readings a and d);
- its front door (stage select entry, briefing, loop);
- its story (three still sequences with every insert);
- its music and sounds;
- the Phase A scale check on all eleven A3 anchors, so a size problem shows before the batches built on them are
  imported.

## Decisions (builder calls, recorded here)

0. **Runtime check (review 26 C0).** Before any code, check every row of review 26 §1 against `main` at 0.35.2.
   Check the M34 convoy, bike record, hold kinds and objective items, and the M35 course tags, by name. Write any
   changed name or contract here as decision 0a, 0b, … in the first commit.
   **Runtime check results (2026-12-22, `main` at 0.35.2).** Every row of review 26 §1 exists by
   name, with these differences:
   - **0a.** The M34b hold kinds (`HoldKind` Repair 5 … Deliver 9) and the objective items live in
     `packages/sim/src/shared/m34.ts` and `shared/m34state.ts`, not under `objectives/`.
   - **0b.** The bike record is `BikeRec` in `packages/sim/src/shared/m34state.ts`.
   - **0c.** The M35 course packages are the `academy:` block of `progression.yaml`; Station
     records already carry a `retry` flag; Suspend Stage covers `SUSPEND_STAGES = ['stage5']`
     (`packages/platform/src/progress/suspend.ts`); Stage 6 joins it in M36e.
   - **0d.** There is no difficulty lock in the game, so the two §24.2 difficulty steps are
     recorded as facts (`packages/platform/src/progress/stage6.ts`) for the system that adds one.
   - **0e.** `lab-m36.yaml` loads after `medicineroad.yaml` and before `stage6.yaml`, so the M36b–d
     Lab rooms come before the M36e stage arenas; while it has no arenas (`arenas: []`) the
     generator skips it. `STAGES_AFTER_M34 = ['medicineroad.yaml']` freezes the Medicine Road's
     place in the order beside `STAGES_AFTER_M35 = ['stage6.yaml']`.
   - **0f.** A ledger completion is a warned hostile channel that finished (the authority lists
     name the enemy channels on each asset), so 0 completions is `Protected`, 1 `Functional`, 2 or
     3 `EmergencyBypass`. The stage's `status: planned` lives in `stage6.yaml` and on its campaign
     entry; the stage select shows a planned stage and refuses to launch it.
   - **0g.** The coded sounds use the family `sfx.leverage.*` (the id lint allows letters only).
     The score is levelled to −16 LUFS like every other score (the files came at −18 from
     approval), and nothing is pitch-shifted at the build (M02 was shifted at approval).
   - **0h.** There is no `UI-S6-MENU-BG`; `menu-bg-s6` is the S6-F01 start still until the B12
     key art (`KEYART-S6-TITLE`) is imported in M36e.

1. **The five ledgers as data (review 26 check 3, reading a).**
   - `packages/sim/src/objectives/s6ledger.ts`: five assets (`asset.bridge`, `.microgrid`, `.logistics`,
     `.robot-bay`, `.terminal`), each a count of completed designated actions (0–3) mapped to `Protected`,
     `Functional` or `EmergencyBypass` on an M25 ladder in `objectives.yaml` (`ladders: s6-asset`).
   - The optional results `microgrid: Stabilized | IsolationUsed` and `robots: Protected | Losses` are written
     once.
   - Each completion carries its `authority` (a channel id from `packages/data/stages/stage6.yaml`, `ledger:`) and
     its cause (shown in results).
   - A completion from an unlisted source is refused. Ladders never rise.
   - The record lives in the run (spare bits of existing run fields, written only when a Stage 6 record exists;
     lesson P2).
2. **Cargo, loads, pursuit and robot records (review 26 checks 6–9).** These are four small records beside the
   ledger. Their writers come in M36b and M36c; here they get their types, legal transitions, encoders and tests.
   - **cargo:** two entries, `Secured → Damaged` once; firing position held, breach completed, cause,
     interruptions.
   - **loads:** three entries, each with the five-state route history and its legal steps.
   - **pressure:** `courier_pressure_count` 0–3, completed gate ids, attribution, `yard_preparation_denied`.
   - **robot:** three interventions, each in one of the seven §13 states, with `RetryAvailable` appended to
     `RobotState`.
3. **Score and rank (§23, §35.6, review 26 check 14, reading d).**
   - `stage6Grade(record)` on M25 `grade100`: Combat Mastery 35, Infrastructure Protection 30, Emergency Response
     15, Tactical Discipline 10, Hero and Team Resilience 10.
   - Infrastructure is 6 / 4 / 2 per asset. Tactical Discipline includes the cargo groups and Collateral Care.
     Emergency Response includes load interception (`secured_on_apron` full, `recovered_after_combat` an
     incident).
   - `rankFor` takes an optional fourth threshold and `RANK_LETTERS` gains `D`. Stage 6 ranks on
     `[90, 78, 65, 50]`. Every other stage passes three thresholds and is unchanged.
   - Branch bonus: 2,500 each beside the grade.
   - The shown score is points × 1,000. Continued, Cheat-Assisted and Party Changed runs have no grade.
4. **The outcome test.**
   - Enumerate every record the rules can reach: five assets × 0–3 completions, both optional results, two cargo
     entries, the three loads' final states and the pressure count.
   - Grade each record and check the points, the rank boundaries (including D) and the branch bonus.
   - The test also picks the *Leverage Retained* inserts for each record (decision 7).
5. **Stage entry and briefing.**
   - The stage select shows Stage 6 after a Stage 5 clear, with S6-F01 looping behind the entry (the approved
     seamless file; reduced motion shows `S6-F01-START`). Its status is `planned` until M36e, so it cannot launch.
   - The briefing backdrop is `S6-BRIEF`. The game draws the infrastructure map's six zone names, the five asset
     markers, the branch indicators and Sheng Guo's four priorities (§6.2). The picture has no writing.
6. **Still sequences (§29.1, §35.4).** Each pair is a start picture, a slow pan or zoom of a few percent, and a
   1 s cross-fade to the end picture (M28 still mode). Subtitles name the speaker. Sheng Guo's portrait is
   `ELDER-PORTRAIT`. Tang Ruoxi's, Yao Bin's and Brandt's portraits arrive with M36b and M36d and are added then.
   - `cine.stage6.morning-of-renewal`: RN01–RN04. RN04 carries the three warnings as captions in §6.1 order. The
     third says only "an unexplained gap in regional tracking".
   - `cine.stage6.line-is-cut`: LC01–LC03, then the evidence insert `S6-I00`. The game labels the five blank
     documents with the §20.1 names.
   - `cine.stage6.leverage-retained`: LR01–LR04, with the record's inserts between LR02 and LR03 (decision 7).
   - `cine.stage6.title-loop`: S6-F01.
   - In M36a a Lab entry, *Stage 6 stills*, plays all three sequences with any record chosen from a list: clean
     run, one Functional, all Emergency Bypass, both branches, everything at once.
7. **Inserts.** I01–I05 show each asset whose condition is `Protected` or `Functional`. I06 shows Microgrid
   Stabilized. I07 shows the history alcove (robots Protected). I08 shows repairs, for any `Functional` or
   `EmergencyBypass`. At most four inserts play, in asset order, then I06 and I07; I08 plays once.
8. **Music (§30, §35.4).** `tools/audio/build_stage6_score.py` writes the in-game files from the approved "Use"
   files, levelled as approved (−18 LUFS). Where the measured key differs from the requested one by a shift, it is
   shifted without changing the tempo (lesson C4). Readings that sound half-time are checked by ear before any
   change.

   | Moment | File |
   |---|---|
   | Stage select, briefing, *Morning of Renewal* | M01 *Renewal in Motion* |
   | District walk, bridge, *Open the Crossing*, *Hold the Bridge Controls* | M02 part 1 *Across the New Bridge* |
   | Pursuit, Solar Yard, *False Maintenance*, *Keep the Current* | M02 part 2 *Current under Strain*, crossfaded on the beat |
   | Concourse, *Break the Hijack*, *Secure the Freight Spine* | M03 part 1 *Freight Spine* |
   | Robot bay, *Clear the Evacuation Line*, *Every Helping Hand*, *Hold the Service Gate* | M03 part 2 *Hands of Tomorrow* (same key and tempo as part 1) |
   | Apron, Terminal, *Break the Extraction Line*, *Preserve the Record* | M04 section A *The Recovery Order* |
   | Brandt Phases 1–2 | M04 sections B, C |
   | Withdrawal order, Phase 3 | M04 section D *No One's Partner* |
   | Custody | M04 section E, trimmed to 30 s with a fade |
   | *Leverage Retained*, results, Museum | M05 |

   Stingers are cut from M04 and from the ends of M02 and M03, each under 3 s with a fade: CP reached, corridor
   open, pressure gate, branch done, robot intervention, load intercepted, shield broken. In M36a the cues play on
   the stage select, in the still sequences and in a Lab *Music* list. Gameplay cue switching is wired in M36e.
   `docs/production/campaign_music_direction.md` gets the §30 names under *A Village Tested Again*, cue 4 as
   *Freight Spine*, and no mention of the Compact.
9. **Sounds (§30, S6-24).** `packages/platform/src/media/stage6sfx.ts` is coded recipes (lesson J1).
   - Effects: compact automatic burst and empty click, revolver, grenade landing and pop, heavy-gun burst and heat
     tick, shield block and break, channel start, override progress and lock, jammer hum, cart motor and brake,
     robot servo, cover deploy and gate power, Tieniu retract, bike engine, pressure gate, load latch, clamp lock,
     extraction-truck immobilizer.
   - Ambience beds: district, bridge wind and traffic, solar hum, logistics machinery, maintenance servos,
     terminal equipment.
   - The warnings for channel, aim, breach, extraction and robot confirmation stay distinct from each other and
     from music transients.
   - A Lab sound group *Stage 6*. Every sound has a caption in three languages (§29.3).
10. **Strings.** `apps/game/src/text/strings.m36.ts` (EN, ZH-CN, DE):
    - the names of review 25 §4: encounters, phases, zones, roles, states;
    - people and machines (§35.3);
    - the provisions (§25.1), achievements (§24.1), rewards and cue names;
    - the subtitles of the three sequences, the briefing and the warnings.

    All captions go through the prompt-text lint (lesson AC3).
11. **Roster and order (review 26 checks 2 and 16).**
    - `stage6.yaml` starts here with `roster: [mountain, river, wind, fire]`, `status: planned` and the frame
      fields only (no beats).
    - `STAGES_AFTER_M35 = ['stage6.yaml']` is added to `generate.ts`, so the stage loads after every file at
      0.35.2.
    - `encounters/lab-m36.yaml` is created empty and listed after every earlier Lab file (lesson V3).
12. **Unlock facts (§24.2, §35.5).** `stage7.unlocked`, `mission.vanishing-survey.unlocked`,
    `challenge.stage6.unlocked` and the difficulty steps are defined with their tests. They are written by the
    M36e results.

## Phase A scale check on the anchors (lessons W2, AD1)

1. **Keys measured now:**
   - `enemy.brandt.idle`, `enemy.striker.idle`, `enemy.retshield.idle`, `enemy.hijacktech.idle`,
     `enemy.gunner.idle`, `enemy.recspec.idle`, `enemy.breacher.idle`, `enemy.courier.idle`;
   - `vehicle.s6-cart.drive`, `robot.tieniu.drive`;
   - `hero.mountain.s3.auto`.
2. **Reference cells and targets.**
   - Brandt idle cell 0: target 1.04 × Mountain's idle (lean and very upright).
   - Each role idle cell 0: 1.0. The Retrieval Shield is measured without the shield.
   - Mountain's `AUTO` cell 0 against his own idle: must be 1.0 ± 3 %.
   - The cart: about 1.6 adult heights long and seat height at the hip.
   - Tieniu: knee-high, about one adult height long (S6-12).
   - The weapons on the floor are as big as in the hands (`PROP-S6-WEAPONS`).
3. **The check itself (steps 3–7 of lesson W2).**
   - Run `fit_head_scale.py` over every key above.
   - Draw one strip per sheet at draw scale.
   - Draw one cast line-up beside Mountain: Brandt, the six roles, the courier, the cart, Tieniu.
   - Write the findings into `tools/art/size_fixes.py` with comments.
   - Measure again any sheet made in Google Flow (AD1). A sheet whose cells differ from each other goes back to
     Pictures (B5).
4. The line-up picture is attached to the pull request and is a numbered step in `Guo_tests.md` M36a.

## Review 26 conditions met here

- C0: the runtime table checked against 0.35.2.
- Check 2: the roster and the picker test (Lin, Sheng and Liang never offered).
- Check 3: ladders, authority lists, legal transitions only, no incidental source.
- Check 14: grade, D letter, branch bonus; other stages unchanged.
- Check 16: the order lists; every existing arena keeps its index.

## Tests

- **`packages/sim/test/m36a.test.ts`:**
  - every ledger transition, legal and illegal; authority refused for an unlisted source;
  - the cargo, load, pressure and robot records, legal steps only;
  - the outcome enumeration with points, ranks (S to D), branch bonus and inserts;
  - Continued, Cheat-Assisted and Party Changed unranked;
  - record encode and decode round trip;
  - nothing written without a Stage 6 record (golden replays keep their hash);
  - existing `rankFor` callers unchanged.
- **`packages/platform/test/m36a.test.ts`:**
  - every cinematic lists only approved files that exist;
  - the inserts chosen per record;
  - every cue and stinger file exists;
  - every sound id exists as a recipe and has a caption;
  - the Stage 6 roster.
- **`tests/lint/m36-text.test.ts`:** every new string in three languages; the prompt-text lint.
- **`apps/game/e2e/m36a.spec.ts`:** the stage select shows the loop and cannot launch; the Lab stills entry plays
  all three sequences to the end with skip and tap to advance.

## Left for M36b to M36e

- **M36b:** the district devices and channels, corridors, jammer, *Keep the Current* steps, rigs, carts,
  breakables, Collateral Care, cargo, the automatic, revolver and grenade, provisions and the district people in
  the Combat Lab.
- **M36c:** the six roles, courier, director caps, pursuit and gates, loads, heavy gun and clamp, Tieniu,
  *Every Helping Hand*.
- **M36d:** Brandt, the reveal, custody.
- **M36e:** the route and everything on it, environments, UI, Museum, previews, music switching, acceptance.

## Tasks

- [x] Runtime check (C0) and decisions 0a….
- [x] Ledger module, ladders, authority lists, run record bits.
- [x] Cargo, load, pressure and robot records; `RetryAvailable`.
- [x] Grade with five categories, the fourth threshold and `D`, branch bonus; the outcome enumeration test.
- [x] `stage6.yaml` frame, roster, `STAGES_AFTER_M35`, `lab-m36.yaml`; picker test.
- [x] Stage select entry with S6-F01 and M01; briefing backdrop with drawn map and priorities.
- [x] The three still sequences, the evidence insert, the condition inserts; the Lab stills entry.
- [x] Score build script, cue map, stingers; music direction document corrected.
- [x] `stage6sfx.ts`, ambience beds, captions, Lab sound group.
- [x] Unlock facts.
- [x] Phase A scale check on the eleven A3 anchors; line-up picture.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m36a`, version 0.36.0, README, lessons, `Guo_tests.md` M36a.
