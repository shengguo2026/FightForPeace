# M38c · The racket, Ren Qiao and the caravan in the Combat Lab (0.38.2)

**Status: done (2026-12-27).** Built as scoped: roles, Ren Qiao, the caravan and the twelve Lab rooms, with `packages/sim/test/m38c.test.ts` (35 tests), `tests/media/m38c.test.ts`, `apps/game/e2e/m38c.spec.ts`, line-up `docs/art/m38c-lineup.png` and the Guo_tests section. Three choices made while building: a Lab room that starts Ren Qiao in phase 2 counts her disarm as warned (nothing could break the guard there); the crate ladder's delivery needs a room with more than one truck stop (a one-stop room never delivers); only one whistle call runs at a time, so co-op cannot stack reinforcements. Chen Yue's check uses her playable sheets, and stays away when a player plays her (custody `medicHero`). Lessons AT1 to AT3.

Roadmap row M38c. Spec §5 to §7; builder review 30 checks 6 to 9. Starts after M38b has merged and Guo has started
M38c.

## Scope

- **The racket.** Pass Tout, Staff Guide (drops the Hiking Staff), Crate Lifter (the M34 case snatcher: snatches a crate,
  runs, sets it down safely when interrupted) and Whistle Spotter (a warned whistle call that brings reinforcements),
  their surrender and group custody (M33). Each writes the M38a record (`applyRb`) through its listed source.
- **Ren Qiao.** *Toll of the Staff* with the warned disarm (Brandt's counter; the staff lands at a safe distance and is
  never offered to a hero), *No Guide Left* bare-handed, her restraint, Chen's check and the Council handoff. The record
  notes whether the disarm came at the warned break.
- **The caravan.** The cooperative truck on the M34 clinic-truck rules (Driving, Waiting, Regrouping, Parked) with its
  M38a condition ladder and the truck states sheet; the five seed crates as M34 objective items carried with `CARGO`
  (the sage crate drawn over the case); the four traveller groups walking with the truck; rock clearing and truck
  repair as work channels; the four provisions (walk-over).
- **Lab rooms** in `encounters/lab-m38.yaml`, loaded after `vanishingsurvey.yaml` (every earlier arena keeps its
  index): each role, Ren Qiao's two phases, a snatched crate recovered, the truck repaired and escorted, custody solo and
  co-op.
- **Art.** Ren Qiao's 12 sheets, the roles' 17, the people's 10, the truck's states, the camp, pass, breakable, food and
  branch props, the effects, at the M38a scale.

## Tests

`packages/sim/test/m38c.test.ts` (every role's record writes, the disarm, custody, the truck states, a crate's full
ladder in the arena), `apps/game/e2e/m38c.spec.ts`, line-up `docs/art/m38c-lineup.png`, `Guo_tests.md` section.
