# 44 · *The Road Between*: acceptance record (M38d)

**Status:** automated part complete with M38d (version 0.38.3, rules `m38d`, network protocol unchanged; every earlier
golden replay keeps its hash, only the rules label moved, and the Chronicle has its own golden replay). This record maps
the Road Between specification §3, §4, §10 to §13 to its evidence and closes builder review 30 checks 11 and 12. The
manual part (human runs solo with each founder and in co-op, two PCs, a gamepad, the score on real speakers, Ultimate
by hand) is Guo's checklist in `Guo_tests.md`, section M38d.

## 1. Configurations (§3, review 30 check 11)

| Requirement | Evidence (automated) | Manual (Guo_tests M38d) |
|---|---|---|
| Three solo founders and three pairs, every mandatory objective and the branch | `packages/sim/test/m38d.test.ts` acceptance block: the road bot (`packages/sim/test/roadBot.ts`: rock holds, crate loading at the hatch, loose crates first, repair only when the record says Damaged, the branch lane, staying with the truck) clears the Chronicle for Kael, Soren and Chen Yue alone and for all three pairs; crates delivered, Ren Qiao in custody, the branch taken | a human run with each founder, and in co-op |
| All five difficulties | Chen Yue at Easy, Hard, Extreme and Ultimate (Medium in the sweep) | Hard and above by hand |
| Standard, Cheat-Assisted, Continued, Party Changed, invalid clear | `m38d.test.ts` integrity block; `packages/platform/test/m38d.test.ts` settles each class (Standard and Continued pay and reward; Cheat-Assisted and Party Changed keep only access) | an Open Loadout run |
| Same-device and Wi-Fi co-op | same-device: the pair sweep and the solo/co-op archive counters; Wi-Fi: the record (`encodeRbRecord`) and the route record (`encodeRbRoute`) are in the snapshot and the hash, and the host's *Continue alone* marks Party Changed (`netplay.ts`, `confirmRoadSolo`) | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m38d.spec.ts` (Hub launch, *The First Contract*, the tea-stall briefing with its labels, the panel and its Wayfarer Watch button, Get Ready over RB-BRIEF, the Caravan Camp, *Nothing Taken, Nothing Owed*, the Caravan Report, back); `apps/game/src/text/strings.m38d.ts` in three languages | German keyboard, gamepad |

## 2. Content (§4, §10–§13)

| Item | Reached in |
|---|---|
| Eight beats: three links, six encounters, the branch at the Cache Hut, Ren Qiao at the Pass Gate; three checkpoints | `m38d.test.ts` data and whole-run tests; the golden replay `tests/replays/road-between-chronicle.json` (Kael and Chen Yue through the camp and the gorge) |
| The record across rooms, restores never improve it | `m38d.test.ts` record test (a room is set up from the record, `enterBeat` with a worse record) and the snapshot round trip |
| Room exits (a crate off the truck, rocks on the road, the truck short of its stop) with the reason at the exit | `m38d.test.ts` exits test; `m38View.ts` draws `m38d.exit.*` |
| Wayfarer Escort Grade, caps, branch points, Caravan Report | `stageResults` with `journey.road`; results in the e2e |
| Unlocks (Kael, Soren, Chen Yue; Kael never in Curated Missions before Stage 7), the Chronicle authenticated, the Remix open | `packages/platform/test/m38d.test.ts` unlock block (lesson AC2) |
| Four achievements, Three Paths emblem (first A), *Keeper of the Open Road* (first S) | `packages/platform/test/m38d.test.ts` |
| Museum: the logbook, Ren Qiao's staff, the fee pouches (branch), both chapters, two score entries; the Stage 4 token commentary | `packages/platform/test/m38d.test.ts`; `Museum.tsx` |
| Academy *Kael's Chosen Road* (after the clear, as Kael, no Credits), Guide card *Wayfarer Watch* (briefing and pause) | platform test; `Guide.tsx`, `Pause.tsx`, the e2e |
| Kael's *Road Guard* and *Chosen Road* as Coming-soon Store previews | `progression.yaml` (`soon`), `Store.tsx` art |
| The six places per room, music per link and Ren Qiao's phases, ambience per link | `RB_ROOM_AREA`, `roadBetweenBeatMusic`, `ROAD_BETWEEN_BEAT_LINK` |
| Suspend Stage | `SUSPEND_STAGES`; the snapshot round trip in `m38d.test.ts` |

## 3. Negative proof

| Claim | Evidence |
|---|---|
| Nobody hurt who surrenders; no healing | the racket surrenders into group custody (M38c); Chen Yue's check is an assessment only |
| No cheat rewards | settlement suppresses Credits, achievements, records and rank rewards for Cheat-Assisted and Party Changed runs (`economy.ts`, `missions.ts`, platform test) |
| No optional gate on S | the branch adds leaderboard points only |
| Earlier content unchanged | every earlier golden replay keeps its hash; arena indices append only (lesson G1) |

## 4. Deviations recorded

- The Chronicle's HUD is the M38c record panel (truck, crates, travellers, conduct); the UI-RB icon sheets are imported but not yet drawn as a strip.
- *Fled* counts a fleeing member only at the room's edge (lesson AT6).
- Three Who Walk Together counts Player 1's founder in a co-op clear.
- The e2e covers the shell path from launch to results with the dev finish; the whole route to Ren Qiao's custody is played headless by the road bot.

## 5. Open items

- Manual: everything in `Guo_tests.md` M38d.

No Critical or High defect is open in the automated part.
