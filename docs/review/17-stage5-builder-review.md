# Review 17 · Stage 5 builder review (spec §23)

Date: 2026-12-06 (start of M32). Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-5-specification.md` (1.1, with the
§24 production decisions of review 14). Companions: `docs/review/10-combat-constitution-audit.md`
(mechanic verdicts, M24), `docs/review/15-stage4-builder-review.md` (the template for this
check), `docs/review/14-stage5-production-readiness.md`, `lessons_learned.md` (pre-flight
checklist, items 1–24).

**Result:** the ten §23 questions have a deterministic answer in the specification and §24.
Six pass with conditions that M32a (systems), M32b (journey) or M32c (Chronicle, Remix,
media) must meet. Two answers needed a builder reading, both recorded below and in the plans
and neither changing the approved product: (a) *when* co-op Liang enters Field Protector
Support, and (b) what the cache and the "transfer a provision" support action hold now that
food is walked over and never carried (lesson T3). No question returns to Guo. Stage 5
implementation can start with M32a.

| # | §23 question | Verdict |
|---|---|---|
| 1 | What occurs in every act | **Pass** |
| 2 | What may vary and what is fixed | **Pass with conditions** (M32b: run facts and the epilogue are written by the clear) |
| 3 | Who is playable and when | **Pass with conditions** (M32a: historical heroes stay out of other rosters) |
| 4 | How every ledger changes | **Pass with conditions** (M32a: channels against structures, attribution; M32b: ledger record) |
| 5 | How the injury and control handoff operate | **Pass with conditions** (builder readings a and b; M32a engine, M32b transition snapshot) |
| 6 | How solo, co-op, reconnect and reassignment complete the final boss | **Pass with conditions** (M32a: Rovan carries across beats; M32c: Wi-Fi reassignment) |
| 7 | How branches, scoring, achievements, rewards and cheats interact | **Pass** |
| 8 | What checkpoint and replay state must persist | **Pass with conditions** (M32b: the transition snapshot and the new run fields) |
| 9 | What localization, accessibility and media fallbacks exist | **Pass** (content checks in M32c) |
| 10 | What remains production data rather than a missing feature | **Pass** |

## 1 · What occurs in every act

§6 names the five acts, their regions, mandatory content and checkpoints; §24.5 names the
eight ordinary encounters. Read together (the M32b beat list):

| Act | Region | Encounters and events | Checkpoint |
|---|---|---|---|
| 1 | Ledger Before Dawn (Ledger Annex) | evidence comparison (order, ledger, seal, wagon weight); *The Weight That Did Not Match* | CP1 Ledger Discovery |
| 2 | Old Trade Entrance | *False Colours Fall* (disguised merchants reveal); *Hold the Old Gate*; Qiao's warning (in-engine, then the still sequence) | CP2 Warning Raised |
| 3 | Relay Road and Communal Reserve | Reserve Relay Ride; *Grain, Seed and Medicine*; optional *The Ledger Holds*; *Buckets against Torches* | CP3 Reserve Secured |
| 4 | Storehouse Platforms | Reserve Wagon Passage; *Riders at the Platforms*; *The Storehouse Line*; Rovan, *Mounted Road-Cutter* and *Convoy Weapon Control* with the Broken Wagon, the injury and the handoff; Rovan withdraws | CP4 Storehouse Interception, then the transition snapshot |
| 5 | Warning Gate | optional *The Warning Endures* (workshop); *The Last Approach*; Rovan, *Road-Cutter's Last Stand*, capture | CP5 Measured Hand Stand |

Evidence opening, transition, Month of Reckoning and the present return are chapters around
the playable acts (§17.1). **Pass.**

## 2 · What may vary and what is fixed

Fixed (§5.7): Oren's guilt, Qiao's warning and death, no civilian death, Liang's injury and
rescue, one lost supply wagon and the fixed gate, storehouse, platform and workshop damage,
Rovan's legal defeat and live capture, the four evidence anchors, Zhao's ruling and the exile.
Variable: grade, avoidable protection (People, Reserve, perimeter), optional property and the
two branches, achievements and bounded inserts.

In the engine nothing fixed is a state the player can reach: Qiao is a story actor, not a
protected unit (question 4); the wagon loss and the fixed damage are scripted scenery states
attributed to `canon` (never to a hero or an enemy); the four anchors are M25 cases with no
hostile channel. **Condition (M32b):** the epilogue cards and the chapters are chosen by the
clear in a fixed order and vary only their inserts (the Stage 4 rule); a test restores every
checkpoint with each ledger in each state and shows the canon cards unchanged.

## 3 · Who is playable and when

First completion and Canonical Replay: young Sheng and Liang only (stage `roster:`), solo
picks one at the briefing, co-op assigns both. Remix: any unique unlocked hero (§24.1). After
the first clear the two young heroes may also be played in Academy Free Practice; nowhere
else (S5-2).

**Condition (M32a):** the two heroes are appended to the fixed roster order (`ROSTER_ORDER`
in `generate.ts`, lesson G1/K1, so a later Kael or Lin Lan file never shifts their index) and
carry `access: historical`, which keeps them out of every hero list that is not a stage
`roster:`, the Stage 5 Remix or (after the clear) Academy Free Practice. A test lists every
hero picker and checks it.

## 4 · How every ledger changes

| §7 / §13.2 state | Owner | Changes only by |
|---|---|---|
| **People** (three groups: Secure, Strained, Cleared) | M25 protected units on a new `people` ladder (Secure at 0 completed actions, Strained at 1; `grace` closes the others) | a completed, visible, interruptible hostile channel (Strained); the group reaching its anchor (Cleared, locked) |
| **Reserve** (grain, medicine, seed, tools, strongbox: Protected, Contested, Secured) | M25 cases with `start: collected` (Protected) and a new `reserve` outcome | a completed raider channel (Contested); a hero's recovery hold; the anchor's seal (Secured); left Contested at the beat exit: an avoidable loss |
| **Warning** (Warning Raised; perimeter Contained or Strained) | Warning Raised: a story flag written by Qiao's in-engine event (never a player action); perimeter: the gate's M25 hostile channels in *Hold the Old Gate* | Contained while no gate channel completed, Strained after one |
| **Evidence** (four anchors: Identified, Authenticated, Committed) | M25 cases without any hostile channel | examination (Identified), comparison hold (Authenticated), the post-capture comparison (Committed) |
| **Infrastructure** (Intact, Damaged, Critical, Broken) | breakables with `thresholds` (M24 E1/E3) | hits and movers (hero collateral), a Torch Saboteur or Wagon Guard channel (enemy sabotage), a scripted canon event (fixed damage) |

**Condition (M32a):** two engine additions, both encoded only when present (lesson P2): a
hostile channel may target a **breakable** (the Torch Saboteur's torch, the raiders' wagon
damage; never a person or an evidence anchor), and an incident records **who** caused it
(`hero`, `enemy`, `canon`), so the Infrastructure Discipline score counts hero collateral
only and fixed history never penalizes. A lit structure burns down one state per authored
step until a hero puts it out with a fire bucket (`opens: [fire]`); the fire is the visible
result of a visible hostile action, so lesson H3 holds (a test shows no state changes without
one). **Condition (M32b):** the run record keeps the ledger facts the results show (lesson
P2: spare bits; lesson O2: a continue keeps them).

## 5 · Injury and control handoff

The M24 hand-over (`shared/handover.ts`, E11) already maps Health, Defense and the Attack Bar
by percentage and never upwards, clears combo and temporary states and moves the held item
into a single-use cache. Stage 5 needs three readings and one addition.

**Builder reading (a): co-op Liang enters Field Protector Support at the injury and stays in
it to the end.** §9.3 says "Sheng is the only mobile fighter for the final third" and the
injury is fixed in Convoy Weapon Control; an injured Liang fighting *The Last Approach* would
contradict §5.4 and §16.2. So in co-op the Liang player becomes the supporter at the
protected transition, the four support actions are available from then on (each once, where
its target exists) and every beat after the injury uses its one-fighter population (solo
counts), so co-op is not harder than solo for the single mobile Sheng.

**Builder reading (b): the cache holds only Liang's weapon; the provision action hands over
a stage provision.** Food is walked over and eaten, never carried (lesson T3, approved rule).
So Liang never holds a provision: his cache holds his equipped stage weapon at its exact
durability, or nothing. *Transfer one carried provision* becomes: one provision of act 5's
budget waits at the supporter's post and the action places it beside Sheng (eaten by walking
over it). In solo the same provision lies on the floor, so solo and co-op keep equal value
(§13.3) and nothing is duplicated.

**Condition (M32a):** the four Stage 5 support actions replace the M24 placeholders (audit
open question 2) and become stage data: *Warn the lane* (the next marked mounted or mover lane
shows its warning twice as long), *Brace the gate* (the damaged gate takes no further state
loss for one authored window), *Redirect the debris* (the next rolling-debris mover is
redirected as if struck during its warning), *Hand over a provision* (reading b). Each is
chosen by direction plus Attack (also on a hold-to-confirm alternative), cannot damage Rovan,
cannot be mandatory and never restores Liang's mobility. The mapping is tested with unequal
maxima (Liang and Sheng may differ).

**Condition (M32b):** the transition writes a **transition snapshot** (not a numbered
checkpoint): a defeat after the injury restores to it, never to CP4, so the injury and the
handoff can never be reversed, replayed or duplicated (§19.1). In solo Sheng, Liang is a
story actor before the injury (no Health, items, collision or checkpoint state, §9.2).

## 6 · Final boss in solo, co-op, reconnect and reassignment

Rovan is one continuous encounter graph across two beats: *Mounted Road-Cutter* and *Convoy
Weapon Control* in *The Storehouse Line*'s boss beat (CP4), *Road-Cutter's Last Stand* at the
Warning Gate (CP5) after *The Last Approach*.

**Condition (M32a):** a boss may **withdraw** at a phase threshold (he walks off on his walk
cycle, lesson T1) and **resume** in a later beat with the same Health, Defense, Resolve,
Stability and phase; nothing refills (§11.4). The carried state lives in the run record and
in CP5. Phase 1 uses the M24 boss `mount` with phase `require: dismount`; phase 2 is an M27
armed melee phase; phase 3 uses the M19 grabs, Exact Block, Counter and Combo Breaker. On
disarm his saber and pole become evidence props, never pickups (a new `loose: evidence` on
the boss weapon). Custody only through the M19 capture path: no scripted defeat, no
environment kill, no skipped phase (movers that strike him cost Resolve only, as for Garran).

Solo: Sheng finishes (in a Liang route after the handoff). Co-op: Sheng fights, Liang
supports. Wi-Fi: the M15 Restricted Survival Proxy covers an absent player but may not use
Liang's support actions (§19.2). **Condition (M32c):** *Historical Role Reassignment*: if the
Sheng player is away during *Road-Cutter's Last Stand*, the Liang player may accept control of
Sheng at the next safe moment (the proxy's `actionable`), support goes inactive, no resource
or score is added, and the event is logged; excessive proxy or reassignment makes the run
Continued.

## 7 · Branches, scoring, achievements, rewards and cheats

§14.3, §15 and §18.4 are complete. The 100-point grade is the six §15.1 categories on the
shared M25 module (Combat Mastery 30, People Protection 25, Reserve Stewardship 20,
Infrastructure Discipline 10, Transport Control 10, Boss Discipline 5); each branch adds five
**leaderboard bonus points** outside the grade, so S never needs a branch. Fixed history
never enters a measure (attribution, question 4). Achievements, emblem and title go through the
idempotent M30 reward table; Cheat-Assisted and Continued runs get none of them. No new cheat:
`STEADYRIDE` reaches player horses only, `SAFEPASSAGE` shows **Not Applicable in This Stage**
(a new per-stage applicability list), `FULLPANTRY` never adds the Communal Stew. **Pass.**

## 8 · Checkpoint and replay state

Everything §19.1 lists has an owner that is already serialized (world, objectives, shared,
run) except four new facts: the active hero per slot after a handoff, the cache, the
supporter's used actions and Rovan's carried state. **Condition (M32b):** these ride in the
run record and its checkpoint copy (lesson P2), the transition snapshot is a full run copy,
and a test restores CP1–CP5 and the snapshot in every ledger state and shows that nothing
improves, rerolls, repeats or reverses. Every golden replay keeps its hash.

## 9 · Localization, accessibility and media fallbacks

Ledgers use labels and icons (`UI-S5-LEDGERS`), threats use the M24 warning markers and
captions, evidence text is controlled UI (no generated writing, §24.2), every chapter is a
still sequence with subtitles and narration, F01 has its still fallback, and reduced effects
never change the simulation. **Content checks (M32c):** every line in EN, ZH-CN and DE, the
catalogue completeness test, a story text check that Qiao's death and Liang's wound are never
described graphically, and the handoff announcement (hero, resources, cache, controls) before
play resumes (§18.3).

## 10 · Production data versus missing features

Frame data, damage, Health, Stability, counts, placements, windows, thresholds and multipliers
are data in hero, enemy, weapon, mount, encounter and stage YAML, validated by the generator
and marked Combat Lab Candidate until the M32c acceptance (§22 A–E). **Pass.**

## Material mapping (Stage 5 spec to the engine)

| Stage 5 request | Where it lands |
|---|---|
| Young Sheng and Liang kits (§8) | hero YAML (`young-sheng-guo.yaml`, `liang-zhen.yaml`), fixed roster order, `access: historical` (new) |
| Locked roster, solo pick, co-op pair (§4) | stage `roster:` (M9/M31), Hub hero rule `{ fixed, soloPick }` (new field) |
| Broken Wagon handoff and cache (§9.2) | M24 E11 `handOver`, `claimCache`; transition snapshot (new, M32b) |
| Field Protector Support (§9.3) | M24 E11 supporter; the four actions as stage data (new) |
| False Merchant (§10.1) | M24 E8 `entry: disguised` |
| Torch Saboteur | M25 hostile channel against a breakable (new target), fire and bucket |
| Wagon Guard | M19 escort role (precedent `m24-shield-escort`), pole or heavy tool |
| Mounted Raider (`raidrider`) | M24 E6 rider profile on a raider horse |
| Route-Cutter Veteran | M24 E8 feints, M19 weapon pickup |
| Field Captain | M19 `commands` with an interruptible signal (Pack Captain precedent) |
| Rovan (§11) | M19 boss with capture, M24 E5/E6 mounted phase 1, M27 armed phase 2, boss withdraw and resume (new) |
| Reserve Relay Ride (§12.1) | M17 corridor on the E10 `village-horse`, on-foot fallback |
| Reserve Wagon Passage (§12.2) | M24 E4 platform with the wagon as a breakable on it |
| Broken Wagon (§12.2, §9.2) | M24 E2 one-shot mover, triggered by Rovan's phase (M27 trigger) |
| Four weapons (§13.1) | weapon YAML; modern heroes borrow the Hiking Staff, Wood Axe and Quarry Hookstaff actions and sheets (`as:`, new field) |
| Provisions (§13.3) | food walked over (T3) |
| Infrastructure (§13.2) | breakables with thresholds, tags, property, attributed incidents (new `by`) |
| Four ledgers (§7) | M25 units, cases, channels; `people` ladder and `reserve` outcome (data) |
| Branches (§14) | M28 branches by exit lane |
| Grade (§15) | M25 `grade100`, new measures `reserve`, `collateral`, `transport`, `boss` |
| Chronicle and Remix (§19.4, §24.1) | M26 packages, Chronicle authentication by the Story clear, Remix rule flag (new) |
