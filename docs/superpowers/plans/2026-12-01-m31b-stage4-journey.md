# M31b · Stage 4 journey: *The Weight of Inheritance* (0.31.1)

Roadmap row M31b (review 13, item S4-16: M31 is built as M31a systems, M31b journey, M31c
media and hardening). Spec: `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-4-specification.md`
(1.1, §24 production decisions). Builder review: `docs/review/15-stage4-builder-review.md`
(its M31b conditions are listed under *Review 15 conditions* below). Systems from M31a
(`2026-12-01-m31a-stage4-systems.md`), objectives and grade from M25, the arena-beat journey
from M28, grace and Hub-era rewards from M30. Rules version `m31b`, version 0.31.1. Every
golden replay keeps its hash (lesson P2: new facts ride in spare bits; Stage 4 journey fields
are written only for Stage 4).

M31b plays Stage 4 from the Council Transfer Yard to Kael's custody and *Truth Under Seal*,
with its grade, results, achievements, rewards and the Stage 5 unlock. Stills, music, the
Stage 4 environments, the Guide card, the Museum and acceptance are M31c; until then the
arenas stand on earlier backdrops (as the M31a Lab rooms do), the Stage 3 cues stand in for
the score and *Truth Under Seal* is told by the in-engine epilogue cards.

## Decisions (builder calls, recorded here)

1. **The stage file.** `packages/data/stages/stage4.yaml`, stage id `stage4`, content ID
   `story.stage4.weight-of-inheritance` (kebab-case, lesson I1; spec §24.3 writes
   underscores). Arenas in `packages/data/encounters/stage4.yaml`, loaded after the M31 Lab
   rooms (`FROZEN_LATE_STAGES` unchanged: new stage files append, lesson G1). The corridor
   `s4-broken-road` is appended to `mounted.yaml`.
