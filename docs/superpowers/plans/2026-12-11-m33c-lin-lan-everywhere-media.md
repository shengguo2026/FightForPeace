# M33c · Lin Lan everywhere, the title loop, music and acceptance (0.33.2)

Roadmap row M33c (Reedwater spec §34.7: M33 is built as M33a systems, M33b mission and M33c Lin
everywhere, title loop and music). Spec:
`docs/superpowers/specs/2026-11-02-fight-for-peace-no-escape-at-reedwater-specification.md` (§6.2, §22, §23,
§27, §30, §33.2, §34.1, §34.6), expanded game modes spec §5 and §9. Builder review:
`docs/review/19-reedwater-builder-review.md` (its M33c conditions are closed in
`docs/review/20-reedwater-acceptance.md`). Media from the Pictures repository (`APPROVED_VARIANTS.md`, *No
Escape at Reedwater*: Batch B11 "Use" files, the RW-F01 clip and the music table; Lin's Fire Bucket sheets from
`codex_prompts_stage5_historical_weapons.md`, Batch H3). Rules version `m33c` only if a simulation change is
needed (Lin's mounted kits are new data, appended); version 0.33.2.

M33c finishes Reedwater: Lin plays every mode her unlock opens, with her own sheet for every weapon and mount
she can reach (Guo's decision on RW-2, lessons U1 and Z1); the case page and briefing loop RW-F01; the mission
plays *River Without Tolls*; and the whole case is accepted against §30 and §33.2.

## Decisions (builder calls, recorded here)

1. **Lin's other weapons.** `tools/art/import_reedwater_lin.py` imports Batch B11 (#236–#283, 48 sheets) and
   `HERO-LIN-BUCKET` with its walk: Canal Workstaff (core A, core B and affinity, walk), Hiking Staff,
   Iron Gate Handwheel, Telescoping Service Lance, Revolver, heavy captured equipment, Wood Axe, Quarry Hammer,
   Rescue Hook Pole, Wooden Cudgel, Short Utility Hook, Tire Iron, Raider Short Saber, Village Gate Staff,
   Carpenter's Work Axe, Wagon Hook Pole and the Fire Bucket, each with its armed walk, plus the
   Hook-Opportunity rescue actions and the rope-restraint rescue sheet. Lin uses each weapon's shared core
   actions and its generic affinity actions with her own sheets, phase lengths fitted to her cells; the Stage 5
   weapons use their own actions (no `as:` borrowing for her, she has the sheets). Her Mooring Hook and
   Restraint Baton sheets also serve the Quarry Hookstaff and Folding Road Baton.
2. **Lin's mounts.** Two mounted kits in `mounted.yaml` (appended): the village horse (seven sheets, #265–#271)
   and the civil-protection motorbike (six sheets, #272–#277), each with the six mounted slots (direction, `T`,
   `Z`, `G`, `U`, `H`): *Ripple Pass and Reed Kick*, *Ford Hop and Reed Lean*, *Wake Pass* (`U`), *Open Passage
   Ride* (`H`), with low Stability, safe disengage and rescue. Held weapons are stowed and restored exactly
   (M17).
3. **Phase A scale check for the new keys (lesson W2).** Only the new `hero.lin-lan.` weapon, walk, rescue and
   mounted keys: measured against `HERO-LIN-IDLE` (walks 470–486 px at review), every sheet in a strip, the
   cells moved at review (#243 cell 3 at 0.98, #282 cell 3 at 0.89) checked hardest. One Lab screenshot of Lin
   beside Mountain with each weapon, on the horse and on the motorbike.
4. **The unlock opens the modes (§6.2, review 19 check 2).** With `heroes.lin-lan.unlocked` and the package
   installed, `heroOffered` offers Lin in Academy Free Practice, every Curated Mission (*Storm over Qinglan*,
   Reedwater), every completed Mission Remix (the Stage 5 Remix's `heroes: { any: [...] }` gains her), and the
   Random Operations pool (data only; its generator is M41). Story Mode and Chapter Challenge never offer her.
   Without the fact she stays a Reedwater guest. With the fact but no package (*UnlockedAssetsNotInstalled*),
   the state is computed and tested; no UI (the portable build always has the package, §34.7).
5. **Coverage check before opening a mode (lesson Z1).** A test walks every weapon id in
   `packages/data/weapons/` and every hero mount and asserts Lin draws her own sheet and walk for each (no
   weapon picture over her idle), so no later weapon or mode can ship without her sheet unnoticed.
6. **RW-F01 (RW-6).** The approved 7.9 s seamless loop with its water sound plays behind the Reedwater case page
   in the Mission Hub and behind the briefing menu (reduced motion: the RW-F01 start still). The title screen
   keeps the latest story stage's loop.
7. **Music (§34.6).** `tools/audio/build_reedwater_score.py` maps the nine approved files:

   | Moment | File |
   |---|---|
   | Hub case page, briefing, *The Toll at Dawn*, quiet transitions | M01 *Reedwater Before the Bell* |
   | Links 1 and 2 (market, warehouse) | M02 part 1 *Close the Crossing* |
   | Links 3 and 4 (crane yard, loading platform) | M02 part 2 *Lines Under Tension*, crossfaded on the beat change |
   | *Mounted Toll Run* | M03 part A |
   | *Deck Counter-Control* | M03 part B |
   | *The Last Tollgate* | M03 part C |
   | Custody of Cassian | M03 part D, trimmed to 30 s with a fade (§23 asks 20–40 s) |
   | *Passage Restored*, results, Museum | M04 *Passage Restored* (59 s, looped for results) |
   | Museum track | M03 one-piece *The Tollmaster's Last Run*, and all of the above |

   Stingers are cut from these files at their beats (lesson S2: give the tracker each cue's tempo) for the
   Ledger asset outcomes, a zone cleared, a custody completed and the gate interrupted, each with a caption.
   Music ducks under warnings; no musical transient imitates a relay, winch, bike, civilian, custody or gate
   cue (§23).
8. **Wi-Fi (§27).** Lin in local-Wi-Fi co-op in Reedwater and in one mode her unlock opens; host migration only
   at the shared safe points.
9. **Acceptance (§30, §33.2).** `docs/review/20-reedwater-acceptance.md`: five solo heroes and the ten unique
   pairs, five difficulties, Standard, Open, Assisted and Cheat-Assisted, solo, same-device and Wi-Fi co-op,
   the 64-set matrix, every §30.2 functional line and every §30.3 negative proof with the test or run that shows
   it, EN/ZH-CN/DE screens; open findings listed by severity (no Critical or High may remain).
10. **Store.** No Lin outfit family and no Store entry (RW-18).

## Tests

- `packages/platform/test/m33c.test.ts`: every weapon id and mount draws Lin's own sheet and walk (decision 5);
  every new key exists; the score map and every stinger id; RW-F01 on the case page and briefing, the still
  under reduced motion.
- `packages/sim/test/m33c.test.ts`: Lin's mounted kits (slots, stow and restore, safe dismount); `heroOffered`
  for all four §6.2 states in every mode; a Remix and a *Storm over Qinglan* run with Lin, deterministic.
- `apps/game/e2e/m33c.spec.ts`: after a recorded clear Lin appears in Free Practice and the Curated and Remix
  pickers, never in Story Mode; the case page plays its loop.
- Strings: `apps/game/src/text/strings.m33c.ts` (EN, ZH-CN, DE): unlock notices, mounted move names, stinger
  captions, Museum track names.
- Every golden replay keeps its hash.

## Tasks

- [x] Import B11 and the bucket sheets; armed kits; mounted kits; Phase A scale check for the new keys.
- [x] Unlock opens Free Practice, Curated Missions, Remixes and the Operations pool; the coverage test.
- [x] RW-F01 on the case page and briefing.
- [x] Score build, stingers and captions.
- [x] Wi-Fi co-op with Lin.
- [x] Acceptance review 20 against §30 and §33.2.
- [x] Strings EN/ZH-CN/DE.
- [x] Tests, version 0.33.2, README, lessons, `Guo_tests.md` M33c (acceptance review filed as 21).
