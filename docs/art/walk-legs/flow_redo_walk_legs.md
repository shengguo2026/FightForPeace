# Flow redo prompts: walks, runs and flees with the same leg in front

Goes with `walk-sheet-leg-check.md`. Paths are in the `pictures` repository under `FightForPeace/`.

## How to attach

Attach exactly these pictures, in this order:

1. **The pose template**, a sheet whose legs are right (it fixes the six leg and arm positions):
   - walks: `enemies/striker/ENM-STRIKER-WALK.png`
   - runs and flees: `enemies/striker/ENM-STRIKER-FLEE.png`
   - walks with a shield on the arm: `enemies/brandt/ENM-BRANDT-WALK.png`
2. **The character's current sheet** (it fixes the look, the colours and how the item is held).
3. Only where named: one more picture of the character.

The template shows a different man. Every prompt therefore says twice that only the leg and arm positions come from picture 1.

Background: plain flat #FF00FF magenta, as for BS02 to BS08. Save each result as `_v2` (or the next free version) next to the current file; do not overwrite.

Check before approving: in cells 1 and 4 a **different** leg is in front (look at the knee pad, stripe, brace or the lighter near leg), and the free arm is forward in one and back in the other.

---

## Base prompt (fill in the brackets)

```text
Make a new six-cell sprite sheet, 3 x 2 grid, of the character in the SECOND attached picture.
From the FIRST attached sheet take only the body positions, cell for cell: which leg is in front, how far the
legs are apart, which foot is lifted, the body lean and the arm swing. Take nothing else from the first sheet:
not his face, body, clothes or colours.
Everything about the character comes from the second picture: same face, hair, body, outfit and colours, same
scale and the same height in every cell. [HELD ITEM: e.g. "His right hand grips the wooden pole firmly in every
cell, the pole upright beside him exactly as in the second picture; it never floats free."]
The walk is a full two-step cycle. Cell 1: near leg in front, far leg behind. Cell 2: weight on the near leg,
far foot lifting behind. Cell 3: far leg swinging forward past the near leg. Cell 4: FAR leg in front, NEAR leg
behind. Cell 5: weight on the far leg, near foot lifting behind. Cell 6: near leg swinging forward past the far
leg. Cells 4 to 6 must not repeat cells 1 to 3. [FREE ARM: "His empty arm swings against the legs: back in
cell 1, forward in cell 4."] [MARKER: e.g. "The knee pad is on his near (left) knee only."]
Faces right in every cell. Cel-shaded 2D game sprite, bold clean ink outlines, flat colours. Plain flat #FF00FF
magenta background, no shadow, no floor, no motion lines, no text, nothing crossing between cells.
```

For runs and flees replace the cycle sentence with:

```text
The run is a full two-stride cycle. Cell 1: near leg reaching forward, far leg pushing off behind. Cell 2: both
feet off the ground, near knee high. Cell 3: landing on the near foot, far leg swinging through. Cell 4: FAR leg
reaching forward, NEAR leg pushing off behind. Cell 5: both feet off the ground, far knee high. Cell 6: landing on
the far foot, near leg swinging through. Cells 4 to 6 must not repeat cells 1 to 3. His arms pump against the
legs: the near arm is forward when the far leg is forward.
```

---

## 1 · BS02, BS04, BS06, BS08 (no-shield sheets, replace the prompts in `m37c/flow_redo_BS02_04_06_08.md`)

### BS02 · Wagon Guard · walk without the shield

Attach: `enemies/striker/ENM-STRIKER-WALK.png`, the BS01 picture, `enemies/guard/ENM-GUARD-WALK.png` (third, only for how he holds the pole).

```text
Make a new six-cell sprite sheet, 3 x 2 grid, of the man in the SECOND attached picture.
From the FIRST attached sheet take only the body positions, cell for cell: which leg is in front, how far the
legs are apart, which foot is lifted, the body lean and the arm swing. Take nothing else from the first sheet.
Everything about the man comes from the second picture: same face, beard, padded dust-brown coat, bottle-green
leg wraps and brown boots, no shield anywhere. In every cell his hand grips the wooden pole firmly, fingers
closed around it, the pole upright beside him as in the third picture; the pole never floats free.
The walk is a full two-step cycle. Cell 1: near leg in front, far leg behind. Cell 2: weight on the near leg, far
foot lifting behind. Cell 3: far leg swinging forward past the near leg. Cell 4: FAR leg in front, NEAR leg
behind. Cell 5: weight on the far leg, near foot lifting behind. Cell 6: near leg swinging forward past the far
leg. Cells 4 to 6 must not repeat cells 1 to 3. His empty arm swings against the legs: back in cell 1, forward
in cell 4. Same height in every cell. Faces right in every cell. Cel-shaded 2D game sprite, bold clean ink
outlines, flat colours. Plain flat #FF00FF magenta background, no shadow, no floor, no text, nothing crossing
between cells.
```

