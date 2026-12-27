# M39a · Stage 7 *The Hidden Ledger* frame: records, score, story, loop and music (0.39.0)

Roadmap row M39a (Stage 7 spec §25.9: M39 is built as M39a frame, M39b evidence, witnesses and Wenshou, M39c the
corridor, the cleanup crew and the Forum, M39d Silas Kern, the Three Keys and the reveal, M39e the stage and
acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-7-specification.md` (1.1, with the §25
  production decisions of review 31).
- **Builder review:** `docs/review/32-stage7-builder-review.md`. Its M39a conditions are listed under *Review 32
  conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *Stage 7* ("Use" column): Part A (#001–#033),
  Batch B1 (#034–#062), the S7-F01 clip and the five music files (with the M04 spares).
- **Versions:** rules `m39a`, version 0.39.0.
- **Starts after:** PR 144 (the rider crash, rules `m38d-rider`, 0.38.3) has merged and Guo has started M39
  (2026-12-27).
- **Golden replays:** every one keeps its hash. Nothing new is written to a world or a run (lessons G1, P2, V1).

## Why this part comes first

Every M39 picture, the clip and the music were made and approved before M39 starts, so the five parts follow what each
needs from the one before. M39a takes everything that needs no new system in the arena:

- the stage's **Hidden Ledger record** (three ledgers, four witness groups, three property ledgers, five robot
  allocations, the Pressure Gates, two branches, Silas's purge and custody) and the 100-point score, pure functions of
  a run record (review 32 reading a);
- its front door (stage select entry with S7-F01, the briefing);
- its story (both still sequences with every insert);
- its music, stingers, sounds and ambience;
- the Phase A scale check on the ten A3 anchors, so a size problem shows before M39b imports the batches built on them.

## Decisions (builder calls, recorded here)

0. **Runtime check (review 32 check 1).** Every system review 32 names exists on `main` at 0.38.3 by name:
   `shared/robot.ts` (`RobotState`, `Intervention`), `objectives/channels.ts`, `objectives/grade.ts` (`grade100`,
   `rankFor`), `combat/custody.ts`, `mounted/s6ride.ts`, `stage/s6route.ts`, `enemies/brandt.ts`,
   `objectives/rbledger.ts`. Differences found while building are recorded as 0a, 0b, … in the Results.
1. **The stage file (review 32 checks 2 and 14).** `packages/data/stages/stage7.yaml`: `id: stage7`, `status:
   planned`, `beats: []`, `roster: [mountain, river, wind, fire, kael]`, the Stage 6 rules block as candidates and the
   grade categories. `progression.yaml` gains the campaign entry `stage7` (`content: story.stage7.hidden-ledger`,
   `opens: { complete: stage6 }`, `status: planned`, the S7-F01 title screen). The stage select shows it after a
   Stage 6 clear and cannot launch it. Kael's `story` offer waits for M39e (review 32 check 2); while the stage is
   planned no picker reads its roster.
2. **The record as data (review 32 checks 3–7, 10, reading a).** `packages/data/missions/hiddenledger.yaml` names
   the three ledgers, the four witness groups (`group.supplemental` is the branch's), the three property ledgers, the
   five robot allocations (each with its encounter and effects; the Silas one without `delay`), the three Pressure
   Gates, the two branches with their steps, the authority list of every change and the grade's numbers.
   `packages/sim/src/objectives/hlledger.ts` holds the ladders as code:
   - **Ledgers:** lifecycle `Unlocated → Identified → (Under Erasure) → Stabilized → Secured → Authenticated`; an
     erasure starts on an Identified or Stabilized ledger and goes back to that state when interrupted or completed;
     a completed erasure lowers integrity `Preserved → Reconstructed → Essential Core`; at Essential Core it is
     refused (`core`: the arena restores the checkpoint, reading b). `authenticate` needs all three Secured and comes
     from `canon` (the node).
   - **Nodes:** each hostile completion at a node adds one node incident (efficiency and the clean-node points); it
     never touches integrity.
   - **Witness groups:** `Sheltered → Route Authorized → Protected Transfer → Council Safe`; completed route actions
     0 Protected, 1 Disrupted, 2 Emergency Extracted, a third refused; any action after Council Safe refused.
   - **Property:** three ledgers of player-attributed clusters (Protected 0, Disturbed 1–2, Damaged 3+).
   - **Robot:** each allocation `Available → Approaching → Active → Consumed`, `Retracted` after the first
     disruption during the approach (a retry), `Consumed` after the second; a suppression ends only an active effect;
     Reserve Delay is refused for the Silas allocation (`not-applicable`).
   - **Pressure Gates:** each success once; `exchangeSetup(record)` gives `denied` (3), `barrier` (2) or `reinforced`
     (0 or 1).
   - **Branches:** each `None → Accepted → … → Rejoined` along its six authored steps (spec §13), or `Skipped` from
     None or Accepted; a completed branch never changes again.
   - **Silas:** the purge steps in order (Seal Supplemental Archive, Divert Emergency Power, Trigger Purge), once each;
     the third is the emergency isolation; then the live capture (once).
   - **Ordinary hostiles:** custody and fled counts.
   Every change goes through `applyHl(record, event, source)`, which refuses an unlisted source and every illegal step.
   M39b to M39d write the record from the arena and M39e carries it in the run (encoded only when present, lesson P2).
3. **The grade (spec §16, §25.7).** `hiddenLedgerGrade(record, measures)` on M25 `grade100`:
   - Evidence 35: each ledger 10, 7 or 4 by integrity; clean nodes 3 minus 1 per node incident; Silas in live custody 2.
   - Witnesses 25: each mandatory group 8, 5 or 2 by condition; 1 when all three took their first route (all
     Protected). The supplemental group scores nothing (its branch adds points).
   - Combat 20: ordinary hostiles in custody 10 minus 2 per fled member (never below 0); mastery 10 from the run's
     combat share (M39e measures it on the route, as Stage 6 does; M39a takes it as a measure).
   - Property 10: each property ledger's share (Protected 100, Disturbed 50, Damaged 0), averaged.
   - Efficiency 10: active seconds against the par 2460, 3000, 3360 s (100, 75, 50, else 25), minus 1 point per node
     incident.
   - Ranks C below 60, B 60, A 75, S 90. **Caps** (spec §16): one Essential Core or one Damaged property ledger caps
     A; two Essential Core, any Emergency Extracted group or two Damaged property ledgers cap B. **The S rule** as caps
     at A: two non-Preserved ledgers, any mandatory group not Protected, or two or more purge steps. Each branch adds 5
     leaderboard points after the rank. Cheat-Assisted and Party Changed runs and an invalid clear (a ledger not
     Authenticated, a mandatory group not Council Safe, or Silas not in custody) have no grade; a Continued run is
     ranked (spec §25.7).
   All the numbers are data in `hiddenledger.yaml` (`grade:`).
4. **The outcome test.** The test enumerates every reachable fact set built by legal changes through `applyHl` (each
   ledger's integrity, each group's condition, node incidents, both property bands, purge steps, custody and fled,
   branches, times) and checks points, ranks, every cap and the S rule, the branch points, refusals, the Exchange setup
   and the inserts.
5. **Stage entry and briefing (spec §25.5).** The stage select shows Stage 7 after a Stage 6 clear with S7-F01
   looping behind the entry (reduced motion shows `S7-F01-START`). The planned-stage panel is shared by every planned
   stage (lesson AP8): a table of planned stages names each one's loop, backdrop and briefing. The briefing backdrop is
   `S7-BRIEF` (the Forward Office table, no people): the game draws the six link names along the invented city map, the
   three record markers with their neutral names and Sheng Guo's four priorities (people first, original records,
   live capture, proportionate force; spec §4). The picture has no writing. The Lab's *Stage 7* panel opens it too.
6. **Still sequences (spec §25.5).** Each pair is a start picture, a slow pan and a 1 s cross-fade to the end picture.
   - `cine.stage7.converging-testimony`: CT01 to CT04 (about 30 s, spec §4: 25–35 s; silent of speech, captions
     only). CT04 carries the selected heroes' portraits; Kael is in the picture.
   - `cine.stage7.name-behind-the-ledger`: NB01 (Silas in custody), I08 when any purge step completed, NB02 (the
     proof secured), I01 (the three keys, every valid clear), I02 (all three Preserved) or I03 (any Reconstructed or
     Essential Core), I04 (all three mandatory groups Protected), I05 (any Emergency Extracted), I06 and I07 (each
     branch completed), NB03 (Tomas's statement), NB04 (Kael's own road), NB05 (Xu Lian's notice), NB06 (preparing).
     NB02 and NB06 carry the selected heroes' portraits and lines.
   - `cine.stage7.title-loop`: S7-F01.
   - The Lab panel plays both with the Lab players' heroes and one of five sample records: a clean run (everything
     Preserved and Protected), one Reconstructed ledger and one Disrupted group, an Essential Core ledger with an
     Emergency Extracted group and a stopped purge after one step, both branches, everything at once.
   - Before authentication nothing names the Compact or the leaders (decision 12's lint). I01 is the reveal insert
     and appears only in the ending.
7. **Music (spec §20, §25.5).** `tools/audio/build_stage7_score.py` writes the in-game files from the five approved
   files, levelled to −16 LUFS and limited to −1 dBFS like every other score. Keys are kept as delivered (lesson C4):
   M01–M03 all read C-sharp minor, and M02 and M03 (about 115 and 120 BPM) are each built at their tracked tempo.

   | Moment | Cue and state | Source |
   |---|---|---|
   | Stage select, briefing | converging-testimony.title | M01, the quiet opening |
   | *Converging Testimony* | converging-testimony.intro (about 30 s, faded) | M01 |
   | Forward Office | converging-testimony.office | M01, the E major middle |
   | Consultancy, *Open the Safe Route*, *The Acquisition Ledger* | ledger-lines.locked-offices | M02 part 1 |
   | Corridor, Exchange, *Hold the Dispatch Floor*, *Orders in Transit* | ledger-lines.freight-under-seal | M02 part 2 |
   | Forum, *Separate the Public Wing*, *The Strategy Index*, *The Hidden Ledger* | public-face.public-face | M03 part 1 |
   | *Hold the Three Keys*, the reveal | public-face.three-keys | M03 part 2 (the sponsor motif) |
   | *The Name behind the Ledger* | name-behind.coda (whole) | M05 |
   | Results, Museum | name-behind.ending | M05, the quiet end |

   Silas's four layers and custody are cut from the long M04 in M39d (spec §25.5); M39a builds his entrance stinger
   and phase stinger from it. Twelve stingers, each under 3 s with a fade, none like a warning: checkpoint, encounter
   cleared, record secured, record authenticated, witnesses safe, route restored, gate passed, robot ready, branch
   complete, phase change, Resolve broken, rank awarded. `docs/production/campaign_music_direction.md` gets the
   spec's seven names under *Lines behind the Ledger* in place of the old seven (review 31 H7-12).
8. **Sounds (spec §20, H7-26).** `packages/platform/src/media/stage7sfx.ts` is coded recipes (lesson J1): the
   erasure channel (start, warning, interrupted, completed), stabilize and seal, record secured, the node lock and the
   authentication chime, the witness route warning, route restored and the Council handoff, Wenshou's servo, cover
   unfold, latch hold and tape run, its suppression, the Disabler's signal box, the projection shield's block and
   break, an emitter's warned lane, the purge step warning, the cargo bike's bell and its brake, the shutter release,
   surrender and custody. Ambience beds: rain on glass, office hum, freight hall rollers and lifts, Forum concourse
   murmur without words, archive quiet. A Lab sound group *Stage 7*; every sound has a caption in three languages.
   The warnings each have their own interval and timbre.
9. **Strings.** `apps/game/src/text/strings.m39.ts` (EN, ZH-CN, DE): the names of review 31 §4 (encounters, branches,
   zones, Pressure Gates, roles, Silas's parts, Wenshou's effects, ledger and group states), the neutral and the named
   record names, the people (§25.3), the cue names, the subtitles of both sequences, the briefing labels, the captions
   and the Lab labels. The stage name is 隐秘账簿 / *Das verborgene Hauptbuch*.
10. **Neutral names (spec §25.4).** `ledgerName(id, authenticated)` gives `s7.ledger.<id>.neutral` before
    authentication and `s7.ledger.<id>.named` after. Every string shown before the reveal (the stage select entry, the
    briefing, *Converging Testimony*, the neutral names, the captions) is checked by a spoiler lint: no `Compact`,
    `Han`, `Rhea`, `Damon`, `Kess`, `Calder`, `Weiming` (word bounds, lesson AN2), 契约, 韩, 瑞亚, 达蒙.
11. **Order (review 32 check 14).** M39a adds no arena. `stage7.yaml` has no beats; `missions/hiddenledger.yaml`
    loads beside `roadbetween.yaml`.

## Phase A scale check on the anchors (lessons W2, AD1)

1. **Keys measured now (Part A #012 to #021):** `enemy.silas.sheet.idle`, `enemy.suppressor.sheet.idle`,
   `enemy.grabber.sheet.idle`, `enemy.escort.sheet.idle`, `enemy.disabler.sheet.idle`, `enemy.eraser.sheet.idle`,
   `enemy.cntrcpt.sheet.idle`, `enemy.credcourier.sheet.ride` (2 × 2), `robot.wenshou.drive` (2 × 2),
   `hero.mountain.s3.sheet.cbike-ride` (2 × 2).
2. **Targets.** Silas, tall and spare: 1.06 × Mountain's idle (314 px). The six roles 1.0 (296 px). The courier and the
   Mountain Guardian's cargo bike at the scale of the Stage 6 hero bike rider (mounted sheets at 75 %). Wenshou waist
   high: about one adult height long, its lamp top near the hip (about 0.55 adult).
3. **New keys listed for M39b to M39e.** Every `enemy.silas.*`, the six roles' and the courier's sheets, `npc.s7-*`
   (the cast, Tomas's handover and escorted walk, the steering circle and their portraits), `robot.wenshou.*`,
   `vehicle.s7-*` (the cart, the lift, the van), every `hero.<id>.sheet.cbike-*` (56), `prop.s7-*` (evidence,
   weapons, food, cleanup objects), `vfx.s7.*`, the four provisions, the layers and the interface sheets.
4. **The check.** The importer prints each fit; one line-up beside Mountain (Silas, the six roles, the courier and
   Mountain on their bikes, Wenshou); findings in `tools/art/size_fixes.py` with comments.
5. The line-up picture `docs/art/m39a-lineup.png` is a numbered step in `Guo_tests.md` M39a.

## Review 32 conditions met here

- Check 2: the stage file with its roster, `planned`.
- Checks 3 to 7 and 10: the ladders, the authority lists, the Exchange setup and the purge record.
- Check 11: the grade and its enumeration.
- Check 13: neutral names and the spoiler lint.
- Check 15: media from the "Use" files, coded sounds, the scale check.

## Tests

- **`packages/sim/test/m39a.test.ts`:** every ladder change legal and illegal; authority; the `core` refusal; the
  group lock; robot retry, consume and suppression; the Silas `not-applicable`; the Exchange setup; the branch steps;
  the outcome enumeration with points, ranks, caps, the S rule, branch points and inserts; unranked and invalid runs.
- **`tests/media/m39a.test.ts`:** both cinematics list only approved files that exist; the inserts per record; every
  cue and stinger file exists; every sound id is a recipe with a caption; the stage select entry and its loop.
- **`tests/lint/m39-text.test.ts`:** every new string in three languages; the spoiler lint; the harm and key lint.
- **`apps/game/e2e/m39a.spec.ts`:** the stage select shows Stage 7 with its loop and cannot launch; the Lab panel
  plays both sequences to the end; the briefing draws its labels.

## Left for M39b to M39e

- **M39b:** the ledgers, erasure channels, safe review, witness routes, Wenshou, property objects, pickups, provisions
  and Tomas's handover in the Lab, writing the record.
- **M39c:** the cargo bike for every look, the corridor, the crew, Forum security, lifts and carts, the handshake.
- **M39d:** the nodes, the reveal, Silas and custody, Tomas's statement.
- **M39e:** the stage, the record in the run, Kael's offer rule, unlocks, rewards, Museum, Academy and acceptance.

## Results (2026-12-27)

- **0a.** Every system review 32 names exists on `main` at 0.38.3 as listed. PR 144 (rules `m38d-rider`) merged into the branch before the version bump.
- **0b.** The Stage 7 sound family is `sfx.ledger.*` (lesson AU3), the Lab group `stage7` (*Stage 7*).
- **0c.** The briefing's six links sit on a route card on the glass wall: the drawn map on the table is too small at 16:9 for six legible names. The three records are labelled over the three document crates.
- **0d.** *Converging Testimony* is 30 s (CT01 and CT02 7 s, CT03 7.5 s, CT04 8.5 s). With no Stage 7 hero chosen (the Museum, a Lab preview with another hero) Kael speaks over CT04, NB02 and NB06.
- **Scale check:** no fix (see `tools/art/size_fixes.py`). Silas 314 px, the six roles 296 px, the courier and the cargo-bike rider at the Stage 6 bike rider's height, Wenshou 296 px long and 0.61 adults tall. Line-up `docs/art/m39a-lineup.png`.
- **Score:** nine cue states and twelve stingers (Silas's phase and Resolve stingers from M04); every loop within 2 % of its bars at its tempo.
- **Rules `m39a`, 0.39.0;** every golden replay keeps its hash (only the version line changed).

## Tasks

- [x] Spec 1.1 §25, review 32, the five plans.
- [x] `stage7.yaml` (planned) and the campaign entry.
- [x] `hiddenledger.yaml`, its loader; `hlledger.ts`; the grade; the enumeration test.
- [x] Stage select entry with S7-F01; briefing with drawn labels.
- [x] Both still sequences with the heroes' lines and the inserts; the Lab panel.
- [x] Score build script, cue map, stingers; music direction section *Lines behind the Ledger*.
- [x] `stage7sfx.ts`, ambience beds, captions, Lab sound group.
- [x] Phase A scale check on the A3 anchors; line-up picture.
- [x] Strings EN/ZH-CN/DE; spoiler lint.
- [x] Tests, rules `m39a`, version 0.39.0, README, lessons, `Guo_tests.md` M39a.
