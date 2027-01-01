# M41d · Random Operations records, sharing and acceptance (0.41.4)

Roadmap row M41d (expanded game modes spec §5.5 and §19.6: M41a frame and generator, M41b *Defeat*, M41c *Safeguard*,
**M41d records, sharing and acceptance**).

- **Spec:** `docs/superpowers/specs/2026-11-01-fight-for-peace-expanded-game-modes-specification.md` §5.5.6 to §5.5.8,
  §7, §10 to §15 and §19.4 to §19.5 (review 35, RO-14 to RO-18, RO-23 to RO-25).
- **Media:** the four Operations achievement icons `UI-RO-ACH` (#031, approved 2026-12-25), imported by
  `python3 tools/art/import_operations.py ../pictures/FightForPeace --only=ach` as `art/shell/icons-ach-ro.webp`; the
  six board icons (saved, code, import, regenerate) came with M41a. Nothing else new.
- **Versions:** version 0.41.4; rules id `m41d` after Guo's playtest (solid perimeter barriers,
  stepping round scenery in depth, the cache cursor on up and down; the golden replays keep their hashes); generator version stays 4, manifest schema 3; network protocol 5 (the lobby and the start
  carry an operation).
- **Starts after:** PR 167 (M41c) and Guo's go-ahead (2027-01-01: "Please start M41d.").

## Decisions (builder calls, recorded here)

1. **The share code (RO-14).** 20 Crockford Base32 characters in four groups of five, 100 bits: generator version (6),
   root seed (40), objective (1), difficulty (3), player profile (1), the board's four options (enemy source, extra
   cover, floor weapons, mounted troublemakers: 1 each), the 32-bit pool signature and a 13-bit checksum. RO-14 lists
   seed, objective, difficulty, profile, version, pool and checksum; the four options were added by Guo after review 35
   (2026-12-30) and change what is generated, so the code carries them too (builder reading). Reading forgives case,
   spaces and dashes and reads O as 0, I and L as 1. A wrong length, character, checksum or value is refused with its
   own line. `packages/sim/src/operations/share.ts`.
2. **The `.ffp-operation` file (RO-15).** JSON: format, file schema 1, generator version, the sanitized name, the code,
   the whole resolved manifest and the SHA-256 of their canonical form (a synchronous SHA-256 in
   `operations/sha256.ts`, the same in every browser and in Node). At most 64 KB. Every field is checked by type and
   range and nothing extra is allowed (`opsManifestOf`). A file of this generator version with only known ids must also
   pass the static check, which regenerates it and compares its code: a manifest edited by hand is refused even with a
   recomputed checksum.
3. **Names.** At most 32 characters; control, format, private-use and unassigned characters and `<` `>` are removed,
   spaces collapsed. Names are always drawn as text.
4. **Legacy and unknown content (§5.5.7, §12).** A code or file from another generator version is never played as it
   is: it is listed with *Made with another version* and **Create Updated Variant** makes a new copy from the same
   request under this version. Unknown ids are listed (by count on screen, never substituted); such a file can still be
   kept in Saved operations and exported.
5. **The spoiler-safe missing-content report (§19.4).** The packages an operation uses are its place's, its
   troublemakers' and its lent cover's. A package the profile has not cleared is reported as *Complete Stage N to play
   this operation* for a Story stage, or *Clear <mission> in the Mission Hub* once that mission shows on this profile's
   Hub, otherwise by the Story stage that opens it. Never an enemy, a place or a target.
6. **Saved operations (§5.5.7).** Up to 50 per profile, each with its manifest, name, source (generated, code, file)
   and date. **Save Operation** on the briefing and on the result (success or failure), then **Update Name** and
   **Save as Copy**; on the board each saved one shows its state and offers Open (or Create Updated Variant), Export
   and Delete (with a second confirming press). A saved manifest is never rewritten.
7. **Regenerate Variant.** On the briefing: another objective, difficulty or player count with the same seed, pool and
   options makes a distinct manifest.
8. **Records (§5.5.6, §7).** Every result enters the Run Archive (mode `operation`, canon `generated`) with its facts:
   code, name, seed, generator version, manifest checksum, objective, place, target, loadout category, active time,
   Health lost, defeated, surrendered and withdrawn counts, caches, Safeguard bands, warned attacks begun and stopped,
   stabilization, and whether it was shared. Replay from the archive regenerates the code and reopens the briefing only
   when the checksum matches and the profile has cleared the content. The **Operations Scoreboard** (Records) keeps one
   line per category (objective, solo or co-op, difficulty, Standard or Open); the best result of each operation is kept
   per code and loadout category, so only the same seed, version, difficulty, player profile, options and loadout
   compare (§5.5.8).
