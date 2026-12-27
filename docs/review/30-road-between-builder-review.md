# Review 30 · *The Road Between* builder review (review 29 RB-10)

Date: 2026-12-27, at the start of M38. Specification:
`docs/superpowers/specs/2026-12-27-fight-for-peace-the-road-between-specification.md` (1.0, written from review 29).
Companions: `docs/review/29-road-between-production-readiness.md` (RB-1 to RB-24, accepted 2026-12-20),
`docs/review/28-vanishing-survey-builder-review.md` and `docs/review/22-medicine-road-builder-review.md` (the templates
for this check), `docs/review/10-combat-constitution-audit.md`, `lessons_learned.md` (pre-flight checklist, lessons A1 to
AP8).

**Engine state.** I checked `main` at 0.37.3 (7a93b90), rules `m37d`. Every system this review leans on is on `main`:
the M34 clinic truck and its Four-Part Ledger (`objectives/convoy.ts`, `shared/m34.ts`), the M34 objective items and
holds, the M25 work channels (`objectives/channels.ts`), the M33 live custody (`combat/custody.ts`), the M36d warned
disarm (`enemies/brandt.ts`), the M33a guest-hero offer rules (`combat/roster.ts` `heroOffered`), the M32c `soloPick`
fixed roster (`platform/progress/missions.ts` `missionHeroes`) and the M25 100-point grade (`objectives/grade.ts`).

**Media.** Every M38 file is delivered and approved (Pictures `FightForPeace/APPROVED_VARIANTS.md`, *The Road Between*
sections of 2026-12-21 and 2026-12-22, the heroes-everywhere section, RB-F01 and the four cues), so review 29's start
condition holds. Lessons recorded during M36 and M37 (AJ1 to AP8) were re-checked against the prompts and the spec: none
changes a prompt; AN1 (shared romanized names), AP3 (an after-clear package needs its own gate), AP6 (label keys built
from data need a test over the data) and AP8 (a fix that names one stage) are carried into the plans below.

**Result.** Review 29 RB-10 named two parts new to the engine; this check finds three:

- the **hero picker for a fixed trio** (solo one of three, co-op two different ones): `missionHeroes` knows `fixed`
  (solo the first, co-op the first two) and `soloPick` (solo any one), not a co-op choice;
- the **founders' offer rule** (offered in their Chronicle and the Lab; after the clear in Free Practice, Remix and
  Random Ops; Kael never in Curated Missions, Story or Chapter Challenge before Stage 7): close to the guest rule but not
  equal to it (a guest is offered in Curated Missions once unlocked);
- the **truck as an escort with its own condition and travellers walking with it**: the M34 clinic truck already drives,
  waits, regroups and has a ledger condition, but it has no crates on its bed and no walking group.

Each maps onto an existing system with a small extension; none needs a mission-only combat fork. Fourteen checks follow.
Every check passes; twelve pass with conditions that a milestone must meet.

Three answers needed a builder reading. They are recorded here and in the plans, and none changes the approved product:

- **(a)** The founders are a new hero access, `access: wayfarer` with `package: road-between`, beside `historical` and
  `guest`. `heroOffered` gains the rule; every picker already asks `heroOffered` instead of reading `access` (M33a), so
  no picker changes except the Lab's, which listed every hero directly.
- **(b)** Until a hero's sheets are imported, its file carries `planned: <milestone>`: the hero is in the roster (its
  index is fixed now and never moves, lessons G1, K1) but no picker offers it, not even the Lab's, and the art,
  move-list and coverage tests skip it. M38b removes the field.
- **(c)** The escort's records (truck condition, the five crates, the four traveller groups, the racket's custody, the
  warned disarm, property and the branch) are M25-style ladders with authority lists, pure functions of a run record,
  as the Medicine Road's Ledger and the Vanishing Survey's records are. M38a builds and tests them before any room
  exists; M38c writes them from the arena and M38d carries them in the run.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | Who can play (the fixed trio; the picker) | **Pass with conditions** (M38a `coopPick`) |
| 3 | The founders as heroes (ids, roster order, access, planned) | **Pass with conditions** (M38a data; M38b sheets) |
| 4 | No mirror match in `academy.kael-matchup` | **Pass with conditions** (M38a) |
| 5 | The kits (structure, no healing, names) | **Pass with conditions** (M38a names; M38b balance) |
| 6 | The truck, the crates and the travellers | **Pass with conditions** (M38a ladders; M38c arena) |
| 7 | The racket roles and their custody | **Pass with conditions** (M38c) |
| 8 | Ren Qiao and the warned disarm | **Pass with conditions** (M38c) |
| 9 | Work channels (rocks, repair, the chest) | **Pass with conditions** (M38c) |
| 10 | Grade and rank | **Pass with conditions** (M38a: builder reading c) |
| 11 | Checkpoints, restore and Party Changed | **Pass with conditions** (M38d) |
| 12 | Unlocks and spoiler gating | **Pass with conditions** (M38a rule; M38d facts) |
| 13 | Order lists and golden replays | **Pass** |
| 14 | Media, sounds and the scale check | **Pass with conditions** (M38a) |

