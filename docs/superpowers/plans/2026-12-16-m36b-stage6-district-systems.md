# M36b · Stage 6 district systems in the Combat Lab (0.36.1)

Roadmap row M36b (Stage 6 spec §35.8). Spec 1.1: §8, §10, §11, §14.2 devices, §17.1–§17.3, §18, §25. Builder
review: `docs/review/26-stage6-builder-review.md`, checks 2, 4, 5, 7, 10 and 11.

**Media:** Pictures `main`, `APPROVED_VARIANTS.md`, *Stage 6* ("Use" column):

- Batch B2: the compact automatic for every playable look (#020, #062–#082).
- Batch B5: the district people (#137–#145).
- Batch B7: vehicles (#152–#156) and the cart drive loop (#018).
- Batch B8: props (#157–#166).
- Batch B9: effects (#167, #168).

**Versions:** rules `m36b`, version 0.36.1. Builds on M36a. Every golden replay keeps its hash.

M36b builds what the district does when attackers come: the devices they work on, the people who move once it is
safe, the carts and breakables the heroes fight around, and the weapons they pick up. The hostile side is the Lab
training actor with a channel action. The real roles replace it in M36c, so each system is proved on its own
first.

## Decisions (builder calls, recorded here)

1. **Bridge corridors (§8.1, review 26 check 4, reading b).**
   - Three M25 protected-unit groups: pedestrians (`NPC-S6-CIVA-WALK`, `-CIVB-WALK`), the civic minibus
     (`VEH-S6-CIVIC-DRIVE`) and the response van (`VEH-S6-RESPONSE-DRIVE`).
   - Each has a corridor zone. It waits while a hostile stands in the zone and moves when the zone is clear.
   - People are `noncombatant`. Vehicles are movers that never touch anyone.
   - Solo: the next corridor's hostiles stay in reserve until the previous corridor is clear. Co-op: two may
     overlap.
   - Each corridor's HUD label says what it is and what to do (AA5).
2. **Warned device channels (§8.2, §10.1, §11.1, §14.2, review 26 check 5).**
   - Twelve devices, from `PROP-S6-BRIDGE`, `-SOLAR`, `-LOGISTICS` and `-TERMINAL`:
     - bridge: utility-vehicle hijack, lane-control cabinet, power relay;
     - solar: inverter bank, battery-isolation switch, load-routing terminal;
     - Concourse: charging hub, dispatch console, cargo lane;
     - Terminal: sensor archive module, telemetry export, recovery-log link.
   - Each is a hostile channel `target: { asset }` with its authority list (M36a). Completion writes one ledger
     step.
   - New field `tether: { x, z, hw, hd }`. Progress pauses while the channeller is outside the area, and the
     channel ends if the channeller is downed. The area is drawn (`VFX-S6-SHEET`).
3. **Override rigs (§11.1).** A rig is a breakable (`property: objective-sensitive`, two steps) placed at its
   device. Breaking it ends the channel. The heroes can also interrupt the Technician or force him out of the
   tether. A restart hook is left for the Recovery Specialist (M36c).
4. **The jammer (§10.1).** A breakable prop from `PROP-S6-SOLAR`, placed when the pressure record says
   `yard_preparation_denied` is false. While it stands, objective markers are hidden. Audio, shapes, colours, the
   environment and the accessibility cues stay. The Lab room has a toggle for the record.
5. ***Keep the Current* (§10.2).**
   - Three deterministic steps as holds, in order: isolate the compromised circuit (switch), route through the
     safe inverter group (lever), confirm balanced load (switch). They use the M34b hold kinds, drawn with
     `WORK` *(M34)*.
   - During step 3, an interruption team of training actors comes on.
   - Solo does the steps in order. Co-op may split steps 1 and 2 between the heroes.
   - Every cue has a shape and a sound as well as a colour (§10.2).
   - Success writes `Stabilized`; a skip writes `IsolationUsed`. Neither changes the asset ladder.
   - Arrays and batteries are `property: protected` and never become weapons.
6. **Cargo groups and the breach (§11.2, review 26 check 7).**
   - The pallet and the case stack from `PROP-S6-CARGO`, each with a linked firing-position zone.
   - The training actor holds the zone (written once), then runs a `Cargo Breach` channel `target: { cargo }`
     that is labelled on screen. Completion spends one round and writes `Damaged`.
   - Solo has one breach channel at a time. Co-op has two, only on separate lanes.
7. **Carts (§11.1, §18, review 26 check 11).**
   - Electric utility carts are M24 movers on marked lanes. Interact plus direction moves them along the lane.
   - They brake automatically before people, robots, equipment and boundaries, and never deal damage.
   - States from `VEH-S6-CART-STATES`: parked, door removed (the door is a safe throwable), damaged (becomes a
     static cover surface, cannot be repaired, never on the only route), braked.
   - The drive loop draws while the cart moves (lesson T1).
8. **Breakables and Collateral Care (§18).**
   - The §18 list, on `PROP-S6-BREAK-A` and `-B`, uses E3 thresholds `Intact → Damaged → Broken`.
   - The safe throwables are a barrier post, a polymer panel, a tool-case lid and a short restraint bar.
   - The protected list is `property: protected` with no thresholds.
   - Collateral Care: incidents per cluster, attributed to the hero, into the Tactical Discipline measure.
     `property: required` is exempt. Reduced flash, shake and debris change nothing in the simulation.
9. **Weapons (§17, §35.2, review 26 check 10).**
   - `packages/data/weapons/compact-auto.yaml`: one magazine (candidate 24), burst 3, recoil recovery
     (candidate 18 frames), angled up and down bursts that spend from the same magazine, empty stock strike,
     throw when empty, warned line.
   - The revolver is `six-round-sidearm` as it is. The aerial shot is removed (§35.2).
   - `m24-concussion` gains `carryMax: 1`.
   - Pickups are Grab only (T3). Ammunition is exact and individual. A deliberate drop allows co-op transfer.
   - The hero tables gain `auto` and `auto-walk` for all eleven looks. The armed walk draws whenever the hero
     moves (lesson A2).
10. **Provisions (§25).** `greenhouse-wrap`, `aquaponic-broth`, `fruit-gel` and `village-meal` are walk-over food
    (T3), drawn from `PROP-S6-FOOD`. In co-op, two portions with exact ownership. `village-meal` and the branch Gel
    are excluded from `FULLPANTRY`.
11. **District people.**
    - Tang Ruoxi (`NPC-S6-TANG`, `-TANG-WALK`), Yao Bin (`NPC-S6-YAO`, `-YAO-WALK`) and the two technicians
      (`NPC-S6-TECHA-WALK`, `-TECHB-WALK`) are noncombatant story actors with walks.
    - Technicians in the Concourse and bay are protected units that move when their area is safe (§12.1 uses
      them in M36c).
    - The portraits (`NPC-S6-PORTRAITS`) join the M36a subtitles.
12. **Lab rooms (`lab-m36.yaml`).**
    - `lab-m36-bridge`: corridors, three attempts.
    - `lab-m36-solar`: sabotage, jammer toggle, branch steps.
    - `lab-m36-concourse`: rigs, carts, cargo and breach.
    - `lab-m36-terminal-devices`: the three record devices.
    - `lab-m36-arms`: automatic, revolver, grenade for any look.
    - `lab-m36-property`: breakables, Collateral Care.
    - Each room shows the M36a records live in a side panel.

## Builder decisions made while building

- Corridors live in the district module: a crossing waits (M25 wait rule) while an attacker stands in its lane and only starts with its wave, so the van never drives into a fight.
- `tether`: a reaction or leaving the area pauses a record channel, a downed operator ends it; a channel without a tether ends on any reaction.
- Override rigs are breakables with the property objective: breaking one closes its channel. Collateral Care uses the M24 incidents (100 − 25 per incident, never below 0).
- Cargo is an immune scenery surface; carts are unbreakable breakables that turn "damaged: cover only" at Critical and never hurt anyone.
- Co-op provisions: each district food has a `-half` portion reserved for one hero; a whole meal lying untouched becomes two halves the moment the second player joins.
- A device writes only its own asset at runtime; the Lab's *jammer* toggle is the world option `yardDenied`.
- The revolver stays as it is (it never had an aerial shot). The compact automatic has no floor or held-prop picture yet (PROP-S6-WEAPONS is not in the M36b media): on the floor it is the grey placeholder.
- The automatic is called *Short Automatic* on screen: "Compact" is a sponsor name the line lint guards (lesson AJ2).

## Phase A scale check (lessons W2, AD1)

The new keys are measured as in M36a:

- every hero's `auto` and `auto-walk` (22 sheets, each against its own idle, 1.0 ± 3 %);
- `npc.s6-tang`, `npc.s6-yao`, `npc.s6-techa`, `npc.s6-techb`, `npc.s6-civa`, `npc.s6-civb` (1.0);
- the minibus and van against the cart;
- every B8 prop and pickup against the hero hands.

Findings go into `size_fixes.py`. The line-up picture is a numbered step in `Guo_tests.md` M36b.

## Review 26 conditions met here

- Check 2: the `AUTO` and `AUTO-WALK` tables against every playable hero (AA6).
- Check 4: corridors, routes, labels.
- Check 5: devices, tether, rig, jammer.
- Check 7: cargo record and breach with the training actor; ordinary sources change nothing.
- Check 10: the automatic, revolver and grenade.
- Check 11: carts, breakables, Collateral Care.

## Tests

- **`packages/sim/test/m36b.test.ts`:**
  - Corridors: every corridor with hostiles present and absent; no person ever on a hostile tile.
  - Channels: every device channel completes, is interrupted, and is paused by the tether; it ends when the
    channeller is downed. Each writes only its own asset.
  - Budget: the channel budget solo and co-op, with the extension after a down. Every pair of channels in each
    room keeps its warning spacing.
  - Jammer: it hides only markers.
  - *Keep the Current*: steps in order, the interruption team, both results.
  - Cargo: the breach and its interruption; bullets, grenade, throws, carts and debris leave the cargo unchanged.
  - Carts: every cart action against every protected thing.
  - Breakables: every breakable from every state, and what drops. An incident cluster counts once.
  - Weapons and food: the automatic magazine, bursts, angles, empty strike and throw; ammunition exact across a
    snapshot round trip; the grenade carry limit; provisions solo and co-op.
- **`packages/platform/test/m36b.test.ts`:** every B2, B5, B7, B8 and B9 file imported and drawn; the hero tables
  list every playable look.
- **`apps/game/e2e/m36b.spec.ts`:** the arms room with each hero firing, walking armed and throwing the empty
  automatic; the bridge room to three open corridors.

## Tasks

- [x] Corridors with civilians and vehicles.
- [x] Twelve device channels, `tether`, rigs, jammer.
- [x] *Keep the Current* steps and results.
- [x] Cargo groups, firing positions, Cargo Breach.
- [x] Carts with lanes, braking and states.
- [x] Breakables, safe throwables, protected list, Collateral Care measure.
- [x] `compact-auto.yaml`, the revolver as is, grenade carry limit; hero tables for eleven looks.
- [x] The four provisions.
- [x] District people, technicians as protected units, portraits.
- [x] Six Lab rooms with the record panel.
- [x] Phase A scale check; line-up picture.
- [x] Strings EN/ZH-CN/DE (channel labels, HUD, captions).
- [x] Tests, rules `m36b`, version 0.36.1, README, lessons, `Guo_tests.md` M36b.