### BS04 · Wagon Guard · flee without the shield

Attach: `enemies/striker/ENM-STRIKER-FLEE.png`, the BS01 picture, `enemies/guard/ENM-GUARD-FLEE.png` (third, for the pole).

```text
Make a new six-cell sprite sheet, 3 x 2 grid, of the man in the SECOND attached picture, running away.
From the FIRST attached sheet take only the body positions, cell for cell: legs, lean and arm swing. Take nothing
else from it. Everything about the man comes from the second picture: same face, beard, padded dust-brown coat,
bottle-green leg wraps, no shield anywhere. In every cell one hand grips the pole firmly, carried low and level as
in the third picture; the pole never floats free.
The run is a full two-stride cycle. Cell 1: near leg reaching forward, far leg pushing off behind. Cell 2: both
feet off the ground, near knee high. Cell 3: landing on the near foot, far leg swinging through. Cell 4: FAR leg
reaching forward, NEAR leg pushing off behind. Cell 5: both feet off the ground, far knee high. Cell 6: landing on
the far foot, near leg swinging through. Cells 4 to 6 must not repeat cells 1 to 3. His empty arm pumps against
the legs. Faces right in every cell. Cel-shaded 2D game sprite, bold clean ink outlines, flat colours. Plain flat
#FF00FF magenta background, no shadow, no floor, no motion lines, no text, nothing crossing between cells.
```

### BS06 · Toll Enforcer · walk without the board shield

Attach: `enemies/striker/ENM-STRIKER-WALK.png`, the BS05 picture, `enemies/tollenforcer/ENM-TOLLENF-WALK.png` (third, for the baton).

Use the BS02 text with these changes: "same shaved head, beard, brown vest, slate shirt with the orange armband and dark trousers, no shield or board anywhere"; "In every cell his hand grips the short dark baton firmly, held low as in the third picture; the baton never floats free."

### BS08 · Toll Enforcer · flee without the board shield

Attach: `enemies/striker/ENM-STRIKER-FLEE.png`, the BS05 picture, `enemies/tollenforcer/ENM-TOLLENF-FLEE.png` (third).

Use the BS04 text with the Toll Enforcer's look and the baton sentence from BS06.

---

## 2 · Elder Liang · Academy walk with the cane

Attach: `enemies/striker/ENM-STRIKER-WALK.png`, `npcs/NPC-AC-LIANG-WALK.png`, `npcs/NPC-AC-LIANG-SHEET.png` (third, his model sheet).
Save as: `npcs/NPC-AC-LIANG-WALK_v2.png`.

```text
Make a new six-cell sprite sheet, 3 x 2 grid, of the old teacher in the SECOND attached sheet: a slow, calm walk
with his cane. From the FIRST attached sheet take only which leg is in front in each cell, but with shorter,
slower steps and an upright, slightly stooped old man's posture. Take nothing else from the first sheet.
Everything about him comes from the second and third pictures: same grey hair and beard, olive jacket with
toggle buttons, dark sash, grey trousers, the knee brace with straps on one leg only, dark shoes.
His right hand holds the wooden cane in every cell, fingers closed around the top; the cane tip touches the
ground in every cell and never floats.
The walk is a full two-step cycle. Cell 1: the braced leg in front, the other leg behind. Cell 2: weight on the
braced leg, the other foot lifting behind. Cell 3: the other leg swinging forward past the braced leg. Cell 4:
the OTHER leg in front, the BRACED leg behind. Cell 5: weight on the other leg, the braced foot lifting behind.
Cell 6: the braced leg swinging forward past the other leg. The braced leg must be the front leg in cell 1 and
the back leg in cell 4; it never jumps from front to back without swinging through. His free left arm hangs
loosely and swings a little against the legs.
Faces right in every cell. Cel-shaded 2D game sprite, bold clean ink outlines, flat colours. Plain flat #FF00FF
magenta background, no shadow, no floor, no text, nothing crossing between cells.
```

---

## 3 · Wagon Guard and Toll Enforcer with the shield (walk and flee)

Shield arm locked, so use Brandt for the walks and the Striker flee for the flees.

| Sheet | Attach 1 | Attach 2 | Save as |
|---|---|---|---|
| Wagon Guard walk | `enemies/brandt/ENM-BRANDT-WALK.png` | `enemies/guard/ENM-GUARD-WALK.png` | `ENM-GUARD-WALK_v2.png` |
| Wagon Guard flee | `enemies/striker/ENM-STRIKER-FLEE.png` | `enemies/guard/ENM-GUARD-FLEE.png` | `ENM-GUARD-FLEE_v2.png` |
| Toll Enforcer walk | `enemies/brandt/ENM-BRANDT-WALK.png` | `enemies/tollenforcer/ENM-TOLLENF-WALK.png` | `ENM-TOLLENF-WALK_v2.png` |
| Toll Enforcer flee | `enemies/striker/ENM-STRIKER-FLEE.png` | `enemies/tollenforcer/ENM-TOLLENF-FLEE.png` | `ENM-TOLLENF-FLEE_v2.png` |

