# M32b · Stage 5 journey: *The Bell Before Dawn* (0.32.1)

Roadmap row M32b (review 14, item S5-16: M32 is built as M32a systems, M32b journey and M32c
Chronicle, Remix and media). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-5-specification.md` (1.1, §24
production decisions). Builder review: `docs/review/17-stage5-builder-review.md` (its M32b
conditions are listed under *Review 17 conditions*). Systems from M32a
(`2026-12-06-m32a-stage5-systems.md`), objectives and grade from M25, the arena-beat journey
from M28, grace and the reward table from M30, aids and rival rules from M31b. Rules version
`m32b`, version 0.32.1. Every golden replay keeps its hash (lesson P2: new run facts ride in
spare bits; Stage 5 journey fields are written only for Stage 5).

M32b plays Stage 5 from the Ledger Annex to Rovan's custody and the evidence comparison, with
its four ledgers, infrastructure, branches, checkpoints, grade, results, achievements, rewards
and the Stage 6 record, solo with either hero and in co-op. The Stage 5 environments are
imported here so the historical village looks right from the first playtest (all approved);
stills, F01, music, Guide, Museum, Chronicle and Remix are M32c. Until then story moments are
captions over the fight, the epilogue cards tell the ending and the Stage 4 cues stand in.

## Decisions (builder calls, recorded here)

1. **The stage file.** `packages/data/stages/stage5.yaml`, stage id `stage5`, content ID
   `story.stage5.bell-before-dawn` (kebab-case, lesson I1), `roster: [young-sheng-guo,
   liang-zhen]` (solo picks one at the briefing, co-op assigns both, §4). Arenas in
   `packages/data/encounters/stage5.yaml`, loaded after the M32 Lab rooms; the corridor
   `s5-relay-ride` is appended to `mounted.yaml`. Each beat names its area (`ledger-annex`,
   `trade-entrance`, `relay-road`, `reserve`, `storehouse`, `warning-gate`, `workshop`).
2. **Five acts, eight encounters, fifteen beats** (spec §6, names §24.5):

   | Act | Beats | Checkpoint |
   | --- | --- | --- |
   | 1 Ledger Before Dawn | The Ledger Annex (compare the order, the reserve ledger, the merchant seal and the wagon weight: Su Yan's receipts Identified; no enemies), *The Weight That Did Not Match* (the infiltrators attack early) | start; CP1 *Ledger Discovery* at *The Weight That Did Not Match* (after the comparison) |
   | 2 Old Trade Entrance | *False Colours Fall* (disguised False Merchants reveal; the concealed weapons and Brann Holt's testimony Identified), *Hold the Old Gate* (Du Shan's trade-entrance workers; the gate channels; Qiao's warning) | — |
   | 3 Relay Road and Communal Reserve | the Reserve Relay Ride (village horses, Mounted Raiders, on-foot fallback), *Grain, Seed and Medicine* (Fang Ru's reserve staff, the five reserve categories) → optional *The Ledger Holds* (Su Yan's clerks, the annex fire) → *Buckets against Torches* (Torch Saboteurs, fire response; the Communal Stew after it) | CP2 *Warning Raised* at the ride (after the gate) |
   | 4 Storehouse Platforms | the Reserve Wagon Passage (60–90 s on the platform), *Riders at the Platforms*, *The Storehouse Line* (Tan Xiu's evacuees), *Storehouse Interception* (Rovan: *Mounted Road-Cutter*, *Convoy Weapon Control*, the Broken Wagon, the injury and the handoff; Rovan withdraws) | CP3 *Reserve Secured* at the wagon passage; CP4 *Storehouse Interception* at Rovan; the transition snapshot after the handoff |
   | 5 Warning Gate | optional *The Warning Endures* (the workshop: looters, the cabinet, Qiao's mallet, the warning component) → *The Last Approach* → *The Road-Cutter Stopped* (*Road-Cutter's Last Stand*, custody, the evidence comparison) | CP5 *Measured Hand Stand* at Rovan's last stand |

   Branches are chosen by the exit lane as in Stages 2–4 (upper half: the branch).
3. **Ledgers on M25 (review 17 check 4).**
   - *People:* three units on the `people` ladder (Secure at 0 completed actions, share 100;
     Strained at 1, share 60) with `grace: 3600`; Cleared is the M25 Safe phase. Du Shan's
     workers in *Hold the Old Gate*, Fang Ru's reserve staff in *Grain, Seed and Medicine*,
     Tan Xiu's evacuees in *The Storehouse Line*. Su Yan's clerks are a branch unit (not
     graded, they shape the branch result). Qiao is never a unit (§7.1).
   - *Reserve:* five cases (`start: collected`, outcome `reserve`: Secured undisturbed 100,
     Secured after recovery 70, left Contested at the exit 30: an avoidable loss, never a
     hold on the exit, §7.2). The one canonical wagon loss is scripted scenery, attributed
     `canon`, and is no case.
   - *Warning:* Qiao's event writes Warning Raised (a story flag, never a player action);
     the perimeter is Contained while no gate channel in *Hold the Old Gate* completed,
     Strained after one. The gate stays damaged in every run (a canon state).
   - *Evidence:* four cases with no hostile channel: Su Yan's receipts (act 1), the concealed
     weapons and Brann's testimony (act 2), the route and depot records (Rovan's custody).
     Each is Identified where found and Authenticated by a comparison hold in its beat; all
     four are Committed by the final evidence comparison after Rovan's custody, which ends
     the stage (§7.4: Oren's guilt commits only then). No grade points (§7.4).
   - *Infrastructure:* tagged breakables per region (§13.2) with sourced incidents (M32a).
4. **Qiao's warning in-engine (S5-7).** In *Hold the Old Gate*, once the gate's first channel
   starts, Qiao's story actor runs to the bell platform, rings the bell (near and distant bell
   layers) and holds the mechanism (`NPC-S5-QIAO-WARNING`); the caption says she holds it. The
   arena then plays on; she is not shown again in play. The still sequence (Q01–Q03) follows
   the beat in M32c. She cannot be reached, hit, saved or blamed: the actor has no collision
   and the event runs whatever the heroes do.
5. **The Broken Wagon, the injury and the handoff (review 17 check 5).** In *Storehouse
   Interception*, at Rovan's 55 % device the Broken Wagon runs its one warned pass; Liang (the
   player in co-op and solo Liang, the story actor in solo Sheng) braces it while the
   evacuees clear (`HERO-LZ-WAGON-INJURY`), then the protected transition: solo Sheng: Sheng
   fights on, Liang leaves play; solo Liang: `handOver` to Sheng with mapped resources and the
   cache; co-op: the Liang player becomes the Field Protector supporter (reading a). The
   evacuees are never hit (the mover never hits a person). The caption tells Sheng's rescue;
   the R01 still follows in M32c. The run writes the **transition snapshot** (a full run copy,
   not a numbered checkpoint): any defeat after it restores there, never to CP4.
6. **Rovan across two beats.** *Storehouse Interception* holds his first two phases; at 35 %
   he withdraws (M32a decision 6) and the beat clears when his raiders are down. *The Road-
   Cutter Stopped* resumes him from the carried record (CP5 stores it). His custody, then the
   final evidence comparison (an examine at the gate: the four anchors side by side), ends
   the stage, so the clear always follows a legal defeat.
7. **After the injury the run has one mobile fighter.** In co-op every beat after the
   transition (both act 5 encounters, the optional workshop and Rovan) uses its solo lineup
   and solo hazard schedule (reading a), so co-op is never harder than solo for Sheng alone.
   One provision of act 5 waits at the supporter's post in co-op and on the floor in solo
   (reading b).
8. **Grade (spec §15.1) on the shared M25 module, four new measures.** Combat Mastery 30
   (`control`: 100 − 20 per continue − 5 per down), People Protection 25 (`people`: the average
   share of the three groups), Reserve Stewardship 20 (`reserve`: the average outcome of the
   five categories), Infrastructure Discipline 10 (`collateral`: 100 − 20 per hero incident
   cluster; enemy and canon incidents never count), Transport Control 10 (`transport`: the
   ride's forced dismounts, −50 each, and the supply wagon's worst state, −25 for Damaged and
   −50 for Critical) and Boss Discipline 5 (`boss`: 100 for a Resolve surrender or a Stagger
   final blow, 50 for the forced capture). Ranks S 90, A 75, B 60 (candidates). No speed
   category and no efficiency measure (§15.1). Each completed branch adds **5 leaderboard
   bonus points** shown beside the grade and kept in the Run Archive, never in the rank.
   Cheat-Assisted: no grade (`cheat: none`). Fixed history never enters a measure.
9. **Results: Fact, Performance, Integrity (§19.3).** The results screen has three parts:
   *Fixed Historical Outcome* (Qiao, Liang, Rovan, Oren, the exile; the same text in every
   run), *Player Performance* (grade, rank, bonus, difficulty, heroes, the five ledgers,
   ride and wagon, collateral, branches, Rovan, achievements, rewards) and *Run Integrity*
   (Standard, Assisted, Cheat-Assisted, Continued, proxy, reassignment).
10. **Epilogue cards** in a fixed order: Rovan's custody and treatment, each People group by
    its condition, the reserve, the perimeter, the four anchors committed, each completed
    branch, Brann's testimony, Oren's guilt, the Month of Reckoning (Sheng's proposal, Zhao's
    ruling, the exile), the present return, the road to Stage 6. Only inserts vary with the
    run, never a fact (review 17 check 2).
11. **Rewards (spec §15).** Eight achievements with the §15.2 names (rule kinds: `clear`,
    `branch` ×2, `branches` (*Memory Defended*), `people`, `reserve`, `steady` (no forced
    ride dismount and the wagon never Critical) and `bound` (custody after an Exact Block and a
    Counter in Rovan's encounter)); none needs co-op. First eligible clear: itemized Credits.
    First eligible A: the warning-bell emblem; first S: *Keeper of the First Warning*; once,
    idempotent, never for Cheat-Assisted or Continued runs (the M30 reward table). Any clear
    (Cheat-Assisted included) records Stage 5 complete for the Stage 6 gate (content in M36).
12. **Assisted aids** (§18.3) reuse the three M31b aids, chosen on the stage screen for a local
    run: *Extended Protection Window* disables *Every Evacuee Safe* and *Reserve for
    Tomorrow*; *Guided Road Control* (the steering assistance, here on the horse) disables *Steady Through the Alarm*;
    *Extended Grapple Response* disables *The Road-Cutter Bound*. Any aid makes the run
    Assisted, with its own records.
13. **Cheats (§18.4), no new code.** A stage may list cheats as not applicable: Stage 5 lists
    `SAFEPASSAGE`, which shows **Not Applicable in This Stage**. `FULLPANTRY` fills ordinary
    containers only (never the stew), `QUIETCROWD` never removes Veterans, Captains, branches
    or Rovan, `TRUSTYTOOLS` covers carried weapons only, `HOMECOMING` restores the latest exact
    checkpoint or the transition snapshot.
14. **Population (spec §10.4, lesson O3).** Solo ordinary enemies Easy 18, Medium 24, Hard 30,
    Extreme 34, Ultimate 38; co-op about 37 % more before the injury; at most four at once solo
    and six in co-op; one active mounted lane solo, two staggered in co-op. Veterans and
    Captains replace ordinary slots. A per-beat probe (lesson R1) and the co-op bot (R2)
    check the counts and the waits before tuning anything else.
15. **Provisions** (§13.3): equal total value solo and co-op; the Communal Stew once, after
    *Buckets against Torches*; nothing carries over between acts or duplicates through a
    checkpoint; co-op items appear for a second hero who joins mid-beat (lesson R3).
16. **Suspend Stage (§19.1).** At a checkpoint (or the transition snapshot) the pause menu
    offers *Suspend Stage*: one transactional record in the profile, consumed when the run is
    resumed from Play. Built for every journey stage, offered first for Stage 5.
17. **Environments.** `tools/art/import_stage5_backdrops.py` brings in the seven areas' four
    layers (`bg.stage5.<area>.<layer>`, from the approved `ENV-*-FAR/MID/FLOOR/FG` files) and
    maps every Stage 5 arena, the corridor and the M32a Lab rooms of the same places
    (`STAGE5_ROOM_AREA`).

## Review 17 conditions met here

- Check 2: the epilogue and results are written by the clear in a fixed order; a test restores
  every checkpoint with each ledger in each state and shows the canon unchanged.
- Check 4: the ledger facts the results show ride in the run record (P2) and a continue keeps
  them (O2); no ledger state changes without a visible hostile action (H3, test).
- Check 5: the transition snapshot; a defeat after the injury never restores CP4; the injury
  happens exactly once per run in every solo and co-op route (test).
- Check 8: the active hero per slot, the cache, the supporter's used actions and Rovan's
  carried record are in the run record and its checkpoint copies; restores of CP1–CP5 and the
  snapshot never improve, reroll, repeat or reverse anything (test).

## Tests

- `packages/sim/test/m32b.test.ts`: route, checkpoints and the snapshot, registry order,
  population and provisions per difficulty, the four ledgers (each transition and its source),
  Qiao's event runs whatever the heroes do, the injury once in each route, the mapping and the
  cache in solo Liang, the supporter in co-op, one-fighter lineups after the injury, Rovan's
  carry with no refill, custody before the clear, the grade and bonus, aids, cheats, epilogue,
  checkpoint restores, determinism.
- `packages/sim/test/m32b-journey.test.ts`: bot runs of the whole stage, solo Sheng, solo Liang
  and co-op, at Medium and Ultimate; the bot knows every new objective variant (lesson P1).
- `packages/platform/test/m32b.test.ts`: campaign (Stage 5 after Stage 4, the Stage 6 record),
  achievements and aid eligibility, rewards once, Assisted and Continued records, Suspend
  Stage round trip.
- `apps/game/e2e/m32b.spec.ts`: Play → Stage 5 → briefing (hero pick) → the first beat;
  results with the three parts; Suspend and resume.
- Strings: `apps/game/src/text/strings.m32b.ts` (EN, ZH-CN, DE): beats, objectives, ledgers
  and states (§24.5), captions, epilogue cards, results, achievements, aids.

## Left for M32c

Stills and chapters (opening, transition, Qiao, Liang, custody, Month of Reckoning, present
return, branch inserts), F01, the *Warning Remembered* score and stingers, the title screen,
the Guide chapter *Answer the Bell*, Museum, dossier and Campaign Chronicle entries, Store
previews, Chronicle authentication and Canonical Replay, Mission Remix, Wi-Fi role
reassignment, Academy Free Practice access, and acceptance (§21, §22).

## Tasks

- [x] Plan (this file).
- [x] Data: arenas, stage, corridor, ledgers, campaign, achievements, rewards, cheats list.
- [x] Sim: ledger measures and grade, transition snapshot, Rovan's carry on the route, story
      events, one-fighter lineups, results, epilogue.
- [x] Shell: briefing with hero pick, captions, handoff announcement, results in three parts,
      Assisted records. (Suspend Stage moved to M32c, see Built as.)
- [x] Backdrops (`tools/art/import_stage5_backdrops.py`).
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m32b`, version 0.32.1, README, lessons, `Guo_tests.md` M32b.

