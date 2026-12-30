"""Draw scales measured by head size (2026-11-18), applied by every importer last.

The importers derive a sheet's scale from the figure's standing height, which misses sheets
whose pose changes the height (crouched guards, leaning walks, raised arms). Guo saw the
heroes grow or shrink during fights (2026-11-18, lessons_learned.md B5). These sheets were
measured with tools/art/fit_head_scale.py (the head against idle cell 0) and checked by
eye in side-by-side strips beside idle; the value is the draw scale
that puts the head at the idle size. They are absolute values, so re-running an importer
never compounds them.

Not listed on purpose: walk and run sheets drawn in profile (the head reads small against
the three-quarter idle head, but the standing height matches), and sheets whose cells
differ from each other (one scale cannot fix them; they need a redraw, as Wind's and Fire's
lance-a got on 2026-11-19 and Mountain's and River's on 2026-11-22).
"""

from __future__ import annotations

SIZE_FIX: dict[str, float] = {
    # M40a Phase A (Stage 8 anchors, docs/art/m40a-lineup.png): Rhea and the seven Compact Force
    # roles fit 296 px from cell 0, Damon and Han 287 px (0.97); no fix needed. Head widths agree
    # pose by pose within 6 % (lesson AX5) except two read on purpose: Han's cell 1 (his hand at
    # his glasses widens the head row) and the Command Striker's cell 3 (head turned). The Shield
    # Controller's helmet is in his 296 px, so his shoulders stand level with the others (unlike
    # the Stage 7 Shield Escort, M39e); Han's seated cell 4 stands 244 px (0.82 of his standing
    # height, a chair pose with the knees forward).
    # M39e playtest (Guo, 2026-12-28: "the guard with the shield seems too small compared to
    # River. All his poses seem too small"): the Shield Escort was fitted to 296 px like the slim
    # crew, but he is the heavy one, hunched behind a panel taller than his shoulder, so he read
    # about 12 % shorter than River beside him. Drawn at 1.13 x his fit (326 px, a head above the
    # Suppressors, about Silas's height) on every sheet, so he keeps one size across poses.
    "enemy.escort.sheet.attack": 1.1,
    "enemy.escort.sheet.flee": 1.1,
    "enemy.escort.sheet.guard": 1.1,
    "enemy.escort.sheet.hit": 1.1,
    "enemy.escort.sheet.idle": 1.1,
    "enemy.escort.sheet.screen": 1.1,
    "enemy.escort.sheet.walk": 1.1,
    # M37d (Guo, 2026-12-24: "once River's hit lands she becomes bigger"): her third chain hit,
    # Open Channel Kick, reached only after a hit lands, was drawn at scale 1.0 while her other
    # attack sheets sit near 0.85: head 1.10 x idle, standing height 1.15 x. A sweep of every
    # founder with fit_head_scale.py (HEAD_MIN_SCORE=0.78 to catch the lower-confidence attack
    # poses) and an eye check of the head crops found one more: Fire's Hammer Cross (1.10).
    # Mountain's Pry Bar sheet reads 1.14 by head but its upright cells stand at his idle height
    # (M37a, tests/media/m37b.test.ts), so it keeps its scale. Lesson AP7.
    "hero.river.pose.standing.open-channel-kick": 0.909,
    "hero.river.s3.pose.standing.open-channel-kick": 0.9,
    "hero.fire.pose.standing.hammer-cross": 0.909,
    "hero.fire.s3.pose.standing.hammer-cross": 0.907,
    # M36d Brandt (Phase A scale check, 2026-12-23): no fix. Every B3 sheet is imported at his
    # idle's scale (lesson AL3); the importer measures them at 0.990-1.010 x the idle's height.
    # The fallen shield is lifted from SHIELD-BREAK cell 2 at the same scale. Line-up:
    # docs/art/m36d-lineup.png.
    # M39a Stage 7 (Phase A scale check, 2026-12-27): no fix. Silas Kern's idle stands 300 px in
    # cell 0 and is fitted to 1.06 x Mountain's idle (314 px); the six crew roles stand 301-304 px
    # and are fitted to 296 px (the Shield Escort measured by his figure, the panel below his
    # head). The courier's ride and the Mountain Guardian's cargo-bike ride (the anchor of the 56
    # cargo-bike sheets) are 421 and 422 px long at 75 %, drawn like the Stage 6 bike rider: both
    # riders sit at his height in the line-up. Wenshou is fitted to one adult height long (296 px):
    # it then stands 0.61 adults tall, its lamp top just above the hip line (spec §25.3 waist
    # high). Line-up: docs/art/m39a-lineup.png.
    # M38a The Road Between (Phase A scale check, 2026-12-27): no fix. The founders' playable
    # idles stand 300, 300 and 283 px in cell 0 and are fitted to their Stage 4 enemy idles' drawn
    # heights (Kael 315, Soren 312, Chen Yue 296 px: the same people side by side in the line-up).
    # Ren Qiao stands 302 px and is fitted to 1.06 x Mountain's idle (314 px); the four roles
    # stand 300-302 px and are fitted to 296 px (the Crate Lifter from cell 3, his only upright
    # pose). The truck is fitted to 2.4 adult heights long (710 px at its widest frame, the pennant
    # out; 698 px in frame 0): its cab roof then stands at 1.3 adults and its wheels at half an
    # adult, the proportions of a real light cab-over truck (about 2.2 m to the roof beside a
    # 1.7 m adult). The plan's "roof just above an adult's head" would need 2.0 adults long;
    # Guo judges it in the line-up (Guo_tests.md M38a). Line-up: docs/art/m38a-lineup.png.
    # M37a The Vanishing Survey (Phase A scale check, 2026-12-23): no fix. Ivo's idle and the six
    # ring roles stand 299-302 px in cell 0 and are fitted to 296 px (Ivo 1.0 x, slim and medium
    # height as asked). Mountain's Tripod (v2), Pry Bar and inspection sheets keep his idle's
    # scale: the upright cells read 1.007-1.010 x idle (inside +/- 3 %); Tripod cell 2 (0.92) and
    # Pry Bar cell 5 (0.94) are knee-bent lunges and read lower on purpose. The cable car is fitted
    # by its body's width (the cable runs the whole cell) to 1.4 adult heights, 415 px; the body
    # stands 184 px, so the railing top meets Mountain at the waist and he shows from the waist up
    # when standing in it (VS-20). Line-up: docs/art/m37a-lineup.png.
    # M36a Stage 6 (Phase A scale check, 2026-12-22): no fix. Brandt's idle (made in Google Flow,
    # measured again, AD1) is fitted from cell 0 (300 px) to 1.04 x Mountain's idle: 308 px drawn;
    # the six roles and the courier stand 299-301 px in cell 0 and are fitted to 296 px (the
    # Retrieval Shield's shield is held below the head, so the fit is the figure's own height).
    # Mountain's AUTO cell 0 is the pickup crouch (239 px); fit_head_scale.py reads his head at
    # 0.90-1.10 x idle across the six cells (median about 1.01, inside +/- 3 %), so the sheet keeps
    # his idle's scale. The district cart, fitted to 1.6 adult heights long (474 px), stands 339 px
    # with its roof and its seat at the hip line. Tieniu, fitted to one adult height long
    # (296 px), stands 168 px at the top of its stacked cover panels (hull about 120 px): between
    # knee and hip rather than knee-high, because the approved v2 drive sheet is 1.76:1 long to
    # tall; Guo judges it in the line-up (Guo_tests.md M36a) before M36c imports its other
    # sheets. Line-up: docs/art/m36a-lineup.png.
    # M35a Academy (Phase A scale check, 2026-12-22): no fix. The Sparring Partner is fitted from
    # idle cell 0 to 296 px (scale 0.987; react, exit and flee stand 296-298 px, the attack's raised
    # stick reaches 340 px with the head at the idle height) and fit_head_scale.py finds every
    # sheet within tolerance. Master Liang's teaching sheet stands 287 px (0.97 x) and his walk
    # 287 px at the same scale (1.000 x); the Pressed Recruit keeps his own 301 px. Line-up:
    # docs/art/m35a-lineup.png.
    # M34a Medicine Road (Phase A scale check, 2026-12-20): the A3 ride sheets drew rider and
    # bike about 12 % smaller than the hero bike sheet (`hero.mountain.s3.sheet.mount-ride`,
    # 361-374 px tall drawn); Luo Jian's is set to 1.05 x and the Bike Harrier's to 1.0 x that
    # height, which also brings both bikes to the hero bike's length (439 and 409 px against
    # 448). Checked by eye in the line-up. The standing anchors needed no fix (fit from cell 0,
    # the Cargo Snatcher from her standing cell 1); Mountain's carry stands 300 px against his
    # idle's 298 px (+0.7 %) and fit_head_scale.py does not report it.
    "enemy.luojian.sheet.mount-ride": 1.2,
    "enemy.harrier.sheet.mount-ride": 1.136,
    # M34c (Phase A scale check of B3 and B4, 2026-12-21): the mounted attack sheets at the length
    # of the ride sheets' bikes (Luo 336 px against 366, the Harrier 360 against 360; drawn 439 and
    # 409 px). fit_head_scale.py: the Harrier's flee read 1.16 (part of it the profile helmet: set
    # half way) and her hit 1.06. Reported but not listed, their standing height matches and only
    # the profile head reads off: the walks of the Roadblock Builder (1.07), the Tow-Chain
    # Enforcer (1.10) and the Cargo Snatcher (0.90).
    "enemy.luojian.sheet.mount-attack": 1.29,
    # Guo 2026-12-21: Luo Jian grew when he was hit. His HIT sheet is drawn 15 % larger than his
    # idle (head and boots); fit_head_scale.py finds no sure head on it, so it stayed silent.
    # Guo 2026-12-22 (M34d): still larger than his CUSTODY sheet when he sits down and is then
    # restrained. Measured by eye, hair to chin, at 4x: the HIT heads 220-225 px against 185-200
    # on CUSTODY, CUSTODY-WALK and FISTS-A, so 0.9 x 0.88.
    "enemy.luojian.sheet.hit": 0.79,
    # Guo 2026-12-21: the Cargo Snatcher grew when she crouched for a case. Measured by the head
    # against a standing cell: her SNATCH 1.18, CARRY-RUN 1.13, and every FLEE sheet 1.13 to 1.20
    # (the importer had fitted the leaning runners to standing height); the Builder's HIT 1.14.
    "enemy.casesnatch.sheet.snatch": 0.872,
    "enemy.casesnatch.sheet.carry-run": 0.902,
    "enemy.casesnatch.sheet.flee": 0.882,
    "enemy.roadbuilder.sheet.flee": 0.834,
    "enemy.roadbuilder.sheet.hit": 0.921,
    "enemy.harrier.sheet.flee": 0.855,
    "enemy.ridgelook.sheet.flee": 0.849,
    "enemy.towchain.sheet.flee": 0.861,
    "enemy.gangdisp.sheet.flee": 0.849,
    "enemy.harrier.sheet.mount-attack": 1.136,
    "enemy.harrier.sheet.hit": 0.95,
    # M33a Reedwater (fit_head_scale.py, 2026-12-13): Lin Lan's sheets whose head read 6 % or
    # more above her idle (her riverbank hold 15 %), and the Bike Captain's attack. Not listed:
    # her run and Cassian's walk (profile heads read small or large; standing height matches).
    "hero.lin-lan.pose.ground.riverbank-hold": 0.7,  # 0.697 measured; 0.7 is the floor
    "hero.lin-lan.pose.aerial.kingfisher-drop": 0.757,
    "hero.lin-lan.pose.special.whirlpool-guard": 0.757,
    "hero.lin-lan.pose.standing.turning-tide": 0.757,
    "hero.lin-lan.sheet.baton": 0.757,
    "hero.lin-lan.sheet.knockdown": 0.757,
    "hero.lin-lan.sheet.team-attack": 0.757,
    "enemy.bikecpt.sheet.attack": 0.762,
    # M33c (fit_head_scale.py, 2026-12-13, Phase A scale check of Batch B11): Lin Lan's weapon
    # sheets whose head read 6 % or more above her idle (wood axe 12 %, work axe 12 %, tire iron
    # 14 %, revolver and saber 6 %), checked by eye in a strip beside idle. Her armed walks stand
    # 277-297 px against her plain walk's 287 px and are not listed (profile heads, lesson B5).
    "hero.lin-lan.sheet.axe": 0.716,
    "hero.lin-lan.sheet.waxe": 0.716,
    "hero.lin-lan.sheet.tireiron": 0.704,
    "hero.lin-lan.sheet.revolver": 0.757,
    "hero.lin-lan.sheet.saber": 0.757,
    # Liang Zhen's Free Practice kit (historical #038 to #074, 2026-12-09), drawn close to his
    # idle size. Attack sheets: head against idle cell 0 where it was more than 6 % off. Walks:
    # standing height against his plain walk at its listed 0.909 (fit_head_scale reads the profile
    # heads of walks about 5 to 10 % off either way, so it was not used for them). Checked by eye
    # in a strip beside idle and the plain walk.
    "hero.liang-zhen.sheet.heavy": 0.889,
    "hero.liang-zhen.sheet.revolver": 0.956,
    "hero.liang-zhen.sheet.utilhook": 0.956,
    "hero.liang-zhen.sheet.hook-rescue": 0.956,
    "hero.liang-zhen.sheet.axe-walk": 0.964,
    "hero.liang-zhen.sheet.hammer-walk": 0.923,
    "hero.liang-zhen.sheet.handwheel-walk": 0.92,
    "hero.liang-zhen.sheet.heavy-walk": 0.912,
    "hero.liang-zhen.sheet.hike-walk": 0.946,
    "hero.liang-zhen.sheet.hookpole-walk": 0.946,
    "hero.liang-zhen.sheet.hookstaff-walk": 0.989,
    "hero.liang-zhen.sheet.lance-walk": 0.995,
    "hero.liang-zhen.sheet.staff-walk": 0.982,
    "hero.liang-zhen.sheet.cudgel-walk": 0.923,
    "hero.liang-zhen.sheet.baton-walk": 0.952,
    "hero.liang-zhen.sheet.revolver-walk": 0.912,
    "hero.liang-zhen.sheet.utilhook-walk": 0.912,
    "hero.liang-zhen.sheet.tireiron-walk": 0.912,
    # M32c follow-up (2026-12-08): young Sheng Guo's Free Practice kit (historical #001 to #031),
    # drawn about 10 to 20 % larger than his idle. Attack sheets: head against idle cell 0
    # (fit_head_scale.py), unmeasured ones at the batch median 0.87; one-handed walks: standing
    # height against his plain walk; two-handed walks: head. Checked by eye in a strip beside idle.
    "hero.young-sheng-guo.sheet.staff-a": 0.87,
    "hero.young-sheng-guo.sheet.staff-b": 0.87,
    "hero.young-sheng-guo.sheet.hike": 0.87,
    "hero.young-sheng-guo.sheet.handwheel": 0.881,
    "hero.young-sheng-guo.sheet.lance-a": 0.87,
    "hero.young-sheng-guo.sheet.revolver": 0.87,
    "hero.young-sheng-guo.sheet.heavy": 0.87,
    "hero.young-sheng-guo.sheet.axe": 0.809,
    "hero.young-sheng-guo.sheet.hammer": 0.866,
    "hero.young-sheng-guo.sheet.hookpole": 0.881,
    "hero.young-sheng-guo.sheet.cudgel": 0.873,
    "hero.young-sheng-guo.sheet.utilhook": 0.809,
    "hero.young-sheng-guo.sheet.tireiron": 0.809,
    "hero.young-sheng-guo.sheet.hook-rescue": 0.851,
    "hero.young-sheng-guo.sheet.rescue": 0.809,
    # Fitted into its cells at 0.84 (repack_cells.py, M33a): was 0.881.
    "hero.young-sheng-guo.sheet.hookstaff": 1.049,
    # Fitted into its cells at 0.82 (repack_cells.py, M33a): was 1.013.
    "hero.liang-zhen.sheet.hookstaff": 1.235,
    "hero.young-sheng-guo.sheet.baton": 0.87,
    "hero.young-sheng-guo.sheet.revolver-walk": 0.917,
    "hero.young-sheng-guo.sheet.cudgel-walk": 0.936,
    "hero.young-sheng-guo.sheet.utilhook-walk": 0.919,
    "hero.young-sheng-guo.sheet.tireiron-walk": 0.908,
    "hero.young-sheng-guo.sheet.baton-walk": 0.956,
    "hero.young-sheng-guo.sheet.staff-walk": 0.88,
    "hero.young-sheng-guo.sheet.hike-walk": 0.881,
    "hero.young-sheng-guo.sheet.handwheel-walk": 0.873,
    "hero.young-sheng-guo.sheet.lance-walk": 0.88,
    "hero.young-sheng-guo.sheet.heavy-walk": 0.809,
    "hero.young-sheng-guo.sheet.axe-walk": 0.836,
    "hero.young-sheng-guo.sheet.hammer-walk": 0.914,
    "hero.young-sheng-guo.sheet.hookpole-walk": 0.881,
    "hero.young-sheng-guo.sheet.hookstaff-walk": 0.88,

    # The Fire Warden's walks against his stances, compared head to head by eye beside idle
    # (Guo 2026-11-25: he shrank when he started walking with the hammer). His walk sheets
    # were drawn about 10 % smaller than his other sheets.
    "hero.fire.sheet.walk": 0.915,  # was 0.9
    "hero.fire.sheet.hammer-walk": 0.95,  # was 0.86
    "hero.fire.sheet.axe-walk": 0.92,  # was 0.84
    "hero.fire.sheet.hike-walk": 0.9,  # was 0.85
    "hero.fire.sheet.hookstaff-walk": 0.93,  # was 0.912
    "hero.fire.sheet.lance-walk": 0.95,  # unchanged, listed with the other walks
    "hero.fire.sheet.revolver-walk": 0.895,  # was 0.88
    "hero.fire.sheet.staff-walk": 0.96,  # was 0.88
    "hero.fire.s3.sheet.walk": 0.959,  # was 0.9
    "hero.fire.s3.sheet.revolver-walk": 0.895,  # was 0.88
    "hero.fire.s3.sheet.staff-walk": 0.975,  # was 0.872
    # The lance-a redraw (RD02), fitted into its cells at 0.96 (repack_cells.py): was 0.92.
    "hero.fire.sheet.lance-a": 1.0,
    # The lance redraw (RD03), fitted into its cells at 0.97 (repack_cells.py): was 0.9.
    "hero.mountain.sheet.lance-a": 1.0,
    # The lance redraw (RD04): head 0.92 to 0.94 x idle at 0.92; 0.96 checked by eye.
    "hero.river.sheet.lance-a": 0.96,
    "hero.fire.pose.standing.forge-side-hook": 1.149,  # was 1.0, head 0.87 x idle
    "hero.fire.pose.standing.rising-brand": 1.136,  # was 1.0, head 0.88 x idle
    "hero.fire.pose.standing.spark-jab": 0.943,  # was 1.0, head 1.06 x idle
    "hero.fire.s3.pose.standing.forge-side-hook": 0.981,  # was 0.858, head 0.88 x idle
    "hero.fire.s3.pose.standing.rising-brand": 1.13,  # was 0.989, head 0.88 x idle
    "hero.fire.s3.sheet.exact-counter": 0.914,  # was 0.996, head 1.09 x idle
    "hero.fire.s3.sheet.guard": 0.918,  # was 0.991, head 1.08 x idle
    "hero.fire.s3.sheet.heavy": 0.839,  # was 0.914, head 1.09 x idle
    "hero.fire.sheet.exact-counter": 0.926,  # was 1.0, head 1.08 x idle
    "hero.fire.sheet.guard": 0.926,  # was 1.0, head 1.08 x idle
    # 1.105 (head 0.91 x idle by template) drew him larger than idle and his hammer walk
    # (Guo 2026-11-25); 1.01 puts the head at the idle size by eye.
    "hero.fire.sheet.hammer": 1.01,
    # Mountain shrank for the dash before a run (Guo, 2026-11-22): set to the run's head size.
    "hero.mountain.sheet.dash": 0.91,  # was 0.82, head 0.78 x idle (run 0.85)
    "hero.mountain.s3.sheet.dash": 0.94,  # was 0.792, head 0.76 x idle (run 0.92)
    "hero.mountain.s3.sheet.breaker-pickup": 0.807,  # was 0.864, head 1.07 x idle
    "hero.mountain.s3.sheet.grab-throw": 0.854,  # was 0.905, head 1.06 x idle
    "hero.river.s3.sheet.guard": 0.857,  # was 0.926, head 1.08 x idle
    "hero.river.sheet.axe": 0.845,  # was 0.93, head 1.10 x idle
    "hero.river.sheet.guard": 0.87,  # was 0.94, head 1.08 x idle
    "hero.river.sheet.hike": 0.909,  # was 1.0, head 1.10 x idle
    # The S3 staff-b twin came out drawn small (2026-11-25 import): measured 1.406 by height.
    "hero.river.s3.sheet.staff-b": 1.255,  # head 1.12 x idle at 1.406
    "hero.wind.pose.dash.windline-entry": 1.124,  # was 1.0, head 0.89 x idle
    "hero.wind.pose.standing.windmark-jab": 0.943,  # was 1.0, head 1.06 x idle
    "hero.wind.s3.pose.standing.crossline-reverse": 0.955,  # was 0.879, head 0.92 x idle
    "hero.wind.s3.pose.standing.windmark-jab": 0.907,  # was 0.961, head 1.06 x idle
    # Stage 3 weapon walks: standing height 0.85 x idle as well as the head.
    "hero.wind.sheet.axe-walk": 0.988,  # was 0.84
    "hero.wind.sheet.hammer-walk": 0.988,  # was 0.84
    "hero.wind.sheet.hike-walk": 0.988,  # was 0.84
    # M32a Stage 5 (Guo 2026-12-06: Sheng Guo, Liang Zhen and the raiders grew while moving,
    # attacking or hit, and shrank with a weapon). The importer gave each character one scale
    # from idle, but the sheets came out at different sizes. Measured with fit_head_scale.py
    # (prefix arguments; walks by standing height, as their heads are drawn in profile) and
    # checked by eye in strips beside idle cell 0.
    "hero.young-sheng-guo.pose.aerial.descending-measure": 0.897,
    "hero.young-sheng-guo.pose.aerial.rafter-check": 0.809,
    "hero.young-sheng-guo.pose.dash.mediators-entry": 0.881,
    "hero.young-sheng-guo.pose.ground.measured-rise": 0.802,
    "hero.young-sheng-guo.pose.ground.quiet-restraint": 0.809,
    "hero.young-sheng-guo.pose.ground.settling-hand": 0.881,
    "hero.young-sheng-guo.pose.low.threshold-reap": 0.809,
    "hero.young-sheng-guo.pose.special.civic-arc": 0.914,
    "hero.young-sheng-guo.pose.special.intervening-passage": 0.809,
    "hero.young-sheng-guo.pose.special.measured-reversal": 0.851,
    "hero.young-sheng-guo.pose.standing.balanced-elbow": 0.796,
    "hero.young-sheng-guo.pose.standing.intercession-step": 0.844,
    "hero.young-sheng-guo.pose.standing.listening-palm": 0.881,
    "hero.young-sheng-guo.pose.standing.peaceful-release": 0.809,
    "hero.young-sheng-guo.pose.standing.reserved-reply": 0.823,
    "hero.young-sheng-guo.pose.standing.south-court-pass": 0.759,
    "hero.young-sheng-guo.pose.ultimate.dawn-bell-accord": 0.823,
    "hero.young-sheng-guo.sheet.back-throw": 0.748,
    "hero.young-sheng-guo.sheet.breaker-pickup": 0.809,
    "hero.young-sheng-guo.sheet.dash": 0.881,
    "hero.young-sheng-guo.sheet.exact-counter": 0.802,
    "hero.young-sheng-guo.sheet.grab-throw": 0.783,
    "hero.young-sheng-guo.sheet.guard": 0.765,
    "hero.young-sheng-guo.sheet.hurt": 0.771,
    "hero.young-sheng-guo.sheet.jump": 0.881,
    "hero.young-sheng-guo.sheet.knockdown": 0.851,
    "hero.young-sheng-guo.sheet.run": 0.866,
    "hero.young-sheng-guo.sheet.saber": 0.829,
    "hero.young-sheng-guo.sheet.saber-walk": 0.862,
    "hero.young-sheng-guo.sheet.team-attack": 0.823,
    "hero.young-sheng-guo.sheet.vstaff-walk": 0.881,
    "hero.young-sheng-guo.sheet.waxe": 0.802,
    "hero.young-sheng-guo.sheet.waxe-walk": 0.809,
    "hero.young-sheng-guo.sheet.whook-walk": 0.893,
    "hero.young-sheng-guo.sheet.withdraw-victory": 0.866,
    "hero.liang-zhen.pose.aerial.eave-guard": 1.066,
    "hero.liang-zhen.pose.dash.bridge-line-shoulder": 0.956,
    "hero.liang-zhen.pose.ground.anchor-fold": 0.938,
    "hero.liang-zhen.pose.special.confluence-guard": 0.956,
    "hero.liang-zhen.pose.standing.foundation-palm": 0.889,
    "hero.liang-zhen.pose.standing.low-channel-turn": 0.956,
    "hero.liang-zhen.pose.standing.stonecourse-press": 0.913,
    "hero.liang-zhen.pose.standing.turning-forearm": 0.956,
    "hero.liang-zhen.sheet.dash": 0.929,
    "hero.liang-zhen.sheet.grab-throw": 0.938,
    "hero.liang-zhen.sheet.guard": 0.956,
    # Guo 2026-12-27 (Stage 5 retest): Liang Zhen grew when he picked up an item. The whole sheet
    # was drawn about 9 % larger than his idle (by eye in a strip beside idle cell 0); was 1.013.
    "hero.liang-zhen.sheet.breaker-pickup": 0.93,
    "hero.liang-zhen.sheet.run": 0.956,
    "hero.liang-zhen.sheet.saber-walk": 0.909,
    "hero.liang-zhen.sheet.support": 0.844,
    "hero.liang-zhen.sheet.vstaff": 1.2,
    "hero.liang-zhen.sheet.vstaff-walk": 0.893,
    "hero.liang-zhen.sheet.wagon-injury": 0.921,
    "hero.liang-zhen.sheet.walk": 0.909,
    "hero.liang-zhen.sheet.waxe-walk": 0.934,
    "hero.liang-zhen.sheet.whook": 1.2,
    "hero.liang-zhen.sheet.whook-walk": 0.913,
    # Guo 2026-12-06 (second test): Liang still grew when hit (HURT stands 1.09 x idle).
    "hero.liang-zhen.sheet.hurt": 0.93,
    # Qiao Lan was fitted from her crouched pose 0 and drew a head taller than the heroes;
    # her standing poses and run now stand at about 0.9 of Sheng's idle height.
    "npc.s5-qiao.sheet": 0.72,
    "npc.s5-qiao.walk": 0.75,
    # Rovan's saber-only walk (#294) stands 1.13 x his idle at the shared 1.013: set to his
    # pole walk's drawn height. The saber-only idle (#293) matches his idle as delivered.
    "enemy.rovan.sheet.saber-walk": 0.89,
    "enemy.merchant.sheet.attack": 0.893,
    "enemy.merchant.sheet.flee": 0.893,
    "enemy.merchant.sheet.hit": 0.893,
    "enemy.merchant.sheet.walk": 0.917,
    "enemy.merchant.sheet.disguise-walk": 0.893,
    "enemy.torch.sheet.attack": 0.903,
    "enemy.torch.sheet.flee": 0.945,
    "enemy.torch.sheet.hit": 0.903,
    "enemy.torch.sheet.sabotage": 0.945,
    "enemy.torch.sheet.walk": 0.903,
    # Guo 2026-12-27 (Stage 5 retest): the convoy guard stood a head shorter than Liang Zhen and
    # shrank when he started walking or fighting (his idle was drawn about 11 % larger than his
    # other sheets). Checked by eye in a strip beside Liang Zhen's and Mountain's idle: idle up
    # 4 %, every other sheet up 16 % (one figure size in every pose, about Liang Zhen's height).
    "enemy.guard.sheet.idle": 0.94,
    "enemy.guard.sheet.noshield": 0.94,
    "enemy.guard.sheet.attack": 0.951,
    "enemy.guard.sheet.flee": 0.951,
    "enemy.guard.sheet.hit": 0.934,
    "enemy.guard.sheet.protect": 0.969,
    "enemy.guard.sheet.walk": 0.969,
    "enemy.guard.sheet.noshield-attack": 0.951,
    "enemy.guard.sheet.noshield-flee": 0.951,
    "enemy.guard.sheet.noshield-walk": 0.969,
    "enemy.veteran.sheet.feint": 0.881,
    "enemy.veteran.sheet.flee": 0.881,
    "enemy.veteran.sheet.hit": 0.844,
    "enemy.veteran.sheet.walk": 0.844,
    "enemy.fieldcaptain.sheet.attack": 0.934,
    "enemy.fieldcaptain.sheet.hit": 0.9,
    "enemy.fieldcaptain.sheet.walk": 0.934,
    "enemy.fieldcaptain.sheet.flee": 0.943,
    "enemy.rovan.sheet.capture": 0.965,
    "enemy.rovan.sheet.hit": 0.921,
    "enemy.rovan.sheet.pole": 0.921,
    "enemy.rovan.sheet.saber": 0.904,
    "enemy.rovan.sheet.walk": 0.965,
    "enemy.rovan.sheet.withdraw": 0.938,
    # Guo 2026-12-27: the empty-handed run, drawn at the armed run's size (heights 0.98-1.04 x).
    "enemy.rovan.sheet.withdraw-empty": 0.938,
    "enemy.rovan.sheet.laststand-a": 0.881,
    "enemy.rovan.sheet.laststand-b": 0.904,
    # M39d playtest (Guo, 2026-12-28: "while Silas attacks, he became bigger"): the B3 sheets were
    # imported at one scale (the idle's / 1.095), but the attack poses were drawn bigger: by head
    # width (rows 10-26 below the crown, against idle 37.7 px) Shield Push, Closed File, the
    # emitter call, Redaction, guard and hit read 1.06-1.12 x idle, and their upright cells stand
    # 1.08 x idle tall. Each takes the scale that puts its head at the idle size. Walk and
    # Walk-Closed are profile views whose standing height already matches (no fix). Lesson AX5.
    "enemy.silas.sheet.shield-a": 0.877,
    "enemy.silas.sheet.shield-b": 0.897,
    "enemy.silas.sheet.closedfile": 0.887,
    "enemy.silas.sheet.emitters": 0.877,
    "enemy.silas.sheet.redaction": 0.908,
    "enemy.silas.sheet.guard": 0.87,
    "enemy.silas.sheet.hit": 0.876,
    "enemy.silas.sheet.shield-break": 0.943,
    "enemy.silas.sheet.custody": 0.931,
    # M40e playtest (Guo 2026-12-30: "Rhea was too big after beaten"): her B2 sheets were refit
    # to the idle's standing height, but the figure was drawn bigger: by head width against idle
    # cell 0 (fit_head_scale) the strings read 1.08-1.22 x idle, the kneels and seated custody
    # 1.27-1.36 x. Each takes the scale that puts its head at the idle size (lesson AX5); the
    # walks, the baton draw and the escorted walk already match.
    "enemy.rhea.sheet.vector-a": 0.881,
    "enemy.rhea.sheet.vector-b": 0.873,
    "enemy.rhea.sheet.vector-air": 0.866,
    "enemy.rhea.sheet.counter": 0.949,
    "enemy.rhea.sheet.gear-break": 0.949,
    "enemy.rhea.sheet.baton-a": 0.914,
    "enemy.rhea.sheet.baton-b": 0.844,
    "enemy.rhea.sheet.lastorder": 0.823,
    "enemy.rhea.sheet.grab": 0.823,
    "enemy.rhea.sheet.hit": 0.881,
    "enemy.rhea.sheet.custody": 0.897,
}


