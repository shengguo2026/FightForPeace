# Fight for Peace — Character Chronicle: The Road Between Specification

**Version:** 1.0 (written at the start of M38 from review 29, as RB-1 decided)  
**Date:** 2026-12-27  
**Package:** `chronicle.road-between` (Remix: `remix.road-between`)  
**Timeline:** after Stage 6, before Stage 7 on the Hub; set in early spring about a year after Stage 4  
**Status:** Review 29 (RB-1 to RB-24, the outline in its §3 and the kits in its §4) approved unchanged by Guo on 2026-12-20. This spec folds those decisions into one document; nothing here changes an approved decision. Where the review left a detail open, the builder call is marked **(builder)** and recorded in the M38a plan.  
**Implementation planning:** builder review `docs/review/30-road-between-builder-review.md`; plans `docs/superpowers/plans/2026-12-27-m38a-road-between-frame.md` to `…-m38d-road-between-chronicle.md`  

## 1. Intent and authority

This is the controlling product, content and presentation specification for the Character Chronicle *The Road Between*. `story_line.md` (§8.6, Stage 4, Stage 7 and the free-mode notes) stays the continuity authority; the expanded-modes spec (§5.2 Character Chronicles, §5.3 Remix) stays the authority for the Chronicle and Remix families. Exact frames, balance numbers and geometry are production work and arrive as tested data in M38b to M38d.

| Language | Title |
|---|---|
| English | **The Road Between** |
| Simplified Chinese | **行路之间** |
| German | **Der Weg dazwischen** |

