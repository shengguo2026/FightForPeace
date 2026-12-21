# M34b · *The Medicine Road* convoy systems in the Combat Lab (0.34.1)

Roadmap row M34b (Medicine Road spec §32.7). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-medicine-road-specification.md` (1.1: §8, §9, §10,
§13, §14, §16, §17, §32.2, §32.3). Builder review: `docs/review/22-medicine-road-builder-review.md` (checks
2 to 7 and 11). Media from Pictures `main` (`APPROVED_VARIANTS.md`, *The Medicine Road*, "Use" column):
Batch B2 (#051–#084) and the A3 carry anchor (#019); Bai Jing (#017) and her walk (#133); the truck drive loop
(#018), states (#139) and rear (#140); the cases and parcel (#142), provisions (#143), barriers and the Baton
rack (#144), and the place objects that hold the repair and switch targets (#145–#150). Rules version `m34b`,
version 0.34.1. Every golden replay keeps its hash.

M34b is Phase A for the convoy (lesson W2): every system that moves the truck, the cases or a hero's hands is
built as data on the existing engine, its art is imported, and both are proved in the Combat Lab before any
enemy uses them. The road gang and Luo Jian (who act against these systems) are M34c.

## When it can start

M34b needs Batch B2 (in production on 2026-12-14) and, from later batches, Bai Jing's walk (#133) and Batch B6
(#139–#151). **Recommendation for Pictures:** make #133 and Batch B6 straight after B2, before B3. B6 depends
only on the Part A anchors, so nothing is lost by moving it, and M34b can then start as soon as B2 is merged.
If Pictures keeps its order, M34b starts on B2 and the anchors (the truck drawn from the drive loop in every
state, cases from `PROP-MR-MARKS`) and imports B6 as its last task; no system waits for it.

## Decisions (builder calls, recorded here)

1. **The convoy module (review 22 check 3, reading a).** `packages/sim/src/objectives/convoy.ts`. A beat may
   declare `convoy:` with `anchors` (x, z, `secure: true` for the four checkpoint anchors), `legs` (speed,
   `regroup` distance, `zone` for the wait rule), `repairs` (id `wheel` or `frame`, x offset on the body) and
   `startCondition`. Drive state `Parked → Driving → Regrouping → Parked`; it waits while a hostile is inside
   the leg zone (M25 rule) and slows, then stops, while every hero is farther behind than `regroup`; it never
   leaves its route. The body is drawn and occludes like an M24 mover and never collides with or damages
   anyone. Candidates: drive speed 0.6 × a hero's walk, regroup 900 units, zone 600.
2. **Vehicle condition.** Held in the M34a Ledger record. Only a designated action with `target: { vehicle }`
   writes Damaged (M34c gives it to the Roadblock Builder; a Lab dummy channel proves it here). After the
   `frame` repair completes the target is gone (§32.3). Damaged plus both repairs gives Stabilized.
3. **Objective items (review 22 check 4, reading b).** A new weapon class `objective` in the item lifecycle
   (`items.ts`), beside `provision`. Grab-only pickup; a throw input sets the item down in front of the hero; it
   is never eaten, thrown as a weapon, swung, used as a shield, offered to `FULLPANTRY` or used as a fragment.
   One owner; simultaneous grabs resolve by input frame, then player index. A hero hit while carrying plays the
   `CARGO` hit cell and sets the case down at the nearest legal floor spot (never off the floor band, never
   inside scenery). While carrying, the hero walks (no run, dash, jump, attack, Special or mount) and can hand
   over to the partner (drop in reach) or set the case in the truck's rack (hold beside the side hatch). Items:
   `medicine-case` with the six instance ids of §32.4 (category from the id; one shell, the panel and the
   overhead icon show the category), and `relief-parcel` (`ledger: none`).
4. **Custody and seals in play.** Secured cases sit in the rack and cannot be grabbed by heroes. A Lab dummy
   snatch channel (`target: { case }`) moves a case to Displaced in a carrier's hands; interrupting the carrier
   drops it (Intact) and a hero carries it back (Recovered, locked); a carrier that reaches the room edge
   sends the case to the arena's `recovery` node (Scuffed, recovered there by Grab). The real Cargo Snatcher is
   M34c. Each case keeps one history id, so one removal-to-recovery sequence counts once (§8.2).
5. **Hero holds (review 22 check 5).** New `HoldKind` values appended: `Repair` 5, `Clear` 6, `Lights` 7,
   `Beacon` 8, `Deliver` 9 (existing numbers never change). Each target is declared on the beat (`holds:` with
   kind, id, x, z, need, fallback). Progress pauses on a hostile interruption and records an incident on the
   repair or obstruction; Completed never reopens. Solo protected repair window: while a `Repair` hold runs
   solo, channels that could make it impossible are held (M33a protected-interval mechanism). Hold, toggle and
   reduced-input forms come from the M33a restraint setting. Every obstruction has a fixed fallback (a longer
   empty-handed hold at a fixed fitting); the Tire Iron halves `Clear` and `Repair` time (M30 Hook-Opportunity
   rule), and losing it never blocks anything. Candidates: wheel 240 frames, frame 300, clear 150 (fallback
   240), lights 120, beacon 360 (three 120 segments with Fang, M34c), deliver 60 at the locker.
6. **Hero carry and work art (MR-2).** Every playable look draws `cargo`, `cargo-walk` and `work`: the four
   founders in both outfits (`hero.<id>.s3.` Stage 3 outfit, `hero.<id>.` base), Lin Lan, young Sheng Guo and
   Liang Zhen (Batch B2, 33 sheets plus #019). Cell order is read from each prompt before mapping (lesson AA2):
   `CARGO` 1 lift, 2 carry standing, 3 set down, 4 hand over, 5 hit while carrying, 6 safe drop; `CARGO-WALK`
   six-pose cycle with the viewer-side swap check (T5); `WORK` 1 and 2 the wheel wrench a quarter turn apart (the
   wheel repair loops them), 3 the cargo-frame lever, 4 the barrier heave (clearance), 5 the panel switch
   (lights), 6 the open-palm signal (beacon and handover cues). The
   per-hero table is checked against `PICKABLE_HEROES` plus every guest and historical hero (lesson AA6).
7. **Sheng's and Liang's restraint (MR-2).** `HERO-SHG-RESTRAIN` (#083) and `HERO-LZ-RESTRAIN` (#084) are mapped
   into the M33a custody pipeline, so the M33 Lab custody rooms in Free Practice show them with their own sheet.
8. **Bai Jing.** A story actor (no Health, no collision, M32a), mechanic and driver: she climbs out of the cab
   at a repair anchor (`NPC-MR-BAIJING` cell 6, climbing into the cab, behind a short cut so the body never
   slides; lesson AA4), stands with the wrench (cell 1), works the repair beside the hero (cells 2 and 3 loop),
   shelters behind the truck while a hostile is near (cell 4), gives a thumbs-up on Completed (cell 5) and walks
   on `NPC-MR-BAIJING-WALK`. Never damaged, grabbed or targeted.
9. **Bike outcomes across sections (review 22 check 6).** A per-hero bike record in the run: `available`,
   exact `stability`, `parkedAt` anchor. Written when a corridor ends or a hero dismounts voluntarily, read when
   the next corridor starts; a parked bike with positive Stability is staged at the next secure anchor
   (`VEH-BIKE-HERO-PARKED`); a bike at zero is lost for the run. Co-op bikes are independent. `STEADYRIDE`
   touches player bikes only. Weapons are stowed and restored exactly (M17). Spare run bits (lesson P2).
10. **Provisions and tools (§16, §14).** `ginger-chicken-congee` (Health), `salted-plum-drink` (Defense),
    `sesame-peanut-cake` (Attack Bar), `clinic-route-lunchbox` (moderate all three): walked over when they
    help, left otherwise (T3), drawn from `PROP-MR-FOOD`. Tire Iron and Folding Road Baton unchanged from Stage
    4 (`PROP-S4-WEAPONS` floor sprites, the Baton also on the `PROP-MR-BARRIERS` emergency rack).
11. **Tagged objects (§13).** Yard crates, handcarts, folding barriers and loading frames; switchback timber
    barriers, crates, posts and pipe stacks; tunnel tool carts, fencing, reels, cabinets and the lighting panel;
    viaduct sandbags, spools, removable barriers and reinforced rails (no fall); clinic benches, carts, water
    containers, awning posts. Each uses the M24 wall, breakable and fragment rules with the M33a `protect:` tag;
    sealed cases, the truck, the panel and the locker are `objective`, clinic entrance and staff `protected`.
    Pictures #145–#150 in Lab rooms.
12. **Registry order (review 22 check 10, lessons G1, K1, V3).** `STAGES_AFTER_M33 = ['reedwater.yaml']` freezes
    the late stage list; `lab-m34.yaml` loads right after it; the frozen weapon list gains every weapon file
    added since it was last extended. Every test that lists the arenas after a Lab file learns `lab-m34.yaml`.
13. **Art import.** `tools/art/import_medicineroad.py` (the "Use" files only): B2 (34), #017, #018, #019,
    #133, #139–#150 (12). Every moving state maps to a cycle (T1) and the T1 test walks it.

## Phase A scale check (lesson W2)

1. **New keys.** `hero.<id>.cargo`, `.cargo-walk`, `.work` for mountain, river, wind, fire (both outfits),
   lin-lan, sheng-guo, liang-zhen; `hero.sheng-guo.restrain`, `hero.liang-zhen.restrain`; `npc.mr-baijing.`;
   `vehicle.mr-clinic-truck.` (drive, states, rear); pickups `medicine-case`, `relief-parcel`, the four
   provisions; props from #144–#150.
2. **Reference cells.** Each hero against its own idle cell 0 (carry, carry-walk and work must stand as tall as
   idle ±3 %; the lift and set-down cells are crouches and are excluded); Bai Jing cell 0 at 1.0; the truck at
   about three adult heights long; the case as wide on the floor as in the hands (#019).
3. to 7. As W2, including the cell-border check on every new sheet (AA7); findings into `size_fixes.py`.
8. In the Lab: one screenshot per hero look carrying and working beside Mountain's idle; the truck beside
   Mountain parked and driving; every new prop on the floor next to a hero. A numbered step in `Guo_tests.md`
   M34b.

## Lab rooms (`packages/data/encounters/lab-m34.yaml`)

All at the five difficulties, with any of the seven playable heroes, solo and co-op.

| Room | What it proves |
|---|---|
| M34 Lab: Convoy Drive | the truck drives four legs between anchors, waits for a dummy in the zone, slows and stops for a hero left behind, never leaves the route |
| M34 Lab: Six Cases | all six cases in the rack; a dummy snatch, interrupted (Intact) and escaped (Scuffed at the recovery node); carry, hand over, set back in the rack; every forbidden use refused |
| M34 Lab: Wheel Repair | the wheel hold with Bai Jing, interrupted by a dummy hit, resumed, Completed; solo protected window |
| M34 Lab: Cargo Frame | the frame hold; after Completed the vehicle target is gone |
| M34 Lab: Road Clearance | a Blocked barrier cleared with and without the Tire Iron, and by the fixed fallback |
| M34 Lab: Tunnel Lights | the lighting panel hold; the room brightens (no darkness damage at any time) |
| M34 Lab: Beacon and Parcel | the beacon hold in segments; the parcel carried along a short path to the locker |
| M34 Lab: Two Bike Sections | two corridors back to back: Stability carried exactly, a parked bike staged, a lost bike gone; one mounted and one on-foot hero in co-op |
| M34 Lab: Medicine Road Pantry | the four provisions walked over; the Tire Iron and the Baton rack |

## Review 22 conditions met here

- Check 2: carry, work and restraint sheets for every playable look; the per-hero table test.
- Check 3: the convoy module; route, wait, regroup; a picture for every drive state.
- Check 4: the item class; every forbidden use; legal set-down; Recovered lock.
- Check 5: the holds, interruption without reset, protected window, fallback, labels (AA5).
- Check 6: the bike record in the Lab.
- Check 11: convoy, item, hold and bike state in the encoder and hash, appended and present-only, round trip.

## Tests

- `packages/sim/test/m34b.test.ts`: convoy route, wait and regroup with heroes absent, present and fighting;
  condition writes only from `target: { vehicle }` and none after the frame repair; every forbidden item use;
  ownership ties; hit while carrying drops legally; snatch dummy interrupted and escaped (seal, recovery node,
  lock, one history); every hold Completed under interruption, never reset; fallback without a tool; bike record
  across two corridors solo and co-op; provisions walked over only when they help; determinism and snapshot
  round trip.
- `packages/sim/test/m34b-scenes.test.ts`: every room solo and co-op at Medium and Ultimate, deterministic.
- `packages/platform/test/m34b.test.ts`: every hero look draws `cargo`, `cargo-walk`, `work` in every state
  (both outfits, Lin, Sheng, Liang); Sheng and Liang draw `restrain`; Bai Jing's poses and walk; the truck in
  every drive and condition state; every moving state plays a cycle (T1); heroes keep their height across sheets
  (B5); every Medicine Road sound used here exists.
- `apps/game/e2e/m34b.spec.ts`: every room starts and draws.
- Strings: the room names, hold labels and the item names in `strings.m34.ts`; the AA5 label test walks every
  hold kind and channel kind in `lab-m34.yaml`.
- Every golden replay keeps its hash.

## Tasks

- [x] Engine: convoy module; `objective` item class; holds 5–9 with pause, protected window and fallback; bike
      record.
- [x] Data: truck, cases, parcel, provisions, tools, tagged objects; registry order.
- [x] Lab rooms (`lab-m34.yaml`), all five difficulties.
- [x] Art import (`import_medicineroad.py`), hero carry and work mappings, Sheng's and Liang's restraint, Bai
      Jing, the truck; Phase A scale check.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m34b`, version 0.34.1, README, lessons, `Guo_tests.md` M34b.
