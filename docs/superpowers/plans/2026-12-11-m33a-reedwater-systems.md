# M33a · *No Escape at Reedwater* systems in the Combat Lab (0.33.0)

Roadmap row M33a (Reedwater spec §34.7, RW-17 as changed on 2026-12-11: M33 is built as M33a systems,
M33b mission and M33c Lin everywhere, title loop and music). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-no-escape-at-reedwater-specification.md` (1.1, with the
§34 production decisions of review 17). Builder review: `docs/review/19-reedwater-builder-review.md` (its
M33a conditions are listed under *Review 19 conditions*). Media: every Reedwater picture is approved on
Pictures `main` (`FightForPeace/APPROVED_VARIANTS.md`, *No Escape at Reedwater*, "Use" column). Rules
version `m33a`, version 0.33.0. Every golden replay keeps its hash (everything new is appended or encoded
only when present; lessons G1, P2, V1).

M33a is Phase A of the milestone (lesson W2): it builds every Reedwater system as data on the existing
engine, imports the art of everyone who fights or moves in the mission, and proves both in the Combat Lab.
Lin Lan is playable here, with her full kit and her two Reedwater tools. The route, branches, checkpoints,
grade, results, stills, Hub and Museum are M33b; Lin's other weapons and mounts, her unlock in other modes,
the title loop, music and acceptance are M33c.

## Why this cut

The starting proposal was M33a Lin only, M33b mission with every enemy, M33c Lin's other sheets with media.
Lesson W2 (Guo's own rule after the Stage 5 scale problems) puts **all** new characters and their first art
import into Phase A, so the scale check runs before any of them reaches a playtest; and M32a showed that the
custody, boss and channel systems are far easier to prove in Lab rooms than inside a 30-minute mission. So
the enemies, Cassian, the Ledger and the zones move into M33a, beside Lin. M33b is then only the route and
its records; M33c keeps Lin's other sheets, the loop and the music, as proposed.

## Decisions (builder calls, recorded here)

1. **Lin Lan, fixed in the roster.** `packages/data/heroes/lin-lan.yaml` (*Lin Lan — Reed Warden*), with the
   Stage 5 hero contract: seven standing, three aerial, three ground, one dash and one low normal (spec §34.1,
   review 17 §3 names), throws and back throw, Guard, Exact Block, Counter, Combo Breaker, weapon actions,
   three Specials (`U` *Whirlpool Guard*, `Forward + U` *Crossing Wake*, `Backward + U` *Reed Warden's Lock*)
   and the Ultimate (`H` *Still Water, Open Passage*). Appended to `ROSTER_ORDER` after `liang-zhen.yaml`
   (lessons G1, K1). Candidates: Health 1000, damage about 0.85 × Mountain's, Resolve and guard damage about
   1.2 ×. *Whirlpool Guard* is a parry without armour; *Crossing Wake* carries the target along her lane and is
   punishable on whiff; *Reed Warden's Lock* catches an eligible strike into a takedown (M32a *Measured
   Reversal* precedent) with a visible failed-catch recovery. No flips, no water effects.
2. **Guest access (review 19 check 2).** A second value `access: guest` with `guest: reedwater`; `pickable()`
   is false for it. `heroOffered(hero, mode, profile)` replaces direct `pickable()` calls in the pickers and
   answers the four §6.2 states from the profile fact `heroes.lin-lan.unlocked` and the package install state.
   In M33a the fact is never written, so Lin is offered in the Combat Lab only (the systems test bench offers
   every hero). Story Mode and Chapter Challenge always reject a guest hero.
3. **Team attacks.** Lin with any partner uses the existing generic finisher rows, drawn from
   `HERO-LIN-TEAM-ATTACK`; no new pair row.
4. **Two tools (review 19 reading a).** `packages/data/weapons/mooring-hook.yaml` (long spacing, pull and
   sweep, controlled Resolve; `pulls: [light-barrier, line, cargo]`) and `restraint-baton.yaml` (short reach,
   quick recovery, interruption, guard and Resolve emphasis, lower Health damage than the Quarry Hammer). Each
   has its own standing, aerial and ground routes (§15.2, §15.3). A new presentation-only field
   `art: { mountain: quarry-hookstaff, river: ..., wind: ..., fire: ... }` (and `road-baton` for the baton)
   draws the four heroes with their existing `HOOKSTAFF`/`BATON` sheets and walks in both outfits; action
   phase lengths are fitted to those sheets' cells. Lin draws her own `HERO-LIN-HOOKSTAFF`, `-BATON` and walks.
   A new weapon field `never: [civilian, custody, boss, mount, ferry, protected]` stops a hit or pull before
   damage and plays the §15.2 fallback reaction. Neither tool exists outside the case or in a loadout.
5. **Restraint and custody (review 19 check 4).** A new engine module `packages/sim/src/combat/custody.ts`.
   An enemy kit with `custody: key` enters `ResolveBroken` where M19 capture would end the fight; it then sits
   in `ControlledIncapacitation` with a `protected` flag (no targeting, damage, throws, environment, falls or
   cleanup). A hero next to it presses Grab (or holds it, or toggles it, per accessibility setting) to play
   their `RESTRAIN` sheet: a held weapon is set at a safe anchor beside them first and becomes a normal pickup
   again after `HandedOff`. During `RestraintProtected` every hostile channel holds (M32a protected
   transition). `Assessment` and `DocumentedCustody` are the Council officer and medic (story actors) walking
   in on their walks; `HandedOff` walks the target out on its custody walk with the officer. Candidates:
   restraint 90 frames, assessment 120, documentation 90. In co-op one hero restrains while the other
   defends; either completes alone. Health 0 alone never completes custody (it holds the target at
   `ResolveBroken`). If the target's position becomes invalid it snaps to the arena's `custodyAnchor`.
6. **Ordinary hostiles (RW-19).** A band role at Resolve 0 plays surrender (kneel, hands open), then group
   custody (seated, strapped) and leaves on its flee run or led by the officer: no Grab interaction, no score,
   no re-entry. *Changed 2026-12-13 (Guo, lesson AA4): they stay seated and strapped where they sat until
   the room ends, because the band roles have no restrained walk.*
7. **Six band roles** (`packages/data/enemies/`), Reedwater-only IDs that match their Pictures folders
   (lesson T4):

   | Role | Id | Built from | Difficulty |
   | --- | --- | --- | --- |
   | Toll Enforcer | `tollenforcer` | M19 escort (crate-lid shield, baton, guard and shove) plus one warned intimidation channel against a zone | Easy+ |
   | Signal Runner | `signalrunner` | fast evasive M25 channel against the relay only, visible target line; loses it once the relay is resolved | Easy+ |
   | Cargo Controller | `cargoctl` | heavy hook and rope, channel against the winch or a declared barrier only | Medium+ |
   | Bike Interceptor | `bikeint` | M24 E6 rider on `rw-interceptor-bike` in warned lanes, own Stability, safe dismount into close combat | Medium+ |
   | Ferry Feinter | `ferryfeint` | M24 E8 delayed counter bait, warning distinct from attacks | Extreme+ |
   | Lockdown Captain | `lockcpt` | M19 `commands`: one two-lane formation and one destructible barrier; never with deck Cassian | Ultimate |

   Only the listed roles run channels; at most one at a time solo and two staggered in co-op, against
   different targets (§10.3). Every role has a walk and a flee run for every way it leaves the screen (T1).
8. **Three lieutenants** (`relaylt` Ivo Strand, `winchlt` Hu Dagang, `bikecpt` Nadia Sorel), each
   `custody: key`. The relay and winch lieutenants may commit their asset (decision 10); at low Resolve each
   makes one warned escape run toward the asset, interruptible and never leaving the arena (no permanent
   escape, §30.3). Nadia rides `rw-captain-bike` in lanes, dismounts safely at Stability 0 and fights on foot;
   she cannot resolve Cassian's bike (§9.2).
9. **Cassian Rook** (`packages/data/enemies/cassian.yaml`, boss, `custody: key`). Candidates: Health 2600.
   - *Mounted Toll Run*: `require: ride` on `rw-cassian-bike` (own Stability), one lane at a time, warned
     braking sweeps and baton passes. Stability 0 first: the motorbike asset becomes Disabled and he dismounts
     safely into a punish window. Reaching the barrier marker first: Used, a barrier stop and one counterable
     deck entry. Never a crash, a river fall or a vehicle a hero can take.
   - *Deck Counter-Control*: on foot with the toll baton, guard pressure, body counters, low sweeps, clinches
     and trips (partner rescue on eligible grabs), short throws. A disarm puts the baton at a safe anchor as an
     evidence prop (`loose: evidence`, M32a), never into the water.
   - *The Last Tollgate*: below the Resolve threshold, braced defence by the portable barrier and exactly one
     emergency-gate attempt (a `deviceBelow` device with anticipation, commit, interrupt and success states;
     an interrupt staggers him; success narrows one lane and adds one destructible cover object). No
     reinforcement after the deck fight starts.
   - Resources are continuous; the carried-boss record (M32a) holds his exact state across rooms and, in
     M33b, across CP4. Capture only through decision 5.
10. **The Escape-Network Ledger (review 19 check 7).** Three assets, `relay`, `winch`, `motorbike`, each
    `Active → Disabled` or `Active → Used → ConsequencePending → ConsequenceConsumed`. The relay and winch are
    M25 hostile channels with `target: { asset }` and an `authority:` list (relay: `signalrunner`, `relaylt`;
    winch: `cargoctl`, `winchlt`). Interrupting the commit or taking the lieutenant into custody first
    disables it. Used reserves its consequence once: the relay adds one Enforcer group (two on Easy/Medium,
    three from Hard) at the next eligible encounter; the winch gives one advantageous loading-platform position
    and one destructible cover; the motorbike is decision 9. State rides in spare bits of existing run fields
    (lesson P2), written only when a Reedwater asset exists.
11. **Civilian zones (review 19 reading b).** A beat may declare `zones:` (id, two story actors, route,
    boundary, timeout). `Occupied → Evacuating → Cleared`, one `disrupted` bit. A Toll Enforcer's or Lockdown
    Captain's intimidation is a channel with `target: { zone }`; completing it sets `disrupted` once and the
    zone still clears. Civilians have no Health, collision, grab or follow state; the timeout snaps them to
    the boundary without a disruption. `Cleared` is terminal.
12. **Protected scenery (review 19 check 5).** A scenery tag `protect: protected | expendable | objective |
    required`; incidents keep the M32a sources (`hero`, `enemy`, `canon`), with physics and technical
    corrections recorded as `canon`. Only `hero` incidents on `protected` objects count. Each class shows an
    icon and a focus label (§12, §26.3).
13. **Environment pieces in the Lab.** Crane-yard suspended cargo (M24 E2 mover on a seeded schedule with a
    ground silhouette, redirectable by the Mooring Hook against eligible hostiles only), loading-platform bike
    lanes and retractable barriers, and deck rails, bollards and catch nets as M24 wall conversions with capped
    safe returns. The crane mover and the winch asset have separate ids.
14. **Provisions.** `fish-rice-bowl` (Health), `citrus-barley-tea` (Defense), `peanut-sesame-crisp` (Attack
    Bar), `reedwater-lunchbox` (moderate all three): walked over when they help, left otherwise (lesson T3).
    The recovered permits, bags and mooring lines are Grab-only evidence props.
15. **Motorbikes.** `rw-cassian-bike`, `rw-interceptor-bike`, `rw-captain-bike` in the E10 mount catalogue,
    enemy-only, `atZero: dismount`; riderless bikes are scenery and never move. `STEADYRIDE` reports Not
    Applicable (§26.4).
16. **Registry order (lessons G1, K1, V3).** Weapons, enemy kits, mounts and arenas are appended: the frozen
    lists in `packages/data/src/generate.ts` (`FROZEN_WEAPONS`, `FROZEN_ENEMIES`) gain every file added since
    they were last extended, so `mooring-hook.yaml`, `cassian.yaml` and the rest (which sort before older
    names) load after them. Arenas: the loader in `generate.ts` today loads `lab-m32.yaml`, then every newer
    stage file by name (`stage5.yaml`). M33a freezes that with `STAGES_AFTER_M32 = ['stage5.yaml']` and loads
    `lab-m33.yaml` right after it; stage files added later (`reedwater.yaml` in M33b, which sorts before
    `stage5.yaml`) load after the M33 rooms. Every test that lists the arenas after a Lab file learns
    `lab-m33.yaml`.
17. **Art.** `tools/art/import_reedwater.py` imports the approved gameplay sheets (the "Use" files, including
    `HERO-LIN-WALK_v3`, `HERO-LIN-RUN_v2`, `HERO-LIN-HOOKSTAFF-WALK_v2`, `ENM-TOLLENF-IDLE_v2`,
    `ENM-SIGRUN-IDLE_v2`, `ENM-SIGRUN-WALK_v2`, `ENM-WINCHLT-CUSTODY-WALK_v2`, `PROP-RW-TOOLS_v2`): Batch A3
    (13), B2 Lin's kit (40), B3 the four heroes' restraint sheets in both outfits (8), B4 Cassian (14), B5 the
    lieutenants (20), B6 the band (31), B7 civilians, witnesses and Council team (13), B8 props, bikes and
    effects (13): 152 pictures. Every moving state maps to a cycle and the T1 test walks every new kit through
    it. Environments, story stills, UI (Batches A4, B1, B9, B10) are M33b; Lin's B11 sheets are M33c.
18. **Sounds.** The Reedwater palette as coded recipes in `packages/platform/src/media/reedwatersfx.ts`
    (lesson J1): relay signal, winch, crane and cargo, motorbikes (no crash sounds), barriers, restraint strap
    and check, ferry bell and horn, ropes, water lap, custody, intimidation, Lin's palm and lock. Relay,
    winch, bike, civilian, custody and gate warnings stay distinct from each other and from music transients
    (§23). A Lab sound group *Reedwater* for Guo to listen to.

## Phase A scale check (lesson W2)

1. **New keys.** `hero.lin-lan.`; `hero.mountain.restrain`, `hero.river.restrain`, `hero.wind.restrain`,
   `hero.fire.restrain` and their `.s3.` outfits; `enemy.cassian.`, `enemy.tollenforcer.`,
   `enemy.signalrunner.`, `enemy.cargoctl.`, `enemy.bikeint.`, `enemy.ferryfeint.`, `enemy.lockcpt.`,
   `enemy.relaylt.`, `enemy.winchlt.`, `enemy.bikecpt.`; `npc.rw-` (six civilians, two witnesses, officer,
   medic, steward); pickups `mooring-hook`, `restraint-baton`, the four provisions, `rw-permits`,
   `rw-bag`, `rw-mooring-line`; vehicles `rw-cassian-bike`, `rw-interceptor-bike`, `rw-captain-bike`.
2. **Reference cells.** Lin: `HERO-LIN-IDLE` cell 0 (standing), target 0.97 × Mountain's idle (473–483 px
   measured at review). Cassian: idle cell 0, target 1.05 (older, heavier, the spec's look). Hu Dagang: 1.0
   (drawn the same height as the others, accepted at review). Grandpa Yu and He Ping 0.92; the toddler is
   carried and never stands alone. Every other adult 1.0. Each target is noted in the importer comment.
3. to 7. As W2: `fit_head_scale.py` over every prefix, a strip per new sheet at draw scale (attack, move,
   hit, hurt, knockdown, restraint, both tools and their walks), one cast line-up beside Mountain, a
   `PROP_SCALE` entry for every pickup (the baton about 40 % of a figure, as fixed on `PROP-RW-MARKS`), every
   confirmed scale in `tools/art/size_fixes.py` with its comment.
8. In the Lab: one screenshot per new character beside Mountain in idle, walk, attack and hit (and Lin with
   both tools), one with every new prop on the floor next to a hero. The same as a numbered step in
   `Guo_tests.md` M33a.

The pull request carries the W2 result table.

## Lab rooms (`packages/data/encounters/lab-m33.yaml`)

All run at the five difficulties (Lab menu: *Arena*), with Lin or any hero, solo and co-op.

| Room | What it proves |
|---|---|
| M33 Lab: Reed Warden | Lin against the dummies: every normal, Special, Ultimate, throw, counter and team attack |
| M33 Lab: Custody Arsenal | both tools on racks; the hook pull on tagged lines, barriers and cargo; the deny list on a civilian, a custody target and a protected object |
| M33 Lab: Restraint | a key dummy at Resolve 0: restraint with and without a held tool, assessment, documentation, handoff; co-op restrain and defend |
| M33 Trial: Toll Enforcer, Signal Runner, Cargo Controller, Bike Interceptor, Ferry Feinter, Lockdown Captain | each role and its variant at its gate; surrender and group custody |
| M33 Lab: The Relay / The Winch | the asset channel, authority, interrupt (Disabled), commit (Used) and the reserved consequence in a second room |
| M33 Lab: Market Zone | a zone evacuating under intimidation; disrupted once; timeout snap |
| M33 Lab: Ivo Strand / Hu Dagang / Nadia Sorel | each lieutenant, the escape run, custody |
| M33 Lab: Crane Yard and Loading Lanes | the cargo mover and the Hook redirect; bike lanes and barriers |
| M33 Lab: Cassian, Mounted Toll Run / Deck Counter-Control / The Last Tollgate | each phase on its own; Disabled and Used outcomes; the gate interrupted and succeeding |
| M33 Lab: The Tollmaster Stopped | the full fight across two rooms with the carried record, then custody |
| M33 Lab: Toll Band | every role the difficulty allows |

## Review 19 conditions met here

- Check 2: roster order, `access: guest`, `heroOffered`; a test lists every hero picker.
- Check 3: `art:` is presentation only; the `never:` deny list; `TRUSTYTOOLS` on carried durability only.
- Check 4: the custody module; no removal except `HandedOff`; Health 0 never completes custody; the
  protected interval holds every channel; ordinary hostiles never enter it.
- Check 5: zones, `target: { zone }`, the protect tag; no state change without a visible cause (lesson H3).
- Check 7: authority, reservation and the three consequences, each asset in each state.

## Tests

- `packages/sim/test/m33.test.ts`: roster order and guest access in every picker; every Lin action exists
  with its frame data in bounds (no infinite); the two tools' routes, the `never:` list and fallback; the
  custody pipeline step by step, solo and co-op, tool set aside and returned, snap to the anchor, no damage
  in the protected interval, no completion from Health 0; surrender and group custody score nothing; each
  role's signature (intimidation, relay and winch channels with authority, rider dismount, feint, formation
  and barrier); the Ledger transitions (only the legal ones), reservation consumed once; zones and
  disruption once, timeout without disruption; protect classes and incident sources; Cassian's phases,
  Disabled and Used, the gate (interrupt and success), carry with no refill, evidence baton; determinism and
  snapshot round trip.
- `packages/sim/test/m33-scenes.test.ts`: every room solo and co-op at Medium and Ultimate (Lin and a
  founder), deterministic.
- `packages/platform/test/m33.test.ts`: every Reedwater kit draws from its own sheets in every state and
  action phase; every moving state plays a cycle (T1); heroes keep their height across sheets (B5); the four
  heroes draw both tools with their hookstaff and baton sheets in both outfits; prop, bike and people
  pictures; every Reedwater sound id exists as a recipe.
- `apps/game/e2e/m33.spec.ts`: every room starts and draws.
- Strings: `apps/game/src/text/strings.m33.ts` (EN, ZH-CN, DE): Lin, her moves, tools, roles, lieutenants,
  Cassian's phases, Ledger, zone, custody and scenery states, provisions, rooms (review 17 §3, §4).
- Every golden replay keeps its hash.

## Left for M33b and M33c

- M33b: the five links and their beats, compositions and population, both branches, checkpoints and the
  snapshot, the grade and results, achievements, rewards and the unlock fact; environments, stills, Hub,
  Museum, Guide card, Highlights, cheats.
- M33c: Lin's other weapons and mounts and her unlock in other modes, RW-F01, music, acceptance.

## Tasks

- [x] Plan (this file), spec 1.1 §34, review 19, roadmap split.
- [x] Lin: hero file, roster order, guest access and `heroOffered`, team attack rows.
- [x] Engine: custody module and restraint interaction; Ledger assets with authority and reservation;
      zones and `target: { zone }`; protect tag; weapon `art:` and `never:`.
- [x] Data: two tools, four provisions, evidence props, six roles, three lieutenants, Cassian, three bikes,
      crane cargo, lanes, barriers, rails.
- [x] Lab rooms (`lab-m33.yaml`), all five difficulties.
- [x] Art import (`tools/art/import_reedwater.py`), sprite and custody mappings, Phase A scale check.
- [x] Reedwater sounds (`reedwatersfx.ts`) and the Lab sound group.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m33a`, version 0.33.0, README, lessons, `Guo_tests.md` M33a.
