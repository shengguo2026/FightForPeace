# Review 36 · Random Operations builder review (review 35 RO-28)

Date: 2026-12-30, at the start of M41. Specification:
`docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` (§5.5 with the §19 production
decisions folded in today from review 35). Companions: `docs/review/35-random-operations-production-readiness.md`
(RO-1 to RO-28, approved by Guo on 2026-12-20), `docs/review/34-stage8-builder-review.md` and
`docs/review/30-road-between-builder-review.md` (the templates for this check), `docs/review/10-combat-constitution-audit.md`,
`lessons_learned.md` (pre-flight checklist, lessons A1 to AZ9).

**Engine state.** I checked `main` at 0.40.5 after PR 162 (rules `m40f`). Every system this review leans on is on
`main` by name (lesson Q3): the wave runner with `next`, `minDifficulty`, `coop` and `substitutions`
(`enemies/encounter.ts`, `encounters/*.yaml`); the enemy roles in every kit's `profile.role`; the difficulty table
(`difficulty.yaml`); the M25 ladders and outcomes (`objectives/state.ts`), work and hostile channels
(`objectives/channels.ts` `stepChannels`, `stepHostileChannel`) and `grade100` (`objectives/grade.ts`); the M26 board
shell (`missions.yaml` `operation.defeat`, `operation.safeguard`; `operationPool()` in
`packages/platform/src/progress/missions.ts`; `OperationsScreen` in `MissionHub.tsx`); the Run Archive and its labels
(`archiveRun`, `cheat-assisted`, `continued`, `practice`, `open-loadout`); `SAFEPASSAGE` (`cheats/cheats.ts`, bit 11);
the readiness hashes (`net/snapshot.ts` `rulesHash`, `platform/net/protocol.ts` `contentHash`); the outfit rule
(`stage3Outfit` in `apps/game/src/scenes/artPlan.ts`); the weapon stance and walk table (`WEAPON_STANCE` and
`HERO_STANCE` in `packages/platform/src/assets/sprites.ts`); the title-loop component (`MissionTitleLoop`); the coded
sound kit (`sfxKit.ts`, one recipe file per family) and the score build scripts (`tools/audio/build_*_score.py`).

**Media.** Every M41 file is delivered and approved (Pictures `FightForPeace/APPROVED_VARIANTS.md`, *Random Operations*
sections of 2026-12-22 and 2026-12-25): 31 pictures, RO-F01 and four music files (M03 as `03_Until Help
Arrives_v2.mp3`; the first take is not used). Three edits were left for M41a at approval: smooth RO-F01's loop join,
limit every cue to −1 dBTP, and set M03's four Safeguard sections. Lessons recorded during M38 to M40 (AQ1 to AZ9) were
re-checked against the prompts and §19: none changes a prompt. Carried into the plans: AU1 (one runtime export
namespace, here `ops`/`Ops`/`OPS_`), AU3 (a coded sound family is letters only: `sfx.ops.*`), AY2 (a beat tracker can
lock onto two thirds of the pulse), AZ5 and AZ5b (the next-step guide in every game mode, from its first milestone).

**Result.** Random Operations is the first content that is not authored room by room. Review 35 named the generator
as the one new part; this check finds four new parts, each a small module beside an existing system:

- the **generator** (`packages/sim/src/operations/`), a pure module with its own PRNG that turns a request (seed,
  objective, difficulty, player profile, pool) into a resolved manifest of ids; it reads data, never a world;
- the **operation data** (`packages/data/operations/`): arena profiles, the enemy table, targets, caches, budgets;
- the **runtime arena built from a manifest** (M41b): the wave runner today reads a registry arena by index; an
  operation needs its waves from the manifest. One appended registry arena per operation profile, with no waves,
  carries the place and the floor, and the manifest's acts are handed to the wave runner as its waves (reading c);
- the **target with a ladder at a node** (M41c): the M25 ladders exist, but no target stands at a node of a room that
  was not authored for it.

