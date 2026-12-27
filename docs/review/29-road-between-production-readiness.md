# Review 29 · *The Road Between* and the Wayfarer Watch kits · Production Readiness (M38)

**Date:** 2026-12-20
**Reviewed:** the roadmap (M38 row: "Wayfarer Watch Chronicle and Kael's kit", M39 to M43), `docs/campaign/2026-11-03-campaign-review.md` (G7 the Chronicle, G8 the three kits), `story_line.md` (§8.6 the Wayfarer Watch and its founding, Stage 4, Stage 7 and the free-mode notes), `docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` (§5.2 Character Chronicles, §5.3 Remix), `packages/data/missions/missions.yaml` (`chronicle.road-between`, `remix.road-between`), `packages/data/heroes/` and `progression.yaml` (`academy.kael-matchup`), `lessons_learned.md` (A1 to AE1, pre-flight items 1 to 27), reviews 17, 20 and 27 (the templates for this check) and the Pictures repository (`enemies/kael`, `enemies/soren`, `enemies/chenyue`, the Stage 4 and Lin Lan prompt files, every `HERO-LIN-*` sheet).
**Verdict:** yes, it makes sense to refine M38 now, with two caveats. The art is the bottleneck of every remaining milestone, and M38 is the largest art job left before Stage 7: three new playable heroes need their whole one-outfit set (425 pictures in all, 303 of them hero sheets), and Stage 7 (M39) needs Kael's playable sheets anyway. Starting the anchors now keeps Guo's picture work ahead of the code while M34 to M37 are implemented. The caveats: (1) the 177 weapon and mount sheets are swaps of Lin Lan's sheets, and five of Lin's (Tripod, Tripod walk, Pry Bar, Pry Bar walk, Inspect, from *The Vanishing Survey*) are not drawn yet, so those 15 swaps wait for them; (2) M36 and M37 implementation lessons may still change a prompt rule, so I re-check the pre-flight list against `lessons_learned.md` before Part B starts. Unlike M34 and M37, **M38 has no specification**: the Chronicle exists only as a roadmap row, a campaign-review item and a placeholder in `missions.yaml`, and the three kits exist only as enemy behaviour in Stage 4. This review therefore proposes the Chronicle outline and the three kits itself (§3, §4) so the prompts have something to follow; the spec 1.0 is written from them at the start of M38. The proposals are recommendations for Guo to accept or change (§8). The four prompt files already use them, so a changed decision means a changed prompt before Codex starts.

---

## 1 · What is solid

- **Canon.** `story_line.md` §8.6 fixes who Kael Rell, Soren Beck and Chen Yue are after Stage 4 (no longer misled, three young martial artists who found the Wayfarer Watch, a mutual-aid escort for travellers that takes only an honest posted fee), their fighting styles (Kael pressure boxing and chain wrestling, Soren savate-style long kicks, Chen judo and first aid) and that they return as allies in Stage 7.
- **Data.** `chronicle.road-between` exists (after Stage 6, gated by Stage 6, objective escort, heroes fixed `[kael, soren, chen-yue]`, status planned, milestone M38), and so does `remix.road-between` (heroes any).
- **Looks.** Each of the three has an approved model sheet and state sheet from Stage 4 (`ENM-KAEL-SHEET`, `ENM-SOREN-SHEET`, `ENM-CHEN-SHEET` and their states, idles and walks). The playable sheets copy those looks exactly: no new design work.
- **A complete template.** Lin Lan has the whole one-outfit set (102 sheets: core kit, all weapons with walks, horse and motorbike, work, restrain, cargo, the M37 tool and inspect sheets). Every weapon and mount sheet of the three heroes is a character swap of her approved sheet (lesson AE1), the safest way through Codex.
- **Engine fit.** The Chronicle needs no new system: the moving protected unit and carried objective items (M34), work channels (M25, M34), surrender and custody (M33), branches, checkpoints and grades (M33, M34) and the Remix and free-mode pickers (M26, M33c).

## 2 · Items to decide

