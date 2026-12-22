# 40 · The Medicine Road: acceptance record (M34d)

**Status:** automated part complete with M34d (version 0.34.3, rules `m34d`, network protocol unchanged).
The plan asked for "the next free review number"; 28 to 38 are taken or held by the open production-readiness
series (each odd readiness review keeps the even number after it for its builder review), so this record is
filed as 40. The manual part (a human Medium run solo and in co-op, two PCs over Wi-Fi, a gamepad, the score
on real speakers, Ultimate by hand) is Guo's checklist in `Guo_tests.md`, section M34d. This record maps the
Medicine Road specification §28 to its evidence and closes the conditions of
`22-medicine-road-builder-review.md` checks 6, 7, 10 and 11.

## 1. Configurations (§28.1, §32.1)

| Requirement | Evidence (automated) | Manual (Guo_tests M34d) |
|---|---|---|
| Five solo heroes, ten unique pairs, every mandatory objective and both branches | `packages/sim/test/m34d-sweep.test.ts`: the bot (`packages/sim/test/medicineBot.ts`) clears the mission at Medium with `SAFEHEART` and `SOFTERBLOWS` (lesson AB1) for Mountain, River, Wind, Fire and Lin Lan alone and for all ten pairs, both branches completed, Luo in custody; solo runs replayed for determinism | a human Medium run solo and in co-op |
| All five difficulties solo for one hero | the same file: Fire at Easy, Medium, Hard, Extreme and Ultimate | Hard and above by hand |
| Per-beat probes without cheats | not automated as separate probes; the cheat-free part is the Lab rooms of M34b and M34c | the human run |
| Solo, same-device, local Wi-Fi | same-device co-op: the pair sweep; Wi-Fi: the stage runs on the M12/M15 lockstep with every new state in the snapshot and hash (section 5); no Wi-Fi-specific test | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m34d.spec.ts` on the CI browsers; every M34d string in three languages (`apps/game/src/text/strings.m34d.ts`), `tests/lint/catalogues.test.ts`, `tests/lint/prompt-text.test.ts` | German keyboard, gamepad |

## 2. Content (§28.2)

| Item | Reached in |
|---|---|
| Twelve beats: five links, the eight encounters, the Harrier Run corridor, Luo's two rooms | `m34d.test.ts` solo run and every sweep run (beat order checked in the route-data test) |
| Road-gang roles and Luo's three phases | the runs record `luoPhases [0, 1, 2]` and custody (`m34d.test.ts`, sweep) |
| Ledger states: Secured, Displaced, Recovered; Intact, Scuffed; repairs Completed and Interrupted; obstruction Reopened | `m34d.test.ts` (a Displaced case holds the exit and waits at the next recovery node; restore keeps every state); M34a grade table tests for every outcome |
| Inserts I01 to I05 | `m34d.test.ts` (both branches give I04 and I05; declined branches give neither) |
| Both branches, taken and declined | `m34d.test.ts` (taken; declined: Council delivery, no beacon, no parcel, nothing in the rank) |
| CP1 to CP4 and the snapshot | `m34d.test.ts` (CP1 continue, restore invariants, snapshot round trip mid-mission) |
| Rewards, achievements, Museum | `tests/media/m34d.test.ts` (first clear, branch artifacts, first A emblem, first S Wardrobe fact, first Ultimate title, never Cheat-Assisted; the four achievements read run facts) |
| B7, B8, B9 media | `tests/media/m34d.test.ts` (32 backdrop layers, card, badge, icons, artifacts, portraits, five patrol outfits); `apps/game/e2e/m34d.spec.ts` screenshots the briefing, the yard with the convoy strip and the results |

## 3. Negative proof (§28.3)

| Claim | Evidence |
|---|---|
| No case destroyed, eaten, thrown into unreachable space or lost | M34b item tests (grab-only, set down at a legal spot, the room edge sends it to the recovery node); M34d: a Displaced case blocks the exit and reappears at the next recovery node; holds and recovery nodes in front of the truck line (`m34d.test.ts`, "every hold and the truck line leave the objectives on the floor") |
| No vehicle state after the frame repair | M34b/M34c Ledger authority tests |
| No seal heals; no restore improves anything | `m34d.test.ts` (`mergeMedRoad` and the CP1 continue keep the Ledger, incidents, bikes, Luo and Highlights as they are now) |
| No score from protected people, surrendered enemies or props | the M25/M33 rules the stage engine already applies; not re-tested for M34d |
| Completable with every bike lost and every tool gone | Luo's *Road Closure Run* is fought on foot (heroes never need a bike, decision recorded in the plan); the empty-handed fallback of every clearance (M34b) |

## 4. Builder review 22 conditions

| Check | Condition | Result |
|---|---|---|
| 6 · Bike outcomes | the bike record on the route | **Met with a deviation:** the record carries each hero's exact Stability into and out of the Harrier Run corridor (`enterMedicineCorridor` / `leaveMedicineCorridor`). Luo's *Road Closure Run* is an arena with Luo mounted and the heroes on foot, so the record does not drive a second mounted section. |
| 7 · Ledger and grade | the live Ledger and grade on the route | **Met:** the run Ledger `journey.mr` is the authority; each room's ledger is a slice of it and is written back on leave; the four grade categories read `medicineInputs` (`medledger.ts`). |
| 10 · Mission package | stage file, routing (P3), registry order | **Met:** `packages/data/stages/medicineroad.yaml`, `status: available`, `launch: { stage: medicineroad }`; Hub, archive, Museum, rewards, achievements and results routed and tested; arenas and the corridor appended after the Lab rooms (`m34d.test.ts`, `packages/data/test/data.test.ts`); every golden replay keeps its hash. |
| 11 · Snapshot | four anchors, round trips, restore invariants | **Met:** CP1 to CP4 at *Tunnel Breakdown*, *Viaduct Seizure*, *Road Closure Run* and *The Roadmaster Stopped*; the run record `journey.mrd` is encoded only when present (tag 0x3d); snapshot round trip and restore tests as above. |

## 5. Release gate (§28.4)

`pnpm typecheck`, `pnpm lint` and the full Vitest run (2,355 tests) pass locally; the M34d browser test passes on
Chromium locally; CI runs every browser. Open items for later milestones: the *Medicine Road Convoy Drill*
(M35, MR-17), the Clinic Route Patrol colourway as a Store item (it is a Wardrobe preview line now), and
Bike Harrier riders in the Harrier Run corridor (it uses the existing mounted-pursuit riders).
