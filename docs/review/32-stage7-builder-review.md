# Review 32 · Stage 7 *The Hidden Ledger* builder review (review 31 H7-25)

Date: 2026-12-27, at the start of M39. Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-7-specification.md` (1.1, with the §25 production decisions of
review 31). Companions: `docs/review/31-stage7-production-readiness.md` (H7-1 to H7-27, accepted 2026-12-20),
`docs/review/26-stage6-builder-review.md` and `docs/review/30-road-between-builder-review.md` (the templates for this
check), `docs/review/10-combat-constitution-audit.md`, `lessons_learned.md` (pre-flight checklist, lessons A1 to AT8).

**Engine state.** I checked `main` at 0.38.3 (8fe1988, then the rider fix of PR 144), rules `m38d-rider`. Every system
this review leans on is on `main`: the M24 support robot (`shared/robot.ts`, one shared state machine with an
approach, one disruption retry and three effects), the M25 hostile channels and condition ladders
(`objectives/channels.ts`, `objectives/state.ts`, `objectives/grade.ts`), the M33 live custody (`combat/custody.ts`),
the M34 corridor with Stability and Pressure Gates and the M36 ride (`mounted/s6ride.ts`, `stage/s6route.ts`), the M36
infrastructure ledger with authority lists (`objectives/s6ledger.ts`), the M36d shield break and warned disarm
(`enemies/brandt.ts`), the M37 record pattern with a manifest proof (`objectives/vsledger.ts`) and the M38a record
pattern with a data file and `apply…(record, event, source)` (`objectives/rbledger.ts`).

**Media.** Every M39 file is delivered and approved: the 272 pictures of `codex_prompts_stage7.md` (Pictures
`FightForPeace/APPROVED_VARIANTS.md`, *Stage 7* section, all rows with a "Use" file), the S7-F01 clip (review of
2026-12-23) and the ten music files (review of 2026-12-22: M01, M02, M03, the long M04 and its five spares, M05). So
review 31's start condition holds. Lessons recorded during M38 (AQ1 to AT8) were re-checked against the prompts and the
spec: none changes a prompt. AQ1 (a person who is both an enemy and a hero needs separate file names: Kael is both),
AT3 (a call for help needs a limit), AT7 (a stage room inherits the Lab room's end conditions) and AP8 (a fix that
names one stage) are carried into the plans.

**Result.** Review 31 H7-25 named four parts new to the engine; this check confirms them and finds one more:

- a **ledger whose integrity steps down per completed erasure** and restores the checkpoint instead of going below
  Essential Core (the M36 ledger only counts completions; it never refuses one);
- **witness groups that change route** on the first and second completed hostile route-control action and lock at
  Council Safe (the M25 escort groups have a condition but no route change and no lock);
- **one robot allocation that spans a whole boss fight** and survives a restart from the exact pre-boss state (the M24
  stations are per encounter and refresh with the room);
- **Forum security that is neutral by default** and withdraws, surrenders or assists on a Council event (every earlier
  non-hostile is a civilian; nobody switched side);
- the **Pressure Gates feed a later encounter's setup** (Stage 6's gates feed a yard flag; here the count of gate
  successes chooses one of three Exchange openings).

Each maps onto an existing system with a small extension; none needs a stage-only combat fork. Fifteen checks follow.
Every check passes; thirteen pass with conditions that a milestone must meet.

Three answers needed a builder reading. They are recorded here and in the plans, and none changes the approved product:

- **(a)** The three ledgers, the four witness groups, the three property ledgers, the five robot allocations, the
  Pressure Gates, the two branches and Silas's purge are one **Hidden Ledger record** with authority lists, pure
  functions of a run record, as the Road Between's record is (M38a). M39a builds and tests it before any room exists;
  M39b to M39d write it from the arena and M39e carries it in the run (encoded only when present, lesson P2).
- **(b)** "An attempted loss below Essential Core restores the checkpoint" is a **refusal** of the record: a completed
  erasure on an Essential Core ledger returns `core` and changes nothing, and the arena (M39b) restores the last anchor
  when it sees that refusal. The record itself never holds a lost ledger, so no reachable record is invalid by
  integrity.
- **(c)** The robot's state per allocation is `Available → Approaching → Active → Consumed`, with `Retracted` after
  the first disruption during the approach (one retry after the cooldown) and `Consumed` after the second; a
  suppression ends only an active effect. The Silas allocation is one more allocation with Reserve Delay refused (spec
  §8: Not Applicable); a restart from the pre-boss anchor copies it back exactly, like every other part of the record.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Who can play (four heroes and Kael; 5 solo, 10 pairs) | **Pass with conditions** (M39a roster; M39e offer rule) |
| 3 | The three ledgers, integrity and safe review | **Pass with conditions** (M39a record; M39b arena) |
| 4 | Protected Transfer and the witness groups | **Pass with conditions** (M39a record; M39b arena) |
| 5 | Wenshou and the allocations | **Pass with conditions** (M39a record; M39b and M39d arena) |
| 6 | Property ledgers and cleanup objects | **Pass with conditions** (M39a record; M39b arena) |
| 7 | The corridor, the cargo bike and the Pressure Gates | **Pass with conditions** (M39a setup rule; M39c arena) |
| 8 | The six roles, the courier and formation caps | **Pass with conditions** (M39c) |
| 9 | Forum security | **Pass with conditions** (M39c) |
| 10 | Silas Kern and the purge | **Pass with conditions** (M39a purge record; M39d) |
| 11 | Grade and rank | **Pass with conditions** (M39a: builder reading a) |
| 12 | Checkpoints, restore, Continue and Party Changed | **Pass with conditions** (M39e) |
| 13 | Spoilers and the reveal | **Pass with conditions** (M39a neutral names and lint) |
| 14 | Order lists and golden replays | **Pass** |
| 15 | Media, sounds and the scale check | **Pass with conditions** (M39a) |

## Checks

1. **Runtime.** No new runtime: Stage 7 runs on the stage engine like Stage 6 (M36e), with the M24, M25, M33, M34 and
   M36 systems as they are. **Pass.**
2. **Roster.** `stages/stage7.yaml` lists `roster: [mountain, river, wind, fire, kael]`. Kael is `access: wayfarer`;
   `heroOffered(kael, 'story')` is false today. Condition (M39a): the stage file carries the roster and stays
   `planned`, so no picker reads it yet; (M39e): the offer rule lets Kael into `story` and `challenge` for a stage that
   lists him (once *The Road Between* is cleared, and as a canonical guest otherwise, spec §25.1), and the picker tests
   change (lesson AC2).
3. **Ledgers.** Lifecycle `Unlocated → Identified → Under Erasure → Stabilized → Secured → Authenticated` and
   integrity `Preserved → Reconstructed → Essential Core`. An erasure starts on an Identified or Stabilized record and
   returns to that state when interrupted or completed; a completion lowers integrity one step; at Essential Core it is
   refused (`core`, reading b). Authentication needs all three Secured and comes from the node, never from a hero
   alone. Condition (M39a): the ladders, the authority lists and the enumeration test; (M39b): the warned channels,
   the restore on `core` and the safe review screen (no timer, no guessing).
4. **Witnesses.** Each group `Sheltered → Route Authorized → Protected Transfer → Council Safe`; completed hostile
   route-control actions give Protected (0), Disrupted (1) and Emergency Extracted (2); a third is refused, as is any
   action after Council Safe. Interrupted actions write nothing. Witness Grabbers target route controls, never bodies.
   Condition (M39a): the ladder and the lock; (M39b): the authored alternate and emergency routes, identical solo and
   co-op thresholds.
5. **Wenshou.** One shared robot on the M24 machine; five allocations by encounter (`robot.stage7.acquisition`,
   `.dispatch`, `.index`, `.hidden-ledger`, `.silas`), each used once (reading c). Objective Interference pauses a
   hostile channel and never cancels it. Condition (M39a): the allocation record; (M39b): the three effects, disruption
   and suppression in the Lab; (M39d): the boss allocation across a restart.
6. **Property.** Three exclusive ledgers of player-attributed clusters (Protected 0, Disturbed 1–2, Damaged 3+);
   cleanup-tagged objects belong to none. Condition (M39a): the bands as data; (M39b): every authored object names one
   ledger or `cleanup`, and the loader refuses an object on two ledgers.
7. **Corridor.** The Stage 6 ride (`s6ride.ts`) with a Council cargo bike: finite Stability, safe dismount, an on-foot
   path of equal length and the three Pressure Gates. Three successes deny the Exchange setup, two permit one barrier,
   zero or one permit reinforced shutters plus one ordinary slot within the cap. Condition (M39a): the setup rule as a
   pure function; (M39c): the bike for all fourteen looks, no ramming, no carried evidence.
8. **Roles.** Archive Suppressor, Witness Grabber, Shield Escort (finite Guard), Technology Disabler, Erasure
   Specialist (Extreme and Ultimate), Counter-Intelligence Captain (Ultimate) and the credential courier on the existing
   enemy AI, with M33 surrender and group custody. The Disabler's eligible targets are a closed list (spec §10).
   Condition (M39c): the formation caps of spec §10 per difficulty, solo one objective and one ranged aim at a time,
   co-op two staggered; specialists never overlap.
9. **Forum security.** Non-hostile bodies in the civilian team with a three-way answer on the Council's authenticated
   order (withdraw, surrender, assist), never a target. Condition (M39c): no attack lands on them and none is counted.
10. **Silas.** Four parts on `enemies/boss.ts`, the shield break from Brandt, the emitters as warned lanes (one solo,
    two staggered co-op), *Last Redaction* as three sequenced channels (each completion one Archive Preservation
    Incident), *Closed File* with no reset, then the warned disarm and live custody. Condition (M39a): the purge record
    (0–3 steps, once each, in order); (M39d): no adds, no shield recovery, no retry.
11. **Grade.** The shared `grade100` on ranks [90, 75, 60] with spec §16's categories, the per-ledger and per-group
    points, the caps and the S rule as condition caps, the branch points beside it. Condition (M39a): the outcome
    enumeration test over every reachable fact set (reading a).
12. **Checkpoints.** Five anchors and a snapshot of the whole record; a restore never improves it (the Vanishing Survey
    merge); the Silas restart copies back the pre-boss record exactly. Condition (M39e).
13. **Spoilers.** The record names (`ledger.acquisition` and kin) are neutral; the shown names before authentication
    are the neutral ones (spec §25.4); Damon, Rhea, Han and the Compact appear only in the reveal, the ending and
    post-clear text. Condition (M39a): a lint over every string shown before the reveal (stage select, briefing,
    *Converging Testimony*, neutral names, captions) with German word bounds (lesson AN2).
14. **Order.** M39a adds no arena. `stages/stage7.yaml` has no beats and is `planned`; the Lab rooms of M39b to M39d go
    into a new `encounters/lab-m39.yaml` loaded after the M38 rooms, so every arena of 0.38.3 keeps its index. **Pass.**
15. **Media.** Stills, inserts, briefing and S7-F01 from the "Use" files; the score from the approved music files at
    −16 LUFS with every stinger under 3 s; coded sounds with captions; the Phase A scale check on the ten A3 anchors
    (Silas, the six roles, the courier's ride, Wenshou's drive, the Mountain Guardian's cargo-bike ride). Condition
    (M39a).

## Not found

No question goes back to Guo. The open product details, the sub-measures of the Combat, Property and Efficiency
categories, are builder calls recorded in the M39a plan as data candidates.
