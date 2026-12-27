# M38a · *The Road Between* frame: founders, records, grade, story, loop and music (0.38.0)

Roadmap row M38a (review 29 RB-18: M38 is built as M38a frame, M38b the three Wayfarer kits, M38c the racket, Ren
Qiao and the caravan, M38d the Chronicle, unlocks and acceptance).

- **Spec:** `docs/superpowers/specs/2026-12-27-fight-for-peace-the-road-between-specification.md` (1.0, written from
  review 29 at the start of M38, RB-1).
- **Builder review:** `docs/review/30-road-between-builder-review.md`. Its M38a conditions are listed under
  *Review 30 conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *The Road Between* ("Use" column): Part A (#001 to
  #023), the story stills #024 to #045 (RB-RB03 and RB-I05 as the approved v2), the key art #246 v2, RB-F01 and the
  seven music files.
- **Versions:** rules `m38a`, version 0.38.0.
- **Starts after:** M37d (0.37.3) has merged and Guo has started M38 (2026-12-26).
- **Golden replays:** every one keeps its hash. The three heroes are appended to the roster; nothing new is written to
  a world or a run (lessons G1, P2, V1).

## Why this part comes first

Every M38 picture, the clip and the music were made and approved before M38 starts, so the four parts follow what each
needs from the one before. M38a takes everything that needs no new system in the arena:

- the founders' hero files (their roster places are fixed now), their offer rule and the fixed-trio picker;
- the escort's records (truck, crates, travellers, custody, disarm, property, branch) and the 100-point Wayfarer Escort
  Grade, pure functions of a run record (review 30 reading c);
- the Chronicle's front door (the Hub page with RB-F01, the briefing);
- its story (both still sequences with every insert and the selected heroes' lines);
- its music, stingers, sounds and ambience;
- the Phase A scale check on the A3 anchors, so a size problem shows before M38b imports the 303 hero sheets.

## Decisions (builder calls, recorded here)

1. **The founders as heroes (review 30 checks 3 and 5, readings a and b).** `packages/data/heroes/kael.yaml`,
   `soren.yaml`, `chen-yue.yaml`, appended to `ROSTER_ORDER` after `lin-lan.yaml` (roster indices 7, 8, 9). Each has
   the full structure of a hero with review 29 §4's names and spec §8's names for the grab family, exact counter and
   team attack (the shared Confluence Strike stays the team attack until M38b adds the Wayfarer Strike). Balance is a
   placeholder copied from Lin Lan's structure for all three (body widths 74, 60 and 64; Health 1000), every number a
   candidate for M38b; nothing restores Health. Each file carries `access: wayfarer`,
   `package: road-between` and `planned: M38b`.
2. **The offer rule (review 30 check 12).** `heroOffered` for a `wayfarer` hero: never while `planned`; `lab` and its
   own `package` always; `story` and `challenge` never; `academy`, `remix`, `random`, `wifi`, `ordinary` once
   `heroes.<id>.unlocked` is on the profile; `curated` once unlocked and, for a hero marked `storyAfter: stage7`
   (Kael), only once Stage 7 is cleared (`GuestFacts.cleared`). The Lab's hero list asks `heroOffered(h, 'lab')`
   instead of listing every hero; `pickable` keeps founders out of ordinary pickers.
3. **The fixed trio (review 30 check 2).** `chronicle.road-between` becomes
   `heroes: { fixed: [kael, soren, chen-yue], soloPick: true, coopPick: true }`. `coopPick` (new; the loader allows it
   only with `fixed` and three or more heroes) makes `missionHeroes` offer the three to two players, who choose two
   different heroes. Status stays `planned` until M38d, so the Hub shows the page and cannot launch it.
4. **No mirror match (check 4).** `academy.kael-matchup` gains `excludeHeroes: [kael]`; `lessonHeroes` drops listed
   heroes.
5. **The records as data (checks 6 and 10, reading c).** `packages/data/missions/roadbetween.yaml` names the five
   crates (`crate.seed-1` to `-4` and `crate.cracked`, the story's crate, whose cracked shell counts as Intact), the
   four traveller groups (`group.granny-hu`, `group.lu-family`, `group.wen-jia`, `group.old-kang`), the two property
   ledgers (`route`, `cache-hut`), the authority list of every change and the grade's numbers.
   `packages/sim/src/objectives/rbledger.ts` holds the ladders as code:
   - **Truck:** `Sound → Worn → Damaged`, one step per completed warned hit (`truck-hit`, racket roles or the rockfall);
     a repair (`truck-repair`, a hero's work channel) takes Damaged back to Worn, never to Sound.
   - **Crates:** `OnTruck → Snatched → Dropped → Carried → OnTruck … → Delivered`, or `Lost` when a Crate Lifter
     carries a snatched crate off the route (`escape`). Condition `Intact → Scuffed` only through a completed
     snatch-and-run (`rough`), once. A delivered or lost crate never changes again.
   - **Travellers:** each group `With → Stumbled` (a marked racket shove, once) and `Left behind` when the truck leaves
     a link without it (`left`, final).
   - **Racket:** custody and fled counts; **Ren Qiao:** the disarm (once, warned or forced) and the capture (once).
   - **Property:** two ledgers of player-attributed incidents (Protected 0, Disturbed 1–2, Damaged 3+).
   - **Branch:** *The Returned Fees*, written once.
   Every change goes through `applyRb(record, event, source)`, which refuses an unlisted source and every illegal step.
   M38c writes the record from the arena and M38d carries it in the run (encoded only when present, lesson P2).
6. **The grade (spec §10, check 10).** `wayfarerGrade(record, measures)` on M25 `grade100`:
   - Caravan 40: truck 15, 9 or 3 by its end condition; crates 5 Delivered Intact, 3 Delivered Scuffed, 0 Lost (or not
     delivered).
   - Travellers 25: each group a share of 100 (With), 50 (Stumbled) or 0 (Left behind), averaged.
   - Conduct 25: custody 12 minus 3 per fled member (never below 0), the warned disarm 5, property 8 (Protected full,
     Disturbed half, Damaged none, averaged over the two ledgers).
   - Efficiency 10: active seconds against the par 1140, 1440 and 1680 s (100, 75, 50, else 25).
   - Ranks C below 60, B 60, A 75, S 90. Caps: one Lost crate or any Damaged property ledger caps A; two Lost crates or
     a group Left behind cap B. The branch adds 5 leaderboard points after the rank. Cheat-Assisted and Party Changed
     runs and an invalid clear (Ren Qiao not captured) have no grade; a Continued run is ranked.
   All the numbers are data in `roadbetween.yaml` (`grade:`).
7. **The outcome test.** The test enumerates every reachable fact set built by legal changes through `applyRb` (truck
   end states, each crate's end, each group's end, custody and fled counts, disarm, both ledgers, the branch, times) and
   checks points, ranks, every cap, the branch points, refusals and the inserts.
8. **Chronicle page and briefing (spec §11).** The Hub page loops RB-F01 (reduced motion shows `RB-F01-START`) under
   M01 *The First Contract* over the key art `KEYART-RB-TITLE`. The briefing backdrop is `RB-BRIEF` with the three
   links on the dashed route, the five crates and the Watch's three rules drawn by the game. The Lab's *Road Between*
   panel opens it now; M38d opens it from the Chronicle's set-up.
9. **Still sequences (spec §11).** Each pair is a start picture, a slow pan and a 1 s cross-fade to the end picture.
   - `cine.road-between.first-contract`: FC01 to FC04 (about 30 s). FC02 carries the selected heroes' portraits and
     their own lines; with no hero chosen (Museum, a Lab preview) Kael and Ma Lihua speak.
   - `cine.road-between.nothing-taken`: RB01, RB02, RB03 (the selected heroes' portraits and lines), the inserts the
     record earns (I01 every clear, I02 any Scuffed crate, I03 the branch, I04 and I05 every clear), RB04.
   - `cine.road-between.title-loop`: RB-F01.
   - The Lab panel plays both with the Lab heroes (only founders speak; any other Lab hero is left out) and one of five
     sample records: a clean run, a scuffed crate, a lost crate with a Disturbed route, the branch, everything at once.
   - The founders' portraits over the stills are their playable portraits (`HERO-*-PORTRAIT`, imported as
     `portrait-wayfarer-<id>`); the Stage 4 portraits of the enemy kits stay as they are.
10. **Music (spec §12).** `tools/audio/build_roadbetween_score.py` writes the in-game files from the seven approved
    files, levelled to −16 LUFS and limited to −1 dBFS like every other score. Keys are kept as delivered (lesson C4):
    only 03B is shifted down one semitone so that it meets 03A's B minor at the disarm (review of 2026-12-22).

    | Moment | Cue and state | Source |
    |---|---|---|
    | Hub page, briefing | first-contract.brief | M01, the quiet opening |
    | *The First Contract* | first-contract.intro (about 30 s, faded) | M01 |
    | Caravan Camp | first-contract.camp | M01, the steadier middle |
    | Gorge, bridge, Cache Hut | old-pass.gorge | M02 part 1 |
    | Lantern Pass | old-pass.shelter (*Lantern Shelter*) | M02 part 2 |
    | *Toll of the Staff* | pass-keeper.toll | 03A |
    | *No Guide Left* | pass-keeper.no-guide | 03B, one semitone down |
    | Custody | pass-keeper.custody | 03C |
    | *Nothing Taken, Nothing Owed* | nothing-taken.coda (whole) | M04 |
    | Results, Museum | nothing-taken.ending | M04, part 2 |

    Twelve stingers, each under 3 s with a fade, none like a warning: checkpoint, encounter cleared, crate secured,
    crate recovered, rocks cleared, truck repaired, travellers safe, branch complete, phase change, disarm, Resolve
    broken, rank awarded. `docs/production/campaign_music_direction.md` gets the *Three Paths, One Road* family.
11. **Sounds (spec §12).** `packages/platform/src/media/roadbetweensfx.ts` is coded recipes (lesson J1): crate lift,
    set down, strap and load; the truck's horn, engine idle, warned hit and repair; rock shift and clear; the Hiking
    Staff pickup; Ren Qiao's staff sweep, the warned disarm and the staff landing; the whistle call (an effect, never
    music); surrender and custody; the chest latch and the fee pouch; the pennant. Ambience beds: the camp murmur
    without words, meltwater in the gorge, wind on the pass. A Lab sound group *Road Between*; every sound has a caption
    in three languages.
12. **Strings.** `apps/game/src/text/strings.m38.ts` (EN, ZH-CN, DE): the names of spec §3 to §14 (areas, encounters,
    phases, roles, crates, travellers, provisions, the branch, achievements, rewards, Guide and Academy names, cue
    names), the founders' hero and move names, the subtitles of both sequences, the briefing labels and the captions.
    The Hub title becomes 行路之间 (spec §1). All captions go through the prompt-text lint (lesson AC3).
13. **Order (review 30 check 13).** M38a adds no arena and no stage; `missions/roadbetween.yaml` loads beside
    `vanishingsurvey.yaml`.

## Phase A scale check on the anchors (lessons W2, AD1)

1. **Keys measured now (Part A #009 to #017):** `hero.kael.sheet.idle`, `hero.soren.sheet.idle`,
   `hero.chen-yue.sheet.idle`; `enemy.renqiao.sheet.idle`, `enemy.passtout.sheet.idle`, `enemy.staffguide.sheet.idle`,
   `enemy.cratelifter.sheet.idle`, `enemy.whistle.sheet.idle`; `vehicle.rb-truck.move` (2 × 2).
2. **Targets.** The founders at their Stage 4 enemy height (the same people): Kael 315 px, Soren 312 px, Chen 296 px
   drawn. Ren Qiao, tall and wiry: 1.06 × Mountain's idle (314 px). The four roles 1.0 (296 px). The truck: the cab-over
   truck about 2.4 adult heights long (the cab roof just above an adult's head).
3. **New keys listed for M38b to M38d.** Every `hero.kael.*`, `hero.soren.*`, `hero.chen-yue.*` sheet (101 per
   founder), `enemy.renqiao.*`, the four roles' sheets, `npc.rb-*` (Ma Lihua, Yao Shun, the travellers, Old Tan),
   `vehicle.rb-truck.states`, `prop.rb-*` (crates, camp, pass, breakables, food, branch), `vfx.rb.sheet`, the four
   provisions.
4. **The check.** The importer prints each fit; one line-up beside Mountain (the three founders beside their Stage 4
   enemy idles, Ren Qiao, the four roles, the truck); findings in `tools/art/size_fixes.py` with comments.
5. The line-up picture `docs/art/m38a-lineup.png` is a numbered step in `Guo_tests.md` M38a.

## Review 30 conditions met here

- Check 2: `coopPick`, its loader rule and the picker test.
- Check 3: roster order, `wayfarer` access, `planned`; the coverage tests skip a planned hero.
- Check 4: `excludeHeroes` and its test.
- Check 5: names and placeholder balance; no healing.
- Checks 6 and 10: the ladders, the authority lists, the grade and its enumeration.
- Check 12: the offer rule and its test.
- Check 14: media from the "Use" files, coded sounds, the scale check.

## Tests

- **`packages/sim/test/m38a.test.ts`:** the roster (indices 7 to 9, every earlier index unchanged); `heroOffered` for
  every mode, planned and not, unlocked and not, Kael before and after Stage 7; every ladder change legal and illegal;
  authority; the outcome enumeration with points, ranks, caps, branch points and inserts; unranked and invalid runs.
- **`packages/platform/test/m38a.test.ts`:** the fixed trio (solo 3, co-op 3 pairs); `excludeHeroes`.
- **`tests/media/m38a.test.ts`:** both cinematics list only approved files that exist; the inserts per record; every
  cue and stinger file exists; every sound id is a recipe with a caption.
- **`tests/lint/m38-text.test.ts`:** every new string in three languages; the prompt-text lint.
- **`apps/game/e2e/m38a.spec.ts`:** the Hub page shows the loop and cannot launch; the Lab panel plays both sequences
  to the end; the briefing draws its labels.

## Left for M38b to M38d

- **M38b:** the 303 founder sheets, kits, specials, ultimates, team attacks, weapons and mounts in the Lab; `planned`
  removed.
- **M38c:** the racket, Ren Qiao, the truck, crates, travellers and channels in the Lab, writing the record.
- **M38d:** the Chronicle, the record in the run, unlocks, rewards, Museum, Academy, environments and acceptance.

## Tasks

- [x] Spec 1.0, review 30, the four plans.
- [x] The founders' hero files; `wayfarer`, `planned`, `heroOffered`; the Lab list; `coopPick`; `excludeHeroes`.
- [x] `roadbetween.yaml`, its loader; `rbledger.ts`; the grade; the enumeration test.
- [x] Chronicle page with RB-F01 and M01; briefing with drawn labels.
- [x] Both still sequences with the heroes' lines and the inserts; the Lab panel.
- [x] Score build script, cue map, stingers; music direction section *Three Paths, One Road*.
- [x] `roadbetweensfx.ts`, ambience beds, captions, Lab sound group.
- [x] Phase A scale check on the A3 anchors; line-up picture.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, rules `m38a`, version 0.38.0, README, lessons, `Guo_tests.md` M38a.

## Results (2026-12-27)

- **Scale check.** The founders' idles stand 300, 300 and 283 px in cell 0 and are fitted to their enemy idles (315,
  312, 296 px); Ren Qiao 302 px to 314 px; the roles 300–302 px to 296 px (the Crate Lifter from cell 3, his only
  upright pose). The truck at 2.4 adults long (710 px) stands 1.3 adults to the cab roof with wheels half an adult
  tall, a real light cab-over truck's proportions; "the roof just above an adult's head" would need 2.0 adults long.
  No fix; Guo judges the truck in the line-up (`Guo_tests.md` M38a step 9).
- **Art names.** The founders' playable art uses `wayfarer-<id>` file names (`art/wayfarer-kael-idle.webp`,
  `art/shell/portrait-wayfarer-kael.webp`) because the Stage 4 enemy kits own `kael-idle` and `portrait-kael`;
  `shellPortrait(hero)` maps a hero to its shell portrait for the cinematics.
- **Golden replays.** Rules `m38a`; re-recording changed only the rules version, every hash is kept.
