# M32c · Stage 5 Chronicle, Remix, media and acceptance (0.32.2)

Roadmap row M32c (review 14, item S5-16: M32 is built as M32a systems, M32b journey and M32c
Chronicle, Remix and media). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-stage-5-specification.md` (§15.3, §17,
§18, §19, §21, §22, §24), expanded game modes spec §5.2–§5.3 and §9.2. Builder review:
`docs/review/17-stage5-builder-review.md` (its M32c conditions are closed in
`docs/review/18-stage5-acceptance.md`). Media from the Pictures repository
(`FightForPeace/APPROVED_VARIANTS.md`, Stage 5 "Use" files and the music table; everything
approved by 2026-12-06). Rules version `m32c` (the Remix rule flag changes simulation
behaviour, encoded only for a Remix run, so every golden replay keeps its hash); network
protocol 4 (Historical Role Reassignment).

M32c finishes Stage 5: the Chronicle record and Canonical Replay, Mission Remix with any hero,
every still and the title clip, the *Warning Remembered* score, the Guide, Museum, dossier,
Campaign Chronicle, Store previews, the shell art, Wi-Fi role reassignment, translation and
acceptance against §21.

## Decisions (builder calls, recorded here)

1. **One package, three ways in (expanded modes §5.2).** Story Mode, Canonical Replay and
   Remix all run `stage5` from the same data. The first Stage 5 clear in Story Mode
   (Cheat-Assisted included: access is narrative) authenticates `chronicle.bell-before-dawn`:
   the results show **Record Authenticated** and the Remix opens at once. Both packages in
   `missions.yaml` become `status: available` with `launch: { stage: stage5 }` (the Remix adds
   `rules: remix`). The Chronicle's hero rule becomes `{ fixed: [young-sheng-guo, liang-zhen],
   soloPick: true }` (new field: solo picks either hero, §4; co-op takes both).
2. **Mission Remix rules (S5-1).** A run flag `remix` (a spare bit of the run header, written
   only for a Remix run) changes exactly this: any unique unlocked heroes (the historical
   heroes included, S5-2); nobody is injured, so there is no handoff, cache, supporter or
   one-fighter lineup; the Broken Wagon still runs its warned pass as a hazard; Rovan still
   withdraws at 35 % and *Road-Cutter's Last Stand* is fought by every hero of the run with
   co-op lineups; Qiao's warning stays as a world event. Every chapter is replaced by a short
   **Remix card** (one line over the stage's key art), and the banner **Non-canonical Remix**
   shows before selection, in the HUD title and in the results. Remix results, grades and
   records stay under the Remix ID (M26); the Stage 5 achievements, emblem, title and Credits
   come only from Story and Canonical Replay runs.
3. **Modern heroes in the Remix (S5-3, S5-5).** They wear the Stage 3 outfit by default, the
   base outfit stays selectable; the Village Gate Staff, Carpenter's Work Axe and Wagon Hook
   Pole draw and act through their Hiking Staff, Wood Axe and Quarry Hookstaff kits (M32a
   `as:`), the Raider Short Saber through its own new sheets and walks in both outfits; on the
   Relay Ride they ride the village horse drawn with their Stage 3 horse sheets.
4. **Story media: 37 pictures as still sequences, nine chapters** (campaign decision 5;
   S5-7, S5-13), each with subtitles, transcript, optional narration and skip:

   | Chapter | Pictures | When |
   | --- | --- | --- |
   | *Records under Lamplight* | O01 start/end, S5-RECORDS | before the briefing (the present-day evidence opening) |
   | *Two Defenders* | S5-BRIEF, T01 start/end | after the briefing, labelled a corroborated reconstruction (§5.1) |
   | *The Weight That Did Not Match* | L01 start/end | after the Ledger Annex comparison |
   | *False Colours* | S5-EVIDENCE | after *False Colours Fall* |
   | *The Empty Post* | Q01, Q02, Q03 start/end | after *Hold the Old Gate* (Qiao's warning, the cutaway, respect at the gate) |
   | *Lifted Clear* | R01 start/end | inside the protected transition's fixed hold (both players see it in step; no tap-to-advance in play) |
   | *The Road-Cutter in Custody* | C01 start/end | after Rovan's custody, before the evidence comparison |
   | *What Judgment Left Behind* | M01–M04, M05–M07 start/end | after the epilogue cards (the Month of Reckoning) |
   | *Both Truths* | P01, P02, P03 start/end | last (the present return; P03 replaces the skipped clip) |

   The branch inserts I01 (*The Ledger Holds*) and I02 (*The Warning Endures*) show at the start
   of *What Judgment Left Behind* only when the run completed that branch (story state, never
   in Wi-Fi play). Her death and his wound are never drawn or described (content test).
5. **F01.** `F01-warning-gate-title-loop-v1.mp4` is the title loop after a Stage 5 clear, with
   its approved sound (made by Guo); with video off its start still and *Before the Bell* play
   instead.
6. **Score.** `tools/audio/build_stage5_score.py` cuts the five approved generations into
   cues at the game's music level, loops tracked at their measured tempo (lesson S2):
   *Records under Lamplight* (the quiet opening of M05: opening chapter and present-day
   frames), *Before the Bell* (M01: act 1), *False Colours at the Gate* (the opening of M02:
   the reveal in act 2), *The Bell Carries* (M02: acts 2 and 3, the ride), *Timber and Duty*
   (M03: act 4, the wagon, the storehouse, Liang's stand), Rovan by phase (04A *Mounted
   Road-Cutter*, 04B *Convoy Weapon Control*, 04C *Last Stand*, 04D *Capture*) and *What
   Judgment Left Behind* (M05: the Month of Reckoning, the results, Museum). The full M04 stays
   a spare source. Stingers cut from these: checkpoint, Warning Raised (with the near bell),
   arena cleared, a rider dismounted, reserve secured, Rovan withdraws, evidence committed,
   branch. Music ducks under narration, dialogue, warnings and announcements (§17.2).
7. **Guide: *Answer the Bell*** (应钟而行, *Dem Ruf der Glocke folgen*): a Guide chapter from
   the briefing, pause in a Stage 5 run and Help. Before the clear: the reconstruction and its
   fixed history, the ledgers and their states, transport, historical weapons and food,
   warnings, "historical circumstances may change active responsibilities" (no spoiler of the
   injury), spoiler-safe branch symbols and eligibility. After the clear: the full context
   (the handoff, the cache, Field Protector Support, the Remix rules).
8. **Two-layer briefing (§18.1).** The present orientation (S5-RECORDS: the contradictions,
   the sources, the open questions, history cannot be rewritten) then the historical
   deployment (heroes with their select renders, difficulty, ledgers, transport, pickups,
   spoiler-safe branches, eligibility, controls, access settings).
9. **Museum.** Pictures (key art, scenes, Rovan's and the cast's portraits), Cinema (the nine
   chapters and F01), Music (the cues), Collection: *The First Warning Bell* and *The Trade
   Ledger* (scorched edition) on any clear; *The Ledger Holds* upgrades the ledger to its
   preserved edition; *The Warning Endures* adds *Qiao Lan's Mallet* and *The Original Warning
   Catch*; with both branches in one run their notes read *Memory Defended*. Mandatory entries:
   Su Yan's records, the concealed weapons, Brann Holt's transcript, the weapon families, the
   world, transport, raiders, heroes and Rovan. All readable document text is controlled UI.
   Dossier `dossier.stage5.road-cutter-routes`: Rovan's routes and the mountain depot as
   facts; the modern sponsor is never named.
10. **Campaign Chronicle** (expanded modes §9.2, spec §19.4): a new section in Museum and
    Archive with Stage 5's two timelines (present and reconstructed), each entry labelled
    **Confirmed**, **Corroborated** or **Unresolved**; it separates Oren's proven guilt from
    the inherited blame of the exile and links Stage 4 to Stage 6 (Stage 6 as a locked entry
    with a spoiler-safe clue). Entries for Stages 1–4 are a follow-up, not in M32.
11. **Store and Records.** Four Coming-soon previews (*Historical Civic-Defender
    Interpretation* and *Village Archive Commemoration Attire* for Sheng and Liang); the
    warning-bell emblem and the achievement icons show their own pictures.
12. **Shell art.** Title key art, Stage 5 menu background, HUD ledger icons (`UI-S5-LEDGERS`),
    item icons, portraits and expressions for dialogue lines, select renders on the briefing.
13. **Academy Free Practice (S5-2).** After the first Stage 5 clear, Free Practice offers
    young Sheng and Liang. The six *Answer the Bell* lessons stay with M35 (S5-14).
14. **Wi-Fi: Stage 5 story and Historical Role Reassignment (§19.2, protocol 4).** Stage 5
    plays over Wi-Fi with the M15 rollback, proxy and returning-player rules. The proxy never
    uses Liang's support actions. If the Sheng player is away during *Road-Cutter's Last
    Stand*, the Liang player's screen offers *Take Sheng's place*; accepted, control passes at
    the proxy's next safe moment, support goes inactive, nothing is added and the event is
    logged. The returning Sheng player gets Sheng back at the next safe moment. More than the
    allowed proxy or reassignment time (candidate: 60 s) makes the run Continued. Canonical
    Replay and Remix over Wi-Fi stay with the Mission Mode Wi-Fi release (M26 scope).
15. **Accessibility (§18.3).** A separate **Bell** volume in Settings (with music, speech,
    combat sounds and announcements); captions for meaningful sounds; ledger changes
    announced to the screen reader; reduced fire, debris, smoke and crowd density without a
    simulation change; still fallback for F01.
16. **Acceptance.** `docs/review/18-stage5-acceptance.md` against the §21 matrix, its negative
    proofs (Qiao cannot be saved or blamed or shown, the injury cannot be prevented or
    removed, evidence cannot be missed, fixed damage cannot penalize, branches cannot gate S
    or Stage 6, Rovan cannot lose to scenery, horses cannot die, no civilian death, no
    duplication, no modern hero in the canonical reconstruction, no generated readable text,
    no access setting that changes the simulation) and the §22 A–E data gates. Zero open
    Critical or High defects.

## Tasks

- [x] Plan (this file).
- [x] Hub: Chronicle authentication by the Story clear, `soloPick`, both packages available,
      Remix rule flag and its four changes, banners, Remix cards, separate records.
- [x] Import stills, F01, shell art, Museum and Store pictures (`tools/art/import_stage5_media.py`).
- [x] Build the score and stingers (`tools/audio/build_stage5_score.py`); music direction,
      ducking, Bell volume.
- [x] Chapters, branch inserts, the transition chapter, title screen, two-layer briefing.
- [x] Guide, Museum, dossier, Campaign Chronicle, Store previews, Records, Academy Free
      Practice access.
- [x] Wi-Fi: Stage 5 story, Historical Role Reassignment (protocol 4).
- [x] Strings EN/ZH-CN/DE: lines with stable ids `s5.line.*` in
      `apps/game/src/text/strings.m32c.ts`; no line names the modern sponsor (test).
- [x] Tests: `packages/platform/test/m32c.test.ts` (authentication, Remix records and rules,
      Museum, Chronicle labels, Store, Free Practice access), `packages/sim/test/m32c-remix.test.ts`
      (no injury, everyone fights the last stand, modern heroes with the Stage 5 weapons,
      determinism), `packages/sim/test/m32c-paths.test.ts` (complete paths, progression with
      the stall detector, every beat on every difficulty: lesson O1, F2),
      `tests/lint/m32c-text.test.ts`, `apps/game/e2e/m32c.spec.ts` (chapters, Remix from the
      Hub, German and Chinese sweeps with no fallback text, gamepad-only menus: F1, F3, F4).
- [x] Acceptance record `docs/review/18-stage5-acceptance.md`.
- [x] Version 0.32.2, release manifest, README, roadmap, lessons, `Guo_tests.md` M32c.

## Built as (M32c, 0.32.2)

- All tasks above are done; acceptance in `docs/review/18-stage5-acceptance.md`, manual steps in `Guo_tests.md` (M32c).
- **Suspend Stage** is solo and local only (not Wi-Fi, not a guest, not inside a locked fight); one record per profile, consumed on Resume, validated by format, rules and hash.
- **Reassignment** is offered both from the Wi-Fi partner notice and the pause menu (*Take Sheng's place*), only to the authority with the partner absent in *Road-Cutter's Last Stand*.
- A Remix gates the M32b story captions as well as chapters and moments (lesson Y2).
- Deferred: speaker expressions are not shown in the subtitles; *Answer the Bell* practice lessons move to M35; Replay and Remix over Wi-Fi; a fire-density setting.
