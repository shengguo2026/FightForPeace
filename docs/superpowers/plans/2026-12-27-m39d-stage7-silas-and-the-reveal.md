# M39d · Stage 7 Silas Kern, the Three Keys and the reveal (0.39.3)

Roadmap row M39d. Spec §7.9, §8, §11, §12, §25; builder review 32 checks 5 and 10. Starts after M39c has merged and Guo
has started M39d.

## Scope

- **The three authentication nodes.** Defended with the records in documented custody; a hostile completion resets one
  node's progress and adds one node incident through `applyHl`, never touching integrity. Authentication triggers the
  reveal with the three dossier portraits (Han Weiming, Rhea Calder, Damon Kess) and the leaders' names attached to the
  records; Silas enters at once with no ordinary wave.
- **Silas Kern.** *Controlled Access* (baton kit and the finite projection shield with legal counters), *Suppression
  Geometry* (three fixed emitters, one warned lane solo, two staggered co-op; he may suppress a robot effect),
  *Last Redaction* (Seal Supplemental Archive, Divert Emergency Power, Trigger Purge; each completion one Archive
  Preservation Incident; full completion the emergency isolation) and *Closed File* (no reset, no adds, no
  replenishment); the non-QTE disarm, Deng Hao's assessment, restraint and the Council handoff.
- **The boss allocation.** Wenshou's one allocation spans every phase, never refreshes, Mobile Cover and Objective
  Interference only, restored exactly by a restart from the pre-boss anchor.
- **Music.** Silas's four layers and custody cut from the long M04 (`tools/audio/build_stage7_score.py --m39d`).
- **Tomas's statement** (spec §12) in-engine and in the ending.
- **Art.** Batch B3 at the M39a scale.

## Tests

`packages/sim/test/m39d.test.ts` (each phase, the purge stopped and completed, the allocation across a restart, custody
solo and co-op), `apps/game/e2e/m39d.spec.ts`, line-up `docs/art/m39d-lineup.png`, `Guo_tests.md` section.

## As built (2026-12-28)

- **Sim:** `packages/sim/src/shared/m39d.ts` (constants `HL_D`), state in `m39state.ts` (`M39dState`, encoded only when present
  with marker `0xbb`), hooks in `m39.ts`, `boss.ts` (`silasHit`), `ai.ts` (`stepSilas`), `encounter.ts` (the result waits for
  Tomas's statement), `world.ts` (`WorldOptions.hlRecord`: a restart from the pre-boss anchor). Kit
  `packages/data/enemies/silas.yaml` (appended to the enemy registry; `require: purge` is new).
- **Decisions taken (spec gaps):** Controlled Access ends the moment the shield breaks, whatever his Health (the Ivo lesson); at the
  reveal any crew still standing surrenders into group custody (no flight); the lanes strike heroes only (Guard blocks, once
  per firing) and are held during a restraint; Silas raises his hand only in Suppression Geometry, once per effect, and a hit
  stops it; a hit while he walks to the console or works a step stops the whole sequence in a 90-frame stagger; Objective
  Interference pauses the working step; the pre-boss anchor is the record as he enters; finite gear is empty from
  Suppression Geometry on (AX4); his confirmation of Rhea's authority is a subtitle while he stands in custody.
- **Lab rooms** (`lab-m39.yaml`, place `keyhall`): `lab-m39-keys`, `lab-m39-silas-1` to `-4`, `lab-m39-silas`.
- **Art:** `tools/art/import_stage7_m39d.py` (B3 at the idle's scale / 1.095, AX1; #180 dossier portraits; defringe pass;
  cellScale in `size_fixes.py`), line-up `docs/art/m39d-lineup.png`. Poses: `sprites.ts` `silas()`.
- **Music:** `build_stage7_score.py --m39d` writes `mus.stage7.erasure-chief.{access,geometry,redaction,closed-file,custody}`;
  cue 6 in `STAGE7_MUSIC`. Gameplay switching between the layers is wired with the stage in M39e.
- **Strings:** `strings.m39d.ts` (spoiler check `tests/lint/m39d-text.test.ts`). Rules `m39d`.
