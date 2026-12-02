# M31c · Stage 4 media, localization and hardening (0.31.2)

Roadmap row M31c (review 13, item S4-16: M31 is built as M31a systems, M31b journey, M31c
media and hardening). Spec: `docs/superpowers/specs/2026-11-02-fight-for-peace-stage-4-specification.md`
(§17, §18, §21, §24). Builder review: `docs/review/15-stage4-builder-review.md` (its M31c
conditions 6 and 7 are closed in `docs/review/16-stage4-acceptance.md`). Media from the
Pictures repository (`FightForPeace/APPROVED_VARIANTS.md` "Use" files, reviewed in the
Stage 4 media review). Rules version stays `m31b` (no simulation table changes beyond the
Academy goal names, which are not hashed state); network protocol 3 (Wi-Fi aid consent).

## Decisions (builder calls, recorded here)

1. **Story media.** Every scene with people is a still sequence of its approved start and end
   pictures (review 13 S4-4); the two people-free Flow clips are the F01 title loop and E06,
   both imported with their audio stripped so the score plays on. Three chapters:
   *Three Who Stand Between* (opening, before the briefing), *Truth Under Seal* and *A Road
   Chosen Freely* (after the epilogue cards). The two branch inserts show only when the run
   completed that branch (story state `branchAnnex`, `branchRecord`, never in Wi-Fi play).
   Kael alone at the facility gate (S4-KAEL-STANDS) is a picture-in-picture as his beat
   begins, so the fight never stops (co-op and Wi-Fi stay in step).
2. **Lines.** 27 lines with stable ids `s4.line.*` in `apps/game/src/text/strings.m31c.ts`,
   EN, ZH-CN and DE; no line names the sponsor or the Compact (test).
3. **Backdrops.** Six areas × four layers as `bg.stage4.<area>.<layer>`, loaded lazily; every
   Stage 4 arena and corridor and the M31a Lab rooms of the same places map to an area
   (`STAGE4_ROOM_AREA`). The Council officers (`npc.s4-council.sheet`) stand at the yard.
4. **Score.** *Burden of Blood* as five generated files cut into six cues
   (`tools/audio/build_stage4_score.py`, loops tracked at fixed tempo for the steady cues,
   −16 LUFS). Kael's cue follows his phase (pursuit, chain, resolve, capture); the rivals' cue
   plays while Soren or Chen is in the fight; eight stingers (checkpoint, convoy released,
   arena cleared, recorder, a rider dismounted, a rival withdraws, originals authenticated,
   branch). Four ambience beds are synthesized by id until recordings exist.
5. **Guide.** *Protect the Chain* is a Guide chapter shown once Stage 4 is open; the briefing
   has a button into it, pause from a Stage 4 run opens it, and Help lists it.
6. **Academy.** *Stage 4 Academy* (Convoy Interruption, Road Control, Break the Hold) opens
   with Stage 4; the *Kael Matchup Lab* (Measured Pursuit, Chain Control, Burdened Resolve)
   after the first clear. New lesson goals `interrupt`, `escape`, `breaker`; training never
   gates progress.
7. **Museum.** Twelve pictures, three chapters, six cues and three pieces: *The Four Seals*
   (clear), the *Road-Guardian Training Token* (No One Left at the Waystation) and the
   *Convoy Recorder* (The Record Survives); with *People and Proof Preserved* the token shows
   its upgraded edition. The broker trail is a dossier page with two facts and a theory.
8. **Store.** The eight §16.1 outfits are Coming-soon previews from Stage 4's opening.
9. **Wi-Fi aid consent (§18.2).** The host chooses the three aids in the lobby; any change
   clears both players' readiness, so the guest's readiness is consent. The aids travel in
   the start message (protocol 3).
10. **Records.** The Verified Passage emblem shows its own picture.

## Tasks

- [x] Plan (this file).
- [x] Import stills, clips, backdrops, officers and shell art (`tools/art/import_stage4_media.py`).
- [x] Build the score and stingers (`tools/audio/build_stage4_score.py`).
- [x] Chapters, picture-in-picture, backdrops, music direction, stingers, title screen.
- [x] Guide, Academy, Museum, dossier, Store previews, Records emblem.
- [x] Wi-Fi aid consent (protocol 3).
- [x] Strings EN/ZH-CN/DE.
- [x] Tests: `packages/platform/test/m31c.test.ts`, `packages/sim/test/m31c-lesson.test.ts`,
  `packages/sim/test/m31c-paths.test.ts`, `tests/lint/m31c-text.test.ts`,
  `apps/game/e2e/m31c.spec.ts`; acceptance record `docs/review/16-stage4-acceptance.md`.
- [x] Version 0.31.2, release manifest, README, roadmap, `Guo_tests.md` M31c.
