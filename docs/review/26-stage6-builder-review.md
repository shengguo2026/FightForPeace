# Review 26 · Stage 6 *The Price of Leverage* builder review (review 25 S6-23)

Date: 2026-12-16, before M36 starts. Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-6-specification.md` (1.1, with the §35 production
decisions of review 25). Companions: `docs/review/25-stage6-production-readiness.md` (S6-1 to S6-25, accepted
2026-12-16), `docs/review/22-medicine-road-builder-review.md` (the template for this check),
`docs/review/10-combat-constitution-audit.md` (mechanic verdicts, M24), `lessons_learned.md` (pre-flight checklist,
lessons A1 to AD1).

**Engine state.** I checked `main` at 0.33.2, rules `m33b` (`packages/sim/src/replay.ts`). M34a–M34d (Medicine
Road) and M35a–M35c (Academy, Release 2) are planned and must merge before M36a. This review leans on four things
those plans build, which are not on `main` yet:

- the M34b convoy module and bike record;
- the M34b hold kinds;
- the M34b objective-item class;
- the M35 Academy course tags.

Each check that uses them says so. M36a opens by checking the §1 table again against `main` at 0.35.2, and records
any difference in its plan before it writes code (condition C0).

**Result.** Review 25 S6-23 names five parts that are new to the engine, even with M24 and M25:

- a corridor of civilians that advances once it is safe;
- a pursuit whose gates store one shared count;
- surveillance loads with a route history and automatic custody at the last hostile;
- cargo that only a finite Cargo Breach can downgrade;
- Collateral Care as a grade category.

Each one maps onto an existing system with a small extension, and none needs a stage-only combat fork. Seventeen
checks follow. Every check passes; fifteen pass with conditions that one of the five parts must meet.

Four answers needed a builder reading. They are recorded here and in the plans, and none changes the approved
product:

- **(a)** The five ledgers are M25 condition ladders counted from completed warned channels. They are pure
  functions of the run record, so M36a builds and tests them before any route exists.
- **(b)** The bridge civilians are M25 protected units whose route waits while a hostile is in the corridor. A
  corridor is "safe" when its zone has no standing hostile.
- **(c)** The surveillance loads are not objective items, because heroes never carry them (§14.1). They are a new
  small carried class, `load`, that only enemy carriers can hold.
- **(d)** The §23 score is the shared 100-point grade × 1,000, with one more threshold (C 50) and the letter D
  (§35.6).

One gap needed a builder call. The spec says the robot is requested "through the existing contextual
interaction", but M24 stations are requested by standing on them. M36c moves the request to Interact, and adds the
technician's confirmation and the route preview (check 9). No question goes back to Guo.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass with conditions** (C0: M36a checks the table again on 0.35.2) |
| 2 | Who can play (four heroes; `AUTO` for every look) | **Pass with conditions** (M36a picker; M36b sheets) |
| 3 | The five ledgers, their authority and the optional results | **Pass with conditions** (M36a: builder reading a) |
| 4 | Civilian corridors on the bridge | **Pass with conditions** (M36b: builder reading b) |
| 5 | Warned device channels, local connection and the channel budget | **Pass with conditions** (M36b devices; M36c roles) |
| 6 | The pursuit, its Pressure Gates and the bikes | **Pass with conditions** (M36c; M36e on the route) |
| 7 | The two cargo groups and the Cargo Breach | **Pass with conditions** (M36b record; M36c Gunner) |
| 8 | The three surveillance loads | **Pass with conditions** (M36c: builder reading c) |
| 9 | The supervised support robot | **Pass with conditions** (M36c: builder call) |
| 10 | Weapons and ammunition | **Pass with conditions** (M36b; M36c heavy gun) |
| 11 | Carts, breakables and Collateral Care | **Pass with conditions** (M36b) |
| 12 | The six roles, the courier and formation safety | **Pass with conditions** (M36c) |
| 13 | Hollis Brandt and *Leverage Reversed* | **Pass with conditions** (M36d) |
| 14 | Score and rank | **Pass with conditions** (M36a: builder reading d) |
| 15 | Checkpoints, Suspend, Continue and Party Changed | **Pass with conditions** (M36e) |
| 16 | The stage package, unlocks and registry order | **Pass with conditions** (M36a order; M36e route) |
| 17 | Deferred values stay data | **Pass** |

## 1 · The shared runtime is pinned

Stage 6 builds on the engine as it will stand at 0.35.2 (rules `m35c`). It uses the fixed-step simulation in
`packages/sim`, data in `packages/data` (generated into `heroes.gen.ts`), the shell and Phaser scenes in
`apps/game`, and profile, Hub and media in `packages/platform`. It uses the following systems without changing
their contracts:

| Need (spec) | Existing system |
|---|---|
| A story stage of beats, branches by exit lane, checkpoints, results (§5, §22, §23) | M28 journey engine; Stage 5 (`stage/stage5.ts`, `stages/stage5.yaml`) is the nearest story stage |
| Five ledgers Protected / Functional / Emergency Bypass (§7.2) | M25 condition ladders (`objectives.yaml ladders:`); M33a channels against an `asset` with `authority` (`objectives/channels.ts`, `shared/m33.ts`) |
| Visible, interruptible hostile actions, solo one / co-op two staggered (§8.2, §10.1, §11.1, §14.2, §16) | M25 hostile channels; M33a `target: { asset \| zone }` |
| People who move on once it is safe (§8.1, §12.1) | M25 protected units (`objectives/units.ts`: route legs, `wait` while `hostileInZone`) |
| Hero holds with progress (§10.2, §12.2, §14.1 clamp) | M25 holds; M34b hold kinds (`Repair`, `Clear`, `Lights`, `Beacon`, `Deliver`) *(M34)* |
| Bikes with Stability, safe dismount, loss for the run, carried between sections (§9) | M17 pursuit, M24 E10 `atZero: dismount`, M34b per-hero bike record *(M34)* |
| Enemy riders with lanes (§9 escorts) | M24 E6 riders (`shared/riders.ts`), corridor `waves` |
| Finite shields (§15.2, §19.1) | M24 E5 gear (`shared/fighters.ts gearBlocks`), boss phase `require: gear` |
| Firearms with exact rounds and warned lines (§15.4, §17) | M18/M19 `firearm` class, `ammo`, `whenEmpty`, `warnedLine`; `six-round-sidearm` |
| Heavy gun, concussion grenade (§17.3, §17.4) | M24 E9 `restrict`, `heat`, `blast` (`m24-heavy-gun`, `m24-concussion`) |
| Support robot stations (§13) | M24 E12 `scenery.stations`, `shared/robot.ts` (`RobotState`, `Intervention`) |
| Moving low-speed bodies that never hurt anyone (§11.1 carts, §12.2 robots) | M24 E2 movers (`shared/scenery.ts`) |
| Two-step breakables, safe throwables, property incidents (§18) | M24 E3 breakables `thresholds`, `property`, `cluster`; `world.shared.incidents` |
| Boss state across rooms, disarm to a prop (§19) | M32a carried-boss record, M32a disarm to a `loose` prop |
| Live restraint, assessment, handoff; group custody (§19.4, §35.3) | M33a `combat/custody.ts`; group custody (lesson AA4) |
| Provisions walked over (§25, §35.2) | the shared food pickup |
| 100-point grade with caps (§23) | M25 `grade100` (`objectives/grade.ts`) |
| Stage select, archive, Museum, rewards, Store previews (§24, §26) | M26 Hub and Run Archive, M30/M32c Wardrobe "Coming soon" |
| Suspend Stage (§22.3) | `progress/suspend.ts` (`SUSPEND_STAGES`, today `['stage5']`) |
| Stills with subtitles, title loop (§29) | M28 still mode, M13 cinematic player, M32c/M33c loop behind an entry |
| Academy package on course tags (§27, §35.5) | M35a/M35b courses and stage packages *(M35)* |

**Condition C0 (M36a).** Before code, M36a checks every row against `main` at 0.35.2. The four *(M34)* and
*(M35)* rows are checked by name. A changed name or contract is written into the M36a plan's *Decisions* before
the first commit.

## 2 · Who can play

What exists: the stage roster in the stage YAML, and `heroOffered(hero, mode, facts)` (M33c) for guest heroes.

**Conditions.**

- **M36a.** `stage6.yaml` has `roster: [mountain, river, wind, fire]`. A picker test shows that Lin Lan, Sheng
  and Liang never appear for Stage 6 in Story or Chapter Challenge, with and without their unlock facts.
- **M36b.** Every table keyed by hero for `auto` and `auto-walk` is checked against `PICKABLE_HEROES` plus every
  guest and historical hero (lesson AA6), in both outfits for the founders (eleven looks, 22 sheets). The Free
  Practice rooms for the M36 Lab show each of them with the compact automatic.

## 3 · The five ledgers

**Builder reading (a).** Each asset (§7.2) ends Protected (no completed hostile action), Functional (one), or
Emergency Bypass (two or more).

- That is an M25 condition ladder over a count of **completed designated channels** against the asset, which is
  the M33a `target: { asset }` pattern with an `authority:` list.
- The Facility (§12.1) counts **emergency reroutes**, which are a channel too: a hostile holding a cleared area
  past its warning.
- The two optional results (§7.3) are two-valued records written once.
- The whole ledger is a pure function of the run record, so M36a builds it as data, with a synthetic-record test
  over every reachable combination (5 assets × 0–3 completions, both optional results). This follows M33b's 64-set
  outcome test.

**Conditions.**

- **M36a.** Legal transitions only (a ladder never rises), the authority list per asset, and the §23 points per
  condition (6,000 / 4,000 / 2,000). The tests prove that no source other than a listed completed channel can
  write a ledger: physics, firearms, grenades, throws, carts and debris (§7.2, §33.2 "incidental ledger
  downgrade").
- **M36b/M36c.** Every channel writes only its own asset.
- **M36e.** The live record on the route, results and inserts.

## 4 · Civilian corridors on the bridge

**Builder reading (b).** The three corridors of *Open the Crossing* (§8.1) are three M25 protected-unit groups
(pedestrians, a civilian vehicle, an emergency vehicle).

- Each route waits while a hostile stands in its corridor zone and moves on when the zone is clear.
- People are `noncombatant` (M24 E7): they have no Health, are never targeted and are never hurt.
- The vehicles are movers with a drive loop that cannot touch anyone (§18).
- Solo opens corridors one after another: the next corridor's hostiles are a reserve until the previous corridor
  is clear. Co-op may overlap two.

**Conditions (M36b).**

- No route can end with a person on a hostile tile.
- Every walker has a walk cycle (lesson T1). The civilian pair has `NPC-S6-CIVA-WALK` and `-CIVB-WALK`, and the
  vehicles have `VEH-S6-CIVIC-DRIVE` and `VEH-S6-RESPONSE-DRIVE`.
- The corridor zone and its state are on screen, with a label and an instruction (lesson AA5).

## 5 · Warned device channels and the channel budget

The bridge (three attempts), the solar yard (three sabotage actions), the Concourse (three override rigs) and the
Terminal (three record operations) are all M25 hostile channels against tagged devices, each tied to its asset.

New:

- **Local connection (§11.1, §15.3).** A channel may name a `tether` area. While the channeller is outside it
  (knocked out, thrown, pulled or shoved), progress pauses. If the channeller is downed, the channel ends. It is
  never remote, through a wall or off screen.
- **Rig disable.** A rig is a breakable with `property: objective-sensitive`. Breaking it ends its channel. The
  Recovery Specialist may restart it once (check 12).
- **The jammer (§10.1).** This is a breakable the courier places when `yard_preparation_denied` is false. While it
  stands it hides **objective markers only**. Audio, shapes, colours and the accessibility cues stay. A test checks
  every other cue against it.
- **Budget (§16).** Solo has at most one objective channel, one ranged aim and one specialist action at a time.
  Co-op has at most two, on separate reachable lanes. Before a later co-op channel becomes impossible after a
  down, it gets a bounded extension (§21). These are M25 rules plus one new limit (specialist actions), counted in
  the director.

**Conditions.**

- **M36b.** The devices, tether, rig and jammer in the Lab, worked by the training actor's channel action.
- **M36c.** The real roles.
- **Both.** Every channel label exists in three languages (lesson AA5). Warnings never overlap: a test schedules
  every pair of channels in each arena and checks the spacing.

## 6 · The pursuit and its Pressure Gates

What exists: M17 corridors with Stability, M24 E10 dismount and loss, E6 enemy riders, and the M34b bike record
*(M34)*.

New:

- **The courier.** A corridor actor that cannot be defeated in the pursuit (M24 E7 `rival` with a floor and no
  withdrawal). It always reaches the corridor's end. It has a **guarded position** (a hitbox that counts a legal
  mounted hit as pressure) and arrives on `ENM-COURIER-EVADE`.
- **Three gates** at authored x-ranges (bridge exit, service-road bend, Solar Yard approach). Each awards at most
  one shared event, on the **first** valid action inside the gate:
  - a legal mounted hit on the guarded position;
  - stopping the gate's designated escort before its screen completes (`ENM-STRIKER-SCREEN`);
  - on the on-foot fallback, the marked service control (a hold).
- **The record.** It holds `courier_pressure_count` (0–3), the completed gate ids, attribution (player index and
  kind) and `yard_preparation_denied` (count ≥ 2). It is separate from escort results, bike state and achievement
  eligibility (§9). It is stored at Solar Departure.
- **Escorts.** A stopped escort is absent from the Yard. An escaped escort takes a slot in the Yard's opening
  formation and never adds a wave.
- **Bikes (§9, §11.1).** A surviving bike parks at the Yard and returns in the Concourse forecourt, then parks for
  good before the hall. A bike at zero Stability is lost for the run.

**Conditions.**

- **M36c.** The gate rules in a Lab corridor: repeated hits, co-op duplicates and waiting add nothing. The fallback
  route reaches the same Yard state. Each of the four results (0, 1, 2, 3) is reached by a scripted run.
- **M36e.** On the route, restored exactly at CP2 and CP3, with the Yard reading the record.

## 7 · The two cargo groups and the Cargo Breach

New, small: a `cargo` record with two entries (`cargo.medical-pallet`, `cargo.civil-cases`). Each entry has its
condition (`Secured`, or `Damaged` once), its linked firing position, whether a breach completed and its cause,
and an interruption count.

- A downgrade needs two things: enemies holding the **linked firing position** (a zone held by a Gunner, written
  when established), and a Gunner then completing a **Cargo Breach** channel (`target: { cargo }`) with a visible
  target label. Completion spends one round and writes Damaged.
- Nothing else can reach the record.
- Solo allows one breach channel at a time. Co-op allows two, only on separate reachable lanes.

**Conditions.**

- **M36b.** The record, the firing-position zones, the cargo props and a Lab room where the training actor
  completes, and is interrupted in, a breach.
- **M36c.** The Gunner's `ENM-GUNNER-AUTO` breach cells.
- **Both.** A test fires every ordinary source at the cargo (bullets, grenade, throws, carts, debris) and sees no
  change. A completed breach scores or penalises once.

## 8 · The three surveillance loads

**Builder reading (c).** Heroes never carry these (§14.1), so the M34b objective-item class (hero Grab, custody,
seals) does not fit. They are a new carried class, `load`, on the M24 carried-item lifecycle:

- Only an enemy with `carries: load` (the Mercenary Striker, §35.3) can pick a load up, through a visible pickup
  channel.
- The carrier follows an authored path to the extraction truck. It cannot throw, damage, duplicate or hand over a
  load.
- If the carrier is interrupted, the load drops at the fixed drop marker. Another eligible carrier may resume it
  while hostiles remain.
- Each load has a five-state route history: `secured_on_apron`, `carried`, `dropped_unsecured`,
  `secured_in_extraction_vehicle`, `recovered_after_combat`.
- The extraction truck is static scenery with states (`VEH-S6-EXTRACT-STATES`). It cannot depart, explode or be
  driven.
- When the arena's last hostile falls, a short in-engine custody confirmation sets every load to
  `recovered_after_combat`, except loads still `secured_on_apron`. The truck shows immobilized.

**Conditions (M36c).**

- The carrier draws `STRIKER-CARRY` when standing and `STRIKER-CARRY-WALK` when moving (lesson A2).
- A test drives every path through the five states.
- Interception credit and the loading incident are counted once each.
- All three loads are recovered before the interior.

## 9 · The supervised support robot

What exists (M24 E12): `Unused → Approaching → Active → Consumed`, `Disrupted → Cooldown → Unused` (once, while
`retry` holds) or `→ Consumed`, one intervention at a time (`robotBusy`), and the effects Cover, Delay and
Interfere.

**Builder call: the request.** M24 requests a station when a hero stands on it. §13 says "the existing contextual
interaction", so M36c moves the request to **Interact** at the station, as a per-station field `request: interact`
(the Lab's M24 room keeps standing). Before Tieniu moves, the technician confirms (Yao Bin's cell on
`NPC-S6-YAO`) and the route preview draws (`VFX-S6-ROBOT`).

Mapping of the spec's seven states:

| Spec state | Engine state |
|---|---|
| `unused` | `Unused` |
| `approaching` | `Approaching` |
| `disrupted` | `Disrupted` |
| `cooldown` | `Cooldown` |
| `retry_available` | new `RetryAvailable`, appended; replaces the silent return to `Unused`, so the restore and the HUD can tell them apart |
| `active` | `Active` |
| `consumed` | `Consumed`; a second disruption before activation consumes it with no effect |

The three effects:

| §13 intervention | Engine effect |
|---|---|
| Deploy Cover | Cover |
| Restrict a Reinforcement Lane | Delay, plus a lane redirect drawn on screen; the group is never deleted |
| Support the Gate Lock | Interfere, read as **slowing** the override (progress × ½), not pausing it, so players still have to interrupt it |

The robot cannot be destroyed, deal damage, revive, collect, capture or complete an objective. Branch results do
not change it. Difficulty cannot weaken it.

**Conditions (M36c).**

- Every state round-trips through the snapshot, and a test steps through all seven.
- The Systems Breacher (Ultimate) can delay **only an unused** station.
- The three civilian robots of *Every Helping Hand* are protected-unit movers with routes. They cannot fight,
  shield or be carried. A stopped robot shows `VEH-S6-ROBOTS-STOPPED`.

## 10 · Weapons and ammunition

| Weapon | Built from | New |
|---|---|---|
| Revolver | `six-round-sidearm` (six rounds, grip strike, throw when empty) | none; the aerial shot is removed (§35.2) |
| Compact automatic | M18 `firearm` class | `compact-auto.yaml`: one magazine, a short burst spends N rounds, recoil recovery frames, angled-burst variants that spend from the same magazine, empty stock strike, throw when empty; the enemy Gunner uses the same weapon data |
| Concussion grenade | `m24-concussion` (`blast`) | at most one carried (`carryMax: 1`); boss control reduced (§17.3) |
| Restricted heavy gun | `m24-heavy-gun` (`restrict`, `heat`) | one fixed supply; appears once on the apron; the **disposal clamp** is a hold with a confirmation and is required before the interior; it can never enter the boss arena (the beat boundary refuses it) |

Ammunition persists exactly across zones and checkpoints. Nothing reloads, rerolls or duplicates (§17.5).

**Conditions.**

- **M36b.** The automatic, revolver and grenade in the Lab for every look, with `AUTO` and `AUTO-WALK` drawn (an
  armed walk is never the idle cell).
- **M36c.** The heavy gun and clamp.
- **M36e.** Placements and the restore test.

## 11 · Carts, breakables and Collateral Care

- **Carts (§11.1, §18).** M24 movers on marked lanes, moved by an Interact hold with direction. They stop
  automatically before people, robots, equipment and boundaries, and can never ram. A damaged cart becomes static
  cover (a surface), cannot be repaired and never blocks the only route. The removable door is a safe throwable.
  States come from `VEH-S6-CART-STATES`.
- **Breakables.** The §18 list uses E3 thresholds `Intact → Damaged → Broken`, and each one may drop one safe
  throwable from the B8 sheets. Glass, live battery parts and sharp electrical parts never drop.
- **Immune.** The bridge structure, arrays, live batteries, chargers, active robots, evidence storage, occupied
  vehicles and essential terminals are immune (`property: protected`, no thresholds).
- **Collateral Care.** M24 incidents, counted once per cluster and attributed to the hero, feed the **Tactical
  Discipline** category. Required, rescue, accessibility and route damage is `property: required` and exempt.

**Conditions (M36b).** A test breaks every breakable from every state and checks what drops. Every cart action is
tried against every protected thing. An incident cluster counts once.

## 12 · The six roles, the courier and formation safety

| Role | Built from | Marked action |
|---|---|---|
| Mercenary Striker `striker` | M19 melee kit, one Defense-consuming Combo Breaker | carries loads (check 8); rides as an escort (E6) |
| Retrieval Shield `retshield` | M24 E5 `gear` (finite Guard, one stagger on break) | none; always exposes a flank, throw, impact or Guard break |
| Hijack Technician `hijacktech` | M25 channel with `tether` (check 5) | override, sabotage and hijack channels |
| Finite-Ammunition Gunner `gunner` | M18/M19 `armed` with `warnedLine`, revolver or automatic, empty-state melee | Cargo Breach (check 7); firing positions |
| Recovery Specialist `recspec` (Extreme+) | channel | picks up one dropped firearm with its remaining rounds; restarts one disabled rig once per encounter |
| Systems Breacher `breacher` (Ultimate) | channel `target: { station \| shutter \| barrier }` | takes one noncritical shutter, barrier or unused station until defeated |
| Courier `courier` | rival with a floor in the pursuit (check 6); ordinary fighter in the Yard, then captured | places the jammer; hands over the device on capture (`ENM-COURIER-HIT`) |

**Formation safety (§16).**

- Active caps solo 4/5/6/6/6 and co-op 6/7/8/8/8 by difficulty, in the director. Reserves may reposition but not
  attack, fire, channel or start an attack.
- The patterns (Escort Wedge, Split Pressure, Objective Relay, Retreat Screen, Recovery Team, Systems Disruption)
  are composition presets in data.
- At most two melee pressure one solo hero; at most three pressure one co-op hero.
- No two ranged aims on one hero.
- Entrances are authored and warned, and never behind a hero or beside an interaction.

**Conditions (M36c).**

- Every role has a walk and a flee run (lesson T1), and the Shield walks behind its shield.
- Surrender and group custody are seated (AA4).
- Each role and pattern has its own Lab room.
- A director test fills every cap at every difficulty and proves the reserve rule.
- Before a Lab enemy fills a stage beat, the per-beat probe runs (lesson AB1, in M36e).

## 13 · Hollis Brandt and *Leverage Reversed*

**Phase 1, *Control the Perimeter*.**

- The shield is E5 gear. The phase needs both its Resolve threshold and the shield's break (`require: gear`).
- His standing strings, shield checks, joint-control throw, warned low sweep and committed jumping strike are
  attacks.
- The ground restraint uses the M19 restraint grab, with an escape and a partner rescue.

**Phase 2, *Reclaim the Assets*.**

- Faster baton, throws and an aerial interception.
- Two warned **weapon recovery** windows: he picks up a dropped firearm with its exact remaining rounds. An
  interrupted recovery is punishable.
- A warned **disarm counter** drops the hero's weapon at a safe spot and never deletes it.
- At most one concussion grenade. No heavy gun and no generated weapons.

**Phase 3, *Cut the Line*.**

- The withdrawal order plays (`ENM-BRANDT-LINE`, earpiece thrown). His firearms are discarded as `loose` props.
- Empty-hand control, the baton, low attacks and counter throws.
- At low Resolve he makes one warned **extraction attempt**, a channel. Interrupting it opens a major punish.
  Success only repositions him and grants a short visible defence; he never escapes or regains Resolve.

**The Reversal Chain (§24.1).** The extraction signal is followed by a designated setup attack.

- Either an Exact Block or a legal Counter on that attack **arms** the chain.
- The chain is open until the earlier of Brandt returning to neutral and 4 s.
- A legal interruption of the extraction channel inside that window **sets** it.
- A live capture in the same attempt **completes** it.
- Co-op attribution is shared.
- The chain is cleared on restore. Cheat-Assisted, Continued and Party Changed runs record the facts but never
  award it.

**Fairness.** No hidden armour, no silent refill, Combo Breakers cost visible Defense, anti-infinite rules, no
camping a downed hero. Terminal conditions change the scenery only.

**Custody.** Zero Resolve starts the M33a pipeline (restraint, Deng Hao's assessment, handoff to the Council
officer). Health 0 never completes custody (lesson AA1). There is no boss-phase checkpoint: a defeat restores
CP7 and restarts Phase 1.

**The reveal (§20).** *The Line Is Cut* plays during Phase 3 as a still interlude between the withdrawal order and
the final exchange. Its trigger is the Phase 3 entry, and it never pauses a live hostile action. Tomas's escape
is fixed canon and is not attributed to the player.

**Conditions (M36d).**

- Each phase has its own Lab room, and the whole fight also runs in one room.
- Every recovery, disarm and grenade path has a test.
- Every way to arm, expire and set the chain has a scripted test.
- Custody runs solo and co-op, and the reveal plays at the right moment.
- Every sheet of B3 is drawn, including the escorted walk (lesson T1).

## 14 · Score and rank

**Builder reading (d).** §23's 100,000 points are the shared 100-point grade × 1,000, in five categories:

| Category | Weight | Measure |
|---|---:|---|
| Combat Mastery | 35 | the M25 `combat` measure (route variety, decay on repetition) |
| Infrastructure Protection | 30 | per asset 6 / 4 / 2 of 6 points (Protected / Functional / Emergency Bypass) |
| Emergency Response | 15 | corridors, warned interruptions, recoveries, load interception (each once) |
| Tactical Discipline | 10 | finite arms use, the two cargo groups, Collateral Care (required damage exempt) |
| Hero and Team Resilience | 10 | resource judgment, downs, revivals, shared contribution |

`rankFor` gains an optional fourth threshold and `RANK_LETTERS` gains `D` below `C`. Stages that pass three
thresholds rank exactly as before, so every golden replay keeps its hash. Stage 6 passes `[90, 78, 65, 50]`.

The branches add up to 2 × 2,500 leaderboard points beside the grade, never in the rank (Stage 5's
`branchBonus`). Continued, Cheat-Assisted and Party Changed runs have no grade.

**Conditions (M36a).**

- The grade from synthetic records covers every ledger combination.
- The D letter is tested.
- Existing stages are unchanged (their grade tests and replays).
- An event or mistake is attributed once.

## 15 · Checkpoints, Suspend, Continue and Party Changed

**Seven anchors (§22.1):**

1. Bridge Response
2. Pursuit Launch
3. Solar Departure
4. Logistics Secured
5. Maintenance Secured
6. Recovery Interior Entry
7. Marshal Confrontation

The snapshot carries everything in §22.2 that the engine holds. Restore never repairs, refills, rerolls,
duplicates, reverses or improves anything (§22.2).

**Integrity classes.** Suspend Stage adds `stage6` to `SUSPEND_STAGES`. *Party Changed* (§22.4) is new: an
integrity class in the run record, set when the host confirms solo continuation. It keeps canon and access, and
removes competitive, economy and prestige results. A later rejoin cannot clear it.

**Conditions (M36e).**

- A round-trip test per anchor and per state of each new record (ledgers, cargo, loads, robot, pursuit, bikes,
  ammo, Brandt).
- The §22.2 restore invariants as tests.
- Every integrity path recorded in the Run Archive.

## 16 · The stage package, unlocks and registry order

`packages/data/stages/stage6.yaml` (stage id `stage6`), with its arenas in `encounters/stage6.yaml` and the Lab
rooms in `encounters/lab-m36.yaml`.

**Registry order (lessons G1, K1, V3).** `stage6.yaml` sorts before `storm.yaml`, which sits in the frozen late
list already. M36a appends `stage6.yaml` to a new `STAGES_AFTER_M35` list, so it loads after every stage present
at 0.35.2. The frozen weapon and enemy lists gain every file added since M33, so the new kits load after them and
no golden replay moves.

**Unlocks (§24.2, §35.5).** The first canonical clear (Cheat-Assisted and Continued count) records:

- `stage7.unlocked`;
- `mission.vanishing-survey.unlocked` (Hub clue);
- `challenge.stage6.unlocked`;
- the difficulty steps.

The last two show "coming in a later update" until M37 and M42.

**Conditions.**

- **M36a.** The order lists and a test that every existing arena keeps its index.
- **M36e.** The stage from the stage select; every place lesson P3 lists routed and tested; the stage ends on the
  stage results.

## 17 · Deferred values stay data

Frame data, damage, Guard, Resolve, recoil, channel lengths, warning durations, extensions, cooldowns, caps,
compositions, coordinates, ammunition placement, provision values, Credits and prices (§34) are YAML values, with
candidates in the plans. **Pass.**

## Material mapping (spec to milestone)

| Spec | M36a | M36b | M36c | M36d | M36e |
|---|---|---|---|---|---|
| §5 route | | | | | six links, nine encounters |
| §6 opening, briefing | stills, briefing backdrop | | | | interactive walk, map |
| §7 ledgers | ladders, authority, record | devices write them | roles write them | | live, results |
| §8 bridge | | corridors, three attempts | Strikers, Shield | | E1, E2 |
| §9 pursuit | | | gates, courier, escorts | | on the route |
| §10 solar | | sabotage, jammer, branch steps | courier in the Yard | | E3, branch |
| §11 concourse | | rigs, carts, cargo | Gunners, breach | | E4, E5 |
| §12–§13 bay, robot | | | stations, robots, branch | | E6, E7, branch |
| §14 terminal | | record devices | loads, heavy gun, clamp | | E8, E9 |
| §15–§16 roster, safety | | | six roles, director | | compositions, probes |
| §17 weapons | | automatic, revolver, grenade | heavy gun | Brandt's recovery | placements |
| §18 environment | | carts, breakables, Collateral Care | | | the six links |
| §19 boss | | | | three phases, chain, custody | CP7 |
| §20 reveal | *The Line Is Cut* stills | | | trigger, escape | |
| §21 solo/co-op | | budgets | budgets | co-op isolation | 4 solo, 6 pairs |
| §22 checkpoints | | | | | seven anchors, integrity |
| §23 score | grade, D, branch bonus | | | | live score |
| §24 rewards | facts as data | | | | achievements, rewards, previews |
| §25 provisions | ids | the four items | | | placements |
| §26 Museum | | | | | four exhibits, Chronicle |
| §27 Academy, Guide | | | | | `academy.stage6`, Guide card |
| §28 cheats | | | | | cheat rules |
| §29–§30 media | loop, stills, music, sounds | | | | environments, cue switching |
| §31 Highlights | none (test) | | | | bookmarks only |
| §32 Chapter Challenge | | | | | unlock fact |
| §33 acceptance | | | | | acceptance review |
