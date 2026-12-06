# M32a · Stage 5 systems in the Combat Lab (0.32.0)

Roadmap row M32a (review 14, item S5-16: M32 is built as M32a systems, M32b journey and M32c
Chronicle, Remix and media). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-5-specification.md` (1.1, with the
§24 production decisions of 2026-11-30). Builder review: `docs/review/17-stage5-builder-review.md`
(spec §23, done at the start of M32; its M32a conditions are listed under *Review 17
conditions*). Media: every Stage 5 picture is approved on Pictures `main`
(`FightForPeace/APPROVED_VARIANTS.md`, Stage 5, "Use" column). Rules version `m32`, version
0.32.0. Every golden replay keeps its hash (everything new is appended or encoded only when
present; lessons G1, P2).

M32a builds every Stage 5 system as data on the existing engine and proves it in the Combat
Lab: the two historical heroes, horses and the supply wagon, the four weapons, the six raider
roles, Rovan Kest's three phases, the handoff and Field Protector Support, and the Stage 5
infrastructure. The five acts, ledgers on the route, branches, checkpoints, grade and results
are M32b; Chronicle, Remix, stills, music, Guide, Museum and acceptance are M32c.

## Decisions (builder calls, recorded here)

1. **Two heroes, a fixed place in the roster.** `packages/data/heroes/young-sheng-guo.yaml`
   (*Sheng Guo — Civic Apprentice*, *Measured Hand*) and `liang-zhen.yaml` (*Liang Zhen —
   Field Protector*, *Stone-and-Current Method*), each with the §8.1 contract: seven standing,
   three aerial, three ground, one dash and one low normal (§8.2, §8.3 names), throws and back
   throw, Guard, Exact Block, Counter, Combo Breaker, weapon actions, three Specials (`U`,
   `Forward + U`, `Backward + U`) and the Ultimate (`H`). Both files are appended to
   `ROSTER_ORDER` in `generate.ts` (after the four founders, Sheng then Liang), so a later
   hero file can never shift their index (lessons G1, K1). Both carry the tag `historical`.
2. **Historical access.** A new hero field `access: historical` keeps both heroes out of
   every hero picker except a stage `roster:` (Stage 5), the Stage 5 Remix (M32c) and, after
   the first Stage 5 clear, Academy Free Practice (S5-2). Without the field nothing changes
   for the founders.
3. **Identities through data, not new mechanics.** Sheng: lower damage, interruption,
   redirection, the `Backward + U` *Measured Reversal* counter with a legal disarm
   (M19 disarm), *Quiet Restraint* as a safe ground restraint, no armor anywhere. Liang:
   higher guard and Resolve pressure, leverage conversions (*Returning Anchor*, M16
   `convert` with a `large` alternative), *Channel-Break Advance* as a punishable lane carry.
   Their team attack is a finisher row for `[young-sheng-guo, liang-zhen]` named
   *Two Defenders* (双卫并肩, *Zwei Verteidiger*; candidate name after story shot T01); any
   other pair (Remix) uses the existing generic rows.
4. **Hand-over and cache on M24 E11, three changes.** The mapping keeps "by percentage, never
   upwards", now tested with unequal maxima (Liang's Health and Defense maxima may be higher
   than Sheng's; values are data). The cache holds Liang's held stage weapon at its exact
   durability, or nothing: food is never carried (lesson T3, review 17 reading b), so the
   provision cell stays empty and is kept only for data compatibility. A new
   `handOver(..., { protect: frames })` runs the protected transition: every fighter holds,
   hidden objective pressure pauses (M25 channels hold their progress) and the handoff
   announcement shows (hero, Health, Defense, Attack Bar, cache, controls; §18.3).
5. **Field Protector Support is stage data.** The M24 placeholders (heal, guard, delay,
   stagger) stay for the M24 Lab room only; a stage names its own set under `support:`.
   Stage 5's four: *Warn the Lane* (the next marked rider or mover lane shows its warning
   twice as long), *Brace the Gate* (a tagged `gate` breakable loses no state for an authored
   window), *Redirect the Debris* (the next rolling-debris mover is redirected as if struck in
   its warning) and *Hand Over a Provision* (the provision waiting at the support post is
   placed beside Sheng; review 17 reading b). Each is chosen by a direction plus Attack, or by
   cycling with Guard and confirming with a hold (no rapid repeat, §18.3); each is used once;
   none damages, none is mandatory. The supporter draws `HERO-LZ-SUPPORT`.
6. **Boss withdraw and resume (new, generic).** A boss phase may end in `withdraw` instead of
   a transition: at its threshold the boss turns (one WITHDRAW pose), walks off on his walk
   cycle (lesson T1) and leaves the arena; his Health, Defense, Resolve, Stability, phase and
   counters go into the run's carried-boss record. An arena with `boss: { resume: <id> }`
   starts him from that record; nothing refills (§11.4). Without a carried record (a Lab room
   started at phase 3) the room's own start values apply. Encoded only when present.
7. **Rovan Kest** (`packages/data/enemies/rovan.yaml`, boss, capture). Candidates: Health
   2800, surrender at 25 %.
   - *Mounted Road-Cutter* (100 %): on the dark-bay `rovan-horse` (M24 boss `mount`), hooked
     pole charges, angled passes and withdrawal feints (E8) in warned lanes; Stability is his
     horse's; the phase ends on the dismount (`require: dismount`) or at 70 %, a safe
     dismount in both cases (`ENM-ROVAN-DISMOUNT`), never a horse fall.
   - *Convoy Weapon Control* (70 %): on foot with the short saber and the shortened pole (M27
     armed melee phase), lane cuts, weapon clashes, throws of tagged scenery, warned commands
     to nearby raiders (M19 `commands`). At 55 % the boss completes the `broken-wagon` device:
     the Broken Wagon runs (decision 9). At 35 % he withdraws (decision 6).
   - *Road-Cutter's Last Stand* (35 %): compact strikes, elbows, trips, rough clinches (grabs
     with the universal escape and partner interrupt), escape attempts, Exact Block, Counter and
     one Defense-consuming Combo Breaker.
   - Capture only through the M19 path (Resolve surrender, a final blow in a Stagger window, or
     the forced capture at Health 0). On disarm his saber and pole become evidence props
     (`loose: evidence`, new on a boss weapon), never pickups. A mover that strikes him costs
     Resolve only (the Garran rule). No armor, rage, reinforcements or timer.
8. **Six raider roles** (`packages/data/enemies/`), stage-specific IDs that match their
   Pictures folders (lesson T4; `raider`, `rider`, `saboteur` and `captain` belong to older
   stages):

   | Role | Id | Built from | Difficulty |
   | --- | --- | --- | --- |
   | False Merchant | `merchant` | M24 E8 `entry: disguised` (straw hat and sack, `DISGUISE-WALK`), reveals at combat start, concealed cudgel, simple flank, never re-disguises | Easy+ |
   | Torch Saboteur | `torch` | M25 hostile channel against a tagged breakable (decision 10), visible tell and interrupt window, Exit Route; never targets people or evidence | Easy+ (protected by Wagon Guards from Hard) |
   | Wagon Guard | `guard` | M19 escort role (precedent `m24-shield-escort`): pole, short shield or heavy tool, slow turns, lane control, guards an ally's channel (`GUARD-PROTECT`) | Easy+ |
   | Mounted Raider | `raidrider` | M24 E6 rider on a `raider-horse`: bounded charges, Stability, safe dismount (`RAIDRIDER-DISMOUNT`), then on foot (`RAIDRIDER-FOOT`, `WALK`) | Medium+ (staggered from Hard) |
   | Route-Cutter Veteran | `veteran` | M24 E8 feints, angled denial, weapon changes (M19 pickup), pursuit control | Extreme+ |
   | Field Captain | `fieldcaptain` | M19 `commands`: a visible hand or whistle signal; any hit during it cancels the formation; no spawns | Ultimate |

   Only Saboteurs, Wagon Guards, Veterans and Captains run objective channels; at most one at
   a time solo and two staggered in co-op, against different targets (§10.2). Every role has
   a flee or walk cycle for every way it leaves the screen (lesson T1).
9. **Supply wagon and Broken Wagon.** The Reserve Wagon Passage is an M24 E4 platform
   (`scenery.platforms`) carrying the wagon, which is a breakable on the platform (Intact,
   Damaged, Critical, Broken never reached: the wagon cannot be destroyed, §12.2); heroes
   fight on its bed or alongside, never steer it. The carter (`NPC-S5-CARTER`) is scenery.
   The Broken Wagon is a one-shot M24 E2 mover (`cycles: 1`, warned, `trigger: broken-wagon`
   from M27) that never hits a person; its run starts the injury event in Stage 5 (decision
   4) and is a plain warned hazard in Remix (M32c).
10. **Channels against structures, fire and buckets (new, generic).** An M25 hostile channel
    may target a breakable (`target: { breakable: <id> }`): completing it costs one state.
    A breakable with `burn: { step }` that a torch channel completes catches fire
    (`VFX-S5-FIRE`) and loses one more state per `step` frames until a hero uses a **Fire
    Bucket** on it (a two-handed tool, `opens: [fire]`; scenery item, never a weapon to
    attack with) or it reaches Broken. Incidents gain a source (`hero`, `enemy`, `canon`);
    the M24 incident count stays hero-only, so every earlier grade keeps its numbers.
11. **Four weapons** (`packages/data/weapons/`, appended): *Village Gate Staff*
    (`village-staff`: balanced reach, rescue arcs, thrusts), *Carpenter's Work Axe*
    (`work-axe`: slower, guard damage and tagged wood; `opens: [timber]`; cannot hurt evidence,
    reserves or protected structures), *Raider Short Saber* (`raider-saber`: one hand, fast,
    controlled disarm, no bonus on a restrained target) and *Wagon Hook Pole* (`wagon-hook`:
    spacing, pulls loose cargo, `redirects: [debris]` once, separation; never pulls people,
    bosses, horses, evidence or fixed structures). Sheng and Liang have their own affinity
    actions (standing, aerial, low, ground, dash, pickup, throw, finisher) and sheets. The
    modern heroes (Remix only) borrow existing kits with a new field
    `as: { mountain: hiking-staff, ... }`: their actions and sheets come from the Hiking Staff,
    Wood Axe and Quarry Hookstaff, while durability and power stay the Stage 5 weapon's
    (S5-3). The saber gets new affinity actions for all four modern heroes (#275–#282 and
    walks #285–#292). Weapons come from racks, tools and drops only (§13.1).
12. **Provisions** (§13.3): Steamed Grain Bun (Health), Warm Tea (Defense), Sesame Cake (Attack
    Bar), Communal Stew (moderate all three). All are walked over when they would help and stay
    on the ground otherwise (lesson T3; the spec's "shared `J`, carry, handover" reads as the
    approved T3 rule). None reduces the Reserve Ledger.
13. **Horses.** Mounts `village-horse` (heroes) and `raider-horse` (Mounted Raiders) in the
    E10 catalogue, `atZero: dismount`, never killed, never a collision weapon; held weapons
    are stowed and restored exactly (M17). Each young hero gets the six mounted slots in
    `mounted.yaml` (§12.1 compact mapping: direction, `T`, `Z`, `G`, `U`, `H`), drawn from
    their seven horse sheets. `STEADYRIDE` touches player horses only. Lab corridor
    *Relay Test Ride* (lanes, carts, a gate, two checkpoints, raider riders), solo and co-op,
    with the on-foot fallback.
14. **Story actors (new, small).** A beat may place a story actor: a noncombatant (M24 E7)
    that walks an authored route (M25 waypoints) when its story trigger fires, with no Health,
    collision, items, ledger or checkpoint state beyond its route progress. Stage 5 uses it
    for Qiao Lan's run to the bell (`NPC-S5-QIAO-RUN_v2`, `NPC-S5-QIAO-WARNING`) and for the
    non-selected solo hero before the injury (§9.2). M32a proves it in the Lab; M32b places
    them.
15. **Registry order.** Weapons, enemy kits, arenas and corridors are appended
    (`FROZEN_WEAPONS`, `FROZEN_ENEMIES`, `FROZEN_LATE_STAGES` gain the Stage 4 files; then
    `lab-m32.yaml`). Heroes: decision 1.
16. **Art.** `tools/art/import_stage5.py` imports the approved gameplay sheets ("Use" files:
    the `_v2` walks and runs, `ENM-MERCHANT-IDLE_v2`, the reworked torch, field-captain and
    raid-rider kits): both heroes' 51 and 53 sheets, each fitted once from the idle to the
    hero's standing height (B1, B5); Rovan's sheets; the six raider kits fitted from their
    idles; the modern heroes' saber sheets and walks in both outfits; horses, wagon, carter,
    Qiao, Oren, Zhao and the four people groups (pose, walk and the clerks' states); the
    Stage 5 props, food, weapons and effects. Every moving state is mapped to a cycle and the
    T1 test walks every new kit through it.
17. **Sounds.** The Stage 5 palette as coded recipes in `packages/platform/src/media/stage5sfx.ts`
    (lesson J1): records and seals, concealed weapons, torch and fire, buckets, gate beams,
    hoofbeats and horse breath (no distress sounds), wagon wheels, timber and pulleys, near and
    distant bell layers, Rovan's moves, the handoff and the four support actions. Exact Block,
    Counter, Combo Breaker, charge, sabotage and support stay distinct. A Lab sound group
    *Stage 5* for Guo to listen to.

## Lab rooms (`packages/data/encounters/lab-m32.yaml`)

All run at the five difficulties (Lab menu: *Arena*), with Sheng, Liang or any hero.

| Room | What it proves |
|---|---|
| M32 Trial: False Merchant, Torch Saboteur, Wagon Guard, Mounted Raider, Route-Cutter Veteran, Field Captain | each role and its variant at its gate |
| M32 Lab: Two Defenders | Sheng and Liang against the dummies: every normal, Special, Ultimate, throw, counter and the team attack |
| M32 Lab: Historical Tool Set | the four weapons on racks, the axe on tagged timber, the hook pole redirect, the saber disarm |
| M32 Lab: Buckets against Torches | torch channels on tagged structures, fire, buckets, attribution (hero, enemy, canon) |
| M32 Lab: Reserve Wagon Passage | the platform, fighting on the bed and alongside, wagon damage states |
| M32 Lab: The Broken Wagon | the protected transition in solo Sheng (story actor), solo Liang (handoff and cache) and co-op (support) |
| M32 Lab: Field Protector Support | the four support actions, each once |
| M32 Lab: Rovan, Mounted Road-Cutter / Convoy Weapon Control / Last Stand | each phase on its own |
| M32 Lab: The Road-Cutter Stopped | the full fight across two rooms: withdraw at 35 %, resume, custody |
| M32 Lab: Old Village Raiders | every role the difficulty allows |

Pursuit menu: *Relay Test Ride*.

## Review 17 conditions met here

- Check 3: fixed roster order and `access: historical`; a test lists every hero picker.
- Check 4: channels against breakables, burn and bucket, sourced incidents; a test shows no
  structure state changes without a visible hostile action, a hero hit or a canon event (H3).
- Check 5: the four support actions as data; the mapping with unequal maxima; the cache holds
  the weapon only.
- Check 6: withdraw and resume with nothing refilled; weapons become evidence; capture only
  through M19.

## Tests

- `packages/sim/test/m32.test.ts`: roster order and historical access; every Sheng and Liang
  action exists with its frame data in bounds (no infinite, §22 A); conversions and the team
  attack; hand-over with unequal maxima (never up, combos clear, weapon into the cache, claimed
  once, empty cache gives nothing); the protected transition holds every channel; the four
  support actions (once each, no damage to Rovan); each raider role's signature (disguise,
  torch channel and interrupt, escort, rider dismount, feint, signal cancel); channels against
  breakables, fire and buckets, incident sources; the four weapons and the `as:` borrowing;
  horses (safe dismount, stow and restore, `STEADYRIDE` on player horses only); Rovan's phases,
  the Broken Wagon trigger, withdraw and resume with no refill, evidence weapons, both capture
  paths; determinism and snapshot round trip.
- `packages/sim/test/m32-scenes.test.ts`: every room solo and co-op at Medium and Ultimate
  (Sheng, Liang and a modern hero), and the ride, deterministic.
- `packages/platform/test/m32.test.ts`: every Stage 5 kit draws from its own sheets in every
  state and action phase; every moving state plays a cycle (T1); heroes keep their height
  across sheets (B5); the supporter and injury sheets; the saber in both outfits; item, horse,
  wagon, people and prop pictures; every Stage 5 sound id exists as a recipe.
- `apps/game/e2e/m32.spec.ts`: every room starts and draws; the ride starts.
- Strings: `apps/game/src/text/strings.m32.ts` (EN, ZH-CN, DE): heroes, moves, roles, phases,
  weapons, food, horses, support actions, rooms (§24.5 names); catalogue and localization QA.
- Every golden replay keeps its hash.

## Built as (notes from the build, 2026-12-06)

- **Phase 1 uses the pole.** Rovan's *Mounted Road-Cutter* is `require: ride`: the phase ends
  when his horse's Stability runs out (a safe dismount) or at 70 %, whichever comes first; he
  is armed with the boss-only `rovan-pole` from the start, and the saber (`rovan-saber`)
  comes with phase 2.
- **The wagon pin is gated below 55 %.** A boss phase may set `deviceBelow`: the device action
  (*Pull the Wagon Pin*, the `broken-wagon` device) is offered only once his Health is under
  that share, so the Broken Wagon runs once in the middle of phase 2.
- **Support is confirmed with Attack.** A direction plus Attack picks a support action
  (Up Warn the Lane, Forward Brace the Gate, Down Redirect the Debris, Back Hand Over a
  Provision); Guard cycles and Attack confirms; 45 frames between two actions.
- **The hand-over drops a provision.** Food is never cached (lesson T3): with `protect`, a
  provision in Liang's hands is set down on the ground at the hand-over; a weapon goes into
  the cache at its exact durability.
- **Resume through `WorldOptions.carried`.** The carried-boss record is a world option (and
  `world.m32.carried`); a wave enemy with `resume: true` starts from it. Without one (the Lab
  room *The Road-Cutter Stopped (II)* started on its own) the room's start values apply.
- **The modern heroes' saber** uses the Raider Short Saber's own actions on their own SABER
  and SABER-WALK sheets (both outfits); the staff, axe and hook pole borrow the Hiking Staff,
  Wood Axe and Quarry Hookstaff kits and sheets through `as`.
- **Golden replays** keep every hash: the replay scripts iterate the modern roster only
  (`PICKABLE_HEROES`), so adding the two heroes did not shift the pair seeds; only the rules
  tag moved to `m32`.

## Left for M32b and M32c

- M32b: the five acts and their beats, the relay ride and wagon passage on the route, the four
  ledgers and infrastructure on the route, Qiao's warning and the injury as story events, the
  transition snapshot, branches, checkpoints, grade, results, achievements, rewards.
- M32c: Chronicle and Remix (no injury, modern heroes with the Stage 5 weapons), stills and
  F01, music, environments, Guide, Museum, Store previews, Wi-Fi reassignment, acceptance.

## Tasks

- [x] Plan (this file), spec 1.1 §24, review 17, roadmap split.
- [x] Heroes: two hero files, roster order, historical access, mounted slots, team attack.
- [x] Engine: hand-over changes and the protected transition; support actions as stage data;
      boss withdraw and resume; boss weapon as evidence; channels against breakables, burn,
      bucket, incident sources; story actors.
- [x] Data: six raider roles, Rovan, four weapons with `as:`, provisions, fire bucket, horses,
      wagon platform, Broken Wagon mover, Relay Test Ride.
- [x] Lab rooms (`lab-m32.yaml`), all five difficulties.
- [x] Art import (`tools/art/import_stage5.py`), sprite, mounted and supporter mappings.
- [x] Stage 5 sounds (`stage5sfx.ts`) and the Lab sound group.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m32`, version 0.32.0, README, lessons, `Guo_tests.md` M32a.
