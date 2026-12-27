# M38d · *The Road Between* Chronicle, unlocks and acceptance (0.38.3)

Roadmap row M38d. Spec §3, §4, §10 to §15; builder review 30 checks 11 and 12. Starts after M38c has merged and Guo
has started M38d.

**Status:** done (0.38.3, rules `m38d`); acceptance `docs/review/44-road-between-acceptance.md`.

## Scope

- **The Chronicle** on the stage engine (`stages/roadbetween.yaml`, rooms in `encounters/roadbetween.yaml`): the three
  links, six encounters and Ren Qiao at the Pass Gate, the branch *The Returned Fees* at the Cache Hut, three
  checkpoints and the snapshot, Party Changed; the record in the run (`RunJourney.rb`, encoded only when present, a
  restore never improves it); the live grade, results, achievements, the Three Paths emblem and the title *Keeper of
  the Open Road*; music and ambience per room; the six environments with their layers.
- **Unlocks.** The clear writes `heroes.kael.unlocked`, `heroes.soren.unlocked`, `heroes.chen-yue.unlocked`; Kael is
  offered in Free Practice, every Remix and Random Ops, never in Curated Missions, Story or Chapter Challenge until
  Stage 7 is cleared; Soren and Chen Yue in Free Practice, Remix and Random Ops. `remix.road-between` opens. The picker
  tests change (lesson AC2).
- **Content.** Kael's two Store outfits as Coming-soon previews, the key art, three Museum entries and the Stage 4 token
  commentary, the Academy lesson *Kael's Chosen Road* and the *Wayfarer Watch* Guide card, Highlights and cheats.
- **Acceptance** with 3 solo heroes and 3 pairs and Wi-Fi co-op; acceptance review in `docs/review/`.

## Tests

`packages/sim/test/m38d.test.ts` and a sweep, a golden replay of the Chronicle, `apps/game/e2e/m38d.spec.ts` (the
Chronicle from the Hub to Ren Qiao's custody), the unlock tests, `Guo_tests.md` section.
