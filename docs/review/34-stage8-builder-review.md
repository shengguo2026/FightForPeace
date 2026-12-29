# Review 34 · Stage 8 *Fight for Peace* builder review (review 33 H8-26)

Date: 2026-12-29, at the start of M40. Specification:
`docs/superpowers/specs/2026-11-03-fight-for-peace-stage-8-specification.md` (1.1, with the §27 production decisions of
review 33). Companions: `docs/review/33-stage8-production-readiness.md` (H8-1 to H8-28, accepted 2026-12-20),
`docs/review/32-stage7-builder-review.md` (the template for this check), `docs/review/10-combat-constitution-audit.md`,
`lessons_learned.md` (pre-flight checklist, lessons A1 to AX7).

**Engine state.** I checked `main` at 0.39.4 after the M39e playtest fixes (PR 150, c25b77c). Every system this review
leans on is on `main`: the M24 support robot (`shared/robot.ts`), the M25 hostile channels, condition ladders and grade
(`objectives/channels.ts`, `objectives/state.ts`, `objectives/grade.ts`), the M33 live custody (`combat/custody.ts`), the
Stage 6 ride and route (`mounted/s6ride.ts`, `stage/s6route.ts`), the Stage 7 cargo bike with its Pressure Gates
(`mounted/s7ride.ts`, `stage/hlroute.ts`), the Stage 7 record with authority lists (`objectives/hlledger.ts`), Silas's
shield, purge sequence and untargetable leader rules (`shared/m39d.ts`, `enemies/boss.ts`) and the profile's story
choices (`progress/missions.ts`, `recordStoryChoice`, with `story.stage8.kael-reunion` already registered in
`missions.yaml` since M26).

