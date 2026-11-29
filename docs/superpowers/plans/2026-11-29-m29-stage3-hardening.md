# M29 · Stage 3 hardening and acceptance (0.29.0)

Roadmap row M29. Spec: Stage 3 §19 (Risk-Tiered Complete-Path Acceptance), with §17 (save,
checkpoint, replay and synchronization state), §16 (presentation, localization) and §11
(difficulty roster). The Stage 2 counterpart is M23 (`2026-11-14-m23-stage2-hardening-acceptance.md`,
acceptance record `docs/review/09-stage2-acceptance.md`); M29 reuses its harnesses and points
them at the seventeen Stage 3 beats, the two horse corridors, the five rescues, the research
record, Garran and the damaged invoice.

**Goal:** every line of §19 has automated evidence or a named manual step, the audits find
what they can and the findings are fixed (data first, code where data can't), and the result
is written down in `docs/review/12-stage3-acceptance.md` together with the release package
(coverage matrix, known issues, performance, localization/accessibility, provenance, hashes).

As in M23, the roadmap's cut option 1 stays: the six-pair **Wi-Fi** coverage is automated
(two simulated peers with latency, jitter, rollback and disconnects); Guo plays three
representative pairs over real Wi-Fi by hand.

## What the bot can and can't prove

The Stage 3 bot (`packages/sim/test/stage3Bot.ts`, the stage bot plus the M25 objectives)
is a deterministic stand-in. A bot clear proves the route is completable and the difficulty
has the right *shape*; Guo's manual steps judge feel. Exact balance values stay production
data (§20).

## Architecture

| Layer | Where | What |
|---|---|---|
| Complete paths | `packages/sim/test/m29-paths.test.ts` | The whole stage, switchback ride to the invoice, no cheats, continues and restarts as a player would use them: four heroes solo and six pairs on Medium; four heroes solo and three representative pairs on Easy; the representative pairs on Hard. Clean result: no cheat, Garran captured, four rescues, the record collected, a grade. |
| Progression sweep | `packages/sim/test/m29-progression.test.ts` | Stage 3 from every one of its 17 beats × 5 difficulties × 4 solo heroes and 6 pairs, heroes kept alive (route, not fight), on the spine and with both branches; stall detector (nothing advances for 60 s outside a fight). |
| Balance harness | `packages/sim/test/m29-balance.test.ts` | Each Stage 3 arena beat from its own start, twelve bot variants, four heroes solo and two pairs, five difficulties. Invariants: Medium harder than Easy; each step above Medium costs Health; co-op never harder than solo; no ordinary Medium beat is a spike; Garran is the hardest fight. Snapshot table → acceptance record. |
| Outcome coverage | `packages/sim/test/m29-outcomes.test.ts` | Five checkpoints: snapshot and continue keep weapons, the revolver's rounds, rescues, the record, Tomas's flags and the horse count. Every rescue band (Secure, Strained, Critical) commits and survives a continue. The invoice: absent before the capture, required for the results, one card and once. Ridge Stalker from Extreme, Pack Captain at Ultimate only. Clean and Cheat-Assisted results; `STEADYRIDE`. The last continue restarts the stage cleanly. |
| Anti-infinite and stress | `packages/sim/test/m29-stress.test.ts`, `tests/perf/stage3-step-cost.test.ts` | Each hero and three pairs loop offence (full meter) against every Stage 3 role and Garran: nothing held past the cap. Step cost in the heaviest Stage 3 arenas, the co-op corridor and Garran. |
| Golden replay | `tests/replays/stage3-journey.json` | A recorded Stage 3 run (the record and a rescue) keeps its hash. |
| Profile | `packages/platform/test/m29.test.ts` | A Stage 3 completion awards Credits, achievements, Museum, Dossier and research once (repeat, resume, re-entry); backup → import (merge and replace) keeps Stage 3 progress. |
| Wi-Fi | `packages/platform/test/m29-net.test.ts` | Each of the six pairs plays the switchback ride and the first arenas through two rollback sessions over a jittery link; both end on the offline hash. Recovery in mounted, rescue, evidence and boss states: absence and rejoin, pulled cable and host migration, nothing duplicated. |
| Controls, localization, accessibility, performance | `apps/game/e2e/m29.spec.ts` | Stage 3 screens in EN/DE/ZH-CN without overflow or fallback text, axe clean; `STEADYRIDE` chosen with the gamepad only; QWERTZ; reduced motion; throttled Chromium in a crowded Stage 3 arena. |
| Release package | `tests/release/manifest.test.ts`, `docs/release-manifest.json` | Version 0.29.0, links to the Stage 3 acceptance record, golden hashes including Stage 3. |

## Tasks

- [x] Plan (this file).
- [x] Progression sweep (spine and both branches); fix blockers.
- [x] Complete paths; fix what stops a clean run.
- [x] Balance harness and Stage 3 balance table; tune data where an invariant fails.
- [x] Outcomes: checkpoints, rescue bands, invoice, roster by difficulty, clean / Cheat-Assisted, restart.
- [x] Anti-infinite and stress; step cost.
- [x] Golden Stage 3 replay.
- [x] Profile rewards once, backup and import with Stage 3 progress.
- [x] Wi-Fi: six pairs, recovery in mounted, rescue, evidence and boss states.
- [x] Browser: localization, accessibility, gamepad cheat, throttled arena.
- [x] Acceptance record `docs/review/12-stage3-acceptance.md`, release manifest, version 0.29.0, README, lessons, `Guo_tests.md` M29.

## Manual part (Guo_tests M29)

Real Wi-Fi between two PCs for three pairs, a pulled cable during a rescue, a real gamepad
choosing `STEADYRIDE`, a German keyboard, a human Easy run without cheats, a look at Hard and
Ultimate for readability (Ridge Stalker and Pack Captain tells), and the Chinese and German
text in the Stage 3 screens.

## Out of scope

- Final production values, voice, ambience recordings, final dialogue wording.
- *Storm over Qinglan* (M30).