| # | Item | Problem | Recommendation |
|---|---|---|---|
| RB-1 | **No specification** | M38 has no spec; the Chronicle is a one-line roadmap entry. Earlier missions had an approved spec before their production review. | This review's §3 is the outline (story, route, encounters, boss, grade, rewards); at the start of M38 it becomes spec 1.0 with the decisions folded in, and the builder review follows (RB-10). If Guo prefers, I write the spec first and redo the prompts after; that costs about a week and changes little, because the art follows the outline. |
| RB-2 | **The three kits** | G8 asks for playable kits; only enemy behaviour exists. | The kits in §4: each hero gets the full playable structure every hero has (15 normals, guard, exact counter, breaker pickup, grab and back throw, withdraw-victory, three specials, one ultimate, team attack, mounted moves), built from the Stage 4 enemy moves so players recognise them. Kael is the pressure grappler, Soren the long-range kicker, Chen the thrower and protector. **No healing** anywhere (Chen's *Steady Hands* is a restraint-and-steady ultimate, never a heal), in line with the Combat Constitution. Names in three languages in §4; the balance numbers come in M38b as tested data. |
| RB-3 | **Who plays the Chronicle** | `heroes: [kael, soren, chen-yue]` with 1 or 2 players. | **Solo picks one of the three, co-op picks two different ones;** the unselected founders appear only in the stills and as named support on the radio (no AI partner). Acceptance covers 3 solo heroes and 3 pairs. |
| RB-4 | **Kael's free-mode unlock** | The roadmap says "Kael's free-mode unlock" without scope; Kael returns in Stage 7 as an ally, so he must not appear in story content before then. | Clearing the Chronicle unlocks **Kael** in Academy Free Practice (and his own lesson, RB-19), every Remix and Random Ops; **not** in Curated Missions, Story or Chapter Challenge until Stage 7 is cleared (spoiler rule Y2). **Soren and Chen Yue** unlock in Remix and Random Ops (the roadmap's "in Remix"), and I recommend Free Practice as well, because their sheets exist anyway. |
| RB-5 | **Full coverage now** | Lessons Z1 and U1: every playable needs every weapon, walk and mount sheet the pickers can offer. Remix of Stage 5 offers horses; every Remix offers weapons. | Draw the whole one-outfit set now: 101 sheets per hero, **303 in all** (126 in the Chronicle file, 177 in the second file). No hero is ever offered with a missing sheet. |
| RB-6 | **Id clash** | `kael` is already the Stage 4 enemy id and folder; the Academy has `academy.kael-matchup` (fighting enemy Kael). | Playable ids `kael`, `soren`, `chen-yue` in `packages/data/heroes/` (heroes and enemies are separate namespaces, as `lin-lan` is both); art in `heroes/kael/`, `heroes/soren/`, `heroes/chenyue/` with the `HERO-` prefix, enemy art stays under `enemies/`. A playable Kael is **excluded from `academy.kael-matchup`** (no mirror match). |
| RB-7 | **Outfits** | Campaign decision 6: one outfit per hero until every feature is finished. | One outfit each, the **Stage 4 Traveler Protector** look of the approved sheets. Kael's two Store alternatives from G8 (*Road Guard* and *Chosen Road*) appear in the Wardrobe as **Coming soon** previews (2 pictures). The Watch's mark (three lines joining into one) appears on props, the camp pennant and the interface; the heroes keep only the three-path tokens of their approved sheets and nothing is added to the outfits (RB-22). |
| RB-8 | **Pickups** | Lesson T3. | The four provisions are eaten by walking over them when they help; weapons (the Hiking Staff dropped by Staff Guides) need Grab; seed crates are carried with the M34 `CARGO` sheets. |
| RB-9 | **No new weapon** | A new hero weapon would need 14 looks × 2 sheets. | The Chronicle adds no weapon. The Staff Guides drop the existing **Hiking Staff** (`HIKESTAFF`, `HIKESTAFF-WALK`); Ren Qiao's iron-shod staff is **never** picked up by a hero (RB-12). |
| RB-10 | **Engine reuse and builder review** | The escort combines a moving truck, carried crates, travellers, work channels and a boss with a warned disarm. | Reuse M34's moving protected unit and carried items, M25 work channels, M33 surrender and custody, M36's warned boss state change. Write a builder review at the start of M38 (review 30) that maps each part to existing code and names what is new: the hero picker for a fixed trio, and the free-mode unlock rules. |
| RB-11 | **Grade** | No grade exists. | **Wayfarer Escort Grade**, 100 points: Caravan 40 (truck condition and seed crates delivered), Travellers 25 (nobody left behind or knocked down), Conduct 25 (live custody, the warned disarm respected, no property damage at the Cache Hut), Efficiency 10 (time, with no hidden timer). The A rank first grants the **Three Paths** emblem; the first S grants the title **Keeper of the Open Road / 通途守望者 / Hüter der offenen Straße**. |
| RB-12 | **Names, looks and season** | Nothing is named. | §5. Boss **Ren Qiao** (任峭), 46, *The Pass Keeper*, a proud former mountain guide who turned the old pass into a toll racket; fights with a long iron-shod staff, then with her bare hands after a warned disarm. The racket wears a **lime-green shoulder cord** over oxblood, charcoal and oatmeal (no earlier crew uses lime green). **Season:** early spring, about a year after Stage 4 and half a year before Stage 6: meltwater, last snow on the ridges, bare trees with first buds. |
| RB-13 | **Ids and folders** | Lesson T4. | `chronicle.road-between`; folders `story/roadbetween/`, `environments/roadbetween/`, `music/roadbetween/`, `enemies/renqiao/`, `enemies/passtout/`, `enemies/staffguide/`, `enemies/cratelifter/`, `enemies/whistle/`, and the `-RB-` prefix for NPCs, props, vehicles, UI and story shots; cinematics `cine.road-between.first-contract`, `cine.road-between.nothing-taken`, `cine.road-between.title-loop`; branch `branch.road-between.returned-fees`; boss `ren-qiao`; provisions `barley-cake`, `ginger-jujube-tea`, `walnut-brittle`, `caravan-rice-parcel`. All 425 Save as paths were checked: none exists in the Pictures repository or in another prompt file. |
| RB-14 | **Stills and the trio** | 22 story stills cannot cover every pick of one or two heroes. | The stills show **all three founders** (the canonical founding); the game lays the selected heroes' lines and portraits over them. Remix stays gated as Y2 requires. Nobody is hurt in any picture. |
| RB-15 | **One clip** | Guo wants one clip, the title loop; decision 5 says no clip with people. | **RB-F01**, Lantern Pass at dawn with the unlit lantern post and the empty road, no people; it loops behind the Chronicle page in the Mission Hub and the briefing. The opening *The First Contract* and the ending *Nothing Taken, Nothing Owed* are still sequences (4 start and end pairs each). |
| RB-16 | **Music** | Lesson C4: fewest generations. | **Four generations**, family *Three Paths, One Road*: *The First Contract* (F minor, 80 BPM), *Over the Old Pass / Lantern Shelter* (one piece in two parts, F minor, 112 BPM), *Ren Qiao · The Pass Keeper's Toll* (B-flat minor, 128 BPM, one long cue with fallbacks) and *Nothing Taken, Nothing Owed* (F minor to A-flat major, 72 BPM). They quote the Stage 4 Wayfarer motif and let it resolve for the first time. No Stage 4 cue is reused; stingers are cut. M38 adds the family to the music direction document. |
| RB-17 | **Movement coverage** | Lessons T1, A3, T5. | Walks for the three heroes (and the staff and cargo walks), runs and flee runs for the four racket roles, Ren Qiao's walk with and without the staff and her escorted custody walk, walks for every traveller who follows the truck, Yao Shun's work sheet, and the truck's four-frame move. Every walk carries the viewer-side swap block and the cell-4-over-cell-1 check. |
| RB-18 | **Milestone size** | M38 is one 10-week row. | **M38a** frame (spec 1.0, ids, the hero data with placeholder balance, the Hub Chronicle page, stills, loop, music, sounds; about 2 weeks), **M38b** the three kits in the Lab (all 303 hero sheets, kits, specials, ultimates, team attacks, mounts, weapons; about 3 weeks), **M38c** the racket, Ren Qiao and the caravan (four roles, the boss and custody, the truck, crates, travellers, work channels; about 2 weeks), **M38d** the Chronicle and the unlocks (three links, six encounters, the branch, checkpoints, grade, rewards, the Academy lesson, the free-mode and Remix unlocks, three languages, acceptance with 3 heroes and 3 pairs; about 3 weeks). About **10 weeks**, as the roadmap row. The roadmap now carries these four rows (M38a to M38d) with scope, test focus and estimates. |
| RB-19 | **Academy** | Each playable hero has a lesson; Kael's kit is new. | One post-clear lesson *Kael's Chosen Road* in Free Practice and a Guide card *Wayfarer Watch* (the three styles). Soren's and Chen's lessons can follow in M43's Academy polish. |
| RB-20 | **Sounds** | Lesson C5. | Coded sound recipes in M38a: meltwater in the gorge, wind on the pass, the camp murmur without words, the racket's whistle call (a sound effect, never part of the music). None needs a prompt. |
| RB-21 | **Timing** | See the verdict. | Make the media now in the order of the Codex file (Part A anchors first). Implementation starts only when Guo has delivered every M38 file and I have approved them, after M37. |
| RB-22 | **The three-path tokens** | The approved Stage 4 sheets show each founder's three-path token (three grooves branching from one point; Kael on a cord at his neck, the others at the belt), close to the Watch's new mark. | Keep the tokens exactly as drawn; the prompts name them so Codex keeps them. The Watch's mark is drawn as three lines **joining** into one (the road chosen together), so the two never get confused. |
| RB-23 | **Museum** | The Stage 4 Museum has the road-guardian token. | The Chronicle adds three entries (the contract logbook, Ren Qiao's staff, the founders' pouches) and new commentary on the Stage 4 token (text only, no new picture). |
| RB-24 | **Remix of the Chronicle** | `remix.road-between` offers any hero. | Every other hero already has the sheets the Chronicle uses (`CARGO`, `HIKESTAFF`, `WORK`, `RESTRAIN`), so the Remix needs nothing new. Any future hero weapon needs 14 looks (11 current plus the three founders). |

## 3 · The Chronicle outline (RB-1)

*The Road Between* · 行路之间 · *Der Weg dazwischen*. Early spring, a year after Stage 4. Kael, Soren and Chen Yue have just founded the Wayfarer Watch and take their first contract: escort the **Yanling Highland Growers' Cooperative** caravan (a marigold-orange truck with five seed crates, one of them a cracked shell that matters to the story, and a group of travellers walking alongside) over the old **Changling pass**, where a racket of false mountain guides demands "fees". They take only their posted fee.

| Link | Area | Encounters |
|---|---|---|
| 1 | Caravan Camp 商队营地 *Karawanenlager* | The Fee at Dawn 黎明收费 *Die Gebühr im Morgengrauen*; checkpoint |
| 2 | Meltwater Gorge 融雪峡谷 *Schmelzwasserschlucht* | Scattered Crates 散落的货箱 *Verstreute Kisten*; Rockfall Detour 落石绕行 *Umweg am Steinschlag*; The Old Arch Bridge 古拱桥 *Die alte Bogenbrücke*; checkpoint; optional branch **The Returned Fees** 退还的路费 *Die zurückgegebenen Gebühren* (Cache Hut) |
| 3 | Lantern Pass 灯台垭口 *Laternenpass* | Shelter Ambush 避风亭伏击 *Hinterhalt am Unterstand*; Hold the Lantern Post 守住灯台 *Den Laternenposten halten*; checkpoint; boss at the Pass Gate |

**Boss:** Ren Qiao (任峭), *The Pass Keeper / 守关人 / Die Passhüterin*. Phase 1 *Toll of the Staff* 杖下收费 *Zoll des Stabes* (wide staff arcs, a warned disarm when her guard breaks); Phase 2 *No Guide Left* 无人带路 *Kein Führer mehr* (bare-handed, tired, stubborn). She is restrained, Chen checks her, and the Council officer takes her.

**Racket roles:** Pass Tout 拦路掮客 *Passschlepper*, Staff Guide 杖手向导 *Stabführer* (drops the Hiking Staff), Crate Lifter 抢箱手 *Kistenräuber* (snatches crates, runs with them), Whistle Spotter 哨探 *Pfeifenspäher* (calls reinforcements; the whistle is a sound effect). All surrender, stand and are led away; nobody is hurt in the pictures.

**People:** cooperative chair **Ma Lihua** (马丽华), truck driver and mechanic **Yao Shun** (姚顺), the old porter **Old Tan** (老谭), the travellers **Granny Hu** (胡奶奶), **Lu Peng** (卢鹏) and his daughter **Lu Xiao** (卢晓), the student **Wen Jia** (温佳), the porter **Old Kang** (老康); the Reedwater Council officer is reused.

**Provisions:** barley cake 青稞饼 *Gerstenfladen*; ginger-jujube tea 姜枣茶 *Ingwer-Jujube-Tee*; walnut brittle 核桃糖 *Walnusskrokant*; caravan rice parcel 商队饭包 *Reispäckchen der Karawane*.

**Achievements:** The Road Between 行路之间 *Der Weg dazwischen*; The Returned Fees 退还的路费 *Die zurückgegebenen Gebühren*; Clean Hands 两手干净 *Saubere Hände* (no property damage and every racketeer in custody); Three Who Walk Together 三人同行 *Drei, die zusammen gehen* (clear with each founder at least once).

**Stills:** *The First Contract* 第一份契约 *Der erste Vertrag* (4 pairs, the founders take the job at dawn); the briefing; *Nothing Taken, Nothing Owed* 分文不取，两不相欠 *Nichts genommen, nichts geschuldet* (4 pairs: custody, the refused envelope and the bag of dried apricots, the caravan coming down, the three walking on) and five inserts.

## 4 · The three kits (RB-2)

All three keep the standard input layout of every hero. Each kit is built from the moves the player fought against in Stage 4.

**Kael Rell**

| Input | English | 中文 | Deutsch |
|---|---|---|---|
| neutral T, 1st hit | Measured Jab | 量步刺拳 | Gemessener Jab |
| neutral T, 2nd hit | Pressure Cross | 压迫直拳 | Druckgerade |
| neutral T, 3rd hit, finisher | Body Hook | 侧腹勾拳 | Körperhaken |
| forward + T | Lane Cutter | 截道步 | Spurschnitt |
| back + T | Shell Counter | 护壳反击 | Schalenkonter |
| up + T, anti-air | Rising Uppercut | 冲天上勾拳 | Steigender Aufwärtshaken |
| hold T, heavy | Clinch Knee | 缠抱膝撞 | Clinch-Knie |
| air T | Dropping Hammer | 落锤拳 | Fallender Hammer |
| air forward + T | Flying Shoulder | 飞肩撞 | Fliegende Schulter |
| air down + T | Collar Drag | 揪领下拉 | Kragenzug |
| ground T | Ground Control | 地面压制 | Bodenkontrolle |
| ground forward + T | Chain Roll | 链式翻滚 | Kettenrolle |
| ground back + T, wake-up | Stand-Up Frame | 撑地起身 | Aufsteh-Rahmen |
| dash T | Blitz Double | 突进抱腿 | Doppelbein-Sturm |
| low T | Low Calf Kick | 低扫小腿 | Wadentritt |
| Special | Chain Entry | 链锁切入 | Ketteneinstieg |
| Special | Pursuit Combination | 追步连击 | Verfolgerkombination |
| Special | Body Counter | 截击反制 | Körperkonter |
| Ultimate | The Chosen Road | 自择之路 | Der gewählte Weg |
| Horse and motorbike (attack, defence, special, ultimate) | Road Jab and Shoulder Check · Lean and Duck · Lane-Cut Pass · Chosen Road Ride | | |

**Soren Beck**

| Input | English | 中文 | Deutsch |
|---|---|---|---|
| neutral T, 1st hit | Lead Fouetté | 前腿鞭腿 | Vorderer Fouetté |
| neutral T, 2nd hit | Jab Cover | 刺拳掩护 | Deckungsjab |
| neutral T, 3rd hit, finisher | Long Chassé | 长距侧踹 | Langer Chassé |
| forward + T | Sliding Chassé | 滑步侧踹 | Gleitender Chassé |
| back + T | Retreat Revers | 退步反踢 | Rückzugs-Revers |
| up + T, anti-air | High Fouetté | 高位鞭腿 | Hoher Fouetté |
| hold T, heavy | Turning Chassé | 转身侧踹 | Drehchassé |
| air T | Hopping Chassé | 跃步侧踹 | Sprungchassé |
| air forward + T | Scissor Step | 剪步踢 | Scherentritt |
| air down + T | Dropping Heel | 落踵 | Fallende Ferse |
| ground T | Low Push Kick | 低位蹬踢 | Tiefer Stoßtritt |
| ground forward + T | Ankle Check | 踝部点踢 | Knöcheltipp |
| ground back + T, wake-up | Spring-Up Revers | 弹起反踢 | Aufspring-Revers |
| dash T | Low-Line Dash | 低线突踢 | Tieflinien-Vorstoß |
| low T | Low Sweep | 低扫腿 | Tiefer Fegetritt |
| Special | Long Guard | 长距守势 | Lange Deckung |
| Special | Fouetté Chain | 连环鞭腿 | Fouetté-Kette |
| Special | Withdrawal Step | 撤步守护 | Schutzrückzug |
| Ultimate | Clear Road Ahead | 前路畅通 | Freie Straße voraus |
| Horse and motorbike (attack, defence, special, ultimate) | Stirrup Flick and Shin Check · Lean Back and Tuck · Long-Line Pass · Clear Road Ride | | |

**Chen Yue**

| Input | English | 中文 | Deutsch |
|---|---|---|---|
| neutral T, 1st hit | Grip-Break Palm | 破握掌 | Griffbrecher-Handballen |
| neutral T, 2nd hit | Collar Grip | 抓领 | Kragengriff |
| neutral T, 3rd hit, finisher | Inner Reap | 大内刈 | Innere Sichel |
| forward + T | Off-Balance Step | 崩步 | Gleichgewichtsbruch |
| back + T | Hip Turn | 腰转摔 | Hüftdrehung |
| up + T, anti-air | Sleeve Lift | 提袖 | Ärmelheber |
| hold T, heavy | Shoulder Throw | 背负投 | Schulterwurf |
| air T | Dropping Grip | 落握 | Fallender Griff |
| air forward + T | Gliding Sleeve | 滑袖 | Gleitender Ärmel |
| air down + T | Landing Pin | 落地压制 | Landefixierung |
| ground T | Side Control | 侧压 | Seitkontrolle |
| ground forward + T | Hold-Down Turn | 压制翻转 | Haltegriffwende |
| ground back + T, wake-up | Technical Stand | 技术起身 | Technisches Aufstehen |
| dash T | Grip and Go | 抓握突进 | Griff im Lauf |
| low T | Foot Sweep | 出足扫 | Fußfeger |
| Special | Safe-Fall Redirect | 受身化力 | Fallschule-Umlenkung |
| Special | Rescue Step | 救援步 | Rettungsschritt |
| Special | Pinning Hold | 固技 | Haltegriff |
| Ultimate | Steady Hands | 稳手 | Ruhige Hände |
| Horse and motorbike (attack, defence, special, ultimate) | Rein-Hand Push and Sleeve Check · Lean and Tuck · Grip Pass · Steady Hands Ride | | |
## 5 · Hero coverage (RB-5)

| Sheet family | Kael | Soren | Chen Yue | File |
|---|---|---|---|---|
| Idle (anchor) | ✓ | ✓ | ✓ | Chronicle, A3 |
| Walk, run, dash, jump, 15 normals, guard, exact counter, hurt, knockdown, breaker pickup, grab, back throw, withdraw-victory, 3 specials, ultimate, team attack, expressions, portrait, select | 35 | 35 | 35 | Chronicle, B2 to B4 |
| Restrain, Hiking Staff and walk, cargo and walk, work | 6 | 6 | 6 | Chronicle, B2 to B4 (swaps of Lin) |
| 43 weapon sheets (weapons and their walks), hook rescue, rescue, inspect | 46 | 46 | 46 | Heroes everywhere |
| Horse (7) and motorbike (6) | 13 | 13 | 13 | Heroes everywhere |
| Store previews | 2 | | | Chronicle, B11 |

101 sheets per hero (plus Kael's two previews). Every sheet except the 35 core sheets per hero is a swap of the matching `HERO-LIN-*` sheet.

## 6 · Media prompt files (Pictures repository)

| File | Contents |
|---|---|
| `codex_prompts_road_between.md` | 248 pictures. Part A, 23 anchors (7 model sheets, the RB-F01 still, 9 first gameplay sheets, 6 plates); Part B the rest: 22 story, 123 hero sheets (41 per founder), 12 Ren Qiao, 17 racket roles, 10 people, 7 truck, props, food, branch and effects, 24 layers, 8 interface, 2 Store previews. |
| `codex_prompts_road_between_heroes_everywhere.md` | 177 pictures: for each founder the 43 weapon sheets, hook rescue, rescue, inspect, 7 horse and 6 motorbike sheets, all swaps of Lin Lan's. 15 of them wait for Lin's five Vanishing Survey sheets. |
| `flow_prompts_road_between.md` | RB-F01, the title loop (the only clip, RB-15). |
| `music_prompts_road_between.md` | Four generations and the stinger cut list (RB-16). |

Every walk, run, flee, carry and escorted-walk prompt carries the viewer-side swap block and ends with the cell-4-over-cell-1 check (T5). No prompt has a "Movement character" sentence or a hard attack verb (pre-flight item 27, AE1); every armed sheet names its Flow fallback. Every transparent picture asks for a fully transparent background and fully opaque figures.

## 7 · Smaller notes

- **Nobody is hurt.** No fall from the bridge, nobody under the rockfall, no traveller knocked down in a picture; Ren Qiao is shown unhurt in custody.
- **No readable writing** in any picture: the fee board, the contract, the logbook and the pennant are blank or carry only the three-line mark.
- **Phase A scale check (pre-flight 26).** M38a lists the new keys (`hero.kael.`, `hero.soren.`, `hero.chen-yue.` with every sheet, `enemy.ren-qiao.`, the four roles, `npc.` keys, the truck) and the new pickups.
- **Stage 7 reuse.** Stage 7 uses the founders as allies; their playable sheets serve as ally sprites there, so M39 needs no new founder art except story stills.
- **Unlock test.** Turning the Chronicle into the unlock source changes the free-mode picker tests (lesson AC2).

## 8 · Decision

**Accepted.** Guo approved all twenty-four recommendations, RB-1 to RB-24, unchanged on 2026-12-20, including the outline in §3, the kits in §4 and the four sub-milestones M38a to M38d of RB-18 (about 10 weeks). Guo makes all the media first (every picture in `codex_prompts_road_between.md` and `codex_prompts_road_between_heroes_everywhere.md`, the RB-F01 clip and the four music cues, each reviewed and approved by Claude); implementation does not start until every M38 media file is delivered and approved, and Guo then starts M38. At the start of M38 the decisions become spec 1.0, the builder review (RB-10, review 30) is written, and the M38a to M38d plans follow.

**Notes for the implementation phase.** (1) Start condition: every picture of both Codex files, RB-F01 and the four cues delivered and approved; the 15 founder swaps of Lin's Tripod, Pry Bar and Inspect sheets need those five Lin sheets (M37 media) first. (2) Before M38a, re-check this review and the prompts against any lessons recorded during M36 and M37, and fold them into spec 1.0. (3) Order: M38a, M38b, M38c, M38d as in the roadmap; each sub-milestone gets its own plan and test round. (4) The founders' playable sheets double as their ally sprites in Stage 7 (M39).

**Follow-up (2026-12-27, start of M38).** Spec 1.0 is `docs/superpowers/specs/2026-12-27-fight-for-peace-the-road-between-specification.md`, the builder review is `docs/review/30-road-between-builder-review.md`, and the plans are `docs/superpowers/plans/2026-12-27-m38a-road-between-frame.md` to `…-m38d-road-between-chronicle.md`. The lessons of M36 and M37 (AJ1 to AP8) change no prompt.