None needs a mode-only combat fork. Fourteen checks follow. Every check passes; eleven pass with conditions that a
milestone must meet.

Four answers needed a builder reading. They are recorded here and in the plans, and none changes the approved
product:

- **(a) The enemy flags live in one table, not in each enemy file.** RO-3 asks for the flags "in every enemy file".
  The compiled kits and profiles are part of the deterministic-rules hash and of every golden replay (lesson G1), so a
  new field there would change no result but would change the hash of every peer and replay header. The flags are
  therefore one table, `packages/data/operations/enemies.yaml`, one row per kit file, compiled into their own export
  (`OPERATIONS_DATA`); a test fails when an enemy file has no row or a row names no file. `opsRole` and
  `objectiveAttacker` are derived from the kit's own `role` in code (RO-3: "derived from the role"), so they can never
  disagree with it.
- **(b) The generator fills the acts in M41a; M41b runs them.** RO-23's static check needs budgets and caps, so the
  manifest carries each act's kits and counts from the threat budget already in M41a. M41b adds what happens on the
  floor: the spawn order and lanes, the captain marker, withdrawals, intermissions and caches. A change of the counts
  in M41b bumps `generatorVersion`.
- **(c) One registry arena per operation profile.** Arena indices are saved state (lesson G1). M41b appends one arena
  per profile (`ops-arena.*`, in a new `encounters/operations.yaml` loaded after every arena of 0.40.5) with the
  source arena's width, floor band, breakables and protected scenery and no waves; the manifest's acts become its
  waves at launch. M41a adds no arena.
- **(d) An act that cannot be filled removes the arena, not the rule.** Some pools cannot field every act at every
  difficulty (the historical Stage 5 roles have no elite or commander below Extreme). The generator offers an arena
  for a category only when every act can be filled by the act's rule; it never substitutes another role. The
  validator proves that every category of every reachable pool still has at least one arena.

| # | Check | Verdict |
|---|---|---|
| 1 | The shared runtime is pinned and named | **Pass** |
| 2 | The content pool (Story, Curated, Chronicle; what never enters) | **Pass with conditions** (M41a) |
| 3 | Arena profiles as data | **Pass with conditions** (M41a data; M41b registry arenas) |
| 4 | Enemy eligibility (origin, era, story, floor, size, art) | **Pass with conditions** (M41a: reading a) |
| 5 | Seeds, the PRNG and the manifest | **Pass with conditions** (M41a) |
| 6 | Defeat acts, budgets and the captain | **Pass with conditions** (M41a composition; M41b run) |
| 7 | Caches and intermissions | **Pass with conditions** (M41b) |
| 8 | Safeguard targets, ladders and the objective channel | **Pass with conditions** (M41a choice; M41c run) |
| 9 | Responders, the extraction and failure | **Pass with conditions** (M41c) |
| 10 | Outfits, weapons and loadouts | **Pass with conditions** (M41a) |
| 11 | The Ledger, rewards and achievements | **Pass with conditions** (M41b to M41d) |
| 12 | Sharing, files and Wi-Fi | **Pass with conditions** (M41d) |
| 13 | Order lists, golden replays and the rules hash | **Pass** |
| 14 | Media, sounds, strings and the scale check | **Pass with conditions** (M41a) |

## Checks

1. **Runtime.** An operation runs on the arena engine of the Lab rooms and stages (one arena, waves, the M25 objective
   module), not on the stage journey: no beats, checkpoints only at intermissions. **Pass.**
