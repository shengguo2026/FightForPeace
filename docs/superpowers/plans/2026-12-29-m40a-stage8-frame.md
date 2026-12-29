# M40a · Stage 8 *Fight for Peace* frame: record, score, story, loop and music (0.40.0)

Roadmap row M40a (Stage 8 spec §27.9: M40 is built as M40a frame, M40b civilians, Employee Services and the support
network, M40c archive, Damon and the custody ledger, M40d the Compact force, the Yard and the Hub, M40e Rhea Calder and
Han, M40f the stage, the ending, credits and Campaign Completed).

- **Spec:** `docs/superpowers/specs/2026-11-03-fight-for-peace-stage-8-specification.md` (1.1, with the §27 production
  decisions of review 33).
- **Builder review:** `docs/review/34-stage8-builder-review.md`. Its M40a conditions are listed under *Review 34
  conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *Stage 8* ("Use" column): Part A (#001–#035),
  Batch B1 (#036–#089), `UI-S8-CHOICE` (#237), the S8-F01 clip and the eleven music files (M01–M03, M04 with 04A–04D,
  M05, M06, and Stage 1's M07).
- **Versions:** rules `m40a`, version 0.40.0.
- **Starts after:** PR 150 (the M39e playtest fixes) has merged and Guo has started M40a (2026-12-29).
- **Golden replays:** every one keeps its hash. Nothing new is written to a world or a run (lessons G1, P2, V1).

## Why this part comes first

Every M40 picture, the clip and the music were made and approved before M40 starts, so the six parts follow what each
needs from the one before. M40a takes everything that needs no new system in the arena:

- the stage's **Intervention record** (two cohorts, three archive tokens, the Custody Incident Ledger, the Yard seals
  and Hub gates, four property ledgers, six robot allocations, two branches, the leaders' custody and Rhea's attempt
  facts) and the 100-point score, pure functions of a run record (review 34 reading a);
- its front door (stage select entry with S8-F01, the briefing);
- its story (*Mandate to Protect*, the three review transitions, *The Last Order Ends* and *Peace Is Built* with every
  insert and Kael's choice);
- its music, stingers, sounds and ambience;
- the Phase A scale check on the ten A3 anchors, so a size problem shows before M40b imports the batches built on them.

## Decisions (builder calls, recorded here)

0. **Runtime check (review 34 check 1).** Every system review 34 names exists on `main` at 0.39.4 by name. Differences
   found while building are recorded as 0a, 0b, … in the Results.
1. **The stage file (review 34 checks 2 and 14).** `packages/data/stages/stage8.yaml`: `id: stage8`, `status: planned`,
   `beats: []`, `roster: [mountain, river, wind, fire, kael]`, the Stage 7 rules block as candidates and the six grade
   categories. `progression.yaml` gains the campaign entry `stage8` (`content: story.stage8.fight_for_peace`,
   `opens: { complete: stage7 }`, `status: planned`, the S8-F01 title screen). The stage select shows it after a Stage 7
   clear and cannot launch it.
2. **The record as data (review 34 checks 3–10, reading a).** `packages/data/missions/intervention.yaml` names the seven
   links, the two cohorts with their once-only hostile actions, the three archive tokens with who may spend each, the
   Custody Incident Ledger's three entries with their source, the two Yard seals, the three Hub gates, the four
   property ledgers, the six robot allocations (each with its encounter and effects; Rhea's without `interference` and
   `guidance`), the two branches with their steps, the three leaders in custody order, Rhea's three wearables and three
   designated answers, the authority list of every change and the grade's numbers.
   `packages/sim/src/objectives/intervention.ts` holds the ladders as code:
   - **Cohorts:** `Sheltered → Routes Open → Evacuating → Council Safe`; each listed hostile action once
     (`action-done` for a repeat); the completed actions give Secure (0), Delayed (1), Emergency Assisted (2); a third
     is refused (`assisted`), and so is any action once the cohort is Council Safe (`safe`).
   - **Archive tokens:** a spend by a listed source marks the token spent; a spend of a spent token adds one repeat
     incident (efficiency only); a third distinct token is refused (`special-recovery`, reading b). Damon may spend only
     the Transmission Index (`source`). Condition Complete, Reconstructed, Essential Set by the count.
   - **Custody Incident Ledger:** each entry once (`entry-done`), only by its own source; each deducts 2 Leadership
     points to 14.
   - **Damon's suite sealing:** once, an efficiency incident.
   - **Leaders:** `capture` Damon, then Rhea, then Han (`order`), each once (`captured`).
   - **Yard and Hub:** each seal once; a seal after the first gate is refused (`route-locked`); each gate once;
     `peaceHubOutcome(record)` gives the escort and barrier by spec §9 (reading c).
   - **Property:** four exclusive ledgers of player-attributed clusters (Protected 0, Disturbed 1–2, Damaged 3+).
   - **Robot:** the Stage 7 ladder per allocation (`Available → Approaching → Active → Consumed`, `Retracted` after
     the first disruption); an effect the allocation does not list is refused (`not-applicable`).
   - **Branches:** `None → Accepted → … → Rejoined` along the authored steps, or `Skipped` from None or Accepted.
   - **Rhea:** each wearable break once, the baton removal once, each designated answer once, the warned disarm once;
     none after her capture.
   - **Ordinary hostiles:** custody and fled counts.
   Every change goes through `applyPk(record, event, source)`, which refuses an unlisted source and every illegal step.
   Every export carries the `pk`/`Pk`/`PK_`/`peace` prefix (lesson AU1).
3. **The grade (spec §18, §27.7).** `peaceGrade(record, measures)` on M25 `grade100`: Civilians 25, Archive 25,
   Leadership 20, Combat 15, Property 10, Efficiency 5 with the numbers of §27.7; caps and the S rule as caps; branch
   points after the rank. Cheat-Assisted and Party Changed runs and an invalid clear (a cohort not Council Safe, or a
   leader not in custody) have no grade; a Continued run is ranked. All numbers are data (`grade:`).
4. **The outcome test.** The test enumerates every reachable fact set built by legal changes through `applyPk` (each
   cohort's condition, the archive condition and repeats, custody entries, suite sealing, both property bands, fled
   counts, branches, times) and checks points, ranks, every cap and the S rule, the branch points, refusals, the Hub
   outcome table and the inserts. Two more pure functions are tested here for later parts: `peaceAchievements(record)`
   (the five record achievements of §19) and the special-recovery refusal.
5. **Stage entry and briefing (spec §4).** The stage select shows Stage 8 after a Stage 7 clear with S8-F01 looping
   behind the entry (reduced motion shows `S8-F01-START`), one new row in `PLANNED_STAGES` (lesson AU2). The briefing
   backdrop is `S8-BRIEF` (the staging canopy table, Wenshou parked, no people): the game draws the seven link names on
   a route card, Sheng Guo's four priorities (uninvolved people first, evidence, stop coercion, live capture; spec §4)
   and the note that Kael and the Wayfarer Watch coordinate voluntarily. The picture has no writing. The Lab's
   *Stage 8* panel opens it too.
6. **Still sequences (spec §24, §27.5).** Each pair is a start picture, a slow pan and a cross-fade to the end picture.
   - `cine.stage8.mandate-to-protect`: MP01 to MP05 (35 s; spec §4: 30–40 s; captions only). MP05 carries the selected
     heroes' portraits; nobody frames the Forum as an enemy.
   - `cine.stage8.evacuation-review` (RV01), `cine.stage8.archive-review` (RV02), `cine.stage8.leader-custody-review`
     (RV03): one pair each. RV01's lines say whether both cohorts are Secure or a slower route was taken; RV02's say the
     Archive condition (Complete, Reconstructed, Essential Set). They read the record and never write it.
   - `cine.stage8.last-order-ends` (the Final Accountability Review): LO01 (Rhea orders the stand-down), LO02 (Han leaves
     the chamber), I01 (every cohort Secure) or I02 (the slower protected route), LO03 (the archives secured), I03 (The
     Full Account) or I04 (a reconstructed archive), I05 and I06 (each branch completed), I07 (Peace without Ruin),
     LO04 (the Forum under independent administration), with the selected heroes' lines on LO03 and LO04.
   - *Peace Is Built* in three chapters: `cine.stage8.peace-accountability` (PB01 proceedings, PB02 restitution, PB03 the
     Forum works again); `cine.stage8.peace-invitation` (PB04, Xu Lian's invitation reaches Kael), then **Kael's choice**
     on three text-free cards (`UI-S8-CHOICE`; the words are drawn), then `cine.stage8.peace-answer` (PB05A, B or C by
     the answer); `cine.stage8.peace-homecoming` (PB06 the rule against collective punishment, PB07 the Wayfarer Watch's
     own road, PB08 the festival, PB09 the training yard, PB10 the bridge at sunrise with Sheng Guo's closing line). The
     village heroes are in PB08 and PB09 only; the selected heroes' portraits and lines lie over PB03, PB08 and PB09.
   - `cine.stage8.title-loop`: S8-F01. `story.stage8.credits` is imported for M40f.
   - The Lab panel plays every sequence with the Lab players' heroes and one of five sample records: a clean run
     (everything Secure, Complete, Protected, clean custody), a Delayed cohort and a Reconstructed archive, an Emergency
     Assisted cohort with an Essential Set archive and custody entries, both branches, everything at once. Its choice
     card takes a click, Enter or a gamepad; the Lab never writes the profile (review 34 check 13).
7. **Music (spec §24, §27.5).** `tools/audio/build_stage8_score.py` writes the in-game files from the approved files,
   levelled to −16 LUFS and limited to −1 dBFS like every other score. Keys are kept as delivered (lesson C4); each cue
   is built at its tracked tempo.

   | Moment | Cue and state | Source |
   |---|---|---|
   | Stage select, briefing | mandate.title | M01, the quiet opening |
   | *Mandate to Protect* | mandate.intro (about 36 s, faded) | M01 |
   | Staging area | mandate.staging | M01, the even middle |
   | Entry, Atrium, Employee Services, care wing | service.forum-doors | M02 part 1 |
   | Archive, spine, vault, Damon's suite | service.hold-what-remains | M02 part 2 |
   | Operations Yard, command floor | command.command-line | M03 part 1 |
   | Withdrawal route, Hub | command.withdrawal | M03 part 2 (the lift of the last minute) |
   | Rhea: *Vector Authority*, *Baton Directive*, *Last Order*, custody | vector.authority, .baton, .last-order, .custody | 04A, 04B, 04C, 04D |
   | Review transitions | last-order.review | M05, the quiet first part |
   | *The Last Order Ends* | last-order.coda (whole) | M05 |
   | Results | last-order.results | M05, the fuller part |
   | *Peace Is Built* chapter 1 / choice / chapter 3 | peace.repair, peace.choice, peace.homecoming | M06's three chapters |
   | Museum, Campaign Completed | peace.ending | M06, the warm last section |
   | Credits medley, Stage 1 later | stage1 river-returned.theme, .whole | M07 |

   Fifteen stingers, each under 3 s with a fade, none like a warning: checkpoint, briefing confirmed, encounter cleared,
   cohort Secure, archive token secured, branch complete, gate secured, withdrawal stopped, phase change, Resolve broken
   (from M04, the short Rhea cue), leader in custody, rank awarded, achievement, Museum entry, campaign completed.
   `docs/production/campaign_music_direction.md` gets the spec's names under *Strength in Service of Peace* in place of
   the old seven (review 33 H8-7). The medley *Those Who Built Peace* is M40f.
8. **Sounds (spec §24, H8-27).** `packages/platform/src/media/stage8sfx.ts` is coded recipes (lesson J1), family
   `sfx.peace.*` (lesson AU3): the order authenticated, an exit released, the route-control pylon (warning, stopped,
   completed), a safe partition restored, the Isolation Lock and Emergency Re-seal warnings, the cohort's Council
   handoff, an archive token's warning, stopped and secured, the special recovery, Wenshou's Evacuation Guidance strip
   and Recovery Relay, the Jammer's box, the Shield Controller's field block and break, a command platform disabled, a
   route seal's warning and interruption, a Hub gate secured, the convoy, Rhea's wearable break, the baton's warned
   sweep, the warned grab, Damon's and Han's records attempts, surrender and custody, the choice card. Ambience beds
   `amb.stage8.*`: riverside, atrium-light, care-hush, data-spine, ops-yard, hub-hall, command-floor. A Lab sound group
   *Stage 8*; every sound has a caption in three languages; the warnings each have their own interval and timbre.
9. **Strings.** `apps/game/src/text/strings.m40.ts` (EN, ZH-CN, DE): the names of review 33 §4 (encounters, branches,
   links, Pressure Gates, roles, Rhea's phases, Wenshou's effects, cohort, archive and route states), the cohorts,
   tokens and property ledgers, the people (§27.3), the cue names, the subtitles of every sequence, Kael's three answers,
   the briefing labels, the captions and the Lab labels. The stage name is 为和平而战 / *Kampf für den Frieden*. The
   harm lint (no death, kill, blood in any language, word bounds, lesson AN2) runs over every new string.
10. **Order (review 34 check 14).** M40a adds no arena. `stage8.yaml` has no beats; `missions/intervention.yaml` loads
    beside `hiddenledger.yaml`.

## Phase A scale check on the anchors (lessons W2, AD1, AX1)

1. **Keys measured now (Part A #012 to #021):** `enemy.rhea.sheet.idle`, `enemy.formguard.sheet.idle`,
   `enemy.batonint.sheet.idle`, `enemy.shieldctl.sheet.idle`, `enemy.sysjammer.sheet.idle`,
   `enemy.vectorlt.sheet.idle`, `enemy.cmdanchor.sheet.idle`, `enemy.cmdstriker.sheet.idle`,
   `npc.s8-damon.sheet.suite`, `npc.s8-han.sheet.poses`.
2. **Targets.** Rhea, about 48 and of medium height: 1.0 × Mountain's idle. The seven roles 1.0. Damon and Han, older
   and of ordinary height: 0.97. Han's seated cell is a low pose (lesson AW6, about 0.62).
3. **New keys listed for M40b to M40f.** Every `enemy.rhea.*`, the seven roles' sheets, `npc.s8-*` (the cast, the
   cohorts, Ye Qing, Bai Shulan, Damon's and Han's custody and escorted walks, portraits), `robot.wenshou.s8-actions`,
   `vehicle.s8-*` (the escort, the convoy, the barrier), `prop.s8-*` (objectives, equipment, breakables, provisions),
   `vfx.s8.*`, the layers and the interface sheets.
4. **The check.** The importer prints each fit; one line-up beside Mountain (Rhea, the seven roles, Damon and Han); the
   head strip of lesson AX5; findings in `tools/art/size_fixes.py` with comments.
5. The line-up picture `docs/art/m40a-lineup.png` is a numbered step in `Guo_tests.md` M40a.

## Review 34 conditions met here

- Check 2: the stage file with its roster, `planned`.
- Checks 3 to 10: the ladders, the authority lists, the special-recovery refusal, the Hub outcome, the robot's
  Not Applicable effects and Rhea's attempt facts.
- Check 11: the grade and its enumeration.
- Checks 12 and 13: the sequences read the record only; the choice card writes nothing in the Lab.
- Check 15: media from the "Use" files, coded sounds, the scale check, the defringe pass on the cut-outs.

## Tests

- **`packages/sim/test/m40a.test.ts`:** every ladder change legal and illegal; authority; the special-recovery refusal
  and the repeat incident; Damon's one token; the custody order; the Hub table from every Yard state and gate count;
  the route lock; robot retry, consume, suppression and Rhea's Not Applicable effects; the branch steps; Rhea's attempt
  facts; the outcome enumeration with points, ranks, caps, the S rule, branch points and inserts; the achievements;
  unranked and invalid runs.
- **`tests/media/m40a.test.ts`:** every cinematic lists only approved files that exist; the inserts per record; the
  answer still per choice; every cue and stinger file exists; every sound id is a recipe with a caption; the stage
  select entry and its loop.
- **`tests/lint/m40-text.test.ts`:** every new string in three languages; the harm and key lint.
- **`apps/game/e2e/m40a.spec.ts`:** the stage select shows Stage 8 with its loop and cannot launch; the Lab panel plays
  *Mandate to Protect* and *Peace Is Built* with a choice to the end; the briefing draws its labels.

## Left for M40b to M40f

- **M40b:** Encounters 1 to 3 in the Lab writing the cohorts, Forum security, Wenshou's four effects, pickups,
  provisions, *Care Must Continue*.
- **M40c:** Encounters 4 to 6, the tokens and the special recovery in the arena, Damon, *Accounts for Every Victim*.
- **M40d:** the seven roles, the Yard, the Hub on the cargo bike, the escort and barrier.
- **M40e:** Rhea, Han, the boss allocation, custody.
- **M40f:** the stage, the record in the run, the profile's choice and Campaign Completed, the credits and medley,
  results, Museum, Academy, acceptance.

## Results (2026-12-29, 0.40.0)

- **Record and grade:** `intervention.yaml` loads beside `hiddenledger.yaml`; `packages/sim/test/m40a.test.ts` (15 tests) covers every ladder, the authority lists, the special-recovery refusal, Damon's one token, the custody order, the Hub table, the robot's Not Applicable effects, the branches, Rhea's facts and the enumeration (9 × 3 × 4 × 81 fact sets) with points, ranks, caps and the S rule. The rules id stays `m39e`: nothing in a run changes.
- **Music:** 20 cue states and 15 stingers. Tempi as tracked: M01 53 BPM (two thirds of its pulse, lesson AY2), M02 120, M03 124, 04A to 04D 140, M05 72 (its quiet opening 70.3), M06 68, M07 84. Every loop is within 2 % of its bars.
- **Pictures:** 21 start/end pairs, 7 inserts, 3 answer stills, the briefing, the credits backdrop, 4 choice cards (cut from UI-S8-CHOICE, no light rim found), the S8-F01 clip (7.98 s) and its still, and `menu-bg-s8`.
- **Scale check:** Rhea and the seven roles fit 296 px from cell 0 (scales 0.983 to 0.997), Damon 0.96 and Han 0.953 for 287 px. Head widths agree pose by pose within 6 % except Han's cell 1 (hand at his glasses) and the Command Striker's cell 3 (head turned). Han's seated cell stands 244 px, 0.82 of his standing height, higher than the 0.62 estimated, because the chair pose keeps the back upright. The Shield Controller's helmet is inside his 296 px, so his shoulders stand level with the others (unlike the Stage 7 Shield Escort). No size fix needed; noted in `size_fixes.py`. Every anchor went through the defringe pass.
- **Sounds:** 30 coded `sfx.peace.*` recipes (380 in the Lab), seven ambience beds.
- **Lab:** the *Stage 8* panel plays every sequence; Kael's choice takes a click, the arrows and Enter, or a gamepad (d-pad or stick and A), and is never written to a profile.
- **Older tests:** M36a's stage list adds `stage8`; M37d and M38d now check their neighbours by name (lesson AY1).
