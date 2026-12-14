# Review 22 · *The Medicine Road* builder review (review 20 MR-18)

Date: 2026-12-14 (before M34 starts). Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-medicine-road-specification.md` (1.1, with the §32
production decisions of review 20). Companions: `docs/review/20-medicine-road-production-readiness.md`
(MR-1 to MR-20), `docs/review/19-reedwater-builder-review.md` (the template for this check),
`docs/review/10-combat-constitution-audit.md` (mechanic verdicts, M24), `lessons_learned.md` (pre-flight
checklist and lessons A1 to AC4). Engine state checked: `main` at 0.33.2, rules `m33b`
(`packages/sim/src/replay.ts`). Review 20 named this review 21; that number went to the Reedwater
acceptance, so it is 22.

**Result:** review 20 MR-18 names four parts that are new to the engine: a protected unit that **drives**
between secure anchors and slows to regroup; objective **items** with custody, seal and fixed recovery
nodes; hero **hold channels** (repair, clearance, lights) that hostile actions interrupt; and bike outcomes
that **carry** between mounted sections. Each maps onto an existing system with a small extension; none needs
a mission-only combat fork (§5). Twelve checks follow. Every check passes, nine with conditions that M34a
(frame), M34b (convoy), M34c (road gang and Luo) or M34d (mission and acceptance) must meet. Three answers
needed a builder reading, recorded here and in the plans, none changing the approved product: (a) the truck
is not an M25 protected unit (it has no Health and no ladder) and not a fighter, so it is a new small
**convoy** module that borrows the M25 route-and-wait logic and the M24 mover body; (b) the cases are not
M25 evidence cases (those stay where they are), they are **objective items** on the M24 carried-item
lifecycle with their own class; (c) the Four-Part Ledger and the grade are pure functions over a run record,
so they can be built and tested in M34a before any route exists. One gap needed a builder call: the spec
asks for a warned vehicle-impact action but gives it to no role; it goes to the Roadblock Builder (check 8).
No question returns to Guo.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Who can play (Lin in the pool, Free Practice heroes) | **Pass with conditions** (M34a pool; M34b sheets for all seven looks) |
| 3 | The clinic truck as a moving protected unit | **Pass with conditions** (M34b: convoy module, builder reading a) |
| 4 | The six cases and the parcel as objective items | **Pass with conditions** (M34b: item class, builder reading b) |
| 5 | Hero hold channels and their interruption | **Pass with conditions** (M34b) |
| 6 | Bike outcomes across mounted sections | **Pass with conditions** (M34b record; M34d on the route) |
| 7 | The Four-Part Ledger, its authority and the grade | **Pass with conditions** (M34a: builder reading c; M34c authority; M34d route) |
| 8 | The road gang's marked actions | **Pass with conditions** (M34c) |
| 9 | Luo Jian across phases, CP4 and custody | **Pass with conditions** (M34c) |
| 10 | The mission package on the stage engine | **Pass with conditions** (M34d: lesson P3 routing, registry order) |
| 11 | Networking, rollback and the four-anchor snapshot | **Pass with conditions** (M34d) |
| 12 | Deferred values stay data | **Pass** |

## 1 · The shared runtime is pinned

The Medicine Road builds on the engine as it stands at 0.33.2 (rules `m33b`): the fixed-step simulation in
`packages/sim`, data in `packages/data` (generated into `heroes.gen.ts`), the shell and Phaser scenes in
`apps/game`, profile and Hub in `packages/platform`. It uses, without changing their contracts:

| Need (spec) | Existing system |
|---|---|
| Arena beats, branches by exit lane, checkpoints, results (§7, §17, §23, §24) | M28 journey engine; Storm (M30) and Reedwater (M33b) run on it as Curated Missions |
| Visible, interruptible hostile channels, solo one / co-op two staggered (§8.5) | M25 channels; M32a `target: { breakable }`; M33a `target: { asset \| zone }` and `authority:` |
| A protected thing that follows a route and waits while hostiles are near (§10.2) | M25 protected units (`units.ts`: route legs, `wait` while `hostileInZone`) |
| A body that moves on an authored path and never hurts anyone (§10.2) | M24 E2 movers (`scenery.movers`, `shared/scenery.ts`) |
| Hero holds next to an objective with progress (§8.3, §8.4, §9) | M25 holds (`HoldKind` Free, Collect, Seal, Recover), M30 Hook-Opportunity halving |
| Carry, set down, hand over (§9, §17.2) | M24 E13 carried items (`items.ts`, `held.ts`, `ITEM.carryY`) |
| Player bikes with Stability and safe dismount (§10.1) | M17 pursuit corridors, M24 E10 `atZero: dismount` |
| Enemy riders with lanes and safe dismount (§12.2) | M24 E6 riders (`shared/riders.ts`) |
| Warned sling shots (§12.4) | M18/M19 projectiles with `warnedLine` |
| Pull of tagged loose objects only (§12.5) | M33a Mooring Hook `pulls:` list and `never:` deny list |
| One coordinating signal (§12.6) | M19 `commands` (M33a Lockdown Captain) |
| Boss on a mount, then baton, then fists (§15) | M24 boss `mount`, `require: ride` (M32a), M32a disarm to a `loose: evidence` prop, phase graph |
| Boss state across a checkpoint (§23.1 CP4) | M32a carried-boss record (`WorldOptions.carried`) |
| Live restraint, assessment, handoff (§15.5) | M33a `combat/custody.ts` (`stepCustody`, `custodyInteract`, `custodyOwed`) |
| Surrender and group custody of ordinary hostiles (§12.7) | M33a group custody (`GroupSeated`, lesson AA4) |
| Provisions walked over (§16, lesson T3) | the shared food pickup (`stageFood`) |
| Incident attribution, protected scenery (§13, §18.2) | M32a incident sources; M33a `protect:` tag |
| 100-point grade with caps (§18) | M25 `grade100` (`objectives/grade.ts`) |
| Hub case, gate, archive, Museum, rewards (§19, §24) | M26 Hub and Run Archive, `missionOfStage` (`packages/platform/src/progress/missions.ts`) |
| Stills with subtitles, title loop (§20) | M28 still mode, M13 cinematic player, M32c/M33c title loop behind the case page |
| Guest hero offered in Curated Missions (§32.1) | M33a/M33c `heroOffered` (`combat/roster.ts`) |

**Pass.**

## 2 · Who can play

What exists: `heroOffered(hero, mode, facts)` offers Lin Lan in every Curated Mission once
`heroes.lin-lan.unlocked` is set (M33c). `curated.medicine-road` in `missions.yaml` lists four heroes.

**Conditions.** M34a: the pool gains `lin-lan`; a test lists the Medicine Road picker for a profile with and
without the unlock fact, and Sheng and Liang never appear. M34b: every table keyed by hero for `cargo`,
`cargo-walk` and `work` is checked against `PICKABLE_HEROES` plus every guest and historical hero (lesson
AA6), in both outfits for the founders; Sheng and Liang get `RESTRAIN` so the M33 custody rooms in Free
Practice never show them without it.

## 3 · The clinic truck

**Builder reading (a).** The truck has no Health, no ladder and no downed state, and players cannot steer,
board or redirect it (§10.2). It is therefore neither an M25 unit nor a fighter. It becomes one small module,
`packages/sim/src/objectives/convoy.ts`, with:

- a route of **secure anchors** and the legs between them, authored per arena (data `convoy:` on a beat);
- a drive state `Parked → Driving → Regrouping → Parked`, at an authored speed with no physics, borrowing
  the M25 rule that a unit waits while a hostile is inside its zone and adding a **regroup** rule (it slows
  and stops when every hero is farther behind than the regroup distance, and drives on when one is near);
- a body like an M24 mover: drawn, occluding, never colliding with or damaging anyone;
- the condition `Roadworthy | Damaged | Stabilized`, changed only by designated warned actions (check 7);
- two repair points (wheel assembly, cargo frame) that are hold targets (check 5).

**Conditions (M34b).** No path moves the truck off its route; a test runs every leg with heroes absent,
present and fighting; the regroup rule never leaves a hero behind a closed boundary (§10.3); after the
cargo-frame repair no action can reach the condition (§32.3); every drive state draws a picture (the drive
loop moving, the states sheet parked; lesson AA4 for a body that moves).

## 4 · The six cases and the parcel

**Builder reading (b).** The M25 evidence cases (`o.cases`: collect, seal, recover in place) belong to Stage 3
and keep their contract. The Medicine Road cases move with a carrier, so they are **objective items** on the
M24 carried-item lifecycle with a new weapon class `objective` (beside `provision`):

- Grab-only pickup (§32.2); never eaten, thrown as a weapon, used as a shield, used as a fragment or offered
  to `FULLPANTRY`; a throw input sets the case down;
- one authoritative owner, ties broken by input frame then player index (§9);
- a hero hit while carrying plays the `CARGO` hit cell and sets the case down at a legal spot (safe drop);
- custody `Secured | Displaced | Recovered`, seal `Intact | Scuffed`, a one-way Recovered lock, a stable id
  and category (§8.2), and an authored **recovery node** per arena for a case whose carrier leaves;
- the relief parcel is the same class with `ledger: none` (§17.2).

**Conditions (M34b).** A test tries every forbidden use on every case; set-down positions are always reachable;
a Recovered case cannot be targeted again; seal changes only through the warned escape consequence (M34c);
the carry state draws `CARGO-WALK` when it moves and `CARGO` when it stands (lesson A2: never a case pasted
beside a walking hero).

## 5 · Hero hold channels

What exists: M25 holds (`HoldKind`) with reach, progress and an on-screen ring; any reaction stops them.

New hold kinds, appended (encoded numbers never change): `Repair` (wheel assembly, cargo frame), `Clear`
(obstruction), `Lights` (tunnel panel), `Beacon` (branch, defending Fang Guangming), `Deliver` (parcel to the
locker). Each takes hold, toggle and reduced-input forms (§9, the M33a restraint setting). Interruption by a
hostile action **pauses** progress and records an incident; it never resets completed work (§8.3). Solo gets
the protected repair window: while a repair hold runs, channels that would make it impossible are held (as the
M33a protected interval holds channels during restraint). Every obstruction has a fixed fallback that needs no
tool (§8.4). The hold draws `WORK` (wrench, lever, heave, switch, signal) for its kind.

**Conditions (M34b).** Every ring says what it is and what to press (lesson AA5); a test drives every hold to
Completed under interruption; a lost or broken Tire Iron or Baton never blocks a hold.

## 6 · Bike outcomes across mounted sections

What exists: within one corridor a `dismount` mount at zero Stability is lost and the hero finishes on foot
(M24 E10). Nothing carries a bike's Stability from one corridor to the next.

New: a per-hero bike record in the run (`available`, exact `stability`, `parkedAt`) written when a mounted
section ends and read when the next one starts; a parked bike with positive Stability is staged at the next
secure anchor; a lost bike stays lost for the run (§10.1, §10.4). Stored in spare bits of existing run fields
(lesson P2), written only when a Medicine Road bike exists.

**Conditions.** M34b: the record in Lab rooms (two sections back to back, solo and co-op, one hero mounted and
one on foot). M34d: carried through Harrier Run into Luo's mounted phase and restored exactly at every
checkpoint; Luo's mounted phase completable with no bike (bot sweep).

## 7 · The Four-Part Ledger and the grade

**Builder reading (c).** The Ledger (vehicle, manifest, repairs, clearance) and the 100-point grade are pure
functions from a run record to states and points. They need no route to be correct, so M34a builds them as
data with a synthetic-record test (every reachable combination, as M33b's 64-set outcome test), and M34b–M34d
only write the record.

Authority (§8.5) is the M33a pattern: each ledger change has a list of the roles or canon events that may make
it (`authority:`), and only a completed designated warned action writes it. One continuous case history is
one incident (§8.2, §18.3).

**Conditions.** M34a: the state machines, legal transitions only, the S/A/B caps, the unreachable
"unrepaired Damaged" cap (§32.3) tested as unreachable from any record the M34b rules can write, no grade for
Cheat-Assisted runs. M34c: every role's action writes only its own ledger part. M34d: the live record on the
route, results and inserts chosen from it.

## 8 · The road gang

| Role | Built from | Marked action and target |
|---|---|---|
| Roadblock Builder `roadbuilder` | M19 slow melee, M32a channel against a breakable | builds or guards a tagged barrier: `target: { obstruction }`, sets Blocked, never the only route; and the one vehicle-impact action (below) |
| Bike Harrier `harrier` | M24 E6 rider, own Stability, safe dismount | lane passes, flank pressure and braking feints against heroes; never touches the truck (§12.2) |
| Cargo Snatcher `casesnatch` | M25 channel, new `target: { case }` | lifts one eligible case (Displaced), runs on `CASESNAT-CARRY-RUN`; interrupted: safe drop, Intact; leaves: recovery node, Scuffed |
| Ridge Lookout `ridgelook` | M18/M19 projectile with `warnedLine` | warned sling shots; may interrupt an unprotected repair; never hits truck, cargo or mechanic |
| Tow-Chain Enforcer `towchain` | M33a `pulls:` with a deny list | repositions tagged loose barriers and cargo obstacles only |
| Road-Gang Dispatcher `gangdisp` | M19 `commands` | one whistle order to one existing Harrier or Snatcher; interruption cancels it; no spawn |

**Builder call: the vehicle-impact action.** §8.1 needs "a clearly warned designated vehicle-impact action" but
§12 gives it to no role, and §12.2 forbids the Harriers from using the truck as a weapon. It becomes the Roadblock
Builder's warned mallet strike on the truck's side panel: a channel `target: { vehicle }` with her `ATTACK` tell
(cell 1, mallet raised) as the anticipation and the overhead blow (cell 2) as the commit. It is the only action
that writes Roadworthy to Damaged, it is offered only at a parked or regrouping truck, and it is switched off
once the cargo-frame repair completes (§32.3).

**Conditions (M34c).** Channel budget solo one, co-op two staggered against different targets (§8.5); every
role has a walk and a flee run for every way it leaves the screen, the Snatcher a carry run (lesson T1); group
custody seated, never sliding (AA4); every channel label exists in three languages (AA5 test).

## 9 · Luo Jian

Phase 1 *Road Closure Run*: `require: ride` on his own bike (Stability its own resource), passing strikes,
braking feints, barrier kicks; Stability 0 is a safe dismount into a punish window; on-foot heroes get slow
turns and tagged barriers to redirect him into. CP4 follows the dismount, with the carried-boss record holding
his exact Health, Defense and Resolve. Phase 2 *Baton Interception*: armed melee with full routes, at least one
decision cycle (cannot be skipped), the disarm puts the baton at a safe anchor as an evidence prop. Phase 3
*Cornered Leader*: boxing, shoulder checks, low kicks, short throws, Exact Blocks and one Combo Breaker, no
objective threat, co-op isolation always rescuable. Defeat enters the M33a custody pipeline with Deng Hao as
the assessing medic (story actor) and the Reedwater officer for the handoff.

**Conditions (M34c).** Health 0 never completes custody (AA1); no vehicle-damage action exists after the
cargo-frame repair; the boss fight completable with no hero bike; each phase in its own Lab room and the full
fight across two rooms with the carried record.

## 10 · The mission package

`curated.medicine-road` exists in `missions.yaml` (M26, `status: planned`, gate Stage 5, objective
`escort`). Reedwater showed the stage-file route (lesson P3).

**Conditions (M34d).** `packages/data/stages/medicineroad.yaml` (stage id `medicineroad`), `status: available`,
`launch: { stage: medicineroad }`; every place lesson P3 lists (archive, records, achievements, Museum, rewards,
spoiler gates) routed and tested; the stage ends on the stage results (AC4). **Registry order (lessons G1, K1,
V3):** `medicineroad.yaml` sorts before `reedwater.yaml`, so M34b freezes the late list with
`STAGES_AFTER_M33 = ['reedwater.yaml']` and loads `lab-m34.yaml` after it; the frozen weapon and enemy lists
gain every file added since M33, so the new kits load after them and no golden replay moves.

## 11 · Networking, rollback and the snapshot

Stages run in local-Wi-Fi co-op (M12 lockstep, M15) with snapshot round trips; every new state above (convoy,
items, holds, bike record, ledger) is simulation state and is covered once it is in the snapshot and the
state hash.

**Conditions.** M34b: convoy, item, hold and bike state in the encoder and hash, appended and written only when
present (lessons G1, P2, V1), with a round-trip test. M34d: the four anchors of §23.1, a round-trip test per
checkpoint and per ledger state, and the §23.3 restore invariants as tests (nothing reseals, refills, rerolls
or repeats).

## 12 · Deferred values stay data

Frame data, regroup distances, drive speeds, hold lengths, Stability, thresholds, compositions, coordinates,
provision values, rank thresholds and Credit amounts (§29) are YAML values with candidates in the plans.
**Pass.**

## Material mapping (spec to milestone)

| Spec | M34a | M34b | M34c | M34d |
|---|---|---|---|---|
| §6.3, §32.1 heroes | pool, picker test | carry, work, restrain sheets | | 5 solo, 10 pairs |
| §8 Ledger | states, authority lists, record | truck, cases, holds write it | roles write it | on the route, results |
| §9 interactions | | holds, items, ownership | | prompts on the route |
| §10 pursuit | | bike record, truck regroup | Harrier, Luo mounted | sections on the route |
| §11 encounters | | | | compositions, envelopes |
| §12 gang | | | six roles | population |
| §13 environment | | tagged objects in the Lab | | the five links |
| §14 tools | | Tire Iron, Baton in the Lab | | placements |
| §15 Luo | | | three phases, custody | on the route, CP4 |
| §16 provisions | | four items | | placements |
| §17 branches | | beacon and parcel holds | Fang | both branches |
| §18 grade | grade, caps, outcome test | | | live grade |
| §19 rewards | | | | achievements, rewards, colourway preview |
| §20 presentation | stills, briefing, loop | | | key art, portraits |
| §21 audio | five cues, sounds | | | stems on the route |
| §22 Highlights | | | | profile |
| §23 snapshot | | encoder | | CP1–CP4 |
| §24 archive, Museum | records as data | | | Museum, archive |
| §25 Guide, cheats | | | | Guide card, cheats |
| §26 network | | | | Wi-Fi co-op |
| §28 acceptance | | | | acceptance review |