2. **Pool.** `operationPool()` today admits cleared Story stages only and counts their camera locks. Pool v2 reads
   cleared packages: the eight stages (`storyCompleted`), the four Curated Missions and the *Road Between* Chronicle
   (a clear of its package in `profile.missions`). The signature has one bit per package in a fixed, append-only
   order (`OPS_PACKAGES`). Condition (M41a): the order is frozen in data with a test; nothing a package names enters
   before its clear; the Lab packages never enter; *The Bell Before Dawn* adds nothing (its content is Stage 5's).
3. **Arenas.** Twenty-one profiles (two per Story stage, one per mission) on delivered places with a flat floor and two
   open edges. Each names its source arena (width, floor, breakables) and its place (`bg.<place>.*`). Condition
   (M41a): every node lies on the floor band (z 640 to 980) and inside the width with a 120 px margin; the target node
   is at least 600 px from each spawn edge; the extraction node is at its edge; every place has its layers in the
   manifest; a historical profile offers only *Defeat*. (M41b): the registry arenas of reading c.
4. **Enemies.** A kit enters when its origin package is cleared, it is not story-bound, mounted or special, its era
   matches the arena's, its floor is at or below the difficulty and its body fits the arena's size limit. Condition
   (M41a): the table has a row for every kit file; every pool kit has a walk or run sheet and an exit or flee sheet in
   the manifest (lesson T1); every boss is story-bound. (M41b): every pool kit fights in a generic arena with no object
   of its home rooms (a probe per kit, lesson AB1).
5. **Determinism.** The generator imports no simulation PRNG and no time source (a test greps the module); sub-seeds
   are an integer hash of the root seed with the objective, difficulty, player profile, generator version, pool
   signature and a label per choice; the manifest holds ids only and a checksum of its canonical form. Condition
   (M41a): generating twice gives byte-identical manifests; changing the difficulty or the player profile changes the
   manifest and keeps the root seed.
6. **Defeat.** Threat costs per `opsRole` and a budget per act and difficulty are data; co-op multiplies the budget by
   1.4 (§5.5.5: 35 to 45 %). Act rules as RO-4; act 5's captain is an eligible `elite` or non-story `commander`.
   Condition (M41a): the validator checks every act against its rule, its budget and the arena's pressure cap; (M41b):
   the run, the captain marker (drawn, no sheet), withdrawals.
7. **Caches.** A menu in the intermission like the M35 Academy choice cards; ownership-aware options. Condition (M41b).
8. **Safeguard.** Eight targets with context tags; the generator chooses one whose tags meet the arena's. The ladders
   are the M25 ladders as data; the objective channel is `stepHostileChannel` aimed at the target node. Condition
   (M41a): every Safeguard profile matches at least one person and one object; (M41c): the channel, the bands, the
   stabilization, `SAFEPASSAGE` at Critical.
9. **Responders.** Presentation walkers like the M38 travellers, outside the simulation's combat. Condition (M41c).
10. **Outfits and weapons.** The outfit follows the arena's stage (base in Stage 1 and 2 places, the Stage 3 outfit
    elsewhere) and is written into the manifest. A weapon may drop only when every hero the pool can offer has its
    stance and walk sheets; the manifest lists the source arena's weapons that pass. Condition (M41a): the weapon test
    over every hero of the roster, using the sprite table the game draws with.
11. **Ledger.** `grade100` with Objective 45, Combat 25, Efficiency 20, Difficulty 10 and the Curated ranks. Condition
    (M41b Defeat half, M41c Safeguard half, M41d rewards and achievements).
12. **Sharing.** The code and file need the manifest's canonical form and the pool signature, both made in M41a.
    Condition (M41d).
13. **Order.** M41a adds no arena, weapon, enemy or hero file and changes no compiled table the rules hash reads; the
    operation data is its own export. Every golden replay keeps its hash. **Pass.**
14. **Media.** RO-F01 with a cross-faded join; the four cues limited to −1 dBTP and cut at their measured tempi into the
    fourteen states and the stingers; M03 v2's four sections; coded `sfx.ops.*` sounds and the duty-room bed with
    captions; the board background and card frames; the Phase A scale check on the six people, the two responders,
    the four objects and the transport case against Mountain's idle; strings in three languages through the
    prompt-text and harm lints. Condition (M41a).

## Not found

No question goes back to Guo. The four readings above are builder calls recorded in the M41a plan.
