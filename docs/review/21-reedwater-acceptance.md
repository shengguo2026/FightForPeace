# 21 · No Escape at Reedwater: acceptance record (M33c)

**Status:** automated part complete with M33c (version 0.33.2, rules `m33b`, network protocol
unchanged apart from the optional `mission` field in the lobby and start messages). The plan
called this review "20"; `20-medicine-road-production-readiness.md` already holds that number,
so it is filed as 21. The manual part (a human Medium run solo and in co-op, two PCs over Wi-Fi
in a Curated Mission with Lin, a gamepad, a German keyboard, the RW-F01 loop and the score on a
real screen and speakers, the Lab screenshot of Lin's new sheets) is Guo's checklist in
`Guo_tests.md`, section M33c. This record maps the Reedwater specification §30
(Warrant-to-Archive acceptance matrix) and §33.2 (Done) to their evidence, as
`18-stage5-acceptance.md` did for Stage 5.

## 1. Configuration coverage (§30.1)

| §30.1 requirement | Evidence (automated) | Manual (Guo_tests M33c) |
|---|---|---|
| Five solo heroes, ten co-op pairs | `packages/sim/test/m33b-run.test.ts`: the bot clears the mission on Medium and Ultimate solo with each founder and Lin and with Lin and River together; the hero rule (any founder or Lin, guest): `packages/platform/test/m33b.test.ts`, `m33c.test.ts` | a human Medium run solo and in co-op |
| Easy to Ultimate | populations per difficulty (17 / 23 / 26 / 28 / 31): `packages/sim/test/m33b.test.ts`; bot runs on Medium and Ultimate: `m33b-run.test.ts` | Hard and above by hand |
| Standard, Open, Assisted, Cheat-Assisted | Lin's unlock is written by any valid clear, Cheat-Assisted included, once: `packages/platform/test/m33b.test.ts` | — |
| Solo, same-device, local Wi-Fi | same-device: either profile's unlock counts for the pool (`packages/platform/test/m33c.test.ts`); Wi-Fi: the lobby now opens the curated stage missions and carries the mission id, so a guest is offered only there (`apps/game/src/net/netplay.ts`) | two PCs with Lin |
| Browsers, keyboard and gamepad, EN / zh-Hans / DE | e2e on Chromium (two shards), Firefox and WebKit; `tests/lint/prompt-text.test.ts`, `tests/lint/catalogues.test.ts`; every M33c string in three languages (`apps/game/src/text/strings.m33c.ts`) | German keyboard, gamepad |
| 60 FPS target, identical simulation at 30 | fixed-step simulation; M33c changes presentation, offers and media only; every golden replay keeps its hash | a look on the PC |

## 2. Functional coverage (§30.2)

| §30.2 requirement | Evidence |
|---|---|
| Eight asset and eight zone combinations, 64 graded sets | `packages/sim/test/m33b-grade.test.ts` (all 64 sets and the boundary cases) |
| Branches, custody targets, attribution | `packages/sim/test/m33.test.ts` (live custody, group custody, Ledger moves), `m33b.test.ts` (the deck records four custodies and the evidence) |
| Tool lifecycle and provisions | `packages/sim/test/m33.test.ts` (Custody Arsenal), `m33b.test.ts` (tools and provisions per room) |
| Cassian's transitions, gate, custody | `packages/sim/test/m33.test.ts` (*Mounted Toll Run*, deck withdrawal and resume, the one gate attempt, custody) |
| CP1 to CP4, restore, snapshot | `packages/sim/test/m33b.test.ts` (a restore never improves the Ledger; deterministic across a snapshot) |
| Grade caps, achievements, rewards once; Lin's guest, unlock and uninstalled states | `packages/platform/test/m33b.test.ts` (rewards, eight achievements, the unlock fact once); `packages/sim/test/m33c.test.ts` (`heroOffered` for all four §6.2 states in every mode); `packages/platform/test/m33c.test.ts` (Free Practice only after the unlock; every Curated Mission and Remix once unlocked, a Chronicle never; nothing when the package is not installed; the Random Operations pool) |
| Museum, Academy, package lifecycle | Museum: the record, the artifacts and four score entries (`m33b.test.ts`, `m33c.test.ts`); Academy: Free Practice offers Lin after the unlock (`m33c.test.ts`); the browser test clears the mission and finds Lin in the *Storm over Qinglan* set-up (`apps/game/e2e/m33c.spec.ts`) |
| Lin drawn everywhere (decision 5) | `packages/platform/test/m33c.test.ts`: every non-provision weapon has Lin's own stance and walk with no picture over her idle, every action in three phases, both mounts in every slot and rider state; the Phase A scale check is in the PR and in `lessons_learned.md` AC |
| Captions, reduced motion | every stinger has a caption (`m33c.caption.*`); RW-F01 falls back to its start still with video off, stills-only cinematics or reduced flashing (`apps/game/e2e/m33c.spec.ts`) |

## 3. Media (decisions RW-6, §34.6)

| Item | Evidence |
|---|---|
| Score | four cues, thirteen sections and five stingers built by `tools/audio/build_reedwater_score.py`, all in the manifest (`m33c.test.ts`); the director plays *Before the Bell* on the mission menus, *Close the Crossing* through links 1 to 4, *Tollmaster's Last Run* through Cassian's phases and custody, *Passage Restored* on the results (`apps/game/src/media/director.ts`) |
| Stingers | fired once on each Ledger, zone, custody and gate transition (`reedwaterStingers`, `m33c.test.ts`) |
| RW-F01 | the approved loop with its sound behind the case page and the set-up (`apps/game/e2e/m33c.spec.ts`) |

## 4. Negative proof (§30.3)

| §30.3 negative | Evidence |
|---|---|
| No civilian or key-target death | Health 0 never completes custody and a key target waits (`m33.test.ts`) |
| No repeated or stacked consequence | a reserved consequence is consumed once (`m33.test.ts`, `m33b-run.test.ts`) |
| No restore improvement | CP1 restore never improves the Ledger (`m33b.test.ts`) |
| No repeated Lin or reward grant | the unlock fact is written once; first-clear, A and S rewards once (`m33b.test.ts`) |
| No Lin requirement | the founders clear the mission alone (`m33b-run.test.ts`); Lin is offered, never required, and never in Story Mode (`m33c.test.ts`) |
| No colour, audio or motion dependency | stinger captions; still fallback for RW-F01; Ledger and zone states carry icons and text (M33a) |

## 5. Definition of done (§33.2)

All Confirmed contracts run through shared systems and data (M33a, M33b); the solo, co-op,
difficulty, accessibility and localization paths pass automatically; the 64-set matrix and the
negative proofs pass; rewards, the unlock, checkpoints and replays are idempotent and
deterministic; the media is delivered from the approved sources. Open for Guo: the human runs,
the two-PC Wi-Fi test and the look and sound on the PC (Guo_tests M33c). No Critical or High
defect is known.