# Per-cell factors (on top of the sheet scale) for sheets whose cells were drawn at different
# figure sizes, so one scale cannot fix them. Guo 2026-12-13 (M33b): Cassian grew when he sat
# down after his defeat. Head against idle cell 0 (fit_head_scale.head_ratio per cell: custody
# 0 to 3 read 1.36, 1.32, 1.1 (weak match), 1.26; hit 3 1.32 (weak), 5 1.14), checked by eye
# in a strip beside idle: the kneeling and seated cells at these factors, the standing ones at 1.
CELL_FIX: dict[str, list[float]] = {
    "enemy.cassian.sheet.hit": [1, 1, 1, 0.83, 0.83, 0.877],
    "enemy.cassian.sheet.custody": [0.75, 0.75, 0.75, 0.79, 1, 1],
    # M34c dismounts: from the ridden size (cell 0) to the on-foot size (cells 2 and 3).
    "enemy.luojian.sheet.mount-dismount": [1.2, 1.1, 1, 1],
    "enemy.harrier.sheet.mount-dismount": [1.136, 1.136, 1, 1],
    # M34c riderless bikes: parked ones with the wheels of the ridden ones, laid ones as long as in the
    # dismount pictures (0 Harrier parked, 1 laid, 2 Luo parked, 3 laid, 4 Harrier taped).
    "vehicle.mr-bikes": [1.1, 1.02, 1.2, 0.95, 1.1, 1],
    # M38c (Guo 2026-12-27): Ren Qiao's kneels (HIT 3 brace, 4 Resolve kneel, 5 hands up) were drawn
    # with a larger body than her idle (head 1.28 x); scaled to the idle's head.
    "enemy.renqiao.sheet.hit": [1, 1, 1, 0.8, 0.8, 0.78],
    # Guo 2026-12-27: Liang Zhen's standing pickup (cell 4, held while he collects an item) stood
    # a further 4 % taller than the sheet's other cells.
    "hero.liang-zhen.sheet.breaker-pickup": [1, 1, 1, 1, 0.96, 1],
    # Guo 2026-12-27: seated after his capture, Rovan looked too big beside Sheng Guo. His kneeling
    # and seated cells were drawn with a larger body (head 1.22-1.30 x idle by fit_head_scale's
    # head_ratio, weak matches); scaled by eye beside idle and Cassian's seated custody cells.
    "enemy.rovan.sheet.capture": [0.78, 0.97, 0.97, 0.79, 0.77, 0.8],
    # M39c (Guo 2026-12-28): the Stage 7 crew's sat, kneeling and seated custody cells (HIT 2, 3,
    # 4) were drawn with a larger body than their standing cells; fitted to 0.56, 0.72 and 0.58 of
    # Mountain's idle height (checked by eye in a strip beside Mountain). Zhou Yiran crouched
    # (NPC-S7-WITNESS-STATES 0) to 0.6.
    "enemy.suppressor.sheet.hit": [1.0, 1.0, 1.0, 0.88, 0.738, 1.0],
    # M39d playtest: the same poses without the automatic (ENM-SUPPR-HIT-UNARMED).
    "enemy.suppressor.sheet.hit-unarmed": [1.0, 1.0, 1.0, 0.88, 0.738, 1.0],
    "enemy.grabber.sheet.hit": [1.0, 1.0, 0.875, 0.774, 0.761, 1.0],
    "enemy.escort.sheet.hit": [1.0, 1.0, 1.0, 0.858, 0.852, 1.0],
    "enemy.disabler.sheet.hit": [1.0, 1.0, 0.937, 0.815, 0.832, 1.0],
    "enemy.eraser.sheet.hit": [1.0, 1.0, 1.0, 0.854, 0.844, 1.0],
    "enemy.cntrcpt.sheet.hit": [1.0, 1.0, 0.975, 0.834, 0.824, 1.0],
    "enemy.credcourier.sheet.hit": [1.0, 1.0, 0.83, 0.857, 0.852, 1.0],
    "npc.s7-witness.states": [0.719, 1, 1, 1, 1, 1],
    # M39d (AW6): Silas Kern's kneeling (HIT 3, 4) and seated custody cells (CUSTODY 0-2), refitted
    # on the playtest (AX5) so the head keeps the idle's size under the sheet's SIZE_FIX scale.
    "enemy.silas.sheet.hit": [1.0, 1.0, 1.0, 1.0, 0.97, 1.0],
    "enemy.silas.sheet.custody": [0.845, 0.834, 0.834, 1.0, 1.0, 1.0],
    # M40e playtest: Rhea's kneels (HIT 3 to 5) and seated custody (CUSTODY 0 to 2) read a
    # further 1.15-1.2 x over their sheet's scale (Guo: "too big after beaten").
    "enemy.rhea.sheet.hit": [1.0, 1.0, 1.0, 0.82, 0.82, 0.82],
    "enemy.rhea.sheet.custody": [0.87, 0.87, 0.87, 1.0, 1.0, 1.0],
}


def apply(assets: dict) -> None:
    """Sets the measured scale on every listed sheet present in the manifest assets."""
    for key, scale in SIZE_FIX.items():
        sheet = assets.get(key, {}).get("sheet")
        if sheet is not None:
            sheet["scale"] = scale
    for key, cells in CELL_FIX.items():
        sheet = assets.get(key, {}).get("sheet")
        if sheet is not None:
            sheet["cellScale"] = cells
