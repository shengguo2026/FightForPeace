# M38b · The three Wayfarer kits in the Combat Lab (0.38.1)

**Status: done (2026-12-27).** Sheets imported with `tools/art/import_roadbetween_heroes.py` (33 refits, lesson AR1), kits tuned, Wayfarer Strike added (coop.yaml), `planned` removed, tests and line-up as below; review 10 has the M38b audit rows. One change to the plan: the browser test checks the move list names both team attacks, and the team attack itself with every partner is tested headless (it needs two live players).

Roadmap row M38b. Spec `docs/superpowers/specs/2026-12-27-fight-for-peace-the-road-between-specification.md` §3, §8,
§9; builder review `docs/review/30-road-between-builder-review.md` checks 3 and 5. Starts after M38a has merged and Guo
has started M38b.

## Scope

- **Art.** All 303 founder sheets (101 each): the 35 core sheets and the six Chronicle swaps per founder from
  `codex_prompts_road_between.md` B2 to B4, and the 46 weapon, rescue and inspect sheets and 13 mount sheets per founder
  from `codex_prompts_road_between_heroes_everywhere.md`, at the idle scale fixed in M38a (lesson AL3), refitted only
  when an upright cell reads beyond 1.0 ± 3 % of the idle. Portraits, select pictures and expressions; Kael's two
  Coming-soon Store previews wait for M38d.
- **Kits.** The placeholder numbers of M38a become Lab-tested data: the 15 normals, guard, exact counter, breaker
  pickup, grab and back throw, withdraw-victory, the three specials and ultimates (*The Chosen Road*, *Clear Road
  Ahead*, *Steady Hands*, no healing), team attacks with every partner, every weapon with its walk, hook rescue, rescue,
  inspect, work, restrain, cargo, horse and motorbike. Recipes, showcases and the move list in three languages.
- **Offer.** `planned` is removed from the three hero files: the Lab offers them; every other picker still asks the
  M38a offer rule (the Chronicle is still `planned`, so only the Lab plays them).
- **Checks.** The Combat Constitution audit (review 10) on the three kits; a test that fails while any founder is
  still `planned` (lesson AP4); the art coverage tests over every offered hero now include them.

## Tests

`packages/sim/test/m38b.test.ts` (every action reachable, no Health restored, team attacks with every partner, armed
and mounted kits), `tests/media/m38b.test.ts` (every key the pickers can ask for exists), `apps/game/e2e/m38b.spec.ts`
(each founder in the Lab: the move list, a weapon, both mounts, the ultimate, a team attack). Line-up
`docs/art/m38b-lineup.png` and a `Guo_tests.md` section.