Base prompt, with: `[HELD ITEM]` = "His shield stays on his left forearm and his other hand grips the [pole / short dark baton] firmly in every cell, exactly as in the second picture; nothing floats free." Leave out `[FREE ARM]` (both arms are busy). Once these are approved they are also the right templates for any later no-shield redo.

---

## 4 · Fire Guardian armed walks and the three hero runs

Attach 1: `enemies/striker/ENM-STRIKER-WALK.png` (walks) or `ENM-STRIKER-FLEE.png` (runs). Attach 2: the current sheet. Attach 3: `heroes/fire/HERO-FIR-WALK_v2.png`, which already has the right legs and outfit.

Add to the base prompt as `[MARKER]`: "The grey seam stripe runs down the outside of his NEAR leg only, so it is on the front leg in cell 1 and on the back leg in cell 4." For the Stage 3 outfit sheets also: "same Stage 3 outfit as the second picture."

Fire walks to redo (current file → save as `_v2`): `HERO-FIR-AXE-WALK`, `-BATON-WALK`, `-BUCKET-WALK`, `-HAMMER-WALK`, `-HEAVY-WALK`, `-STAFF-WALK-v2` (hike), `-HOOKPOLE-WALK`, `-HOOKSTAFF-WALK`, `-LANCE-WALK`, `-REVOLVER-WALK`, `-SABER-WALK`, `-TIREIRON-WALK`, `-AUTO-WALK`, `-CARGO-WALK`, `-PRYBAR-WALK`, `-TRIPOD-WALK`, `-S3-HANDWHEEL-WALK`, `-S3-HEAVY-WALK`, `-S3-LANCE-WALK`, `-S3-REVOLVER-WALK`, `-S3-STAFF-WALK`, `-S3-WALK`, and the `HERO-FIR-BASE-*-WALK` set (AUTO, AXE, BATON, BUCKET, CARGO, HAMMER, HOOKSTAFF, PRYBAR, SABER, STAFF, TIREIRON, TRIPOD).

Runs (run text): `heroes/fire/HERO-FIR-S3-RUN_v2_fit.png`, `heroes/wind/HERO-WND-RUN_v2.png`, `heroes/wind/HERO-WND-S3-RUN_v3_fit.png`. For Wind use her model sheet `heroes/wind/wind-sentinel-default-model-sheet-v2.png` as attach 3 and the stripe marker on her near leg.

---

## 5 · Other Group A enemies and the NPC

Base prompt with the walk or run text. Attach 1 as above, attach 2 the current sheet. `[MARKER]` names what gave the fault away, so the check is easy:

| Sheet (current file) | Template | Marker sentence |
|---|---|---|
| `enemies/kael/ENM-KAEL-WALK.png`, `ENM-KAEL-RESOLVE-WALK.png` | walk | knee pad on his near knee only |
| `enemies/luojian/ENM-LUO-WALK.png`, `ENM-LUO-WALK-UNARMED_v2.png`, `ENM-LUO-CUSTODY-WALK.png` | walk | the near trouser leg has the lighter grey knee patch |
| `enemies/glassrunner/ENM-GLASSRUNNER-RUN_v2.png`, `ENM-GLASSRUNNER-FLEE.png` | flee | knee pad on the near knee only |
| `enemies/reaver/ENM-REAVER-WALK.png` / `ENM-REAVER-FLEE.png` | walk / flee | knee pad on the near knee only |
| `enemies/bikecpt/ENM-BIKECPT-WALK.png`, `-CUSTODY-WALK.png` / `-RUN.png` | walk / flee | knee pads: the near one is fully visible, the far one half hidden |
| `enemies/marek/ENM-MAREK-UNBOUND-WALK.png` | walk | the burn hole is on his near trouser leg only |
| `enemies/claimhand/ENM-CLAIMHAND-WALK.png`, `enemies/saboteur/ENM-SABOTEUR-FLEE.png` | walk / flee | knee pad on the near knee only |
| `enemies/recspec/ENM-RECSPEC-FLEE.png`, `enemies/signalman/ENM-SIGNALMAN-WALK.png`, `enemies/soren/ENM-SOREN-WALK.png` | flee / walk / walk | the near leg is drawn lighter than the far leg |
| `npcs/NPC-MR-BAIJING-WALK.png` | walk | knee pad on the near knee only; the wrench stays in his hand |

For a custody walk add: "His hands stay tied in front of him in every cell, as in the second picture; no arm swing."
