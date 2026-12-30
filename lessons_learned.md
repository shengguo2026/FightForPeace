# Lessons learned (Stages 1–3, M0–M26)

This file records every step we missed or had to correct compared with the original plan, so the prompt files and specs for Stages 4–8, the Curated Missions and the other modes don't repeat them. Read it, then run the **pre-flight checklist** (after section M) before writing any new stage's prompt files.

Each lesson has four parts: **what happened**, **where it was caught**, **the fix**, and **the rule** to follow from now on.

**This is a living file.** It is the base of everything learned up to M22. Every new finding from later tests, reviews or stages is added here as a new lesson (same four parts), in the same PR as its fix, and the pre-flight checklist is updated when the finding needs a new check.

Related files:

- Google Flow clip lessons are kept in one place and not repeated here: [`FightForPeace/FLOW_LESSONS.md`](https://github.com/shengguo2026/Pictures/blob/main/FightForPeace/FLOW_LESSONS.md) in the Pictures repo (copy in the project files at `art/FLOW_LESSONS.md`).
- Which file the game uses for each asset, and every review note: [`FightForPeace/APPROVED_VARIANTS.md`](https://github.com/shengguo2026/Pictures/blob/main/FightForPeace/APPROVED_VARIANTS.md).
- Manual test steps and the fixes after each test round: [`Guo_tests.md`](Guo_tests.md).

Status on 2026-11-14: Stage 1 and Stage 2 art is delivered except the armed-walk and walk/flee sheets AW01–AW25 (AW01–AW12 approved, AW13–AW25 open). Stage 3 #001–#160 are approved, the rest is open, and #362–#380 were added on 2026-11-13. **Stage 4 prompts will only be written after a spec readiness review of Stage 4**, like the Stage 3 close check in `docs/review/07-stage3-production-readiness.md`.

---

## A · Missing sprite sheets (movement coverage)

The biggest and most repeated gap. Several times a whole class of sheets was found missing or broken only when Guo played the build.

### A1 · Hero walk cycles repeated half a cycle

- **What happened:** in all four approved hero walk sheets, cells 4–6 were copies of cells 1–3. The same leg and the same arm always led, so the heroes slid instead of stepping. The prompt asked for "a full cycle", and the generator ignored it. River then needed three more tries: v2 kept the same arm forward in both halves, and v3 kept one forearm raised (a jog, not a walk). v4 was approved.
- **Caught:** Guo's M7 tests, 2026-11-08 ("the legs do not move step by step"), and the M10 tests, 2026-11-09 (River's raised forearm).
- **Fix:** redo prompts in `codex_redo_walk_cycles.md` that name the leading leg and arm in every cell (cell 1: right foot forward, left arm forward; cell 4: left foot forward, right arm forward), say "cells 4 to 6 must NOT repeat cells 1 to 3", and end with a "check before finishing" sentence. Saved as `_v2` next to the approved file so nothing was overwritten before review.
- **Rule:** every walk, run or flee prompt spells out the contact, down and passing pose of each cell with the leading leg and arm, forbids repeating the first half, and ends with the self-check. The review compares cell 1 with cell 4 (different leg in front, arms swapped) before approving. The arms are relaxed and swing low unless the character carries something.

### A2 · Heroes had no armed walk sheets (Stage 1, then again in Stage 2)

- **What happened:** the prompt lists had stance and attack sheets for each weapon but no sheet for walking while holding it. In the game a hero holding a weapon froze in one pose and slid.
  - **Stage 1:** no staff or handwheel walk for any hero. Wind Sentinel and Fire Warden had no Stage 1 weapon sheets at all, so their hands were empty.
  - **Stage 2:** the same gap for the lance, revolver and support gun, even though the Stage 1 gap had been fixed two weeks earlier and Stage 3 got its armed walks (Batch 11) on 2026-11-10. Stage 2 was considered "complete", so nobody went back to it. The first stand-in (normal walk with the weapon drawn beside the hero) looked like a floating weapon.
- **Caught:** Stage 1 in the M7 tests (2026-11-08) and the M10 tests (2026-11-09, Wind and Fire). Stage 2 in the M22 tests (2026-11-13).
- **Fix:** Stage 1: 4 staff/handwheel walks for Mountain and River (`codex_redo_walk_cycles.md`), 10 sheets for Wind and Fire (`codex_m10_findings.md`). Stage 2: AW01–AW12 in `codex_prompts_stage2_armed_walks.md` (lance, revolver, support gun × 4 heroes). The game switches to a walk sheet automatically when it is imported.
- **Rule:** build a **coverage matrix** of hero × weapon before writing prompts. Every cell needs a stance/attack sheet **and** a walk sheet with the weapon held steady, for **every** hero who can pick that weapon up, including heroes added later in the campaign. The armed-walk prompt attaches the model sheet, the IDLE sheet and the weapon sheet, and names which pose of the weapon sheet is the carry pose.

### A3 · Enemies and villagers had no real walk, run or flee cycles

- **What happened:** the planned enemy sheets gave the normal walk four cells, but the flee or withdrawal run only two (turn and one stride). Characters with a changed state had a single pose: the Road Rider on foot, the Marauder after losing his revolver, Marek in Scorched Claim. The two villagers who walk out of their rooms (annex worker, botanist) slid on one pose. Stage 3 had the same pattern: two walk poses per enemy, a flee pose only for two enemy types, no walk for the dismounted rider, one pose for each freed villager and for Tomas's withdrawal.
- **Caught:** Guo's M22 tests, 2026-11-13. Before that, the "Verify Stage 2 art" check on the same day reported Stage 2 as complete, because it compared the delivered files with the prompt list, not the prompt list with what the game needs.
- **Fix:** AW13–AW25 at the end of `codex_prompts_stage2_armed_walks.md` (8 flee runs, 3 extra walks, 2 villager walks). Stage 3 #362–#380 at the end of `codex_prompts_stage3.md` (13 enemy, 6 villager).
- **Rule:** for every character in the stage (enemies, boss, NPCs, villagers, escorts, captives), list **every way it moves on screen**: walk, run, flee or withdraw, walk away after rescue, walk while carried or escorted, and every state variant (dismounted, disarmed, phase 2, injured). Each of these needs its own cycle of at least 4 cells, preferably 6, with the legs alternating as in A1. A character that only ever stands needs nothing, and the prompt file says so. A "completeness" check always compares the game's movement states with the prompt list, not just the prompt list with the delivered files.

### A4 · Fleeing characters faced the wrong way

- **What happened:** the sprite rules say every pose faces right and the game mirrors it. The Stage 2 exit sheets were drawn facing the other way from Stage 1, and the villagers' running sheet was drawn already running left, so the game's mirror turned both around: they ran left while facing right.
- **Caught:** Guo's M21 tests, 2026-11-13 (enemies). The villager version was found right after the M21 merge and needed a second PR (#44).
- **Fix:** all eight Stage 2 enemy types and the rescued workers now face the way they run, with a unit test for each.
- **Rule:** the facing rule ("faces right in every pose, **including flee, exit and run-home poses**; the game mirrors it") is in every character prompt. The review notes the facing of every pose, and a sheet that faces left is either redone or recorded with a flip flag at import. The game has one test that walks every actor type left and right and checks its facing.

### A5 · Stage 2 enemies glided instead of walking

- **What happened:** on every Stage 2 enemy `IDLE-WALK` sheet, the four walk poses (cells 3 to 6) all have the same leg in front with almost the same stride, so enemies glide or limp when they come toward the hero. The Stage 1 enemy sheets alternate the legs correctly. When the flee runs were checked on 2026-11-13 (A3), these walks were judged fine because the cells existed and differed; the importer and tests only checked that, not that the legs swap. Combining idle and walk poses on one sheet also left only four walk cells.
- **Caught:** Guo's M22 tests, 2026-11-14, after the M22 art import.
- **Fix:** separate approach-walk sheets EW01–EW08 at the end of `codex_prompts_stage2_armed_walks.md` in the Pictures repo. The game uses the walk sheet once it is delivered and the idle-walk poses until then.
- **Rule:** the A1 check (cell 1 against cell 4, a different leg in front) applies to **every** sheet that holds walk or run poses, including enemy and NPC `IDLE-WALK` sheets, not only hero walks. New characters get a separate six-pose walk sheet instead of idle and walk combined.

---

## B · Size and consistency of sprite sheets

### B1 · Heroes changed size between sheets

- **What happened:** the generator does not keep "standing height about 400 px". Mountain's staff sheets came out about 12 % smaller than his idle sheet, so heroes shrank when they picked up a weapon. About 40 action sheets were drawn up to 35 % larger, so heroes grew when they attacked. The ground line also moves by up to 17 px between sheets.
- **Caught:** M7 tests, 2026-11-08 (shrink with a weapon) and M11 tests, 2026-11-09 (grow when attacking).
- **Fix:** each sheet that differs gets a draw scale (`SHEET_SCALE`, and `REFIT` for crowded cells) in `tools/art/import_art.py`. Since then every review measures the standing height and the ground line against the IDLE sheet and records the scale (see the Stage 3 rows of `APPROVED_VARIANTS.md`).
- **Rule:** every gameplay-sheet prompt attaches the character's IDLE sheet and says "exactly as tall as on the attached idle sheet". The review measures height and ground line for **every** sheet, not only the anchors, and the import sets the scale in the same PR. Before a stage's art is called done, run a check that every sheet of a character draws within ±3 % of its idle height.

### B2 · Weapons on the floor were a different size than in the hands

- **What happened:** every loose weapon was drawn at one shared size, so the handwheel on the floor was about twice as wide as in a hero's hands, and the staff on the floor was too short.
- **Caught:** M10 tests, 2026-11-09.
- **Fix:** each loose or thrown weapon is drawn at the size the hero sheets show it in hand.
- **Rule:** every prop sheet states the object's size relative to hero height ("about as long as a hero is tall"), and the spec states one in-hand size per weapon that both the hero sheets and the floor sprite follow.

### B3 · Generator defects that recur on almost every batch

- **What happened, and where each was caught (all in Claude's reviews of Pictures deliveries):**
  - Black, opaque background between arms and legs: 13 Stage 2 hero sheets.
  - A figure cut off by the cell edge (#103 Twin Accord pose 3), or toes clipped by a few pixels.
  - Broken alpha: three Claim Hand sheets arrived at about 25 % opacity.
  - Magenta fringe along hair and outlines: most Stage 3 River and Wind redraws (#106 onwards).
  - Objects drawn in the neighbouring cell: the thrown support gun in cell 5 (#117, #123), a second lance in pose 1 (#111).
  - Things the prompts forbid: helmet decals, motion arcs, pseudo-text on signs and papers.
  - Icons and props redesigned instead of copied: #314 v1 drew a bladed spear, an assault rifle and a pineapple grenade.
- **Fix:** Claude fixed most of these at review (gap clean-up, alpha rebuild, magenta despill, painting out); the rest were regenerated or edited. From Stage 2 #058 on, prompts ask for a clear margin inside each cell and fully transparent gaps.
- **Rule:** every sheet prompt carries the standard clauses: clear margin inside the cell, every gap fully transparent, no object of one pose in another pose's cell, no decals, motion lines or text, and "copy the object exactly from the attached prop sheet, do not redesign it" with the prop sheet attached. Run an automatic pre-check on every delivery before reviewing by eye: alpha range, pixels touching a cell edge, magenta pixels, enclosed opaque black areas.

### B4 · Model sheets that looked too much alike or off-style

- **What happened:** Wind Sentinel and Fire Warden v1 had semi-realistic faces and colours too close to River Scout. Fire's lower body copied his sister's. In the line-ups, Tomas and the council escort resembled the elder, and the Stage 2 Enforcer looked like the Stage 1 one. The grey horse got the same teal ID stripe as the dun. The v1 bike sheet replaced the emblem with the ID mark.
- **Caught:** the Stage 2 asset review (`docs/review/05-stage2-asset-review.md`, 2026-10-25) and the anchor reviews of Stage 2 (#039–#057) and Stage 3 (#001–#014).
- **Fix:** regenerated or edited anchors before any gameplay sheet used them.
- **Rule:** make and approve the anchors (model sheets, line-ups, marks, vehicles, style frame) first. Review them as a **cast**, side by side with every existing character: silhouette, palette, hair, face and age must be clearly different from everyone else, and every ID colour or mark unique. Later prompts attach the approved version (`_v2` where one exists).

### B5 · Heroes still grew during fights after the height scales

- **What happened:** after B1 every sheet had a draw scale, but the scale came from the figure's standing height. A crouched guard, a leaning lunge or raised arms change the height, so those sheets got the wrong scale: River's guard, hiking-staff and axe sheets, Fire's guard and Exact Counter, and the Stage 3 heavy and grab sheets drew 6–10 % larger than idle, Fire's side hook and rising knee about 12 % smaller, and Wind's three Stage 3 weapon walks 15 % smaller. The heroes visibly grew when a fight started and shrank and grew between moves.
- **Caught:** Guo's play test, 2026-11-18 (screenshot of Wind against the Sluice Commander).
- **Fix:** `tools/art/fit_head_scale.py` measures the head of every hero sheet against idle cell 0 and reports the sheets that are off. Each report was checked by eye beside idle, and the measured scales are in `tools/art/size_fixes.py`, which every importer applies last.
- **Rule:** after importing hero sheets, run `fit_head_scale.py` and check every reported sheet beside idle (a profile head reads about 10 % small, so walks and runs are checked by standing height instead). Record confirmed scales in `size_fixes.py`, never only in the manifest. A sheet whose cells differ in size from each other (Fire's and Wind's lance-a) cannot be fixed with one scale and goes back for a redraw.

### B6 · A held crouch cell looks like the figure shrinking

- **What happened:** the Sluice Commander's Flying Knee showed the crouch cell for the whole 34-frame startup and the landing crouch for the whole recovery; the leaping cell showed for only six frames. Every sheet of his is drawn at one size (the heads match), but a figure a third shorter for over a second reads as the boss getting smaller whenever he jumps.
- **Caught:** Guo's play test, 2026-11-18.
- **Fix:** enemy poses accept a list of cells per phase, like hero poses, spread over that phase; the Flying Knee plays all six cells of attack-b (tell, crouch, take-off, knee, landing, back up). Before blaming the scale, check which cell is held and for how long.

---

## C · Story, spec and scope gaps found late

### C1 · Character facts that contradicted each other

- **What happened:** `story_line.md` made Tomas 52 in Stage 2, while the locked Stage 2 description said late sixties. The founding heroes had no personal names, although credits and Museum records needed them.
- **Caught:** the campaign review, 2026-11-03 (gaps G1 and G10).
- **Fix:** Tomas is early fifties and his frail look was an act; Stage 3 draws him upright at about 54. The founders are Shi Lei 石磊 and Lan Xi 澜溪.
- **Rule:** keep a character table (name in EN/ZH/DE, age per stage, look per stage) and check every new stage's spec against it before any prompt is written.

### C2 · Outfit pipeline decided after the Stage 3 prompt file was written

- **What happened:** Stage 3 promised redesigned outfits in play, but the pose-sheet pipeline makes every outfit a full redraw. The decision (no rig; only the free default evolution gets full sheets, Store outfits stay colour swaps) came after the Stage 3 file existed, and the file grew from 211 to 349 pictures with a new Batch 3.
- **Caught:** campaign review gap G2, decided 2026-11-03.
- **Rule:** before writing a stage's prompt file, know which outfits get full sheets in that stage and count the sheets per hero (about 35 per redraw).

### C3 · Story clips with people kept failing in Google Flow

- **What happened:** Stage 2 clips needed many retries (camera moves, walking, handovers, vanishing props, invented text, "Audio generation failed"). For Stage 3 we generated a start frame **and** an end frame for every clip so Flow only had to fill the motion between them, and it still did not work as expected: the first Stage 3 clip with people (H01) failed three times (audio errors, a stray caption, the elder walking off, a zoom in the middle), and Flow's 1280x720 output is softer than our 1536x864 stills.
- **Caught:** throughout the Stage 2 clip runs; decided by Guo on 2026-11-10.
- **Fix:** Stage 3 decision: story scenes with people are **still sequences**: the approved start picture with a slow zoom or pan, a 1 s cross-fade to the end picture, localized subtitles in the calm bottom fifth, music under it, tap to advance and skippable. The game's cinematic player got this still-sequence mode. **Google Flow clips are used only for the people-free title or intro loops** (Stage 3 F01). All Flow lessons are in `FLOW_LESSONS.md`.
- **Rule:** plan every new story scene as a still sequence with a start and end picture, subtitles in all three languages, and a transition (cross-fade, zoom, pan). Plan the number of Flow clips per stage at **one** (the title loop) and never more than a few people-free shots; write each with the template in `FLOW_LESSONS.md`. Don't plan any clip whose action needs walking, a handover or a camera move.

### C4 · Music generation ignored key and structure

- **What happened:** Garran's states 06B and 06C came out in D minor and F minor instead of C minor, even with the key first in the prompt, and one clipped at +0.7 dB. The "six stingers" file came back as one 2-minute piece. Title loops did not join seamlessly.
- **Caught:** Claude's measurement of every delivery (Stage 3 music review, 2026-11-03; Stage 2 title loop).
- **Fix:** pitch-shifted to C minor, cut the stingers from phrase ends, crossfaded loop ends.
- **Overall:** Flow music worked much better than Flow video, but most cues still needed a correction (pitch shift, peak trim, cutting) and some needed a regeneration with an adjusted prompt, so every cue costs review and editing time.
- **Rule:** every music delivery is measured (length, LUFS, peaks, tempo, key) before approval. Cues that must layer or switch share key and tempo, stated first in the prompt, and a pitch shift is the planned fallback. Stingers are cut from a longer cue rather than asked for as several pieces in one file.
- **Rule (fewer cues):** plan **fewer music files** for later stages. Reuse existing cues where the mood fits (exploration beds, stingers, the elder's theme, village and Museum music) and only commission what is new to the stage, typically one exploration cue, one combat cue and one boss cue. Make boss states from one long cue cut into sections instead of four separate generations, and cut stingers from the stage's own cues. The music direction document (`docs/production/campaign_music_direction.md`) names 7 cues per stage today; trim that list per stage before writing its music prompts.

### C5 · Whole categories of assets had no prompt list

- **What happened:** no stage has prompt lists for ambience, sound effects or narration, so M22 shipped synthesized placeholders and subtitles only. Stage 1 music is still placeholder loops except the victory stinger. Stage 2 effect sheets and the Museum collection pictures existed only as placeholders until they were noticed.
- **Caught:** the "Verify Stage 2 art" check and the M22 build, 2026-11-13; the Museum collection in the M22 tests.
- **Rule:** a stage's media pack lists every asset category the spec mentions (pictures, clips or still sequences, music, stingers, ambience, effects, UI icons, Museum entries, narration text), and for each one says either "prompted in file X" or "placeholder until milestone Y". Since 2026-11-16 sound effects are the exception: they are coded, not prompted (J1).

---

## D · Repository and workflow slips

### D1 · Stray files in the Pictures repo

- **What happened:** writing the Stage 3 #362–#380 prompts through the shell broke on quoting and created 13 files named `Subject: …` in `FightForPeace/` (commit `8cd67df`). Pictures PR #44 removed them.
- **Rule:** write prompt files with a file editor, never with a shell heredoc containing quotes. Run `git status` and `git diff --stat` before every commit and confirm only the intended files are listed.

### D2 · Two people push to Pictures `main`

- **What happened:** Guo uploads art from his PC while Claude pushes prompt files and fixes. A replaced file (06B C minor) could have been brought back by a push from a stale clone.
- **Rule:** always `git pull` before pushing to Pictures, on both sides. After pushing a replacement file, tell Guo to pull before his next upload.

### D3 · Prompt files must be on Pictures `main` for Codex

- **What happened:** three times (walk redo, M10 findings, Stage 2 armed walks) the prompt file was first only in the project files or on a PR branch, and Guo had to ask for it on `main` so Codex could read it.
- **Rule:** new or extended prompt files go straight to `FightForPeace/` on Pictures `main` as a docs-only commit, and the reply links the file on `main`.

### D4 · Prompt file names

- **What happened:** the main prompt files followed one pattern (`codex_prompts_stage1.md` to `codex_prompts_stage3.md`, `flow_prompts_stage3.md`, `music_prompts_stage3.md`), but prompts added later for missing media went sometimes into their own file (`codex_prompts_stage2_armed_walks.md`, `codex_redo_walk_cycles.md`, `codex_m10_findings.md`) and sometimes to the end of the main file (Stage 3 #362–#380).
- **Rule (agreed with Guo, 2026-11-14):** keep the current names for every later stage and mission: `codex_prompts_stageN.md` (pictures), `flow_prompts_stageN.md` (Flow clips) and `music_prompts_stageN.md` (music), in `FightForPeace/` of the Pictures repo. Prompts added later for missing or redone media go into a separate file named after the main file plus a topic, like `codex_prompts_stage2_armed_walks.md` (for example `codex_prompts_stage4_flee_runs.md`), not at the end of the main file. The main file's overview points to each added file. Stage 3 #362–#380 stay where they are, since they are already numbered in the main file's index.

### D5 · Documents drifted out of date

- **What happened:** `APPROVED_VARIANTS.md` still listed P06–P11 as pending and had the N01 row backwards. The game repo's `docs/art/stage2/approved-variants.md` and the project-files copy were behind. The portable `README.txt` still said "milestone M12". The refinement copy of `Features_Decisions.md` had lost the 2026-10-21 to 2026-10-31 decisions, and documents lived in two places with different names (campaign review G3, G4).
- **Rule:** one source of truth per document, and the other copies point to it. The PR that imports or approves an asset also updates `APPROVED_VARIANTS.md`. Each milestone checks the README and version strings.

### D6 · Delivered art is not automatically in the game

- **What happened:** Stage 1 and 2 art sat in the Pictures repo while the game drew placeholders, until M6 (first real art) and M22. Even in M22 some items stayed placeholders (outfits as a tint, Stage 2 effects).
- **Rule:** every prompted asset names the milestone that brings it into the game. Each media milestone ends with a list: delivered and used, delivered but deferred (with the milestone), not delivered.

---

## E · Game-code issues found in manual tests

These were fixed in code, but the pattern matters for every new stage.

| What happened | Caught | Rule |
|---|---|---|
| Text not localized: names and words over heads, the controls bar, the pause line (M11); the riding move list (M22) | M11 and M22 tests | Every visible string goes through the text tables. Each new HUD element gets an e2e check in Chinese. |
| Co-op "ghost": a new enemy reused the number of a kneeling one, so both shared a picture | M11 tests (took two rounds) | Entity ids are never reused while the old entity is still on screen. |
| Player 2 joining a solo run got Player 1's hero | M11 tests | The "no hero twice" rule is checked on every join path, not only in hero select. |
| Names of fled enemies stayed on screen; the boss's winch ring stayed after the surrender | M11 tests | Every state that removes an actor also removes its labels and markers. |
| Title music lost before the first click (browser autoplay rule) | M11 tests | Audio requested before the first input is queued and started on that input. |
| Lab panels stayed open in an Academy lesson | M21 tests | Leaving a screen closes everything it opened. |
| Museum and Store missing an icon, a second menu level and previews | M21 tests | New menus follow the existing pattern: icon, two levels for long lists, a preview for every buyable item. |
| The release manifest was written to `docs/release/`, which `.gitignore`'s `release/` also matches, so it never reached CI and the Windows zip job failed (M23); the test had quietly recreated the missing file locally | M23 CI, portable-windows | A recorded file is checked with `git check-ignore` before it is committed, and a record test never creates its own expected file unless asked (`RECORD=1`). |
| CI flakes: Firefox dash double-tap, a WebKit subtitle check that read too early, a timing-sensitive performance test, an 80 ms fake-gamepad tap WebKit never saw and an overflow check that Firefox failed on inline text (M23) | M3, M22, the hero-size fix and M23 CI | Browser tests step by simulation frames and wait for state, never for wall-clock time. |

## F · Found by the Stage 2 acceptance harness (M23)

The M23 harnesses (complete paths, progression sweep, balance, browser sweep in German and Chinese) found these before any player did. Details and numbers: `docs/review/09-stage2-acceptance.md`.

### F1 · An enemy knocked into the end wall stood there forever

- **What happened:** an enemy knocked outside the combat-safe zone (the strip at the room's edge where the director forbids attacks) kept walking to its ring spot, which was inside that strip, so it stood idle for good and the room never ended (Marek on Hard, Mountain + Wind). M14 had seen the same pattern in Stage 1 and blamed the test bot.
- **Caught:** the M23 progression sweep's stall detector.
- **Fix:** an enemy outside the safe zone clamps its ring spot to inside the zone, including its walk tolerance (`packages/sim/src/enemies/ai.ts`). Stage 1 balance moved slightly with it (snapshot updated; Guo_tests M23 asks for a Stage 1 feel check).
- **Rule:** a stall is never "the bot's fault" until the enemy's own state has been checked. Any rule that forbids an action in a zone also makes sure the actor can leave that zone.

### F2 · Ultimate was easier than Extreme

- **What happened:** Ultimate only scaled numbers that were already near their caps, so the balance harness measured it as easier than Extreme in solo and level with it for the twins. A Hard-only substitution (the Enforcer) was a wall in five rooms, and Marek's two Claim Hands on Medium were more than solo heroes could clear.
- **Caught:** the M23 balance harness (every beat, every difficulty, 12 bot variants).
- **Fix:** Ultimate adds one enemy in six rooms (and two more in co-op); the Hard Enforcer stays in three rooms and moves to Extreme in the other two; Medium Marek has one Claim Hand.
- **Rule:** each difficulty step has its own roster lever, not only a multiplier, and the balance harness runs on every difficulty before a stage is accepted (pre-flight item 19).

### F3 · Stage 2 room names stayed in English

- **What happened:** the room HUD title looked up `arena.<room>-waves.name`, a key only Lab arenas have, so every Stage 2 room and Stage 1 lock showed its English name in German and Chinese, although the translated room and beat names existed.
- **Caught:** the M23 browser sweep (fallback list must be empty).
- **Fix:** `arenaName()` in `apps/game/src/text/i18n.ts` uses the beat or room name key.
- **Rule:** the per-language browser sweep for a stage asserts the fallback list is empty on every in-play screen, not only on menus.

### F4 · Keyboard and gamepad gaps in menus

- **What happened:** the Museum Investigation panel scrolled but could not be reached by the keyboard (axe: scrollable-region-focusable); and the D-pad skipped the full-width "I understand" consent button for cheats, jumping to Done, because navigation compared box centres.
- **Caught:** the M23 browser sweep (axe) and the gamepad-only cheat test.
- **Fix:** scrolling panels are focusable named regions (`Panel scrollLabel`); D-pad navigation measures the gap between boxes (`apps/game/src/shell/nav.ts`).
- **Rule:** every new menu gets a gamepad-only e2e path through its main action and an axe check.

## G · Found while building the shared engine features (M24)

M24 checked every mechanic of the later specifications against the engine and built the 17 missing ones. Record: `docs/review/10-combat-constitution-audit.md`.

### G1 · Registry and arena order is saved state

- **What happened:** the new Lab arenas were first loaded before the greenhouse arenas. Arena, weapon and enemy indices are part of the saved world, so three Stage 2 golden replays (greenhouse and Marek) changed their hash although no rule had changed.
- **Caught:** the golden replay test.
- **Fix:** weapon and enemy order is frozen in `generate.ts` (`FROZEN_WEAPONS`, `FROZEN_ENEMIES`), new files are appended, and new arena files load after every stage and greenhouse arena.
- **Rule:** new content is always appended to a registry; a changed golden replay hash is a bug until proven to be an intended rule change.

### G2 · Test the effect, not the field

- **What happened:** the heavy gun's slow walk set the speed, and its unit test checked that speed, but the controller moved the fighter by another variable, so the hero walked at full speed.
- **Caught:** a scene test that measured the distance walked.
- **Fix:** the controller moves by the fighter's own velocity (`packages/sim/src/movement/controller.ts`).
- **Rule:** a mechanic's test checks what the player sees (distance, damage, state on screen), not the field that is supposed to cause it.

### G3 · Food rules differed between specs

- **What happened:** Stage 1 and 2 food is eaten on touch, but the Stage 3 spec (section 10.2) and two missions ask for food picked up with `J`, carried and eaten later. No milestone had planned it.
- **Caught:** the M24 audit, row 4.5.
- **Fix:** carried provisions (E13) as a weapon class; food on touch stays for Stages 1 and 2.
- **Rule:** before a stage's content starts, every mechanic its spec uses has an audit verdict (pre-flight item 20).


## H · Found while building the objective and grade framework (M25)

M25 moved the Stage 1 and 2 grades onto one shared module and built protected units, hostile channels and evidence cases (plan `docs/superpowers/plans/2026-11-15-m25-objective-and-grade-framework.md`).

### H1 · Moving a formula needs the old formula as its test

- **What happened:** the Stage 1 and 2 grades, the Response Record letters and the Preservation bands were each written in their own file; moving them onto one module could change a rank on a boundary (a cap compared on points instead of share, a truncation in another place) without any existing test noticing, because the tests only checked a few typical runs.
- **Caught:** while planning M25's rule 1 ("no behaviour change").
- **Fix:** `packages/sim/test/m25-grade.test.ts` keeps a copy of the M24 formulas and compares them with the module on hundreds of synthetic run records and on bot runs of both stages; the letters are compared on every score from 0 to 100.
- **Rule:** when shared code replaces per-stage code, the old code stays in a test as the reference until the next stage ships, and the comparison covers the boundaries (every value of a 0–100 scale), not only typical runs.

### H2 · A test bot must ignore enemies that no longer fight

- **What happened:** the first scripted run of the test room never sealed the evidence: the script fought "any enemy within reach", and a surrendered recruit stood next to the case for good, so the hero kept swinging at it.
- **Caught:** `packages/sim/test/m25-scene.test.ts`.
- **Fix:** the script treats only combatants (`nonCombatant` false) as a reason to fight.
- **Rule:** every bot and script that decides "an enemy is near" uses the same combatant test as the game (surrendered, fleeing, defeated, noncombatant and disguised figures do not count).

### H3 · Condition ladders are data, never a timer

- **What happened:** Stage 3, 4, 7, 8 and five Curated Missions each described their own condition ladder in prose (campaign review G13); the risk was that each stage would code its own, and that some would drift into elapsed-time rules, which Stage 3 review S3-1 forbids.
- **Caught:** campaign review G13; built in M25.
- **Fix:** ladders and evidence outcomes live in `packages/data/objectives/objectives.yaml`; a unit's condition is a pure function of its completed hostile actions; a test runs 3,000 frames with no enemy and checks the condition never moves.
- **Rule:** a later stage adds a ladder or outcome table to `objectives.yaml` and names it; it never adds its own condition code. Every ladder change shows in a visible event (pre-flight item 21).

---

## I · Found while building the Mission Hub and Run Archive (M26)

M26 put every Mission Mode entry on one data catalogue and gave the Run Archive its full entries (plan `docs/superpowers/plans/2026-11-16-m26-mission-hub-packaging-run-archive.md`).

### I1 · Stable IDs were written two ways

- **What happened:** the code used kebab-case content IDs (`story.stage2.prosperity-under-siege`) while several specs wrote underscores (`story.stage3.herb_mountain`, `curated.vanishing_survey`). A save keys records by these IDs, so a second spelling would split one mission's records in two.
- **Caught:** while writing `missions.yaml`.
- **Fix:** kebab-case everywhere; the generator refuses an ID whose prefix is not its family.
- **Rule:** an ID is written once in data and validated; specs refer to the data file, never invent a spelling (pre-flight item 22).

### I2 · The Run Archive only kept clean clears

- **What happened:** the M10 archive slot was filled by `recordClear`, which only ran for clean full clears, so Cheat-Assisted, practice and failed runs vanished, although spec §7 wants every run with labels.
- **Caught:** while planning the Archive replay.
- **Fix:** `archiveRun` writes one labelled entry for every finished run; `recordClear` only updates the mission record.
- **Rule:** a record of "everything" is written at the one place every run passes (results), not inside a rule that filters runs.

### I3 · A shell screen opened before the first frame

- **What happened:** the Lab profiles open the Hub at once; pressing Replay fast reached the lobby before the art finished loading, and the lobby read the player prompt views the first frame publishes: a blank screen.
- **Caught:** by the M26 browser test.
- **Fix:** the play-flow screens compute the prompt context themselves when no frame has published it yet.
- **Rule:** shell screens never assume the simulation has run; anything they read from the frame loop has a fallback.

## J · Sound effects are made in code (2026-11-16)

### J1 · Sound effects stayed one-tone placeholders, and Stage 3 had no sound list

- **What happened:** Stages 1 and 2 shipped with M13/M22 placeholder sounds: one beep or noise burst per family, so the ten run events all sounded alike, the six grenade drill steps were nearly identical, and the shared fight sounds (hits, guard, Exact Block, Counter, Combo Breaker) were plain tones that every later stage inherits. Stage 3 had prompt files for pictures, Flow clips and music, but no sound effect list at all.
- **Caught:** by Guo on 2026-11-16, when asking for the Stage 3 sound effects before M27.
- **Fix:** every sound effect is a coded recipe (`packages/platform/src/media/sfxKit.ts`, `stage12sfx.ts`, `stage3sfx.ts`, listed in `codedSfx.ts`): 56 shared and Stage 1/2 sounds and 89 Stage 3 sounds under their existing logical ids. The Lab panel **Sound effects** plays each group, and `node tools/audio/render_sfx.mjs` writes them all as WAV files for listening outside the game.
- **Rule:** **sound effects are always coded by Claude**; Guo makes the pictures, music cues and title loops. A new stage's sound effects are derived from its spec (weapons, enemies, boss, environment, pickups, warnings) and written as recipes before the stage's systems milestone, with stable `sfx.<family>.<variant>` ids, a mixer category (warnings and tells `critical`, confirmations `confirm`) and a Lab group, and Guo listens in the Lab before the PR merges. No sound effect prompts are written for an outside generator (pre-flight item 23).

## K · Found while building the Stage 3 systems (M27)

M27 put every Stage 3 weapon, bandit role, Garran Voss, the quarry scenery and the mountain horse on the engine as data (plan `docs/superpowers/plans/2026-11-17-m27-stage3-systems.md`).

### K1 · New data files sorted before the frozen ones

- **What happened:** the registries are built from the data folders in file-name order, and the Stage 3 files (`ambusher`, `bruiser`, `hiking-staff`, ...) sort before `m24-*`, so they would have shifted every M24 weapon and enemy index that saves, replays and snapshots encode.
- **Caught:** while adding the first Stage 3 weapon (the M24 registry test).
- **Fix:** the M24 files joined the generator's frozen lists; Stage 3 files are appended after them. Tests for "these come last" now check the earlier block keeps its order and later milestones only append.
- **Rule:** every milestone's data files are added to the frozen lists in the same PR (lesson G1), so the next milestone's names can never sort in front of them.

### K2 · A boss's story lines played for another boss

- **What happened:** Tomas's subtitles were shown whenever "a boss is in the room", so Garran's Lab fight opened with Tomas talking about Marek.
- **Caught:** on the M27 screenshots.
- **Fix:** the lines are keyed to Marek's kit.
- **Rule:** story lines, captions and portraits are keyed to the character's kit id, never to a role ("the boss", "the rider").

### K3 · Weapon sheets drawn in another outfit than the hero wears

- **What happened:** the Stage 3 axe, hammer and staff sheets were drawn in the Stage 3 outfit, but the Lab rooms dressed the heroes in the Stage 1 outfit, so a hero changed clothes on every pickup and drop.
- **Caught:** by Guo in the first M27 test.
- **Fix:** the S3 outfit redraws are imported (`tools/art/import_s3_outfit.py`, scales measured against the originals) and `SpritePicker.setOutfit('s3')` dresses the heroes in Stage 3 rooms; an armed walk without an S3 redraw falls back to the S3 walk with the weapon in hand.
- **Rule:** every armed sheet is drawn in the outfit the hero wears where that weapon appears, and the renderer picks the outfit per room. A mode with free outfit choice needs each weapon sheet per outfit, or the outfit fixed per stage.

### K4 · A riding sheet without a stride cycle

- **What happened:** each horse sheet holds one pose for walk, trot, turn and halt, so a riding horse's legs never moved.
- **Caught:** by Guo in the first M27 test.
- **Fix (interim):** the two side-view poses alternate; GALLOP sheets (four-frame loop) were prompted.
- **Rule:** every animal or vehicle that moves across the screen gets a looping locomotion sheet in its first prompt batch.

## L · Dash and run patch (2026-11-18)

### L1 · The dash was too short to dodge with, and sounded like an impact

- **What happened:** the M1 dash (14 frames, 126 px, no evade, turning the hero round on a backward double tap) could not get out of a typical enemy reach (about 175 px) once the wind-up was seen, and its sound reused the stone-grit layer, so it read as a clash.
- **Caught:** by Guo after several play sessions (2026-11-18).
- **Fix:** an 18-frame dash of about 197 px across and 127 px in depth with an ease-out, a backstep (away from the nearest enemy, facing kept) and a depth sidestep that evade on frames 3 to 8, an 8-frame dash recovery, double tap and hold to run, and a wind-gust dash sound. F&D Module 1 amended.
- **Rule:** movement numbers are checked against the enemies' real reach and wind-up (hitbox front edge plus the hurtbox half width, and startup frames) before a movement milestone is accepted, not only against an empty room.

### L2 · Bot balance numbers follow any movement change

- **What happened:** the arena bot never dashes on purpose, but its facing turns are fresh direction presses, so two quick turns make an accidental double-tap dash. Changing only the dash length moved the Stage 2 bot runs by ±2 clears out of 12 and changed restarts from 3 to 5 or 16 to 4; one strict ordering assertion (Marek has the fewest clears) failed by one clear.
- **Fix:** the bot snapshots were re-recorded and the Marek assertion allows one clear of noise when Marek still leaves the least Health of every beat.
- **Rule:** read the bot balance table as a shape (which beats are hard), never as exact counts; a movement change re-records it in the same PR.

## M · CI patch (2026-11-19)

### M1 · The Chromium village timeout grew with the art

- **What happened:** main's Chromium end-to-end job failed again and again at the first step after the first-launch setup: the village did not appear within Playwright's default 5 s. Firefox and WebKit passed, and a re-run failed on other tests in the same way.
- **Cause:** the game loads every approved sprite sheet when it starts (about 730 images, 680 megapixels, 2.7 GB as RGBA). A CPU profile of setup to village showed 3.5 s in `texImage2D` alone: the CI runners draw WebGL in software, so the texture uploads hold the main thread while the shell tries to change screens. At a 4x CPU slowdown the village appeared 25 s after the click. Each art import made it a little worse, which is why the failure crept in.
- **Fix:** the end-to-end tests wait up to 20 s for an expectation on CI (`expect.timeout` in playwright.config.ts).
- **Rule:** the art budget is a running cost: loading only the sheets a stage and its picked heroes need (instead of all of them at start) is the real fix and is tracked as a follow-up.
- **Again (2026-11-22):** after the lance redraws, the pursuit test's wait for the simulation to start (20 s) ran out on main: the simulation starts only once every sheet has loaded, which takes about 19 s locally at full speed. That wait is now 90 s.
- **Real fix (2026-11-22):** sheets now load per family when first drawn (`apps/game/src/scenes/artLoader.ts`): props, effects and villagers at start; each hero, hero outfit and enemy art when it first appears; an arena's enemy roster as soon as the arena starts. While a fighter on screen still waits for its sheets, the game holds the simulation, so nobody acts as a greybox. The pursuit now starts in about 9 s instead of 19 s, and a story beat in about 6 s instead of 20 s.
- **Rule now:** draw code asks `this.art.has(sheet)`, never `this.textures.exists(sheet)` directly, for hero and enemy sheets, so a sheet that is not loaded yet starts loading and holds the simulation instead of silently drawing a greybox.
- **Online games load everything first:** holding one computer's simulation cost resyncs, and so did a sheet decoded mid-match or during a rejoin on CI (the main thread stalls, the other computer runs on). Online, the Wi-Fi screen loads every sheet, and Host and Connect stay disabled ("Loading art…") until they are in (`onlineArt.ts`), before any link exists; matches do not hold for art.
- **Loading screen (2026-12-20):** holding the simulation for art still showed the start of a run half drawn: greybox heroes, and from Stage 2 on an empty backdrop until the area's layers arrived (the backdrop never held the run). Guo asked for a loading screen. Now every new world (any mode's run start, a restart, a resumed run, Free Practice, Move Preview) plans the pictures the whole run can still reach (`apps/game/src/scenes/artPlan.ts`: the heroes in each outfit the run uses, every reachable beat's enemy rosters, corridor riders and backdrop areas), loads them behind one loading screen with a progress bar (`scenes/loading.ts`, `ui/LoadingScreen.tsx`), and shows the game only once nothing is loading and nothing on screen is missing. A load that is fast (art already in memory) shows no screen at all. A picture still missing in the middle of a run holds the run as before, and shows the same screen after a quarter of a second.
- **Rule now:** a new kind of beat, mount or enemy art must be reachable from `artPlan` (a unit test checks that every stage's plan names only real art families and areas). Phaser reports `filecomplete` only after its whole batch is in, so progress counts `load` (`FILE_LOAD`) events.

---

## Pre-flight checklist: before writing any new stage's prompt files

Run this for Stage 4 onwards, each Curated Mission and every other mode. Stage 4 starts only after its spec readiness review.

**Spec and story**

1. The stage spec has passed a readiness review (like review 07 for Stage 3), and its open decisions are closed.
2. Every character's name (EN/ZH/DE), age and look match the character table (C1).
3. It is decided which outfits get full sheets in this stage, and the sheet count per hero is known (C2).

**Coverage matrix (write it at the top of the prompt file)**

4. Every playable hero × every outfit they can play in × every weapon of the stage (pickups, drops, Remix and mission weapons) has stance/attack sheets **and** an armed walk (A2, T2), one-handed weapons included. Heroes added since the last stage are included; the matrix has no "no walk" cell without a stated reason.
5. Every character has every on-screen movement as a cycle of 4–6 cells: walk, run, flee or withdraw, walk away after rescue, and each state variant (dismounted, disarmed, phase change, injured). Characters that never move are listed as "stands only" (A3). Retreats, withdrawals and exits after a defeat count as movement: a WITHDRAW, EXIT or CAPTURE story sheet never replaces the walk, and the game plays a cycle whenever the body moves (T1).
6. Every story scene is a still sequence with a start and end picture, localized subtitles and a transition; the stage plans one Flow clip (the title loop) and none with people (C3).
7. The music list is the smallest that works: existing cues reused where they fit, new cues only for what is new, boss states and stingers cut from longer cues (C4).
8. Music, stingers, ambience, UI icons, Museum entries and narration text each say "prompted in file X" or "placeholder until milestone Y" (C5). Sound effects are not prompted: they are coded (item 23).
9. Every asset names the milestone that brings it into the game (D6).

**Prompt text**

10. Locomotion prompts name the leading leg and arm in every cell, forbid repeating the first half, and end with the self-check (A1). They contain the viewer-side swap block from the first version: the near arm drawn over the body, where the forward hand sits against the torso in cell 1 and cell 4, and cells 4 to 6 drawn fresh (T5). Every delivered sheet with walk or run poses, including enemy and NPC `IDLE-WALK` sheets, is checked by laying cell 4 over cell 1 before approval: the forward arm on the other side of the torso and a different foot in front (A5, T5).
11. Every character prompt says it faces right in every pose, including flee and exit poses (A4).
12. Every gameplay sheet attaches the model sheet and the IDLE sheet and says "exactly as tall as the idle sheet"; armed sheets also attach the weapon sheet (B1).
13. Every prop states its size relative to hero height (B2).
14. The standard clauses are in: cell margin, transparent gaps, nothing in a neighbouring cell, no decals, motion lines or text, copy props exactly from the attached sheet (B3).
15. Anchors come first in the file, are reviewed as a cast for distinct looks and unique ID colours, and later prompts attach the approved version (B4).

**Back-apply and publish**

16. Every new lesson found while writing is also checked against the stages already prompted, even ones that are "complete" (A2: the Stage 2 armed walks were missed this way).
17. No **Save as** path of the prompt file exists yet in the Pictures repo and no new folder or ID prefix is used by an earlier stage (T4). The prompt file is written with a file editor, `git status` shows only the intended files, and it is pushed to Pictures `main` after a `git pull` (D1–D3). Its name follows D4: `codex_prompts_stageN.md`, `flow_prompts_stageN.md`, `music_prompts_stageN.md`, and later additions in `codex_prompts_stageN_<topic>.md`.
18. This file stays the living base: every new finding is added here as a lesson in the same PR as its fix, and this checklist gets a new item when the finding needs one.

**Before the stage's acceptance**

19. The balance harness runs every beat on every difficulty and each difficulty has its own roster lever (F2); the complete-path, progression (with stall detector) and German/Chinese browser sweeps pass with no fallback text (F1, F3); every new menu has a gamepad-only path and an axe check (F4).
20. Every mechanic the stage spec uses has a verdict in the Combat Constitution audit (`docs/review/10-combat-constitution-audit.md`); rows marked Engine or Module are built and tested in the Lab before the stage's content work starts (G3).
21. Every condition ladder, evidence outcome and stage grade of the stage is data on the M25 modules (`objectives.yaml`, the stage's `grade`), with a test that the condition never changes without a visible hostile action (H3).
22. Every new mission, Chronicle, Remix or operation is a package in `packages/data/missions/missions.yaml` with its stable kebab-case ID, version, canon label, story gate and hero rule; the spec names that ID (I1).
23. The stage's sound effects are coded recipes in `packages/platform/src/media/` (one per sound the stage plays, its own Lab group), Guo has listened to them in the Lab, and the prompt files list no sound effects for an outside generator (J1).
24. Life recovery items are taken by walking over them and every other item only with the Grab button (T3); the spec names any approved exception, and the systems milestone has a test for both halves of the rule.
25. Every new weapon **and every new mount** (horse, motorbike, boat or any other ride) of the stage, mission or mode is prompted for **every hero the hero picker can offer**, not only for the heroes the story uses there: the **four main heroes in their two outfits each** (the Stage 3 outfit and the base outfit of Stages 1 and 2) and **every other hero (historical, guest or unlockable, such as Lin Lan) in their one outfit**. Store preview outfits are not included. Weapons get stance/attack sheets and an armed walk; mounts get the mount, ride, mounted attack and dismount sheets. The coverage matrix shows the full heroes × outfits × weapons and mounts grid, and a hero added later gets the sheets for every earlier weapon and mount in the same prompt file that adds them (U1).

**Phase A of every milestone (the core systems or curated DLC part, as M32a was)**

26. The **Phase A scale check** (lesson W2, eight steps) is done before the Phase A pull request is opened, and its result table is in the PR description. No Phase A art import is merged without it.

**Before handing a prompt file to Codex**

27. Every prompt with a weapon, a fight move, a uniformed team or a custody pose has passed the **refusal check** (lesson AE1): no "Movement character" sentence, no attack verbs (bash, strike, burst, aim at), plain workwear wording for opposing teams, and each armed hero sheet written as a swap of an approved anchor sheet that is attached. Each such entry already says what to do if Codex refuses it (the Flow fallback).

**Every art import (props, machines and backdrop layers as well as characters)**

28. Every cut-out picture is checked against a **dark** background at 3x zoom before it is merged, not only its alpha, and the import runs the edge check on it: `python3 tools/art/defringe_env.py --check <name>` for props, machines and backdrop mid and foreground layers, and the importer's `defringe` for hero sheets. A light rim found there is cleaned in the same PR (AR4, AS1).

## N · Found while building the Stage 3 journey (M28)

### N1 · A scenery surface across the whole floor depth walls off an arena exit

- **What happened:** the first bot run through Stage 3 stopped for good in three quarry and camp arenas. Each had a surface at the right edge authored as `z: 800, hd: 200`, which covers the floor from top to bottom, so nobody could reach the exit.
- **Fix:** those surfaces are short posts (`z: 660, hd: 50`), and the Stage 3 bot steps round anything that holds it still for half a second.
- **Rule:** every stage arena is cleared end to end by the bot in a test (`packages/sim/test/m28.test.ts`), solo and in co-op, before the stage is accepted; a Lab room that only tests one fight does not show a blocked exit.

### N2 · A new story stage needs its intro route, not only its chapters

- **What happened:** the Stage 3 chapters were built and listed, but the shell sent every stage after Stage 2 from What's New straight to the briefing, so *Silvermist* never played. Only the browser test that walks Play → Stage 3 caught it.
- **Fix:** Stage 3 goes What's New → intro → briefing like Stage 2.
- **Rule:** each story stage has one browser test that walks the real Play flow from the village to the results, not only debug hooks.

### N3 · Data names need their Chinese and German in the same milestone

- **What happened:** the English stage, beat, arena, corridor, achievement, Store and Academy names come from the data files and are complete at once; their Chinese and German live in the milestone's strings file and are easy to forget. The catalogue test (`tests/lint/catalogues.test.ts`) lists every missing key.
- **Rule:** run the catalogue test right after the data is in, and take every agreed name from the spec's name tables (Stage 3 §22.3–§22.5) exactly.

## O · Found while hardening Stage 3 (M29)

### O1 · A sweep over every beat, difficulty and line-up finds traps a single run never meets

- **What happened:** the progression sweep (17 beats × 5 difficulties × 10 line-ups) stopped twice for good. A mounted raider whose lane crossed solid scenery (the Outer Fence's timber, the Watch Path's post) rode into it and stood there, so the arena never cleared. And two heroes hitting Garran from both sides during a closing Stagger window kept him in hitstun forever: the window waited for him to get up, and he never could.
- **Fix:** a rider's pass ends in front of solid scenery as it does at the arena edge (`shared/riders.ts`); a closing Stagger window waits at most one more window length (`enemies/boss.ts`), so solo fights and the golden replays keep their timing. With that fixed, the sweep reached a third trap: the terrace post stood 70 units from the right edge, Garran knocked behind it walked into it on his way to the winch for good, and no hero fitted in to reach him. The post now stands flush with the edge.
- **Rule:** any "wait until X" in the simulation gets an upper bound; scenery stands either flush with an edge or with room for a hero behind it (N1 again), and each stage keeps a sweep from every beat in co-op as well as solo.

### O2 · A continue must keep everything the record already shows

- **What happened:** after a continue, a research record left disturbed or unsealed, and Tomas's cabin moment, were gone: the checkpoint restore kept only sealed cases and the story flags of the checkpoint itself, so the beat played them again as new.
- **Fix:** a continue keeps every case record and story moment of the run; a case comes back in the state it was left, and a later seal updates the record (`stage/run.ts`).
- **Rule:** a checkpoint test continues once in each segment and compares rescues, cases and story with the moment before the defeat, not only with the checkpoint.

### O3 · Count the population against the spec before tuning anything else

- **What happened:** no solo bot could finish Stage 3 on Medium. The arenas had 35 ordinary enemies on Medium and 27 on Easy, where the spec asks for about 30 and 22; with Health carried between seventeen beats, the extra fights added up.
- **Fix:** seven Medium extras start on Hard and four Easy enemies on Medium (Medium 28, Easy 23). The bot also walks to food when its Health is low, as a player would.
- **Rule:** the balance pass starts with a count of enemies per difficulty against the spec's numbers; only then tune enemy values.


## P · Found while building Storm over Qinglan (M30)

### P1 · A test bot must know every objective variant the data adds

- **What happened:** the first bot runs of *Storm over Qinglan* stopped for good in the Flooded Clinic. The group's recovery case is optional and done once collected, but the Stage 3 bot still walked to it to seal it, stood beside it holding nothing and never left the beat.
- **Fix:** the bot skips an optional case once it is collected (`packages/sim/test/stage3Bot.ts`); with that, every line-up cleared the mission.
- **Rule:** when data gains a new kind of objective (optional, branch-only, timed), the bots and the sweeps learn it in the same change, and a bot that stops moving outside a fight is a failure to investigate, never a slow run.

### P2 · New run facts go into spare bits of existing fields

- **What happened:** the mission needed two new facts per run (a group's recovery, Mara's brake). New encoded fields would have changed every golden replay's hash.
- **Fix:** both ride in the high bits of fields that already exist (`recovered << 16`, `brake << 16`), which are zero in every earlier stage, so every golden replay kept its hash and only the rules-version stamp changed.
- **Rule:** before adding an encoded field, look for a field whose high bits are always zero in the existing content; record the packing next to the encoder.

### P3 · A Curated Mission on the stage engine is still a mission everywhere else

- **What happened:** launching the mission as a stage file would have archived its runs as a story stage, opened no Museum record and paid its achievements to no content id.
- **Fix:** one lookup (`missionOfStage`) decides it: the archive uses the package's id, family and canon, the clear goes through `completeMissionStage` (Museum record, emblem, title, idempotent), and `contentIdOf` and `stageOfContent` map the stage file to its package and to the stage it follows.
- **Rule:** when a new kind of content reuses an engine, list every place the engine's content is named (archive, records, achievements, Museum, rewards, spoiler gates) and route each one explicitly.


## Q · Found while building the Stage 4 systems (M31a)

### Q1 · An enemy test that idles in a live room is testing the wave, not the rule

- **What happened:** the first chain-of-custody tests failed in ways that had nothing to do with the rule under test: the next wave spawned beside the hero and knocked him out while the test waited for a protected group to reach safety, and a hold check failed because a wave enemy hit the hero mid-hold.
- **Fix:** the tests clear the room first (arrive, remove the enemies, mark the encounter won) and then drive the objective alone; the channels are tested with a single named enemy placed by the test.
- **Rule:** a test of one objective rule removes every other actor first; whole-room behaviour belongs in the scene sweep (`m31-scenes.test.ts`), which runs every room solo and co-op.

### Q2 · Presentation tags must not reuse another stage's tag

- **What happened:** the Stage 4 handcart run was first tagged `cart`, the Stage 3 mine-cart tag, so the quarry mine-cart picture and rumble would have been drawn on the Changling road.
- **Fix:** the Stage 4 mover is tagged `handcart` (tags are presentation only; the simulation never reads them).
- **Rule:** a new stage's scenery gets its own tags; check `drawScenery`, `drawMoverArt` and the sound tracker for every tag before reusing one.

### Q3 · A claim in a review is checked against the code before it is written down

- **What happened:** the builder review first stated that score and Credits never count a rival's withdrawal. The stage score table has a `fled` value, and a withdrawing rival is a fleeing fighter, so a Stage 4 stage run would have paid for it.
- **Fix:** the review now makes it an M31b condition (exclude a rival's withdrawal from the score, with a test).
- **Rule:** every "cannot" in a review names the code or test that makes it true; where none exists, it is a condition for a later milestone, not a pass.

### Q4 · A packed code needs a test at the edge of every field

- **What happened:** route codes packed the weapon into four bits (kit × 16 + weapon). Since Stage 3 there are more than sixteen weapons, so weapon 16 onwards decoded as another kit's weapon: thrown tools flew through enemies and food did damage (Guo's M31a playtest). The Stage 3 and Storm balance tables had been recorded with the broken throws.
- **Fix:** weapons from 16 on use a wide code (base + kit × 256 + weapon); codes of weapons 0 to 15 are unchanged, so every golden replay keeps its hash. A test decodes the code of every action of every weapon for heroes and enemies.
- **Rule:** any packed number gets a round-trip test over the whole registry, so a registry that grows past a field fails a test instead of a playtest.

### Q5 · A state change outside the reaction code must clear the reaction flags

- **What happened:** with throws fixed, the Storm bot stalled at Mara: the hero had been launched into its protected air recovery just as the beat changed, and the beat start set it Idle without clearing `protectedRecovery`, so no enemy would ever attack it. Similarly, the Counter Grappler's Combo Breaker had no pose and vanished.
- **Fix:** `placeHero` clears the protection flags; every enemy state falls back to the kit's idle pose, and a test draws every Stage 4 kit in every state.
- **Rule:** code that sets a fighter's state directly resets every flag the reaction code would have cleared; a sprite test covers every state, not only the expected ones.

## R · Found while building the Stage 4 journey (M31b)

### R1 · A per-beat probe shows where a journey is too costly before the full bot run does

- **What happened:** the first full Stage 4 bot runs never reached Kael. A probe that starts every beat with full Health and measures what the beat costs showed the opening acts costing more than a life between checkpoints, and a Bike Pursuer arena where the bot stood mid-floor while the passes wore it down.
- **Fix:** the opening encounters were lightened at Easy and Medium without changing the §10 counts (fighters moved between beats and difficulties), and the test bot learned to guard a pass in its lane and strike a rider at rest.
- **Rule:** before a journey test, measure each beat alone and compare each checkpoint segment with one life plus its food; move fighters, do not change the agreed totals.

### R2 · A co-op run finds the waits a solo run never meets

- **What happened:** two heroes pinned against the arena edge in a rider's lane pushed the bike back every frame, so the pass never ended and the arena never cleared (the Medium co-op bot run, lesson O1 again).
- **Fix:** a pass ends after one crossing of the arena plus half a second.
- **Rule:** every movement that "goes until it arrives" gets a frame bound; run each journey in co-op as well as solo before calling it done.

### R3 · Items for the second hero must not depend on the first frame

- **What happened:** the second hero's lunchbox was spawned when the beat began, but the second player's hero only exists from their first input, so a co-op run that started at a beat never got it.
- **Fix:** a hero who joins mid-beat brings the beat's co-op items with them.
- **Rule:** anything that depends on the number of players is decided when a player joins as well as when a beat begins.


## S · Found while bringing in the Stage 4 media (M31c)

### S1 · A chapter's title key comes from the last part of its id

- **What happened:** Kael's moment at the facility gate was first called `cine.stage4.moments`; chapter titles are looked up as `m22.chapter.<last part>`, and `moments` already named Storm over Qinglan's *At the Turnout*, so Stage 4 would have shown the wrong title.
- **Fix:** the moment is `cine.stage4.final-approach`; a translation check lists every chapter title key the new chapters need.
- **Rule:** a new cinematic's last id segment must be unique across all stages (or its title key must be checked against the existing catalogue before it is used).

### S2 · Beat tracking drifts on steady cues; give them their tempo

- **What happened:** the loop builder tracked *Wheels under Pressure* at about 80 BPM instead of 116, so the planned loop no longer fit the file.
- **Fix:** steady cues are cut at their known tempo (fixed-tempo tracking); only the rubato cues use free tracking from a start tempo.
- **Rule:** when the tempo of a generated cue is known, pass it to the tracker; check every planned loop against the file before building.

### S3 · A muted clip shot must wait for its narration like a still

- **What happened:** Guo's playtest: the last line of *A Road Chosen Freely* was cut off by the results screen. The final shot has a clip, and the narration hold skipped every shot with a clip, even when the clip is muted or shown as its stills.
- **Fix:** only a clip that plays with its own sound keeps its own clock; any other shot waits for its line, and a muted clip pauses while it waits.
- **Rule:** decide holds by what is actually on screen and audible, not by what the shot definition could show.

## T · Found in Guo's Stage 4 playtest (2026-12-06)

### T1 · A withdrawal sheet is not a walk: every move off screen needs a walk or run cycle, in the art and in the code

- **What happened:** after Chen Yue reached her Resolve floor and withdrew, her legs did not alternate while she left. Her WALK sheet (Stage 4 #096) was delivered and imported, but the game played her WITHDRAW sheet instead: a story sequence (turn, run two steps, kneel, bandage, raise a hand, help someone up) drawn in place, then held its last pose while the simulation slid her off the screen. Soren Beck had the same bug. A check of every moving character then found more: the Storm Brawler, Hook Looter and Timber Breaker fled on one held IDLE-WALK pose although their WALK sheets existed, the Relief Snatcher had no flee pose at all, and five pictures were never prompted: Kael's walk in Burdened Resolve (his only walk shows the jacket he has taken off), Garran's walk without the Hookstaff (he glides on two guard poses), the Rainstep Feinter's and Crew Caller's walks (two IDLE-WALK poses only) and the Glasshouse Runner's run (the same arm forward in all four run poses, the A5 problem on an IDLE-RUN sheet). The M31a test even checked that the withdrawing rival showed the WITHDRAW sheet, so it locked the bug in.
- **Caught:** Guo's Stage 4 playtest, 2026-12-06 ("she ran away, but her legs were not alternating").
- **Fix:** a withdrawing rival plays its turn (WITHDRAW pose 1) for a moment and then its WALK cycle; any enemy without a flee sheet leaves on its WALK or RUN cycle, else through the walk poses of its idle sheet, never on one held pose. Kael's and Garran's new walks are wired so they are used once imported. The missing pictures are prompted in `codex_prompts_missing_walking.md` in the Pictures repo (MW01–MW05 needed, MW06–MW14 flee runs nice-to-have), with a coverage table of every character that moves on screen.
- **Rule:**
  - **Art:** for every character, list every way it moves on screen **including retreats, withdrawals, exits and flights after a defeat, a broken morale or a captured leader**, and every look it can move in (disarmed, changed clothes, phase change). Each needs its own walk or run cycle of six poses with the legs alternating (A1, A3). A sheet named WITHDRAW, EXIT or CAPTURE is a story sequence drawn in place, not a cycle; it never replaces the walk.
  - **Code:** a state in which the simulation moves a body (any `vx`/`vz` other than zero: walk, flee, withdraw, escort, run home) must pick a locomotion cycle; a one-shot sheet may only play while the body stands still, or for its first short beat (a turn). A test walks every enemy kit through its moving states over a few frames and fails when one pose is held, or no pose is drawn, while it moves.
  - **Review:** when a sheet is wired, check its state against what the simulation does in that state (does the body move?), not only that the sheet exists.

### T2 · Every new weapon needs an armed walk for every hero and outfit, even a one-handed one

- **What happened:** the same gap as A2 came back three times. Stage 4's Folding Road Baton and Tire Iron had stance and attack sheets but no walks, so the heroes walked with the plain walk and the tool pasted next to the hand until the walk sheets were drawn after Guo's M31a test (both outfits, Google Flow). Guo saw the same gap in *Storm over Qinglan*. The Stage 5 prompt file then planned the Raider Short Saber for young Sheng Guo, Liang Zhen and the four modern heroes in both outfits with "one-handed, so no walk sheet" in the coverage matrix; the delivered set of 282 pictures had ten saber sheets and no saber walk.
- **Caught:** Guo's Stage 4 playtest (M31a) and Guo's review of the delivered Stage 5 pictures, 2026-12-06 ("we still need pictures for each hero and each outfit of walking with Saber").
- **Fix:** Stage 5 Batch B12 (#283–#292 in `codex_prompts_stage5.md` in the Pictures repo): a saber walk for Sheng, Liang and each modern hero in the Stage 3 and the Stage 1 and 2 outfit. Each attaches the approved saber sheet of the same hero and outfit; the saber hand stays low and still, the free arm swings and swaps between cell 1 and cell 4.
- **Rule:** the coverage matrix lists **every playable hero × every outfit they can play in × every weapon the stage adds** (pickups, drops, Remix weapons, mission-only tools), and every cell has a stance/attack sheet **and** an armed walk. "One-handed", "light", "small" or "thrown" is never a reason to skip the walk: a one-handed walk keeps the weapon hand still and swings the free arm. A weapon that really is never carried while walking (dropped on pickup, used in place) says so in the matrix with the reason, and the game drops it before the hero walks. Check the matrix for "no walk" before the prompt file is published (pre-flight item 4).

### T3 · Pickups: life recovery items are taken by walking over them; everything else needs the Grab button

- **What happened:** the pickup rule changed between stages and had to be fixed after testing more than once. Stage 1 and 2 food is eaten on touch. The Stage 3 spec asked for food picked up with `J`, carried and eaten later (G3, E13); Guo's M28 tests then changed Stage 3 back to eating food by walking over it. The M31a Stage 4 Lab rooms started again with carried provisions eaten with **W + J**, Guo found the same food problem in *Storm over Qinglan*, and the Stage 4 test had the rooms changed to the stage rule a second time ("Food as in the stages, second round").
- **Caught:** Guo's M28 tests (2026-11-25) and Guo's Stage 4 and Qinglan tests (M31a playtest, 2026-12-06).
- **Fix:** `walkOverFood` (M28) in every stage run and every M31 room; food picked up with `J` is eaten at once; weapons and tools are never taken by walking over them (`m6.test.ts`: pickups are explicit).
- **Rule:** in every stage, mission, Remix and mode: **life recovery items** (food and drink that restore Health, Defense or the Attack bar) are taken by **walking over them** when they would help, without pressing a button, and stay on the ground when the hero is full. **Every other item** (weapons, tools, evidence, records, keys, supplies to deliver) is picked up only with the **Grab button** (`J` / Num 3 / East), never by walking over it. A stage spec or mission that wants carried food or a different rule must say so as an explicit exception that Guo has approved; the systems milestone tests both halves of the rule (pre-flight item 24).

### T4 · A new character's file names clashed with an older stage's, so Codex skipped them

- **What happened:** the Stage 5 Torch Saboteur, Field Captain and Mounted Raider were prompted under `enemies/saboteur/ENM-SABOTEUR-*`, `enemies/captain/ENM-CAPTAIN-*` and `enemies/rider/ENM-RIDER-*`, the paths of the Storm crew's saboteur, captain and rider. Codex makes "the lowest number whose Save as file does not exist", so seven Stage 5 sheets were never drawn (the Storm files already stood there) and looked delivered, and one Stage 5 entry overwrote Storm's captain walk. The same walk review found that most Stage 5 walk and run sheets again repeated half a cycle (A1, A5), although every prompt named the leading leg and arm per cell.
- **Caught:** the review of all 282 Stage 5 pictures, 2026-12-06 (the saboteur and rider walks wore Storm's goggles and helmet).
- **Fix:** the three kits got their own folders and IDs (`enemies/torch/ENM-TORCH-*`, `enemies/fieldcaptain/ENM-FCAPTAIN-*`, `enemies/raidrider/ENM-RAIDRIDER-*`), Storm's captain walk was restored, the eight entries are to be made again; the walk redos use an extra rule that names the arm nearest the viewer and where it is in cell 1 and cell 4.
- **Rule:** before a prompt file is published, check that no **Save as** path exists yet in the Pictures repo and no new folder or ID prefix is already used by another stage (`git ls-files` against every Save as path); a role that repeats an older role's name gets a stage-specific ID. During review, check that each delivered file was added by the stage's own commit (`git log` per file), not only that it exists.

### T5 · "Left arm forward" is not enough: describe the swap as the viewer sees it, in the first prompt

- **What happened:** every Stage 5 walk and run prompt named the leading leg and arm per cell (A1), and most sheets still repeated half a cycle. The generator does not map "left" and "right" onto a side-view figure: in a right-facing profile both arms sit on the same side of the picture, so "left arm forward" and "right arm forward" can be drawn as the same image. The redos with the extra rule from the Stage 5 review (near arm = the character's LEFT arm, drawn over the body; where the near hand is in cell 1 and in cell 4; cells 4 to 6 drawn fresh, not copied; lay cell 4 over cell 1 as a check) passed on the first try: Sheng's walk and run (#068, #069) and Liang Zhen's walk (#117).
- **Caught:** the review of all 282 Stage 5 pictures and the redo reviews, 2026-12-06.
- **Fix:** the "Extra rules for this redo" block at the end of `codex_prompts_stage5.md` in the Pictures repo, added to each walk and run redo.
- **Rule:** every walk, run, flee or armed-walk prompt contains this block **from the first version**, not only in a redo. It describes the swap in what the viewer sees, not only in left and right: which arm is nearest the viewer and drawn over the body, whether the forward hand crosses in front of the jacket or comes out from behind the chest, and which foot is in front (near or far leg). It says that cells 4 to 6 are drawn fresh, that a hand carrying something keeps carrying it and only the free arm swings, and it ends with the overlay check of cell 4 on cell 1. The review does the same overlay: in cell 1 and cell 4 the forward arm must sit on different sides of the torso (in front of it in one, behind it in the other) and a different foot must lead.

## U · Found while preparing *No Escape at Reedwater* (M33)

### U1 · Any hero can be picked, so every new weapon and mount needs sheets for all of them

- **What happened:** the first Reedwater prompt file gave Lin Lan, the new unlockable hero, only the weapons and the outfit she uses in her own mission. The readiness review (RW-2) proposed to draw her sheets for the other weapons and mounts later, in a separate file. But her unlock opens the Academy, Curated Missions, Mission Remixes and Random Operations, where she meets staffs, handwheels, lances, axes, hammers, sabers, hook poles, cudgels, tire irons, horses and motorbikes; without those sheets she would walk with a pasted weapon or could not ride. T2 covered armed walks for new weapons, but not mounts and not heroes who join later.
- **Caught:** Guo's decision on RW-2, 2026-12-06 ("we could easily forget this topic once the game play allows the player to select any heroes with any outfit to play").
- **Fix:** Batch B11 of `codex_prompts_no_escape_at_reedwater.md` in the Pictures repo: 42 sheets so Lin has every weapon sheet of the other heroes (Stages 1 to 5 and *Storm over Qinglan*), an armed walk for every carried weapon, the rescue actions and 7 horse and 6 motorbike sheets.
- **Rule:** for every future stage, mission and mode, list the new weapons and new mounts first, then prompt them for **every hero the picker can offer**, in the same prompt file as the stage (pre-flight item 25): the **four main heroes in two outfits each** and **every other hero (historical, guest or unlockable) in one outfit only**. No further outfits are drawn for future weapons and mounts: the alternative outfits shown in the store are previews only, cannot be bought, and get no character sheets until Guo decides otherwise. When a new hero joins, the same prompt file also gives that hero the sheets for every weapon and mount that already exists. A cell left out of the grid needs a stated reason (for example "the mode never offers this weapon") and Guo's approval.

## V · Found while building the Stage 5 systems (M32a)

### V1 · A replay script that walks the whole roster changes every recorded seed when a hero is added

- **What happened:** the golden replay scripts built one replay per hero and per hero pair from `HEROES`, and numbered their seeds by position. Appending young Sheng Guo and Liang Zhen added nine new pair replays and shifted the seeds of the later existing pairs, so three recorded hashes changed although no rule touched them.
- **Caught:** the full test run before the M32a pull request (re-recording showed three changed hashes).
- **Fix:** the scripts iterate `PICKABLE_HEROES` (the modern roster); the historical heroes are checked in `packages/sim/test/m32.test.ts` and `m32-scenes.test.ts`. After the fix only the rules tag moved to `m32`.
- **Rule:** a generated list of replays (or anything recorded) never takes its seed or name from a position in a growing registry. New entries get their own seeds after the old ones; after a roster change, re-record and check that every old `expectedHash` is unchanged before accepting the new files.

### V2 · Hooks between engine modules must live in a module that imports nothing at run time

- **What happened:** the Stage 5 rules (`m32.ts`) needed the spawner, the hand-over and the supporter from modules that themselves import `m32.ts`. Installing those functions from the importing modules into `m32.ts` crashed at start-up with "Cannot access before initialization" (an import cycle evaluated in the wrong order).
- **Caught:** the first M32a sim test run.
- **Fix:** the hook table `m32Hooks` lives in `shared/m32state.ts`, which has only type imports; `environment.ts`, `encounter.ts`, `handover.ts` and `world.ts` install their functions into it.
- **Rule:** when two engine modules need each other, put the shared state or the hook table in a third module with no run-time imports, and let each side install into it; never install from a module that the target imports.

### V3 · Tests that list "the arenas after X" must be told about every new Lab file

- **What happened:** five older tests (M24, M25, M27 registry order, the hookstaff cells, the Stage 1 weapons) described "everything appended after my rooms" with a fixed list of id prefixes or walked every hero. The new `lab-m32-` rooms and the two historical heroes broke them, although no earlier index moved.
- **Caught:** the full test run before the M32a pull request.
- **Fix:** each list now includes `lab-m32-`; tests about weapons only the modern heroes carry walk `PICKABLE_HEROES`.
- **Rule:** a milestone that appends a registry file searches the tests for the previous milestone's prefix (here `lab-m31-`) and adds its own wherever that prefix is listed; a test that walks every hero states whether it means the picker roster or every playable hero.

### V4 · One scale per character from its idle does not hold for a new art batch

- **What happened:** the Stage 5 importer fitted Sheng Guo, Liang Zhen and each raider once from idle cell 0 and gave every sheet that scale, trusting the prompts' "same scale on every sheet". The generator did not keep it: Sheng's attack sheets came out about 25 % larger than his idle, Liang's staff and hook sheets 20 % smaller, the raiders' attack and hit sheets 10 to 15 % larger. Guo saw everyone grow when moving or hit and shrink with a weapon, and the Grain Bun drew at the 0.6 default, as big as a head.
- **Caught:** Guo's Lab test of 0.32.0 (2026-12-06).
- **Fix:** `fit_head_scale.py` takes key prefixes (`hero.liang-zhen.`, `enemy.rovan.`); every Stage 5 sheet was measured (head size, and standing height for walks) and checked by eye in strips beside idle; 87 scales went into `size_fixes.py`. The Stage 5 props got `PROP_SCALE` entries.
- **Rule:** (now part of the Phase A scale check, W2) an art import is not done until every new character's sheets were measured against its idle with `fit_head_scale.py` and looked at side by side; never assume a batch keeps one size. Every new pickup gets a `PROP_SCALE` entry.

## W · Character and item scale: the recurring problem, and the Phase A scale check (2026-12-06)

Scale went wrong in every stage so far, each time after a new batch of art was imported, and each time Guo found it in a play test after the merge. The lessons are spread over B1, B2, B5, B6 and V4; this section puts them together and adds one fixed check for **Phase A** of every milestone. Future milestones are split into three phases, and Phase A builds the core of the stage or the curated DLC (systems, Lab rooms and the first import of its art, as M32a did). That is where new characters and props first get a draw size, so that is where the check runs.

| When | What Guo saw | Cause | Lesson |
| --- | --- | --- | --- |
| M7, M11 (Stage 1–2) | heroes shrank with a weapon and grew when attacking | the generator does not keep "about 400 px tall" | B1 |
| M10 | the handwheel on the floor twice as wide as in the hands | every floor prop drawn at one shared size | B2 |
| 2026-11-18 (Stage 3) | heroes still grew when a fight started | scale taken from standing height, which a crouch, lean or raised arm changes | B5 |
| 2026-11-18 | a boss looked smaller whenever he jumped | a crouch cell held for over a second | B6 |
| M32a, first Lab test (Stage 5) | everyone grew when moving or hit and shrank with a weapon; the Grain Bun as big as a head | one scale per character taken from idle and trusted for the whole batch; no `PROP_SCALE` entry, so the 0.6 default | V4 |
| M32a, second Lab test | Liang Zhen still grew when hit; Qiao Lan a head taller than the heroes | the HURT sheet stood 1.09 × idle after the first round of fixes; Qiao's reference cell was a crouch | W1 |
| M33 art review | the Short Restraint Baton drawn at about 85 % of a figure's height | the prop sheet set it, and the prop sheet sets the size of every floor and hand sprite | B2, W1 |

### W1 · The second M32a test found what the first round of measuring missed

- **What happened:** after the 87 head-size scales of V4, Guo's second Lab test still found two errors. Liang Zhen's HURT sheet stood 1.09 × his idle height, so he still grew when hit; the first round had not listed the sheet. Qiao Lan's scale had been fitted from her pose 0, which is a crouch, so her standing poses and run drew a head taller than the heroes. On the art side, the Reedwater prop sheet (#007) drew the Short Restraint Baton at about 85 % of the scale figure's height; since every floor sprite and hand sheet copies the prop sheet, a wrong length there would have spread to every later picture.
- **Caught:** Guo's second Lab test of 0.32.0 (2026-12-06) and Claude's review of Reedwater #007 (M33).
- **Fix:** `size_fixes.py` gives `hero.liang-zhen.sheet.hurt` 0.93 and `npc.s5-qiao.sheet` / `npc.s5-qiao.walk` 0.72 / 0.75, which puts Qiao's standing poses at about 0.9 of Sheng's idle height. The baton was shortened at review to about 40 % of the figure, its in-hand size on the heroes' baton sheets (`APPROVED_VARIANTS.md`, #007).
- **Rule:** three gaps in the old checks are closed by the Phase A scale check below:
  - the head measure points at sheets, but a sheet it does not report is not proven right: hit, knockdown and thrown poses tilt the head, so **every** new sheet is looked at in a strip, not only the reported ones;
  - the reference cell for a character's scale must be a **standing, upright** cell (never a crouch, guard, kneel or lean), and the character's height is then checked **against a main hero**, not only against its own idle;
  - a prop's size is fixed on the **prop sheet** first: before any hand or floor picture is prompted, its length relative to a figure matches its in-hand size (B2).

### W2 · The Phase A scale check

- **Why Phase A:** every scale error so far was made when a new batch of art got its draw size (the import) and found only by Guo after the merge. Phase A is where that import happens, so the check moves the finding to before the pull request.
- **When:** in Phase A of every milestone that imports or wires new character sheets or new pickups (stage, curated DLC, mission, mode or Remix). Also in a later phase that imports more of them; it then covers only the new keys. Pre-flight item 26.
- **The check, in this order** (all from the repository root):
  1. **List what is new.** Every new character key prefix (`hero.<id>.`, `hero.<id>.s3.` for the second outfit, `enemy.<id>.`, `npc.<id>.`) and every new pickup id (weapons, tools, food, drink, evidence). Write the list into the Phase A plan.
  2. **Pick the reference cell.** For each new character, name the cell its scale comes from: standing, upright, full body, facing like idle. If idle cell 0 is a crouch, guard, kneel or lean (Qiao Lan), name another standing cell and say so in a comment in the importer. Give each character its target height against Mountain's idle (adult hero or enemy about 1.0, a smaller adult about 0.9, a child or a large boss by the spec), and note the target in the importer comment.
  3. **Measure.** Install `numpy pillow opencv-python-headless` and run `python3 tools/art/fit_head_scale.py <every prefix from step 1>`. Every sheet it reports is a candidate, not a verdict (profile heads read about 10 % small).
  4. **Look at every new sheet in a strip.** For each sheet, put idle (reference cell) and every cell of the sheet side by side at their draw scale on one ground line. Pass: the head is the same size within ±3 %, and walks and runs stand as tall as idle within ±3 %. Look hardest at the sheets that went wrong before: attack, move (walk, run, dash, jump), hit, hurt, knockdown, and every weapon stance and armed walk. A sheet whose cells differ from each other cannot be fixed with one scale and goes back for a redraw (B5).
  5. **Line the cast up.** One picture with the idle of every new character at its draw scale beside Mountain's idle (and the other main heroes when the stage has them), on one ground line. Each stands at the target from step 2.
  6. **Props.** Every new pickup id has an entry in `PROP_SCALE` (`apps/game/src/scenes/StageScene.ts`); none falls back to the 0.6 default. A weapon or tool on the floor is as long as it is in a hero's hand on the hero sheets (B2); food and drink sit at hand size, like the existing 0.26–0.32 entries. If the prop sheet itself shows the wrong length, the prop sheet is fixed before the hand and floor pictures are prompted.
  7. **Record.** Every confirmed scale goes into `tools/art/size_fixes.py` with a one-line comment (sheet, measured ratio, date), never only into the manifest (B5). Re-run the importer and step 3 once: nothing new is reported, or each reported sheet has a note why it is right.
  8. **Prove it in the game.** In the Lab, take one screenshot per new character with Mountain standing next to it in idle, walk, attack, hit and holding each weapon, and one with every new prop on the floor next to a hero. Add the same as a numbered step to the milestone's section in `Guo_tests.md` ("nobody grows or shrinks between idle, walk, attack and hit; every prop on the floor is as big as in the hand").
- **Result in the PR:** the Phase A pull request carries a short table: sheets measured, sheets changed (old → new scale), the cast line-up and the prop screenshots, and any sheet sent back for a redraw.

## X · Found while building the Stage 5 journey (M32b)

### X1 · Per-arena state that names fighters by id must be cleared when the beat changes

- **What happened:** the M32 story actors (Qiao Lan's run) are kept in `world.m32.actors` by fighter id. In the Lab every room is a fresh world, so nothing ever cleared them. On the journey the next beat reused id 401 for an ordinary raider, and the stale actor record froze him in place for the rest of the run.
- **Caught:** the per-beat probe (lesson R1) of the first Stage 5 build.
- **Fix:** `enterBeat` clears the M32 actors and the burning structures on a journey run before the next arena is set up.
- **Rule:** any system first built for the Lab that keeps fighter ids or structure indices must say who clears it when a journey moves to the next beat, and the journey test must cross at least one beat after that system ran.

### X2 · A test that feeds `world.playerHero.length` inputs turns a solo run into co-op

- **What happened:** `world.playerHero` always has two entries (slot 1 is the hero a second player would join with), and a second player joins on their first input. A test helper that sent one input per `playerHero` entry made every "solo" run a co-op run, so the injury became a Field Protector hand-over instead of the solo hand-over.
- **Caught:** the first run of `packages/sim/test/m32b.test.ts`.
- **Fix:** the test keeps how many players it started with and sends that many inputs.
- **Rule:** test helpers count players from the test's own hero list, never from `playerHero` or from the hero bodies at the start (the second body only appears after its first input).

### X3 · The stage bot remembers per world, so a snapshot copy must be fed the same inputs

- **What happened:** the snapshot test stepped the original world and its restored copy with `stage3BotInput` each. The bot keeps its unstick memory in a `WeakMap` keyed by the world object, so the copy started without it, the inputs differed after a few frames and the hashes parted, although the simulation was deterministic.
- **Caught:** the M32b determinism test.
- **Fix:** both worlds take the input computed once from the original.
- **Rule:** a determinism test computes each frame's input once and steps every copy with it; it never asks a bot with memory for the copy's input.

## Y · Found while finishing Stage 5 (M32c)

### Y1 · Story state for a cinematic condition must be a number, not a boolean

- **What happened:** the Museum plays every chapter with a "best outcome" story state. For Stage 5 it set `branchLedger: true`; the insert's condition is `atLeast: 1`, and `holds` only compares numbers, so the inserts silently never showed in the Museum.
- **Caught:** writing the M32c platform test for the inserts (it used the shell's numeric state and passed, which made the Museum's boolean stand out on review).
- **Fix:** the Museum uses `1`, as the shell does.
- **Rule:** story-state flags that a `when` condition reads are `0`/`1`; a test resolves each conditional shot with the exact state object the screen passes.

### Y2 · A Remix must gate every story surface, not only the chapters

- **What happened:** the Remix replaced the chapters and skipped the picture-in-picture moments, but the M32b story captions over the fight still told the canonical night (*young Sheng Guo and Liang Zhen at the Ledger Annex*) with Mountain on screen.
- **Caught:** the first screenshot of the Remix HUD in `apps/game/e2e/m32c.spec.ts`.
- **Fix:** `stage4Caption` (which serves Stages 4 and 5) returns nothing for a Remix run.
- **Rule:** a non-canonical mode lists every place canon text can appear (chapters, moments, captions, results facts, epilogue cards, Guide) and checks each one with a screenshot.

### Y3 · Regenerate after every data edit, not once per session

- **What happened:** `progression.yaml` was edited again (the warning catch's asset) after `pnpm gen:heroes` had run; the committed `heroes.gen.ts` was stale and the full test run failed on the generated-file check.
- **Caught:** the full `vitest run`.
- **Fix:** run `pnpm gen:heroes` after the last YAML edit, before committing.
- **Rule:** any commit that touches `packages/data/**/*.yaml` runs `pnpm gen:heroes` immediately before `git add`.

### Y4 · `isVisible()` does not wait; use it only after the screen is known to have settled

- **What happened:** the Stage 5 browser test skipped What's New with `if (await whatsNew.isVisible())`, which returned false before the screen rendered, so the test then waited for the intro behind What's New and timed out.
- **Caught:** the first run of `apps/game/e2e/m32c.spec.ts`.
- **Fix:** a fresh profile always sees What's New, so the test expects it.
- **Rule:** in Playwright, branch on `isVisible()` only after waiting for something that proves the screen has settled; otherwise assert the screen the test knows will come.

### Y5 · An RGBA sheet previewed as RGB shows colours that are not there

- **What happened:** a quick preview of `icons-ledgers-s5.webp` converted RGBA straight to RGB and showed coloured blotches around every icon; it looked like a bad import.
- **Caught:** comparing with the source composited over grey: the blotches are the RGB values of fully transparent pixels.
- **Rule:** preview transparent art composited over a flat background, never with `convert('RGB')`.

### Y6 · Phase A scale check (lesson W2) for a media milestone

- M32c adds no character sheet, walk or world prop: the new art is stills, a title clip, Museum renders, Store previews, icons and portraits, all shown in menus or the HUD. No draw size was set or changed, so the scale check is a single look at the HUD ledger strip (Guo_tests M32c step 6).


## Z · Found in Guo's M32c test

### Z1 · Every playable character needs a sheet for every weapon, every armed walk and every mount it can reach

- **What happened:** the Stage 5 prompt list gave young Sheng Guo and Liang Zhen only their Stage 5 kit ("playable only in Stage 5 and Free Practice, so they need no sheets for earlier weapons or bikes"). But M32c's Free Practice opens every Combat Lab room, so after a Stage 5 clear they picked up the Hiking Staff, Wooden Cudgel and the rest, and the game drew the weapon picture over their idle pose (Guo's screenshot, 2026-12-07).
- **Caught:** Guo's M32c test, Academy Free Practice.
- **Fix:** `FightForPeace/codex_prompts_stage5_historical_weapons.md` in the Pictures repository (74 sheets: every Stage 1 to 4 and Storm weapon with its armed walk, the two rescue sheets, the six motorbike sheets, for each of the two); Lin Lan's Reedwater list (Batch B11, already holding the older weapons, horse and motorbike) gains the three Stage 5 tools with their walks (#278 to #283); the Stage 5 Fire Bucket, until then drawn over every hero's pose, gets a sheet and a walk for every hero and outfit (Batch H3 of the same file, 22 sheets).
- **Rule:** when a character becomes playable, its prompt list holds, for every weapon of every stage and Curated Mission, the weapon sheet and the armed walk, and every mount family (motorbike and horse, each with all its sheets). "They only appear in one stage" is not a reason to skip: Free Practice, Remix, Random Operations and later modes reach every weapon. The coverage matrix lists each weapon and mount by name with ✓ or the batch that adds it, and the milestone that opens a new mode for a character checks that matrix first. A new weapon or tool (even one that never hits anyone, like the Fire Bucket), in turn, adds a sheet and walk for every playable character in every playable outfit (six heroes and Lin Lan as of M33).

### Z2 · Cut sprite-sheet icons by each icon's own box, not by a fixed grid square

- **What happened:** the HUD ledger strip cut 120 px squares from the 768 × 512 icon sheet; the icons are about 110 px wide with 5 px gaps, so each square showed a sliver of its neighbour (the thin bar between the first two icons in Guo's screenshot).
- **Fix:** every icon has its measured box (from the alpha channel), scaled so its longer side is 36 px.
- **Rule:** when the game cuts icons from an AI-made sheet, measure each icon's alpha box at import and store those boxes; never assume an even grid.

## AA · Found while building M33a (Reedwater systems)

### AA1 · A state that holds the room must be visible to the room on the frame it starts

- **What happened:** a key target knocked to Health 0 passes through Launched and Down before it settles into Surrender, and only then does the custody step record it. The encounter ran first in the frame, found no fighting enemy and no unfinished custody, and cleared the room: the lieutenant lay on the floor while the room counted as won.
- **Caught:** the M33a sim test *Health 0 alone never completes custody*.
- **Fix:** `custodyOwed` holds the encounter while a key custody kit is down but not yet in custody, in addition to `custodyPending` for the unfinished records.
- **Rule:** when a new system decides whether a room may end, check it against the order of the frame (encounter before AI before the new system's step) and against every in-between state (falling, launched, grabbed), not only the settled one.

### AA2 · A tool drawn on another weapon's sheets needs that hero's cell order

- **What happened:** the Mooring Hook draws on each hero's hookstaff sheet (`art`), but Lin Lan's HOOKSTAFF sheet orders its cells differently from the founders' (her cell 0 is the pick-up, 1 the ready stance), so one pose table would have shown her picking the hook up whenever she stood.
- **Fix:** per-hero overrides (`HERO_WEAPON_POSES`, `HERO_STANCE`) before the shared table; the platform test checks every hero's idle, walk and every tool action.
- **Rule:** before mapping a weapon to an existing sheet name, read each hero's prompt for that sheet: the same name does not promise the same cells.

### AA3 · Phase A scale check for M33a (lesson W2)

- Lin Lan fitted from idle cell 0 to 0.97 × Mountain (287 px), Cassian to 1.05 (311 px), Grandpa Yu and He Ping to 0.92 (272 px), everyone else to Mountain's 296 px. `fit_head_scale.py` over Lin, Cassian and the lieutenants put seven of Lin's sheets and Nadia's attack 6 to 15 % off by head size; their scales are in `size_fixes.py`. Profile walks and runs were left alone (lesson B5). The in-game screenshots are Guo_tests M33a step 3.

### AA4 · A restrained body never slides on a still picture

- **What happened:** the six band roles (Toll Enforcer and the rest) surrendered, sat strapped, then stood and "left with the Council" on their flee run. They have no restrained walk sheet (only the lieutenants and Cassian have CUSTODY-WALK), so the picker held the standing-to-be-led cell while the body slid off the screen: wrists strapped, legs not moving (Guo, M33a step 10, 2026-12-13).
- **Fix:** group custody ends seated and strapped (`GroupSeated`) where they sat, until the room ends; no walk-off. `GroupLeaving` stays in the enum (encoded numbers never change) but is no longer entered. The sim test checks they stay put for ten seconds.
- **Rule:** before a system moves a body across the floor, name the walking picture it will use for that exact state (hands free, hands strapped, carried, riding). No sheet for it means the body does not move: it stays, or it leaves off screen behind a cut. The same holds for Medicine Road (MR-15), which copies RW-19.

### AA5 · Every floor marker says what it is and what to do

- **What happened:** Cassian's emergency gate drew the generic winch ring (a yellow oval and a dark crank pip) with no words, and it stayed after Cassian was already in custody. Guo could not tell what it was for (M33a step 19). In the same build the Toll Enforcer's intimidation label showed the raw key `m25.channel.intimidate`, because channel labels are built from the kind and the new kinds had no lines.
- **Fix:** the gate ring now carries "Emergency gate" and "Cassian may run here to close it: hit him while he works it" (then "Hit Cassian now to stop the gate!" while he works it), has no crank pip, and goes once he is down. The intimidate, relay and winch channel lines exist in all three languages, and `tests/lint/m33-text.test.ts` checks every channel kind in the M33 rooms and the gate words.
- **Rule:** a ring, oval or marker on the floor is never shown bare: it carries its name and the player's action, and disappears with the thing it belongs to. A label key built from data (`prefix.${kind}`) gets a test that walks the data and checks the catalogue, because the `as TextId` cast hides a missing line from the compiler.

### AA6 · A per-hero map lists every playable hero, not the ones the milestone is about

- **What happened:** the Mooring Hook and the Restraint Baton draw on each hero's hookstaff and baton sheets through `art`, which listed the four founders and Lin Lan. Sheng Guo and Liang Zhen (the Stage 5 heroes, also playable in the Lab) have both sheets, but without an `art` entry they held the hook as a loose prop beside their plain idle (Guo, M33a, 2026-12-13). The relay ring in the same build was labelled only "Done".
- **Fix:** `art` lists all seven playable heroes; the platform test walks founders, Lin Lan, Sheng Guo and Liang Zhen in both outfits. The relay, winch and market rings now say what they are before ("Relay box: stop anyone who works it") and what happened after ("Relay used: reinforcements called", "Relay disabled").
- **Rule:** a table keyed by hero is checked against `PICKABLE_HEROES` plus every guest hero, never typed from the milestone's cast list.

### AA7 · A sheet first used by a new tool gets the cell-border check again

- **What happened:** Liang Zhen's and Sheng Guo's HOOKSTAFF sheets (and Liang's BATON) were imported with the Stage 5 kit but never drawn until the Mooring Hook used them (AA6). In the throw and the long sweep the hook reaches past the cell border, so the grid cut showed a sliver of the neighbouring pose beside Liang's attack (Guo, M33a, 2026-12-13).
- **Fix:** `repack_cells.py` gives every piece back to its own cell (Liang's hookstaff at 0.82, Sheng's at 0.84, Liang's baton at 1.0); the scales in `size_fixes.py` undo the shrink (1.235, 1.049), the `_fit` files are in Pictures and named in `import_art.APPROVED`. No cell of the three has a pixel on its border now.
- **Rule:** when a milestone starts drawing an existing sheet for the first time, run the cell-border check on it (alpha on the outer column or row of any cell) as if it were new art.

## AB · Found while building M33b (the Reedwater mission)

### AB1 · A Lab enemy is tuned for a room; a stage beat needs its own probe

- **What happened:** the Toll Enforcer's crate-lid shield takes every frontal strike (140 Guard, M24 gear), and the Lab rooms showed one or two of them at a time. In the stage the first two beats put two or three of them in front of the bot at once; the stage bot hits only from the front, so it lost all its Health in E1 and E2 even on Easy and never reached CP1. Two Bike Interceptors in a 3360-wide room were never stopped either.
- **Fix:** E7 and E8 were narrowed to 2880 and E8's second interceptor became an enforcer; the Stage 5 "strike from where you stand" rider habit now applies to Reedwater's bikes. The whole-mission bot runs take `SAFEHEART` and `SOFTERBLOWS` (they prove the route, custody, zones, assets, checkpoints and results, not balance), and Guo's manual run measures the Enforcers.
- **Rule:** before a Lab enemy fills a stage beat, run the per-beat probe without cheats at Easy and Medium and compare the Health the bot loses with an earlier stage's first beat; a gap of several times means either the bot needs a habit for that enemy or the beat needs fewer of them.

### AB2 · A results screen with no epilogue cards cannot wait for them

- **What happened:** Storm and Stage 5 start their ending chapters from the last epilogue card (`onEpilogueDone`). Reedwater has no epilogue cards, so the results opened straight away and *Passage Restored* never played (the e2e test caught it).
- **Fix:** Reedwater sets the ending itself, as Stage 1 does, so *Passage Restored* plays before the results.
- **Rule:** a new stage's ending is wired through `chapters` only when it has epilogue cards; otherwise through `ending`. The e2e test of every stage checks that its ending chapter appears.

## AC · Found while building M33c (Lin Lan everywhere, Reedwater media)

### AC1 · A new hero's weapon sheets need the same Phase A pass as the first batch

- **What happened:** Lin's new armed sheets came from the same prompts as Liang's and their cell orders matched, but `fit_head_scale.py` on `hero.lin-lan.` flagged the axe (head 1.12 × her idle head), the work axe (1.12), the tire iron (1.14) and the revolver and saber (1.06). The visual strip beside her idle confirmed it: the large-prop sheets were drawn with a smaller body, so a straight import at her base scale (0.802) made her head grow when she picked them up. Her armed walks stand 277–297 px against 287 and were left alone.
- **Fix:** `tools/art/size_fixes.py` gained the five M33c entries (axe and work axe 0.716, tire iron 0.704, revolver and saber 0.757). After the fix the strip shows one head size across every sheet; the cell-border check found nothing on the 50 new keys.
- **Rule:** import a new hero's sheets, run `fit_head_scale.py` on that hero's prefix, look at the strip for every value above 1.05, and record the fixes in `size_fixes.py` in the same commit (lesson W2 again: the same prompt does not guarantee the same body size).

### AC2 · A later milestone that adds to an earlier mission's unlocks changes the earlier test

- **What happened:** the four Reedwater score entries open with any clear, so M33b's test of the clear's unlock list and its count of Reedwater Museum entries failed.
- **Fix:** both M33b expectations now list the M33c entries with a comment.
- **Rule:** when a milestone adds Museum or reward entries to an existing mission, search the earlier milestone tests for the mission id and update them in the same commit.

### AC3 · Captions go through the prompt-text lint

- **What happened:** the first stinger captions said "Escape route closed"; `tests/lint/prompt-text.test.ts` reads every player-facing text file and rejects key names such as *Escape*.
- **Fix:** "Getaway route closed" and "Getaway route used".
- **Rule:** avoid the words Space, Enter, Shift, Esc and Escape in any player-facing text that is not a key prompt.

### AC4 · A Curated Mission launched from the Hub ends on the stage results

- **What happened:** the first M33c browser test waited for the Hub's `results-hub` button after the Reedwater clear, but a stage-file mission ends on the stage results, which offer *Play again* and *Return to Village* only.
- **Fix:** the test returns to the village and opens Missions from the menu.
- **Rule:** after `finishStage()` a browser test leaves through `results-village`, whatever screen launched the stage.

## AD · Found while making the Medicine Road art (M34)

### AD1 · The pictures come from different tools, so every character's size is measured again at implementation

- **What happened:** the M34 sheets were made with two tools. Most came from Codex, which draws on the 1536 × 1024 grid with the idle sheet attached. Whenever Codex reached its limit, Guo made the sheet in Google Flow instead. Flow returns a 1376 × 768 picture on white, ignores the 400 px rule and the ground line, and draws each sheet at its own size. At review Claude keyed out the white and scaled each Flow sheet to the idle by eye: Luo Jian's sheets needed 1.14 to 1.24 (#089 to #095), and the Roadblock Builder's 1.22 to 1.23 (#100, #101). Flow also drew airborne poses on the ground line (#090), and Codex and Flow can both deliver the same sheet (#092 was replaced by the Codex version). Even within Codex, older and newer sheets of one character differ: Lin Lan's new M34 sheets stand about 403 px, her older ones about 470 px.
- **Caught:** Claude's M34 art reviews (2026-12-15), raised by Guo.
- **Fix:** each review records in `APPROVED_VARIANTS.md` which tool made the sheet and the scale Claude applied. That fit is a standing-height estimate only, and the head size is not checked.
- **Rule:** at implementation, treat a sheet's size as unknown until it is measured, whatever tool made it and whatever the review says. Run the Phase A scale check (W2) on **every** new or replaced M34 sheet: heads against the reference cell, walks and runs by standing height, a strip beside the idle, and a line-up beside Mountain. Record each confirmed scale in `size_fixes.py`. Look hardest at:
  - sheets marked "made in Google Flow" in `APPROVED_VARIANTS.md`;
  - a character whose sheets come from both tools;
  - a sheet that was replaced after review (a `_v2`, or a Codex sheet that replaced a Flow one).

### AD2 · Vehicles are fitted by height, not by the length the spec asks

- **What happened:** the spec asks for the clinic truck "about three adult heights long". The approved #018 drive sheet draws a short cab-over truck, so at 888 px long it stood 614 px, over twice a hero's height, and its driver's silhouette read half again a hero's size in the line-up. The A3 ride sheets of Luo Jian and the Bike Harrier also drew rider and bike about 12 % smaller than the hero bike sheet.
- **Caught:** the M34a cast line-up (`docs/art/m34a-lineup.png`), before any of these sheets is in play.
- **Fix:** the truck is fitted to 1.75 adult heights tall (518 px, about 750 px long); the two ride sheets got size fixes (1.2 and 1.136) that match the hero bike's rider and bike length.
- **Rule:** fit a vehicle by the height of a person beside it (a door, a driver, a cab roof), then report the length it ends at, and check every mounted sheet against the hero mount of the same kind, not only against the standing idle.

### AD3 · Each new hero sheet is fitted from its own standing cell, not given the idle's scale

- **What happened:** M34a gave Mountain's carry sheet the scale of his Stage 3 idle. That only works while both sheets are drawn at the same size. The B2 carry, carry-walk and work sheets stand 394 to 403 px, Lin Lan's older sheets about 470 px, and Wind's idle is drawn smaller than the others, so one shared scale would have put Lin's carry about 15 % short and Wind's about 13 % tall.
- **Caught:** the M34b import (`tools/art/import_medicineroad.py --only=m34b`), by measuring every new cell against the drawn idle before writing the test.
- **Fix:** each sheet is fitted from a standing cell (carry stance, walk cell 0, the all-clear signal, standing back after a restraint) to the drawn height of its own outfit's idle. `packages/platform/test/m34b.test.ts` checks every standing cell of every look within 3 %.
- **Rule:** fit every new hero sheet from one of its own standing cells to the drawn idle height of the same outfit, and test the standing cells, not only the reference cell.

### AD4 · Decimal YAML values must become whole numbers before they meet fixed point

- **What happened:** the convoy legs give the truck's speed as 1.8 px per frame. `fx(1.8)` is 460.8, which the simulation used as a position step, and the state encoder threw "i32 out of range" a few seconds into the convoy room.
- **Caught:** `packages/sim/test/m34b-scenes.test.ts` (every room run headless for 30 s), before any browser run.
- **Fix:** the speed is truncated to a whole fixed-point step (`Math.trunc(fx(leg.speed))`).
- **Rule:** any data value that may be a decimal is truncated or rounded the moment it becomes fixed point, and every new room is run headless (the scenes test) before it is looked at.

### AD5 · A new leader reuses old event captions, so look at every one of them on screen

- **What happened:** when Luo Jian was defeated in the Lab, the screen said *MAREK CAPTURED*. The capture caption was written for the first boss in M19 and every later leader who ends through the same event showed it. The Dispatcher's order showed the raw key `m19.call.4`, because the caption is built from a number and only 1 to 3 had a text.
- **Caught:** the M34c screenshots of every fight's end, before the pull request. No test read those captions.
- **Fix:** the caption names the leader who was captured, and the fourth order has its text in three languages.
- **Rule:** when a new enemy or boss uses an existing event, play it to its end and read every caption. A text key built from a number gets a text for each number the rules can send.

### AD6 · A vehicle without its rider is fitted by its wheels

- **What happened:** the parked bikes were fitted to the length of the ridden ones and stood clearly too big: the ridden picture is cropped by its cell, so its length was not the bike's length.
- **Fix:** parked and ridden bikes are compared by the wheel (`vehicle.mr-bikes` in `tools/art/size_fixes.py`).
- **Rule:** compare two pictures of one vehicle by a part that is whole in both, such as a wheel.

### AD7 · The head-size tool is silent when it finds no sure head

- **What happened:** Luo Jian grew 15 % each time he was hit (Guo's M34c test). `fit_head_scale.py` had said every sheet was within tolerance, because it only judges cells where it is sure of the head, and on his HIT sheet (tilted, grimacing) it was sure of none.
- **Fix:** the sheet is scaled to 0.9 after comparing it by eye with his idle and fists; the other six gang HIT sheets were compared the same way and match.
- **Rule:** "nothing reported" is not "measured". Every HIT sheet is laid beside the idle in one strip and looked at, and a test keeps each reeling figure below its idle height (`packages/platform/test/m34c.test.ts`).

- **Again the same evening:** the Cargo Snatcher grew when she crouched for a case. Measuring her head found her SNATCH sheet 18 % and her carrying run 13 % too large, and every role's FLEE sheet 13 to 20 %: the importer fits each sheet to the standing height, but a leaning runner is lower than a standing figure.
- **Rule:** sheets without a standing cell (crouch, run, snatch, fall) are never fitted by height; they are fitted by the head, and the finding is applied to every character with that kind of sheet, not only to the one that was reported.

- **Third time, M34d (2026-12-22):** Luo still looked bigger sitting with open hands (HIT) than sitting restrained a moment later (CUSTODY). The 0.9 of the first fix had been judged against his idle, whose head is small in a three-quarter view. Measured hair to chin at 4x against CUSTODY, CUSTODY-WALK and FISTS-A, his HIT heads were still 12 % larger; the sheet is now 0.79, and a test keeps the sitting HIT cell within 8 % of the restrained CUSTODY cell.
- **Rule:** fit a pose against the picture that follows it on screen (here CUSTODY after HIT), not only against the idle.

### AD8 · A loose item is as big as in the picture that holds it

- **What happened:** a dropped medicine case was drawn at 38 % while the carry pictures show it at full size (Guo's M34c test).
- **Rule:** the ground scale of an item is taken from the sheet in which a figure holds it, and one screenshot shows both.

### AD9 · Nothing taller than a figure may stand in front of the fighting floor

- **What happened:** fighters could walk behind the clinic truck and the fight went on out of sight (Guo's M34c test).
- **Fix:** the floor of a convoy room starts in front of the truck's line (`setupM34`); a test walks a hero up against it in every convoy room.
- **Rule:** large scenery stands at the back edge of the walkable floor, or the floor is made narrower there.

### AD10 · GitHub runners differ in speed by up to 1.7 times

- **Seen:** `e2e (chromium 1/2)` failed on PR 120 while every other job was green. The same 75 tests of the other shard took 2,046 s on one runner and 3,292 s on another, on the same commit. The two-game online tests (M12, M15) normally used 230 of their 300 seconds, so a slow runner pushed them over.
- **Fix:** longer limits for the M12, M15 and M17 tests and `test.slow()` for the M2 pose test. No assertion changed.
- **Rule:** a test's time limit is at least twice its normal time on CI. When a job fails on time limits, compare the per-test times with an earlier green log first: all tests slower by one factor means the runner, a few tests slower means the code.

## AE · Codex refused image prompts (Reedwater and Stage 6)

### AE1 · Prompts with weapons and fight moves were blocked by Codex's safety filter

- **What happened:** Codex's image generator refused prompts as "blocked by the violence filter" or "the safety filter", often on both attempts.
  - **Reedwater (2026-12-10):** Lin Lan's revolver sheets (#245, #246) and the work-axe sheet (#280).
  - **Stage 6 (2026-12-17):** first #012 `ENM-RETSHLD-IDLE` (shield bash, baton strikes). Then #063 `HERO-MTN-BASE-AUTO`, although #020 and #062, with the same automatic and the same poses, had just passed.
  - **The same Codex chat:** once #063 was refused, every following prompt from #064 on was refused too, even ones much like #063.
- **What tripped it:** it was never one word; the filter judges the whole prompt. The pattern across the refused prompts:
  - a weapon together with an action sentence ("Movement character: …", "a short braced burst", "shield bash", "baton strike", "stock strike", "aiming at");
  - a uniformed team described in police or military terms ("field uniform", "control baton", "retrieval team member");
  - a detailed description of a real-looking firearm without a reference picture.
  - Sheets that start from an approved picture of the same thing pass far more often than prompts that describe it in words.
- **Caught:** Guo's Codex runs; the fixes were reviewed in Pictures PRs 272, 276 and 277.
- **Fix:** the prompts were reworded without changing the poses or the game:
  1. **Swap an approved anchor.** An armed hero sheet is written as "a character and outfit swap of the attached approved sheet", and that anchor is attached: #063 to #082 now swap `HERO-MTN-AUTO.png` or `HERO-MTN-AUTO-WALK.png`. Only the person and the clothes change. This got #063 through on the next try, and the Reedwater refusals passed the same way with a pose reference attached.
  2. **Delete the action sentences.** All "Movement character" sentences in Stage 6 from #064 on were removed; the pose list already says enough.
  3. **Use softer verbs:** push instead of bash or strike, recoil instead of burst, sweep instead of butt swing, a rod held by the barrel instead of a grip strike.
  4. **Describe opposing teams as civilian workers:** "a site-security worker of a private equipment-recovery company, a work jacket", a "safety panel" for a riot shield, a "plain rod" for a baton. The game still treats them as shield and baton.
  5. **Note every reword under the entry.** Each reworded prompt says so in a "Reworded" note, with the fallback below.
  6. **Fallback:** if Codex still refuses, Guo makes the sheet in Google Flow on a flat green background (as for #010 `ENM-BRANDT-IDLE`) and Claude keys it out.
- **Rule:**
  - Write weapon and fight prompts like this from the start (pre-flight item 27). Make the first armed sheet of each weapon the anchor, and write every other hero's sheet for that weapon as a swap of it.
  - After a refusal, start a **new Codex chat** for the next prompt, because the refusal seems to make the rest of the same chat stricter.
  - Expect firearm aim and throw poses to stay at risk whatever the wording. In Stage 6 these are #089 (Brandt's revolver and grenade), #116 and #117 (the Gunner aiming) and #209 (weapon icons). Plan these for Flow on green from the start if Codex refuses once.


## AF · Found while building the Medicine Road route (M34d)

### AF1 · The truck line moves the floor, so everything placed behind it is out of reach

- **What happened:** the bot sweep stalled at the tunnel-lights hold (z 700) and at loose barriers in the lower lane. The truck line raises the floor's top edge to the highest route anchor plus 6, which put the hold behind it, and breakables at z 900 to 960 closed pockets that a hero could enter and not leave.
- **Fix:** the hold moved to z 770; the convoy rooms' breakables moved to the back edge (z 710); a test checks every hold, recovery node and convoy-room breakable against the floor.
- **Rule:** in a convoy room, place holds, recovery nodes and pickups after computing the truck line, and keep breakables at the back edge. A full-route bot sweep finds what a room test misses.

### AF2 · The bot proves the route only when it plays like a careful player

- **What happened:** the sweep failed for reasons that were the bot's, not the game's: it counted riders resting at the far edge as a fight and never left; a carrier walking back to the hatch was held by the co-op camera leash while the partner fought; a hero on a branch walked into the exit lane and declined the branch.
- **Fix:** a fight only counts enemies within 900 px; a partner who carries or holds is followed; on an open branch the bot keeps clear of the exit until the goal is met; at a two-way exit it steers to the lane it wants.
- **Rule:** when a sweep fails, first replay the failing seed with a frame log (position, state, targets) before changing data. Change the data only when a human could not get through either.

### AF3 · A second input in a test joins a second player

- **What happened:** a solo test passed two inputs per frame, and the world joined Player 2 mid-run.
- **Rule:** test harnesses send exactly one input per hero.

### AF4 · A cast to `TextId` hides a missing chapter title

- **What happened:** the intro and ending titles come from `m22.chapter.<last part of the cinematic id>`. The keys for the two Medicine Road chapters were missing, and the typecheck passed because the key is built with a cast. The browser test that reads `intro-chapter` caught it.
- **Rule:** every new cinematic adds its `m22.chapter.*` key in three languages, and the stage's browser test checks the intro and ending titles.

### AF5 · A Lab panel stays on screen when its rooms become a stage

- **What happened:** the M34b Ledger panel and the Reedwater Ledger list (Winch, Motorbike) both drew over the new convoy strip in the route's first room.
- **Fix:** both panels skip `mr-` rooms; the strip has its own dark backing.
- **Rule:** screenshot the first beat of every new stage and compare it with the HUD plan before review.

## AG · Found while building the Academy frame (M35a)

### AG1 · A lesson reads the world after the frame counter moved on

- **What happened:** the world's frame counter rises at the very end of a step, and the Academy reads the world after the step. A goal written as "the event happened on `world.frame`" (the Grab Escape since M31c) therefore never matched in play; only a unit test that set the event frame by hand passed.
- **Fix:** lesson goals accept an event of the step that just ran (`world.frame - 1`) or of the current frame, and the M35a tests meet every new goal through real input steps.
- **Rule:** prove each lesson goal with scripted input through `step()`, never by setting the event fields by hand.

### AG2 · A first-visit film changes every browser test that opens the screen

- **What happened:** *The Yard Opens* plays on a profile's first Academy visit, so every browser test that clicked the Academy menu met the film instead of the course list.
- **Fix:** `apps/game/e2e/academy.ts` (`openAcademy`, `skipYardOpens`) skips it when it shows; the film and the course list are separate components so the film's Escape never reaches the screen under it.
- **Rule:** when a screen gains a once-only film, add a test helper for it in the same change and search the browser tests for every way into that screen.

### AG3 · Two keys may share one picture file

- **What happened:** the Pressed Recruit's own key (`enemy.recruit.*`) points at the training kit's pictures until the `trainer` key goes, and the art test compared the file list with the manifest's URL list one to one.
- **Rule:** compare shipped files with the set of manifest URLs; a key alias costs no bytes.


### AG4 · New art must not ride along into the online lobby

- **What happened:** the CI two-game lockstep test (M12) failed twice on the M35a branch, with "Vertex Shader failed" and a runner shutdown, while main passed. The arena loaded every backdrop not on its exclusion list at start (the training yard's four layers), and the online lobby's `requestAll` loaded every sheet family (Master Liang, and the `trainer` key aliased to the recruit's pictures, loaded a second time as separate textures). Two games on one runner have little GPU memory to spare.
- **Rule:** a new backdrop area joins the arena's lazy list, and a family an online game never draws joins `OFFLINE_ONLY` (artLoader.ts). A key alias costs no download bytes but does cost texture memory when both keys load (AG3).
- **Follow-up:** with the art fixed, the two-game tests still tipped the CI runner over (it shut down) while the next worker ran the Academy tests, which now hold the yard, its sheets and the Academy score. Reproduced locally: the shard's test mix runs out of memory on main too, and is only just enough there. The two-game tests (tag `@two-games`) now run in a CI step of their own with one worker. The step shares the first step's dev server (E2E_REUSE): started cold on its own server, the first two-game test missed its 4.5 s cable cut while the page was still busy.
- **Follow-up:** with the art fixed, the two-game tests still tipped the CI runner over (it shut down) while the next worker ran the Academy tests, which now hold the yard, its sheets and the Academy score. Reproduced locally: the shard's test mix runs out of memory on main too, and is only just enough there. The two-game tests (tag `@two-games`) now run in a CI step of their own with one worker.

## AH · Found while building the Academy courses and drills (M35b)

### AH1 · A drill room's one-time events are gone after the first phase

- **What happened:** the lesson bot passed Guided Practice in a Lab room and then never met the trial's goals: the board was already broken, the leader already restrained, the gate already tried. The runner reused the same world for every phase.
- **Fix:** every phase (and every timed-out drill attempt) starts in a fresh room, in the runner and the test bot alike.
- **Rule:** when a lesson's goal is a one-time event of its room, rebuild the room for each attempt, and test the whole lesson, not only its first phase.

### AH2 · A goal that the room meets on its own is no goal

- **What happened:** the market's people walk out of the Reedwater room by themselves, so "a zone cleared" was met by a hero standing still.
- **Fix:** the evacuation goal counts a zone cleared without an intimidation disrupting it, and a test stands still for a minute in every lesson that has a package goal and expects none of them met.
- **Rule:** for every new goal, add the idle test next to the scripted-input one.

### AH3 · Player 2 is not in the world until the first input

- **What happened:** a partner lesson placed the second hero before the first step and nothing happened: the seat's hero spawns with its first input.
- **Fix:** `placePartner` runs after each step and acts once, on the join.
- **Rule:** anything that sets up Player 2 waits for the join, in the runner and in tests.

### AH4 · A bot that loses is a lesson that cannot be finished

- **What happened:** with the weaker heroes the bot was knocked out in a drill and stayed down; a player would have been stuck the same way.
- **Fix:** a knocked-out hero or partner restarts the room after two seconds, keeping the goals met.
- **Rule:** run every lesson with every hero it offers; a failure with one hero is a design problem, not bad luck.

### AH5 · An online lobby loads the match's pictures, not the game's

- **What happened:** the M12 Stage 1 two-game test kept failing with one guest resync. A long-task probe showed why: each game loaded every sprite sheet for online play (about 1.3 gigapixels of textures), and as the stage started both games lost their WebGL context; the restore held each page for about 35 s, the link dropped, the guest was promoted, then demoted when it came back. The same happened on main on a slower computer.
- **Rule:** the network lobby loads `stagePlan(stage, heroes)` (artPlan.ts: both heroes and every beat of the chosen stage, under a fifth of every sheet for Stage 1) and Ready waits for it (onlineArt.ts). This replaces AG4's `OFFLINE_ONLY` list.

## AI · Found while hardening Release 2 (M35c)

### AI1 · A stall detector must see the work a hero does with objects

- **What happened:** the Release 2 progression sweep reported a stall in *Turnout Repair Siege* (The Medicine Road, Ultimate, River Shield solo). The hero was not stuck: four cases had been snatched and the bot carried them back to the rack one by one at walking pace, which took more than a minute with no fight, no beat change and no forward step.
- **Fix:** the sweep's signature counts items picked up and set down and cases back in the rack (`packages/sim/test/m35c-sweeps.test.ts`).
- **Rule:** when a stage adds a kind of progress (carrying, holds, escorts), the stall detector's signature learns it in the same pull request; a stall report is first checked by tracing the beat, never fixed by raising the time limit.

### AI2 · Fixture profiles come from the old build's own code

- **What happened:** the plan asked for profiles "exported from the 0.30.0 portable build". Hand-written JSON would only prove that today's code reads what today's author thinks an old save looks like.
- **Fix:** the two fixtures were written by the 0.30.0 and 0.33.2 commits themselves (a git worktree of each): bot-played clears settled the way that build's shell settles a run, Store purchases, Academy states and My Combos, exported with that build's `ProfileStore.exportBackup`. The generator is kept beside them (`tests/fixtures/release-profile.gen.ts.txt`).
- **Rule:** a migration fixture is produced by the version it stands for; keep the generator so a later release can add its own.

### AI3 · Four bot habits per beat show a trend, not a difficulty step

- **What happened:** the first balance assertions (Medium and Ultimate cost more Health than Easy, per line-up) failed for Stage 4 and the Stage 5 pair, by a few per cent. A direct check showed that the difficulty does add enemies and Health there; the bot's guard habits simply absorb it, and four habits per beat leave a lot of noise.
- **Fix:** the per-line-up assertion stays for the two Curated Missions (tuned with this harness); Stage 4 and Stage 5 are measured, tabled in review 41 and left to Guo's manual runs, and the aggregate over all Release 2 content must cost Health from Easy to Hard and at Ultimate.
- **Rule:** a balance assertion holds what the harness can measure; a flat curve is a finding for the person who tunes the values, not a test to loosen until it passes.

## AJ · Found while framing Stage 6 (M36a)

### AJ1 · A stage that is shown before it is built needs its own state

- **What happened:** M36a must show Stage 6 on the stage select (loop, music, briefing preview) months before the stage can be played, and nothing in the campaign data could say "visible but not launchable".
- **Fix:** `status: planned` on the stage file and its campaign entry; the stage select draws the entry, disables **Next** and says it is coming in a later update, and `Shell.stageDone` refuses a planned stage too, so no other path can launch it.
- **Rule:** when content is shown ahead of its milestone, mark it in the data and guard the launch in the model, not only the button.

### AJ2 · A placeholder that matches a sponsor name is still caught by the lint

- **What happened:** the "names no sponsor" line lint (`/Compact/`) failed on the robot *Compact Lifter*, an approved name.
- **Fix:** the lint looks for the sponsor's names, not a common word: `Compact(?! Lifter)`, `Meridian`, `Damon`.
- **Rule:** a spoiler lint lists the exact names it guards, and an approved name that collides is excepted by name in the test, never by weakening the whole check.

### AJ3 · A fit by length tells the height, and the height can disagree with the spec

- **What happened:** Tieniu is asked "knee-high, about one adult height long" (S6-12), but the approved drive sheet is 1.76:1, so at one adult height long it stands between knee and hip (168 px with its cover panels).
- **Fix:** fitted by length (the spec's harder number) and the difference written into `size_fixes.py` and Guo's test steps, before M36c imports its other sheets at the same scale.
- **Rule:** the Phase A check reports a proportion the art cannot meet; the person who approved the art decides, before the batch built on it is imported.


## AK · Found while building the Stage 6 district (M36b)

### AK1 · A device's channel actor needs room in front of its own rig

- **What happened:** the concourse channels never started: the override rig, a breakable, stood on the spot the operator walks to, so the operator never arrived.
- **Fix:** the rigs moved beside and behind the devices (x + 110, z 700); a test walks each channel to its start.
- **Rule:** an arena test starts every channel once; a solid prop must not stand on a channel spot.

### AK2 · A data speed in pixels can be fractional; the world stores whole numbers

- **What happened:** `fx(1.4)` is 358.4, and encoding the world threw a `RangeError` on the first snapshot.
- **Fix:** `Math.round(fx(speed))` where data speeds enter the world; the snapshot test now covers district worlds.
- **Rule:** round every fixed-point value made from a data number before it enters the world.

### AK3 · The second co-op hero arrives late

- **What happened:** the co-op food halves were split at the start of the arena, but the second hero only joins on the second player's first input, so solo-looking worlds kept whole meals.
- **Fix:** `m36Join` runs when the second hero spawns and turns any untouched whole meal into two reserved halves.
- **Rule:** anything that depends on the number of heroes is decided when a hero joins, not when the world is made.

### AK4 · A weapon name can collide with a guarded name

- **What happened:** the automatic's planned display name "Compact Automatic" contains the sponsor's name the Stage 6 line lint guards.
- **Fix:** shown as *Short Automatic* (短型自动武器, Kurze Automatikwaffe); the data id stays `compact-auto`.
- **Rule:** check new display names against the spoiler lint before writing all three languages.

### AK5 · A state picture can carry an extra copy of an item the game also drops

- **What happened:** Guo saw two cart doors: the door-off cart picture (VEH-S6-CART-STATES cell 1) draws the removed door lying beside the cart, and the game drops the door as an item too. The held door was drawn on the staff poses, so it looked like a staff.
- **Fix:** a cart without its door uses cell 3 (no door anywhere); the cart door and polymer panel are carried as their own pictures (`PROP_ONLY`).
- **Rule:** before showing a state cell, check that nothing in it is also a separate game object; a flat item is not carried on a pole pose.

### AK6 · A step that opens later must look locked

- **What happened:** in Guo's test the *Keep the Current* lever looked ready, but solo it opens only after step 1, so holding **J** there did nothing (or grabbed someone).
- **Fix:** locked steps draw a grey ring and say what must come first.
- **Rule:** an objective that ignores input must say why on screen.

### AL1 · The district log keeps only the latest event

- **What happened:** the M36c tests looked for an event in `m36.log`, but the log is one slot that the next event of the same frame overwrites.
- **Fix:** the tests record each frame's event as they step; the renderer only shows the latest call-out anyway.
- **Rule:** to test that something happened, watch it frame by frame or test the state it changed, not a one-slot log.

### AL2 · A solid prop on a line makes the line's own rule untestable

- **What happened:** the apron's boundary was drawn with an unbreakable barrier on the line, so a hero with the heavy gun was stopped by the barrier, not refused by the boundary rule, and the crew could not carry loads past it either.
- **Fix:** the boundary is a rule with a drawn dashed line, not a solid prop.
- **Rule:** a rule that applies to some carriers only cannot be a wall.

### AL3 · Sheets of one character keep the idle scale

- **What happened:** fitting each new sheet's height to its idle made a kneeling channel pose huge (×1.3).
- **Fix:** every sheet of a role is imported at the idle's scale; the importer prints each sheet's height ratio for the line-up check instead of correcting it.
- **Rule:** never refit a pose sheet by its height; poses change height on purpose (lesson B5).

### AM1 · A frame recorded during a step is the previous frame afterwards

- **What happened:** the reveal hold compared the frame Brandt's step recorded with `world.frame` after the step, but the step counts the frame up at its end, so the game never held and the browser test waited forever.
- **Fix:** `revealDue` compares with `world.frame - 1`, and a sim test checks it is true on exactly one frame.
- **Rule:** when the game reacts to a frame the simulation recorded, test the check the game uses, not only the record.

### AM2 · Arena worlds ignore the cheats option

- **What happened:** the M36d award test expected a cheated run to be refused, but `createWorld` applies `cheats` only to stages, corridors and greenhouse rooms; Lab arena worlds start clean, so older tests that passed SAFEHEART to arena worlds never had it.
- **Fix:** the test sets the cheats with `setCheats`, as the Lab's panel does.
- **Rule:** before a test relies on a world option, check that the world kind reads it.

### AM3 · A Lab checkpoint taken at the room start has no boss yet

- **What happened:** CP7 is the room as it began, before the boss walks in, so right after Restore the debug hook for Brandt returned nothing and the browser test failed.
- **Fix:** the test waits until he is back; the checkpoint stays the room's start (the pre-boss state the plan asks for).
- **Rule:** after a restore, wait for the state to return instead of reading it at once.


### AM4 · A shared boss rule asked for a sheet this boss does not have

- **What happened (Guo, M36d test):** Brandt sometimes flashed and vanished after a hit. When a Stagger Break landed while he was attacking, the shared boss rule asked for a STAGGER sheet; he has none, so the picker returned nothing and the sprite was hidden. The state-by-state test never set the stagger bar, so it missed this.
- **Fix:** his own picker draws his body-hit pose during any stagger; a test checks every state in every phase with the stagger bar set.
- **Rule:** a boss with his own picker answers every shared boss condition (stagger, phase shift) himself, and the picture tests sweep those conditions too, not only the move states.

### AM5 · An approved sheet can be drawn in a different tone from its siblings

- **What happened (Guo, M36d test):** the Courier turned light walking in, dark fighting and light again when beaten. His approved walk sheet was drawn about 65 % lighter than his idle, his hit and custody sheet about 20 % and his attack about 8 %. Fixing only the walk was not enough: Guo still saw him change when beaten.
- **Fix:** the Stage 6 import matches the walk, attack and hit sheets' colours to the idle's (mean and spread per channel); the drawings are unchanged and the manifest notes the edit.
- **Rule:** when importing a role's sheets, compare their average colour with the idle, not only their height.

### AM6 · A Lab-only overlay can hold a story run

- **What happened:** *The Line Is Cut* holds the game clock until its stills end. In M36d only the Lab could reach
  Brandt, so the hold was checked from the Lab's Stage 6 screen; in the stage the same hold would wait for a screen
  that might not be mounted.
- **Fix:** the reveal screen is mounted with the overlay in every mode, and the story run is covered by the
  browser test path.
- **Rule:** when a Lab feature pauses the simulation, check where its release is drawn before the feature reaches
  a story run.

### AM7 · A surrendered enemy can still count as standing

- **What happened:** the bot could never finish *Keep the Current*: one technician of the interruption team
  surrendered and stayed in the wave's ids, so "the team is down" was never true.
- **Fix:** the team check treats surrendered members as down.
- **Rule:** a "wave beaten" check counts knocked-out, surrendered and removed bodies alike.

### AM8 · A two-word data line can trip the key-name lint

- **What happened:** the courier objective began "Press the courier…", and the prompt lint (no key or button
  names) refused "press".
- **Fix:** the objective reads "Put pressure on the courier…".
- **Rule:** write player-facing verbs that cannot be read as an input instruction (press, hold, tap) only where
  they are one.


### AM9 · Every stage-specific screen needs a per-stage check, not a fallback

- **What happened (Guo, M36e test):** the Get Ready screen showed Stage 1's village path with the elder for Stage 6, and for every stage except Reedwater and the Medicine Road; the briefing and Get Ready screens also played the village title music instead of the picked stage's. Each stage had added its own exception to a Stage 1 default, so a stage that forgot one fell back silently.
- **Fix:** `readyStill(stage)` names the picture for every stage and mission (its last briefing picture; a mission on an arena gets the menu picture), and `STAGE_BRIEF_MUSIC` names the briefing music for every stage; the browser test checks Stage 6's.
- **Rule:** when a new stage arrives, list every screen between the stage select and the first room (stage select, intro, briefing, Get Ready, loading) and check its picture and music for the new stage; a default that belongs to Stage 1 is a bug waiting for the next stage.
- **Again in M37d (Guo):** *The Vanishing Survey* showed the Stage 1 elder on Get Ready, because `readyStill` still ended in `default: return 's1-intro-06'` and the rule above was a note, not a test. See AP4: the check is now `tests/shell/stage-screens.test.ts`.

### AM10 · A custody target must leave every other system's control

- **What happened (Guo, M36e test):** after the handoff Brandt walked backwards out of the room, ahead of his escort. The custody walk-out moved him and set him walking, and his own AI then ran on the next frame: his unfinished run to the gate took over the walk and turned him round.
- **Fix:** a handed-off target is a custody actor like the officer and the medic, so no AI steps it; a test checks that he faces the way he walks at the team's pace.
- **Rule:** when a scripted system takes a body over, take it out of the AI loop explicitly; a state the AI happens to ignore (Surrender) is not a guarantee once the script changes the state (Walk).

### AM11 · Look at every fallback pose after a prop is lost

- **What happened (Guo, M36e test):** after his shield broke Brandt still held one: the states with no pose of their own fell back to the shield idle, the shield moves kept their shield sheets, and his flight used the shield walk. An escaping biker also slid along the road in the dismount picture, and a hero whose ride ended stood beside the grey placeholder bike.
- **Fix:** with the shield gone every state and move picks his baton pictures (a test sweeps all of them); the escort's escape uses the ride loop; the parked bike picture stands in for the placeholder.
- **Rule:** when a character can lose a held prop, sweep every state and move after the loss in a picture test, not only the ones that were designed for it.

## AN · Found while framing *The Vanishing Survey* (M37a)

### AN1 · Two people can share a romanized name

- **What happened:** the approved engineer of *The Vanishing Survey* is Wen Shuyi (温淑仪, §34.5), and Stage 4's archivist is Wen Shuyi (温书仪). The speaker id `speaker.wenshuyi` already named the archivist, so reusing it would have given the engineer the archivist's Chinese name.
- **Fix:** the engineer speaks as `speaker.vs-wenshuyi`; a text test pins both Chinese names.
- **Rule:** before adding a person's id, search the catalogs for the id and the pinyin; a clash in pinyin is a different id, and a clash worth telling the person who named them.

### AN2 · A spoiler or harm lint needs word bounds in German

- **What happened:** the "nobody hurt" lint (`/Wunde/i`) failed on *Die verschwundene Vermessung*, the approved German title.
- **Fix:** the words are matched whole (`\b(…|Wunde|…)\b`); the Chinese characters stay unbounded.
- **Rule:** a lint word list for German or English text matches whole words; compound words carry other words inside them.

### AN3 · A cable car is measured below its hanger

- **What happened:** the cable-car sheet draws the cable across the whole cell, so its bounding box is as wide as the cell and says nothing about the car.
- **Fix:** the Phase A fit measures the car body in the lower part of each cell only and fits that width (1.4 adult heights).
- **Rule:** when a sheet draws a fixed part that spans the cell (a cable, a rail, a ground strip), the fit measures the moving body alone.

## AO · Found while building the salvage ring and Ivo Serrin (M37c)

### AO1 · A data field name can already mean something else

- **What happened:** a profile's ring roles were first written as `ring: [...]`, but `ring` was already the numeric ring (the lane band) of every profile, so the generator accepted neither.
- **Fix:** the list is `vs: [...]`.
- **Rule:** before adding a field to a shared schema, search the schema and the generated types for the name; a short name is often taken.

### AO2 · A phase that keeps a weapon must say so

- **What happened:** *The Last Cable* followed an armed phase, and the phase start disarmed Ivo, so his Pry Bar attacks were unknown in that phase.
- **Fix:** the phase says `keep: salvage-pry-bar`; the generator claims the kept weapon's actions, and the phase start does not disarm when the kept weapon is the one in hand.
- **Rule:** any boss phase that continues with the previous phase's weapon names it explicitly; "armed" means "draws it", not "still holds it".

### AO3 · Civilians wait for the fight, not for the room

- **What happened:** the market groups evacuated before the first wave arrived, because their zones held no hostile yet.
- **Fix:** evacuation starts only once the encounter's wave 0 has begun.
- **Rule:** anything that reacts to "no hostile near" must also check that the encounter has started; an empty room is not a safe room.

### AO4 · A warned effect needs a visible motion, not a jump

- **What happened:** the Hook Runner's drag moved the case to the far side in one frame when its warning ended; on screen he hooked a case and it appeared some steps away (Guo 2026-12-24). The Case Rigger's hauled case was not drawn at all, because only the Decoy Carrier's sheets hold a case.
- **Fix:** the drag has a pull step in which he walks backwards and the case slides; the hauled case slides on the floor behind the Rigger with a rope line.
- **Rule:** every record change that moves an object shows the motion that caused it; a warning followed by a teleport reads as a bug.

### AO5 · Four active frames are not enough to see a strike

- **What happened:** Ivo's pry bar attacks showed the guard stance through startup and recovery and the strike cell only for its four active frames, so the hit seemed to land while he did nothing.
- **Fix:** the strike cell shows from mid-startup to mid-recovery.
- **Rule:** when a kit has one cell per strike, split startup and recovery between the ready cell and the strike cell.

## AP · Found while assembling *The Vanishing Survey* (M37d)

### AP1 · A blocking prop on an enemy route traps the fight behind it

- **What happened:** in *Shutter Transfer* the shutter crossed the carriers' route. The ring closed it with enemies still on the far side; they hit the hero through it and the bot (and a player) could not reach them. The stage sweep stalled there in every configuration.
- **Fix:** the shutter moved to the upper service lane only, off every carrier route; its lever stays in reach.
- **Rule:** a closable barrier never sits on a route an enemy uses to reach a hero or an exit; check a barrier's line against every waypoint of the room's carriers.

### AP2 · A room exit that waits on objects needs a rule for each object state

- **What happened:** the first exit rule waited on "every case tagged", which blocked the room whenever a carrier had already taken a case on to the next link (the case was neither here nor tagged).
- **Fix:** the exit waits only for no case Carried or loose in this room; a case that will meet the heroes in the next room of the same link (`waitsIn`) counts as settled.
- **Rule:** write an exit condition per object state (here, carried, dropped, ahead, tagged, Council) and prove each with a test before the sweep.

### AP3 · An after-clear package needs its own gate

- **What happened:** the Academy package gates knew a stage reached or completed and a mission open, but not a mission cleared; *Break the Broker's Escape* would have opened with the mission instead of after it.
- **Fix:** a `cleared: <mission>` gate reads the profile's clear record.
- **Rule:** when the spec says "after a clear", gate on the clear record, never on access.

### AP4 · A lesson that a new stage can forget must be a test

- **What happened (Guo, M37d test):** the Get Ready screen of *The Vanishing Survey* showed Stage 1's village path with the elder, and its briefing music fell back too, the same bug AM9 fixed for Stage 6. AM9 fixed every stage that existed then, but the picture and music tables still fell back to Stage 1 for any stage not listed, and nothing failed when the new mission was missing.
- **Fix:** `apps/game/src/shell/stageScreens.ts` holds the Get Ready picture and the briefing music for every stage, and its fallback is the neutral menu picture, never Stage 1's. `tests/shell/stage-screens.test.ts` walks every playable stage file and fails if one has no Get Ready picture of its own (or shows Stage 1's), if the picture file is missing, or if it has no briefing music or plays Stage 1's.
- **Rule:** when a finding comes back for a new stage after a lesson already covered it, turn the lesson's rule into a test that loops over every stage, so the next stage fails the build instead of a manual test.

### AP5 · A closed exit must never show the way on

- **What happened (Guo, M37d test):** in the Depot the hero inspected the reference case but did not finish marking it, walked right under a blinking GO arrow, and could not leave. The arrow only checked the room's locks; the Survey's own exit rule (every Depot case marked, nothing carried, every genuine item tagged) was never asked, and nothing said what was missing.
- **Fix:** the GO arrow in the Survey now waits for the sim's whole exit test, and at the closed exit the hero is told what still holds it (mark every case, stop the carrier, clear the market, tag the genuine cases). The unrelated crate is drawn from its approved sheet instead of a plain box, and the survey status strip moved off the Evidence Tray.
- **Rule:** every exit condition a stage adds must also drive the GO arrow and a short reason at the exit; play each new room once by keyboard as a person would, stopping half-way through each two-step action.

### AP6 · A label key built from data needs a test over the data

- **What happened (Guo, M37d test):** the Margin Folios in *Routes in the Margin* lay on the floor as a grey box labelled "m25.case.margin-folios", and stayed there after they were collected. The objective view builds the label key from the case id, so no catalogue test knew the four new branch ids; it draws every case without its own art as a placeholder box, and keeps a collected case on the floor because a Stage 5 anchor is sealed in place after it is collected.
- **Fix:** the branch objects are drawn from their approved sheet (PROP-VS-BRANCH) and leave the floor once a hero takes them; their names exist in all three languages; `tests/lint/objective-names.test.ts` checks every objective case and unit of every arena.
- **Rule:** when a view builds a text key or a picture from a data id, add a test that walks every id in the data; and when a new stage reuses an old object kind, check that the old kind's "after" state (stays, sealed in place) fits the new object.

### AP7 · An attack reached only after a hit lands hides from a size check

- **What happened (Guo, M37d test):** River grew when her hit landed. Her third chain hit, Open Channel Kick, is only reached when the earlier hits connect, and its sheet was drawn at scale 1.0 while her other attacks sit near 0.85 (head 1.10 x idle, height 1.15 x). `fit_head_scale.py` missed it: its kick cells matched the idle head with a score just under its 0.85 confidence bar.
- **Fix:** the kick takes the scale that puts the head at the idle size in both outfits. A sweep of every founder hero at a lower confidence bar (`HEAD_MIN_SCORE=0.78`), checked by eye on head crops, found one more and fixed it: Fire's Hammer Cross. Mountain's Pry Bar sheet reads large by head but its upright cells stand at his idle height (checked in M37a), so it keeps its scale; the other reported sheets (jumps, aerial kicks, the low sweep) read within the size by eye.
- **Rule:** after importing attack sheets, run the head check at the lower bar too and look at the head crops of every sheet it reports; test with a hero chaining hits on an enemy, not only on air, because chain enders only play after contact.

### AP8 · A fix that names one stage is a fix for one stage

- **What happened (Guo, M37d test):** after Ivo, the evidence box stayed on the floor once it was collected, the bug Guo found on Stage 6 in M36e. That fix tested `stage === 'stage6'`, so the next stage with an evidence point kept the old behaviour.
- **Fix:** every stage except Stage 1 (whose evidence crate stays where it lies, by design) takes the evidence when it is collected.
- **Rule:** when a finding is fixed for one stage, write the condition as the rule (which stages are the exception), not as the stage that was reported; see also AP4.

## AQ · The Road Between frame (M38a)

### AQ1 · A person who is both an enemy and a hero needs separate file names

- **What happened (M38a):** Kael, Soren and Chen Yue are Stage 4 enemy kits (`kael`, `soren`, `chenyue`) and now playable heroes. The hero and enemy ids are separate namespaces, but art file names are not: the importers name a sheet after its key's last parts (`art/kael-idle.webp`) and the shell portraits `art/shell/portrait-<id>.webp`, which already hold the enemy pictures. Importing the playable idle or portrait under the same name would have replaced the Stage 4 enemy's art silently.
- **Fix:** the founders' playable art is imported as `wayfarer-<id>` (`art/wayfarer-kael-idle.webp`, `art/shell/portrait-wayfarer-kael.webp`); `shellPortrait(hero)` maps a hero to its shell portrait; `tests/media/m38a.test.ts` checks the mapping and that both files exist.
- **Rule:** before importing art for a new id, check the manifest for the output file name under every key prefix (hero, enemy, npc), not only for the key.

### AQ2 · A new roster hero breaks every list test at once

- **What happened (M38a):** appending three heroes to `ROSTER_ORDER` failed the roster-order, mounted-slot and founder-name tests of M16, M17, M32, M33 and the data package, each with its own copy of the roster list, although the heroes are hidden from every picker (`planned`).
- **Fix:** each list test gained the three ids; pickers and coverage tests skip a `planned` hero.
- **Rule:** when adding a hero, search the tests for the last roster id (`'lin-lan'`) and update every list in the same commit; a hero without sheets carries `planned` so coverage tests skip it.

## AR · The three Wayfarer kits (M38b)

### AR1 · One character's idle can be the odd sheet out

- **What happened (M38b):** every Chen Yue sheet but the idle was drawn at about 380 px; her approved idle stands 283 px in cell 0 against her siblings' 300. At the idle's scale (lesson AL3) her carries, restraint, weapon walks and bucket stood 6 to 10 % taller than her idle (the cargo carry 1.08 x). The head tool (`fit_head_scale.py`) gave the opposite answer for her (heads 0.85 to 0.92 x) and contradicted the heights for Soren too, so it could not decide.
- **Fix:** `tools/art/import_roadbetween_heroes.py` keeps the idle's scale and refits only a sheet whose upright cell (the weapon's ready stance, the carry, the finished restraint, or the median cell of a walk) stands more than 3 % taller than idle cell 0: 25 of Chen's sheets and 8 of Soren's, none of Kael's. A shorter ready stance is a bent-knee pose and keeps the scale. The line-up `docs/art/m38b-lineup.png` shows the result; `tests/media/m38b.test.ts` holds every refit within 10 % of the idle scale.
- **Rule:** in the Phase A check of a new batch, measure the upright cell of every sheet against the idle, not only the head; when the head and the height disagree, the height of an upright cell decides, and the line-up is checked by eye.

### AR2 · A shell picture named by hero id meets the enemy of the same name

- **What happened (M38b):** the in-game HUD drew `portrait-<hero>`, which for Kael, Soren and Chen Yue would have shown their Stage 4 enemy portraits (`portrait-kael` and its kin). Lesson AQ1 had renamed the files, but only the cinematic asked `shellPortrait`.
- **Fix:** the HUD asks `shellPortrait(hero)` too; the media test checks the select render, expressions and portrait of each founder.
- **Rule:** when a file is renamed to avoid a clash (AQ1), search every screen that builds the old name from an id and point it at the one mapping function.

### AR3 · A pose file can be named otherwise than its action

- **What happened (M38b):** the Ultimates' files are `HERO-KAEL-CHOSEN-ROAD` and `HERO-SOREN-CLEAR-ROAD`, the action ids `the-chosen-road` and `clear-road-ahead`. The importers look a pose file up by the action id and skip a missing one silently, because counters, grabs and follow-ups are drawn from shared sheets; the two Ultimates would have drawn a fallback pose.
- **Fix:** `POSE_FILE` in the importer names the two; `tests/media/m38b.test.ts` asserts that every move of a category with its own sheets (normals, air, ground, dash, low, Specials, Ultimate) has a `pose.` key.
- **Rule:** a silent skip in an importer needs a test of what it was meant to import; compare the prompt file's names with the data ids before importing a new hero.

### AR4 · A cut-out with a hard edge can still carry the white it was cut from

- **What happened (M38b, Guo 2026-12-27):** every founder sheet made from a Google Flow white-background picture (all weapons and their walks, the rescues, the inspection, horse and motorbike: 190 files) kept a one-pixel light ring where the white had been removed. Alpha was clean (no half-transparent pixels), so no alpha check found it; in play it read as a white border the moment a founder picked up any weapon. Guo also saw Chen Yue standing as tall as Mountain and the handwheel's normals drawn as empty-handed punches.
- **Fix:** the importer measures the darkest channel of each sheet's outer pixel ring (clean sheets about 20, Flow sheets 110 to 150) and drops that ring and the light pixels of the next one (`defringe`); Chen Yue is fitted to 0.875 of Mountain's idle (`HEIGHT`) and every run to at most 0.97 of the idle (`RUN_MAX`); a founder holding the handwheel shoves with it (`WHEEL_NORMALS`).
- **Rule:** check a new sheet's edge colour against a dark background, not only its alpha, and look at a hero in play with a weapon, not only empty-handed. Size a new hero against Mountain in the line-up, not only against their own enemy sheet.

## AS · Found after The Medicine Road, Stage 6 and The Vanishing Survey shipped (Guo 2026-12-27)

### AS1 · Props and backdrops carry the white they were cut from too

- **What happened:** after the founder sheets' light ring (AR4), Guo remembered a white border in the M37 environment. A scan of every M37 picture found the 36 backdrop layers clean (their cut edge is the dark outline), but 15 prop and machine sheets (the market stairs, yard railing, tools, crane, lift, cart and their kin) kept a one-to-two-pixel light rim, mostly half transparent. The same scan found it on the Stage 6 props and machines and on the Stage 6 backdrop mid and foreground layers (railings, fences, bike racks), which have no dark outline and do have genuinely white objects. The Medicine Road props, vehicles and backdrop mid and foreground layers have the same rim; Reedwater's props do not. No check looked at edge colour, because AR4's fix lived in one hero importer and the rim on props was soft, not a solid ring.
- **Caught:** Guo's question on 2026-12-27, confirmed by measuring the outer three pixels of every cut-out (light, low-colour pixels clearly lighter than the picture just inside) and by before-and-after crops over each area's own floor.
- **Fix:** `tools/art/defringe_env.py` recolours, on the 75 pictures it names (15 M37 props and machines; 17 Stage 6 and 11 Medicine Road props and vehicles; 17 Stage 6 and 15 Medicine Road backdrop mid and foreground layers), every light, low-colour rim pixel (and every small light patch reaching into the rim) that is at least 25 levels lighter than its surroundings with the colour of the nearest pixel inside. Alpha is kept, so the cell boxes and the manifest's sheet data do not change; a white object keeps its colour because its inside is white too. The VFX sheets, the thin pale grass of the Stage 6 service road's and the Medicine Road turnout's foregrounds, and the Medicine Road food sheet (its steam fades into the bowls) are left out on purpose, because recolouring took real colour from them. Each treated asset's provenance says so.
- **Rule:** a fix found on one kind of picture is checked on every kind cut the same way: hero sheets, enemy sheets, props, machines and backdrop layers (AP8). Edge colour is part of every art review (checklist item 28), and an environment import runs `defringe_env.py --check` on its cut-outs.

## AT · The racket, Ren Qiao and the caravan (M38c)

### AT1 · A drawing over a pose meets the "nothing over the pose" coverage tests

- **What happened (M38c):** the seed crate is drawn over the case of every hero's cargo poses by design (the plan's sage crate). Lin Lan's (M33c) and the founders' (M38b) coverage tests assert that no item is laid over their poses, so the first full run failed on two older test files that the new item never named.
- **Fix:** both tests carry a named exception for `seed-crate` with the reason; every other item is still checked.
- **Rule:** before drawing an item over a hero pose, search the coverage tests for `heldProp(...).toBeNull()` and add the exception with its reason in the same change, so a later item cannot slip through the same door unnamed.

### AT2 · A convoy rule keyed on "the last stop" fires at once in a one-stop room

- **What happened (M38c):** delivery was written as "the truck stands at its last anchor". The single-role Lab rooms have one anchor, so every crate was *Delivered* in the first frame and the crate tests passed for the wrong reason.
- **Fix:** delivery needs a convoy with legs (more than one anchor), and a test checks that a one-stop room never delivers.
- **Rule:** for every end condition of a moving objective, write the degenerate room (one stop, no legs, nothing to carry) into a test before trusting the happy path.

### AT3 · A call for help needs a limit on how many run together

- **What happened (M38c):** each Whistle Spotter's call was its own job; in co-op two spotters (or one spotter re-offered the job) stacked calls and four Pass Touts walked in, which no tell had warned of.
- **Fix:** one call job at a time across the room, and a spotter's call is spent once offered; the test counts the arrivals (one solo, two in co-op, once).
- **Rule:** a reinforcement mechanic is capped in the room, not per caller, and its co-op test counts the arrivals.

### AT4 · A Lab room without its place looks unfinished, whatever the plan says

- **What happened (M38c, Guo 2026-12-27):** the plan left the six *Road Between* places to the Chronicle (M38d), so every M38 Lab room stood on black. Guo read it as a bug. The same review found that a carrier who walked back to the rack ran his next snatch facing the hero (an AI that walks never turns by itself), a whistle call with no sound (the coded sounds of M38a were never played), Ren Qiao's kneels drawn 1.28 times larger than her idle and her dropped staff drawn far longer than in her hands, and the crate's rope loops filled with the model sheet's grey.
- **Fix:** the backdrops are imported now (`tools/art/import_roadbetween_backdrops.py`, `RB_ROOM_AREA`); the carrier faces the edge (`stepCaseCarrier`); `m38Sounds` plays the whistle and the record's sounds; `cellScale` for her kneels; the staff's item scale; `open_holes` and `peel_light` in the M38c importer.
- **Rule:** when approved place art exists, a Lab room uses it, even if the plan gives the place to a later milestone. Each warned action gets its approved sound in the milestone that adds the action. Compare every pose's head size with the idle's (not only the height), and walk an AI through its job twice, not once.

### AT5 · "Backstep from the nearest enemy" counted enemies who had left the fight

- **What happened (Guo 2026-12-27):** a double tap away from the nearest enemy is a backstep (the hero faces the enemy). The nearest enemy could be a seated, surrendered or knocked-out one, so after a fight a double tap and hold turned the hero round for the whole dash before the run. Making every held double tap a run instead (the first attempt) also changed the bots' Storm over Qinglan run so that it no longer finished, because the bots' turns count as double taps.
- **Fix:** only an enemy still in the fight makes a backstep (`nearestEnemy(..., fighting)` skips knocked-out and non-combatant bodies). The dash test covers it. Every bot journey still finishes; the bots' balance and path snapshots (m14, m23, m29, m35c) were re-recorded, because any change to a bot's dashes reshuffles their runs.
- **Rule:** a rule keyed on "the nearest enemy" says which enemies count. Before changing movement, run the bot journeys (m30, m37d), not only the golden replays.


### AT6 · A morale flee is not a getaway until the body reaches the edge

- **What happened (M38d):** the racket's morale rule turns a beaten member to flee at once, and the first Chronicle record counted every flee start as *Fled*. A whole room of members who were about to sit down for custody cost Conduct points before anyone had left the road.
- **Fix:** *Fled* is written only when a fleeing body is within `RB.fledEdge` (60 px) of the room's bounds (`shared/m38.ts`); the M38c test walks a fleeing member to the edge before it counts.
- **Rule:** a record line that punishes escape reads where the body is, not the state it entered.

### AT7 · A stage room inherits the Lab room's end conditions unless it says otherwise

- **What happened (M38d):** the Chronicle's rooms reuse the M38c convoy, where reaching the last anchor delivers every crate. In a stage that would deliver the crates in the first room of three.
- **Fix:** `arena.road.depot` (default true for the Lab) says which room is the depot; only *Hold the Lantern Post* has it in the Chronicle, and the exit test of each room (`roadExitShut`) asks for the truck at its last stop, no crate off the truck and the rocks cleared, with the reason drawn at the exit (lesson AP5).
- **Rule:** when a Lab mechanic moves into a multi-room stage, list each of its end conditions and decide per room which ones fire.

### AT8 · "Did it move since the last draw?" is wrong on a fast screen

- **What happened (M38d, Guo 2026-12-27):** the traveller groups chose between the walk sheet and a standing cell by comparing their place with the last draw. On Guo's high-refresh screen the view draws two or three times per simulation frame, so every second draw saw no movement: the groups flashed between walking and standing and their legs froze.
- **Fix:** `M38View.standing` keys each group by index and calls it standing only after it kept its place for 8 simulation frames (`STILL`).
- **Rule:** a view that infers motion compares simulation frames, never draw calls, and gives the state a few frames of hold.

### AT9 · A hit test that collision can never pass is no hit test

- **What happened (Guo 2026-12-27):** a hero attacking a mounted rider at the arena edge kept attacking as it turned and rode off, and was never hit: collision runs before the pass's strike and parts a hero in the lane to exactly two half-widths, and the strike asked for strictly less. The hero was pushed ahead of the mount for the whole crossing, untouched, and the test bots had learned to win that way, so 82 sweeps and balance tables leaned on the bug.
- **Fix:** touching counts (`riderHits` in `packages/sim/src/shared/riders.ts`); the bots leave a warned lane and strike riders where they rest; rider Stability was lowered to make up for the lost free hits.
- **Rule:** a contact test that follows a collision push uses `<=` at the push distance, and has a test where the target is pushed against it.

## AU · Stage 7 frame (M39a)

### AU1 · A runtime export name is one namespace across every objectives module

- **What happened (M39a):** `packages/sim/src/index.ts` re-exports every objectives module with `export *`. The new record's helpers first used short names (`MAX_INCIDENTS`, `LedgerGrade`, `ledgerCaps`) that `rbledger.ts`, `greenhouse.ts` and `reedwater.ts` already export. TypeScript reports a clash of types, but a clash of two runtime values in `export *` is silently dropped, so `ledgerCaps` would have resolved to Reedwater's function in the platform.
- **Fix:** every Stage 7 export carries the record's prefix (`HL_MAX_INCIDENTS`, `HiddenLedgerGrade`, `hiddenLedgerCaps`, `hiddenLedgerInputs`, `hiddenLedgerInserts`).
- **Rule:** a new objectives module prefixes every export with its record's name; grep the sim exports for a name before using it.

### AU2 · A planned stage's front door is a table, not a copy of the last one

- **What happened (M39a):** the stage select's planned-stage panel still named Stage 6's loop, picture, briefing and strings directly (M36a), although Stage 6 launched in M36e. A second planned stage would have shown Stage 6's loop (lesson AP8).
- **Fix:** `PLANNED_STAGES` in `PlayFlow.tsx` names each planned stage's loop, still, briefing and text prefix; `STAGE_TITLE_MUSIC` in `stageScreens.ts` its entry music; the preview signal is `plannedPreview`.
- **Rule:** a screen that shows "the planned stage" reads a per-stage table; adding a planned stage adds one row.

### AU3 · A coded sound id's family is letters only

- **What happened (M39a):** the Stage 7 recipes were first named `sfx.s7.*`; the coded-sound test requires `sfx.<letters>.<variant>`, as Stage 6 uses `sfx.leverage.*`.
- **Fix:** `sfx.ledger.*`.
- **Rule:** a stage's sound family is a word of the stage's theme, never a stage code with digits.

## AV · Stage 7 evidence, witnesses and Wenshou (M39b)

### AV1 · A pace below one pixel per frame must be truncated to fixed point

- **What happened (M39b):** the witness groups walk 2.4 px per frame; `fx(2.4)` is 614.4, a fraction in the fixed-point world, which would have broken the world hash on another engine and the encoded state.
- **Fix:** `Math.trunc(fx(...))` for every fractional pace (`HL.walk`, `HL.emergency`).
- **Rule:** `fx()` of a non-integer is not fixed point; truncate it where it is made.

### AV2 · A restored checkpoint restarts the room's clocks too

- **What happened (M39b):** the Essential Core restore put the record back to its anchor but kept the erasure timers measured from the room's start, so the next erasure began on the following frame and the record was never seen restored.
- **Fix:** the restore places the floor again with the room clock starting at the restore (`placeFloor(..., world.frame)`), and no new job before `HL.firstJob`.
- **Rule:** a restore resets every timer that is measured from the room's start, not only the saved state.

### AV3 · A model sheet with three states per cell is cut by its emptiest columns

- **What happened (M39b):** PROP-S7-BREAK-A and -B hold each object Intact, Damaged and Broken left to right in one cell; some states touch (the broken console leans into the damaged one), so cutting at empty column runs found two objects, and the third of the cell cut through an object.
- **Fix:** each cut is the emptiest column within 60 px of the even split (`_parts` in `import_stage7_m39b.py`); the three states become three sheets (`prop.s7-breaka`, `-damaged`, `-broken`).
- **Rule:** cut a multi-state cell where it is emptiest near the expected boundary, and check the line-up.

### AV4 · Lab tests park hostiles every frame, not once

- **What happened (M39b):** the first witness and review tests moved every crew member out of the room once; over the next thousand frames they walked back, hit the reviewing hero (closing the review) and tampered with routes, so the tests failed for reasons that were the AI's, not the rule's.
- **Fix:** `park()` in `m39b.test.ts` keeps the parked roles out before every frame, and `pin()` holds one body where a test needs it.
- **Rule:** a Lab test that removes hostiles removes them for its whole length.

## AW · Stage 7 corridor, crew and Forum (M39c)

### AW1 · A kit that gets new actions loses its old action strings too

- **What happened (M39c):** the four M39b stand-in kits kept their ids but got their own attacks; their old `-swing` and `-rush` names stayed in `strings.m39b.ts`, naming actions no kit has.
- **Fix:** the old keys were removed with the old actions; the new names live in `strings.m39c.ts`.
- **Rule:** when a kit's action ids change, its action strings change in the same commit, in every language.

### AW2 · Per-stage mounted sheets load with the stage, never with the hero

- **What happened (M39c):** the 56 cargo bike sheets were named `hero.<id>.sheet.cbike-*`, which puts them in the hero's core family: every run would have loaded them (lesson M1).
- **Fix:** `familyOf` sends `cbike-*` to `hero.<id>.s7`, planned only when a Stage 7 room or the corridor is.
- **Rule:** a hero sheet used by one stage gets that stage's family the day it is imported.

### AW3 · The founders' new sheets keep their wayfarer- file names

- **What happened (M39c):** the first import wrote `kael-cbike-*.webp`; the M38b test (lesson AQ1) caught it.
- **Fix:** the importer prefixes `wayfarer-` for Kael, Soren and Chen Yue.
- **Rule:** an importer that writes hero files reuses the naming of the hero's earlier imports.

### AW4 · A teleport in a browser test leaves followers behind

- **What happened (M39c):** after `rideTo`, the courier (who closes on the lead at a capped pace) was off screen for hundreds of frames, so the screenshot showed no courier.
- **Rule:** pictures of people who follow the riders are taken after real riding, not right after a jump.

### AW5 · Every imported cutout is defringed before it ships (checklist 28), checked by a test

- **What happened:** the light border round cut-out pictures has come back in every milestone since M38 (M38b founders, M37 and Stage 6 props, then the 155 Stage 7 pictures in M39c), each time found only by Guo in play. The defringe pass (lessons AR4, AS1) was a manual step that each new importer forgot.
- **Fix (M39c):** `tools/art/defringe_env.py` reads `tools/art/stage7_targets.txt` and cleaned them all; the bikes use a 1 px edge so their white rack keeps its colour. `tests/art/fringe.test.ts` now fails for any cut-out picture (a sheet, a middle or a foreground layer) whose manifest provenance does not say its rim was recoloured. Pictures shipped before the check are frozen in `tests/art/fringe-baseline.json`, which may only shrink.
- **Rule:** an importer's last step is the defringe pass on everything it wrote, with its provenance note, checked over a dark background. A picture with no cut-out edge goes in the test's `NO_RIM` with a reason; never into the baseline.

### AW6 · Lying, kneeling and seated cells are sized against a standing hero

- **What happened (M39c playtest):** the crew's kneeling and seated cells and the crouching witness were drawn at the sheet's standing scale, so they looked larger than Mountain next to them.
- **Rule:** every pose sheet gets a `cellScale` for its low poses (kneel about 0.72, seated about 0.58 of the hero's standing height), checked on a strip beside Mountain.

### AW7 · A wide room needs a backdrop that can scroll

- **What happened (M39c playtest):** Stage 7 layers are single 1536 px pictures; in a 4200 px room the floor had nothing left to scroll, so it stood still and the hero looked stuck in the middle of the screen.
- **Fix:** a Stage 7 layer that cannot cover its parallax range repeats, every other copy mirrored.
- **Rule:** check a new area by walking across its widest room, not by a still screenshot.

### AW8 · A shot shows where it comes from

- **What happened (M39c playtest):** the warned line showed only during the wind-up; the rounds themselves drew nothing, so a hit seemed to come from nowhere.
- **Fix:** a muzzle flash and a tracer along the line for each active segment of a `warnedLine` action.

### AW9 · Machines a hero can see are solid

- **What happened (M39c playtest):** the pallet lift was a surface only while up and the archive lift door never was; heroes walked through both.
- **Rule:** scenery drawn as a solid object is a surface in every state, sized inside Interact's reach when it is worked by hand.

### AW10 · A new solid surface needs its own picture, or the game draws a stone pillar

- **What happened (M39c, Guo's second and third rounds):** StageScene draws every environment surface as the Lab's stone impact pillar unless it is told otherwise. Once the archive lift door became a surface, a stone pillar stood in front of the door; the cleanup and Council barriers (surfaces since M39c) had the same pillar drawn over their own picture. The first fix moved the door, and the sim test that walked up to it passed, but nothing looked at the picture, so the pillar moved with the door.
- **Fix:** `m39cSurface(id)` marks the lift, barrier and door surfaces; StageScene leaves them to the M39 view (they still show as boxes with F3).
- **Rule:** a module that adds a surface also adds its id to StageScene's skip list in the same change, and a fix to something Guo saw is confirmed with a browser screenshot at his view, not only with a sim test.

## AX · Stage 7 Silas Kern, the Three Keys and the reveal (M39d)

### AX1 · A batch drawn larger than its anchor is scaled by its upright cells, not by its idle

- **What happened (M39d):** Silas's B3 sheets were refit by Claude to a figure about 9 % larger than his M39a idle; at the idle's scale his upright cells (EMITTERS 0, REDACTION 0, CUSTODY 3) measured 1.087 to 1.100 x idle and he grew between standing and walking.
- **Rule:** before a batch takes its anchor's scale, measure its upright cells against the anchor; when they agree with each other but not with the anchor, divide the scale by their mean (`DRAWN` in `tools/art/import_stage7_m39d.py`) and check the line-up beside Mountain.

### AX2 · The sprite picker only sees what the scene hands it

- **What happened (M39d):** M39c added `M39PoseView` and the crew's job and empty-magazine poses to the picker, but StageScene never called `setM39`, so none of those poses could show. Found while adding Silas's poses, which read the same view.
- **Rule:** a new picker view lands with its `set…` call in StageScene and a browser screenshot that shows one of its poses.

### AX3 · A boss part that ends on a sequence keeps the sequence in the record, the stagger in the fighter

- **What happened (M39d):** Last Redaction must end both when completed and when interrupted, and never retry. The phase's `require: purge` reads one resolved flag (`PurgeMode.Done`) that a hit or the third step sets; the incidents themselves live only in the M39a record (`purge-step`), so a restart from the pre-boss anchor restores them exactly.
- **Rule:** a boss sequence that ends a part is one resolved flag on the fight plus record writes through `applyHl`; never count progress twice.

### AX4 · A Lab room that starts a boss in a later part sets what earlier parts would have spent

- **What happened (M39d):** the Closed File room started Silas with his projection shield whole (Guard 300), because only the shield break in Controlled Access ever emptied it.
- **Rule:** finite gear that a part consumes is emptied when the fight is at a later part, whatever room it started in.

### AX5 · One import scale per batch is checked pose by pose, by the head

- **What happened (M39d playtest, Guo 2026-12-28: "while Silas attacks, he became bigger"):** every B3 sheet took one scale from the upright cells (AX1), but the attack, guard and hit sheets were drawn about 8-10 % bigger than the walk and idle. `fit_head_scale.py` reported nothing, because its face-match scores for these sheets stayed under its 0.85 threshold. A plain head-width measure (rows 10-26 below the crown) found it, and a side-by-side strip confirmed it.
- **Rule:** after a batch import, draw a strip of one cell per sheet against idle on one ground line and look at the heads; when the matcher scores low, measure head width directly and record per-sheet scales in `size_fixes.py`.

### AX6 · A floor warning needs something that arrives

- **What happened (M39d playtest):** a lane warned with an amber band and then struck everyone in it in the same frame, with only a short tint change. Guo saw "the ground was marked yellow, but nothing came". The lane now fires a beam that runs from the emitter across the band and strikes each hero when its head reaches them; the warning shows arrows running from the emitter.
- **Rule:** a telegraphed area attack shows its source and a moving front; the strike happens where the player can see the front arrive. Props the player can see in the room (stands, consoles, shutters) are solid (AW9).

### AX7 · A counter that filters by state must match the state it counts

- **What happened (M39e):** the Stage 7 crew's custody and flight counters skipped every fighter for which `nonCombatant(f)` was true. That helper is true exactly for Flee, Surrender and Defeated, the states the counter was written to count, so the Ledger Report always read "In custody: 0 · fled: 0". The M39b and M39c Lab tests only checked the rooms' own objectives, and the first whole-stage bot run showed the zero.
- **Rule:** a counter tests its own condition directly (here the custody record, a live surrender and a flight at the edge) and has a test that sees it rise above zero in a real run.

## AY · Stage 8 frame (M40a)

### AY1 · A stage-order test names its neighbours, not its place from the end

- **What happened (M40a):** adding the planned Stage 8 file broke three older tests (M36a, M37d, M38d) that read the stage list with `slice(-4, -2)` or listed it whole. Each new stage file moved their window by one, as M39a's Stage 7 file had done before (lesson AQ2).
- **Rule:** a test that checks where a stage file loads compares it with the file it must follow (`indexOf(x) === indexOf(y) + 1`); only one test (M36a check 16) keeps the whole list, and each new stage adds itself there.

### AY2 · A beat tracker can lock onto two thirds of the pulse

- **What happened (M40a):** *Mandate to Protect* tracks at 53 BPM from a start of 80 and at 161 from a start of 106 or 160; its pulse is about 80. The loops still close on tracked beats, so they are seamless, but a tracked bar is a bar and a half.
- **Rule:** the score script prints each cue's tracked tempo; when it is a simple ratio (2/3, 3/2, 2) of the review's estimate, keep the tracked value in `MusicCueDef.bpm` (the loop-length test uses it) and say so in the cue's comment and the music direction document.

### AY3 · A choice between two halves of a sequence is its own step

- **What happened (M40a):** Kael's choice sits inside *Peace Is Built*. A cinematic cannot wait for input, so the ending is split into chapters (`peace-accountability`, `peace-invitation`, the choice card, `peace-answer`, `peace-homecoming`) and the answer's still is chosen by the story state (`story.stage8.kael-reunion`) given to `peace-answer` after the pick.
- **Rule:** a player choice inside a story sequence ends one cinematic and starts the next with the answer in its state; the Lab keeps the answer in the panel and never writes the profile (review 34 check 13).

## AZ · Stage 8 civilians and services (M40b)

### AZ1 · A new room family joins every "own panel" list

- **What happened (M40b):** the first M40 Lab screenshots showed the Reedwater escape-network panel (relay, winch, motorbike) drawn over the new Intervention record panel, because the M33 view hides its panel only for an explicit list of room prefixes, the same overlap fixed for Stage 7 in M39e.
- **Rule:** a milestone that adds rooms with their own record panel adds their prefixes (here `lab-m40-` and `s8-`) to the M33 view's list, and its e2e screenshots are looked at for the top-right corner before the PR.

### AZ2 · Pressure that must not touch the record is tested by comparing the record

- **What happened (M40b):** review 34 check 3 says the Jammer's dark exit signs only make the people wait. The test pins a hero next to the signs, lets both go dark and compares the encoded Intervention record before and after: identical.
- **Rule:** a mechanic that is "tactical pressure only" has a test that runs it to its strongest effect and compares the encoded record byte for byte.

### AZ3 · Doors, partitions and cabinets are solid, in general

- **What happened (M40b playtest, Guo 2026-12-29):** heroes walked behind the Forum exit doors, through the safe partitions (straight and diagonally), behind the medical cabinet and the access door, and through the care wing door. They were drawn on the back wall but only a thin box (or nothing) stopped bodies, so the floor between the wall and the object's front stayed open.
- **Rule:** every door, partition, cabinet or other object that stands on the back wall is solid from the walkable band's back edge to its front face, across its whole drawn width (`wallSolids` in `m40.ts`); a body inside is pushed out left, right or forward, never further back. A work site of a hostile action stands in front of the object, not inside it. Every new room gets a test that walks a hero into each such object straight and diagonally. This holds for every stage, not only Stage 8.

### AZ4 · An enemy drawn with a gun carries it, and drops it when he gives up

- **What happened (M40b playtest):** the Formation Guard stand-in is drawn with the Archive Suppressor's sheets, which hold a compact automatic, but his kit carried no weapon. Beaten, he dropped nothing, and his flee picture (unarmed since M39d) suddenly had no gun.
- **Rule:** the correct behaviour (Suppressor since M39d, Formation Guard since M40b) is: he carries the compact automatic (one magazine, warned aim); when his morale breaks he drops it on the floor, where it lies visibly and a hero can pick it up with Grab and drop it again; from then on his hit, surrender, custody and flee pictures show no gun or strap (`ENM-SUPPR-HIT-UNARMED`, the unarmed flee sheet). A stand-in kit drawn with another kit's art copies that kit's `armed` line, and its sheets are checked for a weapon before the kit is added.

### AZ5 · Every objective room says what to do next

- **What happened (M40b playtest):** in five of the eight M40 Lab rooms the fight ended ("0 left") but the room did not clear, and nothing said why: the people still sheltered, an exit was still locked, a partition was closed or *Care Must Continue* waited at its door. The old "to do" call-out only showed with no enemy standing, and surrendered enemies still counted as standing.
- **Rule:** a room that holds its result shows the next step on the objective line under the title at all times ("Next: hold Grab at …", with the count left), an arrow when the place is off screen and a marker over it when it is on screen (`m40Next`). Surrendered, seated and fleeing enemies never count as the fight going on.

### AZ5b · The guide comes to every stage and every game mode

- **What happened (M40d playtest, Guo 2026-12-29):** Guo liked the next-step guide of Stage 8 (M40b) and Stage 7 (M40b third round) and asked for it in the further stages and game modes, and in the earlier stages where possible. Stages 1 to 6 now have it too (`stageGuide` in `packages/sim/src/stage/guide.ts`, drawn by `GuideView`): bound workers, captives, evidence cases to collect, recover or seal, a kneeling leader to restrain, Stage 6's courier, the fight, then what only needs waiting for (people crossing, the officer's hand-off, the loads), then on foot the next fight, the evidence, an optional clue and the exit.
- **Rule:** every new stage and every new game mode ships with the guide from its first milestone: the line under the room title always says the next step that holds the room, with ◀ or ▶ when its place is off screen and a ▼ over it when it is on screen, in all three languages and with the controls bar's name for Grab (Grab, 擒拿, Packen). Its order follows the room's own exit test, and a bot run of the whole stage checks on every frame that the guide is never silent while the exit is shut and never says "walk to the exit" while it is shut (`packages/sim/test/guide.test.ts`). The side modes (Reedwater, Medicine Road, Vanishing Survey, The Road Between, Storm over Qinglan) get it the same way when they are next worked on.

### AZ6 · A new stage's places repeat across wide rooms too

- **What happened (M40b playtest):** in the 4200 to 4800 px M40 Lab rooms the Stage 8 floor and middle layers stood still once the hero passed the middle of the picture, so the scene looked stuck, the same problem fixed for Stage 7 in M39c, because the repeat was keyed to `stage7.` places only.
- **Rule:** the backdrop repeat applies to every stage place (`stage7.` and `stage8.`, and each later stage when it is added); the first wide room of a new stage is walked end to end before the PR.

### AZ7 · Stage 7 and Stage 8 have no foreground layer

- **What happened (M40b playtest, second and third rounds):** the Stage 8 foregrounds put a wooden pillar with a balcony, a stone pillar and a paper lantern in front of the fight, and the Stage 7 ones a pillar, a hanging lamp and side furniture in nearly every place. Even see-through over a hero (M39b), they covered too much of the room. Taking out only the tall pieces still left shelves, lockers and plants, and Guo asked for those to go too.
- **Rule:** Stage 7 and Stage 8 draw no foreground layer (`arenaView.ts`, the `bare` places; `__ffp.fgLayers()` is 0 there). A later stage starts the same way: a foreground layer comes back only if Guo asks for one, with only low pieces and checked in a screenshot before the PR.

### AZ8 · Every new provision gets its own size

- **What happened (M40b playtest, fourth round):** the four Stage 8 provisions (meal pack, hydration pouch, energy chew, coordination meal) had no entry in `PROP_SCALE` (`StageScene.ts`) and lay at the 0.6 default, bigger than Mountain's head and the weapons beside them.
- **Rule:** each new provision gets a hand-size scale (about 0.2 to 0.26) in `PROP_SCALE` in the same PR as its art; `tests/art/provision-size.test.ts` fails when one is missing.

### AZ9 · A stage whose grade ids repeat another stage's must dispatch before the shared switch

- **What happened (M40f):** Stage 8's grade categories `civilian`, `apprehension` and `property` already existed as Reedwater and Stage 7 cases in the shared `measure` switch (`run.ts`), so a new `case` for them was either a duplicate label (lint) or never reached.
- **Rule:** when a stage's record measures its own categories, check its journey record at the top of `measure` and return its measure first; add a `case` only for ids no other stage uses.

### BA1 · A bell envelope must not start between two samples

- **What happened (M41a):** the first Random Operations sounds placed short `bell` noise bursts at fractional start times (0.07 s, 0.21 s). The first sample of such a burst sits a hair before its start, so its time is negative, `Math.pow(negative, 0.5)` gives NaN, and the loudness levelling spread the NaN over the whole sound: it rendered silent. Earlier recipes only used `bell` at 0 s and never met it.
- **Rule:** `envAt` clamps the bell position at 0 (`sfxKit.ts`); every milestone's media test renders each new coded sound and checks it is deterministic and audible (peak above 0.05).

### BA2 · Delivered music is limited at the build, not only levelled

- **What happened (M41a):** the four operations files were approved at −14.5 LUFS with true peaks up to +0.8 dBTP. Lowering them to −16 LUFS alone still left peaks near −0.7 dBTP, and MP3 encoding adds overshoot.
- **Rule:** a score build limits every output (look-ahead limiter at −1.5 dBFS before the encoder), then measures each written file and fails above −1 dBTP (`tools/audio/build_operations_score.py`).

### BA3 · A wave ends only when every body can still leave or settle

- **What happened (M41b):** the first *Defeat* bot runs stalled in an act: troublemakers knocked down while fleeing or surrendering stayed on the floor as "standing", and fleeing ones ran into crates and never left the field, so the act never ended.
- **Rule:** an act-based runner settles knocked-down Flee and Surrender bodies as defeated, fleeing bodies step around scenery (`solidAt` in `stepFlee`, as Reedwater), and a body still fleeing after a hold limit counts as gone; every milestone with waves runs a bot through each category with a stall detector.
