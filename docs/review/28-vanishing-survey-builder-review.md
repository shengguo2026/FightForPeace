# Review 28 · *The Vanishing Survey* builder review (review 27 VS-23)

Date: 2026-12-23, at the start of M37. Specification:
`docs/superpowers/specs/2026-11-02-fight-for-peace-the-vanishing-survey-specification.md` (1.1, with the §34
production decisions of review 27). Companions: `docs/review/27-vanishing-survey-production-readiness.md` (VS-1 to
VS-25, accepted 2026-12-19), `docs/review/26-stage6-builder-review.md` and `docs/review/22-medicine-road-builder-review.md`
(the templates for this check), `docs/review/10-combat-constitution-audit.md` (M24), `lessons_learned.md` (pre-flight
checklist, lessons A1 to AM11).

**Engine state.** I checked `main` at 0.36.4 (de8f990), rules `m36a` (`packages/sim/src/replay.ts`). Every system this
review leans on is on `main`: the M34 objective items, holds and convoy (`shared/m34.ts`, `shared/m34state.ts`), the M33
live custody (`combat/custody.ts`), the M36b district (corridors, devices, Collateral Care; `shared/m36.ts`), the M36c
crew jobs and caps (`shared/m36crew.ts`) and the M36d boss gear, disarm and extraction channel (`enemies/brandt.ts`).
Unlike reviews 22 and 26 nothing here waits for an unmerged milestone, so there is no C0 runtime condition.

**Result.** Review 27 VS-23 names four parts that are new to the engine even after M34 to M36:

- the **evidence module** (inspection, one authoritative mark, verification, the Evidence Tray and its accessible
  text, the two time debits);
- **item advances across links** (counted exits, the cap of two, the Terminal Recovery Bay, next-link custody);
- **cable carts and cranes** as host-authoritative movers with previewed positions;
- the **Manifest Forger's sleeve**, an overlay on one evidence field.

Each maps onto an existing system with a small extension, and none needs a mission-only combat fork. Sixteen checks
follow. Every check passes; fourteen pass with conditions that one of the parts must meet.

Four answers needed a builder reading. They are recorded here and in the plans, and none changes the approved
product:

- **(a)** The item, decoy, civilian, property and Escape Pressure records are M25-style ladders with authority lists,
  pure functions of a run record, as the Medicine Road's Ledger (review 22 reading c) and Stage 6's ledgers (review 26
  reading a). M37a builds and tests them before any room exists.
- **(b)** A survey case is an M34 objective item that **heroes never carry**: the M34b Grab path is replaced by three
  hero holds on the item (Inspect, Mark, Tag), and only the ring's carriers move it (the M36c crew-job carrier, which
  already carries Stage 6's loads). A decoy is the same item with a different evidence record.
- **(c)** A counted advance is a carrier reaching a beat's **item exit**. It is written to the run record (not the
  world), so the next beat places the item from the record, exactly as the Medicine Road places a Displaced case at
  the next room's recovery node. Within-link relocation is a second exit kind that writes nothing.
- **(d)** The §22 grade is the shared 100-point grade (M25 `grade100`) on ranks [90, 75, 60] with the §22 caps as
  condition caps; the branch points sit beside it as leaderboard points, as Stage 6's branch bonus does.

One gap needed a builder call: the spec's "partial serial" and "controlled reference image" (§7) cannot appear in a
picture (§3.2). Spec §34.3 settles it: the six evidence fields are silhouette, seal, handles, latches, band marking and serial, the
serial plate and the reference picture are drawn by the game in the Evidence Tray, and a decoy carries the serial of
the item it imitates, so its evidence is always a shape. No question goes back to Guo.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Who can play (five heroes; the new sheets for eleven looks) | **Pass with conditions** (M37a pool; M37b sheets) |
| 3 | The manifest and the evidence record | **Pass with conditions** (M37a data; M37b holds) |
| 4 | Custody, condition and the advance rule | **Pass with conditions** (M37a ladders; M37b exits) |
| 5 | The Evidence Tray and accessibility | **Pass with conditions** (M37b) |
| 6 | Carriers, Rough Transfer and the Hook drag | **Pass with conditions** (M37b carrier; M37c roles) |
| 7 | The specialists (Case Rigger, Manifest Forger) | **Pass with conditions** (M37a sleeve ladder; M37c) |
| 8 | Civilians and Property Care | **Pass with conditions** (M37a ledgers; M37c groups) |
| 9 | Cable carts, cranes, shutters, counterweights and the lift | **Pass with conditions** (M37c) |
| 10 | The two tools | **Pass with conditions** (M37b) |
| 11 | Ivo Serrin and *The Last Cable* | **Pass with conditions** (M37c) |
| 12 | Grade and rank | **Pass with conditions** (M37a: builder reading d) |
| 13 | Checkpoints, restore, Continue and Party Changed | **Pass with conditions** (M37a merge; M37d) |
| 14 | The package, unlock, registry order and Academy | **Pass with conditions** (M37a order; M37d) |
| 15 | Media, sound and the scale check | **Pass with conditions** (M37a) |
| 16 | Deferred values stay data | **Pass** |