2. **Five acts, ten encounters, fifteen beats** (spec §6, names §24.4):

   | Act | Beats | Checkpoint |
   | --- | --- | --- |
   | 1 Council Transfer Yard | Seals at the Gate (the originals start Secure in the van: the seal tutorial, both tools), Release of the Convoy (Wen Shuyi walks to the van) | start |
   | 2 Changling Trade Road | Barrier across Changling (barriers the Tire Iron opens, a Bike Pursuer from Medium), Travelers on the Shoulder (Pei Lan's travelers, **first breach**, Soren's Line as its second wave) | CP1 at Barrier across Changling (after the convoy release) |
   | 3 Damaged Waystation | Shutters Down → optional *No One Left at the Waystation* (Ma Jun's annex group) → The Evacuation Corridor (He Dalin's group, Chen Yue's Hold as its second wave) | CP2 at Shutters Down (after Soren's withdrawal) |
   | 4 Broken-Road Pursuit | the Broken-Road ride (Council bikes, Bike Pursuers as Road Riders), Riders on the Broken Road → optional *The Record Survives* (the separated recorder) → Where the Road Gives Way | CP3 at the ride (after the waystation clearance and Chen's withdrawal) |
   | 5 Evidence-Facility Approach | Dividers and Document Carts (**second breach**), The Last Barrier (the final withdrawal), The Weight He Carries (Kael), then *Truth Under Seal* | CP4 at Dividers and Document Carts (after the pursuit), CP5 at Kael |

   Branches are chosen by the exit lane as in Stages 2 and 3 (upper half: the branch).
3. **Chain of custody on M25 (review 15 checks 1–3).** The sealed originals are one case per
   act that shows them (`outcome: originals`, `start: collected`): Seals at the Gate (the
   seal tutorial) and the two breach beats. Exactly two breach channels exist in the stage,
   `kits: [cbreaker]`, so breaches happen only from Extreme (spec §10: the Convoy Breaker is
   the Extreme specialist). A new case flag **`commit: true`** holds the exit while the case
   is Disturbed, so a breach is always recovered inside its encounter and committed before
   the next checkpoint (spec §7.4). The archivist and the three groups are units on the
   `testimony` ladder with `grace: 3600` (one bounded disruption each); their disruption
   channels are staggered, one marked action at a time solo. The recorder is a case
   (`outcome: recorder`, `commit: true`) in the optional branch only: skipped, it is Lost.
4. **Rivals never score (review 15 check 4, lesson Q3).** A fleeing fighter whose profile is
   a rival is not counted in `stats.fled` (nor defeated nor surrendered); the run records the
   beat in a new journey list `withdrawals`, and the beat's `withdraw:` story moment plays
   (Soren shields the travelers, Chen turns to the injured). The final withdrawal is The Last
   Barrier's `storyClear`.
5. **Grade (spec §15), the shared M25 module, three new measures.** Evidence and chain of
   custody 40 (`custody`: the originals' worst outcome 80 %, the recorder 20 %: Intact 100,
   Damaged 50, Lost 0), archivist, traveler and civilian safety 25 (`people`: the average
   testimony share of the spine groups, Protected 100, Disrupted 60), combat and nonlethal
   control 25 (`control`: 100 − 20 per continue − 5 per down, −10 when Kael's custody was
   the forced capture rather than his Resolve), resource and active-time efficiency 10 (the
   M30 `efficiency` measure, par 1500/2100/2700 s, 240 s per completed branch). Ranks S 90,
   A 75, B 60. New data **`custodyCaps`**: a breach and a disruption in one run cap at A, a
   second breach caps at A, two or more groups disrupted (major avoidable protected damage)
   cap at B. A Lost recorder has no cap. Cheat-Assisted: no grade (`cheat: none`).
6. **Truth Under Seal and Stage 5 (review 15 check 3).** Kael's beat holds the four seals as
   the stage evidence: it appears once he is in custody and examining it ends the stage, so
   the clear always follows a legal defeat. The epilogue cards tell the canon in a fixed
   order (custody and treatment, the originals, each group, each branch, the recorder, the
   rivals' escort, the four seals, Sheng Guo's distinction, Xu Lian, Kael's choice, the road
   to Stage 5); only the inserts vary with the run, never a fact. Stage 5 opens through the
   campaign completion of `stage4` (any clear, Cheat-Assisted included), never through a
   branch, the recorder or the grade.
7. **Assisted aids (spec §18.2, review 15 check 7).** Three aids, chosen on the stage screen
   for a local run, ride in spare bits of the run's encoded `assist` byte (lesson P2):
   *Extended Protection Window* (hostile-action tells last half as long again), *Guided Road
   Control* (the existing pursuit steering assistance) and *Extended Grapple Response* (the
   Grab Escape window twice as long). Any aid makes the run Assisted: results and records
   are kept in their own `assisted.*` category, ordinary Credits stay, and each aid disables
   exactly the achievement §15 names (data: `aids:` on the achievement). Wi-Fi runs start
   without aids (the shared consent screen is M31c).
8. **Rewards (spec §15).** Eight achievements with the §15 names (new rule kinds `chain` and
   `testimony`; `steady` for the ride; a co-op `clear`). The first eligible A grants the
   *Verified Passage* emblem and the first S the *Keeper of the Chain* title, once,
   idempotent, never for a Cheat-Assisted run (the M30 reward table, keyed by content ID).
9. **Population (spec §10, lesson O3).** Solo ordinary enemies Easy 20, Medium 28, Hard 32,
   Extreme 35 (two Convoy Breakers), Ultimate 38 (two Counter Grapplers); co-op adds about a
   third. Provisions follow §13.3: Medium solo three noodle boxes, two drinks and two nut
   bars; Easy one more of each, Hard one fewer noodle box, Extreme also one fewer drink,
   Ultimate also one fewer nut bar; co-op one more of each; one lunchbox per active hero
   before Kael (scenery items gain `coop: true`; a second hero who joins mid-beat gets the
   beat's co-op items then). The balance pass kept the opening acts light at Easy and
   Medium (the gate's Interceptor and the first one on the shoulder arrive from Medium, the
   shoulder's Restraint Controller moved to the Changling barrier) so the counts hold and
   the first hour is not the hardest.
10. **Presentation stand-ins.** Stage 4 heroes wear the Stage 3 outfit (spec §24.1); the
    pursuit's Road Riders are drawn as on the M31a Broken-Road Test Track; the protected
    people and evidence use their M31a sheets; story moments appear as captions over the
    fight; the stage plays Stage 3 cues until its own score (M31c).

11. **A rider's pass is bounded (lesson O1).** Two heroes pinned against the arena edge in a
    Bike Pursuer's lane pushed the bike back every frame and the pass never ended (found by
    the co-op bot run). A pass now ends after one arena crossing plus half a second, as it
    ends at solid scenery. The Stage 4 test bot guards a pass in its lane and strikes a
    rider at rest, as a player learns to.

## Review 15 conditions met here

- Check 1: run-level facts (breaches, disruptions, withdrawals, recorder) live in the journey
  record, which only Stage 4 writes; a continue keeps them (lesson O2).
- Check 3: the ending is written by the clear; a test restores every checkpoint with the
  originals in each state and shows the ending unchanged; story text names no sponsor.
- Check 4: a rival's withdrawal never adds score, Credits or a defeat (test).
- Check 7: the aids disable exactly §15's achievements; a restore of CP1–CP5 never improves,
  repeats or rerolls a breach, a disruption or the recorder (test).

## Tests

- `packages/sim/test/m31b.test.ts`: route and checkpoints, registry order, population and
  provisions per difficulty, commit, breaches only by the Convoy Breaker from Extreme, one
  disruption per group, the recorder states, rivals never score, the grade and its caps,
  aids, epilogue, checkpoint restores, determinism.
- `packages/sim/test/m31b-journey.test.ts`: bot runs of the whole stage, solo and co-op.
- `packages/platform/test/m31b.test.ts`: campaign unlock (Stage 4 after Stage 3, Stage 5 gate
  after Stage 4), achievements and aid eligibility, rewards once, Assisted records.
- `apps/game/e2e/m31b.spec.ts`: Play → Stage 4 → briefing → the first beat; results.
- Strings: `apps/game/src/text/strings.m31b.ts` (EN, ZH, DE).

## Left for M31c

Stage 4 environments, stills (intro, backstory, *Truth Under Seal*), F01 and E06, the five
cues and stingers, the Guide card *Protect the Chain*, the Museum token and *The Four Seals*,
Store previews, the Academy lessons and Kael Matchup Lab, Wi-Fi aid consent, and acceptance
(§21, §22 A).

## Tasks

- [x] Plan (this file).
- [x] Data: arenas, stage, corridor, campaign, achievements, rewards.
- [x] Sim: commit, rival withdrawals, custody measures and caps, aids, results, epilogue.
- [x] Shell: stage screen aids, briefing, story captions, results, Assisted records.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m31b`, version 0.31.1, README, lessons, `Guo_tests.md` M31b.
