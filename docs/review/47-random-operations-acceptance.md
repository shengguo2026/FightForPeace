# 47 · Random Operations: acceptance record (M41d)

**Status:** automated part complete with M41d (version 0.41.4, rules `m41d`, generator version 4, manifest schema 3,
network protocol 5). Guo's playtest of 2027-01-01 changed the Safeguard and Defeat floor (solid perimeter barriers,
troublemakers stepping round scenery they walk into in depth, the cache cursor on up and down), so the rules id moved
to `m41d`; every golden replay keeps its hash, only its rules label moved. This record maps the expanded game modes specification §5.5 (with §19.4 and §19.5) and the §15 release gate,
as far as they concern Random Operations, to their evidence. The manual part (two profiles and two PCs, a gamepad,
the three languages on screen, a run of each objective by hand) is Guo's checklist in `Guo_tests.md`, section M41d.
The builder calls are recorded in `docs/superpowers/plans/2027-01-01-m41d-random-operations-records-sharing.md`.

## 1. Mode contract (§5.5)

| Requirement | Evidence (automated) | Manual (Guo_tests M41d) |
|---|---|---|
| §5.5.1 two objectives, spoiler-safe validated pool, only cleared content | M41a to M41c tests; `opsAccess` and `opsUsedPackages` (`packages/platform/src/progress/operations.ts`), `packages/platform/test/m41d.test.ts` (missing-content report) | a code from a further profile on a new one |
| §5.5.2 flow, difficulty before generation, a distinct manifest per difficulty | M41a tests; Regenerate Variant test in `packages/sim/test/m41d.test.ts` | Regenerate Variant on the briefing |
| §5.5.3 *Defeat* five acts, caches, unanimous readiness | M41b tests; the bot sweep (below) | a Defeat run |
| §5.5.4 *Safeguard* three phases, bands, one stabilization | M41c tests; the bot sweep | a Safeguard run |
| §5.5.5 co-op shared budget, separate solo and co-op records | M41b/M41c budget tests; Scoreboard categories (`opsCategory`) in the platform test | same-device and Wi-Fi co-op |
| §5.5.6 Objective-First ledger, rewards, failure and Cheat-Assisted pay nothing, the archive facts | `recordOperationRun`, `opsRunFacts`, `OPS_REWARDS`; platform test (first clear per category, rank delta only, bounded Mastery, failure and cheat withheld, every fact stored); e2e rewards panel | rewards after a win and after a failure |
| §5.5.7 Save Operation, naming, Update Name, Save as Copy, Replay Now; the code and `.ffp-operation`; exact replay with another hero set; Regenerate Variant; missing content listed; Create Updated Variant | `packages/sim/src/operations/share.ts`, `packages/platform/src/save/operations.ts`, `OpsShare.tsx`; sim and platform tests; `apps/game/e2e/m41d.spec.ts` (a code and a file played on other profiles) | save, rename, copy, export, import on a second profile |
| §5.5.8 Completion-Bound Integrity (no clock, energy or daily limit); first clear per category, not seed; comparable records only for the same seed, version, difficulty, profile and loadout | the best key `<code>|<loadout>` and first-clear key `opsFirst:<objective>.<players>.<difficulty>`; platform test (a second seed earns no second first clear) | replay the same code twice |
| §5.5.8 Seed-to-Result Validation Matrix, 10,000 manifests per category | `packages/sim/test/m41d-release.test.ts`: 1,000 per category in CI; `pnpm release:ops` ran 10,000 per category over all 20 categories clean (2027-01-01, 138 s) | — |
| §19.4 bot sweep with a stall detector | the same file with `OPS_RELEASE_BOTS`: 3 per category over all 20 categories clean; the sweep found one stall (a *Defeat · Ultimate · co-op* code where a board stack stood between the bot and the last enemy) and the test bot now walks round cover as a player does (`packages/sim/test/opsBot.ts`); `node tools/ops-release.mjs --sweep` runs 20 per category | — |
| §19.4 the share code (20 Crockford characters, seed, objective, difficulty, profile, version, pool signature, checksum) | sim test: round trip in every category and option, every one-character error caught, forgiving reading | type a code by hand and with the character pad |
| §19.4 the file (schema, generator version, manifest, name, SHA-256, 64 KB, names of 32 characters, unknown ids listed) | sim test: SHA-256 vectors, size, JSON, format, schema, checksum, shape, a hand-edited manifest refused, markup in names, unknown ids, legacy | import a file on another PC |
| §19.4 Wi-Fi readiness adds generator version, pool signature and checksum | `opsLobbyBlock` (platform test), `netplay.ts` `setOperation`, `Wifi.tsx`; `NET_PROTOCOL` 5 | a co-op operation over Wi-Fi on two PCs |
| §19.5 four achievements in an *Operations* group, one Guide card | `progression.yaml` `ach.ops.*`, the icons `icons-ach-ro.webp`; platform test (all four); `Guide.tsx` chapter `operations` | Records and the Guide |

## 2. Release gate (§15), Random Operations part

| §15.1 coverage | Evidence (automated) | Manual |
|---|---|---|
| Browsers | `apps/game/e2e/m41d.spec.ts` with the earlier M41 specs in Chromium | Guo's browser |
| Single-player, same-device and Wi-Fi co-op | bot sweep (solo and co-op); netplay lobby and start carry the operation | two PCs |
| Easy to Ultimate | the matrix and the sweep in every difficulty | Hard and above by hand |
| Standard, Open, Cheat-Assisted, Continued | Scoreboard Standard and Open lines; Cheat-Assisted withheld (platform test) | a cheat run |
| English, Simplified Chinese, German | `strings.m41d.ts`; `tests/lint/m41d-text.test.ts` (every key in three languages, no harm, no key names, no content in missing-content lines); `tests/lint/prompt-text.test.ts` | the three languages on screen |
| Keyboard-only and gamepad-only | the character pad for codes; saved operations and files need no text | a code entered with a gamepad |
| Saves, reload, migration, corruption | `normalizeOps` and `normalizeRunOps` (malformed entries dropped, legacy kept); platform test reload | reload the page after saving |
| Reward suppression, anti-farming, rank improvement, record separation | platform test | — |
| Import/export, missing content, incompatible versions, sanitized names, checksums, tampering | sim and platform tests; e2e (mistyped code, spoiler-safe report) | a file from another PC |
| Spoiler gates | the missing-content lines name a stage or a shown mission only (text lint) | — |

## 3. Playtest findings (Guo, 2027-01-01)

| Finding | Fix and evidence |
|---|---|
| In wide operation places from Stages 1 to 6 and the side modes, the floor and back wall stood still once the hero passed the middle (as Stage 7 and 8 did before M39c and M40b) | the backdrop repeat applies to every place (`arenaView.ts`); 19 of the 21 operation places were affected |
| Heroes walked through the yellow perimeter barriers | two solid surfaces with phase 2 (`OPS_PERIMETER`, `safeguard.ts`), drawn by the operations view at the same place; troublemakers walking into scenery in depth step round it (`opsStepAround`); `packages/sim/test/m41d.test.ts` walks a hero into a barrier straight and across |
| The cache menu moved with left and right | up and down (`opsHeroInput`), hints ▲ ▼; sim test and `apps/game/e2e/m41b.spec.ts` |

## 4. Blocking conditions (§15.2)

No Critical or High-severity defect is open in Random Operations. The one finding of the sweep was in the test bot,
not in the game: the enemy and the bot pressed into a solid board stack from either side, which a player walks round.