**Media.** Every M40 file is delivered and approved: the 259 pictures of `codex_prompts_stage8.md` (Pictures
`FightForPeace/APPROVED_VARIANTS.md`, *Stage 8* section, reviews of 2026-12-24 and 2026-12-25), the S8-F01 clip (review
of 2026-12-24) and the eleven music files (review of 2026-12-22: M01 to M03, the short M04 with its four phase files
04A to 04D, M05, M06 and Stage 1's M07). So review 33's start condition holds. Lessons recorded during M39 (AU1 to AX7)
were re-checked against the prompts and the spec: none changes a prompt. AU1 (prefix every export of a new objectives
module), AU2 (a planned stage's front door is a table row), AU3 (a sound family is letters only), AW5 (every cut-out is
defringed, checked by a test), AX1 and AX5 (measure a batch against its anchor, pose by pose, by the head) and AX7 (a
counter tests its own condition) are carried into the plans.

**Result.** Review 33 H8-26 named five parts new to the engine; this check confirms them and finds one more:

- the **third-token special recovery**: the one restore in the campaign that keeps a worse state than the checkpoint
  (Archive at Essential Set, the first two tokens still committed) while returning to the encounter boundary;
- the **Yard-to-Hub route inheritance** that the Hub can only improve: two inputs (the Yard's completed seals and the
  Hub's gate successes) give one bounded outcome, never a worse one than the Yard left;
- the **Custody Incident Ledger**: three once-only entries by two noncombatants, scored only in one category and with no
  rank cap of its own;
- **Rhea's wearable breaks** that reward a break without punishing an intact piece (each break is one stagger and one
  removed benefit; all surviving functions disconnect at *Last Order*);
- the **transactional Campaign Completed commit** with the Final Accountability Review;
- **two cohorts whose conditions come from different hostile actions** (three pylons for the public cohort, two named
  once-only actions for the employee cohort), where Stage 7's groups all shared one action kind.

Each maps onto an existing system with a small extension; none needs a stage-only combat fork. Sixteen checks follow.
Every check passes; fourteen pass with conditions that a milestone must meet.

Three answers needed a builder reading. They are recorded here and in the plans, and none changes the approved product:

- **(a)** The cohorts, the archive tokens, the Custody Incident Ledger, the Yard seals and Hub gates, the four property
  ledgers, the six robot allocations, the two branches, the leaders' custody and Rhea's attempt facts are one
  **Intervention record** with authority lists, pure functions of a run record, as Stage 7's record is (M39a). M40a
  builds and tests it before any room exists; M40b to M40e write it from the arena and M40f carries it in the run
  (encoded only when present, lesson P2).
- **(b)** "If a third distinct token would be spent, a special recovery returns to the encounter boundary" is a
  **refusal** of the record: spending a third distinct token returns `special-recovery` and changes nothing, and the
  arena (M40c) restores the encounter boundary with the record exactly as it was before the refused event (two tokens
  spent, every unrelated incident, the time and the resources kept). So the recovery cannot improve the record and
  cannot be farmed: the record it restores is the one that refused. A repeated spend of an already spent token is not a
  refusal: it counts one repeat incident (efficiency only).
- **(c)** The Hub is a function, not a second state: `hubOutcome(record)` reads the Yard's completed seals (0 Route
  Secured, 1 Route Disrupted, 2 Route Forced) and the gate successes (0 to 3) and gives the escort (`none`, `neutral`,
  `active`) and the barrier (yes or no) by the table of spec §9. A seal after the first gate is refused (`route-locked`),
  so the Hub can only improve what the Yard left. Rhea's allocation and the *Every Vector Answered* progress are part of
  the record; a restart from Phase 1 copies the pre-attempt record back exactly (no mid-Rhea checkpoint, §17).

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Who can play (four heroes and Kael; 5 solo, 10 pairs) | **Pass with conditions** (M40a roster; M40f picker) |
| 3 | Cohorts: lifecycle, two action sets, the Council Safe lock | **Pass with conditions** (M40a ladders; M40b arena) |
| 4 | Archive tokens, the repeat incident and the special recovery | **Pass with conditions** (M40a refusal; M40c restore) |
| 5 | The Custody Incident Ledger and the leaders' custody order | **Pass with conditions** (M40a ladder; M40c, M40e arena) |
| 6 | Yard seals and the Hub outcome | **Pass with conditions** (M40a table; M40d arena) |
| 7 | Six robot allocations, Rhea's Not Applicable effects | **Pass with conditions** (M40a ladder; M40b, M40e arena) |
| 8 | Property ledgers and exempt objects | **Pass with conditions** (M40a ledger; M40b–M40d objects) |
| 9 | Branches: steps, skip, no gate on S | **Pass with conditions** (M40a ladder; M40b, M40c arena) |
| 10 | Rhea's wearables, baton and *Every Vector Answered* | **Pass with conditions** (M40a record facts; M40e fight) |
| 11 | The 100-point grade and its enumeration | **Pass with conditions** (M40a; measures in M40f) |
| 12 | Review transitions: four, fixed order, no state change | **Pass with conditions** (M40a sequences; M40f commits) |
| 13 | Kael's choice: profile-stored, no outcome change | **Pass with conditions** (M40a sequence and card; M40f profile) |
| 14 | Order: new data loads after the frozen files | **Pass** |
| 15 | Media from the "Use" files, coded sounds, the scale check | **Pass with conditions** (each part's import) |
| 16 | Campaign Completed is one transaction | **Pass with conditions** (M40f) |

## 1 · The shared runtime

Every module named above exists at 0.39.4 under that name; `HIDDEN_LEDGER` and `applyHl` show the record pattern the
new module copies. The `export *` namespace already holds `evidencePoints`, `combatPoints`, `propertyPoints`,
`efficiencyPoints`, `exchangeSetup` and the `hl*` helpers, so every Stage 8 export carries the prefix `pk` (types `Pk…`,
constants `PK_…`) or `peace…` (lesson AU1).

## 2 · Who can play

`stage8.yaml` names `roster: [mountain, river, wind, fire, kael]` in M40a and is `planned`, so no picker reads it until
M40f. Unselected Kael grants nothing (§4); nothing in the record depends on Kael.

## 3 · Cohorts

`cohort.public`: `Sheltered → Routes Open → Evacuating → Council Safe`; its hostile actions are the three route-control
pylons, each once-only; the first completion gives Delayed and the second Emergency Assisted, and any later completion
is refused (`assisted`). `cohort.employee`: the same lifecycle; its actions are *Isolation Lock* and *Emergency
Re-seal*, each once-only, either one Delayed and both Emergency Assisted. A repeated action (the same pylon, the same
named action) is refused (`action-done`) and an interrupted one writes nothing. Council Safe locks the condition
(`safe`). People have no Health and no other state (§5). **Condition for M40b:** the Jammer's suppression of the exit
indicators writes nothing to the record (§5: tactical pressure only), and a test shows it.

## 4 · Archive tokens

Three tokens, each spendable once by its own sources: Physical Record by the relocation and inventory roles (M40c
names their kit ids), Backup Set by the deletion role, Transmission Index by the deletion role or Damon. Damon may spend
only the Transmission Index (`source`). Reading (b) gives the special recovery. The condition is the count of spent
tokens (Complete, Reconstructed, Essential Set), so no reachable record is below Essential Set. **Condition for M40c:**
the arena restores the encounter boundary on `special-recovery`, keeps time and consumed resources (lesson AV2: the
room's clocks restart too) and a test shows the second attempt cannot spend the token again for a better record.

## 5 · Custody Incident Ledger and the leaders

Three once-only entries: `damon-key-transfer` by `damon`, `han-record-1` and `han-record-2` by `han`. Each deducts 2
from Leadership, to 14. Damon's index deletion spends the Transmission Index (or counts a repeat), his suite sealing is
one efficiency incident (once), and Han's actions are custody-only: no event writes two categories (§18). Captures:
Damon first; Rhea after Damon; Han after Rhea (§10). Every capture is `hero` or `canon` and once. **Condition for
M40c and M40e:** Damon and Han are untargetable noncombatants (the Tomas rule of Stage 7), and the Custody Incident
Ledger test sees an entry rise above zero in a real room (lesson AX7).

## 6 · Yard and Hub

Reading (c). The table (spec §9): three gates give no escort and no barrier; two give no escort from Route Secured and
one disabled neutral-cover vehicle from Disrupted or Forced, no barrier; zero or one keep Route Secured clean, Route
Disrupted one active defensive position and Route Forced that position and its barrier. **Condition for M40d:** the
escort has finite ammunition and Guard and becomes inert in Encounter 10; the barrier only adds a warned alternate
approach (§9).

## 7 · The robot

Six allocations on the Stage 7 ladder (`Available → Approaching → Active → Consumed`, `Retracted` after the first
disruption): four effects (`cover`, `interference`, `guidance`, `relay`); the Rhea allocation lists only `cover` and
`relay`, so the other two are `not-applicable`. Rhea's one warned suppression ends an active effect (`robot-suppress`
by `rhea`). Difficulty never weakens support (no data names a difficulty). **Condition for M40b:** Evacuation Guidance
extends one current interruption window without opening or moving anything; Recovery Relay shortens one hero-performed
interaction without completing it.

## 8 · Property

Four exclusive ledgers of player-attributed clusters, bands Protected 0, Disturbed 1–2, Damaged 3+, as Stage 7.
**Condition for M40b–M40d:** every authored object names one ledger or `exempt` (tagged Compact equipment), and people,
evidence, medical systems, custody targets, critical controls and routes are never objects (§12).

## 9 · Branches

*Care Must Continue*: access, cleared, care zones, evacuation, rejoined. *Accounts for Every Victim*: dual
authorization, cleared, victim index, asset records, custody, rejoined. Accepted, then the steps, or Skipped from None
or Accepted; a finished branch never changes. Branch points come after the rank and never gate S.

## 10 · Rhea's attempt facts

The record keeps the three wearable breaks (once each, by `hero`), the baton's removal (once, by `canon` at *Last
Order*), the three designated answers (*Cross-Axis Palm*, *Directive Arc*, *Final Vector Strike*, once each, by
`hero`), the warned disarm (once) and the grab (any number, no record). None is a grade input; the breaks feed the
shown run score (M40f). *Every Vector Answered* is `answers = 3` and Rhea captured in one attempt; a Phase 1 restart
copies back the pre-attempt record, which clears the answers (reading c).

