# M34c · *The Medicine Road* road gang and Luo Jian in the Combat Lab (0.34.2)

Roadmap row M34c (Medicine Road spec §32.7). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-medicine-road-specification.md` (1.1: §8.5, §12,
§15, §17.1, §32.4). Builder review: `docs/review/22-medicine-road-builder-review.md` (checks 7 to 9). Media
from Pictures `main` (`APPROVED_VARIANTS.md`, *The Medicine Road*, "Use" column): the A3 anchors of every role
and of Luo (#009–#016), Batch B3 Luo Jian (#085–#099), Batch B4 the road gang (#100–#132), Batch B5 Fang
Guangming, Deng Hao and the clinic staff (#134–#138), riderless bikes (#141) and effects (#151); the Reedwater
Council officer (`NPC-RW-OFFICER-WALK`) is reused. Rules version `m34c`, version 0.34.2. Every golden replay
keeps its hash.

M34c is Phase A for everyone who fights (lesson W2): the six roles and Luo Jian act against the M34b convoy
systems in Lab rooms, with their art imported and scale-checked, before any of them reaches the route in M34d.

## When it can start

After M34b is merged and Batches B3 and B4 are on Pictures `main`. Fang Guangming and Deng Hao (#134–#137) are
needed only for the beacon and custody rooms and can follow during the part.

## Decisions (builder calls, recorded here)

1. **Six road-gang roles** (`packages/data/enemies/`), mission-only ids that match their Pictures folders
   (lesson T4). Only the listed roles run channels; at most one at a time solo and two staggered in co-op,
   against different targets (§8.5). Every role has a walk and a flee run for every way it leaves the screen
   (T1).

   | Role | Id | Built from | Marked action | Difficulty |
   | --- | --- | --- | --- | --- |
   | Roadblock Builder | `roadbuilder` | M19 slow melee (mallet, shoulder shove, slat block) | builds or guards a tagged barrier (`target: { obstruction }`, Blocked) on `ROADBLD-BUILD`; the vehicle-impact strike (decision 2) | Easy+ |
   | Bike Harrier | `harrier` | M24 E6 rider on `mr-harrier-bike`, own Stability, safe dismount into close combat | lane passes, flank pressure, braking feints against heroes only; never the truck (§12.2) | Easy+ |
   | Cargo Snatcher | `casesnatch` | M25 channel, `target: { case }` | lifts one eligible case on `CASESNAT-SNATCH` (Displaced), runs on `CASESNAT-CARRY-RUN`; interrupted: safe drop, Intact; reaches the edge: recovery node, Scuffed | Medium+ |
   | Ridge Lookout | `ridgelook` | M18/M19 projectile with `warnedLine`, finite pellets | warned sling shots; may interrupt an unprotected repair; never targets truck, cargo or Bai Jing; no firearm | Medium+ |
   | Tow-Chain Enforcer | `towchain` | M33a `pulls:` with a deny list | repositions tagged loose barriers and cargo obstacles only (`never: [hero, civilian, case, vehicle, bike, boss, structure]`) | Extreme+ |
   | Road-Gang Dispatcher | `gangdisp` | M19 `commands` | one whistle and hand-signal order to one existing Harrier or Snatcher; interruption cancels it; no spawn | Ultimate |

   Candidates: Health 260–340, Resolve the Reedwater band's, difficulty improves coordination and timing rather
   than Health (§12.7).
2. **The vehicle-impact action (review 22 check 8, builder call).** The Roadblock Builder's warned mallet strike
   on the truck's side panel: a channel `target: { vehicle }`, anticipation on `ROADBLD-ATTACK` cell 1 (mallet
   raised) with the vehicle warning ring and caption, commit on cell 2. It is the only action that writes
   Roadworthy to Damaged, it is offered only at a parked or regrouping truck, and the M34b rule removes it once
   the cargo-frame repair completes. If Guo prefers another source (a warned roadside hazard), only data
   changes.
3. **Surrender and group custody (MR-15, lesson AA4).** Each role at Resolve 0 kneels with open hands (its `HIT`
   sheet), then sits strapped in group custody where it sat until the room ends; no Grab interaction, no score,
   no re-entry, never sliding. A Snatcher that surrenders while carrying sets the case down first (Intact).
4. **Luo Jian** (`packages/data/enemies/luojian.yaml`, boss `luo-jian`, `custody: key`). Candidates: Health 2400.
   - *Road Closure Run*: `require: ride` on `mr-luo-bike` (own Stability, mid-class), lane changes, telegraphed
     passing strikes, braking feints and barrier kicks (`LUO-MOUNT-ATTACK`); on-foot heroes get slow turns and
     tagged barriers to redirect him into; mounted heroes use the pursuit tools. Stability 0: safe dismount
     (`LUO-DISMOUNT`) into a punish window. The phase is completable with no hero bike (§15.2).
   - *Baton Interception*: the reinforced folding baton with standing, low, aerial and ground routes
     (`LUO-BATON-A`, `-B`), guard pressure, healing interruption and positional redirection; at least one full
     decision cycle before a disarm or the Health threshold can end it; the disarm (`LUO-DISARM`) puts the baton
     at a safe anchor as an evidence prop (`loose: evidence`, M32a); afterwards he walks on `LUO-WALK-UNARMED`.
   - *Cornered Leader*: boxing, shoulder checks, low kicks and short throws (`LUO-FISTS-A`, `-B`), Exact Blocks
     and one defence-consuming Combo Breaker (`LUO-GUARD`), no objective threat; co-op isolation is temporary and
     a partner can always rescue.
   - The carried-boss record holds his exact Health, Defense and Resolve across the dismount (CP4 in M34d).
     Nothing refills.
   - Defeat: the M33a custody pipeline. A hero restrains him with Grab (`LUO-CUSTODY` restrained cells), Deng
     Hao walks in on `NPC-MR-DENGHAO-WALK` and assesses him (`NPC-MR-DENGHAO`, Luo's assessed cell), the admission
     line plays on Luo's admission cell, and the Reedwater officer leads him out on `LUO-CUSTODY-WALK`. Health 0
     alone never completes it (AA1).
5. **Enemy bikes.** `mr-luo-bike` and `mr-harrier-bike` in the E10 mount catalogue, enemy-only,
   `atZero: dismount`; riderless bikes are scenery (`VEH-MR-BIKES`, parked and laid down) and never move.
6. **Fang Guangming.** A story actor for the beacon branch: walks in (`NPC-MR-FANG-WALK`), works the beacon in
   three segments (`NPC-MR-FANG` poses) while the heroes hold the `Beacon` hold beside him; shelters when a
   hostile is near. Never damaged or targeted.
7. **Clinic staff.** Shao Mei and the orderly stand at the clinic door (`NPC-MR-CLINIC-STAFF`, stand only), are
   `protected`, and never move (MR-14).
8. **Effects.** `VFX-MR-SHEET`: the case, vehicle, barrier and repair warnings, the sling pellet and its ground
   mark, the chain tell, the whistle ring and the restraint strap. Each warning ring carries its name and the
   player's action (AA5).
9. **Registry order.** The frozen enemy list gains every kit file added since it was last extended, so the seven
   new kits (which sort before older names) load after them; mounts are appended.
10. **Art import.** `tools/art/import_medicineroad.py` gains B3 (15), B4 (33), #134–#138 (5), #141, #151.

## Phase A scale check (lesson W2)

1. **New keys.** `enemy.luo-jian.`, `enemy.roadbuilder.`, `enemy.harrier.`, `enemy.casesnatch.`,
   `enemy.ridgelook.`, `enemy.towchain.`, `enemy.gangdisp.`; `npc.mr-fang.`, `npc.mr-denghao.`,
   `npc.mr-clinic-staff.`; vehicles `mr-luo-bike`, `mr-harrier-bike`; the baton evidence prop.
2. **Reference cells.** The scales fixed on the A3 anchors in M34a (Luo 1.05, every other adult 1.0, Deng Hao
   checked against his Stage 3 sheets), each noted in the importer comment.
3. to 7. As W2, hardest on attack, walk, flee, carry run, hit and knockdown, the mounted attacks and dismounts,
   and Luo's custody walk; the cell-border check on every sheet (AA7); findings into `size_fixes.py`.
8. In the Lab: one screenshot per new character beside Mountain in idle, walk, attack and hit; Luo on his bike
   beside a hero bike; the Snatcher carrying a case beside a hero carrying one. A numbered step in
   `Guo_tests.md` M34c.

## Lab rooms (`packages/data/encounters/lab-m34.yaml`, appended)

| Room | What it proves |
|---|---|
| M34 Trial: Roadblock Builder, Bike Harrier, Cargo Snatcher, Ridge Lookout, Tow-Chain Enforcer, Road-Gang Dispatcher | each role and its variant at its gate; surrender and group custody |
| M34 Lab: Snatch on the Road | two Snatchers against the M34b truck: one interrupted (Intact), one escaping (Scuffed, recovery node), never both completing at once solo |
| M34 Lab: Barrier and Panel | the Builder's barrier and her vehicle strike; interrupted and completed; nothing after the frame repair |
| M34 Lab: Lookout over the Repair | warned shots against an unprotected repair; the solo protected window holds them |
| M34 Lab: Harrier Lanes | two Harriers in lanes against a mounted and an on-foot hero; safe dismounts |
| M34 Lab: The Beacon | Fang and the beacon hold under pressure |
| M34 Lab: Luo Jian, Road Closure Run / Baton Interception / Cornered Leader | each phase on its own; with and without a hero bike |
| M34 Lab: The Roadmaster Stopped | the full fight across two rooms with the carried record, then custody with Deng Hao and the officer, solo and co-op |
| M34 Lab: Road Gang | every role the difficulty allows against the convoy |

## Review 22 conditions met here

- Check 7: every role's action writes only its own Ledger part (`authority:` lists).
- Check 8: channel budget, walks and flee runs, carry run, seated custody, labels in three languages.
- Check 9: the three phases, the carried record, custody with Health 0 never completing, no vehicle damage after
  the frame repair, completable without a bike.

## Tests

- `packages/sim/test/m34c.test.ts`: each role's signature and authority; channel budget solo and co-op; the
  snatch interrupted and escaped with seal, recovery node, lock and one history; the vehicle strike and its
  removal after the frame repair; Lookout never hits truck, cargo or mechanic; Tow-Chain deny list; one order
  per whistle, cancelled by interruption, no spawn; surrender scores nothing and never slides; Luo's phases,
  the minimum decision cycle, disarm to evidence, Combo Breaker once, carried record with no refill, custody
  step by step solo and co-op; determinism and snapshot round trip.
- `packages/sim/test/m34c-scenes.test.ts`: every room solo and co-op at Medium and Ultimate, deterministic.
- `packages/platform/test/m34c.test.ts`: every kit draws from its own sheets in every state and action phase;
  every moving state plays a cycle (T1); Fang, Deng Hao and the staff; heights across sheets (B5).
- `apps/game/e2e/m34c.spec.ts`: every room starts and draws.
- Strings: roles, Luo's phases, moves and lines, the admission, Fang's and Deng Hao's lines, room names.
- Every golden replay keeps its hash.

## Tasks

- [x] Data: six roles, Luo Jian, two bikes, the baton prop; registry order.
- [x] Engine: `target: { case | obstruction | vehicle }` channels with authority; Luo's custody with Deng Hao.
- [x] Lab rooms, all five difficulties.
- [x] Art import, sprite and custody mappings, Phase A scale check.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m34c`, version 0.34.2, README, lessons, `Guo_tests.md` M34c.

## As built (2026-12-21)

- Kit ids follow the Pictures folders: `luojian` (not `luo-jian`); Deng Hao is the kit `mr-denghao`.
- The six trial rooms run at every difficulty, so each role can be tried on Medium; the difficulty gates hold in
  *Road Gang* and on the route (M34d).
- Mounted heroes exist only in the pursuit corridors, so *Harrier Lanes* and *Road Closure Run* are played on
  foot in the Lab; the ride against Luo Jian with hero bikes comes with the M34d route.
- *The Roadmaster Stopped* is two rooms; the Lab panel's button plays them back to back with his carried record.
- Luo's baton lies on the ground as a plain folding baton (the Stage 4 picture) and cannot be picked up; the
  evidence board of `PROP-MR-BARRIERS` is left for the route.
