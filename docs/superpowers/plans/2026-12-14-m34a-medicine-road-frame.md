# M34a · *The Medicine Road* frame: Ledger, grade, story, loop and music (0.34.0)

Roadmap row M34a (Medicine Road spec §32.7: M34 is built as M34a frame, M34b convoy systems, M34c road gang
and Luo Jian, M34d the mission and acceptance). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-medicine-road-specification.md` (1.1, with the §32
production decisions of review 20). Builder review: `docs/review/22-medicine-road-builder-review.md` (its
M34a conditions are listed under *Review 22 conditions*). Media: Pictures `main`,
`FightForPeace/APPROVED_VARIANTS.md`, *The Medicine Road* ("Use" column): Part A (#001–#027), Batch B1
(#028–#050), the MR-F01 clip and the eleven music files, all approved on 2026-12-12 to 2026-12-14. Rules
version `m34a`, version 0.34.0. Every golden replay keeps its hash (everything new is appended or encoded
only when present; lessons G1, P2, V1).

## Why this part comes first

When M34 is started, the gameplay sheets are still being made: Part A, the story stills, the title loop and
the music are approved, Batch B2 (the heroes' carry and work sheets, #051 onwards) is in production, and
Batches B3–B9 follow. M33 began with systems because all its art was ready. Here the systems would wait for
art, so M34a takes everything that needs no new gameplay sheet: the mission's records (Ledger and grade, which
are pure functions, review 22 reading c), its front door (Hub case page, briefing, loop), its story (both
still sequences and the inserts), its music and sounds, and an early scale check on the eleven A3 anchor
sheets, so a size problem with Luo Jian or a gang role reaches Pictures while B3 and B4 are still open.

## Decisions (builder calls, recorded here)

1. **The Four-Part Ledger as data (review 22 check 7, reading c).** `packages/sim/src/objectives/medledger.ts`:
   vehicle `Roadworthy | Damaged | Stabilized`; six cases each with custody `Secured | Displaced |
   Recovered`, seal `Intact | Scuffed`, a Recovered lock and a history id; two repairs `Ready | Interrupted |
   Completed` with an interruption count; obstructions `Blocked | BeingCleared | Reopened` with a fallback
   flag. Transitions are functions that refuse every illegal step (a Recovered case is never Displaced again,
   a seal never returns to Intact, Completed never reopens, Stabilized only from Damaged with both repairs
   Completed). Each transition names its `authority` (a role id, `hero` or `canon`), checked against the
   lists in `packages/data/missions/medicineroad.yaml` (`ledger:`). The record lives in the run (spare bits of
   existing run fields, written only when a Medicine Road record exists; lesson P2). The vehicle-damage
   transition is refused once the cargo-frame repair is Completed (§32.3).
2. **The grade (§18).** `medicineGrade(record)` on M25 `grade100`: Medical Delivery Integrity 45 (cargo and
   seals 20, vehicle 10, repairs 10, route 5), Protection and Collateral 20, Combat and Nonlethal Mastery 25,
   Efficiency 10. Candidate thresholds C < 60, B 60, A 75, S 90. Incidents: one continuous case history counts
   once (§8.2); S allows exactly one resolved incident; repeated avoidable incidents, an unrepaired Damaged
   vehicle or three or more Scuffed seals cap A; major avoidable protected-zone damage caps B. Fixed fallbacks
   cap nothing. Cheat-Assisted: no grade. Optional-branch time is not counted (§17).
3. **The outcome test.** Every record the Ledger rules can reach (six cases × three custody paths × two seals,
   two repairs with 0–2 interruptions, vehicle paths, fallback or not) is enumerated, graded and checked
   against the caps; the "unrepaired Damaged" cap is shown unreachable (no reachable record ends Damaged).
   The test also picks the inserts for each record (decision 7).
4. **Lin Lan in the pool (MR-1, review 22 check 2).** `curated.medicine-road` gains `lin-lan` in
   `heroes.pool`; she is offered through `heroOffered` once `heroes.lin-lan.unlocked` is set. Status stays
   `planned` until M34d, so the Hub shows the case but cannot launch it.
5. **Case page and briefing.** The Hub case page for *The Medicine Road* loops MR-F01 (the approved seamless
   7.96 s clip with its breeze; reduced motion shows `MR-F01-forest-switchbacks-title-loop-start-v2.png`) under
   the case text and M01 *Dawn Dispatch*. The briefing backdrop is `MR-BRIEF-briefing-v1.png` with the route
   map's place names, the six case tags and the manifest drawn by the game (no writing in the picture). The
   Hub card keeps a still from BL04 until the key art (#194) arrives in M34d.
6. **Still sequences (§20, §32.5).** `cine.medicine-road.before-the-long-road`: BL01 (six cases checked), BL02
   (Su Wanqing explains the need, mirrored v2 start), BL03 (bikes ready; the selected heroes' portraits and
   lines laid over it, as RW-20 did for Lin), BL04 (dawn departure). `cine.medicine-road.road-reaches-them`:
   RR01 (Luo in custody and assessed), RR02 (cases received), RR03 (distribution), RR04 (the next route). Luo's
   demand (`MR-LUO-DEMAND-luo-demand-v1.png`) is a single still with his lines for the boss entrance. Each pair
   is start picture, slow pan or zoom of a few percent, 1 s cross-fade to the end picture (M28 still mode).
   Subtitles name the speaker; the speaker portraits of Su Wanqing, Shao Mei and Luo arrive in M34d (#098,
   #184) and are added then.
7. **Inserts.** Between RR02 and RR03 the coda shows the inserts the record earns: I01 *Every Seal Intact*
   (six Intact, both repairs, vehicle Roadworthy or Stabilized), I02 a Scuffed seal accepted (any Scuffed),
   I03 the truck Stabilized (vehicle Stabilized), I04 the beacon lit (beacon branch done), I05 the parcel
   delivered (parcel branch done). In M34a a Lab entry *Medicine Road stills* plays both sequences with any
   record chosen from a list (clean run, one Scuffed, Stabilized, both branches, everything at once).
8. **Music (MR-8, §21).** `tools/audio/build_medicineroad_score.py` writes the in-game files from the approved
   "Use" files, levelled as approved (−18 LUFS); where the measured key differs from the asked one by a shift, it is shifted without changing the tempo (lesson C4), and the half-time readings (M02, M04B) are checked by ear before any change:

   | Moment | File |
   |---|---|
   | Hub case page, briefing, *Before the Long Road* | M01 *Dawn Dispatch* |
   | Dispatch Yard, travel on the switchbacks | M02 part 1 *Wheels Along Changling* (reads A major where A minor was asked: kept, since a shift cannot change the mode; its crossfade into part 2 is checked by ear) |
   | First Bend, Cedar Rest Raid, Harrier Run | M02 part 2 *Blockade at the Bend*, crossfaded on the beat change |
   | Old Service Tunnel, Tunnel Breakdown, repairs | M03 part 1 *Light in the Service Tunnel* |
   | Viaduct Seizure, Turnout Repair Siege | M03 part 2 *Cases on the Viaduct* (same key and tempo as part 1) |
   | *Road Closure Run* | M04A |
   | *Baton Interception* | M04B |
   | *Cornered Leader* | M04C |
   | Luo's custody | M04D, trimmed to 30 s with a fade (§21 asks 20–40 s) |
   | *The Road Reaches Them*, results, Museum | M05 (1:41, looped for results) |

   Stingers (CP reached, repair completed, case recovered, branch done, Luo dismounted) are cut from M04 and the
   ends of M02 and M03, each under 3 s with a fade. In M34a the cues play in the case page, the still
   sequences and a Lab *Music* list; the gameplay cue switching is wired in M34d. The *Roads of Care* family is
   added to `docs/production/campaign_music_direction.md`.
9. **Sounds (MR-20, §21.1).** `packages/platform/src/media/medicineroadsfx.ts`, coded recipes (lesson J1): truck
   engine idle, drive and brake (no crash), hero and Harrier bikes, case latch, seal check, displacement and
   recovery chimes, secure lock, wheel wrench and cargo-frame lever, barrier build and clear, sling release and
   pellet, tow chain, whistle, tunnel lights on, beacon hum, Luo's mounted pass, baton, disarm, Combo Breaker,
   restraint strap; ambience beds forest wind, tunnel hum, viaduct wind and clinic yard. Warnings for case,
   repair, barrier, sling and the boss stay distinct from each other and from music transients. A Lab sound
   group *Medicine Road*.
10. **Strings.** `apps/game/src/text/strings.m34.ts` (EN, ZH-CN, DE): the names of review 20 §4 (encounters,
    phases, areas, roles, states, categories, parcel) with *Roadblock Builder* (§32.4), the people and places
    of §32.4, the provisions, branches, achievements, rewards, cue names, subtitles of both sequences and the
    briefing. All captions go through the prompt-text lint (lesson AC3).
11. **Tunnel floor line.** `ENV-MR-TUNNEL-PLATE` has its floor at about 71 % of the height, not the shared
    `PLATE_FLOOR` 0.62 (Pictures note on #022). M34a adds a per-plate `floor:` override to the arena view and a
    test that every other Medicine Road plate uses 0.62, so M34d only sets the value.

## Phase A scale check on the anchors (lesson W2)

M34a imports no gameplay sheet into play, but the first gameplay sheet of every new character is already
approved (Batch A3), so the check runs now on those, and again in M34b and M34c on each new sheet.

1. **Keys measured now.** `enemy.luo-jian.idle`, `enemy.luo-jian.ride`, `enemy.roadbuilder.idle`,
   `enemy.harrier.ride`, `enemy.casesnatch.idle`, `enemy.ridgelook.idle`, `enemy.towchain.idle`,
   `enemy.gangdisp.idle`, `npc.mr-baijing.`, `vehicle.mr-clinic-truck.drive`, `hero.mountain.s3.cargo`.
2. **Reference cells and targets.** Luo Jian idle cell 0, target 1.05 × Mountain's idle (tall and rangy, the
   spec's look); each role idle cell 0 at 1.0 (Ridge Lookout and Cargo Snatcher measured 385–402 px at review,
   noted in the importer comment); Bai Jing cell 0 at 1.0; Mountain's carry cell 0 against his own idle (must be
   1.0 ± 3 %). Mounted sheets against the hero bike rider. The truck at about three adult heights long, the
   case on the floor as big as in the hands (#019: about 120 px wide at 400 px tall).
3. to 7. As W2: `fit_head_scale.py` over every key above, one strip per sheet at draw scale, one cast line-up
   beside Mountain (Luo, six roles, Bai Jing, the truck), findings into `tools/art/size_fixes.py` with comments.
   A sheet whose cells differ from each other goes back to Pictures before B3 and B4 are made from it (B5).
8. The line-up picture is attached to the pull request and is a numbered step in `Guo_tests.md` M34a.

## Review 22 conditions met here

- Check 2: the pool gains Lin; a picker test with and without the unlock fact; Sheng and Liang never offered.
- Check 7: the Ledger state machines with legal transitions only, authority lists, the grade and caps, the
  unreachable Damaged cap, no grade for Cheat-Assisted.

## Tests

- `packages/sim/test/m34a.test.ts`: every Ledger transition legal and illegal; authority refused for an
  unlisted source; the vehicle-damage step refused after the cargo-frame repair; the outcome enumeration with
  grades, caps and inserts; one case history counted once; Cheat-Assisted unranked; record encode and decode
  round trip; nothing written without a Medicine Road record (golden replays keep their hash).
- `packages/platform/test/m34a.test.ts`: both cinematics list only approved files that exist; the insert
  choice per record; every cue and stinger file exists; every sound id exists as a recipe; the pool and
  `heroOffered` for the mission.
- `tests/lint/m34-text.test.ts`: every new string in three languages; prompt-text lint.
- `apps/game/e2e/m34a.spec.ts`: the Hub case page shows the loop and cannot launch; the Lab stills entry plays
  both sequences to the end with skip and tap to advance.

## Left for M34b, M34c and M34d

- M34b: truck, cases, parcel, holds, Bai Jing, the heroes' carry and work, bike record, provisions and tools in
  the Combat Lab.
- M34c: the six roles, Luo Jian, Fang Guangming and Deng Hao in the Combat Lab.
- M34d: the route and everything on it; key art, portraits, Museum and UI icons, colourway previews, the
  environment layers; gameplay music switching; acceptance.

## Tasks

- [ ] Ledger module, authority lists, run record bits.
- [ ] Grade with caps; the outcome enumeration test.
- [ ] Pool gains Lin; picker test.
- [ ] Case page with MR-F01 and M01; briefing backdrop with drawn map labels and manifest.
- [ ] Both still sequences, Luo's demand, the inserts; the Lab stills entry.
- [ ] Score build script, cue map, stingers; music direction section *Roads of Care*.
- [ ] `medicineroadsfx.ts`, ambience beds, Lab sound group.
- [ ] Per-plate floor override.
- [ ] Phase A scale check on the eleven A3 anchors; line-up picture.
- [ ] Strings EN/ZH-CN/DE.
- [ ] Tests, rules `m34a`, version 0.34.0, README, lessons, `Guo_tests.md` M34a.
