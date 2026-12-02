# 16 · Stage 4 (The Weight of Inheritance): acceptance record (M31c)

**Status:** automated part complete with M31c (version 0.31.2, rules `m31b`, network protocol 3).
The manual part (two real PCs over Wi-Fi with shared aids, a real gamepad, a German keyboard,
a human Medium run, a look at Hard and above, the stills and score on a real screen and
speakers) is Guo's checklist in `Guo_tests.md`, section M31c. This record maps Stage 4 spec
§21 (Evidence-to-Archive Acceptance Matrix) to its evidence and closes the M31c conditions of
the builder review (`15-stage4-builder-review.md`, checks 6 and 7), as `12-stage3-acceptance.md`
did for Stage 3.

## 1. Coverage matrix

| §21 requirement | Evidence (automated) | Manual (Guo_tests M31c) |
|---|---|---|
| All four heroes solo and six unique pairs | `packages/sim/test/m31c-paths.test.ts` with `m31b-journey.test.ts`: every hero alone and all six pairs clear Stage 4 on Medium without cheats; Easy solo and co-op in `m31b-journey.test.ts` | human Medium run |
| Every difficulty; Standard / Open / Assisted / Cheat-Assisted / Continued | populations and provisions per difficulty: `packages/sim/test/m31b.test.ts`; Assisted aids and their effects: `m31b.test.ts` (sim), `packages/platform/test/m31b.test.ts` (records kept apart, each aid blocks the achievement it names); Cheat-Assisted completes without a grade: `m31b.test.ts`; continues and restarts are used by every bot path | Hard and above by hand |
| Keyboard, gamepad, hot-seat, local Wi-Fi | prompts: `tests/lint/prompt-matrix.test.ts`, `tests/lint/prompt-text.test.ts` (Stage 4 catalogues included); hot-seat pairs in the bot paths; Wi-Fi: protocol 3 carries the aids (`packages/platform/test/m31c.test.ts`), the lobby clears readiness when the host changes an aid (`apps/game/src/net/netplay.ts`) | Wi-Fi with two PCs, gamepad |
| 60 FPS target, 30 FPS minimum, no simulation difference | fixed-step simulation independent of frame rate (`packages/sim/test/fixedStep.test.ts`); the Stage 4 backdrops load lazily per area (no preload growth) | a look on the PC |
| Every evidence, protected-actor, recorder, branch, vehicle, weapon, resource, checkpoint, rival and Kael state | `packages/sim/test/m31.test.ts` (each state in its Lab room), `m31b.test.ts` (breaches, disruptions, recorder outcomes, withdrawals, grade caps, checkpoint restores), the bot paths (every clear ends with the originals in custody, the three mandatory groups cleared, both rivals withdrawn, Kael captured, the Stage 5 card) | — |
| Grades, caps, achievements, rewards, wardrobe reveals, Museum, ledger | grade and caps: `m31b.test.ts`; achievements and rewards once: `packages/platform/test/m31b.test.ts`; Store previews (eight, Coming soon), Museum pictures, chapters, cues and pieces (the token and recorder only through their branches), the dossier page: `packages/platform/test/m31c.test.ts`; Records shows the Verified Passage emblem | Museum and Store by hand |
| Crash, reload, reconnect, backup/import, migration | unchanged save format (`stateFormat` 19); checkpoint restores and snapshots: `m31b.test.ts`; rejoin through the M15 path (protocol bump only adds the optional aids) | — |
| EN, zh-Hans, DE; captions; non-color cues; Assisted options | `tests/lint/catalogues.test.ts` (every key in all three languages), `tests/lint/m31c-text.test.ts` (every Stage 4 line, speaker and cue title translated; Guide title in the agreed names), `tests/lint/localization-qa.test.ts`; every scene has subtitles and a transcript; the stills are the fallback for both clips | German and Chinese run |
| Guide, Academy, wardrobe, cinema, transcript, music, SFX | `apps/game/e2e/m31c.spec.ts` (opening chapter, the briefing's *Protect the Chain* button into the Guide, the two ending chapters, the Museum); `packages/sim/test/m31c-lesson.test.ts` (the Academy goals escape and breaker; both routes complete); every Stage 4 picture, clip, backdrop, cue and stinger is in the manifest (`packages/platform/test/m31c.test.ts`); SFX keep the coded Stage 3 recipes (no Stage 4 recordings were delivered) | stills and score by ear and eye |

## 2. Negative proof

| §21 negative | Evidence |
|---|---|
| Permanent mandatory-evidence loss or civilian death | the originals have no destroyed or missing state; protected people have no Health (`m31.test.ts`); every bot clear ends with the originals in custody and the groups cleared |
| Hidden or unwarned objective change | every hostile channel has a tell; the Guide chapter explains every state; captions for every story moment (M31b) |
| Route, branch, vehicle, custody, checkpoint or co-op softlock | the bot paths take and skip both branches, ride the broken road solo and in co-op, and restart from checkpoints; rider passes are bounded (lesson R2) |
| Infinite combo, unavoidable grapple, unreadable Kael action, scripted Kael loss | `m31.test.ts`: Kael's holds always let go, custody only through the legal defeat; Combo Breaker trained in the Kael Matchup Lab |
| Restore improvement, reroll, duplication, repeated reward, score farming | `m31b.test.ts` restores of CP1–CP5; rewards granted once (`packages/platform/test/m31b.test.ts`); withdrawals never score |
| Duplicate hero, wrong co-op attribution | unique heroes in the lobby and hero select (M16), unchanged |
| Premature sponsor or Compact disclosure | `tests/lint/m31c-text.test.ts`: no Stage 4 text in any language names the Compact; the broker trail names no one |
| Story-mode Automatic Highlight | not used by Stage 4 |
| Language, frame rate, quality or input-dependent simulation | presentation only reads the simulation; golden replay hashes unchanged with M31c |

No Critical or High-severity defect is open.

## 3. Builder review conditions closed

- **Check 6 (essential information without colour, audio or motion):** every story scene has a
  still pair and a transcript in three languages; the two Flow clips are people-free and
  have still fallbacks; *Protect the Chain* explains every state, branch, warning, Stability,
  live capture and eligibility in all three languages.
- **Check 7 (eligibility cannot leak):** Assisted aids over Wi-Fi need both players' consent
  (readiness after the host's choice) and are carried in the start message; any aid keeps the
  run in the Assisted records and blocks the achievement it names (M31b tests).

## 4. Found and fixed during acceptance

- The solo bot could stand forever on one side of a roadside barrier while an enemy stood on
  the other (both walking in depth into it). The bot now steps around sideways (Stage 4 only;
  the Stage 3 tables keep their bot). A player is never trapped: the barrier can be walked
  around or broken.
- Kael's moment at the gate first reused another chapter's title key (lesson S1).
