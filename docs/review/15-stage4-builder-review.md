# Review 15 · Stage 4 builder review (spec §23)

Date: 2026-12-01 (start of M31). Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-4-specification.md` (1.1, with the
§24 production decisions of review 13). Companions: `docs/review/10-combat-constitution-audit.md`
(mechanic verdicts), `docs/review/11-stage3-builder-review.md` (the template for this check),
`docs/review/13-stage4-production-readiness.md`.

**Result:** the eight §23 checks pass, five of them with conditions that M31a (systems), M31b
(journey) or M31c (hardening) must meet. No check needs a change to the approved route,
roster, evidence plan, rival exits or Kael's legal defeat. Stage 4 implementation can start
with M31a.

| # | §23 check | Verdict |
|---|---|---|
| 1 | One authoritative owner and a deterministic serialization path for every state | **Pass with conditions** (M31a: the three chain-of-custody states on M25; M31b: run-level facts) |
| 2 | Authored convoy anchors replace escort AI without making protection cosmetic | **Pass** |
| 3 | Mandatory truth and Stage 5 access cannot be lost, duplicated, skipped or contradicted | **Pass with conditions** (M31b story flags and clear record) |
| 4 | Soren and Chen cannot be farmed or turned into bosses or custody targets | **Pass with conditions** (M31b: a withdrawal never scores) |
| 5 | Kael cannot reach custody without a complete legal victory | **Pass** |
| 6 | Essential warnings and story facts without colour, audio, motion, generated speech or video | **Pass with conditions** (content checks per wave, M31c) |
| 7 | Cheats, Assisted rules, Continued Runs, rewards, wardrobe reveals and records cannot leak eligibility | **Pass with conditions** (M31b results, M31c acceptance) |
| 8 | Deferred values stay data-defined and pass their promotion gates | **Pass** |

## 1 · One owner per state, deterministic serialization

"World" means the state lives in the simulation `World` and is hashed by `encodeWorld`;
checkpoints, replays and the Wi-Fi link restore it.

| §19.1 / §20 state | Owner | Serialized by |
|---|---|---|
| Versions, heroes, loadouts, resources, cheats, Assisted | world + replay header | `encodeWorld`, replay `rulesVersion`, M11 cheat log |
| Folding Road Baton, Tire Iron: holder, position, integrity, thrown, consumed | items | `encodeWorld` (M6, M18) |
| Provisions (carried or placed) | items | `encodeWorld`; carried provisions M24 E13 |
| **Sealed originals** (Secure, Disturbed, Recovered) | M25 evidence case; Stage 4 cases start in the convoy (`start: collected`, new in M31a) | `encodeObjectives` (state, disturbed flag) |
| **Two fixed breaches** | two M25 hostile channels against the originals; a channel completes at most once (`Done` is final) | `encodeObjectives` (channel phase, actor, progress) |
| **Archivist and three protected groups** (Protected, Evacuating, Cleared) | M25 protected units: Captive (Protected, waiting for the hero's signal), Freed/Moving/Waiting (Evacuating), Safe (Cleared, locked) | `encodeObjectives` |
| **One bounded disruption per group** | the unit's hostile-action count on the new `testimony` ladder (Protected, Disrupted) plus M30 `grace`, so one completed action closes every other channel against that group | `encodeObjectives` (count, channel phases) |
| **Convoy recorder** (Intact, Damaged, Lost) | M25 evidence case with the new `recorder` outcome: sealed undisturbed is Intact, disturbed (recovered or not) is Damaged, never collected is Lost | `encodeObjectives` |
| Enemy Health, Defense, role, formations, finite reserves | fighter, encounter | `encodeWorld` (M19) |
| Bike Pursuer mounted in an arena | `fighter.ext.rider` | `encodeShared` (M24 E6) |
| Soren and Chen: floor reached, withdrawal | `fighter.ext.floorAt`, fighter state | `encodeShared` (M24 E7) |
| Kael: phase, Resolve, transition, Stagger windows, capture | boss state | `encodeWorld` (M7, M19) |
| Council bikes: rider, Stability, forced dismount, on-foot state, tether | corridor riders | `encodeWorld` (M17) + `OnFoot` (M24 E10) |
| Roadside objects (barriers, crates, carts, dividers) | breakables, `world.shared.movers` | `encodeWorld`, `encodeShared` |
| Branches, checkpoints CP1–CP5, grade, caps, achievements, ledger | stage run (M28 `stage/run.ts`) | run record, profile save |

**Condition (M31a):** the two additions (`start: collected` for a case, the `testimony` ladder
and `recorder` outcome) are data on the M25 module: the case's start state is the existing
`Collected` value, and the ladder and outcome are rows in `objectives.yaml`. No new encoded
field, so every earlier replay keeps its hash (lesson P2). **Condition (M31b):** run-level
facts the record must show (which breach was recovered, which group was disrupted) follow
lesson P2 (spare high bits of existing run fields) and lesson O2 (a continue keeps them).

## 2 · Authored convoy anchors, no escort AI

The convoy is never a simulated escort target. In the engine an act is a chain of arena beats
(M28); the convoy van is scenery at each beat's secure anchor, and the protected people are
M25 units: they stand Protected until a hero gives the signal (an Interact hold), then walk an
authored route of waypoints to their anchor, waiting at hand-off points while an enemy is in
their zone. Nothing follows the heroes, nothing pathfinds, and nothing moves while no hero
acts. Protection is not cosmetic: the Convoy Breaker (Extreme) and the specialists work
visible, interruptible hostile channels against the originals and the groups (M25), each
with a tell; a completed channel is the one marked breach or disruption, which the grade and
the ledger record. **Pass.**

## 3 · Mandatory truth and Stage 5 access

Engine level (M31a): the originals can never be lost. An M25 case has no destroyed or missing
state once it starts in the convoy; a completed breach makes it Disturbed, a hero's hold makes
it Recovered, and the anchor's seal commits it (a sealed case locks, so neither a later
channel nor a checkpoint restore can reopen it). Hits, throws, movers and blasts cannot reach a
case (it is not a fighter, breakable or item). Protected people have no Health (M25 units are
not fighters). Exactly two breach channels exist in the data; a channel's `Done` phase is
final, so a third breach cannot happen and a restore cannot replay a breach for score.

**Condition (M31b):** *Truth Under Seal*, Kael's decision and the Stage 5 unlock are written
by the stage's clear (as Stage 3's invoice and Garran's capture are), never by a branch,
recorder or grade state; the stage tests restore every checkpoint in each originals state and
show the ending unchanged. Story text is checked for a sponsor or Compact name (none allowed).

## 4 · Soren and Chen cannot be farmed or captured

Both are M24 E7 rivals (`rival: { floor, withdraw }`): the shared damage path clamps their
Health at the floor (`rivalDamage`), so no combo, weapon, mover or partner can take them
below it, and the floor arms a voluntary withdrawal once they stand again. A withdrawing rival
is a fleeing fighter, so the encounter lets them go; they never enter the boss state, a
restraint, the capture or the surrender path (`boss` and `capture` are absent from their
profiles), and they carry no weapon to loot (`weapons: never`). A stage run's score table has a
points value for fled enemies (M11 `score.fled`, counted in `run.stats.fled`), so **M31b**
must exclude a rival's withdrawal from it (or give Stage 4 `fled: 0`) and test that a
withdrawal never adds score, Credits or a defeat. Their Resolve exit is presented as Resolve:
the HUD names the floor "Resolve" for a rival (§9), while the engine keeps the single E7 floor.
M31b also ties the withdrawal to its authored traveler or civilian event (the beat's
story moment plays when the rival withdraws).

## 5 · Kael's custody needs a complete legal victory

Kael is an M19 boss with `capture: true`: custody begins only through the boss's own capture
path (a Resolve surrender at or below the surrender Health, the final blow in a Stagger window,
or Health 0 with Resolve left, the forced capture). There is no scripted defeat, no voluntary
yield and no evidence-based modifier in the data; phase carryover is clamped by the existing
transition `carryCap`, and a checkpoint (CP5) sits before the fight, so a restore can only
restart it. His companions' withdrawal changes nothing in his profile (§9.3). **Pass.**

## 6 · Essential information without colour, audio or motion

The engine already draws objective states as text and shapes (M25 labels, M24 warnings, the
Stability bar with its word, the restraint escape prompt). M31a adds the Stage 4 words for the
three state ladders in English, Simplified Chinese and German (§24.4), and the chain-of-custody
room shows each state as a label beside its object. **Condition (M31c):** every story beat has
its still and transcript fallback and passes the catalogue completeness test, and the Guide
card *Protect the Chain* explains every state in all three languages.

## 7 · Eligibility cannot leak

Cheats, Assisted aids and Continued Runs already mark the run at the shell level (M11, M26):
any cheat makes the run Cheat-Assisted, and the Run Archive keeps the category with the record.
Stage 4 adds no cheat (§18.3). **Condition (M31b):** the three Assisted aids each disable
exactly the achievements §15 names, the result ledger routes credits, emblem and title through
the existing idempotent clear path, and a test restores CP1–CP5 to prove a restore never
improves, rerolls or repeats a breach, a disruption or the recorder.

## 8 · Deferred values stay data-defined

Every M31a number is data: tool frame data and integrity in weapon YAML, enemy and rival kits
and Kael's phases in enemy YAML, the Council bike in the `mounts` catalogue, the track in
`corridors`, the chain-of-custody room in `lab-m31.yaml`, the ladder and outcomes in
`objectives.yaml`. The generator validates them as for every earlier kit. Values stay Combat
Lab Candidate until the §22 A tests pass (M31c acceptance). **Pass.**

## Material mapping (Stage 4 spec to the engine)

| Stage 4 request | Where it lands |
|---|---|
| Sealed originals, two breaches (§7.1, §7.4) | M25 case (`start: collected`), two hostile channels |
| Archivist and civilians (§7.2) | M25 units on the `testimony` ladder, `grace` |
| Convoy recorder (§7.3) | M25 case with the `recorder` outcome |
| Folding Road Baton, Tire Iron (§13.1) | weapon YAML; the Tire Iron `opens` roadside barriers (M24 E3) |
| Roadside Provision Set (§13.3) | carried provisions (M24 E13) |
| Utility bike, forced dismount, on foot (§12) | M24 E10 mount catalogue `atZero: dismount`, corridor `mount` |
| Bike Pursuer in arenas (§10) | M24 E6 rider profile (`mount: { kind: bike }`) |
| Bike Pursuer in the pursuit | the Road Rider pattern (audit 1.5), drawn with the Pursuer sheets |
| Restraint Controller, Chen's hold, Kael's chain control | M5/M19 grabs and restraints (escape window, partner release, time-out) |
| Counter Grappler, Kael's Burdened Resolve | M19 Exact Block, counters, Combo Breaker |
| Soren and Chen (§9) | M24 E7 rivals |
| Kael (§11) | M19 three-phase boss with capture |
