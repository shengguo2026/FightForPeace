# M37a · *The Vanishing Survey* frame: records, grade, story, loop and music (0.37.0)

Roadmap row M37a (Vanishing Survey spec §34.10: M37 is built as M37a frame, M37b evidence and custody, M37c salvage
ring, machinery and Ivo, M37d the mission and acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-the-vanishing-survey-specification.md` (1.1, with the
  §34 production decisions of review 27).
- **Builder review:** `docs/review/28-vanishing-survey-builder-review.md`. Its M37a conditions are listed under
  *Review 28 conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *The Vanishing Survey* ("Use" column): Part A
  (#001–#029), Batch B1 (#030–#051), the VS-F01 clip and the ten music files.
- **Versions:** rules `m37a`, version 0.37.0.
- **Starts after:** M36e (Stage 6, 0.36.4) has merged and Guo has started M37.
- **Golden replays:** every one keeps its hash. Everything new is appended, or encoded only when present (lessons
  G1, P2, V1).

## Why this part comes first

Guo made every M37 picture, the clip and the music before M37 starts, so the four parts follow what each needs from
the one before. M37a takes everything that needs no new system in the arena:

- the mission's records (the manifest, evidence, custody, condition and advances of every candidate, the civilians,
  the three property ledgers, Escape Pressure) and the 100-point Survey Recovery Grade, which are pure functions of a
  run record (review 28 readings a and d);
- its front door (Hub case page with VS-F01, the briefing);
- its story (both still sequences with every insert and the selected heroes' lines);
- its music, stingers, sounds and ambience;
- the Phase A scale check on the A3 anchors, so a size problem shows before M37b imports the sheets built on them.

## Decisions (builder calls, recorded here)

1. **The records as data (review 28 checks 3, 4, 7, 8, 11; reading a).**
   `packages/data/missions/vanishingsurvey.yaml` names what the code may not decide on its own: the five links, the
   five genuine items (evidence fields, home link, whether carriers can move it), the twelve decoy designs (the
   fields each changes), the decoy instances by link (`decoy.depot-1`, four in the Yard, four at the market, three on
   the Incline, three in the Station), the authority list of every change and the grade's numbers. The loader proves
   that every decoy shares the colour of the item it imitates and differs on at least two shape fields, and that a
   sleeve-eligible decoy differs on at least three.
   `packages/sim/src/objectives/vsledger.ts` holds the ladders as code:
   - **Evidence** (every candidate): `Unknown → Inspected → Verified` with the one authoritative mark (Genuine or
     Decoy) stored beside it; a wrong mark verifies the true class and is kept as `wrong`. A second inspection, a
     second mark or a mark before inspection is refused.
   - **Custody** (genuine items): `Hostile → Carried → Dropped → Tagged → Council`, with the link the item is in.
     Pickup only from Hostile or Dropped and never once Tagged; a drop only while Carried; the tag only on a Verified
     genuine item that is not being carried; the Council handoff only from Tagged.
   - **Advances** (§9): only from a link with an item exit (Yard, Market, Incline), only while Carried, at most two
     per item; the item arrives Hostile at the next link; an item that arrives at the Incline at count two is locked
     in the Terminal Recovery Bay and may not leave; the Station has no exit. A within-link relocation (Sensor A from
     *The False Consignment* to *Shutter Transfer*) is its own change and writes no advance.
   - **Station incident** (§14): a carrier reaching the upper platform (*Station Transfer Incident*) or the lift cage
     (*Secured in Lift Cage*) records one retained incident, at most one per item.
   - **Condition** (§9): `Intact → Scuffed → Damaged`, only through `rough-transfer` (Decoy Carrier) or `hook-drag`
     (Hook Runner), before the tag, at most twice; the Tablet is never carried and its condition never changes.
   - **Decoys**: the evidence ladder, `left` (an unverified decoy carried away, no penalty), and the Manifest
     Forger's sleeve `Unsleeved → Sleeved → Removed` (only on an Unknown, eligible decoy; inspection records the
     obscured field as presented; removal reveals it without a repeat inspection; §15.2).
   - **Civilians** (§11): three groups `Occupied → Evacuating → Cleared`, one Disruption each (a hostile's marked
     intimidation or route block), never back.
   - **Property** (§17): three ledgers (Civil-Works Equipment, Market/Public Property, Cableway Safety Property),
     each a count of player-attributed incident clusters (Protected 0, Disturbed 1–2, Damaged 3+).
   - **Ivo** (§18.3, §34.4): Escape Pressure 0–3 (written by `ivo` only) and the live capture.
   - **Branches** (§19): two flags written once.
   Every change goes through `applyVs(record, event, source)`, which refuses an unlisted source and every illegal
   step. The record lives in the run (`RunJourney.vs`, written only when a Vanishing Survey record exists; lesson
   P2), and a restore keeps it as it is now (`mergeRunSurvey`, §21).
2. **The grade (§22, §34.4, review 28 check 12, reading d).** `surveyGrade(record, measures)` on M25 `grade100`:
   - Survey Item Integrity 25: 5 per item Intact, 3 Scuffed, 1 Damaged.
   - Custody and Recovery Efficiency 20: 20 minus 3 per counted advance, 3 per Station incident and 2 per Escape
     Pressure step (never below 0).
   - Civilian and Property Care 20: civilians 12 (4 per group, 2 if Disrupted), property 8 (Protected full,
     Disturbed half, Damaged none, averaged over the three ledgers).
   - Combat and Nonlethal Mastery 25: the measured share (M37d measures it on the route).
   - Resource and Active-Time Efficiency 10: active seconds plus the evidence debits (45 s per wrong mark, 8 s per
     decoy identified) against a par of 31, 38 and 43 minutes.
   - Ranks C below 60, B 60, A 75, S 90. Caps: two or more resolved route or Station incidents, two or more Scuffed
     items, or one incident with one Scuffed item cap A (the S rule); one Damaged item caps A; two or more Damaged
     items or any Damaged property ledger cap B. Escape Pressure and wrong marks cap nothing.
   - Branches add 5 leaderboard points each after the rank. Cheat-Assisted, Continued and Party Changed runs, and an
     invalid clear (an item not in Council Custody, a group not Cleared, Ivo not captured), have no grade.
   All the numbers are data in `vanishingsurvey.yaml` (`grade:`), as Combat Lab candidates.
3. **The outcome test.** The grade reads only facts, so the test enumerates every reachable **fact set**: each
   carriable item's end state (condition by cause, advances 0–2 through every legal path, a Station incident or not)
   built by playing legal changes through `applyVs`, their combinations over the four items, the civilians, the
   three ledgers, Escape Pressure, both branches and the debits. It checks points, ranks C to S, every cap, the branch
   points, that no illegal record is reachable (a third advance, a Bay item leaving, a Tablet downgrade, a downgrade
   after the tag) and the inserts each record earns (decision 7).
4. **Lin Lan in the pool (VS-1, review 28 check 2).** `curated.vanishing-survey` gains `lin-lan` in
   `heroes.pool`; she is offered through `heroOffered` once `heroes.lin-lan.unlocked` is set. Status stays `planned`
   until M37d, so the Hub shows the case but cannot launch it.
5. **Case page and briefing.** The Hub case page loops VS-F01 (the approved seamless 8 s clip with its breeze and
   drips; reduced motion shows `VS-F01-START`) under the case text and M01 *The Missing Measure*. The card's
   background is the VS key art (`KEYART-VS-TITLE`, Batch B8, already approved). The briefing backdrop is `VS-BRIEF`
   with the manifest board's five item names, the map's five link names and Wen Shuyi's three priorities drawn by
   the game (no writing in the picture). The Lab's *Vanishing Survey* panel opens it now; M37d opens it from the
   mission's set-up.
6. **Still sequences (§28, §34.6).** Each pair is a start picture, a slow pan or zoom of a few percent and a 1 s
   cross-fade to the end picture (M28 still mode). Subtitles name the speaker; Wen Shuyi's, Pan Yue's and Ivo's
   portraits arrive with M37d and are added then.
   - `cine.vanishing-survey.lines-that-protect`: LP01–LP03, about 7 s each, silent but for M01 and a narrator line.
     The selected heroes' portraits and their own lines are laid over LP03 (no still shows a playable hero; the
     narrator says it when no hero is chosen).
   - `cine.vanishing-survey.every-line-restored`: ER01 (Ivo in custody, Deng Hao and the officer), ER02 (the cases to
     the van), the record's inserts, ER03 (a sensor back on the slope), ER04 (the market at evening).
   - `cine.vanishing-survey.title-loop`: VS-F01.
   - In M37a a Lab entry, *Vanishing Survey stills*, plays both sequences with any record from a list: a clean run,
     one Scuffed case, one Damaged case and a Disturbed market, both branches, everything at once.
7. **Inserts (§28.3, §34.6).** I01 all five cases in custody (every clear). I02 the service bench (any Scuffed or
   Damaged item). I03 a stall being repaired (any Disturbed or Damaged property ledger). I04 the digital Atlas (every
   clear). I05 the Warning Bench layer, I06 the margin folios (their branch). I07 the restored Atlas (both branches).
   They play between ER02 and ER03 in this order.
8. **Music (§29, §34.6).** `tools/audio/build_vanishingsurvey_score.py` writes the in-game files from the approved
   "Use" files, levelled to −16 LUFS like every other score (they were approved at about −14.5 and are lowered;
   every file is limited to −1 dBFS). Keys (lesson C4, measured at the build): M01 reads D major (the relative major
   of the asked B minor, same notes) and M02's part 2 reads A major: both kept, no shift fixes a mode. M03 is B minor
   and 04A–04C are F-sharp minor as asked. The long M04 reads C-sharp minor through its middle, so Ivo's four phases
   and his custody use the approved standalone files 04A–04E (VS-12 allows either), each F-sharp minor at 130 BPM,
   and the long cue gives three stingers.

   | Moment | Cue and state | Source |
   |---|---|---|
   | Hub case page, briefing | missing-measure.brief | M01, the quiet opening |
   | *Lines That Protect* | missing-measure.intro (the first 27 s, faded) | M01 |
   | Depot and its exercise | missing-measure.depot | M01, the steadier middle |
   | Yard, *The Warning Bench* | false-consignment.yard | M02 part 1 |
   | Market | false-consignment.market (*Market of Many Hands*) | M02 part 2 |
   | Incline, cable-car rides | above-the-old-cable.incline | M03 part 1 |
   | *Routes in the Margin*, Station | above-the-old-cable.station (*The Sorting Hall*) | M03 part 2 |
   | *Reinforced Inventory* | brokers-last-lift.inventory | 04A |
   | *Appraiser's Counter* | brokers-last-lift.counter | 04B |
   | *The Last Cable* | brokers-last-lift.last-cable | 04C |
   | *Final Appraisal* | brokers-last-lift.final | 04D |
   | Custody | brokers-last-lift.custody (from 5.8 s, faded) | 04E |
   | *Every Line Restored* | every-line-restored.coda (whole, the 1.3 s lead-in cut) | M05 |
   | Results, Museum | every-line-restored.ending | M05, part 2 |

   The fifteen stingers of the music prompt file are cut, each under 3 s with a fade, none like a warning and none
   different for a genuine case and a decoy: checkpoint, manifest read, encounter cleared, case resolved, recovery
   tagged, group cleared, branch complete, cart locked, Station Sealed, phase change, safety brake, Resolve broken,
   rank awarded, Atlas layer added, preview recorded. In M37a the cues play on the case page, in the still sequences
   and in a Lab *Music* list. Gameplay cue switching is wired in M37d. `docs/production/campaign_music_direction.md`
   gets the *Lines That Must Remain* family.
9. **Sounds (§29, VS-25).** `packages/platform/src/media/vanishingsurveysfx.ts` is coded recipes (lesson J1).
   - Effects: inspection (latch, card), mark, wrong-mark correction, recovery tag, Council custody, advance, carrier
     pickup and safe drop, Rough Transfer warning, Hook drag warning, Rigger harness, Forger sleeve on and off, the
     Tripod and the Pry Bar (pickup, swing, brace, pry), Case Guard block and break, cart bell, cart motor and
     destination lock, crane swing and warning, shutter, counterweight, lift motor, safety brake, evacuation whistle.
   - Ambience beds: depot hum, yard and tram depot, market murmur (no words), incline wind and cable hum, the empty
     station.
   - Every evidence sound is the same for a genuine case and a decoy (§29). A Lab sound group *Vanishing Survey*.
     Every sound has a caption in three languages.
10. **Strings.** `apps/game/src/text/strings.m37.ts` (EN, ZH-CN, DE): the names of review 27 §4 (areas, encounters,
    phases, roles, items, tools, states), the people and places of §34.5, the provisions, branches, achievements,
    rewards, Guide and Academy names, cue names, the subtitles of both sequences, the briefing and the captions. All
    captions go through the prompt-text lint (lesson AC3).
11. **Order (review 28 check 14).** `encounters/lab-m37.yaml` is created empty and loaded after `stage6.yaml`
    (`STAGES_AFTER_M35`), so every arena of 0.36.4 keeps its index; `STAGES_AFTER_M36 = ['vanishingsurvey.yaml']`
    loads M37d's stage file after the M37 Lab rooms. The mission's record data loads from
    `missions/vanishingsurvey.yaml` beside `medicineroad.yaml`.

## Phase A scale check on the anchors (lessons W2, AD1)

1. **Keys measured now (Part A #010–#020):**
   - `enemy.ivo.sheet.idle`, `enemy.decoycarrier.sheet.idle`, `enemy.salvbrawler.sheet.idle`,
     `enemy.hookrunner.sheet.idle`, `enemy.eqguard.sheet.idle`, `enemy.caserigger.sheet.idle`,
     `enemy.forger.sheet.idle`;
   - `vehicle.vs-cart.move` (2 × 2 of 768 × 512 cells);
   - `hero.mountain.s3.sheet.tripod` (the v2 anchor), `.prybar`, `.inspect`.
2. **Reference cells and targets.**
   - Ivo idle cell 0: target 1.0 × Mountain's idle (slim, medium height).
   - Each role idle cell 0: 1.0.
   - Mountain's `TRIPOD`, `PRYBAR` and `INSPECT` against his own idle: each standing cell 1.0 ± 3 %.
   - The cable car: the car's railing at the hip of an adult standing in it (VS-20: the hero shows from the waist up),
     about 1.4 adult heights wide.
   - The tools on the floor (M37b) are as big as in the hands (`PROP-VS-TOOLS`, drawn to a 400 px adult): the
     Tripod about shoulder high, the Pry Bar about an arm long. The cases (M37b) get their size from the carrier and
     inspection sheets (lesson B2; `PROP-VS-CASES` is not to scale).
3. **New keys listed for M37b–M37d.** `enemy.ivo.*` sheets beyond the idle, the six roles' sheets, `npc.vs-*`
   (Wen Shuyi, Pan Yue, the six market people), every hero's `tripod`, `tripod-walk`, `prybar`, `prybar-walk`,
   `inspect` (eleven looks), `prop.vs-cases`, `prop.vs-decoys-a`, `-b`, `prop.vs-tools`, the four provisions.
4. **The check itself (steps 3–7 of lesson W2).** `fit_head_scale.py` over every key above; one strip per sheet at
   draw scale; one cast line-up beside Mountain (Ivo, the six roles, Mountain with the Tripod, the Pry Bar and
   inspecting, the cable car); the findings into `tools/art/size_fixes.py` with comments. A sheet whose cells differ
   from each other goes back to Pictures (B5).
5. The line-up picture is attached to the pull request and is a numbered step in `Guo_tests.md` M37a.

## Review 28 conditions met here

- Check 2: the pool gains Lin; the picker test (Sheng and Liang never offered).
- Checks 3, 4, 7, 8, 11: the ladders, the authority lists, legal transitions only; the manifest proof.
- Check 12: grade, caps, branch points; unranked runs; no grade for an invalid clear.
- Check 13: the restore merge.
- Check 14: the order lists; every existing arena keeps its index.
- Check 15: media from the "Use" files, coded sounds, the scale check.

## Tests

- **`packages/sim/test/m37a.test.ts`:** every ladder change legal and illegal; authority refused for an unlisted
  source; the advance rule (two at most, the Bay lock, no Station exit, relocation counts nothing); condition only by
  the two causes, never after the tag, never for the Tablet; the sleeve; the civilians and the ledgers; the outcome
  enumeration with points, ranks, caps, branch points and inserts; unranked and invalid runs; record encode and
  decode round trip; the restore merge; nothing written without a Vanishing Survey record (golden replays keep their
  hash).
- **`tests/media/m37a.test.ts`:** both cinematics list only approved files that exist; the inserts per record; every
  cue and stinger file exists; every sound id is a recipe with a caption; the pool and `heroOffered`.
- **`tests/lint/m37-text.test.ts`:** every new string in three languages; the prompt-text lint.
- **`apps/game/e2e/m37a.spec.ts`:** the Hub case page shows the loop and cannot launch; the Lab stills entry plays
  both sequences to the end with skip and tap to advance; the briefing draws its labels.

## Left for M37b to M37d

- **M37b:** the cases, decoys and unrelated containers in the arena, the Evidence Tray, inspect, mark and tag, the
  Decoy Carrier, exits, advances and the Terminal Recovery Bay, the Tripod and the Pry Bar, the new hero sheets, the
  provisions, in the Combat Lab.
- **M37c:** the six roles and the two specialists, carts, cranes, shutters, counterweights and the lift, the market
  evacuation and Property Care, Ivo's phases, *Final Appraisal* and his custody.
- **M37d:** the mission and everything on it, environments, UI, Museum, previews, music switching, acceptance.

## Tasks

- [x] `vanishingsurvey.yaml`, its loader and the manifest proof.
- [x] `vsledger.ts`: the ladders, authority, run record bits, merge.
- [x] The grade with its caps and branch points; the outcome enumeration test.
- [x] Lin in the pool; picker test. `lab-m37.yaml` and `STAGES_AFTER_M36`.
- [x] Case page with VS-F01 and M01; briefing backdrop with drawn labels.
- [x] Both still sequences with the heroes' lines and the inserts; the Lab stills entry.
- [x] Score build script, cue map, stingers; music direction section *Lines That Must Remain*.
- [x] `vanishingsurveysfx.ts`, ambience beds, captions, Lab sound group.
- [x] Phase A scale check on the A3 anchors; line-up picture.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m37a`, version 0.37.0, README, lessons, `Guo_tests.md` M37a.

## Results (2026-12-23)

- The record, grade and outcome enumeration as planned (`packages/sim/test/m37a.test.ts`, 24 tests).
- Media: 22 stills, the VS-F01 clip (8.0 s with its sound) and the key art from the "Use" files; 14 cue
  states and 15 stingers. M05's coda starts on its first beat after the silent lead-in (2.1 s); the
  custody cue is 22 s of 04E from 5.8 s.
- Wen Shuyi the engineer speaks as `speaker.vs-wenshuyi`: Stage 4's archivist is also *Wen Shuyi* in
  English and German (温书仪, `speaker.wenshuyi`); lesson AN1.
- Ambience bed ids: `amb.vanishing-survey.depot-hum`, `tram-yard`, `market-murmur`, `cable-wind`,
  `empty-station` (the synth picks a bed by its last word, so each word is new).
- Phase A: no fix (`size_fixes.py` M37a). The anchors fit within 2 %; Mountain's tool sheets read
  1.007–1.010 x idle on their upright cells; the cable car body is 415 px wide and 184 px tall, its
  railing at Mountain's waist.
