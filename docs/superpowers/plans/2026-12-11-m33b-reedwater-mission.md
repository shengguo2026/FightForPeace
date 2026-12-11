# M33b · *No Escape at Reedwater*: the mission (0.33.1)

Roadmap row M33b (Reedwater spec §34.7: M33 is built as M33a systems, M33b mission and M33c Lin
everywhere, title loop and music). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-no-escape-at-reedwater-specification.md` (1.1, §34
production decisions). Builder review: `docs/review/19-reedwater-builder-review.md` (its M33b conditions are
listed under *Review 19 conditions*). Systems from M33a (`2026-12-11-m33a-reedwater-systems.md`), the
arena-beat journey from M28, a Curated Mission on the stage engine from M30 (lesson P3), objectives and grade
from M25, carried boss and story actors from M32a, the reward table from M30. Rules version `m33b`, version
0.33.1. Every golden replay keeps its hash (lesson P2: new run facts ride in spare bits and are written only
for Reedwater).

M33b plays *No Escape at Reedwater* from its Hub case card, from the Market Toll Line to Cassian's handoff,
solo with any of the five heroes (Lin as guest) and in co-op, with both branches, four checkpoints, the grade,
results, achievements, rewards and the Lin unlock fact. The environments, story stills, briefing, coda, Hub
case page, Museum, Guide card and three languages are here too, so the first playtest of the mission looks and
reads as it will ship. Lin in other modes, her other weapon and mount sheets, the RW-F01 loop, the music and
acceptance are M33c. Until then the case page and briefing show the RW-F01 start still (#010) and the mission
plays the *Storm over Qinglan* cues.

## Decisions (builder calls, recorded here)

1. **The mission is a stage file, launched from its Hub card.** `packages/data/stages/reedwater.yaml` (stage
   id `reedwater`, content ID `curated.no-escape-at-reedwater`) on the M28 journey engine, with its arenas in
   `packages/data/encounters/reedwater.yaml`. `missions.yaml` marks the package `available` with
   `launch: { stage: reedwater }` and adds `lin-lan` to its pool. The stage declares
   `roster: [mountain, river, wind, fire]` and `guests: [lin-lan]`. Every place lesson P3 lists (Run Archive as
   a Curated run with the Side Story label, mission record, achievements, Museum, rewards, spoiler gates) is
   routed through `missionOfStage`. The Hub keeps the M26 gate: Stage 3 completed, Cheat-Assisted included.
2. **Load order (lessons G1, K1).** `reedwater.yaml` sorts before `stage5.yaml`. M33a froze `stage5.yaml` in
   `STAGES_AFTER_M32` and loads `lab-m33.yaml` after it, so Reedwater's encounters and stage load after every
   existing arena. A test fails if any earlier arena index moves.
3. **Five links, twelve beats.**

   | Link | Beat | Encounter or event | Zone, asset, custody | Checkpoint |
   |---|---|---|---|---|
   | 1 Ferry Market Entry | `market-toll-line` | E1 Market Toll Line (Enforcers; the first surrender opens the Guide card) | | mission start |
   | | `market-evacuation` | E2 Market Evacuation (Enforcer, Signal Runner, intimidation) | market zone | |
   | branch | `toll-office` | *The Right to Passage* | permits, receipts, bags; Peng Shou and Ada Kerr walk to the Council | |
   | 2 Ferry Warehouse | `warehouse-approach` | E3 Warehouse Approach (Enforcers, Runners) | relay channel open | |
   | | `relay-control` | E4 Relay Control (Ivo Strand, limited support) | relay resolved, Ivo in custody | CP1 |
   | 3 Crane Yard | `crane-yard-entry` | E5 Crane Yard Entry (Controllers, Enforcers; Hook and cargo lesson) | workers zone, winch channel open | |
   | | `winch-control` | E6 Winch Control (Hu Dagang, Controllers, mobile support) | winch resolved, Hu in custody | CP2 |
   | branch | `line-store` | *Secure Every Line* | mooring lines, safety cabinets, a bounded Controller group, the recovery card | |
   | 4 Loading Platform | `loading-approach` | E7 Loading Approach (Bike Interceptors, Enforcers) | passengers zone | |
   | | `bike-captain` | E8 Bike Captain (Nadia Sorel, bounded support) | Nadia in custody, motorbike still Active; then the safe transition with the lunchbox | CP3 |
   | | `toll-run` | Cassian, *Mounted Toll Run* | motorbike Disabled or Used | CP4 (exact boss state) |
   | 5 Secured Ferry Deck | `ferry-deck` | Cassian, *Deck Counter-Control* and *The Last Tollgate*; custody | Cassian handed off | |

   Branches are optional exit lanes after `market-evacuation` and `winch-control` and return to the next
   mandatory beat; neither can skip one. The deck beat stays closed until the passengers zone is Cleared
   (§10.2). No beat starts across a protected custody or before its civilians reach their boundary (§8.3).
4. **Consequences on the route.** A Used relay places its Enforcer group in the next eligible encounter
   (`warehouse-approach` if the relay was used there, otherwise `crane-yard-entry`), never in a custody or
   evacuation window. A Used winch places its advantageous position and destructible cover in
   `loading-approach`. The motorbike's Used deck entry starts `ferry-deck`. Each is consumed once, recorded,
   and skipped (state stays Used) if a recovery leaves no safe beat (§9.3).
5. **Population (lesson O3).** Mandatory non-boss population including lieutenants 17 / 23 / 26 / 28 / 31 for
   Easy to Ultimate; a Used relay adds only its fixed group; co-op adds about 35–40 % ordinary pressure and never
   duplicates lieutenants, specialists, assets or custody targets. Ferry Feinters from Extreme, the Lockdown
   Captain only on Ultimate and never on the deck. A test counts every beat against these numbers before any
   tuning.
6. **Tools and provisions.** Medium solo: two Hooks and two Batons; co-op one more Baton; Easy one more Baton;
   Hard to Ultimate keep the Medium set (§15.4). Provisions per the §19 table; the lunchbox always in the safe
   transition after Nadia's custody; nothing spawns during an evacuation or a restraint. `FULLPANTRY` touches
   ordinary containers only.
7. **Grade.** The *Apprehension Grade*: Live Apprehension and Escape-Network Control 45, Civilian Safety and
   Collateral Restraint 25, Combat and Restraint Mastery 20, Resource and Active-Time Efficiency 10. C for an
   authenticated clear (all four custody records), B 60, A 75, S 90 (candidates). Caps (§20.2) are a data list
   evaluated order-independently, each with its localized cause: two Used assets or two disruptions cap A,
   three cap B, major avoidable protected damage caps B; S also needs two Disabled assets, two undisrupted
   zones and S-band collateral. Active time excludes pause, stills, loading, protected custody and recovery;
   branch time is compensated. The scoring ledger deduplicates by stable event id and frame.
8. **The 64-set test.** `packages/sim/test/m33b-grade.test.ts` builds every combination of the three asset
   outcomes and the three zone disruptions (64 sets) and checks rank, caps and their causes, then the boundary
   cases of collateral, the gate, combat, time, solo and co-op, difficulty and branches.
9. **Results (§28).** Three blocks as in Stage 5: the fixed outcome (four custody records, property returned,
   passage restored), the run (components, rank and caps, the three assets and any consumed consequence, the
   three zones, protected collateral with its exclusions, branches and per-hero recovery, bike and gate
   results, time and resources, up to three Highlights), and integrity (category, cheats, continues, network,
   versions). A Cheat-Assisted result says which access unlocks persist and why nothing else does.
10. **Achievements and rewards (§21).** The eight achievements of the decision source (*No Escape at
    Reedwater*, *The Right to Passage*, *Secure Every Line*, *Reedwater Stands Free*, *Every Route Closed*,
    *Safe Passage for All*, *The Last Gate Stays Open*, *Guardians at the Crossing*), each from explicit run
    facts. First reward-eligible clear: itemized Credits; first A: the *Open Passage* emblem; first S: the
    *Keeper of Safe Passage* title. Every valid clear, Cheat-Assisted included, writes `heroes.lin-lan.unlocked`
    once (idempotent); the results say "Lin Lan unlocked" and M33c opens the modes it names.
11. **Checkpoints (§25).** CP1 after Ivo's custody, CP2 after Hu's, CP3 after Nadia's with the motorbike
    Active, CP4 after the Mounted Toll Run with the motorbike Disabled or Used and Cassian's exact state; mission
    start before CP1. The snapshot holds every §7 field; restore never rerolls, refills, repairs, reopens or
    improves anything (lesson O2). Per-arena state that names fighters by id is cleared when the beat changes
    (lesson X1).
12. **Story as stills (RW-12, campaign decision 5).** `cine.reedwater.toll-at-dawn` (four start/end pairs) plays
    before the briefing; the briefing backdrop is `RW-BRIEF`, with `RW-BRIEF-LIN` (Lin at the map) when she is not
    selected and `RW-BRIEF-DISPATCH` (Ruan Qiu) when she is, so no frame shows her twice (§6.3). Cassian's
    entrance and the recovered-records close-up play as picture-in-picture moments over the fight.
    `cine.reedwater.passage-restored` (four pairs) is the coda with up to two of the five state inserts chosen by
    the run (canon-safe combinations only). Unique last segments for both ids (lesson S1). Subtitles and
    transcripts in three languages.
13. **Environments.** The seven plates and 28 layers (Batches A4, B9; `ENV-RW-CRANEYARD-FLOOR_v2`) as the five
    links plus the toll office and the line store. The far and floor layers do not wrap seamlessly; the game
    blends the seam when it tiles them (review of B8–B9).
14. **Hub, Museum, Guide.** The case card uses `KEYART-RW-CARD`; the case page and the B10 portraits and UI
    (Ledger, zone and custody icons cut by each icon's own box, lesson Z2). Museum: *Cassian's Toll Baton*, *The
    Returned Permits*, *The Emergency Mooring Line*, the *Reedwater Civic Passage Archive* (opened by either
    branch), the two cinematics in Cinema. Guide: the *Apprehension Operations* card on the first surrender and
    in pause (§26.1), and Lin's move list page.
15. **Highlights (§24).** The universal families plus *Guardian Intervention*, *Defensive Mastery*, *Team
    Harmony* and *Environmental Ingenuity* as detector profiles; at most three, one per family; screenshots never
    show distressed civilians or a helpless restrained target.
16. **Cheats (§26.4).** The applicable hero cheats, `QUIETCROWD` (never removes unique targets, custody or
    asset decisions), `FULLPANTRY`, `HOMECOMING`, `TRUSTYTOOLS`; `STEADYRIDE` and `SAFEPASSAGE` read *Not
    Applicable in This Mission*.
17. **Bots and sweeps (lessons P1, O1, R1, R2).** The stage bot learns the restraint interaction, asset
    interrupts, zone waits and both branch goals in the same change; a per-beat probe, then the sweep over every
    beat, difficulty and line-up (five solo heroes, a co-op pair with Lin), with every asset forced to Used once.
    A bot that stops moving outside a fight is a failure.

## Review 19 conditions met here

- Check 2: the clear writes the unlock fact once.
- Check 5: the deck waits for the passengers zone.
- Check 6: lesson P3 routing for the package; the Stage 3 gate with Cheat-Assisted.
- Check 7: the Ledger in the run record, results and checkpoints; all-Used completable by every solo hero.
- Check 9: CP1–CP4 snapshot round trips per Ledger and zone state; no improvement on restore.

## Tests

- `packages/sim/test/m33b.test.ts`: the beat graph (order, branch returns, no skip), the deck gate, the
  consequences placed once, population counts per difficulty and co-op, tool and provision baselines, the
  unlock fact once, achievements from run facts, Highlights rules, cheats, checkpoints (every checkpoint with
  every Ledger and zone state round-trips and never improves).
- `packages/sim/test/m33b-grade.test.ts`: the 64 sets and the boundary cases (decision 8).
- `packages/sim/test/m33b-run.test.ts`: the bot clears the mission at Medium and Ultimate solo with each of the
  five heroes and in co-op (one pair with Lin), with all assets Disabled and with all Used.
- `packages/platform/test/m33b.test.ts`: package routing (archive, records, Museum, rewards), results fields,
  reward idempotence, the briefing role substitution, every still and layer key exists.
- `apps/game/e2e/m33b.spec.ts`: the case opens from the Hub, the briefing shows the right backdrop for Lin
  selected and not selected, a run starts and the first beat draws, results draw.
- Strings: `apps/game/src/text/strings.m33b.ts` (EN, ZH-CN, DE): case page, briefing, objectives, beats,
  subtitles and transcripts, results and cap causes, achievements, rewards, Museum, Guide (lesson N3).
- Every golden replay keeps its hash.

## Left for M33c

Lin's B11 sheets and her unlock in other modes; RW-F01 behind the case page and the briefing; the nine music
files and stingers; acceptance against §30 and §33.2.

## Tasks

- [ ] Stage file, encounters, load order, Hub package `available` with Lin in the pool.
- [ ] Beats, branches, deck gate, consequences on the route, population and baselines.
- [ ] Grade, caps and the 64-set test; results; achievements, rewards, the unlock fact.
- [ ] Checkpoints and snapshot fields.
- [ ] Media import (`tools/art/import_reedwater_media.py`): plates, layers, stills, UI and portraits.
- [ ] Cinematics, briefing role substitution, inserts; Hub case page; Museum; Guide card and Lin's page.
- [ ] Highlights profiles and cheats.
- [ ] Bots, probe and sweep.
- [ ] Strings EN/ZH-CN/DE.
- [ ] Tests, rules `m33b`, version 0.33.1, README, lessons, `Guo_tests.md` M33b.