## Checks

1. **Runtime.** No new runtime: the Chronicle runs on the stage engine like the Vanishing Survey (M37d), with the M34,
   M33 and M36 systems as they are. **Pass.**
2. **Picker.** `heroes: { fixed: [kael, soren, chen-yue], soloPick: true, coopPick: true }`. `coopPick` (new) makes
   `missionHeroes` return no fixed seats and the three as eligible for two players, who choose two different heroes (the
   picker already refuses a hero twice). Condition (M38a): the loader allows `coopPick` only with `fixed` and three or
   more heroes; a test covers solo 3 and co-op 3 pairs; the package stays `planned` until M38d.
3. **Roster.** `kael.yaml`, `soren.yaml`, `chen-yue.yaml` are appended to `ROSTER_ORDER` after `lin-lan.yaml` (indices
   7, 8, 9), so every earlier index and every golden replay hash stays. Enemy kits `kael`, `soren`, `chenyue` are a
   separate namespace. Condition (M38a): `access: wayfarer` needs `package`; `planned` hides the hero from every
   picker, including the Lab, and the coverage tests skip a planned hero (M38b removes it, lesson AP4: the removal is a
   test that fails while any founder is still planned after M38b's import).
4. **Mirror match.** `academy.kael-matchup` gains `excludeHeroes: [kael]` (a new route field; `exclude` alone is taken
   by nothing, lesson AO1 checked). `lessonHeroes` drops the listed heroes. Condition (M38a): a test with Kael
   unlocked.
5. **Kits.** Each file has the full structure of a hero (the 15 normals, exact counter, three specials, ultimate, grab
   family, team attack) with review 29 §4's names and the spec §8 names for the parts §4 left open. Balance is a
   placeholder copied from one existing kit for all three (Lin Lan's: the newest hero, already a 27-action
   structure with the grab family and the shared Confluence Strike team attack, so the three files differ only in
   names and body width) and marked as candidates; M38b gives Kael pressure, Soren reach and Chen control. Condition (M38b): no action restores Health; the Combat
   Constitution audit's checks run on the three kits.
6. **Caravan.** The truck is the M34 clinic truck (driving, waiting, regrouping, a condition in the ledger, changed only
   by a designated warned action); the crates are M34 objective items carried with `CARGO`; travellers are M25 escort
   walkers following the truck (Medicine Road Ma Kun template). Condition (M38a): the ladders and authority lists;
   (M38c): the truck states and the travellers in the arena.
7. **Racket.** Four roles on the existing enemy AI with M33 surrender and group custody; the Crate Lifter is the M34
   case snatcher (`casesnatch` template); the Whistle Spotter's call is a warned summon like Stage 6's caller.
   Condition (M38c): every role surrenders and is led away; nobody is hurt in a picture.
8. **Ren Qiao.** Two phases on `enemies/boss.ts`; the warned disarm reuses Brandt's counter (the weapon lands at a safe
   distance), with a flag so the staff can never be picked up by a hero (RB-9). Condition (M38c): the disarm is warned
   and the record notes whether it came at the warned break.
9. **Channels.** Rock clearing (three stones), truck repair and the Cache Hut chest are M25 channels. Condition (M38c).
10. **Grade.** The shared `grade100` on ranks [90, 75, 60] with the spec §10 caps as condition caps and the branch
    points beside it. Condition (M38a): the outcome enumeration test over every reachable fact set.
11. **Checkpoints.** Three checkpoints and a snapshot; a restore never improves the record (the Vanishing Survey
    merge). Condition (M38d).
12. **Unlocks.** `heroOffered` for `wayfarer`: `lab` and `package` always (unless planned); `story`, `challenge` never;
    `academy`, `remix`, `random`, `wifi`, `ordinary` once `heroes.<id>.unlocked` is on the profile; `curated` once
    unlocked and, for Kael, once Stage 7 is cleared (the fact `stage7Cleared`). Condition (M38a): the rule and its test;
    (M38d): the Chronicle clear writes the three unlock facts, and the picker tests change (lesson AC2).
13. **Order.** M38a adds no arena; the Lab rooms of M38b and M38c go into a new `encounters/lab-m38.yaml` loaded after
    `vanishingsurvey.yaml`, so every arena of 0.37.3 keeps its index. **Pass.**
14. **Media.** Stills, inserts, briefing, key art and RB-F01 from the "Use" files; the score from the seven approved
    music files at −16 LUFS with every stinger under 3 s; coded sounds with captions; the Phase A scale check on the
    A3 anchors (the three founder idles at their Stage 4 enemy height: Kael 315 px, Soren 312 px, Chen 296 px drawn;
    Ren Qiao, the four roles and the truck). Condition (M38a).

## Not found

No question goes back to Guo. The only open product detail, the names of the grab family, exact counter and team
attack, is a builder call recorded in spec §8.
