# 18 · Stage 5 (The Bell Before Dawn): acceptance record (M32c)

**Status:** automated part complete with M32c (version 0.32.2, rules `m32c`, network protocol 4).
The manual part (two real PCs over Wi-Fi with Historical Role Reassignment, a real gamepad, a
German keyboard, a human Medium run as both historical heroes and in co-op, a look at Hard and
above, the stills, F01 with its sound and the score on a real screen and speakers, Suspend
Stage on the PC) is Guo's checklist in `Guo_tests.md`, section M32c. This record maps Stage 5
spec §21 (History-to-Archive Acceptance Matrix) and the §22 A–E data gates to their evidence
and closes the M32c conditions of the builder review (`17-stage5-builder-review.md`, checks 6
and 9), as `16-stage4-acceptance.md` did for Stage 4.

## 1. Coverage matrix

| §21 requirement | Evidence (automated) | Manual (Guo_tests M32c) |
|---|---|---|
| Both solo starts and unique Sheng/Liang co-op | `packages/sim/test/m32b-journey.test.ts`: solo Sheng, solo Liang and the co-op pair clear Stage 5 on Medium without cheats; the Chronicle's hero rule (solo picks either, co-op takes both): `packages/platform/test/m32c.test.ts` | human Medium runs |
| Every difficulty and advanced role | populations and provisions per difficulty: `packages/sim/test/m32b.test.ts`; the bot does not dodge Ultimate lineups fairly (as for Stage 4) | Hard and above by hand |
| Fixed first clear and every legal post-clear configuration | Story clear authenticates the Chronicle and opens the Remix once (`m32c.test.ts`); the Remix runs any heroes: `packages/sim/test/m32c-remix.test.ts` (modern heroes kept, any hero swapped in, nobody injured, a solo and a co-op Remix cleared by the bot with every hero still fighting at *Road-Cutter's Last Stand*) | Remix from the Hub |
| All eight encounters, branches, transport, Rovan phases | the M32b bot paths (both branches taken and skipped, the relay ride, the wagon, Rovan captured alive each time) | — |
| Every ledger transition and attribution | `packages/sim/test/m32b.test.ts`; the HUD ledger strip reads the same ledgers (`stage5Ledgers`) and announces each change to a screen reader | ledger strip by eye |
| Injury, handoff, cache, support, reassignment, disconnect, reconnect | handoff and support: `m32b.test.ts`; the Wi-Fi proxy leaves a Field Protector idle (`m32c-remix.test.ts`); Historical Role Reassignment in the rollback session: `packages/platform/test/m32c-net.test.ts` (only the game with authority, only with the partner away; the present player's input drives the absent hero from the safe moment, their own hero rests, it is logged, the hand-back ends it and both worlds agree) | two PCs |
| Checkpoint, suspend, continue, crash, rollback, migration, replay | Suspend Stage: `m32c.test.ts` (offered only for a solo local Stage 5 run outside a locked fight; one record, kept through a save, consumed on resume, the exact world restored; a damaged record is dropped and other rules are refused) and `apps/game/e2e/m32c.spec.ts` (suspend from the pause menu, *Resume Stage* in the village, the same beat and frame, the record gone); checkpoints and the transition snapshot: `m32b.test.ts`; golden replays keep their hashes with `m32c` (the Remix bit is written only for a Remix run: `m32c-remix.test.ts`) | Suspend on the PC |
| Score, rank, achievements, Credits, outfits, emblem, title, Museum, Chronicle, Stage 6 | rewards and achievements once: `packages/platform/test/m32b.test.ts`; a Remix settles nothing and archives under its own ID (`apps/game/src/shell/shell.ts`); Store previews (four, Coming soon), Museum pictures, ten Cinema entries, seven cues, four collection pieces (the mallet and the catch only through *The Warning Endures*), the dossier page, the Campaign Chronicle labels, Free Practice access: `m32c.test.ts`; Records shows the Warning Bell emblem and the Stage 5 achievement icons | Museum, Store, Records by hand |
| Integrity classes (Standard, Assisted, Cheat-Assisted, Continued, proxy, reassigned) | Assisted and Cheat-Assisted: `m32b.test.ts`; a Stage 5 Wi-Fi run with more than 60 s of proxy or reassignment is archived Continued (`apps/game/src/net/netplay.ts`, `REASSIGN_LIMIT_FRAMES`) | two PCs |
| Keyboard, German layout, remapping, gamepads, same-device co-op, Wi-Fi | prompts: `tests/lint/prompt-matrix.test.ts`, `tests/lint/prompt-text.test.ts`; Stage 5 over Wi-Fi with shared aids (lobby, protocol 4) | Wi-Fi, gamepad, German keyboard |
| EN, zh-Hans, DE; captions, narration, transcripts | `tests/lint/m32c-text.test.ts` (every line, speaker and cue title in three languages; every new Stage 5 key in all three; Guide titles in the agreed names), `tests/lint/catalogues.test.ts`, `tests/lint/localization-qa.test.ts`; the browser test reads the Campaign Chronicle in Chinese and German; meaningful Stage 5 sounds have captions | German and Chinese run |
| Screen reader, non-colour information, reduced effects, still fallback | ledger strip: icons plus a polite live region; F01 falls back to its still with video off (and then *Before the Bell* plays); every chapter is a still sequence with subtitles; a separate **Warning bells** volume | — |
| Media | every Stage 5 picture (37 in nine chapters), F01 with its approved sound and every cue are in the manifest (`m32c.test.ts`); `apps/game/e2e/m32c.spec.ts` plays *Records under Lamplight*, *Two Defenders*, *What Judgment Left Behind* and *Both Truths* | stills, F01 and score by eye and ear |
| 60 FPS target, 30 FPS minimum | fixed-step simulation (`packages/sim/test/fixedStep.test.ts`); presentation reads the simulation only | a look on the PC |

## 2. Negative proof

| §21 negative | Evidence |
|---|---|
| Qiao cannot be saved, killed differently, blamed or graphically depicted | the warning is a story flag, never a player action (`m32b.test.ts`); her post is empty in Q02 (no people); `tests/lint/m32c-text.test.ts` rejects graphic words in every Stage 5 text in three languages |
| Liang's injury cannot be prevented, caused, worsened, duplicated or removed | once per run (`m32b.test.ts`); in a Remix it never happens (`m32c-remix.test.ts`); the Guide tells it only after the first clear (browser test) |
| Mandatory evidence cannot be missed, destroyed, duplicated or rewritten | anchors have no destroyed state; every bot clear commits all four |
| Fixed wagon and gate damage cannot penalize | fixed history never enters a measure (M32b grade) |
| Branches cannot gate S, canon, Rovan or Stage 6 | branch bonus outside the grade (M32b); the inserts I01 and I02 show only for their branch and change no fact (`m32c.test.ts`) |
| Rovan cannot lose to scenery, script, skipped phase or shortcut | custody only through the M19 capture path (M32a, M32b) |
| Horses cannot die or become weapons | M32a mount rules, unchanged |
| No civilian death, softlock, reroll or improvement | M32b restores and bot paths; Suspend restores the exact world (hash-checked) and is consumed before play resumes |
| No duplication of items, score, rewards, branches, support actions, achievements or Store state | rewards once; a resumed suspend cannot be resumed again; a Remix pays no Credits and earns no Stage 5 achievement |
| No modern hero, technology or alternative costume in the canonical reconstruction | the stage roster replaces any pick in Story Mode and Canonical Replay (`m32c-remix.test.ts`: only the Remix flag keeps a modern hero) |
| No generated readable document text | evidence stills are blank (Pictures prompts); every readable text is controlled UI |
| No setting changes the simulation | Bell volume, captions, ledger strip, title sound and the reduced-effects setting are presentation only |

## 3. §22 data gates

- **A. Frame data:** Combat Lab Candidate values from M32a stand; no infinite loop or
  unavoidable hold (`packages/sim/test/m32.test.ts`).
- **B. Asset register:** every approved Stage 5 file the game uses is imported with provenance
  (`tools/art/import_stage5.py`, `import_stage5_backdrops.py`, `import_stage5_media.py`); the
  M32c audit compared all 295 *Save as* paths of `codex_prompts_stage5.md` with the manifest.
  Reference-only files (anchors, model sheets, plates, the style frame) stay out of the game.
  The three expression sheets are imported but not yet shown (delivered but deferred, lesson D6).
- **C. Balancing:** the M32b per-beat probe and the bot clears on Medium; Hard and above by hand.
- **D. Dialogue, localization, media:** `strings.m32c.ts` (EN, ZH-CN, DE), Sheng Guo / Liang Zhen
  and 盛国 / 梁震; F01 keeps Guo's approved sound; no generated speech.
- **E. Deferred values:** the proxy and reassignment tolerance is 60 s
  (`REASSIGN_LIMIT_FRAMES`); Store prices stay unset (Coming soon).

## 4. Builder review conditions closed

- **Check 6 (reassignment):** built as described in review 17 §6 (`RollbackSession.requestReassign`,
  `NetPlay.takePlace`, the *Take Sheng's place* offer on the Wi-Fi notice and in the pause menu).
- **Check 9 (content checks):** `tests/lint/m32c-text.test.ts`.

## 5. Known limits

- Canonical Replay and Remix over Wi-Fi stay with the Mission Mode Wi-Fi release (M26 scope).
- Suspend Stage is solo and local; co-op and Wi-Fi runs keep Continue from a checkpoint.
- The Stage 5 *Answer the Bell* Academy lessons stay with M35 (S5-14).
- Stage 5 draws no ambient crowd; the existing Particles setting (Reduced, Off) thins the
  cosmetic effects. A separate fire and smoke density control is a follow-up if Guo wants one.

No Critical or High-severity defect is open.
