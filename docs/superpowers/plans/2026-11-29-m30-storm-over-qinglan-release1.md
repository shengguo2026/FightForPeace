# M30 · *Storm over Qinglan* and Release 1 (0.30.0)

Roadmap row M30. Spec: `2026-11-01-fight-for-peace-storm-over-qinglan-specification.md`
(version 1.0, approved) with the decision record `storm_over_qinglan_feature_story_line.md`;
expanded game modes §5 (Curated Missions on the Hub); campaign decision 6 (the outfit
matrix). Systems from M24 (movers, redirect tags, carried food, feints), objectives and grade
from M25, the Hub and Run Archive from M26, the arena-beat journey from M28. Rules version
`m30`, version 0.30.0, the **Release 1** portable zip (Stages 1–3 and the first Curated
Mission).

Review 13 confirmed the mission needs no further refinement: all 128 Storm pictures, the W01
and W02 clips (`-v2`), the five *Hands through the Rain* cues and the stinger candidates, the
115 outfit-matrix sheets and the five gallop sheets are in the Pictures repository.

## Decisions (builder calls, recorded here)

1. **The mission is a stage file, launched from its Hub card.** `packages/data/stages/storm.yaml`
   (stage id `storm`, content ID `curated.storm-over-qinglan`) runs on the M28 journey engine
   (arena beats, checkpoints, branches by exit lane, results, epilogue). It is not in the
   campaign list. `missions.yaml` marks the package `available` with `launch: { stage: storm }`;
   its runs enter the Run Archive as Curated runs (Side Story label) and its clear record is
   the package's mission record. The Hub keeps the M26 gate (Stage 3 completed, Cheat-Assisted
   included).
2. **Five segments, eleven beats.** Relief Staging Yard (1 yard, mission-start fallback) ·
   Runoff Road (2 approach, 3 clinic; branch *Signal Through the Rain* after the clinic) ·
   Storm Cable Bridge (4 entrance, 5 anchor) · Service Tunnel Approach (6 lower tunnel, 7
   stabilization; branch *Every Crate Accounted For* after the shelter) · Relief Turnout (8
   wagon defence, 9 Mara). Checkpoints CP1–CP4 sit at the beats after each shelter and
   immediately before Mara (spec §21.1). Arenas live in `packages/data/encounters/storm.yaml`,
   loaded after the Stage 3 stage file (append only, lesson G1).
3. **Rescue groups on the M25 `rescue` ladder.** Each group is shown in play by its lead
   (Dr. Lu Ya, Bao Shun, the schoolteacher) as one protected unit; Secure, Strained and
   Critical are the existing ladder states. Only the Relief Snatcher and the Timber Breaker
   work hostile channels (`kits:`), one at a time solo (channel starts are staggered), two in
   co-op at most.
4. **Grace (new, data):** a unit's `grace` frames: when a hostile action completes against a
   unit, every other channel against it is pushed back by `grace` (and a working one stops),
   so one event removes at most one band and the next threat starts with a fresh warning.
5. **Contextual recovery (new, data):** a case with outcome `relief` and `recovers: <unit>` is
   the group's one recovery (clinic emergency case, secondary safety anchor, tunnel shelter
   reinforcement). It is optional (the exit does not wait for it) and has a single hold. When
   the group reaches shelter, the run records whether it was done; a done recovery lifts the
   final condition by one band, or adds the route-safety bonus when the group stayed Secure.
   Shelter locks both. A recovery can never be repeated: the case stays collected through
   continues.
6. **The bridge anchor** is a mandatory case with the new outcome table `anchor`: Secure (never
   threatened), Stabilized (threatened, then fastened again), Threatened (left threatened).
   The Timber Breaker's warned strike threatens it; the exit needs it fastened, so CP2 always
   follows a finalized anchor.
7. **Rescue Hook Pole.** A two-handed long weapon (`rescue-hook-pole`), picked up with `J` in
   the yard. It redirects the warned rolling debris and timber movers (`redirects: [debris,
   timber]`), and while it is held every objective hold takes half as long (the Hook
   Opportunity). Fixed fittings (the same holds empty-handed) mean progress never depends on
   it. The **Wooden Cudgel** (Pass Brawlers carry and drop it) and the **Short Utility Hook**
   (Hook Looters) are one-handed pickups.