9. **Rewards (RO-17, Completion-Bound Integrity).** Completion 150 / 200 / 250 / 300 / 350 Credits (Easy to Ultimate),
   a first-clear bonus of 300 once per objective, difficulty and player count (never per seed), rank values B 50, A 100,
   S 150 paid only as the difference over the same operation's best, and bounded Hero Mastery (40 + 10 per rank step,
   against a stage clear's 100 + 25). Saving, generating, sharing and importing pay nothing; a failure or a
   Cheat-Assisted run pays nothing and keeps no record, rank or achievement (its archive entry is labelled). No clock,
   energy, daily limit or expiring bonus. Player 2's own profile records the run too; a guest keeps nothing.
10. **Achievements (RO-18).** A new *Operations* group: *The Line Held* (clear Defeat), *Help Arrived* (clear Safeguard
    with the target in its top band), *Seasoned Responders* (clear both objectives on Hard or higher; progress shows
    n/2), *Shared Duty* (clear an operation opened from a code or a file, also once it was saved). Settled by
    `recordOperationRun`, never by a stage run.
11. **Guide card (RO-25).** *Civil-Protection Operations*, in the Guide once Stage 1 is cleared: the board, both
    objectives, seeds and variants, saving, codes and files, the spoiler rule, the ledger and the rewards.
12. **Wi-Fi co-op (RO-24).** The host picks a co-op operation in the Wi-Fi lobby (the board's briefing or a saved one);
    the lobby carries the resolved manifest with its generator version, pool signature and checksum, and the start
    carries it to both games. The guest can be ready only when it has the same generator version, the manifest arrives
    intact (the same checksum and pool), every id is known, the static check is clean and its own profile has cleared
    the content (the spoiler-safe report otherwise). The difficulty is the manifest's; every playable hero may be
    picked. Each computer records its own player's result. A disconnect uses the existing restricted proxy (no despawn
    or rescaling).
13. **Without a keyboard.** The code can be typed or pasted, or picked on a character pad (32 characters, remove the
    last one, open), so a gamepad can enter one; saved operations and files need no text at all.
14. **The release validator and the acceptance sweep (RO-23).** `packages/sim/test/m41d-release.test.ts`: the static
    layer checks each manifest (the static check, generated twice, the share code regenerates it, every tenth through
    its file) over random pools and board options; the played layer runs bot operations with the aids and a stall
    detector. CI runs 1,000 manifests per category (§19.4) and no bot runs (M41b and M41c already play one per category in CI).
    `pnpm release:ops` (`tools/ops-release.mjs`) runs 10,000 per category, and `pnpm release` runs it before packing;
    `node tools/ops-release.mjs --sweep` adds 20 bot runs per category.

## Tests

- `packages/sim/test/m41d.test.ts`: SHA-256 vectors, the code's round trip for every category and option, forgiving
  reading, every single-character error caught, values, another version; Regenerate Variant; names; the file's round
  trip, its size, JSON, format, schema, checksum and shape checks, a hand-edited manifest refused, markup in names,
  unknown ids and legacy; the packages an operation uses.
- `packages/platform/test/m41d.test.ts`: saves (rename, copy, delete, the limit, reload, legacy kept, malformed
  dropped), the archive facts, the Scoreboard categories, rewards (first clear per category, rank difference only,
  failure and Cheat-Assisted pay nothing), bounded Mastery, the four achievements, the missing-content report, the
  archive replay, the Wi-Fi readiness check.
- `packages/sim/test/m41d-release.test.ts`: the release matrix (above).
- `tests/lint/m41d-text.test.ts`: every line in three languages, no harm, no key names, no content in the
  missing-content lines.
- `apps/game/e2e/m41d.spec.ts`: a code and a file played on other profiles with rewards and *Shared Duty*, a mistyped
  code, the spoiler-safe report, the Scoreboard and the archive replay.

## Not in M41d

- Any online sharing service, account or leaderboard (spec §16): codes and files travel by hand.
- A QR code or a picture of the code.
- Highlights, a Museum entry or an Academy lesson for operations (RO-25).
