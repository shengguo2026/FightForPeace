# M37c · *The Vanishing Survey* salvage ring, machinery and Ivo Serrin in the Combat Lab (0.37.2)

Roadmap row M37c (Vanishing Survey spec §34.10).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-the-vanishing-survey-specification.md` (1.1: §11, §13,
  §15, §17, §18, §20, §34.4, §34.5).
- **Builder review:** `docs/review/28-vanishing-survey-builder-review.md` (checks 6 to 9 and 11).
- **Media:** Pictures `main`: Ivo's Batch B3 (#104–#119), the ring roles of B3 to B5 (#125–#160), the Cuiling people
  (#161–#164), the machines of B6 (#165–#175) and the effects.
- **Versions:** rules `m37c`, version 0.37.2. Every golden replay keeps its hash.

## Decisions (builder calls, recorded here)

1. **The six roles (§15).** Kits `decoycarrier` (from M37b), `salvbrawler`, `hookrunner`, `eqguard`, `caserigger`,
   `forger`, each with its idle, walk, flee, attack, hit and surrender sheets. The Salvage Brawler has no objective
   authority. The Hook Runner's warned pull and its drag across a tagged obstacle (`hook-drag`, one downgrade) never
   act off screen, through walls or on people. The Equipment Guard's finite Guard (the case-lid panel) breaks to a
   flank, a throw, an Exact Block, an impact or co-op pressure.
2. **The specialists (§15.2).** Extreme adds the Case Rigger: one visible, local, interruptible harness channel that
   opens one faster exit. Ultimate keeps the Rigger and adds the Manifest Forger: one sleeve on an eligible Unknown
   decoy (`sleeve`), removed by a hit during its channel or by a hero's hold (`unsleeve`). They never channel on one
   case and their opportunities are sequential with a neutral gap; they replace ordinary slots.
3. **Formations and caps (§15.3, §20).** The five formations as composition presets (False Escort, Hooked Route,
   Decoy Split, Rigged Transfer, Counterfeit Screen); active caps solo 3/4/5/5/6 and co-op 5/6/7/7/8 by difficulty on
   `crewVerdict`; one objective pressure event solo, two staggered on different targets in co-op.
4. **Machinery (§13, check 9).** The cable car on an M24 E2 mover with the five states of §13 (Parked, Loading,
   Departure Warning, Moving, Destination Lock); only an enemy loading channel and the host's commit move a case
   with it; boarding on marked platforms with the front panel (§34.6). The jib crane moves among previewed
   positions through a tagged control; suspended ring cargo warns with a ground silhouette, a sound, a caption and
   an icon and affects only eligible enemies. Shutters redirect and never trap; counterweights are capped platforms
   with catches. The lift is a fixed station until Ivo's attempt.
5. **The market (§11, §17).** Three groups of two people on the M25 protected-unit rule; Pan Yue guides them once
   their zone is safe; a marked intimidation or route block writes the group's one Disruption. The three property
   ledgers from M24 E3 `property` clusters with the §17 exemptions; ring-owned salvage (the magenta ring) is a legal
   combat object.
6. **Ordinary custody (§34.5).** Each role surrenders at Resolve 0 and sits in group custody; they leave on their
   flee run or with the Council officer.
7. **Ivo Serrin (§18, check 11).** Kit `ivo`, boss `ivo-serrin`.
   - *Reinforced Inventory*: the Tablet case as a separate finite Case Guard (Brandt's gear pattern); its condition is
     immune; the phase ends on the Guard break plus the Resolve line, and the case goes to its cradle.
   - *Appraiser's Counter*: the Pry Bar, close counters, one warned disarm that knocks the hero's tool to the floor
     (`safeDisarm`); he picks up only a Pry Bar (§34.4).
   - *The Last Cable*: three warned steps (gate, platform, cage), each `escape` (Escape Pressure +1); an interruption
     before the cage is a short Stagger; the third step triggers the safety brake and returns him to the arena.
   - *Final Appraisal*: no reset, the Pry Bar or unarmed by ownership.
   - Custody: the M33 pipeline with Deng Hao's assessment, the Tablet's verification and tag, the officer's handoff.
8. **Combat Lab rooms** (appended): one per role, the specialists, each formation, the cable car, the crane, the
   market evacuation, the property clusters, Ivo's three phases, the lift stopped before the cage and reached, his
   custody solo and co-op.

## Tests

- `packages/sim/test/m37c.test.ts`: each role's authority; the specialists' rules; the caps; the machinery never
  touches a person, a case or a sole route; the evacuation and the ledgers; Ivo's phases, disarm, Escape Pressure,
  brake and custody; determinism per Lab room.
- `tests/media/m37c.test.ts`: every role, Ivo and NPC sheet at its idle's scale.

## Tasks

- [x] Five roles beside the Decoy Carrier; surrender and group custody.
- [x] Case Rigger and Manifest Forger; formations and caps.
- [x] Cable car, crane, shutters, lift (counterweights: see As built 20).
- [x] Market groups, Pan Yue, Property Care.
- [x] Ivo's three phases, *Final Appraisal*, custody.
- [x] Art and scale check; Lab rooms; tests; rules `m37c`, version 0.37.2, `Guo_tests.md` M37c.

### As built (2026-12-24)

9. **Ring jobs are records, not states.** `world.m37.ring` holds each ring actor's job (drag, shutter, harness,
   sleeve, intimidate): it walks to its spot, then runs one warned channel (`ring.frames` in
   `vanishingsurvey.yaml`); a hit, a grab or a stagger stops it (*Stopped*) and the actor rests. Jobs are offered
   through the M37b event budget (one solo, two staggered in co-op, never on the same target), so the Brawler (no
   `vs` roles) never gets one. `packages/sim/src/shared/m37c.ts`.
10. **Profiles list their roles** as `vs: [...]` (the field `ring` was already the numeric ring); the formations'
    specialist swaps (Extreme: a Brawler becomes a Rigger; Ultimate: also a Forger) are applied by the generator,
    so a formation wave is `enemies: []` beside `formation: {id, x}`.
11. **Caps** go through the director's verdict (`vsVerdict`): over the active cap the spawn waits as a reserve;
    melee still respects the per-hero limit.
12. **Shutters** are M24 surfaces (`0x3700 + i`) that close only when no body stands in them; a hero reopens one
    from its lever or beside it (`Operate`, HoldKind 19, the lever's 60 frames).
13. **The cable car** stays Parked at its destination after its one commit; once loading finishes the departure
    is committed, so the heroes counter by interrupting the loading channel. Heroes on the platform ride it.
14. **The crane** uses the lever hold for its control; a dropped load is an M24 hazard strike on standing non-boss
    hostiles only (heroes, people and cases are never hit).
15. **The market** evacuates only once the room's fight has begun (wave 0) and the group's zone holds no standing
    hostile; people walk their route at 2 px a frame; a Disruption stops them for 120 frames. Pan Yue is a story
    actor without a body; after the handoff she collects the handed cases.
16. **Property** is the M24 shared incidents mapped to the room's clusters, written once per cluster to its ledger.
17. **Unsleeve** is HoldKind 18 (48 frames); the sleeved decoy shows its false sleeve until then.
18. **Ivo's phases.** *The Last Cable* starts at Health 30 % (not a Resolve line), and keeps the Pry Bar (`keep`,
    so the phase start does not disarm him); once the lift is resolved (an interruption or the brake) the boss goes
    straight to *Final Appraisal*. Phase 1 needs the Tablet case's Guard broken (`require: gear`); the case then
    goes to its cradle. Phase 3 needs the lift resolved (`require: lift`).
19. **Records.** `encodeM37` appends the M37c fields, so the M37b Lab rooms' hashes change; the golden replays have
    no survey and keep their hashes.
20. **Counterweights** are not authored in these rooms: the Lab's lift and cable car platforms are the capped
    platforms, and no M37c room needs a counterweight catch. M37d places them on the mission route if the stage
    art asks for one.
21. **Art.** `tools/art/import_vanishingsurvey.py --m37c` imports 63 sheets at their idle's scale (Ivo's approved
    `_v2` walks), Pan Yue and the six market people, the cable car's states, the crane, the lift, four props and the
    VFX sheet (384 px cells); line-up `docs/art/m37c-lineup.png`.
22. **Guo's findings (2026-12-24).** The Hook Runner's drag is two steps: the warned hook (the case stays), then a
    pull (`RingJob` phase 2) in which he walks backwards and the case slides 2 px a frame to the far side; a hit stops it
    where it is and only the arrival writes `hook-drag`. The Case Rigger's hauled case slides on the floor 170 px
    behind him (`HAUL_ROPE`) and stays there when he is stopped. *Reinforced Inventory* ends as soon as the case's Guard
    breaks, whatever his Health. The ring's and Ivo's strike cells show from mid-startup to mid-recovery. The Equipment
    Guard without her panel uses her FLEE (mallet) and GUARD 5 (forearms) cells. Market people and Pan Yue face their
    walk. Ivo's HIT 5 is drawn smaller than his other cells, so his kneel uses HIT 4.