## 1 · The shared runtime is pinned

The mission builds on the engine at 0.36.4 (rules `m36a`). It uses these systems without changing their contracts:

| Need (spec) | Existing system |
|---|---|
| A mission of beats with exits, branches, checkpoints and results (§6, §21, §22) | M28 journey engine on arena beats; the Medicine Road (`stage/medicineroad.ts`, `stages/medicineroad.yaml`) is the nearest mission |
| A ledger record in the run, encoded only when present (§9, §21) | `RunJourney.mr` (`objectives/medledger.ts`), `RunJourney.s6` (`objectives/s6ledger.ts`); lesson P2 |
| Objective items that a hostile channel moves and a hero recovers (§9) | M34b objective items (`shared/m34.ts`, `shared/m34state.ts`: `ItemRec`, the recovery node) |
| Hero holds with progress that never resets (§8 inspection, §9 tag) | M25 holds; M34b `HoldKind` (Repair 5 … Deliver 9) |
| Enemy carriers that pick up, walk to an exit and drop when interrupted (§9, §15.1) | M36c crew jobs (`shared/m36crew.ts`: load pickup, carry, drop at a fixed marker) |
| One objective pressure event solo, two staggered in co-op; active caps (§15.3, §20) | M36c `crewVerdict` and the M36b channel budget (`WARN_SPACING`) |
| Civilians who move on once their zone is safe, no Health (§11) | M25 protected units (`objectives/units.ts`), M33b civilian zones, M36b corridors |
| Three property ledgers by incident clusters (§17) | M24 E3 breakables (`property`, `cluster`), `world.shared.incidents`, M36b Collateral Care |
| Movers and platforms that never hurt anyone (§13) | M24 E2 movers, E4 platforms (`shared/scenery.ts`) |
| A finite separate guard that must break before a phase ends (§18.1) | M24 E5 gear, M36d Brandt's shield (`require: gear`) |
| A warned disarm to a safe spot, a weapon picked up by the boss (§18.2) | M36d disarm counter (`safeDisarm`), M32a disarm to a `loose` prop |
| A one-shot warned escape the heroes interrupt (§18.3) | M36d extraction attempt (signal, run, channel, Stagger Break) |
| Live restraint, assessment and handoff; group custody (§18, §34.5) | M33a `combat/custody.ts`; group custody (lesson AA4) |
| Temporary tools with tagged uses (§16) | M24 E3 `m24-pry-bar`, M30 Hook-Opportunity tools |
| Provisions walked over (§24, §34.2) | the shared food pickup |
| 100-point grade with caps (§22) | M25 `grade100` (`objectives/grade.ts`) |
| Hub case page with a title loop, briefing, still sequences (§28) | M33c/M34a `MissionTitleLoop`, M28 still mode, M34a inserts and hero portraits |
| Guest heroes offered after their unlock (§34.1) | M33c `heroOffered`, `missionHeroes` (`progress/missions.ts`) |
| Achievements, rewards, Wardrobe previews, Museum, Chronicle (§19, §23) | M26 Hub and Run Archive, M30/M34d Wardrobe "Coming soon" |
| Academy package on course tags (§26, §34.9) | M35a/M35b courses and stage packages |

**Pass.**

## 2 · Who can play

What exists: the package's `heroes.pool` in `missions.yaml` and `missionHeroes`, which since M34a offers a listed guest
only through `heroOffered`.

**Conditions.**

- **M37a.** `curated.vanishing-survey` gains `lin-lan` in its pool. A picker test shows Lin offered only after
  `heroes.lin-lan.unlocked`, and Sheng and Liang never, solo and co-op.
- **M37b.** Every table keyed by hero for `tripod`, `tripod-walk`, `prybar`, `prybar-walk` and `inspect` is checked
  against the pickable heroes plus every guest and historical hero (lesson AA6), both outfits for the founders: eleven
  looks, 55 sheets.

## 3 · The manifest and the evidence record

**Builder reading (a), first part.** Every candidate (five genuine items, the Depot decoy and the fourteen route
decoys) follows `Unknown → Inspected → Verified`, with the player's one authoritative mark stored beside it (Marked
Genuine or Marked Decoy is the moment between Inspected and Verified: a mark verifies at once, §8). A wrong mark
verifies the true class and is recorded as wrong.

**Conditions.**

