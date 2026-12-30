# 46 · Stage 8 *Fight for Peace*: acceptance record (M40f)

**Status:** automated part complete with M40f (version 0.40.5, rules `m40f`, network protocol unchanged; every earlier
golden replay keeps its hash, only the rules label moved). This record maps the Stage 8 specification §3, §15 to §26
and §27 to its evidence and closes builder review 34 checks 2, 11, 12, 13 and 16. The manual part (human runs with
each hero and in co-op, two PCs, a gamepad, the score and the medley on real speakers, Ultimate by hand) is Guo's
checklist in `Guo_tests.md`, section M40f.

## 1. Configurations (§16, §25)

| Requirement | Evidence (automated) | Manual (Guo_tests M40f) |
|---|---|---|
| Five solo heroes and ten pairs, every mandatory objective | `packages/sim/test/m40f-sweep.test.ts`: the Peace bot (`packages/sim/test/peaceBot.ts`) clears Stage 8 for Mountain, River, Wind, Fire and Kael alone and for all ten pairs (aids prove the route, not the balance: lesson AB1) | a run with each hero, and in co-op |
| All five difficulties | the sweep at Easy to Ultimate; `m40f.test.ts` | Hard and above by hand |
| Standard, Continued, Cheat-Assisted, Party Changed, invalid | `m40f.test.ts` integrity classes; `packages/platform/test/m40f.test.ts` settles each (Standard pays and earns; Continued is ranked and paid, no achievement or rank reward; Cheat-Assisted and Party Changed keep only access, the ending and Campaign Completed) | a run with a continue, a cheat run |
| Same-device and Wi-Fi co-op | the pair sweep; the route record in the snapshot (`m40f.test.ts`); the host's *Continue alone* marks Party Changed (`netplay.ts`, `confirmStage8Solo`) | two PCs |
| Browsers, EN / zh-Hans / DE | `apps/game/e2e/m40f.spec.ts` (stage select with the S8-F01 loop, *Mandate to Protect*, the briefing map, the panel, Get Ready over S8-BRIEF, the staging area, the four ending chapters, Kael's choice written to the profile, Campaign Completed committed, the credits chapters, the Intervention Report, back); the same path run in Chinese and German with screenshots checked; `strings.m40f.ts`, `tests/lint/m40f-text.test.ts`, `tests/lint/localization-qa.test.ts` | German keyboard, gamepad |

## 2. Content (§3, §15 to §24)

| Item | Reached in |
|---|---|
| Fifteen beats over seven links, sixteen encounters with the Hub ride, two branches, seven checkpoints, no mid-Rhea checkpoint | `m40f.test.ts` stage-file, checkpoint and whole-run tests; the Rhea Phase 1 restart |
| The record across rooms; a restore never improves it | `pkroute.ts` merge on restore; snapshot test |
| Room exits with the reason (custody handover) | `stage8ExitShut`; `views.ts` |
| Review transitions over the held game, once per beat, with skip and recap | `game.ts` `noteStageReview`, `Stage8Lab.tsx` `ReviewRecap` |
| The 100-point grade (25/25/20/15/10/5), the caps, the S rule, branch points, the Intervention Report | `peaceGrade`, `stage8Result`, `run.ts` `measure`; `views.ts` `stage8Sections`; the e2e |
| Eight achievements; Open Hands and Shield (first eligible A), *Guardian of Peace* (first eligible S), *Peacekeeper of the Eight Paths* (first eligible Ultimate clear) | `packages/platform/test/m40f.test.ts` |
| Campaign Completed written once with the clear; access for every canonical clear | `commitCampaignCompleted`, `shell.ts` `complete`; platform test; the e2e |
| Kael's choice once per playback, latest stands, only the still and the Chronicle note change | `recordKaelAnswer`, `chronicleView`; platform test; the e2e |
| Credits in five chapters from `tools/credits/credits.yaml` and `APPROVED_VARIANTS.md`, the eight-family medley | `tools/credits/build_credits.py`, `credits.gen.json`, `Stage8Credits`; `tools/audio/build_stage8_medley.py`; `tests/media/m40a.test.ts` |
| Museum: key art, briefing, opening, review, ending and credits pictures, all films, score and medley, three exhibits by branch and clear | platform test; `Museum.tsx` |
| Chronicle: three confirmed entries and Kael's answer, only after the clear | `chronicle.ts`; platform test |
| *Peacekeeping Mastery*: seven lessons with the stage, the trial after the clear | `packages/sim/test/m40f-lessons.test.ts`; platform test |
| Guide chapter *Final Intervention and Peacekeeping* (briefing and pause) | `Guide.tsx`, `Pause.tsx` |
| Sixteen Coming-soon outfits with pictures | `progression.yaml` (`soon`), `Store.tsx` |
| Music by room, Rhea's phase and custody; ambience by link | `stage8BeatMusic`, `STAGE8_BEAT_LINK`, `director.ts` |
| Unlock facts; Chapter Challenge (M42) and Remix (M41) shown as coming later | `packages/platform/src/progress/stage8.ts`; platform test |
| Release manifest recorded | `docs/release-manifest.json` (`tests/release/manifest.test.ts`) |

## 3. Negative proof

| Claim | Evidence |
|---|---|
| All three leaders taken alive; nobody hurt in any picture | `stage8Result.valid`; the Custody Incident Ledger only deducts; text lint for harm words |
| No cheat or Continued rewards | settlement and `grantRankRewards` suppress them (platform test) |
| No optional gate on S | the branches add leaderboard points only |
| Earlier content unchanged | every earlier golden replay keeps its hash; arena indices append only (lesson G1) |

## 4. Deviations recorded

- The browser test covers the shell path from launch to results with the dev finish; the whole route to Rhea's custody is played headless by the Peace bot, not by a browser run for each hero.
- No Stage 8 golden replay yet: the whole-run tests and the sweep are deterministic.
- In Chinese and German the Compact keeps the game's established names (经纬契约, Meridian-Pakt), so the Accountability Archive is 契约问责档案 / Das Rechenschaftsarchiv des Pakts rather than the spec's 联合体 / Kompakt wording; the collection and achievement names follow the spec.
- The Stage 8 Chapter Challenge (M42) and the completed-stage Remixes (M41) are recorded as unlock facts and say "coming in a later update".

## 5. Open items

- Manual: everything in `Guo_tests.md` M40f.

No Critical or High defect is open in the automated part.