(1.0: the Hub's earlier placeholder Chinese title 路在其间 is replaced by 行路之间 everywhere.)

## 2. Promise

Kael Rell, Soren Beck and Chen Yue have just founded the **Wayfarer Watch** (行者守望 / *Wanderwacht*), a mutual-aid escort for travellers that takes only an honest, posted fee. Their first contract: escort the **Yanling Highland Growers' Cooperative** caravan (a marigold-orange cab-over truck with five seed crates, one of them a cracked shell that matters to the story, and a group of travellers walking alongside) over the old **Changling pass**, where a racket of false mountain guides demands "fees". They take only their posted fee and leave nothing owed.

Primary objective: **Escort** (`objective: escort`). Nobody is hurt in any picture; there is no healing anywhere (Combat Constitution).

## 3. Availability and who plays (RB-3, RB-4, RB-6, RB-14)

- The Chronicle opens on the Hub when Stage 6 is complete (`gate: { stage: stage6 }`), after Stage 6 and before Stage 7 on the timeline.
- **The fixed trio.** Solo picks one of Kael, Soren and Chen Yue; co-op picks two different ones (`heroes: { fixed: [kael, soren, chen-yue], soloPick: true, coopPick: true }`). The unselected founder appears only in the stills and as named support on the radio; there is no AI partner. Acceptance covers 3 solo heroes and 3 pairs.
- **Ids.** The playable heroes are `kael`, `soren`, `chen-yue` in `packages/data/heroes/`; heroes and enemies are separate namespaces, so the Stage 4 enemy kits `kael`, `soren`, `chenyue` stay as they are. Hero art lives in `heroes/kael/`, `heroes/soren/`, `heroes/chenyue/` with the `HERO-` prefix.
- **Mirror match.** A playable Kael is never offered in `academy.kael-matchup` (he would fight himself).
- **Unlocks (M38d).** Clearing the Chronicle unlocks Kael in Academy Free Practice, every Remix and Random Ops, and never in Curated Missions, Story or Chapter Challenge until Stage 7 is cleared (spoiler rule Y2). Soren and Chen Yue unlock in Free Practice, every Remix and Random Ops. Before the clear the three are offered only in their own Chronicle and the Combat Lab (from M38b, when their sheets exist).
- **Access (builder).** The three are `access: wayfarer` heroes of the `road-between` package: offered in the package and the Lab, elsewhere only after the unlock fact, never in Story or Chapter Challenge, and Kael additionally never in Curated Missions before Stage 7 (M38d). Until their sheets are imported (M38b) they carry `planned: M38b` and no picker offers them, not even the Lab's.
- **Stills.** Every still shows all three founders (the canonical founding); the game lays the selected heroes' portraits and lines over them.

## 4. Route (RB §3)

Three links, six mandatory encounters, one optional branch and the boss.

| Link | Area | Encounters |
|---|---|---|
| 1 | Caravan Camp 商队营地 *Karawanenlager* | The Fee at Dawn 黎明收费 *Die Gebühr im Morgengrauen*; checkpoint |
| 2 | Meltwater Gorge 融雪峡谷 *Schmelzwasserschlucht* | Scattered Crates 散落的货箱 *Verstreute Kisten*; Rockfall Detour 落石绕行 *Umweg am Steinschlag*; The Old Arch Bridge 古拱桥 *Die alte Bogenbrücke*; checkpoint; optional branch **The Returned Fees** 退还的路费 *Die zurückgegebenen Gebühren* at the Cache Hut |
| 3 | Lantern Pass 灯台垭口 *Laternenpass* | Shelter Ambush 避风亭伏击 *Hinterhalt am Unterstand*; Hold the Lantern Post 守住灯台 *Den Laternenposten halten*; checkpoint; the boss at the Pass Gate |

Six environments: Caravan Camp, Meltwater Gorge, the Old Arch Bridge, the Cache Hut, the Lantern Pass Shelter and the Pass Gate (the approved plates and their four layers each).

## 5. The caravan

- **The truck** is the M34 moving protected unit: it advances along the road while no hostile blocks it, stops for rockfall, and can be damaged and repaired. Condition ladder **Sound → Worn → Damaged**; a Damaged truck stops until repaired by a work channel (Yao Shun's work sheet; a hero's `WORK` sheet). Repair returns it to Worn, never to Sound (the record keeps what happened).
- **The five seed crates** are M34 carried objective items (heroes carry them with the shared `CARGO` sheets, the sage crate drawn over the case). Each crate is **On the truck → Snatched → Dropped → Recovered → Delivered**, with condition **Intact → Scuffed** (a completed snatch-and-run) and **Lost** only when a Crate Lifter carries it off the route (a counted escape). The cracked crate (`crate.cracked`) is the story's crate: its cracked shell is part of the story and counts as Intact (only a completed snatch-and-run scuffs a crate).
- **Travellers** walk with the truck: Granny Hu, Lu Peng with Lu Xiao (one group), Wen Jia and Old Kang (four groups). Each is **With the caravan → Stumbled → Left behind**; a stumble (a marked racket shove, nobody hurt) can happen once per group; a group left behind when the truck leaves a link is counted. Ma Lihua and Yao Shun ride in the truck; Old Tan waits at the waystation.
- **Work channels**: rock clearing (three stones), truck repair, the Cache Hut chest (the branch).
- **Provisions** (RB-8): barley cake 青稞饼 *Gerstenfladen*, ginger-jujube tea 姜枣茶 *Ingwer-Jujube-Tee*, walnut brittle 核桃糖 *Walnusskrokant*, caravan rice parcel 商队饭包 *Reispäckchen der Karawane*; walked over when they help.

## 6. The racket (RB-12)

Lime-green shoulder cord over faded oxblood, charcoal and oatmeal. Every role surrenders, stands and is led away in group custody; nobody is hurt in a picture.

| Role | 中文 | Deutsch | Job |
|---|---|---|---|
| Pass Tout | 拦路掮客 | Passschlepper | Blocks the truck and demands the fee |
| Staff Guide | 杖手向导 | Stabführer | Staff reach; drops the existing Hiking Staff (`HIKESTAFF`) |
| Crate Lifter | 抢箱手 | Kistenräuber | Snatches a crate, runs with it, sets it down safely when interrupted |
| Whistle Spotter | 哨探 | Pfeifenspäher | A warned whistle call brings reinforcements (a sound effect, never music) |

## 7. Boss — Ren Qiao (RB-12)

**Ren Qiao** (任峭), 46, *The Pass Keeper* / 守关人 / *Die Passhüterin*: a proud former mountain guide who turned the old pass into a toll racket.

- Phase 1 *Toll of the Staff* 杖下收费 *Zoll des Stabes*: wide arcs with the long iron-shod staff; when her guard breaks, a **warned disarm** (the staff leaves her hands at a shown moment). Her staff is never picked up by a hero (RB-9).
- Phase 2 *No Guide Left* 无人带路 *Kein Führer mehr*: bare-handed, tired and stubborn.
- She is restrained alive, Chen checks her (pulse, then tea), and the Reedwater Council officer takes her (live custody, M33).

## 8. The three kits (RB-2, RB §4)

Each founder has the full playable structure of every hero (15 normals, guard, exact counter, breaker pickup, grab and back throw, withdraw-victory, three specials, one ultimate, team attacks with every partner, horse and motorbike moves) built from the Stage 4 enemy moves. Review 29 §4 names every normal, special, ultimate and mounted move in three languages; this spec adopts that table unchanged. **(builder)** The grab family, the exact counter and the team attack, which §4 does not name, take these names:

| Hero | Exact counter | Grab | Grab knee or extension | Release | Throw | Back throw | Team attack |
|---|---|---|---|---|---|---|---|
| Kael | Guard Return 护架回击 *Deckungskonter* | Collar Tie 锁颈 *Nackengriff* | Short Knee 短膝 *Kurzes Knie* | Frame Off 推架 *Abdrücken* | Lane Toss 截道摔 *Spurwurf* | Turning Clinch 转身缠摔 *Drehclinch* | Wayfarer Strike 行者合击 *Wanderschlag* |
| Soren | Parry Kick 格挡踢 *Paradetritt* | Shoulder Catch 扣肩 *Schultergriff* | Shin Check 胫挡 *Schienbeinblock* | Push Away 推离 *Wegstoßen* | Long Push 长推 *Weiter Stoß* | Pivot Throw 转体送 *Drehwurf* | Wayfarer Strike 行者合击 *Wanderschlag* |
| Chen Yue | Soft Catch 柔接 *Weiches Fangen* | Sleeve Grip 抓袖 *Ärmelgriff* | Balance Break 破势 *Gleichgewichtsbruch* | Safe Release 安全放开 *Sicheres Lösen* | Body Drop 体落 *Körperfall* | Rear Turn 后转摔 *Rückwärtsdrehung* | Wayfarer Strike 行者合击 *Wanderschlag* |

- Kael is the pressure grappler (short reach, strong single-target control, committed air moves weaker than Wind's); Soren the long-range kicker (evasive footwork, weaker up close); Chen the thrower and protector (safe throws, restraint, rescue speed). **No healing**: Chen's *Steady Hands* restrains and steadies, it never restores Health.
- Until M38b builds the Wayfarer Strike, the three use the shared team attack (*Confluence Strike*) like every hero.
- M38a writes the three hero files with these names and **placeholder balance** (copied from the closest existing structure and marked as candidates); M38b tunes them in the Lab with builder review 30's checks.

## 9. Outfits and looks (RB-7, RB-22)

One outfit each, the Stage 4 *Traveler Protector* look of the approved enemy sheets. Kael's two Store alternatives (*Road Guard*, *Chosen Road*) appear in the Wardrobe as **Coming soon** previews. The three-path tokens stay exactly as drawn; the Watch's mark (three lines joining into one) appears on the pennant, props and interface, never added to the outfits.

## 10. Wayfarer Escort Grade (RB-11)

100 points, ranks **S 90, A 75, B 60** (below B is C), no hidden timer (the active time is shown in the results).

| Category | Points | Reads |
|---|---|---|
| Caravan | 40 | Truck 15 (Sound 15, Worn 9, Damaged at the end 3) and the five crates 25 (Delivered Intact 5, Delivered Scuffed 3, Lost 0) |
| Travellers | 25 | Per group (four groups, 6.25 each as a share): With the caravan full, Stumbled half, Left behind none |
| Conduct | 25 | Live custody 12 (every racket member and Ren Qiao in custody: 12 minus 3 per member who fled, never below 0), the warned disarm respected 5 (Ren Qiao disarmed at the warned break, not knocked from her hands while she kneels), property 8 (the route and the Cache Hut: Protected full, Disturbed half, Damaged none) |
| Efficiency | 10 | Active seconds against the par (first clear about 22–28 min, replay 15–19 min): ≤ par 1 full, ≤ par 2 three quarters, ≤ par 3 half, else a quarter |

- **Caps.** A Lost crate caps A; two Lost crates or a group Left behind cap B; Damaged property caps A.
- **No grade.** Cheat-Assisted and Party Changed runs, and an invalid clear (Ren Qiao not in custody), are unranked. A Continued run is ranked (Guo, M37d, as on Stage 6 and the Vanishing Survey).
- **The branch** adds 5 leaderboard points after the rank (it never gates S).
- **Rewards.** The first A grants the **Three Paths** emblem; the first S grants the title **Keeper of the Open Road / 通途守望者 / Hüter der offenen Straße**.

All numbers are data in `packages/data/missions/roadbetween.yaml` (`grade:`), Combat Lab candidates.

## 11. Presentation (RB-14, RB-15)

- **RB-F01** (`cine.road-between.title-loop`): Lantern Pass at dawn, the unlit lantern post and the empty road, no people; 8 s seamless with its quiet wind. It loops behind the Chronicle page in the Mission Hub and the briefing; reduced motion shows its start still.
- **The Chronicle page** uses the key art `KEYART-RB-TITLE` (the three walking up the pass) as its card picture and RB-F01 as its moving background.
- **The briefing** draws over `RB-BRIEF` (the tea-stall table, the blank map, three tokens): the three links on the dashed route, the five crates and the Watch's three rules (*Posted fee only*, *Nobody left behind*, *Nobody hurt who surrenders*). The picture has no writing; the game draws every label.
- ***The First Contract*** (`cine.road-between.first-contract`, 4 start and end pairs): FC01 the room above the tea house, the fee notice pinned; FC02 Ma Lihua's request (the selected heroes' portraits and their own lines); FC03 the caravan at dawn; FC04 the fee at the bend.
- ***Nothing Taken, Nothing Owed*** (`cine.road-between.nothing-taken`, 4 pairs and the inserts): RB01 Ren Qiao assessed by Chen; RB02 the officer's handoff; RB03 the refused envelope and the bag of dried apricots (the selected heroes' portraits and lines); the inserts; RB04 the three walking on at evening.
- **Inserts** between RB03 and RB04, in this order: I01 the crates delivered (every clear), I02 the crate retied (any Scuffed crate), I03 the fees returned (the branch), I04 the first logbook (every clear), I05 the Museum token (every clear).
- No readable writing in any picture; every drawn label is in the three languages.