## 11 · The grade

§27.7 on `grade100`; the enumeration test in M40a walks every reachable fact set built by legal changes (each cohort's
condition, the archive condition, custody entries, property bands, fled counts, repeat incidents, suite sealing,
branches, times) and checks points, ranks, every cap, the S rule, branch points and refusals. M40f measures the combat
share and active time on the route.

## 12 · Review transitions

Four, fixed: *Evacuation Review* (RV01), *Archive Review* (RV02), *Leader Custody Review* (RV03), *Final Accountability
Review* (*The Last Order Ends*). Each is a still sequence that reads the record and never writes it; RV01 and RV02 say
the cohort and archive conditions in their lines. **Condition for M40f:** the anchor commits before playback, a quit
resumes at the boundary, and the gameplay hash before and after playback is equal except for the declared commit.

## 13 · Kael's choice

`story.stage8.kael-reunion` already exists with the three options. The choice card stands between PB04 and the answer
still in *Peace Is Built*; the Lab shows it without writing the profile. **Condition for M40f:** the stage writes the
profile once per playback through `recordStoryChoice` (a replay may answer again; the Museum keeps the latest).

## 14 · Order

M40a adds no arena: `stage8.yaml` has no beats and `missions/intervention.yaml` loads after `hiddenledger.yaml`, so
every earlier arena keeps its index (lesson G1, K1).

## 15 · Media

Every import reads only the "Use" files. M40a imports the A3 idles for the Phase A scale check (Rhea, the seven roles,
Damon's suite sheet and Han's poses), the B1 stills, `UI-S8-CHOICE`, S8-F01 and the music. **Condition for each part:**
the importer's last step is the defringe pass with its provenance note (AW5), and each batch is measured against its
anchor pose by pose (AX1, AX5).

## 16 · Campaign Completed

One profile write with the Final Accountability Review's commit (the captures, the run record and the flag), so a quit
during the review resumes with everything or nothing committed. **Condition for M40f.**