- **M37a.** The manifest is data (`packages/data/missions/vanishingsurvey.yaml`): five items with their six evidence
  fields and home links, the twelve decoy designs, the decoy instances by link with the item each imitates. A loader
  check proves that every decoy shares the imitated item's colour and differs on at least two shape fields, and a
  sleeve-eligible decoy on at least three. The ladder refuses a second inspection's facts, a second mark, a mark
  before inspection and any source but `hero`. The two time debits (wrong mark, decoy identified) are counted from the
  record, never from a clock.
- **M37b.** Inspection is a hero hold on the candidate (interruptible, no penalty, progress kept); a mark is a short
  choice after it; co-op conflicts resolve by the host's first valid input.

## 4 · Custody, condition and the advance rule

**Builder reading (c).** The item's custody (`Hostile Custody`, `Carried toward Exit`, `Dropped`, `Recovery Tagged`,
`Council Custody`), its link, its advance count and history, its Terminal Recovery Bay lock and its Station incident
are one record per item. A counted advance is written when a carrier reaches a beat's item exit; the next link's beat
places the item from the record.

**Conditions.**

- **M37a.** The ladder: an advance only from a link with an exit (Yard, Market, Incline), at most two per item; an
  item arriving at the Incline at count two is locked in the Bay and may not leave; the Station has no exit; a
  within-link relocation writes no advance. Condition falls only through `rough-transfer` (Decoy Carrier) or
  `hook-drag` (Hook Runner), at most twice, never after the tag, never for the Tablet. Nothing improves, nothing is
  destroyed, and a restore merges to the record as it is now.
- **M37b.** Exits and relocations as beat data; the advanced item replaces an authored slot (no extra wave).

## 5 · The Evidence Tray and accessibility

The Tray is UI over the evidence record: each candidate's fields as text and shape icons, the serial and the reference
picture drawn by the game, a screen-reader line per field. Reading it pauses nothing and counts no time (§8, §22).

**Conditions (M37b).** The Tray opens without pausing the simulation, its reading time is excluded from active time,
and every field has a text and a shape, never a colour alone (§28).

## 6 · Carriers, Rough Transfer and the Hook drag

**Builder reading (b).** The Decoy Carrier is an M36c crew carrier whose load is a survey case: a visible pickup
channel, a carry walk at its own pace with the case's marker above it, a fixed safe drop when interrupted.

**Conditions.**

- **M37b.** The carrier in the Combat Lab with a training actor: pickup, carry, interruption, safe drop, exit, Rough
  Transfer as a warned channel at the carry's end.
- **M37c.** The Hook Runner's drag across a tagged obstacle is a warned channel against a carried or dropped untagged
  item; neither ever leaves the screen (§15.1).

## 7 · The specialists

The Case Rigger is one local, interruptible harness channel that opens one faster route (an exit with a shorter
path). The Manifest Forger's sleeve is a two-step overlay on one evidence field of an eligible Unknown decoy.

**Conditions.**

- **M37a.** The sleeve ladder `Unsleeved → Sleeved → Removed`: only on a decoy that is Unknown and sleeve-eligible,
  never on a genuine item; inspection records the obscured field as presented; removing the sleeve reveals the field
  without counting a repeat inspection.
- **M37c.** The two never channel on one case; on Ultimate their opportunities are sequential with a neutral gap.

## 8 · Civilians and Property Care

**Conditions.**

- **M37a.** Three groups `Occupied → Evacuating → Cleared` with one Disruption each (written once, by `hostile`
  only); three property ledgers counted by player-attributed clusters (Protected 0, Disturbed 1–2, Damaged 3+).
- **M37c.** The groups on the M25 protected-unit rule (move on when their zone is safe), Pan Yue guiding them; the
  ledgers from M24 E3 `property` clusters with the §17 exemptions.

## 9 · Cable carts, cranes, shutters, counterweights and the lift

The cart is an M24 E2 mover on a fixed path with the five states of §13 as data; only a host-authoritative commit
moves it. A crane is a mover among previewed positions (lesson AK6: a step that opens later looks locked). Shutters
and counterweights are platforms and barriers that never trap. The lift is a fixed station until Ivo's attempt.

**Conditions (M37c).** No mover touches a person, a case or a sole route; every warning has a ground silhouette, a
sound, a caption and an icon; reduced motion keeps the timing.

## 10 · The two tools

**Conditions (M37b).** `surveyor-tripod` (medium durability, long reach) and `salvage-pry-bar` (high durability,
short, Guard) as M24 temporary weapons with complete routes; neither may touch evidence, condition, custody, seals,
tags or civilians (a test over every tagged use).

## 11 · Ivo Serrin and *The Last Cable*

The three phases are the shared boss rules with Brandt's gear (the Tablet case as a separate finite guard, its
condition immune), his disarm (to the floor; Ivo picks up only a Pry Bar, §34.4) and his extraction attempt (three
warned steps, each one Escape Pressure incident; the third triggers the safety brake). *Final Appraisal* is a no-reset
state with the Pry Bar or unarmed by ownership. Custody is the M33 pipeline with Deng Hao and the officer.

