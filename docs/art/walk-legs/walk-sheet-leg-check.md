# Walk, run and flee sheets: the BS02 leg problem across the game

Checked 2026-12-24 on `main` (0.37.1) plus the new sheets of PR 134 (branch `claude/project-thread-er22xa`, read only).
Picture: `examples-bad-vs-good.png` in this folder (rows: elder Liang, Toll Enforcer walk, Fire S3 revolver walk, Striker walk, Striker flee).

**Status:** parked by Guo on 2026-12-24 as a later optimization (roadmap, "Later optimizations"). PR 134 has since been merged, so the four no-shield sheets (BS02, BS04, BS06, BS08) are on `main` with the fault. Prompts: `flow_redo_walk_legs.md` in this folder.

## What was checked

- All 492 walk, run, flee, gallop, dash and custody-walk sheets in the asset manifest, plus 27 new ones from PR 134.
- Each sheet was laid out with cell 1 next to cell 4, 2 next to 5 and 3 next to 6, legs enlarged. In a correct cycle the other leg leads in the second half: the near (lighter, viewer-side) leg, the knee pad, the seam stripe or the swinging arm swap sides. In the faulty sheets the second half is a redraw of the first.
- Every enemy, NPC and Fire Guardian page was looked at sheet by sheet. For Liang Zhen, Lin Lan, Mountain, River, Wind and Young Sheng Guo I looked at one or two pages each plus all plain walks and runs; their armed walks come from the same prompt rounds and show the same pattern.
- Which cells the game plays: every own WALK, RUN or FLEE sheet loops all six cells (`loop(...)` in `packages/platform/src/assets/sprites.ts`). Stage 1 and 2 enemies without an own walk loop cells 3 to 6 of their IDLE-WALK sheet. The IDLE-WALK fallbacks of the Stage 3 roles are not played, because those roles have their own WALK.

## Result in one paragraph

The BS02 fault is the normal case, not an exception. In roughly 85 to 90 % of the sheets cells 4 to 6 repeat cells 1 to 3, so the same leg leads in every step. That includes sheets approved as fixes in November (`HERO-FIR-S3-RUN_v2_fit`, `HERO-WND-RUN_v2`, `HERO-WND-S3-RUN_v3_fit`) and the templates BS02 to BS08 were made from (`ENM-GUARD-WALK`, `ENM-GUARD-FLEE`, `ENM-TOLLENF-WALK`, `ENM-TOLLENF-FLEE`). How much a player notices depends on whether the two legs look different. When both legs look the same (plain dark trousers), a repeated half plays almost like a real walk. It shows when one leg carries a marker (a knee pad, a seam stripe, a brace, a lighter near leg) or when the arms are locked on a weapon or shield, as with BS02.

## Group A: clearly visible in the game (redo recommended)