## Built as (differences from the decisions above)

- **Hero pick:** solo picks young Sheng Guo or Liang Zhen on the hero screen before the
  briefing (the stage roster rule), not on the briefing itself; co-op takes both in roster
  order.
- **Liang's injury:** the transition is told by a caption (`m32b.story.handoff-*`) over the
  fight; there is no separate Liang story actor. The stills come in M32c.
- **Stand-ins until M32c:** Stage 5 uses Stage 4's title screen and plays the Stage 4 cues
  for the matching beats (`STAGE5_MUSIC_STANDIN`).
- **Suspend Stage (decision 16)** is not built in M32b. It needs a profile record of a whole
  world plus a resume path through Play, which is more than a journey milestone should carry
  untested; it moves to M32c with the other run-flow work.
- **Bot coverage:** `m32b-journey.test.ts` runs Medium only (solo Sheng, solo Liang, co-op),
  as Stage 4 did; the bot does not clear Ultimate within three hours of game time, so Hard and
  above are covered by Guo's manual runs.
- **HUD portraits:** the two historical heroes' portraits were added to the shell art
  (`tools/art/import_shell_art.py`); M32a had left the HUD picture empty for them.
- **Balance:** the per-beat probe moved one False Colours guard to Hard, the Reserve's second
  merchant to Medium, put a Grain Bun in the Last Approach and split the Interception into the
  raiders first and Rovan second; every structure stands in the back row (lesson O1).