8. **Mara Venn** follows Garran's three-phase boss graph: *Recovery Hook Control* (armed with
   her boss-only recovery hook, one non-replenishing support group), *Pry-Bar Clinch* (from
   her disarm or the 65 % threshold; the hook stays on the ground as evidence, never a
   pickup), *Brake Release* (from 30 %: the turnout's brake is a one-crank device; a hero's
   hit during the crank interrupts it, a completed crank rolls the wagon's loose barrels down
   the warned slope once and marks the wagon's exterior damaged). Capture as Garran: Resolve
   break or the forced capture, live custody.
9. **Grade (spec §17), on the shared M25 module:** Rescue condition 45 (per group: Secure full,
   Strained half, Critical none, after recovery), Route and relief protection 20 (anchor,
   clinic case, wagon brake, recovery bonuses, the relay), Combat mastery 25 (continues and
   downs), Resource and active-time efficiency 10 (active time against the par with branch
   compensation, minus continues). Caps: any group Strained → A at best; any Critical → B at
   best. Thresholds S 90, A 75, B 60. Cheat-Assisted: no grade, no Credits, no mastery
   achievement, emblem or title.
10. **Rewards.** First eligible clear: Credits, the case completion, the *Canon-Compatible Side
    Story* record and the Qinglan Community Rescue Archive (Museum); each completed branch
    expands it. First A: the Qinglan Rescue Knot emblem; first S: the Storm Responder title
    (profile save, shown in Records). Eight achievements with the spec §18 names.
11. **Stingers (review 13 task).** The six roles take the cuts Guo accepted on 2026-11-25:
    people sheltered **06-C2**, checkpoint **06-C3**, optional task done **06-C5**, anchor
    secured **06-C1**, boss captured **06-C4**; the difficult-but-safe result is the last
    chord of **05 Shelter Lights**, cut in M30 (`tools/audio/build_storm_score.py`).
12. **No title loop** (decided 2026-11-16): the Hub card key art is the mission's title
    picture. *Storm Warning* is W01 and W02 (Flow clips, people-free) and W03 (still pair);
    *After the Storm* is A01–A03 with the A-SECURE or A-STRAINED insert.
13. **Outfit matrix (campaign decision 6).** The 115 gap sheets are imported: the S3 twins of
    the Stage 1 and 2 weapon and bike sheets as `hero.<id>.s3.*` (the M27 importer), the base
    twins of the Stage 3 weapon and horse sheets as `hero.<id>.base.*`; the sprite picker
    dresses a hero in whichever outfit is worn when its twin exists. The five gallop sheets
    are already in (M28).
14. **Release 1** is the 0.30.0 portable zip: Stages 1–3 and *Storm over Qinglan*. The release
    manifest names it, and README and `tools/portable/README.txt` say so.

## Out of scope (later milestones)

- Automatic Highlights (spec §20) record only the facts the results need; the Highlight
  selection screen comes with the expanded-modes milestone that builds Highlights.
- Package uninstall/reinstall and Wi-Fi package validation (the browser build has every
  package installed; M26 decision 3).
- Storm Rescue Drill as a full four-step Academy course: M30 adds the drill package that
  opens the mission's practice rooms; the four-step course structure is M35.
- Final dialogue wording, voice and ambience recordings.

## Tests

- `packages/sim/test/m30.test.ts`: data and route, grace, recovery, anchor outcomes, Hook
  Pole holds and redirects, Mara's phases, brake and capture, grade components and caps,
  cheat, checkpoints keeping conditions and recoveries, determinism.
- `packages/sim/test/m30-journey.test.ts`: bot runs of the whole mission solo and in co-op.
- `packages/platform/test/m30.test.ts`: Hub availability and launch, Run Archive, rewards
  once (Credits, Museum, emblem, title, achievements), the score's stinger map.
- `apps/game/e2e/m30.spec.ts`: the Hub card, briefing, a rescue, results, in German and Chinese.
- Every golden replay keeps its hash except the rules-version stamp.

## Tasks

- [x] Plan (this file).
- [x] Data: weapons, Storm roles and Mara, encounters and the stage, objectives, missions.
- [x] Sim: grace, recovery, anchor, Hook Opportunity, boss-only weapon, brake, grade measures.
- [x] Shell: Hub launch of a stage mission, briefing, results, rewards, Records.
- [x] Media: Storm art and stills, chapters, score and stingers, director, backdrops.
- [x] Outfit matrix import.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m30`, version 0.30.0, release manifest, README, lessons, `Guo_tests.md` M30.