| Sheet | What shows | Game file |
|---|---|---|
| Elder Liang walk (Academy) | His braced leg leads in cells 3 and 4, then is suddenly behind in cell 5: the other leg never swings through. He jumps once per cycle. | `npcs/NPC-AC-LIANG-WALK.png` |
| Wagon Guard walk, flee | Halves repeat; pole and shield lock both arms, so only the legs move and they never swap. | `enemies/guard/ENM-GUARD-WALK.png`, `ENM-GUARD-FLEE.png` |
| Wagon Guard without shield (BS02, BS04, PR 134) | Same, inherited from the templates above. | `guard-noshield-walk`, `guard-noshield-flee` |
| Toll Enforcer walk, flee | Halves repeat; baton and board shield lock the arms. | `enemies/tollenforcer/ENM-TOLLENF-WALK.png`, `ENM-TOLLENF-FLEE.png` |
| Toll Enforcer without shield (BS06, BS08, PR 134) | Same, inherited. | `tollenforcer-noshield-walk`, `tollenforcer-noshield-flee` |
| Fire Guardian armed walks, both outfits (about 33 sheets) | The grey seam stripe sits on the same leg in cells 1 and 4. Only the plain `HERO-FIR-WALK_v2` and `HERO-FIR-RUN_v2` are right. | all `heroes/fire/HERO-FIR-*-WALK*.png` |
| Fire S3 run, Wind run, Wind S3 run | Stripe on the same leg in every step (verified at full size for Fire S3). | `HERO-FIR-S3-RUN_v2_fit`, `HERO-WND-RUN_v2`, `HERO-WND-S3-RUN_v3_fit` |
| Kael walk, Kael Resolve walk | Knee pad on the leading leg in cells 1 and 4. | `enemies/kael/ENM-KAEL-WALK.png`, `ENM-KAEL-RESOLVE-WALK.png` |
| Luo Jian walk, unarmed walk, custody walk | Lighter near leg in the same place in both halves. | `enemies/luojian/ENM-LUO-WALK.png`, `ENM-LUO-WALK-UNARMED_v2.png`, `ENM-LUO-CUSTODY-WALK.png` |
| Glass Runner run, flee | Knee pad on the same leg. | `ENM-GLASSRUNNER-RUN_v2.png`, `ENM-GLASSRUNNER-FLEE.png` |
| Reaver walk, flee | Knee pad on the same leg. | `ENM-REAVER-WALK.png`, `ENM-REAVER-FLEE.png` |
| Bike Captain walk, run, custody walk | Knee pads in the same place. | `ENM-BIKECPT-WALK/RUN/CUSTODY-WALK.png` |
| Marek unbound walk | Burn patch on the same leg. | `ENM-MAREK-UNBOUND-WALK.png` |
| Claim Hand walk, Saboteur flee, Recovery Specialist flee, Signalman walk, Soren walk | Knee pad or two-tone legs unchanged. | `ENM-CLAIMHAND-WALK`, `ENM-SABOTEUR-FLEE`, `ENM-RECSPEC-FLEE`, `ENM-SIGNALMAN-WALK`, `ENM-SOREN-WALK` |
| Bai Jing (Medicine Road NPC) | Knee pad on the same leg. | `npcs/NPC-MR-BAIJING-WALK.png` |

## Group B: halves repeat, but both legs look alike (low priority)

The remaining enemy, NPC and hero walk, run and flee sheets, for example the Lin Lan, Mountain, River and Young Sheng Guo armed walks, the Reedwater and Stage 6 crews, most NPC walks and all horse gallops (the horse's legs repeat the same way). In motion these read as a slightly stiff walk rather than a limp. I would only redo them when a sheet is redone for another reason.

## Sheets that are right (use as pose templates)

- **Walk:** `enemies/striker/ENM-STRIKER-WALK.png` is a full, clean cycle: near leg back, passing, front, then the other leg, with the arms swinging against the legs. Also right: `ENM-BRANDT-WALK` and `-WALK-BATON` (shield arm locked, a good template for Group A shield carriers), `ENM-BLOCKER-WALK`, `ENM-HIJACK-WALK`, `HERO-FIR-WALK_v2`, Liang Zhen's axe, cargo, hammer, handwheel and heavy walks.
- **Run and flee:** `enemies/striker/ENM-STRIKER-FLEE.png` (arms and legs alternate), `ENM-HIJACK-FLEE`.
- **PR 134 (M37) is mostly better:** the market NPCs, Pan, Case Rigger and Equipment Guard walks alternate. Exceptions are the four no-shield sheets and the Hook Runner, Forger flee and Salvage Brawler, which repeat.

## What can be fixed without new art

Practically nothing. Playing the cells in another order cannot create the missing step: the faulty sheets simply contain no pose where the other leg leads. The elder's sheet has five usable poses but no passing pose for his second leg, so reordering only moves his jump. Recolouring legs in cells 4 to 6 would give the wrong overlap and I don't recommend it. So every Group A sheet needs a new picture; the game code does not need to change, because the new sheets keep the same 3 x 2 layout.

## Suggested order

1. Before PR 134 is redone: BS02, BS04, BS06 and BS08 need a pose template with correct legs, not the current guard and toll enforcer sheets (prompts in `flow_redo_walk_legs.md`, section 1).
2. Elder Liang (Academy, seen by every new player).
3. Wagon Guard and Toll Enforcer walk and flee.
4. Fire Guardian armed walks and the three hero runs.
5. The other Group A enemies.