## 12. Audio (RB-16, RB-20)

**Family:** *Three Paths, One Road* / 三径一路 / *Drei Wege, eine Straße*. Four generations (approved 2026-12-22), with the delivered keys kept (a shift only where two cues cross-fade directly):

| Cue | States |
|---|---|
| M01 *The First Contract* | the Hub page and briefing, the opening sequence, the Caravan Camp |
| M02 *Over the Old Pass / Lantern Shelter* | the gorge and bridge (part 1), the Lantern Pass (part 2) |
| M03 *Ren Qiao · The Pass Keeper's Toll* | *Toll of the Staff*, *No Guide Left*, custody (the standalone 03A to 03C where they cut cleaner) |
| M04 *Nothing Taken, Nothing Owed* | the ending sequence, results and Museum |

Stingers under 3 s, faded, none like a warning. Coded sounds: meltwater in the gorge, wind on the pass, the camp murmur without words, the racket's whistle call (an effect, never music), plus the crate, truck, rock, repair, staff and custody effects M38b–M38d need.

## 13. Achievements, Museum and Academy (RB-19, RB-23)

- **Achievements:** The Road Between 行路之间 *Der Weg dazwischen* (clear); The Returned Fees 退还的路费 *Die zurückgegebenen Gebühren* (the branch); Clean Hands 两手干净 *Saubere Hände* (no property damage and every racket member in custody); Three Who Walk Together 三人同行 *Drei, die zusammen gehen* (a clear with each founder at least once).
- **Museum:** the contract logbook, Ren Qiao's staff, the founders' pouches, and new commentary on the Stage 4 road-guardian token (text only).
- **Academy:** the post-clear lesson *Kael's Chosen Road* in Free Practice and the Guide card *Wayfarer Watch* (the three styles).

