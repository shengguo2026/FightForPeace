# M41a · Random Operations frame and generator: pool, generator, board, loop and music (0.41.0)

Roadmap row M41a (expanded game modes spec §19.6: M41 is built as M41a frame and generator, M41b *Defeat*, M41c
*Safeguard*, M41d records, sharing and acceptance).

- **Spec:** `docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` §5.5 and §19
  (review 35's RO-1 to RO-28, folded in today).
- **Builder review:** `docs/review/36-random-operations-builder-review.md`. Its M41a conditions are listed under
  *Review 36 conditions*.
- **Media:** Pictures `main`, `FightForPeace/APPROVED_VARIANTS.md`, *Random Operations* ("Use" files): the 31 pictures
  of `codex_prompts_random_operations.md`, RO-F01 and the four music files (M03 is `03_Until Help Arrives_v2.mp3`).
- **Versions:** version 0.41.0; the rules id stays `m40f` (nothing in a run changes).
- **Starts after:** PR 162 (the M40f follow-up) has merged and Guo has started M41a (2026-12-30).
- **Golden replays:** every one keeps its hash. No arena, kit, weapon or hero file is added, and no table the
  deterministic-rules hash reads changes (review 36 check 13).

## Why this part comes first

*Defeat* and *Safeguard* both start from the same board and the same manifest, so M41a builds everything that needs no
fight: the data the generator reads, the generator and its validator, the board from the Hub to the briefing, and the
media of the duty room. M41b then runs the five acts of a manifest and M41c its three phases.

## Decisions (builder calls, recorded here)

0. **Runtime check (review 36 check 1).** Every system review 36 names exists on `main` at 0.40.5 by name. The four
   builder readings of review 36 (a) to (d) hold for every part below.
1. **Operation data (RO-2, RO-3, RO-6, RO-7, RO-26).** `packages/data/operations/operations.yaml`, one file with five
   lists, compiled into `OPERATIONS_DATA` (its own export, outside the rules hash):
   - `packages`: the pool packages in their frozen bit order (append only): `stage1` to `stage8`, `storm`,
     `reedwater`, `medicineroad`, `vanishingsurvey`, `roadbetween`; each with the mission whose clear admits it
     (`curated.*` or `chronicle.road-between`; the stages by `storyCompleted`) and its era.
   - `arenas`: 21 profiles `ops-arena.<package>.<place>` (two per Story stage, one per mission) with `source` (the
     arena it is drawn from), `place` (`bg.<place>.*`), `width`, `objectives`, `players`, `spawn` (left and right nodes),
     `extraction` (edge and node), `target` (node), `camera`, `sizeLimit` (widest body in px), `pressureCap` (most
     enemies at once), `tags` and `targetTime` (seconds, the *Defeat* efficiency reference).
   - `enemies`: one row per enemy file (reading a): `origin`, `era`, and `exclude` with its reason where the kit never
     enters (`story` for bosses, named lieutenants and named people, `mounted`, `civilian`, `lab`, `special` for a kit
     that only carries a story item), and `floor` where its lowest authored difficulty is above Easy.
   - `targets`: the four people and four objects (`ops-target.*`), kind, tags and art key.
   - `budgets`: the threat cost of each `opsRole` (core 2, complement 3, specialist 4, elite 6), the budget of each
     *Defeat* act and *Safeguard* phase per difficulty, the co-op factor 1.4 and the count limits per act.
   `opsRole` and `objectiveAttacker` are derived from the kit's role in code: `pressure` core, `flanker` complement,
   `grappler`, `ranged`, `defender`, `objective` specialist, `elite` and `commander` elite; attackers are `pressure`,
   `flanker` and `objective` (RO-3, RO-9).
2. **Pool v2 (RO-1, review 36 check 2).** `operationPool(profile)` returns the cleared packages, their signature, the
   eligible arenas and kits, and the heroes (the existing rule: pickable heroes plus offered guests and founders). The
   M26 board's counts read it. Lab packages never enter.
3. **The generator (RO-13, review 36 check 5).** `packages/sim/src/operations/` (exports carry the `ops`/`Ops`/`OPS_`
   prefix, lesson AU1):
   - `rng.ts`: its own small PRNG (sfc32) seeded from a 32-bit FNV-1a/murmur mix of the root seed (40 bits), the
     objective, the difficulty, the player profile, `OPS_GENERATOR_VERSION`, the pool signature and a label per choice
     (`arena`, `target`, `act1` … `act5`, `phase1` … `phase3`, `weapons`).
   - `generate.ts`: `opsGenerate(request)` returns the resolved manifest: schema, generator version, root seed,
     objective, difficulty, players, pool signature, arena id, outfit, the weapons that may drop, the target id
     (*Safeguard*), and the acts (*Defeat*, five) or phases (*Safeguard*, three) as lists of `{ kit, count }` with the
     captain's kit on act 5; ids only, never indices (lesson G1). Heroes and loadout are the request's, stored beside
     the generated content (§5.5.7: another hero configuration replays the same content).
   - `validate.ts`: `opsValidate(manifest, pool)` is the static check (RO-23): every id known; the arena in the pool,
     the objective and player count supported; every kit eligible (pool, era, floor, size, not excluded); each act's
     role rule; each act within its budget and the arena's pressure cap; the target's tags meet the arena's; weapons
     allowed; the checksum. It returns the list of problems (empty when valid).
   - `manifest.ts`: the canonical form (sorted keys, no spaces) and its 32-bit checksum; M41d's SHA-256 and code build
     on it.
   An arena is offered for a category only when every act can be filled (reading d). The generator never reads a
   world, a profile or a clock.
4. **The board flow (spec §5.5.2, RO-19, RO-22).** `OperationsScreen` becomes the duty-room board over
   `UI-RO-BOARD-BG` with RO-F01 behind it (reduced motion: `KEYART-RO-CARD`), in the §5.5.2 order on one screen:
   objective (the two cards with `UI-RO-ICONS-OBJECTIVES`), players (Solo, Co-op; co-op picks the partner's local
   profile or the Guest), difficulty, heroes (one per seat, unique, from the pool's heroes) and loadout (Standard,
   Open), the seed rule (*New seed* or *Keep seed* once a seed exists) and **Generate**. The briefing is label and
   value lines (*Objective*, *Arena*, *Protect* or *Waves*, *Difficulty*, *Heroes*, *Seed*), each value a localized
   name; **Regenerate** draws a new root seed, **Back to the board** keeps it; **Start** is disabled with "Defeat
   opens in M41b" / "Safeguard opens in M41c". The root seed comes from `crypto.getRandomValues`, never the clock.
   The next-step guide line (lesson AZ5b) says what the board still needs ("Next: choose a hero for Player 2").
   Keyboard, gamepad and pointer reach every control; an axe check runs on both screens.
5. **Title loop and stills (RO-21).** `cine.operations.title-loop` is RO-F01 with its last 0.5 s cross-faded into its
   first (the join measured before and after), and `story.operations.f01-start` its start still; `ui.ro-board-bg`,
   `keyart-ro-card`, the six card frames and the icon sheets go to `art/shell/`.
6. **Music (RO-20).** `tools/audio/build_operations_score.py` writes the in-game files from the four "Use" files,
   levelled to −16 LUFS and limited to −1 dBTP (the files measured up to +0.8 dBTP), each cue at its measured tempo
   (lesson S2, AY2), keys as delivered (lesson C4):

   | Moment | Cue and state | Source |
   |---|---|---|
   | Board, briefing | ops.board.loop | M01, the quiet opening |
   | Defeat generated | ops.board.assembled (once) | M01 part 2 |
   | Safeguard generated | ops.board.assigned (once) | M01 part 3, the lift toward C and G |
   | Intermission | ops.waves.intermission | M02, the sparse first 30 s |
   | Waves 1–2, 3, 4, 5 | ops.waves.first-contact, .pressure-rising, .breakpoint, .final-wave | M02's four sections |
   | Safeguard phases | ops.help.perimeter, .threats, .hold-the-line, .extraction | M03 v2's four sections |
   | Defeat cleared, Safeguard cleared | ops.secured.field-secured, ops.secured.safe-transfer | M04's two parts |

   Stingers under 3 s, none like a warning: generated, wave start, wave cleared, cache chosen, captain down,
   stabilized, extraction complete, rank, achievement, and *Regroup and Retry* for each objective (from M02 and M03).
   `docs/production/campaign_music_direction.md` maps the two families' 14 states to these cues.
7. **Sounds (RO-27).** `packages/platform/src/media/operationssfx.ts`, coded recipes of family `sfx.ops.*` (lesson
   AU3): card pinned, generate, regenerate, briefing confirmed, wave start, wave cleared, cache chosen, the objective
   warning (the M30 interval, its own timbre), stabilization, extraction progress at each quarter, responders arrive,
   operation saved, code copied. The coded bed `amb.ops.duty-room` (rain on the window, a faint radio hiss, the lamp
   hum) plays under the board. A Lab sound group *Operations*; every sound has a caption in three languages.
8. **Strings.** `apps/game/src/text/strings.m41.ts` (EN, ZH-CN, DE): the board, the steps, the briefing labels, the
   21 arena names, the eight target names (review 35 §4, each with a fixed gender in German so no article is needed),
   the conditions, the phases, the caches, the cue names, the captions, the guide lines and the Lab labels. The harm
   lint and the prompt-text lint run over every new string.
9. **The validator in CI (RO-23).** `packages/sim/test/m41a-validate.test.ts` generates 1,000 manifests per category
   (two objectives × five difficulties × two player profiles = 20 categories) over seeded random pools that grow from
   Stage 1 alone to every package, validates each, generates each twice and compares the canonical form. The release
   script's 10,000 per category is M41d.

## Phase A scale check (lessons W2, AD1, AX1)

1. **Keys measured now:** `npc.ro-engineer.states`, `npc.ro-resident.states`, `npc.ro-courier.states`,
   `npc.ro-researcher.states` (and their walks), `npc.ro-lead.walk`, `npc.ro-medic.walk`, `npc.ro-responders.actions`,
   `npc.ro-lead.case-walk`, `prop.ro-targets-a`, `prop.ro-targets-b`, `prop.ro-field`.
2. **Targets.** The engineer about 40 and of medium height: 0.97 × Mountain's idle; the resident about 72, a little
   shorter: 0.94; the courier about 30: 1.0; the researcher about 26: 0.96; the lead 0.97 and the medic 1.0 (review 35
   RO-6, RO-8). The objects about knee height (RO-7: 0.27 to 0.3 of a hero); the transport case 0.27; the extraction
   post an adult's shoulder (0.8).
3. **The check.** The importer prints each fit; one line-up beside Mountain; findings in `tools/art/size_fixes.py`
   with comments. Every cut-out goes through the defringe pass (lesson AW5).
4. The line-up picture `docs/art/m41a-lineup.png` is a numbered step in `Guo_tests.md` M41a.

## Review 36 conditions met here

- Check 2: the frozen package order, pool v2, nothing before its clear.
- Check 3: the 21 profiles and their node checks.
- Check 4: the enemy table, the art check, every boss story-bound.
- Check 5: the PRNG, the sub-seeds, no time source, twice-identical manifests.
- Check 6 (composition): the act rules, budgets and caps in the validator.
- Check 8 (choice): every Safeguard profile matches a person and an object.
- Check 10: outfits and the weapon test.
- Check 14: media, sounds, strings and the scale check.

## Tests

- **`packages/sim/test/m41a.test.ts`:** the PRNG's sequence, the sub-seed hash, the act rules on hand-made pools,
  the derivations of `opsRole` and `objectiveAttacker`, reading d (an arena that cannot fill act 5 is never offered),
  the canonical form and checksum, a manifest of ids only; the module imports no time source and not `math/rng`.
- **`packages/sim/test/m41a-validate.test.ts`:** the CI matrix of decision 9.
- **`packages/platform/test/m41a.test.ts`:** the frozen package order, pool v2 on fixture profiles (Stage 1 only, every
  stage, every package, a Curated clear without its stage), the M26 counts, the guest and founder heroes.
- **`tests/media/m41a.test.ts`:** every arena place has its layers; every pool kit has a walk and an exit sheet; every
  allowed weapon has a stance and a walk for every hero; every target's art key exists; every cue, stinger and sound
  id exists with a caption; the loop and its still.
- **`tests/lint/m41-text.test.ts`:** every new string in three languages; the harm and prompt-text lints.
- **`apps/game/e2e/m41a.spec.ts`:** from the Hub to the board to a briefing for both objectives, solo and co-op, every
  difficulty; *Keep seed* gives the same briefing; another difficulty with the kept seed gives another; keyboard and
  gamepad; the axe check.

## Left for M41b to M41d

- **M41b:** the registry arenas (reading c), the five acts on the floor, the captain, withdrawals, intermissions and
  caches, co-op split pressure, the *Five Waves* states, the Defeat half of the ledger, the guide in the arena.
- **M41c:** the targets at their node, the warned objective channel, the phases, the stabilization, the responders, the
  failure, `SAFEPASSAGE`, the *Until Help Arrives* states, the Safeguard half of the ledger.
- **M41d:** saving, the code and the file, variants, the archive and scoreboard, rewards, achievements, the Guide
  card, Wi-Fi readiness, the release validator and the bot sweep, acceptance.