**Conditions.**

- **M37a.** Escape Pressure is a 0–3 count in the record, written only by `ivo`, and it never caps S (§34.4).
- **M37c.** The phases, the disarm, the lift steps, the brake, *Final Appraisal* and custody in the Combat Lab.

## 12 · Grade and rank

**Builder reading (d).** Survey Item Integrity 25 (5 / 3 / 1 per item), Custody and Recovery Efficiency 20 (minus a
fixed amount per counted advance, Station incident and Escape Pressure step), Civilian and Property Care 20 (12
civilians, 8 property), Combat and Nonlethal Mastery 25 (measured), Resource and Active-Time Efficiency 10 (active time
plus the evidence debits against a par). Ranks [90, 75, 60]. Caps: two or more resolved route or Station incidents,
two or more Scuffed items, or one incident with one Scuffed item cap A (the S rule); one Damaged item caps A; two or
more Damaged items or any Damaged property ledger cap B. Branches add five leaderboard points each after the rank.

**Conditions (M37a).** Every reachable record enumerated (each item's condition, advances and Station incident, the
civilians, the three ledgers, Escape Pressure, both branches), with the points, ranks C to S, each cap, the branch
points and the inserts checked; Cheat-Assisted, Continued and Party Changed unranked; an invalid clear (an item not in
Council Custody, a group not Cleared, Ivo not captured) has no grade.

## 13 · Checkpoints, restore, Continue and Party Changed

**Conditions.**

- **M37a.** `mergeRunSurvey`: a restore keeps the record as it is now (nothing improves, repeats or reopens; §21).
- **M37d.** The five anchors with the full snapshot of §21; Ivo restarts Phase 1 from Station Sealed; Party Changed
  withdraws the partner's tools safely.

## 14 · The package, unlock, registry order and Academy

**Conditions.**

- **M37a.** `vanishingsurvey.yaml` loads beside `medicineroad.yaml` in the generator; `encounters/lab-m37.yaml` is
  created empty and listed after `lab-m36.yaml` (lesson V3); `STAGES_AFTER_M36 = ['vanishingsurvey.yaml']` is
  reserved for M37d. The package stays `planned` until M37d, so the Hub shows the case and refuses to launch it.
- **M37d.** `launch: { stage: vanishingsurvey }`, the M36 unlock fact turned into a playable mission (lesson AC2: the
  M36 unlock test changes), `academy.vanishing-survey` on the course tags.

## 15 · Media, sound and the scale check

**Conditions (M37a).** Every story still, the briefing backdrop, VS-F01 and its start still, the five cues and their
stingers come from the approved "Use" files; the music is levelled and cut by a build script (lesson C4); the sounds
and the five ambience beds are coded recipes with captions (lesson J1) that never tell a genuine case from a decoy
before inspection; the Phase A scale check runs on the A3 anchors (#010–#020) with a line-up picture.

## 16 · Deferred values stay data

Frame data, damage, Guard, Resolve, channel lengths, warning durations, debit seconds, custody deductions, the time
par, caps, compositions, coordinates, provision values, Credits and prices are YAML values, with candidates in the
plans. **Pass.**

## Material mapping (spec to milestone)

| Spec | M37a | M37b | M37c | M37d |
|---|---|---|---|---|
| §5 availability | pool with Lin | | | unlock to play |
| §6 route | | | | five links, eight encounters |
| §7 manifest | items, fields, decoys as data | the cases in the Lab | | the Depot exercise |
| §8 evidence | ladder, debits | holds, Tray | | live |
| §9 custody, condition | ladders, advance rule | carriers, exits, tag, Bay | Rough Transfer, Hook drag | handoffs on the route |
| §10–§14 links | | | | the five links |
| §13 machinery | | | carts, cranes, lift | placements |
| §15 roster | | Decoy Carrier | six roles, specialists, caps | compositions |
| §16 tools | | Tripod, Pry Bar | | placements |
| §17 property | ledgers | | clusters, exemptions | the four links |
| §18 Ivo | Escape Pressure | | three phases, custody | the Station |
| §19 branches, Museum | branch points, inserts | | | two branches, Atlas, Museum |
| §20 solo/co-op | | budgets | budgets | 5 solo, 10 pairs |
| §21 checkpoints | merge | | | five anchors |
| §22 grade | grade, caps, branch points | | | live grade, results |
| §23 rewards | | | | achievements, emblem, colourway preview |
| §24 provisions | ids | the four items | | placements |
| §25 Highlights | | | | bookmarks only |
| §26 Guide, Academy | | | | Guide card, `academy.vanishing-survey` |
| §27 cheats | | | | cheat rules |
| §28–§29 media | loop, stills, music, sounds | | | environments, cue switching |
| §31 acceptance | | | | acceptance review |
