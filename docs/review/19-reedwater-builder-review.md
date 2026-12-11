# Review 19 · *No Escape at Reedwater* builder review (spec §3.1, §33.1)

Date: 2026-12-11 (start of M33). Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-no-escape-at-reedwater-specification.md`
(1.1, with the §34 production decisions of review 17). Companions:
`docs/review/17-reedwater-production-readiness.md` (RW-1 to RW-20), `docs/review/17-stage5-builder-review.md`
(the template for this check), `docs/review/10-combat-constitution-audit.md` (mechanic verdicts, M24),
`lessons_learned.md` (pre-flight checklist and lessons A1 to Z2). Engine state checked: `main` at 0.32.2,
rules `m32c` (`packages/sim/src/replay.ts`).

**Result:** the spec asks two things before planning (§3.1, §33.1): pin the shared runtime and name its
interfaces, including Lin's guest-hero interface. Both are answered below, together with eight further
builder checks that RW-16 lists (pickable weapons, custody, protected actors, the mission package, the
Ledger, Cassian's continuity, networking, deferred values). Every check passes, seven with conditions
that M33a (systems), M33b (mission) or M33c (Lin everywhere, media, acceptance) must meet. Two answers
needed a builder reading, both recorded here and in the plans and neither changing the approved product:
(a) the two tools borrow only the four heroes' *sheets*, not the borrowed weapon's actions, so the `as:`
of M32a needs a sheets-only form; (b) a civilian zone is not an M25 protected unit (it has no Health and no
ladder), so it is a new small state machine whose people are M32a story actors. No question returns to
Guo. Reedwater implementation can start with M33a.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Lin's guest-hero interface | **Pass with conditions** (M33a: roster order and `access: guest`; M33c: the unlock opens the modes) |
| 3 | The two tools on the pickable-weapon lifecycle | **Pass with conditions** (M33a: sheets-only borrowing, builder reading a; deny list) |
| 4 | The custody pipeline | **Pass with conditions** (M33a: new engine module on the M19 capture entry) |
| 5 | Protected actors: zones, custody targets, protected scenery | **Pass with conditions** (M33a: zones, builder reading b; protection classes and attribution) |
| 6 | The mission package on the stage engine | **Pass with conditions** (M33b: lesson P3 routing) |
| 7 | The Escape-Network Ledger and its consequences | **Pass with conditions** (M33a: authority and reservation; M33b: run record) |
| 8 | Cassian across phases and CP4 | **Pass** |
| 9 | Networking, rollback and checkpoints | **Pass with conditions** (M33b: snapshot fields; M33c: Wi-Fi with Lin in other modes) |
| 10 | Deferred values stay data | **Pass** |

## 1 · The shared runtime is pinned

Reedwater builds on the engine as it stands at 0.32.2 (rules `m32c`): the fixed-step simulation in
`packages/sim`, data in `packages/data` (generated into `heroes.gen.ts`), the shell and Phaser scenes in
`apps/game`, profile and Hub in `packages/platform`. It uses, without changing their contracts:

| Need (spec) | Existing system |
|---|---|
| Arena beats, branches by exit lane, checkpoints, results, epilogue (§8, §13, §25) | M28 journey engine; *Storm over Qinglan* runs on it as a Curated Mission (M30) |
| Hostile channels with warning, commit and interrupt (§9, §10.3) | M25 channels (`kits:`), the solo-one / co-op-two staggered budget; M32a channels against a breakable target |
| One event removes one band only (§9.3 "reserved once") | M30 `grace` |
| Branch recovery choice (§13.2) | M30 contextual recovery (`recovers`) as a choice card |
| Key-target capture (§11, §18.5) | M19 capture by Resolve surrender (`capture`), M31a live custody of Kael, M32a Rovan |
| Boss on a mount with Stability and safe dismount (§18.2) | M24 boss `mount`, `require: ride` (M32a), mount catalogue E10 with `atZero: dismount` |
| One-shot boss device below a threshold (§18.4 emergency gate) | `deviceBelow` (M32a) |
| Boss state carried across a checkpoint (§25.1 CP4) | M32a carried-boss record (`WorldOptions.carried`) |
| Enemy riders with lanes and safe dismount (§14.4) | M24 E6 rider (`raidrider`, M32a) |
| Delayed counter bait, one formation signal (§14.5) | M24 E8 feints, M19 `commands` |
| People who walk an authored route (civilians, Council team) | M32a story actors (no Health, no collision) |
| Incident attribution (§12) | M32a incident sources `hero`, `enemy`, `canon`; only `hero` lowers a grade |
| Provisions walked over (§19, lesson T3) | the shared food pickup |
| Hub case, gate, archive, Museum record, rewards | M26 Hub and Run Archive, `missionOfStage`, `completeMissionStage` (M30) |
| Stills with subtitles, title loop (§22) | M28 still mode, M13 cinematic player, M32c title loop |

**Pass.** Nothing in the spec needs a mission-only combat fork (§4).

## 2 · Lin's guest-hero interface

What exists: `HeroDef.access?: 'historical'` and `pickable()` (`packages/sim/src/combat/roster.ts`) keep
young Sheng and Liang out of ordinary pickers; a stage's `roster:` plus `guests:` (`run.ts`
`allowedHeroes`) decides who may play it; `ROSTER_ORDER` in `generate.ts` fixes each hero's index.

The interface for Lin (spec §6.2):

- `packages/data/heroes/lin-lan.yaml`, appended to `ROSTER_ORDER` after `liang-zhen.yaml` (lessons G1, K1).
  The golden replays iterate `PICKABLE_HEROES` (lesson V1), so adding her shifts no seed.
- A second access value, `access: guest`, with `guest: reedwater`. `pickable()` is false for it, exactly
  as for `historical`. The Reedwater stage file declares `roster: [mountain, river, wind, fire]` and
  `guests: [lin-lan]`, so she is offered there in every state; the Combat Lab offers every hero.
- One profile fact, `heroes.lin-lan.unlocked` (written by the clear, idempotent, kept when the package is
  absent), plus the package's install state, give the four §6.2 states as a pure function. A picker asks
  `heroOffered(hero, mode, profile)`; Story Mode and Chapter Challenge always say no for a guest hero.

**Conditions.** M33a: roster order, `access: guest`, a test listing every hero picker (as M32a check 3).
M33b: the clear writes the unlock fact once (Cheat-Assisted included, no Mastery). M33c: the unlock opens
Academy Free Practice, Curated Missions, completed Mission Remixes and the Random Operations pool (its
generator is M41; M33c adds Lin to the pool data), and *Unlocked - Assets Not Installed* is tested as data.

## 3 · The two tools on the pickable-weapon lifecycle

The shared lifecycle (rack or drop, carried, dropped, thrown, broken) and Grab-only pickup cover §15.1.
The spec's deny list (§15.2: civilians, custody targets, Cassian, bikes, the ferry, protected scenery) is
new as a list but each entry already has a tag the hit test can read.

**Builder reading (a).** M32a's `as: { mountain: hiking-staff, ... }` lets a modern hero borrow another
weapon's *actions and sheets*. RW-3 wants the four heroes to draw the Mooring Hook with their `HOOKSTAFF`
sheets and the Restraint Baton with their `BATON` sheets, but to use the tools' *own* move data (§15.2,
§15.3: unique route identifiers). A sheets-only form, `art: { mountain: quarry-hookstaff, ... }`, maps
the sprite keys only; the actions are the tool's own, with phase lengths fitted to the borrowed sheet's
cells. Lin uses her own `HOOKSTAFF` and `BATON` sheets.

**Conditions (M33a).** `art:` is encoded nowhere in the simulation (presentation only), so no replay hash
moves; `never: [civilian, custody, boss, mount, ferry, protected]` on a weapon stops a hit or pull before
damage, with the §15.2 fallback reaction; `TRUSTYTOOLS` touches only carried-tool durability.

## 4 · The custody pipeline

What exists: M19 capture ends a boss fight on Resolve surrender (or forced at Health 0) with a capture
presentation; heroes can themselves be `Restrained` by enemy grabs (`grabs.ts`), which is the reverse case.
There is no hero-side restraint interaction and no multi-step custody.

The pipeline (§11.1) becomes one engine module, `custody.ts`, entered where M19 capture would end the
fight: `Combatant → ResolveBroken → ControlledIncapacitation → RestraintProtected → Assessment →
DocumentedCustody → HandedOff`. From `ControlledIncapacitation` the target carries a new `protected` flag that
the targeting, damage, throw, environment and cleanup paths check before they act on it. A hero
starts the restraint with Grab beside the target (hold or toggle, §26.3); a held tool is first set at a
safe owned anchor and returned to pickup legality after custody (§11.3). Assessment and documentation are
the Council officer and medic walking in as story actors; the handoff walks the target out on its custody
walk. In co-op one hero may restrain while the other defends; either completes alone.

**Conditions (M33a).** No path removes a key target except `HandedOff`; Health 0 alone never completes it
(a test hits a broken target with everything); the protected interval holds every hostile channel (as the
M32a protected transition does); nothing in custody scores twice (§20.3). Ordinary hostiles use only the
surrender and group-custody presentation (RW-19), never this module.

## 5 · Protected actors

- **Key targets.** Covered by check 4.
- **Civilian zones. Builder reading (b).** A zone (§10) has no Health, no ladder and no downed state, so it
  is not an M25 protected unit. It is a new three-state machine (`Occupied → Evacuating → Cleared`, one
  `disrupted` bit) declared per beat under `zones:`. Its two civilians are story actors on an authored route
  with a timeout snap to the boundary (§10.2). Intimidation is a hostile channel whose target is the zone
  (`target: { zone }`, beside M32a's `target: { breakable }`); completing it sets `disrupted` once.
- **Protected scenery (§12).** A scenery tag `protect: protected | expendable | objective | required`. The
  existing incident sources map: player → `hero`, enemy → `enemy`, mandatory transition → `canon`; physics
  consequence and technical correction are recorded as `canon` too, because only `hero` may lower a grade.

**Conditions.** M33a: zones, `target: { zone }`, the protect tag and a test that no zone or protected object
changes state without a visible hostile action, a hero hit or a canon event (lesson H3). M33b: the final
deck stays closed until the waiting-area zone is Cleared (§10.2).

## 6 · The mission package on the stage engine

`curated.no-escape-at-reedwater` already exists in `missions.yaml` (M26, `status: planned`, pool of four).
*Storm over Qinglan* showed how a Curated Mission runs on the stage engine (lesson P3): one stage file
launched from its Hub card, routed by `missionOfStage` to the package's archive, Museum, rewards and
achievements.

**Conditions (M33b).** `packages/data/stages/reedwater.yaml` (stage id `reedwater`), `status: available`,
`launch: { stage: reedwater }`, the pool gains `lin-lan`; every place lesson P3 lists (archive, records,
achievements, Museum, rewards, spoiler gates) is routed and tested; the Stage 3 gate counts a
Cheat-Assisted clear (§3.3).

## 7 · The Escape-Network Ledger

Each asset is an M25 hostile channel against a named asset (`target: { asset: relay | winch }`) with an
`authority:` list of the roles that may commit it (§9.2); the motorbike is resolved only by Cassian's first
phase. `Used` reserves its consequence (§9.3) in the run state, consumed once at the next eligible beat;
no beat may spawn it unsafely after a technical recovery. The state is three two-bit fields, stored in spare
bits of existing run fields (lesson P2).

**Conditions.** M33a: authority, reservation and the three consequences in Lab rooms, with every asset
in every state. M33b: the Ledger in the run record, results and checkpoints; all-Used completable by every
solo hero (bot sweep, lesson O1).

## 8 · Cassian across phases and CP4

Phase 1 is `require: ride` on his own bike (Stability its own resource; Disabled = safe dismount into a
punish window, Used = barrier stop and a counterable deck entry). Phase 2 is an armed melee phase with
clinches and partner rescue. Phase 3 is braced defence with one `deviceBelow`-style emergency-gate attempt
(anticipation, commit, interrupt stagger, success narrows one lane). The carried-boss record moves his
exact Health, Defense, Resolve and counters across CP4; nothing refills (§18.1). Capture goes only through
check 4. **Pass.**

## 9 · Networking, rollback and checkpoints

Stages already run in local-Wi-Fi co-op (M12 lockstep, M15 network phase 2) with snapshot round trips;
every new state above is simulation state, so it is covered once it is in the snapshot and the state hash.

**Conditions.** M33b: the four checkpoints of §25.1 with a snapshot round-trip test per checkpoint and per
Ledger and zone state; restore never rerolls, refills or improves CP4. M33c: Lin in local-Wi-Fi co-op in a
mode her unlock opens; host migration stays limited to shared safe points (no new migration path).

## 10 · Deferred values stay data

Frame data, thresholds, lane timings, compositions, coordinates, durability, provision values, rank
thresholds and Credit amounts (§32) are all YAML values with candidates in the plans. **Pass.**

## Material mapping (spec to milestone)

| Spec | M33a | M33b | M33c |
|---|---|---|---|
| §6 Lin | kit, guest access | unlock fact, briefing variants | unlock opens modes, other weapons and mounts |
| §9 Ledger | assets, authority, consequences | on the route, record, results | |
| §10 zones | state machine, story actors | on the route, deck gate | |
| §11 custody | pipeline, restraint, tools set aside | on the route, Council team | |
| §12 protection | tag, attribution | collateral in the grade | |
| §13 branches | | both branches, archive | |
| §14 enemies | six roles, three lieutenants | compositions, population | |
| §15 tools | both tools, deny list | placement baseline | |
| §16 environment | crane cargo, bike lanes, deck rails in Lab | the five links | |
| §18 Cassian | three phases, gate, carry | on the route, CP4 | |
| §19 provisions | four items | placement baseline | |
| §20–§21 grade, rewards | | grade, caps, 64-set test, achievements, rewards | |
| §22 presentation | | stills, briefing, coda | RW-F01 loop |
| §23 audio | sound recipes | | nine cues, stingers |
| §24 Highlights | | profiles | |
| §25 checkpoints | | CP1–CP4 | |
| §26 Guide, cheats | | Guide card, cheats | |
| §27 network | | snapshot | Lin over Wi-Fi |
| §30 acceptance | | | review 20 |
