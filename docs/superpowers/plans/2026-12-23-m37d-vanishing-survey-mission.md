# M37d · *The Vanishing Survey* mission and acceptance (0.37.3)

Roadmap row M37d (Vanishing Survey spec §34.10).

- **Spec:** `docs/superpowers/specs/2026-11-02-fight-for-peace-the-vanishing-survey-specification.md` (1.1: §5, §6,
  §10–§14, §19, §21–§28, §30, §31).
- **Builder review:** `docs/review/28-vanishing-survey-builder-review.md` (checks 13 and 14, the material mapping).
- **Media:** Pictures `main`: the environment layers, the key art, portraits, HUD icons, achievements, the Museum
  renders, the Survey Triangle emblem and the colourway previews (B7, B8, B9).
- **Versions:** rules `m37d`, version 0.37.3. Every golden replay keeps its hash.

## Decisions (builder calls, recorded here)

1. **The stage file.** `packages/data/stages/vanishingsurvey.yaml` (loaded through `STAGES_AFTER_M36`, after the M37
   Lab rooms): the Depot exercise, the five links and the eight encounters (*The False Consignment*, *Shutter
   Transfer*, *Clear the Terraces*, *Archive at the Switchback*, *Freight on the Rise*, *Counterweight Crossing*,
   *The Sorting Hall*, *Seal the Lift*) and Ivo, with the authored case slots, the exits and the holding markers;
   the two branches (*The Warning Bench* after the Yard, *Routes in the Margin* before the Sorting Hall) reconnect
   forward, are time-compensated and never required. The package gets `launch: { stage: vanishingsurvey }` and
   `status: available`.
2. **The run (`stage/vanishingsurvey.ts`).** The M37a record is written live; Pan Yue's handoff at each safe
   transition moves every tagged case to Council Custody; every non-Tablet item reaches Council Custody before the
   boss (*Station Sealed*); the beat exits wait for no case left Carried.
3. **Checkpoints (§21).** Depot Departure, Yard Cleared, Market Cleared, Incline Cleared, Station Sealed, with the full
   snapshot; Ivo restarts Phase 1 from Station Sealed. Suspend Stage covers the mission. Party Changed withdraws the
   partner's tools safely.
4. **Grade and results (§22).** The live grade on the M37a functions, the results with the five categories, the
   Survey Report (each item's condition, advances, Station incident, tag owner), Protective Duty (civilians, the three
   ledgers, Escape Pressure, branches and their points, wrong marks and debits) and the co-op contribution.
5. **Rewards (§23, §34.6).** Eight achievements, first-clear Credits, the Survey Triangle emblem at the first A, the
   *Survey Line Patrol* preview at the first S (five pictures, Coming soon), *Keeper of the Safe Routes* at the first
   Ultimate clear.
6. **Museum, Atlas and Chronicle (§19).** The digital Regional Hazard Atlas on any clear, the calibration layer and
   the folios with their branches, *Regional Hazard Atlas Restoration* with both; the four Museum entries; the
   Chronicle entry.
7. **Guide and Academy (§26, §34.9).** The *Survey Recovery Operations* Guide card and its pause entry;
   `academy.vanishing-survey` (*Survey Recovery Drill*) on the M35 course tags with the five lessons and *Break the
   Broker's Escape* after a clear, on the six synthetic training cases.
8. **Highlights, cheats (§25, §27).** Bookmarks only, as M33b and M34d; the cheat rules of §27 (`STEADYRIDE` and
   `SAFEPASSAGE` show *Not Applicable*).
9. **Media.** The environments of the nine places, the key art on the Hub card, the speaker portraits on the
   subtitles, the gameplay cue switching and the stingers on their events, the ambience beds per link.
10. **Acceptance (§31).** Review 4x: 5 solo heroes, 10 pairs, five difficulties, every class, Wi-Fi co-op, the
    negative proofs of §31, three languages.

## Tests

- `packages/sim/test/m37d.test.ts`: the route from Depot to custody solo and co-op; the advance rule across links;
  restores at every anchor; every class; the bot sweep.
- `tests/media/m37d.test.ts`, `tests/lint/m37-text.test.ts` (extended), `apps/game/e2e/m37d.spec.ts`: the mission
  from the Hub to the results, the Museum, the Guide and the Academy lessons.

## Tasks

- [x] Stage file, run, checkpoints, branches.
- [x] Grade, results, rewards, Museum, Atlas, Chronicle.
- [x] Guide, Academy package, Highlights, cheats.
- [x] Environments, UI, portraits, music switching.
- [x] Acceptance review; README, lessons, `Guo_tests.md` M37d; rules `m37d`, version 0.37.3.

## Builder decisions taken while building

- **Room exits.** A room's exit opens when no case is Carried or loose in it (the Depot: all three exercise candidates
  verified; the market: every group Cleared). A case a carrier took on waits in the next room of the same link
  (`waitsIn`) and counts as settled for the room it left.
- **Handoff and branch writes.** Pan Yue's handoff runs when a beat is left and at the finale; a branch writes its bit
  on leaving when the branch encounter is Cleared and none of its optional cases is left Present.
- **Untimed time.** The Depot exercise and branch rooms are not active time; the Evidence Tray's open time is (deviation).
- **Mastery** follows Stage 6: 70 + 30·min(12, best combo)/12 − 5 per down.
- **Integrity.** Continued, Cheat-Assisted and Party Changed survey runs have no grade (`surveyGrade`), and settlement
  pays and records nothing for them (`economy.ts`, `missions.ts`).
- **Property clusters** are counted bits per beat, kept across continues.
- **The shutter** in *Shutter Transfer* sits on the upper service lane only (lessons AP1).
- **Academy.** The drill lessons read new goals from the room's record (`caseVerify`, `caseTag`, `caseIntact`,
  `groupClear`, `liftStop`); *Break the Broker's Escape* runs in `vs-drill-lift` (a training room with the hero near the
  lift) and opens on the mission's clear (`opens: { cleared: … }`). Neither package pays Credits.
- **Museum.** The restoration exhibit needs both branches in one run (`allBranches` on a mission unlock).
- **Deviations:** the *Warning Bench* Rigger has no harness target; the *two threats* Highlight is never detected; the
  hold-or-toggle option is not applied to survey holds; the Survey Line Patrol is a profile fact without a wardrobe
  preview yet. See `docs/review/43-vanishing-survey-acceptance.md`.
