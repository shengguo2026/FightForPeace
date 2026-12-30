# M40f · Stage 8 *Fight for Peace*: the stage, the ending, credits and Campaign Completed (0.40.5)

Roadmap row M40f. Spec §3, §15–§26, §27; builder review 34 checks 2, 11, 12, 13, 16. Starts after M40e has merged and
Guo has started M40f.

## Scope

- **The stage.** Seven links, eleven encounters and Rhea from `encounters/stage8.yaml`; the seven checkpoints and the
  snapshot; Suspend, Continue and Party Changed; the record in the run (encoded only when present, lesson P2); the four
  review transitions with their commits before playback, skip, pause, recap and quit-resume; the stage `available`.
- **Results and score.** The combat share and active time measured on the route; `peaceGrade`; the eight achievements;
  first-clear, first-A, first-S and first-Ultimate rewards; the Wardrobe previews (Batch B11).
- **The ending.** *The Last Order Ends* and *Peace Is Built* from the stage with the run's inserts; Kael's choice written
  once per playback through `recordStoryChoice`; Campaign Completed committed with the Final Accountability Review in
  one profile write; its screen with `KEYART-S8-FINALE`.
- **Credits.** *Those Who Built Peace* from a credits file and `APPROVED_VARIANTS.md`, with the eight-family medley
  edited from approved cues (M07 to M06) and `story.stage8.credits`.
- **Everything around it.** Environments (Batch B9), key art, Museum and Chronicle, the Guide card, `academy.stage8`,
  cheats, unlocks; the Stage 8 Chapter Challenge shown as coming later.
- **Acceptance** against spec §25 and §26: 5 solo heroes, 10 pairs, Wi-Fi co-op; acceptance record 46.

## Tests

`packages/sim/test/m40f.test.ts`, the stage bot on every difficulty, `apps/game/e2e/m40f.spec.ts`, browser sweeps in
three languages, `Guo_tests.md` section.

## Results

Built as scoped. Stage 8 launches after Stage 7 (rules `m40f`, 0.40.5); the Peace bot clears it for five heroes and ten
pairs on every difficulty; the ending, Kael's choice, Campaign Completed and the credits with the eight-family medley
play from the stage; the browser test runs from stage select to the Intervention Report and was repeated in Chinese and
German. Acceptance record `docs/review/46-stage8-acceptance.md`; manual steps in `Guo_tests.md` (M40f).
