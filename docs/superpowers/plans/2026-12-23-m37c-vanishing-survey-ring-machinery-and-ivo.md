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

- [ ] Five roles beside the Decoy Carrier; surrender and group custody.
- [ ] Case Rigger and Manifest Forger; formations and caps.
- [ ] Cable car, crane, shutters, counterweights, lift.
- [ ] Market groups, Pan Yue, Property Care.
- [ ] Ivo's three phases, *Final Appraisal*, custody.
- [ ] Art and scale check; Lab rooms; tests; rules `m37c`, version 0.37.2, `Guo_tests.md` M37c.