## 14. People

Cooperative chair **Ma Lihua** (马丽华), truck driver and mechanic **Yao Shun** (姚顺), the old porter at the waystation **Old Tan** (老谭), the travellers **Granny Hu** (胡奶奶), **Lu Peng** (卢鹏) and his daughter **Lu Xiao** (卢晓), the student **Wen Jia** (温佳), the porter **Old Kang** (老康); the Reedwater Council officer is reused.

## 15. Stable ids (RB-13)

`chronicle.road-between`; cinematics `cine.road-between.first-contract`, `cine.road-between.nothing-taken`, `cine.road-between.title-loop`; branch `branch.road-between.returned-fees`; boss `ren-qiao`; provisions `barley-cake`, `ginger-jujube-tea`, `walnut-brittle`, `caravan-rice-parcel`; crates `crate.seed-1` to `crate.seed-4` and `crate.cracked`; asset ids `story.road-between.*`, `mus.road-between.*`, `sfx.rb.*`. Never renamed.

## 16. Milestones (RB-18)

- **M38a** frame: this spec, review 30, the plans; the hero data with placeholder balance; the fixed trio; the grade as tested data; the Hub Chronicle page with RB-F01; the briefing; both still sequences with the inserts; the score and stingers; coded sounds; the Phase A scale check; EN/ZH-CN/DE names.
- **M38b** the three kits in the Lab (all 303 hero sheets).
- **M38c** the racket, Ren Qiao and the caravan in the Lab.
- **M38d** the Chronicle, the unlocks and acceptance.
