# M36c · Stage 6: the crew, the retrieval team, the pursuit and the robots (0.36.2)

Roadmap row M36c (Stage 6 spec §35.8). Spec 1.1: §9, §12, §13, §14.1, §15, §16, §17.4, §21. Builder review:
`docs/review/26-stage6-builder-review.md`, checks 5–9, 10 (heavy gun) and 12.

**Media:** Pictures `main`, `APPROVED_VARIANTS.md`, *Stage 6* ("Use" column):

- Batch B4: the six roles, the courier and the carriers (#098–#136), with the A3 idles (#011–#017).
- Batch B6: robots (#146–#151), with Tieniu's drive loop (#019).

**Versions:** rules `m36c`, version 0.36.2. Builds on M36b. Every golden replay keeps its hash.

M36c brings in the people who attack the district: Tomas's contract crew and the retrieval team. They replace the
M36b training actor on every device, and they bring the parts of the stage that belong to them: the pursuit with
its Pressure Gates, the surveillance loads, the heavy gun on the apron, and the robot bay with Tieniu and the three
civilian robots.

## Decisions (builder calls, recorded here)

1. **The six roles (§15, review 26 check 12).** Kits in `packages/data/enemies/`, appended after the frozen list:

   | Kit | Built from | Notes |
   |---|---|---|
   | `striker` | M19 melee kit; punches, low kicks, short throw, punishable lunge, one Defense-consuming Combo Breaker | carries loads (`carries: load`); rides as an escort in the pursuit |
   | `retshield` | M24 E5 `gear` (finite Guard, no regeneration, one stagger on break, then fights without the shield) | always exposes a flank, throw, impact or Guard break; walks behind the shield |
   | `hijacktech` | short tool strikes, evasive shove; the M36b device channels with `tether` | never channels when remote, downed or off screen |
   | `gunner` | `armed` with the revolver or `compact-auto`, `warnedLine`, finite ammunition, reposition, empty-state melee (`ENM-GUNNER-MELEE`) | Cargo Breach (M36b record); firing-position zones |
   | `recspec` (Extreme+) | channel: pick up one dropped firearm with its remaining rounds; restart one broken rig once per encounter | long, visible, interruptible; never refills, revives or touches evidence or civilians |
   | `breacher` (Ultimate) | channel `target: { station \| shutter \| barrier }` | takes one noncritical shutter, barrier or **unused** station until defeated; never a ledger, a hero trap or the only route |

   - Each role at Resolve 0 surrenders and sits in group custody, seated (AA4, §35.3).
   - Each role leaves on its flee run (lesson T1). The Shield's walk keeps its shield up.
   - Difficulty variants come from §15.7: Easy separates roles and lengthens warnings; Hard combines; Extreme adds
     the Specialist; Ultimate adds the Breacher. Never more waves or more Health.
2. **Formation safety (§16).**
   - Director caps: solo 4/5/6/6/6, co-op 6/7/8/8/8.
   - Reserves may reposition but cannot attack, fire, channel or start an attack.
   - At most two melee on one solo hero and three on one co-op hero.
   - Never two ranged aims on one hero.
   - Solo has one objective channel, one ranged aim and one specialist action at a time; co-op has two of each, on
     separate lanes.
   - Entrances are authored and warned, and never behind a hero, inside a combo or beside an interaction.
   - The six patterns are composition presets in `encounters/stage6.yaml` (`patterns:`): Escort Wedge, Split
     Pressure, Objective Relay, Retreat Screen, Recovery Team, Systems Disruption.
3. **The pursuit (§9, review 26 check 6).**
   - Corridor `pursuit-s6` in `mounted.yaml`, on the service-road plate. Each hero has one bike with its own
     Stability, written into the M34b bike record *(M34)*. A bike that survives is parked at the Yard.
   - **The courier** is a rival with a floor in the corridor (`ENM-COURIER-RIDE`), with a guarded-position box and
     the evade and arrival cells (`ENM-COURIER-EVADE`).
   - **Escorts** are Strikers on bikes (`ENM-STRIKER-RIDE`, E6), each with a screening manoeuvre
     (`ENM-STRIKER-SCREEN`) and a safe stop.
   - **Three gates** at authored x-ranges. Each awards at most one shared event, on the first valid action: a legal
     mounted hit on the guarded position, stopping the gate's escort before its screen completes, or the fallback
     route's marked service control (a hold).
   - The M36a pressure record stores the count, the gate ids, the attribution and `yard_preparation_denied`.
   - **Fallback.** The on-foot service walkway is complete and reaches the same Yard state.
   - **Escorts at the Yard.** A stopped escort is absent. An escaped escort takes a slot in the opening formation
     and is never an extra wave.
   - The road is evacuated. Obstacles are early-readable. Low Stability is warned by picture, sound and
     controller. Assisted steering and reduced camera motion are available (§9).
4. **The courier at the Yard (§10.1).** He joins the attackers on foot (`ENM-COURIER-WALK`, `-ATTACK`). He places
   the M36b jammer when it is not denied. He is captured, and hands over the device (`ENM-COURIER-HIT`), which sets
   the Concourse lead.
5. **The surveillance loads (§14.1, review 26 check 8, reading c).**
   - New carried class `load`, on the M24 carried-item lifecycle, held only by a kit with `carries: load`.
   - Pickup channel (`ENM-STRIKER-CARRY`), authored path to the extraction truck (`STRIKER-CARRY-WALK` while
     moving).
   - An interruption drops the load at its fixed drop marker. Another carrier may resume while hostiles remain.
   - The M36a route history takes every step.
   - The truck (`VEH-S6-EXTRACT-STATES`) is static scenery. When the last hostile falls it shows immobilized, and a
     short in-engine custody confirmation moves every carried, dropped or vehicle-secured load to
     `recovered_after_combat`.
   - Players never carry a load. Grab on a load does nothing and says so.
6. **Heavy gun and disposal clamp (§14.1, §17.4).**
   - `m24-heavy-gun` placed once on the apron, with a fixed supply, `restrict` (no jump, grapple, mount or carry)
     and `heat`. It is drawn with `HEAVY` and `HEAVY-WALK`.
   - The **disposal clamp** (`PROP-S6-TERMINAL`) is a hold with a confirmation prompt ("surrender the ammunition").
     The interior boundary refuses a hero holding the gun and points to the clamp.
   - The gun can never enter the boss arena.
7. **Tieniu and the three stations (§13, review 26 check 9, builder call).**
   - Stations `station.stage6.cover`, `.lane` and `.gate` on the M24 E12 machine.
   - Request by **Interact** (`request: interact`). The technician confirms (Yao Bin, `NPC-S6-YAO`) and the route
     preview draws (`VFX-S6-ROBOT`) before Tieniu moves on his drive loop.
   - Effects:
     - Cover: a temporary surface that cannot crush or trap.
     - Lane: Delay, plus a drawn redirect of one group, never deleted.
     - Gate: Interfere, read as override progress × ½.
   - A pre-activation disruption makes Tieniu retract (`VEH-S6-TIENIU-STATES`) into `Cooldown`, then
     `RetryAvailable`. A second disruption consumes the intervention with no effect.
   - Only one intervention at a time. One shared command state in co-op. Solo activation is quick.
   - Tieniu cannot be destroyed, deal damage, revive, collect, capture or complete an objective. Difficulty never
     weakens him.
8. ***Clear the Evacuation Line* (§12.1).**
   - The three areas (calibration floor, charging aisle, service gate) are protected-unit legs for the
     technicians.
   - A hostile holding a cleared area past its warning is the **emergency reroute** channel, which writes the
     Facility ladder.
   - Ordinary presence, stray attacks and impacts write nothing.
9. ***Every Helping Hand* (§12.2).**
   - The Inspection Crawler, Compact Lifter and Service Carrier are protected-unit movers with short routes and
     their loops (`VEH-S6-CRAWLER-LOOP`, `-LIFTER-LOOP`, `-CARRIER-LOOP`), released by a hold at each rack.
   - Solo releases one at a time; co-op may run two.
   - A robot whose route is held by a hostile channel to its end stops safely (`VEH-S6-ROBOTS-STOPPED`). Damage is
     mechanical only.
   - All three saved: `Protected`, and the history alcove opens. Old Helper's component is the alcove prop, never
     a damaged unit. Otherwise: `Losses`.
10. **Lab rooms (`lab-m36.yaml`).**
    - One room per role, with every variant.
    - `lab-m36-formation`: patterns and caps at each difficulty.
    - `lab-m36-pursuit`: mounted and fallback.
    - `lab-m36-apron`: loads, heavy gun, clamp.
    - `lab-m36-bay`: evacuation line, the branch robots, Tieniu's three stations, the Breacher on Ultimate.
    - The M36b device rooms switch to the real roles.

## Phase A scale check (lessons W2, AD1)

- Every B4 sheet against its role's idle (1.0 ± 3 %).
- The courier mounted against the hero bike rider.
- The loads against the carrier's hands.
- Tieniu's actions and states against his drive loop.
- The three civilian robots: crawler shin-high, lifter waist-high, carrier knee-high.

The line-up picture is a numbered step in `Guo_tests.md` M36c.

## Review 26 conditions met here

- Check 5: the real roles on every device.
- Check 6: gates, courier, escorts, fallback, all four counts.
- Check 7: the Gunner's breach.
- Check 8: loads.
- Check 9: request, seven states, effects, Breacher limit.
- Check 10: heavy gun and clamp.
- Check 12: roles, director, patterns.

## Tests

- **`packages/sim/test/m36c.test.ts`:**
  - Roles: every role's marked action completes and is interrupted; surrender and seated custody; Specialist and
    Breacher limits (once per encounter, unused stations only).
  - Director: caps filled at every difficulty; the reserve cannot act; melee and ranged limits.
  - Pursuit: gate rules (repeat hits, co-op duplicates and waiting add nothing); counts 0–3 by scripted runs; the
    fallback reaches the same Yard state; escaped escorts replace and never add.
  - Loads: every path through the five states; Grab on a load does nothing.
  - Heavy gun: restrictions, the clamp, the boundary refusal.
  - Robot: every robot state with a snapshot round trip.
  - Robot bay: evacuation reroutes; the branch with all saved and with one loss.
- **`packages/sim/test/m36c-sweep.test.ts`:** the four heroes solo and the six pairs through every Lab room (bot,
  Medium), deterministic.
- **`packages/platform/test/m36c.test.ts`:** every B4 and B6 file imported and drawn; every role has a walk and
  a flee run; every moving robot has a loop.
- **`apps/game/e2e/m36c.spec.ts`:** the pursuit room mounted to the Yard, with the pressure count shown; the bay
  room requesting all three interventions.

## Tasks

- [x] Six role kits with variants; surrender and group custody.
- [x] Director caps, reserve rule, patterns.
- [x] Pursuit corridor, courier, escorts, three gates, fallback; bike record written.
- [x] Courier at the Yard; jammer placement; capture and device.
- [x] `load` class, carriers, drop markers, truck states, custody confirmation.
- [x] Heavy gun on the apron, disposal clamp, boundary refusal.
- [x] Tieniu: Interact request, confirmation, preview, `RetryAvailable`, three effects.
- [x] Evacuation line reroutes; *Every Helping Hand* with the alcove.
- [x] Lab rooms (ten). The six M36b rooms keep the Lab training actor for their channels for now (their tests pin that actor); moving them onto the real roles is left for M36e, where the stage's own encounters use the roles.
- [x] Phase A scale check; line-up picture.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m36c`, version 0.36.2, README, lessons, `Guo_tests.md` M36c.
